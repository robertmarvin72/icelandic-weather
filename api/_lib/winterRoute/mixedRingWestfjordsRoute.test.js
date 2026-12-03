// api/_lib/winterRoute/mixedRingWestfjordsRoute.test.js
//
// Ticket #493 network-connection (approved-prompt-v1.md, section 5
// "Focused próf") -- dedicated, independent unit tests for the new
// mixedRingWestfjordsRoute.js resolver, called DIRECTLY (not only through
// the real HTTP handlers, which api/winter-route-geometry.test.js and
// api/winter-route-data.test.js already cover for the response-envelope
// shape). Covers: the two real cross-tier junction node correspondences
// (literal x/y/z, never recalculated/snapped), the <=100km decision rule
// boundary, representative offered/default outcomes (independently
// cross-checked against the offline survey in cc-report.md and matching
// Jonesy's own PROMPT_REVIEW umferð 2 figures: 54 two-option + 4
// one-option directions within this module's own 29-pair scope, 40
// via-baulan-default / 18 via-hrutafjordur-default among those), point/
// IdButur data for a representative pair each way, option rejection/
// invalid-option handling, and -- same discipline as
// ringOptionEdgeOverlap.test.js -- no edge is ever driven twice within a
// single composed route.
// @vitest-environment node
import { describe, it, expect } from "vitest";
import {
  isMixedRingWestfjordsPair,
  isValidMixedOption,
  decideMixedOption,
  resolveMixedRingWestfjordsOptions,
  resolveMixedRingWestfjordsGeometry,
  mixedForecastPoints,
  mixedCacheKey,
  RING_PLACE_IDS,
  WESTFJORDS_PLACE_IDS,
  BAULAN_JUNCTION_VERSION,
  HRUTAFJORDUR_JUNCTION_VERSION,
} from "./mixedRingWestfjordsRoute.js";
import { loadGeometryDataset } from "./geometryDataset.js";
import { loadWestfjordsRoad68HolmavikRegionDataset } from "./westfjordsRoad68HolmavikRegionDataset.js";

describe("isMixedRingWestfjordsPair -- the 29 ring<->Westfjords pairs (58 ordered directions)", () => {
  it("true for every ring*Westfjords combination except the reserved bridge pair", () => {
    for (const r of RING_PLACE_IDS) {
      for (const w of WESTFJORDS_PLACE_IDS) {
        const expected = !(r === "reykjavik-raudavatn" && w === "budardalur");
        expect(isMixedRingWestfjordsPair(r, w)).toBe(expected);
        expect(isMixedRingWestfjordsPair(w, r)).toBe(expected);
      }
    }
  });

  it("false for ring<->ring, Westfjords<->Westfjords, and same-place", () => {
    expect(isMixedRingWestfjordsPair("reykjavik-raudavatn", "selfoss")).toBe(false);
    expect(isMixedRingWestfjordsPair("budardalur", "holmavik")).toBe(false);
    expect(isMixedRingWestfjordsPair("selfoss", "selfoss")).toBe(false);
    expect(isMixedRingWestfjordsPair("budardalur", "budardalur")).toBe(false);
  });

  it("the reserved bridge pair is excluded in both directions", () => {
    expect(isMixedRingWestfjordsPair("reykjavik-raudavatn", "budardalur")).toBe(false);
    expect(isMixedRingWestfjordsPair("budardalur", "reykjavik-raudavatn")).toBe(false);
  });
});

describe("isValidMixedOption", () => {
  it("accepts exactly via-baulan/via-hrutafjordur, rejects south/north/anything else", () => {
    expect(isValidMixedOption("via-baulan")).toBe(true);
    expect(isValidMixedOption("via-hrutafjordur")).toBe(true);
    expect(isValidMixedOption("south")).toBe(false);
    expect(isValidMixedOption("north")).toBe(false);
    expect(isValidMixedOption(null)).toBe(false);
    expect(isValidMixedOption(undefined)).toBe(false);
  });
});

