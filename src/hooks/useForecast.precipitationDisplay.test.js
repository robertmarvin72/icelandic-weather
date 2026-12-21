// Ticket #442 (item 5) — NEW test file. precipitationDisplay: the
// provider's own raw DAILY precipitation total, added to useForecast's
// rows AFTER scoreSiteDay(row) has already run on the untouched row,
// exactly like windMaxDisplay/windGustDisplay (see
// useForecast.windDisplay.test.js for that existing #461 precedent).
// Never fed into scoring; never borrows the normalized/time-weighted
// row.rain.
import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { useForecast } from "./useForecast";

vi.mock("../lib/forecastCache", () => ({ getForecast: vi.fn() }));

import { getForecast } from "../lib/forecastCache";

beforeEach(() => vi.clearAllMocks());

function hoursArray(fillValue, overrides = {}) {
  const arr = new Array(24).fill(fillValue);
  for (const [h, v] of Object.entries(overrides)) arr[Number(h)] = v;
  return arr;
}

function buildHourlyTimes(dateStr) {
  return Array.from({ length: 24 }, (_, h) => `${dateStr}T${String(h).padStart(2, "0")}:00`);
}

describe("useForecast — #442 precipitationDisplay (raw daily total, presentation-only)", () => {
  it("night-weighted rain series vs daily raw total: precipitationDisplay shows the RAW 24mm total while the normalized row.rain/points/class stay the lower, time-weighted value", async () => {
    const date = "2026-09-10";
    // All 24mm of rain concentrated in the 6 night hours (weight 0.45 each)
    // -> weighted rain = 6 * 4 * 0.45 = 10.8mm, well below the raw 24mm total.
    const precip = hoursArray(0, { 0: 4, 1: 4, 2: 4, 3: 4, 4: 4, 5: 4 });
    const daily = {
      time: [date],
      temperature_2m_max: [8],
      temperature_2m_min: [3],
      precipitation_sum: [24],
      windspeed_10m_max: [5],
      windgusts_10m_max: [7],
      winddirection_10m_dominant: [180],
      weathercode: [61],
    };
    const hourly = {
      time: buildHourlyTimes(date),
      windspeed_10m: hoursArray(5),
      windgusts_10m: hoursArray(7),
      precipitation: precip,
    };
    getForecast.mockResolvedValue({ daily, hourly });
    const { result } = renderHook(() => useForecast(1, 1));
    await waitFor(() => expect(result.current.rows.length).toBe(1));

    const row = result.current.rows[0];
    expect(row.precipitationDisplay).toBe(24);
    expect(row.rain).toBeCloseTo(10.8);
    expect(row.rain).not.toBe(row.precipitationDisplay);

    // Baseline parity: every scoring-facing field matches independently
    // computing the same pipeline the real hook uses internally — proves
    // adding precipitationDisplay changed nothing about scoring/decisions.
    const { normalizeDailyToScoreInput } = await import("../lib/forecastNormalize");
    const { scoreSiteDay } = await import("../lib/scoring");
    const baseline = normalizeDailyToScoreInput(daily, hourly).map((r) => {
      const s = scoreSiteDay(r);
      return { ...r, class: s.finalClass, points: s.points };
    });
    expect(row.rain).toEqual(baseline[0].rain);
    expect(row.points).toEqual(baseline[0].points);
    expect(row.class).toEqual(baseline[0].class);
  });

  it("daily-only fallback (no hourly at all): precipitationDisplay equals the same raw daily value row.rain already falls back to", async () => {
    const daily = {
      time: ["2026-03-01"],
      temperature_2m_max: [4],
      temperature_2m_min: [-1],
      precipitation_sum: [7],
      windspeed_10m_max: [22],
      windgusts_10m_max: [30],
      winddirection_10m_dominant: [90],
      weathercode: [61],
    };
    getForecast.mockResolvedValue({ daily, hourly: null });
    const { result } = renderHook(() => useForecast(1, 1));
    await waitFor(() => expect(result.current.rows.length).toBe(1));

    expect(result.current.rows[0].precipitationDisplay).toBe(7);
    expect(result.current.rows[0].rain).toBe(7);
  });

  it.each([
    [null, null],
    [undefined, null],
    ["18", null],
    [true, null],
    [NaN, null],
    [Infinity, null],
    [-5, null],
    [0, 0],
    [12.4, 12.4],
  ])("validDailyMax(%p) -> %p via the real hook's precipitationDisplay", async (raw, expected) => {
    const daily = {
      time: ["2026-04-01"],
      temperature_2m_max: [10],
      temperature_2m_min: [5],
      precipitation_sum: [raw],
      windspeed_10m_max: [5],
      windgusts_10m_max: [7],
      winddirection_10m_dominant: [0],
      weathercode: [0],
    };
    getForecast.mockResolvedValue({ daily, hourly: null });
    const { result } = renderHook(() => useForecast(1, 1));
    await waitFor(() => expect(result.current.rows.length).toBe(1));

    expect(result.current.rows[0].precipitationDisplay).toBe(expected);
  });

  it("two different dates keep their own distinct raw daily totals — no cross-day bleed", async () => {
    const daily = {
      time: ["2026-06-01", "2026-06-02"],
      temperature_2m_max: [10, 11],
      temperature_2m_min: [5, 6],
      precipitation_sum: [3, 0],
      windspeed_10m_max: [6, 20],
      windgusts_10m_max: [9, 28],
      winddirection_10m_dominant: [0, 0],
      weathercode: [0, 0],
    };
    getForecast.mockResolvedValue({ daily, hourly: null });
    const { result } = renderHook(() => useForecast(1, 1));
    await waitFor(() => expect(result.current.rows.length).toBe(2));

    expect(result.current.rows[0].precipitationDisplay).toBe(3);
    expect(result.current.rows[1].precipitationDisplay).toBe(0);
  });

  it("adding precipitationDisplay causes no additional provider request", async () => {
    getForecast.mockResolvedValue({
      daily: {
        time: ["2026-06-01"],
        temperature_2m_max: [10],
        temperature_2m_min: [5],
        precipitation_sum: [1],
        windspeed_10m_max: [6],
        windgusts_10m_max: [9],
        winddirection_10m_dominant: [0],
        weathercode: [0],
      },
      hourly: null,
    });
    const { result } = renderHook(() => useForecast(1, 1));
    await waitFor(() => expect(result.current.rows.length).toBe(1));
    expect(getForecast).toHaveBeenCalledTimes(1);
  });
});
