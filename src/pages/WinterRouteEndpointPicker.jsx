// src/pages/WinterRouteEndpointPicker.jsx
//
// Ticket #526 — the lazy wrapper for the new map endpoint picker. Safe to
// import eagerly from WinterRoute.jsx (CLAUDE.md gotcha: "Leaflet map is
// lazy-loaded — do not import directly") — the real Leaflet-touching
// component lives in WinterRouteEndpointPickerInner.jsx, reached only via
// `lazy(() => import(...))`, same pattern as WinterRouteMap.jsx.
//
// Desktop (>=768px, the same breakpoint WinterRouteMap.jsx uses): shown
// inline below the From/To form by default, and collapses the moment a
// route is submitted (`applied` becomes truthy) so the picker "gives way"
// to the results below it — a "Change route" button (the SAME toggle,
// relabeled) reopens it on the CURRENT pair. Phone: the form stays
// immediately usable; "Choose on map"/"Change route" opens a full-
// viewport, transactional dialog (own local draft — Cancel/Escape/
// backdrop discards it, "Use selection" copies the completed pair back to
// the real form and closes, neither path ever fetches anything).
import React, { lazy, Suspense, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { isKnownWinterRoutePlaceId, winterRoutePlaceName } from "../lib/winterRoutePlaces";
import { useWinterRouteEndpointSelection } from "../hooks/useWinterRouteEndpointSelection";

const WinterRouteEndpointPickerInner = lazy(() => import("./WinterRouteEndpointPickerInner"));

const DESKTOP_MIN_WIDTH = 768;

function readsDesktopWidthOnce() {
  return typeof window !== "undefined" && typeof window.innerWidth === "number" && window.innerWidth >= DESKTOP_MIN_WIDTH;
}

function pairSummary({ from, to, lang, t }) {
  const fromName = isKnownWinterRoutePlaceId(from) ? winterRoutePlaceName(from, lang) : t("winterRouteEndpointPickerUnconfirmed");
  const toName = isKnownWinterRoutePlaceId(to) ? winterRoutePlaceName(to, lang) : t("winterRouteEndpointPickerUnconfirmed");
  return t("winterRouteEndpointPickerSummary").replace("{from}", fromName).replace("{to}", toName);
}

// Ticket #526 -- "Keep text search and form usable while Leaflet loads or
// fails (local error boundary/fallback if needed)": a rejected dynamic
// import (e.g. a blocked/failed chunk request) is NOT caught by Suspense
// alone, so without this boundary it would crash the whole page, taking
// the From/To text search down with it. On catch, this shows a short
// "map unavailable" note in place of the map only — everything above it
// (intro sentence, form, text search, submit) is a separate DOM subtree
// and is completely unaffected.
class EndpointPickerMapBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-[360px] items-center justify-center rounded-xl border border-slate-200/70 bg-white/70 px-4 text-center text-sm text-slate-500 dark:border-slate-800/70 dark:bg-slate-900/70 dark:text-slate-400">
          {this.props.t("winterRouteEndpointPickerMapUnavailable")}
        </div>
      );
    }
    return this.props.children;
  }
}

// Shared by both the desktop inline picker and the phone dialog: status
// line, the New pair/Edit A/Edit B/Reset controls, the pair summary, the
// existing access-point disclaimer (reused verbatim, not a new near-
// duplicate string), and the lazily-loaded Leaflet map itself.
function EndpointPickerBody({ from, to, armedTarget, onSelectId, onArmNewPair, onArmEdit, onReset, lang, t }) {
  const statusText =
    armedTarget === "A" ? t("winterRouteEndpointPickerChooseA") : armedTarget === "B" ? t("winterRouteEndpointPickerChooseB") : null;

  return (
    <div>
      <p role="status" aria-live="polite" className="text-sm font-medium text-slate-700 dark:text-slate-200">
        {statusText || pairSummary({ from, to, lang, t })}
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        <button type="button" onClick={onArmNewPair} className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
          {t("winterRouteEndpointPickerNewPair")}
        </button>
        <button type="button" onClick={() => onArmEdit("A")} className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
          {t("winterRouteEndpointPickerEditA")}
        </button>
        <button type="button" onClick={() => onArmEdit("B")} className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
          {t("winterRouteEndpointPickerEditB")}
        </button>
        <button type="button" onClick={onReset} className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
          {t("winterRouteEndpointPickerReset")}
        </button>
      </div>
      <div className="mt-2">
        <EndpointPickerMapBoundary t={t}>
          <Suspense
            fallback={
              <div className="flex h-[360px] items-center justify-center rounded-xl border border-slate-200/70 bg-white/70 text-sm text-slate-500 dark:border-slate-800/70 dark:bg-slate-900/70 dark:text-slate-400">
                {t("winterRouteEndpointPickerLoading")}
              </div>
            }
          >
            <WinterRouteEndpointPickerInner from={from} to={to} onSelectId={onSelectId} lang={lang} t={t} />
          </Suspense>
        </EndpointPickerMapBoundary>
      </div>
      <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">{t("winterRouteAccessPointDisclaimer")}</p>
    </div>
  );
}

// Ticket #526, C5 — a trimmed version of RoutePlannerDetailsModal.jsx's
// own established focus-trap/scroll-lock pattern (the only prior
// precedent in this codebase): real Tab containment, Escape, body scroll
// lock with cleanup, and focus return to whatever opened the dialog.
const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function getFocusableElements(container) {
  if (!container) return [];
  return Array.from(container.querySelectorAll(FOCUSABLE_SELECTOR));
}

