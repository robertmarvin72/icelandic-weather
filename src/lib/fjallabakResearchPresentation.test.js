import { describe, it, expect } from "vitest";
import {
  historyWindowIndices,
  sliderTimes,
  defaultSliderTime,
  indexOfTime,
  formatReykjavikHour,
  valueAtIndex,
  formatValueOrDash,
  svgPathFromSeries,
  seriesExtent,
  pickPairSlot,
  canonicalPairKey,
} from "./fjallabakResearchPresentation";
import { buildExpectedUtcHours } from "./fjallabakUtcTime";

function hourlySeries(startIso, count) {
  const start = Date.parse(startIso);
  const out = [];
  for (let i = 0; i < count; i++) out.push(new Date(start + i * 3600 * 1000).toISOString());
  return out;
}

describe("historyWindowIndices", () => {
  it("returns 96 slots ending at and including the anchor", () => {
    const times = hourlySeries("2026-01-01T00:00:00Z", 168);
    const anchor = times[150];
    const indices = historyWindowIndices(times, anchor);
    expect(indices.length).toBe(96);
    expect(indices[indices.length - 1]).toBe(150);
  });

  it("is UTC-correct for offset-less timestamps regardless of host TZ (H1)", () => {
    const times = hourlySeries("2026-01-01T00:00:00Z", 168).map((t) => t.replace(/\.\d{3}Z$/, ""));
    const anchor = times[150];
    expect(historyWindowIndices(times, anchor).length).toBe(96);
  });
});

describe("sliderTimes / defaultSliderTime (H3 -- driven by the expected hour list, not any point's own array)", () => {
  it("includes the anchor hour and everything after it, nothing before", () => {
    const anchor = "2026-01-07T10:00:00.000Z";
    const expectedHours = buildExpectedUtcHours(anchor);
    const times = sliderTimes(expectedHours, anchor);
    expect(times[0]).toBe(anchor);
    expect(times[times.length - 1]).toBe(expectedHours[expectedHours.length - 1]);
    expect(defaultSliderTime(expectedHours, anchor)).toBe(anchor);
  });

  it("returns null when every expected hour is before the anchor", () => {
    const expectedHours = hourlySeries("2026-01-01T00:00:00Z", 10);
    const farFutureAnchor = "2030-01-01T00:00:00Z";
    expect(defaultSliderTime(expectedHours, farFutureAnchor)).toBe(null);
  });

  it("works even with no point data at all -- it never reads any point's own hourly.time", () => {
    const anchor = "2026-01-07T10:00:00.000Z";
    const expectedHours = buildExpectedUtcHours(anchor);
    expect(() => sliderTimes(expectedHours, anchor)).not.toThrow();
    expect(sliderTimes(expectedHours, anchor).length).toBeGreaterThan(0);
  });
});

describe("indexOfTime", () => {
  it("finds the exact UTC instant regardless of spelling, never a nearest-match fallback", () => {
    const times = hourlySeries("2026-01-01T00:00:00Z", 5);
    expect(indexOfTime(times, times[2])).toBe(2);
    expect(indexOfTime(times, times[2].replace(/\.\d{3}Z$/, ""))).toBe(2); // offset-less spelling of the same instant
    expect(indexOfTime(times, "2099-01-01T00:00:00Z")).toBe(-1);
    expect(indexOfTime(null, times[0])).toBe(-1);
  });
});

describe("formatReykjavikHour", () => {
  it("formats IS and EN without any timezone shift (Iceland = UTC year-round)", () => {
    expect(formatReykjavikHour("2026-03-05T14:00:00Z", "is")).toBe("5. mars, 14:00");
    expect(formatReykjavikHour("2026-03-05T14:00:00Z", "en")).toBe("Mar 5, 14:00");
  });

  it("formats an offset-less (Open-Meteo GMT) timestamp as UTC, not host-local (H1)", () => {
    expect(formatReykjavikHour("2026-03-05T14:00", "is")).toBe("5. mars, 14:00");
  });

  it("returns a dash placeholder for missing/invalid input", () => {
    expect(formatReykjavikHour(null, "is")).toBe("—");
    expect(formatReykjavikHour("not-a-date", "is")).toBe("—");
  });
});

describe("valueAtIndex", () => {
  it("returns the number at index, or null for gaps/out-of-range/non-numeric", () => {
    const arr = [1, null, "x", NaN, 5];
    expect(valueAtIndex(arr, 0)).toBe(1);
    expect(valueAtIndex(arr, 1)).toBe(null);
    expect(valueAtIndex(arr, 2)).toBe(null);
    expect(valueAtIndex(arr, 3)).toBe(null);
    expect(valueAtIndex(arr, 4)).toBe(5);
    expect(valueAtIndex(arr, 99)).toBe(null);
    expect(valueAtIndex(null, 0)).toBe(null);
  });
});

