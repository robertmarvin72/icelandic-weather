// @vitest-environment node
import { describe, it, expect, beforeEach } from "vitest";
import {
  floorToUtcHourIso,
  confirmCustomerAuth,
  buildUpstreamUrl,
  validateHourlySeries,
  historyWindowIndices,
  classifyFetchError,
  createWeatherCache,
  getOrCreateAnchorIso,
  resetAnchorForTests,
  fetchPointWeather,
  HOURLY_VARIABLES,
} from "./core.js";
import { OPEN_METEO_CUSTOMER_HOST, OPEN_METEO_PUBLIC_HOST } from "../openMeteoAuth.js";
import { buildExpectedUtcHours } from "../../../src/lib/fjallabakUtcTime.js";

const ANCHOR_ISO = "2026-01-07T06:00:00.000Z";

/** A fully valid, axis-correct 168-hour fixture keyed to ANCHOR_ISO (or a supplied anchor). */
function makeFullHourly(anchorIso = ANCHOR_ISO) {
  const time = buildExpectedUtcHours(anchorIso);
  const hourly = { time };
  for (const v of HOURLY_VARIABLES) hourly[v] = time.map((_, i) => (v === "is_day" ? i % 2 : 1.5));
  const hourlyUnits = {
    temperature_2m: "°C",
    cloud_cover: "%",
    cloud_cover_low: "%",
    visibility: "m",
    snowfall: "cm",
    snow_depth: "m",
    rain: "mm",
    precipitation: "mm",
    wind_speed_10m: "m/s",
    wind_gusts_10m: "m/s",
    is_day: "",
  };
  return { hourly, hourlyUnits, utcOffsetSeconds: 0 };
}

describe("floorToUtcHourIso", () => {
  it("zeroes minutes/seconds/ms and keeps the hour", () => {
    expect(floorToUtcHourIso(new Date("2026-03-05T14:37:52.123Z"))).toBe("2026-03-05T14:00:00Z");
  });
});

describe("confirmCustomerAuth (#511)", () => {
  it("confirms a customer-host + non-blank key auth object", () => {
    expect(confirmCustomerAuth({ host: OPEN_METEO_CUSTOMER_HOST, apiKey: "k", failClosed: false })).toEqual({
      host: OPEN_METEO_CUSTOMER_HOST,
      apiKey: "k",
    });
  });

  it("rejects the public-host fallback even with a key present", () => {
    expect(confirmCustomerAuth({ host: OPEN_METEO_PUBLIC_HOST, apiKey: null, failClosed: false })).toBe(null);
  });

  it("rejects a fail-closed result (host/apiKey both null)", () => {
    expect(confirmCustomerAuth({ host: null, apiKey: null, failClosed: true })).toBe(null);
  });

  it("rejects a customer host with a blank/missing key", () => {
    expect(confirmCustomerAuth({ host: OPEN_METEO_CUSTOMER_HOST, apiKey: "", failClosed: false })).toBe(null);
    expect(confirmCustomerAuth(null)).toBe(null);
    expect(confirmCustomerAuth(undefined)).toBe(null);
  });
});

describe("buildUpstreamUrl", () => {
  it("uses the customer host and the full 11-variable contract, never echoing lat/lon oddly", () => {
    const url = buildUpstreamUrl({ host: "https://customer-api.open-meteo.com", apiKey: "SYNTHETIC_KEY", lat: 1.23456, lon: -2.3456 });
    expect(url.startsWith("https://customer-api.open-meteo.com/v1/forecast?")).toBe(true);
    expect(url).toContain("apikey=SYNTHETIC_KEY");
    expect(url).toContain("past_days=4");
    expect(url).toContain("forecast_days=3");
    expect(url).toContain("wind_speed_unit=ms");
    expect(url).toContain("precipitation_unit=mm");
    for (const v of HOURLY_VARIABLES) expect(url).toContain(v);
  });
});

