import { isVikPair, isValidVikOption, resolveVikGeometry, vikForecastPoints } from "./_lib/winterRoute/vikNetworkRoute.js";
import { isGrindavikPair, isValidGrindavikOption, resolveGrindavikGeometry, grindavikForecastPoints } from "./_lib/winterRoute/grindavikNetworkRoute.js";
import { isKefPair, isValidKefOption, resolveKefGeometry, kefForecastPoints } from "./_lib/winterRoute/kefNetworkRoute.js";
import { isKeflavikPair, isValidKeflavikOption, resolveKeflavikGeometry, keflavikForecastPoints } from "./_lib/winterRoute/keflavikNetworkRoute.js";
import { isHafnarfjordurPair, isValidHafnarfjordurOption, resolveHafnarfjordurGeometry, hafnarfjordurForecastPoints } from "./_lib/winterRoute/hafnarfjordurNetworkRoute.js";
import { isKopavogurPair, isValidKopavogurOption, resolveKopavogurGeometry, kopavogurForecastPoints } from "./_lib/winterRoute/kopavogurNetworkRoute.js";
import { isMosfellsbaerPair, isValidMosfellsbaerOption, resolveMosfellsbaerGeometry, mosfellsbaerForecastPoints } from "./_lib/winterRoute/mosfellsbaerNetworkRoute.js";
import { isLaugarvatnPair, isValidLaugarvatnOption, resolveLaugarvatnGeometry, laugarvatnForecastPoints } from "./_lib/winterRoute/laugarvatnNetworkRoute.js";
import { isFludirPair, isValidFludirOption, resolveFludirGeometry, fludirForecastPoints } from "./_lib/winterRoute/fludirNetworkRoute.js";
import { isThorlakshofnPair, isValidThorlakshofnOption, resolveThorlakshofnGeometry, thorlakshofnForecastPoints } from "./_lib/winterRoute/thorlakshofnNetworkRoute.js";
import { isHveragerdiPair, isValidHveragerdiOption, resolveHveragerdiGeometry, hveragerdiForecastPoints } from "./_lib/winterRoute/hveragerdiNetworkRoute.js";
import { isHvolsvollurPair, isValidHvolsvollurOption, resolveHvolsvollurGeometry, hvolsvollurForecastPoints } from "./_lib/winterRoute/hvolsvollurNetworkRoute.js";
import { isHofnPair, isValidHofnOption, resolveHofnGeometry, hofnForecastPoints } from "./_lib/winterRoute/hofnNetworkRoute.js";
import { isKirkjubaejarklausturPair, isValidKirkjubaejarklausturOption, resolveKirkjubaejarklausturGeometry, kirkjubaejarklausturForecastPoints } from "./_lib/winterRoute/kirkjubaejarklausturNetworkRoute.js";
import { isSkaftafellPair, isValidSkaftafellOption, resolveSkaftafellGeometry, skaftafellForecastPoints } from "./_lib/winterRoute/skaftafellNetworkRoute.js";
import { isDjupivogurPair, isValidDjupivogurOption, resolveDjupivogurGeometry, djupivogurForecastPoints } from "./_lib/winterRoute/djupivogurNetworkRoute.js";
import { isFaskrudsfjordurPair, isValidFaskrudsfjordurOption, resolveFaskrudsfjordurGeometry, faskrudsfjordurForecastPoints } from "./_lib/winterRoute/faskrudsfjordurNetworkRoute.js";
import { isReydarfjordurPair, isValidReydarfjordurOption, resolveReydarfjordurGeometry, reydarfjordurForecastPoints } from "./_lib/winterRoute/reydarfjordurNetworkRoute.js";
import { isEskifjordurPair, isValidEskifjordurOption, resolveEskifjordurGeometry, eskifjordurForecastPoints } from "./_lib/winterRoute/eskifjordurNetworkRoute.js";
import { isNeskaupstadurPair, isValidNeskaupstadurOption, resolveNeskaupstadurGeometry, neskaupstadurForecastPoints } from "./_lib/winterRoute/neskaupstadurNetworkRoute.js";
import { isVopnafjordurPair, isValidVopnafjordurOption, resolveVopnafjordurGeometry, vopnafjordurForecastPoints } from "./_lib/winterRoute/vopnafjordurNetworkRoute.js";
import { isThorshofnPair, isValidThorshofnOption, resolveThorshofnGeometry, thorshofnForecastPoints } from "./_lib/winterRoute/thorshofnNetworkRoute.js";
import { isRaufarhofnPair, isValidRaufarhofnOption, resolveRaufarhofnGeometry, raufarhofnForecastPoints } from "./_lib/winterRoute/raufarhofnNetworkRoute.js";
import { isKopaskerPair, isValidKopaskerOption, resolveKopaskerGeometry, kopaskerForecastPoints } from "./_lib/winterRoute/kopaskerNetworkRoute.js";
import { isReykjahlidPair, isValidReykjahlidOption, resolveReykjahlidGeometry, reykjahlidForecastPoints } from "./_lib/winterRoute/reykjahlidNetworkRoute.js";
import { isHusavikPair, isValidHusavikOption, resolveHusavikGeometry, husavikForecastPoints } from "./_lib/winterRoute/husavikNetworkRoute.js";
import { isAkureyriPair, isValidAkureyriOption, resolveAkureyriGeometry, akureyriForecastPoints } from "./_lib/winterRoute/akureyriNetworkRoute.js";
import { isDalvikPair, isValidDalvikOption, resolveDalvikGeometry, dalvikForecastPoints } from "./_lib/winterRoute/dalvikNetworkRoute.js";
import { isOlafsfjordurPair, isValidOlafsfjordurOption, resolveOlafsfjordurGeometry, olafsfjordurForecastPoints } from "./_lib/winterRoute/olafsfjordurNetworkRoute.js";
import { isSiglufjordurPair, isValidSiglufjordurOption, resolveSiglufjordurGeometry, siglufjordurForecastPoints } from "./_lib/winterRoute/siglufjordurNetworkRoute.js";
import { isVarmahlidPair, isValidVarmahlidOption, resolveVarmahlidGeometry, varmahlidForecastPoints } from "./_lib/winterRoute/varmahlidNetworkRoute.js";
import { isSaudarkrokurPair, isValidSaudarkrokurOption, resolveSaudarkrokurGeometry, saudarkrokurForecastPoints } from "./_lib/winterRoute/saudarkrokurNetworkRoute.js";
import { isSkagastrondPair, isValidSkagastrondOption, resolveSkagastrondGeometry, skagastrondForecastPoints } from "./_lib/winterRoute/skagastrondNetworkRoute.js";
import { isBlonduosPair, isValidBlonduosOption, resolveBlonduosGeometry, blonduosForecastPoints } from "./_lib/winterRoute/blonduosNetworkRoute.js";
import { isHvammstangiPair, isValidHvammstangiOption, resolveHvammstangiGeometry, hvammstangiForecastPoints } from "./_lib/winterRoute/hvammstangiNetworkRoute.js";
import { isDrangsnesPair, isValidDrangsnesOption, resolveDrangsnesGeometry, drangsnesForecastPoints } from "./_lib/winterRoute/drangsnesNetworkRoute.js";
import { isReykholarPair, isValidReykholarOption, resolveReykholarGeometry, reykholarForecastPoints } from "./_lib/winterRoute/reykholarNetworkRoute.js";
import { isBildudalurPair, isValidBildudalurOption, resolveBildudalurGeometry, bildudalurForecastPoints } from "./_lib/winterRoute/bildudalurNetworkRoute.js";
import { isThingeyriPair, isValidThingeyriOption, resolveThingeyriGeometry, thingeyriForecastPoints } from "./_lib/winterRoute/thingeyriNetworkRoute.js";
import { isBolungarvikPair, isValidBolungarvikOption, resolveBolungarvikGeometry, bolungarvikForecastPoints } from "./_lib/winterRoute/bolungarvikNetworkRoute.js";
import { isSudavikPair, isValidSudavikOption, resolveSudavikGeometry, sudavikForecastPoints } from "./_lib/winterRoute/sudavikNetworkRoute.js";
import { isSnaefellsnesPair, isValidSnaefellsnesOption, resolveSnaefellsnesGeometry, snaefellsnesForecastPoints } from "./_lib/winterRoute/snaefellsnesNetworkRoute.js";
// api/winter-route-data.js
//
// Ticket #503 — the first weather/road-closure binding for a new (ticket
// #501/#502) geometry-based Frá/Til pair: Búðardalur<->Hólmavík um
// Þröskulda, both directions. GET only.
//
// A NEW, thin handler rather than two more allowlist rows in
// api/winter-route.js's own ROUTE_DEFS (P5a) -- the response CONTRACT
// genuinely differs (route identity is from/to/geometryId/regionVersion,
// not a fixed routeId string; each road section carries its own real
// routeLengthM share; the request itself is validated against ticket
// #501's own live geometry resolution, something ROUTE_DEFS has no
// concept of at all), not merely a smaller addition. The underlying
// per-segment/notice classification logic is reused byte-for-byte via
// api/_lib/winterRoute/roadSegmentPresentation.js (extracted FROM
// winter-route.js this round, not duplicated) and the real geometry
// resolution is reused via api/_lib/winterRoute/budardalurHolmavikRoute.js
// (which itself calls the same composeGeometryPath/combined-region-
// dataset core api/winter-route-geometry.js's own B<->H branch uses --
// neither that file nor server_data/*.json is modified here).
//
// Cache sharing (P5c): both directions key the SAME fixed bucket pair
// (cache.js's own routeId parameter, here always the fixed string below
// regardless of which direction was requested) -- so a cold B->H request
// and a concurrent cold H->B request share one single-flight fetch for
// each of the two upstream buckets (segment+point feed together as one
// "road" bucket, forecast as the other), never doubling calls per
// direction.

