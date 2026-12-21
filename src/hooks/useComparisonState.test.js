// Ticket #516 — useComparisonState had no dedicated test file before this
// ticket (confirmed by search — only App.jsx/InstantComparison.jsx/
// RoutePlannerCard.jsx/HomeDecisionCard.jsx/.test.jsx reference the hook,
// none exercise it directly). These tests cover BOTH that the new additive
// `windDisplay` field is wired correctly AND that every pre-existing
// return field (best/currentMetrics/nearbyMetrics/strength/primaryKey/
// improvements/worseningsCount/isStrongOrDecent/scoreDiff/tier/
// showComparison/direction) is byte-for-byte unchanged for the same inputs.
import { describe, it, expect } from "vitest";
import { renderHook } from "@testing-library/react";
import { useComparisonState } from "./useComparisonState";

function day(date, windMax, windMaxDisplay) {
  return {
    date,
    tmax: 10,
    rain: 0,
    windMax,
    windMaxDisplay: windMaxDisplay !== undefined ? windMaxDisplay : windMax,
  };
}

const D1 = "2026-06-10";
const D2 = "2026-06-11";
const D3 = "2026-06-12";

const SITE = { id: "current-site", name: "Current Site", lat: 64, lon: -21 };
const NEARBY_SITE = { id: "nearby-site", name: "Nearby Site", lat: 64.1, lon: -21.1 };
const SITE_LIST = [SITE, NEARBY_SITE];

function baseArgs(overrides = {}) {
  return {
    site: SITE,
    currentScore: 40,
    rows: [day(D1, 10, 10), day(D2, 10, 10), day(D3, 10, 10)],
    siteList: SITE_LIST,
    scoresById: {
      "nearby-site": { score: 60, rows: [day(D1, 5), day(D2, 5), day(D3, 5)] },
    },
    radiusKm: 50,
    routePlannerSummary: null,
    ...overrides,
  };
}

describe("useComparisonState — pre-existing fields are unchanged by the #516 addition", () => {
  it("returns the same best/metrics/strength/direction/etc. shape as before, for a qualifying candidate", () => {
    const { result } = renderHook(() => useComparisonState(baseArgs()));
    const r = result.current;
    expect(r.best).toEqual({ site: NEARBY_SITE, score: 60, distFromBase: expect.any(Number) });
    expect(r.currentMetrics).toEqual({ avgWind: 10, totalRain: 0, avgHighTemp: 10 });
    expect(r.nearbyMetrics).toEqual({ avgWind: 5, totalRain: 0, avgHighTemp: 10 });
    expect(r.strength).toBe("decent"); // 1 improvement (wind diff=5 >= 1.5), 0 worsenings
    expect(r.primaryKey).toBe("wind");
    expect(r.improvements).toEqual(["wind"]);
    expect(r.worseningsCount).toBe(0);
    expect(r.isStrongOrDecent).toBe(true);
    expect(r.scoreDiff).toBe(20);
    expect(r.showComparison).toBe(true);
    expect(r.direction).toBe("nearby_better");
  });

  it("no qualifying candidate: all pre-existing fields behave exactly as before, windDisplay is null", () => {
    const { result } = renderHook(() =>
      useComparisonState(baseArgs({ scoresById: { "nearby-site": { score: 41, rows: [] } } }))
    );
    const r = result.current;
    expect(r.best).toBeNull();
    expect(r.showComparison).toBe(false);
    expect(r.direction).toBe("no_candidate");
    expect(r.windDisplay).toBeNull();
  });
});

