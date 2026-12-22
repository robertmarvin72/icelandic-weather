// src/pages/WinterRouteEndpointPickerInner.jsx
//
// Ticket #526 — the real Leaflet-touching endpoint picker map. NEVER
// imported directly from WinterRoute.jsx/WinterRouteEndpointPicker.jsx at
// the top level (CLAUDE.md gotcha: "Leaflet map is lazy-loaded — do not
// import directly") — only reached via WinterRouteEndpointPicker.jsx's own
// `lazy(() => import("./WinterRouteEndpointPickerInner"))`.
//
// Endpoints-only (C3): no route line, ever — this component only ever
// renders place markers and reports a click back to the caller via
// `onSelectId`. The actual A/B commit logic (new-pair vs edit, disarm,
// etc.) lives entirely in useWinterRouteEndpointSelection.js — this
// component just renders what's currently armed/confirmed and forwards
// clicks, it owns no selection state of its own.
//
// Reuses the SAME OSM tile URL/attribution and divIcon technique as the
// existing result map (WinterRouteMapInner.jsx) — duplicated locally
// (same established small-helper-duplication convention documented in
// winterRouteProjection.js) rather than imported, since that file is
// itself a separate lazy chunk for a different map.
import React, { useState } from "react";
import { MapContainer, TileLayer, Marker, useMapEvent } from "react-leaflet";
import L from "leaflet";
import {
  WINTER_ROUTE_ENDPOINT_COORDINATES,
  WINTER_ROUTE_ENDPOINT_MAJOR_IDS,
  WINTER_ROUTE_ENDPOINT_ALL_ZOOM,
} from "../lib/winterRouteEndpointCoordinates";
import { winterRoutePlaceName } from "../lib/winterRoutePlaces";

const OSM_TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const OSM_ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

const ICELAND_CENTER = [65, -18.5];
const INITIAL_ZOOM = 6;

function markerIcon(kind) {
  // round-vs-square-vs-dot, not color alone (same accessibility discipline
  // as the result map's own notice/forecast icon distinction).
  if (kind === "A") {
    return L.divIcon({
      className: "",
      iconSize: [20, 20],
      iconAnchor: [10, 10],
      popupAnchor: [0, -10],
      html: '<div style="width:20px;height:20px;border-radius:999px;background:#0284c7;border:3px solid #ffffff;box-shadow:0 1px 5px rgba(0,0,0,0.5);"></div>',
    });
  }
  if (kind === "B") {
    return L.divIcon({
      className: "",
      iconSize: [18, 18],
      iconAnchor: [9, 9],
      popupAnchor: [0, -9],
      html: '<div style="width:18px;height:18px;background:#b45309;border:3px solid #ffffff;box-shadow:0 1px 5px rgba(0,0,0,0.5);"></div>',
    });
  }
  return L.divIcon({
    className: "",
    iconSize: [12, 12],
    iconAnchor: [6, 6],
    popupAnchor: [0, -6],
    html: '<div style="width:12px;height:12px;border-radius:999px;background:#64748b;border:2px solid rgba(255,255,255,0.95);box-shadow:0 1px 3px rgba(0,0,0,0.4);"></div>',
  });
}
const ICON_A = markerIcon("A");
const ICON_B = markerIcon("B");
const ICON_NEUTRAL = markerIcon("neutral");

// Ticket #526 -- deliberately NOT a fitBounds-on-mount/rerender effect
// (approved-prompt-v1.md P4's own "don't repeatedly fit the view... respect
// manual pan/zoom"): the view is set ONCE via MapContainer's own
// center/zoom props and never re-applied.
function ZoomTracker({ onZoomChange }) {
  useMapEvent("zoomend", (e) => onZoomChange(e.target.getZoom()));
  return null;
}

export default function WinterRouteEndpointPickerInner({ from, to, onSelectId, lang, t }) {
  const [zoom, setZoom] = useState(INITIAL_ZOOM);
  const showAll = zoom >= WINTER_ROUTE_ENDPOINT_ALL_ZOOM;
  const allIds = Object.keys(WINTER_ROUTE_ENDPOINT_COORDINATES);
  const majorSet = new Set(WINTER_ROUTE_ENDPOINT_MAJOR_IDS);

  // Always retain the confirmed A/B markers, even at a zoom tier that
  // would otherwise hide them (approved-prompt-v1.md P4).
  const visibleIds = showAll
    ? allIds
    : allIds.filter((id) => majorSet.has(id) || id === from || id === to);

  return (
    <div data-testid="winter-route-endpoint-picker-map-container" className="h-[360px] overflow-hidden rounded-xl border border-slate-200/70 dark:border-slate-800/70">
      <MapContainer center={ICELAND_CENTER} zoom={INITIAL_ZOOM} minZoom={5} maxZoom={14} style={{ height: "100%", width: "100%" }}>
        <TileLayer url={OSM_TILE_URL} attribution={OSM_ATTRIBUTION} />
        <ZoomTracker onZoomChange={setZoom} />
        {visibleIds.map((id) => {
          const coord = WINTER_ROUTE_ENDPOINT_COORDINATES[id];
          if (!coord) return null;
          const name = winterRoutePlaceName(id, lang);
          const isA = id === from;
          const isB = !isA && id === to;
          const title = isA
            ? t("winterRouteEndpointPickerMarkerA").replace("{name}", name)
            : isB
              ? t("winterRouteEndpointPickerMarkerB").replace("{name}", name)
              : name;
          return (
            <Marker
              key={id}
              position={[coord.lat, coord.lon]}
              title={title}
              icon={isA ? ICON_A : isB ? ICON_B : ICON_NEUTRAL}
              eventHandlers={{ click: () => onSelectId(id) }}
            />
          );
        })}
      </MapContainer>
    </div>
  );
}
