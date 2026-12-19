// Ticket #517 (raw-cautions) — NEW file. relocationEngine's wind/gust
// CAUTIONS (warnings/blockers/recommendation) now use validated raw
// provider daily maxima, attached AFTER scoring and aligned by exact
// date; legacy weighted windMax/windGust (scoring input) and the score
// formula itself are UNCHANGED. Existing relocationEngine.test.js/
// .timeWeight.test.js/.windRainIndependence.test.js/.roughWindow.test.js/
// .badDayVeto.test.js/.regression.test.js are pre-existing, unmodified,
// and were re-run as regression checks (19/19 pass unchanged) — their
// fixtures already use complete daily-only data, so the raw/weighted
// basis was already identical for them.
import { describe, it, expect } from "vitest";
import { relocationEngine, decideCandidate } from "./relocationEngine";

function dateRange(startISO, days) {
  const start = new Date(`${startISO}T00:00:00.000Z`);
  return Array.from({ length: days }, (_, i) => {
    const d = new Date(start);
    d.setUTCDate(d.getUTCDate() + i);
    return d.toISOString().slice(0, 10);
  });
}

function buildForecast({ startISO, days, tmax, rain, dailyWind, dailyGust, hourlySpikes = {}, omitDailyGustArray = false }) {
  const time = dateRange(startISO, days);
  const daily = {
    time,
    temperature_2m_max: time.map(() => tmax),
    precipitation_sum: time.map(() => rain),
    windspeed_10m_max: time.map((_, i) => dailyWind[i] ?? dailyWind[dailyWind.length - 1]),
  };
  if (!omitDailyGustArray) {
    daily.windgusts_10m_max = time.map((_, i) => dailyGust[i] ?? dailyGust[dailyGust.length - 1]);
  }

  const spikedIdx = Object.keys(hourlySpikes).map(Number);
  if (spikedIdx.length === 0) return { daily };

  const hourlyTime = [];
  const hourlyWind = [];
  const hourlyGust = [];
  const hourlyRain = [];
  for (const i of spikedIdx) {
    const date = time[i];
    const spike = hourlySpikes[i];
    for (let h = 0; h < 24; h++) {
      hourlyTime.push(`${date}T${String(h).padStart(2, "0")}:00`);
      const atSpike = h === spike.hour;
      hourlyWind.push(atSpike ? spike.wind : 0);
      hourlyGust.push(atSpike ? spike.gust : 0);
      hourlyRain.push(0);
    }
  }
  return {
    daily,
    hourly: { time: hourlyTime, windspeed_10m: hourlyWind, windgusts_10m: hourlyGust, precipitation: hourlyRain },
  };
}

// Ticket #518A note: appends full-day, flat-valid hourly coverage (5 m/s
// wind, 6 m/s gust, every hour) for every date in `daily.time`, so SCORING
// stays available via the hourly path regardless of whatever the RAW
// `daily.windspeed_10m_max`/`windgusts_10m_max` fields carry. Several
// tests below deliberately make the raw daily field invalid/missing to
// exercise #517's own raw-caution completeness signal — this must not
// also trigger #518A's separate, unrelated scoring-unavailable exclusion
// (candidate skipped / base neutral marker), which is the real, intended
// #518A behavior exercised in its own dedicated test file.
function withScoringHourlyCoverage(forecast) {
  const dates = Array.isArray(forecast?.daily?.time) ? forecast.daily.time : [];
  const hourlyTime = [];
  const hourlyWind = [];
  const hourlyGust = [];
  const hourlyRain = [];
  for (const date of dates) {
    for (let h = 0; h < 24; h++) {
      hourlyTime.push(`${date}T${String(h).padStart(2, "0")}:00`);
      hourlyWind.push(5);
      hourlyGust.push(6);
      hourlyRain.push(0);
    }
  }
  return {
    ...forecast,
    hourly: { time: hourlyTime, windspeed_10m: hourlyWind, windgusts_10m: hourlyGust, precipitation: hourlyRain },
  };
}

const START = "2026-07-02";
const DAYS = 3;
const BASE_SITE = { id: "base", name: "Base", lat: 64.145, lon: -21.875 };

function candidateSite(id, name, latOffset = 0.03) {
  return { id, name, lat: 64.145 + latOffset, lon: -21.875 };
}

function runEngine(campsites, forecastMap, opts = {}) {
  return relocationEngine({
    baseSiteId: BASE_SITE.id,
    radiusKm: 50,
    startDateISO: START,
    days: DAYS,
    campsites: [BASE_SITE, ...campsites],
    forecastMap,
    ...opts,
  });
}

