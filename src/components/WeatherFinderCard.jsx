// src/components/WeatherFinderCard.jsx
const MODE_ICON = { calmest: "🌫️", warmest: "🔥", driest: "💧" };

function interpolate(template, vars) {
  if (typeof template !== "string") return "";
  let out = template;
  for (const [k, v] of Object.entries(vars || {})) {
    out = out.replaceAll(`{${k}}`, String(v));
  }
  return out;
}

// Ticket #444 — "warmest" mode's metric is presentation-only completeness
// gating on top of the UNCHANGED engine metrics.avgTemp: a complete window
// still shows that same number; an incomplete one shows "Insufficient
// data" instead, never a 0-coerced value. `completeness` is built by the
// parent from the same sites/options.days used for ranking (never derived
// here from `result`, since the ranked array itself drops forecast rows).
//
// Correction v4 (J4 compliance) — the numeric value requires BOTH
// `complete === true` AND a valid positive-integer `windowLength`. A
// `complete: true` with a missing/malformed `windowLength` is itself
// malformed metadata (we would be showing a number for a period we cannot
// honestly state) and must also fail closed to "Insufficient data" — not
// just absent metadata as the v3 round treated it. The period line is
// omitted whenever `windowLength` isn't valid, regardless of `complete`.
function getWarmestDisplay({ result, completeness, isImperial, t }) {
  const windowLength =
    Number.isInteger(completeness?.windowLength) && completeness.windowLength > 0
      ? completeness.windowLength
      : null;

  const periodLine =
    windowLength != null
      ? interpolate(t("weatherFinderPeriodLine"), { n: windowLength })
      : null;

  if (completeness?.complete === true && windowLength != null) {
    const val = isImperial
      ? `${((result.metrics.avgTemp * 9) / 5 + 32).toFixed(0)}°F`
      : `${result.metrics.avgTemp.toFixed(1)}°C`;
    return { line: `${val} — ${t("weatherFinderWarmestLabel")}`, periodLine };
  }

  return { line: t("weatherFinderInsufficientData"), periodLine };
}

// Ticket #461 — same completeness-gated pattern as getWarmestDisplay above,
// for "calmest": the engine's unchanged metrics.avgWind (weatherFinderRanking
// .js's computeMetrics — NOT recomputed here) is only shown alongside a
// verified-complete windMax window (getWindWindowCompleteness, built by the
// parent from the SAME sites/options.days used for ranking); otherwise
// weatherFinderInsufficientData, never a 0-coerced or NaN/Infinity value.
// `completeness.complete` certifies windMax DISPLAY coverage only (wind
// axis alone) — it is intentionally NOT the same check as Calmest's own
// RANKING eligibility (Ticket #518, wind AND gust, see
// weatherFinderRanking.js's isCalmestWindGustEligible/
// partitionCalmestEligibility). Since #518, this function only ever
// receives a `result` that already passed that stricter ranking gate (the
// parent only renders ranked cards for eligible sites), so the
// "Insufficient data" branch below is effectively unreachable for calmest
// in practice — kept as-is since it is shared code with warmest, which
// still needs it. Sites that fail the ranking gate render via
// WeatherFinderUnrankedRow below instead, never through this function.
function getCalmestDisplay({ result, completeness, isImperial, t }) {
  const windowLength =
    Number.isInteger(completeness?.windowLength) && completeness.windowLength > 0
      ? completeness.windowLength
      : null;

  const periodLine =
    windowLength != null
      ? interpolate(t("weatherFinderPeriodLine"), { n: windowLength })
      : null;

  const avgWind = result?.metrics?.avgWind;
  const validAvgWind = typeof avgWind === "number" && Number.isFinite(avgWind) && avgWind >= 0;

  if (completeness?.complete === true && windowLength != null && validAvgWind) {
    const val = isImperial ? `${(avgWind * 2.237).toFixed(1)} mph` : `${avgWind.toFixed(1)} m/s`;
    return { line: `${val} — ${t("weatherFinderAvgWind")}`, periodLine };
  }

  return { line: t("weatherFinderInsufficientData"), periodLine };
}

