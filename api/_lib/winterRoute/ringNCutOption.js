// api/_lib/winterRoute/ringNCutOption.js
//
// Ticket #493 ring-option-limit v3 (approved-prompt-v3.md, "Endanleg
// samræming Ripley" #1 + "Heimilað framhald" #1-3; T1/T2/T3/T4). Generalizes
// the two-ring-direction composition beyond the original four Rauðavatn<->
// Selfoss/Hella pilot pairs, to the newly-activated directions among the
// five supported ring endpoints (Rauðavatn/Selfoss/Hella/Egilsstaðir/
// Seyðisfjörður). The ORIGINAL composeSouthOption/composeNorthOption
// (ringOptionGeometry.js) and their E1-pivot construction are UNCHANGED and
// still used, byte-for-byte, for the original four pairs -- this module is
// purely additive, never a replacement for them (T4/Ripley #5: "ekki breyta
// buildNorthDirectedInput-úttaki").
//
// Why a new construction was needed: the E1-pivot (fixed two legs through
// the Egilsstaðir endpoint) degenerates to `no_directed_path` whenever
// Egilsstaðir itself is one of from/to (round-2 finding, docs/ai/tasks/
// ticket-493/ring-option-limit/cc-report.md "Umferð 2"), and silently
// collapses to the SAME route as south for most Seyðisfjörður directions.
// T1/S2's own proposed fix -- cut the ring at a FIXED line N elsewhere on
// the ring, not at a place endpoint -- resolves both: N (Holtavörðuheiði,
// sourceIds 3406+3407, one continuous physical pass, veghluti=1 "both"
// under the existing MVP policy, no new driving authorization) is never one
// of the five endpoints, so it never degenerates; and because it sits on a
// different arc, "via N" is a genuinely different physical route for every
// pair tested except the ones that structurally only ever had one route
// anyway (Egilsstaðir<->Seyðisfjörður, which stays generic/excluded here).
//
// Verified (docs/ai/tasks/ticket-493/ring-option-limit/evidence/general-ring/
// n-line-probe.mjs + -result.json, SHA recorded there): using
// buildNorthDirectedInput (the EXISTING north policy input, including its
// own -2/-3 Hádegismóar connectors -- NOT the bare south-only
// buildMvpDirectedInput, which lacks a real one-way gap patch those two
// connectors close) as the base graph, excluding N for "south" and forcing
// passage through N for "north", reproduces Jonesy's own T1 table to the
// metre on all 20 ordered pairs, including the exact 615371/665664,
// 620679/660470, 584989/696116 etc. figures already reviewed and approved.
//
// `south` = shortest path on the graph with N's two lines (and their
// policy rules) REMOVED -- a south result can never touch N.
// `north` = from -(N-free)-> one real end of N, then N's own two lines
// traversed in the one physical direction that connects them, then the
// other real end of N -(N-free)-> to. Both approach legs reuse the SAME
// N-free graph as south (T4: "báðir viðbótarleggir án K/N"), so north's own
// approach legs can never sneak back through N either. Which end of N is
// the entry vs exit end is NOT hardcoded (T1/"Heimilað framhald" #1: "ekki
// harðkóða tilbúna átt") -- both crossing orientations are composed and
// whichever one succeeds (never both do, for every pair actually reachable
// in this dataset) is used; if both somehow succeeded the shorter is kept.

import crypto from "node:crypto";
import { buildMvpDirectedInput } from "./raudavatnSelfossMvpPolicy.js";
import { buildNorthDirectedInput } from "./raudavatnSelfossNorthOption.js";
import { composeGeometryPath } from "./geometryComposition.js";

// Holtavörðuheiði: the chosen N -- a single named mountain-pass crossing on
// the ring, structurally unrelated to any of the five place endpoints (T1).
// 3406's last vertex === 3407's first vertex (one continuous pass); both
// have veghluti=1 ("both" direction under the existing MVP rule table).
export const N_CUT_SOURCE_IDS = [3406, 3407];
export const N_CUT_BASIS = "HOLTAVORDUHEIDI_N_CUT_V1";

function lineLength(line) {
  let sum = 0;
  for (let i = 0; i < line.vertices.length - 1; i++) {
    const a = line.vertices[i];
    const b = line.vertices[i + 1];
    sum += Math.hypot(a.x - b.x, a.y - b.y);
  }
  return sum;
}

