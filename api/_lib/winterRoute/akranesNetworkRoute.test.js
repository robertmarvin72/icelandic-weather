// api/_lib/winterRoute/akranesNetworkRoute.test.js
// Ticket #493 akranes-network (approved-prompt-v1.md) -- dedicated unit
// tests for the 24 new Akranes directions. Figures below were
// independently measured offline this round (real composeGeometryPath/
// composeSouthViaNCut/composeNorthViaNCut/composeRingLegToPoint, never
// hand-typed) and match Jonesy's own PROMPT_REVIEW figures exactly where
// cited: "J1 vinnur Reykjavík 40,8, Selfoss 85,8, Hella 121,5; J2 Borgarnes
// 36,8 (J1 43,5), Egilsstaðir norður 585,7 vs suður 706,5 (munur 120,8),
// Seyðisfjörður 609,9 vs 730,6; Vestfjarðaleiðir munur 89,4/80,4/39,7/
// 89,4/89,4".
// @vitest-environment node
import { describe, it, expect } from "vitest";
import {
  AKRANES_PLACE_ID,
  AKRANES_RING_PLACE_IDS,
  isAkranesNetworkPair,
  akranesPairKind,
  isValidAkranesOption,
  resolveAkranesNetworkOptions,
  resolveAkranesNetworkGeometry,
  akranesNetworkCacheKey,
  akranesNetworkForecastPoints,
  AKRANES_J1_VERSION,
  AKRANES_J2_VERSION,
} from "./akranesNetworkRoute.js";
import { WESTFJORDS_PLACE_IDS } from "./mixedRingWestfjordsRoute.js";

const RING_PLACES = ["reykjavik-raudavatn", "selfoss", "hella", "egilsstadir", "seydisfjordur"];
const WESTFJORDS_PLACES = [...WESTFJORDS_PLACE_IDS];

describe("isAkranesNetworkPair / akranesPairKind / isValidAkranesOption", () => {
  it("true for every ring place, Borgarnes, and every Westfjords place, in either order", () => {
    for (const other of [...RING_PLACES, "borgarnes", ...WESTFJORDS_PLACES]) {
      expect(isAkranesNetworkPair(AKRANES_PLACE_ID, other)).toBe(true);
      expect(isAkranesNetworkPair(other, AKRANES_PLACE_ID)).toBe(true);
    }
  });

  it("false for same-place, vik, and any pair not involving akranes", () => {
    expect(isAkranesNetworkPair("akranes", "akranes")).toBe(false);
    expect(isAkranesNetworkPair("akranes", "vik")).toBe(false);
    expect(isAkranesNetworkPair("vik", "akranes")).toBe(false);
    expect(isAkranesNetworkPair("reykjavik-raudavatn", "selfoss")).toBe(false);
  });

  it("kind is 'ring' for the 5 ring places + borgarnes, 'mixed' for the 6 Westfjords places, null otherwise", () => {
    for (const r of [...RING_PLACES, "borgarnes"]) expect(akranesPairKind("akranes", r)).toBe("ring");
    for (const w of WESTFJORDS_PLACES) expect(akranesPairKind("akranes", w)).toBe("mixed");
    expect(akranesPairKind("akranes", "vik")).toBe(null);
  });

  it("valid options follow the pair's own kind", () => {
    expect(isValidAkranesOption("akranes", "reykjavik-raudavatn", "south")).toBe(true);
    expect(isValidAkranesOption("akranes", "reykjavik-raudavatn", "north")).toBe(true);
    expect(isValidAkranesOption("akranes", "reykjavik-raudavatn", "via-baulan")).toBe(false);
    expect(isValidAkranesOption("akranes", "isafjordur", "via-baulan")).toBe(true);
    expect(isValidAkranesOption("akranes", "isafjordur", "via-hrutafjordur")).toBe(true);
    expect(isValidAkranesOption("akranes", "isafjordur", "south")).toBe(false);
    expect(isValidAkranesOption("akranes", "vik", "south")).toBe(false);
  });
});

