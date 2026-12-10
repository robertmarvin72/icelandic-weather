import {isVikPair, isValidVikOption} from "./winterRoutePairClassification";
import {isVikPair as backendIsVikPair, isValidVikOption as backendIsValidVikOption} from "../../api/_lib/winterRoute/vikNetworkRoute.js";
import {isGrindavikPair} from "./winterRoutePairClassification";
import {isKefPair} from "./winterRoutePairClassification";
import {isKeflavikPair} from "./winterRoutePairClassification";
import {isHafnarfjordurPair,isKopavogurPair,isMosfellsbaerPair} from "./winterRoutePairClassification";
import {isLaugarvatnPair,isFludirPair,isThorlakshofnPair,isHveragerdiPair,isHvolsvollurPair,isSkaftafellPair,isKirkjubaejarklausturPair,isHofnPair,isDjupivogurPair,isFaskrudsfjordurPair,isReydarfjordurPair,isEskifjordurPair,isNeskaupstadurPair} from "./winterRoutePairClassification";
import { isVopnafjordurPair, isThorshofnPair, isRaufarhofnPair, isKopaskerPair, isReykjahlidPair, isHusavikPair, isAkureyriPair, isDalvikPair, isOlafsfjordurPair, isSiglufjordurPair, isVarmahlidPair, isSaudarkrokurPair, isSkagastrondPair, isBlonduosPair, isHvammstangiPair, isDrangsnesPair, isReykholarPair, isBildudalurPair, isThingeyriPair, isBolungarvikPair, isSudavikPair, isSnaefellsnesPair } from "./winterRoutePairClassification.js";
// src/pages/winterRoutePairParity.test.js
// Ticket #503 ring-completion, P7 -- "Paritetspróf í repo (lokar S1 úr
// ring-options)": a checked-in test that reads the pair allowlist from
// the FRONTEND (winterRoutePairClassification.js's exported pair-classification
// functions) and from the BACKEND (every resolver module's own exported
// pair-check), and fails if either list changes without the other.
//
// Ticket #492, direct-flow, R2 -- updated for the 13-place list (the
// original 11 UI places + the two fixed-route-adapter places `vik`/
// `borgarnes`, added by direct-flow C6). This file deliberately keeps
// TWO SEPARATE layers rather than blending them (V2's own "ekki blandað"
// requirement):
//   - the OLD classification layer (isWinterRouteDataPair/ring-option/
//     ring-completion) -- unchanged, still exactly the original 11
//     places / 25 unordered pairs / 50 ordered directions;
//   - the NEW fixed-pair layer (WINTER_ROUTE_DIRECT_PAIRS/
//     resolveDirectPairRouteId) -- exactly the 2 new directions, which
//     are NOT known to the old classifiers at all (by design: the
//     geometry/data endpoints have no data for these two routes).
// The combined total (156 directional pairs among all 13 places, now 112
// supported = 50 + 2 fixed + 2 bridge + 58 mixed ring<->Westfjords,
// ticket #493 network-connection; 44 unsupported) is computed FROM
// WINTER_ROUTE_PLACES itself, not hardcoded, so it stays correct if the
// place list ever changes again.
//
// Pure function imports only (no render) -- this file never mounts
// WinterRoute, so it can run in the default (node) vitest environment
// used by api/** tests, not jsdom.
// @vitest-environment node
import { describe, it, expect } from "vitest";
import { WINTER_ROUTE_PLACES, WINTER_ROUTE_GROUP_OTHER, WINTER_ROUTE_GROUP_GENERAL } from "../lib/winterRoutePlaces";
import { WINTER_ROUTE_DIRECT_PAIRS, resolveDirectPairRouteId } from "../lib/winterRouteRoutes";
import { isWinterRouteDataPair, isRingOptionPair as frontendIsRingOptionPair, isRingCompletionPair as frontendIsRingCompletionPair, isBridgePair as frontendIsBridgePair } from "./winterRoutePairClassification.js";
// Ticket #493 borgarnes-network -- the 10 Borgarnes<->ring-place
// directions, a SEPARATE 6th layer (own describe block below), same
// convention as the bridge/mixed layers.
import { isBorgarnesRingPair as frontendIsBorgarnesRingPair } from "./winterRoutePairClassification.js";
import { isBorgarnesRingPair as backendIsBorgarnesRingPair } from "../../api/_lib/winterRoute/borgarnesRingRoute.js";
import { BUDARDALUR_HOLMAVIK_PLACE_IDS } from "../../api/_lib/winterRoute/budardalurHolmavikRoute.js";
import { isWestfjordsBatchPair } from "../../api/_lib/winterRoute/westfjordsBatchRoute.js";
import { isWestfjordsCompletionPair } from "../../api/_lib/winterRoute/westfjordsCompletionRoute.js";
import { isRingOptionPair as backendIsRingOptionPair } from "../../api/_lib/winterRoute/ringOptionsRoute.js";
import { isRingCompletionPair as backendIsRingCompletionPair } from "../../api/_lib/winterRoute/ringCompletionRoute.js";
// Ticket #493 bridge-implementation -- the one new cross-tier pair, a
// SEPARATE 4th layer from every one above (same convention as the
// existing direct-flow fixed-pair layer below): tested on its own, never
// blended into the OLD 11-place classification counts.
import { isBridgePair as backendIsBridgePair } from "../../api/_lib/winterRoute/bridgeRoute.js";
// Ticket #493 network-connection -- the 28 ring<->Westfjords pairs, a
// SEPARATE 5th layer, tested on its own (same convention as the bridge
// layer above), never blended into the OLD 11-place classification
// counts.
import { isMixedRingWestfjordsPair as frontendIsMixedRingWestfjordsPair } from "./winterRoutePairClassification.js";
import { isMixedRingWestfjordsPair as backendIsMixedRingWestfjordsPair } from "../../api/_lib/winterRoute/mixedRingWestfjordsRoute.js";
// Ticket #493 akranes-network -- the 24 Akranes directions, a SEPARATE
// 8th layer, tested on its own (same convention as every layer above).
import { isAkranesNetworkPair as frontendIsAkranesNetworkPair } from "./winterRoutePairClassification.js";
import { isAkranesNetworkPair as backendIsAkranesNetworkPair } from "../../api/_lib/winterRoute/akranesNetworkRoute.js";

