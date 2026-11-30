// src/pages/WinterRouteMapInner.jsx
//
// Ticket #492, route-map — the real Leaflet-touching implementation.
// NEVER imported directly from WinterRoute.jsx/WinterRouteMap.jsx at the
// top level (CLAUDE.md gotcha: "Leaflet map is lazy-loaded — do not
// import directly") — only reached via WinterRouteMap.jsx's own
// `lazy(() => import("./WinterRouteMapInner"))`.
//
// B1-B10/C1-C2 (approved-prompt-v1.md, route-map):
//  - B1/B4: the line uses every real EPSG:3057 vertex, projected via the
//    dependency-free src/lib/winterRouteProjection.js helper — no
//    simplification, no smoothFactor claim.
//  - B2: start/end markers sit on the LINE'S OWN first/last node, never a
//    places.json town coordinate (some Westfjords endpoints differ from
//    their own place pin by 400-1300 m — see winterRouteRoutes.js/places
//    for context); labelled "route start"/"route end" respectively (round
//    2, R3 — the two markers previously shared one ambiguous "route end"
//    label), never a town-center claim.
//  - B3: length is shown only with the existing "planar" caveat; z/tier/
//    drivingAccess are never read as a driving-route claim.
//  - B5: the caller (WinterRouteMap.jsx) only ever mounts this component
//    once `coordinates` is either a valid line or deliberately null for a
//    fixed route — a geometry pair with missing/invalid coordinates still
//    renders this component (so the "map unavailable" text has a place to
//    live) but never a line.
//  - B6: forecast markers use ONLY `requestedLat/requestedLon` (the
//    point actually asked for), never `returnedLatitude/Longitude` (the
//    model's own grid cell, which can be ~3 km off); popup content reads
//    the SAME `effectiveHour` index the table uses, 0 extra fetches.
//  - B7: notice markers render only when the payload's own `lat`/`lon`
//    (ticket #492 Q1, additive) are present and valid; never implies the
//    point sits ON the drawn line, only that it belongs to a segment.
//  - B8: a fixed route (no `coordinates` at all) shows the markers-only
//    fallback text, never a synthesized line between forecast points.
//  - B9: no new dependency; Leaflet/react-leaflet are already a project
//    dependency, used elsewhere (src/MapView.jsx).
//  - B10: tile URL/attribution follow the OSM Foundation's own Tile
//    Usage Policy (read 2026-11-26, operations.osmfoundation.org/policies/tiles/):
//    the policy's own stated URL is "https://tile.openstreetmap.org/{z}/{x}/{y}.png"
//    (not the `{s}.tile...` subdomain form MapView.jsx's own OLDER,
//    unrelated campsite map still uses — out of scope to change that
//    file here), and its own example attribution is
//    "© OpenStreetMap contributors" linked to /copyright.
//  - C1: estimated-connector note is text only (shown once, when
//    `estimatedConnectorLengthM > 0`), never a separate drawn feature.
//  - C2: no per-segment highlighting on the line (out of scope, Q3).
import React, { useEffect, useMemo, useRef } from "react";
import { MapContainer, TileLayer, Polyline, Marker, Popup, ZoomControl, useMap } from "react-leaflet";
import L from "leaflet";
import { WeatherIcon } from "../components/WeatherIcon";
import { resolveWeatherPresentation, isDaytimeHour } from "../lib/weatherPresentation";
import { winterRouteProjectToWgs84 } from "../lib/winterRouteProjection";
import {
  formatDecimal,
  formatWinterRouteHourValueText,
  hourOfDayFromHourString,
  shortenWinterRoutePointLabel,
  winterRouteNoticeStatusPresentation,
  winterRouteNoticeDisplayText,
} from "../lib/winterRoutePresentation";

const OSM_TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const OSM_ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