describe("resolveAkranesNetworkOptions -- real measured lengths, J1-vs-J2 approach resolved within each option", () => {
  // M1 correction -- these three J1-winning lengths changed by the real
  // +32.2m (forward) / +64.4m (reverse) once J1 reads the real
  // sourceId=42573 vertex 4 instead of the closed-loop's own "last"
  // vertex (which silently resolved to vertex 5 === vertex 0, a
  // DIFFERENT point 32.164m away) -- see the dedicated "M1" describe
  // block below for the full continuity proof. J1/J2 selection, offered
  // options, default, and the <=100km rule are all unaffected.
  it("reykjavik-raudavatn: south only (J1 wins), ~40834.3 m / ~40705.5 m", () => {
    const fwd = resolveAkranesNetworkOptions("akranes", "reykjavik-raudavatn");
    expect(fwd.kind).toBe("ring");
    expect(fwd.offered).toEqual(["south"]);
    expect(fwd.byOption.south.lengthM).toBeCloseTo(40834.3, 0);
    expect(fwd.byOption.north.excludedReason).toBe("option_outside_distance_limit");
    const rev = resolveAkranesNetworkOptions("reykjavik-raudavatn", "akranes");
    expect(rev.byOption.south.lengthM).toBeCloseTo(40705.5, 0);
  });

  it("selfoss: south only, ~85816.4 m", () => {
    expect(resolveAkranesNetworkOptions("akranes", "selfoss").byOption.south.lengthM).toBeCloseTo(85816.4, 0);
  });

  it("hella: south only, ~121513.0 m", () => {
    expect(resolveAkranesNetworkOptions("akranes", "hella").byOption.south.lengthM).toBeCloseTo(121513.0, 0);
  });

  it("borgarnes: south only (J2 wins -- shorter than J1's own 43519.0 m), ~36807.6 m", () => {
    const opts = resolveAkranesNetworkOptions("akranes", "borgarnes");
    expect(opts.offered).toEqual(["south"]);
    expect(opts.byOption.south.lengthM).toBeCloseTo(36807.6, 0);
  });

  it("egilsstadir: north only (via Holtavörðuheiði, J2 -- unaffected by the J1 fix), ~585724.6 m -- south (J1, M1-corrected) excluded at +120.8km, matching Jonesy's own figure", () => {
    const opts = resolveAkranesNetworkOptions("akranes", "egilsstadir");
    expect(opts.offered).toEqual(["north"]);
    expect(opts.byOption.north.lengthM).toBeCloseTo(585724.6, 0);
    expect(opts.byOption.south.lengthM).toBeCloseTo(706495.3, 0);
    expect(opts.byOption.south.lengthM - opts.byOption.north.lengthM).toBeCloseTo(120770.7, 0);
  });

  it("seydisfjordur: north only, ~609873.5 m", () => {
    expect(resolveAkranesNetworkOptions("akranes", "seydisfjordur").byOption.north.lengthM).toBeCloseTo(609873.5, 0);
  });

  it("every ring/Borgarnes direction carries datasetVersion + akranesRegionVersion, never regionVersion", () => {
    for (const r of [...RING_PLACES, "borgarnes"]) {
      const opts = resolveAkranesNetworkOptions("akranes", r);
      expect(typeof opts.datasetVersion).toBe("string");
      expect(typeof opts.akranesRegionVersion).toBe("string");
      expect(opts.regionVersion).toBeUndefined();
    }
  });

  it("all 6 Westfjords destinations: budardalur is via-baulan-only (+185.6km excluded), the other 5 offer both with the exact option-differences Jonesy measured (89.4/80.4/39.7/89.4/89.4 km)", () => {
    const budardalur = resolveAkranesNetworkOptions("akranes", "budardalur");
    expect(budardalur.offered).toEqual(["via-baulan"]);
    expect(budardalur.byOption["via-hrutafjordur"].lengthM - budardalur.byOption["via-baulan"].lengthM).toBeCloseTo(185638.3, 0);

    const expectedDiffsKm = { flokalundur: 89.4, isafjordur: 80.4, holmavik: 39.7, patreksfjordur: 89.4, talknafjordur: 89.4 };
    for (const [place, diffKm] of Object.entries(expectedDiffsKm)) {
      const opts = resolveAkranesNetworkOptions("akranes", place);
      expect(opts.offered).toEqual(["via-baulan", "via-hrutafjordur"]);
      expect(opts.default).toBe("via-baulan");
      const diff = (opts.byOption["via-hrutafjordur"].lengthM - opts.byOption["via-baulan"].lengthM) / 1000;
      expect(diff).toBeCloseTo(diffKm, 0);
      expect(typeof opts.regionVersion).toBe("string");
      expect(typeof opts.akranesRegionVersion).toBe("string");
    }
  });
});