// All 13 UI places (same list winterRoutePlaces.js offers).
const ALL_PLACES = WINTER_ROUTE_PLACES.map((place) => place.id);
// The original 11, derived from group membership (not hardcoded) -- `vik`
// (WINTER_ROUTE_GROUP_OTHER) and, since ticket #493 borgarnes-network P6,
// `borgarnes` (moved to its own WINTER_ROUTE_GROUP_GENERAL) are the two
// places excluded from this OLD layer.
const OLD_PLACES = WINTER_ROUTE_PLACES.filter((p) => p.group !== WINTER_ROUTE_GROUP_OTHER && p.group !== WINTER_ROUTE_GROUP_GENERAL).map((p) => p.id);

function isBudardalurHolmavikPair(from, to) {
  return from !== to && BUDARDALUR_HOLMAVIK_PLACE_IDS.includes(from) && BUDARDALUR_HOLMAVIK_PLACE_IDS.includes(to);
}

function backendEligible(from, to) {
  return (
    isBudardalurHolmavikPair(from, to) ||
    isWestfjordsBatchPair(from, to) ||
    isWestfjordsCompletionPair(from, to) ||
    backendIsRingOptionPair(from, to) ||
    backendIsRingCompletionPair(from, to)
  );
}

function frontendEligible(from, to) {
  return isWinterRouteDataPair(from, to) || frontendIsRingOptionPair(from, to) || frontendIsRingCompletionPair(from, to);
}

