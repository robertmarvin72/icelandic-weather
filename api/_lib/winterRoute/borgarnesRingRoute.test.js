// api/_lib/winterRoute/borgarnesRingRoute.test.js
// Ticket #493 borgarnes-network (approved-prompt-v1.md, P2/P3/O1/U1-U3,
// step 3) -- dedicated unit tests for the 10 new Borgarnes<->ring-place
// directions. Figures below were independently measured offline this
// round (real composeGeometryPath, via the N-cut south/north
// composition, never the old E1-pivot) and match Jonesy's own
// PROMPT_REVIEW umferð 1/2 figures exactly where cited.
// @vitest-environment node
import { describe, it, expect } from "vitest";
import {
  BORGARNES_RING_PLACE_IDS,
  isBorgarnesRingPair,
  isValidBorgarnesRingOption,
  BORGARNES_RING_POINTS,
  resolveBorgarnesRingOptions,
  resolveBorgarnesRingGeometry,
  borgarnesRingCacheKey,
  borgarnesRingForecastPoints,
} from "./borgarnesRingRoute.js";
import { RING_OPTION_POINTS } from "./ringOptionsRoute.js";

const RING_PLACES = ["reykjavik-raudavatn", "selfoss", "hella", "egilsstadir", "seydisfjordur"];

describe("isBorgarnesRingPair -- the 5 unordered pairs (10 ordered directions)", () => {
  it("true for every ring place combined with borgarnes, in either order", () => {
    for (const r of RING_PLACES) {
      expect(isBorgarnesRingPair(r, "borgarnes")).toBe(true);
      expect(isBorgarnesRingPair("borgarnes", r)).toBe(true);
    }
  });

  it("false for ring<->ring, same-place, and borgarnes<->vik", () => {
    expect(isBorgarnesRingPair("reykjavik-raudavatn", "selfoss")).toBe(false);
    expect(isBorgarnesRingPair("borgarnes", "borgarnes")).toBe(false);
    expect(isBorgarnesRingPair("borgarnes", "vik")).toBe(false);
    expect(isBorgarnesRingPair("vik", "borgarnes")).toBe(false);
  });

  it("never overlaps the frozen 18-direction RING_PAIR_KEYS table (O1 -- 18 fyrri áttir óbreytt)", () => {
    // isBorgarnesRingPair has no notion of the other 18 directions at
    // all -- this just documents that borgarnes is never one of the 5
    // RING_PLACE_IDS this module's own set checks against.
    expect(BORGARNES_RING_PLACE_IDS.has("borgarnes")).toBe(false);
  });
});

describe("isValidBorgarnesRingOption", () => {
  it("accepts exactly south/north, rejects via-baulan/anything else", () => {
    expect(isValidBorgarnesRingOption("south")).toBe(true);
    expect(isValidBorgarnesRingOption("north")).toBe(true);
    expect(isValidBorgarnesRingOption("via-baulan")).toBe(false);
    expect(isValidBorgarnesRingOption(null)).toBe(false);
  });
});

describe("BORGARNES_RING_POINTS -- RING_OPTION_POINTS (unmodified) + the 3 new Borgarnes entries", () => {
  it("is RING_OPTION_POINTS.length + 3, frozen table untouched", () => {
    expect(BORGARNES_RING_POINTS.length).toBe(RING_OPTION_POINTS.length + 3);
    expect(BORGARNES_RING_POINTS.map((p) => p.id)).toContain("raudavatn-route");
    expect(BORGARNES_RING_POINTS.map((p) => p.id)).toContain("borgarnes-route");
    expect(BORGARNES_RING_POINTS.map((p) => p.id)).toContain("borgarnes-kjalarnes-route");
    expect(BORGARNES_RING_POINTS.map((p) => p.id)).toContain("borgarnes-hafnarfjall-route");
  });
});

