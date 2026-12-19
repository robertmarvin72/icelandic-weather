// src/lib/scoring.js

// ── Season helpers ---------------------------------------------------------

export function getSeasonForDate(date) {
  // Winter = Oct–Apr, Summer = May–Sep
  // If date is missing/invalid => default to summer (keeps old behavior)
  if (!date) return "summer";

  const dt = new Date(date);
  if (Number.isNaN(dt.getTime())) return "summer";

  const m = dt.getMonth() + 1; // 1–12
  return m >= 10 || m <= 4 ? "winter" : "summer";
}

function getSeasonConfig(season) {
  if (season === "winter") {
    return {
      tempWeight: 0.35,
      windWeight: 1.0,
      rainWeight: 1.0,
      baseFloor: 4,
    };
  }
  return {
    tempWeight: 1,
    windWeight: 1,
    rainWeight: 1,
    baseFloor: 0,
  };
}

// ── Scoring model ----------------------------------------------------------

export function basePointsFromTemp(tmax, season = "summer") {
  const t = tmax ?? -999;
  if (season === "winter") {
    if (t > 14) return 10;
    if (t >= 12) return 8;
    if (t >= 8) return 5;
    if (t >= 6) return 2;
    return 0;
  }
  // Summer: more granular — cold but dry days still earn points
  if (t >= 15) return 10;
  if (t >= 12) return 8;
  if (t >= 9) return 6;
  if (t >= 7) return 4;
  if (t >= 5) return 3;
  if (t >= 3) return 2;
  if (t >= 0) return 1;
  return 0;
}

export function windPenaltyPoints(w, season = "summer") {
  const v = w ?? 0;
  if (season === "winter") {
    if (v <= 5) return 0;
    if (v <= 10) return 2;
    if (v <= 15) return 5;
    return 10;
  }
  // Summer: moderate wind is normal in Iceland — less aggressive penalties
  if (v <= 7) return 0;
  if (v <= 10) return 1;
  if (v <= 13) return 3;
  if (v <= 16) return 6;
  return 10;
}

export function rainPenaltyPoints(mm) {
  const r = mm ?? 0;
  if (r < 1) return 0;
  if (r < 4) return 2;
  return 5; // >=4mm
}

// ── Comfort / pleasantness layer ------------------------------------------

export function getColdWindPenalty(tmax, windMax) {
  const t = typeof tmax === 'number' ? tmax : 10;
  const w = typeof windMax === 'number' ? windMax : 0;
  if (t > 8 || w < 5) return 0;
  if (t <= 0) {
    if (w >= 10) return 3;
    if (w >= 7) return 2;
    return 1;
  }
  if (t <= 4) {
    if (w >= 10) return 2;
    if (w >= 8) return 1;
    return 0;
  }
  // t: 5–8
  if (w >= 12) return 1;
  return 0;
}

export function getSkyComfortModifier(weatherCode) {
  if (weatherCode == null) return 0;
  const c = weatherCode;
  if (c === 0 || c === 1) return 1;    // clear / mainly clear
  if (c === 3) return -1;              // overcast
  if (c === 45 || c === 48) return -1; // fog
  return 0;
}

export function getWintryPrecipPenalty(weatherCode, tmax) {
  if (weatherCode == null) return 0;
  const t = typeof tmax === 'number' ? tmax : 10;
  const c = weatherCode;
  const isSnow = (c >= 71 && c <= 77) || c === 85 || c === 86;
  const isFreezingRain = c === 66 || c === 67;
  if (isSnow) return t <= 2 ? 3 : 2;
  if (isFreezingRain) return 2;
  return 0;
}

export function getPleasantnessModifier({ tmax, windMax, weatherCode }) {
  const sky = getSkyComfortModifier(weatherCode);
  const coldWind = getColdWindPenalty(tmax, windMax);
  const wintry = getWintryPrecipPenalty(weatherCode, tmax);
  return sky - coldWind - wintry;
}

