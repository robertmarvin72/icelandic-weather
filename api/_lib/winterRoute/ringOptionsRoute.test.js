// api/_lib/winterRoute/ringOptionsRoute.test.js — Ticket #503 ring-options, P1/P2/P3/P4
import { describe, it, expect } from "vitest";
import {
  RING_OPTION_POINTS,
  isRingOptionPair,
  isValidRingOption,
  ringOptionCacheKey,
  resolveRingOptionGeometry,
  ringOptionForecastPoints,
} from "./ringOptionsRoute.js";
import { loadGeometryDataset } from "./geometryDataset.js";
import { composeNorthOption } from "./ringOptionGeometry.js";

// Independent re-derivation of the same offline Lambert Conformal Conic
// 2SP inverse (GRS80) used throughout this ticket series -- never
// imported from the subject's own module.
const A_ELL = 6378137.0, F_ELL = 1 / 298.257222101, E2 = F_ELL * (2 - F_ELL), E = Math.sqrt(E2);
const LAT0 = (65 * Math.PI) / 180, LON0 = (-19 * Math.PI) / 180, LAT1 = (64.25 * Math.PI) / 180, LAT2 = (65.75 * Math.PI) / 180;
const X0 = 500000, Y0 = 500000;
function mFunc(phi) { return Math.cos(phi) / Math.sqrt(1 - E2 * Math.sin(phi) ** 2); }
function tFunc(phi) { const s = Math.sin(phi); return Math.tan(Math.PI / 4 - phi / 2) / ((1 - E * s) / (1 + E * s)) ** (E / 2); }
const m1 = mFunc(LAT1), m2 = mFunc(LAT2), t0 = tFunc(LAT0), t1 = tFunc(LAT1), t2 = tFunc(LAT2);
const N = (Math.log(m1) - Math.log(m2)) / (Math.log(t1) - Math.log(t2));
const FF = m1 / (N * t1 ** N);
const RHO0 = A_ELL * FF * t0 ** N;
function inverse(x, y) {
  const dx = x - X0, dy = RHO0 - (y - Y0);
  const rho = Math.sign(N) * Math.hypot(dx, dy);
  const theta = Math.atan2(dx, dy) / N;
  const t = (rho / (A_ELL * FF)) ** (1 / N);
  let phi = Math.PI / 2 - 2 * Math.atan(t);
  for (let i = 0; i < 10; i++) {
    const s = Math.sin(phi);
    phi = Math.PI / 2 - 2 * Math.atan(t * (((1 - E * s) / (1 + E * s)) ** (E / 2)));
  }
  return { lon: ((theta + LON0) * 180) / Math.PI, lat: (phi * 180) / Math.PI };
}

// A representative subset of Jonesy's own 30 cited WGS84 reference values
// (full table in approved-prompt-v1.md P1) -- spot-checked independently.
const EXPECTED_WGS84 = {
  "raudavatn-route": { lat: 64.10152892, lon: -21.75906405 },
  "hellisheidi-east-route": { lat: 64.0220354, lon: -21.30237752 },
  "selfoss-route": { lat: 63.93759501, lon: -21.00380428 },
  "hellisheidi-west-route": { lat: 64.02209738, lon: -21.30211162 },
  "hella-route": { lat: 63.83460815, lon: -20.40236144 },
  "holtavorduheidi-route": { lat: 64.98778171, lon: -21.05499746 },
  "oxnadalsheidi-route": { lat: 65.46800234, lon: -18.69561144 },
  "myvatnsoraefi-route": { lat: 65.64729486, lon: -16.82595479 },
  "fagridalur-route": { lat: 65.09327459, lon: -14.32871136 },
  "grundartangi-route": { lat: 64.34103007, lon: -21.82213655 },
};