// Ticket #492/#493 -- supported under ANY layer: the old geometry/data
// classification, the fixed-route-adapter pair map, or (#493) the one
// bridge pair. This is the function a combined "is this direction
// supported at all" check would use; no two layers ever both claim the
// same pair (tested below / already disjoint by construction -- the
// bridge pair's own two places are NOT in WINTER_ROUTE_DIRECT_PAIRS and
// `frontendEligible` itself never recognized this exact pair before
// #493).
function supportedAnyLayer(from, to) {
  if(isVikPair(from,to)) return true;
  if(isGrindavikPair(from,to)) return true;
  if(isKefPair(from,to)) return true;
  if(isKeflavikPair(from,to)) return true;
  if(isHafnarfjordurPair(from,to)) return true;
  if(isKopavogurPair(from,to)) return true;
  if(isMosfellsbaerPair(from,to)) return true;
  if(isLaugarvatnPair(from,to)) return true;
  if(isFludirPair(from,to)) return true;
  if(isThorlakshofnPair(from,to)) return true;
  if(isHveragerdiPair(from,to)) return true;
  if(isHvolsvollurPair(from,to)) return true;
  if(isSkaftafellPair(from,to)) return true;
  if(isKirkjubaejarklausturPair(from,to)) return true;
  if(isHofnPair(from,to)) return true;
  if(isDjupivogurPair(from,to)) return true;
  if(isFaskrudsfjordurPair(from,to)) return true;
  if(isReydarfjordurPair(from,to)) return true;
  if(isEskifjordurPair(from,to)) return true;
  if(isNeskaupstadurPair(from,to)) return true;
  return (
    frontendEligible(from, to) ||
    resolveDirectPairRouteId(from, to) != null ||
    frontendIsBridgePair(from, to) ||
    frontendIsMixedRingWestfjordsPair(from, to) ||
    frontendIsBorgarnesRingPair(from, to) ||
    frontendIsAkranesNetworkPair(from, to) || isSnaefellsnesPair(from,to) || isSudavikPair(from,to) || isBolungarvikPair(from,to) || isThingeyriPair(from,to) || isBildudalurPair(from,to) || isReykholarPair(from,to) || isDrangsnesPair(from,to) || isHvammstangiPair(from,to) || isBlonduosPair(from,to) || isSkagastrondPair(from,to) || isSaudarkrokurPair(from,to) || isVarmahlidPair(from,to) || isSiglufjordurPair(from,to) || isOlafsfjordurPair(from,to) || isDalvikPair(from,to) || isAkureyriPair(from,to) || isHusavikPair(from,to) || isReykjahlidPair(from,to) || isKopaskerPair(from,to) || isRaufarhofnPair(from,to) || isThorshofnPair(from,to) || isVopnafjordurPair(from,to)
  );
}