// Calm, favorable base (no hourly) — unaffected by anything below.
const BASE_CALM_FORECAST = buildForecast({ startISO: START, days: 10, tmax: 14, rain: 0, dailyWind: [5], dailyGust: [6] });
// Worse base (rainy/cold) — used where the candidate needs a clear score
// advantage so the ONLY open question is whether a caution/cap intervenes.
const BASE_WORSE_FORECAST = buildForecast({ startISO: START, days: 10, tmax: 6, rain: 6, dailyWind: [5], dailyGust: [6] });

describe("relocationEngine — #517 raw cautions: raw18 day/night now triggers the SAME wind tier; weighted score stays 8.1-vs-18", () => {
  it("full valid raw18 at 03:00 and at 12:00 both now show a high wind warning; the weighted scoring windMax still differs (8.1 vs 18)", () => {
    const night = candidateSite("night", "NightSpike");
    const day = candidateSite("day", "DaySpike");
    const common = { startISO: START, days: 10, tmax: 14, rain: 0, dailyWind: new Array(10).fill(5), dailyGust: new Array(10).fill(6) };
    common.dailyWind[0] = 18;
    common.dailyGust[0] = 22;

    const out = runEngine([night, day], {
      [BASE_SITE.id]: BASE_WORSE_FORECAST,
      [night.id]: buildForecast({ ...common, hourlySpikes: { 0: { hour: 3, wind: 18, gust: 22 } } }),
      [day.id]: buildForecast({ ...common, hourlySpikes: { 0: { hour: 12, wind: 18, gust: 22 } } }),
    });

    const nightRow = out.ranked.find((r) => r.siteId === "night");
    const dayRow = out.ranked.find((r) => r.siteId === "day");

    // Raw caution basis: SAME high wind warning either way now.
    expect(nightRow.windowDays[0].windMaxRaw).toBe(18);
    expect(dayRow.windowDays[0].windMaxRaw).toBe(18);
    expect(nightRow.windowDays[0].warnings.some((w) => w.type === "wind" && w.level === "high")).toBe(true);
    expect(dayRow.windowDays[0].warnings.some((w) => w.type === "wind" && w.level === "high")).toBe(true);

    // Weighted scoring input (legacy windMax) is UNCHANGED and still differs by hour.
    expect(nightRow.windowDays[0].windMax).toBe(8.1);
    expect(dayRow.windowDays[0].windMax).toBe(18);

    // Both now equally hazard-blocked (same raw tier) -> same final per-row outcome.
    expect(nightRow.hazardBlocked).toBe(dayRow.hazardBlocked);
    expect(nightRow.recommendation).toBe(dayRow.recommendation);
  });

  it("scoring totals/penalties/points are numerically IDENTICAL to the unmodified-score baseline for the same input (score formula untouched)", () => {
    const night = candidateSite("night", "NightSpike");
    const common = { startISO: START, days: 10, tmax: 14, rain: 0, dailyWind: new Array(10).fill(5), dailyGust: new Array(10).fill(6) };
    common.dailyWind[0] = 18;
    common.dailyGust[0] = 22;
    const forecast = buildForecast({ ...common, hourlySpikes: { 0: { hour: 3, wind: 18, gust: 22 } } });

    const out = runEngine([night], { [BASE_SITE.id]: BASE_WORSE_FORECAST, [night.id]: forecast });
    const row = out.ranked.find((r) => r.siteId === "night");

    // Hand-computed baseline (same values independently verified in the
    // parent #517 audit's own A2 case): weighted windMax=8.1 -> windPen=1
    // (summer, 8.1<=10). basePts(14,summer)=8. No rain/gust penalty.
    expect(row.windowDays[0].windPen).toBe(1);
    expect(row.windowDays[0].basePts).toBe(8);
    expect(row.windowDays[0].rainPen).toBe(0);
    // points/pointsRaw are untouched by the new raw caution fields.
    expect(typeof row.windowDays[0].points).toBe("number");
    expect(typeof row.windowDays[0].pointsRaw).toBe("number");
  });
});

