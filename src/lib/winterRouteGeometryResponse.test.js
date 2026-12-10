// src/lib/winterRouteGeometryResponse.test.js — Ticket #502
//
// Fixtures below are copied verbatim from a real run of
// docs/ai/tasks/ticket-502/evidence/fixtures-gen.mjs (calls the real,
// unmocked api/winter-route-geometry.js handler) -- never hand-invented.
// See that script and cc-report.md for the exact generation command.
import { describe, it, expect } from "vitest";
import {
  WINTER_ROUTE_OUTCOME,
  classifyWinterRouteGeometryResponse,
  winterRouteGeometryOptions,
  winterRouteHasSelectableOptions,
  winterRouteDisplayVia,
  winterRouteShowsEstimatedConnectorNote,
  winterRouteAccessPointShortFlag,
  winterRouteOptionLabelKey,
} from "./winterRouteGeometryResponse";
import { isBridgePair, isMixedRingWestfjordsPair } from "../pages/winterRoutePairClassification";

const BUDARDALUR_PATREKSFJORDUR = {
  schemaVersion: 1, tier: 0, status: "geometry_only", from: "budardalur", to: "patreksfjordur",
  via: ["Gilsfjörður", "Þorskafjörður", "Klettsháls", "Brjánslækur", "Kleifaheiði"],
  estimatedConnectorLengthM: 4.398206058358473,
  accessApproach: { budardalur: { ownerCoordinateOffsetM: 160.1476178502974 }, patreksfjordur: { ownerCoordinateOffsetM: 8.775919534139193 } },
};

const BUDARDALUR_TALKNAFJORDUR = {
  schemaVersion: 1, tier: 0, status: "geometry_only", from: "budardalur", to: "talknafjordur",
  via: ["Gilsfjörður", "Þorskafjörður", "Klettsháls", "Brjánslækur", "Kleifaheiði", "Miklidalur"],
  estimatedConnectorLengthM: 0.0050234308413424035,
  accessApproach: {
    budardalur: { ownerCoordinateOffsetM: 160.1476178502974 },
    talknafjordur: { ownerCoordinateOffsetM: 995.4294251543986, routeEndsShortOfOwnerCoordinate: true },
  },
};

const RVK_SELFOSS_WITH_OPTIONS = {
  schemaVersion: 1, tier: 2, status: "geometry_only", from: "reykjavik-raudavatn", to: "selfoss",
  selectedOption: "south",
  options: [
    { id: "south", label: "Short route via Hellisheiði", lengthM: 44984.77037809235, via: [], routeId: "x" },
    { id: "north", label: "Long route via the Route 1 ring (Vesturland/Norðurland/Austurland)", lengthM: 1236038.3222104264, via: ["Borgarnes", "Akureyri", "Egilsstaðir", "Vík"], routeId: "y" },
  ],
  estimatedConnectorLengthM: 0,
};

const HELLA_SELFOSS_NO_OPTIONS = {
  schemaVersion: 1, tier: 2, status: "geometry_only", from: "hella", to: "selfoss",
};

const RING_SAME_PLACE = { schemaVersion: 1, tier: 2, status: "same_place", from: "selfoss", to: "selfoss" };

const TALKNAFJORDUR_SAME_PLACE = {
  schemaVersion: 1, tier: 0, status: "same_place", from: "talknafjordur", to: "talknafjordur",
  via: [], estimatedConnectorLengthM: 0,
  accessApproach: { talknafjordur: { ownerCoordinateOffsetM: 995.4294251543986, routeEndsShortOfOwnerCoordinate: true } },
};

// Ticket #493 bridge-implementation/network-connection -- neither
// reykjavik-raudavatn<->budardalur (the bridge pair) nor selfoss<->
// budardalur (now a real mixed ring<->Westfjords pair) is unsupported
// any more, so this generic "any unsupported reason" fixture uses a
// place with no geometry mapping at all instead (vik<->vik, same-place unsupported; Vík itself is mapped since #493 vik-network).
const UNSUPPORTED = { schemaVersion: 1, tier: 2, status: "unsupported", from: "vik", to: "vik", reason: "endpoint_mapping_unavailable" };