// round 2, R3/V2 -- a marker's accessible name comes ONLY from
// react-leaflet's own `title` prop (sets the real HTML `title` attribute
// on the `role="button" tabindex="0"` div Leaflet creates -- confirmed by
// direct jsdom rendering of real react-leaflet/leaflet, not guessed).
// Icon HTML below never embeds a caller-supplied label/string -- shape and
// color are the only per-type signal baked into the icon itself.
function dotIcon(color, size = 14) {
  return L.divIcon({
    className: "",
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
    html: `<div style="width:${size}px;height:${size}px;border-radius:999px;background:${color};border:2px solid rgba(255,255,255,0.95);box-shadow:0 1px 4px rgba(0,0,0,0.4);"></div>`,
  });
}
function endpointIcon() {
  return L.divIcon({
    className: "",
    iconSize: [18, 18],
    iconAnchor: [9, 9],
    popupAnchor: [0, -9],
    html: `<div style="width:18px;height:18px;border-radius:999px;background:#0f172a;border:3px solid #ffffff;box-shadow:0 1px 5px rgba(0,0,0,0.5);"></div>`,
  });
}
// round 2, R2/V4 -- notices get a genuinely different SHAPE than a
// forecast point's plain circle (a rotated square/"diamond"), and an
// active notice (filled) vs. an expired/unknown-validity one (hollow,
// border only) differ from each other too -- never color alone.
function noticeIcon(isActive, color = "#d97706") {
  const size = 16;
  const background = isActive ? color : "transparent";
  const border = isActive ? "2px solid rgba(255,255,255,0.95)" : `2px solid ${color}`;
  return L.divIcon({
    className: "",
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
    html: `<div style="width:${size}px;height:${size}px;background:${background};border:${border};border-radius:3px;transform:rotate(45deg);box-shadow:0 1px 4px rgba(0,0,0,0.4);"></div>`,
  });
}
const FORECAST_ICON = dotIcon("#0ea5e9", 14);
const ENDPOINT_ICON = endpointIcon();
const NOTICE_ICON_ACTIVE = noticeIcon(true);
const NOTICE_ICON_INACTIVE = noticeIcon(false);

// B4/P-level requirement: fitBounds only on a genuine new route
// (identity change), never re-triggered by an hour/popup/minute-tick
// re-render. Keyed on `routeKey` (computed by the caller from the
// applied route/option/identity it already tracks) rather than on the
// bounds object itself, which would otherwise change reference every
// render.
function FitBoundsOnRouteChange({ bounds, routeKey }) {
  const map = useMap();
  const lastKeyRef = useRef(null);
  useEffect(() => {
    if (!bounds || lastKeyRef.current === routeKey) return;
    lastKeyRef.current = routeKey;
    if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [24, 24] });
    }
  }, [bounds, routeKey, map]);
  return null;
}

// Invalidates Leaflet's own cached size once, right after this component
// mounts (e.g. the mobile "Sjá leið á korti" panel just opened) -- a
// MapContainer created while its own container was display:none/zero-size
// otherwise renders tiles into the wrong box until a resize happens.
function InvalidateSizeOnMount() {
  const map = useMap();
  useEffect(() => {
    const id = setTimeout(() => map.invalidateSize(), 0);
    return () => clearTimeout(id);
  }, [map]);
  return null;
}

function valueOrDash(value, lang, unit) {
  return value == null ? "—" : `${formatDecimal(value, lang, 1)} ${unit}`;
}

