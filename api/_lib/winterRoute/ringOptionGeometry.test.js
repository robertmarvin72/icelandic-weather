// api/_lib/winterRoute/ringOptionGeometry.test.js — Ticket #503
// ring-options, P5(b): composeSouthOption/composeNorthOption were
// extracted verbatim out of api/winter-route-geometry.js. This proves the
// extraction changed nothing: the real, unmodified
// api/winter-route-geometry.js handler (which now imports these two
// functions from this module) produces byte-identical JSON for all 8
// variants to the pre-extraction snapshot captured in
// docs/ai/tasks/ticket-503/ring-options/evidence/extraction-snapshot-before.json.
// @vitest-environment node
import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import geometryHandler from "../../winter-route-geometry.js";
import { composeSouthOption, composeNorthOption, decideRingOptionOffer, RING_OPTION_MAX_EXTRA_LENGTH_M } from "./ringOptionGeometry.js";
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

const PAIRS = [["reykjavik-raudavatn", "selfoss"], ["reykjavik-raudavatn", "hella"]];

describe("composeSouthOption/composeNorthOption extraction (P5b) — the real handler's own 8 responses are unaffected", () => {
  const snapshotPath = path.join(process.cwd(), "docs/ai/tasks/ticket-503/ring-options/evidence/extraction-snapshot-before.json");
  const before = JSON.parse(fs.readFileSync(snapshotPath, "utf8"));
  const dataset = loadGeometryDataset();

  // Ticket #493 ring-option-limit -- the historical snapshot predates the
  // 100km rule, so "option=north" no longer returns a success response at
  // all (rejected -- see below) and "option=south" responses now carry an
  // `options[]` array with only ONE entry (north excluded) instead of two.
  // The historical snapshot file itself is never rewritten; both
  // deviations are handled explicitly here instead.
  for (const [a, b] of PAIRS) {
    for (const [from, to] of [[a, b], [b, a]]) {
      it(`${from}->${to} option=south: real handler response is byte-identical to the pre-extraction snapshot (aside from the #493 additive per-slice "tier" field, the #508 additive per-slice "joinGapM" field, and \`options\` now listing only south -- both stripped/adjusted below)`, async () => {
        const res = makeRes();
        await geometryHandler(makeReq(from, to, "south"), res);
        const beforeBody = before[`${from}|${to}|south`];
        const { slices, options, ...restOfBody } = res.body;
        const strippedSlices = Array.isArray(slices) ? slices.map(({ tier: _tier, joinGapM: _joinGapM, ...s }) => s) : slices;
        const { options: beforeOptions, ...beforeRest } = beforeBody;
        expect({ ...restOfBody, slices: strippedSlices }).toEqual(beforeRest);
        // `options[]` now lists only south (north excluded by the new
        // rule) -- that one remaining entry is still byte-identical to
        // the historical snapshot's own south entry, EXCEPT `label`:
        // Ticket #493 ring-option-limit v3 (S3) replaced the "short/long"
        // labels with route-shape wording, then v4 (C1, F1) replaced that
        // wording again with neutral "Southern route"/"Northern route" --
        // v3's "Route via Hellisheiði" was itself wrong for pairs whose
        // south route doesn't pass through Hellisheiði at all (e.g.
        // Selfoss<->Egilsstaðir/Seyðisfjörður, which runs Selfoss-Hella-
        // Vík), and a fixed heiði/length label would misdescribe some
        // pair either way.
        expect(options).toHaveLength(1);
        const { label: beforeLabel, ...beforeSouth } = beforeOptions.find((o) => o.id === "south");
        const { label: afterLabel, ...afterSouth } = options[0];
        expect(afterSouth).toEqual(beforeSouth);
        expect(beforeLabel).toBe("Short route via Hellisheiði");
        expect(afterLabel).toBe("Southern route");
      });

      it(`${from}->${to} option=north: REJECTED by the new 100km rule (option_outside_distance_limit) -- composeNorthOption's own geometryId/lengthM still match the pre-extraction snapshot's north entry exactly (compose-level unchanged, R5.1)`, async () => {
        const res = makeRes();
        await geometryHandler(makeReq(from, to, "north"), res);
        expect(res.body.status).toBe("unsupported");
        expect(res.body.reason).toBe("option_outside_distance_limit");
        expect(res.body.requestedOption).toBe("north");
        expect(res.body.defaultOption).toBe("south");
        expect(res.body.selectedOption).toBeUndefined();
        expect(res.body.options).toHaveLength(1);
        expect(res.body.options[0].id).toBe("south");

        const beforeNorth = before[`${from}|${to}|north`];
        const composed = composeNorthOption(from, to, dataset);
        expect(composed.geometryId).toBe(beforeNorth.geometryId);
        expect(composed.lengthM).toBeCloseTo(beforeNorth.lengthM, 3);
      });
    }
  }
});

