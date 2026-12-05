// @vitest-environment node
import {describe,it,expect,vi,afterEach} from "vitest";
import fs from "node:fs";
import {SNAEFELLSNES_NETWORK_IDS} from "./snaefellsnesNetworkRoute.js";
import {resolveDrangsnesGeometry} from "./drangsnesNetworkRoute.js";
import {isHvammstangiPair,isValidHvammstangiOption,hvammstangiEndpoint,resolveHvammstangiOptions,resolveHvammstangiGeometry,hvammstangiForecastPoints} from "./hvammstangiNetworkRoute.js";
import {isHvammstangiPair as clientPair,identityKindFor} from "../../../src/pages/winterRoutePairClassification.js";
import {classifyWinterRouteGeometryResponse,winterRouteOptionLabelKey} from "../../../src/lib/winterRouteGeometryResponse.js";
import geometryHandler from "../../winter-route-geometry.js";
import dataHandler from "../../winter-route-data.js";
import {__resetWinterRouteCacheForTests} from "./cache.js";
import {computeForecastWindow} from "./forecastFetch.js";
function res(){return {statusCode:200,setHeader(){},status(n){this.statusCode=n;return this;},json(b){this.body=b;return this;},end(){}};}
afterEach(()=>{vi.unstubAllGlobals();__resetWinterRouteCacheForTests();});
describe("Hvammstangi general endpoint",()=>{
 it("retains the approved tier-1 endpoint through the distinct tier0 source and exact 72/711 chain",()=>{
  const d=JSON.parse(fs.readFileSync("server_data/winter-route-hvammstangi-region.json","utf8"));
  expect(d.lines.map(l=>l.sourceId).sort((a,b)=>a-b)).toEqual([3487,3585,3586]);
  const line=d.lines.find(l=>l.sourceId===3487),v=line.vertices[0],middle=d.lines.find(l=>l.sourceId===3585),exit=d.lines.find(l=>l.sourceId===3586);
  expect(line.objectid).toBe(4079);expect(line.tier).toBe(0);expect(line.vertices).toHaveLength(4);
  expect(line.vertices[0].x).toBe(middle.vertices.at(-1).x);expect(line.vertices[0].y).toBe(middle.vertices.at(-1).y);expect(middle.vertices[0].x).toBe(exit.vertices.at(-1).x);expect(middle.vertices[0].y).toBe(exit.vertices.at(-1).y);
  expect(hvammstangiEndpoint()).toEqual({placeId:"hvammstangi",x:v.x,y:v.y});
  const selected=JSON.parse(fs.readFileSync("server_data/winter-route-approach-selections.json","utf8")).selections.hvammstangi;
  const raw=JSON.parse(fs.readFileSync(selected.source.file,"utf8"));
  const approved=raw.features.find(f=>f.properties.IDFERILL===3487&&f.properties.OBJECTID===5929&&f.properties.NAKVAEMNIFERLIS===-1);
  expect(approved.geometry.coordinates).toHaveLength(8);expect(approved.geometry.coordinates[0].slice(0,2)).toEqual([selected.wgs84.longitude,selected.wgs84.latitude]);
  expect(d.source.approvedEndpointSource).toEqual(selected.source);
  const p=hvammstangiForecastPoints(["hvammstangi-route"])[0];expect(d.points).toHaveLength(1);expect(p.lat).toBe(selected.wgs84.latitude);expect(p.lon).toBe(selected.wgs84.longitude);expect(p.nativeX).toBe(v.x);expect(p.nativeY).toBe(v.y);expect(p.nativeZ).toBe(19.4407);
 });
 it("offers both Bíldudalur approaches and applies 100km to complete corridor combinations",()=>{
  for(const [from,to]of[["hvammstangi","bildudalur"],["bildudalur","hvammstangi"]]){
   const o=resolveHvammstangiOptions(from,to);expect(o.offered).toHaveLength(4);
   for(const corridor of ["via-baulan","via-hrutafjordur"]){
    const east=resolveHvammstangiGeometry(from,to,`airport63:${corridor}`),west=resolveHvammstangiGeometry(from,to,`halfdan:${corridor}`);
    expect(west.lengthM-east.lengthM).toBeCloseTo(43944.039,2);expect(east.geometryId).not.toBe(west.geometryId);
    expect(west.pointIds).toContain("halfdan-route");expect(west.pointIds).not.toContain("bildudalsvegur-route");expect(east.pointIds).toContain("bildudalsvegur-route");expect(east.pointIds).not.toContain("halfdan-route");
   }
  }
 });
 it("uses real corridor names instead of interpreting old N-cut ids as compass directions",()=>{
  for(const reverse of [false,true])for(const [other,id,hasPass]of[["reykjavik-raudavatn","via-holtavorduheidi",true],["egilsstadir","via-akureyri",false]]){
   const from=reverse?other:"hvammstangi",to=reverse?"hvammstangi":other,o=resolveHvammstangiOptions(from,to);
   expect(o.offered).toEqual([id]);expect(o.default).toBe(id);
   const g=resolveHvammstangiGeometry(from,to,id);expect(g.allSlices.some(s=>s.sourceId===3406||s.sourceId===3407)).toBe(hasPass);
   expect(g.allSlices.some(s=>s.sourceId===3487)).toBe(false);
   expect(winterRouteOptionLabelKey(id)).toBe(hasPass?"winterRouteOptionViaHoltavorduheidi":"winterRouteOptionViaAkureyri");
  }
 });
 it("frontend/backend match 44 new directions, not Vík, same-place or unknown",()=>{
  let count=0;for(const a of ["hvammstangi",...SNAEFELLSNES_NETWORK_IDS,"sudavik","bolungarvik","thingeyri","bildudalur","reykholar","drangsnes","vik","unknown"])for(const b of ["hvammstangi",...SNAEFELLSNES_NETWORK_IDS,"sudavik","bolungarvik","thingeyri","bildudalur","reykholar","drangsnes","vik","unknown"]){expect(clientPair(a,b)).toBe(isHvammstangiPair(a,b));if(clientPair(a,b)){count++;expect(identityKindFor(a,b)).toBe("hvammstangi");}}
  expect(count).toBe(44);expect(isValidHvammstangiOption("invalid")).toBe(false);
 });
 it("all44 reach the real geometry handler/frontend with correct points, seams and 100km policy",async()=>{
  let count=0;
  for(const other of [...SNAEFELLSNES_NETWORK_IDS,"sudavik","bolungarvik","thingeyri","bildudalur","reykholar","drangsnes"])for(const [from,to]of[["hvammstangi",other],[other,"hvammstangi"]]){
   count++;const o=resolveHvammstangiOptions(from,to);expect(o.offered.length,`${from}->${to}`).toBeGreaterThan(0);
   const r=res();await geometryHandler({method:"GET",query:{from,to}},r);expect(r.statusCode).toBe(200);expect(r.body.status).toBe("geometry_only");
   expect(classifyWinterRouteGeometryResponse({httpStatus:r.statusCode,payload:r.body,applied:{from,to}}).outcome).toBe("geometry_only");
   const missing={...r.body};delete missing.hvammstangiVersion;expect(classifyWinterRouteGeometryResponse({httpStatus:200,payload:missing,applied:{from,to}}).outcome).toBe("error");
   for(const option of o.offered){
    const requested=res();await geometryHandler({method:"GET",query:{from,to,option}},requested);
    expect(requested.statusCode).toBe(200);expect(requested.body.selectedOption).toBe(option);
    expect(classifyWinterRouteGeometryResponse({httpStatus:200,payload:requested.body,applied:{from,to,option}}).outcome).toBe("geometry_only");
    const g=resolveHvammstangiGeometry(from,to,option);expect(g.ok).toBe(true);expect(g.lengthM-o.candidates.get(o.default).lengthM).toBeLessThanOrEqual(100000);
    expect(from==="hvammstangi"?g.pointIds[0]:g.pointIds.at(-1)).toBe("hvammstangi-route");
    const boundary=g.allSlices.findIndex(s=>s.sourceId===3586),a=from==="hvammstangi"?g.allSlices[boundary].toXY:g.allSlices[boundary-1].toXY,b=from==="hvammstangi"?g.allSlices[boundary+1].fromXY:g.allSlices[boundary].fromXY;
    expect(a).toBeTruthy();expect(b).toBeTruthy();expect(Math.hypot(a.x-b.x,a.y-b.y)).toBeCloseTo(.00170134755,9);
    expect(g.allSlices.some(s=>s.sourceId===3487)).toBe(false);
    let measured=0;for(let i=1;i<g.allSlices.length;i++){const a=g.allSlices[i-1].toXY,b=g.allSlices[i].fromXY;if(!a||!b)continue;measured++;expect(Math.hypot(a.x-b.x,a.y-b.y)).toBeLessThanOrEqual(.005);}expect(measured).toBeGreaterThan(0);
    const edges=new Set();for(let i=1;i<g.coordinates.length;i++){const a=g.coordinates[i-1],b=g.coordinates[i];if(a.x===b.x&&a.y===b.y)continue;const key=[`${a.x}|${a.y}`,`${b.x}|${b.y}`].sort().join("~");expect(edges.has(key)).toBe(false);edges.add(key);}
    for(const p of hvammstangiForecastPoints(g.pointIds))expect(g.coordinates.some(v=>v.x===p.nativeX&&v.y===p.nativeY)).toBe(true);
    if(!g.idButurList.includes(907000037))expect(g.pointIds.some(id=>id.startsWith("throskuldar-"))).toBe(false);
    if(!g.idButurList.includes(907010037))expect(g.pointIds).not.toContain("road68-route-point");
   }
  }expect(count).toBe(44);
 },60000);
 it("keeps all 64 recorded Drangsnes compositions unchanged",()=>{
  const baseline=JSON.parse(fs.readFileSync("docs/ai/tasks/ticket-493/drangsnes-network/evidence/matrix.json","utf8"));
  for(const row of baseline.rows){const g=resolveDrangsnesGeometry(row.from,row.to,row.option);expect(g.geometryId).toBe(row.geometryId);expect(g.lengthM).toBe(row.lengthM);expect(g.pointIds).toEqual(row.pointIds);}
 },60000);
 it("handles invalid/unsupported options and rejects client geometry mismatch without fetch",async()=>{
  const fetch=vi.fn();vi.stubGlobal("fetch",fetch);
  expect(resolveHvammstangiGeometry("hvammstangi","vik","direct").reason).toBe("unsupported_pair");
  expect(resolveHvammstangiGeometry("hvammstangi","isafjordur","wrong").reason).toBe("invalid_option");
  expect(resolveHvammstangiGeometry("hvammstangi","isafjordur","via-akureyri").reason).toBe("option_outside_distance_limit");
  for(const query of [{from:"hvammstangi",to:"isafjordur",option:"via-akureyri",geometryId:"bad"},{from:"hvammstangi",to:"isafjordur",option:"wrong",geometryId:"bad"},{from:"hvammstangi",to:"isafjordur",option:"via-hrutafjordur",geometryId:"bad"}]){const r=res();await dataHandler({method:"GET",query},r);expect(r.statusCode).toBe(400);}
  const excluded=res();await geometryHandler({method:"GET",query:{from:"hvammstangi",to:"isafjordur",option:"via-akureyri"}},excluded);
  expect(excluded.body.status).toBe("unsupported");expect(excluded.body.selectedOption).toBeUndefined();
  expect(classifyWinterRouteGeometryResponse({httpStatus:200,payload:excluded.body,applied:{from:"hvammstangi",to:"isafjordur",option:"via-akureyri"}}).outcome).toBe("option_outside_distance_limit");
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
   __resetWinterRouteCacheForTests();const pairs=[["hvammstangi",other],[other,"hvammstangi"]];if(reverseFirst)pairs.reverse();
   for(const [from,to]of pairs){const o=resolveHvammstangiOptions(from,to);for(const option of o.offered){const g=resolveHvammstangiGeometry(from,to,option);
    for(let repeat=0;repeat<2;repeat++){const before=fetch.mock.calls.length,r=res();await dataHandler({method:"GET",query:{from,to,option,geometryId:g.geometryId}},r);expect(r.statusCode).toBe(200);expect(r.body.hvammstangiVersion).toBe(g.hvammstangiVersion);expect(r.body.forecast.available).toBe(true);if(repeat===1)expect(fetch.mock.calls.length).toBe(before);
     expect(r.body.forecast.points.map(p=>p.id)).toEqual(g.pointIds);
     for(const p of r.body.forecast.points){expect(p.returnedLatitude).toBeCloseTo(p.requestedLat,5);expect(p.returnedLongitude).toBeCloseTo(p.requestedLon,5);expect(p.elevation).toBeCloseTo(p.requestedLat*10,3);expect(p.series.temperature_2m[0]).toBeCloseTo(p.requestedLat-60,5);}
    }
   }}
  }
 },60000);
});