function WinterRouteEndpointPickerDialog({ initialFrom, initialTo, onConfirm, onCancel, lang, t }) {
  const [localFrom, setLocalFrom] = useState(initialFrom);
  const [localTo, setLocalTo] = useState(initialTo);
  const selection = useWinterRouteEndpointSelection({ onSetFrom: setLocalFrom, onSetTo: setLocalTo });
  const isComplete = isKnownWinterRoutePlaceId(localFrom) && isKnownWinterRoutePlaceId(localTo);

  const titleId = useId();
  const panelRef = useRef(null);
  const previouslyFocusedRef = useRef(null);
  const onCancelRef = useRef(onCancel);
  useEffect(() => {
    onCancelRef.current = onCancel;
  });

  useEffect(() => {
    if (typeof document === "undefined") return undefined;
    previouslyFocusedRef.current = document.activeElement;
    panelRef.current?.focus?.({ preventScroll: true });

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKeyDown(e) {
      if (e.key === "Escape") {
        onCancelRef.current?.();
        return;
      }
      if (e.key !== "Tab") return;
      const panel = panelRef.current;
      if (!panel) return;
      const items = getFocusableElements(panel);
      if (items.length === 0) {
        e.preventDefault();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (!panel.contains(active)) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
        return;
      }
      if (e.shiftKey && active === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
      const target = previouslyFocusedRef.current;
      if (target && typeof target.focus === "function" && document.contains(target)) {
        target.focus({ preventScroll: true });
      }
    };
  }, []);

  if (typeof document === "undefined") return null;

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex flex-col">
      <div className="absolute inset-0 bg-black/60" onClick={onCancel} />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="relative z-10 flex h-full w-full flex-col overflow-y-auto bg-white p-4 dark:bg-slate-950"
      >
        {/* Ticket #526 -- a single Cancel control (the footer button below)
            rather than a second, redundantly-named close "✕" here; Escape
            and the backdrop click cover the same "close without saving"
            action without introducing a duplicate accessible name. */}
        <h2 id={titleId} className="text-base font-semibold text-slate-900 dark:text-slate-100">
          {t("winterRouteEndpointPickerDialogTitle")}
        </h2>

        <div className="mt-3 flex-1">
          <EndpointPickerBody
            from={localFrom}
            to={localTo}
            armedTarget={selection.armedTarget}
            onSelectId={selection.selectId}
            onArmNewPair={selection.armNewPair}
            onArmEdit={selection.armEdit}
            onReset={selection.reset}
            lang={lang}
            t={t}
          />
        </div>

        {!isComplete ? (
          <p className="mt-2 text-xs text-amber-700 dark:text-amber-300">{t("winterRouteEndpointPickerIncompleteNote")}</p>
        ) : null}

        <div className="mt-3 flex justify-end gap-2 border-t border-slate-200 pt-3 dark:border-slate-800">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            {t("winterRouteEndpointPickerCancel")}
          </button>
          <button
            type="button"
            disabled={!isComplete}
            onClick={() => onConfirm(localFrom, localTo)}
            className="rounded-lg bg-sky-600 px-3 py-2 text-sm font-medium text-white disabled:opacity-60"
          >
            {t("winterRouteEndpointPickerUseSelection")}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

export default function WinterRouteEndpointPicker({
  from,
  to,
  applied,
  armedTarget,
  onSelectId,
  onArmNewPair,
  onArmEdit,
  onReset,
  onConfirmPair,
  lang,
  t,
}) {
  const [isDesktop] = useState(readsDesktopWidthOnce);
  const [desktopOpen, setDesktopOpen] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);

  // Ticket #526 -- collapses the desktop inline picker the moment a NEW
  // submission happens ("the endpoint picker gives way to the existing
  // results"); `applied` is a fresh object on every real submit (even a
  // resubmit of the same pair), so this re-fires every time, not just once.
  useEffect(() => {
    if (applied) setDesktopOpen(false);
  }, [applied]);

  const toggleLabel = applied ? t("winterRouteEndpointPickerChangeRoute") : t("winterRouteEndpointPickerChooseOnMap");

  if (!isDesktop) {
    return (
      <div className="mt-4">
        <button
          type="button"
          onClick={() => setDialogOpen(true)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
        >
          {toggleLabel}
        </button>
        {dialogOpen ? (
          <WinterRouteEndpointPickerDialog
            initialFrom={from}
            initialTo={to}
            onConfirm={(f, tTo) => {
              onConfirmPair(f, tTo);
              setDialogOpen(false);
            }}
            onCancel={() => setDialogOpen(false)}
            lang={lang}
            t={t}
          />
        ) : null}
      </div>
    );
  }

  return (
    <div className="mt-4">
      {!desktopOpen ? (
        <button
          type="button"
          onClick={() => setDesktopOpen(true)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
        >
          {toggleLabel}
        </button>
      ) : (
        <div>
          <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">{t("winterRouteEndpointPickerHeading")}</h3>
          <div className="mt-2">
            <EndpointPickerBody
              from={from}
              to={to}
              armedTarget={armedTarget}
              onSelectId={onSelectId}
              onArmNewPair={onArmNewPair}
              onArmEdit={onArmEdit}
              onReset={onReset}
              lang={lang}
              t={t}
            />
          </div>
        </div>
      )}
    </div>
  );
}
