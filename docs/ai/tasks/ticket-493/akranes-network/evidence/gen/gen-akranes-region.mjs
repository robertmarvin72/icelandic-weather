// #493 akranes-network, P1 -- generates server_data/winter-route-akranes-region.json
// from the three retained owner-package lines (IDFERILL 3797/3795/3102),
// tier 0. Never a new network acquisition -- reads only the already-
// retained docs/ai/tasks/ticket-501/owner-packages-2026-11-19 package.
// Independent EPSG:4326->EPSG:3057 forward transform (GRS80, LCC 2SP),
// same constants as every sibling round's own inverse transform, self-
// checked against the known Rauðavatn ring reference point before use.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const ROOT = path.resolve(import.meta.dirname, "..", "..", "..", "..", "..", "..", "..");
const GEOJSON_PATH = "docs/ai/tasks/ticket-501/owner-packages-2026-11-19/vegagerdin-ids/Vegagerdin-faerdferlar-WGS84.geojson";
const OUT_PATH = "server_data/winter-route-akranes-region.json";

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

// Self-check against the known Rauðavatn ring reference point (RING_OPTION_POINTS).
const check = forward3057(64.10152892, -21.75906405);
const checkDx = check.x - 365522.0175, checkDy = check.y - 402772.762;
console.log("forward3057 self-check (expect ~0):", { dx: checkDx, dy: checkDy });
if (Math.abs(checkDx) > 0.01 || Math.abs(checkDy) > 0.01) throw new Error("forward3057 self-check failed");

const geojsonFull = fs.readFileSync(path.join(ROOT, GEOJSON_PATH), "utf8");
const sha256 = crypto.createHash("sha256").update(geojsonFull).digest("hex");
const geojson = JSON.parse(geojsonFull);

const NAMES = {
  3797: "Hringvegur-Akranesvegur",
  3795: "Hringvegur-Akranesvegur",
  3102: "Norðan Akrafjalls",
};

function buildLine(idferill) {
  const f = geojson.features.find((f) => f.properties.IDFERILL === idferill);
  if (!f) throw new Error(`IDFERILL ${idferill} not found`);
  const p = f.properties;
  if (p.NAKVAEMNIFERLIS !== 0) throw new Error(`IDFERILL ${idferill}: unexpected NAKVAEMNIFERLIS=${p.NAKVAEMNIFERLIS}`);
  if (p.VEGHLUTI !== 1) throw new Error(`IDFERILL ${idferill}: unexpected VEGHLUTI=${p.VEGHLUTI}`);
  const vertices = f.geometry.coordinates.map(([lon, lat, z]) => {
    const { x, y } = forward3057(lat, lon);
    return { x, y, z: z ?? 0 };
  });
  return {
    sourceId: idferill,
    idbutur: p.IDBUTUR,
    tier: 0,
    veghluti: p.VEGHLUTI,
    name: NAMES[idferill],
    vertices,
    evidenceRef: `Vegagerdin-faerdferlar-WGS84.geojson#IDFERILL=${idferill}&OBJECTID=${p.OBJECTID}&tier=0`,
  };
}

const lines = [3797, 3795, 3102].map(buildLine);

// Verify the shared tier-0 fork. 3797 and 3102 are both digitized
// FORK-FIRST (vertex[0] is the fork); 3795 is digitized in the OPPOSITE
// direction (vertex[0] is its own far end near the Hvalfjarðargöng side,
// vertex.at(-1) is the fork) -- confirmed by literal coordinate
// comparison below, not assumed from digitizing order.
const [l3797, l3795, l3102] = lines;
const fork797 = l3797.vertices[0], fork795 = l3795.vertices.at(-1), fork102 = l3102.vertices[0];
console.log("fork gap 3797<->3795 (m):", Math.hypot(fork797.x - fork795.x, fork797.y - fork795.y));
console.log("fork gap 3797<->3102 (m):", Math.hypot(fork797.x - fork102.x, fork797.y - fork102.y));

const approach = l3797.vertices.at(-1);
console.log("3797 END (Akranes approach), native:", approach);
const approachLat = 64.32768822, approachLon = -22.05256417; // approved WGS84, approach-selections.json
const approachCheck = forward3057(approachLat, approachLon);
console.log("approved-approach vs computed gap (m):", Math.hypot(approach.x - approachCheck.x, approach.y - approachCheck.y));

// J1/J2 gap checks against the real tier-2 vertices (independent of the
// region file itself -- just a sanity echo here; the real STOP-gated
// measurement happens in the resolver module / evidence script).
const pilot = JSON.parse(fs.readFileSync(path.join(ROOT, "server_data/winter-route-geometry-pilot.json"), "utf8"));
const v42573_4 = pilot.lines.find((l) => l.sourceId === 42573).vertices[4];
const v3802_3 = pilot.lines.find((l) => l.sourceId === 3802).vertices[3];
const v3740_0 = pilot.lines.find((l) => l.sourceId === 3740).vertices[0];
const j1Native = l3795.vertices[0];
const j2Native = l3102.vertices.at(-1);
console.log("J1 gap (3795 end vs tier2 42573v4), mm:", Math.hypot(j1Native.x - v42573_4.x, j1Native.y - v42573_4.y) * 1000);
console.log("J2 gap (3102 end vs tier2 3802v3), mm:", Math.hypot(j2Native.x - v3802_3.x, j2Native.y - v3802_3.y) * 1000);
console.log("J2 gap (3102 end vs tier2 3740v0), mm:", Math.hypot(j2Native.x - v3740_0.x, j2Native.y - v3740_0.y) * 1000);
console.log("tier2 3802v3 vs 3740v0 internal gap, mm:", Math.hypot(v3802_3.x - v3740_0.x, v3802_3.y - v3740_0.y) * 1000);

const doc = {
  schemaVersion: 1,
  crs: "EPSG:3057",
  tier: 0,
  source: { file: GEOJSON_PATH, sha256 },
  lines,
};

fs.writeFileSync(path.join(ROOT, OUT_PATH), JSON.stringify(doc, null, 1));
console.log("wrote", OUT_PATH);
