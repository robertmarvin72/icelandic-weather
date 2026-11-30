// Ticket #492, route-map round 2 (R5/V6, result-review.md) -- rebuilt
// fixtures for this round's own followup evidence. NEVER overwrites
// round 1's own docs/ai/tasks/ticket-492/route-map/evidence/ files --
// lives in its own evidence/followup/ subfolder, per approved-prompt-v2.md.
// Same technique as round 1's route-map-fixtures.mjs (real handlers,
// stubbed upstream fetch, frozen clock) -- the one change is the Vík
// point-feed rows below, which now cover ACTIVE + EXPIRED + UNKNOWN-
// VALIDITY located notices, plus one unlocated notice, so round 2's R2/V4
// notice-status fix is actually visible on the map in this round's
// screenshots (round 1's own Vík fixture only had one active-located +
// one active-unlocated notice -- never exercised the other 2 statuses).
//   node docs/ai/tasks/ticket-492/route-map/evidence/followup/route-map-fixtures-followup.mjs
process.env.OPEN_METEO_API_KEY = "test-key";

import winterRouteHandler from "../../../../../../../api/winter-route.js";
import { __resetWinterRouteCacheForTests } from "../../../../../../../api/_lib/winterRoute/cache.js";
import { WINTER_ROUTE_IDBUTUR_LIST, WINTER_ROUTE_FORECAST_POINTS } from "../../../../../../../api/_lib/winterRoute/segments.js";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const FROZEN_NOW_ISO = "2026-11-30T09:15:00.000Z";
const FRESH_DAGS = "2026-11-30T08:50:00.000Z";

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

// Vík: 4 real idButur used across 4 notices --
//  - active, located
//  - expired, located
//  - unknown-validity (no GildirTil at all), located
//  - active, UNlocated (no Breidd/Lengd) -- stays list-only, never a marker
//  - a 5th: expired ALLUR_AKSTUR_BANN, located, on a segment that stays
//    "passable" (never "closed") -- the prominent-expired-closure case.
const [ID1, ID2, ID3, ID4, ID5] = WINTER_ROUTE_IDBUTUR_LIST;
out.vik = await buildFixedRoute("raudavatn-vik", WINTER_ROUTE_IDBUTUR_LIST, WINTER_ROUTE_FORECAST_POINTS, [
  { IdButur: ID1, IdPunktur: 9101, Astand: "VEGAVINNA", Lysing: "Virk vegavinna", LysingEn: "Active roadworks", DagsSkrad: FRESH_DAGS, DagsKeyrtUt: FRESH_DAGS, GildirTil: "2026-12-26T00:00:00Z", Breidd: 63.6, Lengd: -19.2 },
  { IdButur: ID2, IdPunktur: 9102, Astand: "VEGAVINNA", Lysing: "Útrunnin vegavinna", LysingEn: "Expired roadworks", DagsSkrad: FRESH_DAGS, DagsKeyrtUt: FRESH_DAGS, GildirTil: "2026-01-01T00:00:00Z", Breidd: 63.65, Lengd: -19.4 },
  { IdButur: ID3, IdPunktur: 9103, Astand: "GRJOTHRUN", Lysing: "Óljós gildistími, staðsett", LysingEn: "Unclear validity, located", DagsSkrad: FRESH_DAGS, DagsKeyrtUt: FRESH_DAGS, Breidd: 63.7, Lengd: -19.6 },
  { IdButur: ID4, IdPunktur: 9104, Astand: "STEINKAST", Lysing: "Grjóthrun, óstaðsett", LysingEn: "Rockfall, unlocated", DagsSkrad: FRESH_DAGS, DagsKeyrtUt: FRESH_DAGS, GildirTil: "2026-12-26T00:00:00Z" },
  { IdButur: ID5, IdPunktur: 9105, Astand: "ALLUR_AKSTUR_BANN", Lysing: "Lokun útrunnin", LysingEn: "Closure expired", DagsSkrad: FRESH_DAGS, DagsKeyrtUt: FRESH_DAGS, GildirTil: "2026-01-01T00:00:00Z", Breidd: 63.75, Lengd: -19.8 },
]);

fs.writeFileSync(path.join(__dirname, "route-map-fixtures-followup.json"), JSON.stringify(out, null, 2));
console.log("wrote route-map-fixtures-followup.json");
for (const [k, v] of Object.entries(out)) {
  if (k === "frozenNowIso") continue;
  console.log(k, "-> ok, segments:", v.segments?.length, "notices:", v.segments?.flatMap((s) => s.notices).length);
}
