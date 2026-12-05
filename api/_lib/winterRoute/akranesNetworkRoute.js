// api/_lib/winterRoute/akranesNetworkRoute.js
//
// Ticket #493 akranes-network (approved-prompt-v1.md). Connects Akranes
// (a raw point, approved approach = sourceId 3797's own last vertex) to
// all 12 current general network places -- the 5 ring places, Borgarnes,
// and the 6 Westfjords places -- 24 new directions.
//
// P2 -- Akranes has TWO real approach junctions onto the production
// network, not one: J1 (via sourceId 3795, matching tier-2 sourceId=42573
// vertex 4 -- the Hvalfjarðargöng tunnel-mouth roundabout) and J2 (via
// sourceId 3102 "Norðan Akrafjalls", matching tier-2 sourceId=3802
// vertex 3 / sourceId=3740 vertex 0, near Melasveit/Borgarnes). Both
// junctions are literal, already-retained tier-2 vertices -- never a
// drawn connector line. Each junction has TWO coordinate representations
// (tier-0, from the new Akranes region file; tier-2, from the production
// ring dataset) that are a genuine few-mm apart -- the tier-0 value is
// used only for composing the Akranes leg (over the Akranes region's own
// 3-line graph), the tier-2 value only for composing the ring/mixed leg
// (over the production tier-2/combined-Westfjords graphs). Mixing them
// up makes composeGeometryPath fail with endpoint_not_in_graph (caught
// during this round's own development, not a theoretical risk).
//
// P3 -- for EACH valid option (south|north for ring/Borgarnes
// destinations, via-baulan|via-hrutafjordur for Westfjords destinations),
// BOTH J1 and J2 are composed and the shorter total kept as THAT
// option's own result -- the approach choice is baked into the option,
// never a separate UI control (P3: "Aðkomur eru ekki sjálfstæðir
// UI-valkostir"). The existing <=100km rule is then applied across the
// two (already approach-resolved) option totals, exactly like every
// other ring/mixed pair.
//
// Reuses composeRingLegToPoint/composeSouthViaNCut/composeNorthViaNCut
// (ringNCutOption.js, already point-generic, zero changes needed) for
// the ring-side leg, and duplicates the small Baulan/Hrútafjörður
// junction-loading pattern from mixedRingWestfjordsRoute.js (that
// module's own junction helpers are module-private, and this repo's own
// established convention is a small literal duplicate over a new
// cross-module export -- see that module's own header comment) for the
// Westfjords-side leg.
import crypto from "node:crypto";
import { composeGeometryPath } from "./geometryComposition.js";
import { loadGeometryDataset } from "./geometryDataset.js";
import { loadAkranesRegionDataset } from "./akranesRegionDataset.js";
import { composeSouthViaNCut, composeNorthViaNCut, composeRingLegToPoint } from "./ringNCutOption.js";
import { loadWestfjordsRegionDataset } from "./westfjordsRegionDataset.js";
import { loadWestfjordsCombinedRegionDataset } from "./westfjordsCombinedRegionDataset.js";
import { loadWestfjordsRoad68HolmavikRegionDataset } from "./westfjordsRoad68HolmavikRegionDataset.js";
import { WESTFJORDS_PLACE_IDS, MIXED_FORECAST_POINTS, BAULAN_JUNCTION_VERSION, HRUTAFJORDUR_JUNCTION_VERSION } from "./mixedRingWestfjordsRoute.js";
import { RING_OPTION_POINTS, IDBUTUR_NAME_EN, IDBUTUR_NAME_IS_DISPLAY_OVERRIDE } from "./ringOptionsRoute.js";
import { borgarnesEndpointPoint, BORGARNES_FORECAST_POINTS, BORGARNES_KJALARNES_POINT, BORGARNES_HAFNARFJALL_POINT } from "./borgarnesEndpoint.js";

export const AKRANES_PLACE_ID = "akranes";
export const AKRANES_RING_PLACE_IDS = new Set(["reykjavik-raudavatn", "selfoss", "hella", "egilsstadir", "seydisfjordur", "borgarnes"]);

