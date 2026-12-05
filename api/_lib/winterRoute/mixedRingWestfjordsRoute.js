// api/_lib/winterRoute/mixedRingWestfjordsRoute.js
//
// Ticket #493 network-connection (approved-prompt-v1.md). Connects the
// five Ring Road places (reykjavik-raudavatn, selfoss, hella, egilsstadir,
// seydisfjordur) to the six Westfjords places (budardalur, flokalundur,
// isafjordur, holmavik, patreksfjordur, talknafjordur) in both directions,
// via a shared resolver (same convention as bridgeRoute.js -- ONE function
// used by both api/winter-route-geometry.js and api/winter-route-data.js,
// so geometryId/lengths/identity can never drift between the two
// responses).
//
// Two real cross-tier junctions, each a DIFFERENT physical point on the
// ring (tier 2) with its own, separate, cross-tier-corresponding node on
// the Westfjords side (tier 0, server_data/westfjords-region-combined.json):
//   - Baulan/Norðurá (existing, bridgeRoute.js's own junction): tier2
//     sourceId=2753's own last vertex === tier0 sourceId=3544's own
//     vertex 0 (2.545 mm cross-tier gap, already documented/approved).
//   - Hrútafjörður/Staðarskáli (NEW this ticket, owner-approved
//     2026-12-03): tier2 sourceId=1481's own last vertex === tier2
//     sourceId=3828's own vertex 0 (the ring's own internal node, no
//     cross-tier gap there) <-> tier0 sourceId=1796's own vertex 0, a
//     2.0 mm cross-tier XY gap (z differs, 4.585 m at 1796v0/3828v0 vs
//     4.010 m at 1481v2 -- recorded, never averaged/snapped). Both real
//     tier0/tier2 vertices are kept exactly as retained, same technique
//     as the Baulan bridge -- never a synthetic connector line at either
//     junction, never a snapped single coordinate.
//
// Per place, EITHER junction may give the shorter total route depending
// on which ring place and Westfjords place are involved (Rauðavatn/
// Selfoss/Hella are closer to Baulan; Egilsstaðir/Seyðisfjörður are
// closer to Hrútafjörður, which sits further along the ring's own north
// arc). Both options are always computed; `decideMixedOption` (the same
// <=100km rule as decideRingOptionOffer in ringOptionGeometry.js, ticket
// #493 ring-option-limit, applied here between the two JUNCTION totals
// rather than between two ring directions) decides which are offered.
//
// Ring leg: direction-dependent, composed separately per direction via
// ringNCutOption.js's composeRingLegToPoint (south-policy/north-policy,
// whichever succeeds/is shorter) -- never a mechanical reverse. Westfjords
// leg: the EXISTING plain undirected composition on the combined region
// dataset (drivingAccess UNVERIFIED), same as every sibling Westfjords
// module; composed directly for the requested direction every time
// (never a mechanical reverseGeometryPath call) -- safe and simple here
// because the Westfjords leg itself is never policy-directed, so
// composing junction->place or place->junction directly is equally cheap.
//
// Reykjavík(Rauðavatn)<->Búðardalur is explicitly OUT of scope for this
// module (bridgeRoute.js's own existing resolver/identity/cache/response
// stays completely unchanged, option ignored as before) -- callers must
// check isBridgePair() first, same as the existing handlers already do.

import crypto from "node:crypto";
import { composeGeometryPath } from "./geometryComposition.js";
import { loadGeometryDataset } from "./geometryDataset.js";
import { loadWestfjordsRegionDataset } from "./westfjordsRegionDataset.js";
import { loadWestfjordsCombinedRegionDataset } from "./westfjordsCombinedRegionDataset.js";
import { loadWestfjordsRoad68HolmavikRegionDataset } from "./westfjordsRoad68HolmavikRegionDataset.js";
import { composeRingLegToPoint } from "./ringNCutOption.js";
import { isBridgePair } from "./bridgeRoute.js";
import { RING_OPTION_POINTS } from "./ringOptionsRoute.js";
import { BRIDGE_NEW_POINTS } from "./bridgeRoute.js";
import { BUDARDALUR_HOLMAVIK_FORECAST_POINTS } from "./budardalurHolmavikRoute.js";
import { WESTFJORDS_BATCH_POINTS } from "./westfjordsBatchRoute.js";
import { WESTFJORDS_COMPLETION_POINTS } from "./westfjordsCompletionRoute.js";
import { borgarnesEndpointPoint, BORGARNES_ROUTE_POINT } from "./borgarnesEndpoint.js";

