// @vitest-environment node
import {describe,it,expect,vi,afterEach} from "vitest";
import fs from "node:fs";
import {SNAEFELLSNES_NETWORK_IDS} from "./snaefellsnesNetworkRoute.js";
import {resolveSiglufjordurGeometry} from "./siglufjordurNetworkRoute.js";
import {olafsfjordurEndpoint} from "./olafsfjordurNetworkRoute.js";
import {loadOlafsfjordurRegionDataset} from "./olafsfjordurRegionDataset.js";
import {winterRouteTranslations as translations} from "../../../src/i18n/translations.winterRoute.js";
import {loadGeometryDataset} from "./geometryDataset.js";
import {isOlafsfjordurPair,isValidOlafsfjordurOption,resolveOlafsfjordurOptions,resolveOlafsfjordurGeometry,olafsfjordurForecastPoints} from "./olafsfjordurNetworkRoute.js";
import {isOlafsfjordurPair as clientPair,identityKindFor} from "../../../src/pages/winterRoutePairClassification.js";
import {classifyWinterRouteGeometryResponse,winterRouteOptionLabelKey} from "../../../src/lib/winterRouteGeometryResponse.js";
import geometryHandler from "../../winter-route-geometry.js";
import dataHandler from "../../winter-route-data.js";
import {__resetWinterRouteCacheForTests} from "./cache.js";
import {computeForecastWindow} from "./forecastFetch.js";
function res(){return {statusCode:200,setHeader(){},status(n){this.statusCode=n;return this;},json(b){this.body=b;return this;},end(){}};}
afterEach(()=>{vi.unstubAllGlobals();__resetWinterRouteCacheForTests();});
describe("Olafsfjordur general endpoint",()=>{
 it("adds exactly one retained leg and approved endpoint without copying the old dataset",()=>{
 const file=JSON.parse(fs.readFileSync('server_data/winter-route-olafsfjordur-region.json')),d=loadOlafsfjordurRegionDataset(),selected=JSON.parse(fs.readFileSync('server_data/winter-route-approach-selections.json')).selections.olafsfjordur;
 expect(file.lines).toHaveLength(1);expect(d.lines).toHaveLength(31);expect(file.lines[0].sourceId).toBe(15361);expect(file.lines[0].objectid).toBe(3277);expect(file.lines[0].tier).toBe(0);expect(file.lines[0].idbutur).toBe(909320037);
 const owner=JSON.parse(fs.readFileSync(file.source.file)),source=owner.features.find(f=>f.properties.IDFERILL===15361);expect(source.geometry.coordinates.at(-1).slice(0,2)).toEqual([selected.wgs84.longitude,selected.wgs84.latitude]);
 const line=file.lines[0],join=d.lines.find(l=>l.sourceId===3565).vertices[4];expect(line.vertices[0].x).toBe(join.x);expect(line.vertices[0].y).toBe(join.y);const v=line.vertices[1],p=olafsfjordurForecastPoints(['olafsfjordur-route'])[0];expect(olafsfjordurEndpoint()).toEqual({placeId:'olafsfjordur',x:v.x,y:v.y});expect(p.nativeZ).toBe(3.097);expect(p.lat).toBe(selected.wgs84.latitude);expect(p.lon).toBe(selected.wgs84.longitude);
 expect(loadGeometryDataset().datasetVersion).toBe(JSON.parse(fs.readFileSync('docs/ai/tasks/ticket-493/varmahlid-network/evidence/probe-output.json')).runtime.datasetVersion);
 });
 it("direct Siglufjörður is 17.809km through the real Héðinsfjörður slices, not Dalvík or the Ring",()=>{
 for(const [from,to]of[['olafsfjordur','siglufjordur'],['siglufjordur','olafsfjordur']]){const o=resolveOlafsfjordurOptions(from,to);expect(o.offered).toEqual(['hedinsfjordur']);const g=resolveOlafsfjordurGeometry(from,to,'hedinsfjordur');expect(g.lengthM).toBeCloseTo(17809.3558165,5);expect(g.components).toHaveLength(1);expect(g.components[0].tier).toBe(0);expect(g.pointIds).toEqual(from==='olafsfjordur'?['olafsfjordur-route','siglufjordur-route']:['siglufjordur-route','olafsfjordur-route']);const slice=g.allSlices.find(s=>s.sourceId===3565);expect([slice.fromIndex,slice.toIndex]).toEqual(from==='olafsfjordur'?[4,3]:[3,4]);expect(g.allSlices.some(s=>[3017,3503,2656,3362,3896].includes(s.sourceId))).toBe(false);expect(translations.is[winterRouteOptionLabelKey('hedinsfjordur')]).toBe('Um Héðinsfjarðargöng');}
 });
 it("compares both approaches against one minimum and preserves the direct Road75 Sauðárkrókur route",()=>{
 for(const reverse of [false,true])for(const [other,offered]of[['reykjavik-raudavatn',['olaf:west76:via-holtavorduheidi','olaf:east82:via-holtavorduheidi']],['egilsstadir',['olaf:east82:via-akureyri']],['saudarkrokur',['olaf:west76:direct','olaf:east82:direct']],['varmahlid',['olaf:west76:direct','olaf:east82:direct']]]){const from=reverse?other:'olafsfjordur',to=reverse?'olafsfjordur':other,o=resolveOlafsfjordurOptions(from,to);expect(o.offered).toEqual(offered);if(other==='reykjavik-raudavatn')expect(o.candidates.get(offered[1]).lengthM-o.candidates.get(offered[0]).lengthM).toBeCloseTo(11248.3390391,4);if(other==='egilsstadir')expect(o.candidates.get('olaf:west76:via-akureyri').lengthM-o.candidates.get(o.default).lengthM).toBeCloseTo(145466.5301409,4);if(other==='saudarkrokur'){const g=resolveOlafsfjordurGeometry(from,to,'olaf:west76:direct');expect(g.lengthM).toBeCloseTo(110584.866595,4);expect(g.components).toHaveLength(1);expect(g.allSlices.some(s=>[2656,2715,2716,2717].includes(s.sourceId))).toBe(false);expect(g.allSlices.some(s=>s.sourceId===3067)).toBe(true);}}
 });
 it("keeps all eight distinct Bíldudalur combinations within the global limit with correct sister points",()=>{
 for(const [from,to]of[['olafsfjordur','bildudalur'],['bildudalur','olafsfjordur']]){const o=resolveOlafsfjordurOptions(from,to);expect(o.offered).toHaveLength(8);for(const option of o.offered){const g=o.candidates.get(option);expect(g.lengthM-o.candidates.get(o.default).lengthM).toBeLessThanOrEqual(100000);}}
 });
 it("frontend/backend match 56 new directions, not Vík, same-place or unknown",()=>{
  let count=0;for(const a of ["olafsfjordur",...SNAEFELLSNES_NETWORK_IDS,"sudavik","bolungarvik","thingeyri","bildudalur","reykholar","drangsnes","siglufjordur","varmahlid","saudarkrokur","skagastrond","blonduos","hvammstangi","vik","unknown"])for(const b of ["olafsfjordur",...SNAEFELLSNES_NETWORK_IDS,"sudavik","bolungarvik","thingeyri","bildudalur","reykholar","drangsnes","siglufjordur","varmahlid","saudarkrokur","skagastrond","blonduos","hvammstangi","vik","unknown"]){expect(clientPair(a,b)).toBe(isOlafsfjordurPair(a,b));if(clientPair(a,b)){count++;expect(identityKindFor(a,b)).toBe("olafsfjordur");}}
  expect(count).toBe(56);expect(isValidOlafsfjordurOption("invalid")).toBe(false);
 });
 it("all56 reach the real geometry handler/frontend with correct points, seams and 100km policy",async()=>{
  let count=0;
  for(const other of [...SNAEFELLSNES_NETWORK_IDS,"sudavik","bolungarvik","thingeyri","bildudalur","reykholar","drangsnes","siglufjordur","varmahlid","saudarkrokur","skagastrond","blonduos","hvammstangi"])for(const [from,to]of[["olafsfjordur",other],[other,"olafsfjordur"]]){
   count++;const o=resolveOlafsfjordurOptions(from,to);expect(o.offered.length,`${from}->${to}`).toBeGreaterThan(0);
   const r=res();await geometryHandler({method:"GET",query:{from,to}},r);expect(r.statusCode).toBe(200);expect(r.body.status).toBe("geometry_only");
   expect(classifyWinterRouteGeometryResponse({httpStatus:r.statusCode,payload:r.body,applied:{from,to}}).outcome).toBe("geometry_only");
   const missing={...r.body};delete missing.olafsfjordurVersion;expect(classifyWinterRouteGeometryResponse({httpStatus:200,payload:missing,applied:{from,to}}).outcome).toBe("error");
   for(const option of o.offered){
    const requested=res();await geometryHandler({method:"GET",query:{from,to,option}},requested);
    expect(requested.statusCode).toBe(200);expect(requested.body.selectedOption).toBe(option);
    expect(classifyWinterRouteGeometryResponse({httpStatus:200,payload:requested.body,applied:{from,to,option}}).outcome).toBe("geometry_only");
    const labelKey=winterRouteOptionLabelKey(option);expect(labelKey).not.toBe("winterRouteOptionGeneric");expect(translations.is[labelKey]).toBeTruthy();expect(translations.en[labelKey]).toBeTruthy();if(option.startsWith("olaf:east82:")){expect(translations.en[labelKey]).toContain("Múlagöng and Dalvík");expect(translations.en[labelKey]).not.toContain("Héðinsfjarðargöng");}
    const g=resolveOlafsfjordurGeometry(from,to,option);expect(g.ok).toBe(true);expect(g.lengthM-o.candidates.get(o.default).lengthM).toBeLessThanOrEqual(100000);
    if(from==="bildudalur"||to==="bildudalur"){expect(g.pointIds.includes("halfdan-route")).toBe(option.includes(":halfdan:"));expect(g.pointIds.includes("bildudalsvegur-route")).toBe(option.includes(":airport63:"));}
    expect(from==="olafsfjordur"?g.pointIds[0]:g.pointIds.at(-1)).toBe("olafsfjordur-route");
    expect(g.allSlices.some(s=>[3394,2944,2932,3333].includes(s.sourceId))).toBe(false);
    let measured=0;for(let i=1;i<g.allSlices.length;i++){const a=g.allSlices[i-1].toXY,b=g.allSlices[i].fromXY;if(!a||!b)continue;measured++;expect(Math.hypot(a.x-b.x,a.y-b.y)).toBeLessThanOrEqual(.005);}expect(measured).toBeGreaterThan(0);
    const edges=new Set();for(let i=1;i<g.coordinates.length;i++){const a=g.coordinates[i-1],b=g.coordinates[i];if(a.x===b.x&&a.y===b.y)continue;const key=[`${a.x}|${a.y}`,`${b.x}|${b.y}`].sort().join("~");expect(edges.has(key)).toBe(false);edges.add(key);}
    expect(g.pointIds.includes("siglufjordur-route")).toBe(option === "hedinsfjordur" || option.startsWith("olaf:west76:"));
    for(const p of olafsfjordurForecastPoints(g.pointIds))expect(g.coordinates.some(v=>v.x===p.nativeX&&v.y===p.nativeY)).toBe(true);
    if(!g.idButurList.includes(907000037))expect(g.pointIds.some(id=>id.startsWith("throskuldar-"))).toBe(false);
    if(!g.idButurList.includes(907010037))expect(g.pointIds).not.toContain("road68-route-point");
   }
  }expect(count).toBe(56);
 },120000);
 it("keeps all 162 recorded Siglufjörður compositions unchanged",()=>{
  const baseline=JSON.parse(fs.readFileSync("docs/ai/tasks/ticket-493/siglufjordur-network/evidence/matrix.json","utf8"));
  for(const row of baseline.rows){const g=resolveSiglufjordurGeometry(row.from,row.to,row.option);expect(g.geometryId).toBe(row.geometryId);expect(g.lengthM).toBe(row.lengthM);expect(g.pointIds).toEqual(row.pointIds);expect(g.pointIds).not.toContain("olafsfjordur-route");}
 },120000);
 it("handles invalid/unsupported options and rejects client geometry mismatch without fetch",async()=>{
  const fetch=vi.fn();vi.stubGlobal("fetch",fetch);
  expect(resolveOlafsfjordurGeometry("olafsfjordur","vik","west76:direct").reason).toBe("unsupported_pair");
  expect(resolveOlafsfjordurGeometry("olafsfjordur","isafjordur","wrong").reason).toBe("invalid_option");
  expect(resolveOlafsfjordurGeometry("olafsfjordur","isafjordur","olaf:west76:via-akureyri").reason).toBe("option_outside_distance_limit");
  for(const query of [{from:"olafsfjordur",to:"isafjordur",option:"olaf:west76:via-akureyri",geometryId:"bad"},{from:"olafsfjordur",to:"isafjordur",option:"wrong",geometryId:"bad"},{from:"olafsfjordur",to:"isafjordur",option:"olaf:west76:via-hrutafjordur",geometryId:"bad"}]){const r=res();await dataHandler({method:"GET",query},r);expect(r.statusCode).toBe(400);}
  const excluded=res();await geometryHandler({method:"GET",query:{from:"olafsfjordur",to:"isafjordur",option:"olaf:west76:via-akureyri"}},excluded);
  expect(excluded.body.status).toBe("unsupported");expect(excluded.body.selectedOption).toBeUndefined();
  expect(classifyWinterRouteGeometryResponse({httpStatus:200,payload:excluded.body,applied:{from:"olafsfjordur",to:"isafjordur",option:"olaf:west76:via-akureyri"}}).outcome).toBe("option_outside_distance_limit");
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
  for(const other of ["reykjavik-raudavatn","siglufjordur","varmahlid","saudarkrokur","skagastrond","blonduos","hvammstangi","akranes","stykkisholmur","bildudalur"])for(const reverseFirst of [false,true]){
   __resetWinterRouteCacheForTests();const pairs=[["olafsfjordur",other],[other,"olafsfjordur"]];if(reverseFirst)pairs.reverse();
   for(const [from,to]of pairs){const o=resolveOlafsfjordurOptions(from,to);for(const option of o.offered){const g=resolveOlafsfjordurGeometry(from,to,option);
    for(let repeat=0;repeat<2;repeat++){const before=fetch.mock.calls.length,r=res();await dataHandler({method:"GET",query:{from,to,option,geometryId:g.geometryId}},r);expect(r.statusCode).toBe(200);expect(r.body.olafsfjordurVersion).toBe(g.olafsfjordurVersion);expect(r.body.forecast.available).toBe(true);if(repeat===1)expect(fetch.mock.calls.length).toBe(before);
     expect(r.body.forecast.points.map(p=>p.id)).toEqual(g.pointIds);
     for(const p of r.body.forecast.points){expect(p.returnedLatitude).toBeCloseTo(p.requestedLat,5);expect(p.returnedLongitude).toBeCloseTo(p.requestedLon,5);expect(p.elevation).toBeCloseTo(p.requestedLat*10,3);expect(p.series.temperature_2m[0]).toBeCloseTo(p.requestedLat-60,5);}
    }
   }}
  }
 },120000);
});
