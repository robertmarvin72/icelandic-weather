// Ticket #461 (approved Option B, implementation lot) — NEW test file.
// windMaxDisplay/windGustDisplay: the provider's own raw DAILY maximum,
// added to useForecast's rows AFTER scoreSiteDay(row) has already run on
// the untouched row, exactly like summaryCode/summaryTextKey (see
// useForecast.scoringInvariance.test.js for that existing precedent).
// Never fed into scoring; never borrows the weighted windMax/windGust.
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

describe("useForecast — #461 windMaxDisplay/windGustDisplay (raw daily maxima, presentation-only)", () => {
  it("RC-01 reproduction: isolated 18 m/s event at 03:00 vs 12:00 — windMaxDisplay is 18 both times, legacy windMax retains 8.1 vs 18", async () => {
    const date = "2026-07-10";
    for (const [hour, lat] of [[3, 1], [12, 2]]) {
      const winds = hoursArray(0, { [hour]: 18 });
      const gusts = hoursArray(0, { [hour]: 10 });
      const daily = {
        time: [date],
        temperature_2m_max: [10],
        temperature_2m_min: [5],
        precipitation_sum: [0],
        windspeed_10m_max: [18],
        windgusts_10m_max: [10],
        winddirection_10m_dominant: [180],
        weathercode: [1],
      };
      const hourly = {
        time: buildHourlyTimes(date),
        windspeed_10m: winds,
        windgusts_10m: gusts,
        precipitation: hoursArray(0),
      };
      getForecast.mockResolvedValueOnce({ daily, hourly });
      const { result } = renderHook(() => useForecast(lat, lat));
      await waitFor(() => expect(result.current.rows.length).toBe(1));

      expect(result.current.rows[0].windMaxDisplay).toBe(18);
      expect(result.current.rows[0].windMax).toBe(hour === 3 ? 8.1 : 18);
    }
  });

  it("daily-only fallback (no hourly at all): windMaxDisplay equals the same raw daily value windMax already falls back to", async () => {
    const daily = {
      time: ["2026-03-01"],
      temperature_2m_max: [4],
      temperature_2m_min: [-1],
      precipitation_sum: [2],
      windspeed_10m_max: [22],
      windgusts_10m_max: [30],
      winddirection_10m_dominant: [90],
      weathercode: [61],
    };
    getForecast.mockResolvedValue({ daily, hourly: null });
    const { result } = renderHook(() => useForecast(1, 1));
    await waitFor(() => expect(result.current.rows.length).toBe(1));

    expect(result.current.rows[0].windMaxDisplay).toBe(22);
    expect(result.current.rows[0].windGustDisplay).toBe(30);
    expect(result.current.rows[0].windMax).toBe(22);
  });

  it("a NaN-poisoned legacy windMax (RC-04 Case B, now #518A-corrected) does not contaminate windMaxDisplay — it stays the valid raw daily number", async () => {
    const date = "2026-05-05";
    const daily = {
      time: [date],
      temperature_2m_max: [12],
      temperature_2m_min: [6],
      precipitation_sum: [0],
      windspeed_10m_max: [15],
      windgusts_10m_max: [20],
      winddirection_10m_dominant: [200],
      weathercode: [0],
    };
    const hourly = {
      time: buildHourlyTimes(date),
      windspeed_10m: hoursArray(10, { 5: NaN }),
      windgusts_10m: hoursArray(12),
      precipitation: hoursArray(0),
    };
    getForecast.mockResolvedValue({ daily, hourly });
    const { result } = renderHook(() => useForecast(1, 1));
    await waitFor(() => expect(result.current.rows.length).toBe(1));

    // Ticket #518A — previously this NaN-poisoned sample silently produced
    // a NaN windMax (pre-existing bug, now fixed): a single invalid hourly
    // sample now makes the whole day's normalizer-origin windMax explicitly
    // unavailable (null + windUnavailable flag), never a poisoned number.
    expect(result.current.rows[0].windMax).toBeNull();
    expect(result.current.rows[0].windUnavailable).toBe(true);
    expect(result.current.rows[0].windMaxDisplay).toBe(15); // unaffected — reads daily field directly
  });

  it("missing raw daily field (undefined) never borrows the weighted windMax, even when windMax is a valid number", async () => {
    const date = "2026-09-09";
    const daily = {
      time: [date],
      temperature_2m_max: [11],
      temperature_2m_min: [6],
      precipitation_sum: [1],
      // windspeed_10m_max / windgusts_10m_max deliberately absent
      winddirection_10m_dominant: [45],
      weathercode: [2],
    };
    const hourly = {
      time: buildHourlyTimes(date),
      windspeed_10m: hoursArray(10),
      windgusts_10m: hoursArray(12),
      precipitation: hoursArray(0),
    };
    getForecast.mockResolvedValue({ daily, hourly });
    const { result } = renderHook(() => useForecast(1, 1));
    await waitFor(() => expect(result.current.rows.length).toBe(1));

    expect(result.current.rows[0].windMax).toBeGreaterThan(0); // legacy weighted value exists
    expect(result.current.rows[0].windMaxDisplay).toBeNull(); // display field stays null, never borrows it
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
    [18, 18],
  ])("validDailyMax(%p) -> %p via the real hook's windMaxDisplay", async (raw, expected) => {
    const daily = {
      time: ["2026-04-01"],
      temperature_2m_max: [10],
      temperature_2m_min: [5],
      precipitation_sum: [0],
      windspeed_10m_max: [raw],
      windgusts_10m_max: [5],
      winddirection_10m_dominant: [0],
      weathercode: [0],
    };
    getForecast.mockResolvedValue({ daily, hourly: null });
    const { result } = renderHook(() => useForecast(1, 1));
    await waitFor(() => expect(result.current.rows.length).toBe(1));

    expect(result.current.rows[0].windMaxDisplay).toBe(expected);
  });

  it("two different dates keep their own distinct raw daily maxima — no cross-day bleed (N1 date-alignment check)", async () => {
    const daily = {
      time: ["2026-06-01", "2026-06-02"],
      temperature_2m_max: [10, 11],
      temperature_2m_min: [5, 6],
      precipitation_sum: [0, 0],
      windspeed_10m_max: [6, 20],
      windgusts_10m_max: [9, 28],
      winddirection_10m_dominant: [0, 0],
      weathercode: [0, 0],
    };
    getForecast.mockResolvedValue({ daily, hourly: null });
    const { result } = renderHook(() => useForecast(1, 1));
    await waitFor(() => expect(result.current.rows.length).toBe(2));

    expect(result.current.rows[0].windMaxDisplay).toBe(6);
    expect(result.current.rows[0].windGustDisplay).toBe(9);
    expect(result.current.rows[1].windMaxDisplay).toBe(20);
    expect(result.current.rows[1].windGustDisplay).toBe(28);
  });

  it("adding the display fields causes no additional provider request — getForecast is still called exactly once", async () => {
    getForecast.mockResolvedValue({
      daily: {
        time: ["2026-06-01"],
        temperature_2m_max: [10],
        temperature_2m_min: [5],
        precipitation_sum: [0],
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

  it("every scoring-facing field is byte-identical to the pre-#461 baseline for an identical fixture (parity, not a new scoring path)", async () => {
    const daily = {
      time: ["2026-09-08", "2026-09-09"],
      temperature_2m_max: [15, 14],
      temperature_2m_min: [8, 7],
      precipitation_sum: [0, 0],
      windspeed_10m_max: [5, 6],
      windgusts_10m_max: [8, 9],
      winddirection_10m_dominant: [180, 190],
      weathercode: [3, 3],
    };
    getForecast.mockResolvedValue({ daily, hourly: null });
    const { result } = renderHook(() => useForecast(1, 1));
    await waitFor(() => expect(result.current.rows.length).toBe(2));

    // Baseline computed independently, the same way useForecast.js itself
    // does internally (not re-importing useForecast's own output).
    const { normalizeDailyToScoreInput } = await import("../lib/forecastNormalize");
    const { scoreSiteDay } = await import("../lib/scoring");
    const baseline = normalizeDailyToScoreInput(daily, null).map((row) => {
      const s = scoreSiteDay(row);
      return { ...row, class: s.finalClass, points: s.points, basePts: s.basePts, windPen: s.windPen, gustPen: s.gustPen, rainPen: s.rainPen, precipTimingMultiplier: s.precipTimingMultiplier, season: s.season };
    });

    for (const field of ["code", "points", "class", "basePts", "windPen", "gustPen", "rainPen", "precipTimingMultiplier", "season", "tmax", "tmin", "rain", "windMax", "windGust"]) {
      expect(result.current.rows[0][field]).toEqual(baseline[0][field]);
      expect(result.current.rows[1][field]).toEqual(baseline[1][field]);
    }
  });
});