describe("formatValueOrDash", () => {
  it("formats a number with its unit, dash for null -- never fabricates 0", () => {
    expect(formatValueOrDash(3.456, "°C", 1)).toBe("3.5 °C");
    expect(formatValueOrDash(null, "°C")).toBe("—");
    expect(formatValueOrDash(0, "mm", 1)).toBe("0.0 mm"); // real zero must still show as zero, not a dash
  });
});

describe("svgPathFromSeries", () => {
  it("draws a continuous path for a gap-free series", () => {
    const d = svgPathFromSeries([0, 5, 10], { width: 100, height: 50, min: 0, max: 10 });
    expect(d.startsWith("M")).toBe(true);
    expect(d).toContain("L");
  });

  it("breaks the line at a gap instead of interpolating across it", () => {
    const d = svgPathFromSeries([0, null, 10], { width: 100, height: 50, min: 0, max: 10 });
    const moveCommands = d.match(/M/g) ?? [];
    expect(moveCommands.length).toBe(2); // two disconnected subpaths, not one continuous line
  });

  it("returns an empty string for an empty series", () => {
    expect(svgPathFromSeries([], { width: 100, height: 50, min: 0, max: 1 })).toBe("");
  });
});

describe("seriesExtent", () => {
  it("computes min/max ignoring gaps", () => {
    expect(seriesExtent([3, null, 7, 1])).toEqual({ min: 1, max: 7 });
  });

  it("widens a degenerate (all-equal) series so a flat line is still drawable", () => {
    expect(seriesExtent([5, 5, 5])).toEqual({ min: 4, max: 6 });
  });

  it("falls back to a stable range when every value is missing", () => {
    expect(seriesExtent([null, null])).toEqual({ min: 0, max: 1 });
  });
});

describe("pickPairSlot (#512 -- independent A/B selection across a >2 catalog)", () => {
  it("picking a new point for A leaves B unchanged when it differs from B", () => {
    expect(pickPairSlot("A", "FB-10", "FB-07", "FB-08")).toEqual({ a: "FB-10", b: "FB-08" });
  });

  it("picking a new point for B leaves A unchanged when it differs from A", () => {
    expect(pickPairSlot("B", "FB-03", "FB-07", "FB-08")).toEqual({ a: "FB-07", b: "FB-03" });
  });

  it("picking A's new value equal to the current B swaps the two slots", () => {
    expect(pickPairSlot("A", "FB-08", "FB-07", "FB-08")).toEqual({ a: "FB-08", b: "FB-07" });
  });

  it("picking B's new value equal to the current A swaps the two slots", () => {
    expect(pickPairSlot("B", "FB-07", "FB-07", "FB-08")).toEqual({ a: "FB-08", b: "FB-07" });
  });

  it("works identically for an arbitrary pair, not just the FB-07/FB-08 default (e.g. FB-01/FB-10)", () => {
    expect(pickPairSlot("A", "FB-06", "FB-01", "FB-10")).toEqual({ a: "FB-06", b: "FB-10" });
    expect(pickPairSlot("A", "FB-10", "FB-01", "FB-10")).toEqual({ a: "FB-10", b: "FB-01" }); // swap
  });

  it("works identically for another arbitrary pair (FB-03/FB-06)", () => {
    expect(pickPairSlot("B", "FB-09", "FB-03", "FB-06")).toEqual({ a: "FB-03", b: "FB-09" });
    expect(pickPairSlot("B", "FB-03", "FB-03", "FB-06")).toEqual({ a: "FB-06", b: "FB-03" }); // swap
  });

  it("always returns two distinct slot values for any starting pair and any newId", () => {
    const result = pickPairSlot("A", "FB-05", "FB-05", "FB-08"); // picking the already-current A value again
    expect(result.a).not.toBe(result.b);
  });
});

describe("canonicalPairKey", () => {
  it("is order-independent", () => {
    expect(canonicalPairKey("FB-07", "FB-08")).toBe(canonicalPairKey("FB-08", "FB-07"));
  });

  it("sorts ids so FB-01..FB-10 order correctly (string sort, zero-padded two-digit numbers)", () => {
    expect(canonicalPairKey("FB-10", "FB-02")).toBe("FB-02|FB-10");
    expect(canonicalPairKey("FB-09", "FB-10")).toBe("FB-09|FB-10");
  });
});
