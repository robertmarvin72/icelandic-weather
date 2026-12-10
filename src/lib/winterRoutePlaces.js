// src/lib/winterRoutePlaces.js
//
// UI-facing Frá/Til list: 41 general network places plus legacy Vík.
// Maintained independently of server_data; tests cross-check canonical
// names without bundling backend JSON into the frontend. Groups are
// presentation only, not routing allowlists: cross-group routes are
// supported by the pair classifiers and geometry/data handlers.

export const WINTER_ROUTE_GROUP_RING = "ring";
export const WINTER_ROUTE_GROUP_WESTFJORDS = "westfjords";
// Ticket #492, direct-flow, C6 -- a THIRD presentation group, originally
// for the two fixed-route-adapter places (vik/borgarnes). This is an
// optgroup/listbox-group label only, never a route-allowlist or a claim
// that these two places connect to each other or to any other place in
// this list -- see WINTER_ROUTE_DIRECT_PAIRS (winterRouteRoutes.js),
// which is the actual (and only) source of which pairs are supported for
// `vik` (the only remaining member of this group).
export const WINTER_ROUTE_GROUP_OTHER = "other";
// Ticket #493 borgarnes-network, P6 -- Borgarnes moved out of OTHER into
// its own presentation group: it is no longer a fixed-route-adapter-only
// place, now connecting generally to all 5 ring places (own
// borgarnesRingRoute.js identity) and all 6 Westfjords places (as a 6th
// RING_PLACE_IDS member in mixedRingWestfjordsRoute.js), so grouping it
// with `vik` (still fixed-route-only) would misleadingly imply the same
// limited support. A dedicated group rather than reusing
// WINTER_ROUTE_GROUP_RING because Borgarnes is not one of the five named
// ring-dataset endpoints (no N-cut south/north "ring place" semantics of
// its own -- it is always the OTHER side of a Borgarnes<->ring-place
// pair, never a third endpoint in a ring-place<->ring-place composition).
export const WINTER_ROUTE_GROUP_GENERAL = "general";