// NEW: gust penalty based on “gustiness” = gust - windMax
export function gustPenaltyPoints(gust, windMax, season = "summer") {
  const g = typeof gust === "number" ? gust : null;
  const w = typeof windMax === "number" ? windMax : null;
  if (g == null || w == null) return 0;

  const diff = g - w;
  if (!Number.isFinite(diff) || diff <= 0) return 0;

  // Contract per tests:
  // - diff < 2.9 => 0
  // - diff >= 2.9 => start penalizing
  if (diff < 2.9) return 0;

  // Base penalty (summer scale)
  // 2.9..5.9 => 1
  // 6..9.9  => 2
  // >=10    => 3
  let base;
  if (diff < 6) base = 1;
  else if (diff < 10) base = 2;
  else base = 3;

  // Winter is harsher: weight ~1.6, round, cap at 5
  if (season === "winter") {
    const weighted = Math.round(base * 1.6);
    return Math.min(5, weighted);
  }

  return base;
}

// ── Rain streak (v1) -------------------------------------------------------

export function isWetDay(rainMm, wetThresholdMm = 3) {
  const r = rainMm ?? 0;
  return r >= wetThresholdMm;
}

export function rainStreakPenaltyPoints(streakLen) {
  if (streakLen <= 1) return 0;
  if (streakLen === 2) return 1;
  if (streakLen === 3) return 2;
  if (streakLen === 4) return 3;
  return 4; // 5+ cap
}

/**
 * Scores an array of days using scoreSiteDay(), then applies rain streak penalty.
 * Intended for Route Planner; does not affect existing Top5/Forecast unless used there.
 *
 * @param {Array<{tmax,rain,windMax,windGust,date}>} days
 * @param {{ wetThresholdMm?: number }} opts
 */
export function scoreDaysWithRainStreak(days, opts = {}) {
  const wetThresholdMm = typeof opts.wetThresholdMm === "number" ? opts.wetThresholdMm : 3;

  const scored = (days || []).map((d) => ({
    ...d,
    ...scoreSiteDay(d),
  }));

  let streak = 0;

  return scored.map((row) => {
    const wet = isWetDay(row.rain, wetThresholdMm);
    streak = wet ? streak + 1 : 0;

    const rainStreak = streak;
    const rainStreakPen = rainStreakPenaltyPoints(rainStreak);

    // Ticket #518A — a withheld day (scoreSiteDay already returned null
    // score fields because windUnavailable/gustUnavailable was set) must
    // stay withheld here too. Rain/streak bookkeeping is independent of
    // wind availability and keeps running normally (it can still affect a
    // LATER day's own streak penalty), but this wrapper must never
    // reconstruct a numeric score/class for the withheld day itself from
    // the 0-fallback below.
    if (row?.flags?.scoringUnavailable) {
      return {
        ...row,
        wetDay: wet,
        rainStreak,
        rainStreakPen,
      };
    }

    // ✅ Apply streak penalty to RAW points (not the clamped points)
    const rawBefore =
      typeof row.pointsRaw === "number"
        ? row.pointsRaw
        : typeof row.totalRaw === "number"
          ? row.totalRaw
          : typeof row.points === "number"
            ? row.points
            : 0;

    const rawAfter = rawBefore - rainStreakPen;

    // keep UI-stable clamped score too
    const points = Math.max(0, Math.min(10, rawAfter));
    const finalClass = pointsToClass(points);

    // ✅ Keep scoring contract consistent after streak penalty
    const components = {
      ...(row.components || {}),
      rainStreak: -rainStreakPen,
    };

    return {
      ...row,
      wetDay: wet,
      rainStreak,
      rainStreakPen,

      // legacy/debug
      pointsRaw: rawAfter,
      points,
      finalClass,

      // canonical
      totalRaw: rawAfter,
      total: points,
      components,
    };
  });
}

