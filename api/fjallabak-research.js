// api/fjallabak-research.js
//
// Ticket #511 -- the public, fixed-shape endpoint backing the public
// Fjallabak comparison page (/research/fjallabak). GET only. Always two
// owner-approved points from api/_lib/fjallabakResearch/points.js -- no
// caller-supplied coordinates/host/provider/URL, no public-host fallback.
// Same-origin only -- deliberately no `Access-Control-Allow-Origin`
// header, unlike api/forecast.js's intentionally open CORS (CORS is not
// an access control or quota mechanism either way, this just doesn't
// widen it further).
//
// Ticket #512 grew the catalog from 2 to 10 points. A bare request (no
// query) stays backwards-compatible: it returns the original FB-07/FB-08
// default pair's weather. Exactly ONE additional query form is accepted,
// `?ids=FB-xx,FB-yy` -- any two DISTINCT, exactly-spelled, known catalog
// ids, comma-separated (a literal comma or its `%2C` encoding are
// equivalent once URLSearchParams decodes the value -- same validation
// either way). Every other query shape (a bare `?`, an empty `ids` value,
// a duplicated `ids` param, any extra/unexpected param alongside `ids`,
// wrong casing/whitespace, more/fewer than two ids, the same id twice, or
// an unknown id) is rejected with 400 before any auth/upstream work --
// the same "reject, 0 upstream calls" discipline #511 already established
// for the no-query-at-all case. The `points` field of every response
// (default or explicit) always carries the FULL ten-point catalog
// (id/lat/lon/areaUnverified only); only `results` is scoped to the two
// requested points -- the page always has the full picker/map contents
// available without ever fetching more than one pair's weather.
//
// Reuses the shared #453 customer-only auth gate and the #507 validation/
// masking core, both migrated to api/_lib (K5(iii)) so this file and
// dev/fjallabakResearch/plugin.js import the SAME logic, never a
// duplicate. Production never imports from dev/. `canonicalPairKey` is
// the same pure, DOM-free helper the client uses (src/lib/
// fjallabakResearchPresentation.js) -- importing a client-safe src/lib
// module from server code is the same already-approved pattern as
// core.js importing src/lib/fjallabakUtcTime.js.
import { resolveOpenMeteoAuth } from "./_lib/openMeteoAuth.js";
import { confirmCustomerAuth, fetchPointWeather, floorToUtcHourIso, HOURLY_VARIABLES } from "./_lib/fjallabakResearch/core.js";
import { FJALLABAK_RESEARCH_POINTS, DEFAULT_PAIR_IDS } from "./_lib/fjallabakResearch/points.js";
import { getOrRefreshSnapshot } from "./_lib/fjallabakResearch/snapshotCache.js";
import { canonicalPairKey } from "../src/lib/fjallabakResearchPresentation.js";

const POINTS_BY_ID = new Map(FJALLABAK_RESEARCH_POINTS.map((p) => [p.id, p]));

// L1: a pure passthrough -- production never uses DEV's per-point
// retry-on-failure cache. The pair-level TTL/backoff/max-stale/
// single-flight behaviour this route needs lives entirely in
// snapshotCache.js, one level above this per-point fetch.
const PASSTHROUGH_CACHE = { getOrFetch: (id, fn) => fn() };

/**
 * #512: no query -> the backwards-compatible default pair. A query
 * string present -> exactly one `ids` param, exactly two distinct known
 * ids, strictly spelled (no trim/normalize -- a whitespace/case deviation
 * is a REJECTION, not silently corrected), nothing else in the query.
 * Returns `{ ok: false }` for any other shape; never throws.
 */
function resolveRequestedPair(req) {
  if (!req.url.includes("?")) {
    return { ok: true, ids: DEFAULT_PAIR_IDS };
  }

  const url = new URL(req.url, `http://${req.headers?.host ?? "localhost"}`);
  const uniqueKeys = [...new Set(url.searchParams.keys())];
  if (uniqueKeys.length !== 1 || uniqueKeys[0] !== "ids") return { ok: false };

  const idsValues = url.searchParams.getAll("ids");
  if (idsValues.length !== 1) return { ok: false }; // duplicated `ids` param

  const raw = idsValues[0];
  if (!raw) return { ok: false }; // `?ids=` (empty value)

  const tokens = raw.split(",");
  if (tokens.length !== 2) return { ok: false };
  if (tokens[0] === tokens[1]) return { ok: false }; // same id twice
  if (!tokens.every((id) => POINTS_BY_ID.has(id))) return { ok: false }; // unknown/misspelled/whitespace

  return { ok: true, ids: tokens };
}