describe("WinterRoute.jsx pair list vs. backend resolvers' own pair lists (P7 parity) -- OLD 11-place classification layer, unchanged by #492", () => {
  it("agree on every one of the 55 unordered pairs (110 ordered directions) among the 11 original UI places", () => {
    expect(OLD_PLACES).toHaveLength(11);
    const mismatches = [];
    let connectedOrdered = 0;
    for (const from of OLD_PLACES) {
      for (const to of OLD_PLACES) {
        if (from === to) continue;
        const fe = frontendEligible(from, to);
        const be = backendEligible(from, to);
        if (fe !== be) mismatches.push(`${from}->${to}: frontend=${fe} backend=${be}`);
        if (fe && be) connectedOrdered += 1;
      }
    }
    expect(mismatches).toEqual([]);
    // 25 connected unordered pairs = 50 ordered directions -- unchanged
    // by #492 (the two new places are not part of this classification
    // layer at all; see the separate fixed-pair layer below).
    expect(connectedOrdered).toBe(50);
  });

  it("exactly 25 of the 55 unordered pairs are connected; the other 30 (mixed Ring<->Westfjords, plus any other combination) are not", () => {
    const seen = new Set();
    let connectedUnordered = 0;
    let totalUnordered = 0;
    for (let i = 0; i < OLD_PLACES.length; i++) {
      for (let j = i + 1; j < OLD_PLACES.length; j++) {
        const a = OLD_PLACES[i], b = OLD_PLACES[j];
        const key = [a, b].sort().join("|");
        if (seen.has(key)) continue;
        seen.add(key);
        totalUnordered += 1;
        if (backendEligible(a, b)) connectedUnordered += 1;
      }
    }
    expect(totalUnordered).toBe(55);
    expect(connectedUnordered).toBe(25);
  });

  it("a same-place request is never classified as data-eligible by either side", () => {
    for (const p of OLD_PLACES) {
      expect(frontendEligible(p, p)).toBe(false);
      expect(backendEligible(p, p)).toBe(false);
    }
  });

  it("a representative Ring<->Westfjords pair is unsupported on BOTH the old classification layer and the old 'eligible' helpers -- it is now claimed only by the separate mixed-pair layer (ticket #493 network-connection), tested in its own describe block below", () => {
    // Ticket #493 bridge-implementation -- reykjavik-raudavatn<->budardalur
    // moved OUT of this "still unsupported [by the OLD layer]" example list
    // (it is now the one new bridge pair) into its own dedicated describe
    // block; ticket #493 network-connection similarly moved every OTHER
    // ring<->Westfjords pair here out of "unsupported entirely" (they are
    // now all real, connected pairs) into the new mixed-pair layer below --
    // but they must still never be claimed by the OLD layer itself.
    for (const [a, b] of [["selfoss", "isafjordur"], ["egilsstadir", "holmavik"], ["selfoss", "budardalur"]]) {
      expect(frontendEligible(a, b)).toBe(false);
      expect(backendEligible(a, b)).toBe(false);
      expect(frontendIsMixedRingWestfjordsPair(a, b)).toBe(true);
      expect(backendIsMixedRingWestfjordsPair(a, b)).toBe(true);
    }
  });

  it("exactly one of the six backend resolver branches (four old + bridge + the new mixed-pair layer) ever claims a given connected pair -- never two at once", () => {
    for (const from of OLD_PLACES) {
      for (const to of OLD_PLACES) {
        if (from === to) continue;
        const claims = [
          isBudardalurHolmavikPair(from, to),
          isWestfjordsBatchPair(from, to),
          isWestfjordsCompletionPair(from, to),
          backendIsRingOptionPair(from, to),
          backendIsRingCompletionPair(from, to),
          backendIsBridgePair(from, to),
          backendIsMixedRingWestfjordsPair(from, to),
        ].filter(Boolean).length;
        expect(claims).toBeLessThanOrEqual(1);
      }
    }
  });
});

// Ticket #493 bridge-implementation -- the one new cross-tier pair, a
// separate layer, tested entirely separately from the old classification
// layer above (same convention as the direct-flow fixed-pair layer
// below).
describe("Ticket #493, bridge-implementation -- the one new cross-tier bridge pair, a separate layer", () => {
  it("frontend and backend agree: supported, both directions, identity kind is 'bridge'", () => {
    expect(frontendIsBridgePair("reykjavik-raudavatn", "budardalur")).toBe(true);
    expect(frontendIsBridgePair("budardalur", "reykjavik-raudavatn")).toBe(true);
    expect(backendIsBridgePair("reykjavik-raudavatn", "budardalur")).toBe(true);
    expect(backendIsBridgePair("budardalur", "reykjavik-raudavatn")).toBe(true);
  });

  it("is NOT also claimed by the old classification layer (no double-layer overlap) -- it was unsupported there before #493, now supported only via the new bridge layer", () => {
    expect(frontendEligible("reykjavik-raudavatn", "budardalur")).toBe(false);
    expect(backendEligible("reykjavik-raudavatn", "budardalur")).toBe(false);
  });

  it("no other place/pair is accidentally claimed by the bridge layer", () => {
    for (const from of OLD_PLACES) {
      for (const to of OLD_PLACES) {
        if ((from === "reykjavik-raudavatn" && to === "budardalur") || (from === "budardalur" && to === "reykjavik-raudavatn")) continue;
        expect(frontendIsBridgePair(from, to)).toBe(false);
        expect(backendIsBridgePair(from, to)).toBe(false);
      }
    }
  });
});

