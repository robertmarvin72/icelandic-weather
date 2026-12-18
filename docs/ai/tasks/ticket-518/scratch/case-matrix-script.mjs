// Ticket #518 -- bounded, read-only impact assessment: missing wind data.
//
// Imports real, UNMODIFIED pure repo modules directly (via the sibling
// #461 extensionless-ESM loader -- reused, not duplicated, per the
// approved prompt). No fetch, no React/JSX/hook/component, no network,
// no .env/key access. Every fixture below is SYNTHETIC/hand-chosen, not
// live provider data -- these prove REACHABLE behavior through real code,
// not real-world frequency.
//
// Unlike #461's reference-cases-script.mjs (log-only), every case here
// asserts a hand-computed expectation via node:assert and lets a mismatch
// throw -- Node exits non-zero on an uncaught exception, so this script
// is fail-closed evidence, not just printed output.
//
// Run with:
//   node --import ../../ticket-461/scratch/extensionless-loader.mjs ./case-matrix-script.mjs
//   (from docs/ai/tasks/ticket-518/scratch/)

import assert from "node:assert/strict";
import { normalizeDailyToScoreInput } from "../../../../../src/lib/forecastNormalize";
import { scoreSiteDay, windPenaltyPoints, gustPenaltyPoints, pointsToClass } from "../../../../../src/lib/scoring";
import { rankCalmest, rankWarmest, rankDriest } from "../../../../../src/lib/weatherFinderRanking";
import { getWindWindowCompleteness } from "../../../../../src/lib/weatherFinderDisplay";

