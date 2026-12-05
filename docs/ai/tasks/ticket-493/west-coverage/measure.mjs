// #493 west-coverage -- bounded offline data audit (approved-prompt-v1.md).
// Pure offline measurement script: reads the owner's retained tier0
// GeoJSON package, builds a literal-XY vertex-adjacency graph (own
// independent EPSG:4326->EPSG:3057 forward transform, copied from
// src/lib/winterRouteProjection.js's own inverse-formula constants, same
// convention bridgeRoute.test.js/westfjordsCompletionRoute.test.js already
// use for the reverse direction -- never imported into any api/ file,
// never a new dependency), restricted to a documented VEGNR whitelist
// (excludes 570 Jökulhálsleið; no F-roads/ferries map to any VEGNR in
// this set), and measures seam distances / candidate corridor lengths.
// This is graph-level planar measurement, NOT the production
// composeGeometryPath core (Borgarnes is the one exception -- see §1,
// which uses the real core directly since its approach point is a
// literal existing tier2 vertex), and NOT a driving-direction/access
// claim. Writes exactly one JSON output (measure-output.json), per the
// approved prompt's own P7 size guard.
//
// Re-run: node docs/ai/tasks/ticket-493/west-coverage/measure.mjs
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const ROOT = path.resolve(import.meta.dirname, "..", "..", "..", "..", "..");
function p(...parts) { return path.join(ROOT, ...parts); }
function importUrl(...parts) { return pathToFileURL(path.join(ROOT, ...parts)).href; }
const RESULTS = {};

// ---- independent EPSG:3057 forward transform (GRS80, LCC 2SP) ----
const A_ELL = 6378137.0, F_ELL = 1 / 298.257222101, E2_ELL = F_ELL * (2 - F_ELL), E_ELL = Math.sqrt(E2_ELL);
const LAT0 = (65 * Math.PI) / 180, LON0 = (-19 * Math.PI) / 180, LAT1 = (64.25 * Math.PI) / 180, LAT2 = (65.75 * Math.PI) / 180;
const X0 = 500000, Y0 = 500000;
function mFunc(phi) { return Math.cos(phi) / Math.sqrt(1 - E2_ELL * Math.sin(phi) ** 2); }
function tFunc(phi) { const s = Math.sin(phi); return Math.tan(Math.PI / 4 - phi / 2) / ((1 - E_ELL * s) / (1 + E_ELL * s)) ** (E_ELL / 2); }
const m1 = mFunc(LAT1), m2 = mFunc(LAT2), t0 = tFunc(LAT0), t1 = tFunc(LAT1), t2 = tFunc(LAT2);
const N_LCC = (Math.log(m1) - Math.log(m2)) / (Math.log(t1) - Math.log(t2));
const FF = m1 / (N_LCC * t1 ** N_LCC);
const RHO0 = A_ELL * FF * t0 ** N_LCC;
function forward3057(lat, lon) {
  const phi = (lat * Math.PI) / 180, lambda = (lon * Math.PI) / 180;
  const r = A_ELL * FF * tFunc(phi) ** N_LCC;
  const theta = N_LCC * (lambda - LON0);
  return { x: X0 + r * Math.sin(theta), y: Y0 + RHO0 - r * Math.cos(theta) };
}
{
  // Self-check against a known production reference (Rauðavatn ring endpoint).
  const check = forward3057(64.10152892, -21.75906405);
  RESULTS.forward3057SelfCheckM = { dx: Number((check.x - 365522.0175).toFixed(4)), dy: Number((check.y - 402772.762).toFixed(4)) };
  console.log("forward3057 self-check (should be a few mm):", RESULTS.forward3057SelfCheckM);
}

// ---- load tier0 owner package ----
const geo = JSON.parse(fs.readFileSync(p("docs/ai/tasks/ticket-501/owner-packages-2026-11-19/vegagerdin-ids/Vegagerdin-faerdferlar-WGS84.geojson"), "utf8"));

