// src/lib/fjallabakTemperature.js
//
// Ticket #515 -- small, pure, client-only helper for the Fjallabak
// research page's closed-by-default "temperature summary" disclosure.
// Computes 24/48/72/96h MIN/MAX of already-fetched HOURLY TEMPERATURE
// SAMPLES (an hourly sample selection, never an H-hour average, never a
// continuously-measured daily high/low) for windows ending at the
// selected UTC time T. No new API call, no backend/hook/cache change --
// this only reads the same `status.hourly`/`status.hourlyUnits`/
// `status.fetchedAt` shape #514's snowfall helper already reads.
//
// Timestamp-based, not array-index-based, for the same reason as #514:
// `expectedHours` is always the TRUE requested window size, never
// derived from how many slots happen to exist (the #513 C1 bug class).
// All UTC parsing goes through the one shared src/lib/fjallabakUtcTime.js
// helper, never plain Date.parse/new Date(str) on an offset-less string.
import { parseUtcIso } from "./fjallabakUtcTime";
// Reused UNMODIFIED per the approved prompt (N6): the fetchedAt-floored-
// to-whole-UTC-hour "contains forecast" / "source unknown" flag is
// data-origin logic shared with #514's snowfall totals, not something
// this ticket renames, extends, or reimplements.
import { snowfallSourceContext } from "./fjallabakSnowfall";

export const TEMPERATURE_WINDOW_HOURS = [24, 48, 72, 96];
const EXPECTED_TEMPERATURE_UNIT = "°C";
const ONE_HOUR_MS = 3600 * 1000;

function isHourAligned(ms) {
  return Number.isFinite(ms) && ms % ONE_HOUR_MS === 0;
}

function isValidTemperatureValue(v) {
  // Boolean/string/NaN/Infinity/null/undefined are never valid and never
  // counted as 0 -- unlike snowfall, a NEGATIVE temperature is a normal,
  // valid sample (so is a real exact 0°C).
  return typeof v === "number" && Number.isFinite(v);
}

/**
 * Validates `times` as an unambiguous hourly axis: every entry parses, is
 * exactly hour-aligned, strictly increasing, no duplicates. Returns a
 * Map(epochMs -> array index) on success, or null if the axis itself is
 * ambiguous (unparsable/off-hour/duplicate/non-monotonic) -- a plain
 * MISSING hour in an otherwise valid, sorted, duplicate-free series is
 * NOT ambiguous; it is simply absent from this map and handled as a real
 * gap by the caller. Same contract as fjallabakSnowfall.js's own
 * buildHourIndex (kept as a small separate copy here per the approved
 * prompt -- not worth sharing a framework for one helper function).
 */
function buildHourIndex(times) {
  if (!Array.isArray(times) || times.length === 0) return null;
  const indexByMs = new Map();
  let lastMs = -Infinity;
  for (let i = 0; i < times.length; i++) {
    const ms = parseUtcIso(times[i]);
    if (!isHourAligned(ms)) return null;
    if (indexByMs.has(ms)) return null;
    if (ms <= lastMs) return null;
    indexByMs.set(ms, i);
    lastMs = ms;
  }
  return indexByMs;
}

/**
 * One window's min/max for `windowHours` hourly samples ending at
 * `endTimeIso` (inclusive), i.e. the H timestamps `T-(H-1)h ... T` --
 * equivalently the half-open (T-Hh, T] range #514's snowfall windows
 * already use. `expectedHours` is always the TRUE requested window size,
 * never derived from how many slots happen to exist.
 *
 * status is "full" only when every one of the H hours is present and
 * valid (minC/maxC are numbers); "partial" when at least one but not all
 * are valid (minC/maxC are null -- never a partial-series extreme shown
 * under a full-window label); "unknown" when zero are valid, OR the
 * end-time/axis/unit itself is unusable (minC/maxC are null either way).
 */
export function temperatureWindowSummary({ times, values, unit, endTimeIso, windowHours }) {
  const base = { windowHours, expectedHours: windowHours };
  const endMs = parseUtcIso(endTimeIso);
  if (!isHourAligned(endMs)) {
    return { ...base, validHours: 0, status: "unknown", minC: null, maxC: null, reason: "invalid_end_time" };
  }
  if (unit !== EXPECTED_TEMPERATURE_UNIT) {
    return { ...base, validHours: 0, status: "unknown", minC: null, maxC: null, reason: "unit_mismatch" };
  }
  const indexByMs = buildHourIndex(times);
  if (!indexByMs) {
    return { ...base, validHours: 0, status: "unknown", minC: null, maxC: null, reason: "ambiguous_time_axis" };
  }
  if (!Array.isArray(values)) {
    return { ...base, validHours: 0, status: "unknown", minC: null, maxC: null, reason: "values_missing" };
  }

  // Infinity/-Infinity are internal accumulators only -- never returned:
  // every return path below either swaps them for a real min/max (full,
  // which only happens once validHours>=1) or for null (partial/unknown).
  let min = Infinity;
  let max = -Infinity;
  let validHours = 0;
  for (let h = 0; h < windowHours; h++) {
    const slotMs = endMs - h * ONE_HOUR_MS; // T, T-1h, ..., T-(H-1)h
    const idx = indexByMs.get(slotMs);
    if (idx === undefined) continue; // a real missing-hour gap, never fabricated
    const v = values[idx];
    if (!isValidTemperatureValue(v)) continue; // never coerced, never counted as 0
    if (v < min) min = v;
    if (v > max) max = v;
    validHours++;
  }

  if (validHours === 0) return { ...base, validHours, status: "unknown", minC: null, maxC: null };
  if (validHours === windowHours) return { ...base, validHours, status: "full", minC: min, maxC: max };
  return { ...base, validHours, status: "partial", minC: null, maxC: null };
}

/** Convenience: all four windows + the shared (#514, unmodified) source-context flag for one point. */
export function buildPointTemperatureSummary({ hourly, hourlyUnits, fetchedAtIso, endTimeIso }) {
  const times = hourly?.time;
  const values = hourly?.temperature_2m;
  const unit = hourlyUnits?.temperature_2m;
  const windows = {};
  for (const windowHours of TEMPERATURE_WINDOW_HOURS) {
    windows[windowHours] = temperatureWindowSummary({ times, values, unit, endTimeIso, windowHours });
  }
  return { windows, source: snowfallSourceContext({ fetchedAtIso, endTimeIso }) };
}

/**
 * N1/N2 (Jonesy, #515): one-decimal display, normalizing a rounded
 * negative zero (e.g. -0.04 -> "-0.0" via toFixed) back to "0.0" -- a
 * genuine negative value that still rounds non-zero (e.g. -0.05 -> "-0.1")
 * is NOT touched. This only affects display TEXT; the raw minC/maxC value
 * computed above is never altered, and this is not a frost/thaw threshold
 * or classifier -- scoped to this new temperature summary only.
 */
export function formatTemperatureForDisplay(value) {
  if (typeof value !== "number" || !Number.isFinite(value)) return null;
  const text = value.toFixed(1);
  return text === "-0.0" ? "0.0" : text;
}
