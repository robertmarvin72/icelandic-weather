// Ticket #504, P4/section-3 -- "runtime max 18 points" is a fact about the
// CURRENT frozen route geometry, not a code-enforced limit: neither
// winter-route-data.js nor forecastFetch.js has a max-points constant or
// chunking guard. This test demonstrates the actual max across every
// supported direction (and, for the two option pairs, every south/north
// variant) using the real resolver modules -- offline, no network call --
// and asserts each response carries exactly one of the three identity
// shapes, never a blend. It intentionally does not assert a production
// guard exists, because none does.
import { describe, it, expect } from "vitest";
import { WINTER_ROUTE_PLACES } from "../../../src/lib/winterRoutePlaces.js";
import {
  isBudardalurHolmavikPair,
  isWestfjordsBatchPair,
  isWestfjordsCompletionPair,
  isRingOptionPair,
  isRingCompletionPair,
} from "../../../src/pages/winterRoutePairClassification.js";
import { resolveBudardalurHolmavikGeometry, orderedForecastPoints } from "./budardalurHolmavikRoute.js";
import { resolveWestfjordsBatchGeometry } from "./westfjordsBatchRoute.js";
import { resolveWestfjordsCompletionGeometry } from "./westfjordsCompletionRoute.js";
import { resolveRingOptionGeometry } from "./ringOptionsRoute.js";
import { resolveRingCompletionGeometry } from "./ringCompletionRoute.js";

const ids = WINTER_ROUTE_PLACES.map((p) => p.id);
const directedPairs = [];
for (const a of ids) for (const b of ids) if (a !== b) directedPairs.push([a, b]);

// Ticket #493 ring-option-limit v4 (U4/F3) -- any ring-option resolver
// failure whose reason is NOT the owner-approved 100km rule itself
// (collected while building `allCases` below, then asserted empty by a
// dedicated test) -- never silently dropped the way the old south-only
// survey would have dropped it.
const ringOptionUnexpectedFailures = [];

function casesFor(from, to) {
  if (isBudardalurHolmavikPair(from, to)) {
    const geo = resolveBudardalurHolmavikGeometry(from, to);
    const pts = orderedForecastPoints(from);
    return [{ label: `${from}->${to}`, ok: geo.ok, pointCount: pts.length, identity: { regionVersion: geo.regionVersion } }];
  }
  if (isWestfjordsBatchPair(from, to)) {
    const geo = resolveWestfjordsBatchGeometry(from, to);
    return [{ label: `${from}->${to}`, ok: geo.ok, pointCount: geo.ok ? geo.pointIds.length : 0, identity: { regionVersion: geo.regionVersion } }];
  }
  if (isWestfjordsCompletionPair(from, to)) {
    const geo = resolveWestfjordsCompletionGeometry(from, to);
    return [{ label: `${from}->${to}`, ok: geo.ok, pointCount: geo.ok ? geo.pointIds.length : 0, identity: { regionVersion: geo.regionVersion } }];
  }
  if (isRingOptionPair(from, to)) {
    // Ticket #493 ring-option-limit v4 (U4/F3) -- the v3 survey only ever
    // called the resolver with option="south", so it could never have
    // noticed that "north" is ALSO offered on 8 of these 18 directions
    // (the N-cut generalization's both-offered pairs). Call the real
    // resolver for BOTH options on every direction instead -- never
    // hardcode which pairs have north -- and exclude a result from this
    // survey ONLY when it's rejected purely by the owner-approved 100km
    // rule (reason === "option_outside_distance_limit"); any other
    // non-ok result is recorded as an unexpected failure (asserted empty
    // by a dedicated test below), never silently dropped.
    const cases = [];
    for (const option of ["south", "north"]) {
      const geo = resolveRingOptionGeometry(from, to, option);
      if (!geo.ok) {
        if (geo.reason !== "option_outside_distance_limit") {
          ringOptionUnexpectedFailures.push({ label: `${from}->${to}(${option})`, reason: geo.reason });
        }
        continue;
      }
      cases.push({
        label: `${from}->${to}(${option})`, ok: true,
        pointCount: geo.pointIds.length,
        identity: { selectedOption: option, policyVersion: geo.policyVersion, datasetVersion: geo.datasetVersion },
      });
    }
    return cases;
  }
  if (isRingCompletionPair(from, to)) {
    const geo = resolveRingCompletionGeometry(from, to);
    return [{ label: `${from}->${to}`, ok: geo.ok, pointCount: geo.ok ? geo.pointIds.length : 0, identity: { datasetVersion: geo.datasetVersion } }];
  }
  return [];
}

