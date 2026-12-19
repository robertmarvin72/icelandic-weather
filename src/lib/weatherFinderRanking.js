// src/lib/weatherFinderRanking.js
//
// Standalone ranking module for the Weather Finder feature.
// All functions are pure — no side effects, no API calls, no UI imports.
//
// Forecast field names match normalizeDailyToScoreInput output:
//   windMax   — daily max wind speed (m/s)
//   windGust  — daily max gust speed (m/s)
//   rain      — daily precipitation total (mm)
//   tmax      — daily max temperature (°C)
//   hasHazard — optional boolean; treated as false when absent

function toNum(v, fallback = 0) {
  return typeof v === "number" && Number.isFinite(v) ? v : fallback;
}

function hasForecast(site) {
  return Array.isArray(site?.forecast) && site.forecast.length > 0;
}

function withinDistance(site, maxDistanceKm) {
  if (maxDistanceKm == null) return true;
  return toNum(site.distanceKm, Infinity) <= maxDistanceKm;
}

function filterSites(campsites, options) {
  return (Array.isArray(campsites) ? campsites : []).filter(
    (site) => hasForecast(site) && withinDistance(site, options.maxDistanceKm ?? null)
  );
}

function sliceForecast(forecast, days) {
  const n = Number.isInteger(days) && days > 0 ? days : forecast.length;
  return forecast.slice(0, n);
}

function computeMetrics(forecast, days) {
  const slice = sliceForecast(forecast, days);
  if (!slice.length) return null;

  let windSum = 0;
  let gustSum = 0;
  let tempSum = 0;
  let precipTotal = 0;
  let rainDays = 0;
  let hazardDays = 0;

  for (const day of slice) {
    windSum += toNum(day.windMax);
    gustSum += toNum(day.windGust);
    tempSum += toNum(day.tmax);
    const precip = toNum(day.rain);
    precipTotal += precip;
    if (precip >= 1) rainDays += 1;
    if (day.hasHazard === true) hazardDays += 1;
  }

  const n = slice.length;
  return {
    avgWind: windSum / n,
    avgGust: gustSum / n,
    avgTemp: tempSum / n,
    precipTotal,
    rainDays,
    hazardDays,
  };
}

function buildResult(site, score, metrics) {
  return {
    id: site.id,
    name: site.name,
    distanceKm: site.distanceKm,
    score,
    metrics,
  };
}

function isValidWindGustAxisValue(v) {
  return typeof v === "number" && Number.isFinite(v) && v >= 0;
}

// Ticket #518 (Warmest/Driest) — temperature validity is distinct from the
// wind/gust/rain rule above: negative and zero are both valid measurements
// (a cold or freezing day is not "missing"). Only non-number/non-finite
// values (null/undefined/string/boolean/NaN/Infinity) are invalid.
function isValidTempValue(v) {
  return typeof v === "number" && Number.isFinite(v);
}

// Ticket #518 (Warmest/Driest) — which raw forecast-row fields each mode's
// own formula actually reads, and how each is validated. Calmest's own
// isCalmestWindGustEligible/partitionCalmestEligibility above are left
// completely untouched (same exported contract, same exact behavior) —
// this is a separate, generalized predicate for the other two modes only.
const MODE_REQUIRED_FIELDS = {
  warmest: [
    ["tmax", isValidTempValue],
    ["rain", isValidWindGustAxisValue],
    ["windMax", isValidWindGustAxisValue],
  ],
  driest: [
    ["rain", isValidWindGustAxisValue],
    ["windMax", isValidWindGustAxisValue],
  ],
};

// Same first-N-row window convention as isCalmestWindGustEligible: a
// missing/sparse forecast or an invalid day count fails closed; rows at or
// after index `days` are never inspected (irrelevant). Every field this
// mode's formula actually uses must be valid on EVERY window day — gust is
// never required by either mode, and Driest never requires temperature,
// matching their formulas below exactly.
function isFinderModeEligible(mode, forecast, days) {
  const fields = MODE_REQUIRED_FIELDS[mode];
  if (!fields) return true;

  const windowLength = Number.isInteger(days) && days > 0 ? days : null;
  if (windowLength == null) return false;
  if (!Array.isArray(forecast) || forecast.length < windowLength) return false;

  for (let i = 0; i < windowLength; i++) {
    const row = forecast[i];
    for (const [field, isValid] of fields) {
      if (!isValid(row?.[field])) return false;
    }
  }
  return true;
}

// Ticket #518 (Warmest/Driest) — same shared-partition pattern as
// partitionCalmestEligibility: applies the SAME presence/radius filter
// every rank function already uses (filterSites), then splits into
// eligible/ineligible for the given mode, preserving filtered-list order
// in both groups. rankWarmest/rankDriest below call these directly, and
// the Finder UI calls the SAME exported functions to build its own
// ranked/unranked display, so ranking and the UI partition can never
// disagree.
export function partitionWarmestEligibility(campsites, options = {}) {
  const filtered = filterSites(campsites, options);
  const eligible = [];
  const ineligible = [];
  for (const site of filtered) {
    if (isFinderModeEligible("warmest", site.forecast, options.days)) eligible.push(site);
    else ineligible.push(site);
  }
  return { eligible, ineligible };
}