describe("composeSouthOption/composeNorthOption called directly", () => {
  const dataset = loadGeometryDataset();

  it("composeSouthOption resolves reykjavik-raudavatn->selfoss with the pinned geometryId/length", () => {
    const result = composeSouthOption("reykjavik-raudavatn", "selfoss", dataset);
    expect(result.status).toBe("geometry_only");
    expect(result.geometryId).toBe("215a1805457eb42ad937c6d8217f10aa");
    expect(result.lengthM).toBeCloseTo(44984.8, 0);
  });

  it("composeNorthOption resolves reykjavik-raudavatn->selfoss via two legs through Egilsstaðir with the pinned geometryId/length", () => {
    const result = composeNorthOption("reykjavik-raudavatn", "selfoss", dataset);
    expect(result.status).toBe("geometry_only");
    expect(result.geometryId).toBe("d0e0996e7500b868364007e1cad20046");
    expect(result.lengthM).toBeCloseTo(1236038.3, 0);
  });

  it("forward and reverse never share a geometryId (direction-dependent, never a mechanical reversal)", () => {
    const fwd = composeNorthOption("reykjavik-raudavatn", "selfoss", dataset);
    const rev = composeNorthOption("selfoss", "reykjavik-raudavatn", dataset);
    expect(fwd.geometryId).not.toBe(rev.geometryId);
  });
});

// Ticket #493 ring-option-limit, R2/N1 -- a persisted boundary test table
// for the pure decideRingOptionOffer rule (previously only exercised
// indirectly through real-pair fixtures, never with exact 99999/100000/
// 100001 boundary cases, a tie, zero-length inputs, or invalid lengths).
describe("decideRingOptionOffer (R2) -- boundary table", () => {
  it("RING_OPTION_MAX_EXTRA_LENGTH_M is exactly 100000", () => {
    expect(RING_OPTION_MAX_EXTRA_LENGTH_M).toBe(100000);
  });

  it("south shorter: extra=99999 -> both offered, default south, no exclusion", () => {
    const d = decideRingOptionOffer({ southLengthM: 1000, northLengthM: 1000 + 99999 });
    expect(d).toEqual({ offered: ["south", "north"], default: "south", excludedOption: null });
  });

  it("south shorter: extra=100000 (exact boundary, <=) -> both offered, default south, no exclusion", () => {
    const d = decideRingOptionOffer({ southLengthM: 1000, northLengthM: 1000 + 100000 });
    expect(d).toEqual({ offered: ["south", "north"], default: "south", excludedOption: null });
  });

  it("south shorter: extra=100001 (one over) -> south only, north excluded", () => {
    const d = decideRingOptionOffer({ southLengthM: 1000, northLengthM: 1000 + 100001 });
    expect(d).toEqual({ offered: ["south"], default: "south", excludedOption: "north" });
  });

  it("north shorter: extra=99999 -> both offered, default north, no exclusion", () => {
    const d = decideRingOptionOffer({ southLengthM: 1000 + 99999, northLengthM: 1000 });
    expect(d).toEqual({ offered: ["south", "north"], default: "north", excludedOption: null });
  });

  it("north shorter: extra=100000 (exact boundary, <=) -> both offered, default north, no exclusion", () => {
    const d = decideRingOptionOffer({ southLengthM: 1000 + 100000, northLengthM: 1000 });
    expect(d).toEqual({ offered: ["south", "north"], default: "north", excludedOption: null });
  });

  it("north shorter: extra=100001 (one over) -> north only, south excluded", () => {
    const d = decideRingOptionOffer({ southLengthM: 1000 + 100001, northLengthM: 1000 });
    expect(d).toEqual({ offered: ["north"], default: "north", excludedOption: "south" });
  });

  it("tie (equal lengths): south wins the shorterKey tie-break, both offered, extra=0", () => {
    const d = decideRingOptionOffer({ southLengthM: 50000, northLengthM: 50000 });
    expect(d).toEqual({ offered: ["south", "north"], default: "south", excludedOption: null });
  });

  it("zero-length tie (both 0): still valid non-negative lengths, both offered", () => {
    const d = decideRingOptionOffer({ southLengthM: 0, northLengthM: 0 });
    expect(d).toEqual({ offered: ["south", "north"], default: "south", excludedOption: null });
  });

  it("only south has a valid (non-negative finite) length -> south only, no exclusion reason (not a distance-rule rejection)", () => {
    for (const northLengthM of [null, NaN, -1, "44984", undefined, Infinity]) {
      const d = decideRingOptionOffer({ southLengthM: 44984.8, northLengthM });
      expect(d).toEqual({ offered: ["south"], default: "south", excludedOption: null });
    }
  });

  it("only north has a valid (non-negative finite) length -> north only, no exclusion reason", () => {
    const d = decideRingOptionOffer({ southLengthM: null, northLengthM: 1236038.3 });
    expect(d).toEqual({ offered: ["north"], default: "north", excludedOption: null });
  });

  it("neither length is valid -> nothing offered, no default, no exclusion", () => {
    const d = decideRingOptionOffer({ southLengthM: null, northLengthM: NaN });
    expect(d).toEqual({ offered: [], default: null, excludedOption: null });
  });
});