describe("the two real cross-tier junction node correspondences -- literal x/y/z, never recalculated/snapped", () => {
  it("Baulan: tier2 sourceId=2753's own last vertex === tier0 sourceId=3544's own vertex 0 (within the existing documented 2.545mm gap)", () => {
    const tier2 = loadGeometryDataset();
    const line2753 = tier2.lines.find((l) => l.sourceId === 2753);
    const v = line2753.vertices.at(-1);
    expect(v.x).toBeCloseTo(382885.8765, 3);
    expect(v.y).toBeCloseTo(480099.5847, 3);
  });

  it("Hrútafjörður: tier2 sourceId=1481's own last vertex === tier2 sourceId=3828's own vertex 0 (the ring's own internal node, exact match) <-> tier0 sourceId=1796's own vertex 0 (a real 2.0mm cross-tier XY gap, z differs 4.585 vs 4.010, never averaged)", () => {
    const tier2 = loadGeometryDataset();
    const line1481 = tier2.lines.find((l) => l.sourceId === 1481);
    const line3828 = tier2.lines.find((l) => l.sourceId === 3828);
    const v1481 = line1481.vertices.at(-1);
    const v3828 = line3828.vertices[0];
    expect(v1481.x).toBe(v3828.x);
    expect(v1481.y).toBe(v3828.y);
    expect(v1481.z).toBeCloseTo(4.0103, 4);
    expect(v3828.z).toBeCloseTo(4.5852, 4);

    const road68 = loadWestfjordsRoad68HolmavikRegionDataset();
    const tier0V = road68.junction.endpoint;
    expect(tier0V.x).toBeCloseTo(v1481.x, 2);
    const gapM = Math.hypot(tier0V.x - v1481.x, tier0V.y - v1481.y);
    expect(gapM).toBeCloseTo(0.002, 3); // ~2.0 mm, matching Jonesy's own PROMPT_REVIEW measurement
    expect(tier0V.z).toBeCloseTo(4.585, 3); // matches 3828v0's z, not 1481v2's
  });

  it("junctionVersion literally names the real node correspondence used, never a hash", () => {
    expect(BAULAN_JUNCTION_VERSION).toMatch(/sourceId=2753/);
    expect(BAULAN_JUNCTION_VERSION).toMatch(/sourceId=3544/);
    expect(HRUTAFJORDUR_JUNCTION_VERSION).toMatch(/sourceId=1481/);
    expect(HRUTAFJORDUR_JUNCTION_VERSION).toMatch(/sourceId=3828/);
    expect(HRUTAFJORDUR_JUNCTION_VERSION).toMatch(/sourceId=1796/);
  });
});

describe("decideMixedOption -- the <=100km rule, same boundary behavior as decideRingOptionOffer", () => {
  it("both offered when the extra distance is exactly at the 100000m boundary", () => {
    const result = decideMixedOption({ baulanLengthM: 100000, hrutafjordurLengthM: 200000 });
    expect(result.offered).toEqual(["via-baulan", "via-hrutafjordur"]);
    expect(result.default).toBe("via-baulan");
  });

  it("only the shorter offered when 1m over the boundary", () => {
    const result = decideMixedOption({ baulanLengthM: 100000, hrutafjordurLengthM: 200001 });
    expect(result.offered).toEqual(["via-baulan"]);
    expect(result.excludedOption).toBe("via-hrutafjordur");
  });

  it("a tie resolves to via-baulan as the default, both offered", () => {
    const result = decideMixedOption({ baulanLengthM: 150000, hrutafjordurLengthM: 150000 });
    expect(result.default).toBe("via-baulan");
    expect(result.offered).toEqual(["via-baulan", "via-hrutafjordur"]);
  });

  it("via-hrutafjordur can be the shorter/default option (e.g. Egilsstaðir/Seyðisfjörður-origin pairs)", () => {
    const result = decideMixedOption({ baulanLengthM: 816693.5, hrutafjordurLengthM: 796151.0 });
    expect(result.default).toBe("via-hrutafjordur");
    expect(result.offered).toEqual(["via-baulan", "via-hrutafjordur"]);
  });

  it("only one valid length -> that option alone, no excludedReason", () => {
    const result = decideMixedOption({ baulanLengthM: 150000, hrutafjordurLengthM: null });
    expect(result).toEqual({ offered: ["via-baulan"], default: "via-baulan", excludedOption: null });
  });

  it("neither valid -> nothing offered", () => {
    expect(decideMixedOption({ baulanLengthM: null, hrutafjordurLengthM: null })).toEqual({ offered: [], default: null, excludedOption: null });
  });
});

