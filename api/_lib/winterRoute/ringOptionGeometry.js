// api/_lib/winterRoute/ringOptionGeometry.js
//
// Ticket #503 ring-options, P5(b) -- a PURE extraction of
// composeSouthOption/composeNorthOption out of api/winter-route-geometry.js
// (where they lived at roughly lines 274-331), so the new
// api/winter-route-data.js ring-pair branch can reuse the exact same
// production geometry-composition logic without a second, possibly
// drifting copy and without an HTTP self-call to the geometry API.
//
// Byte-for-byte unchanged behavior: no logic was altered, only moved.
// winter-route-geometry.js's own 8-variant JSON responses (south/north x
// Selfoss/Hella x both directions) are verified identical before/after
// this move in api/winter-route-geometry.test.js's own regression suite
// and in ringOptionGeometry.test.js's own snapshot comparison against the
// real handler.

import crypto from "crypto";
import { composeGeometryPath } from "./geometryComposition.js";
import { buildMvpDirectedInput } from "./raudavatnSelfossMvpPolicy.js";
import { buildNorthDirectedInput } from "./raudavatnSelfossNorthOption.js";
import { composeSouthViaNCut, composeNorthViaNCut } from "./ringNCutOption.js";

// South option: the existing, unchanged MVP pilot (buildMvpDirectedInput,
// south connector sourceId -1) -- byte-for-byte the same input as before
// ring-options-mvp existed (P3).
export function composeSouthOption(from, to, dataset) {
  const { lines: southLines, policy } = buildMvpDirectedInput({ lines: dataset.lines, tier: dataset.tier });
  const fromMapped = dataset.endpoints[from];
  const toMapped = dataset.endpoints[to];
  const result = composeGeometryPath({
    crs: dataset.crs,
    tier: dataset.tier,
    mode: "directed",
    policy,
    lines: southLines,
    from: { placeId: from, x: fromMapped.x, y: fromMapped.y },
    to: { placeId: to, x: toMapped.x, y: toMapped.y },
  });
  return { ...result, policyVersion: policy.policyVersion, linesById: new Map(southLines.map((l) => [l.sourceId, l])) };
}

// North option: two FIXED legs through the Egilsstaðir (E1) junction --
// from/to -> E1, then E1 -> to/from's own counterpart, using the SAME
// north lines/policy for both legs (P1/P2). Direction and option are
// independent: Selfoss->R1 north composes Selfoss->E1 then E1->R1 (which
// needs the two Hádegismóar connectors) -- never a mechanical reversal of
// the R1->Selfoss north result.
export function composeNorthOption(from, to, dataset) {
  const { lines: northLines, policy } = buildNorthDirectedInput({ lines: dataset.lines, tier: dataset.tier });
  const fromMapped = dataset.endpoints[from];
  const toMapped = dataset.endpoints[to];
  const e1 = dataset.endpoints.egilsstadir;
  const fromPoint = { placeId: from, x: fromMapped.x, y: fromMapped.y };
  const toPoint = { placeId: to, x: toMapped.x, y: toMapped.y };
  const e1Point = { placeId: "egilsstadir", x: e1.x, y: e1.y };
  const linesById = new Map(northLines.map((l) => [l.sourceId, l]));

  const composeLeg = (a, b) =>
    composeGeometryPath({ crs: dataset.crs, tier: dataset.tier, mode: "directed", policy, lines: northLines, from: a, to: b });

  const leg1 = composeLeg(fromPoint, e1Point);
  if (leg1.status !== "geometry_only") {
    return { status: "unsupported", reason: leg1.reason ?? "no_directed_path", policyVersion: policy.policyVersion, linesById };
  }
  const leg2 = composeLeg(e1Point, toPoint);
  if (leg2.status !== "geometry_only") {
    return { status: "unsupported", reason: leg2.reason ?? "no_directed_path", policyVersion: policy.policyVersion, linesById };
  }

  const slices = [...leg1.slices, ...leg2.slices];
  const lengthM = leg1.lengthM + leg2.lengthM;
  // A single combined id for the two-leg route -- derived from both real
  // leg geometryIds, never Date.now()/random, never reusing either leg's
  // own id alone (P5: stable per input, distinct per option/direction).
  const geometryId = crypto.createHash("sha256").update(`${leg1.geometryId}|${leg2.geometryId}`).digest("hex").slice(0, 32);

  return { status: "geometry_only", geometryId, lengthM, slices, policyVersion: policy.policyVersion, linesById };
}

