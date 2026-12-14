// src/lib/fjallabakResearchPresentation.js
//
// Ticket #507 -- pure, client-safe presentation helpers for the Fjallabak
// research prototype (src/pages/FjallabakResearch.jsx).
//
// H1 (regression fix, v2): all UTC-timestamp parsing/comparison here goes
// through the one shared helper in src/lib/fjallabakUtcTime.js -- never
// plain `Date.parse`/`new Date(iso)` on an offset-less string, which the
// JS spec interprets as HOST-LOCAL time, not UTC (confirmed wrong on any
// non-UTC machine; see fjallabakUtcTime.js's own comment and
// result-review.md). api/_lib/fjallabakResearch/core.js is server-only and
// imports this SAME src/lib helper -- the reverse (client importing
// dev/) must never happen.
//
// Iceland has no DST and sits at UTC+0 year-round (same fact
// src/config/auroraSeason.js already relies on) -- "Atlantic/Reykjavik"
// local time is simply the UTC fields of the parsed timestamp, no
// timezone conversion library needed.
import { parseUtcIso, indexOfUtcTime } from "./fjallabakUtcTime";

export const HISTORY_WINDOW_HOURS = 96;

/** Indices into `times` (ISO strings, any valid spelling) falling in (anchor-96h, anchor] -- anchor included, anchor-96h excluded. */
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

/**
 * H3 (regression fix, v2): the forward-looking slider range is taken
 * from the EXPECTED 168-hour UTC list (api/_lib/fjallabakResearch/core.js's
 * `buildExpectedUtcHours`, passed in by the hook), never from either
 * point's own returned `hourly.time` -- so the slider still works even
 * when one point's axis is entirely invalid. Returns the timestamp
 * STRINGS themselves (>= anchor), not indices into any specific point's
 * array.
 */
export function sliderTimes(expectedHours, anchorIso) {
  const anchorMs = parseUtcIso(anchorIso);
  if (!Number.isFinite(anchorMs) || !Array.isArray(expectedHours)) return [];
  return expectedHours.filter((t) => {
    const ms = parseUtcIso(t);
    return Number.isFinite(ms) && ms >= anchorMs;
  });
}

/** First expected hour at/after `anchorIso` -- used as the initial slider position on load. */
export function defaultSliderTime(expectedHours, anchorIso) {
  const times = sliderTimes(expectedHours, anchorIso);
  return times.length > 0 ? times[0] : null;
}

/** Exact UTC-instant index of `iso` inside `times`, or -1 -- so A/B never compare mismatched hours as equal, and never fall back to a nearest match. */
export function indexOfTime(times, iso) {
  return indexOfUtcTime(times, iso);
}

function pad2(n) {
  return String(n).padStart(2, "0");
}

const MONTH_IS = ["jan", "feb", "mars", "apr", "maí", "jún", "júl", "ágú", "sep", "okt", "nóv", "des"];
const MONTH_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Formats an ISO (GMT) timestamp as Atlantic/Reykjavik local time (UTC, no DST). */
export function formatReykjavikHour(iso, lang) {
  const ms = parseUtcIso(iso);
  if (!Number.isFinite(ms)) return "—";
  const d = new Date(ms);
  const day = d.getUTCDate();
  const month = lang === "en" ? MONTH_EN[d.getUTCMonth()] : MONTH_IS[d.getUTCMonth()];
  const time = `${pad2(d.getUTCHours())}:${pad2(d.getUTCMinutes())}`;
  return lang === "en" ? `${month} ${day}, ${time}` : `${day}. ${month}, ${time}`;
}

/** Value at `index`, or null if missing/out of range/not a usable number (gap handling, never fabricated 0). */
export function valueAtIndex(arr, index) {
  if (!Array.isArray(arr) || index == null || index < 0 || index >= arr.length) return null;
  const v = arr[index];
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}

export function formatValueOrDash(value, unit, decimals = 1) {
  if (value == null) return "—";
  return `${value.toFixed(decimals)} ${unit}`;
}

/**
 * Builds an SVG path `d` string for a series with gaps (null entries break
 * the line instead of interpolating across the gap -- #507's "rjúfa línu,
 * ekki tengja yfir gagnagat" rule).
 */
export function svgPathFromSeries(values, { width, height, min, max }) {
  const n = values.length;
  if (n === 0) return "";
  const span = max - min || 1;
  const x = (i) => (n === 1 ? width / 2 : (i / (n - 1)) * width);
  const y = (v) => height - ((v - min) / span) * height;

  let d = "";
  let penDown = false;
  for (let i = 0; i < n; i++) {
    const v = values[i];
    if (v == null) {
      penDown = false;
      continue;
    }
    const command = penDown ? "L" : "M";
    d += `${command}${x(i).toFixed(2)},${y(v).toFixed(2)} `;
    penDown = true;
  }
  return d.trim();
}

/** Min/max across a series, ignoring gaps -- falls back to a stable [0,1] range if every value is missing. */
export function seriesExtent(values) {
  const finite = values.filter((v) => v != null);
  if (finite.length === 0) return { min: 0, max: 1 };
  let min = Math.min(...finite);
  let max = Math.max(...finite);
  if (min === max) {
    min -= 1;
    max += 1;
  }
  return { min, max };
}

/**
 * #512: independent A/B selection across a catalog of >= 2 points (this
 * replaces #507's `assignPrimaryAndSecondary`, which assumed EXACTLY two
 * known ids and always forced the other one into the opposite slot --
 * that rule has no meaning once there are 10 candidates).
 *
 * Picking a new point for one slot leaves the OTHER slot's current value
 * untouched, UNLESS the newly picked id is already sitting in that other
 * slot -- in that one case the two slots swap (so A and B are never left
 * showing the same id). No third point ever resets the slot it wasn't
 * picked for.
 */
export function pickPairSlot(slot, newId, currentA, currentB) {
  if (slot === "A") {
    if (newId === currentB) return { a: newId, b: currentA }; // swap
    return { a: newId, b: currentB };
  }
  if (newId === currentA) return { a: currentB, b: newId }; // swap
  return { a: currentA, b: newId };
}

/**
 * #512: the canonical (order-independent) cache/request key for a pair of
 * ids -- sorted so that `FB-07`/`FB-08` and `FB-08`/`FB-07` (and the
 * query-less default, which always resolves to the same default pair)
 * land on the exact same server-side bucket/cache entry.
 */
export function canonicalPairKey(idX, idY) {
  return [idX, idY].sort().join("|");
}