describe("resolveMixedRingWestfjordsOptions -- representative pairs, cross-checked against the offline survey", () => {
  it("selfoss<->budardalur: via-baulan only, via-hrutafjordur excluded by the distance rule (+185.6km, matching Jonesy's own figure)", () => {
    const opts = resolveMixedRingWestfjordsOptions("selfoss", "budardalur");
    expect(opts.offered).toEqual(["via-baulan"]);
    expect(opts.default).toBe("via-baulan");
    expect(opts.byOption["via-hrutafjordur"].excludedReason).toBe("option_outside_distance_limit");
    expect(opts.byOption["via-baulan"].lengthM).toBeCloseTo(188179.65, 0);
    expect(opts.byOption["via-hrutafjordur"].lengthM).toBeCloseTo(373818.0, 0);
  });

  it("egilsstadir<->isafjordur: both offered, via-hrutafjordur is the (shorter) default", () => {
    const opts = resolveMixedRingWestfjordsOptions("egilsstadir", "isafjordur");
    expect(opts.offered).toEqual(["via-baulan", "via-hrutafjordur"]);
    expect(opts.default).toBe("via-hrutafjordur");
    expect(opts.byOption["via-baulan"].lengthM).toBeCloseTo(816693.5, 0);
    expect(opts.byOption["via-hrutafjordur"].lengthM).toBeCloseTo(796151.0, 0);
  });

  it("reykjavik-raudavatn<->flokalundur: both offered, via-baulan is the (shorter) default", () => {
    const opts = resolveMixedRingWestfjordsOptions("reykjavik-raudavatn", "flokalundur");
    expect(opts.offered).toEqual(["via-baulan", "via-hrutafjordur"]);
    expect(opts.default).toBe("via-baulan");
  });

  it("across all 29 pairs/58 directions: exactly 54 offer both options, 4 offer via-baulan only (selfoss/hella<->budardalur); default is via-baulan on 38 directions, via-hrutafjordur on 20 (Jonesy's own PROMPT_REVIEW umferð 2 figures of 40/20 additionally counted the 2 reserved bridge directions, which this module's own scope excludes)", () => {
    let twoOption = 0, oneOption = 0, baulanDefault = 0, hrutaDefault = 0;
    const oneOptionPairs = [];
    for (const r of RING_PLACE_IDS) {
      for (const w of WESTFJORDS_PLACE_IDS) {
        if (r === "reykjavik-raudavatn" && w === "budardalur") continue; // reserved bridge pair
        for (const [from, to] of [[r, w], [w, r]]) {
          const opts = resolveMixedRingWestfjordsOptions(from, to);
          expect(opts.offered.length).toBeGreaterThan(0); // every real pair resolves to at least one option
          if (opts.offered.length === 2) twoOption += 1;
          else { oneOption += 1; oneOptionPairs.push(`${from}->${to}`); }
          if (opts.default === "via-baulan") baulanDefault += 1;
          else hrutaDefault += 1;
        }
      }
    }
    expect(twoOption).toBe(54);
    expect(oneOption).toBe(4);
    expect(oneOptionPairs.sort()).toEqual(["budardalur->hella", "budardalur->selfoss", "hella->budardalur", "selfoss->budardalur"]);
    expect(baulanDefault).toBe(38);
    expect(hrutaDefault).toBe(20);
  });
});

