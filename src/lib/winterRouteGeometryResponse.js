// src/lib/winterRouteGeometryResponse.js
//
// Ticket #493 bridge-implementation -- `isBridgePair` is a tiny, pure,
// dependency-free pair check (no React, no further imports); reused here
// rather than re-declared a third time (it already exists once in
// src/pages/winterRoutePairClassification.js and once in
// api/_lib/winterRoute/bridgeRoute.js). This is the only src/lib module
// importing from src/pages/ -- not a server/bundler boundary (both are
// plain frontend modules bundled together), just avoiding a second
// frontend copy of the same literal pair-key set.
import { isVikPair, isValidVikOption, isGrindavikPair, isValidGrindavikOption, isKefPair, isValidKefOption, isKeflavikPair, isValidKeflavikOption, isHafnarfjordurPair, isValidHafnarfjordurOption, isKopavogurPair, isValidKopavogurOption, isMosfellsbaerPair, isValidMosfellsbaerOption, isLaugarvatnPair, isValidLaugarvatnOption, isFludirPair, isValidFludirOption, isThorlakshofnPair, isValidThorlakshofnOption, isHveragerdiPair, isValidHveragerdiOption, isHvolsvollurPair, isValidHvolsvollurOption, isSkaftafellPair, isValidSkaftafellOption, isKirkjubaejarklausturPair, isValidKirkjubaejarklausturOption, isHofnPair, isValidHofnOption, isDjupivogurPair, isValidDjupivogurOption, isFaskrudsfjordurPair, isValidFaskrudsfjordurOption, isReydarfjordurPair, isValidReydarfjordurOption, isEskifjordurPair, isValidEskifjordurOption, isNeskaupstadurPair, isValidNeskaupstadurOption, isVopnafjordurPair, isValidVopnafjordurOption, isThorshofnPair, isValidThorshofnOption, isRaufarhofnPair, isValidRaufarhofnOption, isKopaskerPair, isValidKopaskerOption, isReykjahlidPair, isValidReykjahlidOption, isHusavikPair, isValidHusavikOption, isAkureyriPair, isValidAkureyriOption, isDalvikPair, isValidDalvikOption, isOlafsfjordurPair, isValidOlafsfjordurOption, isSiglufjordurPair, isValidSiglufjordurOption, isVarmahlidPair, isValidVarmahlidOption, isSaudarkrokurPair, isValidSaudarkrokurOption, isSkagastrondPair, isValidSkagastrondOption, isBlonduosPair, isValidBlonduosOption, isHvammstangiPair, isValidHvammstangiOption, isDrangsnesPair, isValidDrangsnesOption, isReykholarPair, isValidReykholarOption, isBildudalurPair, isValidBildudalurOption, isThingeyriPair, isValidThingeyriOption, isBolungarvikPair, isValidBolungarvikOption, isSudavikPair, isValidSudavikOption, isSnaefellsnesPair, isValidSnaefellsnesOption, isBridgePair, isMixedRingWestfjordsPair, isAkranesNetworkPair, akranesPairKind } from "../pages/winterRoutePairClassification";
//
// Ticket #502 — pure helpers interpreting a real /api/winter-route-geometry
// response (ticket #501) for the new "Velja staði" Frá/Til UI. No React, no
// fetch — the component owns the request lifecycle (abort/generation
// guard/draft-vs-applied, approved-prompt-v1.md P4); these functions only
// decide WHAT the already-resolved {httpStatus, payload} pair means and
// how to read its display-relevant fields, so that logic is independently
// testable against real response shapes without rendering anything.

export const WINTER_ROUTE_OUTCOME = {
  GEOMETRY_ONLY: "geometry_only",
  SAME_PLACE: "same_place",
  NO_ROUTE: "no_route",
  ERROR: "error",
  // Ticket #492, direct-flow, C2 -- a fixed-route-adapter result (a real
  // /api/winter-route response reused as-is), never produced by
  // classifyWinterRouteGeometryResponse() below (the geometry endpoint is
  // never called for these two pairs at all) -- set directly by the
  // caller. Listed here only because it's a sibling UI-facing outcome
  // value checked the same way (`view.outcome === ...`) as the others.
  FIXED_ROUTE: "fixed_route",
  // Ticket #493 ring-option-limit, R3(2) -- an EXPLICITLY requested ring
  // option rejected by the owner-approved 100km rule (not a general "no
  // route", not an error): the UI shows a specific message and a one-
  // action recovery to the default shorter option, never a silent switch.
  OPTION_OUTSIDE_LIMIT: "option_outside_distance_limit",
};

const KNOWN_PAYLOAD_STATUSES = new Set(["geometry_only", "same_place", "unsupported"]);

// P4(c)/(d): classify a resolved response into exactly one of four UI-facing
// outcomes. `applied` is the {from, to, option} the request was actually
// sent for (option may be null/undefined). Never trusts a 200 body without
// checking it actually answers THIS applied request.
export function classifyWinterRouteGeometryResponse({ httpStatus, payload, applied }) {
  if (typeof httpStatus !== "number" || payload == null || typeof payload !== "object") {
    return { outcome: WINTER_ROUTE_OUTCOME.ERROR };
  }

  // A 400 unknown_place_id for a pair drawn entirely from this UI's own
  // frozen 11-id list (flokalundur<->ring-pilot) is a legitimate "no route
  // in the route base yet" outcome, not a system error -- the UI never
  // sends an id outside that list, so every such 400 it can ever receive
  // is this case by construction.
  if (httpStatus === 400 && payload.error === "unknown_place_id") {
    return { outcome: WINTER_ROUTE_OUTCOME.NO_ROUTE };
  }
  if (httpStatus !== 200) {
    return { outcome: WINTER_ROUTE_OUTCOME.ERROR };
  }

  if (payload.from !== applied.from || payload.to !== applied.to) {
    return { outcome: WINTER_ROUTE_OUTCOME.ERROR };
  }
  if (typeof payload.schemaVersion !== "number") {
    return { outcome: WINTER_ROUTE_OUTCOME.ERROR };
  }
  // I1 -- the one bridge pair's envelope deliberately carries `tier:
  // null` on EVERY status (its real per-half tier/length/provenance
  // lives on `components[]` instead, since no single number could
  // honestly describe a two-tier response); `components` itself is only
  // ever present on a `geometry_only` result (same as `coordinates`/
  // `slices` for every other pair -- an `unsupported` bridge response
  // carries no components either). Every other pair still requires a
  // numeric `tier` on every status, unchanged -- this is never a
  // general relaxation of the rule.
  // Ticket #493 network-connection -- the mixed ring<->Westfjords pairs
  // are a second cross-tier shape, same `tier: null` + 2-component
  // envelope convention as the bridge pair (no single number could
  // honestly describe this blended ring+Westfjords response either).
  // Ticket #493 akranes-network -- a THIRD cross-tier shape: Akranes's
  // own ring/Borgarnes destinations compose 2 legs (Akranes region +
  // ring), but Westfjords destinations compose 3 (Akranes region + ring
  // + Westfjords region) -- never exactly 2 for every Akranes pair, so
  // this one gets its own expected-component-count check instead of the
  // shared literal `2`.
  const isAkranesApplied = isAkranesNetworkPair(applied.from, applied.to);
  const isCrossTierApplied = isBridgePair(applied.from, applied.to) || isMixedRingWestfjordsPair(applied.from, applied.to) || isAkranesApplied;
  if (isVikPair(applied.from,applied.to)) {
    if(payload.tier !== null || typeof payload.vikVersion !== "string" || !payload.vikVersion) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
    if(payload.status === "geometry_only" && (!isValidVikOption(payload.selectedOption) || typeof payload.policyVersion !== "string" || typeof payload.junctionVersion !== "string" || !Array.isArray(payload.components) || payload.components.length < 1 || payload.components.length > 6)) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
  } else if (isGrindavikPair(applied.from,applied.to)) {
    if(payload.tier !== null || typeof payload.grindavikVersion !== "string" || !payload.grindavikVersion) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
    if(payload.status === "geometry_only" && (!isValidGrindavikOption(payload.selectedOption) || typeof payload.policyVersion !== "string" || typeof payload.junctionVersion !== "string" || !Array.isArray(payload.components) || payload.components.length < 1 || payload.components.length > 6)) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
  } else if (isKefPair(applied.from,applied.to)) {
    if(payload.tier !== null || typeof payload.kefVersion !== "string" || !payload.kefVersion) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
    if(payload.status === "geometry_only" && (!isValidKefOption(payload.selectedOption) || typeof payload.policyVersion !== "string" || typeof payload.junctionVersion !== "string" || !Array.isArray(payload.components) || payload.components.length < 1 || payload.components.length > 6)) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
  } else if (isKeflavikPair(applied.from,applied.to)) {
    if(payload.tier !== null || typeof payload.keflavikVersion !== "string" || !payload.keflavikVersion) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
    if(payload.status === "geometry_only" && (!isValidKeflavikOption(payload.selectedOption) || typeof payload.policyVersion !== "string" || typeof payload.junctionVersion !== "string" || !Array.isArray(payload.components) || payload.components.length < 1 || payload.components.length > 6)) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
  } else if (isHafnarfjordurPair(applied.from,applied.to)) {
    if(payload.tier !== null || typeof payload.hafnarfjordurVersion !== "string" || !payload.hafnarfjordurVersion) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
    if(payload.status === "geometry_only" && (!isValidHafnarfjordurOption(payload.selectedOption) || typeof payload.policyVersion !== "string" || typeof payload.junctionVersion !== "string" || !Array.isArray(payload.components) || payload.components.length < 1 || payload.components.length > 6)) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
  } else if (isKopavogurPair(applied.from,applied.to)) {
    if(payload.tier !== null || typeof payload.kopavogurVersion !== "string" || !payload.kopavogurVersion) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
    if(payload.status === "geometry_only" && (!isValidKopavogurOption(payload.selectedOption) || typeof payload.policyVersion !== "string" || typeof payload.junctionVersion !== "string" || !Array.isArray(payload.components) || payload.components.length < 1 || payload.components.length > 6)) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
  } else if (isMosfellsbaerPair(applied.from,applied.to)) {
    if(payload.tier !== null || typeof payload.mosfellsbaerVersion !== "string" || !payload.mosfellsbaerVersion) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
    if(payload.status === "geometry_only" && (!isValidMosfellsbaerOption(payload.selectedOption) || typeof payload.policyVersion !== "string" || typeof payload.junctionVersion !== "string" || !Array.isArray(payload.components) || payload.components.length < 1 || payload.components.length > 6)) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
  } else if (isLaugarvatnPair(applied.from,applied.to)) {
    if(payload.tier !== null || typeof payload.laugarvatnVersion !== "string" || !payload.laugarvatnVersion) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
    if(payload.status === "geometry_only" && (!isValidLaugarvatnOption(payload.selectedOption) || typeof payload.policyVersion !== "string" || typeof payload.junctionVersion !== "string" || !Array.isArray(payload.components) || payload.components.length < 1 || payload.components.length > 6)) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
  } else if (isFludirPair(applied.from,applied.to)) {
    if(payload.tier !== null || typeof payload.fludirVersion !== "string" || !payload.fludirVersion) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
    if(payload.status === "geometry_only" && (!isValidFludirOption(payload.selectedOption) || typeof payload.policyVersion !== "string" || typeof payload.junctionVersion !== "string" || !Array.isArray(payload.components) || payload.components.length < 1 || payload.components.length > 6)) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
  } else if (isThorlakshofnPair(applied.from,applied.to)) {
    if(payload.tier !== null || typeof payload.thorlakshofnVersion !== "string" || !payload.thorlakshofnVersion) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
    if(payload.status === "geometry_only" && (!isValidThorlakshofnOption(payload.selectedOption) || typeof payload.policyVersion !== "string" || typeof payload.junctionVersion !== "string" || !Array.isArray(payload.components) || payload.components.length < 1 || payload.components.length > 6)) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
  } else if (isHveragerdiPair(applied.from,applied.to)) {
    if(payload.tier !== null || typeof payload.hveragerdiVersion !== "string" || !payload.hveragerdiVersion) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
    if(payload.status === "geometry_only" && (!isValidHveragerdiOption(payload.selectedOption) || typeof payload.policyVersion !== "string" || typeof payload.junctionVersion !== "string" || !Array.isArray(payload.components) || payload.components.length < 1 || payload.components.length > 5)) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
  } else if (isHvolsvollurPair(applied.from,applied.to)) {
    if(payload.tier !== null || typeof payload.hvolsvollurVersion !== "string" || !payload.hvolsvollurVersion) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
    if(payload.status === "geometry_only" && (!isValidHvolsvollurOption(payload.selectedOption) || typeof payload.policyVersion !== "string" || typeof payload.junctionVersion !== "string" || !Array.isArray(payload.components) || payload.components.length < 1 || payload.components.length > 5)) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
  } else if (isSkaftafellPair(applied.from,applied.to)) {
    if(payload.tier !== null || typeof payload.skaftafellVersion !== "string" || !payload.skaftafellVersion) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
    if(payload.status === "geometry_only" && (!isValidSkaftafellOption(payload.selectedOption) || typeof payload.policyVersion !== "string" || typeof payload.junctionVersion !== "string" || !Array.isArray(payload.components) || payload.components.length < 1 || payload.components.length > 5)) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
  } else if (isKirkjubaejarklausturPair(applied.from,applied.to)) {
    if(payload.tier !== null || typeof payload.kirkjubaejarklausturVersion !== "string" || !payload.kirkjubaejarklausturVersion) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
    if(payload.status === "geometry_only" && (!isValidKirkjubaejarklausturOption(payload.selectedOption) || typeof payload.policyVersion !== "string" || typeof payload.junctionVersion !== "string" || !Array.isArray(payload.components) || payload.components.length < 1 || payload.components.length > 5)) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
  } else if (isHofnPair(applied.from,applied.to)) {
    if(payload.tier !== null || typeof payload.hofnVersion !== "string" || !payload.hofnVersion) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
    if(payload.status === "geometry_only" && (!isValidHofnOption(payload.selectedOption) || typeof payload.policyVersion !== "string" || typeof payload.junctionVersion !== "string" || !Array.isArray(payload.components) || payload.components.length < 1 || payload.components.length > 5)) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
  } else if (isDjupivogurPair(applied.from,applied.to)) {
    if(payload.tier !== null || typeof payload.djupivogurVersion !== "string" || !payload.djupivogurVersion) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
    if(payload.status === "geometry_only" && (!isValidDjupivogurOption(payload.selectedOption) || typeof payload.policyVersion !== "string" || typeof payload.junctionVersion !== "string" || !Array.isArray(payload.components) || payload.components.length < 1 || payload.components.length > 5)) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
  } else if (isFaskrudsfjordurPair(applied.from,applied.to)) {
    if(payload.tier !== null || typeof payload.faskrudsfjordurVersion !== "string" || !payload.faskrudsfjordurVersion) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
    if(payload.status === "geometry_only" && (!isValidFaskrudsfjordurOption(payload.selectedOption) || typeof payload.policyVersion !== "string" || typeof payload.junctionVersion !== "string" || !Array.isArray(payload.components) || payload.components.length < 1 || payload.components.length > 4)) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
  } else if (isReydarfjordurPair(applied.from,applied.to)) {
    if(payload.tier !== null || typeof payload.reydarfjordurVersion !== "string" || !payload.reydarfjordurVersion) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
    if(payload.status === "geometry_only" && (!isValidReydarfjordurOption(payload.selectedOption) || typeof payload.policyVersion !== "string" || typeof payload.junctionVersion !== "string" || !Array.isArray(payload.components) || payload.components.length < 1 || payload.components.length > 4)) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
  } else if (isEskifjordurPair(applied.from,applied.to)) {
    if(payload.tier !== null || typeof payload.eskifjordurVersion !== "string" || !payload.eskifjordurVersion) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
    if(payload.status === "geometry_only" && (!isValidEskifjordurOption(payload.selectedOption) || typeof payload.policyVersion !== "string" || typeof payload.junctionVersion !== "string" || !Array.isArray(payload.components) || payload.components.length < 1 || payload.components.length > 4)) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
  } else if (isNeskaupstadurPair(applied.from,applied.to)) {
    if(payload.tier !== null || typeof payload.neskaupstadurVersion !== "string" || !payload.neskaupstadurVersion) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
    if(payload.status === "geometry_only" && (!isValidNeskaupstadurOption(payload.selectedOption) || typeof payload.policyVersion !== "string" || typeof payload.junctionVersion !== "string" || !Array.isArray(payload.components) || payload.components.length < 1 || payload.components.length > 4)) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
  } else if (isVopnafjordurPair(applied.from,applied.to)) {
    if(payload.tier !== null || typeof payload.vopnafjordurVersion !== "string" || !payload.vopnafjordurVersion) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
    if(payload.status === "geometry_only" && (!isValidVopnafjordurOption(payload.selectedOption) || typeof payload.policyVersion !== "string" || typeof payload.junctionVersion !== "string" || !Array.isArray(payload.components) || payload.components.length < 1 || payload.components.length > 4)) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
  } else if (isThorshofnPair(applied.from,applied.to)) {
    if(payload.tier !== null || typeof payload.thorshofnVersion !== "string" || !payload.thorshofnVersion) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
    if(payload.status === "geometry_only" && (!isValidThorshofnOption(payload.selectedOption) || typeof payload.policyVersion !== "string" || typeof payload.junctionVersion !== "string" || !Array.isArray(payload.components) || payload.components.length < 1 || payload.components.length > 4)) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
  } else if (isRaufarhofnPair(applied.from,applied.to)) {
    if(payload.tier !== null || typeof payload.raufarhofnVersion !== "string" || !payload.raufarhofnVersion) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
    if(payload.status === "geometry_only" && (!isValidRaufarhofnOption(payload.selectedOption) || typeof payload.policyVersion !== "string" || typeof payload.junctionVersion !== "string" || !Array.isArray(payload.components) || payload.components.length < 1 || payload.components.length > 4)) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
  } else if (isKopaskerPair(applied.from,applied.to)) {
    if(payload.tier !== null || typeof payload.kopaskerVersion !== "string" || !payload.kopaskerVersion) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
    if(payload.status === "geometry_only" && (!isValidKopaskerOption(payload.selectedOption) || typeof payload.policyVersion !== "string" || typeof payload.junctionVersion !== "string" || !Array.isArray(payload.components) || payload.components.length < 1 || payload.components.length > 4)) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
  } else if (isReykjahlidPair(applied.from,applied.to)) {
    if(payload.tier !== null || typeof payload.reykjahlidVersion !== "string" || !payload.reykjahlidVersion) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
    if(payload.status === "geometry_only" && (!isValidReykjahlidOption(payload.selectedOption) || typeof payload.policyVersion !== "string" || typeof payload.junctionVersion !== "string" || !Array.isArray(payload.components) || payload.components.length < 1 || payload.components.length > 4)) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
  } else if (isHusavikPair(applied.from,applied.to)) {
    if(payload.tier !== null || typeof payload.husavikVersion !== "string" || !payload.husavikVersion) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
    if(payload.status === "geometry_only" && (!isValidHusavikOption(payload.selectedOption) || typeof payload.policyVersion !== "string" || typeof payload.junctionVersion !== "string" || !Array.isArray(payload.components) || payload.components.length < 1 || payload.components.length > 4)) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
  } else if (isAkureyriPair(applied.from,applied.to)) {
    if(payload.tier !== null || typeof payload.akureyriVersion !== "string" || !payload.akureyriVersion) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
    if(payload.status === "geometry_only" && (!isValidAkureyriOption(payload.selectedOption) || typeof payload.policyVersion !== "string" || typeof payload.junctionVersion !== "string" || !Array.isArray(payload.components) || payload.components.length < 1 || payload.components.length > 4)) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
  } else if (isDalvikPair(applied.from,applied.to)) {
    if(payload.tier !== null || typeof payload.dalvikVersion !== "string" || !payload.dalvikVersion) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
    if(payload.status === "geometry_only" && (!isValidDalvikOption(payload.selectedOption) || typeof payload.policyVersion !== "string" || typeof payload.junctionVersion !== "string" || !Array.isArray(payload.components) || payload.components.length < 1 || payload.components.length > 4)) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
  } else if (isOlafsfjordurPair(applied.from,applied.to)) {
    if(payload.tier !== null || typeof payload.olafsfjordurVersion !== "string" || !payload.olafsfjordurVersion) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
    if(payload.status === "geometry_only" && (!isValidOlafsfjordurOption(payload.selectedOption) || typeof payload.policyVersion !== "string" || typeof payload.junctionVersion !== "string" || !Array.isArray(payload.components) || payload.components.length < 1 || payload.components.length > 4)) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
  } else if (isSiglufjordurPair(applied.from,applied.to)) {
    if(payload.tier !== null || typeof payload.siglufjordurVersion !== "string" || !payload.siglufjordurVersion) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
    if(payload.status === "geometry_only" && (!isValidSiglufjordurOption(payload.selectedOption) || typeof payload.policyVersion !== "string" || typeof payload.junctionVersion !== "string" || !Array.isArray(payload.components) || payload.components.length < 1 || payload.components.length > 4)) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
  } else if (isVarmahlidPair(applied.from,applied.to)) {
    if(payload.tier !== null || typeof payload.varmahlidVersion !== "string" || !payload.varmahlidVersion) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
    if(payload.status === "geometry_only" && (!isValidVarmahlidOption(payload.selectedOption) || typeof payload.policyVersion !== "string" || typeof payload.junctionVersion !== "string" || !Array.isArray(payload.components) || payload.components.length < 1 || payload.components.length > 4)) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
  } else if (isSaudarkrokurPair(applied.from,applied.to)) {
    if(payload.tier !== null || typeof payload.saudarkrokurVersion !== "string" || !payload.saudarkrokurVersion) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
    if(payload.status === "geometry_only" && (!isValidSaudarkrokurOption(payload.selectedOption) || typeof payload.policyVersion !== "string" || typeof payload.junctionVersion !== "string" || !Array.isArray(payload.components) || payload.components.length < 1 || payload.components.length > 4)) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
  } else if (isSkagastrondPair(applied.from,applied.to)) {
    if(payload.tier !== null || typeof payload.skagastrondVersion !== "string" || !payload.skagastrondVersion) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
    if(payload.status === "geometry_only" && (!isValidSkagastrondOption(payload.selectedOption) || typeof payload.policyVersion !== "string" || typeof payload.junctionVersion !== "string" || !Array.isArray(payload.components) || payload.components.length < 1 || payload.components.length > 4)) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
  } else if (isBlonduosPair(applied.from,applied.to)) {
    if(payload.tier !== null || typeof payload.blonduosVersion !== "string" || !payload.blonduosVersion) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
    if(payload.status === "geometry_only" && (!isValidBlonduosOption(payload.selectedOption) || typeof payload.policyVersion !== "string" || typeof payload.junctionVersion !== "string" || !Array.isArray(payload.components) || payload.components.length < 1 || payload.components.length > 4)) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
  } else if (isHvammstangiPair(applied.from,applied.to)) {
    if(payload.tier !== null || typeof payload.hvammstangiVersion !== "string" || !payload.hvammstangiVersion) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
    if(payload.status === "geometry_only" && (!isValidHvammstangiOption(payload.selectedOption) || typeof payload.policyVersion !== "string" || typeof payload.junctionVersion !== "string" || !Array.isArray(payload.components) || payload.components.length < 1 || payload.components.length > 4)) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
  } else if (isDrangsnesPair(applied.from,applied.to)) {
    if(payload.tier !== null || typeof payload.drangsnesVersion !== "string" || !payload.drangsnesVersion) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
    if(payload.status === "geometry_only" && (!isValidDrangsnesOption(payload.selectedOption) || typeof payload.policyVersion !== "string" || typeof payload.junctionVersion !== "string" || !Array.isArray(payload.components) || payload.components.length < 1 || payload.components.length > 4)) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
  } else if (isReykholarPair(applied.from,applied.to)) {
    if(payload.tier !== null || typeof payload.reykholarVersion !== "string" || !payload.reykholarVersion) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
    if(payload.status === "geometry_only" && (!isValidReykholarOption(payload.selectedOption) || typeof payload.policyVersion !== "string" || typeof payload.junctionVersion !== "string" || !Array.isArray(payload.components) || payload.components.length < 1 || payload.components.length > 4)) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
  } else if (isBildudalurPair(applied.from,applied.to)) {
    if(payload.tier !== null || typeof payload.bildudalurVersion !== "string" || !payload.bildudalurVersion) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
    if(payload.status === "geometry_only" && (!isValidBildudalurOption(payload.selectedOption) || typeof payload.policyVersion !== "string" || typeof payload.junctionVersion !== "string" || !Array.isArray(payload.components) || payload.components.length < 1 || payload.components.length > 4)) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
  } else if (isThingeyriPair(applied.from,applied.to)) {
    if(payload.tier !== null || typeof payload.thingeyriVersion !== "string" || !payload.thingeyriVersion) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
    if(payload.status === "geometry_only" && (!isValidThingeyriOption(payload.selectedOption) || typeof payload.policyVersion !== "string" || typeof payload.junctionVersion !== "string" || !Array.isArray(payload.components) || payload.components.length < 1 || payload.components.length > 4)) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
  } else if (isBolungarvikPair(applied.from,applied.to)) {
    if(payload.tier !== null || typeof payload.bolungarvikVersion !== "string" || !payload.bolungarvikVersion) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
    if(payload.status === "geometry_only" && (!isValidBolungarvikOption(payload.selectedOption) || typeof payload.policyVersion !== "string" || typeof payload.junctionVersion !== "string" || !Array.isArray(payload.components) || payload.components.length < 1 || payload.components.length > 4)) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
  } else if (isSudavikPair(applied.from,applied.to)) {
    if(payload.tier !== null || typeof payload.sudavikVersion !== "string" || !payload.sudavikVersion) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
    if(payload.status === "geometry_only" && (!isValidSudavikOption(payload.selectedOption) || typeof payload.policyVersion !== "string" || typeof payload.junctionVersion !== "string" || !Array.isArray(payload.components) || payload.components.length < 1 || payload.components.length > 4)) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
  } else if (isSnaefellsnesPair(applied.from,applied.to)) {
    if(payload.tier !== null || typeof payload.snaefellsnesRegionVersion !== "string" || !payload.snaefellsnesRegionVersion) return { outcome: WINTER_ROUTE_OUTCOME.ERROR };
    if(payload.status === "geometry_only" && (!isValidSnaefellsnesOption(payload.selectedOption) || typeof payload.policyVersion !== "string" || typeof payload.junctionVersion !== "string")) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
    if(payload.status === "geometry_only" && (!Array.isArray(payload.components) || payload.components.length < 1 || payload.components.length > 4)) return {outcome:WINTER_ROUTE_OUTCOME.ERROR};
  } else if (isCrossTierApplied) {
    if (payload.tier !== null) return { outcome: WINTER_ROUTE_OUTCOME.ERROR };
    const expectedComponents = isAkranesApplied ? (akranesPairKind(applied.from, applied.to) === "mixed" ? 3 : 2) : 2;
    if (payload.status === "geometry_only" && (!Array.isArray(payload.components) || payload.components.length !== expectedComponents)) {
      return { outcome: WINTER_ROUTE_OUTCOME.ERROR };
    }
  } else if (typeof payload.tier !== "number") {
    return { outcome: WINTER_ROUTE_OUTCOME.ERROR };
  }
  if (!KNOWN_PAYLOAD_STATUSES.has(payload.status)) {
    return { outcome: WINTER_ROUTE_OUTCOME.ERROR };
  }
  // Ticket #493 ring-option-limit, R3(2) -- checked BEFORE the general
  // selectedOption echo guard just below (a rejected option never echoes
  // selectedOption at all, which that guard would otherwise reject as
  // ERROR) and before the generic unsupported->NO_ROUTE path further
  // down. Validated strictly, not just "has this reason string": from/to
  // already matched above; here `requestedOption` must echo
  // `applied.option`, `options` must be a real array, and `selectedOption`
  // must be ABSENT (never set on the rejected option, per the backend's
  // own binding) -- a malformed payload that merely carries the right
  // reason string without the right shape is still ERROR.
  if (payload.status === "unsupported" && payload.reason === WINTER_ROUTE_OUTCOME.OPTION_OUTSIDE_LIMIT) {
    if (
      applied.option == null ||
      payload.requestedOption !== applied.option ||
      !Array.isArray(payload.options) ||
      payload.selectedOption !== undefined
    ) {
      return { outcome: WINTER_ROUTE_OUTCOME.ERROR };
    }
    return { outcome: WINTER_ROUTE_OUTCOME.OPTION_OUTSIDE_LIMIT, payload };
  }

  // The API silently ignores `option` on a pair without options -- if the
  // UI sent one, the response's own selectedOption must echo it back, or
  // this is treated as an invalid response (never "that option got picked").
  if (applied.option != null && payload.selectedOption !== applied.option) {
    return { outcome: WINTER_ROUTE_OUTCOME.ERROR };
  }

  if (payload.status === "unsupported") return { outcome: WINTER_ROUTE_OUTCOME.NO_ROUTE };
  if (payload.status === "same_place") return { outcome: WINTER_ROUTE_OUTCOME.SAME_PLACE, payload };
  return { outcome: WINTER_ROUTE_OUTCOME.GEOMETRY_ONLY, payload };
}

