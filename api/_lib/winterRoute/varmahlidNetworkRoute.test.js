// @vitest-environment node
import {describe,it,expect,vi,afterEach} from "vitest";
import fs from "node:fs";
import {SNAEFELLSNES_NETWORK_IDS} from "./snaefellsnesNetworkRoute.js";
import {resolveSaudarkrokurGeometry} from "./saudarkrokurNetworkRoute.js";
import {varmahlidEndpoint,varmahlidForecastPoint} from "./varmahlidEndpoint.js";
import {loadGeometryDataset} from "./geometryDataset.js";
import {isVarmahlidPair,isValidVarmahlidOption,resolveVarmahlidOptions,resolveVarmahlidGeometry,varmahlidForecastPoints} from "./varmahlidNetworkRoute.js";
import {isVarmahlidPair as clientPair,identityKindFor} from "../../../src/pages/winterRoutePairClassification.js";
import {classifyWinterRouteGeometryResponse,winterRouteOptionLabelKey} from "../../../src/lib/winterRouteGeometryResponse.js";
import geometryHandler from "../../winter-route-geometry.js";
import dataHandler from "../../winter-route-data.js";
import {__resetWinterRouteCacheForTests} from "./cache.js";
import {computeForecastWindow} from "./forecastFetch.js";
function res(){return {statusCode:200,setHeader(){},status(n){this.statusCode=n;return this;},json(b){this.body=b;return this;},end(){}};}
afterEach(()=>{vi.unstubAllGlobals();__resetWinterRouteCacheForTests();});
describe("Varmahlid general endpoint",()=>{
 it("retains selected raw ring endpoint and two honest precision representations",()=>{
 const selected=JSON.parse(fs.readFileSync('server_data/winter-route-approach-selections.json')).selections.varmahlid,ring=loadGeometryDataset();
 const raw=JSON.parse(fs.readFileSync('docs/ai/tasks/ticket-483/samples/wfs-vegnr1-all.json','latin1')).features.find(f=>f.properties.IDFERILL===2477&&f.properties.OBJECTID===1356&&f.properties.NAKVAEMNIFERLIS===2);
 const v=ring.lines.find(l=>l.sourceId===2477).vertices[1];expect(raw.geometry.coordinates.at(-1)).toEqual([v.x,v.y,v.z]);expect(varmahlidEndpoint()).toEqual({placeId:'varmahlid',x:v.x,y:v.y});
 const point=varmahlidForecastPoint(),local=varmahlidForecastPoint(true);expect(point.id).toBe(local.id);expect(point.lat).toBe(selected.wgs84.latitude);expect(point.lon).toBe(selected.wgs84.longitude);expect(local.lat).toBe(point.lat);expect(local.lon).toBe(point.lon);expect(point.nativeZ).toBe(20.3519);expect(local.nativeZ).toBeNull();expect(point.tier).toBe(2);expect(local.tier).toBe(0);expect(local.sourceId).toBe(2717);expect(Math.hypot(point.nativeX-local.nativeX,point.nativeY-local.nativeY)).toBeCloseTo(.0024372467518,10);
 expect(ring.datasetVersion).toBe(JSON.parse(fs.readFileSync('docs/ai/tasks/ticket-493/varmahlid-network/evidence/probe-output.json')).runtime.datasetVersion);
 });
 it("uses only the retained 24.373km Road75 leg to Sauðárkrókur, without a zero ring leg",()=>{
 for(const [from,to]of[['varmahlid','saudarkrokur'],['saudarkrokur','varmahlid']]){
 const o=resolveVarmahlidOptions(from,to);expect(o.offered).toEqual(['direct']);const g=resolveVarmahlidGeometry(from,to,'direct');expect(g.components).toHaveLength(1);expect(g.components[0].tier).toBe(0);expect(g.lengthM).toBeCloseTo(24373.0552037,5);expect(g.allSlices.map(s=>s.sourceId).sort()).toEqual([2715,2716,2717]);expect(g.pointIds).toEqual(from==='varmahlid'?['varmahlid-route','saudarkrokur-route']:['saudarkrokur-route','varmahlid-route']);
 const p=varmahlidForecastPoints(g.pointIds,true).find(p=>p.id==='varmahlid-route');expect(g.coordinates.some(v=>v.x===p.nativeX&&v.y===p.nativeY)).toBe(true);expect(p.nativeZ).toBeNull();
 }
 for(const other of ['blonduos','hvammstangi','skagastrond']){const o=resolveVarmahlidOptions('varmahlid',other);expect(o.offered).toEqual(['direct']);}
 });
 it("offers both Bíldudalur approaches and applies 100km to complete corridor combinations",()=>{
  for(const [from,to]of[["varmahlid","bildudalur"],["bildudalur","varmahlid"]]){
   const o=resolveVarmahlidOptions(from,to);expect(o.offered).toHaveLength(4);
   for(const corridor of ["via-baulan","via-hrutafjordur"]){
    const east=resolveVarmahlidGeometry(from,to,`airport63:${corridor}`),west=resolveVarmahlidGeometry(from,to,`halfdan:${corridor}`);
    expect(west.lengthM-east.lengthM).toBeCloseTo(43944.039,2);expect(east.geometryId).not.toBe(west.geometryId);
    expect(west.pointIds).toContain("halfdan-route");expect(west.pointIds).not.toContain("bildudalsvegur-route");expect(east.pointIds).toContain("bildudalsvegur-route");expect(east.pointIds).not.toContain("halfdan-route");
   }
  }
 });
 it("uses real corridor names instead of interpreting old N-cut ids as compass directions",()=>{
  for(const reverse of [false,true])for(const [other,id,hasPass]of[["reykjavik-raudavatn","via-holtavorduheidi",true],["egilsstadir","via-akureyri",false]]){
   const from=reverse?other:"varmahlid",to=reverse?"varmahlid":other,o=resolveVarmahlidOptions(from,to);
   expect(o.offered).toEqual([id]);expect(o.default).toBe(id);
   const g=resolveVarmahlidGeometry(from,to,id);expect(g.allSlices.some(s=>s.sourceId===3406||s.sourceId===3407)).toBe(hasPass);
   expect(g.allSlices.some(s=>[3394,2944,2932,3333].includes(s.sourceId))).toBe(false);
   expect(winterRouteOptionLabelKey(id)).toBe(hasPass?"winterRouteOptionViaHoltavorduheidi":"winterRouteOptionViaAkureyri");
  }
 });
 it("frontend/backend match 52 new directions, not Vík, same-place or unknown",()=>{
  let count=0;for(const a of ["varmahlid",...SNAEFELLSNES_NETWORK_IDS,"sudavik","bolungarvik","thingeyri","bildudalur","reykholar","drangsnes","saudarkrokur","skagastrond","blonduos","hvammstangi","vik","unknown"])for(const b of ["varmahlid",...SNAEFELLSNES_NETWORK_IDS,"sudavik","bolungarvik","thingeyri","bildudalur","reykholar","drangsnes","saudarkrokur","skagastrond","blonduos","hvammstangi","vik","unknown"]){expect(clientPair(a,b)).toBe(isVarmahlidPair(a,b));if(clientPair(a,b)){count++;expect(identityKindFor(a,b)).toBe("varmahlid");}}
  expect(count).toBe(52);expect(isValidVarmahlidOption("invalid")).toBe(false);
 });
 it("all52 reach the real geometry handler/frontend with correct points, seams and 100km policy",async()=>{
  let count=0;
  for(const other of [...SNAEFELLSNES_NETWORK_IDS,"sudavik","bolungarvik","thingeyri","bildudalur","reykholar","drangsnes","saudarkrokur","skagastrond","blonduos","hvammstangi"])for(const [from,to]of[["varmahlid",other],[other,"varmahlid"]]){
   count++;const o=resolveVarmahlidOptions(from,to);expect(o.offered.length,`${from}->${to}`).toBeGreaterThan(0);
   const r=res();await geometryHandler({method:"GET",query:{from,to}},r);expect(r.statusCode).toBe(200);expect(r.body.status).toBe("geometry_only");
   expect(classifyWinterRouteGeometryResponse({httpStatus:r.statusCode,payload:r.body,applied:{from,to}}).outcome).toBe("geometry_only");
   const missing={...r.body};delete missing.varmahlidVersion;expect(classifyWinterRouteGeometryResponse({httpStatus:200,payload:missing,applied:{from,to}}).outcome).toBe("error");
   for(const option of o.offered){
    const requested=res();await geometryHandler({method:"GET",query:{from,to,option}},requested);
    expect(requested.statusCode).toBe(200);expect(requested.body.selectedOption).toBe(option);
    expect(classifyWinterRouteGeometryResponse({httpStatus:200,payload:requested.body,applied:{from,to,option}}).outcome).toBe("geometry_only");
    const g=resolveVarmahlidGeometry(from,to,option);expect(g.ok).toBe(true);expect(g.lengthM-o.candidates.get(o.default).lengthM).toBeLessThanOrEqual(100000);
    expect(from==="varmahlid"?g.pointIds[0]:g.pointIds.at(-1)).toBe("varmahlid-route");
    expect(g.allSlices.some(s=>[3394,2944,2932,3333].includes(s.sourceId))).toBe(false);
    let measured=0;for(let i=1;i<g.allSlices.length;i++){const a=g.allSlices[i-1].toXY,b=g.allSlices[i].fromXY;if(!a||!b)continue;measured++;expect(Math.hypot(a.x-b.x,a.y-b.y)).toBeLessThanOrEqual(.005);}expect(measured).toBeGreaterThan(0);
    const edges=new Set();for(let i=1;i<g.coordinates.length;i++){const a=g.coordinates[i-1],b=g.coordinates[i];if(a.x===b.x&&a.y===b.y)continue;const key=[`${a.x}|${a.y}`,`${b.x}|${b.y}`].sort().join("~");expect(edges.has(key)).toBe(false);edges.add(key);}
    for(const p of varmahlidForecastPoints(g.pointIds,from==="saudarkrokur"||to==="saudarkrokur"))expect(g.coordinates.some(v=>v.x===p.nativeX&&v.y===p.nativeY)).toBe(true);
    if(!g.idButurList.includes(907000037))expect(g.pointIds.some(id=>id.startsWith("throskuldar-"))).toBe(false);
    if(!g.idButurList.includes(907010037))expect(g.pointIds).not.toContain("road68-route-point");
   }
  }expect(count).toBe(52);
 },60000);
 it("keeps all 84 recorded Sauðárkrókur compositions unchanged",()=>{
  const baseline=JSON.parse(fs.readFileSync("docs/ai/tasks/ticket-493/saudarkrokur-network/evidence/matrix.json","utf8"));
  for(const row of baseline.rows){const g=resolveSaudarkrokurGeometry(row.from,row.to,row.option);expect(g.geometryId).toBe(row.geometryId);expect(g.lengthM).toBe(row.lengthM);expect(g.pointIds).toEqual(row.pointIds);expect(g.pointIds).not.toContain("varmahlid-route");}
 },60000);
 it("handles invalid/unsupported options and rejects client geometry mismatch without fetch",async()=>{
  const fetch=vi.fn();vi.stubGlobal("fetch",fetch);
  expect(resolveVarmahlidGeometry("varmahlid","vik","direct").reason).toBe("unsupported_pair");
  expect(resolveVarmahlidGeometry("varmahlid","isafjordur","wrong").reason).toBe("invalid_option");
  expect(resolveVarmahlidGeometry("varmahlid","isafjordur","via-akureyri").reason).toBe("option_outside_distance_limit");
  for(const query of [{from:"varmahlid",to:"isafjordur",option:"via-akureyri",geometryId:"bad"},{from:"varmahlid",to:"isafjordur",option:"wrong",geometryId:"bad"},{from:"varmahlid",to:"isafjordur",option:"via-hrutafjordur",geometryId:"bad"}]){const r=res();await dataHandler({method:"GET",query},r);expect(r.statusCode).toBe(400);}
  const excluded=res();await geometryHandler({method:"GET",query:{from:"varmahlid",to:"isafjordur",option:"via-akureyri"}},excluded);
  expect(excluded.body.status).toBe("unsupported");expect(excluded.body.selectedOption).toBeUndefined();
  expect(classifyWinterRouteGeometryResponse({httpStatus:200,payload:excluded.body,applied:{from:"varmahlid",to:"isafjordur",option:"via-akureyri"}}).outcome).toBe("option_outside_distance_limit");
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
  for(const other of ["reykjavik-raudavatn","saudarkrokur","skagastrond","blonduos","hvammstangi","akranes","stykkisholmur","bildudalur"])for(const reverseFirst of [false,true]){
   __resetWinterRouteCacheForTests();const pairs=[["varmahlid",other],[other,"varmahlid"]];if(reverseFirst)pairs.reverse();
   for(const [from,to]of pairs){const o=resolveVarmahlidOptions(from,to);for(const option of o.offered){const g=resolveVarmahlidGeometry(from,to,option);
    for(let repeat=0;repeat<2;repeat++){const before=fetch.mock.calls.length,r=res();await dataHandler({method:"GET",query:{from,to,option,geometryId:g.geometryId}},r);expect(r.statusCode).toBe(200);expect(r.body.varmahlidVersion).toBe(g.varmahlidVersion);expect(r.body.forecast.available).toBe(true);if(repeat===1)expect(fetch.mock.calls.length).toBe(before);
     expect(r.body.forecast.points.map(p=>p.id)).toEqual(g.pointIds);
     for(const p of r.body.forecast.points){expect(p.returnedLatitude).toBeCloseTo(p.requestedLat,5);expect(p.returnedLongitude).toBeCloseTo(p.requestedLon,5);expect(p.elevation).toBeCloseTo(p.requestedLat*10,3);expect(p.series.temperature_2m[0]).toBeCloseTo(p.requestedLat-60,5);}
    }
   }}
  }
 },60000);
});
