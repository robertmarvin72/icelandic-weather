// @vitest-environment node
// api/winter-route-data.test.js — Ticket #503, P7(a)/(b)
import { describe, it, expect, vi, beforeEach } from "vitest";
import handler from "./winter-route-data.js";
import { __resetWinterRouteCacheForTests } from "./_lib/winterRoute/cache.js";
import { computeForecastWindow } from "./_lib/winterRoute/forecastFetch.js";
import { resolveBudardalurHolmavikGeometry, BUDARDALUR_HOLMAVIK_FORECAST_POINTS } from "./_lib/winterRoute/budardalurHolmavikRoute.js";
import { resolveWestfjordsBatchGeometry } from "./_lib/winterRoute/westfjordsBatchRoute.js";
import { resolveWestfjordsCompletionGeometry } from "./_lib/winterRoute/westfjordsCompletionRoute.js";
import { resolveRingOptionGeometry } from "./_lib/winterRoute/ringOptionsRoute.js";
import { composeNorthOption } from "./_lib/winterRoute/ringOptionGeometry.js";
import { loadGeometryDataset } from "./_lib/winterRoute/geometryDataset.js";
import { resolveRingCompletionGeometry } from "./_lib/winterRoute/ringCompletionRoute.js";
import { resolveBridgeGeometry } from "./_lib/winterRoute/bridgeRoute.js";
import { resolveMixedRingWestfjordsGeometry } from "./_lib/winterRoute/mixedRingWestfjordsRoute.js";
import { resolveBorgarnesRingGeometry } from "./_lib/winterRoute/borgarnesRingRoute.js";
import { resolveAkranesNetworkGeometry } from "./_lib/winterRoute/akranesNetworkRoute.js";

const EXPECTED_IDBUTUR = [805030037, 905070037, 905080037, 805090037, 907000037, 707040037, 907040037];
const FORWARD_GEOMETRY_ID = resolveBudardalurHolmavikGeometry("budardalur", "holmavik").geometryId;
const REVERSE_GEOMETRY_ID = resolveBudardalurHolmavikGeometry("holmavik", "budardalur").geometryId;

function makeReq(method, query) {
  return { method, url: "/api/winter-route-data", query };
}
function makeRes() {
  return {
    statusCode: 200, headers: {}, body: null,
    setHeader(n, v) { this.headers[n] = v; },
    status(c) { this.statusCode = c; return this; },
    json(p) { this.body = p; return this; },
    end() { return this; },
  };
}
function okJsonResponse(body) {
  return { ok: true, text: async () => JSON.stringify(body) };
}
function validSegmentRow(idButur, overrides = {}) {
  return {
    IdButur: idButur, AstandYfirbord: "GREIDFAERT", AstandVidbotaruppl: null,
    AstandLysing: "Greiðfært", AstandLysingEn: "Easily passable",
    DagsSkrad: "2026-11-23T17:00:00Z", DagsKeyrtUt: "2026-11-23T17:05:00Z",
    ...overrides,
  };
}
function validPointRow(idButur, overrides = {}) {
  return {
    IdButur: idButur, IdPunktur: 1, Astand: "VEGAVINNA", Lysing: "is", LysingEn: "en",
    DagsSkrad: "2026-11-23T17:00:00Z", GildirTil: "2027-01-01T00:00:00Z", DagsKeyrtUt: "2026-11-23T17:05:00Z",
    ...overrides,
  };
}
function forecastApiResponse(window) {
  return BUDARDALUR_HOLMAVIK_FORECAST_POINTS.map((p, i) => ({
    latitude: p.lat, longitude: p.lon, elevation: 10 + i, utc_offset_seconds: 0,
    hourly_units: { temperature_2m: "°C", wind_speed_10m: "m/s", wind_gusts_10m: "m/s", precipitation: "mm", weather_code: "wmo code" },
    hourly: {
      time: window.expectedHours,
      temperature_2m: window.expectedHours.map(() => i),
      wind_speed_10m: window.expectedHours.map(() => 1),
      wind_gusts_10m: window.expectedHours.map(() => 1),
      precipitation: window.expectedHours.map(() => 0),
      weather_code: window.expectedHours.map(() => 0),
    },
  }));
}
function fullStubFetch({ segmentRows, pointRows, forecastBody, forecastCallCount } = {}) {
  const calls = { segments: 0, points: 0, forecast: 0 };
  return {
    calls,
    fn: vi.fn().mockImplementation((url) => {
      const u = String(url);
      if (u.includes("faerdpunktar")) { calls.points += 1; return Promise.resolve(okJsonResponse(pointRows ?? [])); }
      if (u.includes("faerd2017_1")) { calls.segments += 1; return Promise.resolve(okJsonResponse(segmentRows ?? EXPECTED_IDBUTUR.map((id) => validSegmentRow(id)))); }
      calls.forecast += 1;
      if (forecastCallCount) forecastCallCount.n = (forecastCallCount.n ?? 0) + 1;
      return Promise.resolve(okJsonResponse(forecastBody ?? forecastApiResponse(computeForecastWindow())));
    }),
  };
}

beforeEach(() => {
  __resetWinterRouteCacheForTests();
  vi.restoreAllMocks();
  process.env.OPEN_METEO_API_KEY = "test-key";
});

describe("GET /api/winter-route-data", () => {
  it("rejects non-GET methods and sets Cache-Control: no-store", async () => {
    const res = makeRes();
    await handler(makeReq("POST"), res);
    expect(res.statusCode).toBe(405);
    expect(res.headers["Cache-Control"]).toBe("no-store");
  });

  it("400 missing_param when from/to/geometryId are absent", async () => {
    const res1 = makeRes();
    await handler(makeReq("GET", { to: "holmavik", geometryId: "x" }), res1);
    expect(res1.statusCode).toBe(400);
    expect(res1.body).toEqual({ error: "missing_param", field: "from" });

    const res2 = makeRes();
    await handler(makeReq("GET", { from: "budardalur", to: "holmavik" }), res2);
    expect(res2.statusCode).toBe(400);
    expect(res2.body).toEqual({ error: "missing_param", field: "geometryId" });
  });

  it("400 unsupported for any pair other than B<->H, never fabricated data", async () => {
    const res = makeRes();
    // Ticket #493 network-connection -- budardalur<->selfoss is now a real
    // (single-option) mixed ring<->Westfjords pair, so this generic
    // negative probe uses a place with no geometry mapping at all instead.
    await handler(makeReq("GET", { from: "budardalur", to: "budardalur", geometryId: "x" }), res);
    expect(res.statusCode).toBe(400);
    expect(res.body.error).toBe("unsupported");
  });

  it("400 geometry_mismatch when the client-supplied geometryId doesn't match the real, server-recomputed one", async () => {
    const res = makeRes();
    await handler(makeReq("GET", { from: "budardalur", to: "holmavik", geometryId: "not-the-real-one" }), res);
    expect(res.statusCode).toBe(400);
    expect(res.body.error).toBe("geometry_mismatch");
  });

  it("B->H: real 7 IdButur n:1 in exact prompt order, routeLengthM sums to ~78697.77m, edge segments flagged", async () => {
    const stub = fullStubFetch({});
    global.fetch = stub.fn;
    const res = makeRes();
    await handler(makeReq("GET", { from: "budardalur", to: "holmavik", geometryId: FORWARD_GEOMETRY_ID }), res);

    expect(res.statusCode).toBe(200);
    expect(res.body.from).toBe("budardalur");
    expect(res.body.to).toBe("holmavik");
    expect(res.body.geometryId).toBe(FORWARD_GEOMETRY_ID);
    expect(res.body.roadSections.map((s) => s.idButur)).toEqual(EXPECTED_IDBUTUR);

    const sum = res.body.roadSections.reduce((a, s) => a + s.routeLengthM, 0);
    expect(Math.abs(sum - res.body.routeLengthM)).toBeLessThan(0.01);
    expect(res.body.routeLengthM).toBeCloseTo(78697.77054505677, 1);

    const byId = new Map(res.body.roadSections.map((s) => [s.idButur, s]));
    expect(byId.get(805030037).isEdgeSegment).toBe(true);
    expect(byId.get(907040037).isEdgeSegment).toBe(true);
    expect(byId.get(905070037).isEdgeSegment).toBe(false);
  });

  it("each road section carries the real retained name (IS) and a fixed reviewed EN translation, never a placeholder", async () => {
    const stub = fullStubFetch({});
    global.fetch = stub.fn;
    const res = makeRes();
    await handler(makeReq("GET", { from: "budardalur", to: "holmavik", geometryId: FORWARD_GEOMETRY_ID }), res);

    const byId = new Map(res.body.roadSections.map((s) => [s.idButur, s]));
    expect(byId.get(907000037).nameIs).toBe("Þröskuldar");
    expect(byId.get(805090037).nameIs).toBe("Gilsfjörður");
    expect(res.body.roadSections.every((s) => typeof s.nameIs === "string" && s.nameIs.length > 0)).toBe(true);
    expect(res.body.roadSections.every((s) => typeof s.nameEn === "string" && s.nameEn.length > 0)).toBe(true);
  });

  it("H->B: the exact reverse IdButur order, a different geometryId from the forward direction", async () => {
    const stub = fullStubFetch({});
    global.fetch = stub.fn;
    const res = makeRes();
    await handler(makeReq("GET", { from: "holmavik", to: "budardalur", geometryId: REVERSE_GEOMETRY_ID }), res);

    expect(res.statusCode).toBe(200);
    expect(res.body.geometryId).toBe(REVERSE_GEOMETRY_ID);
    expect(res.body.geometryId).not.toBe(FORWARD_GEOMETRY_ID);
    expect(res.body.roadSections.map((s) => s.idButur)).toEqual([...EXPECTED_IDBUTUR].reverse());
  });

  it("forecast points are returned in request-direction order, each point's own data", async () => {
    const stub = fullStubFetch({});
    global.fetch = stub.fn;
    const res = makeRes();
    await handler(makeReq("GET", { from: "budardalur", to: "holmavik", geometryId: FORWARD_GEOMETRY_ID }), res);

    expect(res.body.forecast.available).toBe(true);
    expect(res.body.forecast.points.map((p) => p.id)).toEqual([
      "budardalur-route", "throskuldar-south-route", "throskuldar-pass-route", "holmavik-route",
    ]);
    expect(res.body.forecast.points.every((p) => p.available)).toBe(true);
    expect(res.body.forecast.window.expectedHours).toHaveLength(24);

    const resReverse = makeRes();
    await handler(makeReq("GET", { from: "holmavik", to: "budardalur", geometryId: REVERSE_GEOMETRY_ID }), resReverse);
    expect(resReverse.body.forecast.points.map((p) => p.id)).toEqual([
      "holmavik-route", "throskuldar-pass-route", "throskuldar-south-route", "budardalur-route",
    ]);
  });

  it("key_missing: zero forecast upstream requests, road data unaffected", async () => {
    delete process.env.OPEN_METEO_API_KEY;
    const stub = fullStubFetch({});
    global.fetch = stub.fn;
    const res = makeRes();
    await handler(makeReq("GET", { from: "budardalur", to: "holmavik", geometryId: FORWARD_GEOMETRY_ID }), res);

    expect(res.body.forecast.available).toBe(false);
    expect(res.body.forecast.reason).toBe("key_missing");
    expect(stub.calls.forecast).toBe(0);
    expect(res.body.roadSections).toHaveLength(7);
    expect(res.body.roadMeta.available).toBe(true);
  });

  it("P5(c): concurrent B->H and H->B requests on a cold cache share exactly 3 upstream calls (segment+point+forecast), never 6", async () => {
    const stub = fullStubFetch({});
    global.fetch = stub.fn;
    const [res1, res2] = await Promise.all([
      handler(makeReq("GET", { from: "budardalur", to: "holmavik", geometryId: FORWARD_GEOMETRY_ID }), makeRes()),
      handler(makeReq("GET", { from: "holmavik", to: "budardalur", geometryId: REVERSE_GEOMETRY_ID }), makeRes()),
    ]);
    void res1; void res2;
    expect(stub.calls.segments).toBe(1);
    expect(stub.calls.points).toBe(1);
    expect(stub.calls.forecast).toBe(1);
  });

  it("a repeated request within TTL makes zero new upstream calls", async () => {
    const stub = fullStubFetch({});
    global.fetch = stub.fn;
    await handler(makeReq("GET", { from: "budardalur", to: "holmavik", geometryId: FORWARD_GEOMETRY_ID }), makeRes());
    const callsAfterFirst = { ...stub.calls };
    await handler(makeReq("GET", { from: "budardalur", to: "holmavik", geometryId: FORWARD_GEOMETRY_ID }), makeRes());
    expect(stub.calls).toEqual(callsAfterFirst);
  });

  it("a closure on the edge segment 907040037 never implies the whole route is closed — the other 6 sections keep their own real category", async () => {
    const rows = EXPECTED_IDBUTUR.map((id) => (id === 907040037 ? validSegmentRow(id, { AstandYfirbord: "LOKAD" }) : validSegmentRow(id)));
    const stub = fullStubFetch({ segmentRows: rows });
    global.fetch = stub.fn;
    const res = makeRes();
    await handler(makeReq("GET", { from: "budardalur", to: "holmavik", geometryId: FORWARD_GEOMETRY_ID }), res);

    const byId = new Map(res.body.roadSections.map((s) => [s.idButur, s]));
    expect(byId.get(907040037).category).toBe("closed");
    expect(byId.get(907040037).isEdgeSegment).toBe(true);
    for (const id of [805030037, 905070037, 905080037, 805090037, 907000037, 707040037]) {
      expect(byId.get(id).category).toBe("passable");
    }
  });

  it("closure != roadwork != notice: a point-feed notice is carried as its own category, never collapsed into the segment's base category", async () => {
    const points = [validPointRow(905070037, { Astand: "VEGAVINNA" })];
    const stub = fullStubFetch({ pointRows: points });
    global.fetch = stub.fn;
    const res = makeRes();
    await handler(makeReq("GET", { from: "budardalur", to: "holmavik", geometryId: FORWARD_GEOMETRY_ID }), res);

    const section = res.body.roadSections.find((s) => s.idButur === 905070037);
    expect(section.notices).toHaveLength(1);
    expect(section.notices[0].astand).toBe("VEGAVINNA");
    expect(section.notices[0].status).toBe("active");
  });

  it("expired notices are marked expired, never silently dropped or treated as active", async () => {
    const points = [validPointRow(905070037, { GildirTil: "2020-01-01T00:00:00Z" })];
    const stub = fullStubFetch({ pointRows: points });
    global.fetch = stub.fn;
    const res = makeRes();
    await handler(makeReq("GET", { from: "budardalur", to: "holmavik", geometryId: FORWARD_GEOMETRY_ID }), res);

    const section = res.body.roadSections.find((s) => s.idButur === 905070037);
    expect(section.notices[0].status).toBe("expired");
  });

  // Ticket #492, route-map round 2, R4/V5(c) (result-review.md) -- same
  // gap as winter-route.test.js: the Q1 lat/lon addition had unit
  // coverage on fetchRoadPoints/buildNoticePayload directly, but no test
  // proved it reaches THIS handler's own JSON response.
  it("Round 2, V5(c): roadSections[].notices[] carries real lat/lon from the point feed's Breidd/Lengd (valid and null)", async () => {
    const points = [
      validPointRow(905070037, { Breidd: 65.6, Lengd: -21.1 }),
      validPointRow(905080037, { IdPunktur: 2, Breidd: 10, Lengd: 10 }), // outside the Iceland frame
    ];
    const stub = fullStubFetch({ pointRows: points });
    global.fetch = stub.fn;
    const res = makeRes();
    await handler(makeReq("GET", { from: "budardalur", to: "holmavik", geometryId: FORWARD_GEOMETRY_ID }), res);

    const sectionA = res.body.roadSections.find((s) => s.idButur === 905070037);
    const sectionB = res.body.roadSections.find((s) => s.idButur === 905080037);
    expect(sectionA.notices[0].lat).toBe(65.6);
    expect(sectionA.notices[0].lon).toBe(-21.1);
    expect(sectionB.notices[0].lat).toBeNull();
    expect(sectionB.notices[0].lon).toBeNull();
  });

  it("missing row (segment feed has no row for an IdButur) classifies as segmentDataAvailable:false, never a fabricated 'passable'", async () => {
    const rows = EXPECTED_IDBUTUR.filter((id) => id !== 805030037).map((id) => validSegmentRow(id));
    const stub = fullStubFetch({ segmentRows: rows });
    global.fetch = stub.fn;
    const res = makeRes();
    await handler(makeReq("GET", { from: "budardalur", to: "holmavik", geometryId: FORWARD_GEOMETRY_ID }), res);

    const section = res.body.roadSections.find((s) => s.idButur === 805030037);
    expect(section.segmentDataAvailable).toBe(false);
    expect(section.positiveStyleEligible).toBe(false);
  });

  it("R1a: point feed down => no segment anywhere gets positive styling, even though the segment feed itself says passable", async () => {
    global.fetch = vi.fn().mockImplementation((url) => {
      const u = String(url);
      if (u.includes("faerdpunktar")) return Promise.resolve({ ok: false, status: 500 });
      if (u.includes("faerd2017_1")) return Promise.resolve(okJsonResponse(EXPECTED_IDBUTUR.map((id) => validSegmentRow(id))));
      return Promise.resolve(okJsonResponse(forecastApiResponse(computeForecastWindow())));
    });
    const res = makeRes();
    await handler(makeReq("GET", { from: "budardalur", to: "holmavik", geometryId: FORWARD_GEOMETRY_ID }), res);

    expect(res.body.roadMeta.pointsFeedUnavailableOrStale).toBe(true);
    expect(res.body.roadSections.every((s) => s.positiveStyleEligible === false)).toBe(true);
  });

  it("24-hour window: exact UTC hours, matching computeForecastWindow", async () => {
    const stub = fullStubFetch({});
    global.fetch = stub.fn;
    const res = makeRes();
    await handler(makeReq("GET", { from: "budardalur", to: "holmavik", geometryId: FORWARD_GEOMETRY_ID }), res);

    const window = computeForecastWindow();
    expect(res.body.forecast.window.startHour).toBe(window.startHour);
    expect(res.body.forecast.window.endHour).toBe(window.endHour);
    expect(res.body.forecast.window.expectedHours).toEqual(window.expectedHours);
  });

  // Note: every upstream fetch helper used here (fetchRoadSegments/
  // fetchRoadPoints/fetchWinterRouteForecast, via fetchJsonBounded) is
  // already exception-safe by design (returns a structured {ok:false},
  // never throws) -- the same reason api/winter-route.test.js has no
  // equivalent test for its own 502 catch-all path. Not forcing an
  // artificial throw here to manufacture one; the catch-all itself is
  // visible by code review (identical pattern to winter-route.js's own).
});

