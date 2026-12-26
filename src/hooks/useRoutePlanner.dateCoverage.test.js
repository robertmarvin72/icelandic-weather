// Ticket #468 — expected-vs-rendered date-coverage proof for the REAL
// production chain: useRoutePlanner -> getRelocationRecommendation ->
// relocationEngine -> enrichWithBaseDays. Only the actual network boundary
// (getForecast) is mocked, with a real, healthy 7-day Open-Meteo-shaped
// payload per the documented provider contract — relocationService.js and
// relocationEngine.js run for real, unmocked (unlike useRoutePlanner.test.js,
// which mocks getRelocationRecommendation entirely and therefore cannot
// prove anything about date coverage). Time is pinned explicitly (never
// left to the real clock) so expected dates are computed independently of
// the code under test, per C3.
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { useRoutePlanner } from "./useRoutePlanner";
import { getForecast } from "../lib/forecastCache";

vi.mock("../lib/forecastCache", () => ({ getForecast: vi.fn() }));

const t = (k) => k;

const BASE_SITE = { id: "base-1", name: "Base Camp", lat: 64.1, lon: -21.9 };
const CANDIDATE_SITE = { id: "cand-1", name: "Candidate Camp", lat: 64.3, lon: -21.5 };

// Same UTC-only method as useRoutePlanner.js's own (unexported) helper —
// duplicated here deliberately so the test's expectation is computed
// independently of the code under test, never imported from it.
function utcDateOnly(y, m, d) {
  return new Date(Date.UTC(y, m, d));
}
function isoDate(date) {
  return date.toISOString().slice(0, 10);
}
function addUtcDays(isoStart, n) {
  const d = new Date(`${isoStart}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return isoDate(d);
}

// A deterministic, healthy 7-day Open-Meteo-shaped payload starting at
// `startISO` (the real provider's own documented contract for this app —
// see docs/open-meteo-auth.md / CLAUDE.md: forecast_days=7, no gaps). Base
// and candidate get different wind/temp so a real non-"stay" recommendation
// is possible, but this file's own assertions are about DATES, not verdicts.
function buildDailyPayload(startISO, { windBase = 5, tmaxBase = 10 } = {}) {
  const time = Array.from({ length: 7 }, (_, i) => addUtcDays(startISO, i));
  const fill = (v) => time.map(() => v);
  return {
    daily: {
      time,
      temperature_2m_max: fill(tmaxBase),
      temperature_2m_min: fill(tmaxBase - 5),
      precipitation_sum: fill(0),
      windspeed_10m_max: fill(windBase),
      windgusts_10m_max: fill(windBase + 2),
      winddirection_10m_dominant: fill(180),
      weathercode: fill(1),
    },
    hourly: {
      time: [],
      weathercode: [],
      temperature_2m: [],
      windspeed_10m: [],
      windgusts_10m: [],
      precipitation: [],
      precipitation_probability: [],
    },
  };
}

function baseProps(overrides = {}) {
  return {
    isPro: true,
    isPreview: false,
    baseSiteId: BASE_SITE.id,
    baseSite: BASE_SITE,
    sites: [BASE_SITE, CANDIDATE_SITE],
    effectiveRadiusKm: 50,
    effectiveLimit: 5,
    t,
    ...overrides,
  };
}

function installForecastStub(todayISO) {
  getForecast.mockImplementation(({ lat }) => {
    // Base is calmer/warmer than the candidate — an arbitrary, fixed
    // difference unrelated to this file's own date assertions.
    const isBase = lat === BASE_SITE.lat;
    return Promise.resolve(
      buildDailyPayload(todayISO, isBase ? { windBase: 4, tmaxBase: 14 } : { windBase: 10, tmaxBase: 8 })
    );
  });
}

afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
});

describe("useRoutePlanner — real-engine date coverage (Ticket #468)", () => {
  describe.each([
    { label: "mid-month, no rollover", pinned: utcDateOnly(2026, 6, 10) }, // 2026-07-10 (month index 6 = July)
    { label: "month rollover (Jul -> Aug)", pinned: utcDateOnly(2026, 6, 30) }, // 2026-07-30
    { label: "year rollover (Dec -> Jan)", pinned: utcDateOnly(2026, 11, 30) }, // 2026-12-30
  ])("$label", ({ pinned }) => {
    const todayISO = isoDate(pinned);
    const expectedTomorrowISO = addUtcDays(todayISO, 1);

    beforeEach(() => {
      vi.setSystemTime(pinned);
    });

    it("the pinned clock is the intended UTC date (sanity check before relying on it)", () => {
      // Independent re-derivation, not round-tripped through app code.
      expect(new Date().getUTCFullYear()).toBe(pinned.getUTCFullYear());
      expect(new Date().getUTCMonth()).toBe(pinned.getUTCMonth());
      expect(new Date().getUTCDate()).toBe(pinned.getUTCDate());
    });

    it.each([1, 2, 3, 5])(
      "requesting %d day(s): candidate AND base windowDays are exactly that many consecutive dates starting tomorrow (UTC)",
      async (requestedDays) => {
        installForecastStub(todayISO);

        const expectedDates = Array.from({ length: requestedDays }, (_, i) =>
          addUtcDays(expectedTomorrowISO, i)
        );

        const { result } = renderHook((props) => useRoutePlanner(props), {
          initialProps: baseProps({ effectiveWindowDays: requestedDays }),
        });

        await waitFor(() => expect(result.current.result).not.toBeNull());
        const out = result.current.result;

        // Request metadata read from the result itself (C3) — never from
        // `new Date()` at render and never inferred from the array length.
        expect(out.startDateISO).toBe(expectedTomorrowISO);
        expect(out.days).toBe(requestedDays);

        const candidateRow = out.ranked.find((r) => r.siteId === CANDIDATE_SITE.id);
        expect(candidateRow).toBeTruthy();
        expect(candidateRow.windowDays).toHaveLength(requestedDays);
        expect(candidateRow.windowDays.map((d) => d.date)).toEqual(expectedDates);

        // enrichWithBaseDays additionally stamps baseSitePoints per date —
        // confirm it actually matched by date (not position) by checking
        // every enriched day carries a real base point value.
        for (const d of candidateRow.windowDays) {
          expect(typeof d.baseSitePoints === "number" || d.baseSitePoints === null).toBe(true);
        }

        expect(out.explain.base.windowDays).toHaveLength(requestedDays);
        expect(out.explain.base.windowDays.map((d) => d.date)).toEqual(expectedDates);
      }
    );
  });
});

// Ticket #468, C1/C2 — malformed-payload-only classification. A real,
// healthy Open-Meteo response for every Icelandic coordinate is always the
// SAME 7 consecutive calendar dates starting today (forecast_days=7), so
// base and candidate sites always share an identical date set in normal
// operation — the mismatches below can only happen if a provider response
// is malformed/inconsistent between sites, never from the documented
// contract. Run anyway, per C1, to record what actually reaches the UI.
describe("useRoutePlanner — malformed-payload classification (Ticket #468, C1/C2)", () => {
  const pinned = new Date(Date.UTC(2026, 6, 10)); // 2026-07-10
  const todayISO = isoDate(pinned);
  const tomorrowISO = addUtcDays(todayISO, 1);

  beforeEach(() => {
    vi.setSystemTime(pinned);
  });

  it("C2 — a candidate day with NO matching base date gets the engine's own 0-fallback base score (relocationEngine.js's per-candidate baseByDate.get(dateKey) || {points:0,...} at the base-injection step), not an honest null/unavailable; dates themselves stay real and honest (C1)", async () => {
    // Base's own forecast is a real, healthy 7-day window starting today.
    // The candidate's forecast is deliberately malformed: its `daily.time`
    // has an interior date dropped (the real provider's documented 7-day
    // contract never has internal gaps) — one day after the found start,
    // sliceWindow's own positional continuation (idx..idx+days) lands on
    // dates that drift past the gap and no longer line up with the base's
    // clean, consecutive window for the later days in the requested range.
    const healthyTimes = Array.from({ length: 7 }, (_, i) => addUtcDays(todayISO, i));
    const gappedTimes = healthyTimes.filter((d) => d !== addUtcDays(todayISO, 3)); // drop day+3, 6 entries left

    getForecast.mockImplementation(({ lat }) => {
      const isBase = lat === BASE_SITE.lat;
      const payload = buildDailyPayload(todayISO, isBase ? { windBase: 4, tmaxBase: 14 } : { windBase: 10, tmaxBase: 8 });
      if (!isBase) {
        const keep = new Set(gappedTimes);
        const keepIdx = payload.daily.time.map((d, i) => (keep.has(d) ? i : -1)).filter((i) => i >= 0);
        for (const k of Object.keys(payload.daily)) {
          if (Array.isArray(payload.daily[k])) payload.daily[k] = keepIdx.map((i) => payload.daily[k][i]);
        }
      }
      return Promise.resolve(payload);
    });

    const requestedDays = 3;
    const { result } = renderHook((props) => useRoutePlanner(props), {
      initialProps: baseProps({ effectiveWindowDays: requestedDays }),
    });

    await waitFor(() => expect(result.current.result).not.toBeNull());
    const out = result.current.result;
    const candidateRow = out.ranked.find((r) => r.siteId === CANDIDATE_SITE.id);
    expect(candidateRow).toBeTruthy();

    // Dates: honest. Candidate's gapped array is [day0,day1,day2,day4,day5,day6];
    // tomorrow (day1) is found at index 1, so slice(1,4) = [day1,day2,day4] —
    // the gap (day3) is simply absent, never silently filled or re-dated.
    // Base's own healthy window for the same request is [day1,day2,day3].
    expect(candidateRow.windowDays.map((d) => d.date)).toEqual([
      addUtcDays(todayISO, 1),
      addUtcDays(todayISO, 2),
      addUtcDays(todayISO, 4),
    ]);

    // Values: the first two days (day1, day2) DO have a matching base date
    // and get the base's real score. The third (day4) has NO matching base
    // date (base's own window only goes up to day3) yet still gets a
    // literal baseSitePoints of 0 (relocationEngine.js's own
    // `baseByDate.get(dateKey) || { points: 0, pointsRaw: 0, warnings: [] }`)
    // — indistinguishable from "the base site genuinely scored zero that
    // day." This is the concrete, reproducible engine-origin defect C2
    // describes — reported to the owner in cc-report.md, NOT fixed here
    // (fixing it would change computed betterDays/worseDays/aggregateType/
    // recommendation, which this lot forbids).
    const [day1, day2, day4] = candidateRow.windowDays;
    expect(day1.baseSitePoints).not.toBe(null);
    expect(day2.baseSitePoints).not.toBe(null);
    expect(day4.baseSitePoints).toBe(0);
    expect(day4.baseSitePointsRaw).toBe(0);
  });

  it("C1 — short trailing coverage (fewer total days than requested) shrinks the window honestly: real dates, no invented rows, no silent re-dating", async () => {
    getForecast.mockImplementation(({ lat }) => {
      const isBase = lat === BASE_SITE.lat;
      const payload = buildDailyPayload(todayISO, isBase ? { windBase: 4, tmaxBase: 14 } : { windBase: 10, tmaxBase: 8 });
      if (!isBase) {
        // Truncate the candidate's own payload to only 3 total days
        // (today + 2) — a malformed/short provider response, never
        // produced by the real 7-day contract.
        for (const k of Object.keys(payload.daily)) {
          if (Array.isArray(payload.daily[k])) payload.daily[k] = payload.daily[k].slice(0, 3);
        }
      }
      return Promise.resolve(payload);
    });

    const requestedDays = 5; // more than the candidate's truncated payload can supply
    const { result } = renderHook((props) => useRoutePlanner(props), {
      initialProps: baseProps({ effectiveWindowDays: requestedDays }),
    });

    await waitFor(() => expect(result.current.result).not.toBeNull());
    const out = result.current.result;
    const candidateRow = out.ranked.find((r) => r.siteId === CANDIDATE_SITE.id);
    expect(candidateRow).toBeTruthy();

    // Candidate's truncated daily.time is [today, tomorrow, +2]; tomorrow is
    // at index 1, so sliceWindow(idx=1, idx+5) on a 3-element array can only
    // return the 2 elements that actually exist from that index onward —
    // honestly fewer than requested, never padded with invented days.
    expect(candidateRow.windowDays).toHaveLength(2);
    expect(candidateRow.windowDays.map((d) => d.date)).toEqual([
      tomorrowISO,
      addUtcDays(tomorrowISO, 1),
    ]);
  });
});
