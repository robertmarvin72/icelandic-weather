import React, { useMemo, useRef, useEffect } from "react";
import { trackEvent } from "../lib/analytics";
import { useT } from "../hooks/useT";
import {
  calcMetrics,
  classifyMetrics,
  selectBestCandidate,
  scoreTier,
  metricCap,
} from "../lib/comparisonUtils";
import { getComparisonWindDisplay } from "../lib/comparisonWindDisplay";

function interpolate(template, vars) {
  if (typeof template !== "string") return "";
  let out = template;
  for (const [k, v] of Object.entries(vars || {})) {
    out = out.replaceAll(`{${k}}`, String(v));
  }
  return out;
}

// Distance-aware label for the right-hand card
function distanceCategoryLabel(dist, t) {
  if (dist == null || !isFinite(dist)) return t("icDistanceNearby");
  if (dist < 80) return t("icDistanceNearby");
  if (dist < 200) return t("icDistanceOther");
  return t("icDistanceFarther");
}

// Builds a short human-readable delta string for the strongest improvement.
function buildDeltaText(primaryKey, current, nearby, t) {
  if (!primaryKey || !current || !nearby) return null;
  if (primaryKey === "wind") {
    // Ticket #516 — the wind-percentage delta is explicitly omitted in this
    // MVP: it was computed from calcMetrics' decision-basis avgWind, which
    // may now visibly diverge from the new raw display mean shown in the
    // wind row below (see getComparisonWindDisplay/windDisplay) — a
    // percentage built from one basis next to a number shown from another
    // would misrepresent both. Decision classification (primaryKey/strength/
    // badge) is unaffected; only this one derived percentage string is
    // suppressed rather than shown with a mismatched basis.
    return null;
  }
  if (primaryKey === "rain") {
    if (current.totalRain == null || nearby.totalRain == null) return null;
    const diff = current.totalRain - nearby.totalRain;
    if (!isFinite(diff) || diff < 1) return null;
    return interpolate(t("icRainDelta"), { diff: Math.round(diff) });
  }
  if (primaryKey === "temp") {
    if (current.avgHighTemp == null || nearby.avgHighTemp == null) return null;
    const diff = nearby.avgHighTemp - current.avgHighTemp;
    if (!isFinite(diff) || diff < 0.5) return null;
    return interpolate(t("icTempDelta"), { diff: Math.round(diff) });
  }
  return null;
}

// Stable English values for analytics — never translate these
const BADGE_ANALYTICS = ["similar", "slightly-better", "better", "much-better"];

function getBadgeLabel(tier, t) {
  const keys = ["routeDaySame", "routeImproveSlight", "routeImproveBetter", "routeImproveMuchBetter"];
  return t(keys[tier] ?? keys[0]);
}

function fmt(val) {
  if (val === null || val === undefined || !isFinite(val)) return null;
  return Number(val).toFixed(1);
}

function MetricRow({ icon, value, unit }) {
  if (value === null || value === undefined) return null;
  return (
    <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
      <span>{icon}</span>
      <span>
        {value} {unit}
      </span>
    </div>
  );
}

