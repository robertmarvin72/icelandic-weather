// Ticket #493 ring-option-limit v3, T2 (approved-prompt-v3.md). Builds the
// CANDIDATE point list for each of the 8 NEW route-variants (splice of the
// two existing adjacent frozen lists, deduped at the shared boundary point),
// then filters to the FINAL list using exact native-vertex membership on the
// REAL composed route (the same N-cut composition as n-line-probe.mjs),
// printing candidate vs final vs diff+reason+count per T2's own rule: "a
// point is included iff its native vertex lies on the real route of this
// variant". No new coordinates; only existing frozen points are evaluated.

import { loadGeometryDataset } from "../../../../../../../api/_lib/winterRoute/geometryDataset.js";
import { buildNorthDirectedInput } from "../../../../../../../api/_lib/winterRoute/raudavatnSelfossNorthOption.js";
import { composeGeometryPath } from "../../../../../../../api/_lib/winterRoute/geometryComposition.js";
import fs from "node:fs";

// -- existing frozen points (copied verbatim for lookup only; not redefined
// as a new source of truth -- production code imports the real exports). --
const RING_OPTION_POINTS_SOUTH_RVK_SELFOSS = ["raudavatn-route", "hellisheidi-east-route", "selfoss-route"];
const RING_OPTION_POINTS_SOUTH_SELFOSS_RVK = ["selfoss-route", "hellisheidi-west-route", "raudavatn-route"];
const COMPLETION_RVK_EGILSSTADIR = ["raudavatn-route", "grundartangi-route", "nordura-route", "holtavorduheidi-route", "gljufura-route", "langidalur-route", "kjalkavegur-route", "oxnadalsheidi-route", "ljosavatnsskard-route", "myvatnsheidi-route", "myvatnsoraefi-route", "biskupshals-route", "haereksstadir-route", "egilsstadir-route"];
const COMPLETION_EGILSSTADIR_RVK = ["egilsstadir-route", "haereksstadir-route", "biskupshals-route", "myvatnsoraefi-route", "myvatnsheidi-route", "ljosavatnsskard-route", "oxnadalsheidi-route", "kjalkavegur-route", "langidalur-route", "gljufura-route", "holtavorduheidi-route", "nordura-route", "grundartangi-route", "raudavatn-route"];
const COMPLETION_RVK_SEYDISFJORDUR = ["raudavatn-route", "grundartangi-route", "nordura-route", "holtavorduheidi-route", "gljufura-route", "langidalur-route", "kjalkavegur-route", "oxnadalsheidi-route", "ljosavatnsskard-route", "myvatnsheidi-route", "myvatnsoraefi-route", "biskupshals-route", "haereksstadir-route", "fellabaer-route", "fjardarheidi-route", "seydisfjordur-route"];
const COMPLETION_SEYDISFJORDUR_RVK = ["seydisfjordur-route", "fjardarheidi-route", "fellabaer-route", "haereksstadir-route", "biskupshals-route", "myvatnsoraefi-route", "myvatnsheidi-route", "ljosavatnsskard-route", "oxnadalsheidi-route", "kjalkavegur-route", "langidalur-route", "gljufura-route", "holtavorduheidi-route", "nordura-route", "grundartangi-route", "raudavatn-route"];
const COMPLETION_SELFOSS_EGILSSTADIR = ["selfoss-route", "hvolsvollur-route", "steinar-route", "myrdalssandur-route", "nupsstadur-route", "kirkjubaejarklaustur-route", "fagurholsmyri-route", "hofn-route", "hvalnes-route", "thvotta-route", "djupivogur-route", "breiddalsvik-route", "fagridalur-route", "egilsstadir-route"];
const COMPLETION_EGILSSTADIR_SELFOSS = ["egilsstadir-route", "fagridalur-route", "breiddalsvik-route", "djupivogur-route", "thvotta-route", "hvalnes-route", "hofn-route", "fagurholsmyri-route", "kirkjubaejarklaustur-route", "nupsstadur-route", "myrdalssandur-route", "steinar-route", "hvolsvollur-route", "selfoss-route"];
const COMPLETION_SELFOSS_SEYDISFJORDUR = ["selfoss-route", "hvolsvollur-route", "steinar-route", "myrdalssandur-route", "nupsstadur-route", "kirkjubaejarklaustur-route", "fagurholsmyri-route", "hofn-route", "hvalnes-route", "thvotta-route", "djupivogur-route", "breiddalsvik-route", "fagridalur-route", "fjardarheidi-route", "seydisfjordur-route"];
const COMPLETION_SEYDISFJORDUR_SELFOSS = ["seydisfjordur-route", "fjardarheidi-route", "fagridalur-route", "breiddalsvik-route", "djupivogur-route", "thvotta-route", "hvalnes-route", "hofn-route", "fagurholsmyri-route", "kirkjubaejarklaustur-route", "nupsstadur-route", "myrdalssandur-route", "steinar-route", "hvolsvollur-route", "selfoss-route"];