export function pointsToClass(p) {
  if (p >= 9) return "Best";
  if (p >= 7) return "Good";
  if (p >= 4) return "Ok";
  if (p >= 1) return "Fair";
  return "Bad";
}

function clamp(n, lo, hi) {
  return Math.max(lo, Math.min(hi, n));
}

// Rounds to 1 decimal — matches formatNumber() display precision.
// Used in scoreSiteDay to ensure the engine evaluates exactly what the UI shows.
function round1(v) {
  return typeof v === "number" && Number.isFinite(v) ? Math.round(v * 10) / 10 : v;
}

function normalizeShelter(shelter) {
  if (typeof shelter !== "number" || !Number.isFinite(shelter)) return 0;
  // assume 0..10
  return clamp(shelter / 10, 0, 1);
}

function windSeverity01(windMax, windGust) {
  const w = typeof windMax === "number" && Number.isFinite(windMax) ? windMax : 0;
  const g = typeof windGust === "number" && Number.isFinite(windGust) ? windGust : null;

  // main wind severity: 0 at 4 m/s, 1 at 18 m/s
  const wind01 = clamp((w - 4) / (18 - 4), 0, 1);

  // gustiness severity: bonus severity if gusts spike above mean wind
  const gustiness = g == null ? 0 : Math.max(0, g - w);
  // 0 at 0, 1 at 12 m/s gustiness
  const gust01 = clamp(gustiness / 12, 0, 1);

  // blend: mostly wind, some gustiness
  return clamp(wind01 * 0.75 + gust01 * 0.25, 0, 1);
}

function computeShelterBonus({ shelter, windMax, windGust, season }) {
  const s01 = normalizeShelter(shelter);
  const sev01 = windSeverity01(windMax, windGust);

  // max bonus depends slightly on season (winter harsher -> a bit more value from shelter)
  const maxBonus = season === "winter" ? 3 : 2;

  // small non-linear curve so mid shelter doesn’t overperform
  const shelterCurve = Math.pow(s01, 1.2);

  return Math.round(shelterCurve * sev01 * maxBonus);
}

function getPrecipTimingMultiplier({ rain }) {
  const mm = typeof rain === "number" && Number.isFinite(rain) ? rain : 0;

  // Negligible precipitation -> no penalty
  if (mm < 1) return 0;

  // Otherwise normal/full impact
  return 1;
}