import { getRoadData, getForecastData } from "./_lib/winterRoute/cache.js";
import { fetchRoadSegments, fetchRoadPoints } from "./_lib/winterRoute/roadFetch.js";
import { fetchWinterRouteForecast } from "./_lib/winterRoute/forecastFetch.js";
import {
  classifySegment,
  isEligibleForPositiveStyle,
} from "./_lib/winterRoute/roadConditionCodes.js";
import { exportFreshness, segmentRegistrationFreshness, pointNoticeStatus } from "./_lib/winterRoute/freshness.js";
import { computePointsFeedUnavailableOrStale, buildNoticePayload, classifySegmentAmbiguous } from "./_lib/winterRoute/roadSegmentPresentation.js";
import {
  BUDARDALUR_HOLMAVIK_PLACE_IDS,
  BUDARDALUR_HOLMAVIK_FORECAST_POINTS,
  resolveBudardalurHolmavikGeometry,
  orderedForecastPoints,
} from "./_lib/winterRoute/budardalurHolmavikRoute.js";
// Ticket #503 westfjords-batch — six more pairs, own separate resolver/
// registry (B<->H's own above is untouched). See that module's own
// header for why point membership/order is computed dynamically rather
// than duplicated here as a table.
import {
  isWestfjordsBatchPair,
  westfjordsBatchCacheKey,
  resolveWestfjordsBatchGeometry,
  westfjordsBatchForecastPoints,
} from "./_lib/winterRoute/westfjordsBatchRoute.js";
// Ticket #503 westfjords-completion — the last 8 pairs (isafjordur plus the
// 5 already-connected places), own separate resolver/registry; the two
// modules above are untouched by this round.
import {
  isWestfjordsCompletionPair,
  westfjordsCompletionCacheKey,
  resolveWestfjordsCompletionGeometry,
  westfjordsCompletionForecastPoints,
} from "./_lib/winterRoute/westfjordsCompletionRoute.js";
// Ticket #503 ring-options — reykjavik-raudavatn<->selfoss/hella,
// option=south|north, own separate resolver/cache-key/identity shape
// (datasetVersion+policyVersion+selectedOption, never regionVersion).
import {
  isRingOptionPair,
  resolveRingOptionGeometry,
  ringOptionCacheKey,
  ringOptionForecastPoints,
} from "./_lib/winterRoute/ringOptionsRoute.js";
// Ticket #493 borgarnes-network -- Borgarnes<->ring-place pairs (10 new
// directions), own separate resolver/cache-key, same "no reverse-sharing"
// convention as the ring-options module above (never shares a bucket
// across direction).
import {
  isBorgarnesRingPair,
  resolveBorgarnesRingGeometry,
  borgarnesRingCacheKey,
  borgarnesRingForecastPoints,
} from "./_lib/winterRoute/borgarnesRingRoute.js";
// Ticket #493 akranes-network -- Akranes<->(ring+Borgarnes+Westfjords)
// pairs (24 new directions), own separate resolver. option is
// south|north for ring/Borgarnes destinations, via-baulan|via-hrutafjordur
// for Westfjords destinations -- same "no reverse-sharing" cache
// convention as the two resolvers above.
import {
  isAkranesNetworkPair,
  isValidAkranesOption,
  resolveAkranesNetworkGeometry,
  akranesNetworkCacheKey,
  akranesNetworkForecastPoints,
} from "./_lib/winterRoute/akranesNetworkRoute.js";
// Ticket #503 ring-completion — the last 8 Ring Road pairs (no south/north
// option at all), own separate resolver/cache-key/identity shape
// (datasetVersion only, never selectedOption/policyVersion/regionVersion).
import {
  isRingCompletionPair,
  resolveRingCompletionGeometry,
  ringCompletionCacheKey,
  ringCompletionForecastPoints,
} from "./_lib/winterRoute/ringCompletionRoute.js";
// Ticket #493 bridge-implementation — the one new cross-tier pair
// (reykjavik-raudavatn<->budardalur), own separate resolver shared with
// api/winter-route-geometry.js (same module, I4) so the geometryId this
// handler independently recomputes below can never drift from what the
// geometry endpoint already returned to the client.
import {
  isBridgePair,
  resolveBridgeGeometry,
  bridgeCacheKey,
  bridgeForecastPoints,
} from "./_lib/winterRoute/bridgeRoute.js";
// Ticket #493 network-connection -- the 29 ring<->Westfjords pairs (30
// unordered pairs minus the one reserved reykjavik-raudavatn<->budardalur
// bridge pair above), option=via-baulan|via-hrutafjordur. Own separate
// resolver/cache-key (mixedCacheKey, canonical real-point-set based, NOT
// geometryId-based -- see that module's own header).
import {
  isMixedRingWestfjordsPair,
  isValidMixedOption,
  resolveMixedRingWestfjordsGeometry,
  mixedCacheKey,
  mixedForecastPoints,
} from "./_lib/winterRoute/mixedRingWestfjordsRoute.js";

const UPSTREAM_FETCH_OPTIONS = { timeoutMs: 15000, maxBytes: 2 * 1024 * 1024 };

// Fixed, direction-independent cache key (P5c) -- never built from
// client-supplied from/to, so it can never be redirected into an
// unrelated bucket. B<->H keeps its own original fixed key unchanged
// (own cache-sharing tests stay valid); the six new pairs each get their
// own fixed per-UNORDERED-pair key (P5b(i): a fixed bucket per pair, not
// a shared national bucket across pairs).
const BUDARDALUR_HOLMAVIK_CACHE_KEY = "winter-route-data:budardalur-holmavik";