// Ticket #493 ring-option-limit — the one owner-approved rule (2026-12-01,
// issue #493 "Eigandaákvörðun 1. desember 2026: Raunhæfir valkostir um
// Hringveginn"): the longer Ring Road option is offered only if it is at
// most this many metres longer than the shorter one. A single named
// constant, never a general policy/config framework.
export const RING_OPTION_MAX_EXTRA_LENGTH_M = 100000;

function isValidNonNegativeLength(value) {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

// R2 -- the pure numeric comparison rule, deliberately separated from the
// real compose* calls above so the 99999/100000/100001 boundary, tie,
// reversed-input, and invalid-length cases can be tested directly with
// small synthetic fixtures, without pretending any of them are a real
// generic-pair route. `southLengthM`/`northLengthM` are `null` (not NaN/
// Infinity) for an invalid/incomparable length -- same convention
// isValidNonNegativeLength enforces before calling this.
export function decideRingOptionOffer({ southLengthM, northLengthM }) {
  const southValid = isValidNonNegativeLength(southLengthM);
  const northValid = isValidNonNegativeLength(northLengthM);

  if (southValid && northValid) {
    const southShorter = southLengthM <= northLengthM; // tie -> south wins, preserved
    const shorterKey = southShorter ? "south" : "north";
    const longerKey = southShorter ? "north" : "south";
    const extraM = southShorter ? northLengthM - southLengthM : southLengthM - northLengthM;
    if (extraM <= RING_OPTION_MAX_EXTRA_LENGTH_M) {
      return { offered: ["south", "north"], default: shorterKey, excludedOption: null };
    }
    return { offered: [shorterKey], default: shorterKey, excludedOption: longerKey };
  }
  if (southValid || northValid) {
    const only = southValid ? "south" : "north";
    return { offered: [only], default: only, excludedOption: null };
  }
  return { offered: [], default: null, excludedOption: null };
}

// R2 — the ONE shared rule, used by BOTH api/winter-route-geometry.js
// (options[]/default selection) and resolveRingOptionGeometry (data-side,
// BEFORE any upstream fetch) — composing both options here is pure/local
// (no network), so computing it once per request is cheap and keeps the
// two endpoints from ever disagreeing. `south`/`north` are compared by
// REQUESTED direction (never a canonical/reversed length) because `from`/
// `to` are already baked into composeSouthOption/composeNorthOption's own
// calls below.
//
// Returns { offered: [...ids], default: id|null, byOption: { south:
// {status,lengthM,excludedReason?}, north: {...} }, results: {south,north} }
// (`results` carries the full composeSouthOption/composeNorthOption return
// objects, for callers that need linesById/slices/geometryId/policyVersion
// once an option is confirmed offered).
// Ticket #493 ring-option-limit v3 -- pairs outside the original four-pair
// MVP pilot (Rauðavatn<->Selfoss/Hella) use the N-cut composition
// (ringNCutOption.js) instead of the E1-pivot composeSouthOption/
// composeNorthOption above, which degenerates for any pair where
// Egilsstaðir itself is an endpoint (see that module's own header and
// docs/ai/tasks/ticket-493/ring-option-limit/cc-report.md "Umferð 2"). The
// original four pairs' own composeSouthOption/composeNorthOption calls are
// completely unchanged -- this is an additive dispatch, never a rewrite.
const ORIGINAL_MVP_PAIR_KEYS = new Set([
  "reykjavik-raudavatn|selfoss", "selfoss|reykjavik-raudavatn",
  "reykjavik-raudavatn|hella", "hella|reykjavik-raudavatn",
]);

function isOriginalMvpPair(from, to) {
  return ORIGINAL_MVP_PAIR_KEYS.has(`${from}|${to}`);
}

export function resolveRingOptions(from, to, dataset) {
  const useNCut = !isOriginalMvpPair(from, to);
  const results = useNCut
    ? { south: composeSouthViaNCut(from, to, dataset), north: composeNorthViaNCut(from, to, dataset) }
    : { south: composeSouthOption(from, to, dataset), north: composeNorthOption(from, to, dataset) };
  const southLengthM = results.south.status === "geometry_only" && isValidNonNegativeLength(results.south.lengthM) ? results.south.lengthM : null;
  const northLengthM = results.north.status === "geometry_only" && isValidNonNegativeLength(results.north.lengthM) ? results.north.lengthM : null;

  const decision = decideRingOptionOffer({ southLengthM, northLengthM });
  const byOption = {
    south: { status: results.south.status, lengthM: southLengthM },
    north: { status: results.north.status, lengthM: northLengthM },
  };
  if (decision.excludedOption) byOption[decision.excludedOption].excludedReason = "option_outside_distance_limit";

  return { offered: decision.offered, default: decision.default, byOption, results };
}
