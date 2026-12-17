// Ticket #444 — getTmaxWindowCompleteness had no test file before this
// ticket (it's new this round). This does not test any ranking/scoring
// change — the function only decides whether the CARD may show the
// existing engine metrics.avgTemp, never computes a replacement value.
import { describe, it, expect } from "vitest";
import { getTmaxWindowCompleteness, getWindWindowCompleteness } from "./weatherFinderDisplay";

function rows(tmaxValues) {
  return tmaxValues.map((tmax) => ({ tmax }));
}

function windRows(windMaxValues) {
  return windMaxValues.map((windMax) => ({ windMax }));
}

describe("getTmaxWindowCompleteness", () => {
  it("complete daily maxima [2,2,2,10] over 4 rows, days=4 -> complete, windowLength 4", () => {
    expect(getTmaxWindowCompleteness(rows([2, 2, 2, 10]), 4)).toEqual({
      complete: true,
      windowLength: 4,
    });
  });

  it("missing middle [10,null,10], days=3 -> incomplete", () => {
    expect(getTmaxWindowCompleteness(rows([10, null, 10]), 3)).toEqual({
      complete: false,
      windowLength: 3,
    });
  });

  it("all missing, days=3 -> incomplete", () => {
    expect(getTmaxWindowCompleteness(rows([null, null, null]), 3)).toEqual({
      complete: false,
      windowLength: 3,
    });
  });

  it("short window (fewer rows than days) -> incomplete", () => {
    expect(getTmaxWindowCompleteness(rows([10, 10]), 3)).toEqual({
      complete: false,
      windowLength: 3,
    });
  });

  it("missing/undefined row (array shorter than windowLength via a hole) -> incomplete, not a crash", () => {
    const sparse = [{ tmax: 10 }, undefined, { tmax: 10 }];
    expect(getTmaxWindowCompleteness(sparse, 3)).toEqual({ complete: false, windowLength: 3 });
  });

  it("genuinely sparse array (a real hole, not an explicit undefined element) is not silently passed", () => {
    const sparse = new Array(3);
    sparse[0] = { tmax: 10 };
    sparse[2] = { tmax: 10 };
    // sparse[1] is a true hole — Array.prototype.every would skip it silently.
    expect(getTmaxWindowCompleteness(sparse, 3)).toEqual({ complete: false, windowLength: 3 });
  });

  it("NaN/Infinity/string tmax values -> incomplete", () => {
    expect(getTmaxWindowCompleteness(rows([10, NaN, 10]), 3)).toEqual({
      complete: false,
      windowLength: 3,
    });
    expect(getTmaxWindowCompleteness(rows([10, Infinity, 10]), 3)).toEqual({
      complete: false,
      windowLength: 3,
    });
    expect(getTmaxWindowCompleteness(rows([10, "10", 10]), 3)).toEqual({
      complete: false,
      windowLength: 3,
    });
  });

  it("[0, -5, 2] remains valid — 0 and negative temperatures are legitimate, not missing", () => {
    expect(getTmaxWindowCompleteness(rows([0, -5, 2]), 3)).toEqual({
      complete: true,
      windowLength: 3,
    });
  });

  it("later out-of-window rows are ignored even when invalid", () => {
    const withTrailingGarbage = [{ tmax: 10 }, { tmax: 12 }, { tmax: null }, { tmax: NaN }];
    expect(getTmaxWindowCompleteness(withTrailingGarbage, 2)).toEqual({
      complete: true,
      windowLength: 2,
    });
  });

  it.each([
    ["undefined", undefined],
    ["null", null],
    ["0", 0],
    ["negative", -3],
    ["non-integer", 2.5],
    ["string", "3"],
    ["NaN", NaN],
  ])("invalid days (%s) fails closed to incomplete with windowLength null, never the engine's whole-array fallback", (_label, days) => {
    expect(getTmaxWindowCompleteness(rows([10, 10, 10]), days)).toEqual({
      complete: false,
      windowLength: null,
    });
  });

  it("non-array forecastRows -> incomplete, does not throw", () => {
    expect(getTmaxWindowCompleteness(null, 3)).toEqual({ complete: false, windowLength: 3 });
    expect(getTmaxWindowCompleteness(undefined, 3)).toEqual({ complete: false, windowLength: 3 });
  });

  it("does not mutate the input array", () => {
    const input = Object.freeze(rows([2, 2, 2, 10]).map((r) => Object.freeze(r)));
    expect(() => getTmaxWindowCompleteness(input, 4)).not.toThrow();
  });
});

