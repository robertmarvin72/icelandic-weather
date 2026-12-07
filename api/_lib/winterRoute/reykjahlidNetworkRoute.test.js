// @vitest-environment node
import {describe,it,expect,vi,afterEach} from "vitest";
import fs from "node:fs";
import crypto from "node:crypto";
import {WINTER_ROUTE_PLACES} from "../../../src/lib/winterRoutePlaces.js";
import {reykjahlidEndpoint,reykjahlidForecastPoint} from "./reykjahlidEndpoint.js";
import {loadGeometryDataset} from "./geometryDataset.js";
import {isReykjahlidPair,isValidReykjahlidOption,resolveReykjahlidOptions,resolveReykjahlidGeometry,reykjahlidForecastPoints} from "./reykjahlidNetworkRoute.js";
import {isReykjahlidPair as clientPair,identityKindFor} from "../../../src/pages/winterRoutePairClassification.js";
import {classifyWinterRouteGeometryResponse,winterRouteOptionLabelKey} from "../../../src/lib/winterRouteGeometryResponse.js";
import {winterRouteTranslations as translations} from "../../../src/i18n/translations.winterRoute.js";
import geometryHandler from "../../winter-route-geometry.js";
import dataHandler from "../../winter-route-data.js";
import {__resetWinterRouteCacheForTests} from "./cache.js";
import {computeForecastWindow} from "./forecastFetch.js";
const others=WINTER_ROUTE_PLACES.filter(p=>isReykjahlidPair('reykjahlid-myvatn',p.id)).map(p=>p.id);
const pairs=others.flatMap(id=>[['reykjahlid-myvatn',id],[id,'reykjahlid-myvatn']]);
function res(){return {statusCode:200,setHeader(){},status(n){this.statusCode=n;return this;},json(b){this.body=b;return this;},end(){}};}
afterEach(()=>{vi.unstubAllGlobals();__resetWinterRouteCacheForTests();});
describe("Reykjahlíð approved ring endpoint",()=>{
 it("retains selected3566START=1909v2, precise WGS84 and known source elevation",()=>{
 const ds=loadGeometryDataset(),a=ds.lines.find(l=>l.sourceId===3566).vertices[0],b=ds.lines.find(l=>l.sourceId===1909).vertices[2],p=reykjahlidForecastPoint();expect([a.x,a.y]).toEqual([b.x,b.y]);expect(reykjahlidEndpoint()).toEqual({placeId:'reykjahlid-myvatn',x:a.x,y:a.y});
 const selected=JSON.parse(fs.readFileSync('server_data/winter-route-approach-selections.json')).selections['reykjahlid-myvatn'];expect([p.nativeX,p.nativeY]).toEqual(selected.native_xy);expect(p).toMatchObject({nativeZ:289.604,tier:2,sourceId:3566,vertexIndex:0,objectid:1220,lat:selected.wgs84.latitude,lon:selected.wgs84.longitude});expect(b.z).toBe(289.6038);
 const probe=JSON.parse(fs.readFileSync('docs/ai/tasks/ticket-493/reykjahlid-network/evidence/probe-output.json'));expect(probe.runtime.projectionGapM).toBeLessThan(.001);expect(ds.datasetVersion).toBe(probe.runtime.datasetVersion);
 const raw=fs.readFileSync(probe.source.file);expect(crypto.createHash('sha256').update(raw).digest('hex')).toBe(probe.source.sha256);const f=JSON.parse(raw).features.find(f=>f.properties.IDFERILL===3566&&f.properties.OBJECTID===1220);expect(f.properties.NAKVAEMNIFERLIS).toBe(2);expect(f.geometry.coordinates).toEqual(ds.lines.find(l=>l.sourceId===3566).vertices.map(v=>[v.x,v.y,v.z]));
 });
 it("classifies exactly64 new directions and excludes same-place/Vík/unknown",()=>{
 expect(pairs).toHaveLength(64);
 for(const [from,to]of pairs){expect(isReykjahlidPair(from,to)).toBe(true);expect(clientPair(from,to)).toBe(true);expect(identityKindFor(from,to)).toBe('reykjahlid');}
 for(const other of ['reykjahlid-myvatn','vik','unknown'])for(const [from,to]of [['reykjahlid-myvatn',other],[other,'reykjahlid-myvatn']]){expect(clientPair(from,to)).toBe(false);expect(isReykjahlidPair(from,to)).toBe(false);}
 });
 it.each(pairs)("%s → %s: real geometry API, points, labels, seams and global100km",async(from,to)=>{
 const o=resolveReykjahlidOptions(from,to),r=res();await geometryHandler({method:'GET',query:{from,to}},r);
 expect(r.statusCode).toBe(200);expect(r.body.status).toBe('geometry_only');expect(r.body.selectedOption).toBe(o.default);
 expect(classifyWinterRouteGeometryResponse({httpStatus:200,payload:r.body,applied:{from,to}}).outcome).toBe('geometry_only');
 const missing={...r.body};delete missing.reykjahlidVersion;expect(classifyWinterRouteGeometryResponse({httpStatus:200,payload:missing,applied:{from,to}}).outcome).toBe('error');
 const min=Math.min(...[...o.candidates.values()].map(g=>g.lengthM)),seen=new Set();
 for(const option of o.offered){expect(isValidReykjahlidOption(option)).toBe(true);const requested=res();await geometryHandler({method:'GET',query:{from,to,option}},requested);expect(requested.body.selectedOption).toBe(option);expect(classifyWinterRouteGeometryResponse({httpStatus:200,payload:requested.body,applied:{from,to,option}}).outcome).toBe('geometry_only');
 const key=winterRouteOptionLabelKey(option);expect(key).not.toBe('winterRouteOptionGeneric');expect(translations.is[key]).toBeTruthy();expect(translations.en[key]).toBeTruthy();expect(translations.en[key]).not.toBe('Via Reykjahlid');
 const g=resolveReykjahlidGeometry(from,to,option);expect(g.ok).toBe(true);expect(g.lengthM-min).toBeLessThanOrEqual(100000);expect(from==='reykjahlid-myvatn'?g.pointIds[0]:g.pointIds.at(-1)).toBe('reykjahlid-route');
 const fingerprint=JSON.stringify(g.coordinates);expect(seen.has(fingerprint)).toBe(false);seen.add(fingerprint);
 for(let i=1;i<g.allSlices.length;i++){const a=g.allSlices[i-1].toXY,b=g.allSlices[i].fromXY;if(a&&b)expect(Math.hypot(a.x-b.x,a.y-b.y)).toBeLessThanOrEqual(.005);}
 const edges=new Set();for(let i=1;i<g.coordinates.length;i++){const a=g.coordinates[i-1],b=g.coordinates[i];if(a.x===b.x&&a.y===b.y)continue;const k=[`${a.x}|${a.y}`,`${b.x}|${b.y}`].sort().join('~');expect(edges.has(k)).toBe(false);edges.add(k);}
 const points=reykjahlidForecastPoints(g.pointIds);for(const p of points)expect(g.coordinates.some(v=>v.x===p.nativeX&&v.y===p.nativeY)).toBe(true);const ep=reykjahlidForecastPoint();expect(points.filter(p=>p.nativeX===ep.nativeX&&p.nativeY===ep.nativeY)).toHaveLength(1);
 expect(g.allSlices.some(s=>[3394,2944,2932,3333,3362].includes(s.sourceId))).toBe(false);
 expect(g.pointIds.includes('olafsfjordur-route')).toBe(from==='olafsfjordur'||to==='olafsfjordur');expect(g.pointIds.includes('siglufjordur-route')).toBe(from==='siglufjordur'||to==='siglufjordur');
 if(from==='bildudalur'||to==='bildudalur'){expect(g.pointIds.includes('halfdan-route')).toBe(option.includes(':halfdan:'));expect(g.pointIds.includes('bildudalsvegur-route')).toBe(option.includes(':airport63:'));}
 if(!g.idButurList.includes(907000037))expect(g.pointIds.some(id=>id.startsWith('throskuldar-'))).toBe(false);if(!g.idButurList.includes(907010037))expect(g.pointIds).not.toContain('road68-route-point');
 }
 expect(o.candidates.get(o.default).lengthM).toBe(min);
 },30000);
 it.each([['dalvik',123624.4155756],['olafsfjordur',142221.0774717],['siglufjordur',159236.6493405]])("%s uses the real82/tunnel path without a selected-town pivot",(other,length)=>{
 const o=resolveReykjahlidOptions('reykjahlid-myvatn',other),g=resolveReykjahlidGeometry('reykjahlid-myvatn',other,o.default);expect(o.offered).toHaveLength(1);expect(g.lengthM).toBeCloseTo(length,4);expect(g.allSlices.some(s=>s.sourceId===15361)).toBe(other==='olafsfjordur');
 if(other==='siglufjordur'){const slice=g.allSlices.find(s=>s.sourceId===3565);expect([slice.fromIndex,slice.toIndex]).toEqual([0,3]);}
 });
 it("offers Hólasandur then Kaldakinn to Húsavík, using one global100km minimum",()=>{
 for(const [from,to]of [['reykjahlid-myvatn','husavik'],['husavik','reykjahlid-myvatn']]){const o=resolveReykjahlidOptions(from,to);expect(o.offered).toEqual(['reykjahlid:husavik:holasandur:direct','reykjahlid:husavik:kaldakinn:direct']);expect(o.candidates.get(o.default).lengthM).toBeCloseTo(53074.8300965,4);expect(o.candidates.get(o.offered[1]).lengthM).toBeCloseTo(95417.7701229,4);}
 expect(resolveReykjahlidOptions('reykjahlid-myvatn','reykjavik-raudavatn').offered).toEqual(['reykjahlid:via-holtavorduheidi']);
 });
 it("rejects invalid/excluded/mismatched geometry before upstream",async()=>{
 const fetch=vi.fn();vi.stubGlobal('fetch',fetch);
 for(const option of ['wrong','reykjahlid:via-akureyri','reykjahlid:via-holtavorduheidi']){const r=res();await dataHandler({method:'GET',query:{from:'reykjahlid-myvatn',to:'hella',option,geometryId:'wrong'}},r);expect(r.statusCode).toBe(400);}
 expect(fetch).not.toHaveBeenCalled();const r=res();await geometryHandler({method:'GET',query:{from:'reykjahlid-myvatn',to:'hella',option:'reykjahlid:via-akureyri'}},r);expect(r.body.status).toBe('unsupported');expect(classifyWinterRouteGeometryResponse({httpStatus:200,payload:r.body,applied:{from:'reykjahlid-myvatn',to:'hella',option:'reykjahlid:via-akureyri'}}).outcome).toBe('option_outside_distance_limit');
 });
 it.each(['husavik','akureyri','dalvik','siglufjordur','olafsfjordur','reykjavik-raudavatn','egilsstadir','saudarkrokur','stykkisholmur','bildudalur'].flatMap(other=>[false,true].map(reverseFirst=>[other,reverseFirst])))("%s reverse-first=%s: marked weather, cache and display",async(other,reverseFirst)=>{
 const oldKey=process.env.OPEN_METEO_API_KEY;process.env.OPEN_METEO_API_KEY='test-key';
 try{
 const fetch=vi.fn(async input=>{const u=new URL(String(input));let body=[];if(!u.href.includes('faerdpunktar')&&!u.href.includes('faerd2017_1')){const lats=u.searchParams.get('latitude').split(',').map(Number),lons=u.searchParams.get('longitude').split(',').map(Number),hours=computeForecastWindow().expectedHours;body=lats.map((lat,i)=>({latitude:lat,longitude:lons[i],elevation:lat*10,utc_offset_seconds:0,hourly_units:{temperature_2m:'°C',wind_speed_10m:'m/s',wind_gusts_10m:'m/s',precipitation:'mm',weather_code:'wmo code'},hourly:{time:hours,temperature_2m:hours.map(()=>lat-60),wind_speed_10m:hours.map(()=>1),wind_gusts_10m:hours.map(()=>2),precipitation:hours.map(()=>0),weather_code:hours.map(()=>0)}}));}return {ok:true,text:async()=>JSON.stringify(body)};});vi.stubGlobal('fetch',fetch);
 {__resetWinterRouteCacheForTests();const order=[['reykjahlid-myvatn',other],[other,'reykjahlid-myvatn']];if(reverseFirst)order.reverse();for(const [from,to]of order){const o=resolveReykjahlidOptions(from,to);for(const option of o.offered){const g=resolveReykjahlidGeometry(from,to,option);for(let repeat=0;repeat<2;repeat++){const before=fetch.mock.calls.length,r=res();await dataHandler({method:'GET',query:{from,to,option,geometryId:g.geometryId}},r);expect(r.statusCode).toBe(200);expect(r.body.reykjahlidVersion).toBe(g.reykjahlidVersion);expect(r.body.forecast.available).toBe(true);if(repeat)expect(fetch.mock.calls.length).toBe(before);expect(r.body.forecast.points.map(p=>p.id)).toEqual(g.pointIds);for(const p of r.body.forecast.points){expect(p.returnedLatitude).toBeCloseTo(p.requestedLat,5);expect(p.returnedLongitude).toBeCloseTo(p.requestedLon,5);expect(p.elevation).toBeCloseTo(p.requestedLat*10,3);expect(p.series.temperature_2m[0]).toBeCloseTo(p.requestedLat-60,5);}}}}}
 }finally{if(oldKey===undefined)delete process.env.OPEN_METEO_API_KEY;else process.env.OPEN_METEO_API_KEY=oldKey;}
 },30000);
});
