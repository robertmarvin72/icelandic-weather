// Ticket #493 ring-option-limit v3 -- real fixtures for the S8 real-
// browser STUB check of the N-cut generalization. Calls the REAL,
// unmodified api/winter-route-geometry.js and api/winter-route-data.js
// handlers directly (stubbed upstream Vegagerðin/Open-Meteo fetch only --
// no real network, same technique as the original round's
// ring-option-limit-fixtures.mjs).
//
// Unlike that original round's fixtures (which needed ONE synthetic
// "both offered" shape because real data only offered south for
// Rauðavatn<->Selfoss), Rauðavatn<->Egilsstaðir GENUINELY offers both
// south and north on real data (the N-cut generalization) -- every
// fixture here is the real, unmodified handler's own output, nothing
// synthetic.
//
//   node docs/ai/tasks/ticket-493/ring-option-limit/evidence/general-ring/ncut-realworld-fixtures.mjs
process.env.OPEN_METEO_API_KEY = "test-key";

import geometryHandler from "../../../../../../../api/winter-route-geometry.js";
import dataHandler from "../../../../../../../api/winter-route-data.js";
import { __resetWinterRouteCacheForTests } from "../../../../../../../api/_lib/winterRoute/cache.js";
import { resolveRingOptionGeometry } from "../../../../../../../api/_lib/winterRoute/ringOptionsRoute.js";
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

const FROZEN_NOW_ISO = "2026-12-02T09:00:00.000Z";
async function withFakeNow(fakeNowIso, fn) {
  const RealDate = Date;
  class FakeDate extends RealDate {
    constructor(...args) { super(...(args.length === 0 ? [fakeNowIso] : args)); }
    static now() { return new RealDate(fakeNowIso).getTime(); }
  }
  global.Date = FakeDate;
  try { return await fn(); } finally { global.Date = RealDate; }
}
const FRESH_DAGS = "2026-12-02T08:50:00.000Z";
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

async function buildOption(from, to, option) {
  __resetWinterRouteCacheForTests();
  return withFakeNow(FROZEN_NOW_ISO, async () => {
    const gReq = makeReq({ from, to, option });
    const gRes = makeRes();
    await geometryHandler(gReq, gRes);
    if (gRes.statusCode !== 200 || gRes.body.status !== "geometry_only") {
      throw new Error(`geometry(${from}->${to}, ${option}) failed: ${gRes.statusCode} ${JSON.stringify(gRes.body)}`);
    }
    const idButurList = resolveRingOptionGeometry(from, to, option).idButurList;
    global.fetch = async (url) => {
      const u = String(url);
      if (u.includes("faerdpunktar")) return okJsonResponse([]);
      if (u.includes("faerd2017_1")) return okJsonResponse(idButurList.map(segmentRow));
      const params = new URL(u).searchParams;
      const lats = params.get("latitude").split(",").map(Number);
      const lons = params.get("longitude").split(",").map(Number);
      return okJsonResponse(forecastApiResponseForCount(lats, lons, windowFromUrl(u)));
    };
    const dReq = makeReq({ from, to, option, geometryId: gRes.body.geometryId });
    const dRes = makeRes();
    await dataHandler(dReq, dRes);
    if (dRes.statusCode !== 200) throw new Error(`data(${from}->${to}, ${option}) failed: ${dRes.statusCode} ${JSON.stringify(dRes.body)}`);
    return { geometry: gRes.body, data: dRes.body };
  });
}

const out = {};
// Rauðavatn<->Egilsstaðir: BOTH south and north are genuinely offered on
// real data (the N-cut generalization) -- nothing synthetic needed here.
out.forwardSouth = await buildOption("reykjavik-raudavatn", "egilsstadir", "south");
out.forwardNorth = await buildOption("reykjavik-raudavatn", "egilsstadir", "north");
out.reverseSouth = await buildOption("egilsstadir", "reykjavik-raudavatn", "south");
out.reverseNorth = await buildOption("egilsstadir", "reykjavik-raudavatn", "north");

// The REAL handler's own rejection response for a south-only pair --
// confirms the 100km rule is still genuinely active for Hella<->
// Egilsstaðir (north excluded, ~111km longer than south).
{
  __resetWinterRouteCacheForTests();
  const res = makeRes();
  await geometryHandler(makeReq({ from: "hella", to: "egilsstadir", option: "north" }), res);
  if (res.body.status !== "unsupported" || res.body.reason !== "option_outside_distance_limit") {
    throw new Error(`expected the real handler to reject option=north for hella<->egilsstadir, got: ${JSON.stringify(res.body)}`);
  }
  out.rejectedNorthHellaEgilsstadir = res.body;
}

fs.writeFileSync(path.join(__dirname, "ncut-realworld-fixtures.json"), JSON.stringify(out, null, 2));
console.log("wrote ncut-realworld-fixtures.json");
console.log("forwardSouth lengthM:", out.forwardSouth.geometry.lengthM, "options:", out.forwardSouth.geometry.options.map((o) => o.id));
console.log("forwardNorth lengthM:", out.forwardNorth.geometry.lengthM, "selectedOption:", out.forwardNorth.geometry.selectedOption);
console.log("rejectedNorthHellaEgilsstadir:", JSON.stringify(out.rejectedNorthHellaEgilsstadir));
