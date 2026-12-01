// api/_lib/winterRoute/bridgeRoute.js
//
// Ticket #493 bridge-implementation — the first (and, this round, ONLY)
// cross-tier pair: reykjavik-raudavatn (tier 2, Ring Road pilot dataset)
// <-> budardalur (tier 0, Westfjords entry region), both directions.
// Shared by BOTH api/winter-route-geometry.js and api/winter-route-data.js
// (approved-prompt-v1.md, Framkvæmd item 2: "API geometry og data nota
// sama resolver og sömu identity") -- unlike every earlier #501/#503
// pair, which each have their OWN separate inline geometry-endpoint logic
// and a separate data-endpoint resolver, this is ONE function used by
// both endpoints, so the geometryId/lengths/slices can never drift
// between the two responses.
//
// Two SEPARATE composeGeometryPath calls, never a tier-merge/snap/-6
// connector (ring-westfjords-bridge round, GO_CONDITIONAL; owner-decision
// 2026-12-01 picked the two-call technical option, not a synthetic
// connector line) -- both real Baulan/Norðurá junction vertices are kept
// EXACTLY as retained (tier-2's 2753-end/3103-start vs tier-0's 3544-v0,
// a documented 2.545 mm cross-tier correspondence, never snapped to one
// value). `coordinates` therefore legitimately contains TWO very-close-
// but-different points at that boundary; `slices` never gets a synthetic
// null-idbutur "connector" entry for it.

import crypto from "node:crypto";
import { composeGeometryPath, reverseGeometryPath } from "./geometryComposition.js";
import { loadGeometryDataset } from "./geometryDataset.js";
import { loadWestfjordsRegionDataset } from "./westfjordsRegionDataset.js";
import { RING_OPTION_POINTS, IDBUTUR_NAME_EN as RING_IDBUTUR_NAME_EN, RING_EDGE_SEGMENT_LENGTH_THRESHOLD_M } from "./ringOptionsRoute.js";
import { BUDARDALUR_HOLMAVIK_FORECAST_POINTS } from "./budardalurHolmavikRoute.js";

// I4 -- a literal, human-readable rule constant naming the exact node
// correspondence this bridge relies on, NEVER a hash of either dataset
// (datasetVersion/regionVersion already carry data-change sensitivity on
// their own; this constant only changes when the RULE itself changes,
// e.g. a different node pair or a future real connector).
export const BRIDGE_VERSION = "bridge-raudavatn-budardalur:junction-1-60-baulan:tier2[sourceId=2753,lastVertex]~tier0[sourceId=3544,vertex0]:v1";

const BRIDGE_PAIR_KEYS = new Set(["reykjavik-raudavatn|budardalur", "budardalur|reykjavik-raudavatn"]);
export function isBridgePair(from, to) {
  return BRIDGE_PAIR_KEYS.has(`${from}|${to}`);
}

// I2(1) -- the new Bröttubrekka point, fixed/hardcoded (owner-approved
// 2026-12-01), same convention as RING_OPTION_POINTS/WESTFJORDS_COMPLETION_
// NEW_POINTS: native x/y/z + sourceId/vertexIndex read from the retained
// dataset via the real loader (see bridgeRoute.test.js), WGS84 computed
// OFFLINE with the same EPSG:3057->WGS84 inverse formula as
// src/lib/winterRouteProjection.js (never imported here -- bundler
// boundary) and independently re-verified in the test file, the same
// technique winterRouteProjection.test.js itself uses.
export const BRIDGE_NEW_POINTS = [
  {
    id: "brottubrekka-route", labelIs: "Nærri Bröttubrekku", labelEn: "Near Bröttubrekka",
    lat: 64.86684473, lon: -21.51703603,
    sourceId: 3544, vertexIndex: 62, nativeX: 380708.1320176614, nativeY: 487530.7227316629, nativeZ: 402.6972,
  },
];

// I4 -- reused verbatim (never duplicated) from the two existing
// registries: raudavatn-route/grundartangi-route/nordura-route (ring,
// tier 2) and budardalur-route (Westfjords, tier 0). Point MEMBERSHIP on
// this specific route is still decided by real coordinate presence in
// the composed path below (same technique as budardalurHolmavikRoute.js/
// westfjordsBatchRoute.js/westfjordsCompletionRoute.js), never assumed
// from this list alone.
const RING_POINTS_BY_ID = new Map(RING_OPTION_POINTS.map((p) => [p.id, p]));
const BUDARDALUR_ROUTE_POINT = BUDARDALUR_HOLMAVIK_FORECAST_POINTS.find((p) => p.id === "budardalur-route");