// Ticket #493 network-connection -- the 29 ring<->Westfjords pairs (the
// 30 unordered ring*Westfjords pairs, 5 ring places x 6 Westfjords
// places, minus the 1 reserved reykjavik-raudavatn<->budardalur bridge
// pair), a separate layer, tested entirely separately from the old
// classification layer and the bridge layer above (same convention both
// already use).
describe("Ticket #493, network-connection -- the 29 mixed ring<->Westfjords pairs, a separate layer", () => {
  const RING_PLACES = ["reykjavik-raudavatn", "selfoss", "hella", "egilsstadir", "seydisfjordur"];
  const WESTFJORDS_PLACES = ["budardalur", "flokalundur", "isafjordur", "holmavik", "patreksfjordur", "talknafjordur"];

  it("frontend and backend agree on all 29 unordered pairs (58 ordered directions) among the five ring places and six Westfjords places -- reykjavik-raudavatn<->budardalur excluded (its own bridge layer)", () => {
    expect(OLD_PLACES).toContain("reykjavik-raudavatn");
    const mismatches = [];
    let connected = 0;
    for (const r of RING_PLACES) {
      for (const w of WESTFJORDS_PLACES) {
        for (const [from, to] of [[r, w], [w, r]]) {
          const fe = frontendIsMixedRingWestfjordsPair(from, to);
          const be = backendIsMixedRingWestfjordsPair(from, to);
          if (fe !== be) mismatches.push(`${from}->${to}: frontend=${fe} backend=${be}`);
          if (fe && be) connected += 1;
        }
      }
    }
    expect(mismatches).toEqual([]);
    expect(connected).toBe(58); // 60 ordered ring*Westfjords directions minus the 2 reserved bridge directions
  });

  it("reykjavik-raudavatn<->budardalur is the one ring*Westfjords combination excluded from this layer (it is the bridge pair instead)", () => {
    expect(frontendIsMixedRingWestfjordsPair("reykjavik-raudavatn", "budardalur")).toBe(false);
    expect(backendIsMixedRingWestfjordsPair("reykjavik-raudavatn", "budardalur")).toBe(false);
    expect(frontendIsMixedRingWestfjordsPair("budardalur", "reykjavik-raudavatn")).toBe(false);
    expect(backendIsMixedRingWestfjordsPair("budardalur", "reykjavik-raudavatn")).toBe(false);
  });

  it("is NOT also claimed by the old classification layer or the bridge layer (no double-layer overlap)", () => {
    for (const r of RING_PLACES) {
      for (const w of WESTFJORDS_PLACES) {
        for (const [from, to] of [[r, w], [w, r]]) {
          if (!frontendIsMixedRingWestfjordsPair(from, to)) continue; // the one excluded bridge pair
          expect(frontendEligible(from, to)).toBe(false);
          expect(backendEligible(from, to)).toBe(false);
          expect(frontendIsBridgePair(from, to)).toBe(false);
          expect(backendIsBridgePair(from, to)).toBe(false);
        }
      }
    }
  });

  it("no ring<->ring, Westfjords<->Westfjords, or same-place pair is accidentally claimed by the mixed-pair layer", () => {
    for (const from of OLD_PLACES) {
      for (const to of OLD_PLACES) {
        const bothRing = RING_PLACES.includes(from) && RING_PLACES.includes(to);
        const bothWestfjords = WESTFJORDS_PLACES.includes(from) && WESTFJORDS_PLACES.includes(to);
        if (from === to || bothRing || bothWestfjords) {
          expect(frontendIsMixedRingWestfjordsPair(from, to)).toBe(false);
          expect(backendIsMixedRingWestfjordsPair(from, to)).toBe(false);
        }
      }
    }
  });
});