// P6(a): selectable options only exist when the real response actually has
// more than one. Today that is only reykjavik-raudavatn<->selfoss/hella.
export function winterRouteGeometryOptions(payload) {
  return Array.isArray(payload?.options) ? payload.options : [];
}

export function winterRouteHasSelectableOptions(payload) {
  return winterRouteGeometryOptions(payload).length > 1;
}

// P5(a): `via` comes from the selected option's own `via` when options
// exist, otherwise the top-level `via` -- either may legitimately be
// absent (ring pairs without options carry no top-level `via` at all).
export function winterRouteDisplayVia(payload) {
  const options = winterRouteGeometryOptions(payload);
  const selected = options.find((o) => o.id === payload?.selectedOption);
  if (selected && Array.isArray(selected.via)) return selected.via;
  return Array.isArray(payload?.via) ? payload.via : [];
}

// P5(d): shown whenever a real estimated connector is actually present,
// regardless of surface (Westfjords -4/-5 or ring-pilot -1/-2/-3) -- the
// key itself may be absent, which counts as 0, never as "estimated".
export function winterRouteShowsEstimatedConnectorNote(payload) {
  return (payload?.estimatedConnectorLengthM ?? 0) > 0;
}

// P5(e): read generically from accessApproach[<id>], never hardcoded to
// "talknafjordur" -- works the same for any place id on any surface that
// happens to carry this flag.
export function winterRouteAccessPointShortFlag(payload, placeId) {
  return payload?.accessApproach?.[placeId]?.routeEndsShortOfOwnerCoordinate === true;
}

