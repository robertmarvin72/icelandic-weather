// Ticket #518A — Route Planner consumer of the normalizer's new
// windUnavailable/gustUnavailable flags. Exercises the REAL
// relocationEngine(): a candidate whose requested window contains a
// withheld scoring day is excluded (reusing the existing unusable-
// forecast exclusion path); an unavailable BASE scoring window returns a
// distinct neutral marker (scoringUnavailable, verdict "UNAVAILABLE"),
// never a fabricated baseTotal=0 and never a stay/move/consider verdict.
// #517's own raw-caution signal (windMaxRaw/windGustRaw, read directly
// from the daily field) is a SEPARATE, independent completeness concept —
// several fixtures below deliberately keep scoring complete (via valid
// hourly coverage) while the raw daily field is invalid, to prove the two
// signals don't collapse into one.
import { describe, it, expect } from "vitest";
import { relocationEngine } from "./relocationEngine";

const START = "2026-07-10";
const DAYS = 3;
const BASE = { id: "base", name: "Base", lat: 64.0, lon: -21.0 };

function dateRange(startISO, days) {
  const start = new Date(`${startISO}T00:00:00.000Z`);
  return Array.from({ length: days }, (_, i) => {
    const d = new Date(start);
    d.setUTCDate(d.getUTCDate() + i);
    return d.toISOString().slice(0, 10);
  });
}

function site(id, name, latOffset = 0.03) {
  return { id, name, lat: BASE.lat + latOffset, lon: BASE.lon };
}

// Fully valid, no-hourly forecast (daily fallback path, all valid).
function validDaily({ days = DAYS, tmax = 10, rain = 0, wind = 5, gust = 6 } = {}) {
  const time = dateRange(START, days);
  return {
    daily: {
      time,
      temperature_2m_max: time.map(() => tmax),
      precipitation_sum: time.map(() => rain),
      windspeed_10m_max: time.map(() => wind),
      windgusts_10m_max: time.map(() => gust),
    },
  };
}

// A forecast whose requested window has one day with an invalid (null)
// daily wind value and NO hourly coverage at all -- genuinely scoring-
// unavailable for that day under #518A.
function withheldDayDaily({ days = DAYS, tmax = 10, rain = 0, withheldIndex = 1 } = {}) {
  const time = dateRange(START, days);
  return {
    daily: {
      time,
      temperature_2m_max: time.map(() => tmax),
      precipitation_sum: time.map(() => rain),
      windspeed_10m_max: time.map((_, i) => (i === withheldIndex ? null : 5)),
      windgusts_10m_max: time.map(() => 6),
    },
  };
}

// A forecast with a raw-caution-incomplete day (daily field null) but
// VALID hourly coverage for every day -- scoring stays available, only
// #517's raw-caution signal is incomplete. Proves the two concepts are
// independent.
function rawCautionIncompleteButScoreable({ days = DAYS, tmax = 10, rain = 0, incompleteIndex = 1 } = {}) {
  const time = dateRange(START, days);
  const hourlyTime = [];
  const hourlyWind = [];
  const hourlyGust = [];
  const hourlyRain = [];
  for (const date of time) {
    for (let h = 0; h < 24; h++) {
      hourlyTime.push(`${date}T${String(h).padStart(2, "0")}:00`);
      hourlyWind.push(5);
      hourlyGust.push(6);
      hourlyRain.push(0);
    }
  }
  return {
    daily: {
      time,
      temperature_2m_max: time.map(() => tmax),
      precipitation_sum: time.map(() => rain),
      windspeed_10m_max: time.map((_, i) => (i === incompleteIndex ? null : 5)),
      windgusts_10m_max: time.map(() => 6),
    },
    hourly: { time: hourlyTime, windspeed_10m: hourlyWind, windgusts_10m: hourlyGust, precipitation: hourlyRain },
  };
}

function runEngine(campsites, forecastMap, opts = {}) {
  return relocationEngine({
    baseSiteId: BASE.id,
    radiusKm: 50,
    startDateISO: START,
    days: DAYS,
    campsites: [BASE, ...campsites],
    forecastMap,
    ...opts,
  });
}

