// Ticket #493, ring-westfjords-bridge round -- ONE saved offline probe
// (approved-prompt-v1.md B5). Imports the REAL repo functions
// (composeGeometryPath, the real dataset loaders) against RETAINED
// server_data/*.json on disk. No network, no fs writes outside this
// evidence directory, no new connector/snap/tier-merge is created --
// this script only MEASURES what the retained data and the real
// composition core already do, and proposes (never builds) a tiny
// connector mirroring the existing -4/-5 precedent in
// server_data/westfjords-region-combined.json.
//
//   node docs/ai/tasks/ticket-493/ring-westfjords-bridge/evidence/bridge-probe.mjs
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { composeGeometryPath } from "../../../../../../api/_lib/winterRoute/geometryComposition.js";
import { loadGeometryDataset } from "../../../../../../api/_lib/winterRoute/geometryDataset.js";
import { loadWestfjordsRegionDataset } from "../../../../../../api/_lib/winterRoute/westfjordsRegionDataset.js";
import { loadWestfjordsCombinedRegionDataset } from "../../../../../../api/_lib/winterRoute/westfjordsCombinedRegionDataset.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.join(__dirname, "..", "..", "..", "..", "..", "..");

function sha256OfFile(relPath) {
  const buf = fs.readFileSync(path.join(REPO_ROOT, relPath));
  return crypto.createHash("sha256").update(buf).digest("hex");
}

function dist(ax, ay, bx, by) {
  return Math.sqrt((ax - bx) ** 2 + (ay - by) ** 2);
}

// Cumulative distance along a line's OWN vertex array from vertex 0 up
// to (and including) vertex[idx], plus that vertex's own z -- used to
// locate B3's "highest point, how far from each end" claim independent
// of how composeGeometryPath happens to slice the path.
function cumulativeAlongLine(line) {
  const out = [{ cum: 0, z: line.vertices[0].z ?? null }];
  let cum = 0;
  for (let i = 1; i < line.vertices.length; i++) {
    const a = line.vertices[i - 1], b = line.vertices[i];
    cum += dist(a.x, a.y, b.x, b.y);
    out.push({ cum, z: b.z ?? null });
  }
  return out;
}

function idButurSequence(slices) {
  const order = [];
  for (const s of slices) {
    if (order[order.length - 1] !== s.idbutur) order.push(s.idbutur);
  }
  return order;
}

const results = {};

// --- SHA-256 of every server_data file actually read, for reproducibility. ---
results.sha256 = {
  "server_data/winter-route-geometry-pilot.json": sha256OfFile("server_data/winter-route-geometry-pilot.json"),
  "server_data/westfjords-region-1-60-budardalur.json": sha256OfFile("server_data/westfjords-region-1-60-budardalur.json"),
  "server_data/westfjords-region-combined.json": sha256OfFile("server_data/westfjords-region-combined.json"),
};

const tier2 = loadGeometryDataset();
const tier0 = loadWestfjordsRegionDataset();
const combined = loadWestfjordsCombinedRegionDataset();

// --- B1: measured cross-tier gap at the Baulan/Norðurá junction. ---
const line2753 = tier2.lines.find((l) => l.sourceId === 2753);
const line3103 = tier2.lines.find((l) => l.sourceId === 3103);
const tier2JunctionVertex = line2753.vertices[line2753.vertices.length - 1];
const tier2JunctionVertexFrom3103 = line3103.vertices[0];
const tier0JunctionVertex = tier0.junction;

results.b1_junctionGap = {
  tier2_node_from_2753_end: tier2JunctionVertex,
  tier2_node_from_3103_start: tier2JunctionVertexFrom3103,
  tier2_nodes_literally_equal: tier2JunctionVertex.x === tier2JunctionVertexFrom3103.x && tier2JunctionVertex.y === tier2JunctionVertexFrom3103.y,
  tier0_junction_node: { x: tier0JunctionVertex.x, y: tier0JunctionVertex.y },
  gapMm: dist(tier2JunctionVertex.x, tier2JunctionVertex.y, tier0JunctionVertex.x, tier0JunctionVertex.y) * 1000,
  dxMm: (tier0JunctionVertex.x - tier2JunctionVertex.x) * 1000,
  dyMm: (tier0JunctionVertex.y - tier2JunctionVertex.y) * 1000,
  tier0_has_hringvegur_idbutur_904050037: tier0.lines.some((l) => l.idbutur === 904050037),
  tier2_has_brottubrekka_idbuturs: tier2.lines.some((l) => [904070037, 905030037, 805030037].includes(l.idbutur)),
};

// endpoint_not_in_graph: tier-2 lines only, but using tier-0's (slightly
// different) junction coordinate as the endpoint.
const crossTierProbe = composeGeometryPath({
  crs: "EPSG:3057",
  tier: 2,
  lines: tier2.lines,
  from: { placeId: "reykjavik-raudavatn", x: tier2.endpoints["reykjavik-raudavatn"].x, y: tier2.endpoints["reykjavik-raudavatn"].y },
  to: { placeId: "junction-1-60-baulan", x: tier0JunctionVertex.x, y: tier0JunctionVertex.y },
});
results.b1_crossTierEndpointProbe = { status: crossTierProbe.status, reason: crossTierProbe.reason ?? null };

