// Ticket #516 — comparisonWindDisplay.js is a NEW file this round; these
// are its only tests (no pre-existing coverage to preserve). Purely a
// presentation display helper — never touches comparisonUtils.js's
// calcMetrics/classifyMetrics/selectBestCandidate, which have their own
// separate test file (comparisonUtils.test.js, untouched by this ticket).
import { describe, it, expect } from "vitest";
import {
  establishComparisonWindowDates,
  computeComparisonSideWind,
  getComparisonWindDisplay,
  computeComparisonSideTemp,
  computeComparisonSideRain,
  getComparisonMetricsDisplay,
} from "./comparisonWindDisplay";

function row(date, windMax) {
  return { date, windMax, windGust: windMax != null ? windMax + 2 : null, tmax: 10, rain: 0 };
}

const D1 = "2026-06-10";
const D2 = "2026-06-11";
const D3 = "2026-06-12";
const DATES = [D1, D2, D3];

describe("establishComparisonWindowDates", () => {
  it("valid, unique, consecutive first 3 dates -> the 3 date strings in order", () => {
    const rows = [row(D1, 1), row(D2, 2), row(D3, 3)];
    expect(establishComparisonWindowDates(rows)).toEqual([D1, D2, D3]);
  });

  it("ignores rows beyond the first 3, even if they would break consecutiveness", () => {
    const rows = [row(D1, 1), row(D2, 2), row(D3, 3), row("2026-01-01", 9)];
    expect(establishComparisonWindowDates(rows)).toEqual([D1, D2, D3]);
  });

  it("fewer than 3 rows -> null", () => {
    expect(establishComparisonWindowDates([row(D1, 1), row(D2, 2)])).toBeNull();
    expect(establishComparisonWindowDates([])).toBeNull();
    expect(establishComparisonWindowDates(null)).toBeNull();
    expect(establishComparisonWindowDates(undefined)).toBeNull();
  });

  it("non-consecutive dates (a gap) -> null", () => {
    const rows = [row(D1, 1), row(D3, 2), row("2026-06-13", 3)];
    expect(establishComparisonWindowDates(rows)).toBeNull();
  });

  it("duplicate date among the first 3 -> null", () => {
    const rows = [row(D1, 1), row(D1, 2), row(D2, 3)];
    expect(establishComparisonWindowDates(rows)).toBeNull();
  });

  it("unparsable/malformed date strings -> null", () => {
    expect(establishComparisonWindowDates([row("not-a-date", 1), row(D2, 2), row(D3, 3)])).toBeNull();
    expect(establishComparisonWindowDates([row("2026-13-01", 1), row(D2, 2), row(D3, 3)])).toBeNull();
    expect(establishComparisonWindowDates([row(null, 1), row(D2, 2), row(D3, 3)])).toBeNull();
    expect(establishComparisonWindowDates([row(undefined, 1), row(D2, 2), row(D3, 3)])).toBeNull();
  });

  it("round-trip Gregorian validity rejects an invalid calendar day (Feb 30 rolls into March)", () => {
    const rows = [row("2026-02-28", 1), row("2026-03-01", 2), row("2026-03-02", 3)];
    // This IS a valid consecutive triple (28 Feb -> 1 Mar -> 2 Mar in a
    // non-leap year) — sanity check the GOOD case first.
    expect(establishComparisonWindowDates(rows)).toEqual(["2026-02-28", "2026-03-01", "2026-03-02"]);

    const badRows = [row("2026-02-30", 1), row(D2, 2), row(D3, 3)];
    expect(establishComparisonWindowDates(badRows)).toBeNull();
  });

  it("leap day: Feb 28 -> Feb 29 -> Mar 1 in a leap year is a valid consecutive triple", () => {
    const rows = [row("2024-02-28", 1), row("2024-02-29", 2), row("2024-03-01", 3)];
    expect(establishComparisonWindowDates(rows)).toEqual(["2024-02-28", "2024-02-29", "2024-03-01"]);
  });

  it("year rollover: Dec 30 -> Dec 31 -> Jan 1 across a year boundary is valid", () => {
    const rows = [row("2026-12-30", 1), row("2026-12-31", 2), row("2027-01-01", 3)];
    expect(establishComparisonWindowDates(rows)).toEqual(["2026-12-30", "2026-12-31", "2027-01-01"]);
  });

  it("does not mutate the input array", () => {
    const rows = Object.freeze([row(D1, 1), row(D2, 2), row(D3, 3)].map((r) => Object.freeze(r)));
    expect(() => establishComparisonWindowDates(rows)).not.toThrow();
  });
});