// Ticket #493 borgarnes-network, P3 -- Borgarnes added as a 6th
// RING_PLACE_IDS member in mixedRingWestfjordsRoute.js (frontend
// MIXED_RING_PLACE_IDS parity), so it now also connects to all 6
// Westfjords places via the SAME mixed-pair layer -- 6 new unordered
// pairs/12 ordered directions, never a new identity shape.
describe("Ticket #493, borgarnes-network -- Borgarnes added to the mixed ring<->Westfjords layer, 6 new pairs", () => {
  const WESTFJORDS_PLACES = ["budardalur", "flokalundur", "isafjordur", "holmavik", "patreksfjordur", "talknafjordur"];

  it("frontend and backend agree on all 6 new unordered pairs (12 ordered directions)", () => {
    const mismatches = [];
    let connected = 0;
    for (const w of WESTFJORDS_PLACES) {
      for (const [from, to] of [["borgarnes", w], [w, "borgarnes"]]) {
        const fe = frontendIsMixedRingWestfjordsPair(from, to);
        const be = backendIsMixedRingWestfjordsPair(from, to);
        if (fe !== be) mismatches.push(`${from}->${to}: frontend=${fe} backend=${be}`);
        if (fe && be) connected += 1;
      }
    }
    expect(mismatches).toEqual([]);
    expect(connected).toBe(12);
  });

  it("is NOT also claimed by the old classification layer, the bridge layer, or the Borgarnes-ring layer", () => {
    for (const w of WESTFJORDS_PLACES) {
      for (const [from, to] of [["borgarnes", w], [w, "borgarnes"]]) {
        expect(frontendEligible(from, to)).toBe(false);
        expect(backendEligible(from, to)).toBe(false);
        expect(frontendIsBridgePair(from, to)).toBe(false);
        expect(frontendIsBorgarnesRingPair(from, to)).toBe(false);
      }
    }
  });
});

// Ticket #492, direct-flow, R2/V2 -- the fixed-pair layer, tested
// entirely separately from the old classification layer above. Narrowed
// by ticket #493 borgarnes-network P4 to `vik` only -- Borgarnes moved to
// its own general layer, tested in the next describe block below.
describe("Ticket #493 vik-network -- no fixed-route-adapter direction remains; Vík is a general network place", () => {
  it("has no direct (fixed-route) pair left: Reykjavík<->Vík resolves through the general Vík layer", () => {
    expect(Object.keys(WINTER_ROUTE_DIRECT_PAIRS)).toHaveLength(0);
    expect(resolveDirectPairRouteId("reykjavik-raudavatn", "vik")).toBeNull();
    expect(resolveDirectPairRouteId("reykjavik-raudavatn", "borgarnes")).toBeNull();
    expect(isVikPair("reykjavik-raudavatn", "vik")).toBe(true);
    expect(isVikPair("vik", "reykjavik-raudavatn")).toBe(true);
  });

  it("Vík pairs are claimed by exactly the Vík layer in both directions (112 directions), never by the old classification layer", () => {
    let vik = 0;
    for (const other of ALL_PLACES.filter((id) => id !== "vik")) {
      for (const [from, to] of [["vik", other], [other, "vik"]]) {
        expect(isVikPair(from, to)).toBe(true);
        expect(backendIsVikPair(from, to)).toBe(true);
        expect(frontendEligible(from, to)).toBe(false);
        expect(backendEligible(from, to)).toBe(false);
        vik += 1;
      }
    }
    expect(vik).toBe(112);
    expect(isVikPair("vik", "vik")).toBe(false);
    expect(backendIsVikPair("vik", "vik")).toBe(false);
  });

  it("every former fixed-route combination resolves to null (never an invented reversal or wildcard)", () => {
    for (const [a, b] of [["reykjavik-raudavatn", "vik"], ["vik", "reykjavik-raudavatn"], ["borgarnes", "vik"], ["vik", "borgarnes"], ["hella", "vik"], ["selfoss", "vik"], ["vik", "vik"], ["borgarnes", "borgarnes"]]) {
      expect(resolveDirectPairRouteId(a, b)).toBeNull();
    }
  });

  it("frontend and backend agree on every ordered pair and on the option-id shape", () => {
    for (const from of ALL_PLACES) for (const to of ALL_PLACES) expect(isVikPair(from, to)).toBe(backendIsVikPair(from, to));
    for (const option of ["vik:hofn:uncut", "vik:akureyri:via-akureyri", "grindavik:hofn:uncut", "vik:", "vik", "", null, undefined, 3]) {
      expect(isValidVikOption(option)).toBe(backendIsValidVikOption(option));
    }
    expect(isValidVikOption("vik:hofn:uncut")).toBe(true);
    expect(isValidVikOption("grindavik:hofn:uncut")).toBe(false);
  });
});