// native x/y per point id (copied verbatim from RING_OPTION_POINTS / RING_COMPLETION_NEW_POINTS -- lookup only)
const NATIVE_XY = {
  "raudavatn-route": [365522.0175, 402772.762],
  "hellisheidi-east-route": [387447.6056, 393025.2882],
  "selfoss-route": [401739.85, 383119.047],
  "hellisheidi-west-route": [387460.85, 393031.72],
  "hella-route": [430972.1263, 370845.6043],
  "nordura-route": [382885.8765, 480099.5847],
  "holtavorduheidi-route": [403035.5, 500214.02],
  "gljufura-route": [427864.62, 551641.13],
  "kjalkavegur-route": [492554.9048, 548332.4551],
  "oxnadalsheidi-route": [514107.18, 552210.51],
  "ljosavatnsskard-route": [563285.5868, 579146.1259],
  "myvatnsoraefi-route": [600051.4, 573887.63],
  "biskupshals-route": [637148.2723, 566071.3501],
  "fellabaer-route": [707862.7295, 548575.514],
  "fagridalur-route": [719383.51, 518507.73],
  "breiddalsvik-route": [740443.85, 486587.01],
  "thvotta-route": [717264.02, 451607.03],
  "hofn-route": [648823.46, 409639.78],
  "kirkjubaejarklaustur-route": [575503.254, 384599.86],
  "myrdalssandur-route": [507094.51, 325782.82],
  "hvolsvollur-route": [430985.188, 370813.392],
  "steinar-route": [479770.8197, 332810.4508],
  "nupsstadur-route": [547338.551, 365986.872],
  "fagurholsmyri-route": [625826.6636, 384081.1425],
  "hvalnes-route": [696630.86, 436677.54],
  "djupivogur-route": [721864.801, 478526.3063],
  "haereksstadir-route": [661829.8422, 555666.8264],
  "myvatnsheidi-route": [583227.69, 567765.01],
  "langidalur-route": [445551.55, 573318.24],
  "grundartangi-route": [363641.4, 429581.83],
  "egilsstadir-route": [715153.74, 536679.93],
  "seydisfjordur-route": [732875.674, 538207.0762],
  "fjardarheidi-route": [722827.8006, 537350.2933],
};

function splice(listA, listB) {
  // listA's last id should equal listB's first id (shared boundary) -- dedupe once.
  if (listA[listA.length - 1] !== listB[0]) throw new Error(`boundary mismatch: ${listA[listA.length - 1]} != ${listB[0]}`);
  return [...listA, ...listB.slice(1)];
}

const CANDIDATES = {
  "reykjavik-raudavatn|egilsstadir|south": splice(RING_OPTION_POINTS_SOUTH_RVK_SELFOSS, COMPLETION_SELFOSS_EGILSSTADIR),
  "egilsstadir|reykjavik-raudavatn|south": splice(COMPLETION_EGILSSTADIR_SELFOSS, RING_OPTION_POINTS_SOUTH_SELFOSS_RVK),
  "reykjavik-raudavatn|seydisfjordur|south": splice(RING_OPTION_POINTS_SOUTH_RVK_SELFOSS, COMPLETION_SELFOSS_SEYDISFJORDUR),
  "seydisfjordur|reykjavik-raudavatn|south": splice(COMPLETION_SEYDISFJORDUR_SELFOSS, RING_OPTION_POINTS_SOUTH_SELFOSS_RVK),
  "selfoss|egilsstadir|north": splice(RING_OPTION_POINTS_SOUTH_SELFOSS_RVK, COMPLETION_RVK_EGILSSTADIR),
  "egilsstadir|selfoss|north": splice(COMPLETION_EGILSSTADIR_RVK, RING_OPTION_POINTS_SOUTH_RVK_SELFOSS),
  "selfoss|seydisfjordur|north": splice(RING_OPTION_POINTS_SOUTH_SELFOSS_RVK, COMPLETION_RVK_SEYDISFJORDUR),
  "seydisfjordur|selfoss|north": splice(COMPLETION_SEYDISFJORDUR_RVK, RING_OPTION_POINTS_SOUTH_RVK_SELFOSS),
};

