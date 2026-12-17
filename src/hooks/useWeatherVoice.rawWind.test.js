// Ticket #461 (weather-voice slice) — NEW file. The homepage Weather Voice
// adapter now passes the engine's windMax argument from
// todayRow.windMaxDisplay (the provider's own raw daily maximum), not the
// legacy time-weighted todayRow.windMax. Covers: the raw18-at-03:00/12:00
// divergence (RC-01-style), the strict 5/10/15 boundary comparators
// unchanged, invalid/missing raw suppresses ALL conditions (including
// cold) with no weighted fallback, gust independence, no stale episode
// across a raw-driven condition change, and a real useForecast ->
// useWeatherVoice integration for the divergent case (not a stubbed
// engine alone).
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, waitFor, act } from "@testing-library/react";
import { useWeatherVoice } from "./useWeatherVoice";
import { useForecast } from "./useForecast";

vi.mock("../lib/forecastCache", () => ({ getForecast: vi.fn() }));
import { getForecast } from "../lib/forecastCache";

const DAY1 = "2026-07-10";
const DAY2 = "2026-07-11";
const NOW_DAY1 = Date.UTC(2026, 6, 10, 12, 0, 0); // Atlantic/Reykjavik has no DST -> equals UTC
const NOW_DAY2 = Date.UTC(2026, 6, 11, 12, 0, 0);
const SITE = { id: "site-a", lat: 64.1, lon: -21.9 };

function fakeStorage() {
  const map = new Map();
  return { getItem: (k) => (map.has(k) ? map.get(k) : null), setItem: (k, v) => map.set(k, v) };
}

const t = (k) => k;

// Warm/clear/dry baseline (tmax16, rain0, code0) — isolates the wind axis
// exactly, per the accepted review clarification's boundary-fixture guidance.
function warmClearDryRow(date, { windMaxDisplay, windMax = 0, windGustDisplay, tmax = 16, rain = 0, code = 0 } = {}) {
  const row = { date, tmax, windMax, rain, code };
  if (windMaxDisplay !== undefined) row.windMaxDisplay = windMaxDisplay;
  if (windGustDisplay !== undefined) row.windGustDisplay = windGustDisplay;
  return row;
}

function baseArgs(overrides = {}) {
  return {
    enabled: true,
    site: SITE,
    rows: [],
    requestedFor: { lat: SITE.lat, lon: SITE.lon },
    loading: false,
    error: null,
    lang: "is",
    t,
    now: () => NOW_DAY1,
    rng: () => 0,
    storage: fakeStorage(),
    ...overrides,
  };
}

describe("useWeatherVoice — #461 raw-wind adapter: divergence from legacy weighted windMax", () => {
  it("raw18 selects extreme_wind/serious regardless of time-of-day weighting — legacy windMax 8.1 (03:00) vs 18 (12:00) both yield the SAME result once windMaxDisplay is 18", () => {
    for (const legacyWindMax of [8.1, 18]) {
      const { result } = renderHook(() =>
        useWeatherVoice(baseArgs({ rows: [warmClearDryRow(DAY1, { windMax: legacyWindMax, windMaxDisplay: 18, tmax: 4, rain: 5, code: 61 })] }))
      );
      expect(result.current.presentation).toMatchObject({ show: true, condition: "extreme_wind", mood: "wrecked", severity: 3 });
      expect(result.current.presentation.voiceLevel).toBe("serious");
    }
  });

  it("raw16 with a calm legacy weighted 7.2 still selects extreme_wind — the engine receives the raw value, not the weighted one", () => {
    const { result } = renderHook(() =>
      useWeatherVoice(baseArgs({ rows: [warmClearDryRow(DAY1, { windMax: 7.2, windMaxDisplay: 16, tmax: 4, rain: 5, code: 61 })] }))
    );
    expect(result.current.presentation).toMatchObject({ show: true, condition: "extreme_wind" });
  });

  it("converse: raw4 with a high legacy weighted 18 follows the existing nonwind rule (excellent), never extreme_wind", () => {
    const { result } = renderHook(() =>
      useWeatherVoice(baseArgs({ rows: [warmClearDryRow(DAY1, { windMax: 18, windMaxDisplay: 4 })] }))
    );
    expect(result.current.presentation).toMatchObject({ show: true, condition: "excellent" });
  });

  it("toggling ONLY the legacy weighted windMax, with windMaxDisplay held constant, never changes the selected voice condition", () => {
    const { result, rerender } = renderHook((props) => useWeatherVoice(props), {
      initialProps: baseArgs({ rows: [warmClearDryRow(DAY1, { windMax: 3, windMaxDisplay: 3 })] }),
    });
    expect(result.current.presentation).toMatchObject({ condition: "excellent" });

    rerender(baseArgs({ rows: [warmClearDryRow(DAY1, { windMax: 20, windMaxDisplay: 3 })] }));
    expect(result.current.presentation).toMatchObject({ condition: "excellent" }); // unchanged
  });

  it("a high windGustDisplay never drives a wind voice condition — wind is wind, not gust", () => {
    const { result } = renderHook(() =>
      useWeatherVoice(baseArgs({ rows: [warmClearDryRow(DAY1, { windMaxDisplay: 3, windGustDisplay: 30 })] }))
    );
    expect(result.current.presentation).toMatchObject({ condition: "excellent" }); // calm wind, huge gust ignored
  });
});

