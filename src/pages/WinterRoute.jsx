// src/pages/WinterRoute.jsx
//
// Ticket #486 — winter road + forecast page. Standalone route (own Footer,
// like NorthernLightsLanding.jsx), no login/paywall. Ticket #491 added a
// second route (Rauðavatn–Borgarnes) selectable via a native IS/EN
// `<select>` on this same page (Rauðavatn–Vík stays the default/unchanged
// entrypoint) — fetches /api/winter-route (optionally `?routeId=...`) once
// per selected route, never once-per-mount; see the routeId effect below.
// Hour selection is purely local (no new network request per selection),
// and the list of selectable hours is re-filtered every time the clock
// ticks past one (checked once a minute) without any refetch, so past
// hours simply drop out of the picker on their own.
//
// Ticket #493 — replaced the former per-point ETA model (a distance +
// assumed-speed estimate deciding which fetched hourly slot each point's
// own card showed, plus a ±2h departure-time comparison) with ONE shared
// selected forecast hour (`effectiveHour`, computed at render time below)
// looked up directly in every point's own `hours` array via an exact
// `indexOf` — no distance, no ETA, no per-point time, no arrival-time
// display. `winterRouteEta.js`/`winterRouteComparison.js` and their tests
// were removed entirely (zero remaining consumers once ForecastCard/
// RouteSummary switched to the direct lookup) rather than left dead.

import { useEffect, useMemo, useRef, useState } from "react";
import { Helmet } from "react-helmet-async";
import Footer from "../components/Footer";
import Header from "../components/Header";
import ServiceNav from "../components/ServiceNav";
import { WeatherIcon } from "../components/WeatherIcon";
import { usePageRouteProps } from "../hooks/usePageRouteProps";
import { useThemeClass } from "../hooks/useThemeClass";
import { resolveWeatherPresentation, isDaytimeHour } from "../lib/weatherPresentation";
import {
  SEGMENT_CATEGORY_LABEL_KEY,
  formatDecimal,
  formatValidatedUtcTimestamp,
  cacheAgeMinutesDisplay,
  hourOfDayFromHourString,
  flaggedRoadSegments,
  roadOverviewIsConfirmedClear,
  staleOldUniformity,
  shortenWinterRoutePointLabel,
  formatWinterRouteHourFull,
  formatWinterRouteHourValueText,
  winterRouteTimeSliderMarks,
  winterRouteNoticeStatusPresentation,
  winterRouteNoticeDisplayText,
  winterRouteSurfaceLabelForPill,
  winterRouteGroupCountText,
} from "../lib/winterRoutePresentation";
import {
  groupRoadRuns,
  visibleItemsForFlaggedView,
  countSectionsWithActiveNotices,
  openGroupIdsFor,
  reconcileOpenGroups,
  toggleOpenGroup,
} from "../lib/winterRoadRuns";
import { winterRouteSurfaceDisplayCategory, winterRouteUnknownAdditionCode } from "../lib/winterRouteRoadConditionCodes";
import WinterRouteMap from "./WinterRouteMap";
import WinterRouteEndpointPicker from "./WinterRouteEndpointPicker";
import { useWinterRouteEndpointSelection } from "../hooks/useWinterRouteEndpointSelection";
import {
  WINTER_ROUTE_OPTIONS,
  DEFAULT_WINTER_ROUTE_ID,
  resolveDirectPairRouteId,
} from "../lib/winterRouteRoutes";
import {
  WINTER_ROUTE_PLACES,
  WINTER_ROUTE_GROUP_RING,
  WINTER_ROUTE_GROUP_WESTFJORDS,
  WINTER_ROUTE_GROUP_OTHER,
  WINTER_ROUTE_GROUP_GENERAL,
  isKnownWinterRoutePlaceId,
  winterRoutePlaceName,
  winterRoutePlaceMatchesSearch,
} from "../lib/winterRoutePlaces";
import {
  WINTER_ROUTE_OUTCOME,
  classifyWinterRouteGeometryResponse,
  winterRouteHasSelectableOptions,
  winterRouteGeometryOptions,
  winterRouteDisplayVia,
  winterRouteShowsEstimatedConnectorNote,
  winterRouteAccessPointShortFlag,
  winterRouteOptionLabelKey,
} from "../lib/winterRouteGeometryResponse";
import {
  isWinterRouteDataPair,
  isRingOptionPair,
  isRingCompletionPair,
  isBridgePair,
  isMixedRingWestfjordsPair,
  isBorgarnesRingPair,
  isAkranesNetworkPair,
  akranesPairKind,
  identityKindFor,
  isBildudalurPair,
  isValidBildudalurOption,
  isVikPair, isValidVikOption, isGrindavikPair, isValidGrindavikOption, isKefPair, isValidKefOption, isKeflavikPair, isValidKeflavikOption, isHafnarfjordurPair, isValidHafnarfjordurOption, isKopavogurPair, isValidKopavogurOption, isMosfellsbaerPair, isValidMosfellsbaerOption, isLaugarvatnPair, isValidLaugarvatnOption, isFludirPair, isValidFludirOption, isThorlakshofnPair, isValidThorlakshofnOption, isHveragerdiPair, isValidHveragerdiOption, isHvolsvollurPair, isValidHvolsvollurOption, isSkaftafellPair, isValidSkaftafellOption, isKirkjubaejarklausturPair, isValidKirkjubaejarklausturOption, isHofnPair, isValidHofnOption, isDjupivogurPair, isValidDjupivogurOption, isFaskrudsfjordurPair,
  isValidFaskrudsfjordurOption,
  isReydarfjordurPair,
  isValidReydarfjordurOption,
  isEskifjordurPair,
  isValidEskifjordurOption,
  isNeskaupstadurPair,
  isValidNeskaupstadurOption,
  isVopnafjordurPair,
  isValidVopnafjordurOption,
  isThorshofnPair,
  isValidThorshofnOption,
  isRaufarhofnPair,
  isValidRaufarhofnOption,
  isKopaskerPair,
  isValidKopaskerOption,
  isReykjahlidPair,
  isValidReykjahlidOption,
  isHusavikPair,
  isValidHusavikOption,
  isAkureyriPair,
  isValidAkureyriOption,
  isDalvikPair,
  isValidDalvikOption,
  isOlafsfjordurPair,
  isValidOlafsfjordurOption,
  isSiglufjordurPair,
  isValidSiglufjordurOption,
  isVarmahlidPair,
  isValidVarmahlidOption,
  isSaudarkrokurPair,
  isValidSaudarkrokurOption,
  isSkagastrondPair,
  isValidSkagastrondOption,
  isBlonduosPair,
  isValidBlonduosOption,
  isHvammstangiPair,
  isValidHvammstangiOption,
  isDrangsnesPair,
  isValidDrangsnesOption,
  isReykholarPair,
  isValidReykholarOption,
  isThingeyriPair,
  isValidThingeyriOption,
  isBolungarvikPair,
  isValidBolungarvikOption,
  isSudavikPair,
  isValidSudavikOption,
  isSnaefellsnesPair,
  isValidSnaefellsnesOption,
} from "./winterRoutePairClassification";

// Ticket #502 — "Velja staði" default pre-filled pair (the existing ring-
// pilot MVP short route), never auto-requested on mount (P1a): only
// "Sýna leið" fires the first /api/winter-route-geometry request.
const DEFAULT_GEOMETRY_FROM = "reykjavik-raudavatn";
const DEFAULT_GEOMETRY_TO = "selfoss";

// Ticket #492, direct-flow, C1 -- places the geometry endpoint has no
// knowledge of at all; a same-id draft for either must be handled
// entirely client-side (see handleSubmit). The original 11 ids are
// deliberately NOT in this set -- they keep using the real geometry
// endpoint's own existing `same_place` classification unchanged.
const WINTER_ROUTE_CLIENT_SAME_PLACE_IDS = new Set(["grindavik", "keflavikurflugvollur-kef", "keflavik", "hafnarfjordur", "kopavogur", "mosfellsbaer", "laugarvatn", "fludir", "thorlakshofn", "hveragerdi", "hvolsvollur", "skaftafell", "kirkjubaejarklaustur", "hofn", "djupivogur", "faskrudsfjordur", "reydarfjordur", "eskifjordur", "neskaupstadur", "vopnafjordur", "thorshofn", "raufarhofn", "kopasker", "reykjahlid-myvatn", "husavik", "akureyri", "dalvik", "olafsfjordur", "siglufjordur", "varmahlid", "saudarkrokur", "skagastrond", "blonduos", "hvammstangi", "drangsnes", "reykholar", "bildudalur", "vik", "borgarnes", "thingeyri", "bolungarvik", "sudavik", "stykkisholmur", "grundarfjordur", "olafsvik"]);

const VEGAGERDIN_LINKS = {
  is: "https://www.vegagerdin.is/upplysingar-og-utgafa/gagnaveita-vegagerdarinnar/",
  en: "https://www.vegagerdin.is/vegagerdin/gagnasafn/vefthjonustur/terms-and-conditions-for-data-services",
};
const OPEN_METEO_TERMS_LINK = "https://open-meteo.com/en/terms";

const CATEGORY_PILL_CLASS = {
  passable_positive:
    "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200",
  passable_neutral: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200",
  hazard_notice: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200",
  out_of_service: "bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200",
  impassable: "bg-orange-100 text-orange-800 dark:bg-orange-900/40 dark:text-orange-200",
  closed: "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-200",
  unknown_unclassified: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
};

function categoryPillClass(category, positiveStyleEligible) {
  if (category === "passable") return CATEGORY_PILL_CLASS[positiveStyleEligible ? "passable_positive" : "passable_neutral"];
  return CATEGORY_PILL_CLASS[category] || CATEGORY_PILL_CLASS.unknown_unclassified;
}

function useNowTicking(intervalMs = 60000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}

// Ticket #503, P3(b) — `edgeSegmentNote` is an optional extra line (never
// passed by the existing Vík/Borgarnes callers, so their own rendering
// stays byte-identical): a short-section caveat so a closure/notice on a
// section carrying under 1% of the route's own total length never reads
// as the whole route's own status.
// Ticket #492, round 3 (UX priority), P3(vi) -- an optional `compact` prop
// (default false/undefined = byte-identical to before, so the legacy
// view and every existing caller that doesn't pass it are untouched):
// when true, a description line that says exactly the same thing as the
// category pill above it (e.g. "Greiðfært" pill + "Greiðfært" own
// description) is suppressed, since showing the identical word twice in
// one card is the literal duplication req2 names. A description that
// says something ELSE is still shown either way.
function SegmentRow({ segment, t, lang, edgeSegmentNote = null, compact = false, hideStaleOldBadges = false }) {
  const name = lang === "en" ? segment.nameEn : segment.nameIs;
  // Ticket #492, direct-flow, P6 -- the pill shows the SURFACE's own
  // category when a known surface was only pulled to "unknown" by an
  // unrelated unclassified point notice (see winterRouteSurfaceDisplayCategory's
  // own doc comment for the full three-way split). `positiveStyleEligible`
  // is left untouched -- it already reflects the backend's own composite
  // category, so a swapped-to-"passable" display here still renders
  // neutral, never green, while an unresolved notice is still present.
  const displayCategory = winterRouteSurfaceDisplayCategory(segment);
  const pillClass = categoryPillClass(displayCategory, segment.positiveStyleEligible);
  const categoryLabel = t(SEGMENT_CATEGORY_LABEL_KEY[displayCategory] || SEGMENT_CATEGORY_LABEL_KEY.unknown_unclassified);
  // Ticket #508 (M1) -- a known surface condition IS the pill's meaning
  // ("Hálkublettir"), never the generic "Aðgát – tilkynning" category label
  // (which read like a notice even when the row has none). Presentation
  // only: classification/normalization above is untouched. null = keep the
  // category label and description line exactly as before.
  const surfaceLabel = winterRouteSurfaceLabelForPill(segment, displayCategory, lang);
  const pillText = surfaceLabel ?? categoryLabel;
  // Ticket #492, direct-flow round 2, R4(1)/V4 -- an ambiguous segment's
  // own `astandLysing` is just ONE of the contradictory duplicate rows'
  // own text; presenting it as the segment's real surface description
  // would misrepresent a genuinely unresolved conflict as known. Shown
  // instead of (never alongside) the normal description, for every
  // ambiguous segment regardless of its composite category -- including
  // a real closure (V4(1): the closure's own PILL is untouched, since
  // winterRouteSurfaceDisplayCategory never touches a non-"unknown"
  // composite; only this description line changes).
  const description = segment.ambiguous
    ? t("winterRouteConflictingRoadData")
    : lang === "en" ? segment.astandLysingEn : segment.astandLysing;
  // The surface text already is the pill: never repeat the same meaning in
  // the description line (#508 M1).
  const descriptionIsRedundant = surfaceLabel !== null || (compact && !segment.ambiguous && description === categoryLabel);
  // V4(2) -- shown by default (never behind a control), as plain text;
  // null for an ambiguous segment or a known/missing AstandVidbotaruppl.
  const unknownAdditionCode = winterRouteUnknownAdditionCode(segment);

  return (
    <li className="rounded-xl border border-slate-200/70 bg-white/70 px-3 py-2 dark:border-slate-800/70 dark:bg-slate-900/70">
      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
        <span className="font-medium text-slate-800 [overflow-wrap:anywhere] dark:text-slate-100">{name}</span>
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${pillClass}`}>{pillText}</span>
      </div>

      {edgeSegmentNote ? <p className="mt-1 text-xs font-medium text-amber-700 dark:text-amber-300">{edgeSegmentNote}</p> : null}

      {!segment.segmentDataAvailable ? (
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{t("winterRouteSegmentDataUnavailable")}</p>
      ) : (
        <>
          {description && !descriptionIsRedundant ? <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{description}</p> : null}
          {unknownAdditionCode ? (
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              {t("winterRouteUnknownAdditionCode").replace("{code}", unknownAdditionCode)}
            </p>
          ) : null}
          {!hideStaleOldBadges ? (
            <div className="mt-1 flex flex-wrap gap-2 text-xs text-slate-500 dark:text-slate-400">
              {segment.export?.isStale ? <span>{t("winterRouteExportStale")}</span> : null}
              {segment.registration?.isOld ? <span>{t("winterRouteRegistrationOld")}</span> : null}
            </div>
          ) : null}
        </>
      )}

      {segment.notices?.length > 0 ? (
        <div className="mt-2 border-t border-slate-200/60 pt-1.5 dark:border-slate-800/60">
        {/* Ticket #508 (R-D1) -- a compact VISIBLE label so real notices are
            told apart from the surface condition above; the list is named by
            it for screen readers. Notice text and validity stay visible. */}
        <p id={`winter-route-notices-${segment.idButur}`} className="text-xs font-semibold text-slate-700 dark:text-slate-200">
          {segment.notices.length === 1 ? t("winterRouteNoticeLabelOne") : t("winterRouteNoticeLabelMany")}
        </p>
        <ul aria-labelledby={`winter-route-notices-${segment.idButur}`} className="mt-0.5 space-y-1">
          {segment.notices.map((notice) => {
            // Round 3 (R5-1): an expired ALLUR_AKSTUR_BANN notice gets the
            // prominent, explicit "confirm with Vegagerðin" wording instead
            // of the generic small status line — but ONLY when the segment
            // is not ALSO currently closed via some other active source
            // (category "closed" there already carries its own prominent
            // pill/treatment; this notice individually is still expired and
            // keeps saying so, just without the extra emphasis, since the
            // segment-level closure is what should read as current).
            const { isProminentExpiredClosure, statusKey, showStatusSuffix } = winterRouteNoticeStatusPresentation(notice, segment.category);

            if (isProminentExpiredClosure) {
              return (
                <li
                  key={notice.idPunktur ?? `${segment.idButur}-${notice.astand}`}
                  className="rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-sm font-semibold text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-200"
                >
                  {t("winterRouteExpiredClosureNoticeProminent")}
                </li>
              );
            }

            // R4(3)/V4(3) -- an unclassified (or any) notice without its
            // own lysing/lysingEn text falls back to its raw `astand`
            // code as plain text, rather than rendering blank.
            const noticeText = winterRouteNoticeDisplayText(notice, lang);
            // source.md "Sýna tilkynningar beint" / carried P5 -- an
            // active notice's own "— Tilkynning í gildi" suffix is
            // dropped: the notice is already shown by default (it would
            // not be listed at all otherwise), so repeating "in effect"
            // on every line adds no information. "Útrunnin..."/"Óþekktur
            // gildistími" genuinely carry information (they tell the
            // reader NOT to trust this notice as current) and stay.
            return (
              <li key={notice.idPunktur ?? `${segment.idButur}-${notice.astand}`} className="text-xs text-slate-600 dark:text-slate-300">
                <span className="font-medium">{noticeText}</span>
                {showStatusSuffix ? <> — {t(statusKey)}</> : null}
              </li>
            );
          })}
        </ul>
        </div>
      ) : null}
    </li>
  );
}

// Ticket #508 -- ONE row for a proven run of neighbouring sections that all
// carry the same confirmed condition and nothing else worth a row of its own
// (no notice, closure, gap, unknown ...; see lib/winterRoadRuns.js). The
// shared condition, the first -> last original section name in driving
// order, the count and the shared freshness text are visible while closed;
// every member (full original rows) is one keyboard-operable control away.
function RoadGroupRow({ group, t, lang, expanded, onToggle, hideStaleOldBadges = false }) {
  const first = group.members[0];
  const last = group.members[group.members.length - 1];
  const nameOf = (section) => (lang === "en" ? section.nameEn : section.nameIs);
  const displayCategory = winterRouteSurfaceDisplayCategory(first);
  const pillClass = categoryPillClass(displayCategory, first.positiveStyleEligible);
  const categoryLabel = t(SEGMENT_CATEGORY_LABEL_KEY[displayCategory] || SEGMENT_CATEGORY_LABEL_KEY.unknown_unclassified);
  const surfaceLabel = winterRouteSurfaceLabelForPill(first, displayCategory, lang);
  const pillText = surfaceLabel ?? categoryLabel;
  const description = lang === "en" ? first.astandLysingEn : first.astandLysing;
  const showDescription = surfaceLabel === null && typeof description === "string" && description.trim() !== "" && description !== categoryLabel;
  const count = group.members.length;
  const headingId = `winter-route-group-${first.idButur}-${last.idButur}`;
  const listId = `${headingId}-sections`;
  return (
    <li className="rounded-xl border border-slate-200/70 bg-white/70 px-3 py-2 dark:border-slate-800/70 dark:bg-slate-900/70">
      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
        <span id={headingId} className="font-medium text-slate-800 [overflow-wrap:anywhere] dark:text-slate-100">
          {nameOf(first)}
          <span aria-hidden="true"> → </span>
          <span className="sr-only"> {t("winterRouteGroupRangeTo")} </span>
          {nameOf(last)}
        </span>
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${pillClass}`}>{pillText}</span>
      </div>
      {showDescription ? <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-300">{description}</p> : null}
      {!hideStaleOldBadges ? (
        <div className="mt-0.5 flex flex-wrap gap-2 text-xs text-slate-500 dark:text-slate-400">
          {first.export?.isStale ? <span>{t("winterRouteExportStale")}</span> : null}
          {first.registration?.isOld ? <span>{t("winterRouteRegistrationOld")}</span> : null}
        </div>
      ) : null}
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-slate-500 dark:text-slate-400">{winterRouteGroupCountText(count, lang, t)}</span>
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={listId}
          aria-describedby={headingId}
          aria-label={t(expanded ? "winterRouteGroupHide" : "winterRouteGroupShow").replace("{count}", String(count))}
          onClick={onToggle}
          className="-my-2 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md px-2 text-sm font-medium text-sky-700 hover:text-sky-800 focus-visible:ring-2 focus-visible:ring-sky-600 focus-visible:ring-offset-1 focus-visible:outline-none dark:focus-visible:ring-sky-400 dark:focus-visible:ring-offset-slate-950 dark:text-sky-300 dark:hover:text-sky-200"
        >
          {t(expanded ? "winterRouteGroupHideShort" : "winterRouteGroupShowShort")}
        </button>
      </div>
      <div id={listId}>
        {expanded ? (
          <ol className="mt-2 space-y-2">
            {group.members.map((member) => (
              <SegmentRow key={member.idButur} segment={member} t={t} lang={lang} compact hideStaleOldBadges={hideStaleOldBadges} />
            ))}
          </ol>
        ) : null}
      </div>
    </li>
  );
}