export const BRIDGE_FORECAST_POINTS = [
  RING_POINTS_BY_ID.get("raudavatn-route"),
  RING_POINTS_BY_ID.get("grundartangi-route"),
  RING_POINTS_BY_ID.get("nordura-route"),
  ...BRIDGE_NEW_POINTS,
  BUDARDALUR_ROUTE_POINT,
];
const BRIDGE_POINT_REGISTRY_VERSION = 1;

// I4 -- fixed, direction-INDEPENDENT cache key (both directions of this
// one pair share a single upstream bucket, same P5c convention as every
// earlier module's own fixed/sorted key) that also changes whenever
// either underlying dataset, the bridge rule itself, or the point
// registry changes -- but NEVER on direction/geometryId, which would
// wrongly double the upstream fetch per direction for identical
// underlying data.
export function bridgeCacheKey(datasetVersion, regionVersion, bridgeVersion = BRIDGE_VERSION, pointRegistryVersion = BRIDGE_POINT_REGISTRY_VERSION) {
  return `winter-route-data:bridge-raudavatn-budardalur:${datasetVersion}:${regionVersion}:${bridgeVersion}:v${pointRegistryVersion}`;
}

// Real retained names for this bridge's own 3 tier-0 IdButur (never
// covered by RING_IDBUTUR_NAME_EN, which is ring/tier-2 only) -- same
// duplication convention every sibling Westfjords module already uses
// for its own small local EN table.
const BRIDGE_TIER0_NAME_EN = {
  "Brattabrekka": "Brattabrekka",
  "Breiðabólstaður - Skógstagl": "Breiðabólstaður–Skógstagl",
  "Skógstagl-Búðardalur": "Skógstagl–Búðardalur",
};
const BRIDGE_NAME_EN = { ...RING_IDBUTUR_NAME_EN, ...BRIDGE_TIER0_NAME_EN };

function expandSliceVertices(linesById, slice) {
  const line = linesById.get(slice.sourceId);
  const lo = Math.min(slice.fromIndex, slice.toIndex), hi = Math.max(slice.fromIndex, slice.toIndex);
  const span = line.vertices.slice(lo, hi + 1);
  return slice.direction === "forward" ? span : [...span].reverse();
}

// Per-component coordinate list (continuity-aware WITHIN this one
// composeGeometryPath result only -- skips each slice's own repeated
// first vertex after the first slice). Called ONCE per component and
// concatenated by the caller, never across the tier boundary itself:
// the two real Baulan nodes are 2.545 mm apart, not the same vertex, so
// naively treating the whole bridge as one continuous slice list would
// wrongly swallow one of them.
function componentCoordinates(linesById, slices) {
  const coords = [];
  slices.forEach((slice, i) => {
    const verts = expandSliceVertices(linesById, slice);
    for (let j = i === 0 ? 0 : 1; j < verts.length; j++) coords.push({ x: verts[j].x, y: verts[j].y, z: verts[j].z ?? null });
  });
  return coords;
}

function computeBridgeGeometryId({ from, to, component0GeometryId, component1GeometryId, bridgeVersion }) {
  const canonical = JSON.stringify({ v: 1, bridgeVersion, from, to, c0: component0GeometryId, c1: component1GeometryId });
  return crypto.createHash("sha256").update(canonical).digest("hex").slice(0, 32);
}

/**
 * The one shared resolver. Returns { ok:false, reason } for any pair
 * outside this one bridge pair, or when either half's own composition is
 * unavailable. On success, returns everything BOTH api/winter-route-
 * geometry.js (coordinates/slices/components) and api/winter-route-
 * data.js (idButurSections/pointIds/pointChainageKm) need, so neither
 * handler ever re-derives the geometryId/lengths independently (I4).
 */