// Ticket #493 borgarnes-network (approved-prompt-v1.md, P3) -- Borgarnes
// added as a 6th ring place, so isMixedRingWestfjordsPair/composeMixedOption
// below naturally cover the 6 new Borgarnes<->Westfjords directions
// (confirmed offline: via-baulan is the real, measured default for every
// one of them, since Borgarnes's own endpoint sits right at the Baulan
// junction already). This does NOT touch Borgarnes<->Reykjavík/Selfoss/
// Hella (ring<->ring, never matched by the cross-membership check below)
// or Borgarnes<->Vík (vik is in neither set) -- both stay out of this
// module's scope, exactly as before.
export const RING_PLACE_IDS = new Set(["reykjavik-raudavatn", "selfoss", "hella", "egilsstadir", "seydisfjordur", "borgarnes"]);
export const WESTFJORDS_PLACE_IDS = new Set(["budardalur", "flokalundur", "isafjordur", "holmavik", "patreksfjordur", "talknafjordur"]);

export function isMixedRingWestfjordsPair(from, to) {
  if (isBridgePair(from, to)) return false; // reykjavik-raudavatn<->budardalur keeps its own existing branch
  return (RING_PLACE_IDS.has(from) && WESTFJORDS_PLACE_IDS.has(to)) || (RING_PLACE_IDS.has(to) && WESTFJORDS_PLACE_IDS.has(from));
}

export function isValidMixedOption(option) {
  return option === "via-baulan" || option === "via-hrutafjordur";
}

// I4-style literal rule constant (never a hash of either dataset --
// datasetVersion/regionVersion already carry data-change sensitivity on
// their own; this only changes if the RULE itself changes).
export const HRUTAFJORDUR_JUNCTION_VERSION =
  "junction-hrutafjordur-stadarskali:tier2[sourceId=1481,lastVertex=sourceId=3828,vertex0]~tier0[sourceId=1796,vertex0]:v1";
export const BAULAN_JUNCTION_VERSION = "junction-1-60-baulan:tier2[sourceId=2753,lastVertex]~tier0[sourceId=3544,vertex0]:v1";

export const MIXED_OPTION_MAX_EXTRA_LENGTH_M = 100000;

function tier2JunctionPoint(tier2, sourceId, which) {
  const line = tier2.lines.find((l) => l.sourceId === sourceId);
  const v = which === "first" ? line.vertices[0] : line.vertices.at(-1);
  return { x: v.x, y: v.y };
}

function loadDatasets() {
  const tier2 = loadGeometryDataset();
  const budardalurOnly = loadWestfjordsRegionDataset();
  const road68 = loadWestfjordsRoad68HolmavikRegionDataset();
  const combined = loadWestfjordsCombinedRegionDataset();
  const combinedLines = [...combined.lines, ...combined.connectors];
  return {
    tier2,
    combined,
    combinedLines,
    baulanTier2: tier2JunctionPoint(tier2, 2753, "last"),
    baulanTier0: { x: budardalurOnly.junction.x, y: budardalurOnly.junction.y },
    hrutafjordurTier2: tier2JunctionPoint(tier2, 1481, "last"),
    hrutafjordurTier0: { x: road68.junction.endpoint.x, y: road68.junction.endpoint.y },
  };
}

