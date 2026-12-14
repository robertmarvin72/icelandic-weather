// api/fjallabak-research.js
//
// Ticket #511 -- the one public, fixed-shape endpoint backing the public
// Fjallabak comparison page (/research/fjallabak). GET only, no query
// parameters of any kind -- every query string, known or not, is rejected
// with 400 before any upstream work (the DEV plugin only rejected an
// unknown `ids` value and silently ignored anything else; this is
// stricter on purpose, see #511 production-readiness.md N2). Always the
// same two owner-approved points (api/_lib/fjallabakResearch/points.js);
// no caller-supplied coordinates/host/provider/URL, no public-host
// fallback. Same-origin only -- deliberately no
// `Access-Control-Allow-Origin` header, unlike api/forecast.js's
// intentionally open CORS (N-items: CORS is not an access control or
// quota mechanism either way, this just doesn't widen it further).
//
// Reuses the shared #453 customer-only auth gate and the #507 validation/
// masking core, both migrated to api/_lib (K5(iii)) so this file and
// dev/fjallabakResearch/plugin.js import the SAME logic, never a
// duplicate. Production never imports from dev/.
import { resolveOpenMeteoAuth } from "./_lib/openMeteoAuth.js";
import { confirmCustomerAuth, fetchPointWeather, floorToUtcHourIso, HOURLY_VARIABLES } from "./_lib/fjallabakResearch/core.js";
import { FJALLABAK_RESEARCH_POINTS } from "./_lib/fjallabakResearch/points.js";
import { getOrRefreshSnapshot } from "./_lib/fjallabakResearch/snapshotCache.js";

// L1: a pure passthrough -- production never uses DEV's per-point
// retry-on-failure cache. The pair-level TTL/backoff/max-stale/
// single-flight behaviour this route needs lives entirely in
// snapshotCache.js, one level above this per-point fetch.
const PASSTHROUGH_CACHE = { getOrFetch: (id, fn) => fn() };

async function fetchBothPoints(anchorIso, auth) {
  return Promise.all(
    FJALLABAK_RESEARCH_POINTS.map((p) =>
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

    // Reject even an empty query delimiter before auth/upstream work.
    if (req.url.includes("?")) {
      res.setHeader("Cache-Control", "no-store");
      return res.status(400).json({ error: "unexpected_query" });
    }

    const auth = confirmCustomerAuth(resolveOpenMeteoAuth());

    const snapshot = await getOrRefreshSnapshot({
      fetcher: (anchorIso) => fetchBothPoints(anchorIso, auth),
      buildAnchor: (date) => floorToUtcHourIso(date),
    });

    const bothOkFresh = !snapshot.stale && snapshot.results.every((r) => r.status === "ok");
    // Only a fully-fresh, fully-ok response is CDN-cacheable (K3/L-items):
    // error/partial/stale responses are always no-store, so a transient
    // failure or a stale fallback is never served to a later visitor from
    // the CDN layer instead of being re-evaluated against this cache.
    res.setHeader("Cache-Control", bothOkFresh ? "public, s-maxage=60, max-age=0" : "no-store");

    return res.status(200).json({
      points: FJALLABAK_RESEARCH_POINTS.map(({ id, lat, lon }) => ({ id, lat, lon })),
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