describe("validateHourlySeries -- axis (H2)", () => {
  it("passes a complete, axis-correct 168-slot payload", () => {
    const { hourly, hourlyUnits, utcOffsetSeconds } = makeFullHourly();
    const result = validateHourlySeries({ hourly, hourlyUnits, utcOffsetSeconds, anchorIso: ANCHOR_ISO });
    expect(result.axisValid).toBe(true);
    expect(result.ok).toBe(true);
  });

  it("rejects a short series (168-count alone is not enough)", () => {
    const { hourly, hourlyUnits } = makeFullHourly();
    hourly.time = hourly.time.slice(0, 100);
    for (const v of HOURLY_VARIABLES) hourly[v] = hourly[v].slice(0, 100);
    const result = validateHourlySeries({ hourly, hourlyUnits, utcOffsetSeconds: 0, anchorIso: ANCHOR_ISO });
    expect(result.axisValid).toBe(false);
    expect(result.axisReason).toBe("axis_mismatch");
  });

  it("rejects a 30-minute-shifted axis even though it is 168 increasing, duplicate-free timestamps (the exact v1 regression)", () => {
    const { hourly, hourlyUnits } = makeFullHourly();
    hourly.time = hourly.time.map((t) => new Date(Date.parse(t) + 30 * 60 * 1000).toISOString());
    const result = validateHourlySeries({ hourly, hourlyUnits, utcOffsetSeconds: 0, anchorIso: ANCHOR_ISO });
    expect(result.axisValid).toBe(false);
    expect(result.axisReason).toBe("axis_mismatch");
  });

  it("rejects an axis shifted by whole days (wrong start date)", () => {
    const { hourly, hourlyUnits } = makeFullHourly();
    hourly.time = hourly.time.map((t) => new Date(Date.parse(t) + 24 * 3600 * 1000).toISOString());
    const result = validateHourlySeries({ hourly, hourlyUnits, utcOffsetSeconds: 0, anchorIso: ANCHOR_ISO });
    expect(result.axisValid).toBe(false);
  });

  it("treats offset-less timestamps (no Z, Open-Meteo's real GMT format) as UTC and still matches the axis", () => {
    const { hourly, hourlyUnits } = makeFullHourly();
    hourly.time = hourly.time.map((t) => t.replace(/\.\d{3}Z$/, ""));
    const result = validateHourlySeries({ hourly, hourlyUnits, utcOffsetSeconds: 0, anchorIso: ANCHOR_ISO });
    expect(result.axisValid).toBe(true);
    expect(result.ok).toBe(true);
  });

  it("rejects a missing utc_offset_seconds (undefined !== 0)", () => {
    const { hourly, hourlyUnits } = makeFullHourly();
    const result = validateHourlySeries({ hourly, hourlyUnits, utcOffsetSeconds: undefined, anchorIso: ANCHOR_ISO });
    expect(result.axisValid).toBe(false);
    expect(result.axisReason).toBe("utc_offset_mismatch");
  });

  it("rejects a non-zero utc_offset_seconds", () => {
    const { hourly, hourlyUnits } = makeFullHourly();
    const result = validateHourlySeries({ hourly, hourlyUnits, utcOffsetSeconds: 3600, anchorIso: ANCHOR_ISO });
    expect(result.axisValid).toBe(false);
    expect(result.axisReason).toBe("utc_offset_mismatch");
  });

  it("rejects an unparseable anchor", () => {
    const { hourly, hourlyUnits } = makeFullHourly();
    const result = validateHourlySeries({ hourly, hourlyUnits, utcOffsetSeconds: 0, anchorIso: "garbage" });
    expect(result.axisValid).toBe(false);
    expect(result.axisReason).toBe("invalid_anchor");
  });

  it("handles a missing `hourly` block without throwing", () => {
    const result = validateHourlySeries({ hourly: undefined, hourlyUnits: undefined, utcOffsetSeconds: 0, anchorIso: ANCHOR_ISO });
    expect(result.axisValid).toBe(false);
    expect(result.axisReason).toBe("missing_time");
  });
});