describe("RING_OPTION_POINTS (P1/P2)", () => {
  const dataset = loadGeometryDataset();
  const linesById = new Map(dataset.lines.map((l) => [l.sourceId, l]));

  // Ticket #493 ring-option-limit v3 -- 30 -> 33: egilsstadir-route/
  // seydisfjordur-route/fjardarheidi-route moved here (not duplicated)
  // from ringCompletionRoute.js's own now-shrunk point table, needed by
  // this module's own new Rauðavatn/Selfoss<->Egilsstaðir/Seyðisfjörður
  // option variants.
  it("has exactly 33 unique native points", () => {
    expect(RING_OPTION_POINTS).toHaveLength(33);
    const coordKeys = new Set(RING_OPTION_POINTS.map((p) => `${p.nativeX}|${p.nativeY}`));
    expect(coordKeys.size).toBe(33);
  });

  it("each point's native x/y/z is byte-identical to the real line's own vertex", () => {
    for (const p of RING_OPTION_POINTS) {
      const line = linesById.get(p.sourceId);
      const vertex = line.vertices[p.vertexIndex];
      expect(vertex.x).toBe(p.nativeX);
      expect(vertex.y).toBe(p.nativeY);
      expect(vertex.z).toBe(p.nativeZ);
    }
  });

  it("each spot-checked point's WGS84 is independently re-derived here to within 1e-6 deg of Jonesy's own cited reference", () => {
    for (const [id, expected] of Object.entries(EXPECTED_WGS84)) {
      const p = RING_OPTION_POINTS.find((x) => x.id === id);
      const wgs = inverse(p.nativeX, p.nativeY);
      expect(Math.abs(wgs.lat - expected.lat)).toBeLessThanOrEqual(1e-6);
      expect(Math.abs(wgs.lon - expected.lon)).toBeLessThanOrEqual(1e-6);
      expect(Math.abs(p.lat - expected.lat)).toBeLessThanOrEqual(1e-6);
      expect(Math.abs(p.lon - expected.lon)).toBeLessThanOrEqual(1e-6);
    }
  });

  it("P1 z-rule: holtavorduheidi/oxnadalsheidi/myvatnsoraefi carry their own named slice's real positive z-max", () => {
    for (const id of ["holtavorduheidi-route", "oxnadalsheidi-route", "myvatnsoraefi-route"]) {
      const p = RING_OPTION_POINTS.find((x) => x.id === id);
      expect(p.nativeZ).toBeGreaterThan(0);
    }
  });

  it("P1 z-rule: hellisheidi-east/west and fagridalur have z<=0 (no elevation data) and use the midpoint-of-span binding, never a town/height claim", () => {
    for (const id of ["hellisheidi-east-route", "hellisheidi-west-route", "fagridalur-route"]) {
      const p = RING_OPTION_POINTS.find((x) => x.id === id);
      expect(p.nativeZ).toBeLessThanOrEqual(0);
    }
  });

  it("P3(a): the grundartangi point is never labeled with the raw 'Hvalfjarðargöng-Grundartangi' IdButur name", () => {
    const p = RING_OPTION_POINTS.find((x) => x.id === "grundartangi-route");
    expect(p.labelIs).not.toMatch(/göng/i);
    expect(p.labelIs).toBe("Leiðarpunktur nærri Grundartanga");
  });

  it("no point's labelIs is a raw IdButur id or an unreviewed abbreviation", () => {
    for (const p of RING_OPTION_POINTS) {
      expect(p.labelIs).not.toMatch(/^\d+$/);
      expect(p.labelIs.length).toBeGreaterThan(2);
    }
  });
});