describe("relocationEngine — #517 raw cautions: severe-night 25/27 no-change control, sub-severe 21.9/27.9 new caution", () => {
  it("severe 25/27: wind tier 'high' either basis (no change); gust tier differs (warn vs high) but overall hazard-block outcome is identical", () => {
    const severe = candidateSite("severe", "SevereNight");
    const common = { startISO: START, days: 10, tmax: 14, rain: 0, dailyWind: new Array(10).fill(5), dailyGust: new Array(10).fill(6) };
    common.dailyWind[0] = 25;
    common.dailyGust[0] = 27;
    const out = runEngine([severe], {
      [BASE_SITE.id]: BASE_WORSE_FORECAST,
      [severe.id]: buildForecast({ ...common, hourlySpikes: { 0: { hour: 3, wind: 25, gust: 27 } } }),
    });
    const row = out.ranked.find((r) => r.siteId === "severe");
    expect(row.windowDays[0].windMaxRaw).toBe(25);
    expect(row.windowDays[0].windGustRaw).toBe(27);
    expect(row.windowDays[0].warnings.some((w) => w.type === "wind" && w.level === "high")).toBe(true);
    expect(row.windowDays[0].warnings.find((w) => w.type === "gust").level).toBe("high"); // raw gust 27 >= gustHigh 24
    expect(row.hazardBlocked).toBe(true);
    expect(row.recommendation).toBe("stay");
  });

  it("sub-severe 21.9/27.9 (just under the 22/28 severity floor): the raw basis now catches a high hazard the weighted basis completely missed", () => {
    const subsevere = candidateSite("subsevere", "SubSevereNight");
    const common = { startISO: START, days: 10, tmax: 14, rain: 0, dailyWind: new Array(10).fill(5), dailyGust: new Array(10).fill(6) };
    common.dailyWind[0] = 21.9;
    common.dailyGust[0] = 27.9;
    const out = runEngine([subsevere], {
      [BASE_SITE.id]: BASE_WORSE_FORECAST,
      [subsevere.id]: buildForecast({ ...common, hourlySpikes: { 0: { hour: 3, wind: 21.9, gust: 27.9 } } }),
    });
    const row = out.ranked.find((r) => r.siteId === "subsevere");
    expect(row.windowDays[0].windMaxRaw).toBe(21.9);
    expect(row.windowDays[0].windGustRaw).toBe(27.9);
    // Raw basis: both axes now "high" (21.9>=18, 27.9>=24).
    expect(row.windowDays[0].warnings.some((w) => w.type === "wind" && w.level === "high")).toBe(true);
    expect(row.windowDays[0].warnings.some((w) => w.type === "gust" && w.level === "high")).toBe(true);
    // The weighted scoring input is still the heavily night-discounted value, unchanged.
    expect(Number(row.windowDays[0].windMax.toFixed(3))).toBe(9.855);
    // This is now hazard-blocked, where the pre-#517 weighted basis showed NO warning at all.
    expect(row.hazardBlocked).toBe(true);
    expect(row.recommendation).toBe("stay");
  });

  it("configured threshold override: a custom windHigh raises the bar, read from getHazardsConfig overrides, not a guessed literal", () => {
    const candidate = candidateSite("custom", "CustomThreshold");
    const common = { startISO: START, days: 10, tmax: 14, rain: 0, dailyWind: new Array(10).fill(5), dailyGust: new Array(10).fill(6) };
    common.dailyWind[0] = 19; // >= default windHigh 18, but < a custom 20
    const forecast = buildForecast({ ...common, hourlySpikes: { 0: { hour: 3, wind: 19, gust: 10 } } });

    const defaultOut = runEngine([candidate], { [BASE_SITE.id]: BASE_WORSE_FORECAST, [candidate.id]: forecast });
    const defaultRow = defaultOut.ranked.find((r) => r.siteId === "custom");
    expect(defaultRow.windowDays[0].warnings.some((w) => w.type === "wind" && w.level === "high")).toBe(true);

    const customOut = runEngine(
      [candidate],
      { [BASE_SITE.id]: BASE_WORSE_FORECAST, [candidate.id]: forecast },
      { config: { hazards: { windHigh: 20 } } }
    );
    const customRow = customOut.ranked.find((r) => r.siteId === "custom");
    expect(customRow.windowDays[0].warnings.some((w) => w.type === "wind" && w.level === "high")).toBe(false);
    expect(customRow.windowDays[0].warnings.some((w) => w.type === "wind" && w.level === "warn")).toBe(true);
  });

  it("wind and gust axes are independently sourced from their own raw fields, never substituted for each other", () => {
    const candidate = candidateSite("distinct", "DistinctAxes");
    const common = { startISO: START, days: 10, tmax: 14, rain: 0, dailyWind: new Array(10).fill(5), dailyGust: new Array(10).fill(6) };
    common.dailyWind[0] = 2; // calm wind
    common.dailyGust[0] = 25; // high gust
    const out = runEngine([candidate], {
      [BASE_SITE.id]: BASE_WORSE_FORECAST,
      [candidate.id]: buildForecast({ ...common, hourlySpikes: { 0: { hour: 12, wind: 2, gust: 25 } } }),
    });
    const row = out.ranked.find((r) => r.siteId === "distinct");
    expect(row.windowDays[0].warnings.some((w) => w.type === "wind")).toBe(false);
    expect(row.windowDays[0].warnings.find((w) => w.type === "gust").level).toBe("high");
  });

  it("real 0 on both axes is a valid, complete, non-hazardous caution value, never treated as missing", () => {
    const candidate = candidateSite("calm0", "TrueCalm");
    const out = runEngine([candidate], {
      [BASE_SITE.id]: BASE_WORSE_FORECAST,
      [candidate.id]: buildForecast({ startISO: START, days: 10, tmax: 14, rain: 0, dailyWind: [0], dailyGust: [0] }),
    });
    const row = out.ranked.find((r) => r.siteId === "calm0");
    expect(row.windowDays.every((d) => d.windMaxRaw === 0 && d.windGustRaw === 0)).toBe(true);
    expect(row.windowDays.every((d) => d.warnings.length === 0)).toBe(true);
    expect(row.baseWindCautionComplete).toBe(true);
    expect(row.candidateWindCautionComplete).toBe(true);
    expect(row.windCautionIncomplete).toBe(false);
  });
});

