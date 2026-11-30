// src/pages/WinterRouteMap.jsx
//
// Ticket #492, route-map — the lazy wrapper. Safe to import eagerly from
// WinterRoute.jsx: contains no top-level Leaflet/react-leaflet import
// (CLAUDE.md gotcha: "Leaflet map is lazy-loaded — do not import
// directly"). The real implementation lives in WinterRouteMapInner.jsx,
// reached only via `lazy(() => import(...))`, same pattern as the
// existing LazyMap.jsx/NorthernLightsMap.jsx (prefetch timer here is
// omitted on purpose: unlike those two, this map is the ONLY one on the
// page and only matters once a route is actually applied, so there is
// nothing useful to prefetch before that moment).
//
// Desktop: visible whenever the caller says data is eligible (B-level
// decision: "Desktop sýnilegt þegar gild applied data"). Mobile: closed
// by default behind a "Sjá leið á korti" toggle, so the map (and its own
// Leaflet chunk/tile requests) never loads on a phone until the user
// actually asks for it. The initial viewport width is read ONCE at mount
// (no live resize listener — this ticket's own established convention is
// a fixed viewport per session, never a live resize-as-mobile claim), so
// this does not retroactively change if the window is resized later.
import React, { lazy, Suspense, useState } from "react";

const WinterRouteMapInner = lazy(() => import("./WinterRouteMapInner"));

const DESKTOP_MIN_WIDTH = 768; // matches Tailwind's own `md:` breakpoint

function readsDesktopWidthOnce() {
  return typeof window !== "undefined" && typeof window.innerWidth === "number" && window.innerWidth >= DESKTOP_MIN_WIDTH;
}

export default function WinterRouteMap(props) {
  const { t } = props;
  const [isDesktop] = useState(readsDesktopWidthOnce);
  const [mobileOpen, setMobileOpen] = useState(false);
  const shouldMount = isDesktop || mobileOpen;

  return (
    <div className="mt-6">
      <div className="md:hidden">
        <button
          type="button"
          aria-expanded={mobileOpen}
          aria-controls="winter-route-map-panel"
          onClick={() => setMobileOpen((open) => !open)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
        >
          {mobileOpen ? t("winterRouteMapCloseAction") : t("winterRouteMapOpenAction")}
        </button>
      </div>

      <div id="winter-route-map-panel" className={mobileOpen ? "mt-3 block" : "mt-3 hidden md:block"}>
        <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">{t("winterRouteMapHeading")}</h3>
        {shouldMount ? (
          <div className="mt-2">
            <Suspense
              fallback={
                <div className="flex h-[360px] items-center justify-center rounded-xl border border-slate-200/70 bg-white/70 text-sm text-slate-500 dark:border-slate-800/70 dark:bg-slate-900/70 dark:text-slate-400">
                  {t("winterRouteMapLoading")}
                </div>
              }
            >
              <WinterRouteMapInner {...props} />
            </Suspense>
          </div>
        ) : null}
      </div>
    </div>
  );
}