describe("computeComparisonSideWind", () => {
  it("hand case: [6,12,9] over the 3 established dates -> mean 9.0, coverage 3", () => {
    const rows = [row(D1, 6), row(D2, 12), row(D3, 9)];
    const result = computeComparisonSideWind(rows, DATES, "windMax");
    expect(result.mean).toBeCloseTo(9);
    expect(result.coverage).toBe(3);
    expect(result.dates).toEqual(DATES);
  });

  it("hand case: candidate [3,6,6] over the same 3 dates -> mean 5.0", () => {
    const rows = [row(D1, 3), row(D2, 6), row(D3, 6)];
    const result = computeComparisonSideWind(rows, DATES, "windMax");
    expect(result.mean).toBeCloseTo(5);
  });

  it("true 0 is a valid value, not missing", () => {
    const rows = [row(D1, 0), row(D2, 0), row(D3, 0)];
    const result = computeComparisonSideWind(rows, DATES, "windMax");
    expect(result.mean).toBe(0);
    expect(result.coverage).toBe(3);
  });

  it("a distinct windGust value on the same rows never replaces/contaminates the windMax field read", () => {
    const rows = [row(D1, 6), row(D2, 12), row(D3, 9)]; // windGust = windMax+2 per the row() helper
    const result = computeComparisonSideWind(rows, DATES, "windMax");
    expect(result.mean).toBeCloseTo(9); // not 11 (the gust mean)
  });

  it("missing one date (absent from rows entirely) -> incomplete, coverage 2, mean null", () => {
    const rows = [row(D1, 6), row(D3, 9)]; // D2 absent
    const result = computeComparisonSideWind(rows, DATES, "windMax");
    expect(result.mean).toBeNull();
    expect(result.coverage).toBe(2);
  });

  it("missing day3 (the last established date) -> incomplete; a date OUTSIDE the window being absent is irrelevant", () => {
    const rows = [row(D1, 6), row(D2, 12)]; // D3 absent; a hypothetical day4 is simply never requested
    const result = computeComparisonSideWind(rows, DATES, "windMax");
    expect(result.mean).toBeNull();
    expect(result.coverage).toBe(2);
  });

  it("duplicate date within this side's own rows fails closed for that date only", () => {
    const rows = [row(D1, 6), row(D1, 99), row(D2, 12), row(D3, 9)]; // D1 duplicated
    const result = computeComparisonSideWind(rows, DATES, "windMax");
    expect(result.mean).toBeNull(); // D1 invalid (ambiguous) -> only 2 valid -> incomplete
    expect(result.coverage).toBe(2);
  });

  it("invalid/non-numeric values (null/undefined/string/boolean/NaN/Infinity/negative) all fail closed per-date, never coerced", () => {
    const badValues = [null, undefined, "9", true, NaN, Infinity, -1];
    for (const bad of badValues) {
      const rows = [row(D1, bad), row(D2, 12), row(D3, 9)];
      const result = computeComparisonSideWind(rows, DATES, "windMax");
      expect(result.mean).toBeNull();
      expect(result.coverage).toBe(2);
    }
  });

  it("shuffled row order still aligns correctly by date, not position", () => {
    const rows = [row(D3, 9), row(D1, 6), row(D2, 12)];
    const result = computeComparisonSideWind(rows, DATES, "windMax");
    expect(result.mean).toBeCloseTo(9);
    expect(result.coverage).toBe(3);
  });

  it("an array offset by one day (shifted period) never silently compares a different period — at least one date misses", () => {
    const shiftedRows = [row("2026-06-11", 6), row("2026-06-12", 12), row("2026-06-13", 9)]; // D1 (06-10) absent
    const result = computeComparisonSideWind(shiftedRows, DATES, "windMax");
    expect(result.mean).toBeNull();
    expect(result.coverage).toBe(2); // only D2/D3 happen to overlap
  });

  it("an earlier cached start date is fine as long as all 3 exact dates exist uniquely somewhere in the array", () => {
    const rows = [row("2026-06-05", 1), row("2026-06-06", 1), row(D1, 6), row(D2, 12), row(D3, 9)];
    const result = computeComparisonSideWind(rows, DATES, "windMax");
    expect(result.mean).toBeCloseTo(9);
    expect(result.coverage).toBe(3);
  });

  it("non-array rows -> coverage 0, mean null, no throw", () => {
    expect(computeComparisonSideWind(null, DATES, "windMax")).toEqual({ mean: null, coverage: 0, dates: DATES });
    expect(computeComparisonSideWind(undefined, DATES, "windMax")).toEqual({ mean: null, coverage: 0, dates: DATES });
  });

  it("missing/invalid dates argument -> coverage 0, mean null", () => {
    const rows = [row(D1, 6), row(D2, 12), row(D3, 9)];
    expect(computeComparisonSideWind(rows, null, "windMax")).toEqual({ mean: null, coverage: 0, dates: null });
    expect(computeComparisonSideWind(rows, [D1, D2], "windMax")).toEqual({ mean: null, coverage: 0, dates: [D1, D2] });
  });

  it("missing field name -> coverage 0, mean null (never guesses a field)", () => {
    const rows = [row(D1, 6), row(D2, 12), row(D3, 9)];
    expect(computeComparisonSideWind(rows, DATES, undefined)).toEqual({ mean: null, coverage: 0, dates: DATES });
  });

  it("does not mutate the input rows array or its row objects", () => {
    const rows = Object.freeze([row(D1, 6), row(D2, 12), row(D3, 9)].map((r) => Object.freeze(r)));
    expect(() => computeComparisonSideWind(rows, DATES, "windMax")).not.toThrow();
  });
});

