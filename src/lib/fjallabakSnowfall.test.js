// src/lib/fjallabakSnowfall.test.js -- Ticket #514. Client-only helper,
// Vitest (repo convention for src/ code; the #513 research script's
// native-node pattern is NOT required here -- see approved-prompt-v1.md).
import { describe, it, expect } from "vitest";
import {
  SNOWFALL_WINDOW_HOURS,
  snowfallWindowSummary,
  snowfallSourceContext,
  buildPointSnowfallSummary,
  classifySnowfallSumForDisplay,
} from "./fjallabakSnowfall";

const HOUR = 3600 * 1000;

function isoAt(baseMs, offsetHours) {
  return new Date(baseMs + offsetHours * HOUR).toISOString();
}

// A 168-hour UTC axis starting 2026-01-01T00:00:00Z, with `fn(hourIndex)`
// supplying the snowfall value at each hour.
function buildSeries(fn, { startIso = "2026-01-01T00:00:00Z", length = 168 } = {}) {
  const startMs = Date.parse(startIso);
  const times = Array.from({ length }, (_, i) => isoAt(startMs, i));
  const values = Array.from({ length }, (_, i) => fn(i));
  return { startMs, times, values };
}

describe("snowfallWindowSummary", () => {
  it("sums a fully-available window exactly, status=full, for all four approved window sizes", () => {
    const { startMs, times, values } = buildSeries(() => 0.5);
    for (const windowHours of SNOWFALL_WINDOW_HOURS) {
      const endTimeIso = isoAt(startMs, 150); // comfortably inside the series for every window size
      const out = snowfallWindowSummary({ times, values, unit: "cm", endTimeIso, windowHours });
      expect(out.status).toBe("full");
      expect(out.validHours).toBe(windowHours);
      expect(out.expectedHours).toBe(windowHours);
      expect(out.sumCm).toBeCloseTo(0.5 * windowHours, 10);
    }
  });

  it("exact left/right edges of the window are included correctly: T itself and T-(H-1)h count, T-Hh does not", () => {
    // Distinct per-hour values so edge inclusion/exclusion is unambiguous.
    const { startMs, times, values } = buildSeries((i) => i);
    const T = 100;
    const windowHours = 24;
    const endTimeIso = isoAt(startMs, T);
    const out = snowfallWindowSummary({ times, values, unit: "cm", endTimeIso, windowHours });
    // Expected sum = values[77..100] inclusive (T-(H-1)=77 .. T=100).
    let expected = 0;
    for (let i = 77; i <= 100; i++) expected += i;
    expect(out.status).toBe("full");
    expect(out.sumCm).toBe(expected);
  });

  it("UTC day boundaries and offset vs Z-suffixed spellings of the same instant behave identically", () => {
    const { startMs, times, values } = buildSeries(() => 1);
    const endTimeIsoZ = isoAt(startMs, 48); // lands exactly on a UTC day boundary (startMs + 48h)
    const endTimeIsoOffset = endTimeIsoZ.replace("Z", "+00:00");
    const outZ = snowfallWindowSummary({ times, values, unit: "cm", endTimeIso: endTimeIsoZ, windowHours: 24 });
    const outOffset = snowfallWindowSummary({ times, values, unit: "cm", endTimeIso: endTimeIsoOffset, windowHours: 24 });
    expect(outOffset).toEqual(outZ);
    expect(outZ.status).toBe("full");
  });

  it("an end time (T) in the future relative to the series' own last entry is still handled honestly (no fabricated nearest match)", () => {
    const { startMs, times, values } = buildSeries(() => 1, { length: 10 });
    const endTimeIso = isoAt(startMs, 500); // far past the end of the 10-hour series
    const out = snowfallWindowSummary({ times, values, unit: "cm", endTimeIso, windowHours: 24 });
    expect(out.status).toBe("unknown");
    expect(out.sumCm).toBeNull();
    expect(out.validHours).toBe(0);
  });

  it("T near the start of the series with a larger window than available hours is PARTIAL with the true expected size, never silently FULL (the #513 C1 bug class)", () => {
    const { startMs, times, values } = buildSeries(() => 0.1, { length: 20 });
    const endTimeIso = isoAt(startMs, 10); // only 11 hours (indices 0..10) exist at/before T
    const out = snowfallWindowSummary({ times, values, unit: "cm", endTimeIso, windowHours: 96 });
    expect(out.status).toBe("partial");
    expect(out.expectedHours).toBe(96); // the TRUE requested size, never derived from available count
    expect(out.validHours).toBe(11);
    expect(out.sumCm).toBeNull(); // no fabricated partial subtotal
  });

  it("a missing (unparsable) timestamp entry anywhere in the series makes the WHOLE axis ambiguous -> unknown, not a dropped single slot", () => {
    const { startMs, times, values } = buildSeries(() => 1);
    times[50] = "not-a-real-timestamp";
    const out = snowfallWindowSummary({ times, values, unit: "cm", endTimeIso: isoAt(startMs, 100), windowHours: 24 });
    expect(out.status).toBe("unknown");
    expect(out.reason).toBe("ambiguous_time_axis");
  });

  it("boolean/string/NaN/Infinity/negative/null/undefined values are all excluded, never coerced, and never counted as 0", () => {
    const { startMs, times, values } = buildSeries((i) => {
      if (i === 90) return true;
      if (i === 91) return "0.5";
      if (i === 92) return NaN;
      if (i === 93) return Infinity;
      if (i === 94) return -1;
      if (i === 95) return null;
      if (i === 96) return undefined;
      return 1;
    });
    const endTimeIso = isoAt(startMs, 96);
    const out = snowfallWindowSummary({ times, values, unit: "cm", endTimeIso, windowHours: 24 });
    // 24 hours ending at index 96 => indices 73..96. Of those, indices
    // 90-96 (7 of them) are all invalid -> excluded; the remaining 17 are
    // each 1, so sum=17, never full (24 != 17).
    expect(out.validHours).toBe(17);
    expect(out.sumCm).toBeNull();
    expect(out.status).toBe("partial");
  });

  it("a legitimate exact 0 snowfall value counts as valid, and a full window of all-zero is a valid full 0.0cm sum, not unknown", () => {
    const { startMs, times, values } = buildSeries(() => 0);
    const out = snowfallWindowSummary({ times, values, unit: "cm", endTimeIso: isoAt(startMs, 100), windowHours: 24 });
    expect(out.status).toBe("full");
    expect(out.sumCm).toBe(0);
  });

  it("a duplicated timestamp makes the axis ambiguous -> unknown (never last-value-wins)", () => {
    const { startMs, times, values } = buildSeries(() => 1);
    times[10] = times[9];
    const out = snowfallWindowSummary({ times, values, unit: "cm", endTimeIso: isoAt(startMs, 100), windowHours: 24 });
    expect(out.status).toBe("unknown");
    expect(out.reason).toBe("ambiguous_time_axis");
  });

  it("an off-hour (non-hour-aligned) timestamp in the series makes the axis ambiguous -> unknown", () => {
    const { startMs, times, values } = buildSeries(() => 1);
    times[10] = new Date(Date.parse(times[10]) + 15 * 60 * 1000).toISOString(); // +15 minutes
    const out = snowfallWindowSummary({ times, values, unit: "cm", endTimeIso: isoAt(startMs, 100), windowHours: 24 });
    expect(out.status).toBe("unknown");
    expect(out.reason).toBe("ambiguous_time_axis");
  });

  it("a non-monotonic (out-of-order) timestamp in the series makes the axis ambiguous -> unknown", () => {
    const { startMs, times, values } = buildSeries(() => 1);
    [times[10], times[11]] = [times[11], times[10]];
    const out = snowfallWindowSummary({ times, values, unit: "cm", endTimeIso: isoAt(startMs, 100), windowHours: 24 });
    expect(out.status).toBe("unknown");
    expect(out.reason).toBe("ambiguous_time_axis");
  });

  it("an off-hour end time (T) itself is unknown, never rounded to the nearest hour", () => {
    const { startMs, times, values } = buildSeries(() => 1);
    const endTimeIso = new Date(startMs + 100 * HOUR + 30 * 60 * 1000).toISOString();
    const out = snowfallWindowSummary({ times, values, unit: "cm", endTimeIso, windowHours: 24 });
    expect(out.status).toBe("unknown");
    expect(out.reason).toBe("invalid_end_time");
  });

  it("a wrong declared unit is unknown, never a cm-sum assertion -- even if the underlying values look plausible", () => {
    const { startMs, times, values } = buildSeries(() => 1);
    const out = snowfallWindowSummary({ times, values, unit: "in", endTimeIso: isoAt(startMs, 100), windowHours: 24 });
    expect(out.status).toBe("unknown");
    expect(out.reason).toBe("unit_mismatch");
  });

  it("a missing unit (undefined) is also unknown, not silently accepted", () => {
    const { startMs, times, values } = buildSeries(() => 1);
    const out = snowfallWindowSummary({ times, values, unit: undefined, endTimeIso: isoAt(startMs, 100), windowHours: 24 });
    expect(out.status).toBe("unknown");
    expect(out.reason).toBe("unit_mismatch");
  });

  it("a simple missing-hour gap in an otherwise valid, sorted, unique series is PARTIAL with real/expected counts, no fabricated slot", () => {
    const { startMs, times, values } = buildSeries(() => 1);
    times.splice(90, 1); // remove hour index 90 entirely (not replaced with a gap marker)
    values.splice(90, 1);
    const out = snowfallWindowSummary({ times, values, unit: "cm", endTimeIso: isoAt(startMs, 95), windowHours: 24 });
    expect(out.status).toBe("partial");
    expect(out.validHours).toBe(23); // 24 expected, one hour (the removed one) missing
    expect(out.expectedHours).toBe(24);
    expect(out.sumCm).toBeNull();
  });

  it("all-missing data (no times/values at all) is unknown with validHours=0, never a crash", () => {
    const out = snowfallWindowSummary({ times: undefined, values: undefined, unit: "cm", endTimeIso: "2026-01-05T00:00:00Z", windowHours: 24 });
    expect(out.status).toBe("unknown");
    expect(out.validHours).toBe(0);
    expect(out.sumCm).toBeNull();
  });
});