// P3 whitelist -- documented candidate VEGNR only. Excludes 570
// (Jökulhálsleið). Includes all four named Snæfellsnes crossings per
// the owner's own four-routes map (574/54/56/55 -- 55/56 were missing
// from an earlier draft of this script; see evidence.md's own "genuine
// mid-audit correction" note).
const WHITELIST_VEGNR = new Set(["1", "51", "54", "55", "56", "58", "60", "61", "509", "574"]);
const EXCLUDED_VEGNR = new Set(["570"]);

const lines = [];
for (const f of geo.features) {
  if (f.geometry.type !== "LineString") continue;
  const vegnr = f.properties.VEGNR;
  lines.push({
    idferill: f.properties.IDFERILL, objectid: f.properties.OBJECTID, idbutur: f.properties.IDBUTUR,
    vegnr, name: f.properties.STUTTNAFNLEIDAR,
    vertices: f.geometry.coordinates.map(([lon, lat]) => forward3057(lat, lon)),
  });
}
RESULTS.tier0 = { totalFeatures: geo.features.length, excludedJokulhalsleidFeatures: lines.filter((l) => EXCLUDED_VEGNR.has(l.vegnr)).length };

function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
function vkey(v) { return `${v.x.toFixed(3)}|${v.y.toFixed(3)}`; }
function buildGraph(selectedLines) {
  const nodes = new Map();
  let nextId = 0;
  function nodeFor(v) { const k = vkey(v); let n = nodes.get(k); if (!n) { n = { id: nextId++, x: v.x, y: v.y }; nodes.set(k, n); } return n; }
  const adj = new Map();
  for (const l of selectedLines) {
    for (let i = 0; i < l.vertices.length - 1; i++) {
      const a = nodeFor(l.vertices[i]), b = nodeFor(l.vertices[i + 1]);
      const len = dist(l.vertices[i], l.vertices[i + 1]);
      if (len === 0) continue;
      if (!adj.has(a.id)) adj.set(a.id, []);
      if (!adj.has(b.id)) adj.set(b.id, []);
      adj.get(a.id).push({ to: b.id, len, idferill: l.idferill });
      adj.get(b.id).push({ to: a.id, len, idferill: l.idferill });
    }
  }
  return { nodes, adj };
}
function dijkstra(graph, fromNode, toNode) {
  const dist_ = new Map([[fromNode.id, 0]]), prev = new Map(), visited = new Set(), frontier = new Set([fromNode.id]);
  while (frontier.size) {
    let cur = null, curD = Infinity;
    for (const id of frontier) { const d = dist_.get(id); if (d < curD) { curD = d; cur = id; } }
    frontier.delete(cur);
    if (visited.has(cur)) continue;
    visited.add(cur);
    if (cur === toNode.id) break;
    for (const e of graph.adj.get(cur) ?? []) {
      if (visited.has(e.to)) continue;
      const cand = curD + e.len;
      if (cand < (dist_.get(e.to) ?? Infinity)) { dist_.set(e.to, cand); prev.set(e.to, { from: cur, idferill: e.idferill }); frontier.add(e.to); }
    }
  }
  if (!dist_.has(toNode.id)) return null;
  const idferillChain = [];
  let cur = toNode.id;
  while (cur !== fromNode.id) { const st = prev.get(cur); idferillChain.unshift(st.idferill); cur = st.from; }
  return { lengthM: dist_.get(toNode.id), idferillChain };
}
function findNode(graph, x, y, tolM = 0.01) {
  for (const n of graph.nodes.values()) if (Math.hypot(n.x - x, n.y - y) <= tolM) return n;
  return null;
}
function reportPair(graph, fromName, fromPt, toName, toPt, tolM = 0.01) {
  const fn = findNode(graph, fromPt.x, fromPt.y, tolM), tn = findNode(graph, toPt.x, toPt.y, tolM);
  if (!fn || !tn) { console.log(`${fromName}->${toName}: NODE NOT FOUND`); return { ok: false, reason: "node_not_found" }; }
  const r = dijkstra(graph, fn, tn);
  if (!r) { console.log(`${fromName}->${toName}: DISCONNECTED`); return { ok: false, reason: "disconnected" }; }
  const km = Number((r.lengthM / 1000).toFixed(1));
  console.log(`${fromName}->${toName}: ${km} km`);
  return { ok: true, lengthKm: km, distinctIdferillPieces: new Set(r.idferillChain).size };
}