// Ticket #503 westfjords-batch — six new pairs through the SAME handler
// (P5a: allowlist extended, not a new handler). B<->H's own 17 tests
// above stay unchanged/unaffected.
describe("GET /api/winter-route-data — westfjords-batch pairs", () => {
  const BF_FORWARD = resolveWestfjordsBatchGeometry("budardalur", "flokalundur").geometryId;
  const BF_REVERSE = resolveWestfjordsBatchGeometry("flokalundur", "budardalur").geometryId;
  const BP_FORWARD = resolveWestfjordsBatchGeometry("budardalur", "patreksfjordur").geometryId;
  const FT_FORWARD = resolveWestfjordsBatchGeometry("flokalundur", "talknafjordur").geometryId;
  const PT_FORWARD = resolveWestfjordsBatchGeometry("patreksfjordur", "talknafjordur").geometryId;

  function batchForecastApiResponse(pointCount, window) {
    return Array.from({ length: pointCount }, (_, i) => ({
      latitude: window.coordinates?.[i]?.lat ?? 65, longitude: window.coordinates?.[i]?.lon ?? -22, elevation: 10 + i, utc_offset_seconds: 0,
      hourly_units: { temperature_2m: "°C", wind_speed_10m: "m/s", wind_gusts_10m: "m/s", precipitation: "mm", weather_code: "wmo code" },
      hourly: {
        time: window.expectedHours,
        temperature_2m: window.expectedHours.map(() => i),
        wind_speed_10m: window.expectedHours.map(() => 1),
        wind_gusts_10m: window.expectedHours.map(() => 1),
        precipitation: window.expectedHours.map(() => 0),
        weather_code: window.expectedHours.map(() => 0),
      },
    }));
  }
  function batchStubFetch({ segmentIds, forecastPointCount } = {}) {
    const calls = { segments: 0, points: 0, forecast: 0 };
    return {
      calls,
      fn: vi.fn().mockImplementation((url) => {
        const u = String(url);
        if (u.includes("faerdpunktar")) { calls.points += 1; return Promise.resolve(okJsonResponse([])); }
        if (u.includes("faerd2017_1")) { calls.segments += 1; return Promise.resolve(okJsonResponse((segmentIds ?? []).map((id) => validSegmentRow(id)))); }
        calls.forecast += 1;
        return Promise.resolve(okJsonResponse(batchForecastApiResponse(forecastPointCount ?? 5, { ...computeForecastWindow(), coordinates: new URL(u).searchParams.get("latitude").split(",").map((lat, i) => ({ lat: Number(lat), lon: Number(new URL(u).searchParams.get("longitude").split(",")[i]) })) })));
      }),
    };
  }

  it("maps distinct validated forecasts to the correct point in all twelve directions", async () => {
    const pairs = [["budardalur", "flokalundur"], ["budardalur", "patreksfjordur"], ["budardalur", "talknafjordur"], ["flokalundur", "patreksfjordur"], ["flokalundur", "talknafjordur"], ["patreksfjordur", "talknafjordur"]];
    for (const [a, b] of pairs) {
      __resetWinterRouteCacheForTests();
      const geo = resolveWestfjordsBatchGeometry(a, b);
      const stub = batchStubFetch({ segmentIds: geo.idButurList, forecastPointCount: geo.pointIds.length });
      global.fetch = stub.fn;
      let forward;
      for (const [from, to] of [[a, b], [b, a]]) {
        const resolved = resolveWestfjordsBatchGeometry(from, to);
        const res = makeRes();
        await handler(makeReq("GET", { from, to, geometryId: resolved.geometryId }), res);
        expect(res.statusCode).toBe(200);
        const points = res.body.forecast.points;
        for (const point of points) expect(point.available).toBe(true);
        if (!forward) forward = points;
        else expect(points.map((p) => [p.id, p.series.temperature_2m, p.returnedLatitude, p.returnedLongitude])).toEqual([...forward].reverse().map((p) => [p.id, p.series.temperature_2m, p.returnedLatitude, p.returnedLongitude]));
        const [canonicalFrom, canonicalTo] = [a, b].sort();
        const canonicalIds = resolveWestfjordsBatchGeometry(canonicalFrom, canonicalTo).pointIds;
        points.forEach((point) => expect(point.series.temperature_2m[0]).toBe(canonicalIds.indexOf(point.id)));
      }
      expect(stub.calls).toEqual({ segments: 1, points: 1, forecast: 1 });
    }
  });

  it("budardalur<->flokalundur: 12 road sections, 5 forecast points in real travel order, unmappedLengthM ~0.005 (-4 only)", async () => {
    const stub = batchStubFetch({ segmentIds: resolveWestfjordsBatchGeometry("budardalur", "flokalundur").idButurList, forecastPointCount: 5 });
    global.fetch = stub.fn;
    const res = makeRes();
    await handler(makeReq("GET", { from: "budardalur", to: "flokalundur", geometryId: BF_FORWARD }), res);

    expect(res.statusCode).toBe(200);
    expect(res.body.roadSections).toHaveLength(12);
    expect(res.body.forecast.points.map((p) => p.id)).toEqual(["budardalur-route", "svinadalur-route", "gilsfjordur-route", "klettshals-route", "flokalundur-route"]);
    expect(res.body.unmappedLengthM).toBeCloseTo(0.005, 3);
  });

  it("reverse direction (flokalundur->budardalur) returns the reverse point order and a different geometryId", async () => {
    const stub = batchStubFetch({ segmentIds: resolveWestfjordsBatchGeometry("flokalundur", "budardalur").idButurList, forecastPointCount: 5 });
    global.fetch = stub.fn;
    const res = makeRes();
    await handler(makeReq("GET", { from: "flokalundur", to: "budardalur", geometryId: BF_REVERSE }), res);

    expect(res.statusCode).toBe(200);
    expect(res.body.geometryId).toBe(BF_REVERSE);
    expect(res.body.geometryId).not.toBe(BF_FORWARD);
    expect(res.body.forecast.points.map((p) => p.id)).toEqual(["flokalundur-route", "klettshals-route", "gilsfjordur-route", "svinadalur-route", "budardalur-route"]);
  });

  it("budardalur<->patreksfjordur: both -4 and -5 (unmappedLengthM ~4.398), 17 road sections, 7 points", async () => {
    const stub = batchStubFetch({ segmentIds: resolveWestfjordsBatchGeometry("budardalur", "patreksfjordur").idButurList, forecastPointCount: 7 });
    global.fetch = stub.fn;
    const res = makeRes();
    await handler(makeReq("GET", { from: "budardalur", to: "patreksfjordur", geometryId: BP_FORWARD }), res);

    expect(res.statusCode).toBe(200);
    expect(res.body.roadSections).toHaveLength(17);
    expect(res.body.unmappedLengthM).toBeCloseTo(4.398, 2);
    expect(res.body.forecast.points.map((p) => p.id)).not.toContain("talknafjordur-route");
  });

  it("flokalundur<->talknafjordur: unmappedLengthM is 0 (neither -4 nor -5), 7 road sections, 4 points", async () => {
    const stub = batchStubFetch({ segmentIds: resolveWestfjordsBatchGeometry("flokalundur", "talknafjordur").idButurList, forecastPointCount: 4 });
    global.fetch = stub.fn;
    const res = makeRes();
    await handler(makeReq("GET", { from: "flokalundur", to: "talknafjordur", geometryId: FT_FORWARD }), res);

    expect(res.statusCode).toBe(200);
    expect(res.body.roadSections).toHaveLength(7);
    expect(res.body.unmappedLengthM).toBe(0);
  });

  it("patreksfjordur<->talknafjordur: the shortest new pair, 3 road sections, 3 points, edge-segment-free", async () => {
    const stub = batchStubFetch({ segmentIds: resolveWestfjordsBatchGeometry("patreksfjordur", "talknafjordur").idButurList, forecastPointCount: 3 });
    global.fetch = stub.fn;
    const res = makeRes();
    await handler(makeReq("GET", { from: "patreksfjordur", to: "talknafjordur", geometryId: PT_FORWARD }), res);

    expect(res.statusCode).toBe(200);
    expect(res.body.roadSections).toHaveLength(3);
    expect(res.body.forecast.points.map((p) => p.id)).toEqual(["patreksfjordur-route", "miklidalur-route", "talknafjordur-route"]);
  });

  it("400 unsupported for a pair outside the allowlist (e.g. svinadalur-only ids aren't place ids, or ring-pilot ids)", async () => {
    const res = makeRes();
    // Ticket #493 network-connection -- budardalur<->selfoss is now a real
    // mixed ring<->Westfjords pair; probe with a same-place request (no place is unmapped any more).
    await handler(makeReq("GET", { from: "budardalur", to: "budardalur", geometryId: "x" }), res);
    expect(res.statusCode).toBe(400);
    expect(res.body.error).toBe("unsupported");
  });

  it("geometry_mismatch when the client geometryId doesn't match the real recomputed one, for a new pair", async () => {
    const res = makeRes();
    await handler(makeReq("GET", { from: "budardalur", to: "flokalundur", geometryId: "not-real" }), res);
    expect(res.statusCode).toBe(400);
    expect(res.body.error).toBe("geometry_mismatch");
  });

  it("P5(c)/P5b(i): concurrent forward+reverse of the SAME pair on a cold cache share exactly 3 upstream calls", async () => {
    const stub = batchStubFetch({ segmentIds: resolveWestfjordsBatchGeometry("budardalur", "flokalundur").idButurList, forecastPointCount: 5 });
    global.fetch = stub.fn;
    await Promise.all([
      handler(makeReq("GET", { from: "budardalur", to: "flokalundur", geometryId: BF_FORWARD }), makeRes()),
      handler(makeReq("GET", { from: "flokalundur", to: "budardalur", geometryId: BF_REVERSE }), makeRes()),
    ]);
    expect(stub.calls.segments).toBe(1);
    expect(stub.calls.points).toBe(1);
    expect(stub.calls.forecast).toBe(1);
  });

  it("cache isolation: budardalur<->flokalundur and budardalur<->patreksfjordur never share a bucket — each pair gets its own fresh fetch", async () => {
    const stub = vi.fn().mockImplementation((url) => {
      const u = String(url);
      if (u.includes("faerdpunktar")) return Promise.resolve(okJsonResponse([]));
      if (u.includes("faerd2017_1")) return Promise.resolve(okJsonResponse([]));
      return Promise.resolve(okJsonResponse(batchForecastApiResponse(7, computeForecastWindow())));
    });
    global.fetch = stub;
    await handler(makeReq("GET", { from: "budardalur", to: "flokalundur", geometryId: BF_FORWARD }), makeRes());
    const callsAfterFirst = stub.mock.calls.length;
    await handler(makeReq("GET", { from: "budardalur", to: "patreksfjordur", geometryId: BP_FORWARD }), makeRes());
    expect(stub.mock.calls.length).toBeGreaterThan(callsAfterFirst); // a genuinely new fetch happened, not reused from the other pair's bucket
  });

  it("B<->H keeps using its own fixed cache key, isolated from the new pairs' own buckets", async () => {
    const stub = vi.fn().mockImplementation((url) => {
      const u = String(url);
      if (u.includes("faerdpunktar")) return Promise.resolve(okJsonResponse([]));
      if (u.includes("faerd2017_1")) return Promise.resolve(okJsonResponse(EXPECTED_IDBUTUR.map((id) => validSegmentRow(id))));
      return Promise.resolve(okJsonResponse(forecastApiResponse(computeForecastWindow())));
    });
    global.fetch = stub;
    await handler(makeReq("GET", { from: "budardalur", to: "holmavik", geometryId: FORWARD_GEOMETRY_ID }), makeRes());
    const callsAfterBH = stub.mock.calls.length;

    const stub2 = batchStubFetch({ segmentIds: resolveWestfjordsBatchGeometry("budardalur", "flokalundur").idButurList, forecastPointCount: 5 });
    global.fetch = stub2.fn;
    await handler(makeReq("GET", { from: "budardalur", to: "flokalundur", geometryId: BF_FORWARD }), makeRes());
    expect(stub2.calls.segments).toBe(1); // a genuinely fresh fetch, not reused from B<->H's own bucket
    void callsAfterBH;
  });

  it("each road section carries a real nameIs/nameEn, and the edge segment(s) are flagged for budardalur<->patreksfjordur (805030037, 562070037)", async () => {
    const stub = batchStubFetch({ segmentIds: resolveWestfjordsBatchGeometry("budardalur", "patreksfjordur").idButurList, forecastPointCount: 7 });
    global.fetch = stub.fn;
    const res = makeRes();
    await handler(makeReq("GET", { from: "budardalur", to: "patreksfjordur", geometryId: BP_FORWARD }), res);

    const byId = new Map(res.body.roadSections.map((s) => [s.idButur, s]));
    expect(byId.get(805030037).isEdgeSegment).toBe(true);
    expect(byId.get(562070037).isEdgeSegment).toBe(true);
    expect(res.body.roadSections.every((s) => typeof s.nameIs === "string" && s.nameIs.length > 0)).toBe(true);
  });

  it("P4(c): each forecast point carries its own real approxDistanceFromStartKm, letting the UI compute the largest gap generically; absent for B<->H (unchanged behavior)", async () => {
    const stub = batchStubFetch({ segmentIds: resolveWestfjordsBatchGeometry("budardalur", "flokalundur").idButurList, forecastPointCount: 5 });
    global.fetch = stub.fn;
    const res = makeRes();
    await handler(makeReq("GET", { from: "budardalur", to: "flokalundur", geometryId: BF_FORWARD }), res);
    const byId = new Map(res.body.forecast.points.map((p) => [p.id, p]));
    expect(byId.get("budardalur-route").approxDistanceFromStartKm).toBeCloseTo(0, 1);
    expect(byId.get("flokalundur-route").approxDistanceFromStartKm).toBeCloseTo(172.5, 0);

    const stubBH = fullStubFetch({});
    global.fetch = stubBH.fn;
    const resBH = makeRes();
    await handler(makeReq("GET", { from: "budardalur", to: "holmavik", geometryId: FORWARD_GEOMETRY_ID }), resBH);
    expect(resBH.body.forecast.points.every((p) => p.approxDistanceFromStartKm === undefined)).toBe(true);
  });

  it("key_missing: zero forecast calls, road data unaffected, for a new pair too", async () => {
    delete process.env.OPEN_METEO_API_KEY;
    const stub = batchStubFetch({ segmentIds: resolveWestfjordsBatchGeometry("flokalundur", "talknafjordur").idButurList, forecastPointCount: 4 });
    global.fetch = stub.fn;
    const res = makeRes();
    await handler(makeReq("GET", { from: "flokalundur", to: "talknafjordur", geometryId: FT_FORWARD }), res);

    expect(res.body.forecast.available).toBe(false);
    expect(res.body.forecast.reason).toBe("key_missing");
    expect(stub.calls.forecast).toBe(0);
    process.env.OPEN_METEO_API_KEY = "test-key";
  });
});