// Ticket 415 (#415): only a real, non-empty result.id with a genuinely
// available callback becomes an interactive control — otherwise this stays
// ordinary, non-clickable text (no misleading control, no event). Shared by
// WeatherFinderCard and WeatherFinderUnrankedRow below so both ranked and
// unranked rows select a site through the exact same control, never a
// re-implemented one.
function NameControl({ result, t, onSelect }) {
  const canSelect = typeof onSelect === "function" && !!result?.id;
  // Ticket #475 (W2) — `truncate` clipped itself regardless of how much
  // room the row actually had (RED-confirmed with the long Icelandic
  // fixture at 375px, 640@dsf2 and the text-only simulation, in every
  // mode including Driest). Wrapping (`break-words`, no `truncate`) keeps
  // the full name reachable without hover, a tooltip or a dialog; aria-
  // label/title/onClick/arrow/focus-ring are byte-identical to before.
  return canSelect ? (
    <button
      type="button"
      onClick={() => onSelect(result)}
      title={t("selectOnMap")}
      aria-label={`${result.name} — ${t("selectOnMap")}`}
      className="group flex min-w-0 flex-1 items-center gap-1 rounded text-left text-sm font-medium text-sky-700 hover:text-sky-900 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 dark:text-sky-300 dark:hover:text-sky-100"
    >
      <span className="min-w-0 flex-1 break-words">{result.name}</span>
      <span aria-hidden="true" className="shrink-0 opacity-70 transition-transform group-hover:translate-x-0.5">
        →
      </span>
    </button>
  ) : (
    <div className="min-w-0 flex-1 break-words text-sm font-medium">{result.name}</div>
  );
}

// Ticket #518 (Calmest-only, extended to Warmest/Driest below) — a site
// whose forecast failed the active mode's eligibility gate
// (weatherFinderRanking.js's partitionCalmestEligibility/
// partitionWarmestEligibility/partitionDriestEligibility) never receives a
// rank number, composite score, or ANY numeric metric value — even when
// only one required input is missing and the others are present/complete
// (withholding the number entirely avoids it being mistaken for a ranked-
// complete card, per the approved prompt). Reuses the exact same
// NameControl as ranked cards, so selection/callback behavior is byte-
// identical across every group. `period` is the same weatherFinderPeriodLine
// text ranked cards already show for the same effective window. `reason`
// defaults to Calmest's own existing, unchanged string — Warmest/Driest
// callers pass the new generic mode-accurate reason instead (#518).
export function WeatherFinderUnrankedRow({ result, period, reason, t, onSelect }) {
  // Same responsive name/metric-column split as the ranked calmest/warmest
  // card (flex-col below `sm`, flex-row at `sm`+): the reason text is not
  // short ("Missing wind or gust data for this period" / its IS equivalent)
  // and does not wrap on its own — without this split it can squeeze
  // NameControl down to zero width on a narrow phone viewport instead of
  // wrapping to its own line underneath.
  return (
    <div className="flex flex-col gap-1.5 rounded-lg px-3 py-2.5 odd:bg-slate-50 odd:dark:bg-slate-800/40 sm:flex-row sm:items-center sm:gap-3">
      <div className="flex min-w-0 items-center gap-3 sm:flex-1">
        <div className="w-5 shrink-0" aria-hidden="true" />
        <NameControl result={result} t={t} onSelect={onSelect} />
      </div>
      <div className="pl-8 text-left text-xs text-slate-400 dark:text-slate-500 sm:max-w-[55%] sm:shrink-0 sm:pl-0 sm:text-right">
        <div>{reason ?? t("weatherFinderCalmestUnrankedReason")}</div>
        {period && <div className="text-[11px] leading-tight">{period}</div>}
      </div>
    </div>
  );
}