describe("validateHourlySeries -- per-variable masking (H4)", () => {
  it("masks an out-of-range cloud_cover value (150%) to null instead of accepting it (the exact v1 regression)", () => {
    const { hourly, hourlyUnits } = makeFullHourly();
    hourly.cloud_cover[10] = 150;
    const result = validateHourlySeries({ hourly, hourlyUnits, utcOffsetSeconds: 0, anchorIso: ANCHOR_ISO });
    expect(result.axisValid).toBe(true);
    expect(result.ok).toBe(false);
    expect(result.maskedHourly.cloud_cover[10]).toBe(null);
    expect(result.perVariable.cloud_cover.invalid).toBe(1);
  });

  it("masks a negative rain value to null instead of accepting it (the exact v1 regression)", () => {
    const { hourly, hourlyUnits } = makeFullHourly();
    hourly.rain[20] = -3;
    const result = validateHourlySeries({ hourly, hourlyUnits, utcOffsetSeconds: 0, anchorIso: ANCHOR_ISO });
    expect(result.maskedHourly.rain[20]).toBe(null);
    expect(result.ok).toBe(false);
  });

  it("allows a negative temperature (no lower bound for temperature_2m)", () => {
    const { hourly, hourlyUnits } = makeFullHourly();
    hourly.temperature_2m[5] = -18.4;
    const result = validateHourlySeries({ hourly, hourlyUnits, utcOffsetSeconds: 0, anchorIso: ANCHOR_ISO });
    expect(result.maskedHourly.temperature_2m[5]).toBe(-18.4);
    expect(result.perVariable.temperature_2m.invalid).toBe(0);
  });

  it("rejects is_day values that are not exactly 0 or 1 (true/false/2 all masked)", () => {
    const { hourly, hourlyUnits } = makeFullHourly();
    hourly.is_day[0] = true;
    hourly.is_day[1] = 2;
    hourly.is_day[2] = false;
    const result = validateHourlySeries({ hourly, hourlyUnits, utcOffsetSeconds: 0, anchorIso: ANCHOR_ISO });
    expect(result.maskedHourly.is_day[0]).toBe(null);
    expect(result.maskedHourly.is_day[1]).toBe(null);
    expect(result.maskedHourly.is_day[2]).toBe(null);
    expect(result.perVariable.is_day.invalid).toBe(3);
  });

  it("masks every slot of a variable with a unit mismatch, not the whole point", () => {
    const { hourly, hourlyUnits } = makeFullHourly();
    hourlyUnits.wind_speed_10m = "km/h";
    const result = validateHourlySeries({ hourly, hourlyUnits, utcOffsetSeconds: 0, anchorIso: ANCHOR_ISO });
    expect(result.axisValid).toBe(true);
    expect(result.perVariable.wind_speed_10m.unitMismatch).toBe(true);
    expect(result.maskedHourly.wind_speed_10m.every((v) => v === null)).toBe(true);
    expect(result.maskedHourly.temperature_2m.some((v) => v !== null)).toBe(true); // other variables unaffected
  });

  it("treats a genuinely MISSING is_day unit key as a mismatch, not as an accepted empty string", () => {
    const { hourly, hourlyUnits } = makeFullHourly();
    delete hourlyUnits.is_day;
    const result = validateHourlySeries({ hourly, hourlyUnits, utcOffsetSeconds: 0, anchorIso: ANCHOR_ISO });
    expect(result.perVariable.is_day.unitMismatch).toBe(true);
    expect(result.maskedHourly.is_day.every((v) => v === null)).toBe(true);
  });

  it("masks bool/NaN/non-number values", () => {
    const { hourly, hourlyUnits } = makeFullHourly();
    hourly.temperature_2m[0] = null;
    hourly.temperature_2m[1] = NaN;
    hourly.temperature_2m[2] = true;
    const result = validateHourlySeries({ hourly, hourlyUnits, utcOffsetSeconds: 0, anchorIso: ANCHOR_ISO });
    expect(result.maskedHourly.temperature_2m[0]).toBe(null);
    expect(result.maskedHourly.temperature_2m[1]).toBe(null);
    expect(result.maskedHourly.temperature_2m[2]).toBe(null);
  });

  it("never clips an out-of-range value into bounds or zero-fills it", () => {
    const { hourly, hourlyUnits } = makeFullHourly();
    hourly.snowfall[0] = -5;
    const result = validateHourlySeries({ hourly, hourlyUnits, utcOffsetSeconds: 0, anchorIso: ANCHOR_ISO });
    expect(result.maskedHourly.snowfall[0]).toBe(null); // not 0, not clipped to 0
  });
});

describe("historyWindowIndices", () => {
  it("returns exactly 96 slots: anchor-96h excluded, anchor included", () => {
    const { hourly } = makeFullHourly();
    const indices = historyWindowIndices(hourly.time, ANCHOR_ISO);
    expect(indices.length).toBe(96);
    expect(hourly.time[indices[indices.length - 1]]).toBe(ANCHOR_ISO);
  });

  it("is UTC-correct regardless of offset-less spelling (H1)", () => {
    const { hourly } = makeFullHourly();
    const noZTimes = hourly.time.map((t) => t.replace(/\.\d{3}Z$/, ""));
    const indices = historyWindowIndices(noZTimes, ANCHOR_ISO);
    expect(indices.length).toBe(96);
  });

  it("returns an empty array for an unparseable anchor instead of throwing", () => {
    const { hourly } = makeFullHourly();
    expect(historyWindowIndices(hourly.time, "garbage")).toEqual([]);
  });
});

describe("classifyFetchError", () => {
  it("classifies known HTTP statuses and timeouts, never leaking raw error text", () => {
    expect(classifyFetchError(401)).toBe("api_key_rejected");
    expect(classifyFetchError(403)).toBe("api_key_rejected");
    expect(classifyFetchError(429)).toBe("quota_or_rate_limit");
    expect(classifyFetchError(400)).toBe("request_parameter_rejected");
    expect(classifyFetchError(500)).toBe("upstream_error");
    expect(classifyFetchError(undefined, { name: "AbortError" })).toBe("timeout");
    expect(classifyFetchError(undefined, new Error("network down"))).toBe("unknown_error");
  });
});