function junctionPointsFor(option, ds) {
  return option === "via-baulan"
    ? { ring: ds.baulanTier2, wf: ds.baulanTier0, junctionVersion: BAULAN_JUNCTION_VERSION }
    : { ring: ds.hrutafjordurTier2, wf: ds.hrutafjordurTier0, junctionVersion: HRUTAFJORDUR_JUNCTION_VERSION };
}

function expandSliceVertices(linesById, slice) {
  const line = linesById.get(slice.sourceId);
  const lo = Math.min(slice.fromIndex, slice.toIndex), hi = Math.max(slice.fromIndex, slice.toIndex);
  const span = line.vertices.slice(lo, hi + 1);
  return slice.direction === "forward" ? span : [...span].reverse();
}

function componentCoordinates(linesById, slices) {
  const coords = [];
  slices.forEach((slice, i) => {
    const verts = expandSliceVertices(linesById, slice);
    for (let j = i === 0 ? 0 : 1; j < verts.length; j++) coords.push({ x: verts[j].x, y: verts[j].y, z: verts[j].z ?? null });
  });
  return coords;
}

function computeMixedGeometryId({ from, to, option, ringGeometryId, wfGeometryId }) {
  const canonical = JSON.stringify({ v: 1, option, from, to, ring: ringGeometryId, wf: wfGeometryId });
  return crypto.createHash("sha256").update(canonical).digest("hex").slice(0, 32);
}

// Composes ONE option, ONE requested direction. Returns { ok:false,
// reason } on any composition failure, or the full combined result on
// success. `from`/`to` are the REQUESTED direction's own place ids (one
// ring place, one Westfjords place, in either order) -- the ring leg is
// always composed in the requested direction directly (never reversed);
// the Westfjords leg is composed once per direction too (undirected, so
// mechanically equivalent either way, but composed via the literal
// requested from/to for response clarity, same as every sibling module).
// Ticket #493 borgarnes-network -- Borgarnes is a raw point, never a
// dataset.endpoints entry, so it cannot be passed to composeRingLegToPoint
// as a place-id string the way the other five ring places are. Resolved
// via the one shared endpoint reader (borgarnesEndpoint.js) every time;
// composeRingLegToPoint/resolveRingPoint already accept a raw point on
// either side, so no change to that function was needed.
function ringPlacePoint(ringPlace, ds) {
  return ringPlace === "borgarnes" ? borgarnesEndpointPoint(ds.tier2) : ringPlace;
}

function composeMixedOption(from, to, option, ds) {
  const ringPlace = RING_PLACE_IDS.has(from) ? from : to;
  const wfPlace = RING_PLACE_IDS.has(from) ? to : from;
  const forward = RING_PLACE_IDS.has(from); // ring place -> Westfjords place
  const { ring: ringJunction, wf: wfJunction, junctionVersion } = junctionPointsFor(option, ds);
  const ringPoint = ringPlacePoint(ringPlace, ds);

  const ringResult = forward
    ? composeRingLegToPoint(ringPoint, ringJunction, ds.tier2)
    : composeRingLegToPoint(ringJunction, ringPoint, ds.tier2);
  if (ringResult.status !== "geometry_only") {
    return { ok: false, reason: ringResult.reason ?? "no_directed_path" };
  }

  const wfEndpoint = ds.combined.endpoints[wfPlace];
  const wfFrom = forward ? wfJunction : { x: wfEndpoint.x, y: wfEndpoint.y };
  const wfTo = forward ? { x: wfEndpoint.x, y: wfEndpoint.y } : wfJunction;
  const wfResult = composeGeometryPath({
    crs: ds.combined.crs, tier: ds.combined.tier, lines: ds.combinedLines,
    from: { placeId: forward ? null : wfPlace, x: wfFrom.x, y: wfFrom.y },
    to: { placeId: forward ? wfPlace : null, x: wfTo.x, y: wfTo.y },
  });
  if (wfResult.status !== "geometry_only") {
    return { ok: false, reason: wfResult.reason ?? "disconnected_graph" };
  }

  const tier2LinesById = ringResult.linesById;
  const wfLinesById = new Map(ds.combinedLines.map((l) => [l.sourceId, l]));
  const combinedLinesById = new Map([...tier2LinesById, ...wfLinesById]); // disjoint sourceId spaces

  const ordered = forward
    ? [{ tier: 2, result: ringResult, linesById: tier2LinesById }, { tier: 0, result: wfResult, linesById: wfLinesById }]
    : [{ tier: 0, result: wfResult, linesById: wfLinesById }, { tier: 2, result: ringResult, linesById: tier2LinesById }];

  const lengthM = ordered[0].result.lengthM + ordered[1].result.lengthM;
  const geometryId = computeMixedGeometryId({ from, to, option, ringGeometryId: ringResult.geometryId, wfGeometryId: wfResult.geometryId });

  const components = ordered.map((c, i) => ({
    order: i, tier: c.tier, crs: "EPSG:3057", lengthM: c.result.lengthM,
    from: c.result.from, to: c.result.to, geometryId: c.result.geometryId,
  }));

  const allSlices = [...ordered[0].result.slices, ...ordered[1].result.slices];
  const coordinates = [
    ...componentCoordinates(ordered[0].linesById, ordered[0].result.slices),
    ...componentCoordinates(ordered[1].linesById, ordered[1].result.slices),
  ];

  return {
    ok: true,
    status: "geometry_only",
    option,
    junctionVersion,
    geometryId,
    lengthM,
    components,
    coordinates,
    allSlices,
    combinedLinesById,
    policyVersion: ringResult.policyVersion,
    ringPolicyUsed: ringResult.policyUsed,
  };
}