const whitelisted = lines.filter((l) => WHITELIST_VEGNR.has(l.vegnr));
const graph = buildGraph(whitelisted);
RESULTS.whitelistedGraph = { vegnrWhitelist: [...WHITELIST_VEGNR], linesIncluded: whitelisted.length, graphNodes: graph.nodes.size };
console.log("\nwhitelisted lines:", whitelisted.length, "graph nodes:", graph.nodes.size);

// ---- the 5 approach points ----
const approachPoints = {
  akranes: forward3057(64.32768822, -22.05256417),
  borgarnes: { x: 361119.191, y: 454127.5752 }, // literal, already recorded in remaining-coverage.json AND present in tier2 ring dataset (sourceId 2819)
  stykkisholmur: forward3057(65.06799806, -22.73935627),
  grundarfjordur: forward3057(64.92345384, -23.27382147),
  olafsvik: forward3057(64.90014373, -23.72850184),
};
RESULTS.approachPointsNative3057 = approachPoints;
RESULTS.approachPointsOnWhitelistedGraph = {};
for (const [name, pt] of Object.entries(approachPoints)) {
  RESULTS.approachPointsOnWhitelistedGraph[name] = !!findNode(graph, pt.x, pt.y, 0.01);
}
console.log("\napproach points found as literal graph nodes:", RESULTS.approachPointsOnWhitelistedGraph);

// ======================================================================
// §1 Borgarnes -- verified with the REAL production composeGeometryPath
// ======================================================================
console.log("\n--- §1 Borgarnes: real composeGeometryPath (production core) ---");
{
  const { loadGeometryDataset } = await import(importUrl("api/_lib/winterRoute/geometryDataset.js"));
  const { composeGeometryPath } = await import(importUrl("api/_lib/winterRoute/geometryComposition.js"));
  const tier2 = loadGeometryDataset();
  const line2819 = tier2.lines.find((l) => l.sourceId === 2819);
  const line2753 = tier2.lines.find((l) => l.sourceId === 2753);
  const rvk = tier2.endpoints["reykjavik-raudavatn"];
  const borgarnesPoint = { placeId: "borgarnes", x: approachPoints.borgarnes.x, y: approachPoints.borgarnes.y };
  const baulanPoint = { placeId: "baulan", x: line2753.vertices.at(-1).x, y: line2753.vertices.at(-1).y };
  const rvkToBorgarnes = composeGeometryPath({ crs: tier2.crs, tier: tier2.tier, lines: tier2.lines, from: { placeId: "reykjavik-raudavatn", x: rvk.x, y: rvk.y }, to: borgarnesPoint });
  const borgarnesToBaulan = composeGeometryPath({ crs: tier2.crs, tier: tier2.tier, lines: tier2.lines, from: borgarnesPoint, to: baulanPoint });
  let sharedVertexCount = 0;
  for (const l of tier2.lines) for (const v of l.vertices) if (Math.abs(v.x - borgarnesPoint.x) < 0.01 && Math.abs(v.y - borgarnesPoint.y) < 0.01) sharedVertexCount++;
  RESULTS.borgarnes = {
    sourceId2819InTier2: !!line2819, idbutur: line2819?.idbutur, name: line2819?.name,
    rvkToBorgarnesM: rvkToBorgarnes.status === "geometry_only" ? Number(rvkToBorgarnes.lengthM.toFixed(1)) : null, rvkToBorgarnesStatus: rvkToBorgarnes.status,
    borgarnesToBaulanM: borgarnesToBaulan.status === "geometry_only" ? Number(borgarnesToBaulan.lengthM.toFixed(1)) : null, borgarnesToBaulanStatus: borgarnesToBaulan.status,
    isDeadEndStub: sharedVertexCount <= 1,
  };
  console.log(JSON.stringify(RESULTS.borgarnes, null, 1));
}