describe("relocationEngine — #517 raw cautions: completeness, invalid values, missing/duplicate dates, no silent fallback", () => {
  it("no hourly at all (daily-only fallback) is already complete raw caution data", () => {
    const candidate = candidateSite("fallback", "DailyFallback");
    const out = runEngine([candidate], {
      [BASE_SITE.id]: BASE_WORSE_FORECAST,
      [candidate.id]: buildForecast({ startISO: START, days: 10, tmax: 14, rain: 0, dailyWind: [22], dailyGust: [27] }),
    });
    const row = out.ranked.find((r) => r.siteId === "fallback");
    expect(row.candidateWindCautionComplete).toBe(true);
    expect(row.windCautionIncomplete).toBe(false);
  });

  it("the requested window's LAST day missing its daily wind -> incomplete; an invalid value on an irrelevant LATER day does not matter", () => {
    const shortWindow = candidateSite("shortwindow", "ShortWindow");
    const time = dateRange(START, 10);
    const dailyMissingLast = {
      time,
      temperature_2m_max: time.map(() => 14),
      precipitation_sum: time.map(() => 0),
      windspeed_10m_max: time.map((_, i) => (i === 2 ? null : 5)), // day index 2 is the 3rd (last requested) day
      windgusts_10m_max: time.map(() => 6),
    };
    const out = runEngine([shortWindow], {
      [BASE_SITE.id]: BASE_WORSE_FORECAST,
      [shortWindow.id]: withScoringHourlyCoverage({ daily: dailyMissingLast }),
    });
    const row = out.ranked.find((r) => r.siteId === "shortwindow");
    expect(row.candidateWindCautionComplete).toBe(false);
    expect(row.windCautionIncomplete).toBe(true);

    // Converse: day index 3 (the 4th day, OUTSIDE the 3-day window) is invalid -> irrelevant.
    const dailyInvalidLater = {
      ...dailyMissingLast,
      windspeed_10m_max: time.map((_, i) => (i === 3 ? null : 5)),
    };
    const out2 = runEngine([shortWindow], {
      [BASE_SITE.id]: BASE_WORSE_FORECAST,
      [shortWindow.id]: withScoringHourlyCoverage({ daily: dailyInvalidLater }),
    });
    const row2 = out2.ranked.find((r) => r.siteId === "shortwindow");
    expect(row2.candidateWindCautionComplete).toBe(true);
    expect(row2.windCautionIncomplete).toBe(false);
  });

  it.each([
    ["null", null],
    ["undefined", undefined],
    ["string", "18"],
    ["boolean", true],
    ["NaN", NaN],
    ["Infinity", Infinity],
    ["negative", -1],
  ])("invalid daily windMax value (%s) makes the window incomplete, never coerced into a warning or a fallback", (_label, badValue) => {
    const candidate = candidateSite("invalid", "InvalidAxis");
    const time = dateRange(START, 3);
    const daily = {
      time,
      temperature_2m_max: time.map(() => 14),
      precipitation_sum: time.map(() => 0),
      windspeed_10m_max: [badValue, 5, 5],
      windgusts_10m_max: [6, 6, 6],
    };
    const out = runEngine([candidate], {
      [BASE_SITE.id]: BASE_WORSE_FORECAST,
      [candidate.id]: withScoringHourlyCoverage({ daily }),
    });
    const row = out.ranked.find((r) => r.siteId === "invalid");
    expect(row.windowDays[0].windMaxRaw).toBeNull();
    expect(row.windowDays[0].warnings.some((w) => w.type === "wind")).toBe(false);
    expect(row.candidateWindCautionComplete).toBe(false);
  });

  it("a duplicate date in daily.time makes that date's raw caution unavailable (never positionally substituted)", () => {
    const candidate = candidateSite("dup", "DuplicateDate");
    const time = dateRange(START, 3);
    const daily = {
      time: [time[0], time[0], time[1]], // day0 duplicated, day2 (the 3rd requested day) never present
      temperature_2m_max: [14, 14, 14],
      precipitation_sum: [0, 0, 0],
      windspeed_10m_max: [10, 20, 5],
      windgusts_10m_max: [6, 6, 6],
    };
    const out = runEngine([candidate], {
      [BASE_SITE.id]: BASE_WORSE_FORECAST,
      [candidate.id]: withScoringHourlyCoverage({ daily }),
    });
    const row = out.ranked.find((r) => r.siteId === "dup");
    // sliceWindow finds the FIRST occurrence of startDateISO by date match,
    // so windowDays[0] is still the duplicated date — but its raw caution
    // must be unavailable (ambiguous), not silently the first or last value.
    expect(row.windowDays[0].windMaxRaw).toBeNull();
  });

  it("an hourly-valid day with a MISSING daily wind field never falls back to the hourly-derived weighted value for the raw caution", () => {
    const candidate = candidateSite("hourlyonly", "HourlyOnlyNoDailyField");
    const time = dateRange(START, 3);
    const daily = {
      time,
      temperature_2m_max: [14, 14, 14],
      precipitation_sum: [0, 0, 0],
      // windspeed_10m_max entirely absent from `daily`
      windgusts_10m_max: [6, 6, 6],
    };
    // Hourly covers ALL 3 requested days (not just day0) so days1-2 also
    // stay scoring-available under #518A — this test is specifically about
    // day0's raw-vs-weighted distinction, not about #518A's exclusion.
    const hourlyTime = [];
    const hourlyWind = [];
    const hourlyGust = [];
    const hourlyRain = [];
    for (const date of time) {
      for (let h = 0; h < 24; h++) {
        hourlyTime.push(`${date}T${String(h).padStart(2, "0")}:00`);
        hourlyWind.push(date === time[0] ? 20 : 5); // day0 real spike; other days a calm filler
        hourlyGust.push(date === time[0] ? 10 : 6);
        hourlyRain.push(0);
      }
    }
    const out = runEngine([candidate], {
      [BASE_SITE.id]: BASE_WORSE_FORECAST,
      [candidate.id]: { daily, hourly: { time: hourlyTime, windspeed_10m: hourlyWind, windgusts_10m: hourlyGust, precipitation: hourlyRain } },
    });
    const row = out.ranked.find((r) => r.siteId === "hourlyonly");
    expect(typeof row.windowDays[0].windMax).toBe("number"); // the WEIGHTED scoring input is still derived from hourly, as before
    expect(row.windowDays[0].windMax).toBeGreaterThan(0);
    expect(row.windowDays[0].windMaxRaw).toBeNull(); // the raw CAUTION field never borrows the hourly-derived value
    expect(row.candidateWindCautionComplete).toBe(false);
  });
});