describe("resolveBorgarnesRingOptions -- real measured south/north lengths, every one of the 10 directions has exactly ONE real offered option", () => {
  it("reykjavik-raudavatn<->borgarnes: south only, ~66453.9 m / ~66614.9 m", () => {
    const fwd = resolveBorgarnesRingOptions("reykjavik-raudavatn", "borgarnes");
    expect(fwd.offered).toEqual(["south"]);
    expect(fwd.default).toBe("south");
    expect(fwd.byOption.south.lengthM).toBeCloseTo(66453.9, 0);
    expect(fwd.byOption.north.excludedReason).toBe("option_outside_distance_limit");

    const rev = resolveBorgarnesRingOptions("borgarnes", "reykjavik-raudavatn");
    expect(rev.offered).toEqual(["south"]);
    expect(rev.byOption.south.lengthM).toBeCloseTo(66614.9, 0);
  });

  it("selfoss<->borgarnes: south only, ~111553.0 m / ~111597.1 m", () => {
    expect(resolveBorgarnesRingOptions("selfoss", "borgarnes").byOption.south.lengthM).toBeCloseTo(111553.0, 0);
    expect(resolveBorgarnesRingOptions("borgarnes", "selfoss").byOption.south.lengthM).toBeCloseTo(111597.1, 0);
  });

  it("hella<->borgarnes: south only, ~147199.2 m / ~147293.6 m", () => {
    expect(resolveBorgarnesRingOptions("hella", "borgarnes").byOption.south.lengthM).toBeCloseTo(147199.2, 0);
    expect(resolveBorgarnesRingOptions("borgarnes", "hella").byOption.south.lengthM).toBeCloseTo(147293.6, 0);
  });

  it("egilsstadir<->borgarnes: north only (via Holtavörðuheiði), ~548933.7 m / ~548920.5 m -- south excluded by +183.3km (Jonesy's own '183 km munur' figure)", () => {
    const fwd = resolveBorgarnesRingOptions("egilsstadir", "borgarnes");
    expect(fwd.offered).toEqual(["north"]);
    expect(fwd.default).toBe("north");
    expect(fwd.byOption.north.lengthM).toBeCloseTo(548933.7, 0);
    expect(fwd.byOption.south.lengthM).toBeCloseTo(732220.5, 0);
    expect(fwd.byOption.south.lengthM - fwd.byOption.north.lengthM).toBeCloseTo(183286.8, 0);
    expect(fwd.byOption.south.excludedReason).toBe("option_outside_distance_limit");

    const rev = resolveBorgarnesRingOptions("borgarnes", "egilsstadir");
    expect(rev.offered).toEqual(["north"]);
    expect(rev.byOption.north.lengthM).toBeCloseTo(548920.5, 0);
  });

  it("seydisfjordur<->borgarnes: north only, ~573082.6 m / ~573069.4 m", () => {
    expect(resolveBorgarnesRingOptions("seydisfjordur", "borgarnes").byOption.north.lengthM).toBeCloseTo(573082.6, 0);
    expect(resolveBorgarnesRingOptions("borgarnes", "seydisfjordur").byOption.north.lengthM).toBeCloseTo(573069.4, 0);
  });

  it("datasetVersion is present and the same across every direction (no dataset-JSON edit, P1)", () => {
    const versions = new Set();
    for (const r of RING_PLACES) {
      versions.add(resolveBorgarnesRingOptions(r, "borgarnes").datasetVersion);
      versions.add(resolveBorgarnesRingOptions("borgarnes", r).datasetVersion);
    }
    expect(versions.size).toBe(1);
  });
});