// Builds the shared N-free lines/policy once per dataset -- never per call
// (the base graph and rule table never depend on from/to). `rules` here is
// the existing north-option rule table (MVP south rules + -2/-3 connectors)
// minus the two N ruleIds; `lines` is the same minus the two N lines.
function buildNCutBase(dataset) {
  const full = buildNorthDirectedInput({ lines: dataset.lines, tier: dataset.tier });
  const n3406 = full.lines.find((l) => l.sourceId === N_CUT_SOURCE_IDS[0]);
  const n3407 = full.lines.find((l) => l.sourceId === N_CUT_SOURCE_IDS[1]);
  const nA = { x: n3406.vertices[0].x, y: n3406.vertices[0].y };
  const nB = { x: n3407.vertices.at(-1).x, y: n3407.vertices.at(-1).y };
  const freeLines = full.lines.filter((l) => !N_CUT_SOURCE_IDS.includes(l.sourceId));
  const freeRules = full.policy.rules.filter((r) => !N_CUT_SOURCE_IDS.includes(r.sourceId));
  const canonical = JSON.stringify({ basis: N_CUT_BASIS, nSourceIds: N_CUT_SOURCE_IDS, freeRules });
  const policyVersionSouth = `ring-n-cut-south-v1-${crypto.createHash("sha256").update(canonical).digest("hex").slice(0, 16)}`;
  const policyVersionNorth = `ring-n-cut-north-v1-${crypto.createHash("sha256").update(canonical).digest("hex").slice(0, 16)}`;
  return { freeLines, freeRules, nA, nB, n3406, n3407, policyVersionSouth, policyVersionNorth };
}

function composeFree(dataset, base, fromPoint, toPoint, policyVersion) {
  return composeGeometryPath({
    crs: dataset.crs,
    tier: dataset.tier,
    mode: "directed",
    policy: { policyVersion, rules: base.freeRules },
    lines: base.freeLines,
    from: fromPoint,
    to: toPoint,
  });
}

export function composeSouthViaNCut(from, to, dataset) {
  const base = buildNCutBase(dataset);
  const result = composeFree(dataset, base, resolveRingPoint(dataset, from), resolveRingPoint(dataset, to), base.policyVersionSouth);
  if (result.status !== "geometry_only") {
    return { status: "unsupported", reason: result.reason ?? "no_directed_path", policyVersion: base.policyVersionSouth };
  }
  return { ...result, policyVersion: base.policyVersionSouth, linesById: new Map(base.freeLines.map((l) => [l.sourceId, l])) };
}

function composeOneOrientation(dataset, base, fromPoint, toPoint, enter, exit, enterLine, exitLine) {
  const legA = composeFree(dataset, base, fromPoint, { placeId: "__n_enter__", x: enter.x, y: enter.y }, base.policyVersionNorth);
  if (legA.status !== "geometry_only") return { status: "unsupported", reason: `legA:${legA.reason ?? legA.status}` };
  const legB = composeFree(dataset, base, { placeId: "__n_exit__", x: exit.x, y: exit.y }, toPoint, base.policyVersionNorth);
  if (legB.status !== "geometry_only") return { status: "unsupported", reason: `legB:${legB.reason ?? legB.status}` };
  const direction = enter === base.nA ? "forward" : "reverse";
  const nSlices = [
    { sourceId: enterLine.sourceId, idbutur: enterLine.idbutur ?? null, fromIndex: direction === "forward" ? 0 : enterLine.vertices.length - 1, toIndex: direction === "forward" ? enterLine.vertices.length - 1 : 0, direction, lengthM: lineLength(enterLine) },
    { sourceId: exitLine.sourceId, idbutur: exitLine.idbutur ?? null, fromIndex: direction === "forward" ? 0 : exitLine.vertices.length - 1, toIndex: direction === "forward" ? exitLine.vertices.length - 1 : 0, direction, lengthM: lineLength(exitLine) },
  ];
  const slices = [...legA.slices, ...nSlices, ...legB.slices];
  const lengthM = legA.lengthM + nSlices[0].lengthM + nSlices[1].lengthM + legB.lengthM;
  const geometryId = crypto.createHash("sha256").update(`${legA.geometryId}|N|${legB.geometryId}`).digest("hex").slice(0, 32);
  return { status: "geometry_only", geometryId, lengthM, slices, policyVersion: base.policyVersionNorth };
}

export function composeNorthViaNCut(from, to, dataset) {
  const base = buildNCutBase(dataset);
  const fromPoint = resolveRingPoint(dataset, from);
  const toPoint = resolveRingPoint(dataset, to);
  const viaAtoB = composeOneOrientation(dataset, base, fromPoint, toPoint, base.nA, base.nB, base.n3406, base.n3407);
  const viaBtoA = composeOneOrientation(dataset, base, fromPoint, toPoint, base.nB, base.nA, base.n3407, base.n3406);
  const validA = viaAtoB.status === "geometry_only" ? viaAtoB : null;
  const validB = viaBtoA.status === "geometry_only" ? viaBtoA : null;
  const linesById = new Map([...base.freeLines, base.n3406, base.n3407].map((l) => [l.sourceId, l]));
  if (!validA && !validB) {
    return { status: "unsupported", reason: `A_to_B:${viaAtoB.reason} | B_to_A:${viaBtoA.reason}`, policyVersion: base.policyVersionNorth, linesById };
  }
  const chosen = !validB ? validA : !validA ? validB : (validA.lengthM <= validB.lengthM ? validA : validB);
  return { ...chosen, linesById };
}