// round 2, R1/V3 -- the long popup labels (and the "valid for" time line,
// now via formatWinterRouteHourValueText -- the SAME formatter the time-
// slider's own aria-valuetext uses) can genuinely overflow a 360px-wide
// popup for long Icelandic words; every value row below wraps instead of
// clipping (`break-words`, no `whitespace-nowrap`/overflow-hidden here).
function ForecastPopupContent({ point, effectiveHour, t, lang }) {
  const label = shortenWinterRoutePointLabel(lang === "en" ? point.labelEn : point.labelIs, lang);
  const hourIndex = effectiveHour != null ? point.hours.indexOf(effectiveHour) : -1;
  const hasHour = hourIndex >= 0;
  if (!hasHour) {
    return (
      <div className="max-w-[220px] text-sm">
        <div className="font-medium break-words">{label}</div>
        <div className="mt-1 text-slate-500">{t("winterRouteForecastNotAvailableAtComputedTime")}</div>
      </div>
    );
  }
  const temp = point.series.temperature_2m[hourIndex];
  const wind = point.series.wind_speed_10m[hourIndex];
  const gust = point.series.wind_gusts_10m[hourIndex];
  const precip = point.series.precipitation[hourIndex];
  const code = point.series.weather_code[hourIndex];
  const hourOfDay = hourOfDayFromHourString(point.hours[hourIndex]);
  const presentation = resolveWeatherPresentation(code, { isDay: isDaytimeHour(hourOfDay) });
  const hourText = formatWinterRouteHourValueText(point.hours[hourIndex], lang);

  return (
    <div className="max-w-[220px] text-sm">
      <div className="flex items-center justify-between gap-2">
        <span className="font-medium break-words">{label}</span>
        {!presentation.isUnknown ? <WeatherIcon iconId={presentation.iconId} aria-hidden="true" className="h-6 w-6 shrink-0" /> : null}
      </div>
      <div className="mt-1 text-xs text-slate-500 break-words">{t("winterRouteMapForecastValidFor").replace("{time}", hourText)}</div>
      <dl className="mt-1 grid grid-cols-[auto_1fr] gap-x-2 gap-y-0.5 text-xs">
        <dt className="text-slate-500">{t("winterRouteTableColumnWeather")}</dt>
        <dd className="break-words">{presentation.isUnknown ? t("winterRouteUnknownWeatherSymbol") : t(presentation.textKey)}</dd>
        <dt className="text-slate-500">{t("winterRouteTableColumnTemp")}</dt>
        <dd>{valueOrDash(temp, lang, "°C")}</dd>
        <dt className="text-slate-500">{t("winterRouteTableColumnWind")}</dt>
        <dd>{valueOrDash(wind, lang, "m/s")}</dd>
        <dt className="text-slate-500">{t("winterRouteTableColumnGust")}</dt>
        <dd>{valueOrDash(gust, lang, "m/s")}</dd>
        <dt className="text-slate-500">{t("winterRouteTableColumnPrecip")}</dt>
        <dd>{valueOrDash(precip, lang, "mm")}</dd>
      </dl>
    </div>
  );
}

// round 2, R2/V4 -- mirrors SegmentRow's own notice-status presentation
// exactly (via the shared winterRouteNoticeStatusPresentation/
// winterRouteNoticeDisplayText helpers), so the map popup can never show a
// notice as current/different from what the road-section list says about
// the SAME notice.
function NoticePopupContent({ sectionName, notice, segmentCategory, t, lang }) {
  const text = winterRouteNoticeDisplayText(notice, lang);
  const { isProminentExpiredClosure, statusKey, showStatusSuffix } = winterRouteNoticeStatusPresentation(notice, segmentCategory);
  return (
    <div className="max-w-[220px] text-sm">
      <div className="font-medium break-words">{sectionName}</div>
      {isProminentExpiredClosure ? (
        <div className="mt-1 font-semibold text-amber-700 break-words dark:text-amber-400">{t("winterRouteExpiredClosureNoticeProminent")}</div>
      ) : (
        <>
          <div className="mt-1 text-slate-600 break-words">{text}</div>
          {showStatusSuffix ? <div className="mt-0.5 text-xs text-slate-500 break-words">{t(statusKey)}</div> : null}
        </>
      )}
      <div className="mt-1 text-xs italic text-slate-500">{t("winterRouteMapNoticeSectionOnly")}</div>
    </div>
  );
}

