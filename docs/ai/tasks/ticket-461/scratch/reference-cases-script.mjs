// Ticket #461 — offline synthetic reference cases (read-only audit).
//
// Imports real, UNMODIFIED pure repo modules directly (via the sibling
// extensionless-ESM loader, J9-pattern reused from #437/#444). No fetch,
// no React/JSX, no hook, no component, no network, no .env/key access.
// All inputs below are synthetic/hand-chosen fixtures, not live data —
// every case is labelled SYNTHETIC in the printed output.
//
// Run with:
//   node --import ./docs/ai/tasks/ticket-461/scratch/esm-ext-loader.mjs ./docs/ai/tasks/ticket-461/scratch/reference-cases-script.mjs

import { normalizeDailyToScoreInput } from "../../../../../src/lib/forecastNormalize";
import { windPenaltyPoints, convertWind, WIND_UNIT_LABEL } from "../../../../../src/lib/scoring";
import { HAZARDS_V1 } from "../../../../../src/config/hazards";
import { evaluateWeatherVoice } from "../../../../../src/lib/weatherVoiceEngine";
import { calcMetrics, classifyMetrics } from "../../../../../src/lib/comparisonUtils";

function section(title) {
  console.log("\n=== " + title + " (SYNTHETIC) ===");
}

function hoursArray(fillValue, overrides = {}) {
  const arr = new Array(24).fill(fillValue);
  for (const [h, v] of Object.entries(overrides)) arr[Number(h)] = v;
  return arr;
}

function buildHourlyTimes(dateStr) {
  return Array.from({ length: 24 }, (_, h) => `${dateStr}T${String(h).padStart(2, "0")}:00`);
}

// Mirrors ForecastTable.jsx's computeWarningsFromRow for wind/gust ONLY,
// by hand -- NOT imported from the JSX file (per the approved prompt's
// explicit instruction). Kept in lockstep with src/config/hazards.js's
// HAZARDS_V1 constants (imported above, not re-typed).
function classifyWindHazard(wind, gust) {
  let windLevel = null;
  if (wind != null) {
    if (wind >= HAZARDS_V1.windHigh) windLevel = "high";
    else if (wind >= HAZARDS_V1.windWarn) windLevel = "warn";
  }
  let gustLevel = null;
  if (gust != null) {
    if (gust >= HAZARDS_V1.gustHigh) gustLevel = "high";
    else if (gust >= HAZARDS_V1.gustWarn) gustLevel = "warn";
  }
  return { windLevel, gustLevel };
}

// ---------------------------------------------------------------------
section("RC-01: isolated 18 m/s event at 03:00 vs 12:00 (sub-severe gust)");
// ---------------------------------------------------------------------
{
  const date = "2026-07-10";
  for (const hour of [3, 12]) {
    const winds = hoursArray(0, { [hour]: 18 });
    const gusts = hoursArray(0, { [hour]: 10 }); // sub-severe: <28, and wind<22, so no severity floor
    const rains = hoursArray(0);
    const daily = {
      time: [date],
      temperature_2m_max: [10],
      temperature_2m_min: [5],
      precipitation_sum: [0],
      windspeed_10m_max: [18], // provider's own raw daily maximum -- same value either time of day
      windgusts_10m_max: [10],
      winddirection_10m_dominant: [180],
      weathercode: [1],
    };
    const hourly = { time: buildHourlyTimes(date), windspeed_10m: winds, windgusts_10m: gusts, precipitation: rains };
    const [row] = normalizeDailyToScoreInput(daily, hourly);
    const rawDailyMax = daily.windspeed_10m_max[0];
    console.log(
      `  hour=${hour}: weighted windMax (scoring input, unchanged) = ${row.windMax}` +
        ` | raw provider daily max (proposed display) = ${rawDailyMax}` +
        ` | windPenaltyPoints(weighted) = ${windPenaltyPoints(row.windMax, "summer")}` +
        ` | windPenaltyPoints(raw) = ${windPenaltyPoints(rawDailyMax, "summer")}`
    );
  }
  console.log("  Expected (hand): 03:00 weighted 18*0.45=8.1; 12:00 weighted 18*1.0=18; raw daily max 18 both times.");
}

