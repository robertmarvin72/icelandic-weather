// Ticket #518A — normalizer-origin wind/gust availability. A measured
// sample must be a number, finite and >= 0; real 0 is valid. Null,
// undefined, missing/sparse/short arrays, strings, booleans, negative and
// non-finite values are all unavailable and must never be coerced into a
// measured value or silently become a 0/NaN windMax. Exercises the REAL
// normalizeDailyToScoreInput() directly — no reimplementation.
import { describe, it, expect } from "vitest";
import { normalizeDailyToScoreInput } from "./forecastNormalize";

function hourlyDay(date, wind, gust, { rain = 0 } = {}) {
  const time = [];
  const windspeed_10m = [];
  const windgusts_10m = [];
  const precipitation = [];
  for (let h = 0; h < 24; h++) {
    time.push(`${date}T${String(h).padStart(2, "0")}:00`);
    windspeed_10m.push(typeof wind === "function" ? wind(h) : wind);
    windgusts_10m.push(typeof gust === "function" ? gust(h) : gust);
    precipitation.push(h === 12 ? rain : 0);
  }
  return { time, windspeed_10m, windgusts_10m, precipitation };
}

function dailyFor(date, { tmax = 10, rain = 0, wind = 5, gust = 6 } = {}) {
  return {
    time: [date],
    temperature_2m_max: [tmax],
    temperature_2m_min: [tmax - 5],
    precipitation_sum: [rain],
    windspeed_10m_max: [wind],
    windgusts_10m_max: [gust],
    weathercode: [1],
  };
}

const DATE = "2026-07-15";

describe("normalizeDailyToScoreInput — #518A hourly path: true zero vs genuinely unavailable", () => {
  it("true zero wind/gust for every hour is valid, not unavailable", () => {
    const daily = dailyFor(DATE);
    const [row] = normalizeDailyToScoreInput(daily, hourlyDay(DATE, 0, 0));
    expect(row.windMax).toBe(0);
    expect(row.windGust).toBe(0);
    expect(row.windUnavailable).toBe(false);
    expect(row.gustUnavailable).toBe(false);
  });

  it("every hour null on both axes makes the whole day unavailable, never a silent 0", () => {
    const daily = dailyFor(DATE);
    const [row] = normalizeDailyToScoreInput(daily, hourlyDay(DATE, () => null, () => null));
    expect(row.windMax).toBeNull();
    expect(row.windGust).toBeNull();
    expect(row.windUnavailable).toBe(true);
    expect(row.gustUnavailable).toBe(true);
  });

  it("the windspeed_10m array itself entirely absent (not just null values) is unavailable, same as all-null", () => {
    const daily = dailyFor(DATE);
    const hourly = hourlyDay(DATE, 5, 6);
    delete hourly.windspeed_10m;
    const [row] = normalizeDailyToScoreInput(daily, hourly);
    expect(row.windMax).toBeNull();
    expect(row.windUnavailable).toBe(true);
    // Gust array is still present and valid -- independent per axis.
    expect(row.windGust).toBe(6);
    expect(row.gustUnavailable).toBe(false);
  });

  it("ONE invalid hourly sample among 23 valid ones still makes the WHOLE day's wind unavailable (never a max over only the remaining valid samples)", () => {
    const daily = dailyFor(DATE);
    const hourly = hourlyDay(DATE, (h) => (h === 5 ? null : 20), 6);
    const [row] = normalizeDailyToScoreInput(daily, hourly);
    expect(row.windMax).toBeNull();
    expect(row.windUnavailable).toBe(true);
    // Gust (all valid) is unaffected by wind's own invalid sample.
    expect(row.windGust).toBe(6);
    expect(row.gustUnavailable).toBe(false);
  });

  it.each([
    ["undefined", undefined],
    ["string", "18"],
    ["boolean", true],
    ["NaN", NaN],
    ["Infinity", Infinity],
    ["negative", -1],
  ])("one invalid hourly sample (%s) makes the day's wind unavailable", (_label, badValue) => {
    const daily = dailyFor(DATE);
    const hourly = hourlyDay(DATE, (h) => (h === 5 ? badValue : 20), 6);
    const [row] = normalizeDailyToScoreInput(daily, hourly);
    expect(row.windMax).toBeNull();
    expect(row.windUnavailable).toBe(true);
  });

  it("a sparse/short windspeed_10m array (shorter than hourly.time) is unavailable for the hours past its end", () => {
    const daily = dailyFor(DATE);
    const hourly = hourlyDay(DATE, 20, 6);
    hourly.windspeed_10m = hourly.windspeed_10m.slice(0, 5); // only 5 of 24 hours have a value
    const [row] = normalizeDailyToScoreInput(daily, hourly);
    expect(row.windMax).toBeNull();
    expect(row.windUnavailable).toBe(true);
  });

  it("matching-but-unusable hourly samples never fall back to a valid daily maximum (the `??` collision)", () => {
    // Daily field is a perfectly valid, different number (30) from what the
    // (invalid) hourly samples would have produced -- if the old `weighted
    // ?.windMax ?? dailyMax ?? null` pattern were still in place, this would
    // silently become 30. It must stay unavailable instead.
    const daily = dailyFor(DATE, { wind: 30, gust: 30 });
    const hourly = hourlyDay(DATE, () => null, () => null);
    const [row] = normalizeDailyToScoreInput(daily, hourly);
    expect(row.windMax).toBeNull();
    expect(row.windGust).toBeNull();
    expect(row.windUnavailable).toBe(true);
    expect(row.gustUnavailable).toBe(true);
  });
});

