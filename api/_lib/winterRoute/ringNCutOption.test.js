// api/_lib/winterRoute/ringNCutOption.test.js
//
// Ticket #493 ring-option-limit v4 (U6, F2) -- dedicated, independent unit
// tests for composeSouthViaNCut/composeNorthViaNCut, called DIRECTLY
// (never only indirectly through ringOptionGeometry.js's dispatch or the
// real HTTP handler). Jonesy's RESULT_REVIEW (F2) found this module had no
// test file of its own in the previous round -- every prior check of its
// behavior was either an ad-hoc offline script (never committed) or an
// assertion made through another module's own test file.
//
// Does NOT re-test the exact pinned geometryId/lengthM figures already
// covered by ringOptionGeometry.test.js's own real-handler regression and
// by ringOptionEdgeOverlap.test.js's exact-edge-range check -- this file
// covers the module's own structural invariants instead: south never
// touches N, north crosses N exactly once, the crossing direction is never
// hardcoded, and the Egilsstaðir-as-endpoint case (the one the old E1-pivot
// composeNorthOption degenerated on, see this module's own header and
// cc-report.md "Umferð 2") actually succeeds.
// @vitest-environment node
import { describe, it, expect } from "vitest";
import { composeSouthViaNCut, composeNorthViaNCut, N_CUT_SOURCE_IDS } from "./ringNCutOption.js";
import { loadGeometryDataset } from "./geometryDataset.js";

const dataset = loadGeometryDataset();

describe("composeSouthViaNCut -- the shortest path with N (Holtavörðuheiði, 3406/3407) removed", () => {
  it("never touches either of N's own two lines, for a real pair", () => {
    const result = composeSouthViaNCut("reykjavik-raudavatn", "egilsstadir", dataset);
    expect(result.status).toBe("geometry_only");
    const touchedN = result.slices.some((s) => N_CUT_SOURCE_IDS.includes(s.sourceId));
    expect(touchedN).toBe(false);
  });

  it("succeeds for a pair where Egilsstaðir itself is an endpoint -- the exact case the old E1-pivot composeNorthOption/composeSouthOption construction (ringOptionGeometry.js) was never used for, since south here never pivots through a place endpoint at all", () => {
    const result = composeSouthViaNCut("egilsstadir", "selfoss", dataset);
    expect(result.status).toBe("geometry_only");
  });

  it("is deterministic (same geometryId/lengthM across repeated calls) and direction-dependent (forward != reverse geometryId)", () => {
    const fwd1 = composeSouthViaNCut("selfoss", "seydisfjordur", dataset);
    const fwd2 = composeSouthViaNCut("selfoss", "seydisfjordur", dataset);
    expect(fwd2.geometryId).toBe(fwd1.geometryId);
    expect(fwd2.lengthM).toBe(fwd1.lengthM);

    const rev = composeSouthViaNCut("seydisfjordur", "selfoss", dataset);
    expect(rev.geometryId).not.toBe(fwd1.geometryId);
  });

  it("policyVersion is tagged ring-n-cut-south-v1-*, distinct from the original MVP pilot's own policyVersion naming", () => {
    const result = composeSouthViaNCut("reykjavik-raudavatn", "egilsstadir", dataset);
    expect(result.policyVersion).toMatch(/^ring-n-cut-south-v1-/);
  });

  it("lengthM equals the sum of its own slices' lengthM (internal consistency, no silently-dropped segment)", () => {
    const result = composeSouthViaNCut("reykjavik-raudavatn", "seydisfjordur", dataset);
    const sum = result.slices.reduce((acc, s) => acc + s.lengthM, 0);
    expect(result.lengthM).toBeCloseTo(sum, 6);
  });
});

describe("composeNorthViaNCut -- forced via N, crossing direction never hardcoded", () => {
  it("crosses EXACTLY one of each of N's two lines (the single physical pass, never both orientations stacked, never omitted)", () => {
    const result = composeNorthViaNCut("reykjavik-raudavatn", "egilsstadir", dataset);
    expect(result.status).toBe("geometry_only");
    const n3406Count = result.slices.filter((s) => s.sourceId === N_CUT_SOURCE_IDS[0]).length;
    const n3407Count = result.slices.filter((s) => s.sourceId === N_CUT_SOURCE_IDS[1]).length;
    expect(n3406Count).toBe(1);
    expect(n3407Count).toBe(1);
  });

  it("succeeds for a pair where Egilsstaðir itself is an endpoint -- the exact degenerate case the old E1-pivot composeNorthOption construction could never resolve (always no_directed_path there, per this module's own header/cc-report 'Umferð 2')", () => {
    const result = composeNorthViaNCut("egilsstadir", "selfoss", dataset);
    expect(result.status).toBe("geometry_only");
    expect(result.reason).toBeUndefined();
  });

  it("is deterministic (same geometryId/lengthM across repeated calls) and direction-dependent (forward != reverse geometryId)", () => {
    const fwd1 = composeNorthViaNCut("selfoss", "seydisfjordur", dataset);
    const fwd2 = composeNorthViaNCut("selfoss", "seydisfjordur", dataset);
    expect(fwd2.geometryId).toBe(fwd1.geometryId);
    expect(fwd2.lengthM).toBe(fwd1.lengthM);

    const rev = composeNorthViaNCut("seydisfjordur", "selfoss", dataset);
    expect(rev.geometryId).not.toBe(fwd1.geometryId);
  });

  it("policyVersion is tagged ring-n-cut-north-v1-*, and is always distinct from the paired south call's own policyVersion", () => {
    const south = composeSouthViaNCut("reykjavik-raudavatn", "egilsstadir", dataset);
    const north = composeNorthViaNCut("reykjavik-raudavatn", "egilsstadir", dataset);
    expect(north.policyVersion).toMatch(/^ring-n-cut-north-v1-/);
    expect(north.policyVersion).not.toBe(south.policyVersion);
  });

  it("lengthM equals the sum of its own slices' lengthM (internal consistency, no silently-dropped segment, including the two N slices themselves)", () => {
    const result = composeNorthViaNCut("reykjavik-raudavatn", "seydisfjordur", dataset);
    const sum = result.slices.reduce((acc, s) => acc + s.lengthM, 0);
    expect(result.lengthM).toBeCloseTo(sum, 6);
  });

  it("never returns the same geometryId as its own paired south call, for every real both-offered pair/direction", () => {
    const pairs = [
      ["reykjavik-raudavatn", "egilsstadir"], ["egilsstadir", "reykjavik-raudavatn"],
      ["reykjavik-raudavatn", "seydisfjordur"], ["seydisfjordur", "reykjavik-raudavatn"],
      ["selfoss", "egilsstadir"], ["egilsstadir", "selfoss"],
      ["selfoss", "seydisfjordur"], ["seydisfjordur", "selfoss"],
    ];
    for (const [from, to] of pairs) {
      const south = composeSouthViaNCut(from, to, dataset);
      const north = composeNorthViaNCut(from, to, dataset);
      expect(north.geometryId, `${from}->${to}`).not.toBe(south.geometryId);
    }
  });
});