// ---------------------------------------------------------------------
section("RC-02: severe night example (accepted review guidance) -- 25 m/s @03:00, gust 27");
// ---------------------------------------------------------------------
{
  const date = "2026-01-15";
  const windH = 25;
  const gustH = 27; // explicitly < 28 (gustHigh severity-floor trigger is rawGust>=28, not reached by gust alone)
  const winds = hoursArray(0, { 3: windH });
  const gusts = hoursArray(0, { 3: gustH });
  const rains = hoursArray(0);
  const daily = {
    time: [date],
    temperature_2m_max: [-2],
    temperature_2m_min: [-6],
    precipitation_sum: [0],
    windspeed_10m_max: [windH],
    windgusts_10m_max: [gustH],
    winddirection_10m_dominant: [0],
    weathercode: [3],
  };
  const hourly = { time: buildHourlyTimes(date), windspeed_10m: winds, windgusts_10m: gusts, precipitation: rains };
  const [row] = normalizeDailyToScoreInput(daily, hourly);

  const hazardWeighted = classifyWindHazard(row.windMax, row.windGust);
  const hazardRaw = classifyWindHazard(windH, gustH);
  const voiceWeighted = evaluateWeatherVoice({ tmax: -2, windMax: row.windMax, rain: 0, code: 3 });
  const voiceRaw = evaluateWeatherVoice({ tmax: -2, windMax: windH, rain: 0, code: 3 });

  console.log(`  raw wind=${windH} raw gust=${gustH} (night, 03:00)`);
  console.log(`  severity floor triggered: rawWind>=22 OR rawGust>=28 -> ${windH >= 22 || gustH >= 28} (wind alone already crosses 22)`);
  console.log(`  weighted windMax=${row.windMax} weighted windGust=${row.windGust}`);
  console.log(`  HAZARDS_V1 on WEIGHTED: wind=${hazardWeighted.windLevel} gust=${hazardWeighted.gustLevel}`);
  console.log(`  HAZARDS_V1 on RAW:      wind=${hazardRaw.windLevel} gust=${hazardRaw.gustLevel}`);
  console.log(`  weatherVoice on WEIGHTED windMax: ${voiceWeighted.condition}/${voiceWeighted.mood}/severity ${voiceWeighted.severity}`);
  console.log(`  weatherVoice on RAW windMax:      ${voiceRaw.condition}/${voiceRaw.mood}/severity ${voiceRaw.severity}`);
  console.log(
    "  Result: wind itself reaches 'high' both ways (21.25 and 25 both >= windHigh 18) and voice reaches " +
      "extreme_wind/wrecked both ways (both > 15) -- unlike the milder #437 F-02 18 m/s case, this severe " +
      "case does NOT flip tone/level. But GUST diverges: raw 27 >= gustHigh 24 -> 'high', while weighted " +
      "22.95 < 24 -> only 'warn' -- a real tier change from time-of-day weighting alone, on the gust axis."
  );
}

// ---------------------------------------------------------------------
section("RC-03: daily-only fallback (no hourly data at all)");
// ---------------------------------------------------------------------
{
  const date = "2026-03-01";
  const daily = {
    time: [date],
    temperature_2m_max: [4],
    temperature_2m_min: [-1],
    precipitation_sum: [2],
    windspeed_10m_max: [22],
    windgusts_10m_max: [30],
    winddirection_10m_dominant: [90],
    weathercode: [61],
  };
  const [row] = normalizeDailyToScoreInput(daily, null); // hourly entirely absent
  console.log(`  hourly=null -> row.windMax=${row.windMax} row.windGust=${row.windGust}`);
  console.log("  Expected: falls straight to raw daily max/gust (22/30) -- no time-of-day weighting applied at all.");
  console.log(`  Match: windMax===dailyMax -> ${row.windMax === 22}, windGust===dailyGust -> ${row.windGust === 30}`);
}

// ---------------------------------------------------------------------
section("RC-04: partial-day gap -- null/NaN/boolean/string hourly values within an otherwise-present day");
// ---------------------------------------------------------------------
{
  const date = "2026-05-05";
  const daily = {
    time: [date],
    temperature_2m_max: [12],
    temperature_2m_min: [6],
    precipitation_sum: [0],
    windspeed_10m_max: [15], // raw daily max, for contrast
    windgusts_10m_max: [20],
    winddirection_10m_dominant: [200],
    weathercode: [0],
  };

  // Case A: a null hourly wind entry mid-series (missing reading) -> F-05's `?? 0` coercion
  {
    const winds = hoursArray(10, { 5: null });
    const gusts = hoursArray(12);
    const hourly = { time: buildHourlyTimes(date), windspeed_10m: winds, windgusts_10m: gusts, precipitation: hoursArray(0) };
    const [row] = normalizeDailyToScoreInput(daily, hourly);
    console.log(`  Case A (null at hour 5, 10 m/s elsewhere): row.windMax=${row.windMax}`);
    console.log("    Expected: null is coerced to 0 for THAT hour only, but the day's max is still driven by the other 10 m/s hours, so the gap is invisible in windMax.");
  }

  // Case B: a NaN hourly wind entry mid-series -- NOT coerced by `?? 0` (?? only replaces null/undefined)
  {
    const winds = hoursArray(10, { 5: NaN });
    const gusts = hoursArray(12);
    const hourly = { time: buildHourlyTimes(date), windspeed_10m: winds, windgusts_10m: gusts, precipitation: hoursArray(0) };
    const [row] = normalizeDailyToScoreInput(daily, hourly);
    console.log(`  Case B (NaN at hour 5, 10 m/s elsewhere): row.windMax=${row.windMax} (Number.isNaN=${Number.isNaN(row.windMax)})`);
    console.log("    Finding (F-05-adjacent, not previously demonstrated): a single NaN hourly value poisons the WHOLE day's windMax to NaN via Math.max(prev, NaN) -- unlike null/undefined, which are coerced to 0. Record only; no fix proposed here.");
  }

  // Case C: all-null hours (every hourly wind value missing for the day)
  {
    const winds = hoursArray(null);
    const gusts = hoursArray(null);
    const hourly = { time: buildHourlyTimes(date), windspeed_10m: winds, windgusts_10m: gusts, precipitation: hoursArray(0) };
    const [row] = normalizeDailyToScoreInput(daily, hourly);
    console.log(`  Case C (all-null hourly wind, hourly.time still present): row.windMax=${row.windMax}`);
    console.log("    Expected: every hour coerces null->0, so windMax=0 -- indistinguishable from a genuinely calm day. This is the hourly-present analogue of F-05's zero-default pattern (not a daily-fallback case, since hourly.time IS present and found=true).");
  }
}