// ======================================================================
// §2 Akranes: chain + seam + corridor alternatives
// ======================================================================
console.log("\n--- §2 Akranes ---");
{
  const f21441 = geo.features.find((f) => f.properties.IDFERILL === 21441);
  const loop21441 = f21441.geometry.coordinates.map(([lon, lat]) => forward3057(lat, lon));
  const chain3797 = lines.find((l) => l.idferill === 3797 && l.vegnr === "509");
  const gapTo21441 = Math.min(...loop21441.map((v) => dist(v, chain3797.vertices.at(-1))));

  const southIds = lines.filter((l) => (l.vegnr === "51" || l.vegnr === "509") && l.name === "Hringvegur-Akranesvegur" && l.idferill !== 3797 && l.idferill !== 21441).map((l) => l.idferill);
  const northIds = lines.filter((l) => l.vegnr === "51" && l.name === "Norðan Akrafjalls").map((l) => l.idferill);
  const graphOnlyNorth = buildGraph(whitelisted.filter((l) => !southIds.includes(l.idferill)));
  const graphOnlyTunnel = buildGraph(whitelisted.filter((l) => !northIds.includes(l.idferill)));

  const tunnelMouthReport = reportPair(graph, "ring-tunnel-mouth(42573)", lines.find((l) => l.idferill === 42573).vertices[0], "akranes", approachPoints.akranes);
  const viaNorth = reportPair(graphOnlyNorth, "akranes(north-only)", approachPoints.akranes, "borgarnes", approachPoints.borgarnes);
  const viaTunnel = reportPair(graphOnlyTunnel, "akranes(tunnel-only)", approachPoints.akranes, "borgarnes", approachPoints.borgarnes);

  // cross-tier seam: tier2's own 42573 vs this package's own 42573
  const { loadGeometryDataset } = await import(importUrl("api/_lib/winterRoute/geometryDataset.js"));
  const tier2 = loadGeometryDataset();
  const tier2_42573 = tier2.lines.find((l) => l.sourceId === 42573);
  const new_42573 = lines.find((l) => l.idferill === 42573);
  let minGap = Infinity;
  for (const a of tier2_42573.vertices) for (const b of new_42573.vertices) minGap = Math.min(minGap, dist(a, b));

  RESULTS.akranes = {
    chain: "3797(Hringvegur-Akranesvegur,509) -> 3795(Akrafjallsvegur að sunnan,51) -> 42573(Hvalfjarðargöng,1)",
    gapToRoundabout21441M: Number(gapTo21441.toFixed(3)),
    tunnelMouthToAkranes: tunnelMouthReport,
    akranesToBorgarnesViaNorthAkrafjall: viaNorth,
    akranesToBorgarnesViaTunnel: viaTunnel,
    sourceId42573AlsoInTier2: !!tier2_42573,
    tier2_42573VertexCount: tier2_42573?.vertices.length,
    newPackage42573VertexCount: new_42573?.vertices.length,
    crossTierSeamGapM: Number(minGap.toFixed(3)),
  };
  console.log(JSON.stringify(RESULTS.akranes, null, 1));
}