describe("resolveAkranesNetworkGeometry -- full data shape, O1 point reuse, ghost-point guards", () => {
  it("akranes->reykjavik-raudavatn, south: Kjalarnes (reused, O1) on route, akranes-route at chainage 0", () => {
    const g = resolveAkranesNetworkGeometry("akranes", "reykjavik-raudavatn", "south");
    expect(g.ok).toBe(true);
    expect(g.kind).toBe("ring");
    expect(g.lengthM).toBeCloseTo(40834.3, 0); // M1-corrected (was 40802.1 under the J1 vertex bug)
    expect(g.pointIds).toEqual(["akranes-route", "borgarnes-kjalarnes-route", "raudavatn-route"]);
    expect(g.pointChainageKm["akranes-route"]).toBe(0);
    expect(g.junctionVersion).toBe(AKRANES_J1_VERSION);
    expect(typeof g.datasetVersion).toBe("string");
    expect(typeof g.akranesRegionVersion).toBe("string");
    expect(g.regionVersion).toBeUndefined();
    expect(Array.isArray(g.idButurSections)).toBe(true);
    expect(g.idButurSections.every((s) => typeof s.nameEn === "string")).toBe(true);
  });

  it("akranes->borgarnes, south: Hafnarfjall (reused, O1) on route, via J2", () => {
    const g = resolveAkranesNetworkGeometry("akranes", "borgarnes", "south");
    expect(g.ok).toBe(true);
    expect(g.pointIds).toEqual(["akranes-route", "borgarnes-hafnarfjall-route", "borgarnes-route"]);
    expect(g.junctionVersion).toBe(AKRANES_J2_VERSION);
  });

  it("akranes->egilsstadir, north (via J2): Kjalarnes never present (south of Akranes, unrelated to the J2/north path) -- Hafnarfjall IS genuinely on this route (J2 itself sits at Melasveit, right next to it), confirmed by real coordinate presence, not a guessed exclusion", () => {
    const g = resolveAkranesNetworkGeometry("akranes", "egilsstadir", "north");
    expect(g.ok).toBe(true);
    expect(g.pointIds).not.toContain("borgarnes-kjalarnes-route");
    expect(g.pointIds).toContain("borgarnes-hafnarfjall-route");
    expect(g.pointChainageKm["borgarnes-hafnarfjall-route"]).toBeCloseTo(20.4, 1);
    expect(g.pointIds[0]).toBe("akranes-route");
    expect(g.pointIds.at(-1)).toBe("egilsstadir-route");
  });

  it("akranes->isafjordur, via-baulan: real idButurSections/pointIds/pointChainageKm, junctionVersion combines the Akranes junction AND the Baulan junction", () => {
    const g = resolveAkranesNetworkGeometry("akranes", "isafjordur", "via-baulan");
    expect(g.ok).toBe(true);
    expect(g.kind).toBe("mixed");
    expect(g.lengthM).toBeCloseTo(373527.0, 0);
    expect(g.pointIds[0]).toBe("akranes-route");
    expect(g.pointIds.at(-1)).toBe("isafjordur-route");
    expect(g.junctionVersion).toContain(AKRANES_J2_VERSION);
    expect(g.junctionVersion).toContain("junction-1-60-baulan");
    expect(typeof g.regionVersion).toBe("string");
    // F2-equivalent ghost-point guard -- confirmed bug this round: an
    // earlier draft wrongly matched throskuldar-south-route here by
    // coordinate alone, with the real IdButur 907000037 absent from this
    // route's own idButurList.
    expect(g.pointIds).not.toContain("throskuldar-south-route");
    expect(g.idButurList).not.toContain(907000037);
  });

  it("akranes->flokalundur, via-hrutafjordur: Þröskuldar correctly present (real IdButur section genuinely on this route)", () => {
    const g = resolveAkranesNetworkGeometry("akranes", "flokalundur", "via-hrutafjordur");
    expect(g.ok).toBe(true);
    expect(g.idButurList).toContain(907000037);
    expect(g.pointIds).toContain("throskuldar-pass-route");
    expect(g.pointIds).toContain("throskuldar-south-route");
  });

  it("akranes->holmavik, via-hrutafjordur: road68-route-point correctly present (real IdButur 907010037 on this route)", () => {
    const g = resolveAkranesNetworkGeometry("akranes", "holmavik", "via-hrutafjordur");
    expect(g.ok).toBe(true);
    expect(g.idButurList).toContain(907010037);
    expect(g.pointIds).toContain("road68-route-point");
  });

  it("reverse direction: isafjordur->akranes, via-baulan gives the same length and reversed point order", () => {
    const fwd = resolveAkranesNetworkGeometry("akranes", "isafjordur", "via-baulan");
    const rev = resolveAkranesNetworkGeometry("isafjordur", "akranes", "via-baulan");
    expect(rev.ok).toBe(true);
    // Forward/reverse are never mechanically mirrored (same convention
    // every sibling resolver uses) -- a real few-metre difference from
    // the one-way synthetic connectors near Rauðavatn is expected, not a
    // bug (same magnitude as other pairs' own forward/reverse gaps).
    expect(Math.abs(rev.lengthM - fwd.lengthM)).toBeLessThan(50);
    expect(rev.pointIds[0]).toBe("isafjordur-route");
    expect(rev.pointIds.at(-1)).toBe("akranes-route");
  });

  it("an explicitly requested, distance-excluded option is rejected with option_outside_distance_limit", () => {
    expect(resolveAkranesNetworkGeometry("akranes", "reykjavik-raudavatn", "north")).toEqual({ ok: false, reason: "option_outside_distance_limit" });
    expect(resolveAkranesNetworkGeometry("akranes", "egilsstadir", "south")).toEqual({ ok: false, reason: "option_outside_distance_limit" });
    expect(resolveAkranesNetworkGeometry("akranes", "budardalur", "via-hrutafjordur")).toEqual({ ok: false, reason: "option_outside_distance_limit" });
  });

  it("an invalid option (wrong shape for the pair's own kind) or unsupported pair is rejected before any composition", () => {
    expect(resolveAkranesNetworkGeometry("akranes", "reykjavik-raudavatn", "via-baulan")).toEqual({ ok: false, reason: "invalid_option" });
    expect(resolveAkranesNetworkGeometry("akranes", "isafjordur", "south")).toEqual({ ok: false, reason: "invalid_option" });
    expect(resolveAkranesNetworkGeometry("akranes", "vik", "south")).toEqual({ ok: false, reason: "unsupported_pair" });
    expect(resolveAkranesNetworkGeometry("akranes", "akranes", "south")).toEqual({ ok: false, reason: "unsupported_pair" });
  });

  it("the resolved forecast point definitions round-trip through akranesNetworkForecastPoints for both kinds", () => {
    const g1 = resolveAkranesNetworkGeometry("akranes", "reykjavik-raudavatn", "south");
    const defs1 = akranesNetworkForecastPoints(g1.pointIds, g1.kind);
    expect(defs1.map((d) => d.id)).toEqual(g1.pointIds);
    expect(defs1.every((d) => typeof d.lat === "number" && typeof d.lon === "number")).toBe(true);

    const g2 = resolveAkranesNetworkGeometry("akranes", "isafjordur", "via-baulan");
    const defs2 = akranesNetworkForecastPoints(g2.pointIds, g2.kind);
    expect(defs2.map((d) => d.id)).toEqual(g2.pointIds);
  });
});

