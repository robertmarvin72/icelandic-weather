// Ticket #492, route-map -- fixture generator for the browser evidence
// below. Calls the REAL api/winter-route-geometry.js + api/winter-route-data.js
// handlers (generic pairs) and api/winter-route.js (fixed Vík/Borgarnes)
// directly, with a stubbed upstream `fetch` -- no live network, same
// technique every prior round's own evidence script in this ticket used.
// A frozen generation clock (withFakeNow) keeps segment/point timestamps
// fresh relative to the SAME frozen time the browser driver below uses.
// Kept on disk after running (this ticket's own established convention).
//   node docs/ai/tasks/ticket-492/route-map/evidence/route-map-fixtures.mjs
process.env.OPEN_METEO_API_KEY = "test-key";

import geometryHandler from "../../../../../../api/winter-route-geometry.js";
import dataHandler from "../../../../../../api/winter-route-data.js";
import winterRouteHandler from "../../../../../../api/winter-route.js";
import { __resetWinterRouteCacheForTests } from "../../../../../../api/_lib/winterRoute/cache.js";
import { WINTER_ROUTE_IDBUTUR_LIST, WINTER_ROUTE_FORECAST_POINTS } from "../../../../../../api/_lib/winterRoute/segments.js";
import { BORGARNES_IDBUTUR_LIST, BORGARNES_FORECAST_POINTS } from "../../../../../../api/_lib/winterRoute/routes.js";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const FROZEN_NOW_ISO = "2026-11-26T09:15:00.000Z";
const FRESH_DAGS = "2026-11-26T08:50:00.000Z";

async function withFakeNow(fakeNowIso, fn) {
  const RealDate = Date;
  class FakeDate extends RealDate {
    constructor(...args) {
      super(...(args.length === 0 ? [fakeNowIso] : args));
    }
    static now() {
      return new RealDate(fakeNowIso).getTime();
    }
  }
  global.Date = FakeDate;
  try {
    return await fn();
  } finally {
    global.Date = RealDate;
  }
}

