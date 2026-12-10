// src/pages/winterRoutePairClassification.js
//
// Ticket #503 — frontend-only pair classification, duplicated from the
// backend's own resolver pair-allowlists (src/ must not import api/ code
// directly, the bundler boundary already used for winterRoutePlaces.js/
// winterRouteRoutes.js). Pulled out of WinterRoute.jsx into its own module
// (rather than exported alongside the page component) so the repo-checked
// front/back parity test (ticket #503 ring-completion, P7) can import it
// without tripping the "a component file may only export components"
// fast-refresh lint rule.
export const BUDARDALUR_HOLMAVIK_PLACE_IDS = new Set(["budardalur", "holmavik"]);
export function isBudardalurHolmavikPair(from, to) {
  return from !== to && BUDARDALUR_HOLMAVIK_PLACE_IDS.has(from) && BUDARDALUR_HOLMAVIK_PLACE_IDS.has(to);
}

// Ticket #503 westfjords-batch (api/_lib/winterRoute/westfjordsBatchRoute.js).
const WESTFJORDS_BATCH_PAIRS = [
  ["budardalur", "flokalundur"], ["budardalur", "patreksfjordur"], ["budardalur", "talknafjordur"],
  ["flokalundur", "patreksfjordur"], ["flokalundur", "talknafjordur"], ["patreksfjordur", "talknafjordur"],
];
const WESTFJORDS_BATCH_PAIR_KEYS = new Set(WESTFJORDS_BATCH_PAIRS.flatMap(([a, b]) => [`${a}|${b}`, `${b}|${a}`]));
export function isWestfjordsBatchPair(from, to) {
  return from !== to && WESTFJORDS_BATCH_PAIR_KEYS.has(`${from}|${to}`);
}

// Ticket #503 westfjords-completion (api/_lib/winterRoute/westfjordsCompletionRoute.js).
const WESTFJORDS_COMPLETION_PAIRS = [
  ["budardalur", "isafjordur"], ["flokalundur", "isafjordur"], ["isafjordur", "holmavik"],
  ["isafjordur", "patreksfjordur"], ["isafjordur", "talknafjordur"], ["flokalundur", "holmavik"],
  ["holmavik", "patreksfjordur"], ["holmavik", "talknafjordur"],
];
const WESTFJORDS_COMPLETION_PAIR_KEYS = new Set(WESTFJORDS_COMPLETION_PAIRS.flatMap(([a, b]) => [`${a}|${b}`, `${b}|${a}`]));
export function isWestfjordsCompletionPair(from, to) {
  return from !== to && WESTFJORDS_COMPLETION_PAIR_KEYS.has(`${from}|${to}`);
}

export function isWinterRouteDataPair(from, to) {
  return isBudardalurHolmavikPair(from, to) || isWestfjordsBatchPair(from, to) || isWestfjordsCompletionPair(from, to);
}

// Ticket #503 ring-options (api/_lib/winterRoute/ringOptionsRoute.js),
// broadened by Ticket #493 ring-option-limit v3 (S4) from the original
// two pairs to all 18 directions that have a measured second ring
// direction (even where the <=100km rule always excludes it in current
// data). These ALSO require a valid `option` (south|north) taken from
// the geometry response's own `selectedOption` -- never hardcoded,
// never re-derived client-side (P8a).
const RING_OPTION_PAIR_KEYS = new Set([
  "reykjavik-raudavatn|selfoss", "selfoss|reykjavik-raudavatn",
  "reykjavik-raudavatn|hella", "hella|reykjavik-raudavatn",
  "reykjavik-raudavatn|egilsstadir", "egilsstadir|reykjavik-raudavatn",
  "reykjavik-raudavatn|seydisfjordur", "seydisfjordur|reykjavik-raudavatn",
  "selfoss|egilsstadir", "egilsstadir|selfoss",
  "selfoss|seydisfjordur", "seydisfjordur|selfoss",
  "hella|egilsstadir", "egilsstadir|hella",
  "hella|seydisfjordur", "seydisfjordur|hella",
  "selfoss|hella", "hella|selfoss",
]);
export function isRingOptionPair(from, to) {
  return from !== to && RING_OPTION_PAIR_KEYS.has(`${from}|${to}`);
}