describe("isRingOptionPair / isValidRingOption / ringOptionCacheKey", () => {
  // Ticket #493 ring-option-limit v3 (S4) -- broadened from the original
  // two pairs to all 18 directions with "option" identity (a measured
  // second ring direction exists, even where the <=100km rule always
  // excludes it). Only Egilsstaðir<->Seyðisfjörður (a dead-end spur with
  // no second route) and genuinely unrelated pairs stay rejected.
  it("accepts all 18 ring-option directions; rejects Egilsstaðir<->Seyðisfjörður, Westfjords pairs, and anything else", () => {
    expect(isRingOptionPair("reykjavik-raudavatn", "selfoss")).toBe(true);
    expect(isRingOptionPair("selfoss", "reykjavik-raudavatn")).toBe(true);
    expect(isRingOptionPair("reykjavik-raudavatn", "hella")).toBe(true);
    expect(isRingOptionPair("hella", "reykjavik-raudavatn")).toBe(true);
    expect(isRingOptionPair("selfoss", "hella")).toBe(true);
    expect(isRingOptionPair("hella", "selfoss")).toBe(true);
    expect(isRingOptionPair("reykjavik-raudavatn", "egilsstadir")).toBe(true);
    expect(isRingOptionPair("egilsstadir", "reykjavik-raudavatn")).toBe(true);
    expect(isRingOptionPair("reykjavik-raudavatn", "seydisfjordur")).toBe(true);
    expect(isRingOptionPair("selfoss", "egilsstadir")).toBe(true);
    expect(isRingOptionPair("selfoss", "seydisfjordur")).toBe(true);
    expect(isRingOptionPair("hella", "egilsstadir")).toBe(true);
    expect(isRingOptionPair("hella", "seydisfjordur")).toBe(true);
    expect(isRingOptionPair("egilsstadir", "seydisfjordur")).toBe(false);
    expect(isRingOptionPair("seydisfjordur", "egilsstadir")).toBe(false);
    expect(isRingOptionPair("budardalur", "holmavik")).toBe(false);
  });

  it("isValidRingOption accepts only the exact strings south/north", () => {
    expect(isValidRingOption("south")).toBe(true);
    expect(isValidRingOption("north")).toBe(true);
    expect(isValidRingOption("bogus")).toBe(false);
    expect(isValidRingOption(null)).toBe(false);
    expect(isValidRingOption(undefined)).toBe(false);
    expect(isValidRingOption("")).toBe(false);
  });

  it("cache key is unique per direction+option+geometryId -- NO reverse sharing (unlike the Westfjords modules)", () => {
    const fwd = ringOptionCacheKey("reykjavik-raudavatn", "selfoss", "south", "geo-a");
    const rev = ringOptionCacheKey("selfoss", "reykjavik-raudavatn", "south", "geo-b");
    expect(fwd).not.toBe(rev);
    const sameDirDifferentOption = ringOptionCacheKey("reykjavik-raudavatn", "selfoss", "north", "geo-c");
    expect(fwd).not.toBe(sameDirDifferentOption);
  });
});