export function partitionDriestEligibility(campsites, options = {}) {
  const filtered = filterSites(campsites, options);
  const eligible = [];
  const ineligible = [];
  for (const site of filtered) {
    if (isFinderModeEligible("driest", site.forecast, options.days)) eligible.push(site);
    else ineligible.push(site);
  }
  return { eligible, ineligible };
}

// Ticket #518 (Calmest-only) — full-window wind+gust eligibility predicate.
// Distinct from weatherFinderDisplay.js's getWindWindowCompleteness, which
// certifies windMax DISPLAY only (wind axis alone, kept unchanged) — this
// requires BOTH windMax AND windGust valid for the full first-N-row window
// before a site may receive a Calmest rank at all. A genuine 0 on either
// axis is valid; null/undefined/string/boolean/NaN/Infinity/negative on
// either axis, a short/sparse forecast, or an invalid day count all make
// the site ineligible. Checks exactly the Nth row; rows after N are never
// inspected (irrelevant), matching the existing sliceForecast window
// convention.
function isCalmestWindGustEligible(forecast, days) {
  const windowLength = Number.isInteger(days) && days > 0 ? days : null;
  if (windowLength == null) return false;
  if (!Array.isArray(forecast) || forecast.length < windowLength) return false;

  for (let i = 0; i < windowLength; i++) {
    const row = forecast[i];
    if (!isValidWindGustAxisValue(row?.windMax)) return false;
    if (!isValidWindGustAxisValue(row?.windGust)) return false;
  }
  return true;
}

// Ticket #518 — shared partition: applies the SAME presence/radius filter
// rankCalmest/rankWarmest/rankDriest already use (filterSites), then splits
// the result into Calmest-eligible vs ineligible, preserving filtered-list
// order in both groups. rankCalmest below calls this directly, and the
// Finder UI (WeatherFinder.jsx) calls the SAME exported function to build
// its own ranked/unranked display — never a separately re-derived filter or
// eligibility check, so ranking and the UI partition cannot disagree.
export function partitionCalmestEligibility(campsites, options = {}) {
  const filtered = filterSites(campsites, options);
  const eligible = [];
  const ineligible = [];
  for (const site of filtered) {
    if (isCalmestWindGustEligible(site.forecast, options.days)) eligible.push(site);
    else ineligible.push(site);
  }
  return { eligible, ineligible };
}

// Lower score = calmer conditions.
// score = avgWind * 0.7 + avgGust * 0.2 + hazardDays * 0.1
//
// Ticket #518 — only sites with a full-window valid wind AND gust forecast
// (see partitionCalmestEligibility/isCalmestWindGustEligible above) are
// scored/ranked at all; an ineligible site is excluded from this function's
// own returned array, not merely hidden in the UI afterward. For eligible
// sites, the composite score/metrics/sort are byte-for-byte the same
// computation as before this ticket — nothing about HOW an eligible site is
// scored has changed, only WHICH sites are scored.
export function rankCalmest(campsites, options = {}) {
  const { eligible } = partitionCalmestEligibility(campsites, options);
  const results = [];
  for (const site of eligible) {
    const m = computeMetrics(site.forecast, options.days);
    if (!m) continue;
    const score = m.avgWind * 0.7 + m.avgGust * 0.2 + m.hazardDays * 0.1;
    results.push(buildResult(site, score, m));
  }
  return results.sort((a, b) => a.score - b.score);
}

// Higher score = warmer conditions.
// score = avgTemp * 0.7 - precipDays * 0.2 - avgWind * 0.1
//
// Ticket #518 (Warmest) — only sites with a full-window valid tmax, rain
// AND windMax (see partitionWarmestEligibility/isFinderModeEligible above)
// are scored/ranked at all; an ineligible site is excluded from this
// function's own returned array, not merely hidden in the UI afterward.
// Gust is NOT a Warmest input and is never required. For eligible sites,
// the composite score/metrics/sort are byte-for-byte the same computation
// as before this ticket — only WHICH sites are scored has changed.
export function rankWarmest(campsites, options = {}) {
  const { eligible } = partitionWarmestEligibility(campsites, options);
  const results = [];
  for (const site of eligible) {
    const m = computeMetrics(site.forecast, options.days);
    if (!m) continue;
    const score = m.avgTemp * 0.7 - m.rainDays * 0.2 - m.avgWind * 0.1;
    results.push(buildResult(site, score, m));
  }
  return results.sort((a, b) => b.score - a.score);
}

// Lower score = drier conditions.
// score = precipTotal * 0.6 + rainDays * 0.3 + avgWind * 0.1
//
// Ticket #518 (Driest) — only sites with a full-window valid rain AND
// windMax (see partitionDriestEligibility/isFinderModeEligible above) are
// scored/ranked at all. Temperature/gust missing alone never excludes a
// Driest site, since neither contributes to its formula. Same otherwise-
// unchanged eligible-site computation as rankWarmest above.
export function rankDriest(campsites, options = {}) {
  const { eligible } = partitionDriestEligibility(campsites, options);
  const results = [];
  for (const site of eligible) {
    const m = computeMetrics(site.forecast, options.days);
    if (!m) continue;
    const score = m.precipTotal * 0.6 + m.rainDays * 0.3 + m.avgWind * 0.1;
    results.push(buildResult(site, score, m));
  }
  return results.sort((a, b) => a.score - b.score);
}
