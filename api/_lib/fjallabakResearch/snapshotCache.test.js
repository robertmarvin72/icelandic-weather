// @vitest-environment node
import { describe, it, expect, beforeEach } from "vitest";
import {
  getOrRefreshSnapshot,
  __resetFjallabakSnapshotCacheForTests,
  __bucketCountForTests,
  SUCCESS_TTL_MS,
  FAILURE_BACKOFF_MS,
  MAX_STALE_MS,
} from "./snapshotCache.js";

const OK_PAIR = [
  { id: "FB-07", status: "ok", hourly: { time: [] } },
  { id: "FB-08", status: "ok", hourly: { time: [] } },
];

function failingPair(tag) {
  return [
    { id: "FB-07", status: "error", errorClass: `synthetic_${tag}` },
    { id: "FB-08", status: "error", errorClass: `synthetic_${tag}` },
  ];
}

function makeClock(startMs) {
  let ms = startMs;
  return {
    now: () => ms,
    advance(deltaMs) {
      ms += deltaMs;
    },
  };
}

function buildAnchor(date) {
  return date.toISOString();
}

const PAIR_KEY = "FB-07|FB-08";

beforeEach(() => {
  __resetFjallabakSnapshotCacheForTests();
});

describe("getOrRefreshSnapshot -- single-flight fan-out", () => {
  it("5 concurrent requests with no prior attempt share exactly 1 upstream pair-fetch (<=2 calls, not 2x5)", async () => {
    let fetcherCalls = 0;
    const clock = makeClock(0);
    const fetcher = async () => {
      fetcherCalls++;
      return OK_PAIR;
    };

    const results = await Promise.all(
      Array.from({ length: 5 }, () => getOrRefreshSnapshot({ pairKey: PAIR_KEY, fetcher, buildAnchor, now: clock.now }))
    );

    expect(fetcherCalls).toBe(1);
    for (const r of results) {
      expect(r.stale).toBe(false);
      expect(r.results).toEqual(OK_PAIR);
    }
  });
});

describe("getOrRefreshSnapshot -- success TTL", () => {
  it("a hit within SUCCESS_TTL_MS makes 0 new upstream calls", async () => {
    let fetcherCalls = 0;
    const clock = makeClock(0);
    const fetcher = async () => {
      fetcherCalls++;
      return OK_PAIR;
    };

    await getOrRefreshSnapshot({ pairKey: PAIR_KEY, fetcher, buildAnchor, now: clock.now });
    clock.advance(SUCCESS_TTL_MS - 1);
    const second = await getOrRefreshSnapshot({ pairKey: PAIR_KEY, fetcher, buildAnchor, now: clock.now });

    expect(fetcherCalls).toBe(1);
    expect(second.stale).toBe(false);
  });

  it("expiry at/after SUCCESS_TTL_MS triggers exactly one new upstream call", async () => {
    let fetcherCalls = 0;
    const clock = makeClock(0);
    const fetcher = async () => {
      fetcherCalls++;
      return OK_PAIR;
    };

    await getOrRefreshSnapshot({ pairKey: PAIR_KEY, fetcher, buildAnchor, now: clock.now });
    clock.advance(SUCCESS_TTL_MS);
    await getOrRefreshSnapshot({ pairKey: PAIR_KEY, fetcher, buildAnchor, now: clock.now });

    expect(fetcherCalls).toBe(2);
  });
});

