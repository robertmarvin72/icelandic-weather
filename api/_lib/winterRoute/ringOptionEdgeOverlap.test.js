// api/_lib/winterRoute/ringOptionEdgeOverlap.test.js
//
// Ticket #493 ring-option-limit v4 (U5, F2) -- exact-range regression at
// the VERTEX-EDGE level, not the sourceId level (a sourceId-level check
// would conflate "shares the same named road" with "actually drives the
// same stretch of pavement twice"). An edge is the pair (sourceId, i)
// between native vertices i and i+1 of that line's own geometry,
// direction-independent (min/max of fromIndex/toIndex, per the approved
// prompt). Measured here, via the REAL /api/winter-route-geometry handler
// (never resolver-vs-itself) on all 8 both-offered directions (both
// orders): no single edge is ever driven twice within one route (south on
// its own, north on its own), and the edges actually shared BETWEEN south
// and north are exactly the named approach segments below -- never a
// silent, broader overlap. This corrects F2's "0 m snerting" (there is no
// such thing as a 0 m shared edge; the real Rauðavatn boundary edge is
// 1.3157 m) and adds the dedicated test v3's own cc-report had claimed but
// never actually checked in.
//
// Per the approved prompt: if a real measurement here ever disagreed with
// the figures below, the correct response is to STOP and report the
// measured difference, not to widen the comparison with an epsilon
// exception. These figures were independently re-measured against the
// real handler before this file was written and match exactly.
// @vitest-environment node
import { describe, it, expect } from "vitest";
import geometryHandler from "../../winter-route-geometry.js";
import { loadGeometryDataset } from "./geometryDataset.js";

function makeReq(from, to, option) { return { method: "GET", query: { from, to, option } }; }
function makeRes() {
  return {
    statusCode: 200, headers: {}, body: null,
    setHeader(n, v) { this.headers[n] = v; },
    status(c) { this.statusCode = c; return this; },
    json(p) { this.body = p; return this; },
    end() { return this; },
  };
}

async function getSlices(from, to, option) {
  const res = makeRes();
  await geometryHandler(makeReq(from, to, option), res);
  expect(res.body.status).toBe("geometry_only");
  return res.body.slices;
}

// (sourceId, i) for every native edge a slice actually drives, i spanning
// [min(fromIndex,toIndex), max(fromIndex,toIndex)-1] -- direction-independent,
// per the approved prompt (never distinguishes forward/reverse traversal
// of the same physical edge).
function sliceEdgeKeys(slice) {
  const lo = Math.min(slice.fromIndex, slice.toIndex);
  const hi = Math.max(slice.fromIndex, slice.toIndex);
  const keys = [];
  for (let i = lo; i < hi; i++) keys.push(`${slice.sourceId}:${i}`);
  return keys;
}
function routeEdgeKeys(slices) {
  return slices.flatMap(sliceEdgeKeys);
}
function duplicateKeys(keys) {
  const seen = new Set();
  const dups = [];
  for (const k of keys) {
    if (seen.has(k)) dups.push(k);
    seen.add(k);
  }
  return dups;
}

const dataset = loadGeometryDataset();
const linesById = new Map(dataset.lines.map((l) => [l.sourceId, l]));
function edgeLength(key) {
  const [sourceIdStr, iStr] = key.split(":");
  const line = linesById.get(Number(sourceIdStr));
  const i = Number(iStr);
  const a = line.vertices[i];
  const b = line.vertices[i + 1];
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function rangeKeys(sourceId, loVertex, hiVertex) {
  const keys = [];
  for (let i = loVertex; i < hiVertex; i++) keys.push(`${sourceId}:${i}`);
  return keys;
}

// The one real Seyðisfjörður-town approach shared by every direction that
// passes through it -- 2344 vertex 0-1, 2894 vertex 0-1, 3409 vertex 0-8,
// 3410 vertex 0-5 (24,148.86 m total).
const SEYDISFJORDUR_APPROACH_KEYS = [
  ...rangeKeys(2344, 0, 1),
  ...rangeKeys(2894, 0, 1),
  ...rangeKeys(3409, 0, 8),
  ...rangeKeys(3410, 0, 5),
];
// The one real Rauðavatn-ring boundary edge, source 1436 vertex 2-3.
const RAUDAVATN_SHARED_KEY = "1436:2";

const EXPECTED_OVERLAP = {
  "reykjavik-raudavatn|egilsstadir": { keys: [RAUDAVATN_SHARED_KEY], lengthM: 1.3157 },
  "reykjavik-raudavatn|seydisfjordur": { keys: [RAUDAVATN_SHARED_KEY, ...SEYDISFJORDUR_APPROACH_KEYS], lengthM: 24150.18 },
  "selfoss|egilsstadir": { keys: [], lengthM: 0 },
  "selfoss|seydisfjordur": { keys: SEYDISFJORDUR_APPROACH_KEYS, lengthM: 24148.86 },
};

const PAIRS = [
  ["reykjavik-raudavatn", "egilsstadir"],
  ["reykjavik-raudavatn", "seydisfjordur"],
  ["selfoss", "egilsstadir"],
  ["selfoss", "seydisfjordur"],
];

describe("Ticket #493 ring-option-limit v4 (U5) -- exact vertex-edge overlap between south and north, the 8 both-offered directions", () => {
  for (const [a, b] of PAIRS) {
    const pairKey = `${a}|${b}`;
    for (const [from, to] of [[a, b], [b, a]]) {
      it(`${from}->${to}: no edge driven twice within south or within north; south/north overlap is exactly the recorded named approach`, async () => {
        const southSlices = await getSlices(from, to, "south");
        const northSlices = await getSlices(from, to, "north");

        const southKeys = routeEdgeKeys(southSlices);
        const northKeys = routeEdgeKeys(northSlices);
        // "enginn jaðar ekinn tvisvar innan einnar leiðar" -- checked
        // separately for south and for north, never across the two.
        expect(duplicateKeys(southKeys)).toEqual([]);
        expect(duplicateKeys(northKeys)).toEqual([]);

        const southSet = new Set(southKeys);
        const northSet = new Set(northKeys);
        const overlapKeys = [...southSet].filter((k) => northSet.has(k));
        const overlapLengthM = overlapKeys.reduce((sum, k) => sum + edgeLength(k), 0);

        const expected = EXPECTED_OVERLAP[pairKey];
        // Exact equivalence on the (sourceId, edge) set -- any OTHER
        // shared edge fails this test, never an epsilon-widened pass.
        expect(overlapKeys.slice().sort()).toEqual(expected.keys.slice().sort());
        expect(overlapLengthM).toBeCloseTo(expected.lengthM, 1);
      });
    }
  }
});