describe("classifyWinterRouteGeometryResponse (P4c/P4d)", () => {
  it("200 geometry_only with matching from/to -> GEOMETRY_ONLY", () => {
    const result = classifyWinterRouteGeometryResponse({ httpStatus: 200, payload: BUDARDALUR_PATREKSFJORDUR, applied: { from: "budardalur", to: "patreksfjordur", option: null } });
    expect(result.outcome).toBe(WINTER_ROUTE_OUTCOME.GEOMETRY_ONLY);
  });

  it("200 same_place -> SAME_PLACE", () => {
    const result = classifyWinterRouteGeometryResponse({ httpStatus: 200, payload: RING_SAME_PLACE, applied: { from: "selfoss", to: "selfoss", option: null } });
    expect(result.outcome).toBe(WINTER_ROUTE_OUTCOME.SAME_PLACE);
  });

  it("200 unsupported (any reason) -> NO_ROUTE, reason never inspected", () => {
    const result = classifyWinterRouteGeometryResponse({ httpStatus: 200, payload: UNSUPPORTED, applied: { from: "vik", to: "vik", option: null } });
    expect(result.outcome).toBe(WINTER_ROUTE_OUTCOME.NO_ROUTE);
  });

  it("400 unknown_place_id (flokalundur<->junction-*, still outside every allowlist) -> NO_ROUTE, not ERROR", () => {
    const result = classifyWinterRouteGeometryResponse({ httpStatus: 400, payload: { error: "unknown_place_id", field: "from" }, applied: { from: "flokalundur", to: "junction-1-60-baulan", option: null } });
    expect(result.outcome).toBe(WINTER_ROUTE_OUTCOME.NO_ROUTE);
  });

  // Ticket #493 bridge-implementation, I1 -- the one bridge pair's own
  // envelope shape (tier:null + 2 components), never confused with a
  // malformed/missing-components response.
  it("bridge pair: tier:null + 2 components -> GEOMETRY_ONLY", () => {
    const payload = { schemaVersion: 1, tier: null, status: "geometry_only", from: "reykjavik-raudavatn", to: "budardalur", components: [{ order: 0 }, { order: 1 }] };
    const result = classifyWinterRouteGeometryResponse({ httpStatus: 200, payload, applied: { from: "reykjavik-raudavatn", to: "budardalur", option: null } });
    expect(result.outcome).toBe(WINTER_ROUTE_OUTCOME.GEOMETRY_ONLY);
  });

  it("bridge pair: unsupported (tier:null, no components at all) -> NO_ROUTE, never ERROR", () => {
    const payload = { schemaVersion: 1, tier: null, status: "unsupported", from: "reykjavik-raudavatn", to: "budardalur", reason: "geometry_unavailable" };
    const result = classifyWinterRouteGeometryResponse({ httpStatus: 200, payload, applied: { from: "reykjavik-raudavatn", to: "budardalur", option: null } });
    expect(result.outcome).toBe(WINTER_ROUTE_OUTCOME.NO_ROUTE);
  });

  // Ticket #493 ring-option-limit, R3(2) -- the new outcome for an
  // explicit option rejected by the 100km rule.
  const OPTION_OUTSIDE_LIMIT_PAYLOAD = {
    schemaVersion: 1, tier: 2, status: "unsupported", from: "reykjavik-raudavatn", to: "selfoss",
    reason: "option_outside_distance_limit", requestedOption: "north", defaultOption: "south",
    options: [{ id: "south", label: "x", lengthM: 1, via: [], routeId: "r" }],
  };
  it("option=north rejected by the 100km rule, well-formed payload -> OPTION_OUTSIDE_LIMIT, never ERROR/NO_ROUTE", () => {
    const result = classifyWinterRouteGeometryResponse({
      httpStatus: 200, payload: OPTION_OUTSIDE_LIMIT_PAYLOAD,
      applied: { from: "reykjavik-raudavatn", to: "selfoss", option: "north" },
    });
    expect(result.outcome).toBe(WINTER_ROUTE_OUTCOME.OPTION_OUTSIDE_LIMIT);
    expect(result.payload).toBe(OPTION_OUTSIDE_LIMIT_PAYLOAD);
  });

  it("option_outside_distance_limit is checked BEFORE the echo guard -- a well-formed rejection (no selectedOption at all) is never ERROR even though applied.option != null and selectedOption doesn't echo it", () => {
    const result = classifyWinterRouteGeometryResponse({
      httpStatus: 200, payload: OPTION_OUTSIDE_LIMIT_PAYLOAD,
      applied: { from: "reykjavik-raudavatn", to: "selfoss", option: "north" },
    });
    expect(result.outcome).not.toBe(WINTER_ROUTE_OUTCOME.ERROR);
  });

  it("malformed option_outside_distance_limit payloads are rejected as ERROR, never accepted on the reason string alone", () => {
    const applied = { from: "reykjavik-raudavatn", to: "selfoss", option: "north" };
    // requestedOption doesn't match applied.option
    expect(classifyWinterRouteGeometryResponse({ httpStatus: 200, payload: { ...OPTION_OUTSIDE_LIMIT_PAYLOAD, requestedOption: "south" }, applied }).outcome).toBe(WINTER_ROUTE_OUTCOME.ERROR);
    // options is missing/not an array
    expect(classifyWinterRouteGeometryResponse({ httpStatus: 200, payload: { ...OPTION_OUTSIDE_LIMIT_PAYLOAD, options: undefined }, applied }).outcome).toBe(WINTER_ROUTE_OUTCOME.ERROR);
    // selectedOption present on the rejected option -- never allowed
    expect(classifyWinterRouteGeometryResponse({ httpStatus: 200, payload: { ...OPTION_OUTSIDE_LIMIT_PAYLOAD, selectedOption: "north" }, applied }).outcome).toBe(WINTER_ROUTE_OUTCOME.ERROR);
    // applied.option is null -- this outcome can only ever apply to an EXPLICIT request
    expect(classifyWinterRouteGeometryResponse({ httpStatus: 200, payload: OPTION_OUTSIDE_LIMIT_PAYLOAD, applied: { from: "reykjavik-raudavatn", to: "selfoss", option: null } }).outcome).toBe(WINTER_ROUTE_OUTCOME.ERROR);
  });

  it("an ordinary unsupported response (not the distance-limit reason) for an option pair is still the generic NO_ROUTE path, unaffected", () => {
    const payload = { schemaVersion: 1, tier: 2, status: "unsupported", from: "reykjavik-raudavatn", to: "selfoss", reason: "no_directed_path", selectedOption: "south", options: [] };
    const result = classifyWinterRouteGeometryResponse({ httpStatus: 200, payload, applied: { from: "reykjavik-raudavatn", to: "selfoss", option: "south" } });
    expect(result.outcome).toBe(WINTER_ROUTE_OUTCOME.NO_ROUTE);
  });

  it("bridge pair: a numeric tier (the OLD, pre-bridge shape) is now rejected as malformed -> ERROR", () => {
    const payload = { schemaVersion: 1, tier: 2, status: "geometry_only", from: "reykjavik-raudavatn", to: "budardalur", components: [{}, {}] };
    const result = classifyWinterRouteGeometryResponse({ httpStatus: 200, payload, applied: { from: "reykjavik-raudavatn", to: "budardalur", option: null } });
    expect(result.outcome).toBe(WINTER_ROUTE_OUTCOME.ERROR);
  });

  it("bridge pair: geometry_only with the wrong component count (not 2) -> ERROR, never silently accepted", () => {
    const payload = { schemaVersion: 1, tier: null, status: "geometry_only", from: "reykjavik-raudavatn", to: "budardalur", components: [{ order: 0 }] };
    const result = classifyWinterRouteGeometryResponse({ httpStatus: 200, payload, applied: { from: "reykjavik-raudavatn", to: "budardalur", option: null } });
    expect(result.outcome).toBe(WINTER_ROUTE_OUTCOME.ERROR);
  });

  it("a non-bridge pair with tier:null (never legitimate) -> ERROR, the relaxation never applies outside the one bridge pair", () => {
    const payload = { schemaVersion: 1, tier: null, status: "geometry_only", from: "selfoss", to: "hella" };
    const result = classifyWinterRouteGeometryResponse({ httpStatus: 200, payload, applied: { from: "selfoss", to: "hella", option: null } });
    expect(result.outcome).toBe(WINTER_ROUTE_OUTCOME.ERROR);
  });

  it("400 invalid_option -> ERROR, never confused with unknown_place_id's NO_ROUTE", () => {
    const result = classifyWinterRouteGeometryResponse({ httpStatus: 400, payload: { error: "invalid_option", field: "option" }, applied: { from: "reykjavik-raudavatn", to: "selfoss", option: "bogus" } });
    expect(result.outcome).toBe(WINTER_ROUTE_OUTCOME.ERROR);
  });

  it("405 -> ERROR", () => {
    const result = classifyWinterRouteGeometryResponse({ httpStatus: 405, payload: { error: "method_not_allowed" }, applied: { from: "selfoss", to: "hella", option: null } });
    expect(result.outcome).toBe(WINTER_ROUTE_OUTCOME.ERROR);
  });

  it("5xx -> ERROR", () => {
    const result = classifyWinterRouteGeometryResponse({ httpStatus: 500, payload: { error: "geometry_dataset_error" }, applied: { from: "selfoss", to: "hella", option: null } });
    expect(result.outcome).toBe(WINTER_ROUTE_OUTCOME.ERROR);
  });

  it("network failure (no httpStatus) -> ERROR", () => {
    expect(classifyWinterRouteGeometryResponse({ httpStatus: null, payload: null, applied: { from: "selfoss", to: "hella", option: null } }).outcome).toBe(WINTER_ROUTE_OUTCOME.ERROR);
  });

  it("non-JSON / unparsable body -> ERROR", () => {
    expect(classifyWinterRouteGeometryResponse({ httpStatus: 200, payload: null, applied: { from: "selfoss", to: "hella", option: null } }).outcome).toBe(WINTER_ROUTE_OUTCOME.ERROR);
  });

  it("a 200 body whose from/to doesn't match what was applied -> ERROR, never shown as the applied pair's own result", () => {
    const wrongPayload = { ...HELLA_SELFOSS_NO_OPTIONS, from: "egilsstadir", to: "seydisfjordur" };
    const result = classifyWinterRouteGeometryResponse({ httpStatus: 200, payload: wrongPayload, applied: { from: "hella", to: "selfoss", option: null } });
    expect(result.outcome).toBe(WINTER_ROUTE_OUTCOME.ERROR);
  });

  it("option sent but response's selectedOption doesn't echo it back (silently-ignored option) -> ERROR, never treated as that option applying", () => {
    const result = classifyWinterRouteGeometryResponse({ httpStatus: 200, payload: HELLA_SELFOSS_NO_OPTIONS, applied: { from: "hella", to: "selfoss", option: "north" } });
    expect(result.outcome).toBe(WINTER_ROUTE_OUTCOME.ERROR);
  });

  it("option sent and response's selectedOption echoes it back -> GEOMETRY_ONLY (not an error)", () => {
    const northPayload = { ...RVK_SELFOSS_WITH_OPTIONS, selectedOption: "north" };
    const result = classifyWinterRouteGeometryResponse({ httpStatus: 200, payload: northPayload, applied: { from: "reykjavik-raudavatn", to: "selfoss", option: "north" } });
    expect(result.outcome).toBe(WINTER_ROUTE_OUTCOME.GEOMETRY_ONLY);
  });

  it("missing schemaVersion/tier on an otherwise-200 body -> ERROR", () => {
    const result = classifyWinterRouteGeometryResponse({ httpStatus: 200, payload: { status: "geometry_only", from: "a", to: "b" }, applied: { from: "a", to: "b", option: null } });
    expect(result.outcome).toBe(WINTER_ROUTE_OUTCOME.ERROR);
  });

  it("an unknown status string -> ERROR", () => {
    const result = classifyWinterRouteGeometryResponse({ httpStatus: 200, payload: { ...HELLA_SELFOSS_NO_OPTIONS, status: "something_new" }, applied: { from: "hella", to: "selfoss", option: null } });
    expect(result.outcome).toBe(WINTER_ROUTE_OUTCOME.ERROR);
  });
});