export function isAkranesNetworkPair(from, to) {
  const other = from === AKRANES_PLACE_ID ? to : to === AKRANES_PLACE_ID ? from : null;
  if (other == null) return false;
  return AKRANES_RING_PLACE_IDS.has(other) || WESTFJORDS_PLACE_IDS.has(other);
}

// "ring" = south|north destinations (the 5 ring places + Borgarnes, all
// reached via composeSouthViaNCut/composeNorthViaNCut once past J1/J2).
// "mixed" = via-baulan|via-hrutafjordur destinations (the 6 Westfjords
// places, reached via composeRingLegToPoint + the combined region graph,
// same as the existing ring<->Westfjords pairs).
export function akranesPairKind(from, to) {
  const other = from === AKRANES_PLACE_ID ? to : from;
  if (AKRANES_RING_PLACE_IDS.has(other)) return "ring";
  if (WESTFJORDS_PLACE_IDS.has(other)) return "mixed";
  return null;
}

export function isValidAkranesOption(from, to, option) {
  const kind = akranesPairKind(from, to);
  if (kind === "ring") return option === "south" || option === "north";
  if (kind === "mixed") return option === "via-baulan" || option === "via-hrutafjordur";
  return false;
}

export const AKRANES_OPTION_MAX_EXTRA_LENGTH_M = 100000;

// P2 -- literal rule-id strings (never a hash of the datasets; those
// already carry their own regionVersion/datasetVersion), same I4-style
// convention as BAULAN_JUNCTION_VERSION/HRUTAFJORDUR_JUNCTION_VERSION.
// M1 correction (result-review.md, Jonesy umferð 1/Ripley) -- J1 is
// `sourceId=42573` vertex **4** specifically, never its "last" vertex:
// that line is a CLOSED roundabout loop (6 vertices, v5 === v0), so
// "last" silently resolved to v5/v0 -- a real, different point 32.2 m
// away from the real J1 (v4). Bumped to v2 because this changes the
// real production composition for the 6 J1-winning directions (not a
// cosmetic rename).
export const AKRANES_J1_VERSION = "akranes-j1:tier0[sourceId=3795,vertex0]~tier2[sourceId=42573,vertex4]:v2";
export const AKRANES_J2_VERSION = "akranes-j2:tier0[sourceId=3102,lastVertex]~tier2[sourceId=3802,vertex3]~tier2[sourceId=3740,vertex0]:v1";

// `which` is "first" (vertex 0), "last" (vertex .at(-1)), or a literal
// numeric vertex index -- needed because a closed-loop line (like
// 42573's own roundabout) has "first" === "last", neither of which is
// necessarily the real junction vertex.
function tier2Vertex(tier2, sourceId, which) {
  const line = tier2.lines.find((l) => l.sourceId === sourceId);
  const v = which === "first" ? line.vertices[0] : which === "last" ? line.vertices.at(-1) : line.vertices[which];
  return { x: v.x, y: v.y };
}

function loadDatasets() {
  const tier2 = loadGeometryDataset();
  const akranes = loadAkranesRegionDataset();
  const budardalurOnly = loadWestfjordsRegionDataset();
  const road68 = loadWestfjordsRoad68HolmavikRegionDataset();
  const combined = loadWestfjordsCombinedRegionDataset();
  const combinedLines = [...combined.lines, ...combined.connectors];
  return {
    tier2,
    akranes,
    combined,
    combinedLines,
    // M1 -- literal vertex index 4 (never "last"; see AKRANES_J1_VERSION's
    // own comment above for why).
    j1Tier2: tier2Vertex(tier2, 42573, 4),
    j2Tier2: tier2Vertex(tier2, 3802, "last"),
    baulanTier2: tier2Vertex(tier2, 2753, "last"),
    baulanTier0: { x: budardalurOnly.junction.x, y: budardalurOnly.junction.y },
    hrutafjordurTier2: tier2Vertex(tier2, 1481, "last"),
    hrutafjordurTier0: { x: road68.junction.endpoint.x, y: road68.junction.endpoint.y },
  };
}