// tmin (unused, like shelter/rainStreak — accepted here because callers pass
// the full day-row shape; not part of the current scoring formula) is kept
// in the destructuring, renamed, to preserve the accepted input shape.
//
// Ticket #518A — windUnavailable/gustUnavailable are explicit, normalizer-
// origin flags (default false, so every existing caller that never sets
// them keeps its exact current behavior, including its own retained
// null-input-as-calm limitation). Guarding on these flags — not on
// windMax/windGust being null — is deliberate: a blanket null-input rule
// would also change unrelated callers (leaderboard/Finder) that legitimately
// pass null today. Either flag true withholds the WHOLE day's score/class,
// not just the wind/gust component, because basePts/shelter/pleasantness
// all assume a completed day.
export function scoreSiteDay({
  tmax,
  rain,
  windMax,
  windGust,
  date,
  shelter,
  tmin: _tmin,
  weatherCode,
  code,
  windUnavailable = false,
  gustUnavailable = false,
}) {
  const season = getSeasonForDate(date);

  if (windUnavailable || gustUnavailable) {
    return {
      totalRaw: null,
      total: null,
      components: null,
      flags: { scoringUnavailable: true },

      basePts: null,
      windPen: null,
      rainPen: null,
      gustPen: null,
      pointsRaw: null,
      points: null,
      finalClass: null,
      season,
      tempWeight: getSeasonConfig(season).tempWeight,
      precipTimingMultiplier: null,
    };
  }

  // Align engine precision with the 1-decimal UI display (formatNumber).
  // Prevents contradictory scores when two sites render identically in the UI.
  const _tmax = round1(tmax);
  const _rain = round1(rain);
  const _windMax = round1(windMax);
  const _windGust = round1(windGust);

  const cfg = getSeasonConfig(season);

  const baseRaw = basePointsFromTemp(_tmax, season);

  // Keep deterministic ints, but allow winter floor for "nice winter conditions"
  const baseScaled = Math.round(baseRaw * cfg.tempWeight);
  const basePts = Math.max(cfg.baseFloor, Math.min(10, Math.max(0, baseScaled)));

  const windPenRaw = windPenaltyPoints(_windMax, season);
  const rainPenBase = rainPenaltyPoints(_rain);
  const gustPenRaw = gustPenaltyPoints(_windGust, _windMax, season);

  const precipTimingMultiplier = getPrecipTimingMultiplier({
    rain: _rain,
  });

  const windPen = Math.round(windPenRaw * cfg.windWeight);
  const rainPen = Math.round(rainPenBase * precipTimingMultiplier * cfg.rainWeight);
  const gustPen = gustPenRaw; // already weighted in function

  // NOTE: shelter + rainStreak are part of the contract but are applied elsewhere for now.
  const shelterBonus = computeShelterBonus({ shelter, windMax: _windMax, windGust: _windGust, season });
  const rainStreakPen = 0;

  const _weatherCode = weatherCode ?? code ?? null;
  const pleasantness = getPleasantnessModifier({ tmax: _tmax, windMax: _windMax, weatherCode: _weatherCode });

  // ✅ RAW points (can go negative). This is what we compare across campsites.
  const pointsRaw = basePts - windPen - rainPen - gustPen - rainStreakPen + shelterBonus + pleasantness;

  // ✅ UI points (stable 0..10)
  const points = Math.max(0, Math.min(10, pointsRaw));
  const finalClass = pointsToClass(points);

  return {
    // canonical
    totalRaw: pointsRaw,
    total: points,
    components: {
      temp: basePts,
      wind: -windPen,
      rain: -rainPen,
      gust: -gustPen,
      rainStreak: -rainStreakPen,
      shelter: shelterBonus,
      pleasantness,
    },
    flags: {},

    // legacy / debug fields (kept so existing UI doesn't break)
    basePts,
    windPen,
    rainPen,
    gustPen,
    pointsRaw,
    points,
    finalClass,
    season,
    tempWeight: cfg.tempWeight,
    precipTimingMultiplier,
  };
}

// Legacy alias (backward compatible). Prefer scoreSiteDay() for new work.
export function scoreDay({ tmax, rain, windMax, windGust, date }) {
  return scoreSiteDay({ tmax, rain, windMax, windGust, date });
}

// ── Units (display only; underlying stays metric) --------------------------

export const TEMP_UNIT_LABEL = { metric: "°C", imperial: "°F" };
export const RAIN_UNIT_LABEL = { metric: "mm", imperial: "in" };
export const WIND_UNIT_LABEL = { metric: "m/s", imperial: "kn" };
export const DIST_UNIT_LABEL = { metric: "km", imperial: "mi" };

export function convertTemp(value, units) {
  if (value == null) return null;
  return units === "imperial" ? (value * 9) / 5 + 32 : value;
}

export function convertRain(value, units) {
  if (value == null) return null;
  return units === "imperial" ? value / 25.4 : value;
}

export function convertWind(value, units) {
  if (value == null) return null;
  return units === "imperial" ? value * 1.94384 : value;
}

export function convertDistanceKm(valueKm, units) {
  if (valueKm == null) return null;
  return units === "imperial" ? valueKm * 0.621371 : valueKm;
}

export function formatNumber(value, digits = 1) {
  if (value == null || Number.isNaN(value)) return "—";
  return Number(value).toFixed(digits);
}