// R2-equivalent shared decision rule -- same <=100km rule as
// decideRingOptionOffer (ringOptionGeometry.js), applied between the two
// JUNCTION totals instead of between two ring directions.
export function decideMixedOption({ baulanLengthM, hrutafjordurLengthM }) {
  const baulanValid = typeof baulanLengthM === "number" && Number.isFinite(baulanLengthM) && baulanLengthM >= 0;
  const hrutaValid = typeof hrutafjordurLengthM === "number" && Number.isFinite(hrutafjordurLengthM) && hrutafjordurLengthM >= 0;

  if (baulanValid && hrutaValid) {
    const baulanShorter = baulanLengthM <= hrutafjordurLengthM; // tie -> baulan wins
    const shorterKey = baulanShorter ? "via-baulan" : "via-hrutafjordur";
    const longerKey = baulanShorter ? "via-hrutafjordur" : "via-baulan";
    const extraM = baulanShorter ? hrutafjordurLengthM - baulanLengthM : baulanLengthM - hrutafjordurLengthM;
    if (extraM <= MIXED_OPTION_MAX_EXTRA_LENGTH_M) {
      return { offered: ["via-baulan", "via-hrutafjordur"], default: shorterKey, excludedOption: null };
    }
    return { offered: [shorterKey], default: shorterKey, excludedOption: longerKey };
  }
  if (baulanValid || hrutaValid) {
    const only = baulanValid ? "via-baulan" : "via-hrutafjordur";
    return { offered: [only], default: only, excludedOption: null };
  }
  return { offered: [], default: null, excludedOption: null };
}

// Composes BOTH options for the requested direction (pure/local, no
// network) and applies the shared <=100km rule. Used by BOTH the
// geometry endpoint (options[]/default) and the data endpoint (BEFORE
// any upstream fetch), same convention as resolveRingOptions.
export function resolveMixedRingWestfjordsOptions(from, to) {
  const ds = loadDatasets();
  const results = {
    "via-baulan": composeMixedOption(from, to, "via-baulan", ds),
    "via-hrutafjordur": composeMixedOption(from, to, "via-hrutafjordur", ds),
  };
  const baulanLengthM = results["via-baulan"].ok ? results["via-baulan"].lengthM : null;
  const hrutafjordurLengthM = results["via-hrutafjordur"].ok ? results["via-hrutafjordur"].lengthM : null;
  const decision = decideMixedOption({ baulanLengthM, hrutafjordurLengthM });
  const byOption = {
    "via-baulan": { status: results["via-baulan"].ok ? "geometry_only" : "unsupported", lengthM: baulanLengthM },
    "via-hrutafjordur": { status: results["via-hrutafjordur"].ok ? "geometry_only" : "unsupported", lengthM: hrutafjordurLengthM },
  };
  if (decision.excludedOption) byOption[decision.excludedOption].excludedReason = "option_outside_distance_limit";

  return { offered: decision.offered, default: decision.default, byOption, results, datasetVersion: ds.tier2.datasetVersion, regionVersion: ds.combined.regionVersion };
}

