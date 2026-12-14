// src/pages/FjallabakMapInner.jsx
//
// Ticket #507/#512 -- the real Leaflet-touching implementation. NEVER
// imported directly from FjallabakResearch.jsx/FjallabakMap.jsx at the
// top level (CLAUDE.md gotcha) -- only reached via FjallabakMap.jsx's own
// `lazy(() => import("./FjallabakMapInner"))`.
//
// #512: up to ten markers now (was fixed at two), no connecting line/
// route (#507 B: "Engar tengilínur/leiðir eða losunarpinnar"). Marker
// selection always calls `onPickPrimary(id)` (map click always targets
// slot A, via `pickPairSlot` in the hook -- same rule as the A picker).
// A/B get a clear letter label baked into the marker itself; every other
// point stays visually neutral (same color, no label) -- never a third
// distinct color, so A/B still read as the two "active" markers at a
// glance among up to eight others.
import React, { useMemo } from "react";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import L from "leaflet";

const OSM_TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const OSM_ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

function pointIcon(label, isPrimary) {
  const background = isPrimary ? "#0ea5e9" : "#64748b";
  return L.divIcon({
    className: "",
    iconSize: [26, 26],
    iconAnchor: [13, 13],
    popupAnchor: [0, -13],
    html: `<div style="width:26px;height:26px;border-radius:999px;background:${background};border:3px solid #ffffff;box-shadow:0 1px 5px rgba(0,0,0,0.4);display:flex;align-items:center;justify-content:center;color:#fff;font-size:12px;font-weight:600;">${label}</div>`,
  });
}

export default function FjallabakMapInner({ points, idA, idB, onPickPrimary, t, labelForPoint }) {
  // #512/C1: react-leaflet 5's MapContainer prefers center+zoom over
  // bounds whenever BOTH are given (it only calls fitBounds when center/
  // zoom are absent) -- passing both, as an earlier version of this file
  // did, meant `bounds` was silently ignored and the map opened at a
  // fixed zoom around the ten points' average instead, clipping most of
  // them out of view in a real browser (confirmed: 2/10 visible on
  // desktop, 0/10 on phone -- see ux-ui/evidence/browser). No `center`/
  // `zoom` prop at all now -- `bounds` is the only layout input, so
  // fitBounds is the only thing that can run.
  const bounds = useMemo(() => (points && points.length > 0 ? points.map((p) => [p.lat, p.lon]) : null), [points]);

  if (!points || points.length < 2) {
    return <p className="text-sm italic text-slate-500 dark:text-slate-400">{t("fjallabakResearchMapUnavailable")}</p>;
  }

  return (
    <div data-testid="fjallabak-map-container">
      <MapContainer bounds={bounds} boundsOptions={{ padding: [24, 24] }} scrollWheelZoom={false} style={{ height: "320px", width: "100%" }} className="rounded-xl">
        <TileLayer attribution={OSM_ATTRIBUTION} url={OSM_TILE_URL} />
        {points.map((point) => {
          const isPrimary = point.id === idA;
          const slotLabel = point.id === idA ? "A" : point.id === idB ? "B" : "";
          return (
            <Marker
              key={point.id}
              position={[point.lat, point.lon]}
              icon={pointIcon(slotLabel, isPrimary)}
              title={labelForPoint(point.id)}
              eventHandlers={{ click: () => onPickPrimary(point.id) }}
            >
              <Popup>
                {labelForPoint(point.id)}
                {point.areaUnverified ? <div className="mt-1 text-xs text-amber-700">{t("fjallabakResearchAreaUnverified")}</div> : null}
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
}