// Ticket #503 ring-completion (api/_lib/winterRoute/ringCompletionRoute.js).
// Ticket #493 ring-option-limit v3 (S4) moved 14 of these 16 directions
// to "option" identity above (a real second ring direction exists for
// them too). Only Egilsstaðir<->Seyðisfjörður remains here: a dead-end
// spur with no second ring direction at all.
const RING_COMPLETION_PAIR_KEYS = new Set([
  "egilsstadir|seydisfjordur", "seydisfjordur|egilsstadir",
]);
export function isRingCompletionPair(from, to) {
  return from !== to && RING_COMPLETION_PAIR_KEYS.has(`${from}|${to}`);
}

// Ticket #493 bridge-implementation (api/_lib/winterRoute/bridgeRoute.js)
// -- the one new cross-tier pair, exactly reykjavik-raudavatn<->budardalur.
// A SEPARATE, 4th pair set from every one above: `budardalur` is never
// added to any of them, so every OTHER pair involving it (and every
// other not-yet-approved mixed ring<->Westfjords pair) keeps exactly its
// current classification/response, unchanged by this round.
const BRIDGE_PAIR_KEYS = new Set(["reykjavik-raudavatn|budardalur", "budardalur|reykjavik-raudavatn"]);
export function isBridgePair(from, to) {
  return BRIDGE_PAIR_KEYS.has(`${from}|${to}`);
}

// Ticket #493 network-connection (api/_lib/winterRoute/mixedRingWestfjordsRoute.js)
// -- the ring<->Westfjords pairs (30 unordered pairs minus the one
// reserved bridge pair above). A SEPARATE, 5th pair set: `option` is
// required (via-baulan|via-hrutafjordur), never south/north, never
// hardcoded/re-derived client-side (same P8a discipline as the ring
// option pairs below). Ticket #493 borgarnes-network added Borgarnes as a
// 6th member (backend RING_PLACE_IDS parity) -- the 6 new Borgarnes<->
// Westfjords directions use this exact same identity shape, never a new
// one.
export const MIXED_RING_PLACE_IDS = new Set(["reykjavik-raudavatn", "selfoss", "hella", "egilsstadir", "seydisfjordur", "borgarnes"]);
export const MIXED_WESTFJORDS_PLACE_IDS = new Set(["budardalur", "flokalundur", "isafjordur", "holmavik", "patreksfjordur", "talknafjordur"]);
export function isMixedRingWestfjordsPair(from, to) {
  if (isBridgePair(from, to)) return false;
  return (MIXED_RING_PLACE_IDS.has(from) && MIXED_WESTFJORDS_PLACE_IDS.has(to)) || (MIXED_RING_PLACE_IDS.has(to) && MIXED_WESTFJORDS_PLACE_IDS.has(from));
}
export function isValidMixedOption(option) {
  return option === "via-baulan" || option === "via-hrutafjordur";
}

// Ticket #493 borgarnes-network -- the 10 Borgarnes<->ring-place
// directions (api/_lib/winterRoute/borgarnesRingRoute.js). Same
// `selectedOption`(south|north)+`policyVersion`+`datasetVersion` identity
// shape as the plain ring-option pairs below (`option` kind), but a
// SEPARATE pair set -- Borgarnes is deliberately never added to
// `RING_OPTION_PAIR_KEYS` (that frozen 18-direction table stays
// untouched).
const BORGARNES_RING_PLACE_IDS = new Set(["reykjavik-raudavatn", "selfoss", "hella", "egilsstadir", "seydisfjordur"]);
export function isBorgarnesRingPair(from, to) {
  return (from === "borgarnes" && BORGARNES_RING_PLACE_IDS.has(to)) || (to === "borgarnes" && BORGARNES_RING_PLACE_IDS.has(from));
}
export function isValidBorgarnesRingOption(option) {
  return option === "south" || option === "north";
}

// Ticket #493 akranes-network -- the 24 Akranes<->(ring+Borgarnes+
// Westfjords) directions (api/_lib/winterRoute/akranesNetworkRoute.js).
// A BRAND NEW identity kind ("akranes", P4) -- not "option"/"mixed" --
// since the response shape adds `akranesRegionVersion` on top of
// whichever of the two existing shapes (ring selectedOption/
// policyVersion, or mixed regionVersion/junctionVersion) the destination
// kind otherwise matches. `akranesPairKind` mirrors the backend's own
// function name/shape exactly.
const AKRANES_RING_PLACE_IDS = new Set(["reykjavik-raudavatn", "selfoss", "hella", "egilsstadir", "seydisfjordur", "borgarnes"]);
export function isAkranesNetworkPair(from, to) {
  const other = from === "akranes" ? to : to === "akranes" ? from : null;
  if (other == null) return false;
  return AKRANES_RING_PLACE_IDS.has(other) || MIXED_WESTFJORDS_PLACE_IDS.has(other);
}
export function akranesPairKind(from, to) {
  const other = from === "akranes" ? to : from;
  if (AKRANES_RING_PLACE_IDS.has(other)) return "ring";
  if (MIXED_WESTFJORDS_PLACE_IDS.has(other)) return "mixed";
  return null;
}
export function isValidAkranesOption(from, to, option) {
  const kind = akranesPairKind(from, to);
  if (kind === "ring") return option === "south" || option === "north";
  if (kind === "mixed") return option === "via-baulan" || option === "via-hrutafjordur";
  return false;
}

