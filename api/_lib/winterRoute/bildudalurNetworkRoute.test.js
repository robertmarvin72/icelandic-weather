// @vitest-environment node
import {describe,it,expect,vi,afterEach} from "vitest";
import fs from "node:fs";
import {SNAEFELLSNES_NETWORK_IDS} from "./snaefellsnesNetworkRoute.js";
import {resolveThingeyriGeometry} from "./thingeyriNetworkRoute.js";
import {isBildudalurPair,isValidBildudalurOption,bildudalurEndpoint,resolveBildudalurOptions,resolveBildudalurGeometry,bildudalurForecastPoints} from "./bildudalurNetworkRoute.js";
import {isBildudalurPair as clientPair,identityKindFor} from "../../../src/pages/winterRoutePairClassification.js";
import {classifyWinterRouteGeometryResponse} from "../../../src/lib/winterRouteGeometryResponse.js";
import geometryHandler from "../../winter-route-geometry.js";
import dataHandler from "../../winter-route-data.js";
import {__resetWinterRouteCacheForTests} from "./cache.js";
import {computeForecastWindow} from "./forecastFetch.js";
function res(){return {statusCode:200,setHeader(){},status(n){this.statusCode=n;return this;},json(b){this.body=b;return this;},end(){}};}
afterEach(()=>{vi.unstubAllGlobals();__resetWinterRouteCacheForTests();});
describe("Bíldudalur general endpoint",()=>{
 it("retains seven owner lines, the literal fork and three unknown-height on-vertex points",()=>{
  const d=JSON.parse(fs.readFileSync("server_data/winter-route-bildudalur-region.json","utf8"));
  expect(d.lines.map(l=>l.sourceId).sort((a,b)=>a-b)).toEqual([2088,2273,2318,2319,2997,3111,34243]);
  const v=d.lines.find(l=>l.sourceId===2273).vertices[0];
  expect(v).toEqual(d.lines.find(l=>l.sourceId===2088).vertices.at(-1));expect(v).toEqual(d.lines.find(l=>l.sourceId===3111).vertices[0]);
  expect(bildudalurEndpoint()).toEqual({placeId:"bildudalur",x:v.x,y:v.y});
  const selected=JSON.parse(fs.readFileSync("server_data/winter-route-approach-selections.json","utf8")).selections.bildudalur;
  expect(d.points[0].lat).toBe(selected.wgs84.latitude);expect(d.points[0].lon).toBe(selected.wgs84.longitude);
  expect(d.points).toHaveLength(3);
  for(const p of d.points){const vertex=d.lines.find(l=>l.sourceId===p.sourceId).vertices[p.vertexIndex];expect(p.nativeX).toBe(vertex.x);expect(p.nativeY).toBe(vertex.y);expect(p.nativeZ).toBeNull();}
  expect(d.points[1].sourceId).toBe(2088);expect(d.points[1].vertexIndex).toBe(45);expect(d.points[2].sourceId).toBe(2319);expect(d.points[2].vertexIndex).toBe(27);
 });
 it("filters against the global shortest whole route, including the 101km Tálkna boundary",()=>{
  for(const [a,b]of[["bildudalur","talknafjordur"],["talknafjordur","bildudalur"]]){
   const o=resolveBildudalurOptions(a,b);expect(o.offered).toEqual(["halfdan:direct"]);
   expect(o.candidates.get("airport63:direct").lengthM-o.candidates.get(o.default).lengthM).toBeCloseTo(101067.558,2);
  }
  expect(resolveBildudalurOptions("bildudalur","patreksfjordur").offered).toHaveLength(2);
  const o=resolveBildudalurOptions("bildudalur","reykjavik-raudavatn");
  expect(o.offered).toContain("halfdan:via-baulan");expect(o.offered).toContain("airport63:via-hrutafjordur");expect(o.offered).not.toContain("halfdan:via-hrutafjordur");
  const min=Math.min(...[...o.candidates.values()].map(g=>g.lengthM));expect(o.candidates.get(o.default).lengthM).toBe(min);
 });
 it("frontend/backend match 38 new directions, not Vík, same-place or unknown",()=>{
  let count=0;for(const a of ["bildudalur",...SNAEFELLSNES_NETWORK_IDS,"sudavik","bolungarvik","thingeyri","vik","unknown"])for(const b of ["bildudalur",...SNAEFELLSNES_NETWORK_IDS,"sudavik","bolungarvik","thingeyri","vik","unknown"]){expect(clientPair(a,b)).toBe(isBildudalurPair(a,b));if(clientPair(a,b)){count++;expect(identityKindFor(a,b)).toBe("bildudalur");}}
  expect(count).toBe(38);expect(isValidBildudalurOption("invalid")).toBe(false);
 });
 it("all38 reach the real geometry handler/frontend with correct points, seams and 100km policy",async()=>{
  let count=0;
  for(const other of [...SNAEFELLSNES_NETWORK_IDS,"sudavik","bolungarvik","thingeyri"])for(const [from,to]of[["bildudalur",other],[other,"bildudalur"]]){
   count++;const o=resolveBildudalurOptions(from,to);expect(o.offered.length,`${from}->${to}`).toBeGreaterThan(0);
   const r=res();await geometryHandler({method:"GET",query:{from,to}},r);expect(r.statusCode).toBe(200);expect(r.body.status).toBe("geometry_only");
   expect(classifyWinterRouteGeometryResponse({httpStatus:r.statusCode,payload:r.body,applied:{from,to}}).outcome).toBe("geometry_only");
   const missing={...r.body};delete missing.bildudalurVersion;expect(classifyWinterRouteGeometryResponse({httpStatus:200,payload:missing,applied:{from,to}}).outcome).toBe("error");
   for(const option of o.offered){
    const g=resolveBildudalurGeometry(from,to,option);expect(g.ok).toBe(true);expect(g.lengthM-o.candidates.get(o.default).lengthM).toBeLessThanOrEqual(100000);
    expect(from==="bildudalur"?g.pointIds[0]:g.pointIds.at(-1)).toBe("bildudalur-route");
    let measured=0;for(let i=1;i<g.allSlices.length;i++){const a=g.allSlices[i-1].toXY,b=g.allSlices[i].fromXY;if(!a||!b)continue;measured++;expect(Math.hypot(a.x-b.x,a.y-b.y)).toBeLessThanOrEqual(.005);}expect(measured).toBeGreaterThan(0);
    const edges=new Set();for(let i=1;i<g.coordinates.length;i++){const a=g.coordinates[i-1],b=g.coordinates[i];if(a.x===b.x&&a.y===b.y)continue;const key=[`${a.x}|${a.y}`,`${b.x}|${b.y}`].sort().join("~");expect(edges.has(key)).toBe(false);edges.add(key);}
    expect(g.pointIds.includes("halfdan-route")).toBe(option.startsWith("halfdan:"));
    expect(g.pointIds.includes("bildudalsvegur-route")).toBe(option.startsWith("airport63:"));
    for(const p of bildudalurForecastPoints(g.pointIds))expect(g.coordinates.some(v=>v.x===p.nativeX&&v.y===p.nativeY)).toBe(true);
    if(!g.idButurList.includes(907000037))expect(g.pointIds.some(id=>id.startsWith("throskuldar-"))).toBe(false);
    if(!g.idButurList.includes(907010037))expect(g.pointIds).not.toContain("road68-route-point");
   }
  }expect(count).toBe(38);
 },60000);
 it("keeps all 56 recorded Þingeyri compositions unchanged",()=>{
  const baseline=JSON.parse(fs.readFileSync("docs/ai/tasks/ticket-493/thingeyri-network/evidence/matrix.json","utf8"));
  for(const row of baseline.rows){const g=resolveThingeyriGeometry(row.from,row.to,row.option);expect(g.geometryId).toBe(row.geometryId);expect(g.lengthM).toBe(row.lengthM);expect(g.pointIds).toEqual(row.pointIds);}
 },60000);
 it("handles invalid/unsupported options and rejects client geometry mismatch without fetch",async()=>{
  const fetch=vi.fn();vi.stubGlobal("fetch",fetch);
  expect(resolveBildudalurGeometry("bildudalur","vik","halfdan:direct").reason).toBe("unsupported_pair");
  expect(resolveBildudalurGeometry("bildudalur","isafjordur","wrong").reason).toBe("invalid_option");
  expect(resolveBildudalurGeometry("bildudalur","talknafjordur","airport63:direct").reason).toBe("option_outside_distance_limit");
  for(const query of [{from:"bildudalur",to:"talknafjordur",option:"airport63:direct",geometryId:"bad"},{from:"bildudalur",to:"isafjordur",option:"wrong",geometryId:"bad"},{from:"bildudalur",to:"isafjordur",option:"airport63:direct",geometryId:"bad"}]){const r=res();await dataHandler({method:"GET",query},r);expect(r.statusCode).toBe(400);}
  const excluded=res();await geometryHandler({method:"GET",query:{from:"bildudalur",to:"talknafjordur",option:"airport63:direct"}},excluded);
  expect(excluded.body.status).toBe("unsupported");expect(excluded.body.selectedOption).toBeUndefined();
  expect(classifyWinterRouteGeometryResponse({httpStatus:200,payload:excluded.body,applied:{from:"bildudalur",to:"talknafjordur",option:"airport63:direct"}}).outcome).toBe("option_outside_distance_limit");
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
   __resetWinterRouteCacheForTests();const pairs=[["bildudalur",other],[other,"bildudalur"]];if(reverseFirst)pairs.reverse();
   for(const [from,to]of pairs){const o=resolveBildudalurOptions(from,to);for(const option of o.offered){const g=resolveBildudalurGeometry(from,to,option);
    for(let repeat=0;repeat<2;repeat++){const before=fetch.mock.calls.length,r=res();await dataHandler({method:"GET",query:{from,to,option,geometryId:g.geometryId}},r);expect(r.statusCode).toBe(200);expect(r.body.bildudalurVersion).toBe(g.bildudalurVersion);expect(r.body.forecast.available).toBe(true);if(repeat===1)expect(fetch.mock.calls.length).toBe(before);
     expect(r.body.forecast.points.map(p=>p.id)).toEqual(g.pointIds);
     for(const p of r.body.forecast.points){expect(p.returnedLatitude).toBeCloseTo(p.requestedLat,5);expect(p.returnedLongitude).toBeCloseTo(p.requestedLon,5);expect(p.elevation).toBeCloseTo(p.requestedLat*10,3);expect(p.series.temperature_2m[0]).toBeCloseTo(p.requestedLat-60,5);}
    }
   }}
  }
 },60000);
});
