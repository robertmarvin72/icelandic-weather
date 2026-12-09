// @vitest-environment node
import {describe,it,expect,vi,afterEach} from "vitest";
import fs from "node:fs";
import crypto from "node:crypto";
import {WINTER_ROUTE_PLACES} from "../../../src/lib/winterRoutePlaces.js";
import {faskrudsfjordurEndpoint,faskrudsfjordurForecastPoint} from "./faskrudsfjordurEndpoint.js";
import {reydarfjordurForecastPoint as intermediateReydPoint} from "./reydarfjordurEndpoint.js";
import {loadGeometryDataset} from "./geometryDataset.js";
import {isFaskrudsfjordurPair,isValidFaskrudsfjordurOption,resolveFaskrudsfjordurOptions,resolveFaskrudsfjordurGeometry,faskrudsfjordurForecastPoints} from "./faskrudsfjordurNetworkRoute.js";
import {isFaskrudsfjordurPair as clientPair,identityKindFor} from "../../../src/pages/winterRoutePairClassification.js";
import {classifyWinterRouteGeometryResponse,winterRouteOptionLabelKey} from "../../../src/lib/winterRouteGeometryResponse.js";
import {winterRouteTranslations as translations} from "../../../src/i18n/translations.winterRoute.js";
import geometryHandler from "../../winter-route-geometry.js";
import dataHandler from "../../winter-route-data.js";
import {__resetWinterRouteCacheForTests} from "./cache.js";
import {computeForecastWindow} from "./forecastFetch.js";
const others=WINTER_ROUTE_PLACES.filter(p=>isFaskrudsfjordurPair('faskrudsfjordur',p.id)).map(p=>p.id);
const pairs=others.flatMap(id=>[['faskrudsfjordur',id],[id,'faskrudsfjordur']]);
function res(){return {statusCode:200,setHeader(){},status(n){this.statusCode=n;return this;},json(b){this.body=b;return this;},end(){}};}
afterEach(()=>{vi.unstubAllGlobals();__resetWinterRouteCacheForTests();});
function markedFetch(){return vi.fn(async input=>{const u=new URL(String(input));let body=[];if(!u.href.includes('faerdpunktar')&&!u.href.includes('faerd2017_1')){const lats=u.searchParams.get('latitude').split(',').map(Number),lons=u.searchParams.get('longitude').split(',').map(Number),hours=computeForecastWindow().expectedHours;body=lats.map((lat,i)=>({latitude:lat,longitude:lons[i],elevation:lat*10,utc_offset_seconds:0,hourly_units:{temperature_2m:'°C',wind_speed_10m:'m/s',wind_gusts_10m:'m/s',precipitation:'mm',weather_code:'wmo code'},hourly:{time:hours,temperature_2m:hours.map(()=>lat-60),wind_speed_10m:hours.map(()=>1),wind_gusts_10m:hours.map(()=>2),precipitation:hours.map(()=>0),weather_code:hours.map(()=>0)}}));}return {ok:true,text:async()=>JSON.stringify(body)};});}
describe("Fáskrúðsfjörður network",()=>{
 it("retains selected2536END and preserves distinct geometry Z at the3843 alias",()=>{
 const ds=loadGeometryDataset(),p=faskrudsfjordurForecastPoint(),v=faskrudsfjordurEndpoint(ds),selection=JSON.parse(fs.readFileSync('server_data/winter-route-approach-selections.json')).selections.faskrudsfjordur;expect([v.x,v.y]).toEqual(selection.native_xy);expect(p).toMatchObject({sourceId:2536,vertexIndex:2,objectid:627,tier:2,nativeX:733763.5297,nativeY:501861.908,nativeZ:null});const alias=ds.lines.find(l=>l.sourceId===3843).vertices[0];expect([alias.x,alias.y]).toEqual([v.x,v.y]);expect(alias.z).toBe(3.845);expect(ds.lines.find(l=>l.sourceId===2536).vertices.at(-1).z).toBe(0);
 const source=ds.sources.find(s=>s.file.endsWith('wfs-vegnr1-all.json')),raw=fs.readFileSync(source.file);expect(crypto.createHash('sha256').update(raw).digest('hex')).toBe(source.sha256);const features=JSON.parse(raw).features,selected=features.find(f=>f.properties.IDFERILL===2536&&f.properties.OBJECTID===5271&&f.properties.NAKVAEMNIFERLIS===-1),retained=features.find(f=>f.properties.IDFERILL===2536&&f.properties.OBJECTID===627&&f.properties.NAKVAEMNIFERLIS===2);expect(selected.geometry.coordinates).toHaveLength(69);expect(retained.geometry.coordinates).toHaveLength(3);expect(selected.geometry.coordinates.at(-1)).toEqual([v.x,v.y,0]);expect(retained.geometry.coordinates.at(-1)).toEqual(selected.geometry.coordinates.at(-1));expect(p.lat).toBe(selection.wgs84.latitude);expect(p.lon).toBe(selection.wgs84.longitude);expect(ds.datasetVersion).toBe('f64c379cd8d029922c705bb14a9fa61b0f340358aa29235a7bf4cd639858f92a');
 });
 it.each(['reydarfjordur','eskifjordur','neskaupstadur'].flatMap(other=>[false,true].map(reverse=>[other,reverse])))("%s reverse=%s: R1 endpoint and joined native intermediate point",(other,reverse)=>{
 const from=reverse?other:'faskrudsfjordur',to=reverse?'faskrudsfjordur':other,o=resolveFaskrudsfjordurOptions(from,to),g=resolveFaskrudsfjordurGeometry(from,to,o.default,o),p=faskrudsfjordurForecastPoint();expect(o.offered).toEqual([`faskrudsfjordur:${other}:uncut`]);expect(g.lengthM).toBeCloseTo(other==='reydarfjordur'?16185.096512584698:other==='eskifjordur'?(reverse?33313.231393716356:33316.05449346001):(reverse?51849.282122681114:51852.105222424754),5);const end=reverse?g.coordinates.at(-1):g.coordinates[0];expect([end.x,end.y]).toEqual([p.nativeX,p.nativeY]);expect(g.components.length).toBe(other==='reydarfjordur'?1:2);
 const rp=intermediateReydPoint(reverse&&other!=='reydarfjordur');expect(g.coordinates.some(v=>v.x===rp.nativeX&&v.y===rp.nativeY)).toBe(true);expect(g.pointIds.filter(id=>id==='reydarfjordur-route')).toHaveLength(1);expect(g.allSlices.some(s=>s.sourceId===2722)).toBe(other==='neskaupstadur');expect(g.allSlices.some(s=>s.sourceId===2834)).toBe(other==='eskifjordur');const circle=g.allSlices.filter(s=>s.sourceId===2831);expect(circle.every(s=>s.direction==='forward')).toBe(true);
 });
 it("classifies all80 directions and excludes same-place/Vík/unknown",()=>{
 expect(pairs).toHaveLength(80);for(const [from,to]of pairs){expect(clientPair(from,to)).toBe(true);expect(identityKindFor(from,to)).toBe('faskrudsfjordur');}
 for(const other of ['faskrudsfjordur','vik','unknown','djupivogur'])expect(isFaskrudsfjordurPair('faskrudsfjordur',other)).toBe(false);
 });
 it.each([false,true])("reverse=%s: Selfoss offers one and excludes the131km-longer alternative",reverse=>{
 const from=reverse?'selfoss':'faskrudsfjordur',to=reverse?'faskrudsfjordur':'selfoss',o=resolveFaskrudsfjordurOptions(from,to);expect(o.offered).toEqual(['faskrudsfjordur:akureyri:via-akureyri']);const longer='faskrudsfjordur:akureyri:via-holtavorduheidi',delta=o.candidates.get(longer).lengthM-o.candidates.get(o.default).lengthM;expect(delta).toBeGreaterThan(131000);expect(resolveFaskrudsfjordurGeometry(from,to,longer,o)).toMatchObject({ok:false,reason:'option_outside_distance_limit'});
 });
 it.each(['olafsvik','stykkisholmur','grundarfjordur'].flatMap(other=>[false,true].map(reverse=>[other,reverse])))("%s reverse=%s: both western ring directions evaluated before full-route100km",(other,reverse)=>{
 const from=reverse?other:'faskrudsfjordur',to=reverse?'faskrudsfjordur':other,o=resolveFaskrudsfjordurOptions(from,to),longer='faskrudsfjordur:akureyri:via-vegamot:uncut';expect(o.offered).toHaveLength(other==='olafsvik'?3:2);expect(o.candidates.has(longer)).toBe(true);
 const delta=o.candidates.get(longer).lengthM-o.candidates.get(o.default).lengthM;expect(o.offered.includes(longer)).toBe(other==='olafsvik');if(other==='olafsvik'){expect(delta).toBeGreaterThan(92000);expect(delta).toBeLessThanOrEqual(100000);const g=resolveFaskrudsfjordurGeometry(from,to,longer,o);expect(g.pointIds).toContain('selfoss-route');expect(g.pointIds).not.toContain('akureyri-route');expect(g.lengthM).toBeCloseTo(reverse?806487.5387231272:806432.0816431169,4);const north=resolveFaskrudsfjordurGeometry(from,to,'faskrudsfjordur:akureyri:via-vegamot:n-cut',o);expect(north.pointIds).toContain('akureyri-route');expect(translations.en[winterRouteOptionLabelKey(longer)]).toContain('southern');}else expect(delta).toBeGreaterThan(100000);
 });
 it("rejects invalid, excluded and mismatched requests before upstream",async()=>{
 const fetch=vi.fn();vi.stubGlobal('fetch',fetch);const o=resolveFaskrudsfjordurOptions('faskrudsfjordur','egilsstadir');
 for(const option of ['wrong','faskrudsfjordur:akureyri:via-holtavorduheidi',o.default]){const r=res();await dataHandler({method:'GET',query:{from:'faskrudsfjordur',to:'egilsstadir',option,geometryId:'wrong'}},r);expect(r.statusCode).toBe(400);}expect(fetch).not.toHaveBeenCalled();
 });

 it.each(pairs)("%s → %s: real geometry API, points, labels, seams and global100km",async(from,to)=>{
 const o=resolveFaskrudsfjordurOptions(from,to),r=res();await geometryHandler({method:'GET',query:{from,to}},r);
 expect(r.statusCode).toBe(200);expect(r.body.status).toBe('geometry_only');expect(r.body.selectedOption).toBe(o.default);
 expect(classifyWinterRouteGeometryResponse({httpStatus:200,payload:r.body,applied:{from,to}}).outcome).toBe('geometry_only');
 const missing={...r.body};delete missing.faskrudsfjordurVersion;expect(classifyWinterRouteGeometryResponse({httpStatus:200,payload:missing,applied:{from,to}}).outcome).toBe('error');
 const min=Math.min(...[...o.candidates.values()].map(g=>g.lengthM)),seen=new Set();
 for(const option of o.offered){expect(isValidFaskrudsfjordurOption(option)).toBe(true);const requested=res();await geometryHandler({method:'GET',query:{from,to,option}},requested);expect(requested.body.selectedOption).toBe(option);expect(classifyWinterRouteGeometryResponse({httpStatus:200,payload:requested.body,applied:{from,to,option}}).outcome).toBe('geometry_only');
 const key=winterRouteOptionLabelKey(option);expect(key).not.toBe('winterRouteOptionGeneric');expect(translations.is[key]).toBeTruthy();expect(translations.en[key]).toBeTruthy();expect(translations.en[key]).not.toBe('Via Faskrudsfjordur');
 const g=resolveFaskrudsfjordurGeometry(from,to,option,o);expect(g.ok).toBe(true);expect(g.lengthM-min).toBeLessThanOrEqual(100000);expect(from==='faskrudsfjordur'?g.pointIds[0]:g.pointIds.at(-1)).toBe('faskrudsfjordur-route');
 const fingerprint=JSON.stringify(g.coordinates);expect(seen.has(fingerprint)).toBe(false);seen.add(fingerprint);
 for(let i=1;i<g.allSlices.length;i++){const a=g.allSlices[i-1].toXY,b=g.allSlices[i].fromXY;if(a&&b)expect(Math.hypot(a.x-b.x,a.y-b.y)).toBeLessThanOrEqual(.005);}
 const edges=new Set();for(let i=1;i<g.coordinates.length;i++){const a=g.coordinates[i-1],b=g.coordinates[i];if(a.x===b.x&&a.y===b.y)continue;const k=[`${a.x}|${a.y}`,`${b.x}|${b.y}`].sort().join('~');expect(edges.has(k)).toBe(false);edges.add(k);}
 const points=faskrudsfjordurForecastPoints(g.pointIds,from,to);for(const p of points)expect(g.coordinates.some(v=>v.x===p.nativeX&&v.y===p.nativeY)).toBe(true);const ep=faskrudsfjordurForecastPoint();expect(points.filter(p=>p.nativeX===ep.nativeX&&p.nativeY===ep.nativeY)).toHaveLength(1);
 expect(g.allSlices.some(s=>[3279].includes(s.sourceId))).toBe(false);
 const localPair=from==='neskaupstadur'||to==='neskaupstadur';expect(g.allSlices.some(s=>s.sourceId===2722)).toBe(localPair);expect(g.pointIds.includes('neskaupstadur-route')).toBe(localPair);if(!localPair){expect(translations.is[key]).not.toContain('Norðfjarðargöng');expect(translations.en[key]).not.toContain('Norðfjarðargöng');}
 expect(g.pointIds.includes('thorshofn-route')).toBe(g.coordinates.some(v=>v.x===665452.7800059647&&v.y===637750.8617147706));expect(g.pointIds.includes('raufarhofn-route')).toBe(g.coordinates.some(v=>v.x===636149.2197974474&&v.y===664463.9519105512));expect(g.pointIds.includes('kopasker-route')).toBe(g.coordinates.some(v=>v.x===614814.1598484402&&v.y===647447.7818656634));expect(g.pointIds.includes('husavik-route')).toBe(g.coordinates.some(v=>v.x===574827.1801499414&&v.y===616080.2014150918));expect(g.pointIds.includes('olafsfjordur-route')).toBe(from==='olafsfjordur'||to==='olafsfjordur');expect(g.pointIds.includes('siglufjordur-route')).toBe(from==='siglufjordur'||to==='siglufjordur');
 if(from==='bildudalur'||to==='bildudalur'){expect(g.pointIds.includes('halfdan-route')).toBe(option.includes(':halfdan:'));expect(g.pointIds.includes('bildudalsvegur-route')).toBe(option.includes(':airport63:'));}
 if(!g.idButurList.includes(907000037))expect(g.pointIds.some(id=>id.startsWith('throskuldar-'))).toBe(false);if(!g.idButurList.includes(907010037))expect(g.pointIds).not.toContain('road68-route-point');
 }
 expect(o.candidates.get(o.default).lengthM).toBe(min);
 },30000);
 it.each([
 ...['reydarfjordur','eskifjordur','neskaupstadur','egilsstadir','reykjavik-raudavatn','kopasker','vopnafjordur','husavik','stykkisholmur'].flatMap(other=>[false,true].map(reverseFirst=>[other,reverseFirst,null])),
 ...resolveFaskrudsfjordurOptions('faskrudsfjordur','olafsvik').offered.flatMap(option=>[false,true].map(reverseFirst=>['olafsvik',reverseFirst,option])),
 ...resolveFaskrudsfjordurOptions('faskrudsfjordur','bildudalur').offered.flatMap(option=>[false,true].map(reverseFirst=>['bildudalur',reverseFirst,option]))
 ])("%s reverse-first=%s option=%s: marked weather, cache and display",async(other,reverseFirst,onlyOption)=>{
 const oldKey=process.env.OPEN_METEO_API_KEY;process.env.OPEN_METEO_API_KEY='test-key';
 try{
 const fetch=markedFetch();vi.stubGlobal('fetch',fetch);
 {__resetWinterRouteCacheForTests();const order=[['faskrudsfjordur',other],[other,'faskrudsfjordur']];if(reverseFirst)order.reverse();for(const [from,to]of order){const o=resolveFaskrudsfjordurOptions(from,to);for(const option of onlyOption?[onlyOption]:o.offered){expect(o.offered).toContain(option);const g=resolveFaskrudsfjordurGeometry(from,to,option,o);for(let repeat=0;repeat<2;repeat++){const before=fetch.mock.calls.length,r=res();await dataHandler({method:'GET',query:{from,to,option,geometryId:g.geometryId}},r);expect(r.statusCode).toBe(200);expect(r.body.faskrudsfjordurVersion).toBe(g.faskrudsfjordurVersion);expect(r.body.forecast.available).toBe(true);if(repeat)expect(fetch.mock.calls.length).toBe(before);expect(r.body.forecast.points.map(p=>p.id)).toEqual(g.pointIds);for(const p of r.body.forecast.points){expect(p.returnedLatitude).toBeCloseTo(p.requestedLat,5);expect(p.returnedLongitude).toBeCloseTo(p.requestedLon,5);expect(p.elevation).toBeCloseTo(p.requestedLat*10,3);if(p.id==='faskrudsfjordur-route'){const def=faskrudsfjordurForecastPoint();expect(p.requestedLat).toBe(def.lat);expect(p.requestedLon).toBe(def.lon);expect(p.series.temperature_2m[0]).toBe(def.lat-60);expect(p.routeZ).toBeNull();expect(p.elevation).not.toBe(p.routeZ);}if(p.id==='reydarfjordur-route'){const rp=intermediateReydPoint(['eskifjordur','neskaupstadur'].includes(from));expect(p.requestedLat).toBe(rp.lat);expect(p.requestedLon).toBe(rp.lon);expect(p.series.temperature_2m[0]).toBe(rp.lat-60);}expect(p.series.temperature_2m[0]).toBeCloseTo(p.requestedLat-60,5);}}}}}
 }finally{if(oldKey===undefined)delete process.env.OPEN_METEO_API_KEY;else process.env.OPEN_METEO_API_KEY=oldKey;}
 },30000);
 it.each([false,true])("localFirst=%s: local/ring cache identity preserves the exact endpoint representation",async localFirst=>{
 const oldKey=process.env.OPEN_METEO_API_KEY;process.env.OPEN_METEO_API_KEY='test-key';vi.stubGlobal('fetch',markedFetch());
 try{const order=localFirst?['eskifjordur','egilsstadir','neskaupstadur']:['egilsstadir','neskaupstadur','eskifjordur'];for(const other of [...order,...order])for(const [from,to]of [['faskrudsfjordur',other],[other,'faskrudsfjordur']]){const o=resolveFaskrudsfjordurOptions(from,to),g=resolveFaskrudsfjordurGeometry(from,to,o.default,o),r=res();await dataHandler({method:'GET',query:{from,to,option:o.default,geometryId:g.geometryId}},r);expect(r.statusCode).toBe(200);expect(r.body.faskrudsfjordurVersion).toBe(g.faskrudsfjordurVersion);const points=r.body.forecast.points.filter(p=>p.id==='faskrudsfjordur-route'),def=faskrudsfjordurForecastPoint(other!=='egilsstadir');expect(points).toHaveLength(1);expect(points[0].requestedLat).toBe(def.lat);expect(points[0].requestedLon).toBe(def.lon);expect(points[0].series.temperature_2m[0]).toBe(def.lat-60);expect(points[0].routeZ).toBeNull();const rp=intermediateReydPoint(['eskifjordur','neskaupstadur'].includes(from)),intermediate=r.body.forecast.points.filter(p=>p.id==='reydarfjordur-route');expect(intermediate).toHaveLength(1);expect(intermediate[0].requestedLat).toBe(rp.lat);expect(intermediate[0].requestedLon).toBe(rp.lon);expect(intermediate[0].series.temperature_2m[0]).toBe(rp.lat-60);}}
 finally{if(oldKey===undefined)delete process.env.OPEN_METEO_API_KEY;else process.env.OPEN_METEO_API_KEY=oldKey;}
 },30000);
});