describe("display helpers (P5/P6)", () => {
  it("winterRouteHasSelectableOptions is true only when options.length > 1", () => {
    expect(winterRouteHasSelectableOptions(RVK_SELFOSS_WITH_OPTIONS)).toBe(true);
    expect(winterRouteHasSelectableOptions(HELLA_SELFOSS_NO_OPTIONS)).toBe(false);
    expect(winterRouteGeometryOptions(HELLA_SELFOSS_NO_OPTIONS)).toEqual([]);
  });

  it("winterRouteDisplayVia reads the selected option's own via when options exist", () => {
    expect(winterRouteDisplayVia(RVK_SELFOSS_WITH_OPTIONS)).toEqual([]);
    const northPayload = { ...RVK_SELFOSS_WITH_OPTIONS, selectedOption: "north" };
    expect(winterRouteDisplayVia(northPayload)).toEqual(["Borgarnes", "Akureyri", "Egilsstaðir", "Vík"]);
  });

  it("winterRouteDisplayVia falls back to the top-level via when there are no options, and tolerates its total absence", () => {
    expect(winterRouteDisplayVia(BUDARDALUR_PATREKSFJORDUR)).toEqual(BUDARDALUR_PATREKSFJORDUR.via);
    expect(winterRouteDisplayVia(HELLA_SELFOSS_NO_OPTIONS)).toEqual([]);
  });

  it("winterRouteShowsEstimatedConnectorNote is true only when estimatedConnectorLengthM > 0, and tolerates the key's absence", () => {
    expect(winterRouteShowsEstimatedConnectorNote(BUDARDALUR_PATREKSFJORDUR)).toBe(true);
    expect(winterRouteShowsEstimatedConnectorNote(BUDARDALUR_TALKNAFJORDUR)).toBe(true);
    expect(winterRouteShowsEstimatedConnectorNote(RVK_SELFOSS_WITH_OPTIONS)).toBe(false);
    expect(winterRouteShowsEstimatedConnectorNote(HELLA_SELFOSS_NO_OPTIONS)).toBe(false);
  });

  it("winterRouteAccessPointShortFlag reads generically by place id, not hardcoded to talknafjordur", () => {
    expect(winterRouteAccessPointShortFlag(BUDARDALUR_TALKNAFJORDUR, "talknafjordur")).toBe(true);
    expect(winterRouteAccessPointShortFlag(BUDARDALUR_TALKNAFJORDUR, "budardalur")).toBe(false);
    expect(winterRouteAccessPointShortFlag(TALKNAFJORDUR_SAME_PLACE, "talknafjordur")).toBe(true);
    expect(winterRouteAccessPointShortFlag(HELLA_SELFOSS_NO_OPTIONS, "hella")).toBe(false);
  });

  it("winterRouteOptionLabelKey maps known ids and falls back to a generic key for anything else", () => {
    expect(winterRouteOptionLabelKey("south")).toBe("winterRouteOptionSouth");
    expect(winterRouteOptionLabelKey("north")).toBe("winterRouteOptionNorth");
    expect(winterRouteOptionLabelKey("via-baulan")).toBe("winterRouteOptionViaBaulan");
    expect(winterRouteOptionLabelKey("via-hrutafjordur")).toBe("winterRouteOptionViaHrutafjordur");
    expect(winterRouteOptionLabelKey("something-else")).toBe("winterRouteOptionGeneric");
  });
});