describe("createWeatherCache", () => {
  it("dedupes concurrent in-flight requests for the same id (StrictMode-safe)", async () => {
    let callCount = 0;
    const cache = createWeatherCache();
    const fetchFn = () => {
      callCount++;
      return Promise.resolve({ id: "FB-07", status: "ok" });
    };
    const [a, b] = await Promise.all([cache.getOrFetch("FB-07", fetchFn), cache.getOrFetch("FB-07", fetchFn)]);
    expect(callCount).toBe(1);
    expect(a).toBe(b);
  });

  it("allows a retry after a failure (demo-mode is not permanently poisoned)", async () => {
    let attempt = 0;
    const cache = createWeatherCache();
    const fetchFn = () => {
      attempt++;
      if (attempt === 1) return Promise.reject(new Error("synthetic failure"));
      return Promise.resolve({ id: "FB-07", status: "ok" });
    };
    await expect(cache.getOrFetch("FB-07", fetchFn)).rejects.toThrow();
    const result = await cache.getOrFetch("FB-07", fetchFn);
    expect(result.status).toBe("ok");
    expect(attempt).toBe(2);
  });
});

describe("getOrCreateAnchorIso", () => {
  beforeEach(() => resetAnchorForTests());

  it("is frozen for the process/session once computed, even if 'now' moves forward", () => {
    const first = getOrCreateAnchorIso(() => new Date("2026-01-01T10:15:00Z"));
    const second = getOrCreateAnchorIso(() => new Date("2026-01-01T12:00:00Z"));
    expect(first).toBe("2026-01-01T10:00:00Z");
    expect(second).toBe(first);
  });
});