describe("getComparisonWindDisplay", () => {
  it("hand case end-to-end: current [6,12,9] mean 9 vs candidate [3,6,6] mean 5, same 3 dates", () => {
    const currentRows = [row(D1, 6), row(D2, 12), row(D3, 9)];
    const candidateRows = [row(D1, 3), row(D2, 6), row(D3, 6)];
    const result = getComparisonWindDisplay({
      currentRows,
      currentField: "windMax",
      candidateRows,
      candidateField: "windMax",
    });
    expect(result.dates).toEqual(DATES);
    expect(result.current.mean).toBeCloseTo(9);
    expect(result.candidate.mean).toBeCloseTo(5);
  });

  it("raw18 day/night: current field windMaxDisplay=18 for all 3 days gives display 18, independent of a divergent windMax field on the SAME rows", () => {
    const currentRows = [
      { date: D1, windMax: 8.1, windMaxDisplay: 18 },
      { date: D2, windMax: 8.1, windMaxDisplay: 18 },
      { date: D3, windMax: 8.1, windMaxDisplay: 18 },
    ];
    const candidateRows = [row(D1, 18), row(D2, 18), row(D3, 18)]; // nearby rows are already raw windMax
    const result = getComparisonWindDisplay({
      currentRows,
      currentField: "windMaxDisplay",
      candidateRows,
      candidateField: "windMax",
    });
    expect(result.current.mean).toBe(18);
    expect(result.candidate.mean).toBe(18);
    // The explicit adapter never reads the OTHER field for this side.
    const sameRowsWrongField = getComparisonWindDisplay({
      currentRows,
      currentField: "windMax", // wrong adapter on purpose
      candidateRows,
      candidateField: "windMax",
    });
    expect(sameRowsWrongField.current.mean).toBe(8.1);
  });

  it("window cannot be established (invalid current dates) -> neither side claims a number, even if candidate data is itself complete", () => {
    const currentRows = [row("bad", 6), row(D2, 12), row(D3, 9)];
    const candidateRows = [row(D1, 3), row(D2, 6), row(D3, 6)];
    const result = getComparisonWindDisplay({
      currentRows,
      currentField: "windMax",
      candidateRows,
      candidateField: "windMax",
    });
    expect(result.dates).toBeNull();
    expect(result.current.mean).toBeNull();
    expect(result.candidate.mean).toBeNull();
  });

  it("sides are independent: current complete, candidate missing one date -> current still shows a number, candidate does not", () => {
    const currentRows = [row(D1, 6), row(D2, 12), row(D3, 9)];
    const candidateRows = [row(D1, 3), row(D3, 6)]; // D2 absent
    const result = getComparisonWindDisplay({
      currentRows,
      currentField: "windMax",
      candidateRows,
      candidateField: "windMax",
    });
    expect(result.current.mean).toBeCloseTo(9);
    expect(result.candidate.mean).toBeNull();
    expect(result.candidate.coverage).toBe(2);
  });

  it("missing candidateRows entirely (no nearby data at all) -> candidate incomplete, current unaffected", () => {
    const currentRows = [row(D1, 6), row(D2, 12), row(D3, 9)];
    const result = getComparisonWindDisplay({
      currentRows,
      currentField: "windMax",
      candidateRows: undefined,
      candidateField: "windMax",
    });
    expect(result.current.mean).toBeCloseTo(9);
    expect(result.candidate.mean).toBeNull();
    expect(result.candidate.coverage).toBe(0);
  });
});

