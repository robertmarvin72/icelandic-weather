// src/hooks/useFjallabakResearch.js
//
// Ticket #507 -- data/state hook for the Fjallabak research page. Ticket
// #511 made the page public: in a DEV build this still talks to the
// dev-only `/__research/fjallabak/*` middleware (dev/fjallabakResearch/
// plugin.js, two separate calls -- points, then weather); in a production
// build it instead makes ONE call to the fixed, same-origin
// `/api/fjallabak-research` endpoint, which already returns points +
// anchor + weather together (api/fjallabak-research.js). Never reads/
// sends coordinates itself: the server decides and returns them, this
// hook only ever sends point IDs (DEV) or no parameters at all (production
// -- the endpoint rejects any query string).
//
// H3 (regression fix, v2): the shared selected time is a canonical UTC
// TIMESTAMP (`selectedTimeIso`), not an index into either point's own
// `hourly.time` array. The slider's own range comes from the EXPECTED
// 168-hour UTC list (`buildExpectedUtcHours`, driven only by `anchor`),
// never from a specific point's response -- so it keeps working even
// when one point's axis is entirely invalid. Each card looks up its own
// index for `selectedTimeIso` independently (see FjallabakResearch.jsx);
// swapping A/B never touches this state, so the selected time survives a
// swap automatically.
import { useCallback, useEffect, useMemo, useState } from "react";
import { assignPrimaryAndSecondary, defaultSliderTime, sliderTimes } from "../lib/fjallabakResearchPresentation";
import { buildExpectedUtcHours } from "../lib/fjallabakUtcTime";

const DEV_POINTS_URL = "/__research/fjallabak/points";
const PRODUCTION_URL = "/api/fjallabak-research";

function devWeatherUrl(ids) {
  return `/__research/fjallabak/weather?ids=${ids.map(encodeURIComponent).join(",")}`;
}

/**
 * Applies one successfully-fetched `{points, anchor, results}` payload
 * (same shape in DEV and production) to hook state. Shared so both
 * fetch strategies below end up in exactly one place.
 */
function applyLoadedPayload(json, setters) {
  const loaded = Array.isArray(json?.points) ? json.points : [];
  if (loaded.length !== 2) {
    setters.setPointsError("points_unavailable");
    setters.setWeatherStatus("error");
    return;
  }
  setters.setPoints(loaded);
  setters.setIdA(loaded[0].id);
  setters.setIdB(loaded[1].id);
  setters.setAnchor(json.anchor ?? null);
  const byId = {};
  for (const r of json.results ?? []) byId[r.id] = r;
  setters.setWeatherById(byId);
  setters.setWeatherStatus("done");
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

  // One effect, one AbortController covering the whole fetch chain (DEV's
  // two sequential calls, or production's single call) -- a StrictMode
  // double-invoke aborts the first attempt's controller and cleanly starts
  // over, rather than leaving loading stuck or firing a second overlapping
  // upstream round-trip.
  useEffect(() => {
    const controller = new AbortController();
    const setters = { setPoints, setPointsError, setWeatherById, setWeatherStatus, setAnchor, setIdA, setIdB };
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
          applyLoadedPayload(await res.json(), setters);
        } catch (err) {
          if (err?.name !== "AbortError") {
            setPointsError("points_unavailable");
            setWeatherStatus("error");
          }
        }
        return;
      }

      // DEV: two sequential calls. A failure before points are known
      // (points fetch itself) surfaces as the full-page `pointsError`
      // state; a failure AFTER points are already set (the weather call)
      // only ever marks `weatherStatus` as `"error"`, leaving the already-
      // loaded points/pickers on screen -- same distinction the original
      // two-effect version made, preserved here in one effect.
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
        if (loadedPoints.length !== 2) {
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

      try {
        const weatherRes = await fetch(devWeatherUrl(loadedPoints.map((p) => p.id)), { signal: controller.signal });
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

  const expectedHours = useMemo(() => (anchor ? buildExpectedUtcHours(anchor) : null), [anchor]);
  const sliderTimesList = useMemo(() => (expectedHours ? sliderTimes(expectedHours, anchor) : []), [expectedHours, anchor]);

  useEffect(() => {
    if (weatherStatus !== "done" || selectedTimeIso != null || !expectedHours) return;
    setSelectedTimeIso(defaultSliderTime(expectedHours, anchor));
  }, [weatherStatus, anchor, expectedHours, selectedTimeIso]);

  const allIds = useMemo(() => (points ? points.map((p) => p.id) : []), [points]);

  const pickPrimary = useCallback(
    (id) => {
      const [a, b] = assignPrimaryAndSecondary(id, allIds);
      setIdA(a);
      setIdB(b);
    },
    [allIds]
  );

  const pickSecondary = useCallback(
    (id) => {
      const [b, a] = assignPrimaryAndSecondary(id, allIds);
      setIdB(b);
      setIdA(a);
    },
    [allIds]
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