// P3 -- which of the mutually-exclusive response identity shapes a pair
// is allowed to carry: Westfjords `regionVersion`; the ring-option pairs
// (now including Borgarnes<->ring-place) `selectedOption`+`policyVersion`
// (+`datasetVersion`); the eight generic ring-completion pairs
// `datasetVersion` only; the one bridge pair `regionVersion`+
// `datasetVersion`+`bridgeVersion` together (I1/I3 -- checked FIRST,
// never folded into `isWinterRouteDataPair`, which does not and must not
// recognize this pair); the mixed ring<->Westfjords pairs (now including
// Borgarnes<->Westfjords) `datasetVersion`+`regionVersion`+
// `policyVersion`+`selectedOption`+`junctionVersion` together (checked
// right after the bridge pair, for the same reason -- a separate,
// cross-tier shape, never folded into `isWinterRouteDataPair`). Used so
// the UI can reject a malformed/blended response, not just a missing one.
export function identityKindFor(from, to) {
  if (isVikPair(from,to)) return "vik";
  if (isGrindavikPair(from,to)) return "grindavik";
  if (isKefPair(from,to)) return "kef";
  if (isKeflavikPair(from,to)) return "keflavik";
  if (isHafnarfjordurPair(from,to)) return "hafnarfjordur";
  if (isKopavogurPair(from,to)) return "kopavogur";
  if (isMosfellsbaerPair(from,to)) return "mosfellsbaer";
  if (isLaugarvatnPair(from,to)) return "laugarvatn";
  if (isFludirPair(from,to)) return "fludir";
  if (isThorlakshofnPair(from,to)) return "thorlakshofn";
  if (isHveragerdiPair(from,to)) return "hveragerdi";
  if (isHvolsvollurPair(from,to)) return "hvolsvollur";
  if (isSkaftafellPair(from,to)) return "skaftafell";
  if (isKirkjubaejarklausturPair(from,to)) return "kirkjubaejarklaustur";
  if (isHofnPair(from,to)) return "hofn";
  if (isDjupivogurPair(from,to)) return "djupivogur";
  if (isFaskrudsfjordurPair(from,to)) return "faskrudsfjordur";
  if (isReydarfjordurPair(from,to)) return "reydarfjordur";
  if (isEskifjordurPair(from,to)) return "eskifjordur";
  if (isNeskaupstadurPair(from,to)) return "neskaupstadur";
  if (isVopnafjordurPair(from,to)) return "vopnafjordur";
  if (isThorshofnPair(from,to)) return "thorshofn";
  if (isRaufarhofnPair(from,to)) return "raufarhofn";
  if (isKopaskerPair(from,to)) return "kopasker";
  if (isReykjahlidPair(from,to)) return "reykjahlid";
  if (isHusavikPair(from,to)) return "husavik";
  if (isAkureyriPair(from,to)) return "akureyri";
  if (isDalvikPair(from,to)) return "dalvik";
  if (isOlafsfjordurPair(from,to)) return "olafsfjordur";
  if (isSiglufjordurPair(from,to)) return "siglufjordur";
  if (isVarmahlidPair(from,to)) return "varmahlid";
  if (isSaudarkrokurPair(from,to)) return "saudarkrokur";
  if (isSkagastrondPair(from,to)) return "skagastrond";
  if (isBlonduosPair(from,to)) return "blonduos";
  if (isHvammstangiPair(from,to)) return "hvammstangi";
  if (isDrangsnesPair(from,to)) return "drangsnes";
  if (isReykholarPair(from,to)) return "reykholar";
  if (isBildudalurPair(from,to)) return "bildudalur";
  if (isThingeyriPair(from,to)) return "thingeyri";
  if (isBolungarvikPair(from,to)) return "bolungarvik";
  if (isSudavikPair(from,to)) return "sudavik";
  if (isSnaefellsnesPair(from,to)) return "snaefellsnes";
  if (isBridgePair(from, to)) return "bridge";
  if (isAkranesNetworkPair(from, to)) return "akranes";
  if (isMixedRingWestfjordsPair(from, to)) return "mixed";
  if (isWinterRouteDataPair(from, to)) return "region";
  if (isRingOptionPair(from, to)) return "option";
  if (isBorgarnesRingPair(from, to)) return "option";
  if (isRingCompletionPair(from, to)) return "generic";
  return null;
}

