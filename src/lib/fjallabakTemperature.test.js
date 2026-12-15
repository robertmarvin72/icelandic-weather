// src/lib/fjallabakTemperature.test.js -- Ticket #515. Client-only helper,
// Vitest (repo convention for src/ code, same as #514's fjallabakSnowfall
// test file).
import { describe, it, expect } from "vitest";
import {
  TEMPERATURE_WINDOW_HOURS,
  temperatureWindowSummary,
  buildPointTemperatureSummary,
  formatTemperatureForDisplay,
} from "./fjallabakTemperature";

const HOUR = 3600 * 1000;

function isoAt(baseMs, offsetHours) {
  return new Date(baseMs + offsetHours * HOUR).toISOString();
}

// A 168-hour UTC axis starting 2026-01-01T00:00:00Z, with `fn(hourIndex)`
// supplying the temperature value at each hour.
function buildSeries(fn, { startIso = "2026-01-01T00:00:00Z", length = 168 } = {}) {
  const startMs = Date.parse(startIso);
  const times = Array.from({ length }, (_, i) => isoAt(startMs, i));
  const values = Array.from({ length }, (_, i) => fn(i));
  return { startMs, times, values };
}

describe("temperatureWindowSummary", () => {
  it("full window min/max for all four approved window sizes, hand-calculated", () => {
    // Distinct per-hour values so min/max aren't trivially the constant.
    const { startMs, times, values } = buildSeries((i) => (i % 7) - 3); // range -3..3
    for (const windowHours of TEMPERATURE_WINDOW_HOURS) {
      const endTimeIso = isoAt(startMs, 150); // comfortably inside the series for every window size
      const out = temperatureWindowSummary({ times, values, unit: "°C", endTimeIso, windowHours });
      expect(out.status).toBe("full");
      expect(out.validHours).toBe(windowHours);
      expect(out.expectedHours).toBe(windowHours);
      // Hand-calculated: the cycle (i%7)-3 spans every window >=7h, so the
      // true min/max are always exactly -3 and 3 for all four sizes here.
      expect(out.minC).toBe(-3);
      expect(out.maxC).toBe(3);
    }
  });

  it("exact left/right edges of the window are included correctly: T itself and T-(H-1)h count, T-Hh does not", () => {
    const { startMs, times, values } = buildSeries((i) => i);
    const T = 100;
    const windowHours = 24;
    const endTimeIso = isoAt(startMs, T);
    const out = temperatureWindowSummary({ times, values, unit: "°C", endTimeIso, windowHours });
    // Window = indices 77..100 inclusive (T-(H-1)=77 .. T=100).
    expect(out.status).toBe("full");
    expect(out.minC).toBe(77); // T-(H-1)h, included
    expect(out.maxC).toBe(100); // T itself, included
    // T-Hh (index 76) is excluded -- confirmed by minC not being 76.
  });

  it("UTC day boundaries and offset vs Z-suffixed spellings of the same instant behave identically", () => {
    const { startMs, times, values } = buildSeries((i) => i - 50);
    const endTimeIsoZ = isoAt(startMs, 48); // lands exactly on a UTC day boundary
    const endTimeIsoOffset = endTimeIsoZ.replace("Z", "+00:00");
    const outZ = temperatureWindowSummary({ times, values, unit: "°C", endTimeIso: endTimeIsoZ, windowHours: 24 });
    const outOffset = temperatureWindowSummary({ times, values, unit: "°C", endTimeIso: endTimeIsoOffset, windowHours: 24 });
    expect(outOffset).toEqual(outZ);
    expect(outZ.status).toBe("full");
  });

  it("an all-negative series reports the correct negative max, never the initial-value 0", () => {
    const { startMs, times, values } = buildSeries((i) => -10 - (i % 5)); // range -14..-10, always negative
    const out = temperatureWindowSummary({ times, values, unit: "°C", endTimeIso: isoAt(startMs, 100), windowHours: 24 });
    expect(out.status).toBe("full");
    expect(out.maxC).toBe(-10);
    expect(out.maxC).toBeLessThan(0);
    expect(out.minC).toBe(-14);
  });

  it("an all-positive series reports the correct positive min, never the initial-value 0", () => {
    const { startMs, times, values } = buildSeries((i) => 10 + (i % 5)); // range 10..14, always positive
    const out = temperatureWindowSummary({ times, values, unit: "°C", endTimeIso: isoAt(startMs, 100), windowHours: 24 });
    expect(out.status).toBe("full");
    expect(out.minC).toBe(10);
    expect(out.minC).toBeGreaterThan(0);
    expect(out.maxC).toBe(14);
  });

  it("a legitimate exact 0°C value counts as valid, and a full window of all-zero correctly reports min=max=0", () => {
    const { startMs, times, values } = buildSeries(() => 0);
    const out = temperatureWindowSummary({ times, values, unit: "°C", endTimeIso: isoAt(startMs, 100), windowHours: 24 });
    expect(out.status).toBe("full");
    expect(out.minC).toBe(0);
    expect(out.maxC).toBe(0);
  });

  it("an end time (T) in the future relative to the series' own last entry is handled honestly (no fabricated nearest match)", () => {
    const { startMs, times, values } = buildSeries(() => 1, { length: 10 });
    const endTimeIso = isoAt(startMs, 500); // far past the end of the 10-hour series
    const out = temperatureWindowSummary({ times, values, unit: "°C", endTimeIso, windowHours: 24 });
    expect(out.status).toBe("unknown");
    expect(out.minC).toBeNull();
    expect(out.maxC).toBeNull();
    expect(out.validHours).toBe(0);
  });

  it("T near the start of the series with a larger window than available hours is PARTIAL with the true expected size, never silently FULL (the #513 C1 bug class)", () => {
    const { startMs, times, values } = buildSeries((i) => i, { length: 20 });
    const endTimeIso = isoAt(startMs, 10); // only 11 hours (indices 0..10) exist at/before T
    const out = temperatureWindowSummary({ times, values, unit: "°C", endTimeIso, windowHours: 96 });
    expect(out.status).toBe("partial");
    expect(out.expectedHours).toBe(96); // the TRUE requested size, never derived from available count
    expect(out.validHours).toBe(11);
    expect(out.minC).toBeNull(); // no fabricated partial extreme
    expect(out.maxC).toBeNull();
  });

  it("boolean/string/NaN/Infinity/null/undefined values are all excluded, never coerced -- but a negative number IS a valid sample", () => {
    const { startMs, times, values } = buildSeries((i) => {
      if (i === 90) return true;
      if (i === 91) return "0.5";
      if (i === 92) return NaN;
      if (i === 93) return Infinity;
      if (i === 94) return null;
      if (i === 95) return undefined;
      if (i === 96) return -273; // a real (if extreme) negative value -- valid
      return 5;
    });
    const endTimeIso = isoAt(startMs, 96);
    const out = temperatureWindowSummary({ times, values, unit: "°C", endTimeIso, windowHours: 24 });
    // 24 hours ending at index 96 => indices 73..96. Of those, indices
    // 90-95 (6 of them) are invalid -> excluded; index 96 (-273) and the
    // remaining 17 (each 5) are valid => validHours=18, never full (24).
    expect(out.validHours).toBe(18);
    expect(out.status).toBe("partial");
    expect(out.minC).toBeNull(); // partial never reports a real extreme
    expect(out.maxC).toBeNull();
  });

  it("a missing (unparsable) timestamp entry anywhere in the series makes the WHOLE axis ambiguous -> unknown, not a dropped single slot", () => {
    const { startMs, times, values } = buildSeries((i) => i);
    times[50] = "not-a-real-timestamp";
    const out = temperatureWindowSummary({ times, values, unit: "°C", endTimeIso: isoAt(startMs, 100), windowHours: 24 });
    expect(out.status).toBe("unknown");
    expect(out.reason).toBe("ambiguous_time_axis");
  });

  it("a duplicated timestamp makes the axis ambiguous -> unknown (never last-value-wins)", () => {
    const { startMs, times, values } = buildSeries((i) => i);
    times[10] = times[9];
    const out = temperatureWindowSummary({ times, values, unit: "°C", endTimeIso: isoAt(startMs, 100), windowHours: 24 });
    expect(out.status).toBe("unknown");
    expect(out.reason).toBe("ambiguous_time_axis");
  });

  it("an off-hour (non-hour-aligned) timestamp in the series makes the axis ambiguous -> unknown", () => {
    const { startMs, times, values } = buildSeries((i) => i);
    times[10] = new Date(Date.parse(times[10]) + 15 * 60 * 1000).toISOString(); // +15 minutes
    const out = temperatureWindowSummary({ times, values, unit: "°C", endTimeIso: isoAt(startMs, 100), windowHours: 24 });
    expect(out.status).toBe("unknown");
    expect(out.reason).toBe("ambiguous_time_axis");
  });

  it("a non-monotonic (out-of-order, i.e. reversed) timestamp pair in the series makes the axis ambiguous -> unknown", () => {
    const { startMs, times, values } = buildSeries((i) => i);
    [times[10], times[11]] = [times[11], times[10]];
    const out = temperatureWindowSummary({ times, values, unit: "°C", endTimeIso: isoAt(startMs, 100), windowHours: 24 });
    expect(out.status).toBe("unknown");
    expect(out.reason).toBe("ambiguous_time_axis");
  });

  it("an off-hour end time (T) itself is unknown, never rounded to the nearest hour", () => {
    const { startMs, times, values } = buildSeries((i) => i);
    const endTimeIso = new Date(startMs + 100 * HOUR + 30 * 60 * 1000).toISOString();
    const out = temperatureWindowSummary({ times, values, unit: "°C", endTimeIso, windowHours: 24 });
    expect(out.status).toBe("unknown");
    expect(out.reason).toBe("invalid_end_time");
  });

  it("a wrong declared unit is unknown, never a min/max assertion -- even if the underlying values look plausible", () => {
    const { startMs, times, values } = buildSeries((i) => i);
    const out = temperatureWindowSummary({ times, values, unit: "K", endTimeIso: isoAt(startMs, 100), windowHours: 24 });
    expect(out.status).toBe("unknown");
    expect(out.reason).toBe("unit_mismatch");
  });

  it("a missing unit (undefined) is also unknown, not silently accepted", () => {
    const { startMs, times, values } = buildSeries((i) => i);
    const out = temperatureWindowSummary({ times, values, unit: undefined, endTimeIso: isoAt(startMs, 100), windowHours: 24 });
    expect(out.status).toBe("unknown");
    expect(out.reason).toBe("unit_mismatch");
  });

  it("a simple missing-hour gap in an otherwise valid, sorted, unique series is PARTIAL with real/expected counts, no fabricated extreme", () => {
    const { startMs, times, values } = buildSeries((i) => i);
    times.splice(90, 1); // remove hour index 90 entirely (not replaced with a gap marker)
    values.splice(90, 1);
    const out = temperatureWindowSummary({ times, values, unit: "°C", endTimeIso: isoAt(startMs, 95), windowHours: 24 });
    expect(out.status).toBe("partial");
    expect(out.validHours).toBe(23); // 24 expected, one hour (the removed one) missing
    expect(out.expectedHours).toBe(24);
    expect(out.minC).toBeNull();
    expect(out.maxC).toBeNull();
  });

  it("all-missing data (no times/values at all) is unknown with validHours=0 and null extremes, never numeric Infinity, never a crash", () => {
    const out = temperatureWindowSummary({ times: undefined, values: undefined, unit: "°C", endTimeIso: "2026-01-05T00:00:00Z", windowHours: 24 });
    expect(out.status).toBe("unknown");
    expect(out.validHours).toBe(0);
    expect(out.minC).toBeNull();
    expect(out.maxC).toBeNull();
  });
});