const JUNCTIONS = [
  { name: "J1", version: AKRANES_J1_VERSION, tier0: (ds) => ds.akranes.j1Point, tier2: (ds) => ds.j1Tier2 },
  { name: "J2", version: AKRANES_J2_VERSION, tier0: (ds) => ds.akranes.j2Point, tier2: (ds) => ds.j2Tier2 },
];

// Composes ONE option ("south"/"north"), picking whichever junction (J1
// or J2) gives the shorter whole path. `forward` = Akranes is the
// requested "from". Returns {ok:false} or the full combined result.
function composeAkranesRingOption(forward, destPlaceOrPoint, option, ds) {
  const ringFn = option === "south" ? composeSouthViaNCut : composeNorthViaNCut;
  const akranesLinesById = new Map(ds.akranes.lines.map((l) => [l.sourceId, l]));
  let best = null;
  for (const j of JUNCTIONS) {
    // akranesLeg is undirected (plain composeGeometryPath over the
    // 3-line Akranes graph) -- same length either direction, but the
    // SLICE direction must still reflect the requested travel order.
    // Plain composeGeometryPath never attaches linesById itself (unlike
    // composeSouthViaNCut/composeNorthViaNCut below) -- attached here
    // explicitly so every leg's own linesById is self-contained.
    const akranesResultRaw = forward
      ? composeGeometryPath({ crs: ds.akranes.crs, tier: ds.akranes.tier, lines: ds.akranes.lines, from: ds.akranes.akranesPoint, to: j.tier0(ds) })
      : composeGeometryPath({ crs: ds.akranes.crs, tier: ds.akranes.tier, lines: ds.akranes.lines, from: j.tier0(ds), to: ds.akranes.akranesPoint });
    if (akranesResultRaw.status !== "geometry_only") continue;
    const akranesResult = { ...akranesResultRaw, linesById: akranesLinesById };
    const ringResult = forward ? ringFn(j.tier2(ds), destPlaceOrPoint, ds.tier2) : ringFn(destPlaceOrPoint, j.tier2(ds), ds.tier2);
    if (ringResult.status !== "geometry_only") continue;
    const total = akranesResult.lengthM + ringResult.lengthM;
    if (!best || total < best.total) best = { total, akranesResult, ringResult, junction: j };
  }
  if (!best) return { ok: false };
  const legs = forward
    ? [{ tier: 0, result: best.akranesResult }, { tier: 2, result: best.ringResult }]
    : [{ tier: 2, result: best.ringResult }, { tier: 0, result: best.akranesResult }];
  return { ok: true, total: best.total, junction: best.junction, legs };
}