const SNAEFELLSNES_IDS = new Set(["stykkisholmur", "grundarfjordur", "olafsvik"]);
const SNAEFELLSNES_NETWORK_IDS = new Set([...SNAEFELLSNES_IDS, "reykjavik-raudavatn", "selfoss", "hella", "egilsstadir", "seydisfjordur", "borgarnes", "akranes", "budardalur", "flokalundur", "isafjordur", "holmavik", "patreksfjordur", "talknafjordur"]);
export function isSnaefellsnesPair(from,to) {
  return from !== to && SNAEFELLSNES_NETWORK_IDS.has(from) && SNAEFELLSNES_NETWORK_IDS.has(to) && (SNAEFELLSNES_IDS.has(from) || SNAEFELLSNES_IDS.has(to));
}
export function isValidSnaefellsnesOption(option) {
  return ["direct", "via-vegamot", "via-skogarstrond", "vegamot-south", "vegamot-north", "skogarstrond-south", "skogarstrond-north", "vegamot-baulan", "vegamot-hrutafjordur"].includes(option);
}

// #493: retained Súðavík endpoint, without widening prior pair families.
export function isSudavikPair(from,to) {
  const other=from==="sudavik"?to:to==="sudavik"?from:null;
  return SNAEFELLSNES_NETWORK_IDS.has(other);
}
export function isValidSudavikOption(option) {
  return option === "via-baulan" || option === "via-hrutafjordur" || isValidSnaefellsnesOption(option);
}

// #493: isolated Bolungarvík family, including the newer Súðavík endpoint.
export function isBolungarvikPair(from,to) {
  const other=from==="bolungarvik"?to:to==="bolungarvik"?from:null;
  return other === "sudavik" || SNAEFELLSNES_NETWORK_IDS.has(other);
}
export const isValidBolungarvikOption = isValidSudavikOption;

// #493: new Þingeyri family includes both newer Westfjords endpoints.
export function isThingeyriPair(from,to) {
  const other=from==="thingeyri"?to:to==="thingeyri"?from:null;
  return other === "bolungarvik" || other === "sudavik" || SNAEFELLSNES_NETWORK_IDS.has(other);
}
export const isValidThingeyriOption = isValidBolungarvikOption;

// #493: both retained Bíldudalur approaches, isolated from prior families.
export function isBildudalurPair(from,to) {
 const other=from==="bildudalur"?to:to==="bildudalur"?from:null;
 return other==="thingeyri" || other==="bolungarvik" || other==="sudavik" || SNAEFELLSNES_NETWORK_IDS.has(other);
}
export function isValidBildudalurOption(option) {
 return ["halfdan","airport63"].some(a=>["direct","via-baulan","via-hrutafjordur","via-skogarstrond","vegamot-baulan","vegamot-hrutafjordur"].some(b=>option===`${a}:${b}`));
}

// #493: isolated Reykhólar family includes all four newer Westfjords endpoints.
export function isReykholarPair(from,to) {
 const other=from==="reykholar"?to:to==="reykholar"?from:null;
 return ["sudavik","bolungarvik","thingeyri","bildudalur"].includes(other) || SNAEFELLSNES_NETWORK_IDS.has(other);
}
export function isValidReykholarOption(option) {
 return option==="halfdan:direct" || option==="airport63:direct" || isValidThingeyriOption(option);
}

// #493: Drangsnes extends the network without changing prior pair families.
export function isDrangsnesPair(from,to) {
 const other=from==="drangsnes"?to:to==="drangsnes"?from:null;
 return ["sudavik","bolungarvik","thingeyri","bildudalur","reykholar"].includes(other) || SNAEFELLSNES_NETWORK_IDS.has(other);
}
export const isValidDrangsnesOption = isValidReykholarOption;