describe("normalizeDailyToScoreInput — #518A no-hourly daily fallback: each axis validated independently", () => {
  it("true zero in the daily field is valid, not unavailable", () => {
    const daily = dailyFor(DATE, { wind: 0, gust: 0 });
    const [row] = normalizeDailyToScoreInput(daily, null);
    expect(row.windMax).toBe(0);
    expect(row.windGust).toBe(0);
    expect(row.windUnavailable).toBe(false);
    expect(row.gustUnavailable).toBe(false);
  });

  it.each([
    ["null", null],
    ["undefined", undefined],
    ["string", "18"],
    ["boolean", true],
    ["NaN", NaN],
    ["Infinity", Infinity],
    ["negative", -1],
  ])("invalid daily wind value (%s), no hourly at all, is unavailable -- gust (still valid) is unaffected", (_label, badValue) => {
    const daily = {
      time: [DATE],
      temperature_2m_max: [10],
      precipitation_sum: [0],
      windspeed_10m_max: [badValue],
      windgusts_10m_max: [6],
    };
    const [row] = normalizeDailyToScoreInput(daily, null);
    expect(row.windMax).toBeNull();
    expect(row.windUnavailable).toBe(true);
    expect(row.windGust).toBe(6);
    expect(row.gustUnavailable).toBe(false);
  });

  it("missing windspeed_10m_max key entirely (no hourly) is unavailable, same as an explicit null", () => {
    const daily = {
      time: [DATE],
      temperature_2m_max: [10],
      precipitation_sum: [0],
      windgusts_10m_max: [6],
    };
    const [row] = normalizeDailyToScoreInput(daily, null);
    expect(row.windMax).toBeNull();
    expect(row.windUnavailable).toBe(true);
  });
});

describe("normalizeDailyToScoreInput — #518A full-valid exact parity (no behavior change for valid data)", () => {
  it("summer, hourly-weighted: windMax/windGust/rain numerically identical to pre-#518A values, flags false", () => {
    const daily = dailyFor(DATE, { wind: 20, gust: 22, rain: 0 });
    const [row] = normalizeDailyToScoreInput(daily, hourlyDay(DATE, 20, 22, { rain: 5 }));
    expect(row.windMax).toBe(20); // daytime weight 1.0
    expect(row.windGust).toBe(22);
    expect(row.rain).toBe(5);
    expect(row.windUnavailable).toBe(false);
    expect(row.gustUnavailable).toBe(false);
  });

  it("winter, night-time spike weighting: unchanged numeric windMax, flags false", () => {
    const date = "2026-01-15";
    const daily = dailyFor(date, { wind: 18, gust: 22 });
    const hourly = hourlyDay(date, (h) => (h === 3 ? 18 : 0), (h) => (h === 3 ? 22 : 0));
    const [row] = normalizeDailyToScoreInput(daily, hourly);
    expect(row.windMax).toBeCloseTo(18 * 0.45, 5); // night weight, unchanged formula
    expect(row.windUnavailable).toBe(false);
  });

  it("severe gust-only floor (gust >= 28, wind calm) still applies the existing 0.85 weight floor, flags false", () => {
    const date = "2026-01-15";
    const daily = dailyFor(date, { wind: 2, gust: 30 });
    const hourly = hourlyDay(date, (h) => (h === 3 ? 2 : 0), (h) => (h === 3 ? 30 : 0));
    const [row] = normalizeDailyToScoreInput(daily, hourly);
    expect(row.windGust).toBeCloseTo(30 * 0.85, 5);
    expect(row.gustUnavailable).toBe(false);
  });

  it("severe wind-only floor (wind >= 22, gust calm) still applies the existing 0.85 weight floor, flags false", () => {
    const date = "2026-01-15";
    const daily = dailyFor(date, { wind: 25, gust: 2 });
    const hourly = hourlyDay(date, (h) => (h === 3 ? 25 : 0), (h) => (h === 3 ? 2 : 0));
    const [row] = normalizeDailyToScoreInput(daily, hourly);
    expect(row.windMax).toBeCloseTo(25 * 0.85, 5);
    expect(row.windUnavailable).toBe(false);
  });

  it("24-hour valid rain series sums correctly, unaffected by the new wind/gust flags", () => {
    const daily = dailyFor(DATE);
    const hourly = hourlyDay(DATE, 5, 6);
    hourly.precipitation = hourly.precipitation.map(() => 1); // 1mm every hour
    const [row] = normalizeDailyToScoreInput(daily, hourly);
    expect(row.rain).toBeGreaterThan(0);
    expect(row.windUnavailable).toBe(false);
  });

  it("hourly = null daily fallback with fully valid daily fields: unchanged values, flags false", () => {
    const daily = dailyFor(DATE, { wind: 12, gust: 15, rain: 3 });
    const [row] = normalizeDailyToScoreInput(daily, null);
    expect(row.windMax).toBe(12);
    expect(row.windGust).toBe(15);
    expect(row.rain).toBe(3);
    expect(row.windUnavailable).toBe(false);
    expect(row.gustUnavailable).toBe(false);
  });
});