// ======================================================================
// §3-5 Snæfellsnes network: pairwise + the four named crossings
// ======================================================================
console.log("\n--- §3-5 Snæfellsnes network ---");
{
  const pairs = [
    ["borgarnes", "stykkisholmur"], ["borgarnes", "grundarfjordur"], ["borgarnes", "olafsvik"],
    ["stykkisholmur", "grundarfjordur"], ["stykkisholmur", "olafsvik"], ["grundarfjordur", "olafsvik"],
    ["akranes", "borgarnes"],
  ];
  const pairResults = {};
  for (const [a, b] of pairs) pairResults[`${a}|${b}`] = reportPair(graph, a, approachPoints[a], b, approachPoints[b]);
  RESULTS.snaefellsnesPairwiseKm = pairResults;

  function exclude(idferills) { return buildGraph(whitelisted.filter((l) => !idferills.includes(l.idferill))); }
  const p574 = lines.filter((l) => l.vegnr === "574").map((l) => l.idferill);
  const p54 = lines.filter((l) => l.vegnr === "54").map((l) => l.idferill);
  const p56 = lines.filter((l) => l.vegnr === "56").map((l) => l.idferill);
  const p55 = lines.filter((l) => l.vegnr === "55").map((l) => l.idferill);
  RESULTS.fourCrossingsPieceCounts = { "574_coastal": p574.length, "54_frodarheidi": p54.length, "56_vatnaleid": p56.length, "55_heydalsvegur": p55.length };

console.log("\nÓlafsvík<->Borgarnes alternatives:");
  const frodarheidiOnlyIds = p54.filter((id) => lines.find((l) => l.idferill === id)?.name === "Fróðárheiði");
  const grundarfjordurVatnaleidIds = lines.filter((l) => l.name === "Grundarfjörður-Vatnaleið").map((l) => l.idferill);
  const olvBorgFrodarheidi = reportPair(graph, "olafsvik", approachPoints.olafsvik, "borgarnes", approachPoints.borgarnes);
  // Excluding ONLY the single "Fróðárheiði" piece (not all of VEGNR 54)
  // leaves the next-shortest real alternative, which is naturally "via
  // Grundarfjörður" (an earlier, over-broad exclusion of all of VEGNR 54
  // wrongly also removed shared Vegamót-area connector pieces, giving a
  // much longer 189.3km detour -- corrected here).
  const olvBorgViaGrundarfjordur = reportPair(exclude(frodarheidiOnlyIds), "olafsvik(no-frodarheidi-only)", approachPoints.olafsvik, "borgarnes", approachPoints.borgarnes);
  // Forcing the full coastal loop (574) requires ALSO excluding the
  // Grundarfjörður-Vatnaleið shortcut, not just Fróðárheiði.
  const olvBorgPure574 = reportPair(exclude([...frodarheidiOnlyIds, ...grundarfjordurVatnaleidIds]), "olafsvik(no-frodarheidi-no-grundarfjordur-vatnaleid)", approachPoints.olafsvik, "borgarnes", approachPoints.borgarnes);
  RESULTS.olafsvikBorgarnes = { viaFrodarheidiKm: olvBorgFrodarheidi, viaGrundarfjordurKm: olvBorgViaGrundarfjordur, viaPure574CoastalKm: olvBorgPure574 };

  console.log("\nStykkishólmur/Grundarfjörður<->Borgarnes, each of the 4 named crossings forced:");
  function forceOnly(vegnrKeep) {
    const keepIds = lines.filter((l) => l.vegnr === vegnrKeep).map((l) => l.idferill);
    const otherCrossingIds = [...p574, ...p54, ...p56, ...p55].filter((id) => !keepIds.includes(id));
    return exclude(otherCrossingIds);
  }
  const crossingReport = (fromName) => ({
    via574: reportPair(forceOnly("574"), fromName, approachPoints[fromName], "borgarnes", approachPoints.borgarnes),
    via54Frodarheidi: reportPair(forceOnly("54"), fromName, approachPoints[fromName], "borgarnes", approachPoints.borgarnes),
    via56Vatnaleid: reportPair(forceOnly("56"), fromName, approachPoints[fromName], "borgarnes", approachPoints.borgarnes),
    via55Heydalsvegur: reportPair(forceOnly("55"), fromName, approachPoints[fromName], "borgarnes", approachPoints.borgarnes),
    globalShortest: reportPair(graph, fromName, approachPoints[fromName], "borgarnes", approachPoints.borgarnes),
  });
  RESULTS.stykkisholmurBorgarnesCrossings = crossingReport("stykkisholmur");
  RESULTS.grundarfjordurBorgarnesCrossings = crossingReport("grundarfjordur");

  console.log("\nBúðardalur-area seam + Stykkishólmur<->Búðardalur-seam (Skógarströnd vs via Borgarnes):");
  const budardalurRouteNative = { x: 370289.3768328927, y: 515027.06854594796 }; // existing westfjords tier0 "budardalur-route" point, for seam comparison only
  const budardalurLines = lines.filter((l) => l.name === "Búðardalur-Laugar" || l.name === "Skógstagl-Búðardalur");
  let nearestToBudardalur = Infinity, nearestVertex = null;
  for (const l of budardalurLines) for (const v of l.vertices) { const d = dist(v, budardalurRouteNative); if (d < nearestToBudardalur) { nearestToBudardalur = d; nearestVertex = v; } }
  const skogarstrondIds = lines.filter((l) => l.name === "Skógarströnd innri").map((l) => l.idferill);
  const directSkogarstrond = reportPair(graph, "stykkisholmur", approachPoints.stykkisholmur, "budardalur-seam", nearestVertex);
  const viaBorgarnes = reportPair(exclude(skogarstrondIds), "stykkisholmur(no-skogarstrond)", approachPoints.stykkisholmur, "budardalur-seam", nearestVertex);
  RESULTS.budardalurSeam = { gapToExistingWestfjordsTier0PointM: Number(nearestToBudardalur.toFixed(3)), nearestVertex };
  RESULTS.stykkisholmurBudardalur = { directViaSkogarstrondKm: directSkogarstrond, viaBorgarnesKm: viaBorgarnes };
}