export function resolveBridgeGeometry(from, to) {
  if (!isBridgePair(from, to)) return { ok: false, reason: "unsupported_pair" };

  const tier2 = loadGeometryDataset();
  const tier0 = loadWestfjordsRegionDataset();

  const line2753 = tier2.lines.find((l) => l.sourceId === 2753);
  const tier2Junction = line2753.vertices[line2753.vertices.length - 1];
  const tier0Junction = tier0.junction;

  const ringForward = composeGeometryPath({
    crs: "EPSG:3057", tier: 2, lines: tier2.lines,
    from: { placeId: "reykjavik-raudavatn", x: tier2.endpoints["reykjavik-raudavatn"].x, y: tier2.endpoints["reykjavik-raudavatn"].y },
    to: { placeId: "junction-1-60-baulan", x: tier2Junction.x, y: tier2Junction.y },
  });
  const bridgeForward = composeGeometryPath({
    crs: "EPSG:3057", tier: 0, lines: tier0.lines,
    from: { placeId: "junction-1-60-baulan", x: tier0Junction.x, y: tier0Junction.y },
    to: { placeId: "budardalur", x: tier0.budardalur.insertedNode.x, y: tier0.budardalur.insertedNode.y },
  });
  if (ringForward.status !== "geometry_only" || bridgeForward.status !== "geometry_only") {
    return { ok: false, reason: "geometry_unavailable" };
  }

  const tier2LinesById = new Map(tier2.lines.map((l) => [l.sourceId, l]));
  const tier0LinesById = new Map(tier0.lines.map((l) => [l.sourceId, l]));
  const combinedLinesById = new Map([...tier2LinesById, ...tier0LinesById]); // disjoint sourceId spaces, verified offline (bridge-probe.mjs)

  const forward = from === "reykjavik-raudavatn";
  const ringResult = forward ? ringForward : reverseGeometryPath(ringForward);
  const bridgeResult = forward ? bridgeForward : reverseGeometryPath(bridgeForward);

  // Travel order: ring-then-bridge forward, bridge-then-ring backward.
  const ordered = forward
    ? [{ tier: 2, result: ringResult, linesById: tier2LinesById }, { tier: 0, result: bridgeResult, linesById: tier0LinesById }]
    : [{ tier: 0, result: bridgeResult, linesById: tier0LinesById }, { tier: 2, result: ringResult, linesById: tier2LinesById }];

  const lengthM = ordered[0].result.lengthM + ordered[1].result.lengthM;
  const geometryId = computeBridgeGeometryId({
    from, to,
    component0GeometryId: ordered[0].result.geometryId,
    component1GeometryId: ordered[1].result.geometryId,
    bridgeVersion: BRIDGE_VERSION,
  });

  const components = ordered.map((c, i) => ({
    order: i, tier: c.tier, crs: "EPSG:3057", lengthM: c.result.lengthM,
    from: c.result.from, to: c.result.to, geometryId: c.result.geometryId,
  }));

  // Full raw slice list (core shape), real travel order, both components
  // concatenated -- never a synthetic connector slice at the boundary.
  const allSlices = [...ordered[0].result.slices, ...ordered[1].result.slices];

  // Coordinates: per-component continuity, concatenated -- preserves
  // BOTH real Baulan vertices (2.545 mm apart) as two consecutive points.
  const coordinates = [
    ...componentCoordinates(ordered[0].linesById, ordered[0].result.slices),
    ...componentCoordinates(ordered[1].linesById, ordered[1].result.slices),
  ];

  // Cumulative planar chainage across the FULL real combined path (for
  // point ordering/gaps), carried across the tier boundary -- this is
  // display chainage only, never fed back into either component's own
  // composeGeometryPath call.
  const allCoords = [];
  const cumulativeM = [0];
  for (const seg of ordered) {
    // Same per-SEGMENT continuity rule as componentCoordinates() above:
    // slice i===0 of THIS segment keeps its own first vertex (so the
    // second segment's own start -- the OTHER real Baulan node -- is
    // never skipped just because it immediately follows the first
    // segment's own last vertex in `allCoords`); slice i>0 within the
    // same segment skips its own repeated shared vertex, as usual.
    seg.result.slices.forEach((slice, i) => {
      const verts = expandSliceVertices(seg.linesById, slice);
      const startAt = i === 0 ? 0 : 1;
      for (let j = startAt; j < verts.length; j++) {
        allCoords.push(verts[j]);
        const prev = allCoords[allCoords.length - 2] ?? verts[j];
        cumulativeM.push(cumulativeM[cumulativeM.length - 1] + Math.hypot(verts[j].x - prev.x, verts[j].y - prev.y));
      }
    });
  }

  // IdButur sections, n:1, real travel order, length/name per real
  // retained slice -- same technique as every sibling resolver. Never
  // merges across the tier boundary (the real idbutur values differ
  // there in practice; if they ever happened to collide this would
  // still be correct, since it compares the ACTUAL previous value).
  const idButurOrder = [];
  const lengthByIdButur = new Map();
  const nameIsByIdButur = new Map();
  for (const slice of allSlices) {
    if (slice.idbutur == null) continue; // never happens for this pair (no connector), kept for parity with sibling modules
    if (idButurOrder[idButurOrder.length - 1] !== slice.idbutur) idButurOrder.push(slice.idbutur);
    lengthByIdButur.set(slice.idbutur, (lengthByIdButur.get(slice.idbutur) ?? 0) + slice.lengthM);
    if (!nameIsByIdButur.has(slice.idbutur)) nameIsByIdButur.set(slice.idbutur, combinedLinesById.get(slice.sourceId).name);
  }
  // I1/Framkvæmd item 2 -- routeLengthFraction against the TOTAL blended
  // length (both halves), one rule for every section regardless of
  // which half it belongs to; RING_EDGE_SEGMENT_LENGTH_THRESHOLD_M
  // (absolute metres, not the Westfjords 1%-fraction rule) is used
  // uniformly for the same reason -- a written choice, not a default:
  // this route is anchored at a Ring Road place and is ~143 km long, so
  // the ring's own absolute-length edge-segment convention extends
  // naturally; introducing a THIRD mixed rule for one bridge pair would
  // add inconsistency without a concrete benefit.
  const idButurSections = idButurOrder.map((idButur) => {
    const routeLengthM = lengthByIdButur.get(idButur);
    const nameIs = nameIsByIdButur.get(idButur);
    return {
      idButur, nameIs, nameEn: BRIDGE_NAME_EN[nameIs] ?? nameIs,
      routeLengthM, routeLengthFraction: routeLengthM / lengthM,
      isEdgeSegment: routeLengthM < RING_EDGE_SEGMENT_LENGTH_THRESHOLD_M,
    };
  });
  const unmappedLengthM = allSlices.filter((s) => s.idbutur == null).reduce((sum, s) => sum + s.lengthM, 0);

  // Point membership by real literal coordinate presence (same technique
  // as every Westfjords sibling resolver) -- "nordura-route" and the two
  // Baulan junction vertices are genuinely distinct native points, so no
  // double-count risk; each of the 5 registry points legitimately has a
  // UNIQUE native x/y, so no ghost-point cross-contamination is possible
  // (unlike ring-options' own north/south variant-sharing problem).
  const onRoute = [];
  for (const p of BRIDGE_FORECAST_POINTS) {
    const idx = allCoords.findIndex((c) => c.x === p.nativeX && c.y === p.nativeY);
    if (idx !== -1) onRoute.push({ id: p.id, idx });
  }
  onRoute.sort((a, b) => a.idx - b.idx);
  const pointChainageKm = {};
  for (const o of onRoute) pointChainageKm[o.id] = cumulativeM[o.idx + 1] / 1000;

  return {
    ok: true,
    geometryId,
    datasetVersion: tier2.datasetVersion,
    regionVersion: tier0.regionVersion,
    bridgeVersion: BRIDGE_VERSION,
    lengthM,
    lengthNote: "Blended-resolution planar geometry length (EPSG:3057): tier 2 (Ring Road pilot network) + tier 0 (Westfjords entry network), composed as two separate calls joined at the real Baulan/Norðurá road junction -- not a driving-distance contract. The two tiers' own literal vertices at that junction are 2.545 mm apart (documented cross-tier correspondence of the same real junction, never snapped to one value); that gap is never counted as a road section.",
    components,
    coordinates,
    allSlices,
    combinedLinesById,
    idButurSections,
    idButurList: idButurOrder,
    unmappedLengthM,
    pointIds: onRoute.map((o) => o.id),
    pointChainageKm,
  };
}

export function bridgeForecastPoints(pointIds) {
  const byId = new Map(BRIDGE_FORECAST_POINTS.map((p) => [p.id, p]));
  return pointIds.map((id) => byId.get(id));
}
