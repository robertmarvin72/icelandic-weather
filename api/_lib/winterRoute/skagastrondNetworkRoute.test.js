// @vitest-environment node
import {describe,it,expect,vi,afterEach} from "vitest";
import fs from "node:fs";
import {SNAEFELLSNES_NETWORK_IDS} from "./snaefellsnesNetworkRoute.js";
import {resolveBlonduosGeometry} from "./blonduosNetworkRoute.js";
import {loadGeometryDataset} from "./geometryDataset.js";
import {isSkagastrondPair,isValidSkagastrondOption,skagastrondEndpoint,resolveSkagastrondOptions,resolveSkagastrondGeometry,skagastrondForecastPoints} from "./skagastrondNetworkRoute.js";
import {isSkagastrondPair as clientPair,identityKindFor} from "../../../src/pages/winterRoutePairClassification.js";
import {classifyWinterRouteGeometryResponse,winterRouteOptionLabelKey} from "../../../src/lib/winterRouteGeometryResponse.js";
import geometryHandler from "../../winter-route-geometry.js";
import dataHandler from "../../winter-route-data.js";
import {__resetWinterRouteCacheForTests} from "./cache.js";
import {computeForecastWindow} from "./forecastFetch.js";
function res(){return {statusCode:200,setHeader(){},status(n){this.statusCode=n;return this;},json(b){this.body=b;return this;},end(){}};}
afterEach(()=>{vi.unstubAllGlobals();__resetWinterRouteCacheForTests();});
describe("Skagastrond general endpoint",()=>{
 it("retains the selected tier-1 endpoint, three western tier0 lines and unknown source elevation",()=>{
  const d=JSON.parse(fs.readFileSync("server_data/winter-route-skagastrond-region.json","utf8"));
  expect(d.lines.map(l=>l.sourceId).sort((a,b)=>a-b)).toEqual([2421,2422,2455]);
  const line=d.lines.find(l=>l.sourceId===2455),v=line.vertices.at(-1),middle=d.lines.find(l=>l.sourceId===2422),exit=d.lines.find(l=>l.sourceId===2421);
  expect(line.objectid).toBe(4353);expect(line.vertices).toHaveLength(2);expect(line.tier).toBe(0);
  expect(line.vertices[0].x).toBe(middle.vertices.at(-1).x);expect(line.vertices[0].y).toBe(middle.vertices.at(-1).y);expect(middle.vertices[0].x).toBe(exit.vertices.at(-1).x);expect(middle.vertices[0].y).toBe(exit.vertices.at(-1).y);
  expect(skagastrondEndpoint()).toEqual({placeId:"skagastrond",x:v.x,y:v.y});
  const selected=JSON.parse(fs.readFileSync("server_data/winter-route-approach-selections.json","utf8")).selections.skagastrond,raw=JSON.parse(fs.readFileSync(selected.source.file,"utf8"));
  const approved=raw.features.find(f=>f.properties.IDFERILL===2455&&f.properties.OBJECTID===5451&&f.properties.NAKVAEMNIFERLIS===-1);expect(approved.geometry.coordinates).toHaveLength(4);expect(approved.geometry.coordinates.at(-1).slice(0,2)).toEqual([selected.wgs84.longitude,selected.wgs84.latitude]);expect(d.source.approvedEndpointSource).toEqual(selected.source);
  const p=skagastrondForecastPoints(["skagastrond-route"])[0];expect(d.points).toHaveLength(1);expect(p.lat).toBe(selected.wgs84.latitude);expect(p.lon).toBe(selected.wgs84.longitude);expect(p.nativeX).toBe(v.x);expect(p.nativeY).toBe(v.y);expect(p.nativeZ).toBeNull();
  expect(loadGeometryDataset().datasetVersion).toBe(JSON.parse(fs.readFileSync("docs/ai/tasks/ticket-493/blonduos-network/evidence/probe-output.json","utf8")).datasetVersion);
 });
 it("direct nearby pairs do not acquire Akureyri/Holtavörðuheiði labels or a misplaced Road72 leg",()=>{
  for(const [other,length]of[["blonduos",21951.67131],["hvammstangi",78796.54381]])for(const [from,to]of[["skagastrond",other],[other,"skagastrond"]]){
   const o=resolveSkagastrondOptions(from,to);expect(o.offered).toEqual(["direct"]);const g=resolveSkagastrondGeometry(from,to,o.default);
   expect(g.lengthM).toBeCloseTo(length,3);expect(g.allSlices.some(s=>[3406,3407,3487].includes(s.sourceId))).toBe(false);
   expect(g.allSlices.some(s=>s.sourceId===3586)).toBe(other==="hvammstangi");
   expect(g.components.map(c=>c.tier)).toEqual(other==="hvammstangi"?[0,2,0]:from==="skagastrond"?[0,2]:[2,0]);
   expect(g.pointIds).toContain("blonduos-route");expect(g.pointIds.includes("hvammstangi-route")).toBe(other==="hvammstangi");expect(winterRouteOptionLabelKey(o.default)).toBe("winterRouteOptionDirect");
   if(other==="hvammstangi"){
    const i=g.allSlices.findIndex(s=>s.sourceId===3586),a=from==="skagastrond"?g.allSlices[i-1].toXY:g.allSlices[i].toXY,b=from==="skagastrond"?g.allSlices[i].fromXY:g.allSlices[i+1].fromXY;expect(Math.hypot(a.x-b.x,a.y-b.y)).toBeCloseTo(.00170134755,9);
   }
  }
 });
 it("offers both Bíldudalur approaches and applies 100km to complete corridor combinations",()=>{
  for(const [from,to]of[["skagastrond","bildudalur"],["bildudalur","skagastrond"]]){
   const o=resolveSkagastrondOptions(from,to);expect(o.offered).toHaveLength(4);
   for(const corridor of ["via-baulan","via-hrutafjordur"]){
    const east=resolveSkagastrondGeometry(from,to,`airport63:${corridor}`),west=resolveSkagastrondGeometry(from,to,`halfdan:${corridor}`);
    expect(west.lengthM-east.lengthM).toBeCloseTo(43944.039,2);expect(east.geometryId).not.toBe(west.geometryId);
    expect(west.pointIds).toContain("halfdan-route");expect(west.pointIds).not.toContain("bildudalsvegur-route");expect(east.pointIds).toContain("bildudalsvegur-route");expect(east.pointIds).not.toContain("halfdan-route");
   }
  }
 });
 it("uses real corridor names instead of interpreting old N-cut ids as compass directions",()=>{
  for(const reverse of [false,true])for(const [other,id,hasPass]of[["reykjavik-raudavatn","via-holtavorduheidi",true],["egilsstadir","via-akureyri",false]]){
   const from=reverse?other:"skagastrond",to=reverse?"skagastrond":other,o=resolveSkagastrondOptions(from,to);
   expect(o.offered).toEqual([id]);expect(o.default).toBe(id);
   const g=resolveSkagastrondGeometry(from,to,id);expect(g.allSlices.some(s=>s.sourceId===3406||s.sourceId===3407)).toBe(hasPass);
   expect(g.allSlices.some(s=>[3394,2944,2932,3333].includes(s.sourceId))).toBe(false);
   expect(winterRouteOptionLabelKey(id)).toBe(hasPass?"winterRouteOptionViaHoltavorduheidi":"winterRouteOptionViaAkureyri");
  }
 });
 it("frontend/backend match 48 new directions, not Vík, same-place or unknown",()=>{
  let count=0;for(const a of ["skagastrond",...SNAEFELLSNES_NETWORK_IDS,"sudavik","bolungarvik","thingeyri","bildudalur","reykholar","drangsnes","blonduos","hvammstangi","vik","unknown"])for(const b of ["skagastrond",...SNAEFELLSNES_NETWORK_IDS,"sudavik","bolungarvik","thingeyri","bildudalur","reykholar","drangsnes","blonduos","hvammstangi","vik","unknown"]){expect(clientPair(a,b)).toBe(isSkagastrondPair(a,b));if(clientPair(a,b)){count++;expect(identityKindFor(a,b)).toBe("skagastrond");}}
  expect(count).toBe(48);expect(isValidSkagastrondOption("invalid")).toBe(false);
 });
 it("all48 reach the real geometry handler/frontend with correct points, seams and 100km policy",async()=>{
  let count=0;
  for(const other of [...SNAEFELLSNES_NETWORK_IDS,"sudavik","bolungarvik","thingeyri","bildudalur","reykholar","drangsnes","blonduos","hvammstangi"])for(const [from,to]of[["skagastrond",other],[other,"skagastrond"]]){
   count++;const o=resolveSkagastrondOptions(from,to);expect(o.offered.length,`${from}->${to}`).toBeGreaterThan(0);
   const r=res();await geometryHandler({method:"GET",query:{from,to}},r);expect(r.statusCode).toBe(200);expect(r.body.status).toBe("geometry_only");
   expect(classifyWinterRouteGeometryResponse({httpStatus:r.statusCode,payload:r.body,applied:{from,to}}).outcome).toBe("geometry_only");
   const missing={...r.body};delete missing.skagastrondVersion;expect(classifyWinterRouteGeometryResponse({httpStatus:200,payload:missing,applied:{from,to}}).outcome).toBe("error");
   for(const option of o.offered){
    const requested=res();await geometryHandler({method:"GET",query:{from,to,option}},requested);
    expect(requested.statusCode).toBe(200);expect(requested.body.selectedOption).toBe(option);
    expect(classifyWinterRouteGeometryResponse({httpStatus:200,payload:requested.body,applied:{from,to,option}}).outcome).toBe("geometry_only");
    const g=resolveSkagastrondGeometry(from,to,option);expect(g.ok).toBe(true);expect(g.lengthM-o.candidates.get(o.default).lengthM).toBeLessThanOrEqual(100000);
    expect(from==="skagastrond"?g.pointIds[0]:g.pointIds.at(-1)).toBe("skagastrond-route");
    const boundary=g.allSlices.findIndex(s=>s.sourceId===2421),a=from==="skagastrond"?g.allSlices[boundary].toXY:g.allSlices[boundary-1].toXY,b=from==="skagastrond"?g.allSlices[boundary+1].fromXY:g.allSlices[boundary].fromXY;
    expect(a).toBeTruthy();expect(b).toBeTruthy();expect(Math.hypot(a.x-b.x,a.y-b.y)).toBeCloseTo(.00206714385,9);
    expect(g.allSlices.some(s=>[3394,2944,2932,3333].includes(s.sourceId))).toBe(false);
    let measured=0;for(let i=1;i<g.allSlices.length;i++){const a=g.allSlices[i-1].toXY,b=g.allSlices[i].fromXY;if(!a||!b)continue;measured++;expect(Math.hypot(a.x-b.x,a.y-b.y)).toBeLessThanOrEqual(.005);}expect(measured).toBeGreaterThan(0);
    const edges=new Set();for(let i=1;i<g.coordinates.length;i++){const a=g.coordinates[i-1],b=g.coordinates[i];if(a.x===b.x&&a.y===b.y)continue;const key=[`${a.x}|${a.y}`,`${b.x}|${b.y}`].sort().join("~");expect(edges.has(key)).toBe(false);edges.add(key);}
    for(const p of skagastrondForecastPoints(g.pointIds))expect(g.coordinates.some(v=>v.x===p.nativeX&&v.y===p.nativeY)).toBe(true);
    if(!g.idButurList.includes(907000037))expect(g.pointIds.some(id=>id.startsWith("throskuldar-"))).toBe(false);
    if(!g.idButurList.includes(907010037))expect(g.pointIds).not.toContain("road68-route-point");
   }
  }expect(count).toBe(48);
 },60000);
 it("keeps all 80 recorded Blönduós compositions unchanged",()=>{
  const baseline=JSON.parse(fs.readFileSync("docs/ai/tasks/ticket-493/blonduos-network/evidence/matrix.json","utf8"));
  for(const row of baseline.rows){const g=resolveBlonduosGeometry(row.from,row.to,row.option);expect(g.geometryId).toBe(row.geometryId);expect(g.lengthM).toBe(row.lengthM);expect(g.pointIds).toEqual(row.pointIds);expect(g.pointIds).not.toContain("skagastrond-route");}
 },60000);
 it("handles invalid/unsupported options and rejects client geometry mismatch without fetch",async()=>{
  const fetch=vi.fn();vi.stubGlobal("fetch",fetch);
  expect(resolveSkagastrondGeometry("skagastrond","vik","direct").reason).toBe("unsupported_pair");
  expect(resolveSkagastrondGeometry("skagastrond","isafjordur","wrong").reason).toBe("invalid_option");
  expect(resolveSkagastrondGeometry("skagastrond","isafjordur","via-akureyri").reason).toBe("option_outside_distance_limit");
  for(const query of [{from:"skagastrond",to:"isafjordur",option:"via-akureyri",geometryId:"bad"},{from:"skagastrond",to:"isafjordur",option:"wrong",geometryId:"bad"},{from:"skagastrond",to:"isafjordur",option:"via-hrutafjordur",geometryId:"bad"}]){const r=res();await dataHandler({method:"GET",query},r);expect(r.statusCode).toBe(400);}
  const excluded=res();await geometryHandler({method:"GET",query:{from:"skagastrond",to:"isafjordur",option:"via-akureyri"}},excluded);
  expect(excluded.body.status).toBe("unsupported");expect(excluded.body.selectedOption).toBeUndefined();
  expect(classifyWinterRouteGeometryResponse({httpStatus:200,payload:excluded.body,applied:{from:"skagastrond",to:"isafjordur",option:"via-akureyri"}}).outcome).toBe("option_outside_distance_limit");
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
  for(const other of ["reykjavik-raudavatn","blonduos","hvammstangi","akranes","stykkisholmur","bildudalur"])for(const reverseFirst of [false,true]){
   __resetWinterRouteCacheForTests();const pairs=[["skagastrond",other],[other,"skagastrond"]];if(reverseFirst)pairs.reverse();
   for(const [from,to]of pairs){const o=resolveSkagastrondOptions(from,to);for(const option of o.offered){const g=resolveSkagastrondGeometry(from,to,option);
    for(let repeat=0;repeat<2;repeat++){const before=fetch.mock.calls.length,r=res();await dataHandler({method:"GET",query:{from,to,option,geometryId:g.geometryId}},r);expect(r.statusCode).toBe(200);expect(r.body.skagastrondVersion).toBe(g.skagastrondVersion);expect(r.body.forecast.available).toBe(true);if(repeat===1)expect(fetch.mock.calls.length).toBe(before);
     expect(r.body.forecast.points.map(p=>p.id)).toEqual(g.pointIds);
     for(const p of r.body.forecast.points){expect(p.returnedLatitude).toBeCloseTo(p.requestedLat,5);expect(p.returnedLongitude).toBeCloseTo(p.requestedLon,5);expect(p.elevation).toBeCloseTo(p.requestedLat*10,3);expect(p.series.temperature_2m[0]).toBeCloseTo(p.requestedLat-60,5);}
    }
   }}
  }
 },60000);
});
