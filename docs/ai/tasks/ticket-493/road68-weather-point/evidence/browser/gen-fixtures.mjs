// #493 road68-weather-point -- fixtures generated from the real,
// unmocked api/winter-route-geometry.js handler (never hand-typed).
// Egilsstaðir<->Ísafjörður, both directions, both options.
import handler from "../../../../../../../api/winter-route-geometry.js";
import { resolveMixedRingWestfjordsGeometry, mixedForecastPoints } from "../../../../../../../api/_lib/winterRoute/mixedRingWestfjordsRoute.js";
import fs from "node:fs";
import path from "node:path";

function makeReq(query) { return { method: "GET", query }; }
function makeRes() {
  return { statusCode: 200, headers: {}, body: null, setHeader(n, v) { this.headers[n] = v; return this; }, status(c) { this.statusCode = c; return this; }, json(p) { this.body = p; return this; }, end() { return this; } };
}
async function geometryFixture(from, to, option) {
  const res = makeRes();
  await handler(makeReq({ from, to, ...(option ? { option } : {}) }), res);
  return res.body;
}
function toHourString(d) {
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getUTCFullYear()}-${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())}T${p(d.getUTCHours())}:00`;
}
function dataFixtureFor(from, to, option) {
  const geo = resolveMixedRingWestfjordsGeometry(from, to, option);
  const points = mixedForecastPoints(geo.pointIds);
  const now = new Date();
  const startMs = Math.ceil(now.getTime() / 3600000) * 3600000;
  const hours = Array.from({ length: 24 }, (_, i) => toHourString(new Date(startMs + i * 3600000)));
  return {
    from, to, geometryId: geo.geometryId,
    regionVersion: geo.regionVersion, selectedOption: geo.selectedOption,
    datasetVersion: geo.datasetVersion, policyVersion: geo.policyVersion,
    junctionVersion: geo.junctionVersion,
    routeLengthM: geo.lengthM, unmappedLengthM: geo.unmappedLengthM,
    generatedAt: now.toISOString(),
    roadSections: geo.idButurSections.map((s) => ({
      ...s, segmentDataAvailable: true, ambiguous: false, category: "passable", positiveStyleEligible: true,
      astandYfirbord: "Greiðfært", astandVidbotaruppl: null, astandLysing: "Greiðfært", astandLysingEn: "Passable",
      export: { dagsKeyrtUt: now.toISOString(), ageMinutes: 1, isStale: false },
      registration: { dagsSkrad: now.toISOString(), ageHours: 1, isOld: false },
      notices: [],
    })),
    roadMeta: { available: true, stale: false, cacheAgeMs: 0, segmentsAvailable: true, pointsAvailable: true, pointsFeedUnavailableOrStale: false },
    forecast: {
      available: true, window: { expectedHours: hours }, stale: false, cacheAgeMs: 0,
      points: points.map((p, i) => ({
        id: p.id, labelIs: p.labelIs, labelEn: p.labelEn, available: true,
        requestedLat: p.lat, requestedLon: p.lon, returnedLatitude: p.lat, returnedLongitude: p.lon,
        elevation: p.nativeZ ?? 0, routeZ: p.nativeZ ?? null,
        approxDistanceFromStartKm: geo.pointChainageKm[p.id],
        hours,
        series: {
          temperature_2m: hours.map(() => 2 + i), wind_speed_10m: hours.map(() => 3), wind_gusts_10m: hours.map(() => 6),
          precipitation: hours.map(() => 0), weather_code: hours.map(() => 1),
        },
      })),
    },
  };
}

const OUT = path.resolve(import.meta.dirname, "fixtures.json");
const fixtures = {};
for (const [from, to] of [["egilsstadir", "isafjordur"], ["isafjordur", "egilsstadir"]]) {
  for (const option of [undefined, "via-baulan", "via-hrutafjordur"]) {
    const key = `geometry:${from}|${to}|${option ?? ""}`;
    fixtures[key] = await geometryFixture(from, to, option);
  }
  for (const option of ["via-baulan", "via-hrutafjordur"]) {
    fixtures[`data:${from}|${to}|${option}`] = dataFixtureFor(from, to, option);
  }
}
fs.writeFileSync(OUT, JSON.stringify(fixtures, null, 1));
console.log("wrote", OUT, Object.keys(fixtures).length, "fixtures");
for (const [k, v] of Object.entries(fixtures)) {
  if (k.startsWith("geometry")) console.log(k, "default:", v.selectedOption, "len:", v.lengthM?.toFixed(1));
  if (k.startsWith("data")) console.log(k, "points:", v.forecast.points.map(p=>p.id).join(","));
}