describe("useWeatherVoice — #461 strict 5/10/15 m/s boundary comparators unchanged", () => {
  it.each([
    [5, "excellent"],
    [5.0001, "sun_wind"],
    [10, "sun_wind"],
    [10.0001, "strong_wind"],
    [15, "strong_wind"],
    [15.0001, "extreme_wind"],
  ])("windMaxDisplay=%s -> %s", (windMaxDisplay, expectedCondition) => {
    const { result } = renderHook(() => useWeatherVoice(baseArgs({ rows: [warmClearDryRow(DAY1, { windMaxDisplay })] })));
    expect(result.current.presentation).toMatchObject({ show: true, condition: expectedCondition });
  });
});

describe("useWeatherVoice — #461 invalid/missing raw wind suppresses ALL conditions, no old fallback", () => {
  it.each([
    ["null", null],
    ["undefined", undefined],
    ["string", "18"],
    ["boolean", true],
    ["NaN", NaN],
    ["Infinity", Infinity],
    ["negative", -5],
  ])("windMaxDisplay=%s with a valid legacy weighted windMax: show:false, never the old weighted fallback", (_label, badValue) => {
    const { result } = renderHook(() =>
      useWeatherVoice(baseArgs({ rows: [warmClearDryRow(DAY1, { windMax: 3, windMaxDisplay: badValue, tmax: 16, rain: 0, code: 0 })] }))
    );
    expect(result.current.presentation).toEqual({ show: false });
  });

  it("true 0 is valid and allows ordinary nonwind rule evaluation (real calm, not missing)", () => {
    const { result } = renderHook(() => useWeatherVoice(baseArgs({ rows: [warmClearDryRow(DAY1, { windMaxDisplay: 0 })] })));
    expect(result.current.presentation).toMatchObject({ show: true, condition: "excellent" });
  });

  it("missing raw wind suppresses even a cold-weather result — accepted consequence of the existing four-valid-fields rule, not a bug", () => {
    const { result } = renderHook(() =>
      useWeatherVoice(baseArgs({ rows: [warmClearDryRow(DAY1, { tmax: 3, windMaxDisplay: null, rain: 0, code: 0 })] }))
    );
    expect(result.current.presentation).toEqual({ show: false }); // NOT { condition: "cold" }
  });
});

describe("useWeatherVoice — #461 no stale episode/supplement/share across a raw-driven rerender", () => {
  it("rerendering from a calm (excellent) raw episode to an extreme_wind raw episode replaces the presentation and episodeKey, never a stale leftover", () => {
    const { result, rerender } = renderHook((props) => useWeatherVoice(props), {
      initialProps: baseArgs({ rows: [warmClearDryRow(DAY1, { windMaxDisplay: 3 })] }),
    });
    expect(result.current.presentation).toMatchObject({ condition: "excellent" });
    const oldKey = result.current.episodeKey;
    const oldCommentId = result.current.presentation.comment.id;

    rerender(baseArgs({ rows: [warmClearDryRow(DAY1, { windMaxDisplay: 18, tmax: 4, rain: 5, code: 61 })] }));
    expect(result.current.presentation).toMatchObject({ show: true, condition: "extreme_wind" });
    expect(result.current.presentation.comment.id).not.toBe(oldCommentId);
    expect(result.current.episodeKey).not.toBe(oldKey);
    expect(result.current.shareSnapshot).toBeNull(); // serious conditions are never shareable
  });

  it("rerendering from a valid raw episode to a missing raw value clears the presentation and share snapshot, no stale text", () => {
    const { result, rerender } = renderHook((props) => useWeatherVoice(props), {
      initialProps: baseArgs({ rows: [warmClearDryRow(DAY1, { windMaxDisplay: 3 })] }),
    });
    expect(result.current.presentation.show).toBe(true);
    expect(result.current.shareSnapshot).not.toBeNull();

    rerender(baseArgs({ rows: [warmClearDryRow(DAY1, { windMaxDisplay: null })] }));
    expect(result.current.presentation).toEqual({ show: false });
    expect(result.current.episodeKey).toBeNull();
    expect(result.current.shareSnapshot).toBeNull();
  });
});