export default function WinterRouteMapInner({
  coordinates,
  isFixedRoute,
  forecastPoints,
  roadSections,
  effectiveHour,
  estimatedConnectorLengthM,
  lang,
  t,
  routeKey,
}) {
  const latLngs = useMemo(() => {
    if (!Array.isArray(coordinates)) return [];
    const out = [];
    for (const c of coordinates) {
      const p = winterRouteProjectToWgs84(c.x, c.y);
      if (p) out.push([p.lat, p.lon]);
    }
    return out;
  }, [coordinates]);
  const hasLine = latLngs.length >= 2;

  const forecastMarkers = useMemo(
    () =>
      (forecastPoints ?? []).filter(
        (p) => p.available && Number.isFinite(p.requestedLat) && Number.isFinite(p.requestedLon)
      ),
    [forecastPoints]
  );

  const noticeMarkers = useMemo(() => {
    const out = [];
    for (const section of roadSections ?? []) {
      for (const notice of section.notices ?? []) {
        if (Number.isFinite(notice.lat) && Number.isFinite(notice.lon)) {
          out.push({ section, notice });
        }
      }
    }
    return out;
  }, [roadSections]);

  const bounds = useMemo(() => {
    const pts = [
      ...latLngs,
      ...forecastMarkers.map((p) => [p.requestedLat, p.requestedLon]),
      ...noticeMarkers.map((m) => [m.notice.lat, m.notice.lon]),
    ];
    if (pts.length === 0) return null;
    return L.latLngBounds(pts);
  }, [latLngs, forecastMarkers, noticeMarkers]);

  const center = bounds ? bounds.getCenter() : [65.0, -19.0];

  return (
    <div>
      {/* react-leaflet's own MapContainer does not forward unknown props
          (like data-testid) to the DOM node it creates -- the test id
          lives on this wrapper div instead, which is otherwise inert. */}
      <div data-testid="winter-route-map-container">
      <MapContainer
        center={center}
        zoom={7}
        scrollWheelZoom={false}
        zoomControl={false}
        style={{ height: "360px", width: "100%" }}
        className="rounded-xl"
      >
        <TileLayer attribution={OSM_ATTRIBUTION} url={OSM_TILE_URL} />
        {/* round 2, V7(a) -- i18n'd zoom titles, replacing Leaflet's own
            hardcoded English "Zoom in"/"Zoom out" (default zoomControl). */}
        <ZoomControl zoomInTitle={t("winterRouteMapZoomInTitle")} zoomOutTitle={t("winterRouteMapZoomOutTitle")} />
        <InvalidateSizeOnMount />
        {bounds ? <FitBoundsOnRouteChange bounds={bounds} routeKey={routeKey} /> : null}

        {hasLine ? (
          <>
            <Polyline positions={latLngs} pathOptions={{ color: "#0369a1", weight: 4 }} />
            {/* round 2, R3/V2 -- the FIRST node is the route's start, the
                LAST node (never latLngs[1], which only coincides with the
                real last node on a 2-node line) is its end; each gets its
                own, distinct title. */}
            <Marker position={latLngs[0]} icon={ENDPOINT_ICON} title={t("winterRouteMapRouteStart")}>
              <Popup>{t("winterRouteMapRouteStart")}</Popup>
            </Marker>
            <Marker position={latLngs[latLngs.length - 1]} icon={ENDPOINT_ICON} title={t("winterRouteMapRouteEnd")}>
              <Popup>{t("winterRouteMapRouteEnd")}</Popup>
            </Marker>
          </>
        ) : null}

        {forecastMarkers.map((point) => {
          const label = shortenWinterRoutePointLabel(lang === "en" ? point.labelEn : point.labelIs, lang);
          return (
            <Marker key={point.id} position={[point.requestedLat, point.requestedLon]} icon={FORECAST_ICON} title={label}>
              <Popup>
                <ForecastPopupContent point={point} effectiveHour={effectiveHour} t={t} lang={lang} />
              </Popup>
            </Marker>
          );
        })}

        {noticeMarkers.map(({ section, notice }) => {
          const sectionName = lang === "en" ? section.nameEn : section.nameIs;
          const { statusKey } = winterRouteNoticeStatusPresentation(notice, section.category);
          const isActive = notice.status === "active";
          const title =
            t("winterRouteMapNoticeMarkerTitle").replace("{section}", sectionName) + (isActive ? "" : ` — ${t(statusKey)}`);
          return (
            <Marker
              key={`${section.idButur}-${notice.idPunktur}`}
              position={[notice.lat, notice.lon]}
              icon={isActive ? NOTICE_ICON_ACTIVE : NOTICE_ICON_INACTIVE}
              title={title}
            >
              <Popup>
                <NoticePopupContent sectionName={sectionName} notice={notice} segmentCategory={section.category} t={t} lang={lang} />
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
      </div>

      {!hasLine ? (
        <p className="mt-2 text-xs italic text-slate-500 dark:text-slate-400">
          {isFixedRoute ? t("winterRouteMapNoLineFixed") : t("winterRouteMapUnavailable")}
        </p>
      ) : null}
      {hasLine && estimatedConnectorLengthM > 0 ? (
        <p className="mt-2 text-xs italic text-slate-500 dark:text-slate-400">{t("winterRouteMapEstimatedConnectorNote")}</p>
      ) : null}
      <p className="mt-1 text-xs italic text-slate-500 dark:text-slate-400">{t("winterRouteMapPlanarLengthCaveat")}</p>
    </div>
  );
}