// #493: a Road 72 approach onto the Ring Road, isolated from prior families.
export function isHvammstangiPair(from,to) {
 const other=from==="hvammstangi"?to:to==="hvammstangi"?from:null;
 return ["sudavik","bolungarvik","thingeyri","bildudalur","reykholar","drangsnes"].includes(other) || SNAEFELLSNES_NETWORK_IDS.has(other);
}
export function isValidHvammstangiOption(option) {
 return ["via-holtavorduheidi","via-akureyri","via-vegamot","via-skogarstrond","via-baulan","via-hrutafjordur","halfdan:via-baulan","halfdan:via-hrutafjordur","airport63:via-baulan","airport63:via-hrutafjordur"].includes(option);
}

// #493: Blönduós is an existing ring vertex, separate from the Road 72 family.
export function isBlonduosPair(from,to) {
 const other=from==="blonduos"?to:to==="blonduos"?from:null;
 return ["hvammstangi","sudavik","bolungarvik","thingeyri","bildudalur","reykholar","drangsnes"].includes(other) || SNAEFELLSNES_NETWORK_IDS.has(other);
}
export function isValidBlonduosOption(option) {
 return option==="direct" || isValidHvammstangiOption(option);
}

// #493: retained western 74/73 approach, without widening older families.
export function isSkagastrondPair(from,to) {
 const other=from==="skagastrond"?to:to==="skagastrond"?from:null;
 return ["blonduos","hvammstangi","sudavik","bolungarvik","thingeyri","bildudalur","reykholar","drangsnes"].includes(other) || SNAEFELLSNES_NETWORK_IDS.has(other);
}
export const isValidSkagastrondOption = isValidBlonduosOption;

// #493: retained southern 75 approach, without widening older families.
export function isSaudarkrokurPair(from,to) {
 const other=from==="saudarkrokur"?to:to==="saudarkrokur"?from:null;
 return ["skagastrond","blonduos","hvammstangi","sudavik","bolungarvik","thingeyri","bildudalur","reykholar","drangsnes"].includes(other) || SNAEFELLSNES_NETWORK_IDS.has(other);
}
export const isValidSaudarkrokurOption = isValidBlonduosOption;

export function isVarmahlidPair(from,to) {
 const other=from==="varmahlid"?to:to==="varmahlid"?from:null;
 return ["saudarkrokur","skagastrond","blonduos","hvammstangi","sudavik","bolungarvik","thingeyri","bildudalur","reykholar","drangsnes"].includes(other) || SNAEFELLSNES_NETWORK_IDS.has(other);
}
export const isValidVarmahlidOption = isValidBlonduosOption;

export function isSiglufjordurPair(from,to) {
 const other=from==="siglufjordur"?to:to==="siglufjordur"?from:null;
 return ["varmahlid","saudarkrokur","skagastrond","blonduos","hvammstangi","sudavik","bolungarvik","thingeyri","bildudalur","reykholar","drangsnes"].includes(other) || SNAEFELLSNES_NETWORK_IDS.has(other);
}
export function isValidSiglufjordurOption(option) {
 return typeof option === "string" && ["west76:", "east82:"].some(prefix=>option.startsWith(prefix) && isValidBlonduosOption(option.slice(prefix.length)));
}

export function isOlafsfjordurPair(from,to) {
 const other=from==="olafsfjordur"?to:to==="olafsfjordur"?from:null;
 return ["siglufjordur","varmahlid","saudarkrokur","skagastrond","blonduos","hvammstangi","sudavik","bolungarvik","thingeyri","bildudalur","reykholar","drangsnes"].includes(other) || SNAEFELLSNES_NETWORK_IDS.has(other);
}
export function isValidOlafsfjordurOption(option) {
 return option === "hedinsfjordur" || (typeof option === "string" && option.startsWith("olaf:") && isValidSiglufjordurOption(option.slice(5)));
}

export function isDalvikPair(from,to) {
 const other=from==="dalvik"?to:to==="dalvik"?from:null;
 return ["olafsfjordur","siglufjordur","varmahlid","saudarkrokur","skagastrond","blonduos","hvammstangi","sudavik","bolungarvik","thingeyri","bildudalur","reykholar","drangsnes"].includes(other) || SNAEFELLSNES_NETWORK_IDS.has(other);
}
export function isValidDalvikOption(option) {
 return option === "mulagong" || option === "mulagong-hedinsfjordur" || (typeof option === "string" && option.startsWith("dalvik:") && isValidSiglufjordurOption(option.slice(7)));
}

