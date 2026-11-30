// api/_lib/winterRoute/roadFetch.js
//
// Ticket #486 — fetches and filters Vegagerðin's two fixed road-condition
// feeds to exactly our 13 IDBUTUR. Deliberately returns raw-ish field
// values (never interprets a code here — see roadConditionCodes.js) and
// never carries Aths/AthsEn at all (S2 decision (a): not displayed, so they
// are dropped here, at the earliest possible point, rather than filtered
// out only at render time).

import { fetchJsonBounded } from "./boundedFetch.js";
import { WINTER_ROUTE_IDBUTUR_LIST } from "./segments.js";
import { categorizeAstandYfirbord, categorizeAstandVidbotaruppl, SEGMENT_CATEGORY } from "./roadConditionCodes.js";

export const FAERD_URL = "https://gagnaveita.vegagerdin.is/api/faerd2017_1";
export const FAERDPUNKTAR_URL = "https://gagnaveita.vegagerdin.is/api/faerdpunktar2017_1";

const MAX_TEXT_FIELD_LENGTH = 300;

function truncatedText(value) {
  return typeof value === "string" ? value.slice(0, MAX_TEXT_FIELD_LENGTH) : null;
}

// S5(d)/R2 correction: retained samples carry IDBUTUR/IDPUNKTUR as a
// float with a trailing .0 (e.g. 252090037.0) — JS numbers have no
// separate integer type, so that value IS already an integer and
// Number.isInteger() accepts it. A GENUINE fraction (e.g. 252090037.4,
// seen in Jonesy's attack sample) must be rejected outright, never rounded
// into matching a real segment — rounding previously let a malformed value
// silently collide with a real IDBUTUR.
export function normalizeIdButur(value) {
  if (typeof value === "number" && Number.isInteger(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const n = Number(value);
    return Number.isInteger(n) ? n : null;
  }
  return null;
}

function normalizeConditionFields(row) {
  return {
    astandYfirbord: typeof row.AstandYfirbord === "string" ? row.AstandYfirbord : null,
    astandVidbotaruppl: typeof row.AstandVidbotaruppl === "string" ? row.AstandVidbotaruppl : null,
    astandLysing: truncatedText(row.AstandLysing),
    astandLysingEn: truncatedText(row.AstandLysingEn),
    dagsSkrad: typeof row.DagsSkrad === "string" ? row.DagsSkrad : null,
    dagsKeyrtUt: typeof row.DagsKeyrtUt === "string" ? row.DagsKeyrtUt : null,
  };
}

// Ticket #492, route-map, Q1 -- a deliberately generous Iceland bounding
// frame, used only to sanity-check the upstream feed's own raw WGS84
// Breidd/Lengd fields before trusting them (never to "correct" a bad
// value, only to decide whether to pass it through at all). Same numeric
// frame as the frontend's own independent copy in
// src/lib/winterRouteProjection.js (that file validates a DIFFERENT
// thing -- its own EPSG:3057 reverse-projection output -- so the two
// copies are not shared code across the api/<->src boundary, just
// deliberately the same real-world frame).
const ICELAND_LAT_MIN = 62;
const ICELAND_LAT_MAX = 68;
const ICELAND_LON_MIN = -26;
const ICELAND_LON_MAX = -11;

function finiteIcelandLatLon(lat, lon) {
  if (typeof lat !== "number" || !Number.isFinite(lat)) return null;
  if (typeof lon !== "number" || !Number.isFinite(lon)) return null;
  if (lat < ICELAND_LAT_MIN || lat > ICELAND_LAT_MAX) return null;
  if (lon < ICELAND_LON_MIN || lon > ICELAND_LON_MAX) return null;
  return { lat, lon };
}

function rowIsClosed(fields) {
  return (
    categorizeAstandYfirbord(fields.astandYfirbord) === SEGMENT_CATEGORY.CLOSED ||
    categorizeAstandVidbotaruppl(fields.astandVidbotaruppl) === SEGMENT_CATEGORY.CLOSED
  );
}

// Ticket #491 — `idButurList` is now a parameter (defaulting to the
// unchanged Vík list) rather than a hardcoded module import, so the same
// function serves any allowlisted route's own fixed IDBUTUR set without
// ever mixing one route's rows into another's response (every existing
// call site/test omits this argument and keeps getting Vík's 13 — no
// behaviour change for Vík).
export async function fetchRoadSegments(idButurList = WINTER_ROUTE_IDBUTUR_LIST, fetchOptions) {
  const result = await fetchJsonBounded(FAERD_URL, fetchOptions);
  if (!result.ok) return result;
  if (!Array.isArray(result.data)) return { ok: false, reason: "invalid_shape" };

  // R2: group ALL rows per id first — a duplicate/contradictory IDBUTUR
  // must never resolve to whichever row happened to appear first.
  const groups = new Map();
  for (const row of result.data) {
    const id = normalizeIdButur(row?.IdButur);
    if (id == null) continue;
    if (!groups.has(id)) groups.set(id, []);
    groups.get(id).push(row);
  }

  const rows = idButurList.map((id) => {
    const group = groups.get(id);
    if (!group || group.length === 0) return { idButur: id, found: false };

    const candidates = group.map(normalizeConditionFields);
    const distinctConditionKeys = new Set(candidates.map((c) => `${c.astandYfirbord}\u0000${c.astandVidbotaruppl}`));

    if (distinctConditionKeys.size <= 1) {
      // Either one row, or several rows that all agree — not a real
      // contradiction, use the first as-is.
      return { idButur: id, found: true, ambiguous: false, ...candidates[0] };
    }

    // Genuinely contradictory duplicate rows for the same IDBUTUR (e.g.
    // GREIDFAERT and LOKAD both present). A known closure among the
    // duplicates is preserved/prioritized rather than hidden under
    // "unknown" (Ripley's final decision on R2) — any other disagreement
    // without a closure present becomes unknown, with no positive style.
    const closedCandidate = candidates.find(rowIsClosed);
    const representative = closedCandidate ?? candidates[0];

    return {
      idButur: id,
      found: true,
      ambiguous: true,
      forcedCategory: closedCandidate ? SEGMENT_CATEGORY.CLOSED : null,
      ...representative,
    };
  });

  // Documented/observed: every row in one export shares the same
  // DagsKeyrtUt — any matched row's value represents the whole feed's
  // export time. Missing entirely (e.g. our corridor had zero matches, or
  // the feed was empty) is reported as null, never guessed from "now".
  const feedDagsKeyrtUt = result.data.find((r) => typeof r?.DagsKeyrtUt === "string")?.DagsKeyrtUt ?? null;

  return { ok: true, rows, feedDagsKeyrtUt };
}

export async function fetchRoadPoints(idButurList = WINTER_ROUTE_IDBUTUR_LIST, fetchOptions) {
  const result = await fetchJsonBounded(FAERDPUNKTAR_URL, fetchOptions);
  if (!result.ok) return result;
  if (!Array.isArray(result.data)) return { ok: false, reason: "invalid_shape" };

  const idSet = new Set(idButurList);
  const points = [];
  for (const row of result.data) {
    const idButur = normalizeIdButur(row?.IdButur);
    if (idButur == null || !idSet.has(idButur)) continue;
    // Ticket #492, route-map, Q1 -- additive only: the raw feed's own WGS84
    // Breidd/Lengd, passed through as lat/lon ONLY when both are finite
    // numbers within the registered Iceland frame (never geocoded/derived
    // from anything else, never "corrected"); otherwise null, same as a
    // field genuinely absent from the feed. This adds two fields to the
    // existing point shape and changes nothing else here.
    const latLon = finiteIcelandLatLon(row?.Breidd, row?.Lengd);
    points.push({
      idButur,
      idPunktur: normalizeIdButur(row?.IdPunktur),
      astand: typeof row.Astand === "string" ? row.Astand : null,
      lysing: truncatedText(row.Lysing),
      lysingEn: truncatedText(row.LysingEn),
      dagsSkrad: typeof row.DagsSkrad === "string" ? row.DagsSkrad : null,
      gildirTil: typeof row.GildirTil === "string" ? row.GildirTil : null,
      lat: latLon ? latLon.lat : null,
      lon: latLon ? latLon.lon : null,
    });
  }

  const feedDagsKeyrtUt = result.data.find((r) => typeof r?.DagsKeyrtUt === "string")?.DagsKeyrtUt ?? null;

  return { ok: true, points, feedDagsKeyrtUt };
}