// P7(c): every one of the 121 ordered pairs of the UI's own 11-id list is
// classified into one of the four UI statuses. This table is pasted
// verbatim from a real run of the real, unmocked api/winter-route-
// geometry.js handler (never hand-typed support-table copying) --
// [from, to, httpStatus, status-or-error].
//
// Ticket #493 network-connection, 2026-12-03 -- re-run against the real
// handler after this round's own 28 ring<->Westfjords pairs (56 of the
// remaining 58 "unsupported"/"unknown_place_id" rows) became
// "geometry_only". Every ring<->ring, Westfjords<->Westfjords, and
// same-place row is unchanged; only the ring<->Westfjords rows differ
// from the prior round's own table.
const CONTRACT_121 = [
  ["reykjavik-raudavatn","reykjavik-raudavatn",200,"same_place"],
  ["reykjavik-raudavatn","selfoss",200,"geometry_only"],
  ["reykjavik-raudavatn","hella",200,"geometry_only"],
  ["reykjavik-raudavatn","egilsstadir",200,"geometry_only"],
  ["reykjavik-raudavatn","seydisfjordur",200,"geometry_only"],
  ["reykjavik-raudavatn","budardalur",200,"geometry_only"],
  ["reykjavik-raudavatn","flokalundur",200,"geometry_only"],
  ["reykjavik-raudavatn","isafjordur",200,"geometry_only"],
  ["reykjavik-raudavatn","holmavik",200,"geometry_only"],
  ["reykjavik-raudavatn","patreksfjordur",200,"geometry_only"],
  ["reykjavik-raudavatn","talknafjordur",200,"geometry_only"],
  ["selfoss","reykjavik-raudavatn",200,"geometry_only"],
  ["selfoss","selfoss",200,"same_place"],
  ["selfoss","hella",200,"geometry_only"],
  ["selfoss","egilsstadir",200,"geometry_only"],
  ["selfoss","seydisfjordur",200,"geometry_only"],
  ["selfoss","budardalur",200,"geometry_only"],
  ["selfoss","flokalundur",200,"geometry_only"],
  ["selfoss","isafjordur",200,"geometry_only"],
  ["selfoss","holmavik",200,"geometry_only"],
  ["selfoss","patreksfjordur",200,"geometry_only"],
  ["selfoss","talknafjordur",200,"geometry_only"],
  ["hella","reykjavik-raudavatn",200,"geometry_only"],
  ["hella","selfoss",200,"geometry_only"],
  ["hella","hella",200,"same_place"],
  ["hella","egilsstadir",200,"geometry_only"],
  ["hella","seydisfjordur",200,"geometry_only"],
  ["hella","budardalur",200,"geometry_only"],
  ["hella","flokalundur",200,"geometry_only"],
  ["hella","isafjordur",200,"geometry_only"],
  ["hella","holmavik",200,"geometry_only"],
  ["hella","patreksfjordur",200,"geometry_only"],
  ["hella","talknafjordur",200,"geometry_only"],
  ["egilsstadir","reykjavik-raudavatn",200,"geometry_only"],
  ["egilsstadir","selfoss",200,"geometry_only"],
  ["egilsstadir","hella",200,"geometry_only"],
  ["egilsstadir","egilsstadir",200,"same_place"],
  ["egilsstadir","seydisfjordur",200,"geometry_only"],
  ["egilsstadir","budardalur",200,"geometry_only"],
  ["egilsstadir","flokalundur",200,"geometry_only"],
  ["egilsstadir","isafjordur",200,"geometry_only"],
  ["egilsstadir","holmavik",200,"geometry_only"],
  ["egilsstadir","patreksfjordur",200,"geometry_only"],
  ["egilsstadir","talknafjordur",200,"geometry_only"],
  ["seydisfjordur","reykjavik-raudavatn",200,"geometry_only"],
  ["seydisfjordur","selfoss",200,"geometry_only"],
  ["seydisfjordur","hella",200,"geometry_only"],
  ["seydisfjordur","egilsstadir",200,"geometry_only"],
  ["seydisfjordur","seydisfjordur",200,"same_place"],
  ["seydisfjordur","budardalur",200,"geometry_only"],
  ["seydisfjordur","flokalundur",200,"geometry_only"],
  ["seydisfjordur","isafjordur",200,"geometry_only"],
  ["seydisfjordur","holmavik",200,"geometry_only"],
  ["seydisfjordur","patreksfjordur",200,"geometry_only"],
  ["seydisfjordur","talknafjordur",200,"geometry_only"],
  ["budardalur","reykjavik-raudavatn",200,"geometry_only"],
  ["budardalur","selfoss",200,"geometry_only"],
  ["budardalur","hella",200,"geometry_only"],
  ["budardalur","egilsstadir",200,"geometry_only"],
  ["budardalur","seydisfjordur",200,"geometry_only"],
  ["budardalur","budardalur",200,"same_place"],
  ["budardalur","flokalundur",200,"geometry_only"],
  ["budardalur","isafjordur",200,"geometry_only"],
  ["budardalur","holmavik",200,"geometry_only"],
  ["budardalur","patreksfjordur",200,"geometry_only"],
  ["budardalur","talknafjordur",200,"geometry_only"],
  ["flokalundur","reykjavik-raudavatn",200,"geometry_only"],
  ["flokalundur","selfoss",200,"geometry_only"],
  ["flokalundur","hella",200,"geometry_only"],
  ["flokalundur","egilsstadir",200,"geometry_only"],
  ["flokalundur","seydisfjordur",200,"geometry_only"],
  ["flokalundur","budardalur",200,"geometry_only"],
  ["flokalundur","flokalundur",200,"same_place"],
  ["flokalundur","isafjordur",200,"geometry_only"],
  ["flokalundur","holmavik",200,"geometry_only"],
  ["flokalundur","patreksfjordur",200,"geometry_only"],
  ["flokalundur","talknafjordur",200,"geometry_only"],
  ["isafjordur","reykjavik-raudavatn",200,"geometry_only"],
  ["isafjordur","selfoss",200,"geometry_only"],
  ["isafjordur","hella",200,"geometry_only"],
  ["isafjordur","egilsstadir",200,"geometry_only"],
  ["isafjordur","seydisfjordur",200,"geometry_only"],
  ["isafjordur","budardalur",200,"geometry_only"],
  ["isafjordur","flokalundur",200,"geometry_only"],
  ["isafjordur","isafjordur",200,"same_place"],
  ["isafjordur","holmavik",200,"geometry_only"],
  ["isafjordur","patreksfjordur",200,"geometry_only"],
  ["isafjordur","talknafjordur",200,"geometry_only"],
  ["holmavik","reykjavik-raudavatn",200,"geometry_only"],
  ["holmavik","selfoss",200,"geometry_only"],
  ["holmavik","hella",200,"geometry_only"],
  ["holmavik","egilsstadir",200,"geometry_only"],
  ["holmavik","seydisfjordur",200,"geometry_only"],
  ["holmavik","budardalur",200,"geometry_only"],
  ["holmavik","flokalundur",200,"geometry_only"],
  ["holmavik","isafjordur",200,"geometry_only"],
  ["holmavik","holmavik",200,"same_place"],
  ["holmavik","patreksfjordur",200,"geometry_only"],
  ["holmavik","talknafjordur",200,"geometry_only"],
  ["patreksfjordur","reykjavik-raudavatn",200,"geometry_only"],
  ["patreksfjordur","selfoss",200,"geometry_only"],
  ["patreksfjordur","hella",200,"geometry_only"],
  ["patreksfjordur","egilsstadir",200,"geometry_only"],
  ["patreksfjordur","seydisfjordur",200,"geometry_only"],
  ["patreksfjordur","budardalur",200,"geometry_only"],
  ["patreksfjordur","flokalundur",200,"geometry_only"],
  ["patreksfjordur","isafjordur",200,"geometry_only"],
  ["patreksfjordur","holmavik",200,"geometry_only"],
  ["patreksfjordur","patreksfjordur",200,"same_place"],
  ["patreksfjordur","talknafjordur",200,"geometry_only"],
  ["talknafjordur","reykjavik-raudavatn",200,"geometry_only"],
  ["talknafjordur","selfoss",200,"geometry_only"],
  ["talknafjordur","hella",200,"geometry_only"],
  ["talknafjordur","egilsstadir",200,"geometry_only"],
  ["talknafjordur","seydisfjordur",200,"geometry_only"],
  ["talknafjordur","budardalur",200,"geometry_only"],
  ["talknafjordur","flokalundur",200,"geometry_only"],
  ["talknafjordur","isafjordur",200,"geometry_only"],
  ["talknafjordur","holmavik",200,"geometry_only"],
  ["talknafjordur","patreksfjordur",200,"geometry_only"],
  ["talknafjordur","talknafjordur",200,"same_place"],
];

