// api/_lib/winterRoute/ringCompletionGeometryCrossCheck.test.js
// Ticket #503 ring-completion, P5/P9(a) -- "próf sem kallar geometry-
// handler og ber geometryId/lengthM/slices saman við gagnasvarið fyrir
// allar 16, ekki resolver við sjálfan sig". Calls the REAL, unmodified
// api/winter-route-geometry.js handler and compares its own
// geometryId/lengthM/idButurIds against the resolver's own output --
// never resolver-vs-itself.
//
// Ticket #493 ring-option-limit v3 (S4) -- 14 of the original 16
// directions moved to "option" identity (a real second ring direction
// exists for them too). Egilsstaðir<->Seyðisfjörður (a dead-end spur with
// no second route) is the only pair still cross-checked against
// resolveRingCompletionGeometry/the plain generic branch below; the 14
// moved directions get their own cross-check against
// resolveRingOptionGeometry/the ring-option branch in the second describe
// block.
// @vitest-environment node
import { describe, it, expect } from "vitest";
import geometryHandler from "../../winter-route-geometry.js";
import { resolveRingCompletionGeometry } from "./ringCompletionRoute.js";
import { resolveRingOptionGeometry } from "./ringOptionsRoute.js";

function makeReq(from, to, option) {
  const query = { from, to };
  if (option !== undefined) query.option = option;
  return { method: "GET", query };
}
function makeRes() {
  return {
    statusCode: 200, headers: {}, body: null,
    setHeader(n, v) { this.headers[n] = v; },
    status(c) { this.statusCode = c; return this; },
    json(p) { this.body = p; return this; },
    end() { return this; },
  };
}

const GENERIC_PAIRS = [["egilsstadir", "seydisfjordur"]];

describe("ring-completion resolver vs. the real /api/winter-route-geometry handler (not resolver-vs-itself)", () => {
  for (const [a, b] of GENERIC_PAIRS) {
    for (const [from, to] of [[a, b], [b, a]]) {
      it(`${from}->${to}: geometryId/lengthM/idButurIds match the real geometry handler exactly, no selectedOption/policyVersion`, async () => {
        const res = makeRes();
        await geometryHandler(makeReq(from, to), res);
        expect(res.body.status).toBe("geometry_only");
        expect(res.body.selectedOption).toBeUndefined();
        expect(res.body.policyVersion).toBeUndefined();
        expect(typeof res.body.datasetVersion).toBe("string");

        const geo = resolveRingCompletionGeometry(from, to);
        expect(geo.ok).toBe(true);
        expect(geo.geometryId).toBe(res.body.geometryId);
        expect(geo.lengthM).toBeCloseTo(res.body.lengthM, 6);
        expect(geo.datasetVersion).toBe(res.body.datasetVersion);

        const realIdButurIds = [];
        for (const s of res.body.slices) {
          if (s.idbutur == null) continue;
          if (!realIdButurIds.includes(s.idbutur)) realIdButurIds.push(s.idbutur);
        }
        expect(geo.idButurList).toEqual(realIdButurIds);
      });
    }
  }

  it("a stray option=north on a generic pair is ignored by the real handler too (same geometryId as without it)", async () => {
    const res1 = makeRes();
    await geometryHandler(makeReq("egilsstadir", "seydisfjordur"), res1);
    const res2 = makeRes();
    await geometryHandler(makeReq("egilsstadir", "seydisfjordur", "north"), res2);
    expect(res2.body.geometryId).toBe(res1.body.geometryId);
    expect(res2.body.selectedOption).toBeUndefined();
  });
});