function SiteCard({
  label,
  name,
  metrics,
  distanceText,
  muted,
  highlight,
  deltaText,
  t,
  windAvailable,
  windMean,
  windPeriodText,
}) {
  const rainFmt = fmt(metrics?.totalRain);
  const tempFmt = fmt(metrics?.avgHighTemp);

  const border = highlight
    ? "border-emerald-200 bg-emerald-50/60 dark:border-emerald-800/50 dark:bg-emerald-950/20"
    : "border-slate-200 bg-slate-50/60 dark:border-slate-700/50 dark:bg-slate-800/30";

  const labelColor = muted
    ? "text-slate-400 dark:text-slate-500"
    : highlight
      ? "text-emerald-600 dark:text-emerald-400"
      : "text-slate-500 dark:text-slate-400";

  return (
    <div className={`flex-1 rounded-xl border px-3 py-2.5 ${border}`}>
      <div className={`mb-1 text-[10px] font-semibold uppercase tracking-wide ${labelColor}`}>
        {label}
      </div>
      {name && (
        <div className="mb-1.5 truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
          {name}
        </div>
      )}
      <div className="space-y-0.5">
        {/* Ticket #516 — this is now an honest raw display mean (same
            explicit 3-date window both sides, see windDisplay below), NOT
            calcMetrics' decision-basis avgWind the row used to show. An
            explicit insufficient-data label replaces the old silent
            MetricRow null-suppression once the shared window is
            established; the whole row (and its qualifier) is omitted only
            when the window itself could not be established at all. */}
        {windAvailable && (
          <>
            <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
              <span>💨</span>
              <span>
                {windMean != null
                  ? `${fmt(windMean)} m/s`
                  : t?.("weatherFinderInsufficientData") || "Insufficient data"}
              </span>
            </div>
            <div className="pl-5 text-[10px] text-slate-400 dark:text-slate-500">
              {t?.("weatherFinderAvgWind") || "Average daily max wind"}
              {windPeriodText ? `, ${windPeriodText}` : ""}
            </div>
          </>
        )}
        <MetricRow icon="🌧" value={rainFmt} unit="mm" />
        <MetricRow icon="🌡" value={tempFmt} unit="°C" />
        {/* Ticket #444 — clarifies this is a mean of available daily highs
            (up to 3 days, missing excluded), not a full-period observed
            mean; omitted together with the row above when there's no
            temperature metric to show (calcMetrics's own exclude-missing
            behavior is unchanged). */}
        {tempFmt != null && (
          <div className="pl-5 text-[10px] text-slate-400 dark:text-slate-500">
            {t?.("icTempQualifier") || "Average daily high, up to 3 days"}
          </div>
        )}
      </div>
      {deltaText && (
        <div className="mt-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
          {deltaText}
        </div>
      )}
      {distanceText && (
        <div className="mt-2 text-xs font-medium text-slate-500 dark:text-slate-400">
          {distanceText}
        </div>
      )}
    </div>
  );
}

