// Ticket #493 ring-option-limit, approved-prompt-v3.md, Endanleg samræming
// Ripley #1 / Heimilað framhald bullet 1-3. ONE saved offline survey, real
// repo functions, no network, no mutation of runtime code. Run from repo
// root: node docs/ai/tasks/ticket-493/ring-option-limit/evidence/general-ring/n-line-probe.mjs
//
// N-line chosen: Holtavörðuheiði, sourceIds 3406+3407 (3406's last vertex ==
// 3407's first vertex -- one continuous physical pass, veghluti=1 on both
// so the existing MVP policy already grants "both" direction -- no new
// driving authorization). nA = 3406's own first vertex (south/west end),
// nB = 3407's own last vertex (north/east end), both literal retained
// coordinates, not snapped/estimated.
//
// south = shortest path on the graph with N's two lines (and their policy
// rules) REMOVED entirely -- so a "south" result can never touch N.
// north = from -(N-free)-> nA, then N's own two lines traversed nA->nB
// (their own real vertices, not Dijkstra), then nB -(N-free)-> to. Both
// approach legs reuse the SAME N-free graph as south, so north's own
// approach legs can never sneak back through N either (no double-crossing).

import { loadGeometryDataset } from "../../../../../../../api/_lib/winterRoute/geometryDataset.js";
import { MVP_ASSUMPTION_BASIS } from "../../../../../../../api/_lib/winterRoute/raudavatnSelfossMvpPolicy.js";
import { buildNorthDirectedInput } from "../../../../../../../api/_lib/winterRoute/raudavatnSelfossNorthOption.js";
import { composeGeometryPath } from "../../../../../../../api/_lib/winterRoute/geometryComposition.js";
import crypto from "node:crypto";
import fs from "node:fs";

const dataset = loadGeometryDataset();
const PLACES = ["reykjavik-raudavatn", "selfoss", "hella", "egilsstadir", "seydisfjordur"];
const N_SOURCE_IDS = [3406, 3407];

// Base graph is buildNorthDirectedInput (south MVP policy + the existing
// -2/-3 Hádegismóar connectors), NOT the bare south-only buildMvpDirectedInput
// -- those two connectors close a real one-way gap on the Rauðavatn side
// that is NOT specific to the old E1 pivot; removing N without them makes
// several N-via directions wrongly `no_directed_path` or forces a bogus
// whole-ring detour. Confirmed: egilsstadir->selfoss via-N reproduces
// Jonesy's T1 number (660527.23 m) only once these connectors are included.
const full = buildNorthDirectedInput({ lines: dataset.lines, tier: dataset.tier });
const nLines = full.lines.filter((l) => N_SOURCE_IDS.includes(l.sourceId));
if (nLines.length !== 2) throw new Error(`expected exactly 2 N lines, found ${nLines.length}`);
const n3406 = nLines.find((l) => l.sourceId === 3406);
const n3407 = nLines.find((l) => l.sourceId === 3407);
if (n3406.vertices.at(-1).x !== n3407.vertices[0].x || n3406.vertices.at(-1).y !== n3407.vertices[0].y) {
  throw new Error("3406/3407 do not share a literal vertex -- N is not one continuous pass");
}
const nA = { x: n3406.vertices[0].x, y: n3406.vertices[0].y };
const nB = { x: n3407.vertices.at(-1).x, y: n3407.vertices.at(-1).y };

const freeLines = full.lines.filter((l) => !N_SOURCE_IDS.includes(l.sourceId));
const freeRules = full.policy.rules.filter((r) => !N_SOURCE_IDS.includes(r.sourceId));
const N_LINE_BASIS = "HOLTAVORDUHEIDI_N_CUT_V1";
const policyCanonical = JSON.stringify({ basis: MVP_ASSUMPTION_BASIS, nCutBasis: N_LINE_BASIS, nSourceIds: N_SOURCE_IDS, freeRules });
const policyVersion = `ring-n-cut-v1-${crypto.createHash("sha256").update(policyCanonical).digest("hex").slice(0, 16)}`;
const freePolicy = { policyVersion, rules: freeRules };

function composeFree(fromPoint, toPoint) {
  return composeGeometryPath({ crs: dataset.crs, tier: dataset.tier, mode: "directed", policy: freePolicy, lines: freeLines, from: fromPoint, to: toPoint });
}

function endpointPoint(placeId) {
  const e = dataset.endpoints[placeId];
  return { placeId, x: e.x, y: e.y };
}

function composeSouth(fromId, toId) {
  return composeFree(endpointPoint(fromId), endpointPoint(toId));
}

// T1/"Heimilað framhald" #1: N's veghluti=1 grants "both" direction under
// the existing MVP policy -- crossing nA->nB or nB->nA are BOTH policy-
// legal. Which one is the genuine "other ring direction" depends on which
// side of N `from`/`to` naturally sit (south-arc vs north-arc), so this
// tries BOTH orientations and keeps whichever composes with BOTH approach
// legs valid -- never a hardcoded nA-then-nB assumption. If both compose,
// the shorter is kept (the other is a real but non-minimal second
// crossing, not reported here as it is never the offered "north").
function composeOneOrientation(fromPoint, toPoint, enterPoint, enterLabel, exitPoint, exitLabel, enterLine, exitLine) {
  const legA = composeFree(fromPoint, { placeId: enterLabel, x: enterPoint.x, y: enterPoint.y });
  if (legA.status !== "geometry_only") return { status: "unsupported", reason: `legA:${legA.reason ?? legA.status}` };
  const legB = composeFree({ placeId: exitLabel, x: exitPoint.x, y: exitPoint.y }, toPoint);
  if (legB.status !== "geometry_only") return { status: "unsupported", reason: `legB:${legB.reason ?? legB.status}` };
  const nSlices = [
    { sourceId: enterLine.sourceId, fromIndex: 0, toIndex: enterLine.vertices.length - 1, direction: enterLabel === "__n_a__" ? "forward" : "reverse", lengthM: lineLength(enterLine) },
    { sourceId: exitLine.sourceId, fromIndex: 0, toIndex: exitLine.vertices.length - 1, direction: enterLabel === "__n_a__" ? "forward" : "reverse", lengthM: lineLength(exitLine) },
  ];
  const slices = [...legA.slices, ...nSlices, ...legB.slices];
  const lengthM = legA.lengthM + nSlices[0].lengthM + nSlices[1].lengthM + legB.lengthM;
  const geometryId = crypto.createHash("sha256").update(`${legA.geometryId}|N|${legB.geometryId}`).digest("hex").slice(0, 32);
  return { status: "geometry_only", lengthM, slices, geometryId, policyVersion, orientation: enterLabel === "__n_a__" ? "A_to_B" : "B_to_A" };
}

