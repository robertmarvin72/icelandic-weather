// api/_lib/winterRoute/borgarnesRingRoute.js
//
// Ticket #493 borgarnes-network (approved-prompt-v1.md, P2/P3/step 3/O1).
// Connects Borgarnes (a raw point, NOT one of the five named ring-dataset
// endpoints) to the five Ring Road places, both directions -- ten new
// directions. Reuses the exact same production N-cut composition core as
// the existing 18-direction ring-option module (resolveRingOptions/
// decideRingOptionOffer, api/_lib/winterRoute/ringOptionGeometry.js),
// never the old E1-pivot (composeSouthOption/composeNorthOption), per the
// approved prompt's own "Ekki E1-pivot sem hefur áður gefið gervileiðir"
// instruction -- confirmed necessary offline: Borgarnes<->Egilsstaðir/
// Seyðisfjörður only gets a real, meaningfully-different second direction
// through the N-cut's explicit via-N forcing (plain south/north policy
// composition collapses to the same route both ways for those four
// directions).
//
// `resolveRingOptions(from, to, dataset)` already accepts either a place
// id string OR a raw `{x,y,placeId}` point on either side (via
// ringNCutOption.js's own `resolveRingPoint`, generalized this round) --
// so passing Borgarnes's raw endpoint point on whichever side is requested
// needs no change to that function at all. `isOriginalMvpPair` (the one
// internal check `resolveRingOptions` makes) never matches an object, so
// a Borgarnes pair always and correctly takes the N-cut branch.
//
// Point membership is literal-XY coordinate presence (P2), NOT the frozen
// per-variant list the original 18 directions use -- safe here because
// (per the approved prompt's own measured finding, reproduced
// independently this round) every one of these ten directions has only
// ONE real offered option, so there is no "two genuinely offered,
// overlapping-geography options" ghost-point risk the frozen-list
// technique was built to avoid.

import { loadGeometryDataset } from "./geometryDataset.js";
import { resolveRingOptions } from "./ringOptionGeometry.js";
import { RING_OPTION_POINTS } from "./ringOptionsRoute.js";
import { borgarnesEndpointPoint, BORGARNES_FORECAST_POINTS, BORGARNES_PLACE_ID } from "./borgarnesEndpoint.js";

export const BORGARNES_RING_PLACE_IDS = new Set([
  "reykjavik-raudavatn", "selfoss", "hella", "egilsstadir", "seydisfjordur",
]);

export function isBorgarnesRingPair(from, to) {
  return (from === BORGARNES_PLACE_ID && BORGARNES_RING_PLACE_IDS.has(to)) ||
    (to === BORGARNES_PLACE_ID && BORGARNES_RING_PLACE_IDS.has(from));
}

export function isValidBorgarnesRingOption(option) {
  return option === "south" || option === "north";
}

// P2 -- RING_OPTION_POINTS (unmodified, still frozen) + the three new
// Borgarnes registry entries. A SEPARATE pool from the original 18
// directions' own VARIANT_POINT_IDS table -- never written back into it.
const BORGARNES_RING_POINTS_BY_ID = new Map();
for (const p of [...RING_OPTION_POINTS, ...BORGARNES_FORECAST_POINTS]) {
  if (!BORGARNES_RING_POINTS_BY_ID.has(p.id)) BORGARNES_RING_POINTS_BY_ID.set(p.id, p);
}
export const BORGARNES_RING_POINTS = [...BORGARNES_RING_POINTS_BY_ID.values()];

function borgarnesSideArgs(from, to, dataset) {
  const borgarnesPoint = borgarnesEndpointPoint(dataset);
  return {
    fromArg: from === BORGARNES_PLACE_ID ? borgarnesPoint : from,
    toArg: to === BORGARNES_PLACE_ID ? borgarnesPoint : to,
  };
}

