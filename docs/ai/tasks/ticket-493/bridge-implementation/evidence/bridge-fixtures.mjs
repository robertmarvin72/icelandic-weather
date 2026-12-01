// Ticket #493 bridge-implementation, I5 step 5 -- builds REAL fixtures
// for the one small real-browser STUB check below, by calling the real
// api/winter-route-geometry.js and api/winter-route-data.js handlers
// directly (stubbed upstream fetch only: Vegagerðin/Open-Meteo), same
// technique every prior #492/#493 round's own fixtures-gen script used.
// Never hand-typed JSON.
//
//   node docs/ai/tasks/ticket-493/bridge-implementation/evidence/bridge-fixtures.mjs
process.env.OPEN_METEO_API_KEY = "test-key";

import geometryHandler from "../../../../../../api/winter-route-geometry.js";
import dataHandler from "../../../../../../api/winter-route-data.js";
import { __resetWinterRouteCacheForTests } from "../../../../../../api/_lib/winterRoute/cache.js";
import { resolveBridgeGeometry } from "../../../../../../api/_lib/winterRoute/bridgeRoute.js";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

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

const FROZEN_NOW_ISO = "2026-12-01T09:00:00.000Z";
async function withFakeNow(fakeNowIso, fn) {
  const RealDate = Date;
  class FakeDate extends RealDate {
    constructor(...args) { super(...(args.length === 0 ? [fakeNowIso] : args)); }
    static now() { return new RealDate(fakeNowIso).getTime(); }
  }
  global.Date = FakeDate;
  try { return await fn(); } finally { global.Date = RealDate; }
}

const FRESH_DAGS = "2026-12-01T08:50:00.000Z";
function segmentRow(idButur) {
  return {
    IdButur: idButur, AstandYfirbord: "GREIDFAERT", AstandVidbotaruppl: null,
    AstandLysing: "Greiðfært", AstandLysingEn: "Easily passable",
    DagsSkrad: FRESH_DAGS, DagsKeyrtUt: FRESH_DAGS,
  };
}
function forecastApiResponseForCount(requestedLats, requestedLons, window) {
  return requestedLats.map((lat, i) => ({
    latitude: lat, longitude: requestedLons[i], elevation: 10 + i, utc_offset_seconds: 0,
    hourly_units: { temperature_2m: "°C", wind_speed_10m: "m/s", wind_gusts_10m: "m/s", precipitation: "mm", weather_code: "wmo code" },
    hourly: {
      time: window,
      temperature_2m: window.map((_, h) => -3 - h * 0.2),
      wind_speed_10m: window.map((_, h) => 4 + h * 0.2),
      wind_gusts_10m: window.map((_, h) => 7 + h * 0.3),
      precipitation: window.map((_, h) => (h % 6 === 0 ? 0.3 : 0)),
      weather_code: window.map((_, h) => (h % 8 === 0 ? 71 : 3)),
    },
  }));
}
function windowFromUrl(u) {
  const params = new URL(u).searchParams;
  let cur = new Date(params.get("start_hour"));
  const end = new Date(params.get("end_hour"));
  const out = [];
  while (cur.getTime() <= end.getTime()) {
    out.push(cur.toISOString().slice(0, 13) + ":00");
    cur = new Date(cur.getTime() + 3600000);
  }
  return out;
}

const bridgeIdButurList = resolveBridgeGeometry("reykjavik-raudavatn", "budardalur").idButurList;

async function buildDirection(from, to) {
  __resetWinterRouteCacheForTests();
  return withFakeNow(FROZEN_NOW_ISO, async () => {
    const gReq = makeReq({ from, to });
    const gRes = makeRes();
    await geometryHandler(gReq, gRes);
    if (gRes.statusCode !== 200 || gRes.body.status !== "geometry_only") {
      throw new Error(`geometry(${from}->${to}) failed: ${gRes.statusCode} ${JSON.stringify(gRes.body)}`);
    }

    global.fetch = async (url) => {
      const u = String(url);
      if (u.includes("faerdpunktar")) return okJsonResponse([]); // no live notices for this small check
      if (u.includes("faerd2017_1")) return okJsonResponse(bridgeIdButurList.map(segmentRow));
      const params = new URL(u).searchParams;
      const lats = params.get("latitude").split(",").map(Number);
      const lons = params.get("longitude").split(",").map(Number);
      return okJsonResponse(forecastApiResponseForCount(lats, lons, windowFromUrl(u)));
    };
    const dReq = makeReq({ from, to, geometryId: gRes.body.geometryId });
    const dRes = makeRes();
    await dataHandler(dReq, dRes);
    if (dRes.statusCode !== 200) throw new Error(`data(${from}->${to}) failed: ${dRes.statusCode} ${JSON.stringify(dRes.body)}`);

    return { geometry: gRes.body, data: dRes.body };
  });
}

const out = {};
out.forward = await buildDirection("reykjavik-raudavatn", "budardalur");
out.reverse = await buildDirection("budardalur", "reykjavik-raudavatn");

fs.writeFileSync(path.join(__dirname, "bridge-fixtures.json"), JSON.stringify(out, null, 2));
console.log("wrote bridge-fixtures.json");
console.log("forward: lengthM", out.forward.geometry.lengthM, "pointIds", out.forward.data.forecast.points.map((p) => p.id));
console.log("reverse: lengthM", out.reverse.geometry.lengthM, "pointIds", out.reverse.data.forecast.points.map((p) => p.id));