describe("relocationEngine — #517 raw cautions: unknown data never fabricates an improvement or a rough-weather streak", () => {
  it("a known high warning on one day plus an unknown (incomplete) OTHER day still retains the known high warning", () => {
    const candidate = candidateSite("mixedknown", "KnownHighPlusUnknown");
    const time = dateRange(START, 3);
    const daily = {
      time,
      temperature_2m_max: [14, 14, 14],
      precipitation_sum: [0, 0, 0],
      windspeed_10m_max: [20, null, 5], // day0 known high, day1 unknown
      windgusts_10m_max: [10, 6, 6],
    };
    const out = runEngine([candidate], {
      [BASE_SITE.id]: BASE_WORSE_FORECAST,
      [candidate.id]: withScoringHourlyCoverage({ daily }),
    });
    const row = out.ranked.find((r) => r.siteId === "mixedknown");
    expect(row.windowDays[0].warnings.some((w) => w.type === "wind" && w.level === "high")).toBe(true); // retained
    expect(row.windowDays[1].warnings.length).toBe(0); // unknown day: no warning, no fabricated calm claim either
    expect(row.candidateWindCautionComplete).toBe(false); // window-level: incomplete
  });

  it("base's own unknown (incomplete) caution data cannot fabricate hazardImproved by comparing a known candidate warning against an empty base set", () => {
    const candidate = candidateSite("improve", "KnownImprovement");
    const time = dateRange(START, 3);
    // Candidate: calm every day (would look "improved" vs a hypothetically-warned base).
    const candidateDaily = {
      time,
      temperature_2m_max: [14, 14, 14],
      precipitation_sum: [0, 0, 0],
      windspeed_10m_max: [2, 2, 2],
      windgusts_10m_max: [3, 3, 3],
    };
    // Base: incomplete raw caution data (one day missing) -- even though,
    // if it WERE complete, it might show a real warning.
    const baseDaily = {
      time: dateRange(START, 10),
      temperature_2m_max: new Array(10).fill(6),
      precipitation_sum: new Array(10).fill(6),
      windspeed_10m_max: Array.from({ length: 10 }, (_, i) => (i === 0 ? null : 20)),
      windgusts_10m_max: new Array(10).fill(6),
    };
    const out = runEngine([candidate], {
      [BASE_SITE.id]: withScoringHourlyCoverage({ daily: baseDaily }),
      [candidate.id]: { daily: candidateDaily },
    });
    const row = out.ranked.find((r) => r.siteId === "improve");
    expect(row.baseWindCautionComplete).toBe(false);
    expect(row.hazardImproved).toBe(false); // forced false -- never fabricated from the incomplete base window
    expect(row.windCautionIncomplete).toBe(true);
  });

  it("unknown caution data caps an otherwise-MOVE-worthy result to CONSIDER with the explicit flag set, and recommendationRank is recomputed (never stays ranked as MOVE internally)", () => {
    const candidate = candidateSite("capped", "CappedMove");
    const time = dateRange(START, 3);
    const daily = {
      time,
      temperature_2m_max: [14, 14, 14], // strong temp/rain advantage over BASE_WORSE_FORECAST
      precipitation_sum: [0, 0, 0],
      windspeed_10m_max: [5, null, 5], // day1 incomplete
      windgusts_10m_max: [6, 6, 6],
    };
    const out = runEngine([candidate], {
      [BASE_SITE.id]: BASE_WORSE_FORECAST,
      [candidate.id]: withScoringHourlyCoverage({ daily }),
    });
    const row = out.ranked.find((r) => r.siteId === "capped");
    expect(row.windCautionIncomplete).toBe(true);
    expect(row.recommendation).toBe("consider"); // capped from what would otherwise be "move"
    expect(row.recommendationRank).toBe(2); // the SAME rank "consider" already uses elsewhere, not a stale MOVE rank (3)
  });

  it("an existing STRONGER known blocker (candidate-only high hazard -> STAY) is preserved as-is, not merely capped to CONSIDER", () => {
    const candidate = candidateSite("blocked", "KnownBlockerWins");
    const time = dateRange(START, 3);
    const daily = {
      time,
      temperature_2m_max: [14, 14, 14],
      precipitation_sum: [0, 0, 0],
      windspeed_10m_max: [25, null, 5], // day0 known HIGH (candidate-only, base calm), day1 unknown
      windgusts_10m_max: [10, 6, 6],
    };
    const out = runEngine([candidate], {
      [BASE_SITE.id]: BASE_WORSE_FORECAST,
      [candidate.id]: withScoringHourlyCoverage({ daily }),
    });
    const row = out.ranked.find((r) => r.siteId === "blocked");
    expect(row.windCautionIncomplete).toBe(true); // data is ALSO incomplete
    expect(row.hazardBlocked).toBe(true);
    expect(row.hazardBlockMode).toBe("stay"); // the stronger known blocker wins, not merely "consider"
    expect(row.recommendation).toBe("stay");
  });

  it("unknown data does not manufacture a rough-weather streak: an incomplete day contributes no warning at all, so it cannot extend a contiguous warned-day count", () => {
    const candidate = candidateSite("nostreak", "NoFabricatedStreak");
    const time = dateRange(START, 3);
    const daily = {
      time,
      temperature_2m_max: [14, 14, 14],
      precipitation_sum: [0, 0, 0],
      windspeed_10m_max: [null, 15, 15], // day0 unknown, days1-2 real warn-level
      windgusts_10m_max: [6, 6, 6],
    };
    const out = runEngine([candidate], {
      [BASE_SITE.id]: BASE_WORSE_FORECAST,
      [candidate.id]: withScoringHourlyCoverage({ daily }),
    });
    const row = out.ranked.find((r) => r.siteId === "nostreak");
    // Only days1-2 (2 real warn days) count toward the rough window, not 3.
    expect(row.roughWeatherWindow.dayCount).toBe(2);
  });
});