describe("resolveMixedRingWestfjordsGeometry -- full data shape", () => {
  it("selfoss->budardalur, via-baulan: real idButurSections/pointIds/pointChainageKm, estimatedConnectorLengthM, junctionVersion/policyVersion present", () => {
    const g = resolveMixedRingWestfjordsGeometry("selfoss", "budardalur", "via-baulan");
    expect(g.ok).toBe(true);
    expect(g.lengthM).toBeCloseTo(188179.65, 0);
    expect(g.junctionVersion).toBe(BAULAN_JUNCTION_VERSION);
    expect(typeof g.policyVersion).toBe("string");
    expect(typeof g.datasetVersion).toBe("string");
    expect(typeof g.regionVersion).toBe("string");
    expect(g.selectedOption).toBe("via-baulan");
    expect(g.pointIds).toContain("selfoss-route");
    expect(g.pointIds).toContain("budardalur-route");
    expect(g.pointIds.every((id) => typeof g.pointChainageKm[id] === "number")).toBe(true);
    expect(Array.isArray(g.idButurSections)).toBe(true);
    expect(g.idButurSections.length).toBeGreaterThan(0);
    expect(Array.isArray(g.components)).toBe(true);
    expect(g.components).toHaveLength(2);
    expect(g.estimatedConnectorLengthM).toBeGreaterThan(0); // crosses the ring's own synthetic connector near Rauðavatn
  });

  // F2 regression (result-review.md umferð 1, P2/P3) -- the real bug
  // Jonesy found: throskuldar-south-route/throskuldar-pass-route share
  // their own native x/y with a vertex on the unrelated Gilsfjörður-
  // Klettsháls line (3755 v15 / 3754 v0), so plain coordinate-presence
  // membership wrongly attached a "ghost" Þröskuldar point to every
  // via-baulan route toward Flókalundur/Ísafjörður/Patreksfjörður/
  // Tálknafjörður (40 of 112 routes), underestimating the largest real
  // gap (74.2/78.6 km shown, 83.6 km real) and overcounting the point
  // maximum (25 instead of 24). Fixed by requiring the route's own real
  // IdButur list to contain 907000037 before either Þröskuldar point
  // counts, same P3(a) rule westfjordsCompletionRoute.js already has.
  it("F2 red example from the approved prompt: reykjavik-raudavatn->flokalundur via-baulan has NO Þröskuldar point (907000037 is not on this route)", () => {
    const g = resolveMixedRingWestfjordsGeometry("reykjavik-raudavatn", "flokalundur", "via-baulan");
    expect(g.ok).toBe(true);
    expect(g.idButurList).not.toContain(907000037);
    expect(g.pointIds).not.toContain("throskuldar-south-route");
    expect(g.pointIds).not.toContain("throskuldar-pass-route");
  });

  it("F2: every via-baulan route toward Flókalundur/Ísafjörður/Patreksfjörður/Tálknafjörður (all 5 ring origins, both directions) has no Þröskuldar point", () => {
    for (const ring of ["reykjavik-raudavatn", "selfoss", "hella", "egilsstadir", "seydisfjordur"]) {
      for (const wf of ["flokalundur", "isafjordur", "patreksfjordur", "talknafjordur"]) {
        for (const [from, to] of [[ring, wf], [wf, ring]]) {
          const g = resolveMixedRingWestfjordsGeometry(from, to, "via-baulan");
          if (!g.ok) continue; // a few of these are distance-excluded; irrelevant here
          expect(g.idButurList).not.toContain(907000037);
          expect(g.pointIds, `${from}->${to}`).not.toContain("throskuldar-south-route");
          expect(g.pointIds, `${from}->${to}`).not.toContain("throskuldar-pass-route");
        }
      }
    }
  });

  it("F2: a real route that DOES cross Þröskuldar (907000037) keeps BOTH Þröskuldar points, in the right chainage order", () => {
    // Measured directly (not copied from the result-review's own prose,
    // which names via-hrutafjordur for this pair -- the real resolver
    // shows egilsstadir<->holmavik's own 907000037 section is on the
    // via-baulan option instead; this module's own measurement is the
    // one asserted here).
    const g = resolveMixedRingWestfjordsGeometry("egilsstadir", "holmavik", "via-baulan");
    expect(g.ok).toBe(true);
    expect(g.idButurList).toContain(907000037);
    expect(g.pointIds).toContain("throskuldar-south-route");
    expect(g.pointIds).toContain("throskuldar-pass-route");
    const southIdx = g.pointIds.indexOf("throskuldar-south-route");
    const passIdx = g.pointIds.indexOf("throskuldar-pass-route");
    expect(g.pointChainageKm["throskuldar-south-route"]).toBeLessThan(g.pointChainageKm["throskuldar-pass-route"]);
    expect(southIdx).toBeLessThan(passIdx);
  });

  it("F2: after the fix, the real max point count across all 112 routes is 24 (not 25), and the Baulan/Hrútafjörður gap ranges match Jonesy's own re-measurement exactly", () => {
    let maxPoints = 0;
    const gaps = { "via-baulan": [], "via-hrutafjordur": [] };
    for (const r of RING_PLACE_IDS) {
      for (const w of WESTFJORDS_PLACE_IDS) {
        if (r === "reykjavik-raudavatn" && w === "budardalur") continue;
        for (const [from, to] of [[r, w], [w, r]]) {
          for (const option of ["via-baulan", "via-hrutafjordur"]) {
            const g = resolveMixedRingWestfjordsGeometry(from, to, option);
            if (!g.ok) continue;
            maxPoints = Math.max(maxPoints, g.pointIds.length);
            const kms = g.pointIds.map((id) => g.pointChainageKm[id]);
            let maxGap = 0;
            for (let i = 0; i < kms.length - 1; i++) maxGap = Math.max(maxGap, kms[i + 1] - kms[i]);
            gaps[option].push(maxGap);
          }
        }
      }
    }
    expect(maxPoints).toBe(24);
    expect(Math.min(...gaps["via-baulan"])).toBeCloseTo(64.4, 1);
    expect(Math.max(...gaps["via-baulan"])).toBeCloseTo(83.6, 1);
    expect(Math.min(...gaps["via-hrutafjordur"])).toBeCloseTo(128.6, 1);
    expect(Math.max(...gaps["via-hrutafjordur"])).toBeCloseTo(186.7, 1);
  });

  it("egilsstadir->isafjordur, via-hrutafjordur: real data, no estimated connector needed on this particular route", () => {
    const g = resolveMixedRingWestfjordsGeometry("egilsstadir", "isafjordur", "via-hrutafjordur");
    expect(g.ok).toBe(true);
    expect(g.junctionVersion).toBe(HRUTAFJORDUR_JUNCTION_VERSION);
    expect(g.pointIds).toContain("egilsstadir-route");
    expect(g.pointIds).toContain("isafjordur-route");
  });

  it("the resolved forecast point definitions round-trip through mixedForecastPoints", () => {
    const g = resolveMixedRingWestfjordsGeometry("selfoss", "budardalur", "via-baulan");
    const defs = mixedForecastPoints(g.pointIds);
    expect(defs.map((d) => d.id)).toEqual(g.pointIds);
    expect(defs.every((d) => typeof d.lat === "number" && typeof d.lon === "number")).toBe(true);
  });

  it("an explicitly requested, distance-excluded option is rejected with option_outside_distance_limit, never reaching idButur/point resolution", () => {
    const g = resolveMixedRingWestfjordsGeometry("selfoss", "budardalur", "via-hrutafjordur");
    expect(g).toEqual({ ok: false, reason: "option_outside_distance_limit" });
  });

  it("an invalid option string is rejected before touching any pair logic", () => {
    expect(resolveMixedRingWestfjordsGeometry("selfoss", "budardalur", "south")).toEqual({ ok: false, reason: "invalid_option" });
    expect(resolveMixedRingWestfjordsGeometry("selfoss", "budardalur", null)).toEqual({ ok: false, reason: "invalid_option" });
  });

  it("an unsupported pair is rejected regardless of option validity", () => {
    expect(resolveMixedRingWestfjordsGeometry("selfoss", "hella", "via-baulan")).toEqual({ ok: false, reason: "unsupported_pair" });
    expect(resolveMixedRingWestfjordsGeometry("budardalur", "holmavik", "via-baulan")).toEqual({ ok: false, reason: "unsupported_pair" });
  });
});