// Composes ONE option ("via-baulan"/"via-hrutafjordur") for a Westfjords
// destination, picking whichever junction (J1 or J2) gives the shorter
// whole path. Three legs: Akranes region -> ring-to-Westfjords-junction
// -> Westfjords region (same ring-leg/Westfjords-leg technique
// mixedRingWestfjordsRoute.js's own composeMixedOption already uses,
// duplicated here with an Akranes leg prepended/appended).
function composeAkranesMixedOption(forward, wfPlace, option, ds) {
  const ringJunctionTier2 = option === "via-baulan" ? ds.baulanTier2 : ds.hrutafjordurTier2;
  const wfJunctionTier0 = option === "via-baulan" ? ds.baulanTier0 : ds.hrutafjordurTier0;
  const junctionVersionWf = option === "via-baulan" ? BAULAN_JUNCTION_VERSION : HRUTAFJORDUR_JUNCTION_VERSION;
  const wfEndpoint = ds.combined.endpoints[wfPlace];
  const akranesLinesById = new Map(ds.akranes.lines.map((l) => [l.sourceId, l]));
  const wfLinesById = new Map(ds.combinedLines.map((l) => [l.sourceId, l]));

  let best = null;
  for (const j of JUNCTIONS) {
    const akranesResultRaw = forward
      ? composeGeometryPath({ crs: ds.akranes.crs, tier: ds.akranes.tier, lines: ds.akranes.lines, from: ds.akranes.akranesPoint, to: j.tier0(ds) })
      : composeGeometryPath({ crs: ds.akranes.crs, tier: ds.akranes.tier, lines: ds.akranes.lines, from: j.tier0(ds), to: ds.akranes.akranesPoint });
    if (akranesResultRaw.status !== "geometry_only") continue;
    const akranesResult = { ...akranesResultRaw, linesById: akranesLinesById };

    const ringLegResult = forward
      ? composeRingLegToPoint(j.tier2(ds), ringJunctionTier2, ds.tier2)
      : composeRingLegToPoint(ringJunctionTier2, j.tier2(ds), ds.tier2);
    if (ringLegResult.status !== "geometry_only") continue;

    const wfFrom = forward ? wfJunctionTier0 : { x: wfEndpoint.x, y: wfEndpoint.y };
    const wfTo = forward ? { x: wfEndpoint.x, y: wfEndpoint.y } : wfJunctionTier0;
    const wfResultRaw = composeGeometryPath({
      crs: ds.combined.crs, tier: ds.combined.tier, lines: ds.combinedLines,
      from: { placeId: forward ? null : wfPlace, x: wfFrom.x, y: wfFrom.y },
      to: { placeId: forward ? wfPlace : null, x: wfTo.x, y: wfTo.y },
    });
    if (wfResultRaw.status !== "geometry_only") continue;
    const wfResult = { ...wfResultRaw, linesById: wfLinesById };

    const total = akranesResult.lengthM + ringLegResult.lengthM + wfResult.lengthM;
    if (!best || total < best.total) best = { total, akranesResult, ringLegResult, wfResult, junction: j };
  }
  if (!best) return { ok: false };
  const legs = forward
    ? [{ tier: 0, result: best.akranesResult }, { tier: 2, result: best.ringLegResult }, { tier: 0, result: best.wfResult }]
    : [{ tier: 0, result: best.wfResult }, { tier: 2, result: best.ringLegResult }, { tier: 0, result: best.akranesResult }];
  return { ok: true, total: best.total, junction: best.junction, junctionVersionWf, legs };
}

