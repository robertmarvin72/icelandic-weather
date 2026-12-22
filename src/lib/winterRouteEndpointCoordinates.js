// src/lib/winterRouteEndpointCoordinates.js
//
// Ticket #526 — a small, frontend-only, allowlisted projection of the 57
// currently selectable Frá/Til ids (winterRoutePlaces.js) to a WGS84
// {lat, lon} pair, for the new map endpoint picker only. Never imports
// server_data/*.json directly into the browser bundle (CLAUDE.md gotcha
// rule): 56 of the 57 ids' coordinates are hand-copied, full precision,
// from server_data/winter-route-places.json's own `coordinates.latitude/
// longitude` (already EPSG:4326 — no projection needed for these), and
// cross-checked against that file at TEST time only (fs.readFileSync),
// the same established convention winterRoutePlaces.js itself documents.
//
// The one exception is `flokalundur` (ticket #501's own connector-
// insertion endpoint — the one id in WINTER_ROUTE_PLACES not present in
// winter-route-places.json at all, per winterRoutePlaces.js's own
// comment). Its only retained source is server_data/westfjords-region-
// combined.json's `endpoints.flokalundur` EPSG:3057 x/y, so it is run
// through the EXISTING winterRouteProjectToWgs84(x, y) helper (reused,
// not duplicated) at module-load time — a pure, cheap computation, not a
// hardcoded "already known" result.
//
// Every coordinate here is a route ACCESS POINT the owner/product team
// selected (see each place's own `approach` text in winter-route-
// places.json), not necessarily a town centre and not a confirmed
// driving/access guarantee — see WINTER_ROUTE_ACCESS_POINT_NOTE below,
// shown once near the picker (C1's own "access-point distinction").
import { winterRouteProjectToWgs84 } from "./winterRouteProjection";

// flokalundur's EPSG:3057 x/y, full precision, from server_data/
// westfjords-region-combined.json's `endpoints.flokalundur` (crs:
// "EPSG:3057"). Read here as plain numbers (not an import of that JSON
// file into the bundle) — verified against the real file at test time.
const FLOKALUNDUR_X = 307969.53266107786;
const FLOKALUNDUR_Y = 570587.8678268795;
const flokalundurLatLon = winterRouteProjectToWgs84(FLOKALUNDUR_X, FLOKALUNDUR_Y);

