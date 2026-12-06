// @vitest-environment node
import {describe,it,expect,vi,afterEach} from "vitest";
import fs from "node:fs";
import {SNAEFELLSNES_NETWORK_IDS} from "./snaefellsnesNetworkRoute.js";
import {resolveOlafsfjordurGeometry} from "./olafsfjordurNetworkRoute.js";
import {dalvikEndpoint,dalvikForecastPoint} from "./dalvikEndpoint.js";
import crypto from "node:crypto";
import {loadSiglufjordurRegionDataset} from "./siglufjordurRegionDataset.js";
import {winterRouteTranslations as translations} from "../../../src/i18n/translations.winterRoute.js";
import {loadGeometryDataset} from "./geometryDataset.js";
import {isDalvikPair,isValidDalvikOption,resolveDalvikOptions,resolveDalvikGeometry,dalvikForecastPoints} from "./dalvikNetworkRoute.js";
import {isDalvikPair as clientPair,identityKindFor} from "../../../src/pages/winterRoutePairClassification.js";
import {classifyWinterRouteGeometryResponse,winterRouteOptionLabelKey} from "../../../src/lib/winterRouteGeometryResponse.js";
import geometryHandler from "../../winter-route-geometry.js";
import dataHandler from "../../winter-route-data.js";
import {__resetWinterRouteCacheForTests} from "./cache.js";
import {computeForecastWindow} from "./forecastFetch.js";
function res(){return {statusCode:200,setHeader(){},status(n){this.statusCode=n;return this;},json(b){this.body=b;return this;},end(){}};}
afterEach(()=>{vi.unstubAllGlobals();__resetWinterRouteCacheForTests();});
describe("Dalvik general endpoint",()=>{
 it("uses the retained tier0 vertex matching the approved tier-1 endpoint, with unknown height",()=>{
 const region=loadSiglufjordurRegionDataset(),selected=JSON.parse(fs.readFileSync('server_data/winter-route-approach-selections.json')).selections.dalvik,raw=fs.readFileSync(selected.source.file);expect(crypto.createHash('sha256').update(raw).digest('hex')).toBe(selected.source.sha256);const approved=JSON.parse(raw).features.find(f=>f.properties.IDFERILL===3567&&f.properties.OBJECTID===5907&&f.properties.NAKVAEMNIFERLIS===-1);expect(approved.geometry.coordinates).toHaveLength(18);expect(approved.geometry.coordinates[0].slice(0,2)).toEqual([selected.wgs84.longitude,selected.wgs84.latitude]);
 const line=region.lines.find(l=>l.sourceId===3567),v=line.vertices[0],other=region.lines.find(l=>l.sourceId===3501).vertices.at(-1);expect(line.objectid).toBe(4074);expect(line.tier).toBe(0);expect(line.vertices).toHaveLength(8);expect(v.x).toBe(other.x);expect(v.y).toBe(other.y);expect(dalvikEndpoint()).toEqual({placeId:'dalvik',x:v.x,y:v.y});const p=dalvikForecastPoint();expect(p.lat).toBe(selected.wgs84.latitude);expect(p.lon).toBe(selected.wgs84.longitude);expect(p.nativeZ).toBeNull();expect(p.nativeX).toBe(v.x);expect(p.nativeY).toBe(v.y);
 expect(loadGeometryDataset().datasetVersion).toBe(JSON.parse(fs.readFileSync('docs/ai/tasks/ticket-493/varmahlid-network/evidence/probe-output.json')).runtime.datasetVersion);
 });
 it("local Ólafsfjörður and Siglufjörður routes have correct tunnels and no selected-town pivot",()=>{
 for(const [other,id,length]of[['olafsfjordur','mulagong',18596.6618961],['siglufjordur','mulagong-hedinsfjordur',35612.2337649]])for(const [from,to]of[['dalvik',other],[other,'dalvik']]){const o=resolveDalvikOptions(from,to);expect(o.offered).toEqual([id]);const g=resolveDalvikGeometry(from,to,id);expect(g.lengthM).toBeCloseTo(length,4);expect(g.components).toHaveLength(1);expect(g.components[0].tier).toBe(0);expect(g.allSlices.some(s=>[3017,3503,2656,3362,3896].includes(s.sourceId))).toBe(false);expect(g.allSlices.some(s=>s.sourceId===15361)).toBe(other==='olafsfjordur');if(other==='siglufjordur'){const slice=g.allSlices.find(s=>s.sourceId===3565);expect([slice.fromIndex,slice.toIndex]).toEqual(from==='dalvik'?[0,3]:[3,0]);expect(g.pointIds).not.toContain('olafsfjordur-route');}expect(g.pointIds).toEqual(from==='dalvik'?['dalvik-route',other+'-route']:[other+'-route','dalvik-route']);}
 expect(translations.is[winterRouteOptionLabelKey('mulagong')]).toBe('Um Múlagöng');expect(translations.is[winterRouteOptionLabelKey('mulagong-hedinsfjordur')]).toBe('Um Múlagöng og Héðinsfjarðargöng');
 });
 it("selects south82 for Reykjavík but local75 viaSiglufjörður for Sauðárkrókur, with one global100km rule",()=>{
 for(const reverse of [false,true])for(const [other,offered]of[['reykjavik-raudavatn',['dalvik:east82:via-holtavorduheidi','dalvik:west76:via-holtavorduheidi']],['egilsstadir',['dalvik:east82:via-akureyri']],['saudarkrokur',['dalvik:west76:direct','dalvik:east82:direct']],['varmahlid',['dalvik:east82:direct','dalvik:west76:direct']]]){const from=reverse?other:'dalvik',to=reverse?'dalvik':other,o=resolveDalvikOptions(from,to);expect(o.offered).toEqual(offered);if(other==='reykjavik-raudavatn')expect(o.candidates.get(offered[1]).lengthM-o.candidates.get(offered[0]).lengthM).toBeCloseTo(25151.2008054,4);if(other==='egilsstadir')expect(o.candidates.get('dalvik:west76:via-akureyri').lengthM-o.candidates.get(o.default).lengthM).toBeCloseTo(181866.0699854,4);if(other==='saudarkrokur'){const g=resolveDalvikGeometry(from,to,'dalvik:west76:direct');expect(g.lengthM).toBeCloseTo(128387.7445434,4);expect(g.components).toHaveLength(1);expect(g.allSlices.some(s=>[2656,2715,2716,2717,15361].includes(s.sourceId))).toBe(false);expect(g.allSlices.some(s=>s.sourceId===3067)).toBe(true);}}
 });
 it("keeps all eight distinct Bíldudalur combinations within the global limit with correct sister points",()=>{
 for(const [from,to]of[['dalvik','bildudalur'],['bildudalur','dalvik']]){const o=resolveDalvikOptions(from,to);expect(o.offered).toHaveLength(8);for(const option of o.offered){const g=o.candidates.get(option);expect(g.lengthM-o.candidates.get(o.default).lengthM).toBeLessThanOrEqual(100000);}}
 });
 it("frontend/backend match 58 new directions, not Vík, same-place or unknown",()=>{
  let count=0;for(const a of ["dalvik",...SNAEFELLSNES_NETWORK_IDS,"sudavik","bolungarvik","thingeyri","bildudalur","reykholar","drangsnes","olafsfjordur","siglufjordur","varmahlid","saudarkrokur","skagastrond","blonduos","hvammstangi","vik","unknown"])for(const b of ["dalvik",...SNAEFELLSNES_NETWORK_IDS,"sudavik","bolungarvik","thingeyri","bildudalur","reykholar","drangsnes","olafsfjordur","siglufjordur","varmahlid","saudarkrokur","skagastrond","blonduos","hvammstangi","vik","unknown"]){expect(clientPair(a,b)).toBe(isDalvikPair(a,b));if(clientPair(a,b)){count++;expect(identityKindFor(a,b)).toBe("dalvik");}}
  expect(count).toBe(58);expect(isValidDalvikOption("invalid")).toBe(false);
 });
 it("all58 reach the real geometry handler/frontend with correct points, seams and 100km policy",async()=>{
  let count=0;
  for(const other of [...SNAEFELLSNES_NETWORK_IDS,"sudavik","bolungarvik","thingeyri","bildudalur","reykholar","drangsnes","olafsfjordur","siglufjordur","varmahlid","saudarkrokur","skagastrond","blonduos","hvammstangi"])for(const [from,to]of[["dalvik",other],[other,"dalvik"]]){
   count++;const o=resolveDalvikOptions(from,to);expect(o.offered.length,`${from}->${to}`).toBeGreaterThan(0);
   const r=res();await geometryHandler({method:"GET",query:{from,to}},r);expect(r.statusCode).toBe(200);expect(r.body.status).toBe("geometry_only");
   expect(classifyWinterRouteGeometryResponse({httpStatus:r.statusCode,payload:r.body,applied:{from,to}}).outcome).toBe("geometry_only");
   const missing={...r.body};delete missing.dalvikVersion;expect(classifyWinterRouteGeometryResponse({httpStatus:200,payload:missing,applied:{from,to}}).outcome).toBe("error");
   for(const option of o.offered){
    const requested=res();await geometryHandler({method:"GET",query:{from,to,option}},requested);
    expect(requested.statusCode).toBe(200);expect(requested.body.selectedOption).toBe(option);
    expect(classifyWinterRouteGeometryResponse({httpStatus:200,payload:requested.body,applied:{from,to,option}}).outcome).toBe("geometry_only");
    const labelKey=winterRouteOptionLabelKey(option);expect(labelKey).not.toBe("winterRouteOptionGeneric");expect(translations.is[labelKey]).toBeTruthy();expect(translations.en[labelKey]).toBeTruthy();if(option.startsWith("dalvik:east82:")){expect(translations.en[labelKey]).toContain("Dalvíkurvegur");expect(translations.en[labelKey]).not.toContain("Múlagöng");expect(translations.en[labelKey]).not.toContain("Héðinsfjarðargöng");}
    const g=resolveDalvikGeometry(from,to,option);expect(g.ok).toBe(true);expect(g.lengthM-o.candidates.get(o.default).lengthM).toBeLessThanOrEqual(100000);
    if(from==="bildudalur"||to==="bildudalur"){expect(g.pointIds.includes("halfdan-route")).toBe(option.includes(":halfdan:"));expect(g.pointIds.includes("bildudalsvegur-route")).toBe(option.includes(":airport63:"));}
    expect(from==="dalvik"?g.pointIds[0]:g.pointIds.at(-1)).toBe("dalvik-route");
    expect(g.allSlices.some(s=>[3394,2944,2932,3333].includes(s.sourceId))).toBe(false);
    let measured=0;for(let i=1;i<g.allSlices.length;i++){const a=g.allSlices[i-1].toXY,b=g.allSlices[i].fromXY;if(!a||!b)continue;measured++;expect(Math.hypot(a.x-b.x,a.y-b.y)).toBeLessThanOrEqual(.005);}expect(measured).toBeGreaterThan(0);
    const edges=new Set();for(let i=1;i<g.coordinates.length;i++){const a=g.coordinates[i-1],b=g.coordinates[i];if(a.x===b.x&&a.y===b.y)continue;const key=[`${a.x}|${a.y}`,`${b.x}|${b.y}`].sort().join("~");expect(edges.has(key)).toBe(false);edges.add(key);}
    expect(g.pointIds.includes("siglufjordur-route")).toBe(option === "mulagong-hedinsfjordur" || option.startsWith("dalvik:west76:"));
    expect(g.pointIds.includes("olafsfjordur-route")).toBe(from==="olafsfjordur"||to==="olafsfjordur");
    for(const p of dalvikForecastPoints(g.pointIds))expect(g.coordinates.some(v=>v.x===p.nativeX&&v.y===p.nativeY)).toBe(true);
    if(!g.idButurList.includes(907000037))expect(g.pointIds.some(id=>id.startsWith("throskuldar-"))).toBe(false);
    if(!g.idButurList.includes(907010037))expect(g.pointIds).not.toContain("road68-route-point");
   }
  }expect(count).toBe(58);
 },120000);
 it("keeps all 174 recorded Ólafsfjörður compositions unchanged",()=>{
  const baseline=JSON.parse(fs.readFileSync("docs/ai/tasks/ticket-493/olafsfjordur-network/evidence/matrix.json","utf8"));
  for(const row of baseline.rows){const g=resolveOlafsfjordurGeometry(row.from,row.to,row.option);expect(g.geometryId).toBe(row.geometryId);expect(g.lengthM).toBe(row.lengthM);expect(g.pointIds).toEqual(row.pointIds);expect(g.pointIds).not.toContain("dalvik-route");}
 },120000);
 it("handles invalid/unsupported options and rejects client geometry mismatch without fetch",async()=>{
  const fetch=vi.fn();vi.stubGlobal("fetch",fetch);
  expect(resolveDalvikGeometry("dalvik","vik","west76:direct").reason).toBe("unsupported_pair");
  expect(resolveDalvikGeometry("dalvik","isafjordur","wrong").reason).toBe("invalid_option");
  expect(resolveDalvikGeometry("dalvik","isafjordur","dalvik:west76:via-akureyri").reason).toBe("option_outside_distance_limit");
  for(const query of [{from:"dalvik",to:"isafjordur",option:"dalvik:west76:via-akureyri",geometryId:"bad"},{from:"dalvik",to:"isafjordur",option:"wrong",geometryId:"bad"},{from:"dalvik",to:"isafjordur",option:"dalvik:west76:via-hrutafjordur",geometryId:"bad"}]){const r=res();await dataHandler({method:"GET",query},r);expect(r.statusCode).toBe(400);}
  const excluded=res();await geometryHandler({method:"GET",query:{from:"dalvik",to:"isafjordur",option:"dalvik:west76:via-akureyri"}},excluded);
  expect(excluded.body.status).toBe("unsupported");expect(excluded.body.selectedOption).toBeUndefined();
  expect(classifyWinterRouteGeometryResponse({httpStatus:200,payload:excluded.body,applied:{from:"dalvik",to:"isafjordur",option:"dalvik:west76:via-akureyri"}}).outcome).toBe("option_outside_distance_limit");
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
  for(const other of ["reykjavik-raudavatn","olafsfjordur","siglufjordur","varmahlid","saudarkrokur","skagastrond","blonduos","hvammstangi","akranes","stykkisholmur","bildudalur"])for(const reverseFirst of [false,true]){
   __resetWinterRouteCacheForTests();const pairs=[["dalvik",other],[other,"dalvik"]];if(reverseFirst)pairs.reverse();
   for(const [from,to]of pairs){const o=resolveDalvikOptions(from,to);for(const option of o.offered){const g=resolveDalvikGeometry(from,to,option);
    for(let repeat=0;repeat<2;repeat++){const before=fetch.mock.calls.length,r=res();await dataHandler({method:"GET",query:{from,to,option,geometryId:g.geometryId}},r);expect(r.statusCode).toBe(200);expect(r.body.dalvikVersion).toBe(g.dalvikVersion);expect(r.body.forecast.available).toBe(true);if(repeat===1)expect(fetch.mock.calls.length).toBe(before);
     expect(r.body.forecast.points.map(p=>p.id)).toEqual(g.pointIds);
     for(const p of r.body.forecast.points){expect(p.returnedLatitude).toBeCloseTo(p.requestedLat,5);expect(p.returnedLongitude).toBeCloseTo(p.requestedLon,5);expect(p.elevation).toBeCloseTo(p.requestedLat*10,3);expect(p.series.temperature_2m[0]).toBeCloseTo(p.requestedLat-60,5);}
    }
   }}
  }
 },120000);
});