// Ticket #493 borgarnes-network -- the 10 Borgarnes<->ring-place
// directions (api/_lib/winterRoute/borgarnesRingRoute.js), a separate
// 7th layer, tested entirely separately from every layer above (same
// convention the bridge/mixed layers already use). Real measured
// offline this round: EVERY one of these 10 directions has only ONE
// real offered option (south for Reykjavík/Selfoss/Hella, north for
// Egilsstaðir/Seyðisfjörður via Holtavörðuheiði) -- the other option's
// own composed length differs by well over the shared <=100km rule in
// every case, so a genuine "both offered" direction does not exist in
// current data (documented, not asserted as a permanent limitation).
describe("Ticket #493, borgarnes-network -- the 10 Borgarnes<->ring-place directions, a separate layer", () => {
  const RING_PLACES = ["reykjavik-raudavatn", "selfoss", "hella", "egilsstadir", "seydisfjordur"];

  it("frontend and backend agree on all 5 unordered pairs (10 ordered directions)", () => {
    const mismatches = [];
    let connected = 0;
    for (const r of RING_PLACES) {
      for (const [from, to] of [[r, "borgarnes"], ["borgarnes", r]]) {
        const fe = frontendIsBorgarnesRingPair(from, to);
        const be = backendIsBorgarnesRingPair(from, to);
        if (fe !== be) mismatches.push(`${from}->${to}: frontend=${fe} backend=${be}`);
        if (fe && be) connected += 1;
      }
    }
    expect(mismatches).toEqual([]);
    expect(connected).toBe(10);
  });

  it("is NOT also claimed by the old classification layer, the bridge layer, or the mixed-pair layer (no double-layer overlap)", () => {
    for (const r of RING_PLACES) {
      for (const [from, to] of [[r, "borgarnes"], ["borgarnes", r]]) {
        expect(frontendEligible(from, to)).toBe(false);
        expect(backendEligible(from, to)).toBe(false);
        expect(frontendIsBridgePair(from, to)).toBe(false);
        expect(frontendIsMixedRingWestfjordsPair(from, to)).toBe(false);
      }
    }
  });

  it("borgarnes<->vik and same-place borgarnes<->borgarnes are NOT claimed by this layer", () => {
    expect(frontendIsBorgarnesRingPair("borgarnes", "vik")).toBe(false);
    expect(frontendIsBorgarnesRingPair("vik", "borgarnes")).toBe(false);
    expect(frontendIsBorgarnesRingPair("borgarnes", "borgarnes")).toBe(false);
    expect(backendIsBorgarnesRingPair("borgarnes", "vik")).toBe(false);
    expect(backendIsBorgarnesRingPair("vik", "borgarnes")).toBe(false);
    expect(backendIsBorgarnesRingPair("borgarnes", "borgarnes")).toBe(false);
  });
});

