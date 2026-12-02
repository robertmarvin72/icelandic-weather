// Ticket #493 ring-option-limit, R4/R5.3 -- real fixtures for the one
// small real-browser STUB check below. Calls the REAL, unmodified
// api/winter-route-geometry.js and api/winter-route-data.js handlers
// directly (stubbed upstream Vegagerðin/Open-Meteo fetch only -- no real
// network, same technique every prior #492/#493 round used).
//
// `rejectedNorth` below is the REAL handler's own rejection response for
// option=north on Reykjavík<->Selfoss (not fabricated) -- confirms the
// 100km rule is genuinely active in the exact code this fixture set is
// built from. `syntheticBothOfferedGeometry` is the ONE deliberately
// synthetic piece (clearly labeled, never presented as real backend
// behavior): the approved prompt's own R1 finding is that "both offered"
// is now synthetic-only on real data, so reaching the two-option radio
// UI at all in a real browser needs this one synthetic precondition --
// the SAME technique already used for the jsdom test in WinterRoute.test.jsx.
//
//   node docs/ai/tasks/ticket-493/ring-option-limit/evidence/ring-option-limit-fixtures.mjs
process.env.OPEN_METEO_API_KEY = "test-key";

import geometryHandler from "../../../../../../api/winter-route-geometry.js";
import dataHandler from "../../../../../../api/winter-route-data.js";
import { __resetWinterRouteCacheForTests } from "../../../../../../api/_lib/winterRoute/cache.js";
import { resolveRingOptionGeometry } from "../../../../../../api/_lib/winterRoute/ringOptionsRoute.js";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function makeReq(query) { return { method: "GET", url: "/api/x", query }; }
function makeRes() {
  return {
    statusCode: 200, headers: {}, body: null,
    setHeader(n, v) { this.headers[n] = v; },
    status(c) { this.statusCode = c; return this; },
    json(p) { this.body = p; return this; },
    end() { return this; },
  };
}
function okJsonResponse(body) { return { ok: true, text: async () => JSON.stringify(body) }; }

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
      temperature_2m: window.map((_, h) => -2 - h * 0.1),
      wind_speed_10m: window.map((_, h) => 3 + h * 0.1),
      wind_gusts_10m: window.map((_, h) => 6 + h * 0.2),
      precipitation: window.map((_, h) => (h % 6 === 0 ? 0.2 : 0)),
      weather_code: window.map((_, h) => (h % 8 === 0 ? 71 : 3)),
    },
  }));
}
function windowFromUrl(u) {
  const params = new URL(u).searchParams;
  let cur = new Date(params.get("start_hour"));
  const end = new Date(params.get("end_hour"));
  const out = [];
  while (cur.getTime() <= end.getTime()) { out.push(cur.toISOString().slice(0, 13) + ":00"); cur = new Date(cur.getTime() + 3600000); }
  return out;
}

async function buildDirection(from, to) {
  __resetWinterRouteCacheForTests();
  return withFakeNow(FROZEN_NOW_ISO, async () => {
    const gReq = makeReq({ from, to });
    const gRes = makeRes();
    await geometryHandler(gReq, gRes);
    if (gRes.statusCode !== 200 || gRes.body.status !== "geometry_only") {
      throw new Error(`geometry(${from}->${to}) failed: ${gRes.statusCode} ${JSON.stringify(gRes.body)}`);
    }
    const idButurList = resolveRingOptionGeometry(from, to, "south").idButurList;
    global.fetch = async (url) => {
      const u = String(url);
      if (u.includes("faerdpunktar")) return okJsonResponse([]);
      if (u.includes("faerd2017_1")) return okJsonResponse(idButurList.map(segmentRow));
      const params = new URL(u).searchParams;
      const lats = params.get("latitude").split(",").map(Number);
      const lons = params.get("longitude").split(",").map(Number);
      return okJsonResponse(forecastApiResponseForCount(lats, lons, windowFromUrl(u)));
    };
    const dReq = makeReq({ from, to, option: "south", geometryId: gRes.body.geometryId });
    const dRes = makeRes();
    await dataHandler(dReq, dRes);
    if (dRes.statusCode !== 200) throw new Error(`data(${from}->${to}) failed: ${dRes.statusCode} ${JSON.stringify(dRes.body)}`);
    return { geometry: gRes.body, data: dRes.body };
  });
}

const out = {};
out.forward = await buildDirection("reykjavik-raudavatn", "selfoss");
out.reverse = await buildDirection("selfoss", "reykjavik-raudavatn");

// The REAL handler's own rejection response -- not fabricated.
{
  const res = makeRes();
  await geometryHandler(makeReq({ from: "reykjavik-raudavatn", to: "selfoss", option: "north" }), res);
  if (res.body.status !== "unsupported" || res.body.reason !== "option_outside_distance_limit") {
    throw new Error(`expected the real handler to reject option=north, got: ${JSON.stringify(res.body)}`);
  }
  out.rejectedNorth = res.body;
}

// ONE deliberately synthetic piece, clearly labeled: the "both offered"
// geometry shape, needed only to make the two-option radio UI reachable
// in a real browser at all (R1: real data offers south only). Built by
// taking the REAL south response and adding a synthetic north entry.
out.syntheticBothOfferedGeometry = {
  ...out.forward.geometry,
  options: [...out.forward.geometry.options, { id: "north", label: "Long route via the Route 1 ring (Vesturland/Norðurland/Austurland)", lengthM: 1236038.3, via: ["Borgarnes", "Akureyri", "Egilsstaðir", "Vík"], routeId: "raudavatn-selfoss-north-synthetic" }],
};

fs.writeFileSync(path.join(__dirname, "ring-option-limit-fixtures.json"), JSON.stringify(out, null, 2));
console.log("wrote ring-option-limit-fixtures.json");
console.log("forward lengthM:", out.forward.geometry.lengthM, "options:", out.forward.geometry.options.map((o) => o.id));
console.log("rejectedNorth:", JSON.stringify(out.rejectedNorth));