let passCount = 0;
function check(label, actual, expected) {
  assert.deepStrictEqual(actual, expected, `${label}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  passCount++;
  console.log(`PASS ${label}`);
}

function hoursArray(fillValue, overrides = {}) {
  const arr = new Array(24).fill(fillValue);
  for (const [h, v] of Object.entries(overrides)) arr[Number(h)] = v;
  return arr;
}
function buildHourlyTimes(dateStr, count = 24) {
  return Array.from({ length: count }, (_, h) => `${dateStr}T${String(h).padStart(2, "0")}:00`);
}

// =====================================================================
// A. Normalizer path -> scoreSiteDay -> reachable score/class consequence
// =====================================================================

// ---------------------------------------------------------------------
// A1 control -- full valid 24h, true calm (unchanged reference).
// ---------------------------------------------------------------------
{
  const date = "2026-07-10";
  const daily = {
    time: [date],
    temperature_2m_max: [10],
    temperature_2m_min: [4],
    precipitation_sum: [0],
    windspeed_10m_max: [0],
    windgusts_10m_max: [0],
    winddirection_10m_dominant: [180],
    weathercode: [1],
  };
  const hourly = {
    time: buildHourlyTimes(date),
    windspeed_10m: hoursArray(0),
    windgusts_10m: hoursArray(0),
    precipitation: hoursArray(0),
  };
  const [row] = normalizeDailyToScoreInput(daily, hourly);
  check("A1 calm windMax", row.windMax, 0);
  check("A1 calm windGust", row.windGust, 0);
  const s = scoreSiteDay(row);
  // basePts(10deg,summer)=6, no wind/rain/gust penalty, +1 clear-sky pleasantness bonus -> points=7.
  check("A1 calm class", s.finalClass, "Good");
}

// ---------------------------------------------------------------------
// A2 -- RC-01 extended: isolated 18 m/s at 03:00 vs 12:00. RC-01 itself
// only showed windPenaltyPoints; this extends it to the real scoreSiteDay
// class a user would actually see (Ok vs Bad) for an IDENTICAL physical
// event, purely from which hour it happened to occur.
// ---------------------------------------------------------------------
for (const [hour, expectWindMax, expectWindPen, expectClass] of [
  [3, 8.1, 1, "Ok"],
  [12, 18, 10, "Bad"],
]) {
  const date = "2026-07-10";
  const daily = {
    time: [date],
    temperature_2m_max: [10],
    temperature_2m_min: [4],
    precipitation_sum: [0],
    windspeed_10m_max: [18],
    windgusts_10m_max: [22],
    winddirection_10m_dominant: [180],
    weathercode: [1],
  };
  const hourly = {
    time: buildHourlyTimes(date),
    windspeed_10m: hoursArray(0, { [hour]: 18 }),
    windgusts_10m: hoursArray(0, { [hour]: 10 }), // sub-severe gust: <28, and wind<22, no severity floor
    precipitation: hoursArray(0),
  };
  const [row] = normalizeDailyToScoreInput(daily, hourly);
  check(`A2 h${hour} windMax`, row.windMax, expectWindMax);
  check(`A2 h${hour} windPenaltyPoints`, windPenaltyPoints(row.windMax), expectWindPen);
  const s = scoreSiteDay(row);
  check(`A2 h${hour} finalClass`, s.finalClass, expectClass);
}

// ---------------------------------------------------------------------
// A3 -- daily-only fallback (RC-03 reproduction, brief control).
// ---------------------------------------------------------------------
{
  const daily = {
    time: ["2026-07-10"],
    temperature_2m_max: [10],
    temperature_2m_min: [4],
    precipitation_sum: [0],
    windspeed_10m_max: [22],
    windgusts_10m_max: [30],
    winddirection_10m_dominant: [180],
    weathercode: [1],
  };
  const [row] = normalizeDailyToScoreInput(daily, null);
  check("A3 fallback windMax === raw daily max", row.windMax, 22);
  check("A3 fallback windGust === raw daily gust", row.windGust, 30);
}

// ---------------------------------------------------------------------
// A4 -- RC-04 extended with the actual downstream score/class, plus the
// matching-timestamp/missing-VARIABLE-ARRAY case the accepted review
// explicitly asked to distinguish from missing-day (A3) and all-null (A4c).
// ---------------------------------------------------------------------
{
  const date = "2026-07-10";
  const dailyBase = {
    time: [date],
    temperature_2m_max: [10],
    temperature_2m_min: [4],
    precipitation_sum: [0],
    windspeed_10m_max: [22],
    windgusts_10m_max: [30],
    winddirection_10m_dominant: [180],
    weathercode: [1],
  };

  // A4a -- one null hour: invisible in the result (other hours still drive the max).
  {
    const hourly = {
      time: buildHourlyTimes(date),
      windspeed_10m: hoursArray(10, { 5: null }),
      windgusts_10m: hoursArray(12, { 5: null }),
      precipitation: hoursArray(0),
    };
    const [row] = normalizeDailyToScoreInput(dailyBase, hourly);
    check("A4a one-null-hour windMax (gap invisible)", row.windMax, 10);
  }

  // A4b -- one NaN hour: poisons the ENTIRE day's windMax, and that NaN
  // survives into scoreSiteDay's own round1() (Number.isFinite(NaN) is
  // false, so round1 returns it unchanged) -- windPenaltyPoints(NaN)
  // falls through every real comparison (NaN <= X is always false) to the
  // function's own final `return 10`, the MAXIMUM wind penalty, silently,
  // with no error and no "invalid" flag anywhere in the result.
  {
    const hourly = {
      time: buildHourlyTimes(date),
      windspeed_10m: hoursArray(10, { 5: NaN }),
      windgusts_10m: hoursArray(12),
      precipitation: hoursArray(0),
    };
    const [row] = normalizeDailyToScoreInput(dailyBase, hourly);
    check("A4b one-NaN-hour windMax poisoned", Number.isNaN(row.windMax), true);
    check("A4b poisoned windMax -> MAX wind penalty (10)", windPenaltyPoints(row.windMax), 10);
    const s = scoreSiteDay(row);
    check("A4b poisoned day finalClass", s.finalClass, "Bad");

    // Joint-axis consequence: a poisoned windMax also zeroes the GUST
    // penalty even when the gust value itself is perfectly valid and
    // large -- gustPenaltyPoints computes diff = gust - windMax, and
    // NaN - anything is NaN, so !Number.isFinite(diff) short-circuits to
    // 0. The two invalid-input paths do NOT behave the same way.
    check(
      "A4b poisoned windMax -> gustPenaltyPoints silently 0 despite a large valid gust",
      gustPenaltyPoints(/* gust */ 25, row.windMax),
      0
    );
  }

  // A4c -- every hour null: 0 for every hour -> windMax=0, indistinguishable
  // from a genuinely calm day (same zero-default class as RC-04 Case C).
  {
    const hourly = {
      time: buildHourlyTimes(date),
      windspeed_10m: hoursArray(null),
      windgusts_10m: hoursArray(null),
      precipitation: hoursArray(0),
    };
    const [row] = normalizeDailyToScoreInput(dailyBase, hourly);
    check("A4c all-null-hours windMax", row.windMax, 0);
  }

  // A4d -- matching timestamps present, but the windspeed_10m VARIABLE
  // ARRAY ITSELF is entirely absent (not just its values null) --
  // getDayHourlyMetrics falls back to `[]`, so every hour's `winds[j]` is
  // `undefined`, coerced via `?? 0` the same as A4c. Missing variable and
  // all-null values produce the IDENTICAL silent result (0), even though
  // they are conceptually different failure modes (a provider omitting a
  // field vs. explicitly reporting null).
  {
    const hourly = {
      time: buildHourlyTimes(date),
      // windspeed_10m variable omitted entirely
      windgusts_10m: hoursArray(12),
      precipitation: hoursArray(0),
    };
    const [row] = normalizeDailyToScoreInput(dailyBase, hourly);
    check("A4d missing-variable-array windMax", row.windMax, 0);
  }
}

// ---------------------------------------------------------------------
// A5 -- true zero control (RC-05 reproduction).
// ---------------------------------------------------------------------
{
  const date = "2026-07-10";
  const daily = {
    time: [date],
    temperature_2m_max: [10],
    temperature_2m_min: [4],
    precipitation_sum: [0],
    windspeed_10m_max: [0],
    windgusts_10m_max: [0],
    winddirection_10m_dominant: [180],
    weathercode: [1],
  };
  const hourly = {
    time: buildHourlyTimes(date),
    windspeed_10m: hoursArray(0),
    windgusts_10m: hoursArray(0),
    precipitation: hoursArray(0),
  };
  const [row] = normalizeDailyToScoreInput(daily, hourly);
  check("A5 true-zero windMax stays 0, not null", row.windMax, 0);
}

// ---------------------------------------------------------------------
// A6 -- absent daily field, no hourly fallback (RC-06 reproduction).
// ---------------------------------------------------------------------
{
  const daily = {
    time: ["2026-07-10"],
    temperature_2m_max: [10],
    temperature_2m_min: [4],
    precipitation_sum: [0],
    winddirection_10m_dominant: [180],
    weathercode: [1],
    // windspeed_10m_max / windgusts_10m_max entirely absent
  };
  const [row] = normalizeDailyToScoreInput(daily, null);
  check("A6 absent daily field -> windMax null, never 0", row.windMax, null);
}

// ---------------------------------------------------------------------
// A7 -- one missing wind with valid severe gust (and the converse): joint
// severe-weight/rain coupling. A single hour's severity floor (wind>=22
// OR gust>=28) raises ALL THREE axes' time weight for that hour, even the
// axis that is itself missing/invalid, and even rain, which was never
// invalid at all.
// ---------------------------------------------------------------------
{
  const date = "2026-07-10";
  const dailyBase = {
    time: [date],
    temperature_2m_max: [10],
    temperature_2m_min: [4],
    precipitation_sum: [5],
    windspeed_10m_max: [22],
    windgusts_10m_max: [30],
    winddirection_10m_dominant: [180],
    weathercode: [61],
  };

  // A7a -- wind MISSING at the one hour with rain + severe gust (night hour 3,
  // base weight would be 0.45; severity floor raises it to 0.85).
  {
    const hourly = {
      time: buildHourlyTimes(date),
      windspeed_10m: hoursArray(0, { 3: null }), // missing -> coerced 0
      windgusts_10m: hoursArray(0, { 3: 30 }), // severe gust alone triggers the floor
      precipitation: hoursArray(0, { 3: 5 }),
    };
    const [row] = normalizeDailyToScoreInput(dailyBase, hourly);
    check("A7a missing-wind-hour windMax stays 0 (indistinguishable from calm)", row.windMax, 0);
    check("A7a severe gust alone still raises windGust via the 0.85 floor", row.windGust, 25.5); // 30*0.85
    check(
      "A7a rain at the SAME hour is ALSO weighted by the gust-triggered floor (0.85), not its own night weight (0.45)",
      row.rain,
      4.25 // 5*0.85
    );
  }

  // A7b -- converse: severe WIND with gust missing at the same hour.
  {
    const hourly = {
      time: buildHourlyTimes(date),
      windspeed_10m: hoursArray(0, { 3: 25 }), // severe wind alone triggers the floor
      windgusts_10m: hoursArray(0, { 3: null }), // missing -> coerced 0
      precipitation: hoursArray(0, { 3: 5 }),
    };
    const [row] = normalizeDailyToScoreInput(dailyBase, hourly);
    check("A7b severe wind alone raises windMax via the 0.85 floor", row.windMax, 21.25); // 25*0.85
    check("A7b missing-gust-hour windGust stays 0 despite the severe wind", row.windGust, 0);
    check(
      "A7b rain at the SAME hour is ALSO weighted by the wind-triggered floor (0.85)",
      row.rain,
      4.25
    );
  }
}

// ---------------------------------------------------------------------
// A8 -- partial-day hourly time axis (only 12 of 24 hours present, the
// missing half silently never considered -- no incompleteness signal
// anywhere in the normalizer's own output, unlike the daily-field
// completeness checks #461 added for the table/Finder).
// ---------------------------------------------------------------------
{
  const date = "2026-07-10";
  const daily = {
    time: [date],
    temperature_2m_max: [10],
    temperature_2m_min: [4],
    precipitation_sum: [0],
    windspeed_10m_max: [30], // the "real" daily max (e.g. an afternoon spike never covered below)
    windgusts_10m_max: [35],
    winddirection_10m_dominant: [180],
    weathercode: [1],
  };
  // Only hours 0-11 present; the real spike (hour 20) is simply absent from the hourly series.
  const hourly = {
    time: buildHourlyTimes(date, 12),
    windspeed_10m: new Array(12).fill(5),
    windgusts_10m: new Array(12).fill(7),
    precipitation: new Array(12).fill(0),
  };
  const [row] = normalizeDailyToScoreInput(daily, hourly);
  check("A8 partial-day windMax reflects only the covered half, no incompleteness flag", row.windMax, 5);
}

console.log(`\n=== Section A: ${passCount} checks passed ===`);
const aCount = passCount;

// =====================================================================
// B. Weather Finder ranking path -- real rankCalmest/rankWarmest/rankDriest
// =====================================================================

function day({ windMax, windGust = 0, rain = 0, tmax = 10, hasHazard = false } = {}) {
  return { windMax, windGust, rain, tmax, hasHazard };
}
function site(id, name, days) {
  return { id, name, distanceKm: 10, forecast: days };
}

// ---------------------------------------------------------------------
// B1 -- reproduces #461 weather-finder's own pinned limitation: a site
// with ONE missing day (null coerced to 0) ranks ahead of a genuinely
// calmer-on-average site with complete data.
// ---------------------------------------------------------------------
{
  const A = site("a", "Site A (incomplete)", [day({ windMax: 10 }), day({ windMax: null }), day({ windMax: 10 })]);
  const B = site("b", "Site B (complete)", [day({ windMax: 8 }), day({ windMax: 8 }), day({ windMax: 8 })]);
  const ranked = rankCalmest([A, B], { days: 3 });
  check("B1 order (A ranks ahead of B)", ranked.map((r) => r.id), ["a", "b"]);
  check("B1 A avgWind (0-coerced)", Number(ranked[0].metrics.avgWind.toFixed(4)), 6.6667);
  check("B1 A composite score", Number(ranked[0].score.toFixed(4)), 4.6667); // 6.6667*0.7
  check("B1 B composite score", Number(ranked[1].score.toFixed(4)), 5.6); // 8*0.7
  // Display-side completeness correctly flags A, independent of this rank:
  check("B1 A windMax completeness (display correctly says incomplete)", getWindWindowCompleteness(A.forecast, 3).complete, false);
  check("B1 B windMax completeness (display correctly says complete)", getWindWindowCompleteness(B.forecast, 3).complete, true);
}

// ---------------------------------------------------------------------
// B2 -- headline case: a site with 100% MISSING wind for the whole window
// scores as the theoretical calmest possible (0) and ranks AHEAD of a
// real, mildly-windy, fully complete site.
// ---------------------------------------------------------------------
{
  const C = site("c", "Site C (all missing)", [day({ windMax: null }), day({ windMax: null }), day({ windMax: null })]);
  const D = site("d", "Site D (real, mild wind)", [day({ windMax: 3 }), day({ windMax: 3 }), day({ windMax: 3 })]);
  const ranked = rankCalmest([C, D], { days: 3 });
  check("B2 order (C, fully missing, ranks ahead of D, a real site)", ranked.map((r) => r.id), ["c", "d"]);
  check("B2 C composite score (theoretical minimum)", ranked[0].score, 0);
  check("B2 D composite score", Number(ranked[1].score.toFixed(2)), 2.1); // 3*0.7
  check("B2 C windMax completeness (display correctly withholds a number)", getWindWindowCompleteness(C.forecast, 3).complete, false);
}

// ---------------------------------------------------------------------
// B3 -- missing ONLY gust, with complete valid wind, is scored IDENTICALLY
// to a genuinely-zero-gust site -- and the existing display completeness
// check (getWindWindowCompleteness) covers windMax only, never gust, so
// a site's card can show a fully "complete" wind number while its RANK
// still silently treats the missing gust as a true zero.
// ---------------------------------------------------------------------
{
  const E = site("e", "Site E (gust missing)", [day({ windMax: 5, windGust: null }), day({ windMax: 5, windGust: null }), day({ windMax: 5, windGust: null })]);
  const F = site("f", "Site F (gust genuinely zero)", [day({ windMax: 5, windGust: 0 }), day({ windMax: 5, windGust: 0 }), day({ windMax: 5, windGust: 0 })]);
  const ranked = rankCalmest([E, F], { days: 3 });
  check("B3 E and F score IDENTICALLY despite one having no real gust data at all", ranked[0].score, ranked[1].score);
  check("B3 E/F composite score", Number(ranked[0].score.toFixed(2)), 3.5); // 5*0.7 + 0*0.2
  check("B3 E's windMax completeness says complete (gust is not checked at all)", getWindWindowCompleteness(E.forecast, 3).complete, true);
}

// ---------------------------------------------------------------------
// B4 -- true zero control: identical result to B2's fully-missing site,
// confirming rank/score cannot distinguish "genuinely calm" from
// "completely unknown" even though the DISPLAY (B2's completeness check)
// correctly can.
// ---------------------------------------------------------------------
{
  const G = site("g", "Site G (true zero)", [day({ windMax: 0 }), day({ windMax: 0 }), day({ windMax: 0 })]);
  const ranked = rankCalmest([G], { days: 3 });
  check("B4 true-zero composite score equals B2's fully-missing score (0)", ranked[0].score, 0);
  check("B4 true-zero windMax completeness is actually complete (valid, not missing)", getWindWindowCompleteness(G.forecast, 3).complete, true);
}

// ---------------------------------------------------------------------
// B5 -- full valid control (unchanged reference).
// ---------------------------------------------------------------------
{
  const H = site("h", "Site H (full valid)", [day({ windMax: 6, windGust: 8 }), day({ windMax: 6, windGust: 8 }), day({ windMax: 6, windGust: 8 })]);
  const ranked = rankCalmest([H], { days: 3 });
  check("B5 full-valid composite score", Number(ranked[0].score.toFixed(2)), 5.8); // 6*0.7 + 8*0.2
}

// ---------------------------------------------------------------------
// B6 -- a short (2-day) forecast selected for a longer 5-day window is
// silently scored/ranked over only the days that exist (NOT flagged as
// incomplete by the ranking engine itself), while the SEPARATE display
// completeness check correctly identifies it as incomplete. This is a
// real divergence between what is scored/ranked and what is displayed.
// ---------------------------------------------------------------------
{
  const shortForecast = [day({ windMax: 4 }), day({ windMax: 6 })]; // only 2 real days
  const I = site("i", "Site I (short forecast, 5d window requested)", shortForecast);
  const ranked = rankCalmest([I], { days: 5 });
  check("B6 rank silently uses only the 2 real days (avgWind=5), not flagged incomplete by the engine", ranked[0].metrics.avgWind, 5);
  check("B6 display completeness correctly calls this incomplete for the requested 5-day window", getWindWindowCompleteness(shortForecast, 5).complete, false);
}

// ---------------------------------------------------------------------
// B7 -- hazardDays is a permanently inert term in production: no real
// leaderboard row (useLeaderboardScores.js's own row-building) ever sets
// hasHazard; only test fixtures do. Confirmed here structurally: a
// fixture that DOES set hasHazard:true changes the composite score, which
// proves the formula term works when fed hasHazard -- but is never fed it
// in real production rows (source-verified, not re-asserted here; see
// the cc-report's hasHazard search).
// ---------------------------------------------------------------------
{
  const J = site("j", "Site J (hasHazard true, test-only concept)", [day({ windMax: 5, hasHazard: true }), day({ windMax: 5, hasHazard: true }), day({ windMax: 5, hasHazard: true })]);
  const K = site("k", "Site K (otherwise identical, hasHazard false)", [day({ windMax: 5 }), day({ windMax: 5 }), day({ windMax: 5 })]);
  const ranked = rankCalmest([J, K], { days: 3 });
  check("B7 hasHazard:true site ranks WORSE (higher score) than an otherwise-identical site", ranked.map((r) => r.id), ["k", "j"]);
  check("B7 J score includes the hazardDays*0.1 term", Number(ranked[1].score.toFixed(2)), 3.8); // 5*0.7 + 3*0.1 (hazardDays=3, all 3 days hasHazard)
  check("B7 K score has no hazard contribution", Number(ranked[0].score.toFixed(2)), 3.5); // 5*0.7
}

// ---------------------------------------------------------------------
// B8 -- warmest/driest also use avgWind, so the SAME missing-wind-coerced-
// to-zero issue silently touches them too, just with a smaller weight
// (0.1 vs calmest's 0.7). One small magnitude example, not a parallel
// full fix for every mode.
// ---------------------------------------------------------------------
{
  const complete = site("complete", "Complete wind", [day({ windMax: 10, tmax: 15 }), day({ windMax: 10, tmax: 15 }), day({ windMax: 10, tmax: 15 })]);
  const missingWind = site("missing", "Missing wind, same temp", [day({ windMax: null, tmax: 15 }), day({ windMax: null, tmax: 15 }), day({ windMax: null, tmax: 15 })]);
  const rankedWarmest = rankWarmest([complete, missingWind], { days: 3 });
  // rankWarmest score = avgTemp*0.7 - rainDays*0.2 - avgWind*0.1 (higher score wins, sorted descending)
  check("B8 warmest: missing-wind site scores HIGHER (0-coerced avgWind inflates it) despite identical temp", rankedWarmest.map((r) => r.id), ["missing", "complete"]);
  check("B8 warmest complete score", Number(rankedWarmest[1].score.toFixed(2)), 9.5); // 15*0.7 - 10*0.1
  check("B8 warmest missing-wind score", Number(rankedWarmest[0].score.toFixed(2)), 10.5); // 15*0.7 - 0*0.1
}

console.log(`\n=== Section B: ${passCount - aCount} checks passed ===`);
console.log(`\n=== TOTAL: ${passCount} checks passed, 0 failed (script would have thrown and exited non-zero on any mismatch) ===`);