// ---------------------------------------------------------------------
section("RC-05: true zero (genuinely calm day)");
// ---------------------------------------------------------------------
{
  const date = "2026-07-20";
  const daily = {
    time: [date],
    temperature_2m_max: [14],
    temperature_2m_min: [9],
    precipitation_sum: [0],
    windspeed_10m_max: [0],
    windgusts_10m_max: [0],
    winddirection_10m_dominant: [0],
    weathercode: [0],
  };
  const hourly = { time: buildHourlyTimes(date), windspeed_10m: hoursArray(0), windgusts_10m: hoursArray(0), precipitation: hoursArray(0) };
  const [row] = normalizeDailyToScoreInput(daily, hourly);
  console.log(`  genuinely calm day: row.windMax=${row.windMax} row.windGust=${row.windGust} -- real 0 is valid, not missing.`);
}

// ---------------------------------------------------------------------
section("RC-06: absent daily field (windspeed_10m_max key missing entirely, no hourly)");
// ---------------------------------------------------------------------
{
  const date = "2026-09-09";
  const daily = {
    time: [date],
    temperature_2m_max: [11],
    temperature_2m_min: [6],
    precipitation_sum: [1],
    // windspeed_10m_max / windgusts_10m_max deliberately absent
    winddirection_10m_dominant: [45],
    weathercode: [2],
  };
  const [row] = normalizeDailyToScoreInput(daily, null);
  console.log(`  field absent, no hourly fallback available: row.windMax=${row.windMax} row.windGust=${row.windGust}`);
  console.log(`  Expected: null (missing), never 0 -- confirmed: windMax===null -> ${row.windMax === null}`);
}

// ---------------------------------------------------------------------
section("RC-07: metric/imperial display formatting (existing convertWind/WIND_UNIT_LABEL, unchanged)");
// ---------------------------------------------------------------------
{
  for (const raw of [18, 0, null]) {
    const metric = convertWind(raw, "metric");
    const imperial = convertWind(raw, "imperial");
    console.log(
      `  raw=${raw}: metric=${metric}${metric != null ? " " + WIND_UNIT_LABEL.metric : ""}` +
        ` | imperial=${imperial}${imperial != null ? " " + WIND_UNIT_LABEL.imperial : ""}`
    );
  }
  console.log('  Note: WIND_UNIT_LABEL.imperial is "kn" (knots), NOT mph -- existing, unchanged behavior; the proposed raw-daily-max display field reuses this exact pair, no new unit/conversion introduced.');
}

// ---------------------------------------------------------------------
section("RC-08: homepage canonical decision surface (comparisonUtils) -- unaffected by the proposed slice");
// ---------------------------------------------------------------------
{
  // 3 days, current site slightly windier than nearby by exactly the 1.5 m/s threshold
  const current = calcMetrics([{ windMax: 10, rain: 0, tmax: 10 }, { windMax: 10, rain: 0, tmax: 10 }, { windMax: 10, rain: 0, tmax: 10 }]);
  const nearby = calcMetrics([{ windMax: 8.5, rain: 0, tmax: 10 }, { windMax: 8.5, rain: 0, tmax: 10 }, { windMax: 8.5, rain: 0, tmax: 10 }]);
  const result = classifyMetrics(current, nearby);
  console.log(`  current.avgWind=${current.avgWind} nearby.avgWind=${nearby.avgWind} diff=${current.avgWind - nearby.avgWind}`);
  console.log(`  classifyMetrics -> strength=${result.strength} primaryKey=${result.primaryKey}`);
  console.log("  Unaffected by this proposal: this surface's avgWind input stays the weighted scoring windMax, exactly as today -- the proposed slice adds a presentation-only field elsewhere, it does not touch calcMetrics/classifyMetrics.");
}

console.log("\nAll reference cases executed. See reference-cases.md for the written-up findings.");
