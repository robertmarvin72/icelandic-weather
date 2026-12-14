// src/lib/fjallabakUtcTime.js
//
// Ticket #507, H1 (regression fix) -- the ONE small UTC-parsing helper
// every piece of code that reads `hourly.time` must go through: the
// dev-only server core (api/_lib/fjallabakResearch/core.js, which imports
// this pure, dependency-free, client-safe module -- never the other way
// around), the client presentation helpers, and the data hook.
//
// The bug this fixes: `Date.parse("2026-12-13T05:00")` (no offset) is
// interpreted as HOST-LOCAL time by the JS spec, not UTC. Open-Meteo's
// `timeformat=iso8601` + `timezone=GMT` response omits any offset/`Z`
// suffix -- so every previous caller of plain `Date.parse`/`new Date(...)`
// on these strings was silently wrong on any machine not already running
// in UTC (confirmed by Jonesy's own TZ=America/New_York/Asia/Tokyo repro
// in result-review.md). This module treats an offset-less timestamp as
// UTC explicitly, never host-local, and never silently "corrects" an
// out-of-range/malformed timestamp to a different valid one.

const ISO_UTC_RE = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?(?:\.(\d{1,3}))?(Z|[+-]\d{2}:?\d{2})?$/;

/** Parses an ISO-ish timestamp as UTC (offset-less = UTC, never host-local). Returns epoch ms, or NaN if malformed/out of range. */
export function parseUtcIso(value) {
  if (typeof value !== "string") return NaN;
  const m = ISO_UTC_RE.exec(value);
  if (!m) return NaN;

  const [, yStr, moStr, dStr, hStr, miStr, sStr, fracStr, offset] = m;
  const year = Number(yStr);
  const month = Number(moStr);
  const day = Number(dStr);
  const hour = Number(hStr);
  const minute = Number(miStr);
  const second = sStr ? Number(sStr) : 0;
  const ms = fracStr ? Number(fracStr.padEnd(3, "0")) : 0;

  if (month < 1 || month > 12 || day < 1 || day > 31 || hour > 23 || minute > 59 || second > 59) return NaN;

  let baseMs = Date.UTC(year, month - 1, day, hour, minute, second, ms);

  // Date.UTC silently normalizes calendar overflow (e.g. day 32 -> next
  // month) instead of rejecting it -- reconstruct and compare to catch
  // and reject that case rather than accepting a "corrected" date.
  const check = new Date(baseMs);
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day ||
    check.getUTCHours() !== hour ||
    check.getUTCMinutes() !== minute
  ) {
    return NaN;
  }

  if (offset && offset !== "Z") {
    const offsetMatch = /^([+-])(\d{2}):?(\d{2})$/.exec(offset);
    if (!offsetMatch) return NaN;
    const sign = offsetMatch[1] === "-" ? -1 : 1;
    const offsetMinutes = sign * (Number(offsetMatch[2]) * 60 + Number(offsetMatch[3]));
    baseMs -= offsetMinutes * 60000;
  }

  return baseMs;
}

/** Canonical UTC ISO string (with milliseconds + Z) for an epoch-ms value, or null if not finite. */
export function canonicalUtcIso(ms) {
  if (!Number.isFinite(ms)) return null;
  return new Date(ms).toISOString();
}

/** Parses then re-serializes to the canonical form, so any valid spelling of the same instant compares equal. */
export function normalizeToCanonicalUtcIso(value) {
  return canonicalUtcIso(parseUtcIso(value));
}

/** True iff both values parse to the exact same UTC instant (never true for two malformed/unparseable values). */
export function isSameUtcInstant(a, b) {
  const ma = parseUtcIso(a);
  const mb = parseUtcIso(b);
  return Number.isFinite(ma) && Number.isFinite(mb) && ma === mb;
}

/**
 * Exact index of `iso`'s UTC instant inside `times` (array of ISO
 * strings, any valid spelling), or -1. Never a nearest-match fallback.
 */
export function indexOfUtcTime(times, iso) {
  if (!Array.isArray(times)) return -1;
  const targetMs = parseUtcIso(iso);
  if (!Number.isFinite(targetMs)) return -1;
  for (let i = 0; i < times.length; i++) {
    if (parseUtcIso(times[i]) === targetMs) return i;
  }
  return -1;
}

/**
 * H2: the exact 168 UTC hour-strings this feature expects, built from the
 * frozen anchor -- start = 00:00 UTC four days before the anchor's own
 * UTC calendar date, one-hour steps. Returns null if `anchorIso` doesn't
 * parse. This is the single source of truth for "what hours should be in
 * the response" -- `hourly.time` must match it exactly, not merely be
 * increasing/duplicate-free.
 */
export function buildExpectedUtcHours(anchorIso, { hours = 168, startOffsetDays = 4 } = {}) {
  const anchorMs = parseUtcIso(anchorIso);
  if (!Number.isFinite(anchorMs)) return null;
  const d = new Date(anchorMs);
  const todayUtcMidnight = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 0, 0, 0, 0);
  const start = todayUtcMidnight - startOffsetDays * 24 * 3600 * 1000;
  const out = [];
  for (let i = 0; i < hours; i++) out.push(canonicalUtcIso(start + i * 3600 * 1000));
  return out;
}