describe("relocationEngine — #517 raw cautions: return fields agree, rough-window rules still work, raw-hourly narrative stays independent", () => {
  it("windowDays/explain.candidates/explain.base all expose the same windMaxRaw/windGustRaw/warnings for the same date, and baseSiteWarnings matches explain.base's own warnings", () => {
    const candidate = candidateSite("agree", "FieldsAgree");
    const time = dateRange(START, 3);
    const candidateDaily = { time, temperature_2m_max: [14, 14, 14], precipitation_sum: [0, 0, 0], windspeed_10m_max: [20, 5, 5], windgusts_10m_max: [10, 6, 6] };
    const baseDaily = { time: dateRange(START, 10), temperature_2m_max: new Array(10).fill(6), precipitation_sum: new Array(10).fill(6), windspeed_10m_max: new Array(10).fill(20), windgusts_10m_max: new Array(10).fill(10) };

    const out = runEngine([candidate], { [BASE_SITE.id]: { daily: baseDaily }, [candidate.id]: { daily: candidateDaily } });
    const row = out.ranked.find((r) => r.siteId === "agree");
    const explainRow = out.explain.candidates["agree"];

    expect(row.windowDays[0].windMaxRaw).toBe(20);
    expect(explainRow.windowDays[0].windMaxRaw).toBe(20);
    expect(row.windowDays[0].warnings).toEqual(explainRow.windowDays[0].warnings);

    // Base's own warnings (baseSiteWarnings, attached per date) must match
    // what explain.base's own windowDays independently compute for the same date.
    const baseExplainDay = out.explain.base.windowDays.find((d) => d.date === row.windowDays[0].date);
    expect(row.windowDays[0].baseSiteWarnings).toEqual(baseExplainDay.warnings);
    expect(out.explain.base.windCautionComplete).toBe(true);
  });

  it("the real original rough-weather-window veto (Ticket #168) still works unchanged, now fed by raw-basis warnings", () => {
    const candidate = candidateSite("roughreal", "RealRoughWindowRaw");
    const time = dateRange(START, 3);
    const daily = {
      time,
      temperature_2m_max: [14, 14, 14],
      precipitation_sum: [0, 0, 0],
      windspeed_10m_max: [5, 15, 15], // 2-day raw warn streak starting day1 (not immediate)
      windgusts_10m_max: [6, 6, 6],
    };
    const out = runEngine([candidate], { [BASE_SITE.id]: BASE_WORSE_FORECAST, [candidate.id]: { daily } });
    const row = out.ranked.find((r) => r.siteId === "roughreal");
    expect(row.roughWeatherWindow.dayCount).toBe(2);
    expect(row.recommendation).toBe("consider"); // downgraded from move by the (unmodified) #168 veto logic
  });

  it("a base-also-warned control: base has an equal-length raw-basis warned window, so the veto does not fire", () => {
    const candidate = candidateSite("sharedraw", "SharedRawWarning");
    const time = dateRange(START, 3);
    const candidateDaily = { time, temperature_2m_max: [14, 14, 14], precipitation_sum: [0, 0, 0], windspeed_10m_max: [5, 15, 15], windgusts_10m_max: [6, 6, 6] };
    // Base ALSO has a 2-day raw warn window, on the SAME dates as the
    // candidate's window (the veto compares warned-day counts within the
    // requested window's own dates, not the base's whole forecast range).
    const baseTime = dateRange(START, 10);
    const baseWind = new Array(10).fill(5);
    baseWind[1] = 15;
    baseWind[2] = 15;
    const baseDaily = { time: baseTime, temperature_2m_max: new Array(10).fill(6), precipitation_sum: new Array(10).fill(6), windspeed_10m_max: baseWind, windgusts_10m_max: new Array(10).fill(6) };

    const out = runEngine([candidate], { [BASE_SITE.id]: { daily: baseDaily }, [candidate.id]: { daily: candidateDaily } });
    const row = out.ranked.find((r) => r.siteId === "sharedraw");
    expect(row.roughWeatherWindow.dayCount).toBe(2);
    expect(row.recommendation).toBe("move"); // NOT downgraded -- base is equally (not more) warned
  });

  it("detectHazardWindow's raw-hourly narrative input stays entirely independent of the new raw-basis warnings (reads hourly directly, never windMaxRaw)", () => {
    const candidate = candidateSite("narrative", "IndependentNarrative");
    const time = dateRange(START, 3);
    // Daily raw caution: calm every day (no warnings at all).
    const daily = { time, temperature_2m_max: [14, 14, 14], precipitation_sum: [0, 0, 0], windspeed_10m_max: [2, 2, 2], windgusts_10m_max: [3, 3, 3] };
    // But the hourly series has its own independent 3-hour hazard streak.
    const hourlyTime = [];
    const hourlyWind = [];
    const hourlyGust = [];
    const hourlyRain = [];
    for (let h = 0; h < 6; h++) {
      hourlyTime.push(`${time[0]}T0${h}:00`);
      hourlyWind.push(h < 3 ? 16 : 2);
      hourlyGust.push(2);
      hourlyRain.push(0);
    }
    const out = runEngine([candidate], {
      [BASE_SITE.id]: BASE_WORSE_FORECAST,
      [candidate.id]: { daily, hourly: { time: hourlyTime, windspeed_10m: hourlyWind, windgusts_10m: hourlyGust, precipitation: hourlyRain } },
    });
    const row = out.ranked.find((r) => r.siteId === "narrative");
    expect(row.windowDays.every((d) => d.warnings.length === 0)).toBe(true); // raw daily caution: no warnings
    expect(row.hazardWindow?.type).toBe("roughWeather"); // but the SEPARATE raw-hourly narrative input still fires
  });
});

