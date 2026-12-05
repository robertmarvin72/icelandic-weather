// @vitest-environment node
import {describe,it,expect,vi,afterEach} from "vitest";
import fs from "node:fs";
import {SNAEFELLSNES_NETWORK_IDS,resolveSnaefellsnesGeometry} from "./snaefellsnesNetworkRoute.js";
import {isSudavikPair,isValidSudavikOption,sudavikEndpoint,resolveSudavikOptions,resolveSudavikGeometry,sudavikForecastPoints} from "./sudavikNetworkRoute.js";
import {isSudavikPair as clientPair,identityKindFor} from "../../../src/pages/winterRoutePairClassification.js";
import {classifyWinterRouteGeometryResponse} from "../../../src/lib/winterRouteGeometryResponse.js";
import geometryHandler from "../../winter-route-geometry.js";
import dataHandler from "../../winter-route-data.js";
import {__resetWinterRouteCacheForTests} from "./cache.js";
import {computeForecastWindow} from "./forecastFetch.js";
function res(){return {statusCode:200,setHeader(){},status(n){this.statusCode=n;return this;},json(b){this.body=b;return this;},end(){}};}
afterEach(()=>{vi.unstubAllGlobals();__resetWinterRouteCacheForTests();});
describe("Súðavík general endpoint",()=>{
 it("reuses the approved source3535 START and existing forecast identity",()=>{
  const d=JSON.parse(fs.readFileSync("server_data/westfjords-region-combined.json","utf8"));
  const v=d.lines.find(l=>l.sourceId===3535).vertices[0];expect(sudavikEndpoint()).toEqual({placeId:"sudavik",x:v.x,y:v.y});
  const selected=JSON.parse(fs.readFileSync("server_data/winter-route-approach-selections.json","utf8")).selections.sudavik;
  const p=sudavikForecastPoints(["sudavikurhlid-route"])[0];expect(p.lat).toBe(selected.wgs84.latitude);expect(p.lon).toBe(selected.wgs84.longitude);expect(p.nativeX).toBe(v.x);expect(p.nativeY).toBe(v.y);
 });
 it("frontend/backend match 32 new directions, not Vík, same-place or unknown",()=>{
  let count=0;for(const a of ["sudavik",...SNAEFELLSNES_NETWORK_IDS,"vik","unknown"])for(const b of ["sudavik",...SNAEFELLSNES_NETWORK_IDS,"vik","unknown"]){expect(clientPair(a,b)).toBe(isSudavikPair(a,b));if(clientPair(a,b)){count++;expect(identityKindFor(a,b)).toBe("sudavik");}}
  expect(count).toBe(32);expect(isValidSudavikOption("invalid")).toBe(false);
 });
 it("all32 reach the real geometry handler/frontend with correct points, seams and 100km policy",async()=>{
  let count=0;
  for(const other of SNAEFELLSNES_NETWORK_IDS)for(const [from,to]of[["sudavik",other],[other,"sudavik"]]){
   count++;const o=resolveSudavikOptions(from,to);expect(o.offered.length,`${from}->${to}`).toBeGreaterThan(0);
   const r=res();await geometryHandler({method:"GET",query:{from,to}},r);expect(r.statusCode).toBe(200);expect(r.body.status).toBe("geometry_only");
   expect(classifyWinterRouteGeometryResponse({httpStatus:r.statusCode,payload:r.body,applied:{from,to}}).outcome).toBe("geometry_only");
   const missing={...r.body};delete missing.sudavikVersion;expect(classifyWinterRouteGeometryResponse({httpStatus:200,payload:missing,applied:{from,to}}).outcome).toBe("error");
   for(const option of o.offered){
    const g=resolveSudavikGeometry(from,to,option);expect(g.ok).toBe(true);expect(g.lengthM-o.candidates.get(o.default).lengthM).toBeLessThanOrEqual(100000);
    expect(from==="sudavik"?g.pointIds[0]:g.pointIds.at(-1)).toBe("sudavikurhlid-route");
    let measured=0;for(let i=1;i<g.allSlices.length;i++){const a=g.allSlices[i-1].toXY,b=g.allSlices[i].fromXY;if(!a||!b)continue;measured++;expect(Math.hypot(a.x-b.x,a.y-b.y)).toBeLessThanOrEqual(.005);}expect(measured).toBeGreaterThan(0);
    const edges=new Set();for(let i=1;i<g.coordinates.length;i++){const a=g.coordinates[i-1],b=g.coordinates[i];if(a.x===b.x&&a.y===b.y)continue;const key=[`${a.x}|${a.y}`,`${b.x}|${b.y}`].sort().join("~");expect(edges.has(key)).toBe(false);edges.add(key);}
    for(const p of sudavikForecastPoints(g.pointIds))expect(g.coordinates.some(v=>v.x===p.nativeX&&v.y===p.nativeY)).toBe(true);
    if(!g.idButurList.includes(907000037))expect(g.pointIds.some(id=>id.startsWith("throskuldar-"))).toBe(false);
    if(!g.idButurList.includes(907010037))expect(g.pointIds).not.toContain("road68-route-point");
   }
  }expect(count).toBe(32);
 },60000);
 it("keeps every recorded pre-existing Snæfellsnes composition unchanged",()=>{
  const baseline=JSON.parse(fs.readFileSync("docs/ai/tasks/ticket-493/snaefellsnes-network/evidence/matrix.json","utf8"));
  for(const row of baseline.rows){const g=resolveSnaefellsnesGeometry(row.from,row.to,row.option);expect(g.geometryId).toBe(row.geometryId);expect(g.lengthM).toBe(row.lengthM);expect(g.pointIds).toEqual(row.pointIds);}
 },60000);
 it("handles invalid/unsupported options and rejects client geometry mismatch without fetch",async()=>{
  const fetch=vi.fn();vi.stubGlobal("fetch",fetch);
  expect(resolveSudavikGeometry("sudavik","vik","direct").reason).toBe("unsupported_pair");
  expect(resolveSudavikGeometry("sudavik","isafjordur","wrong").reason).toBe("invalid_option");
  expect(resolveSudavikGeometry("sudavik","isafjordur","via-baulan").reason).toBe("option_outside_distance_limit");
  for(const query of [{from:"sudavik",to:"isafjordur",option:"wrong",geometryId:"bad"},{from:"sudavik",to:"isafjordur",option:"direct",geometryId:"bad"}]){const r=res();await dataHandler({method:"GET",query},r);expect(r.statusCode).toBe(400);}
  expect(fetch).not.toHaveBeenCalled();
 });
 it("marked cache-hit/both request orders retain correct lat/lon/elevation/series for ring and Snæfellsnes",async()=>{
  process.env.OPEN_METEO_API_KEY="test-key";
  const fetch=vi.fn(async input=>{
   const u=new URL(String(input));let body=[];
   if(!u.href.includes("faerdpunktar")&&!u.href.includes("faerd2017_1")){
    const lats=u.searchParams.get("latitude").split(",").map(Number),lons=u.searchParams.get("longitude").split(",").map(Number),hours=computeForecastWindow().expectedHours;
    body=lats.map((lat,i)=>({latitude:lat,longitude:lons[i],elevation:lat*10,utc_offset_seconds:0,hourly_units:{temperature_2m:"°C",wind_speed_10m:"m/s",wind_gusts_10m:"m/s",precipitation:"mm",weather_code:"wmo code"},hourly:{time:hours,temperature_2m:hours.map(()=>lat-60),wind_speed_10m:hours.map(()=>1),wind_gusts_10m:hours.map(()=>2),precipitation:hours.map(()=>0),weather_code:hours.map(()=>0)}}));
   }return {ok:true,text:async()=>JSON.stringify(body)};
  });vi.stubGlobal("fetch",fetch);
  for(const other of ["reykjavik-raudavatn","akranes","stykkisholmur"])for(const reverseFirst of [false,true]){
   __resetWinterRouteCacheForTests();const pairs=[["sudavik",other],[other,"sudavik"]];if(reverseFirst)pairs.reverse();
   for(const [from,to]of pairs){const o=resolveSudavikOptions(from,to),g=resolveSudavikGeometry(from,to,o.default);
    for(let repeat=0;repeat<2;repeat++){const before=fetch.mock.calls.length,r=res();await dataHandler({method:"GET",query:{from,to,option:o.default,geometryId:g.geometryId}},r);expect(r.statusCode).toBe(200);expect(r.body.sudavikVersion).toBe(g.sudavikVersion);expect(r.body.forecast.available).toBe(true);if(repeat===1)expect(fetch.mock.calls.length).toBe(before);
     expect(r.body.forecast.points.map(p=>p.id)).toEqual(g.pointIds);
     for(const p of r.body.forecast.points){expect(p.returnedLatitude).toBeCloseTo(p.requestedLat,5);expect(p.returnedLongitude).toBeCloseTo(p.requestedLon,5);expect(p.elevation).toBeCloseTo(p.requestedLat*10,3);expect(p.series.temperature_2m[0]).toBeCloseTo(p.requestedLat-60,5);}
    }
   }
  }
 },60000);
});
