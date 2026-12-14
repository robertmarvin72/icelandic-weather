// api/_lib/fjallabakResearch/core.js
//
// Ticket #507 -- pure, testable logic for the Fjallabak research weather
// comparison, originally dev-only (dev/fjallabakResearch/core.js). Ticket
// #511 (K5(iii)) moved it here so production code (api/fjallabak-research.js)
// never imports from dev/ -- the DEV-only plugin (dev/fjallabakResearch/
// plugin.js) now imports this SAME module instead of duplicating it, in
// the other direction (dev importing from api/_lib is fine; the reverse,
// production importing dev/, is forbidden). No fs/network access here
// (that lives in manifest.js, verificationBudget.js, plugin.js and the new
// api/fjallabak-research.js) so this module stays unit-testable with plain
// synthetic values, never real coordinates/keys.
//
// H1 (regression fix, v2) -- all UTC-timestamp parsing/comparison here
// goes through the one shared, client-safe helper in
// src/lib/fjallabakUtcTime.js. This server-only module is allowed to
// import that pure module (it has zero DOM/browser dependency); the
// reverse must never happen (the client never imports from dev/ or
// api/_lib/).
import { buildExpectedUtcHours, normalizeToCanonicalUtcIso, parseUtcIso } from "../../../src/lib/fjallabakUtcTime.js";
import { OPEN_METEO_CUSTOMER_HOST } from "../openMeteoAuth.js";

export const HOURLY_VARIABLES = [
  "temperature_2m",
  "cloud_cover",
  "cloud_cover_low",
  "visibility",
  "snowfall",
  "snow_depth",
  "rain",
  "precipitation",
  "wind_speed_10m",
  "wind_gusts_10m",
  "is_day",
];

// Expected `hourly_units` values for the request params this module always
// sends (temperature_unit=celsius, wind_speed_unit=ms, precipitation_unit=mm).
// H4 (v2): `is_day` is checked too -- its unit must be the EXACT empty
// string (matching the #484 customer-probe's own observed contract), so
// a MISSING unit key (undefined) is correctly treated as a mismatch
// rather than silently accepted as "no unit expected, nothing to check".
export const EXPECTED_UNITS = {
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

// H4 (v2): per-variable range rule. cloud_cover/cloud_cover_low must be
// within [0,100]; is_day must be exactly the number 0 or 1; every other
// non-temperature variable must be >= 0 (never negative); temperature_2m
// has no range restriction (may be negative) beyond being a finite number.
function isValidVariableValue(variable, value) {
  if (variable === "is_day") return value === 0 || value === 1;
  if (typeof value !== "number" || !Number.isFinite(value)) return false;
  if (variable === "cloud_cover" || variable === "cloud_cover_low") return value >= 0 && value <= 100;
  if (variable === "temperature_2m") return true;
  return value >= 0;
}

// G3 (Jonesy correction): these four describe the PRECEDING hour (t-1h, t];
// every other variable here is instantaneous, a value AT t.
export const PRECEDING_HOUR_VARIABLES = new Set(["rain", "snowfall", "precipitation", "wind_gusts_10m"]);

export const EXPECTED_SLOT_COUNT = 168; // past_days=4 + today + forecast_days=3 => 7*24h
export const HISTORY_WINDOW_HOURS = 96;

/** Floors a Date to the start of its UTC hour and returns an ISO string with zero minutes/seconds/ms. */
export function floorToUtcHourIso(date = new Date()) {
  const floored = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), date.getUTCHours(), 0, 0, 0));
  return floored.toISOString().replace(/\.000Z$/, "Z");
}

/**
 * #511 -- confirms an `auth` object (as returned by openMeteoAuth.js's
 * `resolveOpenMeteoAuth()`) is BOTH the customer host AND a non-blank key.
 * Anything else (missing key, the helper's own public-host fallback, its
 * Production fail-closed branch) is treated uniformly as "no confirmed
 * auth" -- callers must pass `null` onward to `fetchPointWeather`, which
 * then returns `key_missing` with zero upstream requests. This is the one
 * shared implementation (previously duplicated locally inside
 * dev/fjallabakResearch/plugin.js) used identically by DEV and production.
 */
export function confirmCustomerAuth(auth) {
  if (auth?.host === OPEN_METEO_CUSTOMER_HOST && auth?.apiKey) {
    return { host: auth.host, apiKey: auth.apiKey };
  }
  return null;
}

/**
 * Builds the customer-host Open-Meteo URL for one point. `host`/`apiKey`
 * must already have passed the customer-only check (see `confirmCustomerAuth`
 * above) -- this function does not itself validate them, only assembles the
 * URL. Never logged/returned to any caller with the apikey intact.
 */
export function buildUpstreamUrl({ host, apiKey, lat, lon }) {
  const url = new URL(`${host}/v1/forecast`);
  url.searchParams.set("latitude", String(lat));
  url.searchParams.set("longitude", String(lon));
  url.searchParams.set("hourly", HOURLY_VARIABLES.join(","));
  url.searchParams.set("past_days", "4");
  url.searchParams.set("forecast_days", "3");
  url.searchParams.set("timezone", "GMT");
  url.searchParams.set("timeformat", "iso8601");
  url.searchParams.set("temperature_unit", "celsius");
  url.searchParams.set("wind_speed_unit", "ms");
  url.searchParams.set("precipitation_unit", "mm");
  url.searchParams.set("apikey", apiKey);
  return url.toString();
}