describe("useComparisonState — windDisplay (#516 additive field)", () => {
  it("hand case: current windMaxDisplay [6,12,9] (mean 9) vs nearby windMax [3,6,6] (mean 5), same 3 dates", () => {
    const { result } = renderHook(() =>
      useComparisonState(
        baseArgs({
          rows: [day(D1, 99, 6), day(D2, 99, 12), day(D3, 99, 9)], // windMax(decision)=99 everywhere, deliberately different from windMaxDisplay
          scoresById: {
            "nearby-site": { score: 60, rows: [day(D1, 3), day(D2, 6), day(D3, 6)] },
          },
        })
      )
    );
    const wd = result.current.windDisplay;
    expect(wd.dates).toEqual([D1, D2, D3]);
    expect(wd.current.mean).toBeCloseTo(9);
    expect(wd.candidate.mean).toBeCloseTo(5);
    // currentMetrics (decision) is unaffected by windMaxDisplay and uses the
    // real decision-basis windMax field (99) instead — unchanged, independent input.
    expect(result.current.currentMetrics.avgWind).toBe(99);
  });

  it("raw18 divergence: windMaxDisplay=18 on every day gives display 18 regardless of the SAME rows' unchanged windMax=8.1 decision input", () => {
    const { result } = renderHook(() =>
      useComparisonState(
        baseArgs({
          rows: [day(D1, 8.1, 18), day(D2, 8.1, 18), day(D3, 8.1, 18)],
        })
      )
    );
    expect(result.current.windDisplay.current.mean).toBe(18);
    expect(result.current.currentMetrics.avgWind).toBe(8.1); // decision input unchanged
  });

  it("candidate side's own invalid/missing date yields an incomplete candidate side while current stays valid", () => {
    const { result } = renderHook(() =>
      useComparisonState(
        baseArgs({
          scoresById: {
            "nearby-site": { score: 60, rows: [day(D1, 3), day(D3, 6)] }, // D2 missing
          },
        })
      )
    );
    const wd = result.current.windDisplay;
    expect(wd.current.mean).not.toBeNull();
    expect(wd.candidate.mean).toBeNull();
    expect(wd.candidate.coverage).toBe(2);
  });

  it("window cannot be established (current rows have an invalid date) -> windDisplay.dates is null, neither side shows a number", () => {
    const { result } = renderHook(() =>
      useComparisonState(
        baseArgs({
          rows: [day("not-a-date", 10, 10), day(D2, 10, 10), day(D3, 10, 10)],
        })
      )
    );
    const wd = result.current.windDisplay;
    expect(wd.dates).toBeNull();
    expect(wd.current.mean).toBeNull();
    expect(wd.candidate.mean).toBeNull();
    // Decision metrics are completely unaffected by this — they never read dates at all.
    expect(result.current.currentMetrics).not.toBeNull();
  });

  it("legacy current windMax valid but windMaxDisplay missing -> current side shows no raw number (never falls back to the weighted value)", () => {
    const { result } = renderHook(() =>
      useComparisonState(
        baseArgs({
          rows: [
            { date: D1, windMax: 10, windMaxDisplay: null, tmax: 10, rain: 0 },
            { date: D2, windMax: 10, windMaxDisplay: null, tmax: 10, rain: 0 },
            { date: D3, windMax: 10, windMaxDisplay: null, tmax: 10, rain: 0 },
          ],
        })
      )
    );
    const wd = result.current.windDisplay;
    expect(wd.dates).toEqual([D1, D2, D3]); // window itself still establishes fine (dates are present/valid)
    expect(wd.current.mean).toBeNull(); // but no raw number — never borrows windMax=10
  });

  it("switching candidates (different site id) recomputes windDisplay — no stale previous candidate number", () => {
    const { result, rerender } = renderHook(
      (args) => useComparisonState(args),
      {
        initialProps: baseArgs({
          scoresById: {
            "nearby-site": { score: 60, rows: [day(D1, 3), day(D2, 6), day(D3, 6)] },
          },
        }),
      }
    );
    expect(result.current.windDisplay.candidate.mean).toBeCloseTo(5);

    const OTHER_SITE = { id: "other-site", name: "Other Site", lat: 64.2, lon: -21.2 };
    rerender(
      baseArgs({
        siteList: [SITE, OTHER_SITE],
        scoresById: {
          "other-site": { score: 90, rows: [day(D1, 20), day(D2, 20), day(D3, 20)] },
        },
      })
    );

    expect(result.current.best.site.id).toBe("other-site");
    expect(result.current.windDisplay.candidate.mean).toBeCloseTo(20);
  });

  // Ticket #442 C7 — real-hook decision-invariance. Adding metricsDisplay/
  // currentPairingFresh/currentSiteName (and the new optional requestedFor
  // param) must not change a single decision field, with a night-weighted
  // current-rain fixture specifically (the exact scenario the new
  // precipitationDisplay field exists to NOT influence). Frozen fixtures
  // prove no row/array mutation either.
  it("C7: decision fields are deep-equal with vs without the new fields; input rows are not mutated", () => {
    const nightWeightedRow = (date, rawPrecip) =>
      Object.freeze({
        date,
        tmax: 10,
        rain: rawPrecip * 0.45, // simulates a night-weighted normalized value, deliberately lower than the raw total
        precipitationDisplay: rawPrecip,
        windMax: 5,
        windMaxDisplay: 5,
      });
    const rows = Object.freeze([
      nightWeightedRow(D1, 20),
      nightWeightedRow(D2, 20),
      nightWeightedRow(D3, 20),
    ]);
    const nearbyRows = Object.freeze([
      Object.freeze({ date: D1, tmax: 8, rain: 1, windMax: 4 }),
      Object.freeze({ date: D2, tmax: 8, rain: 1, windMax: 4 }),
      Object.freeze({ date: D3, tmax: 8, rain: 1, windMax: 4 }),
    ]);

    const args = baseArgs({
      rows,
      scoresById: Object.freeze({ "nearby-site": Object.freeze({ score: 60, rows: nearbyRows }) }),
    });

    const withoutNewField = renderHook(() => useComparisonState(args)).result.current;
    const withNewField = renderHook(() =>
      useComparisonState({ ...args, requestedFor: { lat: SITE.lat, lon: SITE.lon } })
    ).result.current;

    for (const key of [
      "best",
      "currentMetrics",
      "nearbyMetrics",
      "strength",
      "primaryKey",
      "improvements",
      "scoreDiff",
      "tier",
      "direction",
    ]) {
      expect(withNewField[key]).toEqual(withoutNewField[key]);
    }

    // The new fields themselves exist and are genuinely additive/correct —
    // not merely "equal because both are undefined".
    expect(withNewField.metricsDisplay).not.toBeNull();
    expect(withNewField.metricsDisplay.current.rain.total).toBe(60); // raw 20+20+20, not the weighted 9+9+9
    expect(withNewField.currentPairingFresh).toBe(true);
    expect(withNewField.currentSiteName).toBe("Current Site");

    // No mutation of the frozen input rows/objects (would throw in strict
    // mode if the hook attempted to write to them).
    expect(rows[0].precipitationDisplay).toBe(20);
    expect(nearbyRows[0].rain).toBe(1);
  });

  it("a scoresById refresh for the SAME candidate id still recomputes (new reference, not stale)", () => {
    const { result, rerender } = renderHook(
      (args) => useComparisonState(args),
      {
        initialProps: baseArgs({
          scoresById: {
            "nearby-site": { score: 60, rows: [day(D1, 3), day(D2, 6), day(D3, 6)] },
          },
        }),
      }
    );
    expect(result.current.windDisplay.candidate.mean).toBeCloseTo(5);

    rerender(
      baseArgs({
        scoresById: {
          "nearby-site": { score: 62, rows: [day(D1, 9), day(D2, 9), day(D3, 9)] },
        },
      })
    );
    expect(result.current.windDisplay.candidate.mean).toBeCloseTo(9);
  });
});