// comparisonState is the shared result from useComparisonState in App.jsx.
// On the homepage this component is no longer rendered directly — its role
// there is served by HomeDecisionCard, which derives the same candidate and
// classification from the same comparisonState. InstantComparison itself
// remains in use standalone on Brochure.jsx, where comparisonState is absent
// and all values are computed locally instead.
export default function InstantComparison({
  site,
  currentScore,
  rows,
  siteList,
  scoresById,
  radiusKm = 50,
  homepageRecommendation = "stay",
  onCtaClick,
  routePlannerSummary,
  comparisonState: externalState,
  entitlements = null,
  t: tProp,
  lang = "is",
}) {
  const tFallback = useT(lang);
  const t = tProp || tFallback;
  const isPro = !!entitlements?.isPro;

  // Local derivation — used when no external comparisonState is provided (e.g. Brochure).
  const localBest = useMemo(
    () =>
      externalState
        ? null
        : selectBestCandidate(siteList, scoresById, site, currentScore, radiusKm),
    [externalState, siteList, scoresById, site, currentScore, radiusKm]
  );

  const localSharedBest = useMemo(() => {
    if (externalState) return null;
    const verdict = String(routePlannerSummary?.verdict || "").toLowerCase();
    const candidateId = routePlannerSummary?.candidate?.id;

    if (routePlannerSummary?.ready && verdict === "stay") return null;

    if (routePlannerSummary?.ready && candidateId && verdict !== "stay") {
      const candidateSite = (siteList || []).find((s) => s.id === candidateId);
      if (candidateSite) {
        return {
          site: candidateSite,
          score: scoresById?.[candidateId]?.score ?? 0,
          distFromBase: routePlannerSummary.candidate.distanceKm ?? 0,
        };
      }
    }

    return localBest;
  }, [externalState, routePlannerSummary, siteList, scoresById, localBest]);

  // DEV-only: warn if local selection disagrees with the external comparisonState.
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    if (!externalState) return;
    if (!routePlannerSummary?.ready) return;
    const localCandidateId = localBest?.site?.id;
    if (localCandidateId && localCandidateId !== externalState.best?.site?.id) {
      console.warn("[InstantComparison] Candidate mismatch", {
        localCandidateId,
        externalCandidateId: externalState.best?.site?.id,
      });
    }
  }, [localBest, externalState, routePlannerSummary?.ready]);

  // Use external state when available; otherwise compute locally.
  const best = externalState ? externalState.best : localSharedBest;
  const showComparison = best != null;

  const localCurrentMetrics = useMemo(
    () => (externalState ? null : calcMetrics(rows)),
    [externalState, rows]
  );
  const localNearbyMetrics = useMemo(() => {
    if (externalState || !best) return null;
    return calcMetrics(scoresById?.[best.site?.id]?.rows);
  }, [externalState, best, scoresById]);

  const currentMetrics = externalState ? externalState.currentMetrics : localCurrentMetrics;
  const nearbyMetrics = externalState ? externalState.nearbyMetrics : localNearbyMetrics;

  // Ticket #516 — presentation-only raw-wind display, separate from the
  // decision metrics above. External mode (homepage, if ever wired) uses
  // ONLY the additive comparisonState.windDisplay metadata, fail closed if
  // missing — never computed from currentMetrics/nearbyMetrics.avgWind.
  // Local/Brochure mode derives it directly from the same explicit raw
  // `rows`/`scoresById[...].rows` already used for the decision metrics
  // above, via the single shared field adapter "windMax" (Brochure's own
  // synthetic demo rows carry no separate raw/weighted distinction).
  const windDisplay = useMemo(() => {
    if (externalState) return externalState.windDisplay ?? null;
    if (!best) return null;
    return getComparisonWindDisplay({
      currentRows: rows,
      currentField: "windMax",
      candidateRows: scoresById?.[best.site?.id]?.rows,
      candidateField: "windMax",
    });
  }, [externalState, best, rows, scoresById]);

  const windAvailable = windDisplay?.dates != null;
  // Ticket #516 R1 — the LOCAL (no externalState, i.e. Brochure's static
  // demo) path must never claim its fixed example dates are "including
  // today": that wording is only true for the real homepage forecast
  // window. externalState (homepage) keeps the existing
  // weatherFinderPeriodLine text unchanged.
  const windPeriodText = windAvailable
    ? externalState
      ? interpolate(t("weatherFinderPeriodLine"), { n: windDisplay.dates.length })
      : interpolate(t("icWindExamplePeriod"), { n: windDisplay.dates.length })
    : null;

  const localClassification = useMemo(
    () => (externalState ? null : classifyMetrics(currentMetrics, nearbyMetrics)),
    [externalState, currentMetrics, nearbyMetrics]
  );

  const strength = externalState ? externalState.strength : (localClassification?.strength ?? "mixed");
  const primaryKey = externalState ? externalState.primaryKey : (localClassification?.primaryKey ?? null);
  const isStrongOrDecent = externalState
    ? externalState.isStrongOrDecent
    : strength === "strong" || strength === "decent";

  const scoreDiff = best ? best.score - currentScore : 0;
  const tier = showComparison
    ? (externalState ? externalState.tier : Math.min(scoreTier(scoreDiff), metricCap(strength)))
    : -1;

  const reasonLabels = {
    wind: t("icReasonCalmer"),
    rain: t("icReasonDrier"),
    temp: t("icReasonWarmer"),
  };
  const primaryReason = primaryKey ? reasonLabels[primaryKey] : null;

  const deltaText = useMemo(
    () => (isStrongOrDecent ? buildDeltaText(primaryKey, currentMetrics, nearbyMetrics, t) : null),
    [isStrongOrDecent, primaryKey, currentMetrics, nearbyMetrics, t]
  );

  const comparisonFiredRef = useRef(null);
  useEffect(() => {
    if (!showComparison || !best) return;
    const key = `${best.site?.id}:${tier}`;
    if (comparisonFiredRef.current === key) return;
    comparisonFiredRef.current = key;

    const dist = best.distFromBase;
    const distanceBucket = dist < 50 ? "< 50km" : dist < 150 ? "50-150km" : "> 150km";

    trackEvent("comparison_viewed", {
      comparisonTier: BADGE_ANALYTICS[tier] ?? "unknown",
      distanceBucket,
      recommendation: strength,
    });

    if (isStrongOrDecent) {
      trackEvent("better_nearby_found", {
        recommendation: "move",
        comparisonTier: BADGE_ANALYTICS[tier] ?? "unknown",
        radiusKm,
      });
    }
  }, [best, tier, strength, isStrongOrDecent, showComparison, radiusKm]);

  function scrollToTop5() {
    document
      .getElementById("comparison-section")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
    trackEvent("homepage_instant_comparison_cta_click");
  }

  if (!showComparison) {
    // Move state: on the homepage, HomeDecisionCard already communicates the
    // move recommendation — avoid a redundant/contradictory fallback here.
    // Do not show a contradictory stay-positive fallback.
    if (homepageRecommendation === "move") return null;

    // Consider state: neutral copy — not stay-positive, not move-alarmist.
    if (homepageRecommendation === "consider") {
      return (
        <div className="mb-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 shadow-sm dark:border-slate-700/60 dark:bg-slate-900/40">
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {t("icConsiderFallback")}
          </div>
        </div>
      );
    }

    // Stay state: positive fallback is appropriate.
    return (
      <div className="mb-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 shadow-sm dark:border-slate-700/60 dark:bg-slate-900/40">
        <div className="text-sm font-semibold text-slate-700 dark:text-slate-200">
          {t("icStayVerdict")}
        </div>
        <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          {t("icStayNoAlternative")}
        </div>
      </div>
    );
  }

  // Free/Pro presentation gate (Miði 5b): same canonical tone rule
  // HomeDecisionCard uses (comparisonState direction overrides the raw
  // routePlannerSummary verdict), evaluated here from the same shared props
  // so all cards agree on move/consider vs stay. In local-fallback mode
  // (no externalState, e.g. the Brochure marketing demo) there is no live
  // tier/verdict signal, so gating does not apply there.
  const canonicalTone = (() => {
    if (!externalState) return null;
    if (externalState.showComparison) {
      const { direction } = externalState;
      if (direction === "similar" || direction === "current_better") return "stay";
    }
    const verdict = String(routePlannerSummary?.verdict || "stay").toLowerCase();
    return verdict === "move" ? "move" : verdict === "consider" ? "consider" : "stay";
  })();

  const hideIdentityForFree =
    !isPro && (canonicalTone === "move" || canonicalTone === "consider");

  if (hideIdentityForFree) {
    return (
      <div className="mb-3 rounded-2xl border border-slate-200/80 bg-white/80 px-4 py-3 shadow-sm dark:border-slate-700/60 dark:bg-slate-900/60">
        <div className="text-sm font-semibold text-slate-700 dark:text-slate-200">
          {t("icLockedHeadline")}
        </div>
        <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          {t("icLockedBody")}
        </div>
      </div>
    );
  }

  const badge = getBadgeLabel(tier, t);

  const badgeClass =
    tier >= 3
      ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400"
      : tier >= 2
        ? "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300"
        : "bg-slate-100 text-slate-600 dark:bg-slate-700/50 dark:text-slate-400";

  // Label always reflects actual distance; metric reasons override only when clear improvement exists
  const nearbyLabel =
    isStrongOrDecent && primaryReason ? primaryReason : distanceCategoryLabel(best.distFromBase, t);

  const explanatoryText =
    isStrongOrDecent
      ? t("icImprovementStrong")
      : strength === "weak"
        ? t("icImprovementWeak")
        : t("icImprovementMixed");

  const ctaLabel = tier >= 2 ? t("icCtaView") : t("icCtaCompare");

  const nearbyDistanceText =
    best.distFromBase != null && isFinite(best.distFromBase)
      ? interpolate(t("icDistanceLabel"), { km: Math.round(best.distFromBase) })
      : null;

  return (
    <div className="mb-3 rounded-2xl border border-slate-200/80 bg-white/80 px-4 py-3 shadow-sm dark:border-slate-700/60 dark:bg-slate-900/60">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-stretch">
        <SiteCard
          label={t("routeCompareBase")}
          name={site?.name}
          metrics={currentMetrics}
          muted
          t={t}
          windAvailable={windAvailable}
          windMean={windDisplay?.current?.mean}
          windPeriodText={windPeriodText}
        />

        <div className="flex shrink-0 items-center justify-center gap-1.5 sm:flex-col">
          <span className="text-lg text-slate-400 dark:text-slate-500">→</span>
          <span className={`rounded-full px-1.5 py-0.5 text-[11px] font-medium ${badgeClass}`}>
            {badge}
          </span>
        </div>

        <SiteCard
          label={nearbyLabel}
          name={best.site?.name}
          metrics={nearbyMetrics}
          distanceText={nearbyDistanceText}
          highlight={isStrongOrDecent}
          deltaText={deltaText}
          t={t}
          windAvailable={windAvailable}
          windMean={windDisplay?.candidate?.mean}
          windPeriodText={windPeriodText}
        />
      </div>

      <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-slate-500 dark:text-slate-400">{explanatoryText}</p>
        <button
          type="button"
          onClick={onCtaClick ?? scrollToTop5}
          className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-emerald-600 px-4 py-1.5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-emerald-700 active:bg-emerald-800"
        >
          {ctaLabel} →
        </button>
      </div>
    </div>
  );
}