// Ticket #442 — additive siblings. Field adapters here follow the real
// callers: current/home rows use "tmax" (raw) and "precipitationDisplay"
// (new additive field); candidate/nearby rows use "tmax" and "rain" (both
// already raw-daily via useLeaderboardScores).
function metricRow(date, { tmax = 10, precipitationDisplay = 0, rain = 0 } = {}) {
  return { date, tmax, precipitationDisplay, rain };
}

describe("computeComparisonSideTemp", () => {
  it("hand case: [6,12,9] -> mean 9.0, coverage 3", () => {
    const rows = [metricRow(D1, { tmax: 6 }), metricRow(D2, { tmax: 12 }), metricRow(D3, { tmax: 9 })];
    const result = computeComparisonSideTemp(rows, DATES, "tmax");
    expect(result.mean).toBeCloseTo(9);
    expect(result.coverage).toBe(3);
  });

  it("negative and zero temperatures are valid, never treated as missing", () => {
    const rows = [metricRow(D1, { tmax: -5 }), metricRow(D2, { tmax: 0 }), metricRow(D3, { tmax: -1 })];
    const result = computeComparisonSideTemp(rows, DATES, "tmax");
    expect(result.mean).toBeCloseTo(-2);
    expect(result.coverage).toBe(3);
  });

  it("invalid/non-numeric values (null/undefined/string/boolean/NaN/Infinity) fail closed per-date — note: unlike wind/rain, a negative number is itself VALID here", () => {
    // Object-spread override (not the metricRow() param itself) so an
    // explicit `undefined` isn't silently replaced by the helper's own
    // default parameter value.
    const badValues = [null, undefined, "9", true, NaN, Infinity, -Infinity];
    for (const bad of badValues) {
      const rows = [
        { ...metricRow(D1), tmax: bad },
        metricRow(D2, { tmax: 12 }),
        metricRow(D3, { tmax: 9 }),
      ];
      const result = computeComparisonSideTemp(rows, DATES, "tmax");
      expect(result.mean, `tmax=${String(bad)}`).toBeNull();
      expect(result.coverage, `tmax=${String(bad)}`).toBe(2);
    }
  });

  it("missing one date or a duplicate date fails closed the same way as wind", () => {
    const missing = [metricRow(D1, { tmax: 6 }), metricRow(D3, { tmax: 9 })];
    expect(computeComparisonSideTemp(missing, DATES, "tmax").coverage).toBe(2);

    const duplicate = [metricRow(D1, { tmax: 6 }), metricRow(D1, { tmax: 99 }), metricRow(D2, { tmax: 12 }), metricRow(D3, { tmax: 9 })];
    expect(computeComparisonSideTemp(duplicate, DATES, "tmax").coverage).toBe(2);
  });

  it("shuffled row order still aligns correctly by date, not position", () => {
    const rows = [metricRow(D3, { tmax: 9 }), metricRow(D1, { tmax: 6 }), metricRow(D2, { tmax: 12 })];
    expect(computeComparisonSideTemp(rows, DATES, "tmax").mean).toBeCloseTo(9);
  });

  it("non-array rows / missing dates / missing field -> coverage 0, mean null, no throw", () => {
    expect(computeComparisonSideTemp(null, DATES, "tmax")).toEqual({ mean: null, coverage: 0, dates: DATES });
    expect(computeComparisonSideTemp([metricRow(D1), metricRow(D2), metricRow(D3)], null, "tmax")).toEqual({
      mean: null,
      coverage: 0,
      dates: null,
    });
    expect(computeComparisonSideTemp([metricRow(D1), metricRow(D2), metricRow(D3)], DATES, undefined)).toEqual({
      mean: null,
      coverage: 0,
      dates: DATES,
    });
  });
});