// M1 correction (result-review.md, Jonesy umferð 1/Ripley; approved-
// prompt-v2.md, A1-A3) -- a real bug this test is written to catch:
// `tier2Vertex(tier2, 42573, "last")` silently resolved to vertex 5
// (sourceId 42573 is a CLOSED roundabout loop, vertex 5 === vertex 0),
// not the real J1 junction (vertex 4) -- a genuine 32.164 m gap, not the
// claimed 2.30 mm. Fixed to a literal numeric vertex index. This test
// measures the REAL used vertex at the Akranes tier0<->tier2 junction
// boundary in every one of the 34 offered compositions (24 directions,
// 1 or 2 offered options each -- matches Jonesy's own count exactly),
// never trusting `junctionVersion`'s own text alone (A2).
describe("M1 -- real tier0<->tier2 junction continuity, every offered composition (A1/A2/A3)", () => {
  const AKRANES_RING_DESTS = [...RING_PLACES, "borgarnes"];

  // A1 -- locates the Akranes<->ring junction's own boundary index
  // within `allSlices` from `legSliceCounts` (forward: Akranes leg is
  // first, so the boundary is right after it; reverse: Akranes leg is
  // last, so the boundary is right before it) -- never assumed to
  // always be index 0 (true for the 2-leg ring/Borgarnes kind, but NOT
  // for the 3-leg mixed/Westfjords kind on the reverse direction).
  function akranesJunctionBoundaryIndex(g, forward) {
    const counts = g.legSliceCounts;
    return forward ? counts[0] : counts.reduce((a, b) => a + b, 0) - counts.at(-1);
  }

  function collectCases() {
    const cases = [];
    for (const dest of AKRANES_RING_DESTS) {
      for (const [from, to] of [["akranes", dest], [dest, "akranes"]]) {
        const opts = resolveAkranesNetworkOptions(from, to);
        for (const option of opts.offered) cases.push({ from, to, option });
      }
    }
    for (const dest of WESTFJORDS_PLACES) {
      for (const [from, to] of [["akranes", dest], [dest, "akranes"]]) {
        const opts = resolveAkranesNetworkOptions(from, to);
        for (const option of opts.offered) cases.push({ from, to, option });
      }
    }
    return cases;
  }

  it("exactly 34 offered compositions exist (24 directions, matching Jonesy's own count)", () => {
    expect(collectCases()).toHaveLength(34);
  });

  it("every one of the 34 offered compositions has a real, measured Akranes<->tier2 junction gap <=5mm, read from the real used vertex (never junctionVersion text alone)", () => {
    const cases = collectCases();
    expect(cases.length).toBeGreaterThan(0);
    for (const { from, to, option } of cases) {
      const g = resolveAkranesNetworkGeometry(from, to, option);
      expect(g.ok, `${from}->${to} (${option})`).toBe(true);
      const forward = from === AKRANES_PLACE_ID;
      const boundaryIdx = akranesJunctionBoundaryIndex(g, forward);
      const before = g.allSlices[boundaryIdx - 1];
      const after = g.allSlices[boundaryIdx];
      // A1 -- this SPECIFIC boundary (the Akranes leg's own edge) is
      // always a plain composeGeometryPath-produced slice on both
      // sides (never one of ringNCutOption.js's own synthetic N-cut
      // slices, which lack fromXY/toXY) -- so it must always be
      // measurable; a missing coordinate here would itself be a
      // regression, never silently skipped.
      expect(before?.toXY, `${from}->${to} (${option}): missing toXY at the Akranes junction boundary`).toBeTruthy();
      expect(after?.fromXY, `${from}->${to} (${option}): missing fromXY at the Akranes junction boundary`).toBeTruthy();
      const gapM = Math.hypot(before.toXY.x - after.fromXY.x, before.toXY.y - after.fromXY.y);
      expect(gapM, `${from}->${to} (${option}): junction gap ${(gapM * 1000).toFixed(3)} mm`).toBeLessThanOrEqual(0.005);
      for (let i = 1; i < g.allSlices.length; i++) {
        const previous = g.allSlices[i - 1].toXY;
        const next = g.allSlices[i].fromXY;
        if (!previous || !next) continue; // Synthetic N-cut slices lack XY.
        expect(Math.hypot(previous.x - next.x, previous.y - next.y),
          `${from}->${to} (${option}): slice boundary ${i}`).toBeLessThanOrEqual(0.005);
      }
    }
  }, 30000);

  it("A2 -- the real used tier-2 vertex at every J1-winning composition is literally sourceId=42573 vertex 4 (359107.4,426128.2), never vertex 5/0 (the closed-loop's own shared point)", () => {
    for (const [from, to] of ["reykjavik-raudavatn", "selfoss", "hella"].flatMap((dest) => [["akranes", dest], [dest, "akranes"]])) {
      const g = resolveAkranesNetworkGeometry(from, to, "south");
      expect(g.junctionVersion).toBe(AKRANES_J1_VERSION);
      const forward = from === AKRANES_PLACE_ID;
      const boundaryIdx = akranesJunctionBoundaryIndex(g, forward);
      const tier2SideXY = forward ? g.allSlices[boundaryIdx].fromXY : g.allSlices[boundaryIdx - 1].toXY;
      expect(tier2SideXY.x).toBe(359107.4);
      expect(tier2SideXY.y).toBe(426128.2);
    }
  });

  it("J2 representative lengths and Borgarnes point membership retain their recorded values; full before/after comparison is in evidence/measure/verify-j1.mjs", () => {
    const borgarnes = resolveAkranesNetworkGeometry("akranes", "borgarnes", "south");
    expect(borgarnes.lengthM).toBeCloseTo(36807.6, 0);
    expect(borgarnes.pointIds).toEqual(["akranes-route", "borgarnes-hafnarfjall-route", "borgarnes-route"]);
    expect(borgarnes.junctionVersion).toBe(AKRANES_J2_VERSION);

    const egilsstadir = resolveAkranesNetworkGeometry("akranes", "egilsstadir", "north");
    expect(egilsstadir.lengthM).toBeCloseTo(585724.6, 0);

    const seydisfjordur = resolveAkranesNetworkGeometry("akranes", "seydisfjordur", "north");
    expect(seydisfjordur.lengthM).toBeCloseTo(609873.5, 0);

    const isafjordurBaulan = resolveAkranesNetworkGeometry("akranes", "isafjordur", "via-baulan");
    expect(isafjordurBaulan.lengthM).toBeCloseTo(373527.0, 0);
    const isafjordurHruta = resolveAkranesNetworkGeometry("akranes", "isafjordur", "via-hrutafjordur");
    expect(isafjordurHruta.lengthM).toBeCloseTo(453925.9, 0);

    const budardalur = resolveAkranesNetworkGeometry("akranes", "budardalur", "via-baulan");
    expect(budardalur.lengthM).toBeCloseTo(113434.3, 0);
  });

  it("A3 -- the 6 J1-winning directions now carry junctionVersion v2 and the corrected (slightly longer) real lengths, never the old buggy figures", () => {
    const cases = [
      ["akranes", "reykjavik-raudavatn", 40834.3], ["reykjavik-raudavatn", "akranes", 40705.5],
      ["akranes", "selfoss", 85816.4], ["selfoss", "akranes", 85804.7],
      ["akranes", "hella", 121513.0], ["hella", "akranes", 121450.8],
    ];
    for (const [from, to, expectedLengthM] of cases) {
      const g = resolveAkranesNetworkGeometry(from, to, "south");
      expect(g.ok, `${from}->${to}`).toBe(true);
      expect(g.junctionVersion).toBe(AKRANES_J1_VERSION);
      expect(g.junctionVersion.endsWith(":v2")).toBe(true);
      expect(g.lengthM).toBeCloseTo(expectedLengthM, 0);
    }
  });
});

describe("akranesNetworkCacheKey -- direction-specific, no reverse-sharing", () => {
  it("forward and reverse directions get different keys even for the same option/geometryId", () => {
    const a = akranesNetworkCacheKey("akranes", "reykjavik-raudavatn", "south", "geo1");
    const b = akranesNetworkCacheKey("reykjavik-raudavatn", "akranes", "south", "geo1");
    expect(a).not.toBe(b);
  });
});

describe("AKRANES_RING_PLACE_IDS", () => {
  it("has exactly the 5 ring places plus borgarnes", () => {
    expect([...AKRANES_RING_PLACE_IDS].sort()).toEqual(
      ["borgarnes", "egilsstadir", "hella", "reykjavik-raudavatn", "selfoss", "seydisfjordur"]
    );
  });
});
