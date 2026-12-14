// api/_lib/fjallabakResearch/snapshotCache.js
//
// Ticket #511 -- production-only snapshot cache for the public Fjallabak
// comparison endpoint (api/fjallabak-research.js). Ticket #512 (point
// catalog grown from 2 to 10) refactored this from ONE module-level
// snapshot into an independent bucket PER CANONICAL PAIR (at most
// C(10,2) = 45 possible pairs, lazily created on first use -- most warm
// instances will only ever populate a handful of these). No shared global
// `lastGood` across pairs: a failure/fallback on one pair can never leak
// into another pair's response, and an unrelated pair's traffic never
// resets or extends another pair's TTL/backoff/max-stale state.
//
// L1: deliberately NOT the DEV `createWeatherCache` from core.js -- that
// cache retries a failed point on every single request with no backoff at
// all (fine for an owner-run demo, unacceptable for a public page: one
// visit per TTL window would otherwise mean one fresh upstream attempt on
// every failure). This is instead one fixed snapshot PER PAIR: a
// successful (both points ok) result lives for SUCCESS_TTL_MS; any other
// result (partial or fully failed) is kept and re-served for
// FAILURE_BACKOFF_MS before a new upstream attempt is made, so a visitor
// during an outage never triggers a fresh customer call. Single-flight,
// scoped to the SAME pair: concurrent requests for the SAME pair that both
// need a refresh share the one in-flight attempt; a concurrent request for
// a DIFFERENT pair gets its own independent in-flight attempt (#512 --
// "sama-par concurrency = mest tvö provider-köll per refresh", honestly
// not deduped across different pairs).
//
// Per-warm-instance module memory only -- not a distributed cache, no
// cross-instance/cross-region guarantee, a cold start begins with nothing
// cached (same documented limitation as api/_lib/winterRoute/cache.js).
//
// L2 -- the exact replace/fallback rule, applied independently per pair:
//   - A fresh snapshot becomes that pair's new "last known good" ONLY when
//     BOTH points come back `status: "ok"`.
//   - If a refresh attempt for that pair is partial or fully failed AND
//     that SAME pair's last known good snapshot is still <= MAX_STALE_MS
//     old (recomputed fresh on EVERY call -- never cached/extended by the
//     backoff bookkeeping): serve that old snapshot whole, flagged
//     `stale: true`, with its OWN original anchor/fetch time -- never
//     re-stamped as new.
//   - Otherwise: serve the new partial/failed pair as-is (its own new
//     anchor), not stale -- whichever point in it did succeed stays
//     readable; the other shows its own error.
//   - The two are never mixed: a response is either entirely the old good
//     pair or entirely the new attempt's pair, never one point from each,
//     and never a point borrowed from a DIFFERENT pair's bucket.
export const SUCCESS_TTL_MS = 15 * 60 * 1000;
export const FAILURE_BACKOFF_MS = 15 * 60 * 1000;
export const MAX_STALE_MS = 60 * 60 * 1000;

// pairKey -> { lastGood, lastAttempt, inflight }
const buckets = new Map();

function getOrCreateBucket(pairKey) {
  let bucket = buckets.get(pairKey);
  if (!bucket) {
    bucket = { lastGood: null, lastAttempt: null, inflight: null };
    buckets.set(pairKey, bucket);
  }
  return bucket;
}

function bothOkResults(results) {
  return Array.isArray(results) && results.length === 2 && results.every((r) => r?.status === "ok");
}

function refreshIntervalMsFor(attempt) {
  return attempt.bothOk ? SUCCESS_TTL_MS : FAILURE_BACKOFF_MS;
}

/**
 * `pairKey` must already be the CANONICAL (sorted) key for the pair --
 * callers are responsible for canonicalizing so that either order of the
 * same two ids, and a query-less default request for the same two ids,
 * land in the exact same bucket (#512/N1-N3).
 *
 * `fetcher(anchorIso)` must resolve to an array of exactly the two point
 * results (never throw -- `fetchPointWeather` already never rejects for an
 * ordinary upstream/validation failure, only ever resolving to a structured
 * `{id, status, ...}` value). `buildAnchor(date)` computes a FRESH anchor
 * for this attempt only -- never frozen across attempts, unlike DEV's
 * `getOrCreateAnchorIso` (a long-lived warm instance must not keep serving
 * an increasingly-stale UTC day).
 */
export async function getOrRefreshSnapshot({ pairKey, fetcher, buildAnchor, now = () => Date.now() }) {
  const bucket = getOrCreateBucket(pairKey);
  const startNow = now();
  const needsRefresh = !bucket.lastAttempt || startNow - bucket.lastAttempt.attemptedAtMs >= refreshIntervalMsFor(bucket.lastAttempt);

  if (needsRefresh) {
    if (!bucket.inflight) {
      bucket.inflight = (async () => {
        try {
          const anchor = buildAnchor(new Date(now()));
          const results = await fetcher(anchor);
          const bothOk = bothOkResults(results);
          bucket.lastAttempt = { attemptedAtMs: now(), anchor, results, bothOk };
          if (bothOk) bucket.lastGood = { anchor, fetchedAtMs: bucket.lastAttempt.attemptedAtMs, results };
        } finally {
          bucket.inflight = null;
        }
      })();
    }
    await bucket.inflight;
  }

  // Recomputed on every call, including when `needsRefresh` was false --
  // the 60-minute staleness window must never be extended just because the
  // failure-backoff kept reusing the same `lastAttempt` without a new
  // upstream call (L2's "reikna stale-aldur við hverja afgreiðslu").
  const serveNow = now();

  if (bucket.lastAttempt.bothOk) {
    return { anchor: bucket.lastAttempt.anchor, fetchedAtMs: bucket.lastAttempt.attemptedAtMs, results: bucket.lastAttempt.results, stale: false };
  }

  if (bucket.lastGood && serveNow - bucket.lastGood.fetchedAtMs <= MAX_STALE_MS) {
    return { anchor: bucket.lastGood.anchor, fetchedAtMs: bucket.lastGood.fetchedAtMs, results: bucket.lastGood.results, stale: true };
  }

  return { anchor: bucket.lastAttempt.anchor, fetchedAtMs: bucket.lastAttempt.attemptedAtMs, results: bucket.lastAttempt.results, stale: false };
}

/** Test-only: number of buckets lazily created so far (never exceeds 45 for a 10-point catalog). */
export function __bucketCountForTests() {
  return buckets.size;
}

/** Test-only reset so unit tests never leak module-level state between cases. */
export function __resetFjallabakSnapshotCacheForTests() {
  buckets.clear();
}
