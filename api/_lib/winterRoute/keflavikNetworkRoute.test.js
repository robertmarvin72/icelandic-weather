// @vitest-environment node
import {describe,it,expect,vi,afterEach} from "vitest";
import fs from "node:fs";
import crypto from "node:crypto";

import {WINTER_ROUTE_PLACES} from "../../../src/lib/winterRoutePlaces.js";
import {loadKeflavikRegionDataset,keflavikForecastPoint} from "./keflavikEndpoint.js";
import {reydarfjordurForecastPoint as intermediateReydPoint} from "./reydarfjordurEndpoint.js";
import {loadOlafsfjordurRegionDataset} from "./olafsfjordurRegionDataset.js";
import {loadSiglufjordurRegionDataset} from "./siglufjordurRegionDataset.js";

import {isKeflavikPair,isValidKeflavikOption,resolveKeflavikOptions,resolveKeflavikGeometry,keflavikForecastPoints} from "./keflavikNetworkRoute.js";
import {isKeflavikPair as clientPair,identityKindFor} from "../../../src/pages/winterRoutePairClassification.js";
import {classifyWinterRouteGeometryResponse,winterRouteOptionLabelKey} from "../../../src/lib/winterRouteGeometryResponse.js";
import {winterRouteTranslations as translations} from "../../../src/i18n/translations.winterRoute.js";
import geometryHandler from "../../winter-route-geometry.js";
import dataHandler from "../../winter-route-data.js";
import {__resetWinterRouteCacheForTests} from "./cache.js";
import {computeForecastWindow} from "./forecastFetch.js";
const others=WINTER_ROUTE_PLACES.filter(p=>isKeflavikPair('keflavik',p.id)).map(p=>p.id);
const pairs=others.flatMap(id=>[['keflavik',id],[id,'keflavik']]);
function res(){return {statusCode:200,setHeader(){},status(n){this.statusCode=n;return this;},json(b){this.body=b;return this;},end(){}};}
afterEach(()=>{vi.unstubAllGlobals();__resetWinterRouteCacheForTests();});
function markedFetch(){return vi.fn(async input=>{const u=new URL(String(input));let body=[];if(!u.href.includes('faerdpunktar')&&!u.href.includes('faerd2017_1')){const lats=u.searchParams.get('latitude').split(',').map(Number),lons=u.searchParams.get('longitude').split(',').map(Number),hours=computeForecastWindow().expectedHours;body=lats.map((lat,i)=>({latitude:lat,longitude:lons[i],elevation:lat*10,utc_offset_seconds:0,hourly_units:{temperature_2m:'°C',wind_speed_10m:'m/s',wind_gusts_10m:'m/s',precipitation:'mm',weather_code:'wmo code'},hourly:{time:hours,temperature_2m:hours.map(()=>lat-60),wind_speed_10m:hours.map(()=>1),wind_gusts_10m:hours.map(()=>2),precipitation:hours.map(()=>0),weather_code:hours.map(()=>0)}}));}return {ok:true,text:async()=>JSON.stringify(body)};});}
describe("Keflavik network",()=>{
 it("preserves selected25926START, source hashes, normalized source tiers and null Z",()=>{
 const r=loadKeflavikRegionDataset(),p=keflavikForecastPoint(),sel=JSON.parse(fs.readFileSync('server_data/winter-route-approach-selections.json')).selections.keflavik;expect(p).toMatchObject({sourceId:25926,vertexIndex:0,objectid:3341,sourceTier:0,nativeZ:null,lat:63.99694042,lon:-22.58882575});expect(sel.source.idferill).toBe(25926);for(const source of r.sources)expect(crypto.createHash('sha256').update(fs.readFileSync(source.file)).digest('hex')).toBe(source.sha256);const raw=JSON.parse(fs.readFileSync(sel.source.file)).features.find(f=>f.properties.IDFERILL===25926);expect(raw.geometry.coordinates[0]).toEqual([p.lon,p.lat,0]);expect(JSON.parse(fs.readFileSync('server_data/winter-route-approach-selections.json')).selections['keflavikurflugvollur-kef'].wgs84).not.toEqual(sel.wgs84);
 });
 it("retains every acquired native source vertex and marks synthetic gaps without road identifiers",()=>{
 const r=loadKeflavikRegionDataset(),raw=JSON.parse(fs.readFileSync(r.sources.find(s=>s.file.includes('bounded-native')).file)),by=new Map(raw.features.map(f=>[f.properties.IDFERILL,f]));for(const line of r.lines){if(line.sourceId<0){expect(line.idbutur).toBeNull();expect(line.estimated).toBe(true);expect(line.evidenceRef).toMatch(/^owner-authorized:/);continue;}if(line.sourceTier===-1){const f=by.get(line.sourceId);expect(f.properties.OBJECTID).toBe(line.objectid);expect(line.vertices.map(v=>[v.x,v.y,v.z])).toEqual(f.geometry.coordinates);}}
 const gap=r.lines.find(l=>l.evidenceRef==='owner-authorized:keflavik-10285end-10288end');expect(gap.vertices.map(v=>[v.x,v.y])).toEqual([(()=>{const v=by.get(10285).geometry.coordinates.at(-1);return {x:v[0],y:v[1]};})(),r.lines.find(l=>l.sourceId===10288).vertices.at(-1)].map(v=>[v.x,v.y]));expect(r.policy.rules.find(x=>x.sourceId===gap.sourceId).direction).toBe('forward');
 });
 it.each([false,true])("reverse=%s: short Hafnarfjordur approach, authorized gap and10288reverse only",reverse=>{
 const from=reverse?'hafnarfjordur':'keflavik',to=reverse?'keflavik':'hafnarfjordur',o=resolveKeflavikOptions(from,to),g=resolveKeflavikGeometry(from,to,o.default,o);expect(g.lengthM/1000).toBeCloseTo(reverse?38.175429:37.617748,4);expect(g.allSlices.some(s=>s.sourceId===3073)).toBe(false);expect(g.allSlices.some(s=>s.sourceId===10288)).toBe(reverse);const r=loadKeflavikRegionDataset();const gap=r.lines.find(l=>l.evidenceRef==='owner-authorized:keflavik-10285end-10288end');expect(g.allSlices.some(s=>s.sourceId===gap.sourceId)).toBe(reverse);if(reverse){const slice=g.allSlices.find(s=>s.sourceId===10288);expect(slice.direction).toBe('reverse');const c=g.allSlices.find(s=>s.sourceId===gap.sourceId);expect(c.idbutur).toBeNull();expect(c.lengthM).toBeCloseTo(29.4465430908,6);}for(const slice of g.allSlices)if(slice.sourceId>0){const l=r.lines.find(l=>l.sourceId===slice.sourceId);expect([3,4]).not.toContain(l.veghluti);if(l.veghluti===5)expect(slice.direction).toBe('forward');}const points=keflavikForecastPoints(g.pointIds,from,to);expect(points.find(p=>p.id==='hafnarfjordur-town-route').nativeZ).toBeNull();expect(g.pointIds.filter(p=>p==='keflavik-town-route')).toHaveLength(1);
 });
 it.each(['laugarvatn','fludir','thorlakshofn','kopavogur'].flatMap(other=>[false,true].map(reverse=>[other,reverse])))("%s reverse=%s retains partner endpoint and bounded approach",(other,reverse)=>{const from=reverse?other:'keflavik',to=reverse?'keflavik':other,o=resolveKeflavikOptions(from,to),g=resolveKeflavikGeometry(from,to,o.default,o);expect(g.ok).toBe(true);if(other==='kopavogur')expect(g.lengthM/1000).toBeCloseTo(reverse?41.852455:41.854168,4);for(const id of other==='laugarvatn'?[2094,2112,2113,3257]:other==='fludir'?[3135,3385,3201,2872,3229]:other==='thorlakshofn'?[2310,2159,2280]:[3073])expect(g.allSlices.some(s=>s.sourceId===id)).toBe(true);expect(g.pointIds).toContain(other+'-town-route');});
 it("classifies106directions and excludes same-place/Vík/unknown",()=>{expect(pairs).toHaveLength(106);for(const [from,to]of pairs){expect(clientPair(from,to)).toBe(true);expect(identityKindFor(from,to)).toBe('keflavik');}for(const other of ['keflavik','vik','unknown'])expect(isKeflavikPair('keflavik',other)).toBe(false);});
 it.each(['stykkisholmur','grundarfjordur','olafsvik','selfoss','reykjavik-raudavatn'].flatMap(other=>[false,true].map(reverse=>[other,reverse])))("%s reverse=%s full-route global100km",(other,reverse)=>{
 const from=reverse?other:'keflavik',to=reverse?'keflavik':other,o=resolveKeflavikOptions(from,to);expect(o.offered).toHaveLength(['stykkisholmur','grundarfjordur','olafsvik'].includes(other)?2:1);const min=o.candidates.get(o.default).lengthM;for(const [id,g]of o.candidates)if(o.offered.includes(id))expect(g.lengthM-min).toBeLessThanOrEqual(100000);else expect(g.lengthM-min).toBeGreaterThan(100000);
 });
 it("labels distinguish north/south for Egilsstadir and avoid false Ring Road directions for west corridors",()=>{
 for(const lang of ['en','is']){const labels=resolveKeflavikOptions('keflavik','egilsstadir').offered.map(id=>translations[lang][winterRouteOptionLabelKey(id)]);expect(labels.some(s=>/Northern|Norður/.test(s))).toBe(true);expect(labels.some(s=>/Southern|Suður/.test(s))).toBe(true);for(const id of ['keflavik:akureyri:via-vegamot:uncut','keflavik:akureyri:via-skogarstrond:uncut'])expect(translations[lang][winterRouteOptionLabelKey(id)]).not.toMatch(/northern|southern|norður|suður/);}
 });
 it("rejects excluded full-circle options and malformed geometry options without upstream",async()=>{
 const fetch=vi.fn();vi.stubGlobal('fetch',fetch);const from='keflavik',to='selfoss',o=resolveKeflavikOptions(from,to),excluded=[...o.candidates.keys()].find(id=>!o.offered.includes(id));expect(excluded).toBeTruthy();const gr=res();await geometryHandler({method:'GET',query:{from,to,option:excluded}},gr);expect(gr.body.status).toBe('unsupported');expect(gr.body.reason).toBe('option_outside_distance_limit');const dr=res();await dataHandler({method:'GET',query:{from,to,option:excluded,geometryId:'wrong'}},dr);expect(dr.statusCode).toBe(400);for(const option of ['wrong',['keflavik:direct']]){const r=res();await geometryHandler({method:'GET',query:{from,to,option}},r);expect(r.statusCode).toBe(400);}expect(fetch).not.toHaveBeenCalled();
 });
 it("rejects invalid, excluded and mismatched requests before upstream",async()=>{
 const fetch=vi.fn();vi.stubGlobal('fetch',fetch);const o=resolveKeflavikOptions('keflavik','egilsstadir');
 for(const option of ['wrong','keflavik:akureyri:via-holtavorduheidi',o.default]){const r=res();await dataHandler({method:'GET',query:{from:'keflavik',to:'egilsstadir',option,geometryId:'wrong'}},r);expect(r.statusCode).toBe(400);}expect(fetch).not.toHaveBeenCalled();
 });

 it.each(pairs)("%s → %s: real geometry API, points, labels, seams and global100km",async(from,to)=>{
 const o=resolveKeflavikOptions(from,to),r=res();await geometryHandler({method:'GET',query:{from,to}},r);
 expect(r.statusCode).toBe(200);expect(r.body.status).toBe('geometry_only');expect(r.body.selectedOption).toBe(o.default);
 expect(classifyWinterRouteGeometryResponse({httpStatus:200,payload:r.body,applied:{from,to}}).outcome).toBe('geometry_only');
 const missing={...r.body};delete missing.keflavikVersion;expect(classifyWinterRouteGeometryResponse({httpStatus:200,payload:missing,applied:{from,to}}).outcome).toBe('error');
 const min=Math.min(...[...o.candidates.values()].map(g=>g.lengthM)),seen=new Set();
 for(const option of o.offered){expect(isValidKeflavikOption(option)).toBe(true);const requested=res();await geometryHandler({method:'GET',query:{from,to,option}},requested);expect(requested.body.selectedOption).toBe(option);expect(classifyWinterRouteGeometryResponse({httpStatus:200,payload:requested.body,applied:{from,to,option}}).outcome).toBe('geometry_only');
 const key=winterRouteOptionLabelKey(option);expect(key).not.toBe('winterRouteOptionGeneric');expect(translations.is[key]).toBeTruthy();expect(translations.en[key]).toBeTruthy();expect(translations.en[key]).not.toBe('Via Keflavik');
 const g=resolveKeflavikGeometry(from,to,option,o);expect(g.ok).toBe(true);expect(g.lengthM-min).toBeLessThanOrEqual(100000);expect(from==='keflavik'?g.pointIds[0]:g.pointIds.at(-1)).toBe('keflavik-town-route');
 const fingerprint=JSON.stringify(g.coordinates);expect(seen.has(fingerprint)).toBe(false);seen.add(fingerprint);
 for(let i=1;i<g.allSlices.length;i++){const a=g.allSlices[i-1].toXY,b=g.allSlices[i].fromXY;if(a&&b){const d=Math.hypot(a.x-b.x,a.y-b.y);if(d>.005)expect([16.568,21.852].some(n=>Math.abs(d-n)<.001)).toBe(true);else expect(d).toBeLessThanOrEqual(.005);}}
 const edges=new Set();for(let i=1;i<g.coordinates.length;i++){const a=g.coordinates[i-1],b=g.coordinates[i];if(a.x===b.x&&a.y===b.y)continue;const k=[`${a.x}|${a.y}`,`${b.x}|${b.y}`].sort().join('~');expect(edges.has(k)).toBe(false);edges.add(k);}
 const points=keflavikForecastPoints(g.pointIds,from,to);for(const p of points)expect(g.coordinates.some(v=>v.x===p.nativeX&&v.y===p.nativeY)).toBe(true);const ep=keflavikForecastPoint();expect(points.filter(p=>p.nativeX===ep.nativeX&&p.nativeY===ep.nativeY)).toHaveLength(1);
 expect(g.allSlices.some(s=>[3279].includes(s.sourceId))).toBe(false);if(from==='kirkjubaejarklaustur'||to==='kirkjubaejarklaustur')expect(g.pointIds).not.toContain('nupsstadur-route');
 const localPair=from==='neskaupstadur'||to==='neskaupstadur';expect(g.allSlices.some(s=>s.sourceId===2722)).toBe(localPair);expect(g.pointIds.includes('neskaupstadur-route')).toBe(localPair);if(!localPair){expect(translations.is[key]).not.toContain('Norðfjarðargöng');expect(translations.en[key]).not.toContain('Norðfjarðargöng');}
 expect(g.pointIds.includes('thorshofn-route')).toBe(g.coordinates.some(v=>v.x===665452.7800059647&&v.y===637750.8617147706));expect(g.pointIds.includes('raufarhofn-route')).toBe(g.coordinates.some(v=>v.x===636149.2197974474&&v.y===664463.9519105512));expect(g.pointIds.includes('kopasker-route')).toBe(g.coordinates.some(v=>v.x===614814.1598484402&&v.y===647447.7818656634));expect(g.pointIds.includes('husavik-route')).toBe(g.coordinates.some(v=>v.x===574827.1801499414&&v.y===616080.2014150918));for(const [id,region]of [['olafsfjordur-route',loadOlafsfjordurRegionDataset()],['siglufjordur-route',loadSiglufjordurRegionDataset()]]){const p=region.points.find(p=>p.id===id);expect(g.pointIds.includes(id)).toBe(g.coordinates.some(v=>v.x===p.nativeX&&v.y===p.nativeY));}
 if(from==='bildudalur'||to==='bildudalur'){expect(g.pointIds.includes('halfdan-route')).toBe(option.includes(':halfdan:'));expect(g.pointIds.includes('bildudalsvegur-route')).toBe(option.includes(':airport63:'));}
 if(!g.idButurList.includes(907000037))expect(g.pointIds.some(id=>id.startsWith('throskuldar-'))).toBe(false);if(!g.idButurList.includes(907010037))expect(g.pointIds).not.toContain('road68-route-point');
 }
 expect(o.candidates.get(o.default).lengthM).toBe(min);
 },30000);
 it.each([
 ...['hafnarfjordur','kopavogur','laugarvatn','fludir','thorlakshofn','hveragerdi','hvolsvollur','selfoss','skaftafell','kirkjubaejarklaustur','hofn','djupivogur','faskrudsfjordur','reydarfjordur','eskifjordur','neskaupstadur','egilsstadir','reykjavik-raudavatn','kopasker','vopnafjordur','husavik','stykkisholmur'].flatMap(other=>[false,true].map(reverseFirst=>[other,reverseFirst,null])),
 ...resolveKeflavikOptions('keflavik','grundarfjordur').offered.flatMap(option=>[false,true].map(reverseFirst=>['grundarfjordur',reverseFirst,option])),
 ...resolveKeflavikOptions('keflavik','bildudalur').offered.flatMap(option=>[false,true].map(reverseFirst=>['bildudalur',reverseFirst,option]))
 ])("%s reverse-first=%s option=%s: marked weather, cache and display",async(other,reverseFirst,onlyOption)=>{
 const oldKey=process.env.OPEN_METEO_API_KEY;process.env.OPEN_METEO_API_KEY='test-key';
 try{
 const fetch=markedFetch();vi.stubGlobal('fetch',fetch);
 {__resetWinterRouteCacheForTests();const order=[['keflavik',other],[other,'keflavik']];if(reverseFirst)order.reverse();for(const [from,to]of order){const o=resolveKeflavikOptions(from,to);for(const option of onlyOption?[onlyOption]:o.offered){expect(o.offered).toContain(option);const g=resolveKeflavikGeometry(from,to,option,o);for(let repeat=0;repeat<2;repeat++){const before=fetch.mock.calls.length,r=res();await dataHandler({method:'GET',query:{from,to,option,geometryId:g.geometryId}},r);expect(r.statusCode).toBe(200);expect(r.body.keflavikVersion).toBe(g.keflavikVersion);expect(r.body.forecast.available).toBe(true);if(repeat)expect(fetch.mock.calls.length).toBe(before);expect(r.body.forecast.points.map(p=>p.id)).toEqual(g.pointIds);for(const p of r.body.forecast.points){expect(p.returnedLatitude).toBeCloseTo(p.requestedLat,5);expect(p.returnedLongitude).toBeCloseTo(p.requestedLon,5);expect(p.elevation).toBeCloseTo(p.requestedLat*10,3);if(p.id==='keflavik-town-route'){const def=keflavikForecastPoint();expect(p.requestedLat).toBe(def.lat);expect(p.requestedLon).toBe(def.lon);expect(p.series.temperature_2m[0]).toBe(def.lat-60);expect(p.routeZ).toBeNull();expect(p.elevation).not.toBe(p.routeZ);}if(p.id==='reydarfjordur-route'){const rp=intermediateReydPoint(['eskifjordur','neskaupstadur'].includes(from));expect(p.requestedLat).toBe(rp.lat);expect(p.requestedLon).toBe(rp.lon);expect(p.series.temperature_2m[0]).toBe(rp.lat-60);}expect(p.series.temperature_2m[0]).toBeCloseTo(p.requestedLat-60,5);}}}}}
 }finally{if(oldKey===undefined)delete process.env.OPEN_METEO_API_KEY;else process.env.OPEN_METEO_API_KEY=oldKey;}
 },30000);
 it.each([false,true])("localFirst=%s: local/ring cache identity preserves the exact endpoint representation",async localFirst=>{
 const oldKey=process.env.OPEN_METEO_API_KEY;process.env.OPEN_METEO_API_KEY='test-key';vi.stubGlobal('fetch',markedFetch());
 try{const order=localFirst?['eskifjordur','egilsstadir','neskaupstadur']:['egilsstadir','neskaupstadur','eskifjordur'];for(const other of [...order,...order])for(const [from,to]of [['keflavik',other],[other,'keflavik']]){const o=resolveKeflavikOptions(from,to),g=resolveKeflavikGeometry(from,to,o.default,o),r=res();await dataHandler({method:'GET',query:{from,to,option:o.default,geometryId:g.geometryId}},r);expect(r.statusCode).toBe(200);expect(r.body.keflavikVersion).toBe(g.keflavikVersion);const points=r.body.forecast.points.filter(p=>p.id==='keflavik-town-route'),def=keflavikForecastPoint(other!=='egilsstadir');expect(points).toHaveLength(1);expect(points[0].requestedLat).toBe(def.lat);expect(points[0].requestedLon).toBe(def.lon);expect(points[0].series.temperature_2m[0]).toBe(def.lat-60);expect(points[0].routeZ).toBeNull();const rp=intermediateReydPoint(['eskifjordur','neskaupstadur'].includes(from)),intermediate=r.body.forecast.points.filter(p=>p.id==='reydarfjordur-route');expect(intermediate).toHaveLength(g.pointIds.includes('reydarfjordur-route')?1:0);if(intermediate.length){expect(intermediate[0].requestedLat).toBe(rp.lat);expect(intermediate[0].requestedLon).toBe(rp.lon);expect(intermediate[0].series.temperature_2m[0]).toBe(rp.lat-60);}}}
 finally{if(oldKey===undefined)delete process.env.OPEN_METEO_API_KEY;else process.env.OPEN_METEO_API_KEY=oldKey;}
 },30000);
});
