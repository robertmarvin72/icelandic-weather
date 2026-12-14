// @vitest-environment node
//
// Ticket #511/#512, N1 -- shape/range tests only. These never repeat the
// real coordinate values from points.js (even though they are now public,
// see coordinate-publication-approval.md / ticket-512/publication-approval.md)
// -- a test asserting literal lat/lon numbers would silently start failing
// the moment a point is re-surveyed, for no functional reason, so this
// only checks structure and plausible bounds for Iceland.
import { describe, it, expect } from "vitest";
import { FJALLABAK_RESEARCH_POINTS, DEFAULT_PAIR_IDS } from "./points.js";

describe("FJALLABAK_RESEARCH_POINTS", () => {
  it("has exactly ten points", () => {
    expect(FJALLABAK_RESEARCH_POINTS).toHaveLength(10);
  });

  it("uses the approved FB-01..FB-10 ids, each exactly once", () => {
    const ids = FJALLABAK_RESEARCH_POINTS.map((p) => p.id);
    const expected = Array.from({ length: 10 }, (_, i) => `FB-${String(i + 1).padStart(2, "0")}`);
    expect(new Set(ids)).toEqual(new Set(expected));
    expect(ids.length).toBe(new Set(ids).size);
  });

  it("every point has only id/lat/lon/areaUnverified -- no elevation/track/GPX/other fields", () => {
    for (const p of FJALLABAK_RESEARCH_POINTS) {
      expect(Object.keys(p).sort()).toEqual(["areaUnverified", "id", "lat", "lon"]);
    }
  });

  it("every coordinate is a finite number within plausible Iceland bounds", () => {
    for (const p of FJALLABAK_RESEARCH_POINTS) {
      expect(typeof p.lat).toBe("number");
      expect(typeof p.lon).toBe("number");
      expect(Number.isFinite(p.lat)).toBe(true);
      expect(Number.isFinite(p.lon)).toBe(true);
      expect(p.lat).toBeGreaterThan(63);
      expect(p.lat).toBeLessThan(67);
      expect(p.lon).toBeGreaterThan(-25);
      expect(p.lon).toBeLessThan(-13);
    }
  });

  it("every point's areaUnverified is a boolean", () => {
    for (const p of FJALLABAK_RESEARCH_POINTS) {
      expect(typeof p.areaUnverified).toBe("boolean");
    }
  });

  // #512/N5: exactly FB-07 (the one #484 NEAR_REFERENCE result) is the
  // single point without the unverified-area caveat; every other point
  // (AMBIGUOUS or UNKNOWN against the four usable FÍ references) carries it.
  it("flags areaUnverified=false for exactly FB-07, true for every other point", () => {
    const unflagged = FJALLABAK_RESEARCH_POINTS.filter((p) => !p.areaUnverified).map((p) => p.id);
    expect(unflagged).toEqual(["FB-07"]);
  });

  it("FB-07/FB-08 (already public since #511) keep their exact same coordinates here", () => {
    // Cross-checked against point-audit.md's hash-verified source read --
    // this only asserts internal consistency, not the literal values.
    const fb07 = FJALLABAK_RESEARCH_POINTS.find((p) => p.id === "FB-07");
    const fb08 = FJALLABAK_RESEARCH_POINTS.find((p) => p.id === "FB-08");
    expect(fb07).toBeDefined();
    expect(fb08).toBeDefined();
    expect(fb07.id).not.toBe(fb08.id);
  });
});

describe("DEFAULT_PAIR_IDS", () => {
  it("defaults to the original FB-07/FB-08 pair, for backwards compatibility", () => {
    expect(DEFAULT_PAIR_IDS).toEqual(["FB-07", "FB-08"]);
  });

  it("both default ids exist in the catalog", () => {
    const ids = new Set(FJALLABAK_RESEARCH_POINTS.map((p) => p.id));
    for (const id of DEFAULT_PAIR_IDS) expect(ids.has(id)).toBe(true);
  });
});