// Ticket #493 bridge-implementation/network-connection -- both the one
// bridge pair AND the 28 mixed ring<->Westfjords pairs' real envelope
// shape differs (tier:null + components[], never a numeric tier), so
// this generic fixture builder special-cases them rather than assuming
// every pair shares one shape.
function fixturePayloadFor(from, to, httpStatus, marker) {
  if (httpStatus === 400) return { error: marker, field: "from" };
  if (isBridgePair(from, to) || isMixedRingWestfjordsPair(from, to)) {
    return { schemaVersion: 1, tier: null, status: marker, from, to, ...(marker === "geometry_only" ? { components: [{}, {}] } : {}) };
  }
  return { schemaVersion: 1, tier: 0, status: marker, from, to };
}

describe("P7(c) — all 121 ordered pairs classify to exactly one of the four UI statuses", () => {
  it("counts match the approved contract exactly: 110 geometry_only, 11 same_place (ticket #493 network-connection: every one of the 121 ordered pairs among these 11 places is now connected)", () => {
    expect(CONTRACT_121).toHaveLength(121);
    const counts = { geometry_only: 0, same_place: 0, unsupported: 0, unknown_place_id: 0 };
    for (const [, , , marker] of CONTRACT_121) counts[marker] += 1;
    expect(counts).toEqual({ geometry_only: 110, same_place: 11, unsupported: 0, unknown_place_id: 0 });
  });

  it("every pair classifies to exactly one of GEOMETRY_ONLY/SAME_PLACE/NO_ROUTE, never ERROR, for a well-formed response", () => {
    for (const [from, to, httpStatus, marker] of CONTRACT_121) {
      const payload = fixturePayloadFor(from, to, httpStatus, marker);
      const result = classifyWinterRouteGeometryResponse({ httpStatus, payload, applied: { from, to, option: null } });
      if (marker === "geometry_only") expect(result.outcome).toBe(WINTER_ROUTE_OUTCOME.GEOMETRY_ONLY);
      else if (marker === "same_place") expect(result.outcome).toBe(WINTER_ROUTE_OUTCOME.SAME_PLACE);
      else expect(result.outcome).toBe(WINTER_ROUTE_OUTCOME.NO_ROUTE); // unsupported or unknown_place_id
      expect(result.outcome).not.toBe(WINTER_ROUTE_OUTCOME.ERROR);
    }
  });
});