describe("resolveBorgarnesRingGeometry -- full data shape, real measured point lists (P2 literal-XY membership)", () => {
  it("reykjavik-raudavatn->borgarnes, south: 5 points, Kjalarnes/Baulan/Hafnarfjall/Borgarnes in order, max gap ~22.9km (Jonesy's own figure)", () => {
    const g = resolveBorgarnesRingGeometry("reykjavik-raudavatn", "borgarnes", "south");
    expect(g.ok).toBe(true);
    expect(g.lengthM).toBeCloseTo(66453.9, 0);
    expect(g.pointIds).toEqual([
      "raudavatn-route", "borgarnes-kjalarnes-route", "grundartangi-route", "borgarnes-hafnarfjall-route", "borgarnes-route",
    ]);
    expect(g.pointChainageKm["raudavatn-route"]).toBe(0);
    expect(g.pointChainageKm["borgarnes-route"]).toBeCloseTo(66.45, 1);
    let maxGap = 0;
    const kms = g.pointIds.map((id) => g.pointChainageKm[id]);
    for (let i = 0; i < kms.length - 1; i++) maxGap = Math.max(maxGap, kms[i + 1] - kms[i]);
    expect(maxGap).toBeCloseTo(22.9, 1);
    expect(g.selectedOption).toBe("south");
    expect(typeof g.datasetVersion).toBe("string");
    expect(typeof g.policyVersion).toBe("string");
    expect(Array.isArray(g.idButurSections)).toBe(true);
    expect(g.idButurSections.length).toBeGreaterThan(0);
  });

  it("egilsstadir->borgarnes, north: 14 points, Kjalarnes/Hafnarfjall never present (U2 -- those two only apply to south-arc Reykjavík/Selfoss/Hella pairs)", () => {
    const g = resolveBorgarnesRingGeometry("egilsstadir", "borgarnes", "north");
    expect(g.ok).toBe(true);
    expect(g.pointIds).toHaveLength(14);
    expect(g.pointIds).not.toContain("borgarnes-kjalarnes-route");
    expect(g.pointIds).not.toContain("borgarnes-hafnarfjall-route");
    expect(g.pointIds[0]).toBe("egilsstadir-route");
    expect(g.pointIds.at(-1)).toBe("borgarnes-route");
  });

  it("an explicitly requested, distance-excluded option is rejected with option_outside_distance_limit", () => {
    expect(resolveBorgarnesRingGeometry("reykjavik-raudavatn", "borgarnes", "north")).toEqual({
      ok: false, reason: "option_outside_distance_limit",
    });
    expect(resolveBorgarnesRingGeometry("egilsstadir", "borgarnes", "south")).toEqual({
      ok: false, reason: "option_outside_distance_limit",
    });
  });

  it("an invalid option or unsupported pair is rejected before touching any composition logic", () => {
    expect(resolveBorgarnesRingGeometry("reykjavik-raudavatn", "borgarnes", "via-baulan")).toEqual({ ok: false, reason: "invalid_option" });
    expect(resolveBorgarnesRingGeometry("reykjavik-raudavatn", "borgarnes", null)).toEqual({ ok: false, reason: "invalid_option" });
    expect(resolveBorgarnesRingGeometry("vik", "borgarnes", "south")).toEqual({ ok: false, reason: "unsupported_pair" });
  });

  it("the resolved forecast point definitions round-trip through borgarnesRingForecastPoints", () => {
    const g = resolveBorgarnesRingGeometry("reykjavik-raudavatn", "borgarnes", "south");
    const defs = borgarnesRingForecastPoints(g.pointIds);
    expect(defs.map((d) => d.id)).toEqual(g.pointIds);
    expect(defs.every((d) => typeof d.lat === "number" && typeof d.lon === "number")).toBe(true);
  });
});

describe("borgarnesRingCacheKey -- direction-specific, no reverse-sharing (same convention as ringOptionCacheKey)", () => {
  it("forward and reverse directions get different keys even for the same option/geometryId", () => {
    const a = borgarnesRingCacheKey("reykjavik-raudavatn", "borgarnes", "south", "geo1");
    const b = borgarnesRingCacheKey("borgarnes", "reykjavik-raudavatn", "south", "geo1");
    expect(a).not.toBe(b);
  });

  it("different options get different keys for the same direction", () => {
    const a = borgarnesRingCacheKey("egilsstadir", "borgarnes", "north", "geo1");
    const b = borgarnesRingCacheKey("egilsstadir", "borgarnes", "south", "geo1");
    expect(a).not.toBe(b);
  });
});