// ---------------------------------------------------------------------
// Ticket #493 road68-weather-point (approved-prompt-v1.md) -- one new
// fixed point on the already-retained Road 68 line, to reduce the
// Hrútafjörður-side largest point gap. Native EPSG:3057 x/y/z and
// source/vertex read from the real retained dataset (independently
// re-verified in mixedRingWestfjordsRoute.test.js); WGS84 computed
// offline with the same EPSG:3057->WGS84 inverse formula as
// src/lib/winterRouteProjection.js (never imported here -- bundler
// boundary -- and independently re-verified in the test file, the same
// technique winterRouteProjection.test.js itself uses, same convention
// as BRIDGE_NEW_POINTS). Deliberately NOT called a "midpoint"/"weather
// station"/"measurement" -- it is a point on the retained road line,
// nothing more.
const ROAD68_NEW_POINTS = [
  {
    id: "road68-route-point", labelIs: "Leiðarpunktur á vegi 68", labelEn: "Route point on Road 68",
    lat: 65.46121354, lon: -21.35020994,
    sourceId: 3278, vertexIndex: 27, nativeX: 391073.79987450974, nativeY: 553444.6370503665, nativeZ: 132.7855,
  },
];

// Point membership + IdButur sections (data-endpoint needs), same
// coordinate-presence technique as bridgeRoute.js/budardalurHolmavikRoute.js
// (never the frozen-list technique ring-options uses -- there is no
// north/south-style sharing ambiguity here: each pair/direction/option is
// its own single composed path, so real coordinate presence cannot be
// mistakenly borrowed from a sibling alternative).
// Ticket #493 borgarnes-network -- only the Borgarnes endpoint point
// itself (never Kjalarnes/Hafnarfjall, which U2 scopes to the
// Reykjavík/Selfoss/Hella south-route pairs in borgarnesRingRoute.js
// only). Confirmed offline before adding: this point's literal native XY
// never appears on any of the 29 pre-existing mixed pairs' own composed
// routes (Borgarnes's own endpoint is a short dead-end stub past the
// real Baulan junction vertex those routes actually use), so adding it
// here cannot change any pre-existing pair's own point list.
const MIXED_FORECAST_POINTS_BY_ID = new Map();
for (const p of [...RING_OPTION_POINTS, ...BRIDGE_NEW_POINTS, ...BUDARDALUR_HOLMAVIK_FORECAST_POINTS, ...WESTFJORDS_BATCH_POINTS, ...WESTFJORDS_COMPLETION_POINTS, ...ROAD68_NEW_POINTS, BORGARNES_ROUTE_POINT]) {
  if (!MIXED_FORECAST_POINTS_BY_ID.has(p.id)) MIXED_FORECAST_POINTS_BY_ID.set(p.id, p);
}
export const MIXED_FORECAST_POINTS = [...MIXED_FORECAST_POINTS_BY_ID.values()];

// F2 fix (result-review.md umferð 1) -- same P3(a) "ghost point" guard
// westfjordsCompletionRoute.js already has: throskuldar-south-route/
// throskuldar-pass-route share their own native x/y with a vertex on the
// unrelated Gilsfjörður-Klettsháls line (3755 v15 / 3754 v0), so plain
// coordinate-presence membership would wrongly attach a Þröskuldar point
// to any mixed route that happens to pass through that shared coordinate
// without ever actually driving the real Þröskuldar pass. A Þröskuldar
// point counts here only when the route's own real IdButur list contains
// the real 907000037 (Þröskuldar) section -- literal duplicate of the
// small constant (not a shared import/refactor across resolvers, per the
// approved prompt's own "einfaldasta mynstri" instruction).
const THROSKULDAR_IDS = new Set(["throskuldar-south-route", "throskuldar-pass-route"]);
const THROSKULDAR_IDBUTUR = 907000037;