function dayFull(date, { tmax = 10, rain = 0, precipitationDisplay = rain, windMax = 10, windMaxDisplay = windMax } = {}) {
  return { date, tmax, rain, precipitationDisplay, windMax, windMaxDisplay };
}

describe("useComparisonState — metricsDisplay (#442 additive field)", () => {
  it("hand case: current precipitationDisplay [2,0,10]=12mm total, tmax mean 10; candidate rain [1,1,1]=3mm total, tmax mean 8", () => {
    const { result } = renderHook(() =>
      useComparisonState(
        baseArgs({
          rows: [
            dayFull(D1, { tmax: 10, precipitationDisplay: 2 }),
            dayFull(D2, { tmax: 10, precipitationDisplay: 0 }),
            dayFull(D3, { tmax: 10, precipitationDisplay: 10 }),
          ],
          scoresById: {
            "nearby-site": {
              score: 60,
              rows: [
                { date: D1, tmax: 8, rain: 1, windMax: 4 },
                { date: D2, tmax: 8, rain: 1, windMax: 4 },
                { date: D3, tmax: 8, rain: 1, windMax: 4 },
              ],
            },
          },
        })
      )
    );
    const md = result.current.metricsDisplay;
    expect(md.dates).toEqual([D1, D2, D3]);
    expect(md.current.temp.mean).toBeCloseTo(10);
    expect(md.current.rain.total).toBe(12);
    expect(md.candidate.temp.mean).toBeCloseTo(8);
    expect(md.candidate.rain.total).toBe(3);
  });

  it("current row.rain (normalized/weighted) stays unaffected — decision currentMetrics.totalRain uses rain, not precipitationDisplay", () => {
    const { result } = renderHook(() =>
      useComparisonState(
        baseArgs({
          rows: [
            dayFull(D1, { rain: 2, precipitationDisplay: 20 }),
            dayFull(D2, { rain: 2, precipitationDisplay: 20 }),
            dayFull(D3, { rain: 2, precipitationDisplay: 20 }),
          ],
        })
      )
    );
    expect(result.current.metricsDisplay.current.rain.total).toBe(60); // raw sum
    expect(result.current.currentMetrics.totalRain).toBe(6); // unchanged decision input (sum of normalized rain)
  });

  it("no candidate -> metricsDisplay is null, same as windDisplay", () => {
    const { result } = renderHook(() =>
      useComparisonState(baseArgs({ scoresById: { "nearby-site": { score: 41, rows: [] } } }))
    );
    expect(result.current.metricsDisplay).toBeNull();
  });

  it("window cannot be established -> metricsDisplay.dates is null, neither side/metric shows a number", () => {
    const { result } = renderHook(() =>
      useComparisonState(
        baseArgs({
          rows: [dayFull("not-a-date"), dayFull(D2), dayFull(D3)],
        })
      )
    );
    const md = result.current.metricsDisplay;
    expect(md.dates).toBeNull();
    expect(md.current.temp.mean).toBeNull();
    expect(md.current.rain.total).toBeNull();
  });

  it("switching candidates recomputes metricsDisplay — no stale previous candidate number", () => {
    const { result, rerender } = renderHook((args) => useComparisonState(args), {
      initialProps: baseArgs({
        scoresById: {
          "nearby-site": { score: 60, rows: [{ date: D1, tmax: 8, rain: 1 }, { date: D2, tmax: 8, rain: 1 }, { date: D3, tmax: 8, rain: 1 }] },
        },
      }),
    });
    expect(result.current.metricsDisplay.candidate.temp.mean).toBeCloseTo(8);

    const OTHER_SITE = { id: "other-site", name: "Other Site", lat: 64.2, lon: -21.2 };
    rerender(
      baseArgs({
        siteList: [SITE, OTHER_SITE],
        scoresById: {
          "other-site": { score: 90, rows: [{ date: D1, tmax: 20, rain: 0 }, { date: D2, tmax: 20, rain: 0 }, { date: D3, tmax: 20, rain: 0 }] },
        },
      })
    );
    expect(result.current.best.site.id).toBe("other-site");
    expect(result.current.metricsDisplay.candidate.temp.mean).toBeCloseTo(20);
  });
});

