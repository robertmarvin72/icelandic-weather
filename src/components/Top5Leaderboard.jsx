// src/components/Top5Leaderboard.jsx
import React, { useEffect, useMemo, useRef, useState } from "react";
import { trackEvent } from "../lib/analytics";
import LoadingShimmer from "./LoadingShimmer";
import ScoreLegend from "./ScoreLegend";
import { scorePillClass } from "../ui/scoreStyles";
import { convertDistanceKm, formatNumber, DIST_UNIT_LABEL } from "../lib/scoring";
import { translateCompass } from "../lib/compassUtils";
import RequireFeature from "./RequireFeature";
import { getFeatureLimit } from "../config/features";

function shelterPillClass(score) {
  if (score < 30) return "shelter-pill--bad";
  if (score <= 70) return "shelter-pill--fair";
  return "shelter-pill--good";
}

function interpolate(template, vars) {
  if (typeof template !== "string") return "";
  let out = template;
  for (const [k, v] of Object.entries(vars || {})) {
    out = out.replaceAll(`{${k}}`, String(v));
  }
  return out;
}

export default function Top5Leaderboard({
  entitlements,
  top5,
  scoredCount,
  loadingWave1,
  loadingBg,
  units,
  onSelectSite,
  t,
  lang,
  shelter,
  windDir,

  // Ticket #469 (C1) — which site windDir/shelter actually describe, and
  // whether that forecast genuinely matches the currently selected site
  // (derived from App's existing useForecast requestedFor seam). A tap
  // that selects a new site can arrive well before (or, on failure, long
  // after never) that site's own forecast resolves — until it does,
  // windDir/shelter are still the PREVIOUS site's real values, so they
  // must never be shown paired with the new site's name.
  selectedSiteName = null,
  selectedSiteForecastMatches = false,

  // props for CTA + messaging
  me,
  onUpgrade,
  proUntil,
  subscription,
  onManageSubscription,

  userLocationLabel,
}) {
  // Ticket #469 (C1) — treat windDir/shelter as unavailable whenever they
  // don't (yet, or ever) belong to the currently selected site, rather than
  // pairing a stale value with the new site's name. Every other reference
  // below reads these, never the raw props.
  const safeWindDir = selectedSiteForecastMatches ? windDir : null;
  const safeShelter = selectedSiteForecastMatches ? shelter : null;

  // Top 3 vs Top 5 gating
  const visibleCount = getFeatureLimit("topSitesCount", entitlements) ?? 3;

  const visibleTop = useMemo(() => top5.slice(0, visibleCount), [top5, visibleCount]);
  const lockedTop = useMemo(
    () => (visibleCount >= 5 ? [] : top5.slice(visibleCount, 5)),
    [top5, visibleCount]
  );

  const isPro = !!entitlements?.isPro;

  // UX Miði #376 — supporting-detail disclosure. Presentation-only: every
  // hook in this component (including the mount-effect below) runs
  // unconditionally above the collapsed-teaser early return, so data/fetch
  // timing and analytics timing are unchanged (top5/scoresById are shared
  // scoring input from App.jsx's useLeaderboardScores/useTop5Campsites,
  // computed regardless of this component's UI state).
  const [resultsOpen, setResultsOpen] = useState(false);

  // Fire once per mount when a Free user actually sees the locked rows
  // (ref-guard mirrors the pattern used in CampsiteComparisonSection).
  const lockedViewedRef = useRef(false);
  useEffect(() => {
    if (isPro) return;
    if (lockedTop.length === 0) return;
    if (lockedViewedRef.current) return;
    lockedViewedRef.current = true;
    trackEvent("weekly_ranking_locked_viewed", {
      lang,
      userTier: "free",
      lockedCount: lockedTop.length,
    });
  }, [isPro, lockedTop.length, lang]);

  // Ticket #433 — a manual (operator-granted) temporary Pro access window
  // is not a Paddle subscription/pass: no fictional "Manage subscription"
  // billing-portal action, and the expiry shown must be the real manual
  // grant end, not a stale/absent paid date. A user with BOTH a real paid
  // source and a manual grant ("mixed") keeps the exact existing paid
  // controls below, unchanged.
  // Falls back to isPro when `paid` is genuinely absent (an older/partial
  // me shape that predates this ticket) — same fallback useMe.js's own
  // normalization already applies — so only an EXPLICIT paid:false (the
  // real manual-only case) ever shows the temporary-access copy below.
  const isPaidAccess = me?.entitlements?.paid ?? isPro;
  const isManualOnly = isPro && !isPaidAccess;
  const manualUntil = me?.entitlements?.manualUntil ?? null;

  // Subscription status
  const subStatus = (subscription?.status || "").toLowerCase();
  const isCanceled = subStatus === "canceled" || subStatus === "cancelled";
  const showProUntil = isPro && isCanceled && !!proUntil;

  // ✅ Plan detection (important for "monthly -> upgrade" CTA)
  const plan = (subscription?.plan || me?.subscription?.plan || "").toLowerCase();
  const isMonthly = isPro && plan === "monthly";
  const isYearly = isPro && plan === "yearly";

  // Reusable (Pro) display blocks
  // Ticket #469 (C3) — the former second "sheltered from" pill
  // (oppositeCompass of the forecast wind direction) never established an
  // actual sheltered location or side of a tent; it was also "—" for all 8
  // intermediate 16-point directions (oppositeCompass only maps the 8
  // primary ones) and, in Icelandic, the PRIMARY pill itself showed the
  // raw English code for those same 8 directions (translateCompass has the
  // same 8-point-only map) — reported as a limitation below, not fixed
  // here. Removed rather than relabelled: a single, honestly-labelled
  // "wind FROM {direction}" value (see the windLabel copy change) is the
  // smallest truthful presentation.
  const windDisplay = (
    <div className="wind-row">
      <span className="wind-pill wind-pill--wind">
        {safeWindDir ? translateCompass(safeWindDir.compass, lang) : "—"}
      </span>
    </div>
  );

  // Ticket #469 (C4) — the visible "72 / 100" text is unchanged; the
  // accessible name now includes that same number (not just the High/
  // Medium/Low word alone, which previously replaced it entirely via
  // aria-label).
  const shelterDisplay = (
    <div className="flex items-center justify-end">
      {safeShelter ? (
        <span
          className={`shelter-pill ${shelterPillClass(safeShelter.score)}`}
          title={`${t("shelterTooltipPrefix")}: ${t(`shelter${safeShelter.label}`)}`}
          aria-label={`${safeShelter.score} / 100 — ${t(`shelter${safeShelter.label}`)}`}
        >
          {safeShelter.score} / 100
        </span>
      ) : (
        "—"
      )}
    </div>
  );

  // Locked (Free teaser) blocks — NO real data
  const lockedWind = (
    <div className="flex items-center gap-2">
      <span className="opacity-70 text-xs">🔒 {t("seePro")}</span>
      <div className="wind-row">
        <span className="wind-pill wind-pill--wind">—</span>
      </div>
    </div>
  );

  const lockedShelter = (
    <div className="flex items-center gap-2">
      <span className="opacity-70 text-xs">🔒 {t("seePro")}</span>
      <div className="flex items-center justify-end">
        {/* Ticket #469 (C4) — the accessible name now includes the same
            visible "— / 100" (genuinely unavailable, not a real value)
            alongside the "See Pro" context, instead of replacing it. */}
        <span className="shelter-pill shelter-pill--fair" aria-label={`— / 100 — ${t("seePro")}`}>
          — / 100
        </span>
      </div>
    </div>
  );

  const getProLabel = () => {
    if (!me?.user) return t?.("weeklyRankingUpgradeCta") ?? "Sjá fleiri bestu staði með Pro";

    if (me?.entitlements?.pro || isPro) {
      if (isMonthly) return t?.("manageSubscription") ?? "Manage";
      if (isYearly) return t?.("manageSubscription") ?? "Manage";
      return t?.("proActive") ?? "Pro virkt ✓";
    }

    return t?.("weeklyRankingUpgradeCta") ?? "Sjá fleiri bestu staði með Pro";
  };

  const handleCtaClick = () => {
    // This handler only runs from the Free-tier CTA button (isPro renders a
    // different branch entirely), so every click here is a Free upgrade intent.
    trackEvent("weekly_ranking_upgrade_clicked", {
      lang,
      userTier: "free",
      upgradeSource: "weekly_ranking",
    });

    if (!me?.user) {
      if (typeof onUpgrade === "function") onUpgrade("weekly_ranking");
      return;
    }

    if (isMonthly) {
      if (typeof onManageSubscription === "function") onManageSubscription();
      return;
    }

    if (isYearly) {
      if (typeof onManageSubscription === "function") onManageSubscription();
      return;
    }

    if (typeof onUpgrade === "function") onUpgrade("weekly_ranking");
  };

  const titleHeading = (
    <h3 className="text-base font-semibold mb-1">
      {t("top5Title")}
      <span className="ml-2 text-xs font-normal text-slate-500 dark:text-slate-400">
        ({t("from")} {scoredCount} {t("scored")})
      </span>
    </h3>
  );

  if (!resultsOpen) {
    return (
      <div className="card rounded-2xl shadow-sm border border-slate-200 bg-white dark:bg-slate-900 dark:border-slate-700 p-4">
        {titleHeading}

        <button
          type="button"
          onClick={() => setResultsOpen(true)}
          aria-expanded={false}
          aria-controls="ranking-details-panel"
          className="mt-2 w-full flex items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2.5 text-sm font-semibold text-sky-700 dark:text-sky-300 hover:bg-sky-50/60 dark:hover:bg-slate-800/60"
        >
          <span className="inline-flex items-center gap-2">
            <span aria-hidden>🏆</span>
            {t("weeklyRankingShowDetailsCta")}
          </span>
          <span aria-hidden>→</span>
        </button>
      </div>
    );
  }

  return (
    <div className="card rounded-2xl shadow-sm border border-slate-200 bg-white dark:bg-slate-900 dark:border-slate-700 p-4">
      {/* Ticket #475 (R1 correction) — flex-wrap so "Hide list" drops to
          its own line instead of extending past the card's right edge
          when the title grows wide enough (enlarged text) that there is
          no room left beside it on one row. */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        {titleHeading}

        <button
          type="button"
          onClick={() => setResultsOpen(false)}
          aria-expanded={true}
          aria-controls="ranking-details-panel"
          className="shrink-0 text-xs font-semibold underline decoration-dotted underline-offset-2 opacity-75 hover:opacity-100"
        >
          {t("weeklyRankingHideDetailsCta")}
        </button>
      </div>

      <div id="ranking-details-panel">

      {top5.length === 0 && loadingWave1 && <LoadingShimmer rows={5} height={20} />}

      <div className="mb-3 text-xs text-slate-500 dark:text-slate-400">
        {loadingBg ? t("loadingMoreCampsites") : t("upToDate")}
      </div>

      <div className="mb-3 flex items-start justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
        <span className="leading-5">{t("top5DistanceFromUserNoteWithLocation")}</span>

        <span
          className="
      inline-flex items-center gap-1
      max-w-[60%]
      px-2 py-0.5 rounded-full
      bg-slate-100/70 dark:bg-slate-800/60
      dark:bg-slate-800 dark:text-slate-200
      text-xs font-medium
      text-right
      whitespace-normal
    "
          title={userLocationLabel || t("locationEnableDistances")}
        >
          <span aria-hidden>📍</span>
          <span className="truncate">{userLocationLabel || t("locationEnableDistances")}</span>
        </span>
      </div>

      {top5.length > 0 && (
        <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700">
          {/* Ticket #475 (R1 correction) — the four columns (#, Campsite,
              Distance, Score) must all stay visible at 375px without
              horizontal panning; this inner overflow-x-auto is a narrow,
              keyboard-reachable (tabIndex) FALLBACK only for the enlarged-
              text extreme case the reflow below can't fully absorb — the
              outer overflow-hidden still owns the rounded corners, same
              nesting pattern as ForecastTable.jsx. At normal sizes the
              reflow (trimmed cell padding below md, no fixed '#' column
              width, the name+badge row allowed to wrap instead of forcing
              column width) keeps everything inside 343px with nothing
              scrolled or clipped. */}
          <div className="overflow-x-auto" tabIndex={0}>
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-100/80 backdrop-blur-sm text-slate-700 dark:bg-slate-900/80 dark:text-slate-300 [&_th]:align-top">
              <tr>
                <th className="px-1.5 py-2 md:px-3 font-semibold text-center">#</th>
                <th className="px-1.5 py-2 md:px-3 font-semibold">{t("campsite")}</th>
                <th className="px-1.5 py-2 md:px-3 font-semibold text-right">{t("distance")}</th>
                <th className="px-1.5 py-2 md:px-3 font-semibold text-right">
                  <span>{t("score")}</span>
                  <span className="block text-[10px] font-normal text-slate-400 dark:text-slate-500">
                    / 70
                  </span>
                </th>
              </tr>
            </thead>

            <tbody className="[&>tr:nth-child(even)]:bg-slate-50 dark:[&>tr:nth-child(even)]:bg-slate-800/40">
              {visibleTop.map((item, idx) => (
                <tr
                  key={item.site.id}
                  className={`cursor-pointer transition dark:hover:bg-slate-800/60 hover:bg-sky-50/60 ${
                    idx === 0 ? "bg-emerald-50/70 dark:bg-emerald-950/20" : ""
                  }`}
                  onClick={() => {
                    trackEvent("weekly_ranking_site_clicked", {
                      siteId: item.site.id,
                      siteName: item.site.name,
                      rank: idx + 1,
                    });
                    onSelectSite(item.site.id);
                  }}
                  title={t?.("selectOnMap")}
                >
                  <td className="px-1.5 py-2 md:px-3 text-center font-semibold text-slate-700 dark:text-slate-200">
                    {idx + 1}
                  </td>
                  <td className="px-1.5 py-2 md:px-3 font-medium text-slate-800 dark:text-slate-100 min-w-0">
                    {/* flex-wrap (not just flex) — the first-row badge now
                        drops to its own line below the name instead of
                        squeezing into a few leftover pixels beside it
                        (previously wrapping into an illegibly narrow
                        multi-line circle, #475 N3). min-w-0 + break-words
                        on the button lets even a single long compound
                        Icelandic word wrap rather than setting the column's
                        width floor. */}
                    <div className="flex flex-wrap items-center gap-1 min-w-0">
                      {/* Ticket #467 — native, keyboard-focusable selection
                          control. No own onClick: a native button's click
                          (from mouse, tap, or a browser's own Enter/Space
                          activation) bubbles up to this unchanged `tr`
                          handler, so every activation path still produces
                          exactly one onSelectSite call and one
                          weekly_ranking_site_clicked event, never two. The
                          button's accessible name is its own visible text
                          (the site name itself — trivially label-in-name
                          compliant); the existing `selectOnMap` hint is
                          attached separately via `title`, not folded into
                          the name. */}
                      <button
                        type="button"
                        title={t?.("selectOnMap")}
                        className="rounded text-left font-medium text-slate-800 hover:underline focus-ring dark:text-slate-100 break-words min-w-0"
                      >
                        {item.site.name}
                      </button>

                      {idx === 0 && (
                        <span className="inline-flex items-center leading-none rounded-full px-2 py-0.5 text-[11px] font-medium bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200">
                          {t?.("top5BestOverallThisWeek") ?? "Best overall this week"}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-1.5 py-2 md:px-3 text-right text-slate-600 dark:text-slate-300">
                    {item.dist == null
                      ? "—"
                      : `${formatNumber(convertDistanceKm(item.dist, units), 1)} ${
                          DIST_UNIT_LABEL[units]
                        }`}
                  </td>
                  <td className="px-1.5 py-2 md:px-3 text-right">
                    <span
                      className={`pill-pop inline-flex items-center justify-center px-2 py-0.5 rounded-full text-xs font-semibold ${scorePillClass(
                        item.score
                      )}`}
                      title={`${t?.("weeklyScore")}: ${item.score} / 70`}
                    >
                      {item.score}
                    </span>
                  </td>
                </tr>
              ))}

              {lockedTop.map((item, i) => {
                const rank = visibleCount + i + 1;
                return (
                  <tr
                    key={`locked-${item.site.id}`}
                    className="cursor-not-allowed opacity-80"
                    title={t?.("seePro") ?? "See Pro"}
                    onClick={(e) => e.preventDefault()}
                  >
                    <td className="px-1.5 py-2 md:px-3 text-center font-semibold text-slate-700 dark:text-slate-200">
                      {rank}
                    </td>
                    <td className="px-1.5 py-2 md:px-3 font-medium text-slate-800 dark:text-slate-100">
                      <span className="inline-flex items-center gap-2">
                        <span className="opacity-70">
                          🔒 {t?.("lockedPro") ?? "Available in Pro"}
                        </span>
                      </span>
                    </td>
                    <td className="px-1.5 py-2 md:px-3 text-right text-slate-600 dark:text-slate-300">—</td>
                    <td className="px-1.5 py-2 md:px-3 text-right">
                      <span className="inline-flex items-center justify-center px-2 py-0.5 rounded-full text-xs font-semibold opacity-60 border border-slate-300 dark:border-slate-600">
                        —
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          </div>

          {/* Ticket #475 (R1 correction) — ScoreLegend.jsx itself is outside
              this lot's allowed edit surface (do not edit it directly, per
              the scope clarification). At the enlarged-text simulation,
              doubled rem-based padding/margins leave the legend's own
              five-item flex rows narrower than their un-wrapped content,
              clipping the last label/tick against this card's outer
              overflow-hidden. A narrowly scoped wrapper override (flex-wrap
              on exactly its two `.flex.justify-between` rows) lets them
              wrap onto a second line instead — legend VALUES/ORDER/COLORS
              are untouched; only row wrapping changes, from here. */}
          <div className="[&_.flex.justify-between]:flex-wrap [&_.flex.justify-between]:gap-x-2 [&_.flex.justify-between]:gap-y-0.5">
            <ScoreLegend t={t} />
          </div>
        </div>
      )}

      <div className="mt-3 text-xs text-slate-500 dark:text-slate-300">{t?.("sortedBy")}</div>

      {/* Ticket #471 — essential weekly-score meaning/max must not depend on
          hover. One shared native <details>/<summary> OUTSIDE the table/
          <tr> (so no event reaches the row click handler), reachable by
          touch and by keyboard (Tab -> Enter/Space, native semantics) with
          a visible focus ring. The pill itself keeps its bare integer text
          node (existing assertions/zero-as-genuine-zero depend on it); the
          "/ 70" reference lives in the column header instead. Copy is
          deliberately narrow: what higher/lower means, and the actual
          window/max the code computes (up to 7 loaded days, not a
          guaranteed complete week) — see V1 in approved-prompt-v1.md. */}
      <details className="mt-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/60 dark:bg-slate-900/40 px-3 py-2">
        <summary className="cursor-pointer select-none rounded text-xs font-semibold text-slate-700 dark:text-slate-200 focus-ring">
          {t?.("weeklyScoreExplainTitle") ?? "What does this score mean?"}
        </summary>
        <div className="mt-2 text-xs text-slate-600 dark:text-slate-300 space-y-2 leading-relaxed">
          <p>{t?.("weeklyScoreExplainMeaning")}</p>
          <p>{t?.("weeklyScoreExplainWindow")}</p>
        </div>
      </details>

      <hr />

      {/* ✅ CTA / Status */}
      {isManualOnly ? (
        <div className="mt-3 rounded-xl border border-slate-200 dark:border-slate-700 p-3 text-sm">
          <div className="font-semibold">{t?.("proActiveManual") ?? "Temporary Pro access"}</div>

          {manualUntil && (
            <div className="text-slate-600 dark:text-slate-300">
              {t?.("proManualUntil") ?? "Access until"}{" "}
              <span className="font-semibold">
                {new Date(manualUntil).toLocaleDateString(lang === "is" ? "is-IS" : "en-US", {
                  year: "numeric",
                  month: "short",
                  day: "2-digit",
                })}
              </span>
            </div>
          )}

          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {t?.("proManualHint") ?? "This is a temporary access grant, not a paid subscription."}
          </div>
        </div>
      ) : isPro ? (
        <div className="mt-3 rounded-xl border border-slate-200 dark:border-slate-700 p-3 text-sm">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="font-semibold">{t("proActive")}</div>

              {showProUntil && (
                <div className="text-slate-600 dark:text-slate-300">
                  {t("proUntil")}{" "}
                  <span className="font-semibold">
                    {new Date(proUntil).toLocaleDateString(lang === "is" ? "is-IS" : "en-US", {
                      year: "numeric",
                      month: "short",
                      day: "2-digit",
                    })}
                  </span>
                </div>
              )}

              {/* Ticket #473 — ranking-local hint: names what the billing
                  portal actually shows (payments/invoices/payment details,
                  evidenced by api/billing-portal.js's own no-subscription_ids
                  session request), never a promised "manage subscription"
                  function the general overview link isn't established to
                  offer for every paid user. The shared proManageHint key
                  above is unchanged for other surfaces. */}
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {t?.("weeklyRankingBillingPortalHint") ?? "View payments and invoices and update payment details."}
              </div>
            </div>

            {/* Ticket #473 — the visible label now names the destination
                ("Open billing portal"/"Opna greiðslusíðu") instead of the
                ambiguous shared "Manage" action, matching its own visible
                text, accessible name and title. focus-ring added (this
                button previously relied only on the browser default). */}
            <button
              type="button"
              onClick={() => typeof onManageSubscription === "function" && onManageSubscription()}
              className="
                px-3 py-2 rounded-xl text-sm font-semibold
                border border-slate-300 bg-white text-slate-900
                hover:bg-slate-50
                dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800
                focus-ring
              "
              title={t?.("billingPortal") ?? "Billing portal"}
            >
              {t?.("weeklyRankingOpenBillingPortal") ?? "Open billing portal"}
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={handleCtaClick}
          className="
            mt-3 w-full inline-flex flex-col items-center justify-center gap-1
            rounded-2xl px-4 py-3 text-sm font-semibold
            bg-emerald-600 text-white
            shadow-sm shadow-emerald-600/20
            hover:bg-emerald-500 hover:shadow-md
            active:translate-y-[1px]
            focus:outline-none focus:ring-2 focus:ring-emerald-400/60
            dark:bg-emerald-500 dark:hover:bg-emerald-400
          "
          title={
            isMonthly
              ? (t?.("pricingMonthlyUpgradeHint") ?? "Upgrade to yearly")
              : (t?.("weeklyRankingUpgradeCta") ?? "Sjá fleiri bestu staði með Pro")
          }
          aria-label={
            isMonthly
              ? (t?.("pricingCtaUpgradeToYearly") ?? "Upgrade to Yearly")
              : (t?.("weeklyRankingUpgradeCta") ?? "Sjá fleiri bestu staði með Pro")
          }
        >
          <span className="inline-flex items-center gap-2">
            <span aria-hidden>✨</span>
            <span>{getProLabel()}</span>
            <span className="opacity-90" aria-hidden>
              →
            </span>
          </span>

          <span className="text-xs font-normal opacity-95">
            {isMonthly
              ? (t?.("pricingMonthlyUpgradeHint") ?? "You can upgrade to yearly any time.")
              : (t?.("weeklyRankingUpgradeBody") ??
                "Sjá fleiri af bestu tjaldsvæðunum og fá vindátt og skjólstuðul til að velja rólegri stað.")}
          </span>
        </button>
      )}

      {/* Wind + Shelter section gated via feature matrix */}
      <div className="mt-3 rounded-xl border border-slate-200 dark:border-slate-700 p-3">
        <div className="text-sm font-semibold mb-2">{t("windDirectionShelterTitle")}</div>

        {/* Ticket #469 (step 2) — Pro already sees real values below, so
            the Free-only "unlock/open" wording (windDirectionShelterSubtitle
            — IS literally says "Opnaðu..."/"Open...") would address static
            data as a nonexistent control; Pro gets a purely descriptive
            line instead. The redundant hardcoded Icelandic-only Pro sales
            sentence that used to sit here (shown even to Pro/EN users) is
            removed rather than translated — it only ever repeated what the
            subtitle below already says. */}
        <div className="text-xs text-slate-600 dark:text-slate-300 mb-2">
          {isPro ? t("weeklyRankingWindShelterProSubtitle") : t("windDirectionShelterSubtitle")}
        </div>

        {/* Ticket #469 (C1) — identifies which site's forecast this is, or
            says plainly that it's still updating, rather than ever
            pairing the newly selected site's name with another site's
            stale values. */}
        {isPro && selectedSiteName && selectedSiteForecastMatches && (
          <div className="text-xs text-slate-500 dark:text-slate-400 mb-3">
            {interpolate(t("weeklyRankingWindShelterForSite"), { site: selectedSiteName })}
          </div>
        )}
        {isPro && !selectedSiteForecastMatches && (
          <div className="text-xs text-slate-500 dark:text-slate-400 mb-3">
            {t("weeklyRankingWindShelterUpdating")}
          </div>
        )}

        <div className="grid gap-2">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span aria-hidden>🧭</span>
              <span className="text-sm">{t("windLabel")}</span>
            </div>

            <RequireFeature
              feature="windDirection"
              entitlements={entitlements}
              fallback={lockedWind}
            >
              {windDisplay}
            </RequireFeature>
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span aria-hidden>🛡️</span>
              <span className="text-sm">{t("shelterLabel")}</span>
            </div>

            <RequireFeature
              feature="shelterIndex"
              entitlements={entitlements}
              fallback={lockedShelter}
            >
              {shelterDisplay}
            </RequireFeature>
          </div>
        </div>

        {/* Ticket #469 (C2/C4) — essential meaning as always-reachable
            visible text (native <details>, works on tap/Enter/Space, same
            accessible disclosure pattern as ScoreExplanation.jsx), never
            title-only. Shown for both tiers: Free can still read what the
            Pro feature actually means before upgrading. */}
        <details className="mt-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/60 dark:bg-slate-900/40 px-3 py-2">
          <summary className="cursor-pointer select-none text-xs font-semibold text-slate-700 dark:text-slate-200">
            {t("weeklyRankingWindShelterExplainTitle")}
          </summary>
          <div className="mt-2 text-xs text-slate-600 dark:text-slate-300 space-y-2 leading-relaxed">
            <p>{t("weeklyRankingWindShelterExplainWind")}</p>
            <p>{t("weeklyRankingWindShelterExplainIndex")}</p>
            <p>{t("weeklyRankingWindShelterExplainPeriod")}</p>
          </div>
        </details>
      </div>

      </div>
    </div>
  );
}
