// api/_lib/winterRoute/akranesRegionDataset.js
//
// Ticket #493 akranes-network (approved-prompt-v1.md, P1). Loads the new
// Akranes region runtime JSON (server_data/winter-route-akranes-region.json,
// generated offline by docs/ai/tasks/ticket-493/akranes-network/evidence/
// gen/gen-akranes-region.mjs from the three retained owner-package lines,
// IDFERILL 3797/3795/3102 -- acquired-geometry has only identifiers for
// these, never vertices, so this small region file is necessary). Tier 0,
// EPSG:3057 -- never mixed with the main tier-2 pilot dataset in a single
// composeGeometryPath call (same discipline as every Westfjords region
// module). No caching -- fresh read every call, same convention as
// loadGeometryDataset()/loadWestfjordsRegionDataset().
//
// 3797 and 3102 are digitized fork-first (vertex[0] is the shared tier-0
// fork point); 3795 is digitized in the OPPOSITE direction (vertex[0] is
// its own far end near the Hvalfjarðargöng side, vertex.at(-1) is the
// fork) -- confirmed by literal coordinate comparison when the region
// file was generated, not assumed from digitizing order. This only
// matters for which array index each named point is read from below;
// composeGeometryPath's own undirected graph search does not care about
// line vertex order.
import fs from "fs";
import path from "path";
import crypto from "crypto";

const DEFAULT_DATASET_PATH = path.join(process.cwd(), "server_data/winter-route-akranes-region.json");

const SOURCE_ID_3797 = 3797; // Akranesvegur (fork -> Akranes approach)
const SOURCE_ID_3795 = 3795; // Akrafjallsvegur að sunnan (far end -> fork; far end = J1)
const SOURCE_ID_3102 = 3102; // Norðan Akrafjalls (fork -> J2)

export function loadAkranesRegionDataset(datasetPath = DEFAULT_DATASET_PATH) {
  const raw = fs.readFileSync(datasetPath, "utf8");
  const doc = JSON.parse(raw);

  if (doc.crs !== "EPSG:3057" || doc.tier !== 0 || !Array.isArray(doc.lines) || doc.lines.length !== 3) {
    throw new Error("invalid_akranes_region_schema");
  }
  const l3797 = doc.lines.find((l) => l.sourceId === SOURCE_ID_3797);
  const l3795 = doc.lines.find((l) => l.sourceId === SOURCE_ID_3795);
  const l3102 = doc.lines.find((l) => l.sourceId === SOURCE_ID_3102);
  if (!l3797 || !l3795 || !l3102) throw new Error("invalid_akranes_region_schema");

  // P1 -- the approved Akranes approach point (source 3797 END), read
  // from the retained line's own last vertex every call, never a
  // hardcoded literal duplicate.
  const approachVertex = l3797.vertices.at(-1);
  const akranesPoint = { placeId: "akranes", x: approachVertex.x, y: approachVertex.y };
  // P2 -- J1 (3795's own far end, matched to tier-2 sourceId=42573 vertex
  // 4) and J2 (3102's own last vertex, matched to tier-2 sourceId=3802
  // vertex 3 / sourceId=3740 vertex 0), read from the retained lines.
  const j1Point = { x: l3795.vertices[0].x, y: l3795.vertices[0].y };
  const j2Point = { x: l3102.vertices.at(-1).x, y: l3102.vertices.at(-1).y };

  const canonical = JSON.stringify({ schemaVersion: doc.schemaVersion, crs: doc.crs, tier: doc.tier, lines: doc.lines });
  const regionVersion = crypto.createHash("sha256").update(canonical).digest("hex").slice(0, 16);

  return {
    crs: doc.crs,
    tier: doc.tier,
    lines: doc.lines,
    akranesPoint,
    j1Point,
    j2Point,
    source: doc.source ?? null,
    regionVersion,
  };
}
