// src/components/WeatherFinder.jsx
import { Fragment, useEffect, useMemo, useState } from "react";
import { trackEvent } from "../lib/analytics";
import { getFeatureLimit } from "../config/features";
import {
  rankCalmest,
  rankDriest,
  rankWarmest,
  partitionCalmestEligibility,
  partitionWarmestEligibility,
  partitionDriestEligibility,
} from "../lib/weatherFinderRanking";
import { getTmaxWindowCompleteness, getWindWindowCompleteness } from "../lib/weatherFinderDisplay";
import { distanceKm } from "../utils/distance";
import WeatherFinderCard, { WeatherFinderUnrankedRow } from "./WeatherFinderCard";

function interpolate(template, vars) {
  if (typeof template !== "string") return "";
  let out = template;
  for (const [k, v] of Object.entries(vars || {})) {
    out = out.replaceAll(`{${k}}`, String(v));
  }
  return out;
}

const INITIAL_VISIBLE_COUNT = 10;
const MODES = ["calmest", "warmest", "driest"];
const RADIUS_OPTIONS = [50, 100, 200, null];
const DAYS_OPTIONS = [3, 5, 7];

const MODE_KEY = {
  calmest: "weatherFinderCalmest",
  warmest: "weatherFinderWarmest",
  driest: "weatherFinderDriest",
};

const MODE_ICON = { calmest: "🌫️", warmest: "🔥", driest: "💧" };

const RESULT_TITLE_KEY = {
  calmest: "weatherFinderResultTitleCalmest",
  warmest: "weatherFinderResultTitleWarmest",
  driest: "weatherFinderResultTitleDriest",
};

// Ticket #518 (Warmest/Driest) — generalizes the Calmest-only mode dispatch
// to all three modes. Calmest's own rank/partition/reason/no-rankable-data
// strings are unchanged (same functions, same exact keys); Warmest/Driest
// now reuse the identical combined ranked+unranked mechanism with their own
// rank/partition functions and a single generic (not wind/gust-specific)
// reason/no-rankable-data message.
const RANK_FN = { calmest: rankCalmest, warmest: rankWarmest, driest: rankDriest };
const PARTITION_FN = {
  calmest: partitionCalmestEligibility,
  warmest: partitionWarmestEligibility,
  driest: partitionDriestEligibility,
};
const UNRANKED_REASON_KEY = {
  calmest: "weatherFinderCalmestUnrankedReason",
  warmest: "weatherFinderUnrankedReasonGeneric",
  driest: "weatherFinderUnrankedReasonGeneric",
};
const NO_RANKABLE_DATA_KEY = {
  calmest: "weatherFinderCalmestNoRankableData",
  warmest: "weatherFinderNoRankableDataGeneric",
  driest: "weatherFinderNoRankableDataGeneric",
};