// Ticket #493 network-connection (approved-prompt-v1.md, "Heimil lítil
// viðbót í ringNCutOption.js: hrá-punkts hjálparfall/yfirhleðsla fyrir
// {x,y}") -- a raw-point overload, needed because composeSouthOption/
// composeNorthOption/composeSouthViaNCut/composeNorthViaNCut above used
// to only ever read dataset.endpoints[placeId], but the ring<->Westfjords
// junctions (Baulan/Hrútafjörður) are ordinary mid-line ring vertices,
// never one of the five named place endpoints. `placeOrPoint` accepts
// either a known place id string (looked up in dataset.endpoints, same
// as every other function here) or a raw { x, y, placeId? } object (the
// junction's own literal vertex) -- never a new dataset.endpoints entry,
// never mutating dataset.endpoints itself.
//
// Ticket #493 borgarnes-network -- composeSouthViaNCut/composeNorthViaNCut
// above were generalized (from the prior `endpointPoint(dataset, placeId)`
// -- place-id-only -- helper, now removed) to call this same function, so
// Borgarnes (also a raw point, never a dataset.endpoints entry) can use
// the real N-cut south/north composition instead of the plain
// composeRingLegToPoint below. For every existing string place-id input
// this is behavior-preserving: `resolveRingPoint` returns the exact same
// `{placeId, x, y}` shape `endpointPoint` did (regression-tested in
// borgarnesRingRoute.test.js against all 18 pre-existing directions).
//
// composeRingLegToPoint below deliberately does NOT reuse the N-cut
// subtraction (composeSouthViaNCut/composeNorthViaNCut) -- that technique
// exists to avoid/force travel through N when composing BETWEEN two ring
// PLACES (or, as of this ticket, a ring place and Borgarnes). Reaching a
// raw JUNCTION point (Baulan/Hrútafjörður, used only to reach the
// Westfjords region) needs no such forcing: south-policy and north-policy
// (buildMvpDirectedInput/buildNorthDirectedInput, the same two policies
// composeSouthOption/composeNorthOption already use) are each tried
// directly, and whichever succeeds -- or is shorter, if both do -- is
// used. Each direction (place->junction, junction->place) is composed
// independently, never a mechanical reverse (see this module's own
// network-connection header note): the two policies' own one-way
// synthetic connectors (south's -1 near Rauðavatn, north's -2/-3 near
// Hádegismóar) make forward and reverse genuinely asymmetric for most
// ring places -- confirmed in the offline survey referenced in
// docs/ai/tasks/ticket-493/network-connection/cc-report.md.
function resolveRingPoint(dataset, placeOrPoint) {
  if (typeof placeOrPoint === "string") {
    const e = dataset.endpoints[placeOrPoint];
    return { placeId: placeOrPoint, x: e.x, y: e.y };
  }
  return { placeId: placeOrPoint.placeId ?? null, x: placeOrPoint.x, y: placeOrPoint.y };
}

export function composeRingLegToPoint(fromPlaceOrPoint, toPlaceOrPoint, dataset) {
  const fromPoint = resolveRingPoint(dataset, fromPlaceOrPoint);
  const toPoint = resolveRingPoint(dataset, toPlaceOrPoint);
  const south = buildMvpDirectedInput({ lines: dataset.lines, tier: dataset.tier });
  const north = buildNorthDirectedInput({ lines: dataset.lines, tier: dataset.tier });
  const southResult = composeGeometryPath({ crs: dataset.crs, tier: dataset.tier, mode: "directed", policy: south.policy, lines: south.lines, from: fromPoint, to: toPoint });
  const northResult = composeGeometryPath({ crs: dataset.crs, tier: dataset.tier, mode: "directed", policy: north.policy, lines: north.lines, from: fromPoint, to: toPoint });
  const southOk = southResult.status === "geometry_only";
  const northOk = northResult.status === "geometry_only";
  const linesById = new Map([...south.lines, ...north.lines].map((l) => [l.sourceId, l]));
  if (!southOk && !northOk) {
    return { status: "unsupported", reason: `south:${southResult.reason ?? southResult.status} | north:${northResult.reason ?? northResult.status}`, linesById };
  }
  if (southOk && (!northOk || southResult.lengthM <= northResult.lengthM)) {
    return { ...southResult, policyVersion: south.policy.policyVersion, policyUsed: "south", linesById };
  }
  return { ...northResult, policyVersion: north.policy.policyVersion, policyUsed: "north", linesById };
}