// -- real composed geometry per variant (same N-cut machinery as n-line-probe.mjs) --
const dataset = loadGeometryDataset();
const N_SOURCE_IDS = [3406, 3407];
const full = buildNorthDirectedInput({ lines: dataset.lines, tier: dataset.tier });
const n3406 = full.lines.find((l) => l.sourceId === 3406);
const n3407 = full.lines.find((l) => l.sourceId === 3407);
const nA = { x: n3406.vertices[0].x, y: n3406.vertices[0].y };
const nB = { x: n3407.vertices.at(-1).x, y: n3407.vertices.at(-1).y };
const freeLines = full.lines.filter((l) => !N_SOURCE_IDS.includes(l.sourceId));
const freeRules = full.policy.rules.filter((r) => !N_SOURCE_IDS.includes(r.sourceId));
const policy = { policyVersion: "t2-splice-check", rules: freeRules };
function composeFree(a, b) { return composeGeometryPath({ crs: dataset.crs, tier: dataset.tier, mode: "directed", policy, lines: freeLines, from: a, to: b }); }
function ep(id) { const e = dataset.endpoints[id]; return { placeId: id, x: e.x, y: e.y }; }

function lineLength(line) { let s = 0; for (let i = 0; i < line.vertices.length - 1; i++) { const a = line.vertices[i], b = line.vertices[i + 1]; s += Math.hypot(a.x - b.x, a.y - b.y); } return s; }
const nLen3406 = lineLength(n3406), nLen3407 = lineLength(n3407);

function realRouteCoordsSouth(from, to) {
  const r = composeFree(ep(from), ep(to));
  if (r.status !== "geometry_only") throw new Error(`south ${from}->${to} not geometry_only: ${r.status}/${r.reason}`);
  return collectCoords(r.slices);
}

function realRouteCoordsNorth(from, to) {
  // try both crossing orientations, keep the one matching the measured (shorter) length from n-line-probe-result.json
  const probe = JSON.parse(fs.readFileSync(new URL("./n-line-probe-result.json", import.meta.url)));
  const row = probe.rows.find((r) => r.from === from && r.to === to);
  const orientation = row.northOrientation;
  const [enter, exit, eLine, xLine] = orientation === "A_to_B" ? [nA, nB, n3406, n3407] : [nB, nA, n3407, n3406];
  const legA = composeFree(ep(from), { placeId: "enter", x: enter.x, y: enter.y });
  const legB = composeFree({ placeId: "exit", x: exit.x, y: exit.y }, ep(to));
  if (legA.status !== "geometry_only" || legB.status !== "geometry_only") throw new Error(`north ${from}->${to} leg failure`);
  const nCoords = orientation === "A_to_B" ? [...eLine.vertices, ...xLine.vertices.slice(1)] : [...eLine.vertices, ...xLine.vertices.slice(1)];
  return [...collectCoords(legA.slices), ...nCoords, ...collectCoords(legB.slices)];
}

function collectCoords(slices) {
  const linesBySourceId = new Map(full.lines.map((l) => [l.sourceId, l]));
  const coords = [];
  for (const s of slices) {
    const line = linesBySourceId.get(s.sourceId);
    const lo = Math.min(s.fromIndex, s.toIndex), hi = Math.max(s.fromIndex, s.toIndex);
    const span = line.vertices.slice(lo, hi + 1);
    const ordered = s.direction === "forward" ? span : [...span].reverse();
    coords.push(...ordered);
  }
  return coords;
}

const results = {};
for (const [variantKey, candidateIds] of Object.entries(CANDIDATES)) {
  const [from, to, option] = variantKey.split("|");
  const coords = option === "south" ? realRouteCoordsSouth(from, to) : realRouteCoordsNorth(from, to);
  const finalIds = [];
  const dropped = [];
  for (const pid of candidateIds) {
    const [x, y] = NATIVE_XY[pid];
    const onRoute = coords.some((c) => c.x === x && c.y === y);
    if (onRoute) finalIds.push(pid);
    else dropped.push(pid);
  }
  results[variantKey] = { candidateCount: candidateIds.length, candidateIds, finalCount: finalIds.length, finalIds, dropped };
  console.log(variantKey, "| candidate:", candidateIds.length, "| final:", finalIds.length, dropped.length ? `| DROPPED: ${dropped.join(",")}` : "| no drops");
}

fs.writeFileSync(new URL("./t2-point-splice-result.json", import.meta.url), JSON.stringify(results, null, 2) + "\n");
console.log("\nwrote t2-point-splice-result.json");