// #493: Akureyri C joins every existing general network place.
export function isAkureyriPair(from,to) {
 const other=from==="akureyri"?to:to==="akureyri"?from:null;
 return ["dalvik","olafsfjordur","siglufjordur","varmahlid","saudarkrokur","skagastrond","blonduos","hvammstangi","sudavik","bolungarvik","thingeyri","bildudalur","reykholar","drangsnes"].includes(other) || SNAEFELLSNES_NETWORK_IDS.has(other);
}
export function isValidAkureyriOption(option) {
 if(typeof option!=="string" || !option.startsWith("akureyri:"))return false;
 const suffix=option.slice(9),parts=suffix.split(":");
 return ["dalvik","olafsfjordur","siglufjordur"].includes(parts[0]) ? ["west76","east82"].includes(parts[1]) && parts.length===3 && ["direct","via-holtavorduheidi"].includes(parts[2]) : isValidBlonduosOption(suffix);
}

export function isHusavikPair(from,to) {
 const other=from==="husavik"?to:to==="husavik"?from:null;
 return other==="akureyri"||isAkureyriPair("akureyri",other);
}
export function isValidHusavikOption(option) {
 if(typeof option!=="string"||!option.startsWith("husavik:"))return false;
 const [,approach,...suffix]=option.split(":");
 return ["kaldakinn","holasandur"].includes(approach)&&isValidAkureyriOption("akureyri:"+suffix.join(":"));
}

export function isReykjahlidPair(from,to) {
 const other=from==="reykjahlid-myvatn"?to:to==="reykjahlid-myvatn"?from:null;
 return other==="husavik"||isHusavikPair("husavik",other);
}
export function isValidReykjahlidOption(option) {
 if(typeof option!=="string"||!option.startsWith("reykjahlid:"))return false;
 const suffix=option.slice(11);
 return suffix.startsWith("husavik:")?isValidHusavikOption(suffix):isValidAkureyriOption("akureyri:"+suffix);
}

export function isKopaskerPair(from,to) {
 const other=from==="kopasker"?to:to==="kopasker"?from:null;
 return other==="reykjahlid-myvatn"||isReykjahlidPair("reykjahlid-myvatn",other);
}
export function isValidKopaskerOption(option) {
 if(typeof option!=="string")return false;
 const [prefix,departure,approach,...suffix]=option.split(":");
 if(prefix!=="kopasker"||!["south870","north870"].includes(departure))return false;
 if(approach==="local")return suffix.length===0;
 if(!["kaldakinn","holasandur","coast85"].includes(approach))return false;
 const rest=suffix.join(":");return rest.startsWith("husavik:")?isValidHusavikOption(rest):isValidAkureyriOption("akureyri:"+rest);
}

export function isRaufarhofnPair(from,to) {
 const other=from==="raufarhofn"?to:to==="raufarhofn"?from:null;
 return other==="kopasker"||isKopaskerPair("kopasker",other);
}
export function isValidRaufarhofnOption(option) {
 if(typeof option!=="string")return false;
 const [prefix,departure,approach,...suffix]=option.split(":");
 if(prefix!=="raufarhofn"||!["south874","north870"].includes(departure))return false;
 if(approach==="local")return suffix.length===0;
 if(!["kaldakinn","holasandur","coast85"].includes(approach))return false;
 const rest=suffix.join(":");return rest.startsWith("husavik:")?isValidHusavikOption(rest):isValidAkureyriOption("akureyri:"+rest);
}

export function isThorshofnPair(from,to) {
 const other=from==="thorshofn"?to:to==="thorshofn"?from:null;
 return other==="raufarhofn"||isRaufarhofnPair("raufarhofn",other);
}
export function isValidThorshofnOption(option) {
 if(typeof option!=="string")return false;
 let [prefix,departure,approach,...suffix]=option.split(":");
 if(prefix!=="thorshofn"||!["west85","east85"].includes(departure))return false;
 if(approach==="melrakkasletta"){if(departure!=="west85")return false;approach=suffix.shift();}
 if(approach==="local")return suffix.length===1&&["south85","north870"].includes(suffix[0]);
 if(!["kaldakinn","holasandur","coast85"].includes(approach))return false;
 if(suffix[0]==="local-ring")return suffix.length===4&&["south874","north870","south870"].includes(suffix[1])&&["kaldakinn","holasandur","coast85"].includes(suffix[2])&&["uncut","n-cut"].includes(suffix[3]);
 const rest=suffix.join(":");return rest.startsWith("husavik:")?isValidHusavikOption(rest):isValidAkureyriOption("akureyri:"+rest);
}

