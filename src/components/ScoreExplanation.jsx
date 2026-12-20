import React from "react";

// Ticket #439 — "What does the assessment mean?" disclosure. All visible
// prose lives in stable i18n keys (translations.common.js); the strings
// below are last-resort EN fallbacks only (same pattern as the rest of
// this codebase), not a second source of copy. Content/placement rules are
// bounded by the approved prompt: existing current behavior only, no new
// scoring/threshold/recommendation claims. Reused at both the forecast
// table and the Route Planner entrypoints — keep this the single
// component (do not fork per-caller copies).
const CLASS_BOUNDARIES = [
  { key: "best", fallback: "Best", min: "9" },
  { key: "good", fallback: "Good", min: "7" },
  { key: "ok", fallback: "Ok", min: "4" },
  { key: "fair", fallback: "Fair", min: "1" },
];

export default function ScoreExplanation({ t }) {
  const tt = (key, fallback) => t?.(key) || fallback;

  const blocks = [
    {
      heading: tt("scoreExplanationWhatHeading", "What the score means"),
      body: tt(
        "scoreExplanationWhatBody",
        "Each day's score (0\u201310) estimates camping comfort from the forecast \u2014 temperature, wind and gusts, rain, season, and shelter where the app has that input. It is not a wind reading, a probability, or an official warning. Trip planning compares an uncapped version of the same score; a day missing wind/gust data shows \u201c\u2014\u201d, never 0."
      ),
    },
    {
      heading: tt("scoreExplanationClassesHeading", "Classes and wind/gust figures"),
      body: tt(
        "scoreExplanationClassesBody",
        "The wind/gust shown elsewhere as today's forecast maximum can differ from the (sometimes time-weighted) figure the score itself uses. A good score can still come with a high-wind caution or a blocked move suggestion \u2014 neither is an official warning, and this is camping comfort, not road risk."
      ),
      footer: (
        <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
          {CLASS_BOUNDARIES.map((c) => `${tt(c.key, c.fallback)} \u2265${c.min}`).join(" \u00b7 ")}
          {" \u00b7 "}
          {tt("bad", "Bad")}
        </p>
      ),
    },
    {
      heading: tt("scoreExplanationDistanceHeading", "Minimum difference and distance"),
      body: tt(
        "scoreExplanationDistanceBody",
        "A move suggestion needs a real points gain across several days, not a fixed temperature or wind change \u2014 and the bar rises with distance: nearby sites need only a small average gain, farther ones need clearly more. When your current site has weather cautions the other site avoids, a smaller gain can be enough, even farther away. A thin one-day edge is not enough on its own. Shown distances are straight-line, not driving distance."
      ),
    },
    {
      heading: tt("scoreExplanationShelterHeading", "Shelter"),
      body: tt(
        "scoreExplanationShelterBody",
        "Shelter is handled differently depending on where you see it. Trip planning can add a small bonus only when a campsite has shelter data on file; the main table never does. A separate Pro \u201cShelter index\u201d estimates average wind and direction stability \u2014 it is not part of any score. Missing shelter data is not a measured, unsheltered site."
      ),
    },
    {
      heading: tt("scoreExplanationTotalsHeading", "Totals differ by view"),
      body: tt(
        "scoreExplanationTotalsBody",
        "The table's total adds up each shown day's score (unavailable if any day is missing). Trip planning's multi-day total is a weighted average favoring the nearest days, with a safeguard if one day scores very low \u2014 neither is a single day's 0\u201310 figure."
      ),
    },
    {
      heading: tt("scoreExplanationAdviceHeading", "Our own suggestion, not a safety check"),
      body: tt(
        "scoreExplanationAdviceBody",
        "Stay/move/consider is this app's own suggestion, not a certified travel-safety check \u2014 unknown road risk is never shown as low, and \u201cnot enough data\u201d is never shown as stay. For official weather warnings, see the separate source note where it appears. Tent, caravan and RV needs can differ; the app does not provide a vehicle-specific safety assessment."
      ),
    },
  ];

  return (
    <details className="mt-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/60 dark:bg-slate-900/40 px-3 py-2">
      <summary className="cursor-pointer select-none text-xs font-semibold text-slate-700 dark:text-slate-200">
        {tt("scoreExplanationTitle", "What does the assessment mean?")}
      </summary>

      <div className="mt-3 text-xs text-slate-600 dark:text-slate-300 space-y-4 leading-relaxed">
        {blocks.map((b) => (
          <div key={b.heading}>
            <div className="font-semibold text-slate-700 dark:text-slate-200">{b.heading}</div>
            <p className="mt-0.5">{b.body}</p>
            {b.footer ?? null}
          </div>
        ))}
      </div>
    </details>
  );
}