describe("computeComparisonSideRain", () => {
  it("hand case: [2,0,10] -> SUM 12.0 (not a mean), coverage 3", () => {
    const rows = [
      metricRow(D1, { precipitationDisplay: 2 }),
      metricRow(D2, { precipitationDisplay: 0 }),
      metricRow(D3, { precipitationDisplay: 10 }),
    ];
    const result = computeComparisonSideRain(rows, DATES, "precipitationDisplay");
    expect(result.total).toBe(12);
    expect(result.coverage).toBe(3);
  });

  it("true 0 on all 3 days sums to 0, not missing", () => {
    const rows = [
      metricRow(D1, { precipitationDisplay: 0 }),
      metricRow(D2, { precipitationDisplay: 0 }),
      metricRow(D3, { precipitationDisplay: 0 }),
    ];
    const result = computeComparisonSideRain(rows, DATES, "precipitationDisplay");
    expect(result.total).toBe(0);
    expect(result.coverage).toBe(3);
  });

  it("a negative value is invalid (unlike temperature) and fails closed for that date", () => {
    const rows = [
      metricRow(D1, { precipitationDisplay: -1 }),
      metricRow(D2, { precipitationDisplay: 5 }),
      metricRow(D3, { precipitationDisplay: 5 }),
    ];
    const result = computeComparisonSideRain(rows, DATES, "precipitationDisplay");
    expect(result.total).toBeNull();
    expect(result.coverage).toBe(2);
  });

  it("missing one date or a duplicate date fails closed the same way as wind", () => {
    const missing = [metricRow(D1, { precipitationDisplay: 2 }), metricRow(D3, { precipitationDisplay: 10 })];
    expect(computeComparisonSideRain(missing, DATES, "precipitationDisplay").coverage).toBe(2);

    const duplicate = [
      metricRow(D1, { precipitationDisplay: 2 }),
      metricRow(D1, { precipitationDisplay: 99 }),
      metricRow(D2, { precipitationDisplay: 0 }),
      metricRow(D3, { precipitationDisplay: 10 }),
    ];
    expect(computeComparisonSideRain(duplicate, DATES, "precipitationDisplay").coverage).toBe(2);
  });

  it("candidate's own raw rain field ('rain') is read independently of the current side's field name ('precipitationDisplay')", () => {
    const candidateRows = [metricRow(D1, { rain: 1 }), metricRow(D2, { rain: 2 }), metricRow(D3, { rain: 3 })];
    const result = computeComparisonSideRain(candidateRows, DATES, "rain");
    expect(result.total).toBe(6);
  });

  it("non-array rows / missing dates / missing field -> coverage 0, total null, no throw", () => {
    expect(computeComparisonSideRain(undefined, DATES, "precipitationDisplay")).toEqual({
      total: null,
      coverage: 0,
      dates: DATES,
    });
  });
});