const allCases = directedPairs.flatMap(([a, b]) => casesFor(a, b));

describe("Ticket #504 -- runtime max points across all supported directions (offline, no network)", () => {
  // Ticket #493 ring-option-limit v4 (U4/F3) -- 50->58 cases: the v3
  // survey only ever called the resolver with option="south" for the 18
  // ring-option directions, so it could never see that "north" is ALSO
  // offered on 8 of them. Calling the resolver for both options on every
  // direction (18 south + 8 north = 26 offered option-cases, 10 north
  // rejected by the 100km rule and excluded, 0 other failures) adds
  // exactly 8 cases over the old south-only survey's 18 -- a measured
  // fact about today's data, not a new runtime case-count guarantee.
  it("produces 58 cases: one per directed pair, except the 18 ring-option directions which contribute every REAL offered option (18 south + 8 north = 26, not 18)", () => {
    expect(allCases.length).toBe(58);
  });

  it("every case resolves ok", () => {
    for (const c of allCases) expect(c.ok, c.label).toBe(true);
  });

  // Ticket #493 ring-option-limit v4 (U4/F3) -- no ring-option resolver
  // call failed for any reason OTHER than the owner-approved 100km rule
  // itself (measured: exactly 10, all "option_outside_distance_limit",
  // on the 10 north-only directions) -- any other failure reason would
  // have been silently dropped by a south-only survey and must instead
  // fail this test.
  it("no unexpected (non-distance-limit) ring-option resolver failures (measured: 10 rejected, all option_outside_distance_limit)", () => {
    expect(ringOptionUnexpectedFailures).toEqual([]);
  });

  // Ticket #493 ring-option-limit v3 (S4) -- 16 -> 17: Rauðavatn<->
  // Seyðisfjörður's "south" variant (T2 point-splice) now carries one
  // more point than the old single generic route did, still well under
  // the #504 18-point ceiling. v4 (U4/F3): now measured across ALL
  // offered variants (not just south) -- Selfoss<->Seyðisfjörður's
  // "north" variant (newly included by this round) also measures 17,
  // so the maximum is unchanged but now has four labels at it, not two.
  it("max(pointCount) is exactly 17 (Rauðavatn<->Seyðisfjörður south, Selfoss<->Seyðisfjörður north), not merely <= 17 -- the current frozen-data fact, not a guaranteed/enforced ceiling", () => {
    const max = Math.max(...allCases.map((c) => c.pointCount));
    expect(max).toBe(17);
    const atMax = allCases.filter((c) => c.pointCount === max).map((c) => c.label);
    expect(atMax.sort()).toEqual([
      "reykjavik-raudavatn->seydisfjordur(south)",
      "selfoss->seydisfjordur(north)",
      "seydisfjordur->reykjavik-raudavatn(south)",
      "seydisfjordur->selfoss(north)",
    ]);
  });

  it("no case exceeds 17 points", () => {
    for (const c of allCases) expect(c.pointCount, c.label).toBeLessThanOrEqual(17);
  });

  it("every case carries exactly one of the three identity shapes, never blended", () => {
    for (const c of allCases) {
      const keys = Object.keys(c.identity).filter((k) => c.identity[k] !== undefined);
      const hasRegion = keys.includes("regionVersion");
      const hasOption = keys.includes("selectedOption");
      const hasGeneric = keys.includes("datasetVersion") && !hasOption;
      const shapeCount = [hasRegion, hasOption, hasGeneric].filter(Boolean).length;
      expect(shapeCount, c.label).toBe(1);
    }
  });
});