describe("buildPointTemperatureSummary", () => {
  it("builds all four windows plus the shared (#514) source context from one point's hourly/hourlyUnits/fetchedAt shape", () => {
    const { startMs, times, values } = buildSeries((i) => (i % 11) - 5);
    const hourly = { time: times, temperature_2m: values };
    const out = buildPointTemperatureSummary({
      hourly,
      hourlyUnits: { temperature_2m: "°C" },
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

describe("formatTemperatureForDisplay (N1/N2 -- one decimal, negative-zero normalization)", () => {
  it("-0.04 rounds to -0.0 via toFixed, which is normalized to the honest 0.0", () => {
    expect(formatTemperatureForDisplay(-0.04)).toBe("0.0");
  });

  it("-0.0 itself (already a negative-zero numeric value) also normalizes to 0.0", () => {
    expect(formatTemperatureForDisplay(-0)).toBe("0.0");
  });

  it("-0.05 rounds to a REAL, still-negative -0.1 and must NOT be normalized away", () => {
    expect(formatTemperatureForDisplay(-0.05)).toBe("-0.1");
  });

  it("a genuine exact 0 formats as 0.0 as normal", () => {
    expect(formatTemperatureForDisplay(0)).toBe("0.0");
  });

  it("an ordinary positive and negative value each format to exactly one decimal", () => {
    expect(formatTemperatureForDisplay(3.26)).toBe("3.3");
    expect(formatTemperatureForDisplay(-7.84)).toBe("-7.8");
  });

  it("a non-finite or non-number input returns null rather than a fabricated string", () => {
    expect(formatTemperatureForDisplay(null)).toBeNull();
    expect(formatTemperatureForDisplay(NaN)).toBeNull();
    expect(formatTemperatureForDisplay(undefined)).toBeNull();
  });
});