describe("useComparisonState — currentPairingFresh / currentSiteName (#442 C2)", () => {
  it("requestedFor not supplied at all -> currentPairingFresh defaults to true (same as before this ticket)", () => {
    const { result } = renderHook(() => useComparisonState(baseArgs()));
    expect(result.current.currentPairingFresh).toBe(true);
    expect(result.current.currentSiteName).toBe("Current Site");
  });

  it("requestedFor matches the current site's coordinates -> fresh", () => {
    const { result } = renderHook(() =>
      useComparisonState(baseArgs({ requestedFor: { lat: SITE.lat, lon: SITE.lon } }))
    );
    expect(result.current.currentPairingFresh).toBe(true);
  });

  it("requestedFor does NOT match the current site's coordinates (stale rows from a just-changed site) -> not fresh", () => {
    const { result } = renderHook(() =>
      useComparisonState(baseArgs({ requestedFor: { lat: 1, lon: 1 } }))
    );
    expect(result.current.currentPairingFresh).toBe(false);
    // Decision fields themselves are untouched by this display-only guard.
    expect(result.current.best).not.toBeNull();
  });

  it("requestedFor is null (not yet resolved, e.g. before first fetch) -> treated as fresh, not stale", () => {
    const { result } = renderHook(() => useComparisonState(baseArgs({ requestedFor: null })));
    expect(result.current.currentPairingFresh).toBe(true);
  });

  it("currentSiteName reflects the real site.name, never a hardcoded placeholder", () => {
    const { result } = renderHook(() =>
      useComparisonState(baseArgs({ site: { ...SITE, name: "Þingvellir" } }))
    );
    expect(result.current.currentSiteName).toBe("Þingvellir");
  });

  it("no site at all -> currentSiteName is null, currentPairingFresh is still true (nothing to mismatch)", () => {
    const { result } = renderHook(() => useComparisonState(baseArgs({ site: null })));
    expect(result.current.currentSiteName).toBeNull();
    expect(result.current.currentPairingFresh).toBe(true);
  });
});
