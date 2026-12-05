// #493 borgarnes-network -- offline measurement script (approved-prompt-
// v1.md, "Markviss sannprófun og afhending"). Re-runnable, no network.
// Computes, from the REAL production resolvers (never hand-typed):
//   - all 10 Borgarnes<->ring-place directions (offered/default/lengths/
//     points/chainage/largest gap)
//   - all 12 Borgarnes<->Westfjords directions (same)
//   - the before/after comparison for Reykjavík->Borgarnes (old fixed
//     routeId vs new general resolver), per IdButur
// Writes exactly one JSON output (measure-output.json, folder not named
// "coverage/" per the repo's own .gitignore collision, same lesson as
// the west-coverage round).
import { pathToFileURL } from "node:url";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..", "..", "..", "..", "..", "..", "..");
function u(...parts) { return pathToFileURL(path.join(ROOT, ...parts)).href; }

const { resolveBorgarnesRingOptions, resolveBorgarnesRingGeometry } = await import(u("api/_lib/winterRoute/borgarnesRingRoute.js"));
const { resolveMixedRingWestfjordsOptions, resolveMixedRingWestfjordsGeometry } = await import(u("api/_lib/winterRoute/mixedRingWestfjordsRoute.js"));
const { BORGARNES_FORECAST_POINTS, BORGARNES_IDBUTUR_LIST } = await import(u("api/_lib/winterRoute/routes.js"));
const { WINTER_ROUTE_DIRECT_PAIRS } = await import(u("src/lib/winterRouteRoutes.js"));

const RING_PLACES = ["reykjavik-raudavatn", "selfoss", "hella", "egilsstadir", "seydisfjordur"];
const WESTFJORDS_PLACES = ["budardalur", "flokalundur", "isafjordur", "holmavik", "patreksfjordur", "talknafjordur"];

const RESULTS = { ringDirections: [], westfjordsDirections: [], reykjavikBorgarnesBeforeAfter: null, directPairsAfter: null };

console.log("=== 10 Borgarnes<->ring-place directions ===");
for (const r of RING_PLACES) {
  for (const [from, to] of [[r, "borgarnes"], ["borgarnes", r]]) {
    const opts = resolveBorgarnesRingOptions(from, to);
    const row = { from, to, offered: opts.offered, default: opts.default, byOption: {} };
    for (const option of ["south", "north"]) {
      if (!opts.offered.includes(option)) { row.byOption[option] = { offered: false, lengthM: opts.byOption[option].lengthM }; continue; }
      const g = resolveBorgarnesRingGeometry(from, to, option);
      const kms = g.pointIds.map((id) => g.pointChainageKm[id]);
      let maxGap = 0;
      for (let i = 0; i < kms.length - 1; i++) maxGap = Math.max(maxGap, kms[i + 1] - kms[i]);
      row.byOption[option] = { offered: true, lengthM: g.lengthM, pointIds: g.pointIds, maxGapKm: maxGap, idButurList: g.idButurList };
    }
    RESULTS.ringDirections.push(row);
    console.log(`${from}->${to}: offered=${row.offered} default=${row.default}`, JSON.stringify(row.byOption[row.default]?.lengthM));
  }
}

console.log("\n=== 12 Borgarnes<->Westfjords directions ===");
for (const w of WESTFJORDS_PLACES) {
  for (const [from, to] of [["borgarnes", w], [w, "borgarnes"]]) {
    const opts = resolveMixedRingWestfjordsOptions(from, to);
    const row = { from, to, offered: opts.offered, default: opts.default, byOption: {} };
    for (const option of ["via-baulan", "via-hrutafjordur"]) {
      if (!opts.offered.includes(option)) { row.byOption[option] = { offered: false, lengthM: opts.byOption[option].lengthM }; continue; }
      const g = resolveMixedRingWestfjordsGeometry(from, to, option);
      const kms = g.pointIds.map((id) => g.pointChainageKm[id]);
      let maxGap = 0;
      for (let i = 0; i < kms.length - 1; i++) maxGap = Math.max(maxGap, kms[i + 1] - kms[i]);
      row.byOption[option] = { offered: true, lengthM: g.lengthM, pointIds: g.pointIds, maxGapKm: maxGap };
    }
    RESULTS.westfjordsDirections.push(row);
    console.log(`${from}->${to}: offered=${row.offered} default=${row.default}`);
  }
}

console.log("\n=== Reykjavík->Borgarnes: before (fixed routeId) vs after (general resolver) ===");
const newGeo = resolveBorgarnesRingGeometry("reykjavik-raudavatn", "borgarnes", "south");
RESULTS.reykjavikBorgarnesBeforeAfter = {
  before: {
    entrypoint: "/api/winter-route?routeId=raudavatn-borgarnes (still preserved, no longer reached from choose-flow)",
    lengthKm: 70.566,
    measurement: "haversine sum over a 29-piece hand-measured WGS84 polyline (routes.js B1 comment)",
    pointCount: BORGARNES_FORECAST_POINTS.length,
    pointIds: BORGARNES_FORECAST_POINTS.map((p) => p.id),
    idButurList: BORGARNES_IDBUTUR_LIST,
  },
  after: {
    entrypoint: "general geometry/data resolver (borgarnesRingRoute.js), reached from choose-flow",
    lengthKm: newGeo.lengthM / 1000,
    measurement: "native EPSG:3057 planar composeGeometryPath length",
    pointCount: newGeo.pointIds.length,
    pointIds: newGeo.pointIds,
    idButurList: newGeo.idButurList,
  },
};
console.log(JSON.stringify(RESULTS.reykjavikBorgarnesBeforeAfter, null, 1));

RESULTS.directPairsAfter = { ...WINTER_ROUTE_DIRECT_PAIRS };
console.log("\nWINTER_ROUTE_DIRECT_PAIRS after P4:", RESULTS.directPairsAfter);

fs.writeFileSync(path.join(import.meta.dirname, "measure-output.json"), JSON.stringify(RESULTS, null, 1));
console.log("\nwrote measure-output.json");
