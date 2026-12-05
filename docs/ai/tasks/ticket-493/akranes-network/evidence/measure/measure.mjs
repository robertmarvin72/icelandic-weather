// #493 akranes-network -- offline measurement script (approved-prompt-
// v1.md, "Markviss sannprófun og afhending"; v2 M1 correction). Re-
// runnable, no network. Computes, from the REAL production resolver
// (never hand-typed), all 24 Akranes directions: offered/default/
// length/points/chainage/largest gap, and the J1-vs-J2 approach winner
// per option.
//
// M1 correction (v2): round 1's own figures below for the 6 J1-winning
// directions (Reykjavík/Selfoss/Hella, both directions) were measured
// from a REAL BUG -- `tier2Vertex(tier2, 42573, "last")` silently
// resolved to vertex 5 of a CLOSED roundabout loop (vertex 5 === vertex
// 0), not the real J1 junction (vertex 4, 32.164 m away). Fixed to a
// literal numeric vertex index in akranesNetworkRoute.js. The 6 J1
// lengths below are now +32.2 m (forward direction) / +64.4 m (reverse
// direction) vs round 1's own recorded numbers -- this is the REAL
// corrected length, not a new estimate to be further revised. All 18
// J2-only directions (Borgarnes/Egilsstaðir/Seyðisfjörður ring + all 6
// Westfjords places) are confirmed byte-for-byte unaffected (J2's own
// origin measurement, sourceId=3802 vertex 3, was correct from round 1).
import { pathToFileURL } from "node:url";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..", "..", "..", "..", "..", "..", "..");
function u(...parts) { return pathToFileURL(path.join(ROOT, ...parts)).href; }

const { resolveAkranesNetworkOptions, resolveAkranesNetworkGeometry, AKRANES_RING_PLACE_IDS } = await import(u("api/_lib/winterRoute/akranesNetworkRoute.js"));
const { WESTFJORDS_PLACE_IDS } = await import(u("api/_lib/winterRoute/mixedRingWestfjordsRoute.js"));

const RESULTS = { ringDirections: [], westfjordsDirections: [] };

function maxGapKm(g) {
  const kms = g.pointIds.map((id) => g.pointChainageKm[id]);
  let maxGap = 0;
  for (let i = 0; i < kms.length - 1; i++) maxGap = Math.max(maxGap, kms[i + 1] - kms[i]);
  return maxGap;
}

console.log("=== 12 Akranes<->ring-place/Borgarnes directions ===");
for (const place of AKRANES_RING_PLACE_IDS) {
  for (const [from, to] of [["akranes", place], [place, "akranes"]]) {
    const opts = resolveAkranesNetworkOptions(from, to);
    const row = { from, to, offered: opts.offered, default: opts.default, byOption: {} };
    for (const option of ["south", "north"]) {
      if (!opts.offered.includes(option)) { row.byOption[option] = { offered: false, lengthM: opts.byOption[option].lengthM }; continue; }
      const g = resolveAkranesNetworkGeometry(from, to, option);
      row.byOption[option] = { offered: true, lengthM: g.lengthM, pointIds: g.pointIds, maxGapKm: maxGapKm(g), junctionVersion: g.junctionVersion, idButurList: g.idButurList };
    }
    RESULTS.ringDirections.push(row);
    console.log(`${from}->${to}: offered=${row.offered} default=${row.default} lengthM=${row.byOption[row.default]?.lengthM.toFixed(1)} junction=${row.byOption[row.default]?.junctionVersion.slice(0, 11)}`);
  }
}

console.log("\n=== 12 Akranes<->Westfjords directions ===");
for (const place of WESTFJORDS_PLACE_IDS) {
  for (const [from, to] of [["akranes", place], [place, "akranes"]]) {
    const opts = resolveAkranesNetworkOptions(from, to);
    const row = { from, to, offered: opts.offered, default: opts.default, byOption: {} };
    for (const option of ["via-baulan", "via-hrutafjordur"]) {
      if (!opts.offered.includes(option)) { row.byOption[option] = { offered: false, lengthM: opts.byOption[option].lengthM }; continue; }
      const g = resolveAkranesNetworkGeometry(from, to, option);
      row.byOption[option] = { offered: true, lengthM: g.lengthM, pointIds: g.pointIds, maxGapKm: maxGapKm(g), junctionVersion: g.junctionVersion };
    }
    RESULTS.westfjordsDirections.push(row);
    console.log(`${from}->${to}: offered=${row.offered} default=${row.default} lengthM=${row.byOption[row.default]?.lengthM.toFixed(1)}`);
  }
}

console.log("\n=== M1 before/after on the 6 J1-winning directions (round 1's own buggy figures vs this round's corrected figures) ===");
// Exact old-runtime values reproduced by verify-j1.mjs; avoid rounding deltas.
const BEFORE_AFTER = [
  { from: "akranes", to: "reykjavik-raudavatn", before: 40802.125829068376 },
  { from: "reykjavik-raudavatn", to: "akranes", before: 40641.04807534843 },
  { from: "akranes", to: "selfoss", before: 85784.26478910194 },
  { from: "selfoss", to: "akranes", before: 85740.2261598926 },
  { from: "akranes", to: "hella", before: 121480.80634455018 },
  { from: "hella", to: "akranes", before: 121386.40360938413 },
];
const m1Rows = [];
for (const { from, to, before } of BEFORE_AFTER) {
  const g = resolveAkranesNetworkGeometry(from, to, "south");
  const after = g.lengthM;
  const row = { from, to, beforeM: before, afterM: after, diffM: after - before, junctionVersion: g.junctionVersion };
  m1Rows.push(row);
  console.log(`${from}->${to}: before=${before.toFixed(1)} after=${after.toFixed(1)} diff=+${(after - before).toFixed(1)}m junctionVersion=${g.junctionVersion}`);
}
RESULTS.m1BeforeAfter = m1Rows;

console.log("\nTotal directions measured:", RESULTS.ringDirections.length + RESULTS.westfjordsDirections.length, "(expect 24)");

fs.writeFileSync(path.join(import.meta.dirname, "measure-output.json"), JSON.stringify(RESULTS, null, 1));
console.log("\nwrote measure-output.json");