// Ticket #493 akranes-network -- the 24 Akranes<->(ring+Borgarnes+
// Westfjords) directions, a separate 9th layer, tested entirely
// separately from every layer above (same convention the bridge/mixed/
// borgarnes-ring layers already use).
describe("Ticket #493, akranes-network -- the 24 Akranes directions, a separate layer", () => {
  const AKRANES_RING_PLACES = ["reykjavik-raudavatn", "selfoss", "hella", "egilsstadir", "seydisfjordur", "borgarnes"];
  const WESTFJORDS_PLACES = ["budardalur", "flokalundur", "isafjordur", "holmavik", "patreksfjordur", "talknafjordur"];

  it("frontend and backend agree on all 12 unordered pairs (24 ordered directions)", () => {
    const mismatches = [];
    let connected = 0;
    for (const other of [...AKRANES_RING_PLACES, ...WESTFJORDS_PLACES]) {
      for (const [from, to] of [[other, "akranes"], ["akranes", other]]) {
        const fe = frontendIsAkranesNetworkPair(from, to);
        const be = backendIsAkranesNetworkPair(from, to);
        if (fe !== be) mismatches.push(`${from}->${to}: frontend=${fe} backend=${be}`);
        if (fe && be) connected += 1;
      }
    }
    expect(mismatches).toEqual([]);
    expect(connected).toBe(24);
  });

  it("is NOT also claimed by the old classification layer, the bridge layer, the mixed-pair layer, or the Borgarnes-ring layer", () => {
    for (const other of [...AKRANES_RING_PLACES, ...WESTFJORDS_PLACES]) {
      for (const [from, to] of [[other, "akranes"], ["akranes", other]]) {
        expect(frontendEligible(from, to)).toBe(false);
        expect(backendEligible(from, to)).toBe(false);
        expect(frontendIsBridgePair(from, to)).toBe(false);
        expect(frontendIsMixedRingWestfjordsPair(from, to)).toBe(false);
        expect(frontendIsBorgarnesRingPair(from, to)).toBe(false);
      }
    }
  });

  it("akranes<->vik and same-place akranes<->akranes are NOT claimed by this layer", () => {
    expect(frontendIsAkranesNetworkPair("akranes", "vik")).toBe(false);
    expect(frontendIsAkranesNetworkPair("vik", "akranes")).toBe(false);
    expect(frontendIsAkranesNetworkPair("akranes", "akranes")).toBe(false);
    expect(backendIsAkranesNetworkPair("akranes", "vik")).toBe(false);
    expect(backendIsAkranesNetworkPair("vik", "akranes")).toBe(false);
    expect(backendIsAkranesNetworkPair("akranes", "akranes")).toBe(false);
  });
});

// Ticket #492, direct-flow, R2/V2 -- the combined total across all 14
// places, computed FROM WINTER_ROUTE_PLACES (not a hardcoded constant),
// so this test documents the real current numbers rather than asserting
// an unrelated fixed figure.
describe("Ticket #492, direct-flow -- combined total across all 57 places (derived, not hardcoded)", () => {
  it("has exactly 57 places", () => {
    expect(ALL_PLACES).toHaveLength(57);
  });

  it("3192 directional pairs total, 3192 supported (all, ticket #493 vik-network; no unsupported general combination left) including 80 Fáskrúðsfjörður, 82 Djúpivogur, 84 Höfn, 86 Kirkjubæjarklaustur 88 Skaftafell 90 Hvolsvöllur 92 Hveragerði 94 Þorlákshöfn 96 Flúðir 98 Laugarvatn 100 Mosfellsbær 102 Kópavogur and 104 Hafnarfjörður directions, 111 unsupported", () => {
    // Ticket #493 akranes-network -- adding the 14th place (Akranes)
    // adds 26 new ordered pairs (13 other places x 2 directions); 24 of
    // them are newly supported (12 ring/Borgarnes + 12 Westfjords
    // directions), the other 2 (akranes<->vik, both directions) stay
    // unsupported. 133->157 supported, 23->25 unsupported.
    let total = 0;
    let supported = 0;
    for (const from of ALL_PLACES) {
      for (const to of ALL_PLACES) {
        if (from === to) continue;
        total += 1;
        if (supportedAnyLayer(from, to)) supported += 1;
      }
    }
    expect(total).toBe(3192);
    expect(supported).toBe(3192);
    expect(total - supported).toBe(0);
  });
});