describe("relocationEngine — #517 raw cautions: multi-candidate engine case", () => {
  it("complete high-raw candidate, complete calm alternative, and an incomplete candidate: the comparator legitimately chooses among the new verdicts, no ineligible radius candidate, no internal MOVE rank survives the unknown cap", () => {
    const highRaw = candidateSite("highraw", "HighRawCandidate", 0.02);
    const calm = candidateSite("calmalt", "CalmAlternative", 0.03);
    const incomplete = candidateSite("incomplete", "IncompleteCandidate", 0.04);
    const farAway = candidateSite("far", "OutOfRadius", 5); // ~555km away, excluded by radiusKm=50

    const time = dateRange(START, 3);
    const highRawDaily = { time, temperature_2m_max: [14, 14, 14], precipitation_sum: [0, 0, 0], windspeed_10m_max: [25, 5, 5], windgusts_10m_max: [27, 6, 6] };
    const calmDaily = { time, temperature_2m_max: [14, 14, 14], precipitation_sum: [0, 0, 0], windspeed_10m_max: [3, 3, 3], windgusts_10m_max: [4, 4, 4] };
    const incompleteDaily = { time, temperature_2m_max: [14, 14, 14], precipitation_sum: [0, 0, 0], windspeed_10m_max: [5, null, 5], windgusts_10m_max: [6, 6, 6] };
    const farDaily = { time, temperature_2m_max: [20, 20, 20], precipitation_sum: [0, 0, 0], windspeed_10m_max: [1, 1, 1], windgusts_10m_max: [1, 1, 1] };

    const out = runEngine([highRaw, calm, incomplete, farAway], {
      [BASE_SITE.id]: BASE_WORSE_FORECAST,
      [highRaw.id]: { daily: highRawDaily },
      [calm.id]: { daily: calmDaily },
      // Ticket #518A: hourly coverage keeps this candidate's SCORING
      // complete (so #517's own cap — present in ranked, recommendation
      // downgraded — is what's being exercised here, not #518A's separate
      // exclusion-from-ranked behavior, which has its own dedicated tests).
      [incomplete.id]: withScoringHourlyCoverage({ daily: incompleteDaily }),
      [farAway.id]: { daily: farDaily },
    });

    expect(out.debug.candidatesPreselected).toBe(3); // the far site never even reaches scoring
    expect(out.ranked.map((r) => r.siteId).includes("far")).toBe(false);

    const highRawRow = out.ranked.find((r) => r.siteId === "highraw");
    const calmRow = out.ranked.find((r) => r.siteId === "calmalt");
    const incompleteRow = out.ranked.find((r) => r.siteId === "incomplete");

    expect(highRawRow.hazardBlocked).toBe(true);
    expect(highRawRow.recommendation).toBe("stay");
    expect(calmRow.recommendation).toBe("move");
    expect(incompleteRow.windCautionIncomplete).toBe(true);
    expect(incompleteRow.recommendation).not.toBe("move"); // the unknown cap applied, never internally ranked as move
    expect(incompleteRow.recommendationRank).toBeLessThan(3);

    // The calm, complete, genuinely-better alternative legitimately wins best pick.
    expect(out.bestSiteId).toBe("calmalt");
    expect(out.verdict).toBe("MOVE");
    expect(out.windCautionIncomplete).toBe(false); // the SELECTED result itself is complete
  });
});