// Ticket #493 road68-weather-point, P2 -- the new road68-route-point
// counts as on-route only when the route's own real IdButur list
// contains the real 907010037 (Laxárdalsheiði-Þambárvellir) section, same
// guard pattern as THROSKULDAR_IDS above (belt-and-suspenders: the
// literal native XY is independently confirmed unique -- measured 54/54
// via-hrutafjordur offered routes carry both the coordinate AND the
// IdButur together, 0/58 via-baulan carry either -- but the approved
// prompt still requires the explicit IdButur confirmation, not XY alone).
const ROAD68_POINT_IDS = new Set(["road68-route-point"]);
const ROAD68_POINT_IDBUTUR = 907010037;

const MIXED_NAME_EN = {
  "Skógstagl-Búðardalur": "Skógstagl–Búðardalur",
  "Búðardalur-Laugar": "Búðardalur–Laugar",
  "Svínadalur": "Svínadalur",
  "Gilsfjörður": "Gilsfjörður",
  "Þröskuldar": "Þröskuldar",
  "Hrófá-Hólmavík": "Hrófá–Hólmavík",
  "Hólmavík-Drangsnesvegur": "Hólmavík–Drangsnesvegur",
};

// Resolves the chosen option's full data (idButurSections/pointIds/
// pointChainageKm), checking the shared <=100km rule BEFORE touching
// anything else (R3-equivalent: an explicitly requested, distance-
// excluded option is rejected here, never reaching cache/upstream).
export function resolveMixedRingWestfjordsGeometry(from, to, option) {
  if (!isMixedRingWestfjordsPair(from, to)) return { ok: false, reason: "unsupported_pair" };
  if (!isValidMixedOption(option)) return { ok: false, reason: "invalid_option" };

  const mixed = resolveMixedRingWestfjordsOptions(from, to);
  if (!mixed.offered.includes(option)) {
    const excludedReason = mixed.byOption[option]?.excludedReason;
    return { ok: false, reason: excludedReason ?? (mixed.results[option]?.reason ?? "geometry_unavailable") };
  }

  const result = mixed.results[option];
  const linesById = result.combinedLinesById;

  const idButurOrder = [];
  const seenIdButur = new Set();
  const lengthByIdButur = new Map();
  const nameIsByIdButur = new Map();
  for (const slice of result.allSlices) {
    if (slice.idbutur == null) continue;
    if (!seenIdButur.has(slice.idbutur)) {
      seenIdButur.add(slice.idbutur);
      idButurOrder.push(slice.idbutur);
    }
    lengthByIdButur.set(slice.idbutur, (lengthByIdButur.get(slice.idbutur) ?? 0) + slice.lengthM);
    if (!nameIsByIdButur.has(slice.idbutur)) nameIsByIdButur.set(slice.idbutur, linesById.get(slice.sourceId).name);
  }
  const idButurSections = idButurOrder.map((idButur) => {
    const routeLengthM = lengthByIdButur.get(idButur);
    const nameIs = nameIsByIdButur.get(idButur);
    return {
      idButur, nameIs, nameEn: MIXED_NAME_EN[nameIs] ?? nameIs,
      routeLengthM, routeLengthFraction: routeLengthM / result.lengthM,
      isEdgeSegment: routeLengthM / result.lengthM < 0.01,
    };
  });
  const unmappedLengthM = result.allSlices.filter((s) => s.idbutur == null).reduce((sum, s) => sum + s.lengthM, 0);

  const allCoords = [];
  const cumulativeM = [0];
  result.coordinates.forEach((v, i) => {
    allCoords.push(v);
    if (i > 0) {
      const prev = allCoords[i - 1];
      cumulativeM.push(cumulativeM[cumulativeM.length - 1] + Math.hypot(v.x - prev.x, v.y - prev.y));
    }
  });
  const hasThroskuldarSection = idButurOrder.includes(THROSKULDAR_IDBUTUR);
  const hasRoad68Section = idButurOrder.includes(ROAD68_POINT_IDBUTUR);
  const onRoute = [];
  for (const p of MIXED_FORECAST_POINTS) {
    if (THROSKULDAR_IDS.has(p.id) && !hasThroskuldarSection) continue;
    if (ROAD68_POINT_IDS.has(p.id) && !hasRoad68Section) continue;
    const idx = allCoords.findIndex((c) => c.x === p.nativeX && c.y === p.nativeY);
    if (idx !== -1) onRoute.push({ id: p.id, idx });
  }
  onRoute.sort((a, b) => a.idx - b.idx);
  const pointChainageKm = {};
  for (const o of onRoute) pointChainageKm[o.id] = cumulativeM[o.idx] / 1000;

  const estimatedConnectorLengthM = result.allSlices.filter((s) => s.sourceId < 0).reduce((sum, s) => sum + s.lengthM, 0);

  return {
    ok: true,
    geometryId: result.geometryId,
    datasetVersion: mixed.datasetVersion,
    regionVersion: mixed.regionVersion,
    junctionVersion: result.junctionVersion,
    policyVersion: result.policyVersion,
    lengthM: result.lengthM,
    components: result.components,
    coordinates: result.coordinates,
    allSlices: result.allSlices,
    combinedLinesById: linesById,
    idButurSections,
    idButurList: idButurOrder,
    unmappedLengthM,
    estimatedConnectorLengthM,
    pointIds: onRoute.map((o) => o.id),
    pointChainageKm,
    selectedOption: option,
  };
}