describe("getComparisonMetricsDisplay", () => {
  function fullRows(tmaxValues, rainValues, rainField, dates = DATES) {
    return dates.map((d, i) => metricRow(d, { tmax: tmaxValues[i], [rainField]: rainValues[i] }));
  }

  it("hand case end-to-end: both wet (current 12mm total vs candidate 10mm), mixed temp advantage", () => {
    const currentRows = fullRows([10, 10, 10], [4, 4, 4], "precipitationDisplay");
    const candidateRows = fullRows([12, 12, 12], [3.33, 3.33, 3.34], "rain");
    const result = getComparisonMetricsDisplay({
      currentRows,
      currentTempField: "tmax",
      currentRainField: "precipitationDisplay",
      candidateRows,
      candidateTempField: "tmax",
      candidateRainField: "rain",
    });
    expect(result.dates).toEqual(DATES);
    expect(result.current.temp.mean).toBeCloseTo(10);
    expect(result.candidate.temp.mean).toBeCloseTo(12);
    expect(result.current.rain.total).toBeCloseTo(12);
    expect(result.candidate.rain.total).toBeCloseTo(10);
  });

  it("both sides at true 0 rain and the same temp — no false insufficiency, no false superiority signal from this helper alone", () => {
    const currentRows = fullRows([5, 5, 5], [0, 0, 0], "precipitationDisplay");
    const candidateRows = fullRows([5, 5, 5], [0, 0, 0], "rain");
    const result = getComparisonMetricsDisplay({
      currentRows,
      currentTempField: "tmax",
      currentRainField: "precipitationDisplay",
      candidateRows,
      candidateTempField: "tmax",
      candidateRainField: "rain",
    });
    expect(result.current.rain.total).toBe(0);
    expect(result.candidate.rain.total).toBe(0);
    expect(result.current.temp.mean).toBe(result.candidate.temp.mean);
  });

  it("tiny vs large temperature difference, both fully valid", () => {
    const currentRows = fullRows([10, 10, 10], [0, 0, 0], "precipitationDisplay");
    const tiny = fullRows([10.1, 10.1, 10.1], [0, 0, 0], "rain");
    const large = fullRows([25, 25, 25], [0, 0, 0], "rain");
    const tinyResult = getComparisonMetricsDisplay({
      currentRows,
      currentTempField: "tmax",
      currentRainField: "precipitationDisplay",
      candidateRows: tiny,
      candidateTempField: "tmax",
      candidateRainField: "rain",
    });
    const largeResult = getComparisonMetricsDisplay({
      currentRows,
      currentTempField: "tmax",
      currentRainField: "precipitationDisplay",
      candidateRows: large,
      candidateTempField: "tmax",
      candidateRainField: "rain",
    });
    expect(tinyResult.candidate.temp.mean).toBeCloseTo(10.1);
    expect(largeResult.candidate.temp.mean).toBeCloseTo(25);
  });

  it("negative current temperature alongside a valid candidate — mixed-advantage shape, both sides independently valid", () => {
    const currentRows = fullRows([-3, -3, -3], [0, 0, 0], "precipitationDisplay");
    const candidateRows = fullRows([2, 2, 2], [5, 5, 5], "rain");
    const result = getComparisonMetricsDisplay({
      currentRows,
      currentTempField: "tmax",
      currentRainField: "precipitationDisplay",
      candidateRows,
      candidateTempField: "tmax",
      candidateRainField: "rain",
    });
    expect(result.current.temp.mean).toBeCloseTo(-3);
    expect(result.candidate.temp.mean).toBeCloseTo(2);
    expect(result.current.rain.total).toBe(0);
    expect(result.candidate.rain.total).toBe(15);
  });

  it("missing/invalid temp on one side and missing/invalid rain on the other — each metric withheld independently, never both forced null together", () => {
    const currentRows = [
      metricRow(D1, { tmax: null, precipitationDisplay: 1 }),
      metricRow(D2, { tmax: 5, precipitationDisplay: 1 }),
      metricRow(D3, { tmax: 5, precipitationDisplay: 1 }),
    ];
    const candidateRows = [
      metricRow(D1, { tmax: 8, rain: -1 }),
      metricRow(D2, { tmax: 8, rain: 2 }),
      metricRow(D3, { tmax: 8, rain: 2 }),
    ];
    const result = getComparisonMetricsDisplay({
      currentRows,
      currentTempField: "tmax",
      currentRainField: "precipitationDisplay",
      candidateRows,
      candidateTempField: "tmax",
      candidateRainField: "rain",
    });
    expect(result.current.temp.mean).toBeNull(); // current temp withheld (one invalid date)
    expect(result.current.rain.total).toBe(3); // current rain still complete
    expect(result.candidate.temp.mean).toBeCloseTo(8); // candidate temp still complete
    expect(result.candidate.rain.total).toBeNull(); // candidate rain withheld (negative date invalid)
  });

  it("shifted/shuffled candidate dates never silently compare a different period — at least one date misses for that side", () => {
    const currentRows = fullRows([10, 10, 10], [1, 1, 1], "precipitationDisplay");
    const shiftedCandidate = [
      metricRow("2026-06-11", { tmax: 8, rain: 1 }),
      metricRow("2026-06-12", { tmax: 8, rain: 1 }),
      metricRow("2026-06-13", { tmax: 8, rain: 1 }),
    ]; // D1 (06-10) absent
    const result = getComparisonMetricsDisplay({
      currentRows,
      currentTempField: "tmax",
      currentRainField: "precipitationDisplay",
      candidateRows: shiftedCandidate,
      candidateTempField: "tmax",
      candidateRainField: "rain",
    });
    expect(result.candidate.temp.mean).toBeNull();
    expect(result.candidate.rain.total).toBeNull();
    expect(result.candidate.temp.coverage).toBe(2); // only D2/D3 happen to overlap
  });

  it("duplicate date within the SAME side's own rows fails closed for that date only", () => {
    const currentRows = [
      metricRow(D1, { tmax: 10, precipitationDisplay: 1 }),
      metricRow(D1, { tmax: 99, precipitationDisplay: 99 }), // duplicate D1
      metricRow(D2, { tmax: 10, precipitationDisplay: 1 }),
      metricRow(D3, { tmax: 10, precipitationDisplay: 1 }),
    ];
    const candidateRows = fullRows([8, 8, 8], [1, 1, 1], "rain");
    const result = getComparisonMetricsDisplay({
      currentRows,
      currentTempField: "tmax",
      currentRainField: "precipitationDisplay",
      candidateRows,
      candidateTempField: "tmax",
      candidateRainField: "rain",
    });
    expect(result.current.temp.mean).toBeNull();
    expect(result.current.rain.total).toBeNull();
  });

  it("month/year rollover window still matches both sides correctly", () => {
    const rollover = ["2026-12-30", "2026-12-31", "2027-01-01"];
    const currentRows = fullRows([0, 1, 2], [1, 2, 3], "precipitationDisplay", rollover);
    const candidateRows = fullRows([5, 6, 7], [0, 0, 0], "rain", rollover);
    const result = getComparisonMetricsDisplay({
      currentRows,
      currentTempField: "tmax",
      currentRainField: "precipitationDisplay",
      candidateRows,
      candidateTempField: "tmax",
      candidateRainField: "rain",
    });
    expect(result.dates).toEqual(rollover);
    expect(result.current.temp.mean).toBeCloseTo(1);
    expect(result.current.rain.total).toBe(6);
    expect(result.candidate.temp.mean).toBeCloseTo(6);
    expect(result.candidate.rain.total).toBe(0);
  });

  it("window cannot be established (invalid current dates) -> neither side nor metric claims a number", () => {
    const currentRows = [metricRow("bad", { tmax: 10 }), metricRow(D2, { tmax: 10 }), metricRow(D3, { tmax: 10 })];
    const candidateRows = fullRows([8, 8, 8], [1, 1, 1], "rain");
    const result = getComparisonMetricsDisplay({
      currentRows,
      currentTempField: "tmax",
      currentRainField: "precipitationDisplay",
      candidateRows,
      candidateTempField: "tmax",
      candidateRainField: "rain",
    });
    expect(result.dates).toBeNull();
    expect(result.current.temp.mean).toBeNull();
    expect(result.current.rain.total).toBeNull();
    expect(result.candidate.temp.mean).toBeNull();
    expect(result.candidate.rain.total).toBeNull();
  });

  it("does not mutate the input row arrays/objects", () => {
    const currentRows = Object.freeze(fullRows([10, 10, 10], [1, 1, 1], "precipitationDisplay").map((r) => Object.freeze(r)));
    const candidateRows = Object.freeze(fullRows([8, 8, 8], [1, 1, 1], "rain").map((r) => Object.freeze(r)));
    expect(() =>
      getComparisonMetricsDisplay({
        currentRows,
        currentTempField: "tmax",
        currentRainField: "precipitationDisplay",
        candidateRows,
        candidateTempField: "tmax",
        candidateRainField: "rain",
      })
    ).not.toThrow();
  });
});