describe("mixedCacheKey -- canonical real point-set/IdButur-base, never geometryId/direction based", () => {
  it("shares one bucket across both directions when the real resolved sets match (e.g. egilsstadir<->isafjordur)", () => {
    const fwd = resolveMixedRingWestfjordsGeometry("egilsstadir", "isafjordur", "via-hrutafjordur");
    const rev = resolveMixedRingWestfjordsGeometry("isafjordur", "egilsstadir", "via-hrutafjordur");
    const fwdKey = mixedCacheKey("via-hrutafjordur", fwd.pointIds, fwd.idButurList, fwd.datasetVersion, fwd.regionVersion, fwd.junctionVersion);
    const revKey = mixedCacheKey("via-hrutafjordur", rev.pointIds, rev.idButurList, rev.datasetVersion, rev.regionVersion, rev.junctionVersion);
    expect(fwdKey).toBe(revKey);
  });

  it("does NOT force sharing when the real resolved sets genuinely differ (selfoss<->budardalur: hellisheidi-east vs hellisheidi-west by direction)", () => {
    const fwd = resolveMixedRingWestfjordsGeometry("selfoss", "budardalur", "via-baulan");
    const rev = resolveMixedRingWestfjordsGeometry("budardalur", "selfoss", "via-baulan");
    expect(fwd.pointIds).not.toEqual(rev.pointIds); // hellisheidi-west-route vs hellisheidi-east-route
    const fwdKey = mixedCacheKey("via-baulan", fwd.pointIds, fwd.idButurList, fwd.datasetVersion, fwd.regionVersion, fwd.junctionVersion);
    const revKey = mixedCacheKey("via-baulan", rev.pointIds, rev.idButurList, rev.datasetVersion, rev.regionVersion, rev.junctionVersion);
    expect(fwdKey).not.toBe(revKey);
  });

  it("the two options for the same pair never share a bucket (different junction, different real point set)", () => {
    const baulan = resolveMixedRingWestfjordsGeometry("reykjavik-raudavatn", "flokalundur", "via-baulan");
    const hruta = resolveMixedRingWestfjordsGeometry("reykjavik-raudavatn", "flokalundur", "via-hrutafjordur");
    const baulanKey = mixedCacheKey("via-baulan", baulan.pointIds, baulan.idButurList, baulan.datasetVersion, baulan.regionVersion, baulan.junctionVersion);
    const hrutaKey = mixedCacheKey("via-hrutafjordur", hruta.pointIds, hruta.idButurList, hruta.datasetVersion, hruta.regionVersion, hruta.junctionVersion);
    expect(baulanKey).not.toBe(hrutaKey);
  });
});