export default function WeatherFinderCard({ result, rank, mode, units, t, onSelect, completeness }) {
  const isImperial = units === "imperial";

  let metricString;
  let periodLine = null;
  let metricTestId = null;
  if (mode === "calmest") {
    const display = getCalmestDisplay({ result, completeness, isImperial, t });
    metricString = display.line;
    periodLine = display.periodLine;
    metricTestId = "weather-finder-calmest-metric";
  } else if (mode === "warmest") {
    const display = getWarmestDisplay({ result, completeness, isImperial, t });
    metricString = display.line;
    periodLine = display.periodLine;
    metricTestId = "weather-finder-warmest-metric";
  } else {
    const n = result.metrics.rainDays;
    const label = n === 1 ? t("weatherFinderRainDay") : t("weatherFinderRainDays");
    metricString = `${n} ${label}`;
  }

  const nameControl = <NameControl result={result} t={t} onSelect={onSelect} />;

  // driest: #444/#461 preserved this exact single-row markup, but #475
  // (W1/W2) demonstrated a real defect — the single `flex` row squeezed
  // `NameControl` down and its `truncate` span clipped long names (RED-
  // confirmed with the long Icelandic fixture at 375px, 640@dsf2 and the
  // text-only simulation). #475's owner authorization explicitly permits
  // a presentation-only responsive fix once a defect is shown (never a
  // metric/eligibility change) — this now uses the SAME flex-col-below-
  // sm / flex-row-at-sm+ split Calmest/Warmest already use, giving the
  // metric its own line below `sm` instead of forcing the name to share
  // space with a `shrink-0` metric. `metricString`/`rank`/`nameControl`
  // and their values are completely unchanged.
  if (mode === "driest") {
    return (
      <div className="flex flex-col gap-1.5 rounded-lg px-3 py-2.5 odd:bg-slate-50 odd:dark:bg-slate-800/40 sm:flex-row sm:items-center sm:gap-3">
        <div className="flex min-w-0 items-center gap-3 sm:flex-1">
          <div className="w-5 shrink-0 text-center text-xs font-bold text-slate-400 dark:text-slate-500">
            {rank}
          </div>
          {nameControl}
        </div>
        <div className="pl-8 text-left text-sm text-slate-600 dark:text-slate-300 sm:max-w-[55%] sm:shrink-0 sm:pl-0 sm:text-right">
          <span className="mr-1 text-xs" aria-hidden="true">{MODE_ICON[mode]}</span>{metricString}
        </div>
      </div>
    );
  }

  // calmest/warmest (warmest: correction v4, R1; desktop alignment fixed in
  // v5, R3; #461 explicitly authorizes reusing this same responsive
  // name/metric/period layout for calmest's new honest wind label/period) —
  // the metric/period block no longer shares a row with the name below
  // `sm`: it drops to its own full-width line underneath, so the name
  // control keeps real width to render in (previously `max-w-[55%]` on the
  // metric block squeezed the name down to a handful of visible characters
  // on a 320-375px phone). At `sm` and above this lays out like before
  // (name + metric side by side, metric right-aligned and capped at 55%) —
  // `min-w-0 sm:flex-1` on the name wrapper is what actually makes it grow
  // to fill the row at `sm`+, pushing the metric block to the right edge;
  // v4 omitted this, so the metric block merely sat beside a
  // natural-width name instead of being right-aligned (Jonesy's R3).
  return (
    <div className="flex flex-col gap-1.5 rounded-lg px-3 py-2.5 odd:bg-slate-50 odd:dark:bg-slate-800/40 sm:flex-row sm:items-center sm:gap-3">
      <div className="flex min-w-0 items-center gap-3 sm:flex-1">
        <div className="w-5 shrink-0 text-center text-xs font-bold text-slate-400 dark:text-slate-500">
          {rank}
        </div>
        {nameControl}
      </div>
      <div
        data-testid={metricTestId}
        className="pl-8 text-left text-sm text-slate-600 dark:text-slate-300 sm:max-w-[55%] sm:shrink-0 sm:pl-0 sm:text-right"
      >
        <div>
          <span className="mr-1 text-xs" aria-hidden="true">{MODE_ICON[mode]}</span>{metricString}
        </div>
        {periodLine && (
          <div className="text-[11px] leading-tight text-slate-400 dark:text-slate-500">
            {periodLine}
          </div>
        )}
      </div>
    </div>
  );
}