async function fetchPairPoints(anchorIso, pairPoints, auth) {
  return Promise.all(
    pairPoints.map((p) =>
      fetchPointWeather({
        id: p.id,
        lat: p.lat,
        lon: p.lon,
        auth,
        verify: false, // #511/L1: production never activates DEV's verification-budget gate
        budget: null, // never read when verify is false
        cache: PASSTHROUGH_CACHE,
        fetchImpl: fetch,
        anchorIso,
      })
    )
  );
}

// Step 5 projection -- only the fields the client actually uses
// (production-readiness.md N1): never `coverage` (UI doesn't read it, and
// it duplicates `maskedHourly`), never raw upstream metadata/returned grid
// coordinates/elevation, never a private path or key.
function projectPointResult(result, stale) {
  const projected = { id: result.id, status: result.status };
  if (result.errorClass) projected.errorClass = result.errorClass;
  if (result.status === "ok") {
    projected.fetchedAt = result.fetchedAt;
    projected.anchor = result.anchor;
    projected.hourly = result.hourly;
    projected.hourlyUnits = Object.fromEntries(HOURLY_VARIABLES.filter((key) => Object.hasOwn(result.hourlyUnits, key)).map((key) => [key, result.hourlyUnits[key]]));
    if (stale) projected.stale = true;
  }
  return projected;
}

export default async function handler(req, res) {
  try {
    if (req.method !== "GET") {
      res.setHeader("Allow", "GET");
      res.setHeader("Cache-Control", "no-store");
      return res.status(405).json({ error: "method_not_allowed" });
    }

    // #512: 0 upstream calls on rejection, same discipline as #511's
    // "any query -> 400" rule, now narrowed to "any query that isn't
    // exactly one valid `ids=X,Y` pair -> 400".
    const resolved = resolveRequestedPair(req);
    if (!resolved.ok) {
      res.setHeader("Cache-Control", "no-store");
      return res.status(400).json({ error: "unexpected_query" });
    }

    const [idX, idY] = resolved.ids;
    const pairPoints = [POINTS_BY_ID.get(idX), POINTS_BY_ID.get(idY)];
    const pairKey = canonicalPairKey(idX, idY);

    const auth = confirmCustomerAuth(resolveOpenMeteoAuth());

    const snapshot = await getOrRefreshSnapshot({
      pairKey,
      fetcher: (anchorIso) => fetchPairPoints(anchorIso, pairPoints, auth),
      buildAnchor: (date) => floorToUtcHourIso(date),
    });

    const bothOkFresh = !snapshot.stale && snapshot.results.every((r) => r.status === "ok");
    // Only a fully-fresh, fully-ok response is CDN-cacheable (K3/L-items):
    // error/partial/stale responses are always no-store, so a transient
    // failure or a stale fallback is never served to a later visitor from
    // the CDN layer instead of being re-evaluated against this cache. The
    // canonical `ids` query bounds the set of CDN-cacheable URL variants
    // to the final allowed pairs (plus the bare default) -- #512/N3: a
    // reordered or `%2C`-encoded `ids` value is a DIFFERENT URL to the
    // CDN even though it resolves to the SAME server-side bucket; that is
    // not treated here as a guaranteed CDN dedup, only as something that
    // cannot cause an extra UPSTREAM call (the bucket-level TTL/backoff
    // still applies regardless of which URL variant reached this code).
    res.setHeader("Cache-Control", bothOkFresh ? "public, s-maxage=60, max-age=0" : "no-store");

    return res.status(200).json({
      points: FJALLABAK_RESEARCH_POINTS.map(({ id, lat, lon, areaUnverified }) => ({ id, lat, lon, areaUnverified })),
      anchor: snapshot.anchor,
      results: snapshot.results.map((r) => projectPointResult(r, snapshot.stale)),
    });
  } catch {
    // Never the raw error/message/stack, same discipline as
    // api/forecast.js and api/winter-route.js's own catch-alls.
    console.error("fjallabak-research: handler error");
    res.setHeader("Cache-Control", "no-store");
    return res.status(500).json({ error: "fjallabak_research_error" });
  }
}