// P6(b): i18n key for an option's label, read by option.id, never the raw
// English options[].label from the API. Ticket #493 network-connection --
// via-baulan/via-hrutafjordur are the two mixed ring<->Westfjords junction
// options, never south/north (that pair always keeps its own ring-
// direction meaning).
const SIGLU_OPTION_LABEL_KEYS = {
  "west76:direct": "winterRouteOptionSigluWestDirect",
  "west76:via-holtavorduheidi": "winterRouteOptionSigluWestHolt",
  "west76:via-akureyri": "winterRouteOptionSigluWestAkureyri",
  "west76:via-vegamot": "winterRouteOptionSigluWestVegamot",
  "west76:via-skogarstrond": "winterRouteOptionSigluWestSkogarstrond",
  "west76:via-baulan": "winterRouteOptionSigluWestBaulan",
  "west76:via-hrutafjordur": "winterRouteOptionSigluWestHrut",
  "west76:halfdan:via-baulan": "winterRouteOptionSigluWestHalfdanBaulan",
  "west76:halfdan:via-hrutafjordur": "winterRouteOptionSigluWestHalfdanHrut",
  "west76:airport63:via-baulan": "winterRouteOptionSigluWestAirportBaulan",
  "west76:airport63:via-hrutafjordur": "winterRouteOptionSigluWestAirportHrut",
  "east82:direct": "winterRouteOptionSigluEastDirect",
  "east82:via-holtavorduheidi": "winterRouteOptionSigluEastHolt",
  "east82:via-akureyri": "winterRouteOptionSigluEastAkureyri",
  "east82:via-vegamot": "winterRouteOptionSigluEastVegamot",
  "east82:via-skogarstrond": "winterRouteOptionSigluEastSkogarstrond",
  "east82:via-baulan": "winterRouteOptionSigluEastBaulan",
  "east82:via-hrutafjordur": "winterRouteOptionSigluEastHrut",
  "east82:halfdan:via-baulan": "winterRouteOptionSigluEastHalfdanBaulan",
  "east82:halfdan:via-hrutafjordur": "winterRouteOptionSigluEastHalfdanHrut",
  "east82:airport63:via-baulan": "winterRouteOptionSigluEastAirportBaulan",
  "east82:airport63:via-hrutafjordur": "winterRouteOptionSigluEastAirportHrut"
};
const OLAF_OPTION_LABEL_KEYS = {
  "hedinsfjordur": "winterRouteOptionOlafHedinsfjordur",
  "olaf:west76:direct": "winterRouteOptionOlafWestDirect",
  "olaf:west76:via-holtavorduheidi": "winterRouteOptionOlafWestHolt",
  "olaf:west76:via-akureyri": "winterRouteOptionOlafWestAkureyri",
  "olaf:west76:via-vegamot": "winterRouteOptionOlafWestVegamot",
  "olaf:west76:via-skogarstrond": "winterRouteOptionOlafWestSkogarstrond",
  "olaf:west76:via-baulan": "winterRouteOptionOlafWestBaulan",
  "olaf:west76:via-hrutafjordur": "winterRouteOptionOlafWestHrut",
  "olaf:west76:halfdan:via-baulan": "winterRouteOptionOlafWestHalfdanBaulan",
  "olaf:west76:halfdan:via-hrutafjordur": "winterRouteOptionOlafWestHalfdanHrut",
  "olaf:west76:airport63:via-baulan": "winterRouteOptionOlafWestAirportBaulan",
  "olaf:west76:airport63:via-hrutafjordur": "winterRouteOptionOlafWestAirportHrut",
  "olaf:east82:direct": "winterRouteOptionOlafEastDirect",
  "olaf:east82:via-holtavorduheidi": "winterRouteOptionOlafEastHolt",
  "olaf:east82:via-akureyri": "winterRouteOptionOlafEastAkureyri",
  "olaf:east82:via-vegamot": "winterRouteOptionOlafEastVegamot",
  "olaf:east82:via-skogarstrond": "winterRouteOptionOlafEastSkogarstrond",
  "olaf:east82:via-baulan": "winterRouteOptionOlafEastBaulan",
  "olaf:east82:via-hrutafjordur": "winterRouteOptionOlafEastHrut",
  "olaf:east82:halfdan:via-baulan": "winterRouteOptionOlafEastHalfdanBaulan",
  "olaf:east82:halfdan:via-hrutafjordur": "winterRouteOptionOlafEastHalfdanHrut",
  "olaf:east82:airport63:via-baulan": "winterRouteOptionOlafEastAirportBaulan",
  "olaf:east82:airport63:via-hrutafjordur": "winterRouteOptionOlafEastAirportHrut"
};
const DALVIK_OPTION_LABEL_KEYS = {
  "mulagong": "winterRouteOptionDalvikMulagong",
  "mulagong-hedinsfjordur": "winterRouteOptionDalvikMulagongHedinsfjordur",
  "dalvik:west76:direct": "winterRouteOptionDalvikWestDirect",
  "dalvik:west76:via-holtavorduheidi": "winterRouteOptionDalvikWestHolt",
  "dalvik:west76:via-akureyri": "winterRouteOptionDalvikWestAkureyri",
  "dalvik:west76:via-vegamot": "winterRouteOptionDalvikWestVegamot",
  "dalvik:west76:via-skogarstrond": "winterRouteOptionDalvikWestSkogarstrond",
  "dalvik:west76:via-baulan": "winterRouteOptionDalvikWestBaulan",
  "dalvik:west76:via-hrutafjordur": "winterRouteOptionDalvikWestHrut",
  "dalvik:west76:halfdan:via-baulan": "winterRouteOptionDalvikWestHalfdanBaulan",
  "dalvik:west76:halfdan:via-hrutafjordur": "winterRouteOptionDalvikWestHalfdanHrut",
  "dalvik:west76:airport63:via-baulan": "winterRouteOptionDalvikWestAirportBaulan",
  "dalvik:west76:airport63:via-hrutafjordur": "winterRouteOptionDalvikWestAirportHrut",
  "dalvik:east82:direct": "winterRouteOptionDalvikEastDirect",
  "dalvik:east82:via-holtavorduheidi": "winterRouteOptionDalvikEastHolt",
  "dalvik:east82:via-akureyri": "winterRouteOptionDalvikEastAkureyri",
  "dalvik:east82:via-vegamot": "winterRouteOptionDalvikEastVegamot",
  "dalvik:east82:via-skogarstrond": "winterRouteOptionDalvikEastSkogarstrond",
  "dalvik:east82:via-baulan": "winterRouteOptionDalvikEastBaulan",
  "dalvik:east82:via-hrutafjordur": "winterRouteOptionDalvikEastHrut",
  "dalvik:east82:halfdan:via-baulan": "winterRouteOptionDalvikEastHalfdanBaulan",
  "dalvik:east82:halfdan:via-hrutafjordur": "winterRouteOptionDalvikEastHalfdanHrut",
  "dalvik:east82:airport63:via-baulan": "winterRouteOptionDalvikEastAirportBaulan",
  "dalvik:east82:airport63:via-hrutafjordur": "winterRouteOptionDalvikEastAirportHrut"
};
const AKUREYRI_OPTION_LABEL_KEYS = {
  "akureyri:direct": "winterRouteOptionAkureyriDirect",
  "akureyri:via-akureyri": "winterRouteOptionAkureyriEast",
  "akureyri:via-holtavorduheidi": "winterRouteOptionAkureyriHolt",
  "akureyri:dalvik:east82:direct": "winterRouteOptionAkureyriDalvik",
  "akureyri:olafsfjordur:east82:direct": "winterRouteOptionAkureyriOlaf",
  "akureyri:siglufjordur:east82:direct": "winterRouteOptionAkureyriSiglu",
  "akureyri:via-vegamot": "winterRouteOptionAkureyriVegamot",
  "akureyri:via-skogarstrond": "winterRouteOptionAkureyriSkogarstrond",
  "akureyri:via-baulan": "winterRouteOptionAkureyriBaulan",
  "akureyri:via-hrutafjordur": "winterRouteOptionAkureyriHrut",
  "akureyri:airport63:via-baulan": "winterRouteOptionAkureyriAirportBaulan",
  "akureyri:airport63:via-hrutafjordur": "winterRouteOptionAkureyriAirportHrut",
  "akureyri:halfdan:via-baulan": "winterRouteOptionAkureyriHalfdanBaulan",
  "akureyri:halfdan:via-hrutafjordur": "winterRouteOptionAkureyriHalfdanHrut"
};
const HUSAVIK_OPTION_LABEL_KEYS = {
  "husavik:holasandur:airport63:via-baulan": "winterRouteOptionHusavikHolaAirport63ViaBaulan",
  "husavik:holasandur:airport63:via-hrutafjordur": "winterRouteOptionHusavikHolaAirport63ViaHrutafjordur",
  "husavik:holasandur:dalvik:east82:direct": "winterRouteOptionHusavikHolaDalvikEast82Direct",
  "husavik:holasandur:direct": "winterRouteOptionHusavikHolaDirect",
  "husavik:holasandur:halfdan:via-hrutafjordur": "winterRouteOptionHusavikHolaHalfdanViaHrutafjordur",
  "husavik:holasandur:olafsfjordur:east82:direct": "winterRouteOptionHusavikHolaOlafsfjordurEast82Direct",
  "husavik:holasandur:siglufjordur:east82:direct": "winterRouteOptionHusavikHolaSiglufjordurEast82Direct",
  "husavik:holasandur:via-akureyri": "winterRouteOptionHusavikHolaViaAkureyri",
  "husavik:holasandur:via-baulan": "winterRouteOptionHusavikHolaViaBaulan",
  "husavik:holasandur:via-holtavorduheidi": "winterRouteOptionHusavikHolaViaHoltavorduheidi",
  "husavik:holasandur:via-hrutafjordur": "winterRouteOptionHusavikHolaViaHrutafjordur",
  "husavik:holasandur:via-skogarstrond": "winterRouteOptionHusavikHolaViaSkogarstrond",
  "husavik:holasandur:via-vegamot": "winterRouteOptionHusavikHolaViaVegamot",
  "husavik:kaldakinn:airport63:via-baulan": "winterRouteOptionHusavikKaldAirport63ViaBaulan",
  "husavik:kaldakinn:airport63:via-hrutafjordur": "winterRouteOptionHusavikKaldAirport63ViaHrutafjordur",
  "husavik:kaldakinn:dalvik:east82:direct": "winterRouteOptionHusavikKaldDalvikEast82Direct",
  "husavik:kaldakinn:direct": "winterRouteOptionHusavikKaldDirect",
  "husavik:kaldakinn:halfdan:via-baulan": "winterRouteOptionHusavikKaldHalfdanViaBaulan",
  "husavik:kaldakinn:halfdan:via-hrutafjordur": "winterRouteOptionHusavikKaldHalfdanViaHrutafjordur",
  "husavik:kaldakinn:olafsfjordur:east82:direct": "winterRouteOptionHusavikKaldOlafsfjordurEast82Direct",
  "husavik:kaldakinn:siglufjordur:east82:direct": "winterRouteOptionHusavikKaldSiglufjordurEast82Direct",
  "husavik:kaldakinn:via-akureyri": "winterRouteOptionHusavikKaldViaAkureyri",
  "husavik:kaldakinn:via-baulan": "winterRouteOptionHusavikKaldViaBaulan",
  "husavik:kaldakinn:via-holtavorduheidi": "winterRouteOptionHusavikKaldViaHoltavorduheidi",
  "husavik:kaldakinn:via-hrutafjordur": "winterRouteOptionHusavikKaldViaHrutafjordur",
  "husavik:kaldakinn:via-skogarstrond": "winterRouteOptionHusavikKaldViaSkogarstrond",
  "husavik:kaldakinn:via-vegamot": "winterRouteOptionHusavikKaldViaVegamot"
};
const REYKJAHLID_OPTION_LABEL_KEYS = {
  "reykjahlid:direct": "winterRouteOptionReykjahlidDirect",
  "reykjahlid:via-akureyri": "winterRouteOptionReykjahlidEast",
  "reykjahlid:via-holtavorduheidi": "winterRouteOptionReykjahlidHolt",
  "reykjahlid:dalvik:east82:direct": "winterRouteOptionReykjahlidDalvik",
  "reykjahlid:olafsfjordur:east82:direct": "winterRouteOptionReykjahlidOlaf",
  "reykjahlid:siglufjordur:east82:direct": "winterRouteOptionReykjahlidSiglu",
  "reykjahlid:via-vegamot": "winterRouteOptionReykjahlidVegamot",
  "reykjahlid:via-skogarstrond": "winterRouteOptionReykjahlidSkogarstrond",
  "reykjahlid:via-baulan": "winterRouteOptionReykjahlidBaulan",
  "reykjahlid:via-hrutafjordur": "winterRouteOptionReykjahlidHrut",
  "reykjahlid:airport63:via-baulan": "winterRouteOptionReykjahlidAirportBaulan",
  "reykjahlid:airport63:via-hrutafjordur": "winterRouteOptionReykjahlidAirportHrut",
  "reykjahlid:halfdan:via-baulan": "winterRouteOptionReykjahlidHalfdanBaulan",
  "reykjahlid:halfdan:via-hrutafjordur": "winterRouteOptionReykjahlidHalfdanHrut",
  "reykjahlid:husavik:holasandur:direct": "winterRouteOptionReykjahlidHusavikHola",
  "reykjahlid:husavik:kaldakinn:direct": "winterRouteOptionReykjahlidHusavikKald"
};
const KOPASKER_OPTION_LABEL_KEYS = {
  "djupivogur:akureyri:airport63:via-baulan:n-cut": "winterRouteOptionDjupivogur1",
  "djupivogur:akureyri:airport63:via-baulan:uncut": "winterRouteOptionDjupivogur2",
  "djupivogur:akureyri:airport63:via-hrutafjordur:n-cut": "winterRouteOptionDjupivogur3",
  "djupivogur:akureyri:airport63:via-hrutafjordur:uncut": "winterRouteOptionDjupivogur4",
  "djupivogur:akureyri:dalvik:east82:direct": "winterRouteOptionDjupivogur5",
  "djupivogur:akureyri:direct": "winterRouteOptionDjupivogur6",
  "djupivogur:akureyri:halfdan:via-baulan:n-cut": "winterRouteOptionDjupivogur7",
  "djupivogur:akureyri:halfdan:via-baulan:uncut": "winterRouteOptionDjupivogur8",
  "djupivogur:akureyri:halfdan:via-hrutafjordur:uncut": "winterRouteOptionDjupivogur9",
  "djupivogur:akureyri:olafsfjordur:east82:direct": "winterRouteOptionDjupivogur10",
  "djupivogur:akureyri:siglufjordur:east82:direct": "winterRouteOptionDjupivogur11",
  "djupivogur:akureyri:via-akureyri": "winterRouteOptionDjupivogur12",
  "djupivogur:akureyri:via-baulan:n-cut": "winterRouteOptionDjupivogur13",
  "djupivogur:akureyri:via-baulan:uncut": "winterRouteOptionDjupivogur14",
  "djupivogur:akureyri:via-hrutafjordur:n-cut": "winterRouteOptionDjupivogur15",
  "djupivogur:akureyri:via-hrutafjordur:uncut": "winterRouteOptionDjupivogur16",
  "djupivogur:akureyri:via-skogarstrond:n-cut": "winterRouteOptionDjupivogur17",
  "djupivogur:akureyri:via-skogarstrond:uncut": "winterRouteOptionDjupivogur18",
  "djupivogur:akureyri:via-vegamot:uncut": "winterRouteOptionDjupivogur19",
  "djupivogur:eskifjordur:uncut": "winterRouteOptionDjupivogur20",
  "djupivogur:faskrudsfjordur:uncut": "winterRouteOptionDjupivogur21",
  "djupivogur:husavik:holasandur:direct": "winterRouteOptionDjupivogur22",
  "djupivogur:husavik:kaldakinn:direct": "winterRouteOptionDjupivogur23",
  "djupivogur:kopasker:north870:melrakkasletta:coast85:uncut": "winterRouteOptionDjupivogur24",
  "djupivogur:kopasker:south870:coast85:uncut": "winterRouteOptionDjupivogur25",
  "djupivogur:kopasker:south870:holasandur:uncut": "winterRouteOptionDjupivogur26",
  "djupivogur:kopasker:south870:kaldakinn:uncut": "winterRouteOptionDjupivogur27",
  "djupivogur:neskaupstadur:uncut": "winterRouteOptionDjupivogur28",
  "djupivogur:raufarhofn:north870:melrakkasletta:coast85:uncut": "winterRouteOptionDjupivogur29",
  "djupivogur:raufarhofn:south874:coast85:uncut": "winterRouteOptionDjupivogur30",
  "djupivogur:raufarhofn:south874:holasandur:uncut": "winterRouteOptionDjupivogur31",
  "djupivogur:reydarfjordur:uncut": "winterRouteOptionDjupivogur32",
  "djupivogur:thorshofn:east85:coast85:uncut": "winterRouteOptionDjupivogur33",
  "djupivogur:vopnafjordur:south85:coast85:uncut": "winterRouteOptionDjupivogur34",
  "hofn:akureyri:airport63:via-baulan:uncut": "winterRouteOptionHofn1",
  "hofn:akureyri:airport63:via-hrutafjordur:n-cut": "winterRouteOptionHofn2",
  "hofn:akureyri:dalvik:east82:direct": "winterRouteOptionHofn3",
  "hofn:akureyri:direct": "winterRouteOptionHofn4",
  "hofn:akureyri:halfdan:via-baulan:uncut": "winterRouteOptionHofn5",
  "hofn:akureyri:olafsfjordur:east82:direct": "winterRouteOptionHofn6",
  "hofn:akureyri:siglufjordur:east82:direct": "winterRouteOptionHofn7",
  "hofn:akureyri:via-akureyri": "winterRouteOptionHofn8",
  "hofn:akureyri:via-baulan:uncut": "winterRouteOptionHofn9",
  "hofn:akureyri:via-holtavorduheidi": "winterRouteOptionHofn10",
  "hofn:akureyri:via-hrutafjordur:n-cut": "winterRouteOptionHofn11",
  "hofn:akureyri:via-skogarstrond:uncut": "winterRouteOptionHofn12",
  "hofn:akureyri:via-vegamot:uncut": "winterRouteOptionHofn13",
  "hofn:djupivogur:uncut": "winterRouteOptionHofn14",
  "hofn:eskifjordur:uncut": "winterRouteOptionHofn15",
  "hofn:faskrudsfjordur:uncut": "winterRouteOptionHofn16",
  "hofn:husavik:holasandur:direct": "winterRouteOptionHofn17",
  "hofn:husavik:kaldakinn:direct": "winterRouteOptionHofn18",
  "hofn:kopasker:north870:melrakkasletta:coast85:uncut": "winterRouteOptionHofn19",
  "hofn:kopasker:south870:coast85:uncut": "winterRouteOptionHofn20",
  "hofn:kopasker:south870:holasandur:uncut": "winterRouteOptionHofn21",
  "hofn:kopasker:south870:kaldakinn:uncut": "winterRouteOptionHofn22",
  "hofn:neskaupstadur:uncut": "winterRouteOptionHofn23",
  "hofn:raufarhofn:north870:melrakkasletta:coast85:uncut": "winterRouteOptionHofn24",
  "hofn:raufarhofn:south874:coast85:uncut": "winterRouteOptionHofn25",
  "hofn:raufarhofn:south874:holasandur:uncut": "winterRouteOptionHofn26",
  "hofn:reydarfjordur:uncut": "winterRouteOptionHofn27",
  "hofn:thorshofn:east85:coast85:uncut": "winterRouteOptionHofn28",
  "hofn:vopnafjordur:south85:coast85:uncut": "winterRouteOptionHofn29",
  "kirkjubaejarklaustur:akureyri:airport63:via-baulan:uncut": "winterRouteOptionKirkjubaejarklaustur1",
  "kirkjubaejarklaustur:akureyri:airport63:via-hrutafjordur:n-cut": "winterRouteOptionKirkjubaejarklaustur2",
  "kirkjubaejarklaustur:akureyri:dalvik:east82:direct": "winterRouteOptionKirkjubaejarklaustur3",
  "kirkjubaejarklaustur:akureyri:dalvik:east82:via-holtavorduheidi": "winterRouteOptionKirkjubaejarklaustur4",
  "kirkjubaejarklaustur:akureyri:dalvik:west76:via-holtavorduheidi": "winterRouteOptionKirkjubaejarklaustur5",
  "kirkjubaejarklaustur:akureyri:direct": "winterRouteOptionKirkjubaejarklaustur6",
  "kirkjubaejarklaustur:akureyri:halfdan:via-baulan:uncut": "winterRouteOptionKirkjubaejarklaustur7",
  "kirkjubaejarklaustur:akureyri:olafsfjordur:east82:direct": "winterRouteOptionKirkjubaejarklaustur8",
  "kirkjubaejarklaustur:akureyri:olafsfjordur:east82:via-holtavorduheidi": "winterRouteOptionKirkjubaejarklaustur9",
  "kirkjubaejarklaustur:akureyri:olafsfjordur:west76:via-holtavorduheidi": "winterRouteOptionKirkjubaejarklaustur10",
  "kirkjubaejarklaustur:akureyri:siglufjordur:east82:via-holtavorduheidi": "winterRouteOptionKirkjubaejarklaustur11",
  "kirkjubaejarklaustur:akureyri:siglufjordur:west76:via-holtavorduheidi": "winterRouteOptionKirkjubaejarklaustur12",
  "kirkjubaejarklaustur:akureyri:via-akureyri": "winterRouteOptionKirkjubaejarklaustur13",
  "kirkjubaejarklaustur:akureyri:via-baulan:uncut": "winterRouteOptionKirkjubaejarklaustur14",
  "kirkjubaejarklaustur:akureyri:via-holtavorduheidi": "winterRouteOptionKirkjubaejarklaustur15",
  "kirkjubaejarklaustur:akureyri:via-hrutafjordur:n-cut": "winterRouteOptionKirkjubaejarklaustur16",
  "kirkjubaejarklaustur:akureyri:via-skogarstrond:uncut": "winterRouteOptionKirkjubaejarklaustur17",
  "kirkjubaejarklaustur:akureyri:via-vegamot:uncut": "winterRouteOptionKirkjubaejarklaustur18",
  "kirkjubaejarklaustur:djupivogur:uncut": "winterRouteOptionKirkjubaejarklaustur19",
  "kirkjubaejarklaustur:eskifjordur:uncut": "winterRouteOptionKirkjubaejarklaustur20",
  "kirkjubaejarklaustur:faskrudsfjordur:uncut": "winterRouteOptionKirkjubaejarklaustur21",
  "kirkjubaejarklaustur:hofn:uncut": "winterRouteOptionKirkjubaejarklaustur22",
  "kirkjubaejarklaustur:husavik:holasandur:direct": "winterRouteOptionKirkjubaejarklaustur23",
  "kirkjubaejarklaustur:husavik:kaldakinn:direct": "winterRouteOptionKirkjubaejarklaustur24",
  "kirkjubaejarklaustur:husavik:kaldakinn:via-holtavorduheidi": "winterRouteOptionKirkjubaejarklaustur25",
  "kirkjubaejarklaustur:kopasker:north870:melrakkasletta:coast85:uncut": "winterRouteOptionKirkjubaejarklaustur26",
  "kirkjubaejarklaustur:kopasker:south870:coast85:uncut": "winterRouteOptionKirkjubaejarklaustur27",
  "kirkjubaejarklaustur:kopasker:south870:holasandur:uncut": "winterRouteOptionKirkjubaejarklaustur28",
  "kirkjubaejarklaustur:kopasker:south870:kaldakinn:n-cut": "winterRouteOptionKirkjubaejarklaustur29",
  "kirkjubaejarklaustur:kopasker:south870:kaldakinn:uncut": "winterRouteOptionKirkjubaejarklaustur30",
  "kirkjubaejarklaustur:neskaupstadur:uncut": "winterRouteOptionKirkjubaejarklaustur31",
  "kirkjubaejarklaustur:raufarhofn:north870:melrakkasletta:coast85:uncut": "winterRouteOptionKirkjubaejarklaustur32",
  "kirkjubaejarklaustur:raufarhofn:south874:coast85:uncut": "winterRouteOptionKirkjubaejarklaustur33",
  "kirkjubaejarklaustur:raufarhofn:south874:holasandur:uncut": "winterRouteOptionKirkjubaejarklaustur34",
  "kirkjubaejarklaustur:reydarfjordur:uncut": "winterRouteOptionKirkjubaejarklaustur35",
  "kirkjubaejarklaustur:thorshofn:east85:coast85:uncut": "winterRouteOptionKirkjubaejarklaustur36",
  "kirkjubaejarklaustur:vopnafjordur:south85:coast85:uncut": "winterRouteOptionKirkjubaejarklaustur37",
  "kopavogur:akureyri:airport63:via-baulan:uncut": "winterRouteOptionKopavogur1",
  "kopavogur:akureyri:airport63:via-hrutafjordur:n-cut": "winterRouteOptionKopavogur2",
  "kopavogur:akureyri:dalvik:east82:via-holtavorduheidi": "winterRouteOptionKopavogur3",
  "kopavogur:akureyri:dalvik:west76:via-holtavorduheidi": "winterRouteOptionKopavogur4",
  "kopavogur:akureyri:halfdan:via-baulan:uncut": "winterRouteOptionKopavogur5",
  "kopavogur:akureyri:olafsfjordur:east82:via-holtavorduheidi": "winterRouteOptionKopavogur6",
  "kopavogur:akureyri:olafsfjordur:west76:via-holtavorduheidi": "winterRouteOptionKopavogur7",
  "kopavogur:akureyri:siglufjordur:east82:via-holtavorduheidi": "winterRouteOptionKopavogur8",
  "kopavogur:akureyri:siglufjordur:west76:via-holtavorduheidi": "winterRouteOptionKopavogur9",
  "kopavogur:akureyri:via-akureyri": "winterRouteOptionKopavogur10",
  "kopavogur:akureyri:via-baulan:uncut": "winterRouteOptionKopavogur11",
  "kopavogur:akureyri:via-holtavorduheidi": "winterRouteOptionKopavogur12",
  "kopavogur:akureyri:via-hrutafjordur:n-cut": "winterRouteOptionKopavogur13",
  "kopavogur:akureyri:via-skogarstrond:uncut": "winterRouteOptionKopavogur14",
  "kopavogur:akureyri:via-vegamot:uncut": "winterRouteOptionKopavogur15",
  "kopavogur:djupivogur:uncut": "winterRouteOptionKopavogur16",
  "kopavogur:eskifjordur:n-cut": "winterRouteOptionKopavogur17",
  "kopavogur:eskifjordur:uncut": "winterRouteOptionKopavogur18",
  "kopavogur:faskrudsfjordur:n-cut": "winterRouteOptionKopavogur19",
  "kopavogur:faskrudsfjordur:uncut": "winterRouteOptionKopavogur20",
  "kopavogur:fludir:uncut": "winterRouteOptionKopavogur21",
  "kopavogur:hofn:uncut": "winterRouteOptionKopavogur22",
  "kopavogur:husavik:holasandur:via-holtavorduheidi": "winterRouteOptionKopavogur23",
  "kopavogur:husavik:kaldakinn:via-holtavorduheidi": "winterRouteOptionKopavogur24",
  "kopavogur:hveragerdi:uncut": "winterRouteOptionKopavogur25",
  "kopavogur:hvolsvollur:uncut": "winterRouteOptionKopavogur26",
  "kopavogur:kirkjubaejarklaustur:uncut": "winterRouteOptionKopavogur27",
  "kopavogur:kopasker:north870:melrakkasletta:kaldakinn:n-cut": "winterRouteOptionKopavogur28",
  "kopavogur:kopasker:south870:holasandur:n-cut": "winterRouteOptionKopavogur29",
  "kopavogur:kopasker:south870:kaldakinn:n-cut": "winterRouteOptionKopavogur30",
  "kopavogur:laugarvatn:uncut": "winterRouteOptionKopavogur31",
  "kopavogur:mosfellsbaer:uncut": "winterRouteOptionKopavogur32",
  "kopavogur:neskaupstadur:n-cut": "winterRouteOptionKopavogur33",
  "kopavogur:neskaupstadur:uncut": "winterRouteOptionKopavogur34",
  "kopavogur:raufarhofn:north870:melrakkasletta:holasandur:n-cut": "winterRouteOptionKopavogur35",
  "kopavogur:raufarhofn:north870:melrakkasletta:kaldakinn:n-cut": "winterRouteOptionKopavogur36",
  "kopavogur:raufarhofn:south874:holasandur:n-cut": "winterRouteOptionKopavogur37",
  "kopavogur:raufarhofn:south874:kaldakinn:n-cut": "winterRouteOptionKopavogur38",
  "kopavogur:reydarfjordur:n-cut": "winterRouteOptionKopavogur39",
  "kopavogur:reydarfjordur:uncut": "winterRouteOptionKopavogur40",
  "kopavogur:skaftafell:uncut": "winterRouteOptionKopavogur41",
  "kopavogur:thorlakshofn:uncut": "winterRouteOptionKopavogur42",
  "kopavogur:thorshofn:east85:coast85:n-cut": "winterRouteOptionKopavogur43",
  "kopavogur:thorshofn:west85:holasandur:n-cut": "winterRouteOptionKopavogur44",
  "kopavogur:thorshofn:west85:kaldakinn:n-cut": "winterRouteOptionKopavogur45",
  "kopavogur:thorshofn:west85:melrakkasletta:kaldakinn:n-cut": "winterRouteOptionKopavogur46",
  "kopavogur:vopnafjordur:north85:kaldakinn:n-cut": "winterRouteOptionKopavogur47",
  "kopavogur:vopnafjordur:south85:coast85:n-cut": "winterRouteOptionKopavogur48",
  "kef:akureyri:airport63:via-baulan:uncut": "winterRouteOptionKefAirport1",
  "kef:akureyri:airport63:via-hrutafjordur:n-cut": "winterRouteOptionKefAirport2",
  "kef:akureyri:dalvik:east82:via-holtavorduheidi": "winterRouteOptionKefAirport3",
  "kef:akureyri:dalvik:west76:via-holtavorduheidi": "winterRouteOptionKefAirport4",
  "kef:akureyri:halfdan:via-baulan:uncut": "winterRouteOptionKefAirport5",
  "kef:akureyri:olafsfjordur:east82:via-holtavorduheidi": "winterRouteOptionKefAirport6",
  "kef:akureyri:olafsfjordur:west76:via-holtavorduheidi": "winterRouteOptionKefAirport7",
  "kef:akureyri:siglufjordur:east82:via-holtavorduheidi": "winterRouteOptionKefAirport8",
  "kef:akureyri:siglufjordur:west76:via-holtavorduheidi": "winterRouteOptionKefAirport9",
  "kef:akureyri:via-akureyri": "winterRouteOptionKefAirport10",
  "kef:akureyri:via-baulan:uncut": "winterRouteOptionKefAirport11",
  "kef:akureyri:via-holtavorduheidi": "winterRouteOptionKefAirport12",
  "kef:akureyri:via-hrutafjordur:n-cut": "winterRouteOptionKefAirport13",
  "kef:akureyri:via-skogarstrond:uncut": "winterRouteOptionKefAirport14",
  "kef:akureyri:via-vegamot:uncut": "winterRouteOptionKefAirport15",
  "kef:djupivogur:uncut": "winterRouteOptionKefAirport16",
  "kef:eskifjordur:n-cut": "winterRouteOptionKefAirport17",
  "kef:eskifjordur:uncut": "winterRouteOptionKefAirport18",
  "kef:faskrudsfjordur:n-cut": "winterRouteOptionKefAirport19",
  "kef:faskrudsfjordur:uncut": "winterRouteOptionKefAirport20",
  "kef:fludir:uncut": "winterRouteOptionKefAirport21",
  "kef:hafnarfjordur:direct": "winterRouteOptionKefAirport22",
  "kef:hofn:uncut": "winterRouteOptionKefAirport23",
  "kef:husavik:holasandur:via-holtavorduheidi": "winterRouteOptionKefAirport24",
  "kef:husavik:kaldakinn:via-holtavorduheidi": "winterRouteOptionKefAirport25",
  "kef:hveragerdi:uncut": "winterRouteOptionKefAirport26",
  "kef:hvolsvollur:uncut": "winterRouteOptionKefAirport27",
  "kef:keflavik:direct": "winterRouteOptionKefAirport28",
  "kef:kirkjubaejarklaustur:uncut": "winterRouteOptionKefAirport29",
  "kef:kopasker:north870:melrakkasletta:kaldakinn:n-cut": "winterRouteOptionKefAirport30",
  "kef:kopasker:south870:holasandur:n-cut": "winterRouteOptionKefAirport31",
  "kef:kopasker:south870:kaldakinn:n-cut": "winterRouteOptionKefAirport32",
  "kef:kopavogur:direct": "winterRouteOptionKefAirport33",
  "kef:laugarvatn:uncut": "winterRouteOptionKefAirport34",
  "kef:mosfellsbaer:uncut": "winterRouteOptionKefAirport35",
  "kef:neskaupstadur:n-cut": "winterRouteOptionKefAirport36",
  "kef:neskaupstadur:uncut": "winterRouteOptionKefAirport37",
  "kef:raufarhofn:north870:melrakkasletta:holasandur:n-cut": "winterRouteOptionKefAirport38",
  "kef:raufarhofn:north870:melrakkasletta:kaldakinn:n-cut": "winterRouteOptionKefAirport39",
  "kef:raufarhofn:south874:holasandur:n-cut": "winterRouteOptionKefAirport40",
  "kef:raufarhofn:south874:kaldakinn:n-cut": "winterRouteOptionKefAirport41",
  "kef:reydarfjordur:n-cut": "winterRouteOptionKefAirport42",
  "kef:reydarfjordur:uncut": "winterRouteOptionKefAirport43",
  "kef:skaftafell:uncut": "winterRouteOptionKefAirport44",
  "kef:thorlakshofn:uncut": "winterRouteOptionKefAirport45",
  "kef:thorshofn:east85:coast85:n-cut": "winterRouteOptionKefAirport46",
  "kef:thorshofn:west85:holasandur:n-cut": "winterRouteOptionKefAirport47",
  "kef:thorshofn:west85:kaldakinn:n-cut": "winterRouteOptionKefAirport48",
  "kef:thorshofn:west85:melrakkasletta:kaldakinn:n-cut": "winterRouteOptionKefAirport49",
  "kef:vopnafjordur:north85:kaldakinn:n-cut": "winterRouteOptionKefAirport50",
  "kef:vopnafjordur:south85:coast85:n-cut": "winterRouteOptionKefAirport51",
  "grindavik:akureyri:airport63:via-baulan:uncut": "winterRouteOptionGrindavik1",
  "grindavik:akureyri:airport63:via-hrutafjordur:n-cut": "winterRouteOptionGrindavik2",
  "grindavik:akureyri:dalvik:east82:via-holtavorduheidi": "winterRouteOptionGrindavik3",
  "grindavik:akureyri:dalvik:west76:via-holtavorduheidi": "winterRouteOptionGrindavik4",
  "grindavik:akureyri:halfdan:via-baulan:uncut": "winterRouteOptionGrindavik5",
  "grindavik:akureyri:olafsfjordur:east82:via-holtavorduheidi": "winterRouteOptionGrindavik6",
  "grindavik:akureyri:olafsfjordur:west76:via-holtavorduheidi": "winterRouteOptionGrindavik7",
  "grindavik:akureyri:siglufjordur:east82:via-holtavorduheidi": "winterRouteOptionGrindavik8",
  "grindavik:akureyri:siglufjordur:west76:via-holtavorduheidi": "winterRouteOptionGrindavik9",
  "grindavik:akureyri:via-akureyri": "winterRouteOptionGrindavik10",
  "grindavik:akureyri:via-baulan:uncut": "winterRouteOptionGrindavik11",
  "grindavik:akureyri:via-holtavorduheidi": "winterRouteOptionGrindavik12",
  "grindavik:akureyri:via-hrutafjordur:n-cut": "winterRouteOptionGrindavik13",
  "grindavik:akureyri:via-skogarstrond:uncut": "winterRouteOptionGrindavik14",
  "grindavik:akureyri:via-vegamot:uncut": "winterRouteOptionGrindavik15",
  "grindavik:djupivogur:uncut": "winterRouteOptionGrindavik16",
  "grindavik:eskifjordur:n-cut": "winterRouteOptionGrindavik17",
  "grindavik:eskifjordur:uncut": "winterRouteOptionGrindavik18",
  "grindavik:faskrudsfjordur:n-cut": "winterRouteOptionGrindavik19",
  "grindavik:faskrudsfjordur:uncut": "winterRouteOptionGrindavik20",
  "grindavik:fludir:uncut": "winterRouteOptionGrindavik21",
  "grindavik:hafnarfjordur:direct": "winterRouteOptionGrindavik22",
  "grindavik:hofn:uncut": "winterRouteOptionGrindavik23",
  "grindavik:husavik:holasandur:via-holtavorduheidi": "winterRouteOptionGrindavik24",
  "grindavik:husavik:kaldakinn:via-holtavorduheidi": "winterRouteOptionGrindavik25",
  "grindavik:hveragerdi:uncut": "winterRouteOptionGrindavik26",
  "grindavik:hvolsvollur:uncut": "winterRouteOptionGrindavik27",
  "grindavik:keflavik:direct": "winterRouteOptionGrindavik28",
  "grindavik:keflavikurflugvollur-kef:direct": "winterRouteOptionGrindavik29",
  "grindavik:kirkjubaejarklaustur:uncut": "winterRouteOptionGrindavik30",
  "grindavik:kopasker:north870:melrakkasletta:kaldakinn:n-cut": "winterRouteOptionGrindavik31",
  "grindavik:kopasker:south870:holasandur:n-cut": "winterRouteOptionGrindavik32",
  "grindavik:kopasker:south870:kaldakinn:n-cut": "winterRouteOptionGrindavik33",
  "grindavik:kopavogur:direct": "winterRouteOptionGrindavik34",
  "grindavik:laugarvatn:uncut": "winterRouteOptionGrindavik35",
  "grindavik:mosfellsbaer:uncut": "winterRouteOptionGrindavik36",
  "grindavik:neskaupstadur:n-cut": "winterRouteOptionGrindavik37",
  "grindavik:neskaupstadur:uncut": "winterRouteOptionGrindavik38",
  "grindavik:raufarhofn:north870:melrakkasletta:holasandur:n-cut": "winterRouteOptionGrindavik39",
  "grindavik:raufarhofn:north870:melrakkasletta:kaldakinn:n-cut": "winterRouteOptionGrindavik40",
  "grindavik:raufarhofn:south874:holasandur:n-cut": "winterRouteOptionGrindavik41",
  "grindavik:raufarhofn:south874:kaldakinn:n-cut": "winterRouteOptionGrindavik42",
  "grindavik:reydarfjordur:n-cut": "winterRouteOptionGrindavik43",
  "grindavik:reydarfjordur:uncut": "winterRouteOptionGrindavik44",
  "grindavik:skaftafell:uncut": "winterRouteOptionGrindavik45",
  "grindavik:thorlakshofn:uncut": "winterRouteOptionGrindavik46",
  "grindavik:thorshofn:east85:coast85:n-cut": "winterRouteOptionGrindavik47",
  "grindavik:thorshofn:west85:holasandur:n-cut": "winterRouteOptionGrindavik48",
  "grindavik:thorshofn:west85:kaldakinn:n-cut": "winterRouteOptionGrindavik49",
  "grindavik:thorshofn:west85:melrakkasletta:kaldakinn:n-cut": "winterRouteOptionGrindavik50",
  "grindavik:vopnafjordur:north85:kaldakinn:n-cut": "winterRouteOptionGrindavik51",
  "grindavik:vopnafjordur:south85:coast85:n-cut": "winterRouteOptionGrindavik52",
  "keflavik:akureyri:airport63:via-baulan:uncut": "winterRouteOptionKeflavik1",
  "keflavik:akureyri:airport63:via-hrutafjordur:n-cut": "winterRouteOptionKeflavik2",
  "keflavik:akureyri:dalvik:east82:via-holtavorduheidi": "winterRouteOptionKeflavik3",
  "keflavik:akureyri:dalvik:west76:via-holtavorduheidi": "winterRouteOptionKeflavik4",
  "keflavik:akureyri:halfdan:via-baulan:uncut": "winterRouteOptionKeflavik5",
  "keflavik:akureyri:olafsfjordur:east82:via-holtavorduheidi": "winterRouteOptionKeflavik6",
  "keflavik:akureyri:olafsfjordur:west76:via-holtavorduheidi": "winterRouteOptionKeflavik7",
  "keflavik:akureyri:siglufjordur:east82:via-holtavorduheidi": "winterRouteOptionKeflavik8",
  "keflavik:akureyri:siglufjordur:west76:via-holtavorduheidi": "winterRouteOptionKeflavik9",
  "keflavik:akureyri:via-akureyri": "winterRouteOptionKeflavik10",
  "keflavik:akureyri:via-baulan:uncut": "winterRouteOptionKeflavik11",
  "keflavik:akureyri:via-holtavorduheidi": "winterRouteOptionKeflavik12",
  "keflavik:akureyri:via-hrutafjordur:n-cut": "winterRouteOptionKeflavik13",
  "keflavik:akureyri:via-skogarstrond:uncut": "winterRouteOptionKeflavik14",
  "keflavik:akureyri:via-vegamot:uncut": "winterRouteOptionKeflavik15",
  "keflavik:djupivogur:uncut": "winterRouteOptionKeflavik16",
  "keflavik:eskifjordur:n-cut": "winterRouteOptionKeflavik17",
  "keflavik:eskifjordur:uncut": "winterRouteOptionKeflavik18",
  "keflavik:faskrudsfjordur:n-cut": "winterRouteOptionKeflavik19",
  "keflavik:faskrudsfjordur:uncut": "winterRouteOptionKeflavik20",
  "keflavik:fludir:uncut": "winterRouteOptionKeflavik21",
  "keflavik:hafnarfjordur:direct": "winterRouteOptionKeflavik22",
  "keflavik:hofn:uncut": "winterRouteOptionKeflavik23",
  "keflavik:husavik:holasandur:via-holtavorduheidi": "winterRouteOptionKeflavik24",
  "keflavik:husavik:kaldakinn:via-holtavorduheidi": "winterRouteOptionKeflavik25",
  "keflavik:hveragerdi:uncut": "winterRouteOptionKeflavik26",
  "keflavik:hvolsvollur:uncut": "winterRouteOptionKeflavik27",
  "keflavik:kirkjubaejarklaustur:uncut": "winterRouteOptionKeflavik28",
  "keflavik:kopasker:north870:melrakkasletta:kaldakinn:n-cut": "winterRouteOptionKeflavik29",
  "keflavik:kopasker:south870:holasandur:n-cut": "winterRouteOptionKeflavik30",
  "keflavik:kopasker:south870:kaldakinn:n-cut": "winterRouteOptionKeflavik31",
  "keflavik:kopavogur:direct": "winterRouteOptionKeflavik32",
  "keflavik:laugarvatn:uncut": "winterRouteOptionKeflavik33",
  "keflavik:mosfellsbaer:uncut": "winterRouteOptionKeflavik34",
  "keflavik:neskaupstadur:n-cut": "winterRouteOptionKeflavik35",
  "keflavik:neskaupstadur:uncut": "winterRouteOptionKeflavik36",
  "keflavik:raufarhofn:north870:melrakkasletta:holasandur:n-cut": "winterRouteOptionKeflavik37",
  "keflavik:raufarhofn:north870:melrakkasletta:kaldakinn:n-cut": "winterRouteOptionKeflavik38",
  "keflavik:raufarhofn:south874:holasandur:n-cut": "winterRouteOptionKeflavik39",
  "keflavik:raufarhofn:south874:kaldakinn:n-cut": "winterRouteOptionKeflavik40",
  "keflavik:reydarfjordur:n-cut": "winterRouteOptionKeflavik41",
  "keflavik:reydarfjordur:uncut": "winterRouteOptionKeflavik42",
  "keflavik:skaftafell:uncut": "winterRouteOptionKeflavik43",
  "keflavik:thorlakshofn:uncut": "winterRouteOptionKeflavik44",
  "keflavik:thorshofn:east85:coast85:n-cut": "winterRouteOptionKeflavik45",
  "keflavik:thorshofn:west85:holasandur:n-cut": "winterRouteOptionKeflavik46",
  "keflavik:thorshofn:west85:kaldakinn:n-cut": "winterRouteOptionKeflavik47",
  "keflavik:thorshofn:west85:melrakkasletta:kaldakinn:n-cut": "winterRouteOptionKeflavik48",
  "keflavik:vopnafjordur:north85:kaldakinn:n-cut": "winterRouteOptionKeflavik49",
  "keflavik:vopnafjordur:south85:coast85:n-cut": "winterRouteOptionKeflavik50",
  "mosfellsbaer:akureyri:airport63:via-baulan:uncut": "winterRouteOptionMosfellsbaer1",
  "mosfellsbaer:akureyri:airport63:via-hrutafjordur:n-cut": "winterRouteOptionMosfellsbaer2",
  "mosfellsbaer:akureyri:dalvik:east82:via-holtavorduheidi": "winterRouteOptionMosfellsbaer3",
  "mosfellsbaer:akureyri:dalvik:west76:via-holtavorduheidi": "winterRouteOptionMosfellsbaer4",
  "mosfellsbaer:akureyri:halfdan:via-baulan:uncut": "winterRouteOptionMosfellsbaer5",
  "mosfellsbaer:akureyri:olafsfjordur:east82:via-holtavorduheidi": "winterRouteOptionMosfellsbaer6",
  "mosfellsbaer:akureyri:olafsfjordur:west76:via-holtavorduheidi": "winterRouteOptionMosfellsbaer7",
  "mosfellsbaer:akureyri:siglufjordur:east82:via-holtavorduheidi": "winterRouteOptionMosfellsbaer8",
  "mosfellsbaer:akureyri:siglufjordur:west76:via-holtavorduheidi": "winterRouteOptionMosfellsbaer9",
  "mosfellsbaer:akureyri:via-akureyri": "winterRouteOptionMosfellsbaer10",
  "mosfellsbaer:akureyri:via-baulan:uncut": "winterRouteOptionMosfellsbaer11",
  "mosfellsbaer:akureyri:via-holtavorduheidi": "winterRouteOptionMosfellsbaer12",
  "mosfellsbaer:akureyri:via-hrutafjordur:n-cut": "winterRouteOptionMosfellsbaer13",
  "mosfellsbaer:akureyri:via-skogarstrond:uncut": "winterRouteOptionMosfellsbaer14",
  "mosfellsbaer:akureyri:via-vegamot:uncut": "winterRouteOptionMosfellsbaer15",
  "mosfellsbaer:djupivogur:uncut": "winterRouteOptionMosfellsbaer16",
  "mosfellsbaer:eskifjordur:n-cut": "winterRouteOptionMosfellsbaer17",
  "mosfellsbaer:eskifjordur:uncut": "winterRouteOptionMosfellsbaer18",
  "mosfellsbaer:faskrudsfjordur:n-cut": "winterRouteOptionMosfellsbaer19",
  "mosfellsbaer:faskrudsfjordur:uncut": "winterRouteOptionMosfellsbaer20",
  "mosfellsbaer:fludir:uncut": "winterRouteOptionMosfellsbaer21",
  "mosfellsbaer:hofn:uncut": "winterRouteOptionMosfellsbaer22",
  "mosfellsbaer:husavik:holasandur:via-holtavorduheidi": "winterRouteOptionMosfellsbaer23",
  "mosfellsbaer:husavik:kaldakinn:via-holtavorduheidi": "winterRouteOptionMosfellsbaer24",
  "mosfellsbaer:hveragerdi:uncut": "winterRouteOptionMosfellsbaer25",
  "mosfellsbaer:hvolsvollur:uncut": "winterRouteOptionMosfellsbaer26",
  "mosfellsbaer:kirkjubaejarklaustur:uncut": "winterRouteOptionMosfellsbaer27",
  "mosfellsbaer:kopasker:north870:melrakkasletta:kaldakinn:n-cut": "winterRouteOptionMosfellsbaer28",
  "mosfellsbaer:kopasker:south870:holasandur:n-cut": "winterRouteOptionMosfellsbaer29",
  "mosfellsbaer:kopasker:south870:kaldakinn:n-cut": "winterRouteOptionMosfellsbaer30",
  "mosfellsbaer:laugarvatn:uncut": "winterRouteOptionMosfellsbaer31",
  "mosfellsbaer:neskaupstadur:n-cut": "winterRouteOptionMosfellsbaer32",
  "mosfellsbaer:neskaupstadur:uncut": "winterRouteOptionMosfellsbaer33",
  "mosfellsbaer:raufarhofn:north870:melrakkasletta:holasandur:n-cut": "winterRouteOptionMosfellsbaer34",
  "mosfellsbaer:raufarhofn:north870:melrakkasletta:kaldakinn:n-cut": "winterRouteOptionMosfellsbaer35",
  "mosfellsbaer:raufarhofn:south874:holasandur:n-cut": "winterRouteOptionMosfellsbaer36",
  "mosfellsbaer:raufarhofn:south874:kaldakinn:n-cut": "winterRouteOptionMosfellsbaer37",
  "mosfellsbaer:reydarfjordur:n-cut": "winterRouteOptionMosfellsbaer38",
  "mosfellsbaer:reydarfjordur:uncut": "winterRouteOptionMosfellsbaer39",
  "mosfellsbaer:skaftafell:uncut": "winterRouteOptionMosfellsbaer40",
  "mosfellsbaer:thorlakshofn:uncut": "winterRouteOptionMosfellsbaer41",
  "mosfellsbaer:thorshofn:east85:coast85:n-cut": "winterRouteOptionMosfellsbaer42",
  "mosfellsbaer:thorshofn:west85:holasandur:n-cut": "winterRouteOptionMosfellsbaer43",
  "mosfellsbaer:thorshofn:west85:kaldakinn:n-cut": "winterRouteOptionMosfellsbaer44",
  "mosfellsbaer:thorshofn:west85:melrakkasletta:kaldakinn:n-cut": "winterRouteOptionMosfellsbaer45",
  "mosfellsbaer:vopnafjordur:north85:kaldakinn:n-cut": "winterRouteOptionMosfellsbaer46",
  "mosfellsbaer:vopnafjordur:south85:coast85:n-cut": "winterRouteOptionMosfellsbaer47",
  "laugarvatn:akureyri:airport63:via-baulan:uncut": "winterRouteOptionLaugarvatn1",
  "laugarvatn:akureyri:airport63:via-hrutafjordur:n-cut": "winterRouteOptionLaugarvatn2",
  "laugarvatn:akureyri:dalvik:east82:via-holtavorduheidi": "winterRouteOptionLaugarvatn3",
  "laugarvatn:akureyri:dalvik:west76:via-holtavorduheidi": "winterRouteOptionLaugarvatn4",
  "laugarvatn:akureyri:halfdan:via-baulan:uncut": "winterRouteOptionLaugarvatn5",
  "laugarvatn:akureyri:olafsfjordur:east82:via-holtavorduheidi": "winterRouteOptionLaugarvatn6",
  "laugarvatn:akureyri:olafsfjordur:west76:via-holtavorduheidi": "winterRouteOptionLaugarvatn7",
  "laugarvatn:akureyri:siglufjordur:east82:via-holtavorduheidi": "winterRouteOptionLaugarvatn8",
  "laugarvatn:akureyri:siglufjordur:west76:via-holtavorduheidi": "winterRouteOptionLaugarvatn9",
  "laugarvatn:akureyri:via-akureyri": "winterRouteOptionLaugarvatn10",
  "laugarvatn:akureyri:via-baulan:uncut": "winterRouteOptionLaugarvatn11",
  "laugarvatn:akureyri:via-holtavorduheidi": "winterRouteOptionLaugarvatn12",
  "laugarvatn:akureyri:via-hrutafjordur:n-cut": "winterRouteOptionLaugarvatn13",
  "laugarvatn:akureyri:via-skogarstrond:uncut": "winterRouteOptionLaugarvatn14",
  "laugarvatn:akureyri:via-vegamot:uncut": "winterRouteOptionLaugarvatn15",
  "laugarvatn:djupivogur:uncut": "winterRouteOptionLaugarvatn16",
  "laugarvatn:eskifjordur:n-cut": "winterRouteOptionLaugarvatn17",
  "laugarvatn:eskifjordur:uncut": "winterRouteOptionLaugarvatn18",
  "laugarvatn:faskrudsfjordur:uncut": "winterRouteOptionLaugarvatn19",
  "laugarvatn:fludir:uncut": "winterRouteOptionLaugarvatn20",
  "laugarvatn:hofn:uncut": "winterRouteOptionLaugarvatn21",
  "laugarvatn:husavik:holasandur:via-holtavorduheidi": "winterRouteOptionLaugarvatn22",
  "laugarvatn:husavik:kaldakinn:via-holtavorduheidi": "winterRouteOptionLaugarvatn23",
  "laugarvatn:hveragerdi:uncut": "winterRouteOptionLaugarvatn24",
  "laugarvatn:hvolsvollur:uncut": "winterRouteOptionLaugarvatn25",
  "laugarvatn:kirkjubaejarklaustur:uncut": "winterRouteOptionLaugarvatn26",
  "laugarvatn:kopasker:north870:melrakkasletta:kaldakinn:n-cut": "winterRouteOptionLaugarvatn27",
  "laugarvatn:kopasker:south870:holasandur:n-cut": "winterRouteOptionLaugarvatn28",
  "laugarvatn:kopasker:south870:kaldakinn:n-cut": "winterRouteOptionLaugarvatn29",
  "laugarvatn:neskaupstadur:n-cut": "winterRouteOptionLaugarvatn30",
  "laugarvatn:neskaupstadur:uncut": "winterRouteOptionLaugarvatn31",
  "laugarvatn:raufarhofn:north870:melrakkasletta:holasandur:n-cut": "winterRouteOptionLaugarvatn32",
  "laugarvatn:raufarhofn:north870:melrakkasletta:kaldakinn:n-cut": "winterRouteOptionLaugarvatn33",
  "laugarvatn:raufarhofn:south874:holasandur:n-cut": "winterRouteOptionLaugarvatn34",
  "laugarvatn:raufarhofn:south874:kaldakinn:n-cut": "winterRouteOptionLaugarvatn35",
  "laugarvatn:reydarfjordur:n-cut": "winterRouteOptionLaugarvatn36",
  "laugarvatn:reydarfjordur:uncut": "winterRouteOptionLaugarvatn37",
  "laugarvatn:skaftafell:uncut": "winterRouteOptionLaugarvatn38",
  "laugarvatn:thorlakshofn:uncut": "winterRouteOptionLaugarvatn39",
  "laugarvatn:thorshofn:east85:coast85:n-cut": "winterRouteOptionLaugarvatn40",
  "laugarvatn:thorshofn:west85:holasandur:n-cut": "winterRouteOptionLaugarvatn41",
  "laugarvatn:thorshofn:west85:kaldakinn:n-cut": "winterRouteOptionLaugarvatn42",
  "laugarvatn:thorshofn:west85:melrakkasletta:kaldakinn:n-cut": "winterRouteOptionLaugarvatn43",
  "laugarvatn:vopnafjordur:north85:kaldakinn:n-cut": "winterRouteOptionLaugarvatn44",
  "laugarvatn:vopnafjordur:south85:coast85:n-cut": "winterRouteOptionLaugarvatn45",
  "fludir:akureyri:airport63:via-baulan:uncut": "winterRouteOptionFludir1",
  "fludir:akureyri:airport63:via-hrutafjordur:n-cut": "winterRouteOptionFludir2",
  "fludir:akureyri:dalvik:east82:via-holtavorduheidi": "winterRouteOptionFludir3",
  "fludir:akureyri:dalvik:west76:via-holtavorduheidi": "winterRouteOptionFludir4",
  "fludir:akureyri:halfdan:via-baulan:uncut": "winterRouteOptionFludir5",
  "fludir:akureyri:olafsfjordur:east82:via-holtavorduheidi": "winterRouteOptionFludir6",
  "fludir:akureyri:olafsfjordur:west76:via-holtavorduheidi": "winterRouteOptionFludir7",
  "fludir:akureyri:siglufjordur:east82:via-holtavorduheidi": "winterRouteOptionFludir8",
  "fludir:akureyri:siglufjordur:west76:via-holtavorduheidi": "winterRouteOptionFludir9",
  "fludir:akureyri:via-akureyri": "winterRouteOptionFludir10",
  "fludir:akureyri:via-baulan:uncut": "winterRouteOptionFludir11",
  "fludir:akureyri:via-holtavorduheidi": "winterRouteOptionFludir12",
  "fludir:akureyri:via-hrutafjordur:n-cut": "winterRouteOptionFludir13",
  "fludir:akureyri:via-skogarstrond:uncut": "winterRouteOptionFludir14",
  "fludir:akureyri:via-vegamot:uncut": "winterRouteOptionFludir15",
  "fludir:djupivogur:uncut": "winterRouteOptionFludir16",
  "fludir:eskifjordur:uncut": "winterRouteOptionFludir17",
  "fludir:faskrudsfjordur:uncut": "winterRouteOptionFludir18",
  "fludir:hofn:uncut": "winterRouteOptionFludir19",
  "fludir:husavik:holasandur:via-holtavorduheidi": "winterRouteOptionFludir20",
  "fludir:husavik:kaldakinn:via-holtavorduheidi": "winterRouteOptionFludir21",
  "fludir:hveragerdi:uncut": "winterRouteOptionFludir22",
  "fludir:hvolsvollur:uncut": "winterRouteOptionFludir23",
  "fludir:kirkjubaejarklaustur:uncut": "winterRouteOptionFludir24",
  "fludir:kopasker:north870:melrakkasletta:kaldakinn:n-cut": "winterRouteOptionFludir25",
  "fludir:kopasker:south870:holasandur:n-cut": "winterRouteOptionFludir26",
  "fludir:kopasker:south870:kaldakinn:n-cut": "winterRouteOptionFludir27",
  "fludir:neskaupstadur:uncut": "winterRouteOptionFludir28",
  "fludir:raufarhofn:north870:melrakkasletta:holasandur:n-cut": "winterRouteOptionFludir29",
  "fludir:raufarhofn:north870:melrakkasletta:kaldakinn:n-cut": "winterRouteOptionFludir30",
  "fludir:raufarhofn:south874:holasandur:n-cut": "winterRouteOptionFludir31",
  "fludir:raufarhofn:south874:kaldakinn:n-cut": "winterRouteOptionFludir32",
  "fludir:reydarfjordur:uncut": "winterRouteOptionFludir33",
  "fludir:skaftafell:uncut": "winterRouteOptionFludir34",
  "fludir:thorlakshofn:uncut": "winterRouteOptionFludir35",
  "fludir:thorshofn:east85:coast85:n-cut": "winterRouteOptionFludir36",
  "fludir:thorshofn:west85:holasandur:n-cut": "winterRouteOptionFludir37",
  "fludir:thorshofn:west85:kaldakinn:n-cut": "winterRouteOptionFludir38",
  "fludir:thorshofn:west85:melrakkasletta:kaldakinn:n-cut": "winterRouteOptionFludir39",
  "fludir:vopnafjordur:north85:kaldakinn:n-cut": "winterRouteOptionFludir40",
  "fludir:vopnafjordur:south85:coast85:n-cut": "winterRouteOptionFludir41",
  "fludir:vopnafjordur:south85:coast85:uncut": "winterRouteOptionFludir42",
  "thorlakshofn:akureyri:airport63:via-baulan:uncut": "winterRouteOptionThorlakshofn1",
  "thorlakshofn:akureyri:airport63:via-hrutafjordur:n-cut": "winterRouteOptionThorlakshofn2",
  "thorlakshofn:akureyri:dalvik:east82:via-holtavorduheidi": "winterRouteOptionThorlakshofn3",
  "thorlakshofn:akureyri:dalvik:west76:via-holtavorduheidi": "winterRouteOptionThorlakshofn4",
  "thorlakshofn:akureyri:halfdan:via-baulan:uncut": "winterRouteOptionThorlakshofn5",
  "thorlakshofn:akureyri:olafsfjordur:east82:via-holtavorduheidi": "winterRouteOptionThorlakshofn6",
  "thorlakshofn:akureyri:olafsfjordur:west76:via-holtavorduheidi": "winterRouteOptionThorlakshofn7",
  "thorlakshofn:akureyri:siglufjordur:east82:via-holtavorduheidi": "winterRouteOptionThorlakshofn8",
  "thorlakshofn:akureyri:siglufjordur:west76:via-holtavorduheidi": "winterRouteOptionThorlakshofn9",
  "thorlakshofn:akureyri:via-akureyri": "winterRouteOptionThorlakshofn10",
  "thorlakshofn:akureyri:via-baulan:uncut": "winterRouteOptionThorlakshofn11",
  "thorlakshofn:akureyri:via-holtavorduheidi": "winterRouteOptionThorlakshofn12",
  "thorlakshofn:akureyri:via-hrutafjordur:n-cut": "winterRouteOptionThorlakshofn13",
  "thorlakshofn:akureyri:via-skogarstrond:uncut": "winterRouteOptionThorlakshofn14",
  "thorlakshofn:akureyri:via-vegamot:uncut": "winterRouteOptionThorlakshofn15",
  "thorlakshofn:djupivogur:uncut": "winterRouteOptionThorlakshofn16",
  "thorlakshofn:eskifjordur:n-cut": "winterRouteOptionThorlakshofn17",
  "thorlakshofn:eskifjordur:uncut": "winterRouteOptionThorlakshofn18",
  "thorlakshofn:faskrudsfjordur:uncut": "winterRouteOptionThorlakshofn19",
  "thorlakshofn:hofn:uncut": "winterRouteOptionThorlakshofn20",
  "thorlakshofn:husavik:holasandur:via-holtavorduheidi": "winterRouteOptionThorlakshofn21",
  "thorlakshofn:husavik:kaldakinn:via-holtavorduheidi": "winterRouteOptionThorlakshofn22",
  "thorlakshofn:hveragerdi:uncut": "winterRouteOptionThorlakshofn23",
  "thorlakshofn:hvolsvollur:uncut": "winterRouteOptionThorlakshofn24",
  "thorlakshofn:kirkjubaejarklaustur:uncut": "winterRouteOptionThorlakshofn25",
  "thorlakshofn:kopasker:north870:melrakkasletta:kaldakinn:n-cut": "winterRouteOptionThorlakshofn26",
  "thorlakshofn:kopasker:south870:holasandur:n-cut": "winterRouteOptionThorlakshofn27",
  "thorlakshofn:kopasker:south870:kaldakinn:n-cut": "winterRouteOptionThorlakshofn28",
  "thorlakshofn:neskaupstadur:n-cut": "winterRouteOptionThorlakshofn29",
  "thorlakshofn:neskaupstadur:uncut": "winterRouteOptionThorlakshofn30",
  "thorlakshofn:raufarhofn:north870:melrakkasletta:holasandur:n-cut": "winterRouteOptionThorlakshofn31",
  "thorlakshofn:raufarhofn:north870:melrakkasletta:kaldakinn:n-cut": "winterRouteOptionThorlakshofn32",
  "thorlakshofn:raufarhofn:south874:holasandur:n-cut": "winterRouteOptionThorlakshofn33",
  "thorlakshofn:raufarhofn:south874:kaldakinn:n-cut": "winterRouteOptionThorlakshofn34",
  "thorlakshofn:reydarfjordur:n-cut": "winterRouteOptionThorlakshofn35",
  "thorlakshofn:reydarfjordur:uncut": "winterRouteOptionThorlakshofn36",
  "thorlakshofn:skaftafell:uncut": "winterRouteOptionThorlakshofn37",
  "thorlakshofn:thorshofn:east85:coast85:n-cut": "winterRouteOptionThorlakshofn38",
  "thorlakshofn:thorshofn:west85:holasandur:n-cut": "winterRouteOptionThorlakshofn39",
  "thorlakshofn:thorshofn:west85:kaldakinn:n-cut": "winterRouteOptionThorlakshofn40",
  "thorlakshofn:thorshofn:west85:melrakkasletta:kaldakinn:n-cut": "winterRouteOptionThorlakshofn41",
  "thorlakshofn:vopnafjordur:north85:kaldakinn:n-cut": "winterRouteOptionThorlakshofn42",
  "thorlakshofn:vopnafjordur:south85:coast85:n-cut": "winterRouteOptionThorlakshofn43",
  "hveragerdi:akureyri:airport63:via-baulan:uncut": "winterRouteOptionHveragerdi1",
  "hveragerdi:akureyri:airport63:via-hrutafjordur:n-cut": "winterRouteOptionHveragerdi2",
  "hveragerdi:akureyri:dalvik:east82:via-holtavorduheidi": "winterRouteOptionHveragerdi3",
  "hveragerdi:akureyri:dalvik:west76:via-holtavorduheidi": "winterRouteOptionHveragerdi4",
  "hveragerdi:akureyri:halfdan:via-baulan:uncut": "winterRouteOptionHveragerdi5",
  "hveragerdi:akureyri:olafsfjordur:east82:via-holtavorduheidi": "winterRouteOptionHveragerdi6",
  "hveragerdi:akureyri:olafsfjordur:west76:via-holtavorduheidi": "winterRouteOptionHveragerdi7",
  "hveragerdi:akureyri:siglufjordur:east82:via-holtavorduheidi": "winterRouteOptionHveragerdi8",
  "hveragerdi:akureyri:siglufjordur:west76:via-holtavorduheidi": "winterRouteOptionHveragerdi9",
  "hveragerdi:akureyri:via-akureyri": "winterRouteOptionHveragerdi10",
  "hveragerdi:akureyri:via-baulan:uncut": "winterRouteOptionHveragerdi11",
  "hveragerdi:akureyri:via-holtavorduheidi": "winterRouteOptionHveragerdi12",
  "hveragerdi:akureyri:via-hrutafjordur:n-cut": "winterRouteOptionHveragerdi13",
  "hveragerdi:akureyri:via-skogarstrond:uncut": "winterRouteOptionHveragerdi14",
  "hveragerdi:akureyri:via-vegamot:uncut": "winterRouteOptionHveragerdi15",
  "hveragerdi:djupivogur:uncut": "winterRouteOptionHveragerdi16",
  "hveragerdi:eskifjordur:n-cut": "winterRouteOptionHveragerdi17",
  "hveragerdi:eskifjordur:uncut": "winterRouteOptionHveragerdi18",
  "hveragerdi:faskrudsfjordur:uncut": "winterRouteOptionHveragerdi19",
  "hveragerdi:hofn:uncut": "winterRouteOptionHveragerdi20",
  "hveragerdi:husavik:holasandur:via-holtavorduheidi": "winterRouteOptionHveragerdi21",
  "hveragerdi:husavik:kaldakinn:via-holtavorduheidi": "winterRouteOptionHveragerdi22",
  "hveragerdi:hvolsvollur:uncut": "winterRouteOptionHveragerdi23",
  "hveragerdi:kirkjubaejarklaustur:uncut": "winterRouteOptionHveragerdi24",
  "hveragerdi:kopasker:north870:melrakkasletta:kaldakinn:n-cut": "winterRouteOptionHveragerdi25",
  "hveragerdi:kopasker:south870:holasandur:n-cut": "winterRouteOptionHveragerdi26",
  "hveragerdi:kopasker:south870:kaldakinn:n-cut": "winterRouteOptionHveragerdi27",
  "hveragerdi:neskaupstadur:n-cut": "winterRouteOptionHveragerdi28",
  "hveragerdi:neskaupstadur:uncut": "winterRouteOptionHveragerdi29",
  "hveragerdi:raufarhofn:north870:melrakkasletta:holasandur:n-cut": "winterRouteOptionHveragerdi30",
  "hveragerdi:raufarhofn:north870:melrakkasletta:kaldakinn:n-cut": "winterRouteOptionHveragerdi31",
  "hveragerdi:raufarhofn:south874:holasandur:n-cut": "winterRouteOptionHveragerdi32",
  "hveragerdi:raufarhofn:south874:kaldakinn:n-cut": "winterRouteOptionHveragerdi33",
  "hveragerdi:reydarfjordur:n-cut": "winterRouteOptionHveragerdi34",
  "hveragerdi:reydarfjordur:uncut": "winterRouteOptionHveragerdi35",
  "hveragerdi:skaftafell:uncut": "winterRouteOptionHveragerdi36",
  "hveragerdi:thorshofn:east85:coast85:n-cut": "winterRouteOptionHveragerdi37",
  "hveragerdi:thorshofn:west85:holasandur:n-cut": "winterRouteOptionHveragerdi38",
  "hveragerdi:thorshofn:west85:kaldakinn:n-cut": "winterRouteOptionHveragerdi39",
  "hveragerdi:thorshofn:west85:melrakkasletta:kaldakinn:n-cut": "winterRouteOptionHveragerdi40",
  "hveragerdi:vopnafjordur:north85:kaldakinn:n-cut": "winterRouteOptionHveragerdi41",
  "hveragerdi:vopnafjordur:south85:coast85:n-cut": "winterRouteOptionHveragerdi42",
  "hvolsvollur:akureyri:airport63:via-baulan:uncut": "winterRouteOptionHvolsvollur1",
  "hvolsvollur:akureyri:airport63:via-hrutafjordur:n-cut": "winterRouteOptionHvolsvollur2",
  "hvolsvollur:akureyri:dalvik:east82:via-holtavorduheidi": "winterRouteOptionHvolsvollur3",
  "hvolsvollur:akureyri:dalvik:west76:via-holtavorduheidi": "winterRouteOptionHvolsvollur4",
  "hvolsvollur:akureyri:halfdan:via-baulan:uncut": "winterRouteOptionHvolsvollur5",
  "hvolsvollur:akureyri:olafsfjordur:east82:via-holtavorduheidi": "winterRouteOptionHvolsvollur6",
  "hvolsvollur:akureyri:olafsfjordur:west76:via-holtavorduheidi": "winterRouteOptionHvolsvollur7",
  "hvolsvollur:akureyri:siglufjordur:east82:via-holtavorduheidi": "winterRouteOptionHvolsvollur8",
  "hvolsvollur:akureyri:siglufjordur:west76:via-holtavorduheidi": "winterRouteOptionHvolsvollur9",
  "hvolsvollur:akureyri:via-akureyri": "winterRouteOptionHvolsvollur10",
  "hvolsvollur:akureyri:via-baulan:uncut": "winterRouteOptionHvolsvollur11",
  "hvolsvollur:akureyri:via-holtavorduheidi": "winterRouteOptionHvolsvollur12",
  "hvolsvollur:akureyri:via-hrutafjordur:n-cut": "winterRouteOptionHvolsvollur13",
  "hvolsvollur:akureyri:via-skogarstrond:uncut": "winterRouteOptionHvolsvollur14",
  "hvolsvollur:akureyri:via-vegamot:uncut": "winterRouteOptionHvolsvollur15",
  "hvolsvollur:djupivogur:uncut": "winterRouteOptionHvolsvollur16",
  "hvolsvollur:eskifjordur:uncut": "winterRouteOptionHvolsvollur17",
  "hvolsvollur:faskrudsfjordur:uncut": "winterRouteOptionHvolsvollur18",
  "hvolsvollur:hofn:uncut": "winterRouteOptionHvolsvollur19",
  "hvolsvollur:husavik:holasandur:via-holtavorduheidi": "winterRouteOptionHvolsvollur20",
  "hvolsvollur:husavik:kaldakinn:via-holtavorduheidi": "winterRouteOptionHvolsvollur21",
  "hvolsvollur:kirkjubaejarklaustur:uncut": "winterRouteOptionHvolsvollur22",
  "hvolsvollur:kopasker:north870:melrakkasletta:kaldakinn:n-cut": "winterRouteOptionHvolsvollur23",
  "hvolsvollur:kopasker:south870:holasandur:n-cut": "winterRouteOptionHvolsvollur24",
  "hvolsvollur:kopasker:south870:kaldakinn:n-cut": "winterRouteOptionHvolsvollur25",
  "hvolsvollur:neskaupstadur:uncut": "winterRouteOptionHvolsvollur26",
  "hvolsvollur:raufarhofn:north870:melrakkasletta:holasandur:n-cut": "winterRouteOptionHvolsvollur27",
  "hvolsvollur:raufarhofn:north870:melrakkasletta:kaldakinn:n-cut": "winterRouteOptionHvolsvollur28",
  "hvolsvollur:raufarhofn:south874:holasandur:n-cut": "winterRouteOptionHvolsvollur29",
  "hvolsvollur:raufarhofn:south874:kaldakinn:n-cut": "winterRouteOptionHvolsvollur30",
  "hvolsvollur:reydarfjordur:uncut": "winterRouteOptionHvolsvollur31",
  "hvolsvollur:skaftafell:uncut": "winterRouteOptionHvolsvollur32",
  "hvolsvollur:thorshofn:east85:coast85:n-cut": "winterRouteOptionHvolsvollur33",
  "hvolsvollur:thorshofn:east85:coast85:uncut": "winterRouteOptionHvolsvollur34",
  "hvolsvollur:thorshofn:west85:holasandur:n-cut": "winterRouteOptionHvolsvollur35",
  "hvolsvollur:thorshofn:west85:kaldakinn:n-cut": "winterRouteOptionHvolsvollur36",
  "hvolsvollur:thorshofn:west85:melrakkasletta:kaldakinn:n-cut": "winterRouteOptionHvolsvollur37",
  "hvolsvollur:vopnafjordur:north85:kaldakinn:n-cut": "winterRouteOptionHvolsvollur38",
  "hvolsvollur:vopnafjordur:south85:coast85:n-cut": "winterRouteOptionHvolsvollur39",
  "hvolsvollur:vopnafjordur:south85:coast85:uncut": "winterRouteOptionHvolsvollur40",
  "skaftafell:akureyri:airport63:via-baulan:uncut": "winterRouteOptionSkaftafell1",
  "skaftafell:akureyri:airport63:via-hrutafjordur:n-cut": "winterRouteOptionSkaftafell2",
  "skaftafell:akureyri:dalvik:east82:direct": "winterRouteOptionSkaftafell3",
  "skaftafell:akureyri:dalvik:east82:via-holtavorduheidi": "winterRouteOptionSkaftafell4",
  "skaftafell:akureyri:dalvik:west76:via-holtavorduheidi": "winterRouteOptionSkaftafell5",
  "skaftafell:akureyri:direct": "winterRouteOptionSkaftafell6",
  "skaftafell:akureyri:halfdan:via-baulan:uncut": "winterRouteOptionSkaftafell7",
  "skaftafell:akureyri:olafsfjordur:east82:direct": "winterRouteOptionSkaftafell8",
  "skaftafell:akureyri:olafsfjordur:east82:via-holtavorduheidi": "winterRouteOptionSkaftafell9",
  "skaftafell:akureyri:olafsfjordur:west76:via-holtavorduheidi": "winterRouteOptionSkaftafell10",
  "skaftafell:akureyri:siglufjordur:east82:direct": "winterRouteOptionSkaftafell11",
  "skaftafell:akureyri:siglufjordur:east82:via-holtavorduheidi": "winterRouteOptionSkaftafell12",
  "skaftafell:akureyri:siglufjordur:west76:via-holtavorduheidi": "winterRouteOptionSkaftafell13",
  "skaftafell:akureyri:via-akureyri": "winterRouteOptionSkaftafell14",
  "skaftafell:akureyri:via-baulan:uncut": "winterRouteOptionSkaftafell15",
  "skaftafell:akureyri:via-holtavorduheidi": "winterRouteOptionSkaftafell16",
  "skaftafell:akureyri:via-hrutafjordur:n-cut": "winterRouteOptionSkaftafell17",
  "skaftafell:akureyri:via-skogarstrond:uncut": "winterRouteOptionSkaftafell18",
  "skaftafell:akureyri:via-vegamot:uncut": "winterRouteOptionSkaftafell19",
  "skaftafell:djupivogur:uncut": "winterRouteOptionSkaftafell20",
  "skaftafell:eskifjordur:uncut": "winterRouteOptionSkaftafell21",
  "skaftafell:faskrudsfjordur:uncut": "winterRouteOptionSkaftafell22",
  "skaftafell:hofn:uncut": "winterRouteOptionSkaftafell23",
  "skaftafell:husavik:holasandur:direct": "winterRouteOptionSkaftafell24",
  "skaftafell:husavik:kaldakinn:direct": "winterRouteOptionSkaftafell25",
  "skaftafell:kirkjubaejarklaustur:uncut": "winterRouteOptionSkaftafell26",
  "skaftafell:kopasker:north870:melrakkasletta:coast85:uncut": "winterRouteOptionSkaftafell27",
  "skaftafell:kopasker:south870:coast85:uncut": "winterRouteOptionSkaftafell28",
  "skaftafell:kopasker:south870:holasandur:uncut": "winterRouteOptionSkaftafell29",
  "skaftafell:kopasker:south870:kaldakinn:uncut": "winterRouteOptionSkaftafell30",
  "skaftafell:neskaupstadur:uncut": "winterRouteOptionSkaftafell31",
  "skaftafell:raufarhofn:north870:melrakkasletta:coast85:uncut": "winterRouteOptionSkaftafell32",
  "skaftafell:raufarhofn:south874:coast85:uncut": "winterRouteOptionSkaftafell33",
  "skaftafell:raufarhofn:south874:holasandur:uncut": "winterRouteOptionSkaftafell34",
  "skaftafell:reydarfjordur:uncut": "winterRouteOptionSkaftafell35",
  "skaftafell:thorshofn:east85:coast85:uncut": "winterRouteOptionSkaftafell36",
  "skaftafell:vopnafjordur:south85:coast85:uncut": "winterRouteOptionSkaftafell37",
  "faskrudsfjordur:akureyri:airport63:via-baulan:n-cut": "winterRouteOptionFaskrudsfjordur1",
  "faskrudsfjordur:akureyri:airport63:via-hrutafjordur:uncut": "winterRouteOptionFaskrudsfjordur2",
  "faskrudsfjordur:akureyri:dalvik:east82:direct": "winterRouteOptionFaskrudsfjordur3",
  "faskrudsfjordur:akureyri:direct": "winterRouteOptionFaskrudsfjordur4",
  "faskrudsfjordur:akureyri:halfdan:via-baulan:n-cut": "winterRouteOptionFaskrudsfjordur5",
  "faskrudsfjordur:akureyri:halfdan:via-hrutafjordur:uncut": "winterRouteOptionFaskrudsfjordur6",
  "faskrudsfjordur:akureyri:olafsfjordur:east82:direct": "winterRouteOptionFaskrudsfjordur7",
  "faskrudsfjordur:akureyri:siglufjordur:east82:direct": "winterRouteOptionFaskrudsfjordur8",
  "faskrudsfjordur:akureyri:via-akureyri": "winterRouteOptionFaskrudsfjordur9",
  "faskrudsfjordur:akureyri:via-baulan:n-cut": "winterRouteOptionFaskrudsfjordur10",
  "faskrudsfjordur:akureyri:via-holtavorduheidi": "winterRouteOptionFaskrudsfjordur11",
  "faskrudsfjordur:akureyri:via-hrutafjordur:uncut": "winterRouteOptionFaskrudsfjordur12",
  "faskrudsfjordur:akureyri:via-skogarstrond:n-cut": "winterRouteOptionFaskrudsfjordur13",
  "faskrudsfjordur:akureyri:via-vegamot:n-cut": "winterRouteOptionFaskrudsfjordur14",
  "faskrudsfjordur:akureyri:via-vegamot:uncut": "winterRouteOptionFaskrudsfjordur15",
  "faskrudsfjordur:eskifjordur:uncut": "winterRouteOptionFaskrudsfjordur16",
  "faskrudsfjordur:husavik:holasandur:direct": "winterRouteOptionFaskrudsfjordur17",
  "faskrudsfjordur:husavik:kaldakinn:direct": "winterRouteOptionFaskrudsfjordur18",
  "faskrudsfjordur:kopasker:north870:melrakkasletta:coast85:uncut": "winterRouteOptionFaskrudsfjordur19",
  "faskrudsfjordur:kopasker:south870:coast85:uncut": "winterRouteOptionFaskrudsfjordur20",
  "faskrudsfjordur:kopasker:south870:holasandur:uncut": "winterRouteOptionFaskrudsfjordur21",
  "faskrudsfjordur:kopasker:south870:kaldakinn:uncut": "winterRouteOptionFaskrudsfjordur22",
  "faskrudsfjordur:neskaupstadur:uncut": "winterRouteOptionFaskrudsfjordur23",
  "faskrudsfjordur:raufarhofn:north870:melrakkasletta:coast85:uncut": "winterRouteOptionFaskrudsfjordur24",
  "faskrudsfjordur:raufarhofn:south874:coast85:uncut": "winterRouteOptionFaskrudsfjordur25",
  "faskrudsfjordur:raufarhofn:south874:holasandur:uncut": "winterRouteOptionFaskrudsfjordur26",
  "faskrudsfjordur:reydarfjordur:uncut": "winterRouteOptionFaskrudsfjordur27",
  "faskrudsfjordur:thorshofn:east85:coast85:uncut": "winterRouteOptionFaskrudsfjordur28",
  "faskrudsfjordur:vopnafjordur:south85:coast85:uncut": "winterRouteOptionFaskrudsfjordur29",
  "reydarfjordur:akureyri:airport63:via-baulan": "winterRouteOptionReydarfjordur1",
  "reydarfjordur:akureyri:airport63:via-hrutafjordur": "winterRouteOptionReydarfjordur2",
  "reydarfjordur:akureyri:dalvik:east82:direct": "winterRouteOptionReydarfjordur3",
  "reydarfjordur:akureyri:direct": "winterRouteOptionReydarfjordur4",
  "reydarfjordur:akureyri:halfdan:via-baulan": "winterRouteOptionReydarfjordur5",
  "reydarfjordur:akureyri:halfdan:via-hrutafjordur": "winterRouteOptionReydarfjordur6",
  "reydarfjordur:akureyri:olafsfjordur:east82:direct": "winterRouteOptionReydarfjordur7",
  "reydarfjordur:akureyri:siglufjordur:east82:direct": "winterRouteOptionReydarfjordur8",
  "reydarfjordur:akureyri:via-akureyri": "winterRouteOptionReydarfjordur9",
  "reydarfjordur:akureyri:via-baulan": "winterRouteOptionReydarfjordur10",
  "reydarfjordur:akureyri:via-holtavorduheidi": "winterRouteOptionReydarfjordur11",
  "reydarfjordur:akureyri:via-hrutafjordur": "winterRouteOptionReydarfjordur12",
  "reydarfjordur:akureyri:via-skogarstrond": "winterRouteOptionReydarfjordur13",
  "reydarfjordur:akureyri:via-vegamot": "winterRouteOptionReydarfjordur14",
  "reydarfjordur:husavik:holasandur:direct": "winterRouteOptionReydarfjordur15",
  "reydarfjordur:husavik:kaldakinn:direct": "winterRouteOptionReydarfjordur16",
  "reydarfjordur:kopasker:north870:melrakkasletta:coast85:uncut": "winterRouteOptionReydarfjordur17",
  "reydarfjordur:kopasker:south870:coast85:uncut": "winterRouteOptionReydarfjordur18",
  "reydarfjordur:kopasker:south870:holasandur:uncut": "winterRouteOptionReydarfjordur19",
  "reydarfjordur:kopasker:south870:kaldakinn:uncut": "winterRouteOptionReydarfjordur20",
  "reydarfjordur:raufarhofn:north870:melrakkasletta:coast85:uncut": "winterRouteOptionReydarfjordur21",
  "reydarfjordur:raufarhofn:south874:coast85:uncut": "winterRouteOptionReydarfjordur22",
  "reydarfjordur:raufarhofn:south874:holasandur:uncut": "winterRouteOptionReydarfjordur23",
  "reydarfjordur:thorshofn:east85:coast85:uncut": "winterRouteOptionReydarfjordur24",
  "reydarfjordur:vopnafjordur:south85:coast85:uncut": "winterRouteOptionReydarfjordur25",
  "reydarfjordur:neskaupstadur:direct": "winterRouteOptionReydarfjordurLocalNeskaupstadur",
  "reydarfjordur:eskifjordur:direct": "winterRouteOptionReydarfjordurLocalEskifjordur",
  "eskifjordur:akureyri:airport63:via-baulan": "winterRouteOptionEskifjordur1",
  "eskifjordur:akureyri:airport63:via-hrutafjordur": "winterRouteOptionEskifjordur2",
  "eskifjordur:akureyri:dalvik:east82:direct": "winterRouteOptionEskifjordur3",
  "eskifjordur:akureyri:direct": "winterRouteOptionEskifjordur4",
  "eskifjordur:akureyri:halfdan:via-baulan": "winterRouteOptionEskifjordur5",
  "eskifjordur:akureyri:halfdan:via-hrutafjordur": "winterRouteOptionEskifjordur6",
  "eskifjordur:akureyri:olafsfjordur:east82:direct": "winterRouteOptionEskifjordur7",
  "eskifjordur:akureyri:siglufjordur:east82:direct": "winterRouteOptionEskifjordur8",
  "eskifjordur:akureyri:via-akureyri": "winterRouteOptionEskifjordur9",
  "eskifjordur:akureyri:via-baulan": "winterRouteOptionEskifjordur10",
  "eskifjordur:akureyri:via-holtavorduheidi": "winterRouteOptionEskifjordur11",
  "eskifjordur:akureyri:via-hrutafjordur": "winterRouteOptionEskifjordur12",
  "eskifjordur:akureyri:via-skogarstrond": "winterRouteOptionEskifjordur13",
  "eskifjordur:akureyri:via-vegamot": "winterRouteOptionEskifjordur14",
  "eskifjordur:husavik:holasandur:direct": "winterRouteOptionEskifjordur15",
  "eskifjordur:husavik:kaldakinn:direct": "winterRouteOptionEskifjordur16",
  "eskifjordur:kopasker:north870:melrakkasletta:coast85:uncut": "winterRouteOptionEskifjordur17",
  "eskifjordur:kopasker:south870:coast85:uncut": "winterRouteOptionEskifjordur18",
  "eskifjordur:kopasker:south870:holasandur:uncut": "winterRouteOptionEskifjordur19",
  "eskifjordur:kopasker:south870:kaldakinn:uncut": "winterRouteOptionEskifjordur20",
  "eskifjordur:raufarhofn:north870:melrakkasletta:coast85:uncut": "winterRouteOptionEskifjordur21",
  "eskifjordur:raufarhofn:south874:coast85:uncut": "winterRouteOptionEskifjordur22",
  "eskifjordur:raufarhofn:south874:holasandur:uncut": "winterRouteOptionEskifjordur23",
  "eskifjordur:thorshofn:east85:coast85:uncut": "winterRouteOptionEskifjordur24",
  "eskifjordur:vopnafjordur:south85:coast85:uncut": "winterRouteOptionEskifjordur25",
  "eskifjordur:neskaupstadur:direct": "winterRouteOptionEskifjordurLocalNeskaupstadur",
  "neskaupstadur:akureyri:airport63:via-baulan": "winterRouteOptionNeskaupstadur1",
  "neskaupstadur:akureyri:airport63:via-hrutafjordur": "winterRouteOptionNeskaupstadur2",
  "neskaupstadur:akureyri:dalvik:east82:direct": "winterRouteOptionNeskaupstadur3",
  "neskaupstadur:akureyri:direct": "winterRouteOptionNeskaupstadur4",
  "neskaupstadur:akureyri:halfdan:via-baulan": "winterRouteOptionNeskaupstadur5",
  "neskaupstadur:akureyri:halfdan:via-hrutafjordur": "winterRouteOptionNeskaupstadur6",
  "neskaupstadur:akureyri:olafsfjordur:east82:direct": "winterRouteOptionNeskaupstadur7",
  "neskaupstadur:akureyri:siglufjordur:east82:direct": "winterRouteOptionNeskaupstadur8",
  "neskaupstadur:akureyri:via-akureyri": "winterRouteOptionNeskaupstadur9",
  "neskaupstadur:akureyri:via-baulan": "winterRouteOptionNeskaupstadur10",
  "neskaupstadur:akureyri:via-holtavorduheidi": "winterRouteOptionNeskaupstadur11",
  "neskaupstadur:akureyri:via-hrutafjordur": "winterRouteOptionNeskaupstadur12",
  "neskaupstadur:akureyri:via-skogarstrond": "winterRouteOptionNeskaupstadur13",
  "neskaupstadur:akureyri:via-vegamot": "winterRouteOptionNeskaupstadur14",
  "neskaupstadur:husavik:holasandur:direct": "winterRouteOptionNeskaupstadur15",
  "neskaupstadur:husavik:kaldakinn:direct": "winterRouteOptionNeskaupstadur16",
  "neskaupstadur:kopasker:north870:melrakkasletta:coast85:uncut": "winterRouteOptionNeskaupstadur17",
  "neskaupstadur:kopasker:south870:coast85:uncut": "winterRouteOptionNeskaupstadur18",
  "neskaupstadur:kopasker:south870:holasandur:uncut": "winterRouteOptionNeskaupstadur19",
  "neskaupstadur:kopasker:south870:kaldakinn:uncut": "winterRouteOptionNeskaupstadur20",
  "neskaupstadur:raufarhofn:north870:melrakkasletta:coast85:uncut": "winterRouteOptionNeskaupstadur21",
  "neskaupstadur:raufarhofn:south874:coast85:uncut": "winterRouteOptionNeskaupstadur22",
  "neskaupstadur:raufarhofn:south874:holasandur:uncut": "winterRouteOptionNeskaupstadur23",
  "neskaupstadur:thorshofn:east85:coast85:uncut": "winterRouteOptionNeskaupstadur24",
  "neskaupstadur:vopnafjordur:south85:coast85:uncut": "winterRouteOptionNeskaupstadur25",
  "vopnafjordur:north85:kaldakinn:airport63:via-baulan": "winterRouteOptionVopnafjordurNorth85KaldakinnAirport63ViaBaulan",
  "vopnafjordur:north85:kaldakinn:airport63:via-hrutafjordur": "winterRouteOptionVopnafjordurNorth85KaldakinnAirport63ViaHrutafjordur",
  "vopnafjordur:north85:kaldakinn:dalvik:east82:direct": "winterRouteOptionVopnafjordurNorth85KaldakinnDalvikEast82Direct",
  "vopnafjordur:north85:kaldakinn:direct": "winterRouteOptionVopnafjordurNorth85KaldakinnDirect",
  "vopnafjordur:north85:kaldakinn:olafsfjordur:east82:direct": "winterRouteOptionVopnafjordurNorth85KaldakinnOlafsfjordurEast82Direct",
  "vopnafjordur:north85:kaldakinn:siglufjordur:east82:direct": "winterRouteOptionVopnafjordurNorth85KaldakinnSiglufjordurEast82Direct",
  "vopnafjordur:north85:kaldakinn:via-baulan": "winterRouteOptionVopnafjordurNorth85KaldakinnViaBaulan",
  "vopnafjordur:north85:kaldakinn:via-holtavorduheidi": "winterRouteOptionVopnafjordurNorth85KaldakinnViaHoltavorduheidi",
  "vopnafjordur:north85:kaldakinn:via-hrutafjordur": "winterRouteOptionVopnafjordurNorth85KaldakinnViaHrutafjordur",
  "vopnafjordur:north85:kaldakinn:via-skogarstrond": "winterRouteOptionVopnafjordurNorth85KaldakinnViaSkogarstrond",
  "vopnafjordur:north85:kaldakinn:via-vegamot": "winterRouteOptionVopnafjordurNorth85KaldakinnViaVegamot",
  "vopnafjordur:north85:local:north870": "winterRouteOptionVopnafjordurNorth85LocalNorth870",
  "vopnafjordur:north85:local:south85": "winterRouteOptionVopnafjordurNorth85LocalSouth85",
  "vopnafjordur:south85:coast85:airport63:via-baulan": "winterRouteOptionVopnafjordurSouth85Coast85Airport63ViaBaulan",
  "vopnafjordur:south85:coast85:airport63:via-hrutafjordur": "winterRouteOptionVopnafjordurSouth85Coast85Airport63ViaHrutafjordur",
  "vopnafjordur:south85:coast85:dalvik:east82:direct": "winterRouteOptionVopnafjordurSouth85Coast85DalvikEast82Direct",
  "vopnafjordur:south85:coast85:direct": "winterRouteOptionVopnafjordurSouth85Coast85Direct",
  "vopnafjordur:south85:coast85:halfdan:via-baulan": "winterRouteOptionVopnafjordurSouth85Coast85HalfdanViaBaulan",
  "vopnafjordur:south85:coast85:halfdan:via-hrutafjordur": "winterRouteOptionVopnafjordurSouth85Coast85HalfdanViaHrutafjordur",
  "vopnafjordur:south85:coast85:husavik:holasandur:direct": "winterRouteOptionVopnafjordurSouth85Coast85HusavikHolasandurDirect",
  "vopnafjordur:south85:coast85:husavik:kaldakinn:direct": "winterRouteOptionVopnafjordurSouth85Coast85HusavikKaldakinnDirect",
  "vopnafjordur:south85:coast85:olafsfjordur:east82:direct": "winterRouteOptionVopnafjordurSouth85Coast85OlafsfjordurEast82Direct",
  "vopnafjordur:south85:coast85:siglufjordur:east82:direct": "winterRouteOptionVopnafjordurSouth85Coast85SiglufjordurEast82Direct",
  "vopnafjordur:south85:coast85:via-akureyri": "winterRouteOptionVopnafjordurSouth85Coast85ViaAkureyri",
  "vopnafjordur:south85:coast85:via-baulan": "winterRouteOptionVopnafjordurSouth85Coast85ViaBaulan",
  "vopnafjordur:south85:coast85:via-holtavorduheidi": "winterRouteOptionVopnafjordurSouth85Coast85ViaHoltavorduheidi",
  "vopnafjordur:south85:coast85:via-hrutafjordur": "winterRouteOptionVopnafjordurSouth85Coast85ViaHrutafjordur",
  "vopnafjordur:south85:coast85:via-skogarstrond": "winterRouteOptionVopnafjordurSouth85Coast85ViaSkogarstrond",
  "vopnafjordur:south85:coast85:via-vegamot": "winterRouteOptionVopnafjordurSouth85Coast85ViaVegamot",
  "thorshofn:east85:coast85:airport63:via-baulan": "winterRouteOptionThorshofnEast85Coast85Airport63ViaBaulan",
  "thorshofn:east85:coast85:airport63:via-hrutafjordur": "winterRouteOptionThorshofnEast85Coast85Airport63ViaHrutafjordur",
  "thorshofn:east85:coast85:dalvik:east82:direct": "winterRouteOptionThorshofnEast85Coast85DalvikEast82Direct",
  "thorshofn:east85:coast85:direct": "winterRouteOptionThorshofnEast85Coast85Direct",
  "thorshofn:east85:coast85:halfdan:via-hrutafjordur": "winterRouteOptionThorshofnEast85Coast85HalfdanViaHrutafjordur",
  "thorshofn:east85:coast85:husavik:holasandur:direct": "winterRouteOptionThorshofnEast85Coast85HusavikHolasandurDirect",
  "thorshofn:east85:coast85:olafsfjordur:east82:direct": "winterRouteOptionThorshofnEast85Coast85OlafsfjordurEast82Direct",
  "thorshofn:east85:coast85:siglufjordur:east82:direct": "winterRouteOptionThorshofnEast85Coast85SiglufjordurEast82Direct",
  "thorshofn:east85:coast85:via-akureyri": "winterRouteOptionThorshofnEast85Coast85ViaAkureyri",
  "thorshofn:east85:coast85:via-baulan": "winterRouteOptionThorshofnEast85Coast85ViaBaulan",
  "thorshofn:east85:coast85:via-holtavorduheidi": "winterRouteOptionThorshofnEast85Coast85ViaHoltavorduheidi",
  "thorshofn:east85:coast85:via-hrutafjordur": "winterRouteOptionThorshofnEast85Coast85ViaHrutafjordur",
  "thorshofn:east85:coast85:via-skogarstrond": "winterRouteOptionThorshofnEast85Coast85ViaSkogarstrond",
  "thorshofn:east85:coast85:via-vegamot": "winterRouteOptionThorshofnEast85Coast85ViaVegamot",
  "thorshofn:west85:holasandur:airport63:via-baulan": "winterRouteOptionThorshofnWest85HolasandurAirport63ViaBaulan",
  "thorshofn:west85:holasandur:airport63:via-hrutafjordur": "winterRouteOptionThorshofnWest85HolasandurAirport63ViaHrutafjordur",
  "thorshofn:west85:holasandur:dalvik:east82:direct": "winterRouteOptionThorshofnWest85HolasandurDalvikEast82Direct",
  "thorshofn:west85:holasandur:direct": "winterRouteOptionThorshofnWest85HolasandurDirect",
  "thorshofn:west85:holasandur:halfdan:via-hrutafjordur": "winterRouteOptionThorshofnWest85HolasandurHalfdanViaHrutafjordur",
  "thorshofn:west85:holasandur:olafsfjordur:east82:direct": "winterRouteOptionThorshofnWest85HolasandurOlafsfjordurEast82Direct",
  "thorshofn:west85:holasandur:siglufjordur:east82:direct": "winterRouteOptionThorshofnWest85HolasandurSiglufjordurEast82Direct",
  "thorshofn:west85:holasandur:via-baulan": "winterRouteOptionThorshofnWest85HolasandurViaBaulan",
  "thorshofn:west85:holasandur:via-holtavorduheidi": "winterRouteOptionThorshofnWest85HolasandurViaHoltavorduheidi",
  "thorshofn:west85:holasandur:via-hrutafjordur": "winterRouteOptionThorshofnWest85HolasandurViaHrutafjordur",
  "thorshofn:west85:holasandur:via-skogarstrond": "winterRouteOptionThorshofnWest85HolasandurViaSkogarstrond",
  "thorshofn:west85:holasandur:via-vegamot": "winterRouteOptionThorshofnWest85HolasandurViaVegamot",
  "thorshofn:west85:kaldakinn:airport63:via-baulan": "winterRouteOptionThorshofnWest85KaldakinnAirport63ViaBaulan",
  "thorshofn:west85:kaldakinn:airport63:via-hrutafjordur": "winterRouteOptionThorshofnWest85KaldakinnAirport63ViaHrutafjordur",
  "thorshofn:west85:kaldakinn:dalvik:east82:direct": "winterRouteOptionThorshofnWest85KaldakinnDalvikEast82Direct",
  "thorshofn:west85:kaldakinn:direct": "winterRouteOptionThorshofnWest85KaldakinnDirect",
  "thorshofn:west85:kaldakinn:halfdan:via-baulan": "winterRouteOptionThorshofnWest85KaldakinnHalfdanViaBaulan",
  "thorshofn:west85:kaldakinn:halfdan:via-hrutafjordur": "winterRouteOptionThorshofnWest85KaldakinnHalfdanViaHrutafjordur",
  "thorshofn:west85:kaldakinn:olafsfjordur:east82:direct": "winterRouteOptionThorshofnWest85KaldakinnOlafsfjordurEast82Direct",
  "thorshofn:west85:kaldakinn:siglufjordur:east82:direct": "winterRouteOptionThorshofnWest85KaldakinnSiglufjordurEast82Direct",
  "thorshofn:west85:kaldakinn:via-baulan": "winterRouteOptionThorshofnWest85KaldakinnViaBaulan",
  "thorshofn:west85:kaldakinn:via-holtavorduheidi": "winterRouteOptionThorshofnWest85KaldakinnViaHoltavorduheidi",
  "thorshofn:west85:kaldakinn:via-hrutafjordur": "winterRouteOptionThorshofnWest85KaldakinnViaHrutafjordur",
  "thorshofn:west85:kaldakinn:via-skogarstrond": "winterRouteOptionThorshofnWest85KaldakinnViaSkogarstrond",
  "thorshofn:west85:kaldakinn:via-vegamot": "winterRouteOptionThorshofnWest85KaldakinnViaVegamot",
  "thorshofn:west85:local:north870": "winterRouteOptionThorshofnWest85LocalNorth870",
  "thorshofn:west85:local:south85": "winterRouteOptionThorshofnWest85LocalSouth85",
  "thorshofn:west85:melrakkasletta:holasandur:direct": "winterRouteOptionThorshofnWest85MelrakkaslettaHolasandurDirect",
  "thorshofn:west85:melrakkasletta:kaldakinn:airport63:via-baulan": "winterRouteOptionThorshofnWest85MelrakkaslettaKaldakinnAirport63ViaBaulan",
  "thorshofn:west85:melrakkasletta:kaldakinn:airport63:via-hrutafjordur": "winterRouteOptionThorshofnWest85MelrakkaslettaKaldakinnAirport63ViaHrutafjordur",
  "thorshofn:west85:melrakkasletta:kaldakinn:dalvik:east82:direct": "winterRouteOptionThorshofnWest85MelrakkaslettaKaldakinnDalvikEast82Direct",
  "thorshofn:west85:melrakkasletta:kaldakinn:direct": "winterRouteOptionThorshofnWest85MelrakkaslettaKaldakinnDirect",
  "thorshofn:west85:melrakkasletta:kaldakinn:olafsfjordur:east82:direct": "winterRouteOptionThorshofnWest85MelrakkaslettaKaldakinnOlafsfjordurEast82Direct",
  "thorshofn:west85:melrakkasletta:kaldakinn:siglufjordur:east82:direct": "winterRouteOptionThorshofnWest85MelrakkaslettaKaldakinnSiglufjordurEast82Direct",
  "thorshofn:west85:melrakkasletta:kaldakinn:via-baulan": "winterRouteOptionThorshofnWest85MelrakkaslettaKaldakinnViaBaulan",
  "thorshofn:west85:melrakkasletta:kaldakinn:via-holtavorduheidi": "winterRouteOptionThorshofnWest85MelrakkaslettaKaldakinnViaHoltavorduheidi",
  "thorshofn:west85:melrakkasletta:kaldakinn:via-hrutafjordur": "winterRouteOptionThorshofnWest85MelrakkaslettaKaldakinnViaHrutafjordur",
  "thorshofn:west85:melrakkasletta:kaldakinn:via-skogarstrond": "winterRouteOptionThorshofnWest85MelrakkaslettaKaldakinnViaSkogarstrond",
  "thorshofn:west85:melrakkasletta:kaldakinn:via-vegamot": "winterRouteOptionThorshofnWest85MelrakkaslettaKaldakinnViaVegamot",
  "raufarhofn:north870:coast85:via-akureyri": "winterRouteOptionRaufarhofnNorth870Coast85ViaAkureyri",
  "raufarhofn:north870:holasandur:airport63:via-baulan": "winterRouteOptionRaufarhofnNorth870HolasandurAirport63ViaBaulan",
  "raufarhofn:north870:holasandur:airport63:via-hrutafjordur": "winterRouteOptionRaufarhofnNorth870HolasandurAirport63ViaHrutafjordur",
  "raufarhofn:north870:holasandur:dalvik:east82:direct": "winterRouteOptionRaufarhofnNorth870HolasandurDalvikEast82Direct",
  "raufarhofn:north870:holasandur:direct": "winterRouteOptionRaufarhofnNorth870HolasandurDirect",
  "raufarhofn:north870:holasandur:olafsfjordur:east82:direct": "winterRouteOptionRaufarhofnNorth870HolasandurOlafsfjordurEast82Direct",
  "raufarhofn:north870:holasandur:siglufjordur:east82:direct": "winterRouteOptionRaufarhofnNorth870HolasandurSiglufjordurEast82Direct",
  "raufarhofn:north870:holasandur:via-baulan": "winterRouteOptionRaufarhofnNorth870HolasandurViaBaulan",
  "raufarhofn:north870:holasandur:via-holtavorduheidi": "winterRouteOptionRaufarhofnNorth870HolasandurViaHoltavorduheidi",
  "raufarhofn:north870:holasandur:via-hrutafjordur": "winterRouteOptionRaufarhofnNorth870HolasandurViaHrutafjordur",
  "raufarhofn:north870:holasandur:via-skogarstrond": "winterRouteOptionRaufarhofnNorth870HolasandurViaSkogarstrond",
  "raufarhofn:north870:holasandur:via-vegamot": "winterRouteOptionRaufarhofnNorth870HolasandurViaVegamot",
  "raufarhofn:north870:kaldakinn:airport63:via-baulan": "winterRouteOptionRaufarhofnNorth870KaldakinnAirport63ViaBaulan",
  "raufarhofn:north870:kaldakinn:airport63:via-hrutafjordur": "winterRouteOptionRaufarhofnNorth870KaldakinnAirport63ViaHrutafjordur",
  "raufarhofn:north870:kaldakinn:dalvik:east82:direct": "winterRouteOptionRaufarhofnNorth870KaldakinnDalvikEast82Direct",
  "raufarhofn:north870:kaldakinn:direct": "winterRouteOptionRaufarhofnNorth870KaldakinnDirect",
  "raufarhofn:north870:kaldakinn:halfdan:via-baulan": "winterRouteOptionRaufarhofnNorth870KaldakinnHalfdanViaBaulan",
  "raufarhofn:north870:kaldakinn:halfdan:via-hrutafjordur": "winterRouteOptionRaufarhofnNorth870KaldakinnHalfdanViaHrutafjordur",
  "raufarhofn:north870:kaldakinn:olafsfjordur:east82:direct": "winterRouteOptionRaufarhofnNorth870KaldakinnOlafsfjordurEast82Direct",
  "raufarhofn:north870:kaldakinn:siglufjordur:east82:direct": "winterRouteOptionRaufarhofnNorth870KaldakinnSiglufjordurEast82Direct",
  "raufarhofn:north870:kaldakinn:via-baulan": "winterRouteOptionRaufarhofnNorth870KaldakinnViaBaulan",
  "raufarhofn:north870:kaldakinn:via-holtavorduheidi": "winterRouteOptionRaufarhofnNorth870KaldakinnViaHoltavorduheidi",
  "raufarhofn:north870:kaldakinn:via-hrutafjordur": "winterRouteOptionRaufarhofnNorth870KaldakinnViaHrutafjordur",
  "raufarhofn:north870:kaldakinn:via-skogarstrond": "winterRouteOptionRaufarhofnNorth870KaldakinnViaSkogarstrond",
  "raufarhofn:north870:kaldakinn:via-vegamot": "winterRouteOptionRaufarhofnNorth870KaldakinnViaVegamot",
  "raufarhofn:north870:local": "winterRouteOptionRaufarhofnNorth870Local",
  "raufarhofn:south874:coast85:direct": "winterRouteOptionRaufarhofnSouth874Coast85Direct",
  "raufarhofn:south874:coast85:via-akureyri": "winterRouteOptionRaufarhofnSouth874Coast85ViaAkureyri",
  "raufarhofn:south874:holasandur:airport63:via-baulan": "winterRouteOptionRaufarhofnSouth874HolasandurAirport63ViaBaulan",
  "raufarhofn:south874:holasandur:airport63:via-hrutafjordur": "winterRouteOptionRaufarhofnSouth874HolasandurAirport63ViaHrutafjordur",
  "raufarhofn:south874:holasandur:dalvik:east82:direct": "winterRouteOptionRaufarhofnSouth874HolasandurDalvikEast82Direct",
  "raufarhofn:south874:holasandur:direct": "winterRouteOptionRaufarhofnSouth874HolasandurDirect",
  "raufarhofn:south874:holasandur:halfdan:via-hrutafjordur": "winterRouteOptionRaufarhofnSouth874HolasandurHalfdanViaHrutafjordur",
  "raufarhofn:south874:holasandur:olafsfjordur:east82:direct": "winterRouteOptionRaufarhofnSouth874HolasandurOlafsfjordurEast82Direct",
  "raufarhofn:south874:holasandur:siglufjordur:east82:direct": "winterRouteOptionRaufarhofnSouth874HolasandurSiglufjordurEast82Direct",
  "raufarhofn:south874:holasandur:via-akureyri": "winterRouteOptionRaufarhofnSouth874HolasandurViaAkureyri",
  "raufarhofn:south874:holasandur:via-baulan": "winterRouteOptionRaufarhofnSouth874HolasandurViaBaulan",
  "raufarhofn:south874:holasandur:via-holtavorduheidi": "winterRouteOptionRaufarhofnSouth874HolasandurViaHoltavorduheidi",
  "raufarhofn:south874:holasandur:via-hrutafjordur": "winterRouteOptionRaufarhofnSouth874HolasandurViaHrutafjordur",
  "raufarhofn:south874:holasandur:via-skogarstrond": "winterRouteOptionRaufarhofnSouth874HolasandurViaSkogarstrond",
  "raufarhofn:south874:holasandur:via-vegamot": "winterRouteOptionRaufarhofnSouth874HolasandurViaVegamot",
  "raufarhofn:south874:kaldakinn:airport63:via-baulan": "winterRouteOptionRaufarhofnSouth874KaldakinnAirport63ViaBaulan",
  "raufarhofn:south874:kaldakinn:airport63:via-hrutafjordur": "winterRouteOptionRaufarhofnSouth874KaldakinnAirport63ViaHrutafjordur",
  "raufarhofn:south874:kaldakinn:dalvik:east82:direct": "winterRouteOptionRaufarhofnSouth874KaldakinnDalvikEast82Direct",
  "raufarhofn:south874:kaldakinn:direct": "winterRouteOptionRaufarhofnSouth874KaldakinnDirect",
  "raufarhofn:south874:kaldakinn:halfdan:via-baulan": "winterRouteOptionRaufarhofnSouth874KaldakinnHalfdanViaBaulan",
  "raufarhofn:south874:kaldakinn:halfdan:via-hrutafjordur": "winterRouteOptionRaufarhofnSouth874KaldakinnHalfdanViaHrutafjordur",
  "raufarhofn:south874:kaldakinn:olafsfjordur:east82:direct": "winterRouteOptionRaufarhofnSouth874KaldakinnOlafsfjordurEast82Direct",
  "raufarhofn:south874:kaldakinn:siglufjordur:east82:direct": "winterRouteOptionRaufarhofnSouth874KaldakinnSiglufjordurEast82Direct",
  "raufarhofn:south874:kaldakinn:via-baulan": "winterRouteOptionRaufarhofnSouth874KaldakinnViaBaulan",
  "raufarhofn:south874:kaldakinn:via-holtavorduheidi": "winterRouteOptionRaufarhofnSouth874KaldakinnViaHoltavorduheidi",
  "raufarhofn:south874:kaldakinn:via-hrutafjordur": "winterRouteOptionRaufarhofnSouth874KaldakinnViaHrutafjordur",
  "raufarhofn:south874:kaldakinn:via-skogarstrond": "winterRouteOptionRaufarhofnSouth874KaldakinnViaSkogarstrond",
  "raufarhofn:south874:kaldakinn:via-vegamot": "winterRouteOptionRaufarhofnSouth874KaldakinnViaVegamot",
  "raufarhofn:south874:local": "winterRouteOptionRaufarhofnSouth874Local",
  "kopasker:north870:coast85:via-akureyri": "winterRouteOptionKopaskerNorth870Coast85ViaAkureyri",
  "kopasker:north870:holasandur:direct": "winterRouteOptionKopaskerNorth870HolasandurDirect",
  "kopasker:north870:kaldakinn:airport63:via-baulan": "winterRouteOptionKopaskerNorth870KaldakinnAirport63ViaBaulan",
  "kopasker:north870:kaldakinn:airport63:via-hrutafjordur": "winterRouteOptionKopaskerNorth870KaldakinnAirport63ViaHrutafjordur",
  "kopasker:north870:kaldakinn:dalvik:east82:direct": "winterRouteOptionKopaskerNorth870KaldakinnDalvikEast82Direct",
  "kopasker:north870:kaldakinn:direct": "winterRouteOptionKopaskerNorth870KaldakinnDirect",
  "kopasker:north870:kaldakinn:olafsfjordur:east82:direct": "winterRouteOptionKopaskerNorth870KaldakinnOlafsfjordurEast82Direct",
  "kopasker:north870:kaldakinn:siglufjordur:east82:direct": "winterRouteOptionKopaskerNorth870KaldakinnSiglufjordurEast82Direct",
  "kopasker:north870:kaldakinn:via-baulan": "winterRouteOptionKopaskerNorth870KaldakinnViaBaulan",
  "kopasker:north870:kaldakinn:via-holtavorduheidi": "winterRouteOptionKopaskerNorth870KaldakinnViaHoltavorduheidi",
  "kopasker:north870:kaldakinn:via-hrutafjordur": "winterRouteOptionKopaskerNorth870KaldakinnViaHrutafjordur",
  "kopasker:north870:kaldakinn:via-skogarstrond": "winterRouteOptionKopaskerNorth870KaldakinnViaSkogarstrond",
  "kopasker:north870:kaldakinn:via-vegamot": "winterRouteOptionKopaskerNorth870KaldakinnViaVegamot",
  "kopasker:north870:local": "winterRouteOptionKopaskerNorth870Local",
  "kopasker:south870:coast85:via-akureyri": "winterRouteOptionKopaskerSouth870Coast85ViaAkureyri",
  "kopasker:south870:holasandur:airport63:via-baulan": "winterRouteOptionKopaskerSouth870HolasandurAirport63ViaBaulan",
  "kopasker:south870:holasandur:airport63:via-hrutafjordur": "winterRouteOptionKopaskerSouth870HolasandurAirport63ViaHrutafjordur",
  "kopasker:south870:holasandur:dalvik:east82:direct": "winterRouteOptionKopaskerSouth870HolasandurDalvikEast82Direct",
  "kopasker:south870:holasandur:direct": "winterRouteOptionKopaskerSouth870HolasandurDirect",
  "kopasker:south870:holasandur:halfdan:via-hrutafjordur": "winterRouteOptionKopaskerSouth870HolasandurHalfdanViaHrutafjordur",
  "kopasker:south870:holasandur:olafsfjordur:east82:direct": "winterRouteOptionKopaskerSouth870HolasandurOlafsfjordurEast82Direct",
  "kopasker:south870:holasandur:siglufjordur:east82:direct": "winterRouteOptionKopaskerSouth870HolasandurSiglufjordurEast82Direct",
  "kopasker:south870:holasandur:via-akureyri": "winterRouteOptionKopaskerSouth870HolasandurViaAkureyri",
  "kopasker:south870:holasandur:via-baulan": "winterRouteOptionKopaskerSouth870HolasandurViaBaulan",
  "kopasker:south870:holasandur:via-holtavorduheidi": "winterRouteOptionKopaskerSouth870HolasandurViaHoltavorduheidi",
  "kopasker:south870:holasandur:via-hrutafjordur": "winterRouteOptionKopaskerSouth870HolasandurViaHrutafjordur",
  "kopasker:south870:holasandur:via-skogarstrond": "winterRouteOptionKopaskerSouth870HolasandurViaSkogarstrond",
  "kopasker:south870:holasandur:via-vegamot": "winterRouteOptionKopaskerSouth870HolasandurViaVegamot",
  "kopasker:south870:kaldakinn:airport63:via-baulan": "winterRouteOptionKopaskerSouth870KaldakinnAirport63ViaBaulan",
  "kopasker:south870:kaldakinn:airport63:via-hrutafjordur": "winterRouteOptionKopaskerSouth870KaldakinnAirport63ViaHrutafjordur",
  "kopasker:south870:kaldakinn:dalvik:east82:direct": "winterRouteOptionKopaskerSouth870KaldakinnDalvikEast82Direct",
  "kopasker:south870:kaldakinn:direct": "winterRouteOptionKopaskerSouth870KaldakinnDirect",
  "kopasker:south870:kaldakinn:halfdan:via-baulan": "winterRouteOptionKopaskerSouth870KaldakinnHalfdanViaBaulan",
  "kopasker:south870:kaldakinn:halfdan:via-hrutafjordur": "winterRouteOptionKopaskerSouth870KaldakinnHalfdanViaHrutafjordur",
  "kopasker:south870:kaldakinn:olafsfjordur:east82:direct": "winterRouteOptionKopaskerSouth870KaldakinnOlafsfjordurEast82Direct",
  "kopasker:south870:kaldakinn:siglufjordur:east82:direct": "winterRouteOptionKopaskerSouth870KaldakinnSiglufjordurEast82Direct",
  "kopasker:south870:kaldakinn:via-akureyri": "winterRouteOptionKopaskerSouth870KaldakinnViaAkureyri",
  "kopasker:south870:kaldakinn:via-baulan": "winterRouteOptionKopaskerSouth870KaldakinnViaBaulan",
  "kopasker:south870:kaldakinn:via-holtavorduheidi": "winterRouteOptionKopaskerSouth870KaldakinnViaHoltavorduheidi",
  "kopasker:south870:kaldakinn:via-hrutafjordur": "winterRouteOptionKopaskerSouth870KaldakinnViaHrutafjordur",
  "kopasker:south870:kaldakinn:via-skogarstrond": "winterRouteOptionKopaskerSouth870KaldakinnViaSkogarstrond",
  "kopasker:south870:kaldakinn:via-vegamot": "winterRouteOptionKopaskerSouth870KaldakinnViaVegamot",
  "kopasker:south870:local": "winterRouteOptionKopaskerSouth870Local"
};
const VIK_OPTION_LABEL_KEYS = {
  "vik:akureyri:airport63:via-baulan:uncut": "winterRouteOptionHvolsvollur1",
  "vik:akureyri:airport63:via-hrutafjordur:n-cut": "winterRouteOptionHvolsvollur2",
  "vik:akureyri:dalvik:east82:via-holtavorduheidi": "winterRouteOptionHvolsvollur3",
  "vik:akureyri:dalvik:west76:via-holtavorduheidi": "winterRouteOptionHvolsvollur4",
  "vik:akureyri:direct": "winterRouteOptionSkaftafell6",
  "vik:akureyri:halfdan:via-baulan:uncut": "winterRouteOptionHvolsvollur5",
  "vik:akureyri:olafsfjordur:east82:via-holtavorduheidi": "winterRouteOptionHvolsvollur6",
  "vik:akureyri:olafsfjordur:west76:via-holtavorduheidi": "winterRouteOptionHvolsvollur7",
  "vik:akureyri:siglufjordur:east82:via-holtavorduheidi": "winterRouteOptionHvolsvollur8",
  "vik:akureyri:siglufjordur:west76:via-holtavorduheidi": "winterRouteOptionHvolsvollur9",
  "vik:akureyri:via-akureyri": "winterRouteOptionHvolsvollur10",
  "vik:akureyri:via-baulan:uncut": "winterRouteOptionHvolsvollur11",
  "vik:akureyri:via-holtavorduheidi": "winterRouteOptionHvolsvollur12",
  "vik:akureyri:via-hrutafjordur:n-cut": "winterRouteOptionHvolsvollur13",
  "vik:akureyri:via-skogarstrond:uncut": "winterRouteOptionHvolsvollur14",
  "vik:akureyri:via-vegamot:uncut": "winterRouteOptionHvolsvollur15",
  "vik:djupivogur:uncut": "winterRouteOptionHvolsvollur16",
  "vik:eskifjordur:uncut": "winterRouteOptionHvolsvollur17",
  "vik:faskrudsfjordur:uncut": "winterRouteOptionHvolsvollur18",
  "vik:fludir:uncut": "winterRouteOptionFludir23",
  "vik:grindavik:uncut": "winterRouteOptionGrindavik27",
  "vik:hafnarfjordur:uncut": "winterRouteOptionKopavogur26",
  "vik:hofn:uncut": "winterRouteOptionHvolsvollur19",
  "vik:husavik:holasandur:direct": "winterRouteOptionSkaftafell24",
  "vik:husavik:holasandur:via-holtavorduheidi": "winterRouteOptionHvolsvollur20",
  "vik:husavik:kaldakinn:via-holtavorduheidi": "winterRouteOptionHvolsvollur21",
  "vik:hveragerdi:uncut": "winterRouteOptionMosfellsbaer25",
  "vik:hvolsvollur:uncut": "winterRouteOptionHveragerdi23",
  "vik:keflavik:uncut": "winterRouteOptionKeflavik27",
  "vik:keflavikurflugvollur-kef:uncut": "winterRouteOptionKefAirport27",
  "vik:kirkjubaejarklaustur:uncut": "winterRouteOptionHvolsvollur22",
  "vik:kopasker:north870:melrakkasletta:coast85:uncut": "winterRouteOptionSkaftafell27",
  "vik:kopasker:north870:melrakkasletta:kaldakinn:n-cut": "winterRouteOptionHvolsvollur23",
  "vik:kopasker:south870:coast85:uncut": "winterRouteOptionSkaftafell28",
  "vik:kopasker:south870:holasandur:n-cut": "winterRouteOptionHvolsvollur24",
  "vik:kopasker:south870:holasandur:uncut": "winterRouteOptionSkaftafell29",
  "vik:kopasker:south870:kaldakinn:n-cut": "winterRouteOptionHvolsvollur25",
  "vik:kopavogur:uncut": "winterRouteOptionKopavogur26",
  "vik:laugarvatn:uncut": "winterRouteOptionLaugarvatn25",
  "vik:mosfellsbaer:uncut": "winterRouteOptionMosfellsbaer26",
  "vik:neskaupstadur:uncut": "winterRouteOptionHvolsvollur26",
  "vik:raufarhofn:north870:melrakkasletta:coast85:uncut": "winterRouteOptionSkaftafell32",
  "vik:raufarhofn:north870:melrakkasletta:holasandur:n-cut": "winterRouteOptionHvolsvollur27",
  "vik:raufarhofn:north870:melrakkasletta:kaldakinn:n-cut": "winterRouteOptionHvolsvollur28",
  "vik:raufarhofn:south874:coast85:uncut": "winterRouteOptionSkaftafell33",
  "vik:raufarhofn:south874:holasandur:n-cut": "winterRouteOptionHvolsvollur29",
  "vik:raufarhofn:south874:holasandur:uncut": "winterRouteOptionSkaftafell34",
  "vik:raufarhofn:south874:kaldakinn:n-cut": "winterRouteOptionHvolsvollur30",
  "vik:reydarfjordur:uncut": "winterRouteOptionHvolsvollur31",
  "vik:skaftafell:uncut": "winterRouteOptionHvolsvollur32",
  "vik:thorlakshofn:uncut": "winterRouteOptionThorlakshofn24",
  "vik:thorshofn:east85:coast85:uncut": "winterRouteOptionHvolsvollur34",
  "vik:thorshofn:west85:kaldakinn:n-cut": "winterRouteOptionHvolsvollur36",
  "vik:vopnafjordur:south85:coast85:uncut": "winterRouteOptionHvolsvollur40"
};
const HAFNARFJORDUR_OPTION_LABEL_KEYS = {
  "hafnarfjordur:kopavogur:direct": "winterRouteOptionHafnarfjordurDirect",
  ...Object.fromEntries(Object.entries(KOPASKER_OPTION_LABEL_KEYS).filter(([id]) => id.startsWith("kopavogur:")).map(([id, key]) => ["hafnarfjordur:" + id.slice("kopavogur:".length), key]))
};
export function winterRouteOptionLabelKey(optionId) {
  if (VIK_OPTION_LABEL_KEYS[optionId]) return VIK_OPTION_LABEL_KEYS[optionId];
  if (HAFNARFJORDUR_OPTION_LABEL_KEYS[optionId]) return HAFNARFJORDUR_OPTION_LABEL_KEYS[optionId];
  if (KOPASKER_OPTION_LABEL_KEYS[optionId]) return KOPASKER_OPTION_LABEL_KEYS[optionId];
  if (REYKJAHLID_OPTION_LABEL_KEYS[optionId]) return REYKJAHLID_OPTION_LABEL_KEYS[optionId];
  if (HUSAVIK_OPTION_LABEL_KEYS[optionId]) return HUSAVIK_OPTION_LABEL_KEYS[optionId];
  if (AKUREYRI_OPTION_LABEL_KEYS[optionId]) return AKUREYRI_OPTION_LABEL_KEYS[optionId];
  if (DALVIK_OPTION_LABEL_KEYS[optionId]) return DALVIK_OPTION_LABEL_KEYS[optionId];
  if (OLAF_OPTION_LABEL_KEYS[optionId]) return OLAF_OPTION_LABEL_KEYS[optionId];
  if (SIGLU_OPTION_LABEL_KEYS[optionId]) return SIGLU_OPTION_LABEL_KEYS[optionId];
  if (optionId === "via-holtavorduheidi") return "winterRouteOptionViaHoltavorduheidi";
  if (optionId === "via-akureyri") return "winterRouteOptionViaAkureyri";
  const bildudalurLabels = {
  "halfdan:direct": "winterRouteOptionBildudalurHalfdanDirect",
  "halfdan:via-baulan": "winterRouteOptionBildudalurHalfdanViaBaulan",
  "halfdan:via-hrutafjordur": "winterRouteOptionBildudalurHalfdanViaHrutafjordur",
  "halfdan:via-skogarstrond": "winterRouteOptionBildudalurHalfdanViaSkogarstrond",
  "halfdan:vegamot-baulan": "winterRouteOptionBildudalurHalfdanVegamotBaulan",
  "halfdan:vegamot-hrutafjordur": "winterRouteOptionBildudalurHalfdanVegamotHrutafjordur",
  "airport63:direct": "winterRouteOptionBildudalurAirport63Direct",
  "airport63:via-baulan": "winterRouteOptionBildudalurAirport63ViaBaulan",
  "airport63:via-hrutafjordur": "winterRouteOptionBildudalurAirport63ViaHrutafjordur",
  "airport63:via-skogarstrond": "winterRouteOptionBildudalurAirport63ViaSkogarstrond",
  "airport63:vegamot-baulan": "winterRouteOptionBildudalurAirport63VegamotBaulan",
  "airport63:vegamot-hrutafjordur": "winterRouteOptionBildudalurAirport63VegamotHrutafjordur"
};
  if (bildudalurLabels[optionId]) return bildudalurLabels[optionId];
  if (optionId === "direct") return "winterRouteOptionDirect";
  if (optionId === "via-vegamot") return "winterRouteOptionViaVegamot";
  if (optionId === "via-skogarstrond") return "winterRouteOptionViaSkogarstrond";
  if (optionId === "vegamot-south") return "winterRouteOptionVegamotSouth";
  if (optionId === "vegamot-north") return "winterRouteOptionVegamotNorth";
  if (optionId === "skogarstrond-south") return "winterRouteOptionSkogarstrondSouth";
  if (optionId === "skogarstrond-north") return "winterRouteOptionSkogarstrondNorth";
  if (optionId === "vegamot-baulan") return "winterRouteOptionVegamotBaulan";
  if (optionId === "vegamot-hrutafjordur") return "winterRouteOptionVegamotHrutafjordur";

  if (optionId === "south") return "winterRouteOptionSouth";
  if (optionId === "north") return "winterRouteOptionNorth";
  if (optionId === "via-baulan") return "winterRouteOptionViaBaulan";
  if (optionId === "via-hrutafjordur") return "winterRouteOptionViaHrutafjordur";
  return "winterRouteOptionGeneric";
}