describe("relocationEngine — #518A: candidate with a withheld scoring day is excluded", () => {
  it("a candidate with one withheld scoring day never appears in ranked; a complete candidate is unaffected", () => {
    const withheld = site("withheld", "WithheldCandidate");
    const complete = site("complete", "CompleteCandidate", 0.04);

    const out = runEngine([withheld, complete], {
      [BASE.id]: validDaily({ tmax: 6, rain: 6 }),
      [withheld.id]: withheldDayDaily({ tmax: 15 }),
      [complete.id]: validDaily({ tmax: 15 }),
    });

    expect(out.debug.candidatesPreselected).toBe(2);
    expect(out.ranked.map((r) => r.siteId)).not.toContain("withheld");
    expect(out.ranked.map((r) => r.siteId)).toContain("complete");
    expect(out.debug.candidatesScored).toBe(1);
  });

  it("every candidate withheld: no invented winner, existing empty-result behavior with an accurate (unavailable, not stay/move/consider) summary", () => {
    const onlyWithheld = site("onlywithheld", "OnlyWithheldCandidate");

    const out = runEngine([onlyWithheld], {
      [BASE.id]: validDaily({ tmax: 6, rain: 6 }),
      [onlyWithheld.id]: withheldDayDaily({ tmax: 15 }),
    });

    expect(out.ranked).toEqual([]);
    expect(out.bestSiteId).toBeNull();
    // Base itself IS scoreable here -- this is the existing "no qualifying
    // candidate" empty-result path, distinct from the base-unavailable
    // neutral marker tested below.
    expect(out.scoringUnavailable).toBeFalsy();
    expect(out.verdict).toBe("STAY");
  });

  it("a withheld day OUTSIDE the requested window does not suppress an otherwise-complete candidate", () => {
    const candidate = site("outsidegap", "GapOutsideWindow");
    const time = dateRange(START, 10);
    const daily = {
      time,
      temperature_2m_max: time.map(() => 15),
      precipitation_sum: time.map(() => 0),
      windspeed_10m_max: time.map((_, i) => (i === 5 ? null : 5)), // day index 5 is outside the 3-day window
      windgusts_10m_max: time.map(() => 6),
    };
    const out = runEngine([candidate], {
      [BASE.id]: validDaily({ tmax: 6, rain: 6 }),
      [candidate.id]: { daily },
    });
    expect(out.ranked.map((r) => r.siteId)).toContain("outsidegap");
  });

  it("raw-caution-incomplete but scoring-available is distinguished from a genuinely withheld scoring day: the candidate is still ranked", () => {
    const candidate = site("rawonly", "RawCautionIncompleteOnly");
    const out = runEngine([candidate], {
      [BASE.id]: validDaily({ tmax: 6, rain: 6 }),
      [candidate.id]: rawCautionIncompleteButScoreable({ tmax: 15 }),
    });
    const row = out.ranked.find((r) => r.siteId === "rawonly");
    expect(row).toBeDefined();
    expect(row.candidateWindCautionComplete).toBe(false); // #517's own signal: incomplete
    expect(row.windowDays.every((d) => d.points != null)).toBe(true); // but SCORING stayed complete
  });
});

describe("relocationEngine — #518A: unavailable base scoring window returns a distinct neutral marker", () => {
  it("base has a withheld scoring day: neutral marker, no fabricated baseTotal=0, no verdict, no ranked candidates computed, even with an otherwise-attractive complete candidate", () => {
    const attractive = site("attractive", "AttractiveCandidate");
    const out = runEngine([attractive], {
      [BASE.id]: withheldDayDaily({ tmax: 2, rain: 6 }),
      [attractive.id]: validDaily({ tmax: 20, rain: 0 }),
    });

    expect(out.scoringUnavailable).toBe(true);
    expect(out.verdict).toBe("UNAVAILABLE");
    expect(out.baseTotal).toBeNull();
    expect(out.baseTotalRaw).toBeNull();
    expect(out.bestSiteId).toBeNull();
    expect(out.recommendation).toBeNull();
    expect(out.delta).toBeNull();
    expect(out.stayRecommended).toBe(false);
    expect(out.ranked).toEqual([]);
    expect(out.explain.candidates).toEqual({});
    expect(out.debug.candidatesPreselected).toBe(0);
    expect(out.debug.candidatesScored).toBe(0);
  });

  it("base forecast wholly unusable (no daily.time at all): same neutral marker, not the old baseTotal=0 fabrication", () => {
    const candidate = site("anycandidate", "AnyCandidate");
    const out = runEngine([candidate], {
      [BASE.id]: { daily: { time: [] } },
      [candidate.id]: validDaily({ tmax: 15 }),
    });
    expect(out.scoringUnavailable).toBe(true);
    expect(out.verdict).toBe("UNAVAILABLE");
    expect(out.baseTotal).toBeNull();
  });

  it("base raw-caution-incomplete but scoring-available is NOT neutral -- a real comparison still runs", () => {
    const candidate = site("realcompare", "RealCompare");
    const out = runEngine([candidate], {
      [BASE.id]: rawCautionIncompleteButScoreable({ tmax: 2, rain: 6 }),
      [candidate.id]: validDaily({ tmax: 20, rain: 0 }),
    });
    expect(out.scoringUnavailable).toBeFalsy();
    expect(out.verdict).not.toBe("UNAVAILABLE");
    expect(typeof out.baseTotal).toBe("number");
    expect(out.ranked.length).toBeGreaterThan(0);
  });

  it("explain.base.windowDays still reports the withheld day transparently (null points), not hidden entirely", () => {
    const candidate = site("whatever", "Whatever");
    const out = runEngine([candidate], {
      [BASE.id]: withheldDayDaily({ tmax: 2, rain: 6, withheldIndex: 0 }),
      [candidate.id]: validDaily({ tmax: 15 }),
    });
    expect(out.explain.base.windowDays.length).toBe(DAYS);
    expect(out.explain.base.windowDays[0].points).toBeNull();
  });
});