function isValidNonNegativeLength(value) {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

// Same shared <=100km rule shape as decideRingOptionOffer/decideMixedOption.
export function decideAkranesOption(lengths, keyA, keyB) {
  const aValid = isValidNonNegativeLength(lengths[keyA]);
  const bValid = isValidNonNegativeLength(lengths[keyB]);
  if (aValid && bValid) {
    const aShorter = lengths[keyA] <= lengths[keyB];
    const shorterKey = aShorter ? keyA : keyB;
    const longerKey = aShorter ? keyB : keyA;
    const extraM = Math.abs(lengths[keyA] - lengths[keyB]);
    if (extraM <= AKRANES_OPTION_MAX_EXTRA_LENGTH_M) return { offered: [keyA, keyB], default: shorterKey, excludedOption: null };
    return { offered: [shorterKey], default: shorterKey, excludedOption: longerKey };
  }
  if (aValid || bValid) {
    const only = aValid ? keyA : keyB;
    return { offered: [only], default: only, excludedOption: null };
  }
  return { offered: [], default: null, excludedOption: null };
}

export function resolveAkranesNetworkOptions(from, to) {
  const kind = akranesPairKind(from, to);
  if (!kind) return { ok: false, reason: "unsupported_pair" };
  const ds = loadDatasets();
  const forward = from === AKRANES_PLACE_ID;
  const otherId = forward ? to : from;

  if (kind === "ring") {
    const destPlaceOrPoint = otherId === "borgarnes" ? borgarnesEndpointPoint(ds.tier2) : otherId;
    const south = composeAkranesRingOption(forward, destPlaceOrPoint, "south", ds);
    const north = composeAkranesRingOption(forward, destPlaceOrPoint, "north", ds);
    const lengths = { south: south.ok ? south.total : null, north: north.ok ? north.total : null };
    const decision = decideAkranesOption(lengths, "south", "north");
    const byOption = { south: { status: south.ok ? "geometry_only" : "unsupported", lengthM: lengths.south }, north: { status: north.ok ? "geometry_only" : "unsupported", lengthM: lengths.north } };
    if (decision.excludedOption) byOption[decision.excludedOption].excludedReason = "option_outside_distance_limit";
    return { ok: true, kind, offered: decision.offered, default: decision.default, byOption, results: { south, north }, datasetVersion: ds.tier2.datasetVersion, akranesRegionVersion: ds.akranes.regionVersion };
  }

  // kind === "mixed"
  const baulan = composeAkranesMixedOption(forward, otherId, "via-baulan", ds);
  const hrutafjordur = composeAkranesMixedOption(forward, otherId, "via-hrutafjordur", ds);
  const lengths = { "via-baulan": baulan.ok ? baulan.total : null, "via-hrutafjordur": hrutafjordur.ok ? hrutafjordur.total : null };
  const decision = decideAkranesOption(lengths, "via-baulan", "via-hrutafjordur");
  const byOption = {
    "via-baulan": { status: baulan.ok ? "geometry_only" : "unsupported", lengthM: lengths["via-baulan"] },
    "via-hrutafjordur": { status: hrutafjordur.ok ? "geometry_only" : "unsupported", lengthM: lengths["via-hrutafjordur"] },
  };
  if (decision.excludedOption) byOption[decision.excludedOption].excludedReason = "option_outside_distance_limit";
  return {
    ok: true, kind, offered: decision.offered, default: decision.default, byOption,
    results: { "via-baulan": baulan, "via-hrutafjordur": hrutafjordur },
    datasetVersion: ds.tier2.datasetVersion, akranesRegionVersion: ds.akranes.regionVersion, regionVersion: ds.combined.regionVersion,
  };
}

export function akranesNetworkCacheKey(from, to, option, geometryId) {
  // Same "no reverse-sharing" convention as ringOptionCacheKey/
  // borgarnesRingCacheKey -- each direction is its own bucket.
  return `winter-route-data:akranes-network:${from}|${to}|${option}|${geometryId}`;
}

function expandSliceVertices(linesById, slice) {
  const line = linesById.get(slice.sourceId);
  const lo = Math.min(slice.fromIndex, slice.toIndex), hi = Math.max(slice.fromIndex, slice.toIndex);
  const span = line.vertices.slice(lo, hi + 1);
  return slice.direction === "forward" ? span : [...span].reverse();
}

// P2 -- Akranes-pair point pool: RING_OPTION_POINTS (frozen, unmodified)
// + Borgarnes's own 3 registry entries (O1 -- Kjalarnes/Hafnarfjall
// reused, Borgarnes's own endpoint included too since Akranes<->Borgarnes
// is one of the 24 new pairs) + Akranes's own new endpoint. A SEPARATE
// pool from MIXED_FORECAST_POINTS for the "mixed" (Westfjords) kind --
// combined with that existing pool LOCALLY here, never mutating it or
// adding Kjalarnes/Hafnarfjall to the shared constant (per the approved
// prompt's own explicit instruction).
const AKRANES_ROUTE_POINT = {
  id: "akranes-route", labelIs: "Akranes", labelEn: "Akranes",
  lat: 64.32768822, lon: -22.05256417,
  sourceId: 3797, vertexIndex: 4, nativeX: 352444.24737921054, nativeY: 428613.5138886655, nativeZ: 0,
};

const AKRANES_RING_POINTS_BY_ID = new Map();
for (const p of [...RING_OPTION_POINTS, ...BORGARNES_FORECAST_POINTS, AKRANES_ROUTE_POINT]) {
  if (!AKRANES_RING_POINTS_BY_ID.has(p.id)) AKRANES_RING_POINTS_BY_ID.set(p.id, p);
}
export const AKRANES_RING_POINTS = [...AKRANES_RING_POINTS_BY_ID.values()];

const AKRANES_MIXED_POINTS_BY_ID = new Map();
for (const p of [...MIXED_FORECAST_POINTS, BORGARNES_KJALARNES_POINT, BORGARNES_HAFNARFJALL_POINT, AKRANES_ROUTE_POINT]) {
  if (!AKRANES_MIXED_POINTS_BY_ID.has(p.id)) AKRANES_MIXED_POINTS_BY_ID.set(p.id, p);
}
export const AKRANES_MIXED_POINTS = [...AKRANES_MIXED_POINTS_BY_ID.values()];

// F2/road68 ghost-point guards (mixedRingWestfjordsRoute.js's own
// THROSKULDAR_IDS/ROAD68_POINT_IDS, module-private there) -- literal
// duplicate, same convention that file's own header comment documents.
// Both points inherited via MIXED_FORECAST_POINTS above share their own
// native XY with a vertex on an unrelated line (confirmed during this
// round's own development: akranes->isafjordur via-baulan wrongly
// matched throskuldar-south-route by coordinate alone, with the real
// IdButur 907000037 absent from that route's own idButurList -- the
// exact ghost-point failure mode F2 exists to prevent). A point counts
// as on-route here only when BOTH the literal XY is present AND the
// route's own real IdButur list contains the matching guarded section.
const THROSKULDAR_IDS = new Set(["throskuldar-south-route", "throskuldar-pass-route"]);
const THROSKULDAR_IDBUTUR = 907000037;
const ROAD68_POINT_IDS = new Set(["road68-route-point"]);
const ROAD68_POINT_IDBUTUR = 907010037;

function buildCombinedSlicesAndCoords(legs) {
  const allSlices = [];
  const coordinates = [];
  legs.forEach((leg, i) => {
    allSlices.push(...leg.result.slices);
    leg.result.slices.forEach((slice, j) => {
      const verts = expandSliceVertices(leg.result.linesById, slice);
      const startAt = i === 0 && j === 0 ? 0 : 1;
      for (let k = startAt; k < verts.length; k++) coordinates.push({ x: verts[k].x, y: verts[k].y, z: verts[k].z ?? null });
    });
  });
  return { allSlices, coordinates };
}

export function resolveAkranesNetworkGeometry(from, to, option) {
  if (!isAkranesNetworkPair(from, to)) return { ok: false, reason: "unsupported_pair" };
  if (!isValidAkranesOption(from, to, option)) return { ok: false, reason: "invalid_option" };

  const opts = resolveAkranesNetworkOptions(from, to);
  if (!opts.offered.includes(option)) {
    const excludedReason = opts.byOption[option]?.excludedReason;
    return { ok: false, reason: excludedReason ?? "geometry_unavailable" };
  }

  const chosen = opts.results[option];
  const { allSlices, coordinates } = buildCombinedSlicesAndCoords(chosen.legs);

  let combinedLinesById = new Map();
  for (const leg of chosen.legs) combinedLinesById = new Map([...combinedLinesById, ...leg.result.linesById]);

  const idButurOrder = [];
  const seenIdButur = new Set();
  const lengthByIdButur = new Map();
  const nameIsByIdButur = new Map();
  for (const slice of allSlices) {
    if (slice.idbutur == null) continue;
    if (!seenIdButur.has(slice.idbutur)) { seenIdButur.add(slice.idbutur); idButurOrder.push(slice.idbutur); }
    lengthByIdButur.set(slice.idbutur, (lengthByIdButur.get(slice.idbutur) ?? 0) + slice.lengthM);
    if (!nameIsByIdButur.has(slice.idbutur)) nameIsByIdButur.set(slice.idbutur, combinedLinesById.get(slice.sourceId)?.name ?? null);
  }
  const idButurSections = idButurOrder.map((idButur) => {
    const routeLengthM = lengthByIdButur.get(idButur);
    const rawNameIs = nameIsByIdButur.get(idButur);
    return {
      idButur,
      nameIs: IDBUTUR_NAME_IS_DISPLAY_OVERRIDE[rawNameIs] ?? rawNameIs,
      nameEn: IDBUTUR_NAME_EN[rawNameIs] ?? rawNameIs,
      routeLengthM, routeLengthFraction: routeLengthM / chosen.total,
      isEdgeSegment: routeLengthM < 100,
    };
  });
  const unmappedLengthM = allSlices.filter((s) => s.idbutur == null).reduce((sum, s) => sum + s.lengthM, 0);

  const pointPool = opts.kind === "ring" ? AKRANES_RING_POINTS : AKRANES_MIXED_POINTS;
  const hasThroskuldarSection = idButurOrder.includes(THROSKULDAR_IDBUTUR);
  const hasRoad68Section = idButurOrder.includes(ROAD68_POINT_IDBUTUR);
  const cumulativeM = [0];
  coordinates.forEach((v, i) => {
    if (i === 0) return;
    const prev = coordinates[i - 1];
    cumulativeM.push(cumulativeM[cumulativeM.length - 1] + Math.hypot(v.x - prev.x, v.y - prev.y));
  });
  const onRoute = [];
  for (const p of pointPool) {
    if (opts.kind === "mixed") {
      if (THROSKULDAR_IDS.has(p.id) && !hasThroskuldarSection) continue;
      if (ROAD68_POINT_IDS.has(p.id) && !hasRoad68Section) continue;
    }
    const idx = coordinates.findIndex((c) => c.x === p.nativeX && c.y === p.nativeY);
    if (idx !== -1) onRoute.push({ id: p.id, idx });
  }
  onRoute.sort((a, b) => a.idx - b.idx);
  const pointIds = onRoute.map((o) => o.id);
  const pointChainageKm = {};
  for (const o of onRoute) pointChainageKm[o.id] = cumulativeM[o.idx] / 1000;

  const geometryId = crypto.createHash("sha256").update(JSON.stringify({
    v: 1, from, to, option, junction: chosen.junction.name,
    legs: chosen.legs.map((l) => l.result.geometryId),
  })).digest("hex").slice(0, 32);

  const junctionVersion = opts.kind === "mixed" ? `${chosen.junction.version}|${chosen.junctionVersionWf}` : chosen.junction.version;

  return {
    ok: true,
    kind: opts.kind,
    geometryId,
    datasetVersion: opts.datasetVersion,
    akranesRegionVersion: opts.akranesRegionVersion,
    regionVersion: opts.kind === "mixed" ? opts.regionVersion : undefined,
    policyVersion: chosen.legs.find((l) => l.tier === 2)?.result.policyVersion,
    junctionVersion,
    lengthM: chosen.total,
    idButurSections,
    idButurList: idButurOrder,
    unmappedLengthM,
    pointIds,
    pointChainageKm,
    selectedOption: option,
    components: chosen.legs.map((leg, i) => ({ order: i, tier: leg.tier, crs: "EPSG:3057", lengthM: leg.result.lengthM, geometryId: leg.result.geometryId })),
    coordinates,
    allSlices,
    combinedLinesById,
    // M1 correction, A2 -- diagnostic only (not part of the public API
    // contract elsewhere): how many of `allSlices` belong to each leg,
    // in order, so a continuity test can locate the exact Akranes
    // tier0<->tier2 junction boundary within `allSlices` and check its
    // real fromXY/toXY, never trusting `junctionVersion` text alone.
    legSliceCounts: chosen.legs.map((leg) => leg.result.slices.length),
  };
}

export function akranesNetworkForecastPoints(pointIds, kind) {
  const pool = kind === "mixed" ? AKRANES_MIXED_POINTS_BY_ID : AKRANES_RING_POINTS_BY_ID;
  return pointIds.map((id) => pool.get(id));
}

// #493: reuse the existing directed Akranes approach selection for a real
// retained Ring Road junction, without changing any existing place pair.
export function composeAkranesApproachToPoint(point, forward, option) {
  const ds = loadDatasets();
  return { ...composeAkranesRingOption(forward, point, option, ds),
    akranesRegionVersion: ds.akranes.regionVersion };
}

// #493 Súðavík: same J1/J2 selection, with a retained WF endpoint in a
// local copy. Existing place allowlists and region identity stay intact.
export function composeAkranesMixedRetainedEndpoint(endpoint, forward, option, additionalRegion = null) {
  if (option !== "via-baulan" && option !== "via-hrutafjordur") return { ok: false };
  const ds = loadDatasets();
  if (additionalRegion) ds.combinedLines = [...ds.combinedLines, ...additionalRegion.lines];
  ds.combined = { ...ds.combined, endpoints: { ...ds.combined.endpoints, [endpoint.placeId]: endpoint } };
  return composeAkranesMixedOption(forward, endpoint.placeId, option, ds);
}
