// api/_lib/winterRoute/ringOptionsGeometryCrossCheck.test.js
// Ticket #503 ring-options, P6(a)/P9(a) -- "próf sem kallar geometry-
// handler og ber geometryId/lengthM/slices saman við gagnasvarið fyrir
// allar 8, ekki resolver við sjálfan sig". Calls the REAL, unmodified
// api/winter-route-geometry.js handler for all 8 variants and compares
// its own geometryId/lengthM/idButurIds against
// resolveRingOptionGeometry's own output.
// @vitest-environment node
import { describe, it, expect } from "vitest";
import geometryHandler from "../../winter-route-geometry.js";
import { resolveRingOptionGeometry } from "./ringOptionsRoute.js";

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

describe("ring-options resolver vs. the real /api/winter-route-geometry handler (not resolver-vs-itself)", () => {
  for (const [a, b] of PAIRS) {
    for (const [from, to] of [[a, b], [b, a]]) {
      it(`${from}->${to} option=south: geometryId/lengthM/idButurIds match the real geometry handler exactly`, async () => {
        const res = makeRes();
        await geometryHandler(makeReq(from, to, "south"), res);
        expect(res.body.status).toBe("geometry_only");
        expect(res.body.selectedOption).toBe("south");

        const geo = resolveRingOptionGeometry(from, to, "south");
        expect(geo.ok).toBe(true);
        expect(geo.geometryId).toBe(res.body.geometryId);
        expect(geo.lengthM).toBeCloseTo(res.body.lengthM, 6);
        expect(geo.datasetVersion).toBe(res.body.datasetVersion);
        expect(geo.policyVersion).toBe(res.body.policyVersion);

        const realIdButurIds = [];
        for (const s of res.body.slices) {
          if (s.idbutur == null) continue;
          if (!realIdButurIds.includes(s.idbutur)) realIdButurIds.push(s.idbutur);
        }
        expect(geo.idButurList).toEqual(realIdButurIds);
      });

      // Ticket #493 ring-option-limit -- "north" is now rejected by the
      // 100km rule on BOTH sides; the cross-check becomes "both agree it
      // is rejected, for the same reason", never a success-shape
      // comparison (there is no successful geometry to compare any more).
      it(`${from}->${to} option=north: BOTH the geometry handler and the data resolver reject it for the same reason (option_outside_distance_limit), never a mismatched one-sided success`, async () => {
        const res = makeRes();
        await geometryHandler(makeReq(from, to, "north"), res);
        expect(res.body.status).toBe("unsupported");
        expect(res.body.reason).toBe("option_outside_distance_limit");
        expect(res.body.selectedOption).toBeUndefined();

        const geo = resolveRingOptionGeometry(from, to, "north");
        expect(geo.ok).toBe(false);
        expect(geo.reason).toBe("option_outside_distance_limit");
      });
    }
  }
});
