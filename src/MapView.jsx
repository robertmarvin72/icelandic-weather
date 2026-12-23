// src/MapView.jsx
import { useEffect, useMemo, useRef, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup, CircleMarker, useMap } from "react-leaflet";
import L from "leaflet";
import { getForecast } from "./lib/forecastCache";
import MarkerClusterGroup from "react-leaflet-cluster";
import { scoreSiteDay } from "./lib/scoring";
import { normalizeDailyToScoreInput } from "./lib/forecastNormalize";
import { auroraBandColor, auroraBandLabelKey, auroraBandShortLabelKey } from "./lib/auroraBandPresentation";

// ───────────────────────────────────────────────
// Color mapping by weekly total score (0–70: sum of 7 daily scores, each 0–10).
// Thresholds must match the 0–70 scale used by ForecastTable and scorePillClass.
//   35–70 → green  (Gott)      good week overall
//   20–34 → yellow (Sæmilegt)  mixed / fair week
//    0–19 → red    (Slæmt)     poor week
function colorForScore(score) {
  if (score >= 35) return "#22c55e"; // green
  if (score >= 20) return "#facc15"; // yellow
  return "#ef4444"; // red
}

function labelForScore(score, t) {
  if (score >= 35) return typeof t === "function" ? t("mapConditionGood") : "Good";
  if (score >= 20) return typeof t === "function" ? t("mapConditionFair") : "Fair";
  return typeof t === "function" ? t("mapConditionRough") : "Rough";
}

// ───────────────────────────────────────────────
// Fetch forecast and compute weekly score — uses the same pipeline as ForecastTable
async function fetchForecastAndScore({ lat, lon }) {
  const data = await getForecast({ lat, lon }); // cached
  if (!data?.daily?.time) return { score: 0, rows: [] };
  if (!Array.isArray(data?.daily?.time)) return { score: 0, rows: [] };

  const baseRows = normalizeDailyToScoreInput(data.daily, data.hourly);

  const rows = baseRows.map((r) => {
    const s = scoreSiteDay(r);
    return { ...r, class: s.finalClass, points: s.points, season: s.season };
  });

  // Ticket #518A — a weekly total containing a withheld (scoring-
  // unavailable) day is itself unavailable: `score` becomes null rather
  // than silently treating the missing day's points as 0. `hasScore` below
  // (typeof fdata.score === "number") already falls back to the existing
  // no-score gray "…" pin treatment for a non-numeric score — no new pin
  // state needed.
  const hasWithheldDay = rows.some((r) => r?.points == null);
  const score = hasWithheldDay ? null : rows.reduce((sum, r) => sum + (r.points ?? 0), 0);
  return { score, rows };
}

// ───────────────────────────────────────────────
// Helper for smooth flyTo
function FlyTo({ position }) {
  const map = useMap();

  useEffect(() => {
    if (position) map.flyTo(position, 8, { duration: 1.2 });
  }, [position, map]);

  return null;
}