async function fetchCombinedRoadData(idButurList) {
  const [segments, points] = await Promise.all([
    fetchRoadSegments(idButurList, UPSTREAM_FETCH_OPTIONS),
    fetchRoadPoints(idButurList, UPSTREAM_FETCH_OPTIONS),
  ]);
  if (!segments.ok && !points.ok) return { ok: false, reason: "both_road_feeds_failed" };
  return { ok: true, segments, points };
}

function buildRoadSectionPayload(idButurSection, roadData, now, pointsFeedUnavailableOrStale) {
  const segmentsResult = roadData?.segments;
  const pointsResult = roadData?.points;

  const row = segmentsResult?.ok ? segmentsResult.rows.find((r) => r.idButur === idButurSection.idButur) : null;
  const rawNotices = pointsResult?.ok ? pointsResult.points.filter((p) => p.idButur === idButurSection.idButur) : [];
  const notices = rawNotices.map((n) => ({ ...n, status: pointNoticeStatus(n.gildirTil, now) }));

  const exp = exportFreshness(segmentsResult?.feedDagsKeyrtUt ?? null, now);

  const base = {
    idButur: idButurSection.idButur,
    nameIs: idButurSection.nameIs,
    nameEn: idButurSection.nameEn,
    routeLengthM: idButurSection.routeLengthM,
    routeLengthFraction: idButurSection.routeLengthFraction,
    isEdgeSegment: idButurSection.isEdgeSegment,
  };

  if (!row || !row.found) {
    const category = classifySegment({ astandYfirbord: null, astandVidbotaruppl: null }, notices);
    return {
      ...base,
      segmentDataAvailable: false,
      category,
      positiveStyleEligible: false,
      notices: notices.map(buildNoticePayload),
      export: { dagsKeyrtUt: segmentsResult?.feedDagsKeyrtUt ?? null, ageMinutes: exp.ageMinutes, isStale: exp.isStale },
    };
  }

  const reg = segmentRegistrationFreshness(row.dagsSkrad, now);
  const category = row.ambiguous
    ? classifySegmentAmbiguous(row, notices)
    : classifySegment({ astandYfirbord: row.astandYfirbord, astandVidbotaruppl: row.astandVidbotaruppl }, notices);
  const positiveStyleEligible = isEligibleForPositiveStyle(category, {
    exportIsStale: exp.isStale,
    segmentRegistrationIsOld: reg.isOld,
    pointsFeedUnavailableOrStale,
  });

  return {
    ...base,
    segmentDataAvailable: true,
    ambiguous: !!row.ambiguous,
    category,
    positiveStyleEligible,
    astandYfirbord: row.astandYfirbord,
    astandVidbotaruppl: row.astandVidbotaruppl,
    astandLysing: row.astandLysing,
    astandLysingEn: row.astandLysingEn,
    export: { dagsKeyrtUt: row.dagsKeyrtUt, ageMinutes: exp.ageMinutes, isStale: exp.isStale },
    registration: { dagsSkrad: row.dagsSkrad, ageHours: reg.ageHours, isOld: reg.isOld },
    notices: notices.map(buildNoticePayload),
  };
}

// `forecastResult.points` is indexed to a FIXED canonical fetch order
// (so both directions of the same pair share one cache bucket); this maps
// it to the requested direction's own DISPLAY order (`displayPoints`,
// already direction-ordered by the caller) without a second fetch, by id
// -- never by position, since canonical and display order can differ.
// `chainageKm` (P4c, westfjords-batch pairs only -- absent/undefined for
// B<->H, which keeps its own existing fixed coverage text unchanged) is
// each point's own real planar distance from THIS request's own `from`,
// letting the UI compute the largest point-to-point gap generically for
// any pair, never a hardcoded per-pair table.
function buildForecastPayload(forecastResult, displayPoints, canonicalPoints, chainageKm) {
  if (!forecastResult.ok) {
    return { available: false, reason: forecastResult.reason, points: [] };
  }

  const canonicalIndexById = new Map(canonicalPoints.map((p, i) => [p.id, i]));

  const points = displayPoints.map((def) => {
    const i = canonicalIndexById.get(def.id);
    const validated = forecastResult.points[i];
    const approxDistanceFromStartKm = chainageKm ? chainageKm[def.id] : undefined;
    if (!validated || !validated.ok) {
      return {
        id: def.id, labelIs: def.labelIs, labelEn: def.labelEn,
        available: false, reason: validated?.reason ?? "missing_point",
        approxDistanceFromStartKm,
      };
    }
    return {
      id: def.id, labelIs: def.labelIs, labelEn: def.labelEn,
      available: true,
      requestedLat: def.lat, requestedLon: def.lon,
      returnedLatitude: validated.latitude, returnedLongitude: validated.longitude,
      elevation: validated.elevation,
      routeZ: def.nativeZ,
      approxDistanceFromStartKm,
      hours: validated.hours,
      series: validated.series,
    };
  });

  return {
    available: true,
    window: forecastResult.window,
    points,
    stale: !!forecastResult.stale,
    cacheAgeMs: forecastResult.cacheAgeMs ?? 0,
  };
}