function composeNorthViaN(fromId, toId) {
  const fromPoint = endpointPoint(fromId);
  const toPoint = endpointPoint(toId);
  const viaAtoB = composeOneOrientation(fromPoint, toPoint, nA, "__n_a__", nB, "__n_b__", n3406, n3407);
  const viaBtoA = composeOneOrientation(fromPoint, toPoint, nB, "__n_b__", nA, "__n_a__", n3407, n3406);
  const validA = viaAtoB.status === "geometry_only" ? viaAtoB : null;
  const validB = viaBtoA.status === "geometry_only" ? viaBtoA : null;
  if (!validA && !validB) return { status: "unsupported", reason: `A_to_B:${viaAtoB.reason} | B_to_A:${viaBtoA.reason}` };
  if (validA && !validB) return validA;
  if (!validA && validB) return validB;
  return validA.lengthM <= validB.lengthM ? validA : validB;
}

function lineLength(line) {
  let sum = 0;
  for (let i = 0; i < line.vertices.length - 1; i++) {
    const a = line.vertices[i];
    const b = line.vertices[i + 1];
    sum += Math.hypot(a.x - b.x, a.y - b.y);
  }
  return sum;
}

const rows = [];
for (const from of PLACES) {
  for (const to of PLACES) {
    if (from === to) continue;
    const south = composeSouth(from, to);
    const north = composeNorthViaN(from, to);
    const southLen = south.status === "geometry_only" ? south.lengthM : null;
    const northLen = north.status === "geometry_only" ? north.lengthM : null;
    let sharedSourceIdCount = null;
    let totalSouthSlices = null;
    let totalNorthSlices = null;
    let identicalSliceSequence = null;
    let sharedDetail = null;
    if (southLen != null && northLen != null) {
      const sIds = south.slices.map((s) => s.sourceId);
      const nIds = north.slices.map((s) => s.sourceId);
      totalSouthSlices = sIds.length;
      totalNorthSlices = nIds.length;
      identicalSliceSequence = sIds.length === nIds.length && sIds.every((v, i) => v === nIds[i]);
      const sSet = new Set(sIds);
      const nSet = new Set(nIds);
      const shared = [...sSet].filter((id) => nSet.has(id));
      sharedSourceIdCount = shared.length;
      sharedDetail = shared.map((id) => {
        const sSlices = south.slices.filter((s) => s.sourceId === id);
        const nSlices = north.slices.filter((s) => s.sourceId === id);
        const overlapLengthM = (slices) => slices.reduce((sum, s) => sum + s.lengthM, 0);
        return {
          sourceId: id,
          southRanges: sSlices.map((s) => [s.fromIndex, s.toIndex]),
          northRanges: nSlices.map((s) => [s.fromIndex, s.toIndex]),
          southSharedLengthM: overlapLengthM(sSlices),
          northSharedLengthM: overlapLengthM(nSlices),
        };
      });
    }
    rows.push({
      from, to,
      southStatus: south.status, southLen,
      northStatus: north.status, northReason: north.reason ?? null, northLen,
      northOrientation: north.orientation ?? null,
      diffM: southLen != null && northLen != null ? Math.abs(northLen - southLen) : null,
      totalSouthSlices, totalNorthSlices, identicalSliceSequence, sharedSourceIdCount, sharedDetail,
    });
  }
}

const output = {
  generatedBy: "docs/ai/tasks/ticket-493/ring-option-limit/evidence/general-ring/n-line-probe.mjs",
  nLine: { name: "Holtavörðuheiði", sourceIds: N_SOURCE_IDS, nA, nB, basis: N_LINE_BASIS },
  policyVersion,
  datasetTier: dataset.tier,
  rows,
};

for (const r of rows) {
  console.log(
    r.from, "->", r.to,
    "| south:", r.southStatus, r.southLen?.toFixed(1),
    "| north:", r.northStatus, r.northReason ?? "", r.northLen?.toFixed(1), r.northOrientation ?? "",
    "| diff:", r.diffM?.toFixed(1),
    "| identicalSlices:", r.identicalSliceSequence,
    "| shared:", r.sharedSourceIdCount
  );
}

const jsonPath = new URL("./n-line-probe-result.json", import.meta.url);
fs.writeFileSync(jsonPath, JSON.stringify(output, null, 2) + "\n");
const sha = crypto.createHash("sha256").update(fs.readFileSync(jsonPath)).digest("hex");
fs.writeFileSync(new URL("./n-line-probe-result.sha256", import.meta.url), `${sha}  n-line-probe-result.json\n`);
console.log("\nwrote", jsonPath.pathname, "sha256", sha);