// Ticket #492, round 3 (UX priority), P1(e)/P2 — a single accessible
// combobox per Frá/Til field, replacing the former separate search-input
// + native-<select> pair (no custom combobox framework/dependency).
//
// `query` (the visible typed text) and the confirmed `value` (placeId,
// owned by the parent) are STRICTLY separate: typing alone never commits
// a selection, so a half-typed/ambiguous string can never silently reuse
// a stale confirmed id (P2a). Only a real selection -- mouse/touch click,
// or Enter on a highlighted option -- calls `onChange`. On blur/Escape
// without a fresh selection, the field reverts to its last confirmed
// place's own name (documented choice; the alternative the prompt also
// allowed was a dedicated "missing selection" state, not needed here
// since the field always already holds a valid confirmed id to revert
// to -- there is no "empty" draft state in this form). The swap button
// (P3(d)) needs no separate "swap while mid-edit" branch either: it only
// ever reads/writes the parent's own confirmed draftFrom/draftTo, never a
// field's in-progress `query` text, so a half-typed string is simply
// discarded -- the field's displayed text re-syncs to its (new) confirmed
// place via the effect above the moment `value` itself changes, whether
// or not a blur happened to fire first.
//
// Options carry `data-place-id` (stable, language-independent) alongside
// their ARIA role, and the input itself exposes the confirmed id via
// `data-selected-place-id` -- both test-only hooks, read by nothing in
// the component itself, kept so tests can assert the real confirmed
// selection without depending on display-name text.
function PlaceField({ idPrefix, label, searchLabel, noResultsText, value, onChange, lang, t }) {
  const [query, setQuery] = useState(() => winterRoutePlaceName(value, lang));
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  // `query` always holds the input's own displayed text (including the
  // confirmed place's full name right after opening, before any typing),
  // but filtering by THAT text would hide every other place the instant
  // the field opens. `filtering` tracks whether the user has actually
  // typed since the field opened -- false means "show the complete list",
  // true means "filter by query" -- so opening via focus/click always
  // shows all 11 places (like the old native <select> always did), and
  // only an actual keystroke narrows it.
  const [filtering, setFiltering] = useState(false);

  // Ticket #509 -- select the whole displayed name on the FIRST focus of a
  // session (mouse/touch/Tab), without re-selecting on every later
  // click/render/keystroke within that same session. `inputRef` lets us
  // apply a real DOM selection (React doesn't expose one). The actual
  // selection (`setSelectionRange`) always happens on every focus,
  // including Tab/label-click/programmatic `el.focus()` -- but the
  // one-shot mouseup defense below must NOT always arm.
  //
  // V1 bug (Jonesy result-review, found in real Chromium, not jsdom):
  // arming `selectArmedRef` on every focus meant that after a NON-pointer
  // focus (Tab, a <label> click, `el.focus()`) there is no matching
  // mouseup/touchend to consume it, so the user's NEXT, unrelated click
  // got its mouseup wrongly `preventDefault()`-ed, swallowing the caret
  // move. `pointerDownRef` fixes this: it's set only by `onMouseDown` on
  // THIS input, and consumed (read into `selectArmedRef`, then cleared)
  // the moment `onFocus` runs -- so the defense arms only for the click/
  // tap gesture that is still in flight when focus fires, never for a
  // focus that arrived some other way, and never for a later, separate
  // click. Cleared on `onMouseUp`/`onBlur` too so a click on an
  // already-focused input (no new focus event to consume it) can't leave
  // it armed for some unrelated later focus.
  //
  // No separate touchend defense (A1, removed per Jonesy/Ripley): the
  // real Chromium touch sequence is touchstart -> touchend -> mousedown
  // -> focus -> mouseup -> click -- focus (and thus arming) only happens
  // AFTER touchend, so a touchend handler here could never defend the
  // first tap anyway; the synthesized mousedown/mouseup that follows
  // touchend is what `onMouseDown`/`onMouseUp` already cover.
  const inputRef = useRef(null);
  const selectArmedRef = useRef(false);
  const pointerDownRef = useRef(false);

  // Re-sync the displayed text to the CONFIRMED place whenever it changes
  // from outside this keystroke (a real selection here, or an external
  // reset such as the swap button) -- never a reaction to the user's own
  // typing, since `value` itself doesn't change while typing.
  useEffect(() => {
    setQuery(winterRoutePlaceName(value, lang));
  }, [value, lang]);

  const inputId = `${idPrefix}-input`;
  const listboxId = `${idPrefix}-listbox`;
  const matches = filtering ? WINTER_ROUTE_PLACES.filter((p) => winterRoutePlaceMatchesSearch(p, lang, query)) : WINTER_ROUTE_PLACES;
  const hasNoRealMatches = matches.length === 0;
  const ringPlaces = matches.filter((p) => p.group === WINTER_ROUTE_GROUP_RING);
  const westfjordsPlaces = matches.filter((p) => p.group === WINTER_ROUTE_GROUP_WESTFJORDS);
  // Ticket #493 borgarnes-network, P6 -- Borgarnes's own new group,
  // rendered between Westfjords and Other (see its own render block
  // below) so the general "Connecting places" group reads naturally
  // before the narrower fixed-route-only "Other" group.
  const generalPlaces = matches.filter((p) => p.group === WINTER_ROUTE_GROUP_GENERAL);
  const otherPlaces = matches.filter((p) => p.group === WINTER_ROUTE_GROUP_OTHER);
  const flat = [...ringPlaces, ...westfjordsPlaces, ...generalPlaces, ...otherPlaces];
  const activeOption = activeIndex >= 0 ? flat[activeIndex] : null;

  // Ticket #492, final-controls, F2 -- move the highlighted option into
  // view on every activeOption change, but only via a real DOM node AFTER
  // render (never inside handleKeyDown itself, where the list for the
  // very first ArrowDown doesn't exist yet). Guarded with `?.()` because
  // jsdom has no `Element.prototype.scrollIntoView` at all -- an unguarded
  // call throws and fails unrelated tests the moment typing sets
  // activeIndex to 0. Deliberately skipped while closed, on swap, and on
  // a confirmed-value change -- those never move a highlighted option.
  useEffect(() => {
    if (!open || !activeOption) return;
    const el = document.getElementById(`${idPrefix}-option-${activeOption.id}`);
    el?.scrollIntoView?.({ block: "nearest" });
  }, [open, activeOption, idPrefix]);

  function commit(place) {
    onChange(place.id);
    setQuery(lang === "en" ? place.nameEn : place.nameIs);
    setOpen(false);
    setActiveIndex(-1);
    setFiltering(false);
  }

  function revert() {
    setQuery(winterRoutePlaceName(value, lang));
    setOpen(false);
    setActiveIndex(-1);
    setFiltering(false);
  }

  function handleKeyDown(e) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        setActiveIndex(0);
        return;
      }
      setActiveIndex((i) => Math.min(flat.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (open) setActiveIndex((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter") {
      // Never let Enter submit the surrounding form while an option is
      // highlighted -- only a real commit, never an accidental submit.
      if (open && activeOption) {
        e.preventDefault();
        commit(activeOption);
      } else if (open && !activeOption && (filtering || query !== winterRoutePlaceName(value, lang))) {
        // Ticket #492, final-controls, F1 -- the user has typed something
        // that matches no option (no activeOption to commit), so Enter
        // must not fall through to a native submit carrying the OLD
        // confirmed id while stale/non-matching text sits in the field.
        // Deliberately narrower than "while the list is open": `onFocus`
        // always opens the list (activeIndex -1, filtering false, query =
        // confirmed name), so a field that was only ever focused and never
        // typed in must still submit normally on Enter -- `filtering` (or
        // a query that no longer matches the confirmed name) is what
        // actually distinguishes "typed, no match" from "merely focused".
        e.preventDefault();
      }
    } else if (e.key === "Escape") {
      if (open) {
        e.preventDefault();
        revert();
      }
    }
  }

  function renderOption(p, index) {
    const isActive = index === activeIndex;
    return (
      <div
        key={p.id}
        id={`${idPrefix}-option-${p.id}`}
        role="option"
        aria-selected={p.id === value}
        data-place-id={p.id}
        // Mouse/touch selection fires on mousedown (preventDefault so the
        // input's own blur-revert never runs first and destroys the list
        // before the click lands) -- the actual commit still happens on
        // click, so a drag-off-and-release never selects.
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => commit(p)}
        className={`cursor-pointer px-3 py-2 text-sm ${
          isActive ? "bg-sky-100 dark:bg-sky-900/40" : "hover:bg-slate-50 dark:hover:bg-slate-800"
        }`}
      >
        {lang === "en" ? p.nameEn : p.nameIs}
      </div>
    );
  }

  return (
    <div>
      <label htmlFor={inputId} className="text-sm font-medium text-slate-700 dark:text-slate-200">
        {label}
      </label>
      <div className="relative mt-1">
        <input
          id={inputId}
          ref={inputRef}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-controls={listboxId}
          aria-autocomplete="list"
          aria-activedescendant={open && activeOption ? `${idPrefix}-option-${activeOption.id}` : undefined}
          placeholder={searchLabel}
          value={query}
          data-selected-place-id={value}
          onMouseDown={() => {
            pointerDownRef.current = true;
          }}
          onFocus={() => {
            setOpen(true);
            const el = inputRef.current;
            if (el) el.setSelectionRange(0, el.value.length);
            // Only arm the one-shot mouseup defense when a mousedown on
            // THIS input is what caused this focus (#509 V1 fix) -- see
            // the comment above the refs for why Tab/label/programmatic
            // focus must select the name but never arm it.
            selectArmedRef.current = pointerDownRef.current;
            pointerDownRef.current = false;
          }}
          onMouseUp={(e) => {
            pointerDownRef.current = false;
            if (selectArmedRef.current) {
              selectArmedRef.current = false;
              e.preventDefault();
            }
          }}
          onChange={(e) => {
            selectArmedRef.current = false;
            setQuery(e.target.value);
            setOpen(true);
            setFiltering(true);
            setActiveIndex(0);
          }}
          onKeyDown={handleKeyDown}
          onBlur={() => {
            selectArmedRef.current = false;
            pointerDownRef.current = false;
            if (open) revert();
          }}
          autoComplete="off"
          // Ticket #492 round 3, P2 -- >=16px to avoid iOS Safari's
          // auto-zoom-on-focus for any input under 16px.
          className="block w-full max-w-xs rounded-lg border border-slate-300 bg-white px-3 py-2 text-base focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 dark:border-slate-700 dark:bg-slate-900"
        />
        {open ? (
          <div
            id={listboxId}
            role="listbox"
            aria-label={label}
            // Ticket #492, tab-focus, T1 -- this div has no focusable
            // descendants (options carry no tabindex) but IS a scrollable
            // overflow-auto container once its content overflows
            // max-h-60; Chromium makes such a scroller a real Tab stop in
            // its own right. Tabbing into it then landing on <body> once
            // onBlur's revert() removes it is the measured root cause of
            // the Tab->BODY jump -- tabIndex={-1} removes it from the
            // sequential focus order entirely (mouse/click selection is
            // unaffected; only keyboard Tab stops are in scope here).
            tabIndex={-1}
            className="absolute z-10 mt-1 max-h-60 w-full max-w-xs overflow-auto rounded-lg border border-slate-300 bg-white py-1 shadow-lg dark:border-slate-700 dark:bg-slate-900"
          >
            {hasNoRealMatches ? (
              <div className="px-3 py-2 text-sm text-slate-500 dark:text-slate-400">{noResultsText}</div>
            ) : (
              <>
                {ringPlaces.length > 0 ? (
                  <div role="group" aria-label={t("winterRouteGroupRingLabel")}>
                    {ringPlaces.map((p) => renderOption(p, flat.indexOf(p)))}
                  </div>
                ) : null}
                {westfjordsPlaces.length > 0 ? (
                  <div role="group" aria-label={t("winterRouteGroupWestfjordsLabel")}>
                    {westfjordsPlaces.map((p) => renderOption(p, flat.indexOf(p)))}
                  </div>
                ) : null}
                {generalPlaces.length > 0 ? (
                  <div role="group" aria-label={t("winterRouteGroupGeneralLabel")}>
                    {generalPlaces.map((p) => renderOption(p, flat.indexOf(p)))}
                  </div>
                ) : null}
                {otherPlaces.length > 0 ? (
                  <div role="group" aria-label={t("winterRouteGroupOtherLabel")}>
                    {otherPlaces.map((p) => renderOption(p, flat.indexOf(p)))}
                  </div>
                ) : null}
              </>
            )}
          </div>
        ) : null}
      </div>
      <p role="status" aria-live="polite" className="mt-1 text-xs text-slate-500 dark:text-slate-400">
        {hasNoRealMatches && open ? noResultsText : ""}
      </p>
    </div>
  );
}

