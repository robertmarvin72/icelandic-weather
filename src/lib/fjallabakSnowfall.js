// src/lib/fjallabakSnowfall.js
//
// Ticket #514 -- small, pure, client-only helper for the Fjallabak research
// page's closed-by-default "snowfall totals" disclosure. Computes 24/48/
// 72/96h modeled-snowfall window sums for ONE point's ALREADY-FETCHED
// hourly data (src/pages/FjallabakResearch.jsx / useFjallabakResearch.js).
// No new API call, no backend/hook/cache change -- this only reads the
// `status.hourly`/`status.hourlyUnits`/`status.fetchedAt` shape the server
// (api/_lib/fjallabakResearch/core.js) already returns.
//
// Timestamp-based, not array-index-based (#513's research script had an
// index-clipping bug -- C1 in docs/ai/tasks/ticket-513/result-review.md --
// that is NOT re-introduced here: every window always counts against its
// own true requested size, never the count of slots that happen to exist).
// All UTC parsing goes through the one shared src/lib/fjallabakUtcTime.js
// helper, never plain Date.parse/new Date(str) on an offset-less string.
import { parseUtcIso } from "./fjallabakUtcTime";

export const SNOWFALL_WINDOW_HOURS = [24, 48, 72, 96];
const EXPECTED_SNOWFALL_UNIT = "cm";
const ONE_HOUR_MS = 3600 * 1000;
const TINY_POSITIVE_THRESHOLD_CM = 0.05;

function isHourAligned(ms) {
  return Number.isFinite(ms) && ms % ONE_HOUR_MS === 0;
}

function isValidSnowfallValue(v) {
  // Boolean/string/NaN/Infinity/negative/null/undefined are never valid and
  // never counted as 0 -- a real 0 (legitimate "no snow that hour") is the
  // only falsy-looking value that DOES count.
  return typeof v === "number" && Number.isFinite(v) && v >= 0;
}

/**
 * Validates `times` as an unambiguous hourly axis: every entry parses,
 * every entry sits exactly on an hour boundary, strictly increasing, no
 * duplicates. Returns a Map(epochMs -> array index) on success, or null if
 * the axis itself is ambiguous (unparsable/off-hour/duplicate/non-
 * monotonic) -- a plain MISSING hour in an otherwise valid, sorted,
 * duplicate-free series is NOT ambiguous; it is simply absent from this
 * map and handled as a real gap by the caller.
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
 * One window's sum for `windowHours` ending at `endTimeIso` (inclusive),
 * i.e. the H timestamps `T-(H-1)h ... T` -- equivalently the half-open
 * (T-Hh, T] range snowfall's own "preceding hour" convention already uses
 * elsewhere in this feature. `expectedHours` is always the TRUE requested
 * window size, never derived from how many slots happen to exist (the
 * #513 C1 bug class).
 *
 * status is "full" only when every one of the H hours is present and
 * valid (sumCm is a number); "partial" when at least one but not all are
 * valid (sumCm is null -- no fabricated subtotal, per the approved
 * prompt); "unknown" when zero are valid, OR the end-time/axis/unit
 * itself is unusable (sumCm is null either way).
 */
export function snowfallWindowSummary({ times, values, unit, endTimeIso, windowHours }) {
  const base = { windowHours, expectedHours: windowHours };
  const endMs = parseUtcIso(endTimeIso);
  if (!isHourAligned(endMs)) {
    return { ...base, validHours: 0, status: "unknown", sumCm: null, reason: "invalid_end_time" };
  }
  if (unit !== EXPECTED_SNOWFALL_UNIT) {
    return { ...base, validHours: 0, status: "unknown", sumCm: null, reason: "unit_mismatch" };
  }
  const indexByMs = buildHourIndex(times);
  if (!indexByMs) {
    return { ...base, validHours: 0, status: "unknown", sumCm: null, reason: "ambiguous_time_axis" };
  }
  if (!Array.isArray(values)) {
    return { ...base, validHours: 0, status: "unknown", sumCm: null, reason: "values_missing" };
  }

  let sum = 0;
  let validHours = 0;
  for (let h = 0; h < windowHours; h++) {
    const slotMs = endMs - h * ONE_HOUR_MS; // T, T-1h, ..., T-(H-1)h
    const idx = indexByMs.get(slotMs);
    if (idx === undefined) continue; // a real missing-hour gap, never fabricated
    const v = values[idx];
    if (!isValidSnowfallValue(v)) continue; // never coerced, never counted as 0
    sum += v;
    validHours++;
  }

  if (validHours === 0) return { ...base, validHours, status: "unknown", sumCm: null };
  if (validHours === windowHours) return { ...base, validHours, status: "full", sumCm: sum };
  return { ...base, validHours, status: "partial", sumCm: null };
}

function flooredHourMs(ms) {
  if (!Number.isFinite(ms)) return null;
  const d = new Date(ms);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), d.getUTCHours(), 0, 0, 0);
}

/**
 * Data-ORIGIN flag only, never a forecast-accuracy claim. `containsForecast`
 * is true once the window's own end time is after the last whole UTC hour
 * at the point's real `fetchedAtIso` -- e.g. fetched at 11:59:59, the last
 * WHOLE hour is 11:00, so an 12:00-ending window already reaches past it;
 * fetched at 12:00:01, the last whole hour is 12:00 itself, so a window
 * ending exactly at 12:00 does NOT count as forecast. A missing/invalid
 * `fetchedAtIso` (or `endTimeIso`) never asserts "history only" -- it
 * reports the origin as unknown instead.
 */
export function snowfallSourceContext({ fetchedAtIso, endTimeIso }) {
  const endMs = parseUtcIso(endTimeIso);
  const fetchedAtMs = parseUtcIso(fetchedAtIso);
  if (!Number.isFinite(endMs) || !Number.isFinite(fetchedAtMs)) {
    return { sourceKnown: false, containsForecast: null };
  }
  return { sourceKnown: true, containsForecast: endMs > flooredHourMs(fetchedAtMs) };
}

/** Convenience: all four windows + the source-context flag for one point. */
export function buildPointSnowfallSummary({ hourly, hourlyUnits, fetchedAtIso, endTimeIso }) {
  const times = hourly?.time;
  const values = hourly?.snowfall;
  const unit = hourlyUnits?.snowfall;
  const windows = {};
  for (const windowHours of SNOWFALL_WINDOW_HOURS) {
    windows[windowHours] = snowfallWindowSummary({ times, values, unit, endTimeIso, windowHours });
  }
  return { windows, source: snowfallSourceContext({ fetchedAtIso, endTimeIso }) };
}

/**
 * N1 (Jonesy): a tiny positive full sum (0 < sumCm < 0.05) must never
 * display as the misleading "0.0 cm" after 1-decimal rounding -- callers
 * show a translated "<0.1 cm"/"<0,1 cm" label instead. A genuine exact 0
 * is NOT tiny and still shows "0.0 cm" as normal. This never changes the
 * raw sumCm/coverage computed above, only how a FULL result is displayed.
 */
export function classifySnowfallSumForDisplay(sumCm) {
  if (typeof sumCm !== "number" || !Number.isFinite(sumCm)) return { tiny: false, text: null };
  if (sumCm > 0 && sumCm < TINY_POSITIVE_THRESHOLD_CM) return { tiny: true, text: null };
  return { tiny: false, text: sumCm.toFixed(1) };
}