export default function WeatherFinder({ siteList, scoresById, userLoc, entitlements, units, t, onUpgrade, onSelectSite }) {
  const isPro = !!entitlements?.isPro;

  const [mode, setMode] = useState("calmest");
  const [radiusKm, setRadiusKm] = useState(100);
  const [days, setDays] = useState(3);
  const [showAll, setShowAll] = useState(false);

  // UX Miði #376 follow-up — supporting-detail disclosure. Presentation-only:
  // every hook below runs unconditionally, same as before this change. sites/
  // ranked are a pure downstream computation of the shared scoresById prop
  // (App.jsx's useLeaderboardScores) — they feed nothing back into
  // comparisonState, so this component's UI state cannot affect it either way.
  const [finderOpen, setFinderOpen] = useState(false);

  useEffect(() => {
    setShowAll(false);
  }, [mode, radiusKm, days]);

  const resultsLimit = getFeatureLimit("weatherFinderResultsCount", entitlements) ?? 3;

  const sites = useMemo(() => {
    if (!siteList?.length || !scoresById) return [];
    return siteList
      .filter((site) => scoresById[site.id]?.rows?.length)
      .map((site) => ({
        id: site.id,
        name: site.name,
        distanceKm: userLoc ? distanceKm(userLoc, site) : null,
        forecast: scoresById[site.id].rows,
      }));
  }, [siteList, scoresById, userLoc]);

  const effectiveDays = isPro ? days : 3;
  const effectiveRadius = isPro ? radiusKm : 100;

  const options = useMemo(() => ({
    days: effectiveDays,
    maxDistanceKm: userLoc ? effectiveRadius : null,
  }), [effectiveDays, effectiveRadius, userLoc]);

  // Ticket #518 (Calmest, extended to Warmest/Driest below) — the SAME
  // shared partition each rankFn uses internally (weatherFinderRanking.js's
  // partitionCalmestEligibility/partitionWarmestEligibility/
  // partitionDriestEligibility), called directly here so the UI's
  // ranked/unranked split can never disagree with what the real rank
  // function actually returned. One active-mode partition, keyed on
  // mode/sites/options — never three separately-computed partitions.
  const activePartition = useMemo(
    () => (PARTITION_FN[mode] || partitionCalmestEligibility)(sites, options),
    [mode, sites, options]
  );

  // Ticket #518 — single combined display list for ALL THREE modes:
  // eligible ranked sites fill the existing resultsLimit cap FIRST, then
  // the remaining slots only are filled with ineligible sites (in the
  // partition's own filtered-list order) — never displacing a ranked site,
  // never a fabricated rank for an ineligible one. showAll/
  // INITIAL_VISIBLE_COUNT/hasMore below apply to this one already
  // entitlement-capped list for every mode identically.
  const displayItems = useMemo(() => {
    const rankFn = RANK_FN[mode] || rankCalmest;
    const rankedFull = rankFn(sites, options);
    const rankedSlice = rankedFull.slice(0, resultsLimit);
    const remainingSlots = Math.max(0, resultsLimit - rankedSlice.length);
    const unrankedSlice = activePartition.ineligible.slice(0, remainingSlots);

    return [
      ...rankedSlice.map((result, i) => ({ type: "ranked", result, rank: i + 1 })),
      ...unrankedSlice.map((site) => ({ type: "unranked", site })),
    ];
  }, [mode, sites, options, resultsLimit, activePartition]);

  // Ticket #518 — distinguishes "no filtered candidates at all" (existing
  // weatherFinderNoResults applies, unchanged for every mode) from
  // "candidates exist but none are rank-eligible for the active mode" (a
  // mode-aware message, shown above the capped unranked group instead of a
  // false no-results/empty state).
  const hasAnyFilteredCandidate =
    activePartition.eligible.length + activePartition.ineligible.length > 0;
  const hasNoRankableData = activePartition.eligible.length === 0 && hasAnyFilteredCandidate;

  // Ticket #444 (J5) — built from the SAME `sites`/`options.days` ranking
  // itself uses, keyed by stable site id (never by position in `ranked`,
  // which is sorted/sliced and so cannot be used to recover each site's own
  // forecast rows). Presentation-only: never touches `ranked`'s own order,
  // score, or metrics.
  const warmestCompletenessById = useMemo(() => {
    const map = {};
    for (const site of sites) {
      map[site.id] = getTmaxWindowCompleteness(site.forecast, options.days);
    }
    return map;
  }, [sites, options.days]);

  // Ticket #461 — same by-site-id pattern as warmestCompletenessById above,
  // for the "calmest" metric's windMax completeness. Presentation-only:
  // never touches `ranked`'s own order, score, or metrics.
  const calmestCompletenessById = useMemo(() => {
    const map = {};
    for (const site of sites) {
      map[site.id] = getWindWindowCompleteness(site.forecast, options.days);
    }
    return map;
  }, [sites, options.days]);

  const visibleItems = showAll ? displayItems : displayItems.slice(0, INITIAL_VISIBLE_COUNT);
  const hasMore = displayItems.length > INITIAL_VISIBLE_COUNT;

  // Ticket 415 (#415): the owner-clarified selection behavior — activating a
  // visible result must match selecting a place in the top list exactly:
  // same site-id-based callback (App's handleSelectSite, unchanged/reused,
  // never duplicated here), same map-scroll side effect. Fired once per
  // genuine activation, before onSelectSite, honestly describing this as a
  // `weather_finder` list click (no canonical stay/move verdict exists
  // here) rather than reusing weekly_ranking_site_clicked, which belongs to
  // a different surface.
  function handleSelectResult(result) {
    if (!result?.id) return;
    trackEvent("recommendation_destination_clicked", {
      destination_id: result.id,
      destination_name: result.name,
      recommendation_type: "weather_finder",
      reason: mode,
    });
    onSelectSite(result.id);
  }

  if (!sites.length) return null;

  if (!finderOpen) {
    return (
      <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 shadow-sm">
        <div className="mb-4 text-base font-bold">{t("weatherFinderTitle")}</div>

        <button
          type="button"
          onClick={() => setFinderOpen(true)}
          aria-expanded={false}
          aria-controls="weather-finder-panel"
          className="w-full flex items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2.5 text-sm font-semibold text-sky-700 dark:text-sky-300 hover:bg-sky-50/60 dark:hover:bg-slate-800/60"
        >
          <span className="inline-flex items-center gap-2">
            <span aria-hidden>🔍</span>
            {t("weatherFinderShowDetailsCta")}
          </span>
          <span aria-hidden>→</span>
        </button>
      </div>
    );
  }

  const activeBtn = "bg-slate-900 text-white dark:bg-white dark:text-slate-900";
  const inactiveBtn = "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700";

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 shadow-sm">
      {/* Ticket #475 (R1 correction, round 2) — RED-confirmed: at the
          text-only-200% simulation only (not 640@dsf2, not baseline/
          desktop), the doubled title text left no room beside it for
          "Hide ranking", which stuck out past the card's own right border
          by ~50px. flex-wrap lets Hide drop to its own line only when
          needed; inert everywhere else. No change to the button's
          behaviour, label or accessible name. */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="text-base font-bold">{t("weatherFinderTitle")}</div>
        <button
          type="button"
          onClick={() => setFinderOpen(false)}
          aria-expanded={true}
          aria-controls="weather-finder-panel"
          className="shrink-0 text-xs font-semibold underline decoration-dotted underline-offset-2 opacity-75 hover:opacity-100"
        >
          {t("weatherFinderHideDetailsCta")}
        </button>
      </div>

      <div id="weather-finder-panel">
      {/* Dynamic title */}
      <div className="mb-4 text-base font-bold">
        {t(RESULT_TITLE_KEY[mode])}
        <span className="ml-2 text-sm font-normal text-slate-400 dark:text-slate-500">
          · {effectiveDays} {t("days").toLowerCase()}
        </span>
      </div>

      {/* Mode tabs. Ticket #475 (W1/W2): RED-confirmed at the text-only
          200% simulation — a non-wrapping row pushed the "Warmest" button
          past the card's own right edge once rem-based padding also
          doubled. flex-wrap lets the three buttons drop to a second line
          instead; unchanged at baseline/desktop widths where they already
          fit on one line. */}
      <div className="mb-4 flex flex-wrap gap-2">
        {MODES.map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => {
              if (m !== mode) {
                trackEvent("weather_finder_mode_changed", { mode: m, previousMode: mode, isPro });
              }
              setMode(m);
            }}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${mode === m ? activeBtn : inactiveBtn}`}
          >
            <span aria-hidden="true">{MODE_ICON[m]}</span>{" "}{t(MODE_KEY[m])}
          </button>
        ))}
      </div>

      {/* Pro controls */}
      {isPro && (
        <div className="mb-4 flex flex-wrap gap-x-6 gap-y-3">
          <div>
            <div className="mb-1 text-xs text-slate-500 dark:text-slate-400">{t("weatherFinderRadius")}</div>
            {/* Ticket #475 (R2 correction, round 2) — RED-confirmed: at the
                text-only-200% simulation, the four radius options plus
                "Unlimited" didn't fit this row's own width and the last
                one stuck out past the card's right border. flex-wrap
                lets them drop to a second line only when needed; inert
                at baseline/desktop/640@dsf2, where they already fit. */}
            <div className="flex flex-wrap gap-1.5">
              {RADIUS_OPTIONS.map((r) => (
                <button
                  key={r ?? "unlimited"}
                  type="button"
                  onClick={() => setRadiusKm(r)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${radiusKm === r ? activeBtn : inactiveBtn}`}
                >
                  {r != null ? `${r} km` : t("weatherFinderUnlimited")}
                </button>
              ))}
            </div>
          </div>
          <div>
            <div className="mb-1 text-xs text-slate-500 dark:text-slate-400">{t("weatherFinderDays")}</div>
            <div className="flex gap-1.5">
              {DAYS_OPTIONS.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDays(d)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${days === d ? activeBtn : inactiveBtn}`}
                >
                  {d}d
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Results */}
      {displayItems.length === 0 ? (
        <div className="py-4 text-center">
          <div className="text-sm text-slate-500 dark:text-slate-400">{t("weatherFinderNoResults")}</div>
          <div className="mt-1 text-xs text-slate-400 dark:text-slate-500">{t("weatherFinderNoResultsHint")}</div>
        </div>
      ) : (
        <>
          {hasNoRankableData && (
            <div className="mb-2 text-sm text-slate-500 dark:text-slate-400">
              {t(NO_RANKABLE_DATA_KEY[mode])}
            </div>
          )}
          <div className="space-y-1.5">
            {visibleItems.map((item, idx) => {
              const isFirstUnranked =
                item.type === "unranked" && (idx === 0 || visibleItems[idx - 1].type !== "unranked");
              const key = item.type === "ranked" ? item.result.id : item.site.id;
              return (
                <Fragment key={key}>
                  {isFirstUnranked && (
                    <div className="pt-2 text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                      {t("weatherFinderCalmestUnrankedHeading")}
                    </div>
                  )}
                  {item.type === "ranked" ? (
                    <WeatherFinderCard
                      result={item.result}
                      rank={item.rank}
                      mode={mode}
                      units={units}
                      t={t}
                      onSelect={typeof onSelectSite === "function" ? handleSelectResult : undefined}
                      completeness={
                        mode === "warmest"
                          ? warmestCompletenessById[item.result.id]
                          : mode === "calmest"
                            ? calmestCompletenessById[item.result.id]
                            : undefined
                      }
                    />
                  ) : (
                    <WeatherFinderUnrankedRow
                      result={{ id: item.site.id, name: item.site.name }}
                      period={interpolate(t("weatherFinderPeriodLine"), { n: effectiveDays })}
                      reason={t(UNRANKED_REASON_KEY[mode])}
                      t={t}
                      onSelect={typeof onSelectSite === "function" ? handleSelectResult : undefined}
                    />
                  )}
                </Fragment>
              );
            })}
          </div>

          {hasMore && (
            <button
              type="button"
              onClick={() => {
                if (!showAll) {
                  trackEvent("weather_finder_expanded", { mode, isPro, resultsLimit });
                }
                setShowAll((v) => !v);
              }}
              className={`mt-3 w-full rounded-xl px-4 py-2 text-sm font-medium transition-colors ${inactiveBtn}`}
            >
              {showAll ? t("weatherFinderShowTop10") : t("weatherFinderShowFull")}
            </button>
          )}
        </>
      )}

      {/* Free upsell */}
      {!isPro && (
        <div className="mt-3">
          <button
            type="button"
            onClick={() => {
              trackEvent("weather_finder_upgrade_clicked", {
                ui_source: "weather_finder",
                userTier: "free",
                mode,
              });
              if (typeof onUpgrade === "function") onUpgrade("weather_finder");
            }}
            className="w-full rounded-xl px-3 py-2 text-sm font-semibold bg-emerald-600 text-white hover:bg-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-400/60 dark:bg-emerald-500 dark:hover:bg-emerald-400"
          >
            {t("weatherFinderUpgradeForMore")}
          </button>
        </div>
      )}
      </div>
    </div>
  );
}