// 56 ids, full-precision EPSG:4326 lat/lon copied verbatim from
// server_data/winter-route-places.json's `coordinates` field.
const SOURCE_COORDINATES = {
  akranes: { lat: 64.32768822, lon: -22.05256417 },
  akureyri: { lat: 65.69570405, lon: -18.12371406 },
  bildudalur: { lat: 65.67709936, lon: -23.61288347 },
  blonduos: { lat: 65.65634119, lon: -20.28373541 },
  bolungarvik: { lat: 66.14305273, lon: -23.2225211 },
  borgarnes: { lat: 64.55996252, lon: -21.89753371 },
  budardalur: { lat: 65.10591772, lon: -21.76505686 },
  dalvik: { lat: 65.96755395, lon: -18.52948806 },
  djupivogur: { lat: 64.65406062, lon: -14.29799027 },
  drangsnes: { lat: 65.69125093, lon: -21.44027942 },
  egilsstadir: { lat: 65.25861764, lon: -14.39028964 },
  eskifjordur: { lat: 65.07554219, lon: -14.02122438 },
  faskrudsfjordur: { lat: 64.93458924724804, lon: -14.051426350254996 },
  fludir: { lat: 64.13080082, lon: -20.32143333 },
  grindavik: { lat: 63.85083976, lon: -22.43242783 },
  grundarfjordur: { lat: 64.92345384, lon: -23.27382147 },
  hafnarfjordur: { lat: 64.07380373, lon: -21.93959097 },
  hella: { lat: 63.83460817, lon: -20.40236144 },
  hofn: { lat: 64.2784739, lon: -15.19843537 },
  holmavik: { lat: 65.70146962, lon: -21.68414766 },
  husavik: { lat: 66.03234853, lon: -17.34984614 },
  hvammstangi: { lat: 65.39804115, lon: -20.94389335 },
  hveragerdi: { lat: 63.99538228, lon: -21.19270972 },
  hvolsvollur: { lat: 63.75128586, lon: -20.23549109 },
  isafjordur: { lat: 66.08035668, lon: -23.12399231 },
  keflavik: { lat: 63.99694042, lon: -22.58882575 },
  "keflavikurflugvollur-kef": { lat: 63.99929831, lon: -22.62803395 },
  kirkjubaejarklaustur: { lat: 63.79468083177732, lon: -18.039733574570896 },
  kopasker: { lat: 66.30152838, lon: -16.44081709 },
  kopavogur: { lat: 64.10411666, lon: -21.90418005 },
  laugarvatn: { lat: 64.21194753, lon: -20.74278069 },
  mosfellsbaer: { lat: 64.17602806, lon: -21.67652824 },
  neskaupstadur: { lat: 65.14719331, lon: -13.71556128 },
  olafsfjordur: { lat: 66.06730376, lon: -18.65429271 },
  olafsvik: { lat: 64.90014373, lon: -23.72850184 },
  patreksfjordur: { lat: 65.58993681, lon: -23.97181157 },
  raufarhofn: { lat: 66.44545468, lon: -15.94764087 },
  reydarfjordur: { lat: 65.02999390726326, lon: -14.266008824536579 },
  reykholar: { lat: 65.44592572, lon: -22.20532007 },
  "reykjahlid-myvatn": { lat: 65.63990944593598, lon: -16.910730687949837 },
  "reykjavik-raudavatn": { lat: 64.10152894, lon: -21.75906405 },
  saudarkrokur: { lat: 65.74380077, lon: -19.62028698 },
  selfoss: { lat: 63.93759503, lon: -21.00380428 },
  seydisfjordur: { lat: 65.26021788, lon: -14.00953135 },
  siglufjordur: { lat: 66.1605843, lon: -18.90330291 },
  skaftafell: { lat: 64.00546696040198, lon: -16.943978236220662 },
  skagastrond: { lat: 65.82381799, lon: -20.29628289 },
  stykkisholmur: { lat: 65.06799806, lon: -22.73935627 },
  sudavik: { lat: 66.02459271, lon: -22.9922543 },
  talknafjordur: { lat: 65.62399623, lon: -23.81359943 },
  thingeyri: { lat: 65.8665326, lon: -23.47396873 },
  thorlakshofn: { lat: 63.86300272, lon: -21.3913311 },
  thorshofn: { lat: 66.19231148, lon: -15.32679644 },
  varmahlid: { lat: 65.55340044, lon: -19.44533505 },
  vik: { lat: 63.41782798, lon: -19.00028197 },
  vopnafjordur: { lat: 65.7641206, lon: -14.82399559 },
};

// Only populated for ids with a verified, resolved coordinate (C1: "a
// real source/converter failure... retain search availability and report
// the concrete failure" — an id simply stays absent here rather than
// fabricating a fallback). `flokalundurLatLon` is `null` only if the
// shared projection helper itself ever rejected the input (it hasn't,
// verified by this module's own test file) — guarded rather than assumed.
export const WINTER_ROUTE_ENDPOINT_COORDINATES = {
  ...SOURCE_COORDINATES,
  ...(flokalundurLatLon ? { flokalundur: flokalundurLatLon } : {}),
};

export function winterRouteEndpointCoordinate(id) {
  return WINTER_ROUTE_ENDPOINT_COORDINATES[id] ?? null;
}

// A small, explicit, documented set of major places shown at low zoom —
// one well-known place per region so the initial view isn't empty or
// overwhelming, never a generic "biggest N" algorithm. Every other mapped
// id still appears once the map is zoomed past WINTER_ROUTE_ENDPOINT_ALL_ZOOM.
export const WINTER_ROUTE_ENDPOINT_MAJOR_IDS = [
  "reykjavik-raudavatn",
  "selfoss",
  "akureyri",
  "egilsstadir",
  "isafjordur",
  "husavik",
  "hofn",
  "borgarnes",
];

// Below this zoom level only the major ids above render; at/above it every
// mapped id renders. A plain Leaflet zoom-level threshold, not a
// clustering library — chosen so Iceland's own ~8 major places are legible
// at the initial fit-to-country view, and the full 57-point list becomes
// legible once the user has zoomed in on a region.
export const WINTER_ROUTE_ENDPOINT_ALL_ZOOM = 7;