// ───────────────────────────────────────────────
// Escape campsite names inserted into icon HTML strings.
function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// ───────────────────────────────────────────────
// Custom pin icon with colored dot.
// Selected pins receive: a name label chip above the pin, a double ring
// (3 px white inner + 3 px slate-950 outer) via box-shadow on the rotated
// shape, and a stronger drop-shadow. The ring colour (#0f172a) is the
// app's foreground token — distinct from all four score/data colours.
function scorePinIcon(color, isSelected = false, name = "", ariaLabel = "") {
  const width = isSelected ? 30 : 24;
  const height = isSelected ? 42 : 34;
  // Ticket 414 (#414): narrow accessible-name addition for Aurora category
  // markers only (the only caller passing a non-empty ariaLabel) — this
  // divIcon HTML pattern has no `alt` (that's an L.icon-only prop), so a
  // role="img"/aria-label pair on the wrapper is the existing pattern's own
  // way to expose one. Ordinary weather-mode markers pass no ariaLabel and
  // are byte-for-byte unchanged.
  const a11yAttrs = ariaLabel ? ` role="img" aria-label="${escapeHtml(ariaLabel)}"` : "";

  if (isSelected) {
    return L.divIcon({
      className: "",
      iconSize: [width + 10, height + 10],
      iconAnchor: [(width + 10) / 2, height + 8],
      popupAnchor: [0, -height],
      html: `
        <div${a11yAttrs} style="
          position: relative;
          width: ${width + 10}px;
          height: ${height + 10}px;
          display: flex;
          align-items: center;
          justify-content: center;
        ">
          <div style="
            position: absolute;
            bottom: calc(100% + 4px);
            left: 50%;
            transform: translateX(-50%);
            background: rgba(15,23,42,0.92);
            color: #f8fafc;
            font-size: 10px;
            font-weight: 700;
            font-family: system-ui, -apple-system, sans-serif;
            padding: 2px 8px;
            border-radius: 999px;
            white-space: nowrap;
            max-width: 120px;
            overflow: hidden;
            text-overflow: ellipsis;
            box-shadow: 0 1px 5px rgba(0,0,0,0.4);
            line-height: 1.6;
            pointer-events: none;
            letter-spacing: 0.01em;
          ">${escapeHtml(name)}</div>
          <div style="
            position: relative;
            width: ${width}px;
            height: ${height}px;
            background: ${color};
            border: 3px solid rgba(255,255,255,0.95);
            border-radius: ${width}px ${width}px ${width}px 0;
            transform: rotate(-45deg);
            box-shadow: 0 0 0 3px rgba(255,255,255,0.95), 0 0 0 6px #0f172a, 0 4px 14px rgba(0,0,0,0.35);
          ">
            <div style="
              position: absolute;
              top: 50%;
              left: 50%;
              width: 10px;
              height: 10px;
              background: rgba(255,255,255,0.95);
              border-radius: 999px;
              transform: translate(-50%, -50%) rotate(45deg);
            "></div>
          </div>
        </div>
      `,
    });
  }

  // Unselected: exactly as before (plus a11yAttrs, empty unless ariaLabel is set).
  return L.divIcon({
    className: "",
    iconSize: [width + 10, height + 10],
    iconAnchor: [(width + 10) / 2, height + 8],
    popupAnchor: [0, -height],
    html: `
      <div${a11yAttrs} style="
        position: relative;
        width: ${width + 10}px;
        height: ${height + 10}px;
        display: flex;
        align-items: center;
        justify-content: center;
      ">
        <div style="
          position: relative;
          width: ${width}px;
          height: ${height}px;
          background: ${color};
          border: 3px solid rgba(255,255,255,0.95);
          border-radius: ${width}px ${width}px ${width}px 0;
          transform: rotate(-45deg);
          box-shadow: 0 4px 10px rgba(0,0,0,0.28);
        ">
          <div style="
            position: absolute;
            top: 50%;
            left: 50%;
            width: 8px;
            height: 8px;
            background: rgba(255,255,255,0.95);
            border-radius: 999px;
            transform: translate(-50%, -50%) rotate(45deg);
          "></div>
        </div>
      </div>
    `,
  });
}