describe("snowfallSourceContext (N3 -- fetchedAt floor-to-whole-hour boundary)", () => {
  it("fetched at 11:59:59: the last WHOLE hour is 11:00, so a window ending at 12:00 already contains forecast", () => {
    const out = snowfallSourceContext({ fetchedAtIso: "2026-01-05T11:59:59Z", endTimeIso: "2026-01-05T12:00:00Z" });
    expect(out.sourceKnown).toBe(true);
    expect(out.containsForecast).toBe(true);
  });

  it("fetched at 12:00:01: the last WHOLE hour is 12:00 itself, so a window ending exactly at 12:00 is NOT forecast", () => {
    const out = snowfallSourceContext({ fetchedAtIso: "2026-01-05T12:00:01Z", endTimeIso: "2026-01-05T12:00:00Z" });
    expect(out.sourceKnown).toBe(true);
    expect(out.containsForecast).toBe(false);
  });

  it("a window ending well before fetchedAt is pure history (containsForecast=false)", () => {
    const out = snowfallSourceContext({ fetchedAtIso: "2026-01-05T12:00:00Z", endTimeIso: "2026-01-04T00:00:00Z" });
    expect(out.containsForecast).toBe(false);
  });

  it("missing or invalid fetchedAt reports source UNKNOWN, never a false 'history only' claim", () => {
    expect(snowfallSourceContext({ fetchedAtIso: null, endTimeIso: "2026-01-05T12:00:00Z" })).toEqual({ sourceKnown: false, containsForecast: null });
    expect(snowfallSourceContext({ fetchedAtIso: "not-a-date", endTimeIso: "2026-01-05T12:00:00Z" })).toEqual({ sourceKnown: false, containsForecast: null });
  });

  it("missing or invalid endTimeIso also reports source UNKNOWN", () => {
    expect(snowfallSourceContext({ fetchedAtIso: "2026-01-05T12:00:00Z", endTimeIso: null })).toEqual({ sourceKnown: false, containsForecast: null });
  });
});