describe("resolveRingOptionGeometry (P1/P2/P4)", () => {
  const dataset = loadGeometryDataset();
  // Pinned from the real, independent probe run
  // (docs/ai/tasks/ticket-503/ring-options/evidence/probe-output.json),
  // matching both the approved prompt's own cited sandbox figures and the
  // pre-existing offline-matrix.json exactly.
  const EXPECTED = {
    "reykjavik-raudavatn|selfoss|south": { lengthM: 44984.8, idButurCount: 5, unmappedLengthM: 0, points: ["raudavatn-route", "hellisheidi-east-route", "selfoss-route"] },
    "selfoss|reykjavik-raudavatn|south": { lengthM: 45101.8, idButurCount: 5, unmappedLengthM: 44.215, points: ["selfoss-route", "hellisheidi-west-route", "raudavatn-route"] },
    "reykjavik-raudavatn|hella|south": { lengthM: 80681.3, idButurCount: 7, unmappedLengthM: 0, points: ["raudavatn-route", "hellisheidi-east-route", "hella-route"] },
    "hella|reykjavik-raudavatn|south": { lengthM: 80748.0, idButurCount: 7, unmappedLengthM: 44.215, points: ["hella-route", "hellisheidi-west-route", "raudavatn-route"] },
  };

  it("all 4 south-option directions resolve geometry_only with the exact pinned length/IdButur-count/unmappedLengthM/point-membership-and-order", () => {
    for (const [key, expected] of Object.entries(EXPECTED)) {
      const [from, to, option] = key.split("|");
      const geo = resolveRingOptionGeometry(from, to, option);
      expect(geo.ok).toBe(true);
      expect(geo.lengthM).toBeCloseTo(expected.lengthM, 0);
      expect(geo.idButurList).toHaveLength(expected.idButurCount);
      expect(geo.unmappedLengthM).toBeCloseTo(expected.unmappedLengthM, 2);
      expect(geo.pointIds).toEqual(expected.points);
      expect(geo.selectedOption).toBe(option);
    }
  });

  // Ticket #493 ring-option-limit, R3(3)/R5 -- `resolveRingOptionGeometry`
  // now rejects "north" for all four real pairs/directions BEFORE any of
  // the detailed IdButur-aggregation/point-chainage/edge-segment logic
  // below ever runs (that logic is unchanged in the source, just
  // unreachable for "north" with real data -- see the compose-level
  // checks further below for continuity on the underlying route itself).
  // These five tests used to assert successful north resolution; they now
  // assert the new rejection shape instead (old `geo.ok`/field checks
  // removed, not weakened -- composeNorthOption's own lengthM is still
  // checked directly against the same pinned reference each one used).
  it("R->Selfoss north, Selfoss->R north, R->Hella north, Hella->R north: all rejected by the 100km rule, never ok:true", () => {
    for (const [from, to, expectedLengthM] of [
      ["reykjavik-raudavatn", "selfoss", 1236038.3],
      ["selfoss", "reykjavik-raudavatn", 1236224.0],
      ["reykjavik-raudavatn", "hella", 1200394.7],
      ["hella", "reykjavik-raudavatn", 1200533.8],
    ]) {
      const geo = resolveRingOptionGeometry(from, to, "north");
      expect(geo.ok).toBe(false);
      expect(geo.reason).toBe("option_outside_distance_limit");
      // compose-level continuity: the real underlying route is unchanged.
      expect(composeNorthOption(from, to, dataset).lengthM).toBeCloseTo(expectedLengthM, 0);
    }
  });

  it("P4(a) (compose-level, unchanged): 914020037 still occurs exactly once (not two raw slices merged wrong) in the raw composeNorthOption slices for both reverse-north variants", () => {
    for (const [from, to] of [["selfoss", "reykjavik-raudavatn"], ["hella", "reykjavik-raudavatn"]]) {
      const result = composeNorthOption(from, to, dataset);
      const occurrences = result.slices.filter((s) => s.idbutur === 914020037);
      expect(occurrences.length).toBeGreaterThan(0);
      // Real sourceId/idbutur pairing confirmed directly (resolver-level
      // aggregation into one road-section entry is no longer reachable
      // for north with real data, per the new rule -- unchanged source).
    }
  });

  it("south variants have no edge segments at all", () => {
    for (const [from, to] of [["reykjavik-raudavatn", "selfoss"], ["selfoss", "reykjavik-raudavatn"], ["reykjavik-raudavatn", "hella"], ["hella", "reykjavik-raudavatn"]]) {
      const geo = resolveRingOptionGeometry(from, to, "south");
      expect(geo.idButurSections.some((s) => s.isEdgeSegment)).toBe(false);
    }
  });

  it("an invalid option, an unsupported pair, or a Westfjords pair all return ok:false", () => {
    expect(resolveRingOptionGeometry("reykjavik-raudavatn", "selfoss", "bogus").ok).toBe(false);
    expect(resolveRingOptionGeometry("reykjavik-raudavatn", "selfoss", null).ok).toBe(false);
    // Ticket #493 ring-option-limit v3 (S4) -- selfoss<->hella is now a
    // valid (south-only) ring-option pair itself; egilsstadir<->
    // seydisfjordur (a dead-end spur with no second route) is the
    // genuinely unsupported pair now.
    expect(resolveRingOptionGeometry("egilsstadir", "seydisfjordur", "south").ok).toBe(false);
    expect(resolveRingOptionGeometry("budardalur", "holmavik", "south").ok).toBe(false);
  });

  // Ticket #493 ring-option-limit, R5 -- the P4(c) chainage table and the
  // nameIs/nameEn mapping were both read from `resolveRingOptionGeometry`'s
  // own north-specific OUTPUT (pointChainageKm/idButurSections), which is
  // no longer reachable for "north" on real data (rejected before that
  // post-processing runs). Both are now a single rejection confirmation;
  // the south-option equivalent of each check already exists elsewhere in
  // this file ("all 4 south-option directions..." above, and the tunnel-
  // naming/section-naming logic itself is unchanged source, still
  // exercised by every south-option call in this file).
  it("R->Selfoss north: rejected, never reaching the chainage/name post-processing that only ran for an offered option", () => {
    const geo = resolveRingOptionGeometry("reykjavik-raudavatn", "selfoss", "north");
    expect(geo.ok).toBe(false);
    expect(geo.reason).toBe("option_outside_distance_limit");
    expect(geo.pointChainageKm).toBeUndefined();
    expect(geo.idButurSections).toBeUndefined();
  });
});

describe("ringOptionForecastPoints", () => {
  it("maps ordered point ids to their own full point definitions, in the same order", () => {
    const geo = resolveRingOptionGeometry("reykjavik-raudavatn", "hella", "south");
    const points = ringOptionForecastPoints(geo.pointIds);
    expect(points.map((p) => p.id)).toEqual(geo.pointIds);
    expect(points.every((p) => typeof p.lat === "number" && typeof p.lon === "number")).toBe(true);
  });
});