export function mixedForecastPoints(pointIds) {
  return pointIds.map((id) => MIXED_FORECAST_POINTS_BY_ID.get(id));
}

// Section 4 ("Upstream-bucket tekur kanónískan punkta-/IDBUTUR-grunn...")
// -- the cache bucket is derived from the REAL resolved point-id/IdButur
// SET (sorted, so key order never matters) plus the versions that can
// change that set, never from the requested direction or the
// direction-dependent geometryId. Both directions of the same option
// naturally share one bucket WHEN their real resolved sets match (true
// for every pair tested except the two Hellisheiði-side single-option
// Selfoss/Hella<->Búðardalur directions, which keep their own existing
// east/west point asymmetry -- same convention RING_OPTION_POINTS already
// uses -- and therefore correctly get separate buckets, never forced
// sharing of a set that doesn't actually match).
export function mixedCacheKey(option, pointIds, idButurList, datasetVersion, regionVersion, junctionVersion) {
  const canonical = JSON.stringify({
    option,
    pointIds: [...pointIds].sort(),
    idButurList: [...idButurList].sort(),
    datasetVersion, regionVersion, junctionVersion,
  });
  const hash = crypto.createHash("sha256").update(canonical).digest("hex").slice(0, 16);
  return `winter-route-data:mixed:${option}:${hash}`;
}

// #493 Súðavík: compose to a retained endpoint without widening old pair
// allowlists or changing the on-disk region/version for existing routes.
export function composeMixedRetainedEndpoint(ringPlace, endpoint, forward, option, additionalRegion = null) {
  if (!RING_PLACE_IDS.has(ringPlace) || !isValidMixedOption(option)) return { ok: false };
  const ds = loadDatasets();
  if (additionalRegion) ds.combinedLines = [...ds.combinedLines, ...additionalRegion.lines];
  ds.combined = { ...ds.combined, endpoints: { ...ds.combined.endpoints, [endpoint.placeId]: endpoint } };
  return composeMixedOption(forward ? ringPlace : endpoint.placeId, forward ? endpoint.placeId : ringPlace, option, ds);
}