describe("decideCandidate — #517 direct-call compatibility (windCautionIncomplete defaults to false)", () => {
  it("omitting windCautionIncomplete entirely behaves exactly as before this ticket (old hand fixtures keep their original expected branch)", () => {
    const windowDays = [
      { date: "2026-03-20", points: 8.4, baseSitePoints: 5.5, warnings: [], baseSiteWarnings: [] },
      { date: "2026-03-21", points: 8.1, baseSitePoints: 5.3, warnings: [], baseSiteWarnings: [] },
      { date: "2026-03-22", points: 4.8, baseSitePoints: 4.3, warnings: [], baseSiteWarnings: [] },
    ];
    const result = decideCandidate({ windowDays, deltaVsBase: 3, distanceKm: 20 });
    expect(result.windCautionIncomplete).toBe(false);
    expect(result.recommendation).toBe("move");
  });

  it("explicitly passing windCautionIncomplete:true caps an otherwise-move result to consider", () => {
    const windowDays = [
      { date: "2026-03-20", points: 8.4, baseSitePoints: 5.5, warnings: [], baseSiteWarnings: [] },
      { date: "2026-03-21", points: 8.1, baseSitePoints: 5.3, warnings: [], baseSiteWarnings: [] },
      { date: "2026-03-22", points: 4.8, baseSitePoints: 4.3, warnings: [], baseSiteWarnings: [] },
    ];
    const result = decideCandidate({ windowDays, deltaVsBase: 3, distanceKm: 20, windCautionIncomplete: true });
    expect(result.recommendation).toBe("consider");
    expect(result.windCautionIncomplete).toBe(true);
  });
});
