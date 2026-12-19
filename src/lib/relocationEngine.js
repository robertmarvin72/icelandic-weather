// src/lib/relocationEngine.js
import { distanceKm } from "../utils/distance";
import { normalizeDailyToScoreInput } from "../lib/forecastNormalize";
import { scoreDaysWithRainStreak } from "../lib/scoring";
import { getHazardsConfig } from "../config/hazards";
import { detectHazardWindow } from "../lib/hazardWindow";

/**
 * Relocation engine core (UI-independent).
 */

function toFiniteNumber(v) {
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  if (typeof v === "string" && v.trim() !== "") {
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

function clamp0to10(v) {
  const n = toFiniteNumber(v);
  if (n == null) return 0;
  return Math.max(0, Math.min(10, n));
}

function pickSiteShelter(site) {
  // Priority order of known fields
  const candidates = [site?.shelter, site?.shelterScore, site?.shelter_rating];
  for (const c of candidates) {
    const n = toFiniteNumber(c);
    if (n != null) return clamp0to10(n);
  }
  return 0;
}

function normalizeConfig(cfg = {}) {
  return {
    // scoring window
    wetThresholdMm: typeof cfg.wetThresholdMm === "number" ? cfg.wetThresholdMm : 3,

    // aggregation
    weightDecay: typeof cfg.weightDecay === "number" ? cfg.weightDecay : 0.85, // day0=1, day1=0.85, ...
    useWorstDayGuardrail:
      typeof cfg.useWorstDayGuardrail === "boolean" ? cfg.useWorstDayGuardrail : true,
    worstDayMin: typeof cfg.worstDayMin === "number" ? cfg.worstDayMin : 2, // if worst day < 2, clamp total down

    // decision (legacy; your UI decision tool may override)
    minDeltaToMove: typeof cfg.minDeltaToMove === "number" ? cfg.minDeltaToMove : 2,
    minDeltaToConsider: typeof cfg.minDeltaToConsider === "number" ? cfg.minDeltaToConsider : 1,

    // reasons
    reasonMinDelta: typeof cfg.reasonMinDelta === "number" ? cfg.reasonMinDelta : 1,
    maxReasons: Number.isInteger(cfg.maxReasons) ? cfg.maxReasons : 4,

    hazards: getHazardsConfig(cfg?.hazards),
  };
}

function dayWeights(n, decay) {
  const w = [];
  for (let i = 0; i < n; i++) w.push(Math.pow(decay, i));
  return w;
}

function sliceWindow(scoredDays, startDateISO, days) {
  const idx = scoredDays.findIndex((d) => String(d?.date ?? "").slice(0, 10) === startDateISO);
  if (idx < 0) return null;
  const slice = scoredDays.slice(idx, idx + days);
  if (!slice.length) return null;
  return slice;
}

// Ticket #517 (raw-cautions) — data boundary. Validates ONE raw provider
// daily value: typeof number, finite, >= 0. A genuine 0 is valid;
// null/undefined/string/boolean/NaN/Infinity/negative are not.
function isValidRawCautionValue(v) {
  return typeof v === "number" && Number.isFinite(v) && v >= 0;
}

// Builds a Map(dateKey -> {windMaxRaw, windGustRaw}) from the RAW
// `daily.windspeed_10m_max`/`daily.windgusts_10m_max` fields, keyed by the
// exact `daily.time` date — entirely independent of
// normalizeDailyToScoreInput's own weighted windMax/windGust (scoring
// input, untouched). A date that appears more than once in `daily.time` is
// ambiguous and is excluded from the map entirely (unavailable), never
// positionally substituted or resolved by first/last occurrence. Never
// derives a day's maximum from partial hourly data and never falls back to
// the weighted value.
function buildRawCautionByDate(daily) {
  const times = Array.isArray(daily?.time) ? daily.time : [];
  const winds = Array.isArray(daily?.windspeed_10m_max) ? daily.windspeed_10m_max : [];
  const gusts = Array.isArray(daily?.windgusts_10m_max) ? daily.windgusts_10m_max : [];

  const seenCount = new Map();
  const firstValue = new Map();

  for (let i = 0; i < times.length; i++) {
    const dateKey = String(times[i] ?? "").slice(0, 10);
    if (!dateKey) continue;
    seenCount.set(dateKey, (seenCount.get(dateKey) || 0) + 1);
    if (!firstValue.has(dateKey)) {
      firstValue.set(dateKey, {
        windMaxRaw: isValidRawCautionValue(winds[i]) ? winds[i] : null,
        windGustRaw: isValidRawCautionValue(gusts[i]) ? gusts[i] : null,
      });
    }
  }

  const map = new Map();
  for (const [dateKey, count] of seenCount) {
    if (count > 1) continue; // ambiguous duplicate date -> unavailable
    map.set(dateKey, firstValue.get(dateKey));
  }
  return map;
}

// Window-level raw wind/gust-caution completeness: requires BOTH axes
// valid for EVERY one of the `requiredDays` requested days — not merely
// the (possibly shorter) rows `sliceWindow` happened to return. This is
// caution-data AVAILABILITY, never a weather-severity or confidence score.
function isWindowCautionComplete(windowDays, requiredDays) {
  if (!Array.isArray(windowDays) || windowDays.length !== requiredDays) return false;
  return windowDays.every(
    (d) => isValidRawCautionValue(d?.windMaxRaw) && isValidRawCautionValue(d?.windGustRaw)
  );
}

function weightedAvg(values, weights) {
  let num = 0;
  let den = 0;
  for (let i = 0; i < values.length; i++) {
    const v = typeof values[i] === "number" && Number.isFinite(values[i]) ? values[i] : 0;
    const w = typeof weights[i] === "number" && Number.isFinite(weights[i]) ? weights[i] : 0;
    num += v * w;
    den += w;
  }
  return den > 0 ? num / den : 0;
}

function aggregateSiteWindow(windowDays, weights, cfg) {
  // ✅ clamped (UI-friendly)
  const pointsArr = windowDays.map((d) => (typeof d.points === "number" ? d.points : 0));
  const totalRawClamped = weightedAvg(pointsArr, weights);
  const worstDay = pointsArr.length ? Math.min(...pointsArr) : 0;

  const total =
    cfg.useWorstDayGuardrail && worstDay < cfg.worstDayMin
      ? Math.min(totalRawClamped, worstDay)
      : totalRawClamped;

  // ✅ raw (comparison-friendly) – can go negative
  const pointsRawArr = windowDays.map((d) =>
    typeof d.pointsRaw === "number" && Number.isFinite(d.pointsRaw) ? d.pointsRaw : 0
  );
  const totalRaw = weightedAvg(pointsRawArr, weights);

  // Aggregate components too (for reasons)
  const compKeys = ["temp", "wind", "rain", "gust", "rainStreak", "shelter"];
  const components = {};
  for (const k of compKeys) {
    const vals = windowDays.map((d) => {
      const v = d?.components?.[k];
      return typeof v === "number" && Number.isFinite(v) ? v : 0;
    });
    components[k] = weightedAvg(vals, weights);
  }

  return { total, totalRaw, worstDay, components };
}

function reasonText(type, days) {
  const n = Math.max(1, Number(days) || 1);
  const span = n === 1 ? "tomorrow" : `next ${n} days`;
  switch (type) {
    case "wind":
      return `Significantly less wind ${span}`;
    case "gust":
      return `Fewer gust spikes ${span}`;
    case "rain":
      return `Drier ${span}`;
    case "temp":
      return `Warmer ${span}`;
    case "rainStreak":
      return `Less “wet streak” risk ${span}`;
    case "shelter":
      return `Better shelter in wind ${span}`;
    default:
      return `Better conditions ${span}`;
  }
}

function buildReasons(deltaComponents, cfg, days) {
  const items = [];

  const candidates = [
    { type: "wind", delta: deltaComponents.wind },
    { type: "gust", delta: deltaComponents.gust },
    { type: "rain", delta: deltaComponents.rain },
    { type: "rainStreak", delta: deltaComponents.rainStreak },
    { type: "shelter", delta: deltaComponents.shelter },
    { type: "temp", delta: deltaComponents.temp },
  ];

  for (const c of candidates) {
    if (typeof c.delta !== "number" || !Number.isFinite(c.delta)) continue;
    if (c.delta >= cfg.reasonMinDelta) {
      items.push({
        type: c.type,
        delta: Math.round(c.delta * 10) / 10,
        text: reasonText(c.type, days),
      });
    }
  }

  items.sort((a, b) => b.delta - a.delta);
  return items.slice(0, cfg.maxReasons);
}

function computeDayWarnings(d, cfg) {
  const hz = cfg?.hazards || {};
  const out = [];

  // Ticket #517 (raw-cautions) — wind/gust axes now read the validated
  // RAW provider daily maxima (windMaxRaw/windGustRaw, attached AFTER
  // scoring by buildRawCautionByDate below), never the legacy weighted
  // windMax/windGust scoring input. rain/temp axes are unchanged. A strict
  // finite check (not just typeof) means an invalid/NaN raw value can
  // never silently pass as a number here — windMaxRaw/windGustRaw are
  // already null-or-finite by construction, but this stays defensive.
  const wind = typeof d?.windMaxRaw === "number" && Number.isFinite(d.windMaxRaw) ? d.windMaxRaw : null;
  const gust = typeof d?.windGustRaw === "number" && Number.isFinite(d.windGustRaw) ? d.windGustRaw : null;
  const rain = typeof d?.rain === "number" ? d.rain : null;

  // NOTE: relocationEngine day objects currently have tmax, but not tmin.
  // Cold warnings should be based on tmin (night temps). Until we have tmin
  // in the engine pipeline, we intentionally SKIP tempLow warnings here to avoid inconsistency.
  const tmax = typeof d?.tmax === "number" ? d.tmax : null;

  function push(type, level, value) {
    out.push({ type, level, value });
  }

  if (wind != null) {
    if (wind >= (hz.windHigh ?? 18)) push("wind", "high", wind);
    else if (wind >= (hz.windWarn ?? 14)) push("wind", "warn", wind);
  }

  if (gust != null) {
    if (gust >= (hz.gustHigh ?? 24)) push("gust", "high", gust);
    else if (gust >= (hz.gustWarn ?? 20)) push("gust", "warn", gust);
  }

  if (rain != null) {
    if (rain >= (hz.rainHigh ?? 20)) push("rain", "high", rain);
    else if (rain >= (hz.rainWarn ?? 12)) push("rain", "warn", rain);
  }

  // Heat warnings (tmax is appropriate for heat risk)
  if (tmax != null) {
    if (tmax >= (hz.tempHighHigh ?? 28)) push("tempHigh", "high", tmax);
    else if (tmax >= (hz.tempHighWarn ?? 24)) push("tempHigh", "warn", tmax);
  }

  return out;
}

function pickExplainDay(d, cfg) {
  return {
    date: String(d?.date ?? "").slice(0, 10),

    // candidate scores
    points: d?.points ?? null,
    pointsRaw: d?.pointsRaw ?? d?.totalRaw ?? null,
    finalClass: d?.finalClass ?? null,

    // NOTE: basePts is temp-derived base, not "base site"
    basePts: d?.basePts ?? null,

    windPen: d?.windPen ?? null,
    rainPen: d?.rainPen ?? null,
    gustPen: d?.gustPen ?? null,

    rainStreak: d?.rainStreak ?? 0,
    rainStreakPen: d?.rainStreakPen ?? 0,

    tmax: d?.tmax ?? null,
    rain: d?.rain ?? null,
    // Legacy weighted scoring input — UNCHANGED, still what scored points above.
    windMax: d?.windMax ?? null,
    windGust: d?.windGust ?? null,
    // Ticket #517 (raw-cautions) — the SEPARATE, validated raw provider
    // daily maxima the new warnings below are actually computed from.
    // null means unavailable for this exact date, never a silent fallback
    // to windMax/windGust above.
    windMaxRaw: typeof d?.windMaxRaw === "number" ? d.windMaxRaw : null,
    windGustRaw: typeof d?.windGustRaw === "number" ? d.windGustRaw : null,

    season: d?.season ?? null,

    shelter: d?.shelter ?? null,
    shelterBonus: d?.components?.shelter ?? null,

    // injected later (for true base-site comparison)
    baseSitePoints: d?.baseSitePoints ?? null,
    baseSitePointsRaw: d?.baseSitePointsRaw ?? null,
    // ✅ NEW: base-site warnings for this date (so RouteCompareTable can show base chips)
    baseSiteWarnings: Array.isArray(d?.baseSiteWarnings) ? d.baseSiteWarnings : null,
    warnings: computeDayWarnings(d, cfg),
  };
}

function requiredDeltaForDistance(distanceKm) {
  if (!Number.isFinite(distanceKm) || distanceKm <= 0) return 0.5;
  if (distanceKm <= 25) return 0.5;
  if (distanceKm <= 75) return 1.5;
  if (distanceKm <= 150) return 3;
  return 5;
}

function getExplainDayDelta(d) {
  const basePts =
    typeof d?.baseSitePoints === "number"
      ? d.baseSitePoints
      : typeof d?.baseSitePointsRaw === "number"
        ? d.baseSitePointsRaw
        : 0;

  const candPts =
    typeof d?.points === "number" ? d.points : typeof d?.pointsRaw === "number" ? d.pointsRaw : 0;

  const baseRaw =
    typeof d?.baseSitePointsRaw === "number"
      ? d.baseSitePointsRaw
      : typeof d?.baseSitePoints === "number"
        ? d.baseSitePoints
        : 0;

  const candRaw =
    typeof d?.pointsRaw === "number" ? d.pointsRaw : typeof d?.points === "number" ? d.points : 0;

  const deltaPts = candPts - basePts;
  const deltaRaw = candRaw - baseRaw;

  const scoresEqual = Math.abs(candPts - basePts) < 0.0001;

  const useRaw = scoresEqual || (candPts === basePts && (candPts <= 0.0001 || candPts >= 9.9999));

  return useRaw ? deltaRaw : deltaPts;
}

function getDayCounts(windowDays, threshold = 0.75) {
  const days = Array.isArray(windowDays) ? windowDays : [];

  let betterDays = 0;
  let sameDays = 0;
  let worseDays = 0;

  for (const d of days) {
    const delta = getExplainDayDelta(d);
    if (delta > threshold) betterDays += 1;
    else if (delta < -threshold) worseDays += 1;
    else sameDays += 1;
  }

  return {
    betterDays,
    sameDays,
    worseDays,
    totalDays: days.length,
  };
}

function warningSeverityRank(warnings = []) {
  if (!Array.isArray(warnings) || warnings.length === 0) return 0;
  if (warnings.some((w) => w?.level === "high")) return 2;
  if (warnings.some((w) => w?.level === "warn")) return 1;
  return 0;
}

function hasHazardImprovement(windowDays) {
  const days = Array.isArray(windowDays) ? windowDays : [];
  return days.some((d) => {
    const baseRank = warningSeverityRank(d?.baseSiteWarnings);
    const candRank = warningSeverityRank(d?.warnings);
    return candRank < baseRank;
  });
}

function getRoughWeatherWindow(windowDays) {
  const days = Array.isArray(windowDays) ? windowDays : [];

  let bestStart = null;
  let bestEnd = null;
  let bestCount = 0;
  let bestMaxRank = 0;

  let currentStart = null;
  let currentEnd = null;
  let currentCount = 0;
  let currentMaxRank = 0;

  for (const d of days) {
    const rank = warningSeverityRank(d?.warnings);
    const isHazardDay = rank >= 1;

    if (isHazardDay) {
      if (!currentStart) currentStart = d?.date ?? null;
      currentEnd = d?.date ?? null;
      currentCount += 1;
      currentMaxRank = Math.max(currentMaxRank, rank);
    } else if (currentCount > 0) {
      if (
        currentCount > bestCount ||
        (currentCount === bestCount && currentMaxRank > bestMaxRank)
      ) {
        bestStart = currentStart;
        bestEnd = currentEnd;
        bestCount = currentCount;
        bestMaxRank = currentMaxRank;
      }

      currentStart = null;
      currentEnd = null;
      currentCount = 0;
      currentMaxRank = 0;
    }
  }

  if (
    currentCount > 0 &&
    (currentCount > bestCount || (currentCount === bestCount && currentMaxRank > bestMaxRank))
  ) {
    bestStart = currentStart;
    bestEnd = currentEnd;
    bestCount = currentCount;
    bestMaxRank = currentMaxRank;
  }

  const hasWindow = bestCount > 0;

  return {
    hasWindow,
    startDate: hasWindow ? bestStart : null,
    endDate: hasWindow ? bestEnd : null,
    dayCount: hasWindow ? bestCount : 0,
    maxSeverity: bestMaxRank >= 2 ? "high" : bestMaxRank >= 1 ? "warn" : "none",
  };
}

export function getCandidateHazardBlocker(windowDays, badDayScoreThreshold = 4.5) {
  const days = Array.isArray(windowDays) ? windowDays : [];

  let candidateHasHighHazardDay = false;
  let baseHasSameOrWorseHazardSameDay = false;
  let candidateOnlyHighHazardDay = false;

  let candidateHasBadScoreDay = false;
  let baseHasSameOrWorseBadScoreSameDay = false;
  let candidateOnlyBadScoreDay = false;

  for (const d of days) {
    const candRank = warningSeverityRank(d?.warnings);
    const baseRank = warningSeverityRank(d?.baseSiteWarnings);

    const candScore =
      typeof d?.points === "number"
        ? d.points
        : typeof d?.pointsRaw === "number"
          ? d.pointsRaw
          : null;

    const baseScore =
      typeof d?.baseSitePoints === "number"
        ? d.baseSitePoints
        : typeof d?.baseSitePointsRaw === "number"
          ? d.baseSitePointsRaw
          : null;

    // Existing: HIGH hazard blocker
    if (candRank >= 2) {
      candidateHasHighHazardDay = true;

      if (baseRank >= candRank) {
        baseHasSameOrWorseHazardSameDay = true;
      } else {
        candidateOnlyHighHazardDay = true;
      }
    }

    // New: bad-score veto fallback
    const candidateBadScore =
      typeof candScore === "number" &&
      Number.isFinite(candScore) &&
      candScore <= badDayScoreThreshold;

    const baseSameOrWorseBadScore =
      typeof baseScore === "number" &&
      Number.isFinite(baseScore) &&
      baseScore <= badDayScoreThreshold &&
      baseScore <= candScore;

    if (candidateBadScore) {
      candidateHasBadScoreDay = true;

      if (baseSameOrWorseBadScore) {
        baseHasSameOrWorseBadScoreSameDay = true;
      } else {
        candidateOnlyBadScoreDay = true;
      }
    }
  }

  let triggered = false;
  let blockerMode = null;
  let reasonKey = null;

  if (candidateOnlyHighHazardDay) {
    triggered = true;
    blockerMode = "stay";
    reasonKey = "routeHazardBlockerStay";
  } else if (candidateHasHighHazardDay) {
    triggered = true;
    blockerMode = "consider";
    reasonKey = "routeHazardBlockerConsider";
  } else if (candidateOnlyBadScoreDay) {
    triggered = true;
    blockerMode = "consider";
    reasonKey = "routeHazardBlockerConsider";
  }

  return {
    triggered,
    blockerMode,
    reasonKey,

    candidateHasHighHazardDay,
    baseHasSameOrWorseHazardSameDay,
    candidateOnlyHighHazardDay,

    candidateHasBadScoreDay,
    baseHasSameOrWorseBadScoreSameDay,
    candidateOnlyBadScoreDay,
  };
}

// Ticket #517 (raw-cautions) — `windCautionIncomplete` defaults to `false`
// for direct/legacy calls (old hand fixtures that never set it are treated
// as complete, preserving their existing expected branches); the real
// engine (relocationEngine above) ALWAYS computes and passes an explicit
// true/false value, never omits it.
export function decideCandidate({ windowDays, deltaVsBase, distanceKm, windCautionIncomplete = false }) {
  const counts = getDayCounts(windowDays, 0.75);
  const requiredDelta = requiredDeltaForDistance(distanceKm);
  // Unknown/incomplete caution data must never manufacture an "improvement"
  // by comparing a known warning against an incomplete base/candidate
  // window — forced false here rather than trusting whatever
  // hasHazardImprovement would otherwise compute from a partial warning set.
  const hazardImproved = windCautionIncomplete ? false : hasHazardImprovement(windowDays);
  const hazardBlocker = getCandidateHazardBlocker(windowDays, 4.5);
  const roughWeatherWindow = getRoughWeatherWindow(windowDays);

  const allDaysSame = counts.betterDays === 0 && counts.worseDays === 0;
  const hasPositiveDelta = typeof deltaVsBase === "number" && deltaVsBase > 0;

  let recommendation = "stay";
  let aggregateType = "same";
  let aggregateKey = "routeDaySame";

  if (counts.worseDays > counts.betterDays) {
    recommendation = "stay";
    aggregateType = "same";
    aggregateKey = "routeDaySame";
  } else if (allDaysSame) {
    recommendation = "stay";
    aggregateType = hasPositiveDelta ? "slight" : "same";
    aggregateKey = hasPositiveDelta ? "routeAggregateSlight" : "routeDaySame";
  } else if (hazardImproved) {
    if (counts.betterDays >= 2 && hasPositiveDelta) {
      recommendation = "move";
      aggregateType = "better";
      aggregateKey = "routeAggregateBetter";
    } else {
      recommendation = "consider";
      aggregateType = "slight";
      aggregateKey = "routeAggregateSlight";
    }
  } else if (!hasPositiveDelta || deltaVsBase < requiredDelta) {
    recommendation = "stay";
    aggregateType = hasPositiveDelta ? "slight" : "same";
    aggregateKey = hasPositiveDelta ? "routeAggregateSlight" : "routeDaySame";
  } else if (counts.betterDays >= 2 && counts.betterDays > counts.worseDays) {
    recommendation = "move";
    aggregateType = "better";
    aggregateKey = "routeAggregateBetter";
  } else if (counts.betterDays > counts.worseDays) {
    recommendation = "consider";
    aggregateType = "slight";
    aggregateKey = "routeAggregateSlight";
  }

  // High-hazard blocker stays strongest
  if (hazardBlocker.candidateOnlyHighHazardDay) {
    recommendation = "stay";
    aggregateType = "same";
    aggregateKey = "routeDaySame";
  } else if (hazardBlocker.candidateHasHighHazardDay && recommendation === "move") {
    recommendation = "consider";
    aggregateType = "slight";
    aggregateKey = "routeAggregateSlight";
  } else if (hazardBlocker.candidateOnlyBadScoreDay && recommendation === "move") {
    recommendation = "consider";
    aggregateType = "slight";
    aggregateKey = "routeAggregateSlight";
  }

  // Ticket #168: rough weather window veto
  if (recommendation === "move") {
    const firstDate = String(windowDays?.[0]?.date ?? "").slice(0, 10);
    const candWindow = roughWeatherWindow?.dayCount ?? 0;
    const candStartsImmediate =
      String(roughWeatherWindow?.startDate ?? "").slice(0, 10) === firstDate;

    const baseWindow = windowDays.reduce((acc, d) => {
      const rank = warningSeverityRank(d?.baseSiteWarnings);
      return acc + (rank >= 1 ? 1 : 0);
    }, 0);

    const baseImmediateWindow = (() => {
      let count = 0;
      for (const d of windowDays) {
        const rank = warningSeverityRank(d?.baseSiteWarnings);
        if (rank >= 1) count += 1;
        else break;
      }
      return count;
    })();

    // Stronger rule: do not move directly into a rough-weather window
    if (candStartsImmediate && candWindow >= 2 && candWindow > baseImmediateWindow) {
      recommendation = "stay";
      aggregateType = "same";
      aggregateKey = "routeDaySame";
    } else if (candWindow >= 3 && candWindow > baseWindow) {
      recommendation = "stay";
      aggregateType = "same";
      aggregateKey = "routeDaySame";
    } else if (candWindow >= 2 && candWindow > baseWindow) {
      recommendation = "consider";
      aggregateType = "slight";
      aggregateKey = "routeAggregateSlight";
    }
  }

  // Ticket #517 (raw-cautions) — conservative missing-data cap, applied
  // LAST, after every existing blocker/veto above: incomplete raw wind/
  // gust caution data (base OR candidate) must never allow a final MOVE.
  // An existing STAY is retained as-is (nothing to cap); an existing
  // "consider" is already capped enough. Reuses the exact same
  // "consider"/routeAggregateSlight constants every other downgrade above
  // already uses — never a new aggregate type — so recommendationRank
  // below is computed from the truly final, capped recommendation and
  // unknown data can never remain ranked as MOVE internally.
  if (windCautionIncomplete && recommendation === "move") {
    recommendation = "consider";
    aggregateType = "slight";
    aggregateKey = "routeAggregateSlight";
  }

  const recommendationRank =
    recommendation === "move"
      ? 3
      : recommendation === "consider"
        ? 2
        : aggregateType === "slight"
          ? 1
          : 0;

  return {
    ...counts,
    requiredDelta,
    hazardImproved,
    roughWeatherWindow,

    recommendation,
    aggregateType,
    aggregateKey,
    recommendationRank,

    hazardBlocked: hazardBlocker.triggered,
    hazardBlockMode: hazardBlocker.blockerMode,
    hazardBlockReasonKey: hazardBlocker.reasonKey,
    candidateHasHighHazardDay: hazardBlocker.candidateHasHighHazardDay,
    baseHasSameOrWorseHazardSameDay: hazardBlocker.baseHasSameOrWorseHazardSameDay,
    candidateHasBadScoreDay: hazardBlocker.candidateHasBadScoreDay,
    baseHasSameOrWorseBadScoreSameDay: hazardBlocker.baseHasSameOrWorseBadScoreSameDay,
    candidateOnlyBadScoreDay: hazardBlocker.candidateOnlyBadScoreDay,

    windCautionIncomplete,
  };
}

export function relocationEngine(input) {
  const baseSiteId = String(input?.baseSiteId ?? "");
  const radiusKm = Number.isFinite(input?.radiusKm) ? input.radiusKm : 50;
  const startDateISO = String(input?.startDateISO ?? "").slice(0, 10);
  const days = Number.isInteger(input?.days) ? input.days : 3;

  const campsites = Array.isArray(input?.campsites) ? input.campsites : [];
  const forecastMap = input?.forecastMap || {};
  const cfg = normalizeConfig(input?.config);

  if (!baseSiteId) throw new Error("baseSiteId is required");
  if (!startDateISO) throw new Error("startDateISO is required");
  if (!Number.isFinite(radiusKm) || radiusKm <= 0) throw new Error("radiusKm must be > 0");
  if (!Number.isInteger(days) || days <= 0) throw new Error("days must be >= 1");

  const byId = new Map(campsites.map((s) => [s.id, s]));
  const base = byId.get(baseSiteId);
  if (!base) throw new Error("Base site not found");

  const weights = dayWeights(days, cfg.weightDecay);

  function scoreOneSite(site) {
    const raw = forecastMap?.[site.id];
    const daily = raw?.daily ?? raw; // allow passing either {daily:{...}} or {time:...} directly
    const hourly = raw?.hourly ?? null;

    const normalized = normalizeDailyToScoreInput(daily, hourly);
    if (!normalized.length) return null;

    const shelter = pickSiteShelter(site);
    const daysWithShelter = normalized.map((d) => ({ ...d, shelter }));

    const scored = scoreDaysWithRainStreak(daysWithShelter, { wetThresholdMm: cfg.wetThresholdMm });

    // Ticket #517 (raw-cautions) — attach the validated raw daily wind/gust
    // caution fields AFTER scoring, aligned by exact date. normalizeDaily
    // ToScoreInput/scoreDaysWithRainStreak/aggregateSiteWindow above never
    // see these fields; the legacy windMax/windGust (weighted scoring
    // input) on `scored` are untouched.
    const rawCautionByDate = buildRawCautionByDate(daily);
    const scoredWithRawCaution = scored.map((d) => {
      const dateKey = String(d?.date ?? "").slice(0, 10);
      const rc = rawCautionByDate.get(dateKey);
      return { ...d, windMaxRaw: rc ? rc.windMaxRaw : null, windGustRaw: rc ? rc.windGustRaw : null };
    });

    const windowDays = sliceWindow(scoredWithRawCaution, startDateISO, days);
    if (!windowDays) return null;

    const windCautionComplete = isWindowCautionComplete(windowDays, days);

    // Ticket #518A — true when any day in the REQUESTED window carries the
    // normalizer-origin scoring-unavailable flag (scoreSiteDay withheld
    // that day's score because its wind or gust input was invalid/missing).
    // Entirely independent of windCautionComplete above (#517's own raw
    // daily-caution signal) — a day can have complete, high raw caution
    // data while its separate weighted SCORING input is unavailable, or
    // vice versa.
    const windowScoringIncomplete = windowDays.some((d) => d?.flags?.scoringUnavailable === true);

    const hazardWindow = detectHazardWindow({
      hourly,
      startDateISO,
      days,
      hazards: cfg.hazards,
    });
    const agg = aggregateSiteWindow(windowDays, weights, cfg);

    return {
      total: agg.total,
      totalRaw: agg.totalRaw,
      worstDay: agg.worstDay,
      components: agg.components,
      windowDays,
      shelter,
      hazardWindow,
      windCautionComplete,
      windowScoringIncomplete,
    };
  }

  // Base score
  const baseScore = scoreOneSite(base);

  // Ticket #518A — an unavailable base scoring window (either the base's
  // forecast was wholly unusable, scoreOneSite returning null — the
  // existing unusable-forecast condition — or its requested window
  // contains a withheld scoring day) makes the WHOLE comparison
  // unavailable. Per the accepted resolution, this returns a distinct
  // neutral marker (scoringUnavailable, verdict "UNAVAILABLE") with
  // recommendation/bestSiteId explicitly null — never a fabricated
  // baseTotal=0 and never a stay/move/consider verdict computed against a
  // fake zero baseline. The candidate loop below never runs in this case.
  if (!baseScore || baseScore.windowScoringIncomplete) {
    return {
      verdict: "UNAVAILABLE",
      scoringUnavailable: true,
      baseSiteId,
      startDateISO,
      days,
      radiusKm,

      baseTotal: null,
      baseTotalRaw: null,
      bestSiteId: null,
      bestTotal: null,
      bestTotalRaw: null,

      delta: null,
      stayRecommended: false,

      recommendation: null,
      aggregateType: null,
      aggregateKey: null,
      betterDays: 0,
      sameDays: 0,
      worseDays: 0,
      requiredDelta: 0,
      hazardImproved: false,
      hazardWindow: baseScore?.hazardWindow ?? null,
      windCautionIncomplete: false,

      ranked: [],

      explain: {
        base: {
          siteId: baseSiteId,
          total: null,
          totalRaw: null,
          worstDay: baseScore?.worstDay ?? null,
          hazardWindow: baseScore?.hazardWindow ?? null,
          windCautionComplete: !!baseScore?.windCautionComplete,
          windowDays: Array.isArray(baseScore?.windowDays)
            ? baseScore.windowDays.map((d) => pickExplainDay(d, cfg))
            : [],
        },
        candidates: {},
      },

      debug: {
        candidatesPreselected: 0,
        candidatesScored: 0,
      },
    };
  }

  const baseTotal = baseScore?.total ?? 0;
  const baseTotalRaw = baseScore?.totalRaw ?? 0;

  // ✅ Map base-site by date so candidates can compare per day
  const baseByDate = new Map(
    (baseScore?.windowDays || []).map((d) => {
      const dateKey = String(d?.date ?? "").slice(0, 10);

      const points = typeof d?.points === "number" ? d.points : 0;
      const pointsRaw =
        typeof d?.pointsRaw === "number"
          ? d.pointsRaw
          : typeof d?.totalRaw === "number"
            ? d.totalRaw
            : 0;

      // ✅ NEW: compute base-site warnings for this day (same logic as candidate)
      const warnings = computeDayWarnings(d, cfg);

      return [dateKey, { points, pointsRaw, warnings }];
    })
  );

  // Preselect candidates within radius
  const candidates = campsites
    .filter((s) => s && s.id && s.id !== baseSiteId)
    .map((s) => ({ site: s, d: distanceKm(base, s) }))
    .filter(({ d }) => Number.isFinite(d) && d <= radiusKm)
    .sort((a, b) => a.d - b.d);

  const ranked = [];
  const explainCandidates = {};

  for (const { site, d } of candidates) {
    const sc = scoreOneSite(site);
    // Ticket #518A — reuses the existing unusable-forecast exclusion path:
    // a candidate whose requested window contains a withheld scoring day
    // is skipped exactly like one whose forecast couldn't be scored at
    // all. No new candidate-selection criteria, no fabricated score.
    if (!sc || sc.windowScoringIncomplete) continue;

    // ✅ Use RAW for delta so it doesn't flatline at 0 when both clamp to 0
    const deltaVsBase = sc.totalRaw - baseTotalRaw;

    const deltaComponents = {};
    const compKeys = ["temp", "wind", "rain", "gust", "rainStreak", "shelter"];
    for (const k of compKeys) {
      const cVal = typeof sc.components?.[k] === "number" ? sc.components[k] : 0;
      const bVal = typeof baseScore?.components?.[k] === "number" ? baseScore.components[k] : 0;
      deltaComponents[k] = cVal - bVal;
    }

    const reasons = buildReasons(deltaComponents, cfg, days);

    // ✅ Inject base-site points per date into each candidate day
    const windowDaysExplained = sc.windowDays.map((day) => {
      const dateKey = String(day?.date ?? "").slice(0, 10);
      const baseDay = baseByDate.get(dateKey) || { points: 0, pointsRaw: 0, warnings: [] };

      return pickExplainDay(
        {
          ...day,

          // base-site points
          baseSitePoints: baseDay.points,
          baseSitePointsRaw: baseDay.pointsRaw,

          // ✅ NEW: base-site warnings for the same date
          baseSiteWarnings: baseDay.warnings,
        },
        cfg
      );
    });

    // aggregate warning flags for the candidate
    const hasHighWarning = windowDaysExplained.some(
      (d) => Array.isArray(d?.warnings) && d.warnings.some((w) => w?.level === "high")
    );

    const hasWarning = windowDaysExplained.some(
      (d) => Array.isArray(d?.warnings) && d.warnings.some((w) => w?.level === "warn")
    );

    // Ticket #517 (raw-cautions) — window-level completeness, BOTH sides:
    // if either the base's OR this candidate's requested wind/gust-caution
    // window is incomplete, the conservative no-MOVE cap below applies.
    // The production engine ALWAYS computes and passes this explicitly —
    // never inferred/omitted.
    const windCautionIncomplete = !baseScore?.windCautionComplete || !sc.windCautionComplete;

    const decision = decideCandidate({
      windowDays: windowDaysExplained,
      deltaVsBase,
      distanceKm: d,
      windCautionIncomplete,
    });

    const row = {
      siteId: site.id,
      siteName: site.name,
      distanceKm: d,

      hasWarning,
      hasHighWarning,

      total: sc.total,
      totalRaw: sc.totalRaw,
      deltaVsBase,

      worstDay: sc.worstDay,
      reasons,
      windowDays: windowDaysExplained,

      betterDays: decision.betterDays,
      sameDays: decision.sameDays,
      worseDays: decision.worseDays,
      requiredDelta: decision.requiredDelta,
      hazardImproved: decision.hazardImproved,
      roughWeatherWindow: decision.roughWeatherWindow,
      hazardWindow: sc.hazardWindow,

      hazardBlocked: decision.hazardBlocked,
      hazardBlockMode: decision.hazardBlockMode,
      hazardBlockReasonKey: decision.hazardBlockReasonKey,
      candidateHasHighHazardDay: decision.candidateHasHighHazardDay,
      baseHasSameOrWorseHazardSameDay: decision.baseHasSameOrWorseHazardSameDay,
      candidateHasBadScoreDay: decision.candidateHasBadScoreDay,
      baseHasSameOrWorseBadScoreSameDay: decision.baseHasSameOrWorseBadScoreSameDay,
      candidateOnlyBadScoreDay: decision.candidateOnlyBadScoreDay,

      recommendation: decision.recommendation,
      aggregateType: decision.aggregateType,
      aggregateKey: decision.aggregateKey,
      recommendationRank: decision.recommendationRank,

      // Ticket #517 (raw-cautions) — propagated so UI/summary can
      // communicate the limitation when it affects the selected result.
      windCautionIncomplete,
      baseWindCautionComplete: !!baseScore?.windCautionComplete,
      candidateWindCautionComplete: !!sc.windCautionComplete,
    };

    ranked.push(row);

    explainCandidates[site.id] = {
      total: sc.total,
      totalRaw: sc.totalRaw,
      deltaVsBase,
      worstDay: sc.worstDay,
      windowDays: row.windowDays,
      hazardWindow: sc.hazardWindow,

      betterDays: row.betterDays,
      sameDays: row.sameDays,
      worseDays: row.worseDays,
      requiredDelta: row.requiredDelta,
      hazardImproved: row.hazardImproved,
      roughWeatherWindow: row.roughWeatherWindow,

      hazardBlocked: row.hazardBlocked,
      hazardBlockMode: row.hazardBlockMode,
      hazardBlockReasonKey: row.hazardBlockReasonKey,
      candidateHasHighHazardDay: row.candidateHasHighHazardDay,
      baseHasSameOrWorseHazardSameDay: row.baseHasSameOrWorseHazardSameDay,
      candidateHasBadScoreDay: row.candidateHasBadScoreDay,
      baseHasSameOrWorseBadScoreSameDay: row.baseHasSameOrWorseBadScoreSameDay,
      candidateOnlyBadScoreDay: row.candidateOnlyBadScoreDay,

      recommendation: row.recommendation,
      aggregateType: row.aggregateType,
      aggregateKey: row.aggregateKey,

      windCautionIncomplete: row.windCautionIncomplete,
      baseWindCautionComplete: row.baseWindCautionComplete,
      candidateWindCautionComplete: row.candidateWindCautionComplete,
    };
  }

  ranked.sort((a, b) => {
    if ((b.recommendationRank ?? 0) !== (a.recommendationRank ?? 0)) {
      return (b.recommendationRank ?? 0) - (a.recommendationRank ?? 0);
    }
    if ((b.hazardImproved ? 1 : 0) !== (a.hazardImproved ? 1 : 0)) {
      return (b.hazardImproved ? 1 : 0) - (a.hazardImproved ? 1 : 0);
    }
    if (b.deltaVsBase !== a.deltaVsBase) return b.deltaVsBase - a.deltaVsBase;
    if (b.totalRaw !== a.totalRaw) return b.totalRaw - a.totalRaw;
    if (b.total !== a.total) return b.total - a.total;
    if (a.distanceKm !== b.distanceKm) return a.distanceKm - b.distanceKm;

    return String(a.siteId).localeCompare(String(b.siteId));
  });

  const best = ranked.length ? ranked[0] : null;
  const bestSiteId = best?.siteId ?? null;

  const bestTotal = best?.total ?? baseTotal;
  const bestTotalRaw = best?.totalRaw ?? baseTotalRaw;
  const delta = best?.deltaVsBase ?? bestTotalRaw - baseTotalRaw;

  const bestRecommendation = String(best?.recommendation || "stay").toLowerCase();

  let verdict = "STAY";
  if (bestRecommendation === "move") verdict = "MOVE";
  else if (bestRecommendation === "consider") verdict = "CONSIDER";

  const stayRecommended = verdict !== "MOVE";

  return {
    verdict,
    baseSiteId,
    startDateISO,
    days,
    radiusKm,

    // keep both
    baseTotal,
    baseTotalRaw,
    bestSiteId,
    bestTotal,
    bestTotalRaw,

    delta,
    stayRecommended,

    recommendation: bestRecommendation,
    aggregateType: best?.aggregateType ?? "same",
    aggregateKey: best?.aggregateKey ?? "routeDaySame",
    betterDays: best?.betterDays ?? 0,
    sameDays: best?.sameDays ?? 0,
    worseDays: best?.worseDays ?? 0,
    requiredDelta: best?.requiredDelta ?? 0,
    hazardImproved: !!best?.hazardImproved,
    hazardWindow: best?.hazardWindow ?? null,

    // Ticket #517 (raw-cautions) — true whenever the SELECTED (best)
    // result's recommendation may have been affected by incomplete raw
    // wind/gust caution data on the base or that candidate's requested
    // window. Surfaced at the top level (same pattern as hazardImproved/
    // hazardWindow above, both also lifted from `best`) so
    // deriveRoutePlannerSummary/UI don't need to reach into `ranked`.
    windCautionIncomplete: !!best?.windCautionIncomplete,

    ranked,

    explain: {
      base: {
        siteId: baseSiteId,
        total: baseTotal,
        totalRaw: baseTotalRaw,
        worstDay: baseScore?.worstDay ?? 0,
        hazardWindow: baseScore?.hazardWindow ?? null,
        windCautionComplete: !!baseScore?.windCautionComplete,
        windowDays: (baseScore?.windowDays || []).map((d) => pickExplainDay(d, cfg)),
      },
      candidates: explainCandidates,
    },

    debug: {
      candidatesPreselected: candidates.length,
      candidatesScored: ranked.length,
    },
  };
}
