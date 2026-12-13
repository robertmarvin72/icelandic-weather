// src/hooks/useFjallabakResearch.js
//
// Ticket #507 -- data/state hook for the dev-only Fjallabak research page.
// Talks only to the dev-only `/__research/fjallabak/*` middleware
// (dev/fjallabakResearch/plugin.js, apply: "serve" -- absent from any
// production/preview build). Never reads/sends coordinates itself: the
// `points` endpoint returns them in its JSON body (loopback only), the
// `weather` endpoint is called with point IDs, never coordinates, in the
// query string.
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
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { assignPrimaryAndSecondary, defaultSliderTime, sliderTimes } from "../lib/fjallabakResearchPresentation";
import { buildExpectedUtcHours } from "../lib/fjallabakUtcTime";

const POINTS_URL = "/__research/fjallabak/points";

function weatherUrl(ids) {
  return `/__research/fjallabak/weather?ids=${ids.map(encodeURIComponent).join(",")}`;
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
  const startedWeatherFetch = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    (async () => {
      try {
        const res = await fetch(POINTS_URL, { signal: controller.signal });
        if (!res.ok) {
          setPointsError("points_unavailable");
          return;
        }
        const json = await res.json();
        const loaded = Array.isArray(json?.points) ? json.points : [];
        if (loaded.length !== 2) {
          setPointsError("points_unavailable");
          return;
        }
        setPoints(loaded);
        setIdA(loaded[0].id);
        setIdB(loaded[1].id);
      } catch (err) {
        if (err?.name !== "AbortError") setPointsError("points_unavailable");
      }
    })();
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!points || startedWeatherFetch.current) return;
    startedWeatherFetch.current = true;

    const controller = new AbortController();
    setWeatherStatus("loading");
    (async () => {
      try {
        const res = await fetch(weatherUrl(points.map((p) => p.id)), { signal: controller.signal });
        if (!res.ok) {
          setWeatherStatus("error");
          return;
        }
        const json = await res.json();
        setAnchor(json.anchor ?? null);
        const byId = {};
        for (const r of json.results ?? []) byId[r.id] = r;
        setWeatherById(byId);
        setWeatherStatus("done");
      } catch (err) {
        if (err?.name !== "AbortError") setWeatherStatus("error");
      }
    })();
    return () => controller.abort();
  }, [points]);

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