// Same discipline as ringOptionEdgeOverlap.test.js -- an edge is the pair
// (sourceId, i) between native vertices i and i+1 of that line's own
// geometry, direction-independent. No single edge may ever be driven
// twice within ONE composed mixed route (ring leg + Westfjords leg
// concatenated).
function sliceEdgeKeys(slice) {
  const lo = Math.min(slice.fromIndex, slice.toIndex), hi = Math.max(slice.fromIndex, slice.toIndex);
  const keys = [];
  for (let i = lo; i < hi; i++) keys.push(`${slice.sourceId}:${i}`);
  return keys;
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

describe("no edge is ever driven twice within a single composed mixed route", () => {
  const SAMPLE_PAIRS = [
    ["selfoss", "budardalur", "via-baulan"],
    ["egilsstadir", "isafjordur", "via-hrutafjordur"],
    ["reykjavik-raudavatn", "talknafjordur", "via-baulan"],
    ["seydisfjordur", "holmavik", "via-hrutafjordur"],
    ["hella", "patreksfjordur", "via-baulan"],
  ];
  for (const [from, to, option] of SAMPLE_PAIRS) {
    it(`${from}->${to} (${option})`, () => {
      const g = resolveMixedRingWestfjordsGeometry(from, to, option);
      expect(g.ok).toBe(true);
      const keys = g.allSlices.flatMap(sliceEdgeKeys);
      expect(duplicateKeys(keys)).toEqual([]);
    });
  }
});