// Ticket #493 ring-option-limit v3 (S4) -- the 14 directions moved from
// ring-completion to ring-option identity. South is offered on every one
// of them; north is additionally offered for Rauðavatn/Selfoss<->
// Egilsstaðir/Seyðisfjörður (8 directions) -- everywhere Hella is one of
// the two places (Hella<->Egilsstaðir/Seyðisfjörður, Selfoss<->Hella, 6
// directions), north is excluded by the <=100km rule, so only south is
// cross-checked there.
const OPTION_PAIRS_BOTH_OFFERED = [
  ["reykjavik-raudavatn", "egilsstadir"], ["reykjavik-raudavatn", "seydisfjordur"],
  ["selfoss", "egilsstadir"], ["selfoss", "seydisfjordur"],
];
const OPTION_PAIRS_SOUTH_ONLY = [
  ["selfoss", "hella"], ["hella", "egilsstadir"], ["hella", "seydisfjordur"],
];

describe("ring-option resolver vs. the real /api/winter-route-geometry handler, for the 14 directions moved from ring-completion identity (S4)", () => {
  function expectMatches(res, geo) {
    expect(res.body.status).toBe("geometry_only");
    expect(res.body.mode).toBe("directed");
    expect(typeof res.body.policyVersion).toBe("string");
    expect(geo.ok).toBe(true);
    expect(geo.geometryId).toBe(res.body.geometryId);
    expect(geo.lengthM).toBeCloseTo(res.body.lengthM, 6);
    expect(geo.policyVersion).toBe(res.body.policyVersion);

    const realIdButurIds = [];
    for (const s of res.body.slices) {
      if (s.idbutur == null) continue;
      if (!realIdButurIds.includes(s.idbutur)) realIdButurIds.push(s.idbutur);
    }
    expect(geo.idButurList).toEqual(realIdButurIds);
  }

  // Ticket #493 ring-option-limit v4 (U1(a), F1) -- the real handler's own
  // `options[].label` on EVERY one of the 8 both-offered directions (both
  // orders), checked literally, never "Route via Hellisheiði"/"Route via
  // the Ring Road" (v3's own wording, itself wrong here: Selfoss<->
  // Egilsstaðir/Seyðisfjörður's south route runs Selfoss-Hella-Vík, never
  // Hellisheiði). `via` (computed separately from the real composed
  // slices) still carries the actual named places, unaffected by label
  // wording.
  const OPTION_LABEL_TEXT = { south: "Southern route", north: "Northern route" };
  for (const [a, b] of OPTION_PAIRS_BOTH_OFFERED) {
    for (const [from, to] of [[a, b], [b, a]]) {
      for (const option of ["south", "north"]) {
        it(`${from}->${to} option=${option}: geometryId/lengthM/idButurIds match the real geometry handler exactly, and options[] carries the correct literal "${OPTION_LABEL_TEXT[option]}" label (never Hellisheiði/Hringveginn/Ring Road wording)`, async () => {
          const res = makeRes();
          await geometryHandler(makeReq(from, to, option), res);
          expect(res.body.selectedOption).toBe(option);
          expectMatches(res, resolveRingOptionGeometry(from, to, option));

          const selected = res.body.options.find((o) => o.id === option);
          expect(selected.label).toBe(OPTION_LABEL_TEXT[option]);
          for (const o of res.body.options) {
            expect(o.label).not.toMatch(/Hellisheiði|Hringveginn|Ring Road/);
          }
        });
      }
    }
  }

  for (const [a, b] of OPTION_PAIRS_SOUTH_ONLY) {
    for (const [from, to] of [[a, b], [b, a]]) {
      it(`${from}->${to} option=south: geometryId/lengthM/idButurIds match the real geometry handler exactly; option=north rejected by the 100km rule`, async () => {
        const res = makeRes();
        await geometryHandler(makeReq(from, to, "south"), res);
        expect(res.body.selectedOption).toBe("south");
        expectMatches(res, resolveRingOptionGeometry(from, to, "south"));

        const northRes = makeRes();
        await geometryHandler(makeReq(from, to, "north"), northRes);
        expect(northRes.body.status).toBe("unsupported");
        expect(northRes.body.reason).toBe("option_outside_distance_limit");
      });
    }
  }
});