// Ticket #461 — getWindWindowCompleteness mirrors getTmaxWindowCompleteness's
// contract exactly (same shape, same windowLength/day-count rules), checked
// against windMax instead of tmax. The one deliberate difference: unlike
// temperature, a negative windMax is never valid — it is rejected the same
// as NaN/Infinity/string/boolean/null/undefined (hand example from the
// approved prompt: [6,12,9] -> complete, avg 9.0 m/s; [0,0,0] -> complete,
// avg 0.0 m/s).
describe("getWindWindowCompleteness", () => {
  it("complete daily wind maxima [6,12,9] over 3 rows, days=3 -> complete, windowLength 3", () => {
    expect(getWindWindowCompleteness(windRows([6, 12, 9]), 3)).toEqual({
      complete: true,
      windowLength: 3,
    });
  });

  it("true all-zero wind [0,0,0] -> complete — 0 is a valid, non-missing wind speed", () => {
    expect(getWindWindowCompleteness(windRows([0, 0, 0]), 3)).toEqual({
      complete: true,
      windowLength: 3,
    });
  });

  it("missing middle [10,null,10], days=3 -> incomplete", () => {
    expect(getWindWindowCompleteness(windRows([10, null, 10]), 3)).toEqual({
      complete: false,
      windowLength: 3,
    });
  });

  it("all missing, days=3 -> incomplete", () => {
    expect(getWindWindowCompleteness(windRows([null, null, null]), 3)).toEqual({
      complete: false,
      windowLength: 3,
    });
  });

  it("short window (fewer rows than days) -> incomplete", () => {
    expect(getWindWindowCompleteness(windRows([10, 10]), 3)).toEqual({
      complete: false,
      windowLength: 3,
    });
  });

  it("missing/undefined row (hole via explicit undefined element) -> incomplete, not a crash", () => {
    const sparse = [{ windMax: 10 }, undefined, { windMax: 10 }];
    expect(getWindWindowCompleteness(sparse, 3)).toEqual({ complete: false, windowLength: 3 });
  });

  it("genuinely sparse array (a real hole) is not silently passed", () => {
    const sparse = new Array(3);
    sparse[0] = { windMax: 10 };
    sparse[2] = { windMax: 10 };
    expect(getWindWindowCompleteness(sparse, 3)).toEqual({ complete: false, windowLength: 3 });
  });

  it("NaN/Infinity/string/boolean windMax values -> incomplete", () => {
    expect(getWindWindowCompleteness(windRows([10, NaN, 10]), 3)).toEqual({
      complete: false,
      windowLength: 3,
    });
    expect(getWindWindowCompleteness(windRows([10, Infinity, 10]), 3)).toEqual({
      complete: false,
      windowLength: 3,
    });
    expect(getWindWindowCompleteness(windRows([10, "10", 10]), 3)).toEqual({
      complete: false,
      windowLength: 3,
    });
    expect(getWindWindowCompleteness(windRows([10, true, 10]), 3)).toEqual({
      complete: false,
      windowLength: 3,
    });
  });

  it("a negative windMax is never valid — unlike tmax, this always fails closed to incomplete", () => {
    expect(getWindWindowCompleteness(windRows([10, -0.5, 10]), 3)).toEqual({
      complete: false,
      windowLength: 3,
    });
  });

  it("later out-of-window rows are ignored even when invalid or negative", () => {
    const withTrailingGarbage = [
      { windMax: 10 },
      { windMax: 12 },
      { windMax: null },
      { windMax: -5 },
    ];
    expect(getWindWindowCompleteness(withTrailingGarbage, 2)).toEqual({
      complete: true,
      windowLength: 2,
    });
  });

  it.each([
    ["undefined", undefined],
    ["null", null],
    ["0", 0],
    ["negative", -3],
    ["non-integer", 2.5],
    ["string", "3"],
    ["NaN", NaN],
  ])("invalid days (%s) fails closed to incomplete with windowLength null, never the engine's whole-array fallback", (_label, days) => {
    expect(getWindWindowCompleteness(windRows([10, 10, 10]), days)).toEqual({
      complete: false,
      windowLength: null,
    });
  });

  it("non-array forecastRows -> incomplete, does not throw", () => {
    expect(getWindWindowCompleteness(null, 3)).toEqual({ complete: false, windowLength: 3 });
    expect(getWindWindowCompleteness(undefined, 3)).toEqual({ complete: false, windowLength: 3 });
  });

  it("first N rows only — missing the Nth row invalidates, missing the N+1th does not", () => {
    const rowsArr = [{ windMax: 5 }, { windMax: 6 }, { windMax: 7 }];
    // Nth (3rd, index 2) row present -> complete at days=3.
    expect(getWindWindowCompleteness(rowsArr, 3)).toEqual({ complete: true, windowLength: 3 });
    // N+1th (4th) row absent entirely -> irrelevant at days=3.
    expect(getWindWindowCompleteness(rowsArr, 4)).toEqual({ complete: false, windowLength: 4 });
  });

  it("does not mutate the input array", () => {
    const input = Object.freeze(windRows([6, 12, 9]).map((r) => Object.freeze(r)));
    expect(() => getWindWindowCompleteness(input, 3)).not.toThrow();
  });

  it("complete windMax coverage is independent of windGust/tmax — missing/invalid gust or temperature on the same rows does not affect wind completeness", () => {
    const mixedRows = [
      { windMax: 6, windGust: null, tmax: NaN },
      { windMax: 12, windGust: undefined, tmax: "x" },
      { windMax: 9 },
    ];
    expect(getWindWindowCompleteness(mixedRows, 3)).toEqual({ complete: true, windowLength: 3 });
  });
});
