// @vitest-environment node
import {describe,it,expect,vi,afterEach} from "vitest";
import fs from "node:fs";
import crypto from "node:crypto";
import {WINTER_ROUTE_PLACES} from "../../../src/lib/winterRoutePlaces.js";
import {reydarfjordurEndpoint,reydarfjordurForecastPoint} from "./reydarfjordurEndpoint.js";
import {loadGeometryDataset} from "./geometryDataset.js";
import {isReydarfjordurPair,isValidReydarfjordurOption,resolveReydarfjordurOptions,resolveReydarfjordurGeometry,reydarfjordurForecastPoints} from "./reydarfjordurNetworkRoute.js";
import {isReydarfjordurPair as clientPair,identityKindFor} from "../../../src/pages/winterRoutePairClassification.js";
import {classifyWinterRouteGeometryResponse,winterRouteOptionLabelKey} from "../../../src/lib/winterRouteGeometryResponse.js";
import {winterRouteTranslations as translations} from "../../../src/i18n/translations.winterRoute.js";
import geometryHandler from "../../winter-route-geometry.js";
import dataHandler from "../../winter-route-data.js";
import {__resetWinterRouteCacheForTests} from "./cache.js";
import {computeForecastWindow} from "./forecastFetch.js";
const others=WINTER_ROUTE_PLACES.filter(p=>isReydarfjordurPair('reydarfjordur',p.id)).map(p=>p.id);
const pairs=others.flatMap(id=>[['reydarfjordur',id],[id,'reydarfjordur']]);
function res(){return {statusCode:200,setHeader(){},status(n){this.statusCode=n;return this;},json(b){this.body=b;return this;},end(){}};}
afterEach(()=>{vi.unstubAllGlobals();__resetWinterRouteCacheForTests();});
function markedFetch(){return vi.fn(async input=>{const u=new URL(String(input));let body=[];if(!u.href.includes('faerdpunktar')&&!u.href.includes('faerd2017_1')){const lats=u.searchParams.get('latitude').split(',').map(Number),lons=u.searchParams.get('longitude').split(',').map(Number),hours=computeForecastWindow().expectedHours;body=lats.map((lat,i)=>({latitude:lat,longitude:lons[i],elevation:lat*10,utc_offset_seconds:0,hourly_units:{temperature_2m:'°C',wind_speed_10m:'m/s',wind_gusts_10m:'m/s',precipitation:'mm',weather_code:'wmo code'},hourly:{time:hours,temperature_2m:hours.map(()=>lat-60),wind_speed_10m:hours.map(()=>1),wind_gusts_10m:hours.map(()=>2),precipitation:hours.map(()=>0),weather_code:hours.map(()=>0)}}));}return {ok:true,text:async()=>JSON.stringify(body)};});}
describe("Reyðarfjörður network",()=>{
 it("retains selected2553START with its real R1 and local precision representations",()=>{
 const ds=loadGeometryDataset(),point=reydarfjordurForecastPoint(),local=reydarfjordurForecastPoint(true),selection=JSON.parse(fs.readFileSync('server_data/winter-route-approach-selections.json')).selections.reydarfjordur,v=reydarfjordurEndpoint(ds);
 expect([v.x,v.y]).toEqual(selection.native_xy);expect(point).toMatchObject({sourceId:2553,vertexIndex:0,objectid:556,tier:2,nativeX:722850.6187,nativeY:511691.77,nativeZ:null});expect(local).toMatchObject({id:point.id,sourceId:2812,vertexIndex:0,objectid:3563,tier:0,nativeX:722850.6187235832,nativeY:511691.7725428161,nativeZ:null});expect(Math.hypot(local.nativeX-point.nativeX,local.nativeY-point.nativeY)).toBeCloseTo(.0025429254605,12);
 const source=ds.sources.find(s=>s.file.endsWith('wfs-vegnr1-all.json')),raw=fs.readFileSync(source.file);expect(crypto.createHash('sha256').update(raw).digest('hex')).toBe(source.sha256);const features=JSON.parse(raw).features,selected=features.find(f=>f.properties.IDFERILL===2553&&f.properties.OBJECTID===5331&&f.properties.NAKVAEMNIFERLIS===-1),retained=features.find(f=>f.properties.IDFERILL===2553&&f.properties.OBJECTID===556&&f.properties.NAKVAEMNIFERLIS===2);expect(selected.geometry.coordinates).toHaveLength(9);expect(retained.geometry.coordinates).toHaveLength(2);expect(selected.geometry.coordinates[0]).toEqual([point.nativeX,point.nativeY,0]);expect(retained.geometry.coordinates[0]).toEqual(selected.geometry.coordinates[0]);expect(ds.lines.find(l=>l.sourceId===2813).vertices.at(-1)).toMatchObject({x:v.x,y:v.y});
 expect(ds.datasetVersion).toBe('f64c379cd8d029922c705bb14a9fa61b0f340358aa29235a7bf4cd639858f92a');expect(point.lat).toBe(selection.wgs84.latitude);expect(point.lon).toBe(selection.wgs84.longitude);
 });
 it.each(['eskifjordur','neskaupstadur'].flatMap(other=>[false,true].map(reverse=>[other,reverse])))("%s reverse=%s: pure local path, correct alias, one endpoint and forward circle",(other,reverse)=>{
 const from=reverse?other:'reydarfjordur',to=reverse?'reydarfjordur':other,o=resolveReydarfjordurOptions(from,to),g=resolveReydarfjordurGeometry(from,to,o.default,o),p=reydarfjordurForecastPoint(true);expect(o.offered).toEqual([`reydarfjordur:${other}:direct`]);expect(g.components).toHaveLength(1);expect(g.components[0].tier).toBe(0);expect(g.lengthM).toBeCloseTo(other==='eskifjordur'?(reverse?17128.13488113166:17130.95798087531):(reverse?35664.185610096414:35667.008709840055),5);
 const end=reverse?g.coordinates.at(-1):g.coordinates[0];expect([end.x,end.y]).toEqual([p.nativeX,p.nativeY]);expect(g.pointIds).toEqual(reverse?[other+'-route',p.id]:[p.id,other+'-route']);expect(g.allSlices.every(s=>s.sourceId>0)).toBe(true);expect(g.allSlices.some(s=>s.sourceId===2553)).toBe(false);
 const circle=g.allSlices.filter(s=>s.sourceId===2831);expect(circle.every(s=>s.direction==='forward')).toBe(true);expect(circle.map(s=>[s.fromIndex,s.toIndex])).toEqual(reverse?[[2,4]]:[[5,7],[0,2]]);expect(g.allSlices.some(s=>s.sourceId===2722)).toBe(other==='neskaupstadur');expect(g.allSlices.some(s=>s.sourceId===2834)).toBe(other==='eskifjordur');
 });
 it("classifies all78 directions and excludes same-place/Vík/unknown",()=>{
 expect(pairs).toHaveLength(78);for(const [from,to]of pairs){expect(clientPair(from,to)).toBe(true);expect(identityKindFor(from,to)).toBe('reydarfjordur');}
 for(const other of ['reydarfjordur','vik','unknown','faskrudsfjordur'])expect(isReydarfjordurPair('reydarfjordur',other)).toBe(false);
 });
 it.each([false,true])("reverse=%s: pure R1 Selfoss path retains98.795km alternative without local detour",reverse=>{
 const from=reverse?'selfoss':'reydarfjordur',to=reverse?'reydarfjordur':'selfoss',o=resolveReydarfjordurOptions(from,to),g=resolveReydarfjordurGeometry(from,to,o.default,o);expect(o.offered).toHaveLength(2);const diff=o.candidates.get(o.offered[1]).lengthM-g.lengthM;expect(diff).toBeGreaterThan(98000);expect(diff).toBeLessThanOrEqual(100000);expect(g.components).toHaveLength(1);expect(g.components[0].tier).toBe(2);expect(g.allSlices.some(s=>[2812,2831,2864,2799,2834,2722].includes(s.sourceId))).toBe(false);
 });
 it("rejects invalid, excluded and mismatched requests before upstream",async()=>{
 const fetch=vi.fn();vi.stubGlobal('fetch',fetch);const o=resolveReydarfjordurOptions('reydarfjordur','egilsstadir');
 for(const option of ['wrong','reydarfjordur:akureyri:via-holtavorduheidi',o.default]){const r=res();await dataHandler({method:'GET',query:{from:'reydarfjordur',to:'egilsstadir',option,geometryId:'wrong'}},r);expect(r.statusCode).toBe(400);}expect(fetch).not.toHaveBeenCalled();
 });

 it.each(pairs)("%s → %s: real geometry API, points, labels, seams and global100km",async(from,to)=>{
 const o=resolveReydarfjordurOptions(from,to),r=res();await geometryHandler({method:'GET',query:{from,to}},r);
 expect(r.statusCode).toBe(200);expect(r.body.status).toBe('geometry_only');expect(r.body.selectedOption).toBe(o.default);
 expect(classifyWinterRouteGeometryResponse({httpStatus:200,payload:r.body,applied:{from,to}}).outcome).toBe('geometry_only');
 const missing={...r.body};delete missing.reydarfjordurVersion;expect(classifyWinterRouteGeometryResponse({httpStatus:200,payload:missing,applied:{from,to}}).outcome).toBe('error');
 const min=Math.min(...[...o.candidates.values()].map(g=>g.lengthM)),seen=new Set();
 for(const option of o.offered){expect(isValidReydarfjordurOption(option)).toBe(true);const requested=res();await geometryHandler({method:'GET',query:{from,to,option}},requested);expect(requested.body.selectedOption).toBe(option);expect(classifyWinterRouteGeometryResponse({httpStatus:200,payload:requested.body,applied:{from,to,option}}).outcome).toBe('geometry_only');
 const key=winterRouteOptionLabelKey(option);expect(key).not.toBe('winterRouteOptionGeneric');expect(translations.is[key]).toBeTruthy();expect(translations.en[key]).toBeTruthy();expect(translations.en[key]).not.toBe('Via Reydarfjordur');
 const g=resolveReydarfjordurGeometry(from,to,option,o);expect(g.ok).toBe(true);expect(g.lengthM-min).toBeLessThanOrEqual(100000);expect(from==='reydarfjordur'?g.pointIds[0]:g.pointIds.at(-1)).toBe('reydarfjordur-route');
 const fingerprint=JSON.stringify(g.coordinates);expect(seen.has(fingerprint)).toBe(false);seen.add(fingerprint);
 for(let i=1;i<g.allSlices.length;i++){const a=g.allSlices[i-1].toXY,b=g.allSlices[i].fromXY;if(a&&b)expect(Math.hypot(a.x-b.x,a.y-b.y)).toBeLessThanOrEqual(.005);}
 const edges=new Set();for(let i=1;i<g.coordinates.length;i++){const a=g.coordinates[i-1],b=g.coordinates[i];if(a.x===b.x&&a.y===b.y)continue;const k=[`${a.x}|${a.y}`,`${b.x}|${b.y}`].sort().join('~');expect(edges.has(k)).toBe(false);edges.add(k);}
 const points=reydarfjordurForecastPoints(g.pointIds,from,to);for(const p of points)expect(g.coordinates.some(v=>v.x===p.nativeX&&v.y===p.nativeY)).toBe(true);const ep=reydarfjordurForecastPoint(['eskifjordur','neskaupstadur'].includes(from==='reydarfjordur'?to:from));expect(points.filter(p=>p.nativeX===ep.nativeX&&p.nativeY===ep.nativeY)).toHaveLength(1);
 expect(g.allSlices.some(s=>[3279].includes(s.sourceId))).toBe(false);
 const localPair=from==='neskaupstadur'||to==='neskaupstadur';expect(g.allSlices.some(s=>s.sourceId===2722)).toBe(localPair);expect(g.pointIds.includes('neskaupstadur-route')).toBe(localPair);if(!localPair){expect(translations.is[key]).not.toContain('Norðfjarðargöng');expect(translations.en[key]).not.toContain('Norðfjarðargöng');}
 expect(g.pointIds.includes('thorshofn-route')).toBe(g.coordinates.some(v=>v.x===665452.7800059647&&v.y===637750.8617147706));expect(g.pointIds.includes('raufarhofn-route')).toBe(g.coordinates.some(v=>v.x===636149.2197974474&&v.y===664463.9519105512));expect(g.pointIds.includes('kopasker-route')).toBe(g.coordinates.some(v=>v.x===614814.1598484402&&v.y===647447.7818656634));expect(g.pointIds.includes('husavik-route')).toBe(g.coordinates.some(v=>v.x===574827.1801499414&&v.y===616080.2014150918));expect(g.pointIds.includes('olafsfjordur-route')).toBe(from==='olafsfjordur'||to==='olafsfjordur');expect(g.pointIds.includes('siglufjordur-route')).toBe(from==='siglufjordur'||to==='siglufjordur');
 if(from==='bildudalur'||to==='bildudalur'){expect(g.pointIds.includes('halfdan-route')).toBe(option.includes(':halfdan:'));expect(g.pointIds.includes('bildudalsvegur-route')).toBe(option.includes(':airport63:'));}
 if(!g.idButurList.includes(907000037))expect(g.pointIds.some(id=>id.startsWith('throskuldar-'))).toBe(false);if(!g.idButurList.includes(907010037))expect(g.pointIds).not.toContain('road68-route-point');
 }
 expect(o.candidates.get(o.default).lengthM).toBe(min);
 },30000);
 it.each([
 ...['eskifjordur','neskaupstadur','egilsstadir','reykjavik-raudavatn','kopasker','vopnafjordur','husavik','stykkisholmur'].flatMap(other=>[false,true].map(reverseFirst=>[other,reverseFirst,null])),
 ...resolveReydarfjordurOptions('reydarfjordur','bildudalur').offered.flatMap(option=>[false,true].map(reverseFirst=>['bildudalur',reverseFirst,option]))
 ])("%s reverse-first=%s option=%s: marked weather, cache and display",async(other,reverseFirst,onlyOption)=>{
 const oldKey=process.env.OPEN_METEO_API_KEY;process.env.OPEN_METEO_API_KEY='test-key';
 try{
 const fetch=markedFetch();vi.stubGlobal('fetch',fetch);
 {__resetWinterRouteCacheForTests();const order=[['reydarfjordur',other],[other,'reydarfjordur']];if(reverseFirst)order.reverse();for(const [from,to]of order){const o=resolveReydarfjordurOptions(from,to);for(const option of onlyOption?[onlyOption]:o.offered){expect(o.offered).toContain(option);const g=resolveReydarfjordurGeometry(from,to,option,o);for(let repeat=0;repeat<2;repeat++){const before=fetch.mock.calls.length,r=res();await dataHandler({method:'GET',query:{from,to,option,geometryId:g.geometryId}},r);expect(r.statusCode).toBe(200);expect(r.body.reydarfjordurVersion).toBe(g.reydarfjordurVersion);expect(r.body.forecast.available).toBe(true);if(repeat)expect(fetch.mock.calls.length).toBe(before);expect(r.body.forecast.points.map(p=>p.id)).toEqual(g.pointIds);for(const p of r.body.forecast.points){expect(p.returnedLatitude).toBeCloseTo(p.requestedLat,5);expect(p.returnedLongitude).toBeCloseTo(p.requestedLon,5);expect(p.elevation).toBeCloseTo(p.requestedLat*10,3);if(p.id==='reydarfjordur-route'){const def=reydarfjordurForecastPoint(['eskifjordur','neskaupstadur'].includes(other));expect(p.requestedLat).toBe(def.lat);expect(p.requestedLon).toBe(def.lon);expect(p.series.temperature_2m[0]).toBe(def.lat-60);expect(p.routeZ).toBeNull();expect(p.elevation).not.toBe(p.routeZ);}expect(p.series.temperature_2m[0]).toBeCloseTo(p.requestedLat-60,5);}}}}}
 }finally{if(oldKey===undefined)delete process.env.OPEN_METEO_API_KEY;else process.env.OPEN_METEO_API_KEY=oldKey;}
 },30000);
 it.each([false,true])("localFirst=%s: local/ring cache identity preserves the exact endpoint representation",async localFirst=>{
 const oldKey=process.env.OPEN_METEO_API_KEY;process.env.OPEN_METEO_API_KEY='test-key';vi.stubGlobal('fetch',markedFetch());
 try{const order=localFirst?['eskifjordur','egilsstadir','neskaupstadur']:['egilsstadir','neskaupstadur','eskifjordur'];for(const other of [...order,...order])for(const [from,to]of [['reydarfjordur',other],[other,'reydarfjordur']]){const o=resolveReydarfjordurOptions(from,to),g=resolveReydarfjordurGeometry(from,to,o.default,o),r=res();await dataHandler({method:'GET',query:{from,to,option:o.default,geometryId:g.geometryId}},r);expect(r.statusCode).toBe(200);expect(r.body.reydarfjordurVersion).toBe(g.reydarfjordurVersion);const points=r.body.forecast.points.filter(p=>p.id==='reydarfjordur-route'),def=reydarfjordurForecastPoint(other!=='egilsstadir');expect(points).toHaveLength(1);expect(points[0].requestedLat).toBe(def.lat);expect(points[0].requestedLon).toBe(def.lon);expect(points[0].series.temperature_2m[0]).toBe(def.lat-60);expect(points[0].routeZ).toBeNull();}}
 finally{if(oldKey===undefined)delete process.env.OPEN_METEO_API_KEY;else process.env.OPEN_METEO_API_KEY=oldKey;}
 },30000);
});
