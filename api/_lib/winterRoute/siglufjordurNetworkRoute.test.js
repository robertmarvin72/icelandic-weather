// @vitest-environment node
import {describe,it,expect,vi,afterEach} from "vitest";
import fs from "node:fs";
import {SNAEFELLSNES_NETWORK_IDS} from "./snaefellsnesNetworkRoute.js";
import {resolveVarmahlidGeometry} from "./varmahlidNetworkRoute.js";
import {siglufjordurEndpoint} from "./siglufjordurNetworkRoute.js";
import {loadSiglufjordurRegionDataset} from "./siglufjordurRegionDataset.js";
import {winterRouteTranslations as translations} from "../../../src/i18n/translations.winterRoute.js";
import {loadGeometryDataset} from "./geometryDataset.js";
import {isSiglufjordurPair,isValidSiglufjordurOption,resolveSiglufjordurOptions,resolveSiglufjordurGeometry,siglufjordurForecastPoints} from "./siglufjordurNetworkRoute.js";
import {isSiglufjordurPair as clientPair,identityKindFor} from "../../../src/pages/winterRoutePairClassification.js";
import {classifyWinterRouteGeometryResponse,winterRouteOptionLabelKey} from "../../../src/lib/winterRouteGeometryResponse.js";
import geometryHandler from "../../winter-route-geometry.js";
import dataHandler from "../../winter-route-data.js";
import {__resetWinterRouteCacheForTests} from "./cache.js";
import {computeForecastWindow} from "./forecastFetch.js";
function res(){return {statusCode:200,setHeader(){},status(n){this.statusCode=n;return this;},json(b){this.body=b;return this;},end(){}};}
afterEach(()=>{vi.unstubAllGlobals();__resetWinterRouteCacheForTests();});
describe("Siglufjordur general endpoint",()=>{
 it("retains both owner approaches, the selected endpoint and real interior Ólafsfjörður junction",()=>{
 const d=loadSiglufjordurRegionDataset(),selected=JSON.parse(fs.readFileSync('server_data/winter-route-approach-selections.json')).selections.siglufjordur;
 expect(d.lines).toHaveLength(30);expect(d.lines.every(l=>l.tier===0&&l.objectid&&l.idbutur&&l.evidenceRef)).toBe(true);
 const owner=JSON.parse(fs.readFileSync(d.source.file)),raw=owner.features.find(f=>f.properties.IDFERILL===3564);expect(raw.properties.OBJECTID).toBe(4113);expect(raw.geometry.coordinates[0].slice(0,2)).toEqual([selected.wgs84.longitude,selected.wgs84.latitude]);
 const point=siglufjordurForecastPoints(['siglufjordur-route'])[0],v=d.lines.find(l=>l.sourceId===3564).vertices[0];expect(siglufjordurEndpoint()).toEqual({placeId:'siglufjordur',x:v.x,y:v.y});expect(point.nativeZ).toBe(20.6434);expect(point.lat).toBe(selected.wgs84.latitude);expect(point.lon).toBe(selected.wgs84.longitude);
 const end=d.lines.find(l=>l.sourceId===2978).vertices.at(-1),middle=d.lines.find(l=>l.sourceId===3565).vertices[3];expect(end.x).toBe(middle.x);expect(end.y).toBe(middle.y);
 expect(loadGeometryDataset().datasetVersion).toBe(JSON.parse(fs.readFileSync('docs/ai/tasks/ticket-493/varmahlid-network/evidence/probe-output.json')).runtime.datasetVersion);
 });
 it("compares BOTH approaches against the same 100km minimum in both directions",()=>{
 for(const reverse of [false,true])for(const [other,offered] of [['reykjavik-raudavatn',['west76:via-holtavorduheidi','east82:via-holtavorduheidi']],['egilsstadir',['east82:via-akureyri']],['saudarkrokur',['west76:direct','east82:direct']],['varmahlid',['west76:direct','east82:direct']]]){
 const from=reverse?other:'siglufjordur',to=reverse?'siglufjordur':other,o=resolveSiglufjordurOptions(from,to);expect(o.offered).toEqual(offered);
 if(other==='reykjavik-raudavatn')expect(o.candidates.get(offered[1]).lengthM-o.candidates.get(offered[0]).lengthM).toBeCloseTo(46073.2667243,4);
 if(other==='egilsstadir')expect(o.candidates.get('west76:via-akureyri').lengthM-o.candidates.get(o.default).lengthM).toBeCloseTo(110641.6024557,4);
 if(other==='saudarkrokur'){const g=resolveSiglufjordurGeometry(from,to,'west76:direct');expect(g.lengthM).toBeCloseTo(92775.5107785,4);expect(g.components).toHaveLength(1);expect(g.components[0].tier).toBe(0);expect(g.allSlices.some(s=>[2656,2715,2716,2717].includes(s.sourceId))).toBe(false);expect(g.allSlices.some(s=>s.sourceId===3067)).toBe(true);expect(g.allSlices.some(s=>s.sourceId===3038)).toBe(true);}
 }
 });
 it.each([["siglufjordur","bildudalur"],["bildudalur","siglufjordur"]])("%s → %s combines Bíldudalur approaches and excludes the eighth option only by the global minimum",(from,to)=>{
 const o=resolveSiglufjordurOptions(from,to);expect(o.offered).toHaveLength(7);const excluded='east82:halfdan:via-baulan';expect(o.candidates.has(excluded)).toBe(true);expect(o.offered).not.toContain(excluded);expect(o.candidates.get(excluded).lengthM-o.candidates.get(o.default).lengthM).toBeGreaterThan(100000);
 for(const option of o.offered){const g=resolveSiglufjordurGeometry(from,to,option);expect(g.pointIds.includes('halfdan-route')).toBe(option.includes(':halfdan:'));expect(g.pointIds.includes('bildudalsvegur-route')).toBe(option.includes(':airport63:'));}
},30000);
 it("frontend/backend match 54 new directions, not Vík, same-place or unknown",()=>{
  let count=0;for(const a of ["siglufjordur",...SNAEFELLSNES_NETWORK_IDS,"sudavik","bolungarvik","thingeyri","bildudalur","reykholar","drangsnes","varmahlid","saudarkrokur","skagastrond","blonduos","hvammstangi","vik","unknown"])for(const b of ["siglufjordur",...SNAEFELLSNES_NETWORK_IDS,"sudavik","bolungarvik","thingeyri","bildudalur","reykholar","drangsnes","varmahlid","saudarkrokur","skagastrond","blonduos","hvammstangi","vik","unknown"]){expect(clientPair(a,b)).toBe(isSiglufjordurPair(a,b));if(clientPair(a,b)){count++;expect(identityKindFor(a,b)).toBe("siglufjordur");}}
  expect(count).toBe(54);expect(isValidSiglufjordurOption("invalid")).toBe(false);
 });
 // Each direction has its own timeout: elapsed work for the other 53 routes
 // must not consume this route's budget on a slower coverage runner.
 it.each([...SNAEFELLSNES_NETWORK_IDS,"sudavik","bolungarvik","thingeyri","bildudalur","reykholar","drangsnes","varmahlid","saudarkrokur","skagastrond","blonduos","hvammstangi"].flatMap(other=>[["siglufjordur",other],[other,"siglufjordur"]]))("%s → %s reaches the real geometry handler/frontend with correct points, seams and 100km policy",async(from,to)=>{
   const o=resolveSiglufjordurOptions(from,to);expect(o.offered.length,`${from}->${to}`).toBeGreaterThan(0);
   const r=res();await geometryHandler({method:"GET",query:{from,to}},r);expect(r.statusCode).toBe(200);expect(r.body.status).toBe("geometry_only");
   expect(classifyWinterRouteGeometryResponse({httpStatus:r.statusCode,payload:r.body,applied:{from,to}}).outcome).toBe("geometry_only");
   const missing={...r.body};delete missing.siglufjordurVersion;expect(classifyWinterRouteGeometryResponse({httpStatus:200,payload:missing,applied:{from,to}}).outcome).toBe("error");
   for(const option of o.offered){
    const requested=res();await geometryHandler({method:"GET",query:{from,to,option}},requested);
    expect(requested.statusCode).toBe(200);expect(requested.body.selectedOption).toBe(option);
    expect(classifyWinterRouteGeometryResponse({httpStatus:200,payload:requested.body,applied:{from,to,option}}).outcome).toBe("geometry_only");
    const labelKey=winterRouteOptionLabelKey(option);expect(labelKey).not.toBe("winterRouteOptionGeneric");expect(translations.is[labelKey]).toBeTruthy();expect(translations.en[labelKey]).toBeTruthy();
    const g=resolveSiglufjordurGeometry(from,to,option);expect(g.ok).toBe(true);expect(g.lengthM-o.candidates.get(o.default).lengthM).toBeLessThanOrEqual(100000);
    expect(from==="siglufjordur"?g.pointIds[0]:g.pointIds.at(-1)).toBe("siglufjordur-route");
    expect(g.allSlices.some(s=>[3394,2944,2932,3333].includes(s.sourceId))).toBe(false);
    let measured=0;for(let i=1;i<g.allSlices.length;i++){const a=g.allSlices[i-1].toXY,b=g.allSlices[i].fromXY;if(!a||!b)continue;measured++;expect(Math.hypot(a.x-b.x,a.y-b.y)).toBeLessThanOrEqual(.005);}expect(measured).toBeGreaterThan(0);
    const edges=new Set();for(let i=1;i<g.coordinates.length;i++){const a=g.coordinates[i-1],b=g.coordinates[i];if(a.x===b.x&&a.y===b.y)continue;const key=[`${a.x}|${a.y}`,`${b.x}|${b.y}`].sort().join("~");expect(edges.has(key)).toBe(false);edges.add(key);}
    for(const p of siglufjordurForecastPoints(g.pointIds))expect(g.coordinates.some(v=>v.x===p.nativeX&&v.y===p.nativeY)).toBe(true);
    if(!g.idButurList.includes(907000037))expect(g.pointIds.some(id=>id.startsWith("throskuldar-"))).toBe(false);
    if(!g.idButurList.includes(907010037))expect(g.pointIds).not.toContain("road68-route-point");
   }

 },120000);
 it("keeps all 86 recorded Varmahlíð compositions unchanged",()=>{
  const baseline=JSON.parse(fs.readFileSync("docs/ai/tasks/ticket-493/varmahlid-network/evidence/matrix.json","utf8"));
  for(const row of baseline.rows){const g=resolveVarmahlidGeometry(row.from,row.to,row.option);expect(g.geometryId).toBe(row.geometryId);expect(g.lengthM).toBe(row.lengthM);expect(g.pointIds).toEqual(row.pointIds);expect(g.pointIds).not.toContain("siglufjordur-route");}
 },120000);
 it("handles invalid/unsupported options and rejects client geometry mismatch without fetch",async()=>{
  const fetch=vi.fn();vi.stubGlobal("fetch",fetch);
  expect(resolveSiglufjordurGeometry("siglufjordur","vik","west76:direct").reason).toBe("unsupported_pair");
  expect(resolveSiglufjordurGeometry("siglufjordur","isafjordur","wrong").reason).toBe("invalid_option");
  expect(resolveSiglufjordurGeometry("siglufjordur","isafjordur","west76:via-akureyri").reason).toBe("option_outside_distance_limit");
  for(const query of [{from:"siglufjordur",to:"isafjordur",option:"west76:via-akureyri",geometryId:"bad"},{from:"siglufjordur",to:"isafjordur",option:"wrong",geometryId:"bad"},{from:"siglufjordur",to:"isafjordur",option:"west76:via-hrutafjordur",geometryId:"bad"}]){const r=res();await dataHandler({method:"GET",query},r);expect(r.statusCode).toBe(400);}
  const excluded=res();await geometryHandler({method:"GET",query:{from:"siglufjordur",to:"isafjordur",option:"west76:via-akureyri"}},excluded);
  expect(excluded.body.status).toBe("unsupported");expect(excluded.body.selectedOption).toBeUndefined();
  expect(classifyWinterRouteGeometryResponse({httpStatus:200,payload:excluded.body,applied:{from:"siglufjordur",to:"isafjordur",option:"west76:via-akureyri"}}).outcome).toBe("option_outside_distance_limit");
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
  for(const other of ["reykjavik-raudavatn","varmahlid","saudarkrokur","skagastrond","blonduos","hvammstangi","akranes","stykkisholmur","bildudalur"])for(const reverseFirst of [false,true]){
   __resetWinterRouteCacheForTests();const pairs=[["siglufjordur",other],[other,"siglufjordur"]];if(reverseFirst)pairs.reverse();
   for(const [from,to]of pairs){const o=resolveSiglufjordurOptions(from,to);for(const option of o.offered){const g=resolveSiglufjordurGeometry(from,to,option);
    for(let repeat=0;repeat<2;repeat++){const before=fetch.mock.calls.length,r=res();await dataHandler({method:"GET",query:{from,to,option,geometryId:g.geometryId}},r);expect(r.statusCode).toBe(200);expect(r.body.siglufjordurVersion).toBe(g.siglufjordurVersion);expect(r.body.forecast.available).toBe(true);if(repeat===1)expect(fetch.mock.calls.length).toBe(before);
     expect(r.body.forecast.points.map(p=>p.id)).toEqual(g.pointIds);
     for(const p of r.body.forecast.points){expect(p.returnedLatitude).toBeCloseTo(p.requestedLat,5);expect(p.returnedLongitude).toBeCloseTo(p.requestedLon,5);expect(p.elevation).toBeCloseTo(p.requestedLat*10,3);expect(p.series.temperature_2m[0]).toBeCloseTo(p.requestedLat-60,5);}
    }
   }}
  }
 },120000);
});