// ======================================================================
// P4: existing forecast point proximity, region-restricted (the
// nationwide package's own VEGNR 1/60/61 pieces extend far beyond
// Vesturland -- an unrestricted check wrongly matched entirely unrelated,
// far-away points; corrected here with a literal Vesturland/Snæfellsnes
// bounding box, a coarse region filter, not a route-validity claim).
// ======================================================================
console.log("\n--- P4: existing forecast point coverage ---");
{
  const { RING_OPTION_POINTS } = await import(importUrl("api/_lib/winterRoute/ringOptionsRoute.js"));
  const { BRIDGE_NEW_POINTS } = await import(importUrl("api/_lib/winterRoute/bridgeRoute.js"));
  const { BUDARDALUR_HOLMAVIK_FORECAST_POINTS } = await import(importUrl("api/_lib/winterRoute/budardalurHolmavikRoute.js"));
  const { WESTFJORDS_BATCH_POINTS } = await import(importUrl("api/_lib/winterRoute/westfjordsBatchRoute.js"));
  const { WESTFJORDS_COMPLETION_POINTS } = await import(importUrl("api/_lib/winterRoute/westfjordsCompletionRoute.js"));
  const existingPointsById = new Map();
  for (const pt of [...RING_OPTION_POINTS, ...BRIDGE_NEW_POINTS, ...BUDARDALUR_HOLMAVIK_FORECAST_POINTS, ...WESTFJORDS_BATCH_POINTS, ...WESTFJORDS_COMPLETION_POINTS]) {
    if (!existingPointsById.has(pt.id)) existingPointsById.set(pt.id, pt);
  }
  const VESTURLAND_BBOX = { xMin: 260000, xMax: 375000, yMin: 415000, yMax: 520000 };
  function inBbox(v) { return v.x >= VESTURLAND_BBOX.xMin && v.x <= VESTURLAND_BBOX.xMax && v.y >= VESTURLAND_BBOX.yMin && v.y <= VESTURLAND_BBOX.yMax; }
  const regional = whitelisted.map((l) => ({ ...l, vertices: l.vertices.filter(inBbox) })).filter((l) => l.vertices.length > 0);
  const TOLERANCE_M = 2000;
  const nearHits = [];
  for (const pt of existingPointsById.values()) {
    if (typeof pt.nativeX !== "number" || typeof pt.nativeY !== "number") continue;
    let minDist = Infinity;
    for (const l of regional) for (const v of l.vertices) minDist = Math.min(minDist, Math.hypot(v.x - pt.nativeX, v.y - pt.nativeY));
    if (minDist < TOLERANCE_M) nearHits.push({ id: pt.id, nearestM: Number(minDist.toFixed(1)) });
  }
  RESULTS.existingForecastPointCoverage = { uniquePointsRepoWide: existingPointsById.size, toleranceM: TOLERANCE_M, bbox: VESTURLAND_BBOX, pointsNearCandidateLines: nearHits };
  console.log(JSON.stringify(RESULTS.existingForecastPointCoverage, null, 1));
}

fs.writeFileSync(path.join(import.meta.dirname, "measure-output.json"), JSON.stringify(RESULTS, null, 1));
console.log("\nwrote measure-output.json (single consolidated output, per P7)");