describe("getOrRefreshSnapshot -- failure backoff (L1/L2)", () => {
  it("a failing/partial attempt is not retried for FAILURE_BACKOFF_MS", async () => {
    let fetcherCalls = 0;
    const clock = makeClock(0);
    const fetcher = async () => {
      fetcherCalls++;
      return failingPair("a");
    };

    const first = await getOrRefreshSnapshot({ pairKey: PAIR_KEY, fetcher, buildAnchor, now: clock.now });
    expect(first.stale).toBe(false); // no prior lastGood to fall back to
    expect(first.results[0].errorClass).toBe("synthetic_a");

    clock.advance(FAILURE_BACKOFF_MS - 1);
    const second = await getOrRefreshSnapshot({ pairKey: PAIR_KEY, fetcher, buildAnchor, now: clock.now });
    expect(fetcherCalls).toBe(1); // still within backoff, no new upstream call
    expect(second.results[0].errorClass).toBe("synthetic_a"); // same stored attempt re-served
  });

  it("a new upstream attempt happens once FAILURE_BACKOFF_MS has elapsed, and recovery (both ok) becomes the new last-good", async () => {
    let fetcherCalls = 0;
    const clock = makeClock(0);
    const fetcher = async () => {
      fetcherCalls++;
      return fetcherCalls === 1 ? failingPair("a") : OK_PAIR;
    };

    await getOrRefreshSnapshot({ pairKey: PAIR_KEY, fetcher, buildAnchor, now: clock.now });
    clock.advance(FAILURE_BACKOFF_MS);
    const recovered = await getOrRefreshSnapshot({ pairKey: PAIR_KEY, fetcher, buildAnchor, now: clock.now });

    expect(fetcherCalls).toBe(2);
    expect(recovered.stale).toBe(false);
    expect(recovered.results).toEqual(OK_PAIR);
  });

  it("never retried per-request during backoff even under concurrent fan-out", async () => {
    let fetcherCalls = 0;
    const clock = makeClock(0);
    const fetcher = async () => {
      fetcherCalls++;
      return failingPair("a");
    };

    await getOrRefreshSnapshot({ pairKey: PAIR_KEY, fetcher, buildAnchor, now: clock.now });
    clock.advance(FAILURE_BACKOFF_MS - 1);
    await Promise.all(Array.from({ length: 4 }, () => getOrRefreshSnapshot({ pairKey: PAIR_KEY, fetcher, buildAnchor, now: clock.now })));

    expect(fetcherCalls).toBe(1);
  });
});