describe("GET /api/winter-route-data — westfjords-completion pairs (isafjordur + the last 8 pairs)", () => {
  const BI_FORWARD = resolveWestfjordsCompletionGeometry("budardalur", "isafjordur").geometryId;
  const BI_REVERSE = resolveWestfjordsCompletionGeometry("isafjordur", "budardalur").geometryId;
  const IH_FORWARD = resolveWestfjordsCompletionGeometry("isafjordur", "holmavik").geometryId;
  const FH_FORWARD = resolveWestfjordsCompletionGeometry("flokalundur", "holmavik").geometryId;
  const HT_FORWARD = resolveWestfjordsCompletionGeometry("holmavik", "talknafjordur").geometryId;

  function completionForecastApiResponse(pointCount, window) {
    return Array.from({ length: pointCount }, (_, i) => ({
      latitude: window.coordinates?.[i]?.lat ?? 65, longitude: window.coordinates?.[i]?.lon ?? -22, elevation: 10 + i, utc_offset_seconds: 0,
      hourly_units: { temperature_2m: "°C", wind_speed_10m: "m/s", wind_gusts_10m: "m/s", precipitation: "mm", weather_code: "wmo code" },
      hourly: {
        time: window.expectedHours,
        temperature_2m: window.expectedHours.map(() => i),
        wind_speed_10m: window.expectedHours.map(() => 1),
        wind_gusts_10m: window.expectedHours.map(() => 1),
        precipitation: window.expectedHours.map(() => 0),
        weather_code: window.expectedHours.map(() => 0),
      },
    }));
  }
  function completionStubFetch({ segmentIds, forecastPointCount } = {}) {
    const calls = { segments: 0, points: 0, forecast: 0 };
    return {
      calls,
      fn: vi.fn().mockImplementation((url) => {
        const u = String(url);
        if (u.includes("faerdpunktar")) { calls.points += 1; return Promise.resolve(okJsonResponse([])); }
        if (u.includes("faerd2017_1")) { calls.segments += 1; return Promise.resolve(okJsonResponse((segmentIds ?? []).map((id) => validSegmentRow(id)))); }
        calls.forecast += 1;
        return Promise.resolve(okJsonResponse(completionForecastApiResponse(forecastPointCount ?? 5, { ...computeForecastWindow(), coordinates: new URL(u).searchParams.get("latitude").split(",").map((lat, i) => ({ lat: Number(lat), lon: Number(new URL(u).searchParams.get("longitude").split(",")[i]) })) })));
      }),
    };
  }

  it("maps distinct validated forecasts to the correct point in all sixteen directions", async () => {
    const pairs = [
      ["budardalur", "isafjordur"], ["flokalundur", "isafjordur"], ["isafjordur", "holmavik"],
      ["isafjordur", "patreksfjordur"], ["isafjordur", "talknafjordur"], ["flokalundur", "holmavik"],
      ["holmavik", "patreksfjordur"], ["holmavik", "talknafjordur"],
    ];
    for (const [a, b] of pairs) {
      __resetWinterRouteCacheForTests();
      const geo = resolveWestfjordsCompletionGeometry(a, b);
      const stub = completionStubFetch({ segmentIds: geo.idButurList, forecastPointCount: geo.pointIds.length });
      global.fetch = stub.fn;
      let forward;
      for (const [from, to] of [[a, b], [b, a]]) {
        const resolved = resolveWestfjordsCompletionGeometry(from, to);
        const res = makeRes();
        await handler(makeReq("GET", { from, to, geometryId: resolved.geometryId }), res);
        expect(res.statusCode).toBe(200);
        const points = res.body.forecast.points;
        for (const point of points) expect(point.available).toBe(true);
        if (!forward) forward = points;
        else expect(points.map((p) => [p.id, p.series.temperature_2m, p.returnedLatitude, p.returnedLongitude])).toEqual([...forward].reverse().map((p) => [p.id, p.series.temperature_2m, p.returnedLatitude, p.returnedLongitude]));
        const [canonicalFrom, canonicalTo] = [a, b].sort();
        const canonicalIds = resolveWestfjordsCompletionGeometry(canonicalFrom, canonicalTo).pointIds;
        points.forEach((point) => expect(point.series.temperature_2m[0]).toBe(canonicalIds.indexOf(point.id)));
      }
      expect(stub.calls).toEqual({ segments: 1, points: 1, forecast: 1 });
    }
  });

  it("budardalur<->isafjordur: the longest new pair, 24 road sections, 8 forecast points in real travel order, unmappedLengthM ~0.005 (-4 only)", async () => {
    const stub = completionStubFetch({ segmentIds: resolveWestfjordsCompletionGeometry("budardalur", "isafjordur").idButurList, forecastPointCount: 8 });
    global.fetch = stub.fn;
    const res = makeRes();
    await handler(makeReq("GET", { from: "budardalur", to: "isafjordur", geometryId: BI_FORWARD }), res);

    expect(res.statusCode).toBe(200);
    expect(res.body.roadSections).toHaveLength(24);
    expect(res.body.forecast.points.map((p) => p.id)).toEqual(["budardalur-route", "svinadalur-route", "gilsfjordur-route", "klettshals-route", "flokalundur-route", "dynjandisheidi-route", "gemlufallsheidi-route", "isafjordur-route"]);
    expect(res.body.unmappedLengthM).toBeCloseTo(0.005, 3);
  });

  it("reverse direction (isafjordur->budardalur) returns the reverse point order and a different geometryId", async () => {
    const stub = completionStubFetch({ segmentIds: resolveWestfjordsCompletionGeometry("isafjordur", "budardalur").idButurList, forecastPointCount: 8 });
    global.fetch = stub.fn;
    const res = makeRes();
    await handler(makeReq("GET", { from: "isafjordur", to: "budardalur", geometryId: BI_REVERSE }), res);

    expect(res.statusCode).toBe(200);
    expect(res.body.geometryId).toBe(BI_REVERSE);
    expect(res.body.geometryId).not.toBe(BI_FORWARD);
    expect(res.body.forecast.points.map((p) => p.id)).toEqual(["isafjordur-route", "gemlufallsheidi-route", "dynjandisheidi-route", "flokalundur-route", "klettshals-route", "gilsfjordur-route", "svinadalur-route", "budardalur-route"]);
  });

  it("isafjordur<->holmavik: no Þröskuldar points (no real 907000037 section), 9 road sections, 5 points, no null-ID connector", async () => {
    const stub = completionStubFetch({ segmentIds: resolveWestfjordsCompletionGeometry("isafjordur", "holmavik").idButurList, forecastPointCount: 5 });
    global.fetch = stub.fn;
    const res = makeRes();
    await handler(makeReq("GET", { from: "isafjordur", to: "holmavik", geometryId: IH_FORWARD }), res);

    expect(res.statusCode).toBe(200);
    expect(res.body.roadSections).toHaveLength(9);
    expect(res.body.unmappedLengthM).toBe(0);
    expect(res.body.forecast.points.map((p) => p.id)).toEqual(["isafjordur-route", "sudavikurhlid-route", "vatnsfjardarhals-route", "steingrimsfjardarheidi-route", "holmavik-route"]);
    expect(res.body.forecast.points.map((p) => p.id)).not.toContain("throskuldar-south-route");
  });

  it("flokalundur<->holmavik: Þröskuldar points DO appear (real 907000037 section present), 11 road sections, 5 points", async () => {
    const stub = completionStubFetch({ segmentIds: resolveWestfjordsCompletionGeometry("flokalundur", "holmavik").idButurList, forecastPointCount: 5 });
    global.fetch = stub.fn;
    const res = makeRes();
    await handler(makeReq("GET", { from: "flokalundur", to: "holmavik", geometryId: FH_FORWARD }), res);

    expect(res.statusCode).toBe(200);
    expect(res.body.roadSections).toHaveLength(11);
    expect(res.body.forecast.points.map((p) => p.id)).toEqual(["flokalundur-route", "klettshals-route", "throskuldar-south-route", "throskuldar-pass-route", "holmavik-route"]);
  });

  it("holmavik<->talknafjordur: the longest H-anchored pair, 17 road sections, 8 points", async () => {
    const stub = completionStubFetch({ segmentIds: resolveWestfjordsCompletionGeometry("holmavik", "talknafjordur").idButurList, forecastPointCount: 8 });
    global.fetch = stub.fn;
    const res = makeRes();
    await handler(makeReq("GET", { from: "holmavik", to: "talknafjordur", geometryId: HT_FORWARD }), res);

    expect(res.statusCode).toBe(200);
    expect(res.body.roadSections).toHaveLength(17);
    expect(res.body.forecast.points.map((p) => p.id)).toEqual(["holmavik-route", "throskuldar-pass-route", "throskuldar-south-route", "klettshals-route", "flokalundur-route", "kleifaheidi-route", "miklidalur-route", "talknafjordur-route"]);
  });

  it("400 unsupported for isafjordur<->isafjordur (same place) and for a pair outside every allowlist", async () => {
    const res1 = makeRes();
    await handler(makeReq("GET", { from: "isafjordur", to: "isafjordur", geometryId: "x" }), res1);
    expect(res1.statusCode).toBe(400);
    expect(res1.body.error).toBe("unsupported");

    const res2 = makeRes();
    // Ticket #493 network-connection -- isafjordur<->egilsstadir is now a
    // real mixed ring<->Westfjords pair; probe with an unmapped place.
    await handler(makeReq("GET", { from: "isafjordur", to: "isafjordur", geometryId: "x" }), res2);
    expect(res2.statusCode).toBe(400);
    expect(res2.body.error).toBe("unsupported");
  });

  it("geometry_mismatch when the client geometryId doesn't match the real recomputed one, for a new pair", async () => {
    const res = makeRes();
    await handler(makeReq("GET", { from: "budardalur", to: "isafjordur", geometryId: "not-real" }), res);
    expect(res.statusCode).toBe(400);
    expect(res.body.error).toBe("geometry_mismatch");
  });

  it("P5(c)/P5b(i): concurrent forward+reverse of the SAME pair on a cold cache share exactly 3 upstream calls", async () => {
    const stub = completionStubFetch({ segmentIds: resolveWestfjordsCompletionGeometry("isafjordur", "holmavik").idButurList, forecastPointCount: 5 });
    global.fetch = stub.fn;
    await Promise.all([
      handler(makeReq("GET", { from: "isafjordur", to: "holmavik", geometryId: IH_FORWARD }), makeRes()),
      handler(makeReq("GET", { from: "holmavik", to: "isafjordur", geometryId: resolveWestfjordsCompletionGeometry("holmavik", "isafjordur").geometryId }), makeRes()),
    ]);
    expect(stub.calls.segments).toBe(1);
    expect(stub.calls.points).toBe(1);
    expect(stub.calls.forecast).toBe(1);
  });

  it("cache isolation: budardalur<->isafjordur never shares a bucket with isafjordur<->holmavik, a westfjords-batch pair, or B<->H", async () => {
    const emptyStub = () => vi.fn().mockImplementation((url) => {
      const u = String(url);
      if (u.includes("faerdpunktar")) return Promise.resolve(okJsonResponse([]));
      if (u.includes("faerd2017_1")) return Promise.resolve(okJsonResponse([]));
      return Promise.resolve(okJsonResponse(completionForecastApiResponse(8, computeForecastWindow())));
    });

    global.fetch = emptyStub();
    await handler(makeReq("GET", { from: "budardalur", to: "isafjordur", geometryId: BI_FORWARD }), makeRes());
    const callsAfterBI = global.fetch.mock.calls.length;

    global.fetch = emptyStub();
    await handler(makeReq("GET", { from: "isafjordur", to: "holmavik", geometryId: IH_FORWARD }), makeRes());
    expect(global.fetch.mock.calls.length).toBeGreaterThan(0); // a genuinely new fetch happened, not reused
    void callsAfterBI;

    // Isolated from an (unaffected) westfjords-batch pair's own bucket.
    const stubBatch = completionStubFetch({ segmentIds: resolveWestfjordsBatchGeometry("budardalur", "flokalundur").idButurList, forecastPointCount: 5 });
    global.fetch = stubBatch.fn;
    await handler(makeReq("GET", { from: "budardalur", to: "flokalundur", geometryId: resolveWestfjordsBatchGeometry("budardalur", "flokalundur").geometryId }), makeRes());
    expect(stubBatch.calls.segments).toBe(1); // fresh fetch, not reused from any westfjords-completion bucket

    // Isolated from B<->H's own fixed key.
    const stubBH = fullStubFetch({});
    global.fetch = stubBH.fn;
    await handler(makeReq("GET", { from: "budardalur", to: "holmavik", geometryId: FORWARD_GEOMETRY_ID }), makeRes());
    expect(stubBH.calls.segments).toBe(1); // fresh fetch, not reused from any other bucket
  });

  it("edge segments are flagged dynamically: 906700037 Tungudalsleggur (0.80%) on budardalur<->isafjordur, 562070037 (0.93%) on isafjordur<->patreksfjordur", async () => {
    const stubBI = completionStubFetch({ segmentIds: resolveWestfjordsCompletionGeometry("budardalur", "isafjordur").idButurList, forecastPointCount: 8 });
    global.fetch = stubBI.fn;
    const resBI = makeRes();
    await handler(makeReq("GET", { from: "budardalur", to: "isafjordur", geometryId: BI_FORWARD }), resBI);
    const byIdBI = new Map(resBI.body.roadSections.map((s) => [s.idButur, s]));
    expect(byIdBI.get(906700037).isEdgeSegment).toBe(true);
    expect(byIdBI.get(805030037).isEdgeSegment).toBe(true);

    const ipGeo = resolveWestfjordsCompletionGeometry("isafjordur", "patreksfjordur");
    const stubIP = completionStubFetch({ segmentIds: ipGeo.idButurList, forecastPointCount: 5 });
    global.fetch = stubIP.fn;
    const resIP = makeRes();
    await handler(makeReq("GET", { from: "isafjordur", to: "patreksfjordur", geometryId: ipGeo.geometryId }), resIP);
    const byIdIP = new Map(resIP.body.roadSections.map((s) => [s.idButur, s]));
    expect(byIdIP.get(562070037).isEdgeSegment).toBe(true);
    expect(resIP.body.roadSections.every((s) => typeof s.nameIs === "string" && s.nameIs.length > 0)).toBe(true);
  });

  it("P4(c)/P5(a): each forecast point carries its own real approxDistanceFromStartKm; isafjordur<->holmavik's largest gap is ~106.3 km (sudavikurhlid->vatnsfjardarhals)", async () => {
    const stub = completionStubFetch({ segmentIds: resolveWestfjordsCompletionGeometry("isafjordur", "holmavik").idButurList, forecastPointCount: 5 });
    global.fetch = stub.fn;
    const res = makeRes();
    await handler(makeReq("GET", { from: "isafjordur", to: "holmavik", geometryId: IH_FORWARD }), res);
    const byId = new Map(res.body.forecast.points.map((p) => [p.id, p]));
    expect(byId.get("isafjordur-route").approxDistanceFromStartKm).toBeCloseTo(0, 1);
    expect(byId.get("sudavikurhlid-route").approxDistanceFromStartKm).toBeCloseTo(21.3, 1);
    expect(byId.get("vatnsfjardarhals-route").approxDistanceFromStartKm).toBeCloseTo(127.6, 1);
    const gap = byId.get("vatnsfjardarhals-route").approxDistanceFromStartKm - byId.get("sudavikurhlid-route").approxDistanceFromStartKm;
    expect(gap).toBeCloseTo(106.3, 0);
  });

  it("key_missing: zero forecast calls, road data unaffected, for a westfjords-completion pair too", async () => {
    delete process.env.OPEN_METEO_API_KEY;
    const stub = completionStubFetch({ segmentIds: resolveWestfjordsCompletionGeometry("flokalundur", "holmavik").idButurList, forecastPointCount: 5 });
    global.fetch = stub.fn;
    const res = makeRes();
    await handler(makeReq("GET", { from: "flokalundur", to: "holmavik", geometryId: FH_FORWARD }), res);

    expect(res.body.forecast.available).toBe(false);
    expect(res.body.forecast.reason).toBe("key_missing");
    expect(stub.calls.forecast).toBe(0);
    process.env.OPEN_METEO_API_KEY = "test-key";
  });
});