function makeReq(query) {
  return { method: "GET", url: "/api/x", query };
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
function plainSegmentRow(idButur, overrides = {}) {
  return {
    IdButur: idButur, AstandYfirbord: "GREIDFAERT", AstandVidbotaruppl: null,
    AstandLysing: "Greiðfært", AstandLysingEn: "Easily passable",
    DagsSkrad: FRESH_DAGS, DagsKeyrtUt: FRESH_DAGS,
    ...overrides,
  };
}
// S4's own validateForecastResponse requires result[i]'s own echoed
// latitude/longitude to be the CLOSEST of all requested points to
// itself -- echoing back the EXACT requested coordinate (parsed from the
// real request URL, never guessed) trivially satisfies that for every
// index, regardless of what the real resolver's own points are.
function forecastApiResponseForCount(requestedLats, requestedLons, window) {
  return requestedLats.map((lat, i) => ({
    latitude: lat, longitude: requestedLons[i], elevation: 10 + i, utc_offset_seconds: 0,
    hourly_units: { temperature_2m: "°C", wind_speed_10m: "m/s", wind_gusts_10m: "m/s", precipitation: "mm", weather_code: "wmo code" },
    hourly: {
      time: window,
      temperature_2m: window.map((_, h) => -2 - h * 0.2 - i),
      wind_speed_10m: window.map((_, h) => 3 + h * 0.3),
      wind_gusts_10m: window.map((_, h) => 6 + h * 0.4),
      precipitation: window.map((_, h) => (h % 5 === 0 ? 0.4 : 0)),
      weather_code: window.map((_, h) => (h % 7 === 0 ? 71 : 3)),
    },
  }));
}
function windowFromUrl(u) {
  const params = new URL(u).searchParams;
  const start = params.get("start_hour"), end = params.get("end_hour");
  const window = [];
  let cur = new Date(start);
  const endDate = new Date(end);
  while (cur.getTime() <= endDate.getTime()) {
    window.push(cur.toISOString().slice(0, 13) + ":00");
    cur = new Date(cur.getTime() + 3600000);
  }
  return window;
}

// Generic: resolves geometry (static, no fetch needed), derives the REAL
// idButur set directly from the geometry response's own `slices[].idbutur`
// (never guessed/hardcoded per pair), then resolves data with a stubbed
// upstream that serves plain/known rows for exactly those ids and a
// forecast response sized to however many points the data handler
// actually requests (read from the request URL itself, not a hardcoded
// count).
async function buildGenericPair(from, to, option) {
  __resetWinterRouteCacheForTests();
  const geoReq = makeReq(option ? { from, to, option } : { from, to });
  const geoRes = makeRes();
  await geometryHandler(geoReq, geoRes);
  if (geoRes.statusCode !== 200) throw new Error(`geometry(${from},${to}) failed ${geoRes.statusCode} ${JSON.stringify(geoRes.body)}`);
  const geometryId = geoRes.body.geometryId;
  const idButurSet = [...new Set((geoRes.body.slices ?? []).map((s) => s.idbutur))];

  return withFakeNow(FROZEN_NOW_ISO, async () => {
    global.fetch = async (url) => {
      const u = String(url);
      if (u.includes("faerdpunktar")) return okJsonResponse([]);
      if (u.includes("faerd2017_1")) return okJsonResponse(idButurSet.map((id) => plainSegmentRow(id)));
      const params = new URL(u).searchParams;
      const lats = params.get("latitude").split(",").map(Number);
      const lons = params.get("longitude").split(",").map(Number);
      return okJsonResponse(forecastApiResponseForCount(lats, lons, windowFromUrl(u)));
    };

    const dataReq = makeReq(option ? { from, to, geometryId, option } : { from, to, geometryId });
    const dataRes = makeRes();
    await dataHandler(dataReq, dataRes);
    if (dataRes.statusCode !== 200) throw new Error(`data(${from},${to}) failed ${dataRes.statusCode} ${JSON.stringify(dataRes.body)}`);
    return { geometry: geoRes.body, data: dataRes.body };
  });
}

async function buildFixedRoute(routeId, idButurList, forecastPoints, pointRows = []) {
  __resetWinterRouteCacheForTests();
  return withFakeNow(FROZEN_NOW_ISO, async () => {
    global.fetch = async (url) => {
      const u = String(url);
      if (u.includes("faerdpunktar")) return okJsonResponse(pointRows);
      if (u.includes("faerd2017_1")) return okJsonResponse(idButurList.map((id) => plainSegmentRow(id)));
      const params = new URL(u).searchParams;
      const lats = params.get("latitude").split(",").map(Number);
      const lons = params.get("longitude").split(",").map(Number);
      return okJsonResponse(forecastApiResponseForCount(lats, lons, windowFromUrl(u)));
    };
    const req = makeReq({ routeId });
    const res = makeRes();
    await winterRouteHandler(req, res);
    if (res.statusCode !== 200) throw new Error(`winter-route(${routeId}) failed ${res.statusCode} ${JSON.stringify(res.body)}`);
    return res.body;
  });
}

const out = { frozenNowIso: FROZEN_NOW_ISO };

out.egilsstadirSeydisfjordur = await buildGenericPair("egilsstadir", "seydisfjordur");
out.rvkSelfossSouth = await buildGenericPair("reykjavik-raudavatn", "selfoss", "south");
out.rvkSelfossNorth = await buildGenericPair("reykjavik-raudavatn", "selfoss", "north");
out.holmavikIsafjordur = await buildGenericPair("holmavik", "isafjordur");

// Vík: one notice WITH real lat/lon (locatable) + one notice WITHOUT
// (unlocatable, stays list-only) on two different, real Vík idButur.
const VIK_FIRST = WINTER_ROUTE_IDBUTUR_LIST[0];
const VIK_SECOND = WINTER_ROUTE_IDBUTUR_LIST[1];
out.vik = await buildFixedRoute("raudavatn-vik", WINTER_ROUTE_IDBUTUR_LIST, WINTER_ROUTE_FORECAST_POINTS, [
  { IdButur: VIK_FIRST, IdPunktur: 9001, Astand: "VEGAVINNA", Lysing: "Vegavinna, staðsett", LysingEn: "Roadworks, located", DagsSkrad: FRESH_DAGS, DagsKeyrtUt: FRESH_DAGS, GildirTil: "2026-12-26T00:00:00Z", Breidd: 63.6, Lengd: -19.2 },
  { IdButur: VIK_SECOND, IdPunktur: 9002, Astand: "STEINKAST", Lysing: "Grjóthrun, óstaðsett", LysingEn: "Rockfall, unlocated", DagsSkrad: FRESH_DAGS, DagsKeyrtUt: FRESH_DAGS, GildirTil: "2026-12-26T00:00:00Z" },
]);
out.borgarnes = await buildFixedRoute("raudavatn-borgarnes", BORGARNES_IDBUTUR_LIST, BORGARNES_FORECAST_POINTS);

fs.writeFileSync(path.join(__dirname, "route-map-fixtures.json"), JSON.stringify(out, null, 2));
console.log("wrote route-map-fixtures.json");
for (const [k, v] of Object.entries(out)) {
  if (k === "frozenNowIso") continue;
  const coordLen = v.geometry?.coordinates?.length ?? v.segments?.length;
  console.log(k, "-> ok, coords/segments:", coordLen);
}