// reykjavik-raudavatn displays as "Reykjavík (Rauðavatn)" in both
// languages (approved-prompt-v1.md P2(b)) — the parenthetical names the
// actual chosen access point (the western end of IDFERILL 1436 at
// Rauðavatn), not the city centre, same distinction places.json's own
// `approach` field for this id already makes.
export const WINTER_ROUTE_PLACES = [
  { id: "grindavik", nameIs: "Grindavík", nameEn: "Grindavík", group: WINTER_ROUTE_GROUP_GENERAL },
  { id: "keflavikurflugvollur-kef", nameIs: "Keflavíkurflugvöllur (KEF)", nameEn: "Keflavík Airport (KEF)", group: WINTER_ROUTE_GROUP_GENERAL },
  { id: "keflavik", nameIs: "Keflavík", nameEn: "Keflavík", group: WINTER_ROUTE_GROUP_GENERAL },
  { id: "mosfellsbaer", nameIs: "Mosfellsbær", nameEn: "Mosfellsbær", group: WINTER_ROUTE_GROUP_GENERAL },
  { id: "kopavogur", nameIs: "Kópavogur", nameEn: "Kópavogur", group: WINTER_ROUTE_GROUP_GENERAL },
  { id: "hafnarfjordur", nameIs: "Hafnarfjörður", nameEn: "Hafnarfjörður", group: WINTER_ROUTE_GROUP_GENERAL },
  { id: "laugarvatn", nameIs: "Laugarvatn", nameEn: "Laugarvatn", group: WINTER_ROUTE_GROUP_GENERAL },
  { id: "fludir", nameIs: "Flúðir", nameEn: "Flúðir", group: WINTER_ROUTE_GROUP_GENERAL },
  { id: "thorlakshofn", nameIs: "Þorlákshöfn", nameEn: "Þorlákshöfn", group: WINTER_ROUTE_GROUP_GENERAL },
  { id: "hveragerdi", nameIs: "Hveragerði", nameEn: "Hveragerði", group: WINTER_ROUTE_GROUP_GENERAL },
  { id: "hvolsvollur", nameIs: "Hvolsvöllur", nameEn: "Hvolsvöllur", group: WINTER_ROUTE_GROUP_GENERAL },
  { id: "skaftafell", nameIs: "Skaftafell", nameEn: "Skaftafell", group: WINTER_ROUTE_GROUP_GENERAL },
  { id: "kirkjubaejarklaustur", nameIs: "Kirkjubæjarklaustur", nameEn: "Kirkjubæjarklaustur", group: WINTER_ROUTE_GROUP_GENERAL },
  { id: "djupivogur", nameIs: "Djúpivogur", nameEn: "Djúpivogur", group: WINTER_ROUTE_GROUP_GENERAL },
  { id: "hofn", nameIs: "Höfn", nameEn: "Höfn", group: WINTER_ROUTE_GROUP_GENERAL },
  { id: "faskrudsfjordur", nameIs: "Fáskrúðsfjörður", nameEn: "Fáskrúðsfjörður", group: WINTER_ROUTE_GROUP_GENERAL },
  { id: "reydarfjordur", nameIs: "Reyðarfjörður", nameEn: "Reyðarfjörður", group: WINTER_ROUTE_GROUP_GENERAL },
  { id: "eskifjordur", nameIs: "Eskifjörður", nameEn: "Eskifjörður", group: WINTER_ROUTE_GROUP_GENERAL },
  { id: "neskaupstadur", nameIs: "Neskaupstaður", nameEn: "Neskaupstaður", group: WINTER_ROUTE_GROUP_GENERAL },
  { id: "kopasker", nameIs: "Kópasker", nameEn: "Kópasker", group: WINTER_ROUTE_GROUP_GENERAL },
  { id: "raufarhofn", nameIs: "Raufarhöfn", nameEn: "Raufarhöfn", group: WINTER_ROUTE_GROUP_GENERAL },
  { id: "thorshofn", nameIs: "Þórshöfn", nameEn: "Þórshöfn", group: WINTER_ROUTE_GROUP_GENERAL },
  { id: "vopnafjordur", nameIs: "Vopnafjörður", nameEn: "Vopnafjörður", group: WINTER_ROUTE_GROUP_GENERAL },
  { id: "reykjahlid-myvatn", nameIs: "Reykjahlíð (Mývatn)", nameEn: "Reykjahlíð (Mývatn)", group: WINTER_ROUTE_GROUP_GENERAL },
  { id: "husavik", nameIs: "Húsavík", nameEn: "Húsavík", group: WINTER_ROUTE_GROUP_GENERAL },
  { id: "akureyri", nameIs: "Akureyri", nameEn: "Akureyri", group: WINTER_ROUTE_GROUP_GENERAL },
  { id: "skagastrond", nameIs: "Skagaströnd", nameEn: "Skagaströnd", group: WINTER_ROUTE_GROUP_GENERAL },
  { id: "saudarkrokur", nameIs: "Sauðárkrókur", nameEn: "Sauðárkrókur", group: WINTER_ROUTE_GROUP_GENERAL },
  { id: "varmahlid", nameIs: "Varmahlíð", nameEn: "Varmahlíð", group: WINTER_ROUTE_GROUP_GENERAL },
  { id: "siglufjordur", nameIs: "Siglufjörður", nameEn: "Siglufjörður", group: WINTER_ROUTE_GROUP_GENERAL },
  { id: "olafsfjordur", nameIs: "Ólafsfjörður", nameEn: "Ólafsfjörður", group: WINTER_ROUTE_GROUP_GENERAL },
  { id: "dalvik", nameIs: "Dalvík", nameEn: "Dalvík", group: WINTER_ROUTE_GROUP_GENERAL },
  { id: "blonduos", nameIs: "Blönduós", nameEn: "Blönduós", group: WINTER_ROUTE_GROUP_GENERAL },
  { id: "hvammstangi", nameIs: "Hvammstangi", nameEn: "Hvammstangi", group: WINTER_ROUTE_GROUP_GENERAL },
  { id: "drangsnes", nameIs: "Drangsnes", nameEn: "Drangsnes", group: WINTER_ROUTE_GROUP_GENERAL },
  { id: "reykholar", nameIs: "Reykhólar", nameEn: "Reykhólar", group: WINTER_ROUTE_GROUP_GENERAL },
  { id: "bildudalur", nameIs: "Bíldudalur", nameEn: "Bíldudalur", group: WINTER_ROUTE_GROUP_GENERAL },
  { id: "thingeyri", nameIs: "Þingeyri", nameEn: "Þingeyri", group: WINTER_ROUTE_GROUP_GENERAL },
  { id: "bolungarvik", nameIs: "Bolungarvík", nameEn: "Bolungarvík", group: WINTER_ROUTE_GROUP_GENERAL },
  { id: "sudavik", nameIs: "Súðavík", nameEn: "Súðavík", group: WINTER_ROUTE_GROUP_GENERAL },
  { id: "stykkisholmur", nameIs: "Stykkishólmur", nameEn: "Stykkishólmur", group: WINTER_ROUTE_GROUP_GENERAL },
  { id: "grundarfjordur", nameIs: "Grundarfjörður", nameEn: "Grundarfjörður", group: WINTER_ROUTE_GROUP_GENERAL },
  { id: "olafsvik", nameIs: "Ólafsvík", nameEn: "Ólafsvík", group: WINTER_ROUTE_GROUP_GENERAL },

  { id: "reykjavik-raudavatn", nameIs: "Reykjavík (Rauðavatn)", nameEn: "Reykjavík (Rauðavatn)", group: WINTER_ROUTE_GROUP_RING },
  { id: "selfoss", nameIs: "Selfoss", nameEn: "Selfoss", group: WINTER_ROUTE_GROUP_RING },
  { id: "hella", nameIs: "Hella", nameEn: "Hella", group: WINTER_ROUTE_GROUP_RING },
  { id: "egilsstadir", nameIs: "Egilsstaðir", nameEn: "Egilsstaðir", group: WINTER_ROUTE_GROUP_RING },
  { id: "seydisfjordur", nameIs: "Seyðisfjörður", nameEn: "Seyðisfjörður", group: WINTER_ROUTE_GROUP_RING },
  { id: "budardalur", nameIs: "Búðardalur", nameEn: "Búðardalur", group: WINTER_ROUTE_GROUP_WESTFJORDS },
  { id: "flokalundur", nameIs: "Flókalundur", nameEn: "Flókalundur", group: WINTER_ROUTE_GROUP_WESTFJORDS },
  { id: "isafjordur", nameIs: "Ísafjörður", nameEn: "Ísafjörður", group: WINTER_ROUTE_GROUP_WESTFJORDS },
  { id: "holmavik", nameIs: "Hólmavík", nameEn: "Hólmavík", group: WINTER_ROUTE_GROUP_WESTFJORDS },
  { id: "patreksfjordur", nameIs: "Patreksfjörður", nameEn: "Patreksfjörður", group: WINTER_ROUTE_GROUP_WESTFJORDS },
  { id: "talknafjordur", nameIs: "Tálknafjörður", nameEn: "Tálknafjörður", group: WINTER_ROUTE_GROUP_WESTFJORDS },
  // Ticket #492, direct-flow, C6 -- exactly these two canonical ids,
  // names taken verbatim from server_data/winter-route-places.json
  // (`vik`/`borgarnes`, both single-language names there). Reused by the
  // fixed-route adapter (WINTER_ROUTE_DIRECT_PAIRS) for exactly the two
  // explicit pairs it supports -- adding them here does NOT itself make
  // any pair supported.
  // Ticket #493 vik-network -- moved out of OTHER into the general
  // group: Vík now connects to all other general network places through
  // the general geometry/data resolvers (vikNetworkRoute.js). OTHER is
  // now an empty presentation group, kept only as an exported constant.
  { id: "vik", nameIs: "Vík", nameEn: "Vík", group: WINTER_ROUTE_GROUP_GENERAL },
  // Ticket #493 borgarnes-network, P6 -- moved out of OTHER (see
  // WINTER_ROUTE_GROUP_GENERAL's own comment above).
  { id: "borgarnes", nameIs: "Borgarnes", nameEn: "Borgarnes", group: WINTER_ROUTE_GROUP_GENERAL },
  // Ticket #493 akranes-network -- reuses the SAME general ("Tengistaðir")
  // group as Borgarnes (approved prompt's own explicit instruction), not
  // a new group: Akranes connects generally to all 5 ring places,
  // Borgarnes, and all 6 Westfjords places too.
  { id: "akranes", nameIs: "Akranes", nameEn: "Akranes", group: WINTER_ROUTE_GROUP_GENERAL },
];