describe("getOrRefreshSnapshot -- L2 stale fallback rule", () => {
  it("a partial/failed refresh within MAX_STALE_MS of the last good snapshot serves that whole snapshot as stale, with its ORIGINAL anchor/fetch time", async () => {
    let fetcherCalls = 0;
    const clock = makeClock(0);
    const fetcher = async () => {
      fetcherCalls++;
      return fetcherCalls === 1 ? OK_PAIR : failingPair("after-good");
    };

    const good = await getOrRefreshSnapshot({ pairKey: PAIR_KEY, fetcher, buildAnchor, now: clock.now });
    expect(good.stale).toBe(false);
    const goodAnchor = good.anchor;
    const goodFetchedAtMs = good.fetchedAtMs;

    clock.advance(SUCCESS_TTL_MS); // force a refresh attempt, which will fail
    const fallback = await getOrRefreshSnapshot({ pairKey: PAIR_KEY, fetcher, buildAnchor, now: clock.now });

    expect(fetcherCalls).toBe(2);
    expect(fallback.stale).toBe(true);
    expect(fallback.anchor).toBe(goodAnchor); // never re-stamped to the new attempt's anchor
    expect(fallback.fetchedAtMs).toBe(goodFetchedAtMs); // never re-stamped to "now"
    expect(fallback.results).toEqual(OK_PAIR); // the OLD good pair, not mixed with the new failure
  });

  it("a partial/failed refresh with NO usable last-good (first attempt ever) serves the new pair as-is, not stale", async () => {
    const clock = makeClock(0);
    const fetcher = async () => failingPair("only");

    const result = await getOrRefreshSnapshot({ pairKey: PAIR_KEY, fetcher, buildAnchor, now: clock.now });
    expect(result.stale).toBe(false);
    expect(result.results[0].errorClass).toBe("synthetic_only");
  });

  it("the good point in a partial pair stays readable when there is no usable fallback", async () => {
    const clock = makeClock(0);
    const fetcher = async () => [
      { id: "FB-07", status: "ok", hourly: { time: [] } },
      { id: "FB-08", status: "error", errorClass: "synthetic_partial" },
    ];

    const result = await getOrRefreshSnapshot({ pairKey: PAIR_KEY, fetcher, buildAnchor, now: clock.now });
    expect(result.stale).toBe(false);
    expect(result.results[0]).toEqual({ id: "FB-07", status: "ok", hourly: { time: [] } });
    expect(result.results[1].status).toBe("error");
  });

  it("recomputes staleness fresh on every call -- never extends the 60-minute window via backoff bookkeeping, and the fallback expires WHILE still inside an active backoff window (no new upstream call needed to observe the switch)", async () => {
    let fetcherCalls = 0;
    const clock = makeClock(0);
    const fetcher = async () => {
      fetcherCalls++;
      if (fetcherCalls === 1) return OK_PAIR;
      return failingPair(`fail-${fetcherCalls}`);
    };

    const good = await getOrRefreshSnapshot({ pairKey: PAIR_KEY, fetcher, buildAnchor, now: clock.now }); // t=0, success
    expect(good.stale).toBe(false);

    // A chain of consecutive failures, one every FAILURE_BACKOFF_MS, so the
    // original lastGood (t=0) keeps being evaluated against an ever-growing
    // age while every attempt itself keeps failing.
    clock.advance(SUCCESS_TTL_MS); // t = 15min -- TTL expired, triggers attempt #2 (fails)
    const atT15 = await getOrRefreshSnapshot({ pairKey: PAIR_KEY, fetcher, buildAnchor, now: clock.now });
    expect(atT15.stale).toBe(true); // lastGood is only 15min old, well within 60min
    expect(atT15.fetchedAtMs).toBe(0);

    clock.advance(FAILURE_BACKOFF_MS); // t = 30min -- backoff expired, triggers attempt #3 (fails)
    const atT30 = await getOrRefreshSnapshot({ pairKey: PAIR_KEY, fetcher, buildAnchor, now: clock.now });
    expect(atT30.stale).toBe(true); // lastGood is 30min old, still within 60min
    expect(fetcherCalls).toBe(3);

    clock.advance(FAILURE_BACKOFF_MS); // t = 45min -- backoff expired, triggers attempt #4 (fails)
    const atT45 = await getOrRefreshSnapshot({ pairKey: PAIR_KEY, fetcher, buildAnchor, now: clock.now });
    expect(atT45.stale).toBe(true); // lastGood is 45min old, still within 60min (just)
    expect(fetcherCalls).toBe(4);

    clock.advance(FAILURE_BACKOFF_MS); // t = 60min -- backoff expired, triggers attempt #5 (fails)
    const atT60 = await getOrRefreshSnapshot({ pairKey: PAIR_KEY, fetcher, buildAnchor, now: clock.now });
    expect(atT60.stale).toBe(true); // exactly MAX_STALE_MS old -- still within bound (<=)
    expect(fetcherCalls).toBe(5);

    // Still inside attempt #5's backoff window (t60..t75) -- no new upstream
    // call happens here, yet the served result switches from "stale
    // last-good" to "the latest failed attempt" purely because lastGood's
    // age (now 61min) has crossed MAX_STALE_MS. This is the exact "fallback
    // runs out while backoff is still active" case L2 calls for.
    clock.advance(1 * 60 * 1000); // t = 61min
    const atT61 = await getOrRefreshSnapshot({ pairKey: PAIR_KEY, fetcher, buildAnchor, now: clock.now });
    expect(fetcherCalls).toBe(5); // confirms: no new upstream call was made
    expect(atT61.stale).toBe(false); // switched away from the (now too old) last-good
    expect(atT61.results[0].errorClass).toBe("synthetic_fail-5"); // serving attempt #5's own failed pair
    expect(atT61.fetchedAtMs).not.toBe(0); // definitely not the old lastGood's timestamp
  });

  it("MAX_STALE_MS is the actual boundary constant used", () => {
    expect(MAX_STALE_MS).toBe(60 * 60 * 1000);
  });
});

