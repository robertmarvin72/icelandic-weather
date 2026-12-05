// @vitest-environment node
import {describe,it,expect,vi,afterEach} from "vitest";
import fs from "node:fs";
import {SNAEFELLSNES_NETWORK_IDS} from "./snaefellsnesNetworkRoute.js";
import {resolveReykholarGeometry} from "./reykholarNetworkRoute.js";
import {isDrangsnesPair,isValidDrangsnesOption,drangsnesEndpoint,resolveDrangsnesOptions,resolveDrangsnesGeometry,drangsnesForecastPoints} from "./drangsnesNetworkRoute.js";
import {isDrangsnesPair as clientPair,identityKindFor} from "../../../src/pages/winterRoutePairClassification.js";
import {classifyWinterRouteGeometryResponse} from "../../../src/lib/winterRouteGeometryResponse.js";
import geometryHandler from "../../winter-route-geometry.js";
import dataHandler from "../../winter-route-data.js";
import {__resetWinterRouteCacheForTests} from "./cache.js";
import {computeForecastWindow} from "./forecastFetch.js";
function res(){return {statusCode:200,setHeader(){},status(n){this.statusCode=n;return this;},json(b){this.body=b;return this;},end(){}};}
afterEach(()=>{vi.unstubAllGlobals();__resetWinterRouteCacheForTests();});
describe("Drangsnes general endpoint",()=>{
 it("retains the approved tier-1 endpoint through the distinct tier0 source and exact 643/645 chain",()=>{
  const d=JSON.parse(fs.readFileSync("server_data/winter-route-drangsnes-region.json","utf8"));
  expect(d.lines.map(l=>l.sourceId).sort((a,b)=>a-b)).toEqual([3185,3245,3890]);
  const line=d.lines.find(l=>l.sourceId===3245),v=line.vertices.at(-1),middle=d.lines.find(l=>l.sourceId===3185),exit=d.lines.find(l=>l.sourceId===3890);
  expect(line.objectid).toBe(4098);expect(line.tier).toBe(0);expect(line.vertices).toHaveLength(7);
  expect(line.vertices[0].x).toBe(middle.vertices.at(-1).x);expect(line.vertices[0].y).toBe(middle.vertices.at(-1).y);expect(middle.vertices[0].x).toBe(exit.vertices.at(-1).x);expect(middle.vertices[0].y).toBe(exit.vertices.at(-1).y);
  expect(drangsnesEndpoint()).toEqual({placeId:"drangsnes",x:v.x,y:v.y});
  const selected=JSON.parse(fs.readFileSync("server_data/winter-route-approach-selections.json","utf8")).selections.drangsnes;
  const raw=JSON.parse(fs.readFileSync(selected.source.file,"utf8"));
  const approved=raw.features.find(f=>f.properties.IDFERILL===3245&&f.properties.OBJECTID===6185&&f.properties.NAKVAEMNIFERLIS===-1);
  expect(approved.geometry.coordinates).toHaveLength(19);expect(approved.geometry.coordinates.at(-1).slice(0,2)).toEqual([selected.wgs84.longitude,selected.wgs84.latitude]);
  expect(d.source.approvedEndpointSource).toEqual(selected.source);
  const p=drangsnesForecastPoints(["drangsnes-route"])[0];expect(d.points).toHaveLength(1);expect(p.lat).toBe(selected.wgs84.latitude);expect(p.lon).toBe(selected.wgs84.longitude);expect(p.nativeX).toBe(v.x);expect(p.nativeY).toBe(v.y);expect(p.nativeZ).toBe(36.1161);
 });
 it("keeps both distinct Bíldudalur approaches inside the whole-route 100km limit",()=>{
  for(const [from,to] of [["drangsnes","bildudalur"],["bildudalur","drangsnes"]]){
   const o=resolveDrangsnesOptions(from,to);expect(o.offered).toEqual(["airport63:direct","halfdan:direct"]);
   const east=resolveDrangsnesGeometry(from,to,"airport63:direct"),west=resolveDrangsnesGeometry(from,to,"halfdan:direct");
   expect(west.lengthM-east.lengthM).toBeCloseTo(43944.039,2);expect(east.geometryId).not.toBe(west.geometryId);
   expect(west.pointIds).toContain("halfdan-route");expect(west.pointIds).not.toContain("bildudalsvegur-route");
   expect(east.pointIds).toContain("bildudalsvegur-route");expect(east.pointIds).not.toContain("halfdan-route");
  }
 });
 it("frontend/backend match 42 new directions, not Vík, same-place or unknown",()=>{
  let count=0;for(const a of ["drangsnes",...SNAEFELLSNES_NETWORK_IDS,"sudavik","bolungarvik","thingeyri","bildudalur","reykholar","vik","unknown"])for(const b of ["drangsnes",...SNAEFELLSNES_NETWORK_IDS,"sudavik","bolungarvik","thingeyri","bildudalur","reykholar","vik","unknown"]){expect(clientPair(a,b)).toBe(isDrangsnesPair(a,b));if(clientPair(a,b)){count++;expect(identityKindFor(a,b)).toBe("drangsnes");}}
  expect(count).toBe(42);expect(isValidDrangsnesOption("invalid")).toBe(false);
 });
 it("all42 reach the real geometry handler/frontend with correct points, seams and 100km policy",async()=>{
  let count=0;
  for(const other of [...SNAEFELLSNES_NETWORK_IDS,"sudavik","bolungarvik","thingeyri","bildudalur","reykholar"])for(const [from,to]of[["drangsnes",other],[other,"drangsnes"]]){
   count++;const o=resolveDrangsnesOptions(from,to);expect(o.offered.length,`${from}->${to}`).toBeGreaterThan(0);
   const r=res();await geometryHandler({method:"GET",query:{from,to}},r);expect(r.statusCode).toBe(200);expect(r.body.status).toBe("geometry_only");
   expect(classifyWinterRouteGeometryResponse({httpStatus:r.statusCode,payload:r.body,applied:{from,to}}).outcome).toBe("geometry_only");
   const missing={...r.body};delete missing.drangsnesVersion;expect(classifyWinterRouteGeometryResponse({httpStatus:200,payload:missing,applied:{from,to}}).outcome).toBe("error");
   for(const option of o.offered){
    const requested=res();await geometryHandler({method:"GET",query:{from,to,option}},requested);
    expect(requested.statusCode).toBe(200);expect(requested.body.selectedOption).toBe(option);
    expect(classifyWinterRouteGeometryResponse({httpStatus:200,payload:requested.body,applied:{from,to,option}}).outcome).toBe("geometry_only");
    const g=resolveDrangsnesGeometry(from,to,option);expect(g.ok).toBe(true);expect(g.lengthM-o.candidates.get(o.default).lengthM).toBeLessThanOrEqual(100000);
    expect(from==="drangsnes"?g.pointIds[0]:g.pointIds.at(-1)).toBe("drangsnes-route");
    let measured=0;for(let i=1;i<g.allSlices.length;i++){const a=g.allSlices[i-1].toXY,b=g.allSlices[i].fromXY;if(!a||!b)continue;measured++;expect(Math.hypot(a.x-b.x,a.y-b.y)).toBeLessThanOrEqual(.005);}expect(measured).toBeGreaterThan(0);
    const edges=new Set();for(let i=1;i<g.coordinates.length;i++){const a=g.coordinates[i-1],b=g.coordinates[i];if(a.x===b.x&&a.y===b.y)continue;const key=[`${a.x}|${a.y}`,`${b.x}|${b.y}`].sort().join("~");expect(edges.has(key)).toBe(false);edges.add(key);}
    for(const p of drangsnesForecastPoints(g.pointIds))expect(g.coordinates.some(v=>v.x===p.nativeX&&v.y===p.nativeY)).toBe(true);
    if(!g.idButurList.includes(907000037))expect(g.pointIds.some(id=>id.startsWith("throskuldar-"))).toBe(false);
    if(!g.idButurList.includes(907010037))expect(g.pointIds).not.toContain("road68-route-point");
   }
  }expect(count).toBe(42);
 },60000);
 it("keeps all 62 recorded Reykhólar compositions unchanged",()=>{
  const baseline=JSON.parse(fs.readFileSync("docs/ai/tasks/ticket-493/reykholar-network/evidence/matrix.json","utf8"));
  for(const row of baseline.rows){const g=resolveReykholarGeometry(row.from,row.to,row.option);expect(g.geometryId).toBe(row.geometryId);expect(g.lengthM).toBe(row.lengthM);expect(g.pointIds).toEqual(row.pointIds);}
 },60000);
 it("handles invalid/unsupported options and rejects client geometry mismatch without fetch",async()=>{
  const fetch=vi.fn();vi.stubGlobal("fetch",fetch);
  expect(resolveDrangsnesGeometry("drangsnes","vik","direct").reason).toBe("unsupported_pair");
  expect(resolveDrangsnesGeometry("drangsnes","isafjordur","wrong").reason).toBe("invalid_option");
  expect(resolveDrangsnesGeometry("drangsnes","isafjordur","via-baulan").reason).toBe("option_outside_distance_limit");
  for(const query of [{from:"drangsnes",to:"isafjordur",option:"via-baulan",geometryId:"bad"},{from:"drangsnes",to:"isafjordur",option:"wrong",geometryId:"bad"},{from:"drangsnes",to:"isafjordur",option:"direct",geometryId:"bad"}]){const r=res();await dataHandler({method:"GET",query},r);expect(r.statusCode).toBe(400);}
  const excluded=res();await geometryHandler({method:"GET",query:{from:"drangsnes",to:"isafjordur",option:"via-baulan"}},excluded);
  expect(excluded.body.status).toBe("unsupported");expect(excluded.body.selectedOption).toBeUndefined();
  expect(classifyWinterRouteGeometryResponse({httpStatus:200,payload:excluded.body,applied:{from:"drangsnes",to:"isafjordur",option:"via-baulan"}}).outcome).toBe("option_outside_distance_limit");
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
  for(const other of ["reykjavik-raudavatn","akranes","stykkisholmur","bildudalur"])for(const reverseFirst of [false,true]){
   __resetWinterRouteCacheForTests();const pairs=[["drangsnes",other],[other,"drangsnes"]];if(reverseFirst)pairs.reverse();
   for(const [from,to]of pairs){const o=resolveDrangsnesOptions(from,to);for(const option of o.offered){const g=resolveDrangsnesGeometry(from,to,option);
    for(let repeat=0;repeat<2;repeat++){const before=fetch.mock.calls.length,r=res();await dataHandler({method:"GET",query:{from,to,option,geometryId:g.geometryId}},r);expect(r.statusCode).toBe(200);expect(r.body.drangsnesVersion).toBe(g.drangsnesVersion);expect(r.body.forecast.available).toBe(true);if(repeat===1)expect(fetch.mock.calls.length).toBe(before);
     expect(r.body.forecast.points.map(p=>p.id)).toEqual(g.pointIds);
     for(const p of r.body.forecast.points){expect(p.returnedLatitude).toBeCloseTo(p.requestedLat,5);expect(p.returnedLongitude).toBeCloseTo(p.requestedLon,5);expect(p.elevation).toBeCloseTo(p.requestedLat*10,3);expect(p.series.temperature_2m[0]).toBeCloseTo(p.requestedLat-60,5);}
    }
   }}
  }
 },60000);
});