// ───────────────────────────────────────────────
// Main map component
export default function MapView({
  campsites,
  selectedId,
  onSelect,
  userLocation,
  t,
  theme = "light",
  // "weather" (default, unchanged) fetches/scores each site's own 7-day
  // generic forecast internally. "aurora" (Ticket 397, #397) instead trusts
  // each `campsites[i].band` — the canonical Aurora band already computed
  // by Ticket 2/3 — and never fetches or scores anything itself. This is
  // the minimal explicit presentation-mode boundary required by approved
  // prompt §6, instead of duplicating Leaflet architecture or copying
  // scoring into this component.
  mode = "weather",
}) {
  const isAuroraMode = mode === "aurora";

  // Ticket #466 — root cause (confirmed via a real-Chromium DOM-mutation +
  // JS call-stack trace, docs/ai/tasks/ticket-466/cc-report.md): the
  // per-marker `position={[site.lat, site.lon]}` prop was a brand-new array
  // reference on EVERY MapView render (including a render triggered by an
  // UNRELATED site's own forecast completing). react-leaflet's own Marker
  // update logic calls `marker.setLatLng(props.position)` whenever the
  // `position` prop reference changes — even to the exact same lat/lon —
  // and `setLatLng` fires Leaflet's `move` event. `leaflet.markercluster`
  // (via react-leaflet-cluster) listens for that event on every clustered
  // marker to recompute its cluster bucket (`_childMarkerMoved`), which
  // physically removes and re-adds the marker's underlying layer — tearing
  // down (and recreating) its bound Popup in the process. This is why an
  // ALREADY-OPEN, UNRELATED site's popup visibly closed then reopened the
  // moment any other site's forecast state changed. Caching the position
  // array by its actual lat/lon VALUE (not creating a fresh one unless the
  // coordinate genuinely changed) stops react-leaflet from ever seeing a
  // "changed" position for a site that didn't move, so `setLatLng`/the
  // cluster-move cascade is never triggered for a no-op coordinate.
  const positionCacheRef = useRef(new Map());
  function getStablePosition(siteId, lat, lon) {
    const key = `${lat}|${lon}`;
    const cached = positionCacheRef.current.get(siteId);
    if (cached && cached.key === key) return cached.position;
    const position = [lat, lon];
    positionCacheRef.current.set(siteId, { key, position });
    return position;
  }

  const [forecastById, setForecastById] = useState({});
  const [loadingById, setLoadingById] = useState({});
  const [errorById, setErrorById] = useState({});
  const [mapReady, setMapReady] = useState(false);
  const [mapFailed, setMapFailed] = useState(false);
  const [tileLoaded, setTileLoaded] = useState(false);
  const [tileErrorCount, setTileErrorCount] = useState(0);
  const [showWeatherOverlay, setShowWeatherOverlay] = useState(true);

  useEffect(() => {
    if (mapFailed) return;

    const timeoutMs = 5000;
    const timer = setTimeout(() => {
      if (!mapReady || (!tileLoaded && tileErrorCount > 0)) {
        setMapFailed(true);
      }
    }, timeoutMs);

    return () => clearTimeout(timer);
  }, [mapReady, tileLoaded, tileErrorCount, mapFailed]);

  // Preload a first batch so overlay is useful immediately — skipped
  // entirely in Aurora mode, which never fetches/scores a second generic
  // forecast (approved prompt §6).
  useEffect(() => {
    if (isAuroraMode) return;
    const initialSites = campsites.slice(0, 120);
    initialSites.forEach((site) => {
      if (!forecastById[site.id] && !loadingById[site.id]) {
        loadForecast(site);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [campsites, isAuroraMode]);

  const isDark = theme === "dark";

  const tileUrl = "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";
  const tileAttribution = "&copy; OpenStreetMap";

  const BAND_RANK = { excellent: 4, good: 3, fair: 2, poor: 1, "very-poor": 0 };

  const iconCreateFunction = (cluster) => {
    const markers = cluster.getAllChildMarkers();

    let color;
    if (isAuroraMode) {
      // No numeric average across discrete Aurora bands — use the best
      // (highest-ranked) band actually present among the clustered markers.
      let bestBand = null;
      for (const m of markers) {
        const id = m?.options?.siteId;
        const band = campsites.find((c) => c.id === id)?.band;
        if (band && (bestBand == null || BAND_RANK[band] > BAND_RANK[bestBand])) bestBand = band;
      }
      color = bestBand ? auroraBandColor(bestBand) : "#94a3b8";
    } else {
      let sum = 0;
      let n = 0;

      for (const m of markers) {
        const id = m?.options?.siteId;
        const s = forecastById[id]?.score;
        if (typeof s === "number") {
          sum += s;
          n += 1;
        }
      }

      const avg = n ? sum / n : null;
      const overlayColor = avg != null ? colorForScore(avg) : "#94a3b8";
      color = showWeatherOverlay ? overlayColor : "#3b82f6";
    }

    const count = cluster.getChildCount();
    const size = count < 10 ? 34 : count < 50 ? 40 : count < 100 ? 46 : 52;

    return L.divIcon({
      html: `
        <div style="
          width:${size}px;height:${size}px;
          border-radius:999px;
          background:${color};
          display:flex;align-items:center;justify-content:center;
          color:#0b1220;
          font-weight:800;
          font-size:${Math.max(12, Math.min(16, size / 3))}px;
          box-shadow: 0 6px 14px rgba(0,0,0,.25);
          border: 3px solid rgba(255,255,255,.95);
        ">
          ${count}
        </div>
      `,
      className: "",
      iconSize: [size, size],
      iconAnchor: [size / 2, size / 2],
    });
  };

  // Ticket #466 — a second, closely-related defect surfaced only once the
  // churn above stopped masking it: switching the selected marker (A -> B)
  // left A's own already-open popup sitting open alongside B's new one
  // (confirmed in real Chromium: `.leaflet-popup` resolved to 2 elements
  // after clicking B). Previously, the SAME unconditional re-render churn
  // that caused the flicker bug ALSO happened to tear down and rebuild
  // every marker (and therefore its popup binding) on every click, which
  // accidentally "closed" the old popup as a side effect — Leaflet's own
  // documented `autoClose` behavior was never actually what closed it.
  // Fixing the churn without this companion fix would make "switching
  // sites" visibly worse than before, so this is a direct, necessary
  // consequence of the fix above, not separate new scope: explicitly
  // close the PREVIOUSLY selected marker's own popup the moment selection
  // moves to a different site — real, user-driven dismissal of a NON-
  // selected marker's popup (via its own close control or background
  // click) is untouched, since this only ever fires on a genuine
  // selectedId change, never otherwise.
  const markerRefsRef = useRef(new Map());
  const prevSelectedIdRef = useRef(selectedId);
  useEffect(() => {
    const prevId = prevSelectedIdRef.current;
    if (prevId !== selectedId && prevId != null) {
      markerRefsRef.current.get(prevId)?.closePopup();
    }
    prevSelectedIdRef.current = selectedId;
  }, [selectedId]);

  const selectedSite = campsites.find((c) => c.id === selectedId);
  // Ticket #466 — the former inline `[selectedSite.lat, selectedSite.lon]`
  // literal was a brand-new array reference on every MapView render (any
  // unrelated state update, e.g. another site's forecast completing),
  // which made FlyTo's own `useEffect(() => ..., [position, map])` re-fire
  // `map.flyTo(...)` for a selection that never actually changed. Memoized
  // on the selected site's own identity/coordinates so the reference (and
  // therefore the effect) only changes for a genuine new selection or a
  // real coordinate change — never a same-selection rerender.
  // Deliberately keyed on the selected site's own id/lat/lon, not the
  // `selectedSite` object reference itself (recomputed every render from
  // `campsites.find(...)`) — that reference changing alone must never
  // invalidate this memo.
  const flyToPosition = useMemo(
    () => (selectedSite ? [selectedSite.lat, selectedSite.lon] : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [selectedSite?.id, selectedSite?.lat, selectedSite?.lon]
  );

  async function loadForecast(site) {
    if (loadingById[site.id] || forecastById[site.id]) return;

    setLoadingById((s) => ({ ...s, [site.id]: true }));

    try {
      const data = await fetchForecastAndScore({ lat: site.lat, lon: site.lon });
      setForecastById((s) => ({ ...s, [site.id]: data }));
    } catch (e) {
      setErrorById((s) => ({ ...s, [site.id]: String(e?.message || e) }));
    } finally {
      setLoadingById((s) => ({ ...s, [site.id]: false }));
    }
  }

  return (
    <div
      className={`relative z-0 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden h-[300px] md:h-[500px] ${
        isDark ? "map-dark-mode" : ""
      }`}
    >
      <MapContainer
        center={[64.9, -18.6]}
        zoom={6}
        style={{ width: "100%", height: "100%" }}
        whenReady={() => setMapReady(true)}
      >
        <TileLayer
          attribution={tileAttribution}
          url={tileUrl}
          eventHandlers={{
            tileload: () => {
              setTileLoaded(true);
              if (mapFailed) setMapFailed(false);
            },
            tileerror: () => {
              setTileErrorCount((n) => n + 1);
            },
          }}
        />

        {flyToPosition && <FlyTo position={flyToPosition} />}

        {userLocation && (
          <CircleMarker
            center={[userLocation.lat, userLocation.lon]}
            radius={7}
            pathOptions={{ color: "#2563eb", fillColor: "#3b82f6", fillOpacity: 0.7 }}
          >
            <Popup>{typeof t === "function" ? t("mapYouAreHere") : "You are here"}</Popup>
          </CircleMarker>
        )}

        <MarkerClusterGroup
          chunkedLoading
          showCoverageOnHover={false}
          maxClusterRadius={50}
          iconCreateFunction={iconCreateFunction}
        >
          {campsites.map((site) => {
            const fdata = forecastById[site.id];
            const hasScore = fdata != null && typeof fdata.score === "number";
            const score = fdata?.score ?? 0;

            const color = isAuroraMode
              ? auroraBandColor(site.band)
              : showWeatherOverlay
                ? hasScore
                  ? colorForScore(score)
                  : "#94a3b8" // gray = not yet loaded
                : "#3b82f6";
            const scoreLabel = hasScore ? labelForScore(score, t) : "…";

            const isSelected = site.id === selectedId;
            // Ticket 414 (#414): accessible name for Aurora category markers
            // — text alternative for the color-only category signal, mirroring
            // the same long/descriptive label already shown in the popup.
            // Ordinary weather-mode markers pass no ariaLabel, unchanged.
            const ariaLabel = isAuroraMode
              ? `${site.name}: ${typeof t === "function" ? t(auroraBandLabelKey(site.band)) : site.band}`
              : "";
            const icon = scorePinIcon(color, isSelected, isSelected ? site.name : "", ariaLabel);

            const loading = loadingById[site.id];
            const err = errorById[site.id];
            const season = fdata?.rows?.[0]?.season ?? null;

            return (
              <Marker
                key={site.id}
                ref={(instance) => {
                  if (instance) markerRefsRef.current.set(site.id, instance);
                  else markerRefsRef.current.delete(site.id);
                }}
                position={getStablePosition(site.id, site.lat, site.lon)}
                icon={icon}
                siteId={site.id}
                zIndexOffset={isSelected ? 1000 : 0}
                eventHandlers={{
                  click: async () => {
                    onSelect?.(site.id);
                    if (!isAuroraMode && !forecastById[site.id] && !loadingById[site.id]) {
                      await loadForecast(site);
                    }
                  },
                }}
              >
                <Popup>
                  <div className="text-sm">
                    <div className="font-semibold mb-1">{site.name}</div>

                    {isAuroraMode ? (
                      <div className="text-slate-700">
                        {typeof t === "function" ? t("mapAuroraConditionLabel") : "Aurora-viewing conditions"}:{" "}
                        <b>{typeof t === "function" ? t(auroraBandLabelKey(site.band)) : site.band}</b>
                      </div>
                    ) : (
                      <>
                        {loading && (
                          <div className="text-slate-600">
                            {typeof t === "function" ? t("mapLoadingForecast") : "Loading forecast…"}
                          </div>
                        )}
                        {err && (
                          <div className="text-red-600">
                            {typeof t === "function" ? t("mapErrorPrefix") : "Error:"} {err}
                          </div>
                        )}

                        {!loading && !err && (
                          <div>
                            <div className="text-slate-700">
                              {typeof t === "function" ? t("mapWeeklyScore") : "Weekly score"}:{" "}
                              <b>{score}</b>
                            </div>

                            {season === "winter" ? (
                              <div className="mt-1 text-xs text-slate-500">
                                ❄️ {typeof t === "function" ? t("mapWinterMode") : "Winter mode"}
                              </div>
                            ) : null}

                            <div className="mt-1 text-xs text-slate-500">
                              {typeof t === "function" ? t("mapCondition") : "Condition"}:{" "}
                              <b>{scoreLabel}</b>
                              <div className="text-xs text-slate-500 mt-1">
                                {typeof t === "function"
                                  ? t("mapBasedOnNext7Days")
                                  : "Based on next 7 days combined"}
                              </div>
                        </div>
                        <div className="mt-1 text-xs text-slate-500">
                          {showWeatherOverlay
                            ? typeof t === "function"
                              ? t("mapOverlayOn")
                              : "Weather colors are on"
                            : typeof t === "function"
                              ? t("mapOverlayHint")
                              : "Turn on weather colors to color-code campsites"}
                        </div>
                      </div>
                    )}
                      </>
                    )}
                  </div>
                </Popup>
              </Marker>
            );
          })}
        </MarkerClusterGroup>
      </MapContainer>

      {mapFailed && (
        <div className="absolute inset-0 z-[500] flex items-center justify-center bg-slate-100/90 px-4 text-center dark:bg-slate-900/90">
          <div>
            <div className="text-sm font-medium text-slate-700 dark:text-slate-200">
              {typeof t === "function" ? t("mapLoadFailedTitle") : "Unable to load map."}
            </div>
            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {typeof t === "function"
                ? t("mapLoadFailedText")
                : "Please refresh the page or check your connection."}
            </div>
          </div>
        </div>
      )}

      {selectedSite && !mapFailed && (
        <div className="absolute top-2 left-1/2 -translate-x-1/2 bg-white/80 backdrop-blur-sm px-4 py-1 rounded-full shadow text-sm font-medium text-slate-700">
          📍 {selectedSite.name}
        </div>
      )}

      {/* Weather-color toggle is a generic-mode-only concept — Aurora mode
          has exactly one dimension and always shows it. */}
      {!mapFailed && !isAuroraMode && (
        <button
          type="button"
          onClick={() => setShowWeatherOverlay((v) => !v)}
          className="absolute right-3 top-3 z-[500] rounded-full border border-slate-200 bg-white/90 px-3 py-2 text-xs font-semibold text-slate-700 shadow backdrop-blur-sm hover:bg-white"
        >
          {showWeatherOverlay
            ? typeof t === "function"
              ? t("mapHideWeatherColors")
              : "Hide weather colors"
            : typeof t === "function"
              ? t("mapShowWeatherColors")
              : "Show weather colors"}
        </button>
      )}

      {isAuroraMode && !mapFailed && (
        <div data-testid="aurora-legend" className="absolute bottom-3 right-3 z-[500] rounded-2xl border border-slate-200 bg-white/90 px-3 py-3 text-xs text-slate-700 shadow backdrop-blur-sm">
          <div className="mb-2 font-semibold">
            {typeof t === "function" ? t("mapAuroraLegendTitle") : "Aurora-viewing conditions"}
          </div>
          {["excellent", "good", "fair"].map((band) => (
            <div key={band} className="mt-1 flex items-center gap-2 first:mt-0">
              <span className="inline-block h-3 w-3 rounded-full" style={{ backgroundColor: auroraBandColor(band) }} />
              {/* Ticket 414 (#414): legend uses the short label (Frábær/Góð/
                  Sæmileg — Excellent/Good/Fair); popups/lists below keep the
                  longer, descriptive auroraBandLabelKey unchanged. */}
              <span>{typeof t === "function" ? t(auroraBandShortLabelKey(band)) : band}</span>
            </div>
          ))}
        </div>
      )}

      {!isAuroraMode && showWeatherOverlay && !mapFailed && (
        <div className="absolute bottom-3 right-3 z-[500] rounded-2xl border border-slate-200 bg-white/90 px-3 py-3 text-xs text-slate-700 shadow backdrop-blur-sm">
          <div className="mb-2 font-semibold">
            {typeof t === "function" ? t("mapWeatherConditions") : "Weather conditions"}
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-block h-3 w-3 rounded-full bg-[#22c55e]" />
            <span>{typeof t === "function" ? t("mapConditionGood") : "Good"}</span>
          </div>
          <div className="mt-1 flex items-center gap-2">
            <span className="inline-block h-3 w-3 rounded-full bg-[#facc15]" />
            <span>{typeof t === "function" ? t("mapConditionFair") : "Fair"}</span>
          </div>
          <div className="mt-1 flex items-center gap-2">
            <span className="inline-block h-3 w-3 rounded-full bg-[#ef4444]" />
            <span>{typeof t === "function" ? t("mapConditionRough") : "Rough"}</span>
          </div>
        </div>
      )}
    </div>
  );
}
