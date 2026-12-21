import { useMemo } from "react";
import {
  calcMetrics,
  classifyMetrics,
  classifyDirection,
  selectBestCandidate,
  scoreTier,
  metricCap,
} from "../lib/comparisonUtils";
import { getComparisonWindDisplay, getComparisonMetricsDisplay } from "../lib/comparisonWindDisplay";

// Single source of truth for the metric-based comparison between the current
// campsite and the best nearby candidate. Call once in App and pass the result
// to HomeDecisionCard and RoutePlannerCard so they always agree.
export function useComparisonState({
  site,
  currentScore,
  rows,
  siteList,
  scoresById,
  radiusKm = 50,
  routePlannerSummary,
  // Ticket #442 (C2) — the current site's useForecast `requestedFor` seam
  // (#408), reusing the same stale-rows rule Weather Voice already applies.
  // Purely a display-pairing guard for the new comparison table below; it
  // changes no selection, scoring, or existing #516 windDisplay behavior.
  requestedFor = null,
}) {
  // Local fallback candidate selection (used when routePlannerSummary is not ready).
  const localBest = useMemo(
    () => selectBestCandidate(siteList, scoresById, site, currentScore, radiusKm),
    [siteList, scoresById, site, currentScore, radiusKm]
  );

  // When the route planner has a result, prefer its candidate so both components
  // always compare against the same site.
  const best = useMemo(() => {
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
  }, [routePlannerSummary, siteList, scoresById, localBest]);

  const currentMetrics = useMemo(() => calcMetrics(rows), [rows]);

  const nearbyMetrics = useMemo(() => {
    if (!best) return null;
    const nearbyRows = scoresById?.[best.site?.id]?.rows;
    return calcMetrics(nearbyRows);
  }, [best, scoresById]);

  // Ticket #516 — presentation-only additive raw-wind display, entirely
  // separate from calcMetrics/classifyMetrics above (which keep driving
  // strength/direction/scoreDiff/tier unchanged). `rows` (this hook's own
  // homepage param) carries the raw windMaxDisplay field; the nearby
  // candidate's own scoresById rows are already raw-daily windMax — the
  // field name per side is explicit here, never guessed. Memoized on the
  // same identity-bearing inputs as nearbyMetrics above, so switching
  // candidates (or a scoresById refresh for the same candidate) always
  // recomputes rather than reusing a stale number.
  const windDisplay = useMemo(() => {
    if (!best) return null;
    const nearbyRows = scoresById?.[best.site?.id]?.rows;
    return getComparisonWindDisplay({
      currentRows: rows,
      currentField: "windMaxDisplay",
      candidateRows: nearbyRows,
      candidateField: "windMax",
    });
  }, [rows, best, scoresById]);

  // Ticket #442 — same additive, presentation-only pattern as windDisplay
  // above: temperature (mean of the 3 raw daily highs) and precipitation
  // (sum of the 3 raw daily totals), the SAME shared exact-date window.
  // Current side reads "tmax" (already raw) and the new "precipitationDisplay"
  // field (row.rain itself stays the normalized scoring input, untouched).
  const metricsDisplay = useMemo(() => {
    if (!best) return null;
    const nearbyRows = scoresById?.[best.site?.id]?.rows;
    return getComparisonMetricsDisplay({
      currentRows: rows,
      currentTempField: "tmax",
      currentRainField: "precipitationDisplay",
      candidateRows: nearbyRows,
      candidateTempField: "tmax",
      candidateRainField: "rain",
    });
  }, [rows, best, scoresById]);

  // Ticket #442 (C2) — when requestedFor is not supplied at all, callers
  // that don't track staleness (e.g. direct-fixture tests) are treated as
  // fresh, exactly as before this ticket. When it IS supplied, the current
  // side's new display values/name are withheld unless it matches this
  // exact site's coordinates — the #408 stale-rows guard Weather Voice
  // already uses, reused here for display only.
  const currentPairingFresh =
    requestedFor == null
      ? true
      : !!(
          site &&
          Number.isFinite(requestedFor.lat) &&
          Number.isFinite(requestedFor.lon) &&
          requestedFor.lat === site.lat &&
          requestedFor.lon === site.lon
        );

  const currentSiteName = site?.name ?? null;

  const { strength, primaryKey, improvements, worseningsCount } = useMemo(
    () => classifyMetrics(currentMetrics, nearbyMetrics),
    [currentMetrics, nearbyMetrics]
  );

  const isStrongOrDecent = strength === "strong" || strength === "decent";
  const scoreDiff = best ? best.score - currentScore : 0;
  const showComparison = best != null;
  const tier = showComparison ? Math.min(scoreTier(scoreDiff), metricCap(strength)) : -1;

  // "no_candidate" when no nearby candidate is available — banner falls back to
  // the route planner verdict rather than a metric-based direction.
  const direction = showComparison
    ? classifyDirection(strength, worseningsCount)
    : "no_candidate";

  return {
    best,
    currentMetrics,
    nearbyMetrics,
    strength,
    primaryKey,
    improvements,
    worseningsCount,
    isStrongOrDecent,
    scoreDiff,
    tier,
    showComparison,
    direction,
    windDisplay,
    metricsDisplay,
    currentPairingFresh,
    currentSiteName,
  };
}
