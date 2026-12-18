// Ticket #517 -- bounded, read-only impact assessment: Route Planner
// wind/gust basis (weighted scoring input vs raw daily maxima).
//
// Imports real, UNMODIFIED pure repo modules directly (via the sibling
// #461 extensionless-ESM loader -- reused, not duplicated). No fetch, no
// React/JSX/hook/component, no network, no .env/key access, no
// relocationService/hooks/cache/provider. Every fixture below is
// SYNTHETIC/hand-chosen, not live provider data -- these prove REACHABLE
// behavior through real code, not real-world frequency.
//
// Every assertion uses node:assert/strict and would throw -- and exit
// non-zero -- on any mismatch; nothing here is a bare console.log.
//
// Run with:
//   node --import ../../ticket-461/scratch/extensionless-loader.mjs ./case-matrix-script.mjs
//   (from docs/ai/tasks/ticket-517/scratch/)

import assert from "node:assert/strict";
import {
  relocationEngine,
  decideCandidate,
  getCandidateHazardBlocker,
} from "../../../../../src/lib/relocationEngine";
import { detectHazardWindow } from "../../../../../src/lib/hazardWindow";

let passCount = 0;
function check(label, actual, expected) {
  assert.deepStrictEqual(actual, expected, `${label}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  passCount++;
  console.log(`PASS ${label}`);
}

function dateRange(startISO, days) {
  const start = new Date(`${startISO}T00:00:00.000Z`);
  return Array.from({ length: days }, (_, i) => {
    const d = new Date(start);
    d.setUTCDate(d.getUTCDate() + i);
    return d.toISOString().slice(0, 10);
  });
}

// Builds a {daily, hourly?} forecast. `dailyWind`/`dailyGust` are per-day
// provider daily maxima (raw); `hourlySpikes` is an optional map
// { [dayIndex]: { hour, wind, gust } } placing ONE isolated hourly event on
// that day (other hours of a spiked day are calm/0) -- days without an
// entry in `hourlySpikes` have NO hourly coverage at all (daily fallback).
function buildForecast({ startISO, days, tmax, rain, dailyWind, dailyGust, hourlySpikes = {} }) {
  const time = dateRange(startISO, days);
  const daily = {
    time,
    temperature_2m_max: time.map(() => tmax),
    precipitation_sum: time.map(() => rain),
    windspeed_10m_max: time.map((_, i) => dailyWind[i] ?? dailyWind[dailyWind.length - 1]),
    windgusts_10m_max: time.map((_, i) => dailyGust[i] ?? dailyGust[dailyGust.length - 1]),
  };

  const spikedIdx = Object.keys(hourlySpikes).map(Number);
  if (spikedIdx.length === 0) return { daily };

  const hourlyTime = [];
  const hourlyWind = [];
  const hourlyGust = [];
  const hourlyRain = [];
  for (const i of spikedIdx) {
    const date = time[i];
    const spike = hourlySpikes[i];
    for (let h = 0; h < 24; h++) {
      hourlyTime.push(`${date}T${String(h).padStart(2, "0")}:00`);
      const atSpike = h === spike.hour;
      hourlyWind.push(atSpike ? spike.wind : 0);
      hourlyGust.push(atSpike ? spike.gust : 0);
      hourlyRain.push(0);
    }
  }
  return {
    daily,
    hourly: { time: hourlyTime, windspeed_10m: hourlyWind, windgusts_10m: hourlyGust, precipitation: hourlyRain },
  };
}

const START = "2026-07-02";
const DAYS = 3;
const BASE_SITE = { id: "base", name: "Base", lat: 64.145, lon: -21.875 };

function candidateSite(id, name, latOffset = 0.03) {
  return { id, name, lat: 64.145 + latOffset, lon: -21.875 };
}

function runEngine(campsites, forecastMap) {
  return relocationEngine({
    baseSiteId: BASE_SITE.id,
    radiusKm: 50,
    startDateISO: START,
    days: DAYS,
    campsites: [BASE_SITE, ...campsites],
    forecastMap,
  });
}

// Base: rainy/cold every day, no hourly (daily-only fallback) -- deliberately
// much worse than the candidates below on temp/rain alone, so a candidate's
// own score comfortably clears the move threshold UNLESS its own hazard
// blocker/rough-window veto intervenes -- isolating the wind/gust-basis
// question from the baseline comparison itself.
const BASE_FORECAST = buildForecast({
  startISO: START,
  days: 10,
  tmax: 6,
  rain: 6,
  dailyWind: [5],
  dailyGust: [6],
});

// =====================================================================
// A1 -- full valid calm control (sanity anchor, no spike at all)
// =====================================================================
{
  const calm = candidateSite("calm", "Calm Control");
  const out = runEngine([calm], {
    [BASE_SITE.id]: BASE_FORECAST,
    [calm.id]: buildForecast({ startISO: START, days: 10, tmax: 14, rain: 0, dailyWind: [5], dailyGust: [6] }),
  });
  const row = out.ranked.find((r) => r.siteId === "calm");
  check("A1 calm control has no warnings any day", row.windowDays.every((d) => d.warnings.length === 0), true);
  check("A1 calm control is not hazard-blocked", row.hazardBlocked, false);
  check("A1 calm control recommendation is move (temp/rain advantage alone)", row.recommendation, "move");
}

// =====================================================================
// A2 -- identical physical event (isolated 18 m/s / 22 m/s gust, raw daily
// max 18 either way), only the HOUR differs: night (03:00, weight 0.45,
// sub-severe so no floor) vs day (12:00, weight 1.0). Reproduces #461's own
// RC-01 example and extends it all the way to the real engine's warnings,
// hazard blocker, and per-row recommendation -- not just a penalty number.
// =====================================================================
{
  const night = candidateSite("night", "NightSpike");
  const day = candidateSite("day", "DaySpike");
  const common = { startISO: START, days: 10, tmax: 14, rain: 0, dailyWind: new Array(10).fill(5), dailyGust: new Array(10).fill(6) };
  common.dailyWind[0] = 18;
  common.dailyGust[0] = 22;

  const out = runEngine([night, day], {
    [BASE_SITE.id]: BASE_FORECAST,
    [night.id]: buildForecast({ ...common, hourlySpikes: { 0: { hour: 3, wind: 18, gust: 22 } } }),
    [day.id]: buildForecast({ ...common, hourlySpikes: { 0: { hour: 12, wind: 18, gust: 22 } } }),
  });

  const nightRow = out.ranked.find((r) => r.siteId === "night");
  const dayRow = out.ranked.find((r) => r.siteId === "day");

  check("A2 night (weighted) windMax day0", nightRow.windowDays[0].windMax, 8.1);
  check("A2 day (weighted) windMax day0 equals the raw daily max (18)", dayRow.windowDays[0].windMax, 18);
  check("A2 night day0 has NO warning (8.1 < windWarn 14)", nightRow.windowDays[0].warnings, []);
  check(
    "A2 day day0 HAS a high wind warning (18 >= windHigh 18) even though the raw daily max is identical either way",
    dayRow.windowDays[0].warnings.some((w) => w.type === "wind" && w.level === "high"),
    true
  );
  check("A2 night is NOT hazard-blocked", nightRow.hazardBlocked, false);
  check("A2 day IS hazard-blocked (candidate-only high-hazard day)", dayRow.hazardBlocked, true);
  check("A2 day blocker mode is 'stay'", dayRow.hazardBlockMode, "stay");
  check("A2 night's own per-row recommendation is move", nightRow.recommendation, "move");
  check(
    "A2 day's own per-row recommendation is forced to stay by the blocker, despite the same temp/rain advantage as night",
    dayRow.recommendation,
    "stay"
  );
  // The overall engine verdict/best pick is ALSO affected: 'day' is blocked
  // to recommendationRank 0 while 'night' keeps its earned rank, so 'night'
  // wins best-candidate selection even though both are otherwise identical.
  check("A2 engine's overall best pick is 'night', not 'day' (identical candidates but for the spike's hour)", out.bestSiteId, "night");
  check("A2 engine's overall verdict is MOVE (driven by the unblocked candidate)", out.verdict, "MOVE");
}

// =====================================================================
// A3 -- severe-night control (25 m/s wind / 27 m/s gust at 03:00): the
// severity floor (wind>=22 OR gust>=28) engages (wind alone qualifies),
// raising the night weight to 0.85. Reproduces #461's RC-02 and asks the
// #517-specific question: does this candidate's own wind-tier vs gust-tier
// divergence (gust: raw high vs weighted warn) actually change the
// blocker/verdict? Hand-verified answer: NO -- wind alone already
// saturates "high" either way, so the day's rank (and thus the blocker) is
// identical regardless of the gust-tier difference.
// =====================================================================
{
  const severe = candidateSite("severe", "SevereNight");
  const common = { startISO: START, days: 10, tmax: 14, rain: 0, dailyWind: new Array(10).fill(5), dailyGust: new Array(10).fill(6) };
  common.dailyWind[0] = 25;
  common.dailyGust[0] = 27;

  const out = runEngine([severe], {
    [BASE_SITE.id]: BASE_FORECAST,
    [severe.id]: buildForecast({ ...common, hourlySpikes: { 0: { hour: 3, wind: 25, gust: 27 } } }),
  });
  const row = out.ranked.find((r) => r.siteId === "severe");

  check("A3 severe-night weighted windMax (25*0.85)", row.windowDays[0].windMax, 21.25);
  check("A3 severe-night weighted windGust (27*0.85)", Number(row.windowDays[0].windGust.toFixed(2)), 22.95);
  check("A3 wind tier is 'high' under weighted (21.25 >= 18)", row.windowDays[0].warnings.some((w) => w.type === "wind" && w.level === "high"), true);
  check(
    "A3 gust tier is only 'warn' under weighted (22.95 < gustHigh 24) -- the raw gust (27) would be 'high' instead",
    row.windowDays[0].warnings.find((w) => w.type === "gust")?.level,
    "warn"
  );
  check(
    "A3 the day's OVERALL rank/blocker is unaffected by the gust-tier difference -- wind alone already saturates 'high'",
    row.hazardBlocked,
    true
  );
  check("A3 recommendation is forced to stay regardless (same outcome raw or weighted for THIS case)", row.recommendation, "stay");
}

// =====================================================================
// A4 -- NEW sub-severe-night case (21.9 m/s wind / 27.9 m/s gust at
// 03:00): both values sit JUST under the severity floor (22/28), so NO
// extra weight protection engages at all -- the full 0.45 night discount
// applies. Weighted basis sees NOTHING (no warning whatsoever); raw
// thresholds would classify BOTH axes as "high". This is a materially
// larger, previously undemonstrated divergence than the already-severe
// 25/27 control above.
// =====================================================================
let A4_WINDOW_DAYS; // retained for the section-3 counterfactual below
{
  const subsevere = candidateSite("subsevere", "SubSevereNight");
  const common = { startISO: START, days: 10, tmax: 14, rain: 0, dailyWind: new Array(10).fill(5), dailyGust: new Array(10).fill(6) };
  common.dailyWind[0] = 21.9;
  common.dailyGust[0] = 27.9;

  const out = runEngine([subsevere], {
    [BASE_SITE.id]: BASE_FORECAST,
    [subsevere.id]: buildForecast({ ...common, hourlySpikes: { 0: { hour: 3, wind: 21.9, gust: 27.9 } } }),
  });
  const row = out.ranked.find((r) => r.siteId === "subsevere");

  check("A4 weighted windMax day0 (21.9*0.45, no severity floor engaged)", Number(row.windowDays[0].windMax.toFixed(4)), 9.855);
  check("A4 weighted windGust day0 (27.9*0.45)", Number(row.windowDays[0].windGust.toFixed(4)), 12.555);
  check("A4 weighted basis shows ZERO warnings this day (both axes well under threshold after night-weighting)", row.windowDays[0].warnings, []);
  check("A4 candidate is NOT hazard-blocked under the current weighted basis", row.hazardBlocked, false);
  check("A4 current recommendation is move -- no blocker fires at all", row.recommendation, "move");

  A4_WINDOW_DAYS = row.windowDays;
}

// =====================================================================
// A5 -- no matching hourly timestamps at all (pure daily fallback) --
// reproduces RC-03 through the FULL engine path (not just the normalizer).
// =====================================================================
{
  const fallback = candidateSite("fallback", "DailyFallback");
  const out = runEngine([fallback], {
    [BASE_SITE.id]: BASE_FORECAST,
    [fallback.id]: buildForecast({ startISO: START, days: 10, tmax: 14, rain: 0, dailyWind: [22], dailyGust: [27] }), // no hourlySpikes -> no hourly key at all
  });
  const row = out.ranked.find((r) => r.siteId === "fallback");
  check("A5 daily-fallback windMax equals the raw daily max directly (22)", row.windowDays[0].windMax, 22);
  check("A5 daily-fallback windGust equals the raw daily gust directly (27)", row.windowDays[0].windGust, 27);
  check("A5 daily-fallback day0 is already a high warning (no raw/weighted ambiguity when hourly is absent)", row.windowDays[0].warnings.some((w) => w.type === "wind" && w.level === "high"), true);
}

// =====================================================================
// A6 -- matching hourly timestamps, ALL wind/gust values null -> coerced
// 0 (existing normalizer behavior), reproduced through the full engine.
// =====================================================================
{
  const allNull = candidateSite("allnull", "AllNullHourly");
  const time = dateRange(START, 10);
  const daily = {
    time,
    temperature_2m_max: time.map(() => 14),
    precipitation_sum: time.map(() => 0),
    windspeed_10m_max: time.map(() => 5),
    windgusts_10m_max: time.map(() => 6),
  };
  // Hourly covers only day0, every value explicitly null.
  const hourlyTime = [];
  const hourlyWind = [];
  const hourlyGust = [];
  const hourlyRain = [];
  for (let h = 0; h < 24; h++) {
    hourlyTime.push(`${time[0]}T${String(h).padStart(2, "0")}:00`);
    hourlyWind.push(null);
    hourlyGust.push(null);
    hourlyRain.push(0);
  }
  const out = runEngine([allNull], {
    [BASE_SITE.id]: BASE_FORECAST,
    [allNull.id]: { daily, hourly: { time: hourlyTime, windspeed_10m: hourlyWind, windgusts_10m: hourlyGust, precipitation: hourlyRain } },
  });
  const row = out.ranked.find((r) => r.siteId === "allnull");
  check("A6 all-null hourly day0 windMax coerced to 0 (matches a true-calm day)", row.windowDays[0].windMax, 0);
  check("A6 all-null hourly day0 has no warning", row.windowDays[0].warnings, []);
}

// =====================================================================
// A7 -- NEW finding: one NaN hourly sample poisons the whole day's
// windMax (per #518's own established mechanism), but relocationEngine's
// computeDayWarnings treats a NaN windMax as passing BOTH threshold
// comparisons silently false (NaN >= X is always false) -- so the day
// gets NO warning at all, while the SAME NaN value simultaneously drives
// windPenaltyPoints to its maximum penalty (per #518), tanking that day's
// score. The warning path and the scoring path disagree on the identical
// invalid input.
// =====================================================================
{
  const poisoned = candidateSite("poisoned", "PoisonedHourly");
  const time = dateRange(START, 10);
  const daily = {
    time,
    temperature_2m_max: time.map(() => 14),
    precipitation_sum: time.map(() => 0),
    windspeed_10m_max: time.map(() => 5),
    windgusts_10m_max: time.map(() => 6),
  };
  const hourlyTime = [];
  const hourlyWind = [];
  const hourlyGust = [];
  const hourlyRain = [];
  for (let h = 0; h < 24; h++) {
    hourlyTime.push(`${time[0]}T${String(h).padStart(2, "0")}:00`);
    hourlyWind.push(h === 5 ? NaN : 10);
    hourlyGust.push(12);
    hourlyRain.push(0);
  }
  const out = runEngine([poisoned], {
    [BASE_SITE.id]: BASE_FORECAST,
    [poisoned.id]: { daily, hourly: { time: hourlyTime, windspeed_10m: hourlyWind, windgusts_10m: hourlyGust, precipitation: hourlyRain } },
  });
  const row = out.ranked.find((r) => r.siteId === "poisoned");
  check("A7 one NaN hour poisons the entire day's windMax", Number.isNaN(row.windowDays[0].windMax), true);
  check(
    "A7 NaN-poisoned day shows NO wind warning at all (NaN >= threshold is always false) -- silently looks hazard-free",
    row.windowDays[0].warnings.some((w) => w.type === "wind"),
    false
  );
  check("A7 that same day's points are nonetheless penalized (low score) by the unrelated scoring path", row.windowDays[0].points < 5, true);
}

// =====================================================================
// A8 -- 2-day candidate-only rough-weather window (reuses
// relocationEngine.roughWindow.test.js's own fixture shape as hand-
// reference) vs a NEW base-also-warned control proving the veto needs the
// candidate to be WORSE than base, not merely warned at all.
// =====================================================================
{
  const candidateOnlyWindowDays = [
    { date: "2026-03-20", points: 8.4, baseSitePoints: 5.5, warnings: [], baseSiteWarnings: [] },
    { date: "2026-03-21", points: 8.1, baseSitePoints: 5.3, warnings: [], baseSiteWarnings: [] },
    { date: "2026-03-22", points: 4.8, baseSitePoints: 4.3, warnings: [{ type: "wind", level: "warn", value: 15 }], baseSiteWarnings: [] },
    { date: "2026-03-23", points: 4.7, baseSitePoints: 4.2, warnings: [{ type: "gust", level: "warn", value: 21 }], baseSiteWarnings: [] },
  ];
  const result = decideCandidate({ windowDays: candidateOnlyWindowDays, deltaVsBase: 1.8, distanceKm: 20 });
  check("A8a candidate-only 2-day window downgrades move to consider (hand-reference reproduction)", result.recommendation, "consider");

  // NEW: base ALSO has an equal 2-day warned window (not aligned to the
  // same dates) -- the veto compares TOTAL warned-day counts, so an
  // equally-bad base must not trigger it (candWindow must be STRICTLY
  // greater than baseWindow).
  const sharedWarningWindowDays = candidateOnlyWindowDays.map((d, i) =>
    i < 2 ? { ...d, baseSiteWarnings: [{ type: "wind", level: "warn", value: 15 }] } : d
  );
  const sharedResult = decideCandidate({ windowDays: sharedWarningWindowDays, deltaVsBase: 1.8, distanceKm: 20 });
  check(
    "A8b base has an EQUAL 2-day warned window (shared bad weather, different dates) -- the veto does not fire, 'move' stands",
    sharedResult.recommendation,
    "move"
  );
}

console.log(`\n=== Section A (real relocationEngine/decideCandidate integration): ${passCount} checks passed ===`);
const aCount = passCount;

// =====================================================================
// Section 3 (approved prompt) -- fixed-score counterfactual: keep the
// REAL A4 windowDays (points/baseSitePoints/baseSiteWarnings UNCHANGED),
// only replace day0's own `warnings` array with a HAND-DERIVED raw-
// threshold hypothetical (wind high + gust high, from the raw 21.9/27.9
// values), then re-run the ORIGINAL exported decideCandidate. This is a
// counterfactual experiment, not current engine output or an integrated
// migration -- no copied/private computeDayWarnings, no shadow engine.
// =====================================================================
{
  const original = A4_WINDOW_DAYS;
  const originalDecision = decideCandidate({ windowDays: original, deltaVsBase: 1.8, distanceKm: 20 });
  check("B1 original (weighted) decision for the sub-severe-night fixture is move", originalDecision.recommendation, "move");

  const counterfactual = original.map((d, i) =>
    i === 0
      ? {
          ...d,
          // HYPOTHETICAL raw-threshold warnings for day0 only -- hand-
          // derived from the actual HAZARDS_V1 config (windHigh=18,
          // gustHigh=24) against the raw 21.9/27.9 values. Non-wind
          // warnings (there are none this day) and baseSiteWarnings are
          // preserved unchanged; points/baseSitePoints untouched.
          warnings: [
            { type: "wind", level: "high", value: 21.9 },
            { type: "gust", level: "high", value: 27.9 },
          ],
        }
      : d
  );
  const counterfactualDecision = decideCandidate({ windowDays: counterfactual, deltaVsBase: 1.8, distanceKm: 20 });
  check(
    "B1 counterfactual (raw-threshold warnings, SAME fixed points) flips the decision to stay via the high-hazard blocker",
    counterfactualDecision.recommendation,
    "stay"
  );
  check("B1 counterfactual blocker mode is 'stay' (candidate-only high-hazard day)", counterfactualDecision.hazardBlockMode, "stay");

  // Same experiment for the A3 severe-night (25/27) case -- confirm the
  // counterfactual produces NO CHANGE, since wind alone already saturates
  // "high" under both bases for that case.
  const severeOriginal = [
    { date: "2026-07-02", points: 7.0, baseSitePoints: 2.0, warnings: [{ type: "wind", level: "high", value: 21.25 }, { type: "gust", level: "warn", value: 22.95 }], baseSiteWarnings: [] },
  ];
  const severeOriginalDecision = decideCandidate({ windowDays: severeOriginal, deltaVsBase: 5, distanceKm: 20 });
  const severeCounterfactual = [
    { ...severeOriginal[0], warnings: [{ type: "wind", level: "high", value: 25 }, { type: "gust", level: "high", value: 27 }] },
  ];
  const severeCounterfactualDecision = decideCandidate({ windowDays: severeCounterfactual, deltaVsBase: 5, distanceKm: 20 });
  check(
    "B2 severe-night (25/27) counterfactual produces the SAME blocker/recommendation as the weighted original -- no effect for this case",
    [severeCounterfactualDecision.recommendation, severeCounterfactualDecision.hazardBlockMode],
    [severeOriginalDecision.recommendation, severeOriginalDecision.hazardBlockMode]
  );
}

console.log(`\n=== Section B (fixed-score counterfactual, hypothetical-input): ${passCount - aCount} checks passed ===`);
const bCount = passCount - aCount;

// =====================================================================
// Section C -- detectHazardWindow (raw-hourly, narrative-only path):
// confirmed separate from decideCandidate's rough-weather-window veto
// (never passed into it), and its own invalid-value behavior.
// =====================================================================
{
  const time = Array.from({ length: 6 }, (_, h) => `2026-07-02T0${h}:00`);
  // Hours 0-2: hazardous (wind>=windWarn 14); hours 3-5: calm.
  const hourly = {
    time,
    windspeed_10m: [16, 16, 16, 2, 2, 2],
    windgusts_10m: [10, 10, 10, 2, 2, 2],
    precipitation: [0, 0, 0, 0, 0, 0],
  };
  const hw = detectHazardWindow({ hourly, startDateISO: "2026-07-02", days: 3, hazards: { windWarn: 14, gustWarn: 20, rainWarn: 12 } });
  check("C1 detectHazardWindow finds the 3-hour raw-hourly hazard streak", hw.hours, 3);
  check("C1 detectHazardWindow classifies a 3-hour streak as 'roughWeather'", hw.type, "roughWeather");

  // Invalid-value behavior: one NaN hourly wind sample.
  const hourlyWithNaN = {
    time,
    windspeed_10m: [16, NaN, 16, 2, 2, 2],
    windgusts_10m: [10, 10, 10, 2, 2, 2],
    precipitation: [0, 0, 0, 0, 0, 0],
  };
  const hwNaN = detectHazardWindow({ hourly: hourlyWithNaN, startDateISO: "2026-07-02", days: 3, hazards: { windWarn: 14, gustWarn: 20, rainWarn: 12 } });
  check(
    "C2 a NaN hourly sample is silently treated as NON-hazardous here (typeof NaN is 'number', but NaN>=threshold is false) -- breaks the streak rather than erroring",
    hwNaN.hours,
    1
  );
}

console.log(`\n=== Section C (detectHazardWindow, raw-hourly narrative-only path): ${passCount - aCount - bCount} checks passed ===`);
console.log(`\n=== TOTAL: ${passCount} checks passed, 0 failed (script would have thrown and exited non-zero on any mismatch) ===`);
