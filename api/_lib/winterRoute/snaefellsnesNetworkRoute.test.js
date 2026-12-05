// @vitest-environment node
import { describe, it, expect, vi, afterEach } from "vitest";
import fs from "node:fs";
import { SNAEFELLSNES_PLACE_IDS, SNAEFELLSNES_NETWORK_IDS, isSnaefellsnesPair, resolveSnaefellsnesOptions, resolveSnaefellsnesGeometry, snaefellsnesForecastPoints } from "./snaefellsnesNetworkRoute.js";
import { isSnaefellsnesPair as clientPair, identityKindFor } from "../../../src/pages/winterRoutePairClassification.js";
import { classifyWinterRouteGeometryResponse } from "../../../src/lib/winterRouteGeometryResponse.js";
import geometryHandler from "../../winter-route-geometry.js";
import dataHandler from "../../winter-route-data.js";
import { __resetWinterRouteCacheForTests } from "./cache.js";
import { computeForecastWindow } from "./forecastFetch.js";
function res(){return {statusCode:200,setHeader(){},status(n){this.statusCode=n;return this;},json(b){this.body=b;return this;},end(){}};}
afterEach(()=>{vi.unstubAllGlobals();__resetWinterRouteCacheForTests();});
describe("Snæfellsnes general network",()=>{
 it("has matching frontend/backend membership for all 84 new directions and excludes Vík/same-place",()=>{
  let count=0;
  for(const a of [...SNAEFELLSNES_NETWORK_IDS,"vik","unknown"])for(const b of [...SNAEFELLSNES_NETWORK_IDS,"vik","unknown"]){
   expect(clientPair(a,b)).toBe(isSnaefellsnesPair(a,b));if(clientPair(a,b)){count++;expect(identityKindFor(a,b)).toBe("snaefellsnes");}
  }expect(count).toBe(84);
 });
 it("offers a real route in every direction, defaults to shortest and respects 100 km",()=>{
  let count=0;
  for(const a of SNAEFELLSNES_NETWORK_IDS)for(const b of SNAEFELLSNES_NETWORK_IDS){
   if(!isSnaefellsnesPair(a,b))continue;count++;
   const o=resolveSnaefellsnesOptions(a,b);expect(o.offered.length,`${a}->${b}`).toBeGreaterThan(0);
   const shortest=o.candidates.get(o.default).lengthM;
   for(const id of o.offered)expect(o.candidates.get(id).lengthM-shortest).toBeLessThanOrEqual(100000);
  }expect(count).toBe(84);
 },60000);
 it("uses real source approaches, not city centres or Jökulháls",()=>{
  const d=JSON.parse(fs.readFileSync("server_data/winter-route-snaefellsnes-region.json","utf8"));
  for(const [place,id]of[["stykkisholmur",3466],["grundarfjordur",3774],["olafsvik",2698]]){
   const v=d.lines.find(l=>l.sourceId===id).vertices[0];expect(d.endpoints[place].x).toBe(v.x);expect(d.endpoints[place].y).toBe(v.y);
  }
  const owner=JSON.parse(fs.readFileSync(d.source.file,"utf8"));
  for(const line of d.lines){const original=owner.features.find(f=>f.properties.IDFERILL===line.sourceId);expect(original.properties.NAKVAEMNIFERLIS).toBe(0);expect(String(original.properties.VEGNR)).not.toBe("570");}

 });
 for(const [a,b]of[["stykkisholmur","budardalur"],["olafsvik","borgarnes"],["grundarfjordur","akranes"],["olafsvik","stykkisholmur"],["grundarfjordur","egilsstadir"],["stykkisholmur","isafjordur"]]){
  it(`${a}<->${b}: geometry handler, frontend and actual points agree`,async()=>{
   for(const [from,to]of[[a,b],[b,a]]){
    const o=resolveSnaefellsnesOptions(from,to),r=res();await geometryHandler({method:"GET",query:{from,to}},r);
    expect(r.statusCode).toBe(200);expect(r.body.status).toBe("geometry_only");
    expect(classifyWinterRouteGeometryResponse({httpStatus:200,applied:{from,to},payload:r.body}).outcome).toBe("geometry_only");
    for(const id of o.offered){
     const g=resolveSnaefellsnesGeometry(from,to,id);expect(g.ok).toBe(true);
     const required=[from,to].filter(p=>SNAEFELLSNES_PLACE_IDS.has(p));
     for(const p of required)expect(g.pointIds).toContain(`${p}-route`);
     const points=snaefellsnesForecastPoints(g.pointIds);
     for(const p of points)expect(g.coordinates.some(v=>v.x===p.nativeX&&v.y===p.nativeY)).toBe(true);
     expect(new Set(g.pointIds).size).toBe(g.pointIds.length);
    }
   }
  },30000);
 }
 it("keeps both real Stykkishólmur–Búðardalur corridors, including the approved Búðardalur vertex",()=>{
  const o=resolveSnaefellsnesOptions("stykkisholmur","budardalur");expect(o.offered).toContain("via-skogarstrond");expect(o.offered).toContain("vegamot-baulan");
  const g=resolveSnaefellsnesGeometry("stykkisholmur","budardalur","via-skogarstrond");expect(g.lengthM).toBeCloseTo(85298.535,2);expect(g.pointIds.at(-1)).toBe("budardalur-route");
 });
 it("data fetch/cache preserves marked coordinates/elevation/series in both directions and refuses mismatch before fetching",async()=>{
  process.env.OPEN_METEO_API_KEY="test-key";
  const fetch=vi.fn(async input=>{
   const u=new URL(String(input));let body=[];
   if(!u.href.includes("faerdpunktar")&&!u.href.includes("faerd2017_1")){
    const lats=u.searchParams.get("latitude").split(",").map(Number),lons=u.searchParams.get("longitude").split(",").map(Number),hours=computeForecastWindow().expectedHours;
    body=lats.map((lat,i)=>({latitude:lat,longitude:lons[i],elevation:lat*10,utc_offset_seconds:0,hourly_units:{temperature_2m:"°C",wind_speed_10m:"m/s",wind_gusts_10m:"m/s",precipitation:"mm",weather_code:"wmo code"},hourly:{time:hours,temperature_2m:hours.map(()=>lat-60),wind_speed_10m:hours.map(()=>1),wind_gusts_10m:hours.map(()=>2),precipitation:hours.map(()=>0),weather_code:hours.map(()=>0)}}));
   }return {ok:true,text:async()=>JSON.stringify(body)};
  });vi.stubGlobal("fetch",fetch);
  for(const [from,to]of[["stykkisholmur","budardalur"],["budardalur","stykkisholmur"],["grundarfjordur","akranes"],["akranes","grundarfjordur"]]){
   const o=resolveSnaefellsnesOptions(from,to),g=resolveSnaefellsnesGeometry(from,to,o.default);
   for(let repeat=0;repeat<2;repeat++){
    const callsBefore=fetch.mock.calls.length;
    const r=res();await dataHandler({method:"GET",query:{from,to,option:o.default,geometryId:g.geometryId}},r);
    expect(r.statusCode).toBe(200);if(repeat===1)expect(fetch.mock.calls.length).toBe(callsBefore);expect(r.body.snaefellsnesRegionVersion).toBe(g.snaefellsnesRegionVersion);expect(r.body.forecast.available).toBe(true);
    for(const p of r.body.forecast.points){expect(p.returnedLatitude).toBeCloseTo(p.requestedLat,5);expect(p.returnedLongitude).toBeCloseTo(p.requestedLon,5);expect(p.elevation).toBeCloseTo(p.requestedLat*10,3);expect(p.series.temperature_2m[0]).toBeCloseTo(p.requestedLat-60,5);}
   }
  }
  const before=fetch.mock.calls.length,r=res();await dataHandler({method:"GET",query:{from:"stykkisholmur",to:"budardalur",option:"via-skogarstrond",geometryId:"wrong"}},r);
  expect(r.statusCode).toBe(400);expect(fetch.mock.calls.length).toBe(before);
 },30000);
});