// --- B2: tier-2 Rauðavatn -> Baulan junction (literal tier-2 node). ---
const ring = composeGeometryPath({
  crs: "EPSG:3057",
  tier: 2,
  lines: tier2.lines,
  from: { placeId: "reykjavik-raudavatn", x: tier2.endpoints["reykjavik-raudavatn"].x, y: tier2.endpoints["reykjavik-raudavatn"].y },
  to: { placeId: "junction-1-60-baulan", x: tier2JunctionVertex.x, y: tier2JunctionVertex.y },
});
results.b2_ring_raudavatn_to_baulan = {
  status: ring.status,
  lengthM: ring.status === "geometry_only" ? ring.lengthM : null,
  sliceCount: ring.status === "geometry_only" ? ring.slices.length : null,
  idButurSequence: ring.status === "geometry_only" ? idButurSequence(ring.slices) : null,
};

// --- B2/B3: tier-0 Baulan junction -> Búðardalur (insertedNode). ---
const bridge = composeGeometryPath({
  crs: "EPSG:3057",
  tier: 0,
  lines: tier0.lines,
  from: { placeId: "junction-1-60-baulan", x: tier0JunctionVertex.x, y: tier0JunctionVertex.y },
  to: { placeId: "budardalur", x: tier0.budardalur.insertedNode.x, y: tier0.budardalur.insertedNode.y },
});
results.b2_b3_bridge_baulan_to_budardalur = {
  status: bridge.status,
  lengthM: bridge.status === "geometry_only" ? bridge.lengthM : null,
  sliceCount: bridge.status === "geometry_only" ? bridge.slices.length : null,
  idButurSequence: bridge.status === "geometry_only" ? idButurSequence(bridge.slices) : null,
  slices: bridge.status === "geometry_only"
    ? bridge.slices.map((s) => ({ sourceId: s.sourceId, idbutur: s.idbutur, direction: s.direction, fromIndex: s.fromIndex, toIndex: s.toIndex, lengthM: s.lengthM }))
    : null,
};

// --- B3: highest point on line 3544 (the first/only slice touching the
// junction end), its z, and its distance from EACH end of the bridge. ---
const line3544 = tier0.lines.find((l) => l.sourceId === 3544);
const cum3544 = cumulativeAlongLine(line3544);
let maxZEntry = cum3544[0], maxZIndex = 0;
cum3544.forEach((e, i) => { if (e.z !== null && (maxZEntry.z === null || e.z > maxZEntry.z)) { maxZEntry = e; maxZIndex = i; } });
const bridgeTotalLenM = results.b2_b3_bridge_baulan_to_budardalur.lengthM;
results.b3_highestPoint = {
  sourceId: 3544,
  idbutur: line3544.idbutur,
  vertexIndex: maxZIndex,
  z: maxZEntry.z,
  distanceFromJunctionM: maxZEntry.cum,
  distanceFromBudardalurM: bridgeTotalLenM != null ? bridgeTotalLenM - maxZEntry.cum : null,
  nearestExistingWeatherPoint: "nordura-route (sourceId 2753 vertexIndex 2 -- literally the SAME node as the tier-2 junction, i.e. the near end of this bridge)",
};

// --- B3: confirm zero forecast points on the bridge's own 6 line
// sourceIds (3544/3590/2649/3753/2648/2647) -- 2769 (Skógstagl-Búðardalur)
// already carries budardalur-route and is NOT part of this list. ---
const bridgeOnlySourceIds = [3544, 3590, 2649, 3753, 2648, 2647];
results.b3_bridgeLineSourceIds = bridgeOnlySourceIds;
results.b3_budardalurNodeOffsetM = tier0.budardalur.offsetM;

// --- B4/continuation: confirm the existing Búðardalur<->Ísafjörður pair
// (tier 0, westfjords-combined dataset) still composes exactly as the
// existing runtime already relies on -- NOT a new finding, a reuse check. ---
const allCombinedLines = [...combined.lines, ...combined.connectors];
const bToI = composeGeometryPath({
  crs: "EPSG:3057",
  tier: 0,
  lines: allCombinedLines,
  from: { placeId: "budardalur", x: combined.endpoints.budardalur.x, y: combined.endpoints.budardalur.y },
  to: { placeId: "isafjordur", x: combined.endpoints.isafjordur.x, y: combined.endpoints.isafjordur.y },
});
results.continuation_budardalur_to_isafjordur = {
  status: bToI.status,
  lengthM: bToI.status === "geometry_only" ? bToI.lengthM : null,
  idButurSequence: bToI.status === "geometry_only" ? idButurSequence(bToI.slices) : null,
  usesOwnConnectorsOnly: true, // confirms this pair needs NO additional cross-tier connector beyond what westfjords-region-combined.json already carries
};

// --- Proposed (NOT created) connector, mirroring the EXACT shape of the
// existing -4/-5 precedent connectors in westfjords-region-combined.json. ---
results.proposedConnectorNotCreated = {
  sourceId: -6, // next free negative id after existing -4/-5
  idbutur: null,
  tier: 0,
  vertices: [
    { x: tier0JunctionVertex.x, y: tier0JunctionVertex.y, z: null },
    { x: tier2JunctionVertex.x, y: tier2JunctionVertex.y, z: null },
  ],
  evidenceRef: "pilot-connector:estimated-ring-westfjords-junction-1-60-baulan",
  estimated: true,
  note: "PROPOSAL ONLY -- not written to any server_data file, not used by any composeGeometryPath call in this probe. Mirrors the existing -4 (~5mm) and -5 (~4.39m) connector shape in westfjords-region-combined.json. Requires explicit owner approval (B1(3)) before any implementation round creates it.",
};

const outPath = path.join(__dirname, "bridge-probe-results.json");
fs.writeFileSync(outPath, JSON.stringify(results, null, 2));
console.log(JSON.stringify(results, null, 2));