export default async function handler(req, res) {
  try {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
    res.setHeader("Cache-Control", "no-store");

    if (req.method === "OPTIONS") return res.status(200).end();
    if (req.method !== "GET") return res.status(405).json({ error: "method_not_allowed" });

    const query = req.query && typeof req.query === "object" ? req.query : {};
    const from = typeof query.from === "string" ? query.from : null;
    const to = typeof query.to === "string" ? query.to : null;
    const clientGeometryId = typeof query.geometryId === "string" ? query.geometryId : null;
    const rawOption = typeof query.option === "string" ? query.option : null;

    if (!from || !to) {
      return res.status(400).json({ error: "missing_param", field: !from ? "from" : "to" });
    }
    if (!clientGeometryId) {
      return res.status(400).json({ error: "missing_param", field: "geometryId" });
    }
    // P5(a) — ring pairs require a valid south|north option, checked
    // before any network call; every other pair ignores `option` entirely
    // (same as the geometry handler does), never a new 400 for them.
    if (isRingOptionPair(from, to) && rawOption !== "south" && rawOption !== "north") {
      return res.status(400).json({ error: "invalid_option", field: "option" });
    }
    // Ticket #493 borgarnes-network -- same south|north option requirement
    // as the ring-options check above, checked before any network call.
    if (isBorgarnesRingPair(from, to) && rawOption !== "south" && rawOption !== "north") {
      return res.status(400).json({ error: "invalid_option", field: "option" });
    }
    // Ticket #493 network-connection -- mixed ring<->Westfjords pairs
    // require a valid via-baulan|via-hrutafjordur option, same convention
    // as the ring-options check above (checked before any network call).
    if (isMixedRingWestfjordsPair(from, to) && !isValidMixedOption(rawOption)) {
      return res.status(400).json({ error: "invalid_option", field: "option" });
    }
    // Ticket #493 akranes-network -- Akranes pairs require a valid
    // option too (south|north or via-baulan|via-hrutafjordur, depending
    // on destination kind), checked before any network call.
    if (isAkranesNetworkPair(from, to) && !isValidAkranesOption(from, to, rawOption)) {
      return res.status(400).json({ error: "invalid_option", field: "option" });
    }

    if (isBildudalurPair(from,to) && !isValidBildudalurOption(rawOption)) return res.status(400).json({error:"invalid_option",field:"option"});
    if (isKefPair(from,to) && !isValidKefOption(rawOption)) return res.status(400).json({error:"invalid_option",field:"option"});
    if (isVikPair(from,to) && !isValidVikOption(rawOption)) return res.status(400).json({error:"invalid_option",field:"option"});
    if (isGrindavikPair(from,to) && !isValidGrindavikOption(rawOption)) return res.status(400).json({error:"invalid_option",field:"option"});
    if (isKeflavikPair(from,to) && !isValidKeflavikOption(rawOption)) return res.status(400).json({error:"invalid_option",field:"option"});
    if (isHafnarfjordurPair(from,to) && !isValidHafnarfjordurOption(rawOption)) return res.status(400).json({error:"invalid_option",field:"option"});
    if (isKopavogurPair(from,to) && !isValidKopavogurOption(rawOption)) return res.status(400).json({error:"invalid_option",field:"option"});
    if (isMosfellsbaerPair(from,to) && !isValidMosfellsbaerOption(rawOption)) return res.status(400).json({error:"invalid_option",field:"option"});
    if (isLaugarvatnPair(from,to) && !isValidLaugarvatnOption(rawOption)) return res.status(400).json({error:"invalid_option",field:"option"});
    if (isFludirPair(from,to) && !isValidFludirOption(rawOption)) return res.status(400).json({error:"invalid_option",field:"option"});
    if (isThorlakshofnPair(from,to) && !isValidThorlakshofnOption(rawOption)) return res.status(400).json({error:"invalid_option",field:"option"});
    if (isHveragerdiPair(from,to) && !isValidHveragerdiOption(rawOption)) return res.status(400).json({error:"invalid_option",field:"option"});
    if (isHvolsvollurPair(from,to) && !isValidHvolsvollurOption(rawOption)) return res.status(400).json({error:"invalid_option",field:"option"});
    if (isSkaftafellPair(from,to) && !isValidSkaftafellOption(rawOption)) return res.status(400).json({error:"invalid_option",field:"option"});
    if (isKirkjubaejarklausturPair(from,to) && !isValidKirkjubaejarklausturOption(rawOption)) return res.status(400).json({error:"invalid_option",field:"option"});
    if (isHofnPair(from,to) && !isValidHofnOption(rawOption)) return res.status(400).json({error:"invalid_option",field:"option"});
    if (isDjupivogurPair(from,to) && !isValidDjupivogurOption(rawOption)) return res.status(400).json({error:"invalid_option",field:"option"});
    if (isFaskrudsfjordurPair(from,to) && !isValidFaskrudsfjordurOption(rawOption)) return res.status(400).json({error:"invalid_option",field:"option"});
    if (isReydarfjordurPair(from,to) && !isValidReydarfjordurOption(rawOption)) return res.status(400).json({error:"invalid_option",field:"option"});
    if (isEskifjordurPair(from,to) && !isValidEskifjordurOption(rawOption)) return res.status(400).json({error:"invalid_option",field:"option"});
    if (isNeskaupstadurPair(from,to) && !isValidNeskaupstadurOption(rawOption)) return res.status(400).json({error:"invalid_option",field:"option"});
    if (isVopnafjordurPair(from,to) && !isValidVopnafjordurOption(rawOption)) return res.status(400).json({error:"invalid_option",field:"option"});
    if (isThorshofnPair(from,to) && !isValidThorshofnOption(rawOption)) return res.status(400).json({error:"invalid_option",field:"option"});
    if (isRaufarhofnPair(from,to) && !isValidRaufarhofnOption(rawOption)) return res.status(400).json({error:"invalid_option",field:"option"});
    if (isKopaskerPair(from,to) && !isValidKopaskerOption(rawOption)) return res.status(400).json({error:"invalid_option",field:"option"});
    if (isReykjahlidPair(from,to) && !isValidReykjahlidOption(rawOption)) return res.status(400).json({error:"invalid_option",field:"option"});
    if (isHusavikPair(from,to) && !isValidHusavikOption(rawOption)) return res.status(400).json({error:"invalid_option",field:"option"});
    if (isAkureyriPair(from,to) && !isValidAkureyriOption(rawOption)) return res.status(400).json({error:"invalid_option",field:"option"});
    if (isDalvikPair(from,to) && !isValidDalvikOption(rawOption)) return res.status(400).json({error:"invalid_option",field:"option"});
    if (isOlafsfjordurPair(from,to) && !isValidOlafsfjordurOption(rawOption)) return res.status(400).json({error:"invalid_option",field:"option"});
    if (isSiglufjordurPair(from,to) && !isValidSiglufjordurOption(rawOption)) return res.status(400).json({error:"invalid_option",field:"option"});
    if (isVarmahlidPair(from,to) && !isValidVarmahlidOption(rawOption)) return res.status(400).json({error:"invalid_option",field:"option"});
    if (isSaudarkrokurPair(from,to) && !isValidSaudarkrokurOption(rawOption)) return res.status(400).json({error:"invalid_option",field:"option"});
    if (isSkagastrondPair(from,to) && !isValidSkagastrondOption(rawOption)) return res.status(400).json({error:"invalid_option",field:"option"});
    if (isBlonduosPair(from,to) && !isValidBlonduosOption(rawOption)) return res.status(400).json({error:"invalid_option",field:"option"});
    if (isHvammstangiPair(from,to) && !isValidHvammstangiOption(rawOption)) return res.status(400).json({error:"invalid_option",field:"option"});
    if (isDrangsnesPair(from,to) && !isValidDrangsnesOption(rawOption)) return res.status(400).json({error:"invalid_option",field:"option"});
    if (isReykholarPair(from,to) && !isValidReykholarOption(rawOption)) return res.status(400).json({error:"invalid_option",field:"option"});
    if (isThingeyriPair(from,to) && !isValidThingeyriOption(rawOption)) return res.status(400).json({error:"invalid_option",field:"option"});
    if (isBolungarvikPair(from,to) && !isValidBolungarvikOption(rawOption)) return res.status(400).json({error:"invalid_option",field:"option"});
    if (isSudavikPair(from,to) && !isValidSudavikOption(rawOption)) return res.status(400).json({error:"invalid_option",field:"option"});
    if (isSnaefellsnesPair(from,to) && !isValidSnaefellsnesOption(rawOption)) return res.status(400).json({error:"invalid_option",field:"option"});

    // Dispatch: B<->H keeps its own original, untouched resolver/cache
    // key; the six new westfjords-batch pairs use their own separate
    // resolver and a fixed per-unordered-pair cache key (P5b(i)). Neither
    // path duplicates the other's geometry-selection logic -- both call
    // the same underlying composeGeometryPath/combined-region-dataset
    // core, just via their own small resolver module.
    const isBudardalurHolmavik =
      from !== to && BUDARDALUR_HOLMAVIK_PLACE_IDS.includes(from) && BUDARDALUR_HOLMAVIK_PLACE_IDS.includes(to);
    let geo, cacheKey, canonicalPoints, displayPoints;
    if (isBudardalurHolmavik) {
      geo = resolveBudardalurHolmavikGeometry(from, to);
      cacheKey = BUDARDALUR_HOLMAVIK_CACHE_KEY;
      canonicalPoints = BUDARDALUR_HOLMAVIK_FORECAST_POINTS;
      displayPoints = geo.ok ? orderedForecastPoints(from) : [];
    } else if (isWestfjordsBatchPair(from, to)) {
      geo = resolveWestfjordsBatchGeometry(from, to);
      cacheKey = westfjordsBatchCacheKey(from, to);
      if (geo.ok) {
        const [canonicalFrom, canonicalTo] = [from, to].sort();
        const canonicalGeo = from === canonicalFrom ? geo : resolveWestfjordsBatchGeometry(canonicalFrom, canonicalTo);
        canonicalPoints = westfjordsBatchForecastPoints(canonicalGeo.pointIds);
        displayPoints = westfjordsBatchForecastPoints(geo.pointIds);
      }
    } else if (isWestfjordsCompletionPair(from, to)) {
      geo = resolveWestfjordsCompletionGeometry(from, to);
      cacheKey = westfjordsCompletionCacheKey(from, to);
      if (geo.ok) {
        const [canonicalFrom, canonicalTo] = [from, to].sort();
        const canonicalGeo = from === canonicalFrom ? geo : resolveWestfjordsCompletionGeometry(canonicalFrom, canonicalTo);
        canonicalPoints = westfjordsCompletionForecastPoints(canonicalGeo.pointIds);
        displayPoints = westfjordsCompletionForecastPoints(geo.pointIds);
      }
    } else if (isRingOptionPair(from, to)) {
      // P6(a) — no reverse-sharing for ring variants: each direction is
      // its own single-flight bucket, so canonical fetch order and
      // display order are simply the same (never a cross-direction
      // canonical remap like the Westfjords modules use).
      geo = resolveRingOptionGeometry(from, to, rawOption);
      if (geo.ok) {
        cacheKey = ringOptionCacheKey(from, to, rawOption, geo.geometryId);
        canonicalPoints = ringOptionForecastPoints(geo.pointIds);
        displayPoints = canonicalPoints;
      }
    } else if (isBorgarnesRingPair(from, to)) {
      // Same "no reverse-sharing" convention as the ring-options branch
      // above: each direction is its own single-flight bucket, so
      // canonical fetch order and display order are simply the same.
      geo = resolveBorgarnesRingGeometry(from, to, rawOption);
      if (geo.ok) {
        cacheKey = borgarnesRingCacheKey(from, to, rawOption, geo.geometryId);
        canonicalPoints = borgarnesRingForecastPoints(geo.pointIds);
        displayPoints = canonicalPoints;
      }
    } else if (isBildudalurPair(from,to)) {
      geo = resolveBildudalurGeometry(from,to,rawOption);
      if(geo.ok) {
        cacheKey = `winter-route-data:bildudalur:${from}|${to}|${rawOption}|${geo.geometryId}`;
        displayPoints = bildudalurForecastPoints(geo.pointIds);
        canonicalPoints = [...displayPoints].sort((a,b)=>a.id.localeCompare(b.id));
      }
    } else if (isKefPair(from,to)) {
      geo = resolveKefGeometry(from,to,rawOption);
      if(geo.ok) {
        cacheKey = `winter-route-data:kef:${from}|${to}|${rawOption}|${geo.geometryId}`;
        displayPoints = kefForecastPoints(geo.pointIds,from,to);
        canonicalPoints = [...displayPoints].sort((a,b)=>a.id.localeCompare(b.id));
      }
    } else if (isVikPair(from,to)) {
      geo = resolveVikGeometry(from,to,rawOption);
      if(geo.ok) {
        cacheKey = `winter-route-data:vik:${from}|${to}|${rawOption}|${geo.geometryId}`;
        displayPoints = vikForecastPoints(geo.pointIds,from,to);
        canonicalPoints = [...displayPoints].sort((a,b)=>a.id.localeCompare(b.id));
      }
    } else if (isGrindavikPair(from,to)) {
      geo = resolveGrindavikGeometry(from,to,rawOption);
      if(geo.ok) {
        cacheKey = `winter-route-data:grindavik:${from}|${to}|${rawOption}|${geo.geometryId}`;
        displayPoints = grindavikForecastPoints(geo.pointIds,from,to);
        canonicalPoints = [...displayPoints].sort((a,b)=>a.id.localeCompare(b.id));
      }
    } else if (isKeflavikPair(from,to)) {
      geo = resolveKeflavikGeometry(from,to,rawOption);
      if(geo.ok) {
        cacheKey = `winter-route-data:keflavik:${from}|${to}|${rawOption}|${geo.geometryId}`;
        displayPoints = keflavikForecastPoints(geo.pointIds,from,to);
        canonicalPoints = [...displayPoints].sort((a,b)=>a.id.localeCompare(b.id));
      }
    } else if (isHafnarfjordurPair(from,to)) {
      geo = resolveHafnarfjordurGeometry(from,to,rawOption);
      if(geo.ok) {
        cacheKey = `winter-route-data:hafnarfjordur:${from}|${to}|${rawOption}|${geo.geometryId}`;
        displayPoints = hafnarfjordurForecastPoints(geo.pointIds,from,to);
        canonicalPoints = [...displayPoints].sort((a,b)=>a.id.localeCompare(b.id));
      }
    } else if (isKopavogurPair(from,to)) {
      geo = resolveKopavogurGeometry(from,to,rawOption);
      if(geo.ok) {
        cacheKey = `winter-route-data:kopavogur:${from}|${to}|${rawOption}|${geo.geometryId}`;
        displayPoints = kopavogurForecastPoints(geo.pointIds,from,to);
        canonicalPoints = [...displayPoints].sort((a,b)=>a.id.localeCompare(b.id));
      }
    } else if (isMosfellsbaerPair(from,to)) {
      geo = resolveMosfellsbaerGeometry(from,to,rawOption);
      if(geo.ok) {
        cacheKey = `winter-route-data:mosfellsbaer:${from}|${to}|${rawOption}|${geo.geometryId}`;
        displayPoints = mosfellsbaerForecastPoints(geo.pointIds,from,to);
        canonicalPoints = [...displayPoints].sort((a,b)=>a.id.localeCompare(b.id));
      }
    } else if (isLaugarvatnPair(from,to)) {
      geo = resolveLaugarvatnGeometry(from,to,rawOption);
      if(geo.ok) {
        cacheKey = `winter-route-data:laugarvatn:${from}|${to}|${rawOption}|${geo.geometryId}`;
        displayPoints = laugarvatnForecastPoints(geo.pointIds,from,to);
        canonicalPoints = [...displayPoints].sort((a,b)=>a.id.localeCompare(b.id));
      }
    } else if (isFludirPair(from,to)) {
      geo = resolveFludirGeometry(from,to,rawOption);
      if(geo.ok) {
        cacheKey = `winter-route-data:fludir:${from}|${to}|${rawOption}|${geo.geometryId}`;
        displayPoints = fludirForecastPoints(geo.pointIds,from,to);
        canonicalPoints = [...displayPoints].sort((a,b)=>a.id.localeCompare(b.id));
      }
    } else if (isThorlakshofnPair(from,to)) {
      geo = resolveThorlakshofnGeometry(from,to,rawOption);
      if(geo.ok) {
        cacheKey = `winter-route-data:thorlakshofn:${from}|${to}|${rawOption}|${geo.geometryId}`;
        displayPoints = thorlakshofnForecastPoints(geo.pointIds,from,to);
        canonicalPoints = [...displayPoints].sort((a,b)=>a.id.localeCompare(b.id));
      }
    } else if (isHveragerdiPair(from,to)) {
      geo = resolveHveragerdiGeometry(from,to,rawOption);
      if(geo.ok) {
        cacheKey = `winter-route-data:hveragerdi:${from}|${to}|${rawOption}|${geo.geometryId}`;
        displayPoints = hveragerdiForecastPoints(geo.pointIds,from,to);
        canonicalPoints = [...displayPoints].sort((a,b)=>a.id.localeCompare(b.id));
      }
    } else if (isHvolsvollurPair(from,to)) {
      geo = resolveHvolsvollurGeometry(from,to,rawOption);
      if(geo.ok) {
        cacheKey = `winter-route-data:hvolsvollur:${from}|${to}|${rawOption}|${geo.geometryId}`;
        displayPoints = hvolsvollurForecastPoints(geo.pointIds,from,to);
        canonicalPoints = [...displayPoints].sort((a,b)=>a.id.localeCompare(b.id));
      }
    } else if (isSkaftafellPair(from,to)) {
      geo = resolveSkaftafellGeometry(from,to,rawOption);
      if(geo.ok) {
        cacheKey = `winter-route-data:skaftafell:${from}|${to}|${rawOption}|${geo.geometryId}`;
        displayPoints = skaftafellForecastPoints(geo.pointIds,from,to);
        canonicalPoints = [...displayPoints].sort((a,b)=>a.id.localeCompare(b.id));
      }
    } else if (isKirkjubaejarklausturPair(from,to)) {
      geo = resolveKirkjubaejarklausturGeometry(from,to,rawOption);
      if(geo.ok) {
        cacheKey = `winter-route-data:kirkjubaejarklaustur:${from}|${to}|${rawOption}|${geo.geometryId}`;
        displayPoints = kirkjubaejarklausturForecastPoints(geo.pointIds,from,to);
        canonicalPoints = [...displayPoints].sort((a,b)=>a.id.localeCompare(b.id));
      }
    } else if (isHofnPair(from,to)) {
      geo = resolveHofnGeometry(from,to,rawOption);
      if(geo.ok) {
        cacheKey = `winter-route-data:hofn:${from}|${to}|${rawOption}|${geo.geometryId}`;
        displayPoints = hofnForecastPoints(geo.pointIds,from);
        canonicalPoints = [...displayPoints].sort((a,b)=>a.id.localeCompare(b.id));
      }
    } else if (isDjupivogurPair(from,to)) {
      geo = resolveDjupivogurGeometry(from,to,rawOption);
      if(geo.ok) {
        cacheKey = `winter-route-data:djupivogur:${from}|${to}|${rawOption}|${geo.geometryId}`;
        displayPoints = djupivogurForecastPoints(geo.pointIds,from);
        canonicalPoints = [...displayPoints].sort((a,b)=>a.id.localeCompare(b.id));
      }
    } else if (isFaskrudsfjordurPair(from,to)) {
      geo = resolveFaskrudsfjordurGeometry(from,to,rawOption);
      if(geo.ok) {
        cacheKey = `winter-route-data:faskrudsfjordur:${from}|${to}|${rawOption}|${geo.geometryId}`;
        displayPoints = faskrudsfjordurForecastPoints(geo.pointIds,from);
        canonicalPoints = [...displayPoints].sort((a,b)=>a.id.localeCompare(b.id));
      }
    } else if (isReydarfjordurPair(from,to)) {
      geo = resolveReydarfjordurGeometry(from,to,rawOption);
      if(geo.ok) {
        cacheKey = `winter-route-data:reydarfjordur:${from}|${to}|${rawOption}|${geo.geometryId}`;
        displayPoints = reydarfjordurForecastPoints(geo.pointIds,from,to);
        canonicalPoints = [...displayPoints].sort((a,b)=>a.id.localeCompare(b.id));
      }
    } else if (isEskifjordurPair(from,to)) {
      geo = resolveEskifjordurGeometry(from,to,rawOption);
      if(geo.ok) {
        cacheKey = `winter-route-data:eskifjordur:${from}|${to}|${rawOption}|${geo.geometryId}`;
        displayPoints = eskifjordurForecastPoints(geo.pointIds);
        canonicalPoints = [...displayPoints].sort((a,b)=>a.id.localeCompare(b.id));
      }
    } else if (isNeskaupstadurPair(from,to)) {
      geo = resolveNeskaupstadurGeometry(from,to,rawOption);
      if(geo.ok) {
        cacheKey = `winter-route-data:neskaupstadur:${from}|${to}|${rawOption}|${geo.geometryId}`;
        displayPoints = neskaupstadurForecastPoints(geo.pointIds);
        canonicalPoints = [...displayPoints].sort((a,b)=>a.id.localeCompare(b.id));
      }
    } else if (isVopnafjordurPair(from,to)) {
      geo = resolveVopnafjordurGeometry(from,to,rawOption);
      if(geo.ok) {
        cacheKey = `winter-route-data:vopnafjordur:${from}|${to}|${rawOption}|${geo.geometryId}`;
        displayPoints = vopnafjordurForecastPoints(geo.pointIds);
        canonicalPoints = [...displayPoints].sort((a,b)=>a.id.localeCompare(b.id));
      }
    } else if (isThorshofnPair(from,to)) {
      geo = resolveThorshofnGeometry(from,to,rawOption);
      if(geo.ok) {
        cacheKey = `winter-route-data:thorshofn:${from}|${to}|${rawOption}|${geo.geometryId}`;
        displayPoints = thorshofnForecastPoints(geo.pointIds);
        canonicalPoints = [...displayPoints].sort((a,b)=>a.id.localeCompare(b.id));
      }
    } else if (isRaufarhofnPair(from,to)) {
      geo = resolveRaufarhofnGeometry(from,to,rawOption);
      if(geo.ok) {
        cacheKey = `winter-route-data:raufarhofn:${from}|${to}|${rawOption}|${geo.geometryId}`;
        displayPoints = raufarhofnForecastPoints(geo.pointIds);
        canonicalPoints = [...displayPoints].sort((a,b)=>a.id.localeCompare(b.id));
      }
    } else if (isKopaskerPair(from,to)) {
      geo = resolveKopaskerGeometry(from,to,rawOption);
      if(geo.ok) {
        cacheKey = `winter-route-data:kopasker:${from}|${to}|${rawOption}|${geo.geometryId}`;
        displayPoints = kopaskerForecastPoints(geo.pointIds);
        canonicalPoints = [...displayPoints].sort((a,b)=>a.id.localeCompare(b.id));
      }
    } else if (isReykjahlidPair(from,to)) {
      geo = resolveReykjahlidGeometry(from,to,rawOption);
      if(geo.ok) {
        cacheKey = `winter-route-data:reykjahlid:${from}|${to}|${rawOption}|${geo.geometryId}`;
        displayPoints = reykjahlidForecastPoints(geo.pointIds);
        canonicalPoints = [...displayPoints].sort((a,b)=>a.id.localeCompare(b.id));
      }
    } else if (isHusavikPair(from,to)) {
      geo = resolveHusavikGeometry(from,to,rawOption);
      if(geo.ok) {
        cacheKey = `winter-route-data:husavik:${from}|${to}|${rawOption}|${geo.geometryId}`;
        displayPoints = husavikForecastPoints(geo.pointIds);
        canonicalPoints = [...displayPoints].sort((a,b)=>a.id.localeCompare(b.id));
      }
    } else if (isAkureyriPair(from,to)) {
      geo = resolveAkureyriGeometry(from,to,rawOption);
      if(geo.ok) {
        cacheKey = `winter-route-data:akureyri:${from}|${to}|${rawOption}|${geo.geometryId}`;
        displayPoints = akureyriForecastPoints(geo.pointIds);
        canonicalPoints = [...displayPoints].sort((a,b)=>a.id.localeCompare(b.id));
      }
    } else if (isDalvikPair(from,to)) {
      geo = resolveDalvikGeometry(from,to,rawOption);
      if(geo.ok) {
        cacheKey = `winter-route-data:dalvik:${from}|${to}|${rawOption}|${geo.geometryId}`;
        displayPoints = dalvikForecastPoints(geo.pointIds);
        canonicalPoints = [...displayPoints].sort((a,b)=>a.id.localeCompare(b.id));
      }
    } else if (isOlafsfjordurPair(from,to)) {
      geo = resolveOlafsfjordurGeometry(from,to,rawOption);
      if(geo.ok) {
        cacheKey = `winter-route-data:olafsfjordur:${from}|${to}|${rawOption}|${geo.geometryId}`;
        displayPoints = olafsfjordurForecastPoints(geo.pointIds);
        canonicalPoints = [...displayPoints].sort((a,b)=>a.id.localeCompare(b.id));
      }
    } else if (isSiglufjordurPair(from,to)) {
      geo = resolveSiglufjordurGeometry(from,to,rawOption);
      if(geo.ok) {
        cacheKey = `winter-route-data:siglufjordur:${from}|${to}|${rawOption}|${geo.geometryId}`;
        displayPoints = siglufjordurForecastPoints(geo.pointIds);
        canonicalPoints = [...displayPoints].sort((a,b)=>a.id.localeCompare(b.id));
      }
    } else if (isVarmahlidPair(from,to)) {
      geo = resolveVarmahlidGeometry(from,to,rawOption);
      if(geo.ok) {
        cacheKey = `winter-route-data:varmahlid:${from}|${to}|${rawOption}|${geo.geometryId}`;
        displayPoints = varmahlidForecastPoints(geo.pointIds, from === "saudarkrokur" || to === "saudarkrokur");
        canonicalPoints = [...displayPoints].sort((a,b)=>a.id.localeCompare(b.id));
      }
    } else if (isSaudarkrokurPair(from,to)) {
      geo = resolveSaudarkrokurGeometry(from,to,rawOption);
      if(geo.ok) {
        cacheKey = `winter-route-data:saudarkrokur:${from}|${to}|${rawOption}|${geo.geometryId}`;
        displayPoints = saudarkrokurForecastPoints(geo.pointIds);
        canonicalPoints = [...displayPoints].sort((a,b)=>a.id.localeCompare(b.id));
      }
    } else if (isSkagastrondPair(from,to)) {
      geo = resolveSkagastrondGeometry(from,to,rawOption);
      if(geo.ok) {
        cacheKey = `winter-route-data:skagastrond:${from}|${to}|${rawOption}|${geo.geometryId}`;
        displayPoints = skagastrondForecastPoints(geo.pointIds);
        canonicalPoints = [...displayPoints].sort((a,b)=>a.id.localeCompare(b.id));
      }
    } else if (isBlonduosPair(from,to)) {
      geo = resolveBlonduosGeometry(from,to,rawOption);
      if(geo.ok) {
        cacheKey = `winter-route-data:blonduos:${from}|${to}|${rawOption}|${geo.geometryId}`;
        displayPoints = blonduosForecastPoints(geo.pointIds);
        canonicalPoints = [...displayPoints].sort((a,b)=>a.id.localeCompare(b.id));
      }
    } else if (isHvammstangiPair(from,to)) {
      geo = resolveHvammstangiGeometry(from,to,rawOption);
      if(geo.ok) {
        cacheKey = `winter-route-data:hvammstangi:${from}|${to}|${rawOption}|${geo.geometryId}`;
        displayPoints = hvammstangiForecastPoints(geo.pointIds);
        canonicalPoints = [...displayPoints].sort((a,b)=>a.id.localeCompare(b.id));
      }
    } else if (isDrangsnesPair(from,to)) {
      geo = resolveDrangsnesGeometry(from,to,rawOption);
      if(geo.ok) {
        cacheKey = `winter-route-data:drangsnes:${from}|${to}|${rawOption}|${geo.geometryId}`;
        displayPoints = drangsnesForecastPoints(geo.pointIds);
        canonicalPoints = [...displayPoints].sort((a,b)=>a.id.localeCompare(b.id));
      }
    } else if (isReykholarPair(from,to)) {
      geo = resolveReykholarGeometry(from,to,rawOption);
      if(geo.ok) {
        cacheKey = `winter-route-data:reykholar:${from}|${to}|${rawOption}|${geo.geometryId}`;
        displayPoints = reykholarForecastPoints(geo.pointIds);
        canonicalPoints = [...displayPoints].sort((a,b)=>a.id.localeCompare(b.id));
      }
    } else if (isThingeyriPair(from,to)) {
      geo = resolveThingeyriGeometry(from,to,rawOption);
      if(geo.ok) {
        cacheKey = `winter-route-data:thingeyri:${from}|${to}|${rawOption}|${geo.geometryId}`;
        displayPoints = thingeyriForecastPoints(geo.pointIds);
        canonicalPoints = [...displayPoints].sort((a,b)=>a.id.localeCompare(b.id));
      }
    } else if (isBolungarvikPair(from,to)) {
      geo = resolveBolungarvikGeometry(from,to,rawOption);
      if(geo.ok) {
        cacheKey = `winter-route-data:bolungarvik:${from}|${to}|${rawOption}|${geo.geometryId}`;
        displayPoints = bolungarvikForecastPoints(geo.pointIds);
        canonicalPoints = [...displayPoints].sort((a,b)=>a.id.localeCompare(b.id));
      }
    } else if (isSudavikPair(from,to)) {
      geo = resolveSudavikGeometry(from,to,rawOption);
      if(geo.ok) {
        cacheKey = `winter-route-data:sudavik:${from}|${to}|${rawOption}|${geo.geometryId}`;
        displayPoints = sudavikForecastPoints(geo.pointIds);
        canonicalPoints = [...displayPoints].sort((a,b)=>a.id.localeCompare(b.id));
      }
    } else if (isSnaefellsnesPair(from,to)) {
      geo = resolveSnaefellsnesGeometry(from,to,rawOption);
      if(geo.ok) {
        cacheKey = `winter-route-data:snaefellsnes:${from}|${to}|${rawOption}|${geo.geometryId}`;
        displayPoints = snaefellsnesForecastPoints(geo.pointIds);
        canonicalPoints = [...displayPoints].sort((a,b)=>a.id.localeCompare(b.id));
      }
    } else if (isAkranesNetworkPair(from, to)) {
      // Same "no reverse-sharing" convention as the ring-options/
      // borgarnes-ring branches above.
      geo = resolveAkranesNetworkGeometry(from, to, rawOption);
      if (geo.ok) {
        cacheKey = akranesNetworkCacheKey(from, to, rawOption, geo.geometryId);
        canonicalPoints = akranesNetworkForecastPoints(geo.pointIds, geo.kind);
        displayPoints = canonicalPoints;
      }
    } else if (isRingCompletionPair(from, to)) {
      // P4 — `option` (stray or valid-looking) is simply ignored for
      // these pairs, exactly like the geometry handler's own plain
      // branch; no reverse-sharing here either (own direction-specific
      // bucket, same convention as ring-options).
      geo = resolveRingCompletionGeometry(from, to);
      if (geo.ok) {
        cacheKey = ringCompletionCacheKey(from, to, geo.geometryId, geo.datasetVersion);
        canonicalPoints = ringCompletionForecastPoints(geo.pointIds);
        displayPoints = canonicalPoints;
      }
    } else if (isBridgePair(from, to)) {
      // I4 -- direction-independent cache bucket (both directions share
      // ONE upstream fetch), same canonical-reorder technique as the
      // Westfjords modules above: the canonical direction is the
      // alphabetically-sorted pair, never the requested direction, so a
      // cold forward request and a concurrent cold reverse request for
      // the same underlying data share one single-flight fetch.
      geo = resolveBridgeGeometry(from, to);
      if (geo.ok) {
        cacheKey = bridgeCacheKey(geo.datasetVersion, geo.regionVersion, geo.bridgeVersion);
        const [canonicalFrom, canonicalTo] = [from, to].sort();
        const canonicalGeo = from === canonicalFrom ? geo : resolveBridgeGeometry(canonicalFrom, canonicalTo);
        canonicalPoints = bridgeForecastPoints(canonicalGeo.pointIds);
        displayPoints = bridgeForecastPoints(geo.pointIds);
      }
    } else if (isMixedRingWestfjordsPair(from, to)) {
      geo = resolveMixedRingWestfjordsGeometry(from, to, rawOption);
      if (geo.ok) {
        cacheKey = mixedCacheKey(rawOption, geo.pointIds, geo.idButurList, geo.datasetVersion, geo.regionVersion, geo.junctionVersion);
        // F1 fix (result-review.md umferð 1) -- canonicalPoints must be a
        // FIXED, direction-independent order (same convention every
        // sibling module's own [from,to].sort()-style canonical reorder
        // uses), never the requested direction's own travel order:
        // mixedCacheKey shares one bucket between both directions when
        // their real point SETS match, so the upstream forecast fetch
        // that actually ran may have been for the OTHER direction's own
        // travel order. buildForecastPayload already looks up by id
        // (canonicalIndexById), so sorting canonicalPoints here (and
        // only here) makes that id-based lookup correct regardless of
        // which direction's request originally populated the shared
        // bucket. displayPoints keeps the real requested travel order.
        canonicalPoints = mixedForecastPoints([...geo.pointIds].sort());
        displayPoints = mixedForecastPoints(geo.pointIds);
      }
    } else {
      return res.status(400).json({ error: "unsupported", reason: "unsupported_pair" });
    }

    if (!geo.ok) {
      return res.status(400).json({ error: "unsupported", reason: geo.reason });
    }

    // P5(d) — never trust a client-supplied geometryId blindly: it must
    // match what this handler independently (re-)computes from the real
    // geometry core, every request.
    if (geo.geometryId !== clientGeometryId) {
      return res.status(400).json({ error: "geometry_mismatch" });
    }

    const now = new Date();

    const [roadData, forecastResult] = await Promise.all([
      getRoadData(() => fetchCombinedRoadData(geo.idButurList), { routeId: cacheKey }),
      getForecastData(
        () => fetchWinterRouteForecast({ now, fetchOptions: UPSTREAM_FETCH_OPTIONS, forecastPoints: canonicalPoints }),
        { routeId: cacheKey }
      ),
    ]);

    const pointsFeedUnavailableOrStale = computePointsFeedUnavailableOrStale(roadData.ok ? roadData.points : null, now);

    const roadSections = geo.idButurSections.map((section) =>
      buildRoadSectionPayload(section, roadData.ok ? roadData : null, now, pointsFeedUnavailableOrStale)
    );

    return res.status(200).json({
      from,
      to,
      geometryId: geo.geometryId,
      // P5(d): exactly one of regionVersion (Westfjords), selectedOption+
      // datasetVersion+policyVersion (ring), or datasetVersion alone
      // (ring-completion) is ever present for every PRE-EXISTING pair —
      // the other resolvers' own results never set the other shapes'
      // fields, and JSON.stringify omits undefined keys, so no
      // conditional branching was ever needed here.
      // Ticket #493 bridge-implementation -- the one deliberate
      // exception: the bridge pair's `geo` carries BOTH regionVersion
      // AND datasetVersion together, plus bridgeVersion, by design (the
      // new 4th identity kind, I1/I3) -- this is the only resolver that
      // ever sets `bridgeVersion`, so it stays `undefined` (omitted) for
      // every other pair exactly as before.
      // Ticket #493 network-connection -- the mixed ring<->Westfjords
      // pairs are a 5th identity shape: datasetVersion+regionVersion+
      // policyVersion+selectedOption together, plus a new junctionVersion
      // (which junction -- Baulan/Hrútafjörður -- the chosen option used).
      // Ticket #493 akranes-network -- a 6th identity shape, adding
      // `akranesRegionVersion` (only this resolver's own result ever sets
      // it) on top of the same datasetVersion/policyVersion/
      // selectedOption/junctionVersion fields; `regionVersion` (the
      // Westfjords one) is also present only for Akranes<->Westfjords
      // pairs, same field already used by the mixed-pair shape above.
      regionVersion: geo.regionVersion,
      selectedOption: geo.selectedOption,
      datasetVersion: geo.datasetVersion,
      policyVersion: geo.policyVersion,
      bridgeVersion: geo.bridgeVersion,
      junctionVersion: geo.junctionVersion,
      akranesRegionVersion: geo.akranesRegionVersion,
      snaefellsnesRegionVersion: geo.snaefellsnesRegionVersion,
      sudavikVersion: geo.sudavikVersion,
      bolungarvikVersion: geo.bolungarvikVersion,
      bildudalurVersion: geo.bildudalurVersion,
      kefVersion: geo.kefVersion,
      vikVersion: geo.vikVersion,
      grindavikVersion: geo.grindavikVersion,
      keflavikVersion: geo.keflavikVersion,
      hafnarfjordurVersion: geo.hafnarfjordurVersion,
      kopavogurVersion: geo.kopavogurVersion,
      mosfellsbaerVersion: geo.mosfellsbaerVersion,
      laugarvatnVersion: geo.laugarvatnVersion,
      fludirVersion: geo.fludirVersion,
      thorlakshofnVersion: geo.thorlakshofnVersion,
      hveragerdiVersion: geo.hveragerdiVersion,
      hvolsvollurVersion: geo.hvolsvollurVersion,
      skaftafellVersion: geo.skaftafellVersion,
      kirkjubaejarklausturVersion: geo.kirkjubaejarklausturVersion,
      hofnVersion: geo.hofnVersion,
      djupivogurVersion: geo.djupivogurVersion,
      faskrudsfjordurVersion: geo.faskrudsfjordurVersion,
      reydarfjordurVersion: geo.reydarfjordurVersion,
      eskifjordurVersion: geo.eskifjordurVersion,
      neskaupstadurVersion: geo.neskaupstadurVersion,
      vopnafjordurVersion: geo.vopnafjordurVersion,
      thorshofnVersion: geo.thorshofnVersion,
      raufarhofnVersion: geo.raufarhofnVersion,
      kopaskerVersion: geo.kopaskerVersion,
      reykjahlidVersion: geo.reykjahlidVersion,
      husavikVersion: geo.husavikVersion,
      akureyriVersion: geo.akureyriVersion,
      dalvikVersion: geo.dalvikVersion,
      olafsfjordurVersion: geo.olafsfjordurVersion,
      siglufjordurVersion: geo.siglufjordurVersion,
      varmahlidVersion: geo.varmahlidVersion,
      saudarkrokurVersion: geo.saudarkrokurVersion,
      skagastrondVersion: geo.skagastrondVersion,
      blonduosVersion: geo.blonduosVersion,
      hvammstangiVersion: geo.hvammstangiVersion,
      drangsnesVersion: geo.drangsnesVersion,
      reykholarVersion: geo.reykholarVersion,
      thingeyriVersion: geo.thingeyriVersion,
      routeLengthM: geo.lengthM,
      unmappedLengthM: geo.unmappedLengthM ?? 0,
      generatedAt: now.toISOString(),
      roadSections,
      roadMeta: {
        available: !!roadData.ok,
        stale: !!roadData.stale,
        cacheAgeMs: roadData.cacheAgeMs ?? 0,
        segmentsAvailable: !!roadData?.segments?.ok,
        pointsAvailable: !!roadData?.points?.ok,
        pointsFeedUnavailableOrStale,
      },
      forecast: buildForecastPayload(forecastResult, displayPoints, canonicalPoints, geo.pointChainageKm),
    });
  } catch {
    // Never the raw error/message/stack — same discipline as
    // api/winter-route.js's own catch-all.
    console.error("winter-route-data: handler error");
    res.setHeader("Cache-Control", "no-store");
    return res.status(502).json({ error: "winter_route_error" });
  }
}
