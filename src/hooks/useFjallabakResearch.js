// src/hooks/useFjallabakResearch.js
//
// Ticket #507 -- data/state hook for the Fjallabak research page. Ticket
// #511 made the page public; ticket #512 grew the catalog from 2 to 10
// points with independent A/B selection across all of them (any two of
// the ten may be compared, not just a fixed pair).
//
// In a DEV build this still talks to the dev-only `/__research/fjallabak/*`
// middleware (dev/fjallabakResearch/plugin.js) -- UNCHANGED by #512 (M1):
// DEV's private manifest still only ever has the original two points
// (FB-07/FB-08), so independent A/B selection across a >2 catalog is only
// ever exercised in a production build here. In production this hook
// talks to the single fixed, same-origin `/api/fjallabak-research`
// endpoint: a bare request (no query) returns the full ten-point catalog
// plus the backwards-compatible default pair's weather; `?ids=X,Y`
// returns the same full catalog plus that specific pair's weather only
// (api/fjallabak-research.js). Never reads/sends coordinates itself: the
// server decides and returns them.
//
// H3 (regression fix, v2): the shared selected time is a canonical UTC
// TIMESTAMP (`selectedTimeIso`), not an index into either point's own
// `hourly.time` array. The slider's own range comes from the EXPECTED
// 168-hour UTC list (`buildExpectedUtcHours`, driven only by `anchor`),
// never from a specific point's response -- so it keeps working even
// when one point's axis is entirely invalid. Each card looks up its own
// index for `selectedTimeIso` independently (see FjallabakResearch.jsx).
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { canonicalPairKey, defaultSliderTime, pickPairSlot, sliderTimes } from "../lib/fjallabakResearchPresentation";
import { buildExpectedUtcHours } from "../lib/fjallabakUtcTime";

const DEV_POINTS_URL = "/__research/fjallabak/points";
const PRODUCTION_URL = "/api/fjallabak-research";

function devWeatherUrl(ids) {
  return `/__research/fjallabak/weather?ids=${ids.map(encodeURIComponent).join(",")}`;
}

function productionPairUrl(idA, idB) {
  return `${PRODUCTION_URL}?ids=${encodeURIComponent(idA)},${encodeURIComponent(idB)}`;
}

/**
 * Applies one successfully-fetched `{points, anchor, results}` payload
 * (same shape in DEV and production) to hook state for the INITIAL
 * mount load. #512: a catalog of >= 2 points is accepted (no longer
 * required to be exactly 2) -- the hook doesn't care how many points
 * exist, only that there are enough to pick a pair from.
 */
function applyInitialPayload(json, setters) {
  const loaded = Array.isArray(json?.points) ? json.points : [];
  if (loaded.length < 2) {
    setters.setPointsError("points_unavailable");
    setters.setWeatherStatus("error");
    return null;
  }
  setters.setPoints(loaded);
  const results = Array.isArray(json.results) ? json.results : [];
  const [first, second] = results.length >= 2 ? results : loaded;
  setters.setIdA(first.id);
  setters.setIdB(second.id);
  setters.setAnchor(json.anchor ?? null);
  const byId = {};
  for (const r of results) byId[r.id] = r;
  setters.setWeatherById(byId);
  setters.setWeatherStatus("done");
  return canonicalPairKey(first.id, second.id);
}