/**
 * Acceptance #4/#5 (H2/H4, v2 regression fix): validates the raw hourly
 * payload in two strictly separate stages.
 *
 * Stage 1 -- AXIS (H2): `hourly.time` must match the exact expected
 * 168-hour UTC list built from the frozen anchor (not merely increasing/
 * duplicate-free), AND `utc_offset_seconds` from the response root must
 * be exactly the number 0. Either failing invalidates the WHOLE point
 * (`axisValid: false`) -- no values or history are usable at all; this
 * is reported by the caller as a point-level error, never partial data.
 *
 * Stage 2 -- PER-VARIABLE MASKING (H4), only reached when the axis is
 * valid: a unit mismatch (including a genuinely MISSING unit key, which
 * is never treated as equivalent to an expected empty string) masks the
 * WHOLE variable to null for every slot; an individual out-of-range/
 * wrong-type value masks just THAT slot to null. Temperature may be
 * negative; every other non-boolean variable must be >= 0; cloud cover
 * must be within [0,100]; `is_day` must be exactly 0 or 1. Masked values
 * are never clipped into range or zero-filled -- always null (a gap).
 *
 * `coverage.ok` is true only when the axis is valid AND nothing at all
 * was masked -- partial/invalid data never reads as a silent full PASS.
 */
export function validateHourlySeries({ hourly, hourlyUnits, utcOffsetSeconds, anchorIso }) {
  const expected = buildExpectedUtcHours(anchorIso);
  if (!expected) {
    return { axisValid: false, axisReason: "invalid_anchor", ok: false, perVariable: {}, maskedHourly: null };
  }
  if (utcOffsetSeconds !== 0) {
    return { axisValid: false, axisReason: "utc_offset_mismatch", ok: false, perVariable: {}, maskedHourly: null };
  }
  if (!hourly || !Array.isArray(hourly.time)) {
    return { axisValid: false, axisReason: "missing_time", ok: false, perVariable: {}, maskedHourly: null };
  }

  const normalizedTimes = hourly.time.map((t) => normalizeToCanonicalUtcIso(t));
  const axisValid = normalizedTimes.length === expected.length && normalizedTimes.every((t, i) => t === expected[i]);
  if (!axisValid) {
    return { axisValid: false, axisReason: "axis_mismatch", ok: false, perVariable: {}, maskedHourly: null };
  }

  const perVariable = {};
  const maskedHourly = { time: normalizedTimes };
  let anyMasked = false;

  for (const variable of HOURLY_VARIABLES) {
    const expectedUnit = EXPECTED_UNITS[variable];
    const unitOk = hourlyUnits?.[variable] === expectedUnit;
    const rawArr = hourly[variable];
    const arrPresent = Array.isArray(rawArr) && rawArr.length === EXPECTED_SLOT_COUNT;

    if (!unitOk || !arrPresent) {
      anyMasked = true;
      perVariable[variable] = {
        present: arrPresent,
        length: arrPresent ? rawArr.length : 0,
        valid: 0,
        invalid: EXPECTED_SLOT_COUNT,
        unitMismatch: !unitOk,
      };
      maskedHourly[variable] = new Array(EXPECTED_SLOT_COUNT).fill(null);
      continue;
    }

    let valid = 0;
    let invalid = 0;
    maskedHourly[variable] = rawArr.map((value) => {
      if (isValidVariableValue(variable, value)) {
        valid++;
        return value;
      }
      invalid++;
      anyMasked = true;
      return null;
    });
    perVariable[variable] = { present: true, length: rawArr.length, valid, invalid, unitMismatch: false };
  }

  return { axisValid: true, axisReason: null, ok: !anyMasked, perVariable, maskedHourly };
}

/**
 * Returns the indices into `times` (ISO strings, any valid spelling)
 * falling in the half-open history window (anchor-96h, anchor] -- G3's
 * corrected 96-slot window, anchor itself included, anchor-96h excluded.
 * H1: uses the shared UTC parser, never host-local Date.parse.
 */
export function historyWindowIndices(times, anchorIso) {
  const anchorMs = parseUtcIso(anchorIso);
  if (!Number.isFinite(anchorMs)) return [];
  const startExclusiveMs = anchorMs - HISTORY_WINDOW_HOURS * 3600 * 1000;
  const indices = [];
  (times ?? []).forEach((t, i) => {
    const ms = parseUtcIso(t);
    if (Number.isFinite(ms) && ms > startExclusiveMs && ms <= anchorMs) indices.push(i);
  });
  return indices;
}

/** Sanitized error classification -- never retains the raw error/body/url. */
export function classifyFetchError(status, err) {
  if (err?.name === "AbortError") return "timeout";
  if (typeof status === "number") {
    if (status === 401 || status === 403) return "api_key_rejected";
    if (status === 429) return "quota_or_rate_limit";
    if (status === 400) return "request_parameter_rejected";
    if (status >= 500) return "upstream_error";
    return "http_error";
  }
  return "unknown_error";
}

