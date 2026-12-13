// src/pages/FjallabakMap.jsx
//
// Ticket #507 -- lazy wrapper, safe to import eagerly from
// FjallabakResearch.jsx: contains no top-level Leaflet/react-leaflet
// import (CLAUDE.md gotcha: "Leaflet map is lazy-loaded — do not import
// directly"). The real implementation lives in FjallabakMapInner.jsx,
// reached only via `lazy(() => import(...))`, same pattern as
// LazyMap.jsx / WinterRouteMap.jsx.
import React, { lazy, Suspense } from "react";

const FjallabakMapInner = lazy(() => import("./FjallabakMapInner"));

export default function FjallabakMap(props) {
  const { t } = props;
  return (
    <Suspense
      fallback={
        <div className="flex h-[320px] items-center justify-center rounded-xl border border-slate-200/70 bg-white/70 text-sm text-slate-500 dark:border-slate-800/70 dark:bg-slate-900/70 dark:text-slate-400">
          {t("winterRouteMapLoading")}
        </div>
      }
    >
      <FjallabakMapInner {...props} />
    </Suspense>
  );
}
