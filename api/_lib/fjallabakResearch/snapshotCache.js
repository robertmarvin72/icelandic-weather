// api/_lib/fjallabakResearch/snapshotCache.js
//
// Ticket #511 -- production-only pair-level snapshot cache for the public
// Fjallabak comparison endpoint (api/fjallabak-research.js).
//
// L1: deliberately NOT the DEV `createWeatherCache` from core.js -- that
// cache retries a failed point on every single request with no backoff at
// all (fine for an owner-run demo, unacceptable for a public page: one
// visit per TTL window would otherwise mean one fresh upstream attempt on
// every failure). This is instead ONE fixed snapshot for the ONE fixed
// pair of points: a successful (both points ok) result lives for
// SUCCESS_TTL_MS; any other result (partial or fully failed) is kept and
// re-served for FAILURE_BACKOFF_MS before a new upstream attempt is made,
// so a visitor during an outage never triggers a fresh customer call.
// Single-flight: concurrent requests that both need a refresh share the
// one in-flight attempt, never one fetch per request.
//
// Per-warm-instance module memory only -- not a distributed cache, no
// cross-instance/cross-region guarantee, a cold start begins with nothing
// cached (same documented limitation as api/_lib/winterRoute/cache.js).
//
// L2 -- the exact replace/fallback rule:
//   - A fresh snapshot becomes the new "last known good" ONLY when BOTH
//     points come back `status: "ok"`.
//   - If a refresh attempt is partial or fully failed AND the last known
//     good snapshot is still <= MAX_STALE_MS old (recomputed fresh on
//     EVERY call -- never cached/extended by the backoff bookkeeping):
//     serve that old snapshot whole, flagged `stale: true`, with its OWN
//     original anchor/fetch time -- never re-stamped as new.
//   - Otherwise: serve the new partial/failed pair as-is (its own new
//     anchor), not stale -- whichever point in it did succeed stays
//     readable; the other shows its own error.
//   - The two are never mixed: a response is either entirely the old good
//     pair or entirely the new attempt's pair, never one point from each.
export const SUCCESS_TTL_MS = 15 * 60 * 1000;
export const FAILURE_BACKOFF_MS = 15 * 60 * 1000;
export const MAX_STALE_MS = 60 * 60 * 1000;

let lastGood = null; // { anchor, fetchedAtMs, results } -- set only when every result.status === "ok"
let lastAttempt = null; // { attemptedAtMs, anchor, results, bothOk } -- the most recent refresh attempt, success or not
let inflight = null;

function bothOkResults(results) {
  return Array.isArray(results) && results.length === 2 && results.every((r) => r?.status === "ok");
}

function refreshIntervalMsFor(attempt) {
  return attempt.bothOk ? SUCCESS_TTL_MS : FAILURE_BACKOFF_MS;
}

/**
 * `fetcher(anchorIso)` must resolve to an array of exactly the two point
 * results (never throw -- `fetchPointWeather` already never rejects for an
 * ordinary upstream/validation failure, only ever resolving to a structured
 * `{id, status, ...}` value). `buildAnchor(date)` computes a FRESH anchor
 * for this attempt only -- never frozen across attempts, unlike DEV's
 * `getOrCreateAnchorIso` (#511/K5(iv): a long-lived warm instance must not
 * keep serving an increasingly-stale UTC day).
 */
export async function getOrRefreshSnapshot({ fetcher, buildAnchor, now = () => Date.now() }) {
  const startNow = now();
  const needsRefresh = !lastAttempt || startNow - lastAttempt.attemptedAtMs >= refreshIntervalMsFor(lastAttempt);

  if (needsRefresh) {
    if (!inflight) {
      inflight = (async () => {
        try {
          const anchor = buildAnchor(new Date(now()));
          const results = await fetcher(anchor);
          const bothOk = bothOkResults(results);
          lastAttempt = { attemptedAtMs: now(), anchor, results, bothOk };
          if (bothOk) lastGood = { anchor, fetchedAtMs: lastAttempt.attemptedAtMs, results };
        } finally {
          inflight = null;
        }
      })();
    }
    await inflight;
  }

  // Recomputed on every call, including when `needsRefresh` was false --
  // the 60-minute staleness window must never be extended just because the
  // failure-backoff kept reusing the same `lastAttempt` without a new
  // upstream call (L2's "reikna stale-aldur við hverja afgreiðslu").
  const serveNow = now();

  if (lastAttempt.bothOk) {
    return { anchor: lastAttempt.anchor, fetchedAtMs: lastAttempt.attemptedAtMs, results: lastAttempt.results, stale: false };
  }

  if (lastGood && serveNow - lastGood.fetchedAtMs <= MAX_STALE_MS) {
    return { anchor: lastGood.anchor, fetchedAtMs: lastGood.fetchedAtMs, results: lastGood.results, stale: true };
  }

  return { anchor: lastAttempt.anchor, fetchedAtMs: lastAttempt.attemptedAtMs, results: lastAttempt.results, stale: false };
}

/** Test-only reset so unit tests never leak module-level state between cases. */
export function __resetFjallabakSnapshotCacheForTests() {
  lastGood = null;
  lastAttempt = null;
  inflight = null;
}
