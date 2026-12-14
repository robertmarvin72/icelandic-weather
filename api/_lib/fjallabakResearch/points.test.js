// @vitest-environment node
//
// Ticket #511, N1 -- shape/range tests only. These never repeat the real
// coordinate values from points.js (even though they are now public, see
// coordinate-publication-approval.md) -- a test asserting literal lat/lon
// numbers would silently start failing the moment a point is re-surveyed,
// for no functional reason, so this only checks structure and plausible
// bounds for Iceland.
import { describe, it, expect } from "vitest";
import { FJALLABAK_RESEARCH_POINTS } from "./points.js";

describe("FJALLABAK_RESEARCH_POINTS", () => {
  it("has exactly two points", () => {
    expect(FJALLABAK_RESEARCH_POINTS).toHaveLength(2);
  });

  it("uses the approved FB-07/FB-08 ids, each exactly once", () => {
    const ids = FJALLABAK_RESEARCH_POINTS.map((p) => p.id);
    expect(new Set(ids)).toEqual(new Set(["FB-07", "FB-08"]));
    expect(ids.length).toBe(new Set(ids).size);
  });

  it("every point has only id/lat/lon -- no elevation/track/GPX/other fields", () => {
    for (const p of FJALLABAK_RESEARCH_POINTS) {
      expect(Object.keys(p).sort()).toEqual(["id", "lat", "lon"]);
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
});