export function isKnownWinterRoutePlaceId(id) {
  return WINTER_ROUTE_PLACES.some((p) => p.id === id);
}

export function winterRoutePlaceName(id, lang) {
  const place = WINTER_ROUTE_PLACES.find((p) => p.id === id);
  if (!place) return id;
  return lang === "en" ? place.nameEn : place.nameIs;
}

export function winterRoutePlacesByGroup(group) {
  return WINTER_ROUTE_PLACES.filter((p) => p.group === group);
}

// Diacritic-insensitive, case-insensitive search normalization — a
// literal character table (never an NFD accent-strip), since æ/ð/þ need
// digraphs, not accent removal: "þröskuldar" -> "throskuldar", not
// "proskuldar". approved-prompt-v1.md P3(a)'s own exact mapping.
const WINTER_ROUTE_DIACRITIC_MAP = {
  á: "a", é: "e", í: "i", ó: "o", ú: "u", ý: "y", ö: "o", æ: "ae", ð: "d", þ: "th",
};

export function normalizeWinterRouteSearchText(value) {
  return String(value ?? "")
    .toLowerCase()
    .replace(/[áéíóúýöæðþ]/g, (ch) => WINTER_ROUTE_DIACRITIC_MAP[ch] ?? ch);
}

export function winterRoutePlaceMatchesSearch(place, lang, query) {
  const normalizedQuery = normalizeWinterRouteSearchText(query).trim();
  if (!normalizedQuery) return true;
  const name = lang === "en" ? place.nameEn : place.nameIs;
  return normalizeWinterRouteSearchText(name).includes(normalizedQuery);
}
