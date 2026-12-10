// @vitest-environment node
import {describe,it,expect,vi,afterEach} from "vitest";
import fs from "node:fs";
import crypto from "node:crypto";

import {WINTER_ROUTE_PLACES} from "../../../src/lib/winterRoutePlaces.js";
import {loadHafnarfjordurRegionDataset,hafnarfjordurEndpoint,hafnarfjordurForecastPoint} from "./hafnarfjordurEndpoint.js";
import {loadKopavogurRegionDataset} from "./kopavogurEndpoint.js";
import {reydarfjordurForecastPoint as intermediateReydPoint} from "./reydarfjordurEndpoint.js";
import {loadOlafsfjordurRegionDataset} from "./olafsfjordurRegionDataset.js";
import {loadSiglufjordurRegionDataset} from "./siglufjordurRegionDataset.js";
import {loadGeometryDataset} from "./geometryDataset.js";
import {isHafnarfjordurPair,isValidHafnarfjordurOption,resolveHafnarfjordurOptions,resolveHafnarfjordurGeometry,hafnarfjordurForecastPoints} from "./hafnarfjordurNetworkRoute.js";
import {isHafnarfjordurPair as clientPair,identityKindFor} from "../../../src/pages/winterRoutePairClassification.js";
import {classifyWinterRouteGeometryResponse,winterRouteOptionLabelKey} from "../../../src/lib/winterRouteGeometryResponse.js";
import {winterRouteTranslations as translations} from "../../../src/i18n/translations.winterRoute.js";
import geometryHandler from "../../winter-route-geometry.js";
import dataHandler from "../../winter-route-data.js";
import {__resetWinterRouteCacheForTests} from "./cache.js";
import {computeForecastWindow} from "./forecastFetch.js";
const others=WINTER_ROUTE_PLACES.filter(p=>isHafnarfjordurPair('hafnarfjordur',p.id)).map(p=>p.id);
const pairs=others.flatMap(id=>[['hafnarfjordur',id],[id,'hafnarfjordur']]);
function res(){return {statusCode:200,setHeader(){},status(n){this.statusCode=n;return this;},json(b){this.body=b;return this;},end(){}};}
afterEach(()=>{vi.unstubAllGlobals();__resetWinterRouteCacheForTests();});
function markedFetch(){return vi.fn(async input=>{const u=new URL(String(input));let body=[];if(!u.href.includes('faerdpunktar')&&!u.href.includes('faerd2017_1')){const lats=u.searchParams.get('latitude').split(',').map(Number),lons=u.searchParams.get('longitude').split(',').map(Number),hours=computeForecastWindow().expectedHours;body=lats.map((lat,i)=>({latitude:lat,longitude:lons[i],elevation:lat*10,utc_offset_seconds:0,hourly_units:{temperature_2m:'°C',wind_speed_10m:'m/s',wind_gusts_10m:'m/s',precipitation:'mm',weather_code:'wmo code'},hourly:{time:hours,temperature_2m:hours.map(()=>lat-60),wind_speed_10m:hours.map(()=>1),wind_gusts_10m:hours.map(()=>2),precipitation:hours.map(()=>0),weather_code:hours.map(()=>0)}}));}return {ok:true,text:async()=>JSON.stringify(body)};});}
describe("Hafnarfjordur network",()=>{

 it("selected 10287START is on the retained owner chain; 2910START = Kópavogur 3073END is literal; only the two owner-authorized road 40 gaps are bridged",()=>{
 const ds=loadGeometryDataset(),kop=loadKopavogurRegionDataset(),region=loadHafnarfjordurRegionDataset(ds,kop),p=hafnarfjordurForecastPoint(),sel=JSON.parse(fs.readFileSync('server_data/winter-route-approach-selections.json')).selections.hafnarfjordur;
 expect(crypto.createHash('sha256').update(fs.readFileSync(sel.source.file)).digest('hex')).toBe(sel.source.sha256);
 const raw=JSON.parse(fs.readFileSync(sel.source.file)).features.find(f=>f.properties.IDFERILL===10287&&f.properties.OBJECTID===6251),owner=JSON.parse(fs.readFileSync(region.sources[0].file));
 expect(crypto.createHash('sha256').update(fs.readFileSync(region.sources[0].file)).digest('hex')).toBe(region.sources[0].sha256);
 expect(raw.geometry.coordinates[0].slice(0,2)).toEqual([p.lon,p.lat]);
 for(const l of region.lines){const f=owner.features.find(x=>x.properties.IDFERILL===l.sourceId&&x.properties.OBJECTID===l.objectid);expect(f).toBeTruthy();expect(f.geometry.coordinates).toHaveLength(l.vertices.length);}
 expect(owner.features.find(f=>f.properties.IDFERILL===10287).geometry.coordinates[0].slice(0,2)).toEqual([p.lon,p.lat]);
 expect(p).toMatchObject({sourceId:10287,vertexIndex:0,objectid:4536,tier:0,nativeZ:null});expect(hafnarfjordurEndpoint()).toMatchObject({x:p.nativeX,y:p.nativeY});
 expect(ds.lines.some(l=>region.lines.some(r=>r.sourceId===l.sourceId))).toBe(false);
 expect(region.gaps).toHaveLength(2);expect(region.gaps[0]).toMatchObject({fromSourceId:10287,toSourceId:2810,authorization:'OWNER_AUTHORIZED_ONE_JUNCTION_GAP'});expect(region.gaps[1]).toMatchObject({fromSourceId:2810,toSourceId:2910,authorization:'OWNER_AUTHORIZED_ONE_JUNCTION_GAP'});
 expect(region.gaps[0].gapM).toBeGreaterThan(34.19);expect(region.gaps[0].gapM).toBeLessThan(34.2);expect(region.gaps[1].gapM).toBeGreaterThan(16.95);expect(region.gaps[1].gapM).toBeLessThan(16.96);
 const v=id=>region.lines.find(l=>l.sourceId===id).vertices,seam=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),k3073=kop.lines.find(l=>l.sourceId===3073).vertices.at(-1);
 expect(seam(v(2910)[0],k3073)).toBeLessThanOrEqual(.005);
 expect(seam(v(10287).at(-1),v(2810)[0])).toBeGreaterThan(34);expect(seam(v(2810).at(-1),v(2910).at(-1))).toBeGreaterThan(16);
 expect(()=>loadHafnarfjordurRegionDataset({...ds,tier:1},kop)).toThrow('invalid_hafnarfjordur_gap');
 const shifted={...kop,lines:kop.lines.map(l=>l.sourceId===3073?{...l,vertices:l.vertices.map((q,i,a)=>i===a.length-1?{...q,x:q.x+1}:q)}:l)};expect(()=>loadHafnarfjordurRegionDataset(ds,shifted)).toThrow('hafnarfjordur_seam_gap');
 expect(region.lines).toHaveLength(3);
 });
 it.each([false,true])("reverse=%s: exactly two Hafnarfjörður gaps plus the Kópavogur gap, traversed in order",reverse=>{
 const from=reverse?'reykjavik-raudavatn':'hafnarfjordur',to=reverse?'hafnarfjordur':'reykjavik-raudavatn',o=resolveHafnarfjordurOptions(from,to),g=resolveHafnarfjordurGeometry(from,to,o.default,o),gaps=[...loadHafnarfjordurRegionDataset().gaps.map(x=>x.gapM),loadKopavogurRegionDataset().gap.gapM];
 for(const id of [10287,2810,2910,2823,2827,2861,2862,2811])expect(g.allSlices.some(s=>s.sourceId===id)).toBe(true);
 const jumps=[];for(let i=1;i<g.coordinates.length;i++){const d=Math.hypot(g.coordinates[i].x-g.coordinates[i-1].x,g.coordinates[i].y-g.coordinates[i-1].y);if(gaps.some(x=>Math.abs(d-x)<.001))jumps.push(i);}expect(jumps).toHaveLength(3);
 const order=g.allSlices.map(s=>s.sourceId);const idx=id=>order.indexOf(id),chain=[10287,2810,2910,2823,2827,2861,2862,2811];
 for(let i=1;i<chain.length;i++){if(reverse)expect(idx(chain[i])).toBeLessThan(idx(chain[i-1]));else expect(idx(chain[i-1])).toBeLessThan(idx(chain[i]));}
 const sum=g.allSlices.reduce((n,s)=>n+s.lengthM,0);expect(Math.abs(g.lengthM-sum-gaps.reduce((a,b)=>a+b,0))).toBeLessThan(.01);
 });
 it.each([false,true])("reverse=%s: Kópavogur pair is the direct road 40 chain with exactly two gaps and no ring part",reverse=>{
 const from=reverse?'kopavogur':'hafnarfjordur',to=reverse?'hafnarfjordur':'kopavogur',o=resolveHafnarfjordurOptions(from,to);expect(o.offered).toEqual(['hafnarfjordur:kopavogur:direct']);const g=resolveHafnarfjordurGeometry(from,to,o.default,o),gaps=loadHafnarfjordurRegionDataset().gaps.map(x=>x.gapM);
 expect(g.pointIds).toEqual(reverse?['kopavogur-town-route','hafnarfjordur-town-route']:['hafnarfjordur-town-route','kopavogur-town-route']);
 expect(g.allSlices.some(s=>[10287,2810,2910].includes(s.sourceId))).toBe(true);expect(g.allSlices.some(s=>[2861,2862,2811,9924].includes(s.sourceId))).toBe(false);
 const sum=g.allSlices.reduce((n,s)=>n+s.lengthM,0);expect(Math.abs(g.lengthM-sum-gaps[0]-gaps[1])).toBeLessThan(.01);expect(g.lengthM).toBeGreaterThan(4000);expect(g.lengthM).toBeLessThan(5000);
 });
 it("Ártún: north-bound Mosfellsbær route skips the Rauðavatn out-and-back via the owner-authorized 21.9 m gap; south-bound unchanged",()=>{
 const nb=resolveHafnarfjordurOptions('hafnarfjordur','mosfellsbaer'),sb=resolveHafnarfjordurOptions('mosfellsbaer','hafnarfjordur'),g=resolveHafnarfjordurGeometry('hafnarfjordur','mosfellsbaer',nb.default,nb),h=resolveHafnarfjordurGeometry('mosfellsbaer','hafnarfjordur',sb.default,sb);
 expect(g.allSlices.some(s=>[42244,42243,49926,36803].includes(s.sourceId))).toBe(false);expect(g.allSlices.some(s=>s.sourceId===9923)).toBe(true);expect(g.lengthM).toBeGreaterThan(21500);expect(g.lengthM).toBeLessThan(21700);expect(Math.abs(g.lengthM-h.lengthM)).toBeLessThan(100);
 });
 it.each(['laugarvatn','fludir','thorlakshofn'].flatMap(other=>[false,true].map(reverse=>[other,reverse])))("%s reverse=%s: retained partner approach joins existing R1",(other,reverse)=>{const from=reverse?other:'hafnarfjordur',to=reverse?'hafnarfjordur':other,o=resolveHafnarfjordurOptions(from,to),g=resolveHafnarfjordurGeometry(from,to,o.default,o);expect(g.ok).toBe(true);expect(g.components.length).toBeGreaterThanOrEqual(3);for(const id of other==='laugarvatn'?[2094,2112,2113,3257]:other==='fludir'?[3135,3385,3201,2872,3229]:[2310,2159,2280])expect(g.allSlices.some(s=>s.sourceId===id)).toBe(true);const points=hafnarfjordurForecastPoints(g.pointIds,from,to);expect(points.find(p=>p.id==='hafnarfjordur-town-route').nativeZ).toBeNull();expect(points.find(p=>p.id===other+'-town-route').nativeZ).toBe(other==='fludir'?79.54:null);});
 it("classifies104directions and excludes same-place/Vík/unknown",()=>{expect(pairs).toHaveLength(104);for(const [from,to]of pairs){expect(clientPair(from,to)).toBe(true);expect(identityKindFor(from,to)).toBe('hafnarfjordur');}for(const other of ['hafnarfjordur','vik','unknown','grindavik'])expect(isHafnarfjordurPair('hafnarfjordur',other)).toBe(false);for(const other of ['kopavogur','mosfellsbaer'])for(const [f,tt] of [['hafnarfjordur',other],[other,'hafnarfjordur']])expect(isHafnarfjordurPair(f,tt)).toBe(true);});
 it.each(['stykkisholmur','grundarfjordur','olafsvik','selfoss','reykjavik-raudavatn'].flatMap(other=>[false,true].map(reverse=>[other,reverse])))("%s reverse=%s full-route global100km",(other,reverse)=>{
 const from=reverse?other:'hafnarfjordur',to=reverse?'hafnarfjordur':other,o=resolveHafnarfjordurOptions(from,to);expect(o.offered).toHaveLength(['stykkisholmur','grundarfjordur','olafsvik'].includes(other)?2:1);const min=o.candidates.get(o.default).lengthM;for(const [id,g]of o.candidates)if(o.offered.includes(id))expect(g.lengthM-min).toBeLessThanOrEqual(100000);else expect(g.lengthM-min).toBeGreaterThan(100000);
 });
 it("labels distinguish north/south for Egilsstadir and avoid false Ring Road directions for west corridors",()=>{
 for(const lang of ['en','is']){const labels=resolveHafnarfjordurOptions('hafnarfjordur','egilsstadir').offered.map(id=>translations[lang][winterRouteOptionLabelKey(id)]);expect(labels.some(s=>/Northern|Norður/.test(s))).toBe(true);expect(labels.some(s=>/Southern|Suður/.test(s))).toBe(true);for(const id of ['hafnarfjordur:akureyri:via-vegamot:uncut','hafnarfjordur:akureyri:via-skogarstrond:uncut'])expect(translations[lang][winterRouteOptionLabelKey(id)]).not.toMatch(/northern|southern|norður|suður/);}
 });
 it("rejects excluded full-circle options and malformed geometry options without upstream",async()=>{
 const fetch=vi.fn();vi.stubGlobal('fetch',fetch);const from='hafnarfjordur',to='selfoss',o=resolveHafnarfjordurOptions(from,to),excluded=[...o.candidates.keys()].find(id=>!o.offered.includes(id));expect(excluded).toBeTruthy();const gr=res();await geometryHandler({method:'GET',query:{from,to,option:excluded}},gr);expect(gr.body.status).toBe('unsupported');expect(gr.body.reason).toBe('option_outside_distance_limit');const dr=res();await dataHandler({method:'GET',query:{from,to,option:excluded,geometryId:'wrong'}},dr);expect(dr.statusCode).toBe(400);for(const option of ['wrong',['hafnarfjordur:direct']]){const r=res();await geometryHandler({method:'GET',query:{from,to,option}},r);expect(r.statusCode).toBe(400);}expect(fetch).not.toHaveBeenCalled();
 });
 it("rejects invalid, excluded and mismatched requests before upstream",async()=>{
 const fetch=vi.fn();vi.stubGlobal('fetch',fetch);const o=resolveHafnarfjordurOptions('hafnarfjordur','egilsstadir');
 for(const option of ['wrong','hafnarfjordur:akureyri:via-holtavorduheidi',o.default]){const r=res();await dataHandler({method:'GET',query:{from:'hafnarfjordur',to:'egilsstadir',option,geometryId:'wrong'}},r);expect(r.statusCode).toBe(400);}expect(fetch).not.toHaveBeenCalled();
 });

 it.each(pairs)("%s → %s: real geometry API, points, labels, seams and global100km",async(from,to)=>{
 const o=resolveHafnarfjordurOptions(from,to),r=res();await geometryHandler({method:'GET',query:{from,to}},r);
 expect(r.statusCode).toBe(200);expect(r.body.status).toBe('geometry_only');expect(r.body.selectedOption).toBe(o.default);
 expect(classifyWinterRouteGeometryResponse({httpStatus:200,payload:r.body,applied:{from,to}}).outcome).toBe('geometry_only');
 const missing={...r.body};delete missing.hafnarfjordurVersion;expect(classifyWinterRouteGeometryResponse({httpStatus:200,payload:missing,applied:{from,to}}).outcome).toBe('error');
 const min=Math.min(...[...o.candidates.values()].map(g=>g.lengthM)),seen=new Set();
 for(const option of o.offered){expect(isValidHafnarfjordurOption(option)).toBe(true);const requested=res();await geometryHandler({method:'GET',query:{from,to,option}},requested);expect(requested.body.selectedOption).toBe(option);expect(classifyWinterRouteGeometryResponse({httpStatus:200,payload:requested.body,applied:{from,to,option}}).outcome).toBe('geometry_only');
 const key=winterRouteOptionLabelKey(option);expect(key).not.toBe('winterRouteOptionGeneric');expect(translations.is[key]).toBeTruthy();expect(translations.en[key]).toBeTruthy();expect(translations.en[key]).not.toBe('Via Hafnarfjordur');
 const g=resolveHafnarfjordurGeometry(from,to,option,o);expect(g.ok).toBe(true);expect(g.lengthM-min).toBeLessThanOrEqual(100000);expect(from==='hafnarfjordur'?g.pointIds[0]:g.pointIds.at(-1)).toBe('hafnarfjordur-town-route');
 const fingerprint=JSON.stringify(g.coordinates);expect(seen.has(fingerprint)).toBe(false);seen.add(fingerprint);
 {const ngM=loadKopavogurRegionDataset().northGap.gapM,north=g.coordinates.slice(1).filter((c,i)=>Math.abs(Math.hypot(c.x-g.coordinates[i].x,c.y-g.coordinates[i].y)-ngM)<.001).length;expect(north).toBeLessThanOrEqual(1);if(from!=='hafnarfjordur')expect(north).toBe(0);if(to==='kopavogur'||from==='kopavogur')expect(north).toBe(0);const expected=[...loadHafnarfjordurRegionDataset().gaps.map(x=>x.gapM),...(from==='kopavogur'||to==='kopavogur'?[]:[loadKopavogurRegionDataset().gap.gapM]),...(north?[ngM]:[])].sort((x,y)=>x-y),seams=[];for(let i=1;i<g.allSlices.length;i++){const a=g.allSlices[i-1].toXY,b=g.allSlices[i].fromXY;if(a&&b){const d=Math.hypot(a.x-b.x,a.y-b.y);if(d>.005)seams.push(d);}}seams.sort((x,y)=>x-y);expect(seams).toHaveLength(expected.length);seams.forEach((d,i)=>expect(Math.abs(d-expected[i])).toBeLessThan(.001));}
 const edges=new Set();for(let i=1;i<g.coordinates.length;i++){const a=g.coordinates[i-1],b=g.coordinates[i];if(a.x===b.x&&a.y===b.y)continue;const k=[`${a.x}|${a.y}`,`${b.x}|${b.y}`].sort().join('~');expect(edges.has(k)).toBe(false);edges.add(k);}
 const points=hafnarfjordurForecastPoints(g.pointIds,from,to);for(const p of points)expect(g.coordinates.some(v=>v.x===p.nativeX&&v.y===p.nativeY)).toBe(true);const ep=hafnarfjordurForecastPoint();expect(points.filter(p=>p.nativeX===ep.nativeX&&p.nativeY===ep.nativeY)).toHaveLength(1);
 expect(g.allSlices.some(s=>[3279].includes(s.sourceId))).toBe(false);if(from==='kirkjubaejarklaustur'||to==='kirkjubaejarklaustur')expect(g.pointIds).not.toContain('nupsstadur-route');
 const localPair=from==='neskaupstadur'||to==='neskaupstadur';expect(g.allSlices.some(s=>s.sourceId===2722)).toBe(localPair);expect(g.pointIds.includes('neskaupstadur-route')).toBe(localPair);if(!localPair){expect(translations.is[key]).not.toContain('Norðfjarðargöng');expect(translations.en[key]).not.toContain('Norðfjarðargöng');}
 expect(g.pointIds.includes('thorshofn-route')).toBe(g.coordinates.some(v=>v.x===665452.7800059647&&v.y===637750.8617147706));expect(g.pointIds.includes('raufarhofn-route')).toBe(g.coordinates.some(v=>v.x===636149.2197974474&&v.y===664463.9519105512));expect(g.pointIds.includes('kopasker-route')).toBe(g.coordinates.some(v=>v.x===614814.1598484402&&v.y===647447.7818656634));expect(g.pointIds.includes('husavik-route')).toBe(g.coordinates.some(v=>v.x===574827.1801499414&&v.y===616080.2014150918));for(const [id,region]of [['olafsfjordur-route',loadOlafsfjordurRegionDataset()],['siglufjordur-route',loadSiglufjordurRegionDataset()]]){const p=region.points.find(p=>p.id===id);expect(g.pointIds.includes(id)).toBe(g.coordinates.some(v=>v.x===p.nativeX&&v.y===p.nativeY));}
 if(from==='bildudalur'||to==='bildudalur'){expect(g.pointIds.includes('halfdan-route')).toBe(option.includes(':halfdan:'));expect(g.pointIds.includes('bildudalsvegur-route')).toBe(option.includes(':airport63:'));}
 if(!g.idButurList.includes(907000037))expect(g.pointIds.some(id=>id.startsWith('throskuldar-'))).toBe(false);if(!g.idButurList.includes(907010037))expect(g.pointIds).not.toContain('road68-route-point');
 }
 expect(o.candidates.get(o.default).lengthM).toBe(min);
 },30000);
 it.each([
 ...['kopavogur','mosfellsbaer','laugarvatn','fludir','thorlakshofn','hveragerdi','hvolsvollur','selfoss','skaftafell','kirkjubaejarklaustur','hofn','djupivogur','faskrudsfjordur','reydarfjordur','eskifjordur','neskaupstadur','egilsstadir','reykjavik-raudavatn','kopasker','vopnafjordur','husavik','stykkisholmur'].flatMap(other=>[false,true].map(reverseFirst=>[other,reverseFirst,null])),
 ...resolveHafnarfjordurOptions('hafnarfjordur','grundarfjordur').offered.flatMap(option=>[false,true].map(reverseFirst=>['grundarfjordur',reverseFirst,option])),
 ...resolveHafnarfjordurOptions('hafnarfjordur','bildudalur').offered.flatMap(option=>[false,true].map(reverseFirst=>['bildudalur',reverseFirst,option]))
 ])("%s reverse-first=%s option=%s: marked weather, cache and display",async(other,reverseFirst,onlyOption)=>{
 const oldKey=process.env.OPEN_METEO_API_KEY;process.env.OPEN_METEO_API_KEY='test-key';
 try{
 const fetch=markedFetch();vi.stubGlobal('fetch',fetch);
 {__resetWinterRouteCacheForTests();const order=[['hafnarfjordur',other],[other,'hafnarfjordur']];if(reverseFirst)order.reverse();for(const [from,to]of order){const o=resolveHafnarfjordurOptions(from,to);for(const option of onlyOption?[onlyOption]:o.offered){expect(o.offered).toContain(option);const g=resolveHafnarfjordurGeometry(from,to,option,o);for(let repeat=0;repeat<2;repeat++){const before=fetch.mock.calls.length,r=res();await dataHandler({method:'GET',query:{from,to,option,geometryId:g.geometryId}},r);expect(r.statusCode).toBe(200);expect(r.body.hafnarfjordurVersion).toBe(g.hafnarfjordurVersion);expect(r.body.forecast.available).toBe(true);if(repeat)expect(fetch.mock.calls.length).toBe(before);expect(r.body.forecast.points.map(p=>p.id)).toEqual(g.pointIds);for(const p of r.body.forecast.points){expect(p.returnedLatitude).toBeCloseTo(p.requestedLat,5);expect(p.returnedLongitude).toBeCloseTo(p.requestedLon,5);expect(p.elevation).toBeCloseTo(p.requestedLat*10,3);if(p.id==='hafnarfjordur-town-route'){const def=hafnarfjordurForecastPoint();expect(p.requestedLat).toBe(def.lat);expect(p.requestedLon).toBe(def.lon);expect(p.series.temperature_2m[0]).toBe(def.lat-60);expect(p.routeZ).toBeNull();expect(p.elevation).not.toBe(p.routeZ);}if(p.id==='reydarfjordur-route'){const rp=intermediateReydPoint(['eskifjordur','neskaupstadur'].includes(from));expect(p.requestedLat).toBe(rp.lat);expect(p.requestedLon).toBe(rp.lon);expect(p.series.temperature_2m[0]).toBe(rp.lat-60);}expect(p.series.temperature_2m[0]).toBeCloseTo(p.requestedLat-60,5);}}}}}
 }finally{if(oldKey===undefined)delete process.env.OPEN_METEO_API_KEY;else process.env.OPEN_METEO_API_KEY=oldKey;}
 },30000);
 it.each([false,true])("localFirst=%s: local/ring cache identity preserves the exact endpoint representation",async localFirst=>{
 const oldKey=process.env.OPEN_METEO_API_KEY;process.env.OPEN_METEO_API_KEY='test-key';vi.stubGlobal('fetch',markedFetch());
 try{const order=localFirst?['eskifjordur','egilsstadir','neskaupstadur']:['egilsstadir','neskaupstadur','eskifjordur'];for(const other of [...order,...order])for(const [from,to]of [['hafnarfjordur',other],[other,'hafnarfjordur']]){const o=resolveHafnarfjordurOptions(from,to),g=resolveHafnarfjordurGeometry(from,to,o.default,o),r=res();await dataHandler({method:'GET',query:{from,to,option:o.default,geometryId:g.geometryId}},r);expect(r.statusCode).toBe(200);expect(r.body.hafnarfjordurVersion).toBe(g.hafnarfjordurVersion);const points=r.body.forecast.points.filter(p=>p.id==='hafnarfjordur-town-route'),def=hafnarfjordurForecastPoint(other!=='egilsstadir');expect(points).toHaveLength(1);expect(points[0].requestedLat).toBe(def.lat);expect(points[0].requestedLon).toBe(def.lon);expect(points[0].series.temperature_2m[0]).toBe(def.lat-60);expect(points[0].routeZ).toBeNull();const rp=intermediateReydPoint(['eskifjordur','neskaupstadur'].includes(from)),intermediate=r.body.forecast.points.filter(p=>p.id==='reydarfjordur-route');expect(intermediate).toHaveLength(g.pointIds.includes('reydarfjordur-route')?1:0);if(intermediate.length){expect(intermediate[0].requestedLat).toBe(rp.lat);expect(intermediate[0].requestedLon).toBe(rp.lon);expect(intermediate[0].series.temperature_2m[0]).toBe(rp.lat-60);}}}
 finally{if(oldKey===undefined)delete process.env.OPEN_METEO_API_KEY;else process.env.OPEN_METEO_API_KEY=oldKey;}
 },30000);
});