// Composes BOTH south/north and applies the shared <=100km rule (same
// convention as resolveRingOptions/resolveMixedRingWestfjordsOptions).
// Used by the geometry endpoint (options[]/default) and reused by
// resolveBorgarnesRingGeometry below (BEFORE any upstream fetch).
export function resolveBorgarnesRingOptions(from, to) {
  const dataset = loadGeometryDataset();
  const { fromArg, toArg } = borgarnesSideArgs(from, to, dataset);
  const ring = resolveRingOptions(fromArg, toArg, dataset);
  return { ...ring, datasetVersion: dataset.datasetVersion };
}

export function borgarnesRingCacheKey(from, to, option, geometryId) {
  // Same convention as ringOptionCacheKey (ringOptionsRoute.js) -- no
  // reverse-sharing between directions, each is its own bucket.
  return `winter-route-data:borgarnes-ring:${from}|${to}|${option}|${geometryId}`;
}

function expandSliceVertices(linesById, slice) {
  const line = linesById.get(slice.sourceId);
  const lo = Math.min(slice.fromIndex, slice.toIndex), hi = Math.max(slice.fromIndex, slice.toIndex);
  const span = line.vertices.slice(lo, hi + 1);
  return slice.direction === "forward" ? span : [...span].reverse();
}

export function resolveBorgarnesRingGeometry(from, to, option) {
  if (!isBorgarnesRingPair(from, to)) return { ok: false, reason: "unsupported_pair" };
  if (!isValidBorgarnesRingOption(option)) return { ok: false, reason: "invalid_option" };

  const ringOptions = resolveBorgarnesRingOptions(from, to);
  if (!ringOptions.offered.includes(option)) {
    const excludedReason = ringOptions.byOption[option]?.excludedReason;
    return { ok: false, reason: excludedReason ?? (ringOptions.results[option]?.reason ?? "geometry_unavailable") };
  }

  const result = ringOptions.results[option];
  const linesById = result.linesById;

  // Same P4(a) first-come-order IdButur aggregation as ringOptionsRoute.js.
  const idButurOrder = [];
  const seenIdButur = new Set();
  const lengthByIdButur = new Map();
  const nameIsByIdButur = new Map();
  for (const slice of result.slices) {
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
      idButur, nameIs, nameEn: nameIs,
      routeLengthM, routeLengthFraction: routeLengthM / result.lengthM,
      isEdgeSegment: routeLengthM < 100,
    };
  });
  const unmappedLengthM = result.slices.filter((s) => s.idbutur == null).reduce((sum, s) => sum + s.lengthM, 0);

  // P2 -- literal-XY coordinate-presence point scan (same chainage
  // technique as ringOptionsRoute.js's own resolveRingOptionGeometry).
  const allCoords = [];
  const cumulativeM = [0];
  result.slices.forEach((slice, i) => {
    const verts = expandSliceVertices(linesById, slice);
    for (let j = i === 0 ? 0 : 1; j < verts.length; j++) {
      allCoords.push(verts[j]);
      const prev = allCoords[allCoords.length - 2] ?? verts[j];
      const segLen = Math.hypot(verts[j].x - prev.x, verts[j].y - prev.y);
      cumulativeM.push(cumulativeM[cumulativeM.length - 1] + segLen);
    }
  });
  const onRoute = [];
  for (const p of BORGARNES_RING_POINTS) {
    const idx = allCoords.findIndex((c) => c.x === p.nativeX && c.y === p.nativeY);
    if (idx !== -1) onRoute.push({ id: p.id, idx });
  }
  onRoute.sort((a, b) => a.idx - b.idx);
  const pointIds = onRoute.map((o) => o.id);
  const pointChainageKm = {};
  for (const o of onRoute) pointChainageKm[o.id] = cumulativeM[o.idx + 1] / 1000;

  return {
    ok: true,
    geometryId: result.geometryId,
    datasetVersion: ringOptions.datasetVersion,
    policyVersion: result.policyVersion,
    lengthM: result.lengthM,
    idButurSections,
    idButurList: idButurOrder,
    unmappedLengthM,
    pointIds,
    pointChainageKm,
    selectedOption: option,
  };
}

export function borgarnesRingForecastPoints(pointIds) {
  return pointIds.map((id) => BORGARNES_RING_POINTS_BY_ID.get(id));
}