/**
 * Per-process in-memory cache with in-flight de-dup (StrictMode-safe).
 * DEV-only in practice -- #511/L1: production never injects this. There,
 * `fetchPointWeather`'s `cache` param is a pure passthrough
 * (`{ getOrFetch: (id, fn) => fn() }`); the pair-level TTL/backoff/
 * max-stale/single-flight behaviour production actually needs lives in
 * the separate `snapshotCache.js`, one level up the call stack.
 */
export function createWeatherCache() {
  const entries = new Map(); // id -> Promise<result>

  return {
    getOrFetch(id, fetchFn) {
      if (entries.has(id)) return entries.get(id);
      const promise = Promise.resolve()
        .then(fetchFn)
        .catch((err) => {
          entries.delete(id); // demo-mode: a transient failure may be retried on the next request
          throw err;
        });
      entries.set(id, promise);
      return promise;
    },
    peek(id) {
      return entries.get(id);
    },
    clear() {
      entries.clear();
    },
  };
}

let cachedAnchorIso = null;

/**
 * Session-wide frozen anchor: computed once per dev-server process, shared
 * by both points. DEV-only (dev/fjallabakResearch/plugin.js) -- #511
 * production never uses this: a frozen-for-process-lifetime anchor would
 * eventually serve a stale/wrong UTC day in a long-lived warm instance.
 * Production computes a fresh anchor per refresh attempt instead (see
 * `floorToUtcHourIso` passed directly to `snapshotCache.js`).
 */
export function getOrCreateAnchorIso(now = () => new Date()) {
  if (!cachedAnchorIso) cachedAnchorIso = floorToUtcHourIso(now());
  return cachedAnchorIso;
}

/** Test-only reset so unit tests don't leak the module-level anchor between cases. */
export function resetAnchorForTests() {
  cachedAnchorIso = null;
}

/**
 * Orchestrates one point's weather fetch: verification-budget gate (only
 * when `verify` is active -- #511/L1: production always passes
 * `verify: false` and never imports verificationBudget.js at all), in-memory
 * cache/dedup, upstream call, coverage validation. `fetchImpl` is injectable
 * (tests never hit the network).
 *
 * `auth` must already be confirmed by the caller (`confirmCustomerAuth`
 * above: host === OPEN_METEO_CUSTOMER_HOST AND a non-blank apiKey) -- pass
 * `null` for any other case (missing key, public-host fallback, fail-closed).
 * This module never imports/duplicates that host/key decision itself.
 *
 * #511: the abort timer now covers the ENTIRE operation, including
 * `response.json()` -- the original dev-only version cleared it as soon as
 * the response headers resolved, leaving a slow/stalled body read
 * completely unbounded. One try/finally around both the fetch and the body
 * read closes that gap; behaviour for every already-covered case (ok
 * response, HTTP error, network/abort error, invalid JSON, invalid axis)
 * is unchanged.
 */
export async function fetchPointWeather({ id, lat, lon, auth, verify, budget, cache, fetchImpl, anchorIso, timeoutMs = 8000 }) {
  if (!auth?.host || !auth?.apiKey) {
    return { id, status: "key_missing" };
  }

  if (verify) {
    if (budget.hasAttempted(id)) {
      return { id, status: "verification_blocked" };
    }
    budget.recordAttempt(id);
  }

  return cache.getOrFetch(id, async () => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const url = buildUpstreamUrl({ host: auth.host, apiKey: auth.apiKey, lat, lon });
      const response = await fetchImpl(url, { signal: controller.signal });

      if (!response.ok) {
        return { id, status: "error", errorClass: classifyFetchError(response.status) };
      }

      let data;
      try {
        data = await response.json();
      } catch (err) {
        // #511: an abort firing WHILE the body is being read must still be
        // classified as a timeout by the outer catch below, never masked
        // as an ordinary JSON-parse failure.
        if (err?.name === "AbortError") throw err;
        return { id, status: "error", errorClass: "invalid_json" };
      }

      const coverage = validateHourlySeries({
        hourly: data?.hourly,
        hourlyUnits: data?.hourly_units,
        utcOffsetSeconds: data?.utc_offset_seconds,
        anchorIso,
      });

      // H2: an invalid time axis invalidates the WHOLE point -- no values
      // or history are usable, reported as an ordinary point-level error
      // (the other point's own data is unaffected by this).
      if (!coverage.axisValid) {
        return { id, status: "error", errorClass: "invalid_time_axis" };
      }

      return {
        id,
        status: "ok",
        fetchedAt: new Date().toISOString(),
        anchor: anchorIso,
        hourly: coverage.maskedHourly,
        hourlyUnits: data.hourly_units,
        coverage,
      };
    } catch (err) {
      // Covers both a network/fetch-level failure AND an abort firing
      // while `response.json()` was still reading the body (#511 fix).
      return { id, status: "error", errorClass: classifyFetchError(undefined, err) };
    } finally {
      clearTimeout(timer);
    }
  });
}