describe("getOrRefreshSnapshot -- anchor sharing", () => {
  it("both points in one snapshot always share the single anchor produced for that attempt", async () => {
    const clock = makeClock(0);
    const seenAnchors = [];
    const fetcher = async (anchorIso) => {
      seenAnchors.push(anchorIso);
      return OK_PAIR;
    };

    const result = await getOrRefreshSnapshot({ pairKey: PAIR_KEY, fetcher, buildAnchor, now: clock.now });
    expect(seenAnchors).toHaveLength(1); // one fetcher call covers both points together
    expect(result.anchor).toBe(seenAnchors[0]);
  });

  it("buildAnchor is computed fresh per attempt (not frozen across refreshes), unlike DEV's process-lifetime anchor", async () => {
    const clock = makeClock(0);
    const seenDates = [];
    const fetcher = async () => OK_PAIR;
    const trackingBuildAnchor = (date) => {
      seenDates.push(date.getTime());
      return date.toISOString();
    };

    await getOrRefreshSnapshot({ pairKey: PAIR_KEY, fetcher, buildAnchor: trackingBuildAnchor, now: clock.now });
    clock.advance(SUCCESS_TTL_MS);
    await getOrRefreshSnapshot({ pairKey: PAIR_KEY, fetcher, buildAnchor: trackingBuildAnchor, now: clock.now });

    expect(seenDates).toEqual([0, SUCCESS_TTL_MS]);
  });
});

// #512: refactored from one module-level snapshot into a Map of buckets,
// one per canonical pair key. These tests are new in this round.
describe("getOrRefreshSnapshot -- per-pair bucket isolation (#512)", () => {
  it("a failure in one pair's bucket never affects a different pair's last-good/stale state", async () => {
    const clock = makeClock(0);
    const fetcherGood = async () => OK_PAIR;
    const fetcherBad = async () => failingPair("other-pair");

    // Pair A succeeds and becomes last-good.
    const a1 = await getOrRefreshSnapshot({ pairKey: "FB-01|FB-02", fetcher: fetcherGood, buildAnchor, now: clock.now });
    expect(a1.stale).toBe(false);

    // A completely different pair, same instant, fails outright -- must
    // NOT be able to borrow pair A's last-good snapshot.
    const b1 = await getOrRefreshSnapshot({ pairKey: "FB-03|FB-04", fetcher: fetcherBad, buildAnchor, now: clock.now });
    expect(b1.stale).toBe(false); // no fallback available for THIS pair
    expect(b1.results[0].errorClass).toBe("synthetic_other-pair");

    // Pair A is still fine, completely unaffected by pair B's failure.
    const a2 = await getOrRefreshSnapshot({ pairKey: "FB-01|FB-02", fetcher: fetcherGood, buildAnchor, now: clock.now });
    expect(a2.stale).toBe(false);
    expect(a2.results).toEqual(OK_PAIR);
  });

  it("concurrent requests for two DIFFERENT pairs each get their own independent in-flight fetch (not deduped across pairs)", async () => {
    let callsForA = 0;
    let callsForB = 0;
    const clock = makeClock(0);
    const fetcherA = async () => {
      callsForA++;
      return OK_PAIR;
    };
    const fetcherB = async () => {
      callsForB++;
      return OK_PAIR;
    };

    await Promise.all([
      getOrRefreshSnapshot({ pairKey: "FB-05|FB-06", fetcher: fetcherA, buildAnchor, now: clock.now }),
      getOrRefreshSnapshot({ pairKey: "FB-05|FB-06", fetcher: fetcherA, buildAnchor, now: clock.now }), // same pair -> shares A's in-flight
      getOrRefreshSnapshot({ pairKey: "FB-07|FB-08", fetcher: fetcherB, buildAnchor, now: clock.now }), // different pair -> its own fetch
    ]);

    expect(callsForA).toBe(1); // single-flight within the same pair
    expect(callsForB).toBe(1); // a different pair is never blocked by/merged into pair A's fetch
  });

  it("the bucket count only grows for pairs actually requested (bounded by the 45-pair ceiling for a 10-point catalog, never pre-allocated)", async () => {
    const clock = makeClock(0);
    const fetcher = async () => OK_PAIR;
    expect(__bucketCountForTests()).toBe(0);

    await getOrRefreshSnapshot({ pairKey: "FB-01|FB-02", fetcher, buildAnchor, now: clock.now });
    expect(__bucketCountForTests()).toBe(1);

    await getOrRefreshSnapshot({ pairKey: "FB-03|FB-04", fetcher, buildAnchor, now: clock.now });
    expect(__bucketCountForTests()).toBe(2);

    // Requesting the SAME pair again never creates a second bucket.
    await getOrRefreshSnapshot({ pairKey: "FB-01|FB-02", fetcher, buildAnchor, now: clock.now });
    expect(__bucketCountForTests()).toBe(2);
  });
});