export function isVopnafjordurPair(from,to) {
 const other=from==="vopnafjordur"?to:to==="vopnafjordur"?from:null;
 return other==="thorshofn"||isThorshofnPair("thorshofn",other);
}
export function isValidVopnafjordurOption(option) {
 if(typeof option!=="string")return false;
 let [prefix,departure,approach,...suffix]=option.split(":");
 if(prefix!=="vopnafjordur"||!["north85","south85"].includes(departure))return false;
 if(approach==="melrakkasletta"){if(departure!=="north85")return false;approach=suffix.shift();}
 if(approach==="local")return suffix.length===1&&["south85","north870"].includes(suffix[0]);
 if(!["kaldakinn","holasandur","coast85"].includes(approach))return false;
 if(suffix[0]==="local-ring")return suffix.length===4&&["south874","north870","south870","west85","east85"].includes(suffix[1])&&["kaldakinn","holasandur","coast85"].includes(suffix[2])&&["uncut","n-cut"].includes(suffix[3]);
 const rest=suffix.join(":");return rest.startsWith("husavik:")?isValidHusavikOption(rest):isValidAkureyriOption("akureyri:"+rest);
}

export function isNeskaupstadurPair(from,to){const other=from==="neskaupstadur"?to:to==="neskaupstadur"?from:null;return other==="vopnafjordur"||isVopnafjordurPair("vopnafjordur",other);}
export function isValidNeskaupstadurOption(option){return typeof option==="string"&&/^neskaupstadur:[a-z0-9-]+(?::[a-z0-9-]+)*$/.test(option);}

export function isEskifjordurPair(from,to){const other=from==="eskifjordur"?to:to==="eskifjordur"?from:null;return other==="neskaupstadur"||isNeskaupstadurPair("neskaupstadur",other);}
export function isValidEskifjordurOption(option){return typeof option==="string"&&/^eskifjordur:[a-z0-9-]+(?::[a-z0-9-]+)*$/.test(option);}

export function isReydarfjordurPair(from,to){const other=from==="reydarfjordur"?to:to==="reydarfjordur"?from:null;return other==="eskifjordur"||isEskifjordurPair("eskifjordur",other);}
export function isValidReydarfjordurOption(option){return typeof option==="string"&&/^reydarfjordur:[a-z0-9-]+(?::[a-z0-9-]+)*$/.test(option);}

export function isFaskrudsfjordurPair(from,to){const other=from==="faskrudsfjordur"?to:to==="faskrudsfjordur"?from:null;return other==="reydarfjordur"||isReydarfjordurPair("reydarfjordur",other);}
export function isValidFaskrudsfjordurOption(option){return typeof option==="string"&&/^faskrudsfjordur:[a-z0-9-]+(?::[a-z0-9-]+)*$/.test(option);}

export function isSkaftafellPair(from,to){const other=from==="skaftafell"?to:to==="skaftafell"?from:null;return other==="kirkjubaejarklaustur"||isKirkjubaejarklausturPair("kirkjubaejarklaustur",other);}
export function isValidSkaftafellOption(option){return typeof option==="string"&&/^skaftafell:[a-z0-9-]+(?::[a-z0-9-]+)*$/.test(option);}

export function isKirkjubaejarklausturPair(from,to){const other=from==="kirkjubaejarklaustur"?to:to==="kirkjubaejarklaustur"?from:null;return other==="hofn"||isHofnPair("hofn",other);}
export function isValidKirkjubaejarklausturOption(option){return typeof option==="string"&&/^kirkjubaejarklaustur:[a-z0-9-]+(?::[a-z0-9-]+)*$/.test(option);}

export function isHofnPair(from,to){const other=from==="hofn"?to:to==="hofn"?from:null;return other==="djupivogur"||isDjupivogurPair("djupivogur",other);}
export function isValidHofnOption(option){return typeof option==="string"&&/^hofn:[a-z0-9-]+(?::[a-z0-9-]+)*$/.test(option);}

export function isDjupivogurPair(from,to){const other=from==="djupivogur"?to:to==="djupivogur"?from:null;return other==="faskrudsfjordur"||isFaskrudsfjordurPair("faskrudsfjordur",other);}
export function isValidDjupivogurOption(option){return typeof option==="string"&&/^djupivogur:[a-z0-9-]+(?::[a-z0-9-]+)*$/.test(option);}

