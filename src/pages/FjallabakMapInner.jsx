// src/pages/FjallabakMapInner.jsx
//
// Ticket #507 -- the real Leaflet-touching implementation. NEVER imported
// directly from FjallabakResearch.jsx/FjallabakMap.jsx at the top level
// (CLAUDE.md gotcha) -- only reached via FjallabakMap.jsx's own
// `lazy(() => import("./FjallabakMapInner"))`.
//
// Two markers only, no connecting line/route (#507 B: "Engar tengilínur/
// leiðir eða losunarpinnar"). Marker selection calls `onPickPrimary(id)`,
// which (via assignPrimaryAndSecondary) always keeps A/B distinct.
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
  const center = useMemo(() => {
    if (!points || points.length === 0) return [64.0, -19.0];
    const avgLat = points.reduce((sum, p) => sum + p.lat, 0) / points.length;
    const avgLon = points.reduce((sum, p) => sum + p.lon, 0) / points.length;
    return [avgLat, avgLon];
  }, [points]);

  if (!points || points.length !== 2) {
    return <p className="text-sm italic text-slate-500 dark:text-slate-400">{t("fjallabakResearchMapUnavailable")}</p>;
  }

  return (
    <div data-testid="fjallabak-map-container">
      <MapContainer center={center} zoom={11} scrollWheelZoom={false} style={{ height: "320px", width: "100%" }} className="rounded-xl">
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
              <Popup>{labelForPoint(point.id)}</Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
}