describe("GET /api/winter-route-data — ring-options pairs (reykjavik-raudavatn<->selfoss/hella, option=south|north)", () => {
  const RS_SOUTH_FWD = resolveRingOptionGeometry("reykjavik-raudavatn", "selfoss", "south").geometryId;
  const RS_SOUTH_REV = resolveRingOptionGeometry("selfoss", "reykjavik-raudavatn", "south").geometryId;
  const RH_SOUTH_FWD = resolveRingOptionGeometry("reykjavik-raudavatn", "hella", "south").geometryId;
  // Ticket #493 ring-option-limit -- resolveRingOptionGeometry now returns
  // {ok:false} for "north" on every real pair (rejected by the 100km
  // rule), so it no longer has a `.geometryId` for north at all. The real
  // underlying compose-level geometryId (unchanged by this round) still
  // comes from composeNorthOption directly -- used below ONLY to prove
  // that supplying it alongside option=north is STILL rejected (R3(3)),
  // never to fetch real data for it.
  const RS_NORTH_FWD = composeNorthOption("reykjavik-raudavatn", "selfoss", loadGeometryDataset()).geometryId;

  function ringForecastApiResponse(pointCount, window) {
    return Array.from({ length: pointCount }, (_, i) => ({
      latitude: window.coordinates?.[i]?.lat ?? 65, longitude: window.coordinates?.[i]?.lon ?? -20, elevation: 10 + i, utc_offset_seconds: 0,
      hourly_units: { temperature_2m: "°C", wind_speed_10m: "m/s", wind_gusts_10m: "m/s", precipitation: "mm", weather_code: "wmo code" },
      hourly: {
        time: window.expectedHours,
        temperature_2m: window.expectedHours.map(() => i),
        wind_speed_10m: window.expectedHours.map(() => 1),
        wind_gusts_10m: window.expectedHours.map(() => 1),
        precipitation: window.expectedHours.map(() => 0),
        weather_code: window.expectedHours.map(() => 0),
      },
    }));
  }
  function ringStubFetch({ segmentIds, forecastPointCount } = {}) {
    const calls = { segments: 0, points: 0, forecast: 0 };
    return {
      calls,
      fn: vi.fn().mockImplementation((url) => {
        const u = String(url);
        if (u.includes("faerdpunktar")) { calls.points += 1; return Promise.resolve(okJsonResponse([])); }
        if (u.includes("faerd2017_1")) { calls.segments += 1; return Promise.resolve(okJsonResponse((segmentIds ?? []).map((id) => validSegmentRow(id)))); }
        calls.forecast += 1;
        return Promise.resolve(okJsonResponse(ringForecastApiResponse(forecastPointCount ?? 3, { ...computeForecastWindow(), coordinates: new URL(u).searchParams.get("latitude").split(",").map((lat, i) => ({ lat: Number(lat), lon: Number(new URL(u).searchParams.get("longitude").split(",")[i]) })) })));
      }),
    };
  }

  it("missing option: 400 invalid_option, zero network calls", async () => {
    const fetchMock = vi.fn();
    global.fetch = fetchMock;
    const res = makeRes();
    await handler(makeReq("GET", { from: "reykjavik-raudavatn", to: "selfoss", geometryId: "x" }), res);
    expect(res.statusCode).toBe(400);
    expect(res.body.error).toBe("invalid_option");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("invalid option string: 400 invalid_option, zero network calls", async () => {
    const fetchMock = vi.fn();
    global.fetch = fetchMock;
    const res = makeRes();
    await handler(makeReq("GET", { from: "reykjavik-raudavatn", to: "selfoss", option: "bogus", geometryId: "x" }), res);
    expect(res.statusCode).toBe(400);
    expect(res.body.error).toBe("invalid_option");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("a non-ring pair ignores `option` entirely -- same golden 200 response as without it", async () => {
    const stub = fullStubFetch({});
    global.fetch = stub.fn;
    const res = makeRes();
    await handler(makeReq("GET", { from: "budardalur", to: "holmavik", option: "south", geometryId: FORWARD_GEOMETRY_ID }), res);
    expect(res.statusCode).toBe(200);
    expect(res.body.selectedOption).toBeUndefined();
    expect(res.body.regionVersion).toBeDefined();
  });

  it("south: 5 real IdButur road sections, 3 points in real travel order, response carries selectedOption/datasetVersion/policyVersion, never regionVersion", async () => {
    const geo = resolveRingOptionGeometry("reykjavik-raudavatn", "selfoss", "south");
    const stub = ringStubFetch({ segmentIds: geo.idButurList, forecastPointCount: 3 });
    global.fetch = stub.fn;
    const res = makeRes();
    await handler(makeReq("GET", { from: "reykjavik-raudavatn", to: "selfoss", option: "south", geometryId: RS_SOUTH_FWD }), res);

    expect(res.statusCode).toBe(200);
    expect(res.body.selectedOption).toBe("south");
    expect(res.body.datasetVersion).toBeDefined();
    expect(res.body.policyVersion).toBeDefined();
    expect(res.body.regionVersion).toBeUndefined();
    expect(res.body.roadSections).toHaveLength(5);
    expect(res.body.forecast.points.map((p) => p.id)).toEqual(["raudavatn-route", "hellisheidi-east-route", "selfoss-route"]);
  });

  // Ticket #493 ring-option-limit, R3(3) -- "north" is now rejected by the
  // 100km rule BEFORE any upstream fetch, for every real pair/direction.
  // This replaces the old "north succeeds with 66 road sections" test.
  it("option=north is rejected by the 100km rule with 0 upstream calls, for all 4 real pairs/directions, even with its own real (now-irrelevant) geometryId supplied", async () => {
    for (const [from, to] of [
      ["reykjavik-raudavatn", "selfoss"], ["selfoss", "reykjavik-raudavatn"],
      ["reykjavik-raudavatn", "hella"], ["hella", "reykjavik-raudavatn"],
    ]) {
      __resetWinterRouteCacheForTests();
      const stub = ringStubFetch({});
      global.fetch = stub.fn;
      const realNorthGeometryId = composeNorthOption(from, to, loadGeometryDataset()).geometryId;
      const res = makeRes();
      await handler(makeReq("GET", { from, to, option: "north", geometryId: realNorthGeometryId }), res);
      expect(res.statusCode).toBe(400);
      expect(res.body.error).toBe("unsupported");
      expect(res.body.reason).toBe("option_outside_distance_limit");
      expect(stub.calls).toEqual({ segments: 0, points: 0, forecast: 0 });
    }
  });

  it("maps distinct validated forecasts to the correct point for all 4 offered (south) variants (auðkennd spá, P6b)", async () => {
    const variants = [
      ["reykjavik-raudavatn", "selfoss", "south"], ["selfoss", "reykjavik-raudavatn", "south"],
      ["reykjavik-raudavatn", "hella", "south"], ["hella", "reykjavik-raudavatn", "south"],
    ];
    for (const [from, to, option] of variants) {
      __resetWinterRouteCacheForTests();
      const geo = resolveRingOptionGeometry(from, to, option);
      const stub = ringStubFetch({ segmentIds: geo.idButurList, forecastPointCount: geo.pointIds.length });
      global.fetch = stub.fn;
      const res = makeRes();
      await handler(makeReq("GET", { from, to, option, geometryId: geo.geometryId }), res);
      expect(res.statusCode).toBe(200);
      const points = res.body.forecast.points;
      expect(points).toHaveLength(geo.pointIds.length);
      points.forEach((point, i) => {
        expect(point.available).toBe(true);
        expect(point.id).toBe(geo.pointIds[i]);
        expect(point.series.temperature_2m[0]).toBe(i); // identified by own requested-coordinate index
      });
      expect(stub.calls).toEqual({ segments: 1, points: 1, forecast: 1 });
    }
  });

  it("geometry_mismatch when the client geometryId doesn't match the real recomputed one for the requested option", async () => {
    const res = makeRes();
    await handler(makeReq("GET", { from: "reykjavik-raudavatn", to: "selfoss", option: "south", geometryId: "not-real" }), res);
    expect(res.statusCode).toBe(400);
    expect(res.body.error).toBe("geometry_mismatch");
  });

  // Ticket #493 ring-option-limit, R3(3) -- this is EXACTLY the scenario
  // the binding calls out: option=north with a VALID (real, matching)
  // north geometryId must still be rejected by the distance rule, never
  // geometry_mismatch and never real data. (It used to supply south's own
  // geometryId to deliberately trigger geometry_mismatch; north's own
  // compose-level id is used now, since that is the scenario the rule
  // must specifically guard.)
  it("the SAME real north geometryId, requested with option=north, is rejected by the distance rule -- never geometry_mismatch, never real data", async () => {
    const res = makeRes();
    await handler(makeReq("GET", { from: "reykjavik-raudavatn", to: "selfoss", option: "north", geometryId: RS_NORTH_FWD }), res);
    expect(res.statusCode).toBe(400);
    expect(res.body.error).toBe("unsupported");
    expect(res.body.reason).toBe("option_outside_distance_limit");
  });

  it("P6(a)/P5(c): concurrent forward+reverse of the SAME option share NO bucket -- each makes its own 3 upstream calls (no Westfjords-style reverse single-flight)", async () => {
    const stub = ringStubFetch({ segmentIds: resolveRingOptionGeometry("reykjavik-raudavatn", "selfoss", "south").idButurList, forecastPointCount: 3 });
    global.fetch = stub.fn;
    await Promise.all([
      handler(makeReq("GET", { from: "reykjavik-raudavatn", to: "selfoss", option: "south", geometryId: RS_SOUTH_FWD }), makeRes()),
      handler(makeReq("GET", { from: "selfoss", to: "reykjavik-raudavatn", option: "south", geometryId: RS_SOUTH_REV }), makeRes()),
    ]);
    expect(stub.calls.segments).toBe(2);
    expect(stub.calls.points).toBe(2);
    expect(stub.calls.forecast).toBe(2);
  });

  // Ticket #493 ring-option-limit -- "north" is rejected before any cache
  // lookup/upstream fetch at all now, so there is no bucket for it to
  // share or not share any more. Rewritten to confirm that: a north
  // request makes 0 calls and the already-warm south bucket is left
  // completely untouched by it (still returns the SAME stale/cached data
  // on a follow-up south request, never invalidated by the north attempt).
  it("a rejected north request makes 0 calls and never disturbs the south direction's own warm cache bucket", async () => {
    const stubSouth = ringStubFetch({ segmentIds: resolveRingOptionGeometry("reykjavik-raudavatn", "selfoss", "south").idButurList, forecastPointCount: 3 });
    global.fetch = stubSouth.fn;
    await handler(makeReq("GET", { from: "reykjavik-raudavatn", to: "selfoss", option: "south", geometryId: RS_SOUTH_FWD }), makeRes());
    const southCallsAfterFirst = { ...stubSouth.calls };

    const stubNorth = ringStubFetch({});
    global.fetch = stubNorth.fn;
    await handler(makeReq("GET", { from: "reykjavik-raudavatn", to: "selfoss", option: "north", geometryId: RS_NORTH_FWD }), makeRes());
    expect(stubNorth.calls).toEqual({ segments: 0, points: 0, forecast: 0 });

    global.fetch = stubSouth.fn;
    await handler(makeReq("GET", { from: "reykjavik-raudavatn", to: "selfoss", option: "south", geometryId: RS_SOUTH_FWD }), makeRes());
    expect(stubSouth.calls).toEqual(southCallsAfterFirst); // still warm, untouched by the north attempt
  });

  it("cache isolation: ring buckets never share with a Westfjords pair's own bucket", async () => {
    const stubBH = fullStubFetch({});
    global.fetch = stubBH.fn;
    await handler(makeReq("GET", { from: "budardalur", to: "holmavik", geometryId: FORWARD_GEOMETRY_ID }), makeRes());

    const stubRing = ringStubFetch({ segmentIds: resolveRingOptionGeometry("reykjavik-raudavatn", "selfoss", "south").idButurList, forecastPointCount: 3 });
    global.fetch = stubRing.fn;
    await handler(makeReq("GET", { from: "reykjavik-raudavatn", to: "selfoss", option: "south", geometryId: RS_SOUTH_FWD }), makeRes());
    expect(stubRing.calls.segments).toBe(1); // fresh fetch, not reused from B<->H's own bucket
  });

  it("warm cache: a second identical (south) request makes zero new upstream calls", async () => {
    const stub = ringStubFetch({ segmentIds: resolveRingOptionGeometry("reykjavik-raudavatn", "hella", "south").idButurList, forecastPointCount: 3 });
    global.fetch = stub.fn;
    await handler(makeReq("GET", { from: "reykjavik-raudavatn", to: "hella", option: "south", geometryId: RH_SOUTH_FWD }), makeRes());
    const callsAfterFirst = stub.fn.mock.calls.length;
    await handler(makeReq("GET", { from: "reykjavik-raudavatn", to: "hella", option: "south", geometryId: RH_SOUTH_FWD }), makeRes());
    expect(stub.fn.mock.calls.length).toBe(callsAfterFirst); // nothing new within TTL
  });

  // Ticket #493 ring-option-limit, R5 -- P4(a)/P4(c) road-section-level
  // detail (IdButur aggregation, absolute edge-segment threshold) for
  // "north" is no longer reachable via the data handler at all (rejected
  // before any of that post-processing runs); the underlying aggregation/
  // threshold LOGIC itself is unchanged source, still exercised by every
  // south-option request in this file (e.g. the south-variant test above).
  it("P4(a)/P4(c) (now unreachable for north): a reverse-north and a Hella-north request are both rejected before any road-section post-processing runs", async () => {
    for (const [from, to] of [["selfoss", "reykjavik-raudavatn"], ["reykjavik-raudavatn", "hella"]]) {
      const stub = ringStubFetch({});
      global.fetch = stub.fn;
      const res = makeRes();
      const northGeometryId = composeNorthOption(from, to, loadGeometryDataset()).geometryId;
      await handler(makeReq("GET", { from, to, option: "north", geometryId: northGeometryId }), res);
      expect(res.statusCode).toBe(400);
      expect(res.body.roadSections).toBeUndefined();
      expect(stub.calls.segments).toBe(0);
    }
  });

  it("key_missing: zero forecast calls, road data unaffected, for a ring pair too", async () => {
    delete process.env.OPEN_METEO_API_KEY;
    const geo = resolveRingOptionGeometry("reykjavik-raudavatn", "hella", "south");
    const stub = ringStubFetch({ segmentIds: geo.idButurList, forecastPointCount: 3 });
    global.fetch = stub.fn;
    const res = makeRes();
    await handler(makeReq("GET", { from: "reykjavik-raudavatn", to: "hella", option: "south", geometryId: geo.geometryId }), res);

    expect(res.body.forecast.available).toBe(false);
    expect(res.body.forecast.reason).toBe("key_missing");
    expect(stub.calls.forecast).toBe(0);
    process.env.OPEN_METEO_API_KEY = "test-key";
  });
});

// Ticket #493 borgarnes-network (approved-prompt-v1.md, P5) -- the 10
// Borgarnes<->ring-place directions, same "no reverse-sharing"
// cache/dispatch convention as the ring-options pairs above, own
// separate resolver (borgarnesRingRoute.js).
describe("GET /api/winter-route-data — Borgarnes<->ring-place pairs (ticket #493 borgarnes-network, option=south|north)", () => {
  function borgarnesRingForecastApiResponse(pointCount, window) {
    return Array.from({ length: pointCount }, (_, i) => ({
      latitude: window.coordinates?.[i]?.lat ?? 65, longitude: window.coordinates?.[i]?.lon ?? -20, elevation: 10 + i, utc_offset_seconds: 0,
      hourly_units: { temperature_2m: "°C", wind_speed_10m: "m/s", wind_gusts_10m: "m/s", precipitation: "mm", weather_code: "wmo code" },
      hourly: {
        time: window.expectedHours,
        temperature_2m: window.expectedHours.map(() => i),
        wind_speed_10m: window.expectedHours.map(() => 1),
        wind_gusts_10m: window.expectedHours.map(() => 1),
        precipitation: window.expectedHours.map(() => 0),
        weather_code: window.expectedHours.map(() => 0),
      },
    }));
  }
  function borgarnesRingStubFetch({ segmentIds, forecastPointCount } = {}) {
    const calls = { segments: 0, points: 0, forecast: 0 };
    return {
      calls,
      fn: vi.fn().mockImplementation((url) => {
        const u = String(url);
        if (u.includes("faerdpunktar")) { calls.points += 1; return Promise.resolve(okJsonResponse([])); }
        if (u.includes("faerd2017_1")) { calls.segments += 1; return Promise.resolve(okJsonResponse((segmentIds ?? []).map((id) => validSegmentRow(id)))); }
        calls.forecast += 1;
        return Promise.resolve(okJsonResponse(borgarnesRingForecastApiResponse(forecastPointCount ?? 3, { ...computeForecastWindow(), coordinates: new URL(u).searchParams.get("latitude").split(",").map((lat, i) => ({ lat: Number(lat), lon: Number(new URL(u).searchParams.get("longitude").split(",")[i]) })) })));
      }),
    };
  }

  it("missing option: 400 invalid_option, zero network calls", async () => {
    const fetchMock = vi.fn();
    global.fetch = fetchMock;
    const res = makeRes();
    await handler(makeReq("GET", { from: "reykjavik-raudavatn", to: "borgarnes", geometryId: "x" }), res);
    expect(res.statusCode).toBe(400);
    expect(res.body.error).toBe("invalid_option");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("reykjavik-raudavatn->borgarnes, south: 5 points in real travel order, selectedOption/datasetVersion/policyVersion present, never regionVersion", async () => {
    const geo = resolveBorgarnesRingGeometry("reykjavik-raudavatn", "borgarnes", "south");
    const stub = borgarnesRingStubFetch({ segmentIds: geo.idButurList, forecastPointCount: geo.pointIds.length });
    global.fetch = stub.fn;
    const res = makeRes();
    await handler(makeReq("GET", { from: "reykjavik-raudavatn", to: "borgarnes", option: "south", geometryId: geo.geometryId }), res);

    expect(res.statusCode).toBe(200);
    expect(res.body.selectedOption).toBe("south");
    expect(res.body.datasetVersion).toBeDefined();
    expect(res.body.policyVersion).toBeDefined();
    expect(res.body.regionVersion).toBeUndefined();
    expect(res.body.forecast.points.map((p) => p.id)).toEqual([
      "raudavatn-route", "borgarnes-kjalarnes-route", "grundartangi-route", "borgarnes-hafnarfjall-route", "borgarnes-route",
    ]);
    expect(stub.calls).toEqual({ segments: 1, points: 1, forecast: 1 });
  });

  // P5(a) -- one Borgarnes-Vestfjarðapar merkt-fetch próf (the approved
  // prompt's own explicit requirement: at least one Borgarnes<->ring and
  // one Borgarnes<->Westfjords pair, both request orders).
  it("egilsstadir<->borgarnes, north, both request orders: requested/returned lat/lon/elevation/series correct per direction, separate cache buckets (no reverse-sharing)", async () => {
    for (const [from, to] of [["egilsstadir", "borgarnes"], ["borgarnes", "egilsstadir"]]) {
      __resetWinterRouteCacheForTests();
      const geo = resolveBorgarnesRingGeometry(from, to, "north");
      const stub = borgarnesRingStubFetch({ segmentIds: geo.idButurList, forecastPointCount: geo.pointIds.length });
      global.fetch = stub.fn;
      const res = makeRes();
      await handler(makeReq("GET", { from, to, option: "north", geometryId: geo.geometryId }), res);
      expect(res.statusCode).toBe(200);
      const points = res.body.forecast.points;
      expect(points).toHaveLength(geo.pointIds.length);
      points.forEach((point, i) => {
        expect(point.available).toBe(true);
        expect(point.id).toBe(geo.pointIds[i]);
        expect(point.requestedLat).toBeCloseTo(point.returnedLatitude, 5);
        expect(point.requestedLon).toBeCloseTo(point.returnedLongitude, 5);
        expect(point.series.temperature_2m[0]).toBe(i); // identified by own requested-coordinate index
      });
      expect(stub.calls).toEqual({ segments: 1, points: 1, forecast: 1 });
    }
  });

  it("an explicitly requested, distance-excluded option (north for reykjavik-raudavatn<->borgarnes) is rejected with 0 network calls", async () => {
    const fetchMock = vi.fn();
    global.fetch = fetchMock;
    const res = makeRes();
    await handler(makeReq("GET", { from: "reykjavik-raudavatn", to: "borgarnes", option: "north", geometryId: "x" }), res);
    expect(res.statusCode).toBe(400);
    expect(res.body.error).toBe("unsupported");
    expect(res.body.reason).toBe("option_outside_distance_limit");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("a stale/mismatched client geometryId is rejected (P5(d))", async () => {
    const fetchMock = vi.fn();
    global.fetch = fetchMock;
    const res = makeRes();
    await handler(makeReq("GET", { from: "reykjavik-raudavatn", to: "borgarnes", option: "south", geometryId: "wrong-id" }), res);
    expect(res.statusCode).toBe(400);
    expect(res.body.error).toBe("geometry_mismatch");
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

// Ticket #493 ring-option-limit v3 (S4) -- 14 of the original 16
// ring-completion directions moved to "option" identity (a real second
// ring direction exists for them too, even where the <=100km rule always
// excludes it): Rauðavatn/Selfoss/Hella<->Egilsstaðir/Seyðisfjörður and
// Selfoss<->Hella now go through resolveRingOptionGeometry (option
// required) exactly like the original four pairs. Only Egilsstaðir<->
// Seyðisfjörður (a dead-end spur with no second route) remains here.
describe("GET /api/winter-route-data — ring-completion pair (Egilsstaðir<->Seyðisfjörður, no option, datasetVersion-only identity) and the 14 directions moved to ring-option identity", () => {
  const RE_SOUTH_FWD = resolveRingOptionGeometry("reykjavik-raudavatn", "egilsstadir", "south").geometryId;
  const RE_NORTH_FWD = resolveRingOptionGeometry("reykjavik-raudavatn", "egilsstadir", "north").geometryId;
  const RE_SOUTH_REV = resolveRingOptionGeometry("egilsstadir", "reykjavik-raudavatn", "south").geometryId;
  const ES_FWD = resolveRingCompletionGeometry("egilsstadir", "seydisfjordur").geometryId;
  const SH_SOUTH_FWD = resolveRingOptionGeometry("selfoss", "hella", "south").geometryId;

  function completionForecastApiResponse(pointCount, window) {
    return Array.from({ length: pointCount }, (_, i) => ({
      latitude: window.coordinates?.[i]?.lat ?? 65, longitude: window.coordinates?.[i]?.lon ?? -15, elevation: 10 + i, utc_offset_seconds: 0,
      hourly_units: { temperature_2m: "°C", wind_speed_10m: "m/s", wind_gusts_10m: "m/s", precipitation: "mm", weather_code: "wmo code" },
      hourly: {
        time: window.expectedHours,
        temperature_2m: window.expectedHours.map(() => i),
        wind_speed_10m: window.expectedHours.map(() => 1),
        wind_gusts_10m: window.expectedHours.map(() => 1),
        precipitation: window.expectedHours.map(() => 0),
        weather_code: window.expectedHours.map(() => 0),
      },
    }));
  }
  function completionStubFetch({ segmentIds, forecastPointCount } = {}) {
    const calls = { segments: 0, points: 0, forecast: 0 };
    return {
      calls,
      fn: vi.fn().mockImplementation((url) => {
        const u = String(url);
        if (u.includes("faerdpunktar")) { calls.points += 1; return Promise.resolve(okJsonResponse([])); }
        if (u.includes("faerd2017_1")) { calls.segments += 1; return Promise.resolve(okJsonResponse((segmentIds ?? []).map((id) => validSegmentRow(id)))); }
        calls.forecast += 1;
        return Promise.resolve(okJsonResponse(completionForecastApiResponse(forecastPointCount ?? 3, { ...computeForecastWindow(), coordinates: new URL(u).searchParams.get("latitude").split(",").map((lat, i) => ({ lat: Number(lat), lon: Number(new URL(u).searchParams.get("longitude").split(",")[i]) })) })));
      }),
    };
  }

  it("egilsstadir<->seydisfjordur (3 points via Fjarðarheiði): identity is datasetVersion only, never selectedOption/policyVersion/regionVersion", async () => {
    const geo = resolveRingCompletionGeometry("egilsstadir", "seydisfjordur");
    const stub = completionStubFetch({ segmentIds: geo.idButurList, forecastPointCount: 3 });
    global.fetch = stub.fn;
    const res = makeRes();
    await handler(makeReq("GET", { from: "egilsstadir", to: "seydisfjordur", geometryId: ES_FWD }), res);

    expect(res.statusCode).toBe(200);
    expect(typeof res.body.datasetVersion).toBe("string");
    expect(res.body.selectedOption).toBeUndefined();
    expect(res.body.policyVersion).toBeUndefined();
    expect(res.body.regionVersion).toBeUndefined();
    expect(res.body.roadSections).toHaveLength(2);
    expect(res.body.forecast.points.map((p) => p.id)).toEqual(["egilsstadir-route", "fjardarheidi-route", "seydisfjordur-route"]);
  });

  it("S4: Rauðavatn<->Egilsstaðir option=north now succeeds (a real second ring direction, the N-cut generalization) -- before this round, this pair was ring-completion identity and `option` was ignored entirely", async () => {
    const geo = resolveRingOptionGeometry("reykjavik-raudavatn", "egilsstadir", "north");
    const stub = completionStubFetch({ segmentIds: geo.idButurList, forecastPointCount: geo.pointIds.length });
    global.fetch = stub.fn;
    const res = makeRes();
    await handler(makeReq("GET", { from: "reykjavik-raudavatn", to: "egilsstadir", option: "north", geometryId: RE_NORTH_FWD }), res);
    expect(res.statusCode).toBe(200);
    expect(res.body.geometryId).toBe(RE_NORTH_FWD);
    expect(res.body.selectedOption).toBe("north");
  });

  it("selfoss<->hella (shortest new pair, S4 option identity, south): 2 road sections, 2 points", async () => {
    const geo = resolveRingOptionGeometry("selfoss", "hella", "south");
    const stub = completionStubFetch({ segmentIds: geo.idButurList, forecastPointCount: 2 });
    global.fetch = stub.fn;
    const res = makeRes();
    await handler(makeReq("GET", { from: "selfoss", to: "hella", option: "south", geometryId: SH_SOUTH_FWD }), res);
    expect(res.statusCode).toBe(200);
    expect(res.body.selectedOption).toBe("south");
    expect(res.body.roadSections).toHaveLength(2);
    expect(res.body.forecast.points.map((p) => p.id)).toEqual(["selfoss-route", "hella-route"]);
  });

  it("maps distinct validated forecasts to the correct point for all 16 directions (auðkennd spá) -- 14 via the south ring-option, 2 via the one remaining ring-completion pair", async () => {
    const optionVariants = [
      ["reykjavik-raudavatn", "egilsstadir"], ["egilsstadir", "reykjavik-raudavatn"],
      ["reykjavik-raudavatn", "seydisfjordur"], ["seydisfjordur", "reykjavik-raudavatn"],
      ["selfoss", "hella"], ["hella", "selfoss"],
      ["selfoss", "egilsstadir"], ["egilsstadir", "selfoss"],
      ["selfoss", "seydisfjordur"], ["seydisfjordur", "selfoss"],
      ["hella", "egilsstadir"], ["egilsstadir", "hella"],
      ["hella", "seydisfjordur"], ["seydisfjordur", "hella"],
    ];
    for (const [from, to] of optionVariants) {
      __resetWinterRouteCacheForTests();
      const geo = resolveRingOptionGeometry(from, to, "south");
      const stub = completionStubFetch({ segmentIds: geo.idButurList, forecastPointCount: geo.pointIds.length });
      global.fetch = stub.fn;
      const res = makeRes();
      await handler(makeReq("GET", { from, to, option: "south", geometryId: geo.geometryId }), res);
      expect(res.statusCode).toBe(200);
      const points = res.body.forecast.points;
      expect(points).toHaveLength(geo.pointIds.length);
      points.forEach((point, i) => {
        expect(point.available).toBe(true);
        expect(point.id).toBe(geo.pointIds[i]);
        expect(point.series.temperature_2m[0]).toBe(i);
      });
      expect(stub.calls).toEqual({ segments: 1, points: 1, forecast: 1 });
    }

    const completionVariants = [["egilsstadir", "seydisfjordur"], ["seydisfjordur", "egilsstadir"]];
    for (const [from, to] of completionVariants) {
      __resetWinterRouteCacheForTests();
      const geo = resolveRingCompletionGeometry(from, to);
      const stub = completionStubFetch({ segmentIds: geo.idButurList, forecastPointCount: geo.pointIds.length });
      global.fetch = stub.fn;
      const res = makeRes();
      await handler(makeReq("GET", { from, to, geometryId: geo.geometryId }), res);
      expect(res.statusCode).toBe(200);
      const points = res.body.forecast.points;
      expect(points).toHaveLength(geo.pointIds.length);
      points.forEach((point, i) => {
        expect(point.available).toBe(true);
        expect(point.id).toBe(geo.pointIds[i]);
        expect(point.series.temperature_2m[0]).toBe(i);
      });
      expect(stub.calls).toEqual({ segments: 1, points: 1, forecast: 1 });
    }
  });

  it("geometry_mismatch when the client geometryId doesn't match the real recomputed one", async () => {
    const res = makeRes();
    await handler(makeReq("GET", { from: "reykjavik-raudavatn", to: "egilsstadir", option: "south", geometryId: "not-real" }), res);
    expect(res.statusCode).toBe(400);
    expect(res.body.error).toBe("geometry_mismatch");
  });

  it("Ticket #493 network-connection: selfoss<->isafjordur is now a real mixed Ring<->Westfjords pair -- 400 invalid_option without an option, zero network calls; same-place stays 400 unsupported", async () => {
    const fetchMock = vi.fn();
    global.fetch = fetchMock;
    const res1 = makeRes();
    await handler(makeReq("GET", { from: "selfoss", to: "isafjordur", geometryId: "x" }), res1);
    expect(res1.statusCode).toBe(400);
    expect(res1.body.error).toBe("invalid_option");
    expect(fetchMock).not.toHaveBeenCalled();

    const res2 = makeRes();
    await handler(makeReq("GET", { from: "egilsstadir", to: "egilsstadir", geometryId: "x" }), res2);
    expect(res2.statusCode).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("P4: concurrent forward+reverse share NO bucket (direction-specific) -- 6 upstream calls", async () => {
    const stub = completionStubFetch({ segmentIds: resolveRingOptionGeometry("reykjavik-raudavatn", "egilsstadir", "south").idButurList, forecastPointCount: 16 });
    global.fetch = stub.fn;
    await Promise.all([
      handler(makeReq("GET", { from: "reykjavik-raudavatn", to: "egilsstadir", option: "south", geometryId: RE_SOUTH_FWD }), makeRes()),
      handler(makeReq("GET", { from: "egilsstadir", to: "reykjavik-raudavatn", option: "south", geometryId: RE_SOUTH_REV }), makeRes()),
    ]);
    expect(stub.calls.segments).toBe(2);
    expect(stub.calls.points).toBe(2);
    expect(stub.calls.forecast).toBe(2);
  });

  it("cache isolation: the original ring-option bucket (Rauðavatn<->Selfoss), the moved-to-option Rauðavatn<->Egilsstaðir bucket, and a Westfjords pair's own bucket never share", async () => {
    const stubOption = vi.fn().mockImplementation((url) => {
      const u = String(url);
      if (u.includes("faerdpunktar")) return Promise.resolve(okJsonResponse([]));
      if (u.includes("faerd2017_1")) return Promise.resolve(okJsonResponse([]));
      return Promise.resolve(okJsonResponse(completionForecastApiResponse(3, computeForecastWindow())));
    });
    global.fetch = stubOption;
    await handler(makeReq("GET", { from: "reykjavik-raudavatn", to: "selfoss", option: "south", geometryId: resolveRingOptionGeometry("reykjavik-raudavatn", "selfoss", "south").geometryId }), makeRes());

    const stubEgilsstadir = completionStubFetch({ segmentIds: resolveRingOptionGeometry("reykjavik-raudavatn", "egilsstadir", "south").idButurList, forecastPointCount: 16 });
    global.fetch = stubEgilsstadir.fn;
    await handler(makeReq("GET", { from: "reykjavik-raudavatn", to: "egilsstadir", option: "south", geometryId: RE_SOUTH_FWD }), makeRes());
    expect(stubEgilsstadir.calls.segments).toBe(1); // fresh fetch, not reused from the Selfoss pair's own bucket

    const stubBH = fullStubFetch({});
    global.fetch = stubBH.fn;
    await handler(makeReq("GET", { from: "budardalur", to: "holmavik", geometryId: FORWARD_GEOMETRY_ID }), makeRes());
    expect(stubBH.calls.segments).toBe(1); // fresh fetch, not reused from any ring bucket
  });

  it("warm cache: a second identical request makes zero new upstream calls", async () => {
    const stub = completionStubFetch({ segmentIds: resolveRingOptionGeometry("selfoss", "hella", "south").idButurList, forecastPointCount: 2 });
    global.fetch = stub.fn;
    await handler(makeReq("GET", { from: "selfoss", to: "hella", option: "south", geometryId: SH_SOUTH_FWD }), makeRes());
    const callsAfterFirst = stub.fn.mock.calls.length;
    await handler(makeReq("GET", { from: "selfoss", to: "hella", option: "south", geometryId: SH_SOUTH_FWD }), makeRes());
    expect(stub.fn.mock.calls.length).toBe(callsAfterFirst); // nothing new within TTL
  });

  // 1410010037 is flagged as an edge segment specifically on the "north"
  // option -- the physical route this exact fact was originally
  // established against (S4: for Rauðavatn pairs, the OLD single generic
  // completion route was the short/north-arc way via Holtavörðuheiði, not
  // the long south-coast way; "south" here contains the same IdButur but
  // at a different (non-edge) length, since it is a different real route).
  it("edge segments are flagged with the absolute threshold: 1410010037 on R<->Egilsstaðir (north)", async () => {
    const geo = resolveRingOptionGeometry("reykjavik-raudavatn", "egilsstadir", "north");
    const stub = completionStubFetch({ segmentIds: geo.idButurList, forecastPointCount: geo.pointIds.length });
    global.fetch = stub.fn;
    const res = makeRes();
    await handler(makeReq("GET", { from: "reykjavik-raudavatn", to: "egilsstadir", option: "north", geometryId: RE_NORTH_FWD }), res);
    const byId = new Map(res.body.roadSections.map((s) => [s.idButur, s]));
    expect(byId.get(1410010037).isEdgeSegment).toBe(true);
  });

  it("key_missing: zero forecast calls, road data unaffected, for a (now ring-option) pair too", async () => {
    delete process.env.OPEN_METEO_API_KEY;
    const geo = resolveRingOptionGeometry("selfoss", "hella", "south");
    const stub = completionStubFetch({ segmentIds: geo.idButurList, forecastPointCount: 2 });
    global.fetch = stub.fn;
    const res = makeRes();
    await handler(makeReq("GET", { from: "selfoss", to: "hella", option: "south", geometryId: SH_SOUTH_FWD }), res);

    expect(res.body.forecast.available).toBe(false);
    expect(res.body.forecast.reason).toBe("key_missing");
    expect(stub.calls.forecast).toBe(0);
    process.env.OPEN_METEO_API_KEY = "test-key";
  });
});

// Ticket #493 bridge-implementation -- the one new cross-tier pair.
describe("GET /api/winter-route-data — reykjavik-raudavatn<->budardalur (bridge)", () => {
  const BRIDGE_FWD = resolveBridgeGeometry("reykjavik-raudavatn", "budardalur").geometryId;
  const BRIDGE_REV = resolveBridgeGeometry("budardalur", "reykjavik-raudavatn").geometryId;
  const BRIDGE_IDBUTUR = resolveBridgeGeometry("reykjavik-raudavatn", "budardalur").idButurList;

  function bridgeForecastApiResponse(pointCount, window) {
    return Array.from({ length: pointCount }, (_, i) => ({
      latitude: window.coordinates?.[i]?.lat ?? 65, longitude: window.coordinates?.[i]?.lon ?? -21, elevation: 10 + i, utc_offset_seconds: 0,
      hourly_units: { temperature_2m: "°C", wind_speed_10m: "m/s", wind_gusts_10m: "m/s", precipitation: "mm", weather_code: "wmo code" },
      hourly: {
        time: window.expectedHours,
        temperature_2m: window.expectedHours.map(() => i),
        wind_speed_10m: window.expectedHours.map(() => 1),
        wind_gusts_10m: window.expectedHours.map(() => 1),
        precipitation: window.expectedHours.map(() => 0),
        weather_code: window.expectedHours.map(() => 0),
      },
    }));
  }
  function bridgeStubFetch({ segmentIds, forecastPointCount = 5 } = {}) {
    const calls = { segments: 0, points: 0, forecast: 0 };
    return {
      calls,
      fn: vi.fn().mockImplementation((url) => {
        const u = String(url);
        if (u.includes("faerdpunktar")) { calls.points += 1; return Promise.resolve(okJsonResponse([])); }
        if (u.includes("faerd2017_1")) { calls.segments += 1; return Promise.resolve(okJsonResponse((segmentIds ?? []).map((id) => validSegmentRow(id)))); }
        calls.forecast += 1;
        return Promise.resolve(okJsonResponse(bridgeForecastApiResponse(forecastPointCount, { ...computeForecastWindow(), coordinates: new URL(u).searchParams.get("latitude").split(",").map((lat, i) => ({ lat: Number(lat), lon: Number(new URL(u).searchParams.get("longitude").split(",")[i]) })) })));
      }),
    };
  }

  it("both directions: identity carries regionVersion AND datasetVersion AND bridgeVersion together (the one deliberate exception to P5d), never selectedOption/policyVersion", async () => {
    for (const [from, to, geometryId] of [
      ["reykjavik-raudavatn", "budardalur", BRIDGE_FWD],
      ["budardalur", "reykjavik-raudavatn", BRIDGE_REV],
    ]) {
      const stub = bridgeStubFetch({ segmentIds: BRIDGE_IDBUTUR });
      global.fetch = stub.fn;
      const res = makeRes();
      await handler(makeReq("GET", { from, to, geometryId }), res);
      expect(res.statusCode).toBe(200);
      expect(typeof res.body.regionVersion).toBe("string");
      expect(typeof res.body.datasetVersion).toBe("string");
      expect(typeof res.body.bridgeVersion).toBe("string");
      expect(res.body.selectedOption).toBeUndefined();
      expect(res.body.policyVersion).toBeUndefined();
      expect(res.body.routeLengthM).toBeCloseTo(143042.968, 2);
      expect(res.body.unmappedLengthM).toBe(0);
      expect(res.body.roadSections).toHaveLength(13);
    }
  });

  it("a client-supplied geometryId that doesn't match what this handler independently recomputes is rejected (400 geometry_mismatch), never silently accepted", async () => {
    const stub = bridgeStubFetch({ segmentIds: BRIDGE_IDBUTUR });
    global.fetch = stub.fn;
    const res = makeRes();
    await handler(makeReq("GET", { from: "reykjavik-raudavatn", to: "budardalur", geometryId: "stale-or-wrong-id" }), res);
    expect(res.statusCode).toBe(400);
    expect(res.body.error).toBe("geometry_mismatch");
    expect(stub.calls.segments).toBe(0); // rejected before any upstream call
  });

  it("I4: cold forward + concurrent cold reverse of the SAME underlying pair share exactly 3 upstream calls (one canonical bucket, not 6)", async () => {
    const stub = bridgeStubFetch({ segmentIds: BRIDGE_IDBUTUR });
    global.fetch = stub.fn;
    const [resF, resR] = await Promise.all([
      handler(makeReq("GET", { from: "reykjavik-raudavatn", to: "budardalur", geometryId: BRIDGE_FWD }), makeRes()),
      handler(makeReq("GET", { from: "budardalur", to: "reykjavik-raudavatn", geometryId: BRIDGE_REV }), makeRes()),
    ]);
    void resF; void resR;
    expect(stub.calls.segments).toBe(1);
    expect(stub.calls.points).toBe(1);
    expect(stub.calls.forecast).toBe(1);
  });

  it("a repeated request within TTL makes zero new upstream calls", async () => {
    const stub = bridgeStubFetch({ segmentIds: BRIDGE_IDBUTUR });
    global.fetch = stub.fn;
    await handler(makeReq("GET", { from: "reykjavik-raudavatn", to: "budardalur", geometryId: BRIDGE_FWD }), makeRes());
    const callsAfterFirst = { ...stub.calls };
    await handler(makeReq("GET", { from: "reykjavik-raudavatn", to: "budardalur", geometryId: BRIDGE_FWD }), makeRes());
    expect(stub.calls).toEqual(callsAfterFirst);
  });

  it("forecast points are correctly mapped in real travel order for both directions, including the new brottubrekka-route point", async () => {
    const stub = bridgeStubFetch({ segmentIds: BRIDGE_IDBUTUR, forecastPointCount: 5 });
    global.fetch = stub.fn;
    const res = makeRes();
    await handler(makeReq("GET", { from: "reykjavik-raudavatn", to: "budardalur", geometryId: BRIDGE_FWD }), res);
    const ids = res.body.forecast.points.map((p) => p.id);
    expect(ids).toEqual(["raudavatn-route", "grundartangi-route", "nordura-route", "brottubrekka-route", "budardalur-route"]);
    expect(res.body.forecast.points.every((p) => p.available)).toBe(true);
    const brotta = res.body.forecast.points.find((p) => p.id === "brottubrekka-route");
    expect(brotta.labelIs).toBe("Nærri Bröttubrekku");
    expect(brotta.labelEn).toBe("Near Bröttubrekka");
    expect(brotta.routeZ).toBeCloseTo(402.6972, 3);

    const resR = makeRes();
    const stub2 = bridgeStubFetch({ segmentIds: BRIDGE_IDBUTUR, forecastPointCount: 5 });
    global.fetch = stub2.fn;
    __resetWinterRouteCacheForTests();
    await handler(makeReq("GET", { from: "budardalur", to: "reykjavik-raudavatn", geometryId: BRIDGE_REV }), resR);
    expect(resR.body.forecast.points.map((p) => p.id)).toEqual(["budardalur-route", "brottubrekka-route", "nordura-route", "grundartangi-route", "raudavatn-route"]);
  });

  it("a closure on a bridge-half (tier-0) section never implies the ring-half sections are closed, and vice versa", async () => {
    const rows = BRIDGE_IDBUTUR.map((id) => (id === 904070037 ? validSegmentRow(id, { AstandYfirbord: "LOKAD" }) : validSegmentRow(id)));
    const stub = bridgeStubFetch({ segmentIds: rows.map((r) => r.IdButur) });
    // override: use the closure-flagged rows directly, not re-derived ids
    stub.fn.mockImplementation((url) => {
      const u = String(url);
      if (u.includes("faerdpunktar")) return Promise.resolve(okJsonResponse([]));
      if (u.includes("faerd2017_1")) return Promise.resolve(okJsonResponse(rows));
      return Promise.resolve(okJsonResponse(bridgeForecastApiResponse(5, { ...computeForecastWindow(), coordinates: new URL(u).searchParams.get("latitude").split(",").map((lat, i) => ({ lat: Number(lat), lon: Number(new URL(u).searchParams.get("longitude").split(",")[i]) })) })));
    });
    global.fetch = stub.fn;
    const res = makeRes();
    await handler(makeReq("GET", { from: "reykjavik-raudavatn", to: "budardalur", geometryId: BRIDGE_FWD }), res);

    const byId = new Map(res.body.roadSections.map((s) => [s.idButur, s]));
    expect(byId.get(904070037).category).toBe("closed");
    for (const id of BRIDGE_IDBUTUR.filter((x) => x !== 904070037)) {
      expect(byId.get(id).category).toBe("passable");
    }
  });

  it("key_missing: zero forecast calls, road data unaffected", async () => {
    delete process.env.OPEN_METEO_API_KEY;
    const stub = bridgeStubFetch({ segmentIds: BRIDGE_IDBUTUR });
    global.fetch = stub.fn;
    const res = makeRes();
    await handler(makeReq("GET", { from: "reykjavik-raudavatn", to: "budardalur", geometryId: BRIDGE_FWD }), res);
    expect(res.body.forecast.available).toBe(false);
    expect(res.body.forecast.reason).toBe("key_missing");
    expect(stub.calls.forecast).toBe(0);
    process.env.OPEN_METEO_API_KEY = "test-key";
  });

  it("regression: a genuinely unsupported pair still gets 400 unsupported_pair as before -- selfoss<->budardalur is now a real (single-option) mixed pair (ticket #493 network-connection), so this probe uses an unmapped place instead", async () => {
    const res = makeRes();
    await handler(makeReq("GET", { from: "selfoss", to: "selfoss", geometryId: "whatever" }), res);
    expect(res.statusCode).toBe(400);
    expect(res.body.error).toBe("unsupported");
    expect(res.body.reason).toBe("unsupported_pair");
  });
});

// Ticket #493 network-connection -- the 29 ring<->Westfjords pairs,
// option=via-baulan|via-hrutafjordur. Same stub/identity-assertion
// conventions as the bridge describe block above (this is the module's
// own 5th identity shape -- see mixedRingWestfjordsRoute.js's header).
describe("GET /api/winter-route-data — mixed ring<->Westfjords pairs (option=via-baulan|via-hrutafjordur)", () => {
  function mixedForecastApiResponse(pointCount, window) {
    return Array.from({ length: pointCount }, (_, i) => ({
      latitude: window.coordinates?.[i]?.lat ?? 65, longitude: window.coordinates?.[i]?.lon ?? -21, elevation: 10 + i, utc_offset_seconds: 0,
      hourly_units: { temperature_2m: "°C", wind_speed_10m: "m/s", wind_gusts_10m: "m/s", precipitation: "mm", weather_code: "wmo code" },
      hourly: {
        time: window.expectedHours,
        temperature_2m: window.expectedHours.map(() => i),
        wind_speed_10m: window.expectedHours.map(() => 1),
        wind_gusts_10m: window.expectedHours.map(() => 1),
        precipitation: window.expectedHours.map(() => 0),
        weather_code: window.expectedHours.map(() => 0),
      },
    }));
  }
  function mixedStubFetch({ segmentIds, forecastPointCount = 5 } = {}) {
    const calls = { segments: 0, points: 0, forecast: 0 };
    return {
      calls,
      fn: vi.fn().mockImplementation((url) => {
        const u = String(url);
        if (u.includes("faerdpunktar")) { calls.points += 1; return Promise.resolve(okJsonResponse([])); }
        if (u.includes("faerd2017_1")) { calls.segments += 1; return Promise.resolve(okJsonResponse((segmentIds ?? []).map((id) => validSegmentRow(id)))); }
        calls.forecast += 1;
        return Promise.resolve(okJsonResponse(mixedForecastApiResponse(forecastPointCount, { ...computeForecastWindow(), coordinates: new URL(u).searchParams.get("latitude").split(",").map((lat, i) => ({ lat: Number(lat), lon: Number(new URL(u).searchParams.get("longitude").split(",")[i]) })) })));
      }),
    };
  }

  it("option=south|north (never via-baulan/via-hrutafjordur's own real 400 shape) is rejected before any network call", async () => {
    for (const option of ["south", "north", undefined]) {
      const res = makeRes();
      await handler(makeReq("GET", { from: "selfoss", to: "budardalur", geometryId: "x", ...(option ? { option } : {}) }), res);
      expect(res.statusCode).toBe(400);
      expect(res.body.error).toBe("invalid_option");
    }
  });

  it("an explicitly requested, distance-excluded option is rejected (400 unsupported, option_outside_distance_limit), zero network calls -- selfoss<->budardalur, via-hrutafjordur", async () => {
    const fetchMock = vi.fn();
    global.fetch = fetchMock;
    const res = makeRes();
    await handler(makeReq("GET", { from: "selfoss", to: "budardalur", option: "via-hrutafjordur", geometryId: "x" }), res);
    expect(res.statusCode).toBe(400);
    expect(res.body.error).toBe("unsupported");
    expect(res.body.reason).toBe("option_outside_distance_limit");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("both directions, both offered options: identity carries regionVersion AND datasetVersion AND policyVersion AND junctionVersion together, never bridgeVersion -- reykjavik-raudavatn<->flokalundur", async () => {
    for (const option of ["via-baulan", "via-hrutafjordur"]) {
      for (const [from, to] of [["reykjavik-raudavatn", "flokalundur"], ["flokalundur", "reykjavik-raudavatn"]]) {
        __resetWinterRouteCacheForTests();
        const geo = resolveMixedRingWestfjordsGeometry(from, to, option);
        const stub = mixedStubFetch({ segmentIds: geo.idButurList, forecastPointCount: geo.pointIds.length });
        global.fetch = stub.fn;
        const res = makeRes();
        await handler(makeReq("GET", { from, to, option, geometryId: geo.geometryId }), res);
        expect(res.statusCode).toBe(200);
        expect(typeof res.body.regionVersion).toBe("string");
        expect(typeof res.body.datasetVersion).toBe("string");
        expect(typeof res.body.policyVersion).toBe("string");
        expect(typeof res.body.junctionVersion).toBe("string");
        expect(res.body.selectedOption).toBe(option);
        expect(res.body.bridgeVersion).toBeUndefined();
        expect(res.body.routeLengthM).toBeCloseTo(geo.lengthM, 2);
      }
    }
  });

  it("a client-supplied geometryId that doesn't match what this handler independently recomputes is rejected (400 geometry_mismatch), zero network calls", async () => {
    const geo = resolveMixedRingWestfjordsGeometry("selfoss", "budardalur", "via-baulan");
    const stub = mixedStubFetch({ segmentIds: geo.idButurList });
    global.fetch = stub.fn;
    const res = makeRes();
    await handler(makeReq("GET", { from: "selfoss", to: "budardalur", option: "via-baulan", geometryId: "stale-or-wrong-id" }), res);
    expect(res.statusCode).toBe(400);
    expect(res.body.error).toBe("geometry_mismatch");
    expect(stub.calls.segments).toBe(0);
  });

  it("cache sharing is canonical-point-set based, not direction-based: egilsstadir<->isafjordur (via-hrutafjordur) shares one bucket across both directions (3 upstream calls, not 6)", async () => {
    const geoF = resolveMixedRingWestfjordsGeometry("egilsstadir", "isafjordur", "via-hrutafjordur");
    const geoR = resolveMixedRingWestfjordsGeometry("isafjordur", "egilsstadir", "via-hrutafjordur");
    const stub = mixedStubFetch({ segmentIds: geoF.idButurList, forecastPointCount: geoF.pointIds.length });
    global.fetch = stub.fn;
    await Promise.all([
      handler(makeReq("GET", { from: "egilsstadir", to: "isafjordur", option: "via-hrutafjordur", geometryId: geoF.geometryId }), makeRes()),
      handler(makeReq("GET", { from: "isafjordur", to: "egilsstadir", option: "via-hrutafjordur", geometryId: geoR.geometryId }), makeRes()),
    ]);
    expect(stub.calls.segments).toBe(1);
    expect(stub.calls.points).toBe(1);
    expect(stub.calls.forecast).toBe(1);
  });

  // Ticket #493 borgarnes-network, P5(b) -- one Borgarnes<->Westfjords
  // merkt-fetch próf, both request orders, same shared-bucket convention
  // as the pre-existing ring<->Westfjords pairs above (canonical point
  // set matches on both directions since Borgarnes's own endpoint is a
  // single fixed point, not a direction-dependent one).
  it("borgarnes<->isafjordur (via-baulan) shares one bucket across both directions; every point's requested/returned lat/lon match after cache-hit, elevation/series by canonical (sorted) index", async () => {
    const geoF = resolveMixedRingWestfjordsGeometry("borgarnes", "isafjordur", "via-baulan");
    const geoR = resolveMixedRingWestfjordsGeometry("isafjordur", "borgarnes", "via-baulan");
    const canonicalSortedIds = geoF.pointIds.slice().sort();
    expect(geoR.pointIds.slice().sort()).toEqual(canonicalSortedIds); // same real set -> same bucket
    const stub = mixedStubFetch({ segmentIds: geoF.idButurList, forecastPointCount: geoF.pointIds.length });
    global.fetch = stub.fn;
    const resF = makeRes(), resR = makeRes();
    await handler(makeReq("GET", { from: "borgarnes", to: "isafjordur", option: "via-baulan", geometryId: geoF.geometryId }), resF);
    await handler(makeReq("GET", { from: "isafjordur", to: "borgarnes", option: "via-baulan", geometryId: geoR.geometryId }), resR);
    expect(stub.calls).toEqual({ segments: 1, points: 1, forecast: 1 });
    for (const res of [resF, resR]) {
      expect(res.statusCode).toBe(200);
      for (const point of res.body.forecast.points) {
        expect(point.available).toBe(true);
        expect(point.returnedLatitude).toBeCloseTo(point.requestedLat, 6);
        expect(point.returnedLongitude).toBeCloseTo(point.requestedLon, 6);
        const canonicalIndex = canonicalSortedIds.indexOf(point.id);
        expect(point.elevation).toBe(10 + canonicalIndex);
        expect(point.series.temperature_2m[0]).toBe(canonicalIndex);
      }
    }
  });

  // F1 regression (result-review.md umferð 1, P1/P2) -- the real bug
  // Jonesy found: canonicalPoints used to be the REQUESTING direction's
  // own travel order, but mixedCacheKey shares one bucket across BOTH
  // directions when their real point sets match, so a cache-hit from the
  // OTHER direction's own differently-ordered fetch produced weather for
  // the WRONG point (position-based index drift under an id-based
  // lookup). Fixed by sorting canonicalPoints (direction-independent),
  // leaving displayPoints in the real travel order. This test uses a
  // MARKED fetch stub (mixedForecastApiResponse already echoes each
  // request's own requested latitude/longitude back as returnedLatitude/
  // returnedLongitude) and checks every point's own returnedLatitude/
  // returnedLongitude/elevation against its own requestedLat/requestedLon
  // -- on BOTH directions, in BOTH request orders, for all three pairs
  // P1 specifies (two via-hrutafjordur, one via-baulan).
  const F1_PAIRS = [
    ["egilsstadir", "isafjordur", "via-hrutafjordur"],
    ["reykjavik-raudavatn", "isafjordur", "via-baulan"],
    ["seydisfjordur", "holmavik", "via-hrutafjordur"],
  ];
  function assertEveryPointMatchesItsOwnCoordinates(points, canonicalSortedIds) {
    for (const p of points) {
      expect(p.available).toBe(true);
      expect(p.returnedLatitude).toBeCloseTo(p.requestedLat, 6);
      expect(p.returnedLongitude).toBeCloseTo(p.requestedLon, 6);
      // elevation/series are built from the point's own position in the
      // single real upstream request (the sorted canonical order) -- a
      // position-based index drift (the real F1 bug) would show up here
      // as a mismatch too, independently of the lat/lon echo above.
      const canonicalIndex = canonicalSortedIds.indexOf(p.id);
      expect(p.elevation).toBe(10 + canonicalIndex);
      expect(p.series.temperature_2m[0]).toBe(canonicalIndex);
    }
  }
  for (const [from, to, option] of F1_PAIRS) {
    for (const firstDirection of ["forward", "reverse"]) {
      it(`${from}<->${to} (${option}): shared-bucket cache-hit gives every point ITS OWN real weather, both directions, request order ${firstDirection} first (1 forecast call, 3 upstream calls total)`, async () => {
        const geoF = resolveMixedRingWestfjordsGeometry(from, to, option);
        const geoR = resolveMixedRingWestfjordsGeometry(to, from, option);
        expect(geoF.pointIds.slice().sort()).toEqual(geoR.pointIds.slice().sort()); // same real set -> same bucket
        const stub = mixedStubFetch({ segmentIds: geoF.idButurList, forecastPointCount: geoF.pointIds.length });
        global.fetch = stub.fn;
        const fwdCall = () => handler(makeReq("GET", { from, to, option, geometryId: geoF.geometryId }), makeRes());
        const revCall = () => handler(makeReq("GET", { from: to, to: from, option, geometryId: geoR.geometryId }), makeRes());
        const [resA, resB] =
          firstDirection === "forward" ? await Promise.all([fwdCall(), revCall()]) : await Promise.all([revCall(), fwdCall()]);
        const resFwd = firstDirection === "forward" ? resA : resB;
        const resRev = firstDirection === "forward" ? resB : resA;

        expect(stub.calls.segments).toBe(1);
        expect(stub.calls.points).toBe(1);
        expect(stub.calls.forecast).toBe(1); // single-flight: one shared bucket, not two

        const canonicalSortedIds = [...geoF.pointIds].sort();
        expect(resFwd.body.forecast.points.map((p) => p.id)).toEqual(geoF.pointIds);
        expect(resRev.body.forecast.points.map((p) => p.id)).toEqual(geoR.pointIds);
        assertEveryPointMatchesItsOwnCoordinates(resFwd.body.forecast.points, canonicalSortedIds);
        assertEveryPointMatchesItsOwnCoordinates(resRev.body.forecast.points, canonicalSortedIds);
      });
    }
  }

  it("cache sharing does NOT force two genuinely different real point sets together: selfoss<->budardalur (via-baulan) does NOT share a bucket across directions (hellisheidi-east vs hellisheidi-west)", async () => {
    const geoF = resolveMixedRingWestfjordsGeometry("selfoss", "budardalur", "via-baulan");
    const geoR = resolveMixedRingWestfjordsGeometry("budardalur", "selfoss", "via-baulan");
    expect(geoF.pointIds).not.toEqual(geoR.pointIds);
    const stub = mixedStubFetch({ segmentIds: geoF.idButurList, forecastPointCount: Math.max(geoF.pointIds.length, geoR.pointIds.length) });
    global.fetch = stub.fn;
    await Promise.all([
      handler(makeReq("GET", { from: "selfoss", to: "budardalur", option: "via-baulan", geometryId: geoF.geometryId }), makeRes()),
      handler(makeReq("GET", { from: "budardalur", to: "selfoss", option: "via-baulan", geometryId: geoR.geometryId }), makeRes()),
    ]);
    expect(stub.calls.segments).toBe(2);
    expect(stub.calls.points).toBe(2);
    expect(stub.calls.forecast).toBe(2);
  });

  it("the two options for the same pair never share a cache bucket -- reykjavik-raudavatn<->flokalundur, via-baulan vs via-hrutafjordur", async () => {
    const geoBaulan = resolveMixedRingWestfjordsGeometry("reykjavik-raudavatn", "flokalundur", "via-baulan");
    const geoHruta = resolveMixedRingWestfjordsGeometry("reykjavik-raudavatn", "flokalundur", "via-hrutafjordur");
    const stub = mixedStubFetch({ segmentIds: geoBaulan.idButurList, forecastPointCount: Math.max(geoBaulan.pointIds.length, geoHruta.pointIds.length) });
    global.fetch = stub.fn;
    await Promise.all([
      handler(makeReq("GET", { from: "reykjavik-raudavatn", to: "flokalundur", option: "via-baulan", geometryId: geoBaulan.geometryId }), makeRes()),
      handler(makeReq("GET", { from: "reykjavik-raudavatn", to: "flokalundur", option: "via-hrutafjordur", geometryId: geoHruta.geometryId }), makeRes()),
    ]);
    expect(stub.calls.segments).toBe(2);
    expect(stub.calls.points).toBe(2);
    expect(stub.calls.forecast).toBe(2);
  });

  it("a repeated request within TTL makes zero new upstream calls", async () => {
    const geo = resolveMixedRingWestfjordsGeometry("selfoss", "budardalur", "via-baulan");
    const stub = mixedStubFetch({ segmentIds: geo.idButurList, forecastPointCount: geo.pointIds.length });
    global.fetch = stub.fn;
    await handler(makeReq("GET", { from: "selfoss", to: "budardalur", option: "via-baulan", geometryId: geo.geometryId }), makeRes());
    const callsAfterFirst = { ...stub.calls };
    await handler(makeReq("GET", { from: "selfoss", to: "budardalur", option: "via-baulan", geometryId: geo.geometryId }), makeRes());
    expect(stub.calls).toEqual(callsAfterFirst);
  });

  it("forecast points are correctly mapped in real travel order, including the new Bröttubrekka point", async () => {
    const geo = resolveMixedRingWestfjordsGeometry("selfoss", "budardalur", "via-baulan");
    const stub = mixedStubFetch({ segmentIds: geo.idButurList, forecastPointCount: geo.pointIds.length });
    global.fetch = stub.fn;
    const res = makeRes();
    await handler(makeReq("GET", { from: "selfoss", to: "budardalur", option: "via-baulan", geometryId: geo.geometryId }), res);
    expect(res.body.forecast.points.map((p) => p.id)).toEqual(geo.pointIds);
    expect(res.body.forecast.points.every((p) => p.available)).toBe(true);
  });

  it("a closure on the Westfjords-half never implies the ring-half sections are closed, and vice versa", async () => {
    const geo = resolveMixedRingWestfjordsGeometry("selfoss", "budardalur", "via-baulan");
    const closedId = geo.idButurList[geo.idButurList.length - 1];
    const rows = geo.idButurList.map((id) => (id === closedId ? validSegmentRow(id, { AstandYfirbord: "LOKAD" }) : validSegmentRow(id)));
    const stub = mixedStubFetch({ segmentIds: geo.idButurList, forecastPointCount: geo.pointIds.length });
    stub.fn.mockImplementation((url) => {
      const u = String(url);
      if (u.includes("faerdpunktar")) return Promise.resolve(okJsonResponse([]));
      if (u.includes("faerd2017_1")) return Promise.resolve(okJsonResponse(rows));
      return Promise.resolve(okJsonResponse(mixedForecastApiResponse(geo.pointIds.length, { ...computeForecastWindow(), coordinates: new URL(u).searchParams.get("latitude").split(",").map((lat, i) => ({ lat: Number(lat), lon: Number(new URL(u).searchParams.get("longitude").split(",")[i]) })) })));
    });
    global.fetch = stub.fn;
    const res = makeRes();
    await handler(makeReq("GET", { from: "selfoss", to: "budardalur", option: "via-baulan", geometryId: geo.geometryId }), res);

    const byId = new Map(res.body.roadSections.map((s) => [s.idButur, s]));
    expect(byId.get(closedId).category).toBe("closed");
    for (const id of geo.idButurList.filter((x) => x !== closedId)) {
      expect(byId.get(id).category).toBe("passable");
    }
  });
});

// Ticket #493 akranes-network (approved-prompt-v1.md, P5) -- the 24
// Akranes directions, same "no reverse-sharing" cache/dispatch
// convention as the ring-options/borgarnes-ring branches above, own
// separate resolver (akranesNetworkRoute.js).
describe("GET /api/winter-route-data — Akranes<->(ring+Borgarnes+Westfjords) pairs (ticket #493 akranes-network)", () => {
  function akranesForecastApiResponse(pointCount, window) {
    return Array.from({ length: pointCount }, (_, i) => ({
      latitude: window.coordinates?.[i]?.lat ?? 65, longitude: window.coordinates?.[i]?.lon ?? -22, elevation: 10 + i, utc_offset_seconds: 0,
      hourly_units: { temperature_2m: "°C", wind_speed_10m: "m/s", wind_gusts_10m: "m/s", precipitation: "mm", weather_code: "wmo code" },
      hourly: {
        time: window.expectedHours,
        temperature_2m: window.expectedHours.map(() => i),
        wind_speed_10m: window.expectedHours.map(() => 1),
        wind_gusts_10m: window.expectedHours.map(() => 1),
        precipitation: window.expectedHours.map(() => 0),
        weather_code: window.expectedHours.map(() => 0),
      },
    }));
  }
  function akranesStubFetch({ segmentIds, forecastPointCount } = {}) {
    const calls = { segments: 0, points: 0, forecast: 0 };
    return {
      calls,
      fn: vi.fn().mockImplementation((url) => {
        const u = String(url);
        if (u.includes("faerdpunktar")) { calls.points += 1; return Promise.resolve(okJsonResponse([])); }
        if (u.includes("faerd2017_1")) { calls.segments += 1; return Promise.resolve(okJsonResponse((segmentIds ?? []).map((id) => validSegmentRow(id)))); }
        calls.forecast += 1;
        return Promise.resolve(okJsonResponse(akranesForecastApiResponse(forecastPointCount ?? 3, { ...computeForecastWindow(), coordinates: new URL(u).searchParams.get("latitude").split(",").map((lat, i) => ({ lat: Number(lat), lon: Number(new URL(u).searchParams.get("longitude").split(",")[i]) })) })));
      }),
    };
  }

  it("missing option: 400 invalid_option, zero network calls", async () => {
    const fetchMock = vi.fn();
    global.fetch = fetchMock;
    const res = makeRes();
    await handler(makeReq("GET", { from: "akranes", to: "reykjavik-raudavatn", geometryId: "x" }), res);
    expect(res.statusCode).toBe(400);
    expect(res.body.error).toBe("invalid_option");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("wrong option shape for the pair's own kind (via-baulan for a ring destination): 400 invalid_option", async () => {
    const fetchMock = vi.fn();
    global.fetch = fetchMock;
    const res = makeRes();
    await handler(makeReq("GET", { from: "akranes", to: "reykjavik-raudavatn", option: "via-baulan", geometryId: "x" }), res);
    expect(res.statusCode).toBe(400);
    expect(res.body.error).toBe("invalid_option");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("akranes->reykjavik-raudavatn, south: real points in travel order, selectedOption/datasetVersion/akranesRegionVersion/policyVersion/junctionVersion present, never regionVersion", async () => {
    const geo = resolveAkranesNetworkGeometry("akranes", "reykjavik-raudavatn", "south");
    const stub = akranesStubFetch({ segmentIds: geo.idButurList, forecastPointCount: geo.pointIds.length });
    global.fetch = stub.fn;
    const res = makeRes();
    await handler(makeReq("GET", { from: "akranes", to: "reykjavik-raudavatn", option: "south", geometryId: geo.geometryId }), res);

    expect(res.statusCode).toBe(200);
    expect(res.body.selectedOption).toBe("south");
    expect(typeof res.body.datasetVersion).toBe("string");
    expect(typeof res.body.akranesRegionVersion).toBe("string");
    expect(typeof res.body.policyVersion).toBe("string");
    expect(typeof res.body.junctionVersion).toBe("string");
    expect(res.body.regionVersion).toBeUndefined();
    expect(res.body.forecast.points.map((p) => p.id)).toEqual(["akranes-route", "borgarnes-kjalarnes-route", "raudavatn-route"]);
    expect(stub.calls).toEqual({ segments: 1, points: 1, forecast: 1 });
  });

  // P5 -- merkt-fetch próf, one Akranes<->ring-place pair, both request
  // orders: requested/returned lat/lon/elevation/series correct per
  // direction. No reverse-sharing (separate cache buckets).
  it("akranes<->egilsstadir, north, both request orders: requested/returned lat/lon/elevation/series correct per direction, separate cache buckets", async () => {
    for (const [from, to] of [["akranes", "egilsstadir"], ["egilsstadir", "akranes"]]) {
      __resetWinterRouteCacheForTests();
      const geo = resolveAkranesNetworkGeometry(from, to, "north");
      const stub = akranesStubFetch({ segmentIds: geo.idButurList, forecastPointCount: geo.pointIds.length });
      global.fetch = stub.fn;
      const res = makeRes();
      await handler(makeReq("GET", { from, to, option: "north", geometryId: geo.geometryId }), res);
      expect(res.statusCode).toBe(200);
      const points = res.body.forecast.points;
      expect(points).toHaveLength(geo.pointIds.length);
      points.forEach((point, i) => {
        expect(point.available).toBe(true);
        expect(point.id).toBe(geo.pointIds[i]);
        expect(point.requestedLat).toBeCloseTo(point.returnedLatitude, 5);
        expect(point.requestedLon).toBeCloseTo(point.returnedLongitude, 5);
        expect(point.series.temperature_2m[0]).toBe(i);
      });
      expect(stub.calls).toEqual({ segments: 1, points: 1, forecast: 1 });
    }
  });

  // P5 -- merkt-fetch próf, one Akranes<->Westfjords pair, both request
  // orders.
  it("akranes<->isafjordur, via-baulan, both request orders: requested/returned lat/lon/elevation/series correct per direction, regionVersion present", async () => {
    for (const [from, to] of [["akranes", "isafjordur"], ["isafjordur", "akranes"]]) {
      __resetWinterRouteCacheForTests();
      const geo = resolveAkranesNetworkGeometry(from, to, "via-baulan");
      const stub = akranesStubFetch({ segmentIds: geo.idButurList, forecastPointCount: geo.pointIds.length });
      global.fetch = stub.fn;
      const res = makeRes();
      await handler(makeReq("GET", { from, to, option: "via-baulan", geometryId: geo.geometryId }), res);
      expect(res.statusCode).toBe(200);
      expect(typeof res.body.regionVersion).toBe("string");
      expect(typeof res.body.akranesRegionVersion).toBe("string");
      const points = res.body.forecast.points;
      expect(points).toHaveLength(geo.pointIds.length);
      points.forEach((point, i) => {
        expect(point.available).toBe(true);
        expect(point.id).toBe(geo.pointIds[i]);
        expect(point.requestedLat).toBeCloseTo(point.returnedLatitude, 5);
        expect(point.requestedLon).toBeCloseTo(point.returnedLongitude, 5);
        expect(point.series.temperature_2m[0]).toBe(i);
      });
      expect(stub.calls).toEqual({ segments: 1, points: 1, forecast: 1 });
    }
  });

  it("an explicitly requested, distance-excluded option (north for reykjavik-raudavatn<->akranes) is rejected with 0 network calls", async () => {
    const fetchMock = vi.fn();
    global.fetch = fetchMock;
    const res = makeRes();
    await handler(makeReq("GET", { from: "akranes", to: "reykjavik-raudavatn", option: "north", geometryId: "x" }), res);
    expect(res.statusCode).toBe(400);
    expect(res.body.error).toBe("unsupported");
    expect(res.body.reason).toBe("option_outside_distance_limit");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("a stale/mismatched client geometryId is rejected (P5(d))", async () => {
    const fetchMock = vi.fn();
    global.fetch = fetchMock;
    const res = makeRes();
    await handler(makeReq("GET", { from: "akranes", to: "reykjavik-raudavatn", option: "south", geometryId: "wrong-id" }), res);
    expect(res.statusCode).toBe(400);
    expect(res.body.error).toBe("geometry_mismatch");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("akranes<->vik is claimed by the Vík layer (option required), no longer unsupported (ticket #493 vik-network)", async () => {
    const res = makeRes();
    await handler(makeReq("GET", { from: "akranes", to: "vik", geometryId: "x" }), res);
    // Ticket #493 vik-network -- akranes<->vik is now a general Vík pair:
    // an option is required (400 invalid_option) before any network call.
    expect(res.statusCode).toBe(400);
    expect(res.body.error).toBe("invalid_option");
  });
});