export function isHvolsvollurPair(from,to){const other=from==="hvolsvollur"?to:to==="hvolsvollur"?from:null;return other==="skaftafell"||isSkaftafellPair("skaftafell",other);}
export function isValidHvolsvollurOption(option){return typeof option==="string"&&/^hvolsvollur:[a-z0-9-]+(?::[a-z0-9-]+)*$/.test(option);}

export function isHveragerdiPair(from,to){const other=from==="hveragerdi"?to:to==="hveragerdi"?from:null;return other==="hvolsvollur"||isHvolsvollurPair("hvolsvollur",other);}
export function isValidHveragerdiOption(option){return typeof option==="string"&&/^hveragerdi:[a-z0-9-]+(?::[a-z0-9-]+)*$/.test(option);}

export function isThorlakshofnPair(from,to){const other=from==="thorlakshofn"?to:to==="thorlakshofn"?from:null;return other==="hveragerdi"||isHveragerdiPair("hveragerdi",other);}
export function isValidThorlakshofnOption(option){return typeof option==="string"&&/^thorlakshofn:[a-z0-9-]+(?::[a-z0-9-]+)*$/.test(option);}

export function isFludirPair(from,to){const other=from==="fludir"?to:to==="fludir"?from:null;return other==="thorlakshofn"||isThorlakshofnPair("thorlakshofn",other);}
export function isValidFludirOption(option){return typeof option==="string"&&/^fludir:[a-z0-9-]+(?::[a-z0-9-]+)*$/.test(option);}

export function isLaugarvatnPair(from,to){const other=from==="laugarvatn"?to:to==="laugarvatn"?from:null;return other==="fludir"||isFludirPair("fludir",other);}
export function isValidLaugarvatnOption(option){return typeof option==="string"&&/^laugarvatn:[a-z0-9-]+(?::[a-z0-9-]+)*$/.test(option);}

export function isHafnarfjordurPair(from,to){const other=from==="hafnarfjordur"?to:to==="hafnarfjordur"?from:null;return other==="kopavogur"||isKopavogurPair("kopavogur",other);}
export function isValidHafnarfjordurOption(option){return typeof option==="string"&&/^hafnarfjordur:[a-z0-9-]+(?::[a-z0-9-]+)*$/.test(option);}
export function isKopavogurPair(from,to){const other=from==="kopavogur"?to:to==="kopavogur"?from:null;return other==="mosfellsbaer"||isMosfellsbaerPair("mosfellsbaer",other);}
export function isValidKopavogurOption(option){return typeof option==="string"&&/^kopavogur:[a-z0-9-]+(?::[a-z0-9-]+)*$/.test(option);}
export function isMosfellsbaerPair(from,to){const other=from==="mosfellsbaer"?to:to==="mosfellsbaer"?from:null;return other==="laugarvatn"||isLaugarvatnPair("laugarvatn",other);}
export function isValidMosfellsbaerOption(option){return typeof option==="string"&&/^mosfellsbaer:[a-z0-9-]+(?::[a-z0-9-]+)*$/.test(option);}

export function isKeflavikPair(from,to){const other=from==="keflavik"?to:to==="keflavik"?from:null;return other==="hafnarfjordur"||isHafnarfjordurPair("hafnarfjordur",other);}
export function isValidKeflavikOption(option){return typeof option==="string"&&/^keflavik:[a-z0-9-]+(?::[a-z0-9-]+)*$/.test(option);}

export function isKefPair(from,to){const id="keflavikurflugvollur-kef",other=from===id?to:to===id?from:null;return other==="keflavik"||isKeflavikPair("keflavik",other);}
export function isValidKefOption(option){return typeof option==="string"&&/^kef:[a-z0-9-]+(?::[a-z0-9-]+)*$/.test(option);}

export function isVikPair(from,to){const other=from==="vik"?to:to==="vik"?from:null;return other==="grindavik"||isGrindavikPair("grindavik",other);}
export function isValidVikOption(option){return typeof option==="string"&&/^vik:[a-z0-9-]+(?::[a-z0-9-]+)*$/.test(option);}

export function isGrindavikPair(from,to){const other=from==="grindavik"?to:to==="grindavik"?from:null;return other==="keflavikurflugvollur-kef"||isKefPair("keflavikurflugvollur-kef",other);}
export function isValidGrindavikOption(option){return typeof option==="string"&&/^grindavik:[a-z0-9-]+(?::[a-z0-9-]+)*$/.test(option);}