// Ticket #502, P5/P6 — the result body for a `geometry_only`/`same_place`
// outcome. Deliberately never renders `lengthNote`/`options[].label`/
// `coordinates`/`slices`/`idButurIds`/`geometryId`/`regionVersion`/
// `datasetVersion` (P5g) — only the small set of fields this function
// itself reads below ever reaches the DOM.
function GeometryResultView({ outcome, payload, applied, t, lang, onSelectOption, dataConnected = false }) {
  const fromName = winterRoutePlaceName(applied.from, lang);
  const toName = winterRoutePlaceName(applied.to, lang);

  if (outcome === WINTER_ROUTE_OUTCOME.SAME_PLACE) {
    const shortFlag = winterRouteAccessPointShortFlag(payload, applied.from);
    return (
      <div>
        <p className="font-medium text-slate-800 dark:text-slate-100">{fromName}</p>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{t("winterRouteSamePlaceMessage")}</p>
        {shortFlag ? <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{t("winterRouteApproachShortNote")}</p> : null}
        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">{t("winterRouteAccessPointDisclaimer")}</p>
      </div>
    );
  }

  // GEOMETRY_ONLY
  const hasOptions = winterRouteHasSelectableOptions(payload);
  const options = winterRouteGeometryOptions(payload);
  const via = winterRouteDisplayVia(payload);
  const showConnectorNote = winterRouteShowsEstimatedConnectorNote(payload);
  const fromShort = winterRouteAccessPointShortFlag(payload, applied.from);
  const toShort = winterRouteAccessPointShortFlag(payload, applied.to);

  return (
    <div>
      <p className="font-medium text-slate-800 dark:text-slate-100">
        {fromName} → {toName}
      </p>

      {hasOptions ? (
        <div className="mt-2">
          <span className="text-sm font-medium text-slate-700 dark:text-slate-200">{t("winterRouteOptionsLabel")}</span>
          <div role="radiogroup" aria-label={t("winterRouteOptionsLabel")} className="mt-1 flex flex-wrap gap-2">
            {options.map((opt) => (
              <button
                key={opt.id}
                type="button"
                role="radio"
                data-route-option={opt.id}
                tabIndex={payload.selectedOption === opt.id ? 0 : -1}
                onKeyDown={(e) => {
                  const moves = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
                  if (!moves[e.key]) return;
                  e.preventDefault();
                  const next = options[(options.indexOf(opt) + moves[e.key] + options.length) % options.length];
                  e.currentTarget.parentElement.querySelector(`[data-route-option="${next.id}"]`)?.focus();
                  onSelectOption(next.id);
                }}
                aria-checked={payload.selectedOption === opt.id}
                onClick={() => onSelectOption(opt.id)}
                className={`rounded-lg border px-3 py-1.5 text-sm ${
                  payload.selectedOption === opt.id
                    ? "border-sky-500 bg-sky-50 text-sky-800 dark:border-sky-500 dark:bg-sky-950/40 dark:text-sky-200"
                    : "border-slate-300 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                }`}
              >
                {t(winterRouteOptionLabelKey(opt.id))}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {via.length > 0 ? (
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{t("winterRouteViaLabel").replace("{via}", via.join(", "))}</p>
      ) : null}

      <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
        {dataConnected ? t("winterRouteDataConnectedDisclaimer") : t("winterRouteBaseDisclaimer")}
      </p>
      {showConnectorNote ? <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{t("winterRouteEstimatedConnectorNote")}</p> : null}
      {fromShort || toShort ? <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{t("winterRouteApproachShortNote")}</p> : null}
      <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">{t("winterRouteAccessPointDisclaimer")}</p>
    </div>
  );
}

// Pair classification (Westfjords/ring-option/ring-completion) lives in its
// own module, not here -- see winterRoutePairClassification.js's own
// header for why (keeps this file exporting only the page component, and
// lets the repo-checked front/back parity test import it directly).

// P4(c) ring-options -- an edge segment's own percent-of-route can round
// to "0.0%" on a ~1200km route (the ring absolute-length rule flags
// segments far below 0.05% of the total). Never show "0,0%"/"0.0%": fall
// back to a plain, honest "very short part of the route" sentence
// instead, for ring routes without changing the Westfjords 1%-based text.
function edgeSegmentNoteFor(section, t, lang) {
  if (!section.isEdgeSegment) return null;
  const percentText = formatDecimal(section.routeLengthFraction * 100, lang, 1);
  if (percentText === "0,0" || percentText === "0.0") return t("winterRouteEdgeSegmentNoteShort");
  return t("winterRouteEdgeSegmentNote").replace("{percent}", percentText);
}

// P3 -- exactly one of three identity shapes may be present, matching
// what this specific pair is classified as; never a blended/mismatched
// response (e.g. a generic ring-completion pair must never carry
// selectedOption/policyVersion/regionVersion, even if datasetVersion is
// also correct).
function hasValidIdentityShape(data, from, to) {
  const kind = identityKindFor(from, to);
  const nonEmpty = (value) => typeof value === "string" && value.trim().length > 0;
  const noRegion = data.regionVersion === undefined;
  const noOption = data.selectedOption === undefined && data.policyVersion === undefined;
  // Ticket #493 bridge-implementation -- the one deliberate exception:
  // BOTH regionVersion and datasetVersion together, plus bridgeVersion,
  // never selectedOption/policyVersion. Checked before "region" so a
  // malformed response carrying only region/dataset (missing
  // bridgeVersion) is correctly rejected rather than accepted as if it
  // were a plain Westfjords response.
  if (kind === "bildudalur") return nonEmpty(data.bildudalurVersion) && nonEmpty(data.snaefellsnesRegionVersion) && nonEmpty(data.datasetVersion) && nonEmpty(data.policyVersion) && nonEmpty(data.junctionVersion) && isValidBildudalurOption(data.selectedOption) && noRegion && data.bridgeVersion === undefined && data.akranesRegionVersion === undefined;
  if (kind === "kopavogur") return nonEmpty(data.kopavogurVersion) && nonEmpty(data.snaefellsnesRegionVersion) && nonEmpty(data.datasetVersion) && nonEmpty(data.policyVersion) && nonEmpty(data.junctionVersion) && isValidKopavogurOption(data.selectedOption) && noRegion && data.bridgeVersion === undefined && data.akranesRegionVersion === undefined;
  if (kind === "vik") return nonEmpty(data.vikVersion) && nonEmpty(data.snaefellsnesRegionVersion) && nonEmpty(data.datasetVersion) && nonEmpty(data.policyVersion) && nonEmpty(data.junctionVersion) && isValidVikOption(data.selectedOption) && noRegion && data.bridgeVersion === undefined && data.akranesRegionVersion === undefined;
  if (kind === "grindavik") return nonEmpty(data.grindavikVersion) && nonEmpty(data.snaefellsnesRegionVersion) && nonEmpty(data.datasetVersion) && nonEmpty(data.policyVersion) && nonEmpty(data.junctionVersion) && isValidGrindavikOption(data.selectedOption) && noRegion && data.bridgeVersion === undefined && data.akranesRegionVersion === undefined;
  if (kind === "kef") return nonEmpty(data.kefVersion) && nonEmpty(data.snaefellsnesRegionVersion) && nonEmpty(data.datasetVersion) && nonEmpty(data.policyVersion) && nonEmpty(data.junctionVersion) && isValidKefOption(data.selectedOption) && noRegion && data.bridgeVersion === undefined && data.akranesRegionVersion === undefined;
  if (kind === "keflavik") return nonEmpty(data.keflavikVersion) && nonEmpty(data.snaefellsnesRegionVersion) && nonEmpty(data.datasetVersion) && nonEmpty(data.policyVersion) && nonEmpty(data.junctionVersion) && isValidKeflavikOption(data.selectedOption) && noRegion && data.bridgeVersion === undefined && data.akranesRegionVersion === undefined;
  if (kind === "hafnarfjordur") return nonEmpty(data.hafnarfjordurVersion) && nonEmpty(data.snaefellsnesRegionVersion) && nonEmpty(data.datasetVersion) && nonEmpty(data.policyVersion) && nonEmpty(data.junctionVersion) && isValidHafnarfjordurOption(data.selectedOption) && noRegion && data.bridgeVersion === undefined && data.akranesRegionVersion === undefined;
  if (kind === "mosfellsbaer") return nonEmpty(data.mosfellsbaerVersion) && nonEmpty(data.snaefellsnesRegionVersion) && nonEmpty(data.datasetVersion) && nonEmpty(data.policyVersion) && nonEmpty(data.junctionVersion) && isValidMosfellsbaerOption(data.selectedOption) && noRegion && data.bridgeVersion === undefined && data.akranesRegionVersion === undefined;
  if (kind === "laugarvatn") return nonEmpty(data.laugarvatnVersion) && nonEmpty(data.snaefellsnesRegionVersion) && nonEmpty(data.datasetVersion) && nonEmpty(data.policyVersion) && nonEmpty(data.junctionVersion) && isValidLaugarvatnOption(data.selectedOption) && noRegion && data.bridgeVersion === undefined && data.akranesRegionVersion === undefined;
  if (kind === "fludir") return nonEmpty(data.fludirVersion) && nonEmpty(data.snaefellsnesRegionVersion) && nonEmpty(data.datasetVersion) && nonEmpty(data.policyVersion) && nonEmpty(data.junctionVersion) && isValidFludirOption(data.selectedOption) && noRegion && data.bridgeVersion === undefined && data.akranesRegionVersion === undefined;
  if (kind === "thorlakshofn") return nonEmpty(data.thorlakshofnVersion) && nonEmpty(data.snaefellsnesRegionVersion) && nonEmpty(data.datasetVersion) && nonEmpty(data.policyVersion) && nonEmpty(data.junctionVersion) && isValidThorlakshofnOption(data.selectedOption) && noRegion && data.bridgeVersion === undefined && data.akranesRegionVersion === undefined;
  if (kind === "hveragerdi") return nonEmpty(data.hveragerdiVersion) && nonEmpty(data.snaefellsnesRegionVersion) && nonEmpty(data.datasetVersion) && nonEmpty(data.policyVersion) && nonEmpty(data.junctionVersion) && isValidHveragerdiOption(data.selectedOption) && noRegion && data.bridgeVersion === undefined && data.akranesRegionVersion === undefined;
  if (kind === "hvolsvollur") return nonEmpty(data.hvolsvollurVersion) && nonEmpty(data.snaefellsnesRegionVersion) && nonEmpty(data.datasetVersion) && nonEmpty(data.policyVersion) && nonEmpty(data.junctionVersion) && isValidHvolsvollurOption(data.selectedOption) && noRegion && data.bridgeVersion === undefined && data.akranesRegionVersion === undefined;
  if (kind === "skaftafell") return nonEmpty(data.skaftafellVersion) && nonEmpty(data.snaefellsnesRegionVersion) && nonEmpty(data.datasetVersion) && nonEmpty(data.policyVersion) && nonEmpty(data.junctionVersion) && isValidSkaftafellOption(data.selectedOption) && noRegion && data.bridgeVersion === undefined && data.akranesRegionVersion === undefined;
  if (kind === "kirkjubaejarklaustur") return nonEmpty(data.kirkjubaejarklausturVersion) && nonEmpty(data.snaefellsnesRegionVersion) && nonEmpty(data.datasetVersion) && nonEmpty(data.policyVersion) && nonEmpty(data.junctionVersion) && isValidKirkjubaejarklausturOption(data.selectedOption) && noRegion && data.bridgeVersion === undefined && data.akranesRegionVersion === undefined;
  if (kind === "hofn") return nonEmpty(data.hofnVersion) && nonEmpty(data.snaefellsnesRegionVersion) && nonEmpty(data.datasetVersion) && nonEmpty(data.policyVersion) && nonEmpty(data.junctionVersion) && isValidHofnOption(data.selectedOption) && noRegion && data.bridgeVersion === undefined && data.akranesRegionVersion === undefined;
  if (kind === "djupivogur") return nonEmpty(data.djupivogurVersion) && nonEmpty(data.snaefellsnesRegionVersion) && nonEmpty(data.datasetVersion) && nonEmpty(data.policyVersion) && nonEmpty(data.junctionVersion) && isValidDjupivogurOption(data.selectedOption) && noRegion && data.bridgeVersion === undefined && data.akranesRegionVersion === undefined;
  if (kind === "faskrudsfjordur") return nonEmpty(data.faskrudsfjordurVersion) && nonEmpty(data.snaefellsnesRegionVersion) && nonEmpty(data.datasetVersion) && nonEmpty(data.policyVersion) && nonEmpty(data.junctionVersion) && isValidFaskrudsfjordurOption(data.selectedOption) && noRegion && data.bridgeVersion === undefined && data.akranesRegionVersion === undefined;
  if (kind === "reydarfjordur") return nonEmpty(data.reydarfjordurVersion) && nonEmpty(data.snaefellsnesRegionVersion) && nonEmpty(data.datasetVersion) && nonEmpty(data.policyVersion) && nonEmpty(data.junctionVersion) && isValidReydarfjordurOption(data.selectedOption) && noRegion && data.bridgeVersion === undefined && data.akranesRegionVersion === undefined;
  if (kind === "eskifjordur") return nonEmpty(data.eskifjordurVersion) && nonEmpty(data.snaefellsnesRegionVersion) && nonEmpty(data.datasetVersion) && nonEmpty(data.policyVersion) && nonEmpty(data.junctionVersion) && isValidEskifjordurOption(data.selectedOption) && noRegion && data.bridgeVersion === undefined && data.akranesRegionVersion === undefined;
  if (kind === "neskaupstadur") return nonEmpty(data.neskaupstadurVersion) && nonEmpty(data.snaefellsnesRegionVersion) && nonEmpty(data.datasetVersion) && nonEmpty(data.policyVersion) && nonEmpty(data.junctionVersion) && isValidNeskaupstadurOption(data.selectedOption) && noRegion && data.bridgeVersion === undefined && data.akranesRegionVersion === undefined;
  if (kind === "vopnafjordur") return nonEmpty(data.vopnafjordurVersion) && nonEmpty(data.snaefellsnesRegionVersion) && nonEmpty(data.datasetVersion) && nonEmpty(data.policyVersion) && nonEmpty(data.junctionVersion) && isValidVopnafjordurOption(data.selectedOption) && noRegion && data.bridgeVersion === undefined && data.akranesRegionVersion === undefined;
  if (kind === "thorshofn") return nonEmpty(data.thorshofnVersion) && nonEmpty(data.snaefellsnesRegionVersion) && nonEmpty(data.datasetVersion) && nonEmpty(data.policyVersion) && nonEmpty(data.junctionVersion) && isValidThorshofnOption(data.selectedOption) && noRegion && data.bridgeVersion === undefined && data.akranesRegionVersion === undefined;
  if (kind === "raufarhofn") return nonEmpty(data.raufarhofnVersion) && nonEmpty(data.snaefellsnesRegionVersion) && nonEmpty(data.datasetVersion) && nonEmpty(data.policyVersion) && nonEmpty(data.junctionVersion) && isValidRaufarhofnOption(data.selectedOption) && noRegion && data.bridgeVersion === undefined && data.akranesRegionVersion === undefined;
  if (kind === "kopasker") return nonEmpty(data.kopaskerVersion) && nonEmpty(data.snaefellsnesRegionVersion) && nonEmpty(data.datasetVersion) && nonEmpty(data.policyVersion) && nonEmpty(data.junctionVersion) && isValidKopaskerOption(data.selectedOption) && noRegion && data.bridgeVersion === undefined && data.akranesRegionVersion === undefined;
  if (kind === "reykjahlid") return nonEmpty(data.reykjahlidVersion) && nonEmpty(data.snaefellsnesRegionVersion) && nonEmpty(data.datasetVersion) && nonEmpty(data.policyVersion) && nonEmpty(data.junctionVersion) && isValidReykjahlidOption(data.selectedOption) && noRegion && data.bridgeVersion === undefined && data.akranesRegionVersion === undefined;
  if (kind === "husavik") return nonEmpty(data.husavikVersion) && nonEmpty(data.snaefellsnesRegionVersion) && nonEmpty(data.datasetVersion) && nonEmpty(data.policyVersion) && nonEmpty(data.junctionVersion) && isValidHusavikOption(data.selectedOption) && noRegion && data.bridgeVersion === undefined && data.akranesRegionVersion === undefined;
  if (kind === "akureyri") return nonEmpty(data.akureyriVersion) && nonEmpty(data.snaefellsnesRegionVersion) && nonEmpty(data.datasetVersion) && nonEmpty(data.policyVersion) && nonEmpty(data.junctionVersion) && isValidAkureyriOption(data.selectedOption) && noRegion && data.bridgeVersion === undefined && data.akranesRegionVersion === undefined;
  if (kind === "dalvik") return nonEmpty(data.dalvikVersion) && nonEmpty(data.snaefellsnesRegionVersion) && nonEmpty(data.datasetVersion) && nonEmpty(data.policyVersion) && nonEmpty(data.junctionVersion) && isValidDalvikOption(data.selectedOption) && noRegion && data.bridgeVersion === undefined && data.akranesRegionVersion === undefined;
  if (kind === "olafsfjordur") return nonEmpty(data.olafsfjordurVersion) && nonEmpty(data.snaefellsnesRegionVersion) && nonEmpty(data.datasetVersion) && nonEmpty(data.policyVersion) && nonEmpty(data.junctionVersion) && isValidOlafsfjordurOption(data.selectedOption) && noRegion && data.bridgeVersion === undefined && data.akranesRegionVersion === undefined;
  if (kind === "siglufjordur") return nonEmpty(data.siglufjordurVersion) && nonEmpty(data.snaefellsnesRegionVersion) && nonEmpty(data.datasetVersion) && nonEmpty(data.policyVersion) && nonEmpty(data.junctionVersion) && isValidSiglufjordurOption(data.selectedOption) && noRegion && data.bridgeVersion === undefined && data.akranesRegionVersion === undefined;
  if (kind === "varmahlid") return nonEmpty(data.varmahlidVersion) && nonEmpty(data.snaefellsnesRegionVersion) && nonEmpty(data.datasetVersion) && nonEmpty(data.policyVersion) && nonEmpty(data.junctionVersion) && isValidVarmahlidOption(data.selectedOption) && noRegion && data.bridgeVersion === undefined && data.akranesRegionVersion === undefined;
  if (kind === "saudarkrokur") return nonEmpty(data.saudarkrokurVersion) && nonEmpty(data.snaefellsnesRegionVersion) && nonEmpty(data.datasetVersion) && nonEmpty(data.policyVersion) && nonEmpty(data.junctionVersion) && isValidSaudarkrokurOption(data.selectedOption) && noRegion && data.bridgeVersion === undefined && data.akranesRegionVersion === undefined;
  if (kind === "skagastrond") return nonEmpty(data.skagastrondVersion) && nonEmpty(data.snaefellsnesRegionVersion) && nonEmpty(data.datasetVersion) && nonEmpty(data.policyVersion) && nonEmpty(data.junctionVersion) && isValidSkagastrondOption(data.selectedOption) && noRegion && data.bridgeVersion === undefined && data.akranesRegionVersion === undefined;
  if (kind === "blonduos") return nonEmpty(data.blonduosVersion) && nonEmpty(data.snaefellsnesRegionVersion) && nonEmpty(data.datasetVersion) && nonEmpty(data.policyVersion) && nonEmpty(data.junctionVersion) && isValidBlonduosOption(data.selectedOption) && noRegion && data.bridgeVersion === undefined && data.akranesRegionVersion === undefined;
  if (kind === "hvammstangi") return nonEmpty(data.hvammstangiVersion) && nonEmpty(data.snaefellsnesRegionVersion) && nonEmpty(data.datasetVersion) && nonEmpty(data.policyVersion) && nonEmpty(data.junctionVersion) && isValidHvammstangiOption(data.selectedOption) && noRegion && data.bridgeVersion === undefined && data.akranesRegionVersion === undefined;
  if (kind === "drangsnes") return nonEmpty(data.drangsnesVersion) && nonEmpty(data.snaefellsnesRegionVersion) && nonEmpty(data.datasetVersion) && nonEmpty(data.policyVersion) && nonEmpty(data.junctionVersion) && isValidDrangsnesOption(data.selectedOption) && noRegion && data.bridgeVersion === undefined && data.akranesRegionVersion === undefined;
  if (kind === "reykholar") return nonEmpty(data.reykholarVersion) && nonEmpty(data.snaefellsnesRegionVersion) && nonEmpty(data.datasetVersion) && nonEmpty(data.policyVersion) && nonEmpty(data.junctionVersion) && isValidReykholarOption(data.selectedOption) && noRegion && data.bridgeVersion === undefined && data.akranesRegionVersion === undefined;
  if (kind === "thingeyri") return nonEmpty(data.thingeyriVersion) && nonEmpty(data.snaefellsnesRegionVersion) && nonEmpty(data.datasetVersion) && nonEmpty(data.policyVersion) && nonEmpty(data.junctionVersion) && isValidThingeyriOption(data.selectedOption) && noRegion && data.bridgeVersion === undefined && data.akranesRegionVersion === undefined;
  if (kind === "bolungarvik") return nonEmpty(data.bolungarvikVersion) && nonEmpty(data.snaefellsnesRegionVersion) && nonEmpty(data.datasetVersion) && nonEmpty(data.policyVersion) && nonEmpty(data.junctionVersion) && isValidBolungarvikOption(data.selectedOption) && noRegion && data.bridgeVersion === undefined && data.akranesRegionVersion === undefined;
  if (kind === "sudavik") return nonEmpty(data.sudavikVersion) && nonEmpty(data.snaefellsnesRegionVersion) && nonEmpty(data.datasetVersion) && nonEmpty(data.policyVersion) && nonEmpty(data.junctionVersion) && isValidSudavikOption(data.selectedOption) && noRegion && data.bridgeVersion === undefined && data.akranesRegionVersion === undefined;
  if (kind === "snaefellsnes") return nonEmpty(data.snaefellsnesRegionVersion) && nonEmpty(data.datasetVersion) && nonEmpty(data.policyVersion) && nonEmpty(data.junctionVersion) && isValidSnaefellsnesOption(data.selectedOption) && noRegion && data.bridgeVersion === undefined && data.akranesRegionVersion === undefined;
  if (kind === "bridge") return nonEmpty(data.regionVersion) && nonEmpty(data.datasetVersion) && nonEmpty(data.bridgeVersion) && noOption;
  // Ticket #493 network-connection -- the 5th shape: datasetVersion,
  // regionVersion, policyVersion, selectedOption (via-baulan|via-
  // hrutafjordur) AND junctionVersion all together, never bridgeVersion.
  if (kind === "mixed") {
    return (
      nonEmpty(data.regionVersion) &&
      nonEmpty(data.datasetVersion) &&
      nonEmpty(data.policyVersion) &&
      nonEmpty(data.junctionVersion) &&
      data.bridgeVersion === undefined &&
      (data.selectedOption === "via-baulan" || data.selectedOption === "via-hrutafjordur")
    );
  }
  if (kind === "region") return nonEmpty(data.regionVersion) && noOption && data.datasetVersion === undefined;
  if (kind === "option") return noRegion && nonEmpty(data.datasetVersion) && nonEmpty(data.policyVersion) && (data.selectedOption === "south" || data.selectedOption === "north");
  // Ticket #493 akranes-network -- a 7th shape: datasetVersion,
  // akranesRegionVersion, policyVersion, junctionVersion always present;
  // regionVersion (the Westfjords one) present only for the "mixed"
  // sub-kind (Akranes<->Westfjords), absent for the "ring" sub-kind
  // (Akranes<->ring-place/Borgarnes); selectedOption shape follows
  // whichever sub-kind this specific pair is; never bridgeVersion.
  if (kind === "akranes") {
    const pairKind = akranesPairKind(from, to);
    const validOption = pairKind === "mixed"
      ? (data.selectedOption === "via-baulan" || data.selectedOption === "via-hrutafjordur")
      : (data.selectedOption === "south" || data.selectedOption === "north");
    const regionOk = pairKind === "mixed" ? nonEmpty(data.regionVersion) : data.regionVersion === undefined;
    return (
      nonEmpty(data.akranesRegionVersion) &&
      nonEmpty(data.datasetVersion) &&
      nonEmpty(data.policyVersion) &&
      nonEmpty(data.junctionVersion) &&
      data.bridgeVersion === undefined &&
      regionOk &&
      validOption
    );
  }
  if (kind === "generic") return nonEmpty(data.datasetVersion) && noRegion && noOption;
  return false;
}

// Ticket #492, direct-flow, C4 -- shared by every identity kind (not a
// second copy for the new "fixed" kind): a road section whose own
// `segmentDataAvailable` is `false` may be missing `registration`
// (ONLY that field -- `notices`/`export` are still required
// unconditionally). The real `/api/winter-route`/`/api/winter-route-
// data` handlers' own "segment not found in the feed" branch never sets
// `registration` at all (there is no registration date for a segment
// the feed doesn't even mention) -- requiring it unconditionally meant
// a real, correctly-shaped "data unavailable for this section" response
// was rejected outright as a validation failure, turning an honest
// partial-data state into a generic error for the whole route. This
// previously affected every pair (not just the two new fixed routes);
// fixing it here fixes it everywhere `validRouteData`/
// `validFixedRouteData` are used, not a parallel exception.
function validRoadSectionsShape(sections) {
  return Array.isArray(sections) && sections.every((section) =>
    section && Array.isArray(section.notices) && section.export &&
    (section.segmentDataAvailable === false || section.registration)
  );
}

function validForecastShape(forecast) {
  return forecast && typeof forecast.available === "boolean" && (!forecast.available || (
    Array.isArray(forecast.window?.expectedHours) &&
    forecast.window.expectedHours.every((h) => typeof h === "string" && Number.isFinite(Date.parse(`${h}:00Z`))) &&
    Array.isArray(forecast.points) && forecast.points.every((point) => point && typeof point.available === "boolean" &&
      (!point.available || (Array.isArray(point.hours) && point.series &&
        ["temperature_2m", "wind_speed_10m", "wind_gusts_10m", "precipitation", "weather_code"].every((key) => Array.isArray(point.series[key])))))
  ));
}

// Validate the fields consumed by the data view before accepting a response.
function validRouteData(data, from, to, geometryId) {
  if (!data || data.from !== from || data.to !== to || data.geometryId !== geometryId ||
      !hasValidIdentityShape(data, from, to) ||
      !validRoadSectionsShape(data.roadSections) || !data.roadMeta || typeof data.roadMeta.available !== "boolean") return false;
  return validForecastShape(data.forecast);
}

// Ticket #492, direct-flow, C3 -- the 4th identity kind: a real `/api/
// winter-route?routeId=...` response reused AS-IS for the choose-flow
// (no geometryId/region/option/dataset/policy fields exist for these two
// routes at all -- their PRESENCE is rejected, not just their absence
// tolerated, so a blended/wrong-generation response is never accepted).
// `route` is the frontend's own WINTER_ROUTE_OPTIONS entry (routeId/
// expectedPointCount/pointIdOrder/idButurOrder) -- the point/segment
// COUNT, IDs and ORDER must all match exactly; normalization adds
// nothing (no fabricated routeLengthM/isEdgeSegment/chainageKm/
// geometryId, per C3's own "bætir engu við").
function validFixedRouteData(data, routeId, route) {
  if (!data || data.routeId !== routeId || data.expectedPointCount !== route.expectedPointCount) return false;
  if (data.geometryId !== undefined || data.regionVersion !== undefined || data.selectedOption !== undefined ||
      data.datasetVersion !== undefined || data.policyVersion !== undefined) return false;
  if (!validRoadSectionsShape(data.segments) || data.segments.length !== route.idButurOrder.length ||
      !data.segments.every((s, i) => s.idButur === route.idButurOrder[i])) return false;
  if (!data.roadMeta || typeof data.roadMeta.available !== "boolean") return false;
  if (!validForecastShape(data.forecast)) return false;
  if (data.forecast.available) {
    if (data.forecast.points.length !== route.pointIdOrder.length) return false;
    if (!data.forecast.points.every((p, i) => p.id === route.pointIdOrder[i])) return false;
  }
  return true;
}

// Ticket #492, direct-flow, C1/P4/P5, source.md "Sýna tilkynningar beint,
// án tvítekninga" -- the road/closures overview for the "Velja staði"
// data view, module-level. Shows FIRST, above the weather table: feed-
// level flags, the real road release time (req5, kept visible in the
// main view -- cache age moves to "Um gögnin" below), a compact count-
// based summary ("N kaflar með tilkynningum" / honest "ekki staðfest",
// never a green "all clear" unless genuinely confirmed clean with no
// stale/old data either), and ONE dense default list of every FLAGGED
// section (closed/unconfirmed/stale/no-data/with-notices, in driving
// order) using the SAME `SegmentRow` card the full list uses -- so a
// flagged section's actual notice CONTENT is visible directly, never
// just a name+pill chip repeating what a second list would say. Exactly
// ONE control ("Sjá alla vegkafla") toggles to the full section list
// (ALL sections, same renderer, same driving order); the two lists are
// never both mounted at once (only one <ol> renders at a time), so a
// section can never appear twice in the DOM simultaneously. The former
// separate "Sjá tilkynningar" action/filter and the former name-only
// `FlaggedSegmentChip` card are both removed entirely (no remaining
// callers) -- this redesign replaces them, it does not add to them.
function RoadOverviewSection({ data, roadExportedAtText, t, lang, sectionCoverageNote = false, routeGeometry = null }) {
  const flagged = useMemo(() => flaggedRoadSegments(data.roadSections), [data.roadSections]);
  // Ticket #508 -- neighbouring sections are only ever grouped when the geometry
  // payload is PROVEN to belong to exactly this road payload (same
  // geometryId/from/to and the same IDBUTUR set) and the data proves the
  // sections touch (lib/winterRoadRuns.js). Fixed routes and any doubt: no
  // groups, the rows are exactly the original ones.
  const grouping = useMemo(() => groupRoadRuns({ geometry: routeGeometry, data }), [routeGeometry, data]);
  const defaultItems = useMemo(() => visibleItemsForFlaggedView(grouping.items), [grouping.items]);
  // Open groups belong to ONE route identity: any identity change clears them
  // (also A -> B -> A: B's render replaces the stored state, so A never
  // revives a stale open group).
  const identityKey = `${data.from}|${data.to}|${data.geometryId ?? ""}`;
  const [openGroups, setOpenGroups] = useState({ identityKey, ids: [] });
  const openGroupIds = openGroupIdsFor(openGroups, identityKey);
  useEffect(() => {
    setOpenGroups((prev) => reconcileOpenGroups(prev, identityKey));
  }, [identityKey]);
  const toggleGroup = (id) => setOpenGroups((prev) => toggleOpenGroup(prev, identityKey, id));
  const allClear = roadOverviewIsConfirmedClear(data.roadSections, data.roadMeta);
  const uniformStaleOld = useMemo(() => staleOldUniformity(flagged), [flagged]);
  // P3(i)/(v)/carried -- compact count of DISTINCT sections carrying at
  // least one real notice, regardless of that notice's own status
  // (active/expired/unknown-validity all count the section once); a
  // section is never counted just because its own category happens to
  // be unknown with no real notice attached.
  // Ticket #508 (Q4): only ACTIVE notices count ("status === 'active'");
  // expired / unknown-validity notices stay visible as rows but are not
  // counted as current notices.
  const noticeCount = useMemo(() => countSectionsWithActiveNotices(data.roadSections), [data.roadSections]);
  // The same "feeds are trustworthy right now" signal roadOverviewIsConfirmedClear
  // itself requires before it will ever say "clear" -- reused directly so
  // the summary line never contradicts it.
  const confirmed =
    !!data.roadMeta?.available &&
    !!data.roadMeta?.segmentsAvailable &&
    !!data.roadMeta?.pointsAvailable &&
    !data.roadMeta?.pointsFeedUnavailableOrStale &&
    !data.roadMeta?.stale;

  const [detailsOpen, setDetailsOpen] = useState(false);
  const hasVisibleRows = detailsOpen ? data.roadSections.length > 0 : defaultItems.length > 0;

  return (
    <section>
      <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">{t("winterRouteRoadSectionTitle")}</h3>
      {/* Ticket #492, time-slider, P5(ii)/marks-fix P4(i) -- a new,
          separate i18n line (never the legacy
          `winterRouteSameForecastTimeNote`/`winterRouteHourLabel` keys),
          INSIDE this section's own <section> (not a sibling in the
          caller) so it is genuinely reachable via `closest("section")`
          from this heading, as the approved prompt's own test
          requires: the road section is explicitly time-independent, so
          a user reading "Nýjasta færðarstaða..." never mistakes a
          stale/unavailable road badge for a forecast of future
          conditions at the selected time. */}
      <p className="mt-2 text-xs italic text-slate-500 dark:text-slate-400">{t("winterRouteRoadCurrentRegardlessOfTimeNote")}</p>
      {/* Ticket #492, direct-flow, C5 -- Borgarnes-only: the reused
          IDBUTUR road data covers a longer stretch than this route's own
          actual drive (see winterRouteRoutes.js's own header comment). */}
      {sectionCoverageNote ? (
        <p className="mt-2 text-xs italic text-slate-500 dark:text-slate-400">{t("winterRouteSectionCoverageNote")}</p>
      ) : null}
      {!data.roadMeta.available ? <p className="mt-2 text-sm text-slate-500">{t("winterRouteRoadFeedUnavailable")}</p> : null}
      {/* req5/P6(iv) -- the overall road-feed staleness stays visible
          OUTSIDE the details list, more prominent than any internal
          timestamp (which lives only in "Um gögnin" below). */}
      {data.roadMeta.stale ? (
        <p className="mt-2 text-xs text-amber-600 dark:text-amber-300">{t("winterRouteRoadStaleServed").replace("{minutes}", String(Math.round((data.roadMeta.cacheAgeMs || 0) / 60000)))}</p>
      ) : null}
      {data.roadMeta.pointsFeedUnavailableOrStale ? (
        <p className="mt-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
          {t("winterRoutePointsFeedUnavailable")}
        </p>
      ) : null}
      {/* req5 -- the real Vegagerðin release time stays visible in the
          main view; internal cache-age/response-prepared timestamps are
          now only in "Um gögnin" below (never duplicated here). */}
      {roadExportedAtText ? (
        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">{t("winterRouteRoadExportedAtLine").replace("{time}", roadExportedAtText)}</p>
      ) : (
        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">{t("winterRouteRoadReleaseTimeUnknown")}</p>
      )}

      {/* P3(i)/(v) -- compact count of DISTINCT sections carrying a
          notice, never the raw notice count, only stated as a number
          when the underlying feed is actually confirmed; a genuine
          all-clear only when confirmed AND nothing at all is flagged
          (reuses roadOverviewIsConfirmedClear's own stricter definition,
          P4 round 1 + round 3 P3v); when confirmed but something besides
          notices is flagged (e.g. a closure with no notice of its own),
          the list below already says so -- no separate summary line. */}
      {!confirmed ? (
        <p className="mt-2 text-sm font-medium text-slate-700 dark:text-slate-200">{t("winterRouteRoadOverviewUnconfirmed")}</p>
      ) : allClear ? (
        <p className="mt-2 text-sm font-medium text-slate-700 dark:text-slate-200">{t("winterRouteRoadOverviewAllClear")}</p>
      ) : noticeCount > 0 ? (
        <p className="mt-2 text-sm font-medium text-slate-700 dark:text-slate-200">
          {noticeCount === 1 ? t("winterRouteRoadSummaryCountOne") : t("winterRouteRoadSummaryCount").replace("{count}", String(noticeCount))}
        </p>
      ) : null}

      {/* P3(iv) -- one shared sentence when every flagged section is
          flagged for the exact same stale/old reason and nothing else;
          otherwise each row below carries its own short per-row text
          (SegmentRow's own stale/old lines, suppressed here via
          hideStaleOldBadges so the reason is never stated twice). */}
      {uniformStaleOld ? (
        <p className="mt-1 text-xs text-amber-700 dark:text-amber-300">{t("winterRouteRoadAllDataOld")}</p>
      ) : null}

      <p className="mt-3">
        <button
          type="button"
          aria-expanded={detailsOpen}
          aria-controls="winter-route-road-details"
          onClick={() => setDetailsOpen((open) => !open)}
          className="-ml-2 inline-flex min-h-[44px] items-center rounded-md px-2 text-sm font-medium text-sky-700 hover:text-sky-800 focus-visible:ring-2 focus-visible:ring-sky-600 focus-visible:ring-offset-1 focus-visible:outline-none dark:focus-visible:ring-sky-400 dark:focus-visible:ring-offset-slate-950 dark:text-sky-400 dark:hover:text-sky-300"
        >
          {t("winterRouteViewAllSectionsAction")}
        </button>
      </p>

      <div id="winter-route-road-details">
        {detailsOpen ? (
          <h4 className="mt-3 text-sm font-medium text-slate-700 dark:text-slate-200">{t("winterRouteAllSectionsHeading")}</h4>
        ) : null}
        {hasVisibleRows ? (
          <ol className="mt-3 space-y-2">
            {/* Full list = every original section as its own row, in the
                original order, never grouped (#508: the complete list never
                needs a group to be opened). The default list is the flagged
                view: single rows, plus groups of proven neighbours. */}
            {(detailsOpen ? data.roadSections.map((section) => ({ kind: "section", section })) : defaultItems).map((item) =>
              item.kind === "group" ? (
                <RoadGroupRow
                  key={item.id}
                  group={item}
                  t={t}
                  lang={lang}
                  expanded={openGroupIds.includes(item.id)}
                  onToggle={() => toggleGroup(item.id)}
                  hideStaleOldBadges={uniformStaleOld}
                />
              ) : (
                <SegmentRow
                  key={item.section.idButur}
                  segment={item.section}
                  t={t}
                  lang={lang}
                  edgeSegmentNote={edgeSegmentNoteFor(item.section, t, lang)}
                  compact
                  hideStaleOldBadges={uniformStaleOld}
                />
              )
            )}
          </ol>
        ) : null}
      </div>
    </section>
  );
}

// Ticket #492, round 3 (UX priority), P4 -- ONE mounted DOM shape (option
// A: a single CSS-reflowed representation, never two markups where only
// one is mounted/hidden): a `role="table"` built from plain `div`s, since
// giving a real `<table>`'s rows `display:grid` for the desktop layout
// would strip their native table semantics in some browsers (P4's own
// warning) -- explicit `role="table"/"row"/"columnheader"/"cell"` keeps
// it a real accessible table at every width. At `md:` and up, each row
// becomes a 6-column CSS grid (Staður/Veður/Hiti/Vindur/Hviður/Úrkoma,
// real synchronised columns, req3); below `md:`, the exact same divs
// simply stack as blocks, with a per-cell mobile-only label (hidden at
// `md:`, where the shared column header already names it) so every value
// stays legible without opening/zooming anything. The SAME six `role=
// "cell"` elements exist at every width -- nothing is duplicated or
// swapped out by JS/matchMedia.
const WR_GRID = "md:grid md:grid-cols-[2fr_1.3fr_0.8fr_0.8fr_0.9fr_0.9fr] md:items-center md:gap-3";

function WinterRouteGridCellLabel({ t, labelKey }) {
  return <span className="mr-1 text-xs font-medium text-slate-500 dark:text-slate-400 md:hidden">{t(labelKey)}:</span>;
}

function WinterRoutePointRow({ point, effectiveHour, t, lang }) {
  // Ticket #492, P5 (round 3) -- choose-flow-only display shortening
  // ("Leiðarpunktur nærri X" -> "Nærri X"); the point's own id/coords/
  // labelIs/labelEn are untouched, this only affects what is rendered.
  const label = shortenWinterRoutePointLabel(lang === "en" ? point.labelEn : point.labelIs, lang);

  if (!point.available) {
    return (
      <div role="row" className={`border-b border-slate-100 py-2 dark:border-slate-900 ${WR_GRID}`}>
        <div role="cell" className="font-medium text-slate-800 dark:text-slate-100">
          <span className="break-words">{label}</span>
        </div>
        <div role="cell" className="mt-1 text-slate-500 dark:text-slate-400 md:col-span-5 md:mt-0">{t("winterRoutePointUnavailable")}</div>
      </div>
    );
  }

  const hourIndex = effectiveHour != null ? point.hours.indexOf(effectiveHour) : -1;
  const hasHour = hourIndex >= 0;
  const temp = hasHour ? point.series.temperature_2m[hourIndex] : null;
  const wind = hasHour ? point.series.wind_speed_10m[hourIndex] : null;
  const gust = hasHour ? point.series.wind_gusts_10m[hourIndex] : null;
  const precip = hasHour ? point.series.precipitation[hourIndex] : null;
  const code = hasHour ? point.series.weather_code[hourIndex] : null;
  const hourOfDay = hasHour ? hourOfDayFromHourString(point.hours[hourIndex]) : null;
  const presentation = resolveWeatherPresentation(code, { isDay: isDaytimeHour(hourOfDay) });

  if (!hasHour) {
    return (
      <div role="row" className={`border-b border-slate-100 py-2 dark:border-slate-900 ${WR_GRID}`}>
        <div role="cell" className="font-medium text-slate-800 dark:text-slate-100">
          <span className="break-words">{label}</span>
        </div>
        <div role="cell" className="mt-1 text-slate-500 dark:text-slate-400 md:col-span-5 md:mt-0">{t("winterRouteForecastNotAvailableAtComputedTime")}</div>
      </div>
    );
  }

  // P4 -- "Merki tengd eigin gildi": each value is its own `role="cell"`,
  // directly paired with its own mobile label AND the shared column
  // header at `md:` (never a swapped/mismatched pairing); value and unit
  // always stay in ONE text node (P2d unchanged in spirit from round 2).
  return (
    <div role="row" className={`border-b border-slate-100 py-2 dark:border-slate-900 ${WR_GRID}`}>
      <div role="cell" className="font-medium text-slate-800 dark:text-slate-100">
        <span className="break-words">{label}</span>
      </div>
      <div role="cell" className="mt-1 flex items-center gap-1.5 md:mt-0">
        <WinterRouteGridCellLabel t={t} labelKey="winterRouteTableColumnWeather" />
        {!presentation.isUnknown ? (
          <WeatherIcon iconId={presentation.iconId} aria-hidden="true" className="h-6 w-6 shrink-0" />
        ) : null}
        <span className="whitespace-nowrap">{presentation.isUnknown ? t("winterRouteUnknownWeatherSymbol") : t(presentation.textKey)}</span>
      </div>
      <div role="cell" className="mt-1 md:mt-0">
        <WinterRouteGridCellLabel t={t} labelKey="winterRouteTableColumnTemp" />
        <span className="whitespace-nowrap">{temp == null ? "—" : `${formatDecimal(temp, lang, 1)} °C`}</span>
      </div>
      <div role="cell" className="mt-1 md:mt-0">
        <WinterRouteGridCellLabel t={t} labelKey="winterRouteTableColumnWind" />
        <span className="whitespace-nowrap">{wind == null ? "—" : `${formatDecimal(wind, lang, 1)} m/s`}</span>
      </div>
      <div role="cell" className="mt-1 md:mt-0">
        <WinterRouteGridCellLabel t={t} labelKey="winterRouteTableColumnGust" />
        <span className="whitespace-nowrap">{gust == null ? "—" : `${formatDecimal(gust, lang, 1)} m/s`}</span>
      </div>
      <div role="cell" className="mt-1 md:mt-0">
        <WinterRouteGridCellLabel t={t} labelKey="winterRouteTableColumnPrecip" />
        <span className="whitespace-nowrap">{precip == null ? "—" : `${formatDecimal(precip, lang, 1)} mm`}</span>
      </div>
    </div>
  );
}

// Ticket #492, round 3 (UX priority), P4 -- the 6-column header row,
// visible only at `md:` and up (mobile relies on each cell's own inline
// label instead, see WinterRouteGridCellLabel) but always present in the
// DOM -- this is still the SAME mounted shape, just visually collapsed
// below `md:` via CSS, not a second structure.
function WinterRoutePointsTable({ points, effectiveHour, t, lang, headingId }) {
  return (
    <div role="table" aria-labelledby={headingId} className="mt-3 text-sm">
      <div role="row" className={`hidden border-b border-slate-300 pb-1.5 text-left text-xs font-medium text-slate-500 dark:border-slate-700 dark:text-slate-400 ${WR_GRID}`}>
        <div role="columnheader">{t("winterRouteTableColumnPlace")}</div>
        <div role="columnheader">{t("winterRouteTableColumnWeather")}</div>
        <div role="columnheader">{t("winterRouteTableColumnTemp")}</div>
        <div role="columnheader">{t("winterRouteTableColumnWind")}</div>
        <div role="columnheader">{t("winterRouteTableColumnGust")}</div>
        <div role="columnheader">{t("winterRouteTableColumnPrecip")}</div>
      </div>
      {points.map((point) => (
        <WinterRoutePointRow key={point.id} point={point} effectiveHour={effectiveHour} t={t} lang={lang} />
      ))}
      <p className="mt-2 text-xs italic text-slate-400 dark:text-slate-500">{t("winterRouteGustPrecipNote")}</p>
      <p className="mt-1 text-xs italic text-slate-400 dark:text-slate-500">{t("winterRouteGridDisclaimer")}</p>
    </div>
  );
}

// Ticket #492, time-slider -- replaces the choose-flow's own former
// native <select> with a native <input type="range"> + prev/next step
// buttons (P1/P3). `selectedHour`/`hasUserPicked`/`availableHours`/
// `effectiveHour` are all owned by the parent (`WinterRouteDataView`,
// below) since the table/notes need `effectiveHour` too -- this
// component is purely presentational + its own interaction/focus
// handling, controlled entirely by props.
//
// P1(iii) -- the "previous time no longer available" notice must only
// ever appear after the user's OWN pick disappears from `availableHours`
// (never for an untouched default aging out on its own), which is why
// `hasUserPicked` is a separate prop from `selectedHour` rather than
// inferred from `selectedHour !== null`.
//
// P3(iv) -- when a step button is disabled WHILE it holds focus (the
// user stepped to an end, or a minute-tick shrank `availableHours` out
// from under a focused-but-now-out-of-range button), focus must move to
// the slider itself, never fall through to `document.body` and strand a
// keyboard user -- checked after every render via this effect, not
// inside the click handler (the button's own `disabled` attribute only
// takes effect on the NEXT render).
function WinterRouteTimeSlider({ availableHours, selectedHour, effectiveHour, hasUserPicked, onSelect, t, lang }) {
  const n = availableHours.length;
  const currentIndex = effectiveHour != null ? availableHours.indexOf(effectiveHour) : -1;
  const sliderRef = useRef(null);
  const prevRef = useRef(null);
  const nextRef = useRef(null);

  const prevDisabled = n === 0 || currentIndex <= 0;
  const nextDisabled = n === 0 || currentIndex === -1 || currentIndex >= n - 1;

  useEffect(() => {
    const active = document.activeElement;
    if ((active === prevRef.current && active?.disabled) || (active === nextRef.current && active?.disabled)) {
      sliderRef.current?.focus();
    }
  }, [currentIndex, n]);

  function handleSliderChange(e) {
    const idx = Number(e.target.value);
    if (!Number.isInteger(idx) || idx < 0 || idx >= n) return;
    onSelect(availableHours[idx]);
  }
  function goPrev() {
    if (!prevDisabled) onSelect(availableHours[currentIndex - 1]);
  }
  function goNext() {
    if (!nextDisabled) onSelect(availableHours[currentIndex + 1]);
  }

  const fullLabel = effectiveHour != null ? formatWinterRouteHourFull(effectiveHour, lang) : "—";
  const valueText = effectiveHour != null ? formatWinterRouteHourValueText(effectiveHour, lang) : "—";
  // P4 -- marks positioned with a thumb-width CSS correction (a native
  // range's thumb center never reaches the track's physical edges), not
  // a raw percentage -- CC's chosen/documented method (cc-report.md):
  // `calc((100% - thumbPx) * fraction + thumbPx / 2)`, thumbPx a CSS
  // constant (16px, a typical default/accent-color thumb width; verified
  // against the thumb/label alignment visually in the P8 evidence
  // screenshots, not measured in jsdom). Secondary (non-edge, non-date-
  // break) marks are hidden below `sm:` so the row stays readable on a
  // narrow phone, per P4's own "aðlöguð með Tailwind sm: flokkum".
  const marks = n > 1 ? winterRouteTimeSliderMarks(availableHours) : [];
  const showFallbackNotice = hasUserPicked && selectedHour != null && !availableHours.includes(selectedHour);

  return (
    <div className="mt-3" data-testid="winter-route-time-slider">
      <label htmlFor="winter-route-data-hour" className="text-sm font-medium text-slate-700 dark:text-slate-200">
        {t("winterRouteDataHourLabel")}
      </label>
      <p className="mt-1 text-base font-semibold text-slate-800 dark:text-slate-100">{fullLabel}</p>
      <div className="mt-2 flex items-center gap-2">
        <button
          ref={prevRef}
          type="button"
          onClick={goPrev}
          disabled={prevDisabled}
          aria-label={t("winterRoutePrevHourButton")}
          className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg border border-slate-300 text-slate-700 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200"
        >
          ‹
        </button>
        <div className="relative flex-1">
          <input
            ref={sliderRef}
            id="winter-route-data-hour"
            type="range"
            min={0}
            max={Math.max(0, n - 1)}
            step={1}
            value={currentIndex >= 0 ? currentIndex : 0}
            disabled={n <= 1}
            onChange={handleSliderChange}
            aria-valuetext={valueText}
            className="h-6 w-full accent-sky-600"
          />
          {marks.length > 0 ? (
            <div aria-hidden="true" className="relative mt-1 h-4 text-[10px] text-slate-500 dark:text-slate-400">
              {marks.map((m) => (
                <span
                  key={m.index}
                  className={m.primary ? "absolute whitespace-nowrap" : "absolute hidden whitespace-nowrap sm:inline"}
                  style={{ left: `calc((100% - 16px) * ${m.index / (n - 1)} + 8px)`, transform: "translateX(-50%)" }}
                >
                  {m.label}
                </span>
              ))}
            </div>
          ) : null}
        </div>
        <button
          ref={nextRef}
          type="button"
          onClick={goNext}
          disabled={nextDisabled}
          aria-label={t("winterRouteNextHourButton")}
          className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg border border-slate-300 text-slate-700 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200"
        >
          ›
        </button>
      </div>
      <p className="mt-1 text-xs italic text-slate-500 dark:text-slate-400">{t("winterRouteSameForecastTimeNoteChoose")}</p>
      {showFallbackNotice ? (
        <p role="status" className="mt-1 text-xs text-amber-600 dark:text-amber-300">
          {t("winterRouteTimeNoLongerAvailable")}
        </p>
      ) : null}
    </div>
  );
}

// Ticket #503 (B<->H) / westfjords-batch — the actual weather/road body for
// a confirmed /api/winter-route-data response, for any of the 7 connected
// pairs. Own local-only (no-fetch) shared hour selection — same #490 R1
// discipline as every other <select> in this file (plain onChange, no
// focus-moving ref/effect). The data body is outside live status regions
// (P6c). Point count (3-18) and the largest-gap caveat are computed from
// the actual response (P6a) via approxDistanceFromStartKm.
//
// Ticket #492, first overview round — restructured: the road/closures
// overview now comes FIRST (above the weather table, P4), the shared hour
// control sits directly above the single weather table (P1/P2, replacing
// the former repeated ForecastCard grid — ForecastCard itself is
// untouched and still used by the legacy fixed-route view below), and the
// road/forecast timestamp lines move up near their own sections (P5)
// instead of only appearing in the bottom attribution block.
//
// Ticket #492, time-slider -- the former native <select> is now
// `WinterRouteTimeSlider` above (P1/P3), and P5(i) reverses the previous
// DOM order: RoadOverviewSection now comes BEFORE the time control, which
// sits directly above `role="table"` with nothing else between them (the
// weather heading/notes/stale-line all moved to above the control).
function WinterRouteDataView({
  data,
  t,
  lang,
  sectionCoverageNote = false,
  isFixedRoute = false,
  routeGeometry = null,
  routeCoordinates = null,
  estimatedConnectorLengthM = 0,
  mapRouteKey = null,
}) {
  const now = useNowTicking();
  const availableHours = useMemo(() => {
    const hours = data.forecast.available ? data.forecast.window.expectedHours : [];
    return hours.filter((h) => new Date(`${h}:00Z`).getTime() > now.getTime());
  }, [data, now]);
  // Ticket #492, time-slider, P1(iii) -- `selectedHour` starts as "nothing
  // picked yet" (`null`), not the first available hour: an untouched
  // default that later ages out of `availableHours` must never trigger
  // the "previous time no longer available" notice below. `hasUserPicked`
  // only ever becomes true via the slider/step-button's own `onSelect`
  // (never set from this initial state or from the tick-driven
  // `availableHours` recompute), so the notice is shown only when the
  // user's OWN real choice is the one that disappeared.
  const [selectedHour, setSelectedHour] = useState(null);
  const [hasUserPicked, setHasUserPicked] = useState(false);
  const effectiveHour = selectedHour && availableHours.includes(selectedHour) ? selectedHour : (availableHours[0] ?? null);
  function handleSelectHour(hour) {
    setSelectedHour(hour);
    setHasUserPicked(true);
  }

  // P8(d) -- a fixed disclaimer on any route whose own real measured
  // length is >= ~400km (computed from routeLengthM, never hardcoded to
  // "north" or any specific pair): the per-point forecast compares
  // weather at the SAME chosen time along the route, not conditions when
  // a traveller actually reaches each place. No ETA/arrival/departure.
  const isLongRoute = typeof data.routeLengthM === "number" && data.routeLengthM >= 400000;

  const pointCount = data.forecast.available ? data.forecast.points.length : 0;
  const largestGap = useMemo(() => {
    if (!data.forecast.available) return null;
    // P5(a) westfjords-completion: a point without its own forecast data
    // does not count as a "point" for the gap calculation -- otherwise a
    // temporarily unavailable point would understate the real gap.
    const pts = data.forecast.points.filter((p) => p.available && Number.isFinite(p.approxDistanceFromStartKm));
    if (pts.length < 2) return null;
    let best = null;
    for (let i = 1; i < pts.length; i++) {
      const km = pts[i].approxDistanceFromStartKm - pts[i - 1].approxDistanceFromStartKm;
      if (!best || km > best.km) best = { km, a: pts[i - 1], b: pts[i] };
    }
    return best;
  }, [data]);

  // Ticket #503 source-time -- P4: the server stamp taken BEFORE road/
  // forecast is awaited, never a derived fetch time; invalid/missing
  // input simply omits the line (never "— UTC").
  const generatedAtText = formatValidatedUtcTimestamp(data.generatedAt);

  // P2 -- the OLDEST valid upstream export timestamp among road sections
  // (more conservative than the first; all sections share one feed's own
  // export time in practice), only when segmentsAvailable is true. This
  // is the real Vegagerðin export time, never a derived fetchedAt.
  const roadExportedAtText = useMemo(() => {
    if (!data.roadMeta?.segmentsAvailable) return null;
    const validTimestamps = (data.roadSections ?? [])
      .map((s) => s.export?.dagsKeyrtUt)
      .filter((ts) => typeof ts === "string" && Number.isFinite(Date.parse(ts)));
    if (validTimestamps.length === 0) return null;
    const oldest = validTimestamps.reduce((a, b) => (Date.parse(a) <= Date.parse(b) ? a : b));
    return formatValidatedUtcTimestamp(oldest);
  }, [data]);

  // P3 -- cache age at response time, never a ticking "current" age; gated
  // on each data part's own `available` flag so an unavailable feed's
  // `cacheAgeMs: 0` is never shown as a confident "under a minute".
  const roadCacheAge = data.roadMeta?.available ? cacheAgeMinutesDisplay(data.roadMeta.cacheAgeMs) : null;
  const forecastCacheAge = data.forecast.available ? cacheAgeMinutesDisplay(data.forecast.cacheAgeMs) : null;

  return (
    <div className="mt-4">
      {/* Ticket #492, time-slider, P5(i) -- DOM order is now road overview
          FIRST, then the time control, then `role="table"` with NOTHING
          else between the control and the table: the weather heading and
          its own notes (coverage/long-route/gap/stale) all moved to
          ABOVE the control, inside the same <section> as the table, so
          they no longer sit between the control and the table either. */}
      <div className="mt-6">
        <RoadOverviewSection data={data} roadExportedAtText={roadExportedAtText} t={t} lang={lang} sectionCoverageNote={sectionCoverageNote} routeGeometry={routeGeometry} />
      </div>

      <WinterRouteMap
        coordinates={routeCoordinates}
        isFixedRoute={isFixedRoute}
        forecastPoints={data.forecast.available ? data.forecast.points : []}
        roadSections={data.roadSections}
        effectiveHour={effectiveHour}
        estimatedConnectorLengthM={estimatedConnectorLengthM}
        lang={lang}
        t={t}
        routeKey={mapRouteKey}
      />

      <section className="mt-6">
        <h3 id="winter-route-data-weather-heading" className="text-sm font-semibold text-slate-700 dark:text-slate-200">
          {data.forecast.available ? t("winterRouteDataForecastHeading").replace("{count}", String(pointCount)) : t("winterRouteForecastUnavailable")}
        </h3>
        {data.forecast.available ? <p className="mt-1 text-xs italic text-slate-500 dark:text-slate-400">{t("winterRouteNoCoveragePointsNote")}</p> : null}
        {isLongRoute ? <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{t("winterRouteLongRouteComparisonNote")}</p> : null}
        {largestGap ? (
          <p className="mt-1 text-xs italic text-slate-500 dark:text-slate-400">
            {t("winterRouteLargestGapNote")
              .replace("{km}", formatDecimal(largestGap.km, lang, 1))
              .replace("{pointA}", shortenWinterRoutePointLabel(lang === "is" ? largestGap.a.labelIs : largestGap.a.labelEn, lang))
              .replace("{pointB}", shortenWinterRoutePointLabel(lang === "is" ? largestGap.b.labelIs : largestGap.b.labelEn, lang))}
          </p>
        ) : null}
        {data.forecast.available && data.forecast.stale ? (
          <p className="mt-1 text-xs text-amber-600 dark:text-amber-300">{t("winterRouteForecastStaleServed").replace("{minutes}", String(Math.round((data.forecast.cacheAgeMs || 0) / 60000)))}</p>
        ) : null}

        {data.forecast.available && availableHours.length > 0 ? (
          <WinterRouteTimeSlider
            availableHours={availableHours}
            selectedHour={selectedHour}
            effectiveHour={effectiveHour}
            hasUserPicked={hasUserPicked}
            onSelect={handleSelectHour}
            t={t}
            lang={lang}
          />
        ) : !data.forecast.available ? null : (
          <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">{t("winterRouteForecastUnavailable")}</p>
        )}

        {data.forecast.available ? (
          <WinterRoutePointsTable points={data.forecast.points} effectiveHour={effectiveHour} t={t} lang={lang} headingId="winter-route-data-weather-heading" />
        ) : null}
      </section>

      {/* Ticket #492, round 3 (UX priority), P6 -- "Um gögnin": the
          response-prepared timestamp (never called "fetched/updated",
          req5) and both parts' internal cache age now live ONLY here,
          never duplicated in the main view above. Attribution/legal text
          is unchanged and stays its own separate, always-visible block
          below (stale/errors are already shown outside any details,
          higher up). */}
      <details className="mt-6 rounded-xl border border-slate-200/70 bg-white/60 px-4 py-3 text-xs text-slate-500 dark:border-slate-800/70 dark:bg-slate-900/60 dark:text-slate-400">
        <summary className="cursor-pointer text-sm font-medium text-slate-700 dark:text-slate-200">{t("winterRouteAboutDataSummary")}</summary>
        <div className="mt-2 space-y-1 leading-relaxed">
          {generatedAtText ? <p>{t("winterRouteDataGeneratedAtLine").replace("{time}", generatedAtText)}</p> : null}
          {roadCacheAge ? (
            <p>{roadCacheAge.underOneMinute ? t("winterRouteRoadCacheAgeUnderMinuteLine") : t("winterRouteRoadCacheAgeLine").replace("{minutes}", String(roadCacheAge.minutes))}</p>
          ) : null}
          {forecastCacheAge ? (
            <p>{forecastCacheAge.underOneMinute ? t("winterRouteForecastCacheAgeUnderMinuteLine") : t("winterRouteForecastCacheAgeLine").replace("{minutes}", String(forecastCacheAge.minutes))}</p>
          ) : null}
        </div>
      </details>

      {/* Ticket #503 source-time -- same attribution/legal text the
          legacy fixed-route view already shows (P1: no new wording).
          Outside role="status": the sr-only status line in the parent
          only ever announces the heading, never this block. */}
      <section className="mt-4 rounded-xl border border-slate-200/70 bg-white/60 px-4 py-4 text-xs leading-relaxed text-slate-500 dark:border-slate-800/70 dark:bg-slate-900/60 dark:text-slate-400">
        <p>{t("winterRouteAttributionRoadLine")}</p>
        <p>{t("winterRouteAttributionWeatherLine")}</p>
        <p>{t("winterRouteModifiedBy")}</p>
        <p>{t("winterRouteNoEndorsement")}</p>
        <p className="font-medium">{t("winterRouteOfficialOverride")}</p>
        <p>{t("winterRouteNotSafetyAdvice")}</p>
        <p className="mt-2 flex flex-wrap gap-3">
          <a
            href={VEGAGERDIN_LINKS[lang === "en" ? "en" : "is"]}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sky-600 hover:text-sky-700 dark:text-sky-400 dark:hover:text-sky-300 underline-offset-4 hover:underline"
          >
            {t("winterRouteOfficialSourceLinkRoad")}
          </a>
          <a
            href={OPEN_METEO_TERMS_LINK}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sky-600 hover:text-sky-700 dark:text-sky-400 dark:hover:text-sky-300 underline-offset-4 hover:underline"
          >
            {t("winterRouteOfficialSourceLinkWeather")}
          </a>
        </p>
      </section>
    </div>
  );
}

// Ticket #502 — the new primary "Velja staði" Frá/Til search/select +
// route-base result flow (approved-prompt-v1.md). Request lifecycle
// (abort/generation-guard/draft-vs-applied) follows the same proven
// pattern as the legacy routeId effect above, adapted for an explicit
// submit-handler request instead of a mount/dependency-driven effect
// (P4a: no mount-effect-fetch here at all — only "Sýna leið" fetches).
function WinterRouteGeometrySection({ t, lang, onAppliedChange }) {
  const [draftFrom, setDraftFrom] = useState(DEFAULT_GEOMETRY_FROM);
  const [draftTo, setDraftTo] = useState(DEFAULT_GEOMETRY_TO);
  const [applied, setApplied] = useState(null); // { from, to } | null -- null until first "Sýna leið"
  const [requestState, setRequestState] = useState({ key: null, loading: false, result: null });

  const sectionRef = useRef(null);
  const submitRef = useRef(null);
  const pendingFocusRef = useRef(null);
  const requestIdRef = useRef(0);
  const controllerRef = useRef(null);
  useEffect(() => () => controllerRef.current?.abort(), []);
  useEffect(() => {
    onAppliedChange?.(applied);
  }, [applied, onAppliedChange]);

  // Ticket #503, P6(a) — the B<->H weather/road data fetch, a SEPARATE
  // request lifecycle from the geometry one above (own AbortController/
  // requestId), gated strictly on: applied pair is B<->H, draft still
  // matches applied, and the geometry result currently on screen is a
  // real geometry_only response (never fired for same_place/unsupported/
  // other pairs/while the geometry request itself is loading).
  const [dataRequestState, setDataRequestState] = useState({ key: null, loading: false, result: null });
  const dataRequestIdRef = useRef(0);
  const dataControllerRef = useRef(null);
  const lastDataKeyRef = useRef(null);
  useEffect(() => () => dataControllerRef.current?.abort(), []);

  function runRequest(from, to, option, focusTarget = null) {
    pendingFocusRef.current = focusTarget ? { target: focusTarget, from, to } : null;
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    const thisRequestId = ++requestIdRef.current;
    const key = `${from}|${to}|${option ?? ""}`;
    setRequestState({ key, loading: true, result: null });

    const params = new URLSearchParams({ from, to });
    if (option) params.set("option", option);

    fetch(`/api/winter-route-geometry?${params.toString()}`, { signal: controller.signal })
      .then(async (res) => {
        let payload = null;
        try {
          payload = await res.json();
        } catch {
          payload = null;
        }
        return { httpStatus: res.status, payload };
      })
      .catch((err) => {
        if (err?.name === "AbortError") return undefined;
        return { httpStatus: null, payload: null };
      })
      .then((resolved) => {
        if (!resolved) return; // aborted -- superseded request, nothing to apply
        if (requestIdRef.current !== thisRequestId) return; // superseded by a later request
        const classified = classifyWinterRouteGeometryResponse({
          httpStatus: resolved.httpStatus,
          payload: resolved.payload,
          applied: { from, to, option: option ?? null },
        });
        setRequestState({ key, loading: false, result: classified });
      });
  }

  // Ticket #492, direct-flow, C1/C2 -- the single fixed-route-adapter
  // request, using the SAME requestState/controllerRef/requestIdRef as
  // the geometry request above (this is just "the result of submitting
  // a draft", not something intrinsically geometry-specific) so abort/
  // requestId/retry/swap/draft-vs-applied protections are identical,
  // never a second parallel lifecycle.
  function runFixedRequest(from, to, routeId, focusTarget = null) {
    pendingFocusRef.current = focusTarget ? { target: focusTarget, from, to } : null;
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    const thisRequestId = ++requestIdRef.current;
    const key = `${from}|${to}|`;
    setRequestState({ key, loading: true, result: null });

    fetch(`/api/winter-route?routeId=${routeId}`, { signal: controller.signal })
      .then(async (res) => {
        let payload = null;
        try {
          payload = await res.json();
        } catch {
          payload = null;
        }
        return { httpStatus: res.status, payload };
      })
      .catch((err) => (err?.name === "AbortError" ? undefined : { httpStatus: null, payload: null }))
      .then((resolved) => {
        if (!resolved) return;
        if (requestIdRef.current !== thisRequestId) return;
        const route = WINTER_ROUTE_OPTIONS.find((r) => r.routeId === routeId);
        const ok = resolved.httpStatus === 200 && route && validFixedRouteData(resolved.payload, routeId, route);
        setRequestState({
          key,
          loading: false,
          // C3 -- normalization adds nothing beyond the one rename this
          // shared data view already expects (`segments` -> `roadSections`,
          // same objects, same order); no fabricated routeLengthM/
          // isEdgeSegment/chainageKm/geometryId.
          result: ok
            ? { outcome: WINTER_ROUTE_OUTCOME.FIXED_ROUTE, payload: { ...resolved.payload, roadSections: resolved.payload.segments } }
            : { outcome: WINTER_ROUTE_OUTCOME.ERROR },
        });
      });
  }

  function handleSubmit(e) {
    e.preventDefault();
    // Ticket #526, C2 -- a map-driven draft can hold the empty sentinel
    // (or, in principle, a stale id) on either side; guard here, before
    // setApplied/any request, so an incomplete/invalid draft can never
    // apply or fetch, from Enter, the button, or a programmatic submit.
    if (!isKnownWinterRoutePlaceId(draftFrom) || !isKnownWinterRoutePlaceId(draftTo)) return;
    setApplied({ from: draftFrom, to: draftTo });

    // C1 -- same-place guard for the two new fixed-route-only ids (vik/
    // borgarnes): the geometry endpoint has no knowledge of either, so a
    // same-id submission would otherwise resolve as a confusing
    // "unsupported" instead of the existing, already-correct same-place
    // message. The original 11 ids keep going through the real geometry
    // endpoint's own `same_place` classification unchanged (already
    // covered by its own real accessApproach data -- see P5(h)'s own
    // existing test) -- this is additive, not a replacement.
    if (draftFrom === draftTo && WINTER_ROUTE_CLIENT_SAME_PLACE_IDS.has(draftFrom)) {
      controllerRef.current?.abort();
      requestIdRef.current += 1; // invalidate any in-flight request; nothing to apply from it
      setRequestState({ key: `${draftFrom}|${draftTo}|`, loading: false, result: { outcome: WINTER_ROUTE_OUTCOME.SAME_PLACE, payload: {} } });
      return;
    }

    const fixedRouteId = resolveDirectPairRouteId(draftFrom, draftTo);
    if (fixedRouteId) {
      runFixedRequest(draftFrom, draftTo, fixedRouteId);
      return;
    }
    runRequest(draftFrom, draftTo, null);
  }

  function handleSwap() {
    // Ticket #526 correction (D1, N1) -- decided synchronously from the
    // PRE-swap draft values, before they're exchanged below: if the map
    // picker has a target armed and swapping moves the empty/unconfirmed
    // side to the other letter, the armed target must follow it so the
    // next click fills the actually-empty side instead of overwriting the
    // one swap just filled. A complete pair's swap (both known) and a
    // both-empty reset's swap are deliberately left untouched.
    endpointSelection.onSwap(draftFrom, draftTo);
    setDraftFrom(draftTo);
    setDraftTo(draftFrom);
  }

  // Ticket #526 -- the map endpoint picker's own selection-contract state
  // machine (armed target/new-pair-vs-edit), lifted here (not owned by
  // the picker itself) so the existing text PlaceFields below can also
  // disarm it on a matching commit ("mixed text/map selection must
  // complete the same pending pair") without this hook ever touching the
  // id VALUES itself -- those stay exactly draftFrom/draftTo.
  const endpointSelection = useWinterRouteEndpointSelection({ onSetFrom: setDraftFrom, onSetTo: setDraftTo });

  // Ticket #526 -- text-field commits stay otherwise byte-identical to
  // the existing setDraftFrom/setDraftTo (typing/focus/blur/Escape/Enter
  // behavior from #509 is completely untouched); the only addition is
  // telling the picker's own armed state that ITS currently-armed side,
  // if any, was just confirmed by text instead of a map click.
  function handleDraftFromTextCommit(id) {
    setDraftFrom(id);
    endpointSelection.disarmIfMatches("A");
  }
  function handleDraftToTextCommit(id) {
    setDraftTo(id);
    endpointSelection.disarmIfMatches("B");
  }

  function handleSelectOption(optionId) {
    if (!applied) return;
    runRequest(applied.from, applied.to, optionId, optionId);
  }

  const draftMatchesApplied = Boolean(applied) && draftFrom === applied.from && draftTo === applied.to;
  // The CURRENT applied key reflects whichever option (if any) the result
  // currently on screen was fetched for -- read from the in-flight/last
  // settled request's own key, never re-derived from `applied` alone, so
  // an option switch's own loading/result is tracked correctly too.
  const currentOption = requestState.key && applied ? requestState.key.slice(`${applied.from}|${applied.to}|`.length) || null : null;
  const currentKey = applied ? `${applied.from}|${applied.to}|${currentOption ?? ""}` : null;
  const isCurrentLoading = requestState.loading && requestState.key === currentKey;
  const view = !requestState.loading && requestState.key === currentKey ? requestState.result : null;
  // Ticket #526, C2 -- disabled both while a matching request is in
  // flight (existing behavior) AND whenever the draft is incomplete/
  // invalid (the map picker's own empty sentinel, or any id outside the
  // frozen 57-id set), so the old prefilled B can never be submitted by
  // accident while a map selection is only half-made.
  const submitDisabled =
    (requestState.loading && requestState.key === `${draftFrom}|${draftTo}|`) ||
    !isKnownWinterRoutePlaceId(draftFrom) ||
    !isKnownWinterRoutePlaceId(draftTo);

  // P8(a) -- ring pairs are only data-eligible once the geometry response
  // itself carries a resolved selectedOption (south|north); that value
  // (never re-derived client-side) is what the data request sends back.
  const isRingPair = Boolean(applied) && isRingOptionPair(applied.from, applied.to);
  const ringSelectedOption = isRingPair ? view?.payload?.selectedOption : null;
  // Ticket #493 network-connection -- same P8a discipline as the ring
  // pairs above: a mixed ring<->Westfjords pair is only data-eligible
  // once the geometry response itself carries a resolved selectedOption
  // (via-baulan|via-hrutafjordur), never hardcoded/re-derived client-side.
  const isMixedPair = Boolean(applied) && isMixedRingWestfjordsPair(applied.from, applied.to);
  const mixedSelectedOption = isMixedPair ? view?.payload?.selectedOption : null;
  // Ticket #493 borgarnes-network -- same P8a discipline as the ring and
  // mixed pairs above: a Borgarnes<->ring-place pair is only data-eligible
  // once the geometry response itself carries a resolved selectedOption
  // (south|north), never hardcoded/re-derived client-side.
  const isBorgarnesPair = Boolean(applied) && isBorgarnesRingPair(applied.from, applied.to);
  const borgarnesSelectedOption = isBorgarnesPair ? view?.payload?.selectedOption : null;
  // Ticket #493 akranes-network -- same P8a discipline again: an
  // Akranes pair is only data-eligible once the geometry response
  // itself carries a resolved selectedOption, whichever option shape
  // (south|north or via-baulan|via-hrutafjordur) its own destination
  // kind uses.
  const isAkranesPair = Boolean(applied) && isAkranesNetworkPair(applied.from, applied.to);
  const akranesSelectedOption = isAkranesPair ? view?.payload?.selectedOption : null;
  // Ticket #492, direct-flow, C2 -- a fixed-route result IS the final
  // data already (one single fetch, no separate geometry+data two-step
  // at all) -- data-eligible the moment the request settles, with no
  // geometryId concept involved.
  const isFixedRoute = view?.outcome === WINTER_ROUTE_OUTCOME.FIXED_ROUTE;
  const isBildudalur = Boolean(applied) && isBildudalurPair(applied.from,applied.to);
  const bildudalurOption = isBildudalur ? view?.payload?.selectedOption : null;
  const isVik = Boolean(applied) && isVikPair(applied.from,applied.to);
  const isGrindavik = Boolean(applied) && isGrindavikPair(applied.from,applied.to);
  const isKef = Boolean(applied) && isKefPair(applied.from,applied.to);
  const isKeflavik = Boolean(applied) && isKeflavikPair(applied.from,applied.to);
  const isHafnarfjordur = Boolean(applied) && isHafnarfjordurPair(applied.from,applied.to);
  const isKopavogur = Boolean(applied) && isKopavogurPair(applied.from,applied.to);
  const isMosfellsbaer = Boolean(applied) && isMosfellsbaerPair(applied.from,applied.to);
  const isLaugarvatn = Boolean(applied) && isLaugarvatnPair(applied.from,applied.to);
  const isFludir = Boolean(applied) && isFludirPair(applied.from,applied.to);
  const isThorlakshofn = Boolean(applied) && isThorlakshofnPair(applied.from,applied.to);
  const isHveragerdi = Boolean(applied) && isHveragerdiPair(applied.from,applied.to);
  const isHvolsvollur = Boolean(applied) && isHvolsvollurPair(applied.from,applied.to);
  const isSkaftafell = Boolean(applied) && isSkaftafellPair(applied.from,applied.to);
  const isKirkjubaejarklaustur = Boolean(applied) && isKirkjubaejarklausturPair(applied.from,applied.to);
  const isHofn = Boolean(applied) && isHofnPair(applied.from,applied.to);
  const isDjupivogur = Boolean(applied) && isDjupivogurPair(applied.from,applied.to);
  const isFaskrudsfjordur = Boolean(applied) && isFaskrudsfjordurPair(applied.from,applied.to);
  const isReydarfjordur = Boolean(applied) && isReydarfjordurPair(applied.from,applied.to);
  const isEskifjordur = Boolean(applied) && isEskifjordurPair(applied.from,applied.to);
  const isNeskaupstadur = Boolean(applied) && isNeskaupstadurPair(applied.from,applied.to);
  const isVopnafjordur = Boolean(applied) && isVopnafjordurPair(applied.from,applied.to);
  const isThorshofn = Boolean(applied) && isThorshofnPair(applied.from,applied.to);
  const isRaufarhofn = Boolean(applied) && isRaufarhofnPair(applied.from,applied.to);
  const isKopasker = Boolean(applied) && isKopaskerPair(applied.from,applied.to);
  const isReykjahlid = Boolean(applied) && isReykjahlidPair(applied.from,applied.to);
  const isHusavik = Boolean(applied) && isHusavikPair(applied.from,applied.to);
  const isAkureyri = Boolean(applied) && isAkureyriPair(applied.from,applied.to);
  const isDalvik = Boolean(applied) && isDalvikPair(applied.from,applied.to);
  const isOlafsfjordur = Boolean(applied) && isOlafsfjordurPair(applied.from,applied.to);
  const isSiglufjordur = Boolean(applied) && isSiglufjordurPair(applied.from,applied.to);
  const isVarmahlid = Boolean(applied) && isVarmahlidPair(applied.from,applied.to);
  const isSaudarkrokur = Boolean(applied) && isSaudarkrokurPair(applied.from,applied.to);
  const isSkagastrond = Boolean(applied) && isSkagastrondPair(applied.from,applied.to);
  const vikOption = isVik ? view?.payload?.selectedOption : null;
  const grindavikOption = isGrindavik ? view?.payload?.selectedOption : null;
  const kefOption = isKef ? view?.payload?.selectedOption : null;
  const keflavikOption = isKeflavik ? view?.payload?.selectedOption : null;
  const hafnarfjordurOption = isHafnarfjordur ? view?.payload?.selectedOption : null;
  const kopavogurOption = isKopavogur ? view?.payload?.selectedOption : null;
  const mosfellsbaerOption = isMosfellsbaer ? view?.payload?.selectedOption : null;
  const laugarvatnOption = isLaugarvatn ? view?.payload?.selectedOption : null;
  const fludirOption = isFludir ? view?.payload?.selectedOption : null;
  const thorlakshofnOption = isThorlakshofn ? view?.payload?.selectedOption : null;
  const hveragerdiOption = isHveragerdi ? view?.payload?.selectedOption : null;
  const hvolsvollurOption = isHvolsvollur ? view?.payload?.selectedOption : null;
  const skaftafellOption = isSkaftafell ? view?.payload?.selectedOption : null;
  const kirkjubaejarklausturOption = isKirkjubaejarklaustur ? view?.payload?.selectedOption : null;
  const hofnOption = isHofn ? view?.payload?.selectedOption : null;
  const djupivogurOption = isDjupivogur ? view?.payload?.selectedOption : null;
  const faskrudsfjordurOption = isFaskrudsfjordur ? view?.payload?.selectedOption : null;
  const reydarfjordurOption = isReydarfjordur ? view?.payload?.selectedOption : null;
  const eskifjordurOption = isEskifjordur ? view?.payload?.selectedOption : null;
  const neskaupstadurOption = isNeskaupstadur ? view?.payload?.selectedOption : null;
  const vopnafjordurOption = isVopnafjordur ? view?.payload?.selectedOption : null;
  const thorshofnOption = isThorshofn ? view?.payload?.selectedOption : null;
  const raufarhofnOption = isRaufarhofn ? view?.payload?.selectedOption : null;
  const kopaskerOption = isKopasker ? view?.payload?.selectedOption : null;
  const reykjahlidOption = isReykjahlid ? view?.payload?.selectedOption : null;
  const husavikOption = isHusavik ? view?.payload?.selectedOption : null;
  const akureyriOption = isAkureyri ? view?.payload?.selectedOption : null;
  const dalvikOption = isDalvik ? view?.payload?.selectedOption : null;
  const olafsfjordurOption = isOlafsfjordur ? view?.payload?.selectedOption : null;
  const siglufjordurOption = isSiglufjordur ? view?.payload?.selectedOption : null;
  const varmahlidOption = isVarmahlid ? view?.payload?.selectedOption : null;
  const saudarkrokurOption = isSaudarkrokur ? view?.payload?.selectedOption : null;
  const skagastrondOption = isSkagastrond ? view?.payload?.selectedOption : null;
  const isBlonduos = Boolean(applied) && isBlonduosPair(applied.from,applied.to);
  const blonduosOption = isBlonduos ? view?.payload?.selectedOption : null;
  const isHvammstangi = Boolean(applied) && isHvammstangiPair(applied.from,applied.to);
  const hvammstangiOption = isHvammstangi ? view?.payload?.selectedOption : null;
  const isDrangsnes = Boolean(applied) && isDrangsnesPair(applied.from,applied.to);
  const drangsnesOption = isDrangsnes ? view?.payload?.selectedOption : null;
  const isReykholar = Boolean(applied) && isReykholarPair(applied.from,applied.to);
  const reykholarOption = isReykholar ? view?.payload?.selectedOption : null;
  const isThingeyri = Boolean(applied) && isThingeyriPair(applied.from,applied.to);
  const thingeyriOption = isThingeyri ? view?.payload?.selectedOption : null;
  const isBolungarvik = Boolean(applied) && isBolungarvikPair(applied.from,applied.to);
  const bolungarvikOption = isBolungarvik ? view?.payload?.selectedOption : null;
  const isSudavik = Boolean(applied) && isSudavikPair(applied.from,applied.to);
  const sudavikOption = isSudavik ? view?.payload?.selectedOption : null;
  const isSnaefellsnes = Boolean(applied) && isSnaefellsnesPair(applied.from,applied.to);
  const snaefellsnesOption = isSnaefellsnes ? view?.payload?.selectedOption : null;
  const isDataEligible =
    Boolean(applied) &&
    draftMatchesApplied &&
    !isCurrentLoading &&
    (isFixedRoute ||
      (view?.outcome === WINTER_ROUTE_OUTCOME.GEOMETRY_ONLY &&
        ((isVik && isValidVikOption(vikOption)) || (isGrindavik && isValidGrindavikOption(grindavikOption)) || (isKef && isValidKefOption(kefOption)) || (isKeflavik && isValidKeflavikOption(keflavikOption)) || (isHafnarfjordur && isValidHafnarfjordurOption(hafnarfjordurOption)) || (isKopavogur && isValidKopavogurOption(kopavogurOption)) || (isMosfellsbaer && isValidMosfellsbaerOption(mosfellsbaerOption)) || (isLaugarvatn && isValidLaugarvatnOption(laugarvatnOption)) || (isFludir && isValidFludirOption(fludirOption)) || (isThorlakshofn && isValidThorlakshofnOption(thorlakshofnOption)) || (isHveragerdi && isValidHveragerdiOption(hveragerdiOption)) || (isHvolsvollur && isValidHvolsvollurOption(hvolsvollurOption)) || (isSkaftafell && isValidSkaftafellOption(skaftafellOption)) || (isKirkjubaejarklaustur && isValidKirkjubaejarklausturOption(kirkjubaejarklausturOption)) || (isHofn && isValidHofnOption(hofnOption)) || (isDjupivogur && isValidDjupivogurOption(djupivogurOption)) || (isFaskrudsfjordur && isValidFaskrudsfjordurOption(faskrudsfjordurOption)) || (isReydarfjordur && isValidReydarfjordurOption(reydarfjordurOption)) || (isEskifjordur && isValidEskifjordurOption(eskifjordurOption)) || (isNeskaupstadur && isValidNeskaupstadurOption(neskaupstadurOption)) || (isVopnafjordur && isValidVopnafjordurOption(vopnafjordurOption)) || (isThorshofn && isValidThorshofnOption(thorshofnOption)) || (isRaufarhofn && isValidRaufarhofnOption(raufarhofnOption)) || (isKopasker && isValidKopaskerOption(kopaskerOption)) || (isReykjahlid && isValidReykjahlidOption(reykjahlidOption)) || (isHusavik && isValidHusavikOption(husavikOption)) || (isAkureyri && isValidAkureyriOption(akureyriOption)) || (isDalvik && isValidDalvikOption(dalvikOption)) || (isOlafsfjordur && isValidOlafsfjordurOption(olafsfjordurOption)) || (isSiglufjordur && isValidSiglufjordurOption(siglufjordurOption)) || (isVarmahlid && isValidVarmahlidOption(varmahlidOption)) || (isSaudarkrokur && isValidSaudarkrokurOption(saudarkrokurOption)) || (isSkagastrond && isValidSkagastrondOption(skagastrondOption)) || (isBlonduos && isValidBlonduosOption(blonduosOption)) || (isHvammstangi && isValidHvammstangiOption(hvammstangiOption)) || (isDrangsnes && isValidDrangsnesOption(drangsnesOption)) || (isReykholar && isValidReykholarOption(reykholarOption)) || (isBildudalur && isValidBildudalurOption(bildudalurOption)) || (isThingeyri && isValidThingeyriOption(thingeyriOption)) || (isBolungarvik && isValidBolungarvikOption(bolungarvikOption)) || (isSudavik && isValidSudavikOption(sudavikOption)) || (isSnaefellsnes && isValidSnaefellsnesOption(snaefellsnesOption)) || isWinterRouteDataPair(applied.from, applied.to) ||
          isRingCompletionPair(applied.from, applied.to) ||
          isBridgePair(applied.from, applied.to) ||
          (isRingPair && (ringSelectedOption === "south" || ringSelectedOption === "north")) ||
          (isMixedPair && (mixedSelectedOption === "via-baulan" || mixedSelectedOption === "via-hrutafjordur")) ||
          (isBorgarnesPair && (borgarnesSelectedOption === "south" || borgarnesSelectedOption === "north")) ||
          (isAkranesPair && (akranesSelectedOption === "south" || akranesSelectedOption === "north" || akranesSelectedOption === "via-baulan" || akranesSelectedOption === "via-hrutafjordur")))));
  const dataGeometryId = isDataEligible && !isFixedRoute ? view.payload.geometryId : null;
  const dataOption = isDataEligible && !isFixedRoute ? (isVik ? vikOption : isGrindavik ? grindavikOption : isKef ? kefOption : isKeflavik ? keflavikOption : isHafnarfjordur ? hafnarfjordurOption : isKopavogur ? kopavogurOption : isMosfellsbaer ? mosfellsbaerOption : isLaugarvatn ? laugarvatnOption : isFludir ? fludirOption : isThorlakshofn ? thorlakshofnOption : isHveragerdi ? hveragerdiOption : isHvolsvollur ? hvolsvollurOption : isSkaftafell ? skaftafellOption : isKirkjubaejarklaustur ? kirkjubaejarklausturOption : isHofn ? hofnOption : isDjupivogur ? djupivogurOption : isFaskrudsfjordur ? faskrudsfjordurOption : isReydarfjordur ? reydarfjordurOption : isEskifjordur ? eskifjordurOption : isNeskaupstadur ? neskaupstadurOption : isVopnafjordur ? vopnafjordurOption : isThorshofn ? thorshofnOption : isRaufarhofn ? raufarhofnOption : isKopasker ? kopaskerOption : isReykjahlid ? reykjahlidOption : isHusavik ? husavikOption : isAkureyri ? akureyriOption : isDalvik ? dalvikOption : isOlafsfjordur ? olafsfjordurOption : isSiglufjordur ? siglufjordurOption : isVarmahlid ? varmahlidOption : isSaudarkrokur ? saudarkrokurOption : isSkagastrond ? skagastrondOption : isBlonduos ? blonduosOption : isHvammstangi ? hvammstangiOption : isDrangsnes ? drangsnesOption : isReykholar ? reykholarOption : isBildudalur ? bildudalurOption : isThingeyri ? thingeyriOption : isBolungarvik ? bolungarvikOption : isSudavik ? sudavikOption : isSnaefellsnes ? snaefellsnesOption : isRingPair ? ringSelectedOption : isMixedPair ? mixedSelectedOption : isBorgarnesPair ? borgarnesSelectedOption : isAkranesPair ? akranesSelectedOption : null) : null;
  const currentDataKey = isDataEligible && !isFixedRoute && dataGeometryId ? `${applied.from}|${applied.to}|${dataOption ?? ""}|${dataGeometryId}` : null;
  // Ticket #492, route-map -- a stable identity string for the map's own
  // fitBounds re-trigger (never the hour/popup state): fixed routes have
  // no geometryId at all, so they get their own routeId-based key instead
  // of `currentDataKey` (which is `null` for them).
  const mapRouteKey = isDataEligible
    ? (isFixedRoute ? `fixed|${applied.from}|${applied.to}|${view.payload.routeId}` : currentDataKey)
    : null;
  const isDataLoading = !isFixedRoute && dataRequestState.loading && dataRequestState.key === currentDataKey;
  const dataView = isFixedRoute
    ? { ok: true, payload: view.payload }
    : (!dataRequestState.loading && dataRequestState.key === currentDataKey ? dataRequestState.result : null);

  useEffect(() => {
    if (!isDataEligible || !dataGeometryId) {
      if (lastDataKeyRef.current !== null) {
        dataControllerRef.current?.abort();
        lastDataKeyRef.current = null;
        setDataRequestState({ key: null, loading: false, result: null });
      }
      return undefined;
    }

    const key = `${applied.from}|${applied.to}|${dataOption ?? ""}|${dataGeometryId}`;
    if (lastDataKeyRef.current === key) return undefined; // StrictMode double-invoke / already current
    lastDataKeyRef.current = key;

    dataControllerRef.current?.abort();
    const controller = new AbortController();
    dataControllerRef.current = controller;
    const thisRequestId = ++dataRequestIdRef.current;
    setDataRequestState({ key, loading: true, result: null });

    const params = new URLSearchParams({ from: applied.from, to: applied.to, geometryId: dataGeometryId });
    if (dataOption) params.set("option", dataOption);
    fetch(`/api/winter-route-data?${params.toString()}`, { signal: controller.signal })
      .then(async (res) => {
        let payload = null;
        try {
          payload = await res.json();
        } catch {
          payload = null;
        }
        return { httpStatus: res.status, payload };
      })
      .catch((err) => (err?.name === "AbortError" ? undefined : { httpStatus: null, payload: null }))
      .then((resolved) => {
        if (!resolved) return;
        if (dataRequestIdRef.current !== thisRequestId) return;
        const ok = resolved.httpStatus === 200 && validRouteData(resolved.payload, applied.from, applied.to, dataGeometryId);
        setDataRequestState({ key, loading: false, result: ok ? { ok: true, payload: resolved.payload } : { ok: false } });
      });

    return undefined;
  }, [isDataEligible, dataGeometryId, dataOption, applied?.from, applied?.to]);

  useEffect(() => {
    const intent = pendingFocusRef.current;
    if (!intent || requestState.loading) return;
    pendingFocusRef.current = null;
    // Restore only the control removed by the user's own option/retry action.
    // A user who moved elsewhere during the request keeps their focus.
    if (draftFrom !== intent.from || draftTo !== intent.to || sectionRef.current?.closest("[hidden]") || document.activeElement !== document.body) return;
    const option = sectionRef.current?.querySelector(`[data-route-option="${intent.target}"]`);
    (option ?? sectionRef.current?.querySelector("[data-route-retry]") ?? submitRef.current)?.focus();
  }, [requestState, draftFrom, draftTo]);

  return (
    <div ref={sectionRef} className="mt-6">
      {/* Ticket #526 -- one short intro sentence above the form. */}
      <p className="mb-3 text-sm text-slate-600 dark:text-slate-300">{t("winterRouteChooseIntro")}</p>
      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
        <PlaceField
          idPrefix="winter-route-from"
          label={t("winterRouteFromLabel")}
          searchLabel={t("winterRouteFromSearchLabel")}
          noResultsText={t("winterRouteNoSearchResults")}
          value={draftFrom}
          onChange={handleDraftFromTextCommit}
          lang={lang}
          t={t}
        />
        {/* Ticket #492, final-controls, F4 -- ONE swap control, placed in
            the grid BETWEEN the two PlaceFields so DOM/Tab order is always
            From -> swap -> To -> Show route, on both desktop (3-column
            grid, button in the middle column) and mobile (single column,
            where this placement is already the natural stacked order --
            no second, responsive-duplicate button). "⇄" reads as a
            horizontal swap on desktop; rotated 90deg on the stacked mobile
            layout so the glyph still visually points between the two
            fields it swaps. */}
        <button
          type="button"
          onClick={handleSwap}
          aria-label={t("winterRouteSwapLabel")}
          title={t("winterRouteSwapLabel")}
          className="flex h-10 w-10 items-center justify-center self-start justify-self-start rotate-90 rounded-lg border border-slate-300 bg-white text-base text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 sm:self-end sm:rotate-0"
        >
          ⇄
        </button>
        <PlaceField
          idPrefix="winter-route-to"
          label={t("winterRouteToLabel")}
          searchLabel={t("winterRouteToSearchLabel")}
          noResultsText={t("winterRouteNoSearchResults")}
          value={draftTo}
          onChange={handleDraftToTextCommit}
          lang={lang}
          t={t}
        />
        <button
          ref={submitRef}
          type="submit"
          disabled={submitDisabled}
          className="rounded-lg bg-sky-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-60 sm:col-span-3"
        >
          {t("winterRouteShowRouteButton")}
        </button>
      </form>

      {/* Ticket #526 -- the new map endpoint picker, below the form. */}
      <WinterRouteEndpointPicker
        from={draftFrom}
        to={draftTo}
        applied={applied}
        armedTarget={endpointSelection.armedTarget}
        onSelectId={endpointSelection.selectId}
        onArmNewPair={endpointSelection.armNewPair}
        onArmEdit={endpointSelection.armEdit}
        onReset={endpointSelection.reset}
        onConfirmPair={(f, toId) => {
          setDraftFrom(f);
          setDraftTo(toId);
        }}
        lang={lang}
        t={t}
      />

      <div role="status" aria-live="polite" className="mt-4 rounded-xl border border-slate-200/70 bg-white/70 px-4 py-3 dark:border-slate-800/70 dark:bg-slate-900/70">
        {!applied ? null : !draftMatchesApplied ? (
          <p className="text-sm text-slate-600 dark:text-slate-300">{t("winterRouteSelectionChangedNotice")}</p>
        ) : isCurrentLoading ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">{t("winterRouteGeometryLoading")}</p>
        ) : view?.outcome === WINTER_ROUTE_OUTCOME.ERROR ? (
          <div>
            <p className="text-sm text-red-700 dark:text-red-300">{t("winterRouteGenericError")}</p>
            <button
              type="button"
              data-route-retry
              onClick={() => {
                // Ticket #492, direct-flow, R1 -- a fixed pair's own retry
                // must re-run the SAME fixed-route adapter request (same
                // routeId, same requestId/abort machinery), never fall
                // through to the geometry endpoint (which has no data for
                // these two pairs at all and would wrongly resolve as
                // "no route yet" on every retry).
                const fixedRouteId = resolveDirectPairRouteId(applied.from, applied.to);
                if (fixedRouteId) {
                  runFixedRequest(applied.from, applied.to, fixedRouteId, "retry");
                } else {
                  runRequest(applied.from, applied.to, currentOption, "retry");
                }
              }}
              className="mt-2 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              {t("winterRouteRetryButton")}
            </button>
          </div>
        ) : view?.outcome === WINTER_ROUTE_OUTCOME.OPTION_OUTSIDE_LIMIT ? (
          // Ticket #493 ring-option-limit, R4 -- a stale/old applied
          // request (or a direct API link) for a ring option the 100km
          // rule now excludes. One action, the existing runRequest/
          // applied/draft/abort machinery -- never an automatic switch,
          // never stale weather/road data shown under the new selection
          // (data only ever fetches again once THIS request settles as
          // GEOMETRY_ONLY, same as any other option change).
          <div>
            <p className="text-sm text-slate-600 dark:text-slate-300">{t("winterRouteOptionOutsideLimitNotice")}</p>
            <button
              type="button"
              onClick={() => runRequest(applied.from, applied.to, null, "retry")}
              className="mt-2 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              {t("winterRouteShowShorterRouteButton")}
            </button>
          </div>
        ) : view?.outcome === WINTER_ROUTE_OUTCOME.NO_ROUTE ? (
          <p className="text-sm text-slate-600 dark:text-slate-300">{t("winterRouteNoRouteYet")}</p>
        ) : view?.outcome === WINTER_ROUTE_OUTCOME.SAME_PLACE || view?.outcome === WINTER_ROUTE_OUTCOME.GEOMETRY_ONLY || view?.outcome === WINTER_ROUTE_OUTCOME.FIXED_ROUTE ? (
          <GeometryResultView
            outcome={view.outcome}
            payload={view.payload}
            applied={applied}
            t={t}
            lang={lang}
            onSelectOption={handleSelectOption}
            dataConnected={Boolean(dataView?.ok)}
          />
        ) : null}
      </div>

      {/* Only request status is live; hour changes do not announce all cards. */}
      {isDataEligible ? (
        <div data-testid="winter-route-data" className="mt-4 rounded-xl border border-slate-200/70 bg-white/70 px-3 py-3 dark:border-slate-800/70 dark:bg-slate-900/70 sm:px-4">
          <p role="status" aria-live="polite" className="sr-only">
            {isDataLoading
              ? t("winterRouteDataLoading")
              : dataView?.ok === false
                ? t("winterRouteGenericError")
                : dataView?.ok
                  ? (dataView.payload.forecast.available
                      ? t("winterRouteDataForecastHeading").replace("{count}", String(dataView.payload.forecast.points.length))
                      : t("winterRouteForecastUnavailable"))
                  : ""}
          </p>
          {dataView?.ok ? (
            <WinterRouteDataView
              data={dataView.payload}
              t={t}
              lang={lang}
              sectionCoverageNote={isFixedRoute && view.payload.routeId === "raudavatn-borgarnes"}
              isFixedRoute={isFixedRoute}
              routeGeometry={isFixedRoute ? null : view.payload}
              routeCoordinates={isFixedRoute ? null : view.payload.coordinates}
              estimatedConnectorLengthM={isFixedRoute ? 0 : (view.payload.estimatedConnectorLengthM ?? 0)}
              mapRouteKey={mapRouteKey}
            />
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export default function WinterRoute() {
  const { t, lang, theme, setLang } = usePageRouteProps();
  useThemeClass(theme === "dark");

  // Ticket #492, direct-flow -- the former "Fastar veðurleiðir"/"Velja
  // staði" mode toggle and its entire legacy fixed-route weather flow
  // (routeId <select>, its own fetch effect, RouteSummary/ForecastCard
  // grid, legacy road-section list, legacy attribution block) are
  // removed entirely (source.md "Fjarlægja 'Fastar veðurleiðir' úr
  // notendaviðmóti"): there is now exactly one direct Frá->Til->Sýna
  // leið flow (WinterRouteGeometrySection below), which also serves the
  // two fixed routes (Vík/Borgarnes) via its own frontend adapter -- see
  // WINTER_ROUTE_DIRECT_PAIRS/resolveDirectPairRouteId in
  // winterRouteRoutes.js. `winterRouteRoutes.js`'s own ROUTE_DEFS-
  // parity table, backend, fixtures and their own tests are unaffected
  // -- this removal only reaches identifiers that became unreachable
  // once this component's legacy branch itself was deleted (full list
  // in cc-report.md).
  const [geometryApplied, setGeometryApplied] = useState(null);
  const geometryTitle = geometryApplied
    ? `${winterRoutePlaceName(geometryApplied.from, lang)} → ${winterRoutePlaceName(geometryApplied.to, lang)}`
    : t("winterRouteDefaultHeading");
  // Ticket #510 -- `winterRouteDefaultHeading` is now also the renamed
  // service's own name ("Ferðaveður"/"Route Weather"). Before a route is
  // applied, geometryTitle IS that name already, so the <title> is just
  // "{service} · {brand}" -- appending the service name again here would
  // read "Ferðaveður · Ferðaveður · Eltum Veðrið". After a route is
  // applied, geometryTitle is the route itself, so the service name must
  // be added explicitly: "{route} · {service} · {brand}".
  const brandName = lang === "en" ? "Chase the Weather" : "Eltum Veðrið";
  const pageTitle = geometryApplied
    ? `${geometryTitle} · ${t("winterRouteDefaultHeading")} · ${brandName}`
    : `${geometryTitle} · ${brandName}`;

  return (
    <>
      <Helmet>
        <title>{pageTitle}</title>
      </Helmet>

      <div className="min-h-screen bg-soft-grid text-slate-900 dark:bg-slate-950 dark:text-slate-100">
        {/* Ticket #506 — shared Header (reused across homepage + both
            service pages) replaces this page's own inline sticky header;
            hideTagline unchanged. ServiceNav's compact language button is
            this page's only language control — no Toolbar here, and
            switching is purely in-place (no navigation), so setLang alone
            is enough (no persistence race to guard against). */}
        <Header
          t={t}
          lang={lang}
          hideTagline
          rightSlot={<ServiceNav t={t} lang={lang} onLanguageSwitch={setLang} />}
        />

        <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
          <h1 className="text-2xl font-black tracking-tight md:text-3xl">{geometryTitle}</h1>

          <WinterRouteGeometrySection t={t} lang={lang} onAppliedChange={setGeometryApplied} />
        </main>

        <Footer t={t} />
      </div>
    </>
  );
}