export function useFjallabakResearch() {
  const [points, setPoints] = useState(null);
  const [pointsError, setPointsError] = useState(null);
  const [weatherById, setWeatherById] = useState({});
  const [weatherStatus, setWeatherStatus] = useState("idle"); // idle | loading | done | error
  const [anchor, setAnchor] = useState(null);
  const [idA, setIdA] = useState(null);
  const [idB, setIdB] = useState(null);
  const [selectedTimeIso, setSelectedTimeIso] = useState(null);

  // The canonical key of the pair whose weather is currently loaded or
  // being loaded. Used by the pair-change effect below to tell "the user
  // picked a genuinely different pair" (needs a fetch) apart from "the
  // same two ids, possibly just swapped between A/B" (never refetches).
  // Set synchronously (before any await) so a slow, now-superseded
  // response can detect it has been overtaken (see the staleness check
  // in the second effect) -- this is the "obsolete-response" guard the
  // approved prompt calls for, since aborting the old fetch's
  // AbortController does nothing once that fetch's own `await` has
  // already resolved.
  const loadedPairKeyRef = useRef(null);

  // Mount-only: loads the full catalog + the backwards-compatible default
  // pair's weather in one request. One AbortController; a StrictMode
  // double-invoke aborts the first attempt and starts over cleanly.
  useEffect(() => {
    const controller = new AbortController();
    setWeatherStatus("loading");

    (async () => {
      if (!import.meta.env.DEV) {
        try {
          const res = await fetch(PRODUCTION_URL, { signal: controller.signal });
          if (!res.ok) {
            setPointsError("points_unavailable");
            setWeatherStatus("error");
            return;
          }
          const key = applyInitialPayload(await res.json(), { setPoints, setPointsError, setWeatherById, setWeatherStatus, setAnchor, setIdA, setIdB });
          if (key) loadedPairKeyRef.current = key;
        } catch (err) {
          if (err?.name !== "AbortError") {
            setPointsError("points_unavailable");
            setWeatherStatus("error");
          }
        }
        return;
      }

      // DEV: two sequential calls, UNCHANGED from #511/#507 (M1 -- DEV's
      // private two-point manifest flow is not touched by #512). A
      // failure before points are known (points fetch itself) surfaces as
      // the full-page `pointsError` state; a failure AFTER points are
      // already set (the weather call) only ever marks `weatherStatus` as
      // `"error"`, leaving the already-loaded points/pickers on screen.
      let loadedPoints;
      try {
        const pointsRes = await fetch(DEV_POINTS_URL, { signal: controller.signal });
        if (!pointsRes.ok) {
          setPointsError("points_unavailable");
          setWeatherStatus("error");
          return;
        }
        const pointsJson = await pointsRes.json();
        loadedPoints = Array.isArray(pointsJson?.points) ? pointsJson.points : [];
        if (loadedPoints.length < 2) {
          setPointsError("points_unavailable");
          setWeatherStatus("error");
          return;
        }
      } catch (err) {
        if (err?.name !== "AbortError") {
          setPointsError("points_unavailable");
          setWeatherStatus("error");
        }
        return;
      }

      setPoints(loadedPoints);
      setIdA(loadedPoints[0].id);
      setIdB(loadedPoints[1].id);
      loadedPairKeyRef.current = canonicalPairKey(loadedPoints[0].id, loadedPoints[1].id);

      try {
        const weatherRes = await fetch(devWeatherUrl([loadedPoints[0].id, loadedPoints[1].id]), { signal: controller.signal });
        if (!weatherRes.ok) {
          setWeatherStatus("error");
          return;
        }
        const weatherJson = await weatherRes.json();
        setAnchor(weatherJson.anchor ?? null);
        const byId = {};
        for (const r of weatherJson.results ?? []) byId[r.id] = r;
        setWeatherById(byId);
        setWeatherStatus("done");
      } catch (err) {
        if (err?.name !== "AbortError") setWeatherStatus("error");
      }
    })();

    return () => controller.abort();
  }, []);

  // #512/C2: a STABLE string, not idA/idB separately. The earlier version
  // of this effect depended on `[points, idA, idB]` directly -- swapping
  // A/B within the SAME pair still changes `idA`/`idB`'s individual
  // values, which React sees as "deps changed" even though the pair
  // itself didn't: it ran this effect's cleanup (aborting the in-flight
  // fetch for that still-current pair), then re-ran the effect body,
  // which immediately returned early (`key === loadedPairKeyRef.current`)
  // without issuing a replacement fetch -- leaving `weatherStatus` stuck
  // on `"loading"` forever. `canonicalPairKey` already sorts the two ids,
  // so a same-pair swap produces the textually IDENTICAL string and
  // changes nothing React compares -- no cleanup, no abort, the original
  // in-flight request is left completely undisturbed. Every value this
  // effect reads that can actually vary (the two requested ids) is
  // derived from `pairKey` itself inside the effect body, so `[pairKey]`
  // is the full, genuinely exhaustive dependency list -- nothing is
  // suppressed.
  const pairKey = points && idA != null && idB != null ? canonicalPairKey(idA, idB) : null;

  // #512: fires only when the user picks a genuinely NEW canonical pair
  // (never for an A/B swap of the same two ids, and never for the
  // initial mount's own pair, already covered above). Fetches ONLY that
  // pair's weather -- never all ten, never a pre-fetch of every pair.
  useEffect(() => {
    if (!pairKey) return;
    if (pairKey === loadedPairKeyRef.current) return;
    loadedPairKeyRef.current = pairKey;

    const [requestedIdX, requestedIdY] = pairKey.split("|");
    const controller = new AbortController();
    setWeatherStatus("loading");

    (async () => {
      try {
        const url = import.meta.env.DEV ? devWeatherUrl([requestedIdX, requestedIdY]) : productionPairUrl(requestedIdX, requestedIdY);
        const res = await fetch(url, { signal: controller.signal });
        // Staleness check: if a NEWER pair has been selected since this
        // fetch started, `loadedPairKeyRef.current` will already point at
        // that newer key by the time this resolves -- discard this
        // now-obsolete response rather than overwriting the newer pair's
        // state with old data.
        if (pairKey !== loadedPairKeyRef.current) return;
        if (!res.ok) {
          setWeatherStatus("error");
          return;
        }
        const json = await res.json();
        if (pairKey !== loadedPairKeyRef.current) return;
        setAnchor(json.anchor ?? null);
        const byId = {};
        for (const r of json.results ?? []) byId[r.id] = r;
        setWeatherById((prev) => ({ ...prev, ...byId }));
        setWeatherStatus("done");
      } catch (err) {
        if (err?.name !== "AbortError" && pairKey === loadedPairKeyRef.current) setWeatherStatus("error");
      }
    })();

    return () => controller.abort();
  }, [pairKey]);

  const expectedHours = useMemo(() => (anchor ? buildExpectedUtcHours(anchor) : null), [anchor]);
  const sliderTimesList = useMemo(() => (expectedHours ? sliderTimes(expectedHours, anchor) : []), [expectedHours, anchor]);

  // Preserves `selectedTimeIso` across a pair switch when it's still a
  // valid slot on the NEW pair's time axis (anchors can differ slightly
  // between pairs/buckets); otherwise picks a fresh valid default --
  // never leaves a selection pointing outside the current axis.
  useEffect(() => {
    if (weatherStatus !== "done" || !expectedHours) return;
    if (selectedTimeIso != null && sliderTimesList.includes(selectedTimeIso)) return;
    setSelectedTimeIso(defaultSliderTime(expectedHours, anchor));
  }, [weatherStatus, anchor, expectedHours, sliderTimesList, selectedTimeIso]);

  const pickPrimary = useCallback(
    (id) => {
      const { a, b } = pickPairSlot("A", id, idA, idB);
      setIdA(a);
      setIdB(b);
    },
    [idA, idB]
  );

  const pickSecondary = useCallback(
    (id) => {
      const { a, b } = pickPairSlot("B", id, idA, idB);
      setIdA(a);
      setIdB(b);
    },
    [idA, idB]
  );

  const stepSlider = useCallback(
    (direction) => {
      if (sliderTimesList.length === 0 || selectedTimeIso == null) return;
      const pos = sliderTimesList.indexOf(selectedTimeIso);
      const nextPos = pos + direction;
      if (nextPos < 0 || nextPos >= sliderTimesList.length) return;
      setSelectedTimeIso(sliderTimesList[nextPos]);
    },
    [sliderTimesList, selectedTimeIso]
  );

  return {
    points,
    pointsError,
    weatherById,
    weatherStatus,
    anchor,
    idA,
    idB,
    pickPrimary,
    pickSecondary,
    selectedTimeIso,
    stepSlider,
  };
}