describe("fetchPointWeather", () => {
  const fakeBudget = (attempted = new Set()) => ({
    hasAttempted: (id) => attempted.has(id),
    recordAttempt: (id) => {
      if (attempted.has(id)) return false;
      attempted.add(id);
      return true;
    },
  });

  it("returns key_missing with zero network calls when auth is null", async () => {
    let called = false;
    const result = await fetchPointWeather({
      id: "FB-07",
      lat: 1,
      lon: 2,
      auth: null,
      verify: false,
      budget: fakeBudget(),
      cache: createWeatherCache(),
      fetchImpl: () => {
        called = true;
        return Promise.resolve();
      },
      anchorIso: ANCHOR_ISO,
    });
    expect(result).toEqual({ id: "FB-07", status: "key_missing" });
    expect(called).toBe(false);
  });

  it("#511: accepts a null budget when verify is false (production never imports verificationBudget.js)", async () => {
    const { hourly, hourlyUnits } = makeFullHourly();
    const fetchImpl = () => Promise.resolve({ ok: true, json: () => Promise.resolve({ hourly, hourly_units: hourlyUnits, utc_offset_seconds: 0 }) });
    const result = await fetchPointWeather({
      id: "FB-07",
      lat: 1,
      lon: 2,
      auth: { host: "https://customer-api.open-meteo.com", apiKey: "k" },
      verify: false,
      budget: null,
      cache: createWeatherCache(),
      fetchImpl,
      anchorIso: ANCHOR_ISO,
    });
    expect(result.status).toBe("ok");
  });

  it("verification mode: first attempt proceeds, second attempt for the same id is blocked with 0 calls", async () => {
    let callCount = 0;
    const { hourly, hourlyUnits } = makeFullHourly();
    const fetchImpl = () => {
      callCount++;
      return Promise.resolve({ ok: true, json: () => Promise.resolve({ hourly, hourly_units: hourlyUnits, utc_offset_seconds: 0 }) });
    };
    const budget = fakeBudget();
    const base = { id: "FB-07", lat: 1, lon: 2, auth: { host: "https://customer-api.open-meteo.com", apiKey: "k" }, verify: true, budget, fetchImpl, anchorIso: ANCHOR_ISO };

    const first = await fetchPointWeather({ ...base, cache: createWeatherCache() });
    expect(first.status).toBe("ok");
    expect(callCount).toBe(1);

    const second = await fetchPointWeather({ ...base, cache: createWeatherCache() });
    expect(second).toEqual({ id: "FB-07", status: "verification_blocked" });
    expect(callCount).toBe(1);
  });

  it("verification mode: a failed attempt still consumes the budget (no retry)", async () => {
    const fetchImpl = () => Promise.resolve({ ok: false, status: 400 });
    const budget = fakeBudget();
    const base = { id: "FB-08", lat: 1, lon: 2, auth: { host: "https://customer-api.open-meteo.com", apiKey: "k" }, verify: true, budget, fetchImpl, anchorIso: ANCHOR_ISO };

    const first = await fetchPointWeather({ ...base, cache: createWeatherCache() });
    expect(first).toEqual({ id: "FB-08", status: "error", errorClass: "request_parameter_rejected" });

    let secondCallCount = 0;
    const second = await fetchPointWeather({
      ...base,
      cache: createWeatherCache(),
      fetchImpl: () => {
        secondCallCount++;
        return Promise.resolve({ ok: true });
      },
    });
    expect(second).toEqual({ id: "FB-08", status: "verification_blocked" });
    expect(secondCallCount).toBe(0);
  });

  it("classifies a timeout without leaking the raw AbortError", async () => {
    const fetchImpl = () => Promise.reject(Object.assign(new Error("aborted"), { name: "AbortError" }));
    const result = await fetchPointWeather({
      id: "FB-07",
      lat: 1,
      lon: 2,
      auth: { host: "https://customer-api.open-meteo.com", apiKey: "k" },
      verify: false,
      budget: fakeBudget(),
      cache: createWeatherCache(),
      fetchImpl,
      anchorIso: ANCHOR_ISO,
    });
    expect(result).toEqual({ id: "FB-07", status: "error", errorClass: "timeout" });
  });

  it("#511: classifies a timeout that fires DURING response.json() (body-read), not just during the initial fetch", async () => {
    let aborted = false;
    const fetchImpl = (url, { signal }) =>
      Promise.resolve({
        ok: true,
        json: () =>
          new Promise((resolve, reject) => {
            // The body "read" never resolves on its own; only the abort
            // signal firing (because the timer kept running past the
            // headers resolving) settles this promise -- this is exactly
            // the gap the #511 fix closes (the old version cleared the
            // timer as soon as `fetchImpl` resolved, before this point).
            signal.addEventListener("abort", () => {
              aborted = true;
              reject(Object.assign(new Error("aborted"), { name: "AbortError" }));
            });
          }),
      });

    const result = await fetchPointWeather({
      id: "FB-07",
      lat: 1,
      lon: 2,
      auth: { host: "https://customer-api.open-meteo.com", apiKey: "k" },
      verify: false,
      budget: fakeBudget(),
      cache: createWeatherCache(),
      fetchImpl,
      anchorIso: ANCHOR_ISO,
      timeoutMs: 5,
    });
    expect(aborted).toBe(true);
    expect(result).toEqual({ id: "FB-07", status: "error", errorClass: "timeout" });
  });

  it("an axis-invalid payload reports a point-level error, never partial 'ok' data (the exact v1 regression path)", async () => {
    const { hourly, hourlyUnits } = makeFullHourly();
    hourly.time = hourly.time.map((t) => new Date(Date.parse(t) + 30 * 60 * 1000).toISOString()); // 30-min shift
    const fetchImpl = () => Promise.resolve({ ok: true, json: () => Promise.resolve({ hourly, hourly_units: hourlyUnits, utc_offset_seconds: 0 }) });
    const result = await fetchPointWeather({
      id: "FB-07",
      lat: 1,
      lon: 2,
      auth: { host: "https://customer-api.open-meteo.com", apiKey: "k" },
      verify: false,
      budget: fakeBudget(),
      cache: createWeatherCache(),
      fetchImpl,
      anchorIso: ANCHOR_ISO,
    });
    expect(result).toEqual({ id: "FB-07", status: "error", errorClass: "invalid_time_axis" });
  });

  it("a masked-but-axis-valid payload still reports status ok with coverage.ok === false (partial data visible, never a silent full PASS)", async () => {
    const { hourly, hourlyUnits } = makeFullHourly();
    hourly.cloud_cover[0] = 150;
    const fetchImpl = () => Promise.resolve({ ok: true, json: () => Promise.resolve({ hourly, hourly_units: hourlyUnits, utc_offset_seconds: 0 }) });
    const result = await fetchPointWeather({
      id: "FB-07",
      lat: 1,
      lon: 2,
      auth: { host: "https://customer-api.open-meteo.com", apiKey: "k" },
      verify: false,
      budget: fakeBudget(),
      cache: createWeatherCache(),
      fetchImpl,
      anchorIso: ANCHOR_ISO,
    });
    expect(result.status).toBe("ok");
    expect(result.coverage.ok).toBe(false);
    expect(result.hourly.cloud_cover[0]).toBe(null);
  });
});