describe("buildPointSnowfallSummary", () => {
  it("builds all four windows plus the source context from one point's hourly/hourlyUnits/fetchedAt shape", () => {
    const { startMs, times, values } = buildSeries(() => 0.5);
    const hourly = { time: times, snowfall: values };
    const out = buildPointSnowfallSummary({
      hourly,
      hourlyUnits: { snowfall: "cm" },
      fetchedAtIso: isoAt(startMs, 10),
      endTimeIso: isoAt(startMs, 150),
    });
    expect(Object.keys(out.windows)).toEqual(["24", "48", "72", "96"]);
    expect(out.windows[24].status).toBe("full");
    expect(out.windows[96].status).toBe("full");
    expect(out.source.sourceKnown).toBe(true);
    expect(out.source.containsForecast).toBe(true); // T (hour 150) is far beyond fetchedAt (hour 10)
  });
});

describe("classifySnowfallSumForDisplay (N1 -- tiny positive full sums)", () => {
  it("a tiny positive sum (0.04cm) is flagged tiny, never displayed as the misleading 0.0 cm", () => {
    expect(classifySnowfallSumForDisplay(0.04)).toEqual({ tiny: true, text: null });
  });

  it("an exact real 0 is NOT tiny -- it displays as 0.0 cm as normal", () => {
    expect(classifySnowfallSumForDisplay(0)).toEqual({ tiny: false, text: "0.0" });
  });

  it("0.05 itself is not tiny (exclusive threshold) and formats to one decimal", () => {
    expect(classifySnowfallSumForDisplay(0.05).tiny).toBe(false);
  });

  it("an ordinary value formats to exactly one decimal", () => {
    expect(classifySnowfallSumForDisplay(1.23)).toEqual({ tiny: false, text: "1.2" });
  });
});