describe("useWeatherVoice — #461 two dates, distinct raw values, today's-date selection unaffected", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("day1's raw extreme wind and day2's raw calm each drive their own day's condition correctly across a midnight rollover", () => {
    let currentTime = NOW_DAY1;
    const now = () => currentTime;
    const rows = [
      warmClearDryRow(DAY1, { windMaxDisplay: 18, tmax: 4, rain: 5, code: 61 }), // day1: extreme_wind
      warmClearDryRow(DAY2, { windMaxDisplay: 3 }), // day2: excellent
    ];

    const { result, rerender } = renderHook((props) => useWeatherVoice(props), {
      initialProps: baseArgs({ now, rows }),
    });
    expect(result.current.presentation).toMatchObject({ condition: "extreme_wind" });

    currentTime = NOW_DAY2;
    act(() => {
      vi.advanceTimersByTime(60000); // the hook's own midnight-eligibility poll interval
    });
    rerender(baseArgs({ now, rows }));
    expect(result.current.presentation).toMatchObject({ condition: "excellent" });
  });
});

describe("useWeatherVoice + useForecast — #461 real integration for the divergent case (not a stubbed engine alone)", () => {
  beforeEach(() => vi.clearAllMocks());

  function hoursArray(fillValue, overrides = {}) {
    const arr = new Array(24).fill(fillValue);
    for (const [h, v] of Object.entries(overrides)) arr[Number(h)] = v;
    return arr;
  }
  function buildHourlyTimes(dateStr) {
    return Array.from({ length: 24 }, (_, h) => `${dateStr}T${String(h).padStart(2, "0")}:00`);
  }

  it("a real isolated 18 m/s hourly event at 03:00, flowing through the REAL useForecast hook, produces extreme_wind via the REAL useWeatherVoice hook — the engine actually receives the raw daily maximum, not an arbitrary stubbed value", async () => {
    const winds = hoursArray(0, { 3: 18 });
    const gusts = hoursArray(0, { 3: 10 });
    const daily = {
      time: [DAY1],
      temperature_2m_max: [4],
      temperature_2m_min: [-1],
      precipitation_sum: [5],
      windspeed_10m_max: [18],
      windgusts_10m_max: [10],
      winddirection_10m_dominant: [180],
      weathercode: [61],
    };
    const hourly = { time: buildHourlyTimes(DAY1), windspeed_10m: winds, windgusts_10m: gusts, precipitation: hoursArray(5 / 24) };
    getForecast.mockResolvedValue({ daily, hourly });

    const { result } = renderHook(() => {
      const forecast = useForecast(SITE.lat, SITE.lon);
      const voice = useWeatherVoice({
        enabled: true,
        site: SITE,
        rows: forecast.rows,
        requestedFor: forecast.requestedFor,
        loading: forecast.loading,
        error: forecast.error,
        lang: "is",
        t,
        now: () => NOW_DAY1,
        rng: () => 0,
        storage: fakeStorage(),
      });
      return { forecast, voice };
    });

    await waitFor(() => expect(result.current.forecast.rows.length).toBe(1));
    // Confirm the real divergence actually exists in this fixture before
    // asserting on the voice outcome — otherwise this would not be proving
    // anything about which field the adapter reads.
    expect(result.current.forecast.rows[0].windMax).toBeLessThan(10); // legacy weighted (8.1-ish, night-weighted)
    expect(result.current.forecast.rows[0].windMaxDisplay).toBe(18); // raw daily maximum

    await waitFor(() => expect(result.current.voice.presentation.show).toBe(true));
    expect(result.current.voice.presentation).toMatchObject({ condition: "extreme_wind", mood: "wrecked", severity: 3 });
  });
});
