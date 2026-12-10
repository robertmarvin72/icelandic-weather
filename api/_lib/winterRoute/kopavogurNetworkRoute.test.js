// @vitest-environment node
import {describe,it,expect,vi,afterEach} from "vitest";
import fs from "node:fs";
import crypto from "node:crypto";

import {WINTER_ROUTE_PLACES} from "../../../src/lib/winterRoutePlaces.js";
import {loadKopavogurRegionDataset,kopavogurEndpoint,kopavogurForecastPoint} from "./kopavogurEndpoint.js";
import {reydarfjordurForecastPoint as intermediateReydPoint} from "./reydarfjordurEndpoint.js";
import {loadOlafsfjordurRegionDataset} from "./olafsfjordurRegionDataset.js";
import {loadSiglufjordurRegionDataset} from "./siglufjordurRegionDataset.js";
import {loadGeometryDataset} from "./geometryDataset.js";
import {isKopavogurPair,isValidKopavogurOption,resolveKopavogurOptions,resolveKopavogurGeometry,kopavogurForecastPoints} from "./kopavogurNetworkRoute.js";
import {isKopavogurPair as clientPair,identityKindFor} from "../../../src/pages/winterRoutePairClassification.js";
import {classifyWinterRouteGeometryResponse,winterRouteOptionLabelKey} from "../../../src/lib/winterRouteGeometryResponse.js";
import {winterRouteTranslations as translations} from "../../../src/i18n/translations.winterRoute.js";
import geometryHandler from "../../winter-route-geometry.js";
import dataHandler from "../../winter-route-data.js";
import {__resetWinterRouteCacheForTests} from "./cache.js";
import {computeForecastWindow} from "./forecastFetch.js";
const others=WINTER_ROUTE_PLACES.filter(p=>isKopavogurPair('kopavogur',p.id)).map(p=>p.id);
const pairs=others.flatMap(id=>[['kopavogur',id],[id,'kopavogur']]);
function res(){return {statusCode:200,setHeader(){},status(n){this.statusCode=n;return this;},json(b){this.body=b;return this;},end(){}};}
afterEach(()=>{vi.unstubAllGlobals();__resetWinterRouteCacheForTests();});
function markedFetch(){return vi.fn(async input=>{const u=new URL(String(input));let body=[];if(!u.href.includes('faerdpunktar')&&!u.href.includes('faerd2017_1')){const lats=u.searchParams.get('latitude').split(',').map(Number),lons=u.searchParams.get('longitude').split(',').map(Number),hours=computeForecastWindow().expectedHours;body=lats.map((lat,i)=>({latitude:lat,longitude:lons[i],elevation:lat*10,utc_offset_seconds:0,hourly_units:{temperature_2m:'°C',wind_speed_10m:'m/s',wind_gusts_10m:'m/s',precipitation:'mm',weather_code:'wmo code'},hourly:{time:hours,temperature_2m:hours.map(()=>lat-60),wind_speed_10m:hours.map(()=>1),wind_gusts_10m:hours.map(()=>2),precipitation:hours.map(()=>0),weather_code:hours.map(()=>0)}}));}return {ok:true,text:async()=>JSON.stringify(body)};});}
describe("Kopavogur network",()=>{
 it("selected 3073START is on the retained owner chain; ring junction 9924END is literal; only the owner-authorized 2827/2861 gap is bridged",()=>{
 const ds=loadGeometryDataset(),region=loadKopavogurRegionDataset(),p=kopavogurForecastPoint(),sel=JSON.parse(fs.readFileSync('server_data/winter-route-approach-selections.json')).selections.kopavogur;
 expect(crypto.createHash('sha256').update(fs.readFileSync(sel.source.file)).digest('hex')).toBe(sel.source.sha256);
 const raw=JSON.parse(fs.readFileSync(sel.source.file)).features.find(f=>f.properties.IDFERILL===3073&&f.properties.OBJECTID===4911),owner=JSON.parse(fs.readFileSync(region.sources[0].file));
 expect(crypto.createHash('sha256').update(fs.readFileSync(region.sources[0].file)).digest('hex')).toBe(region.sources[0].sha256);
 expect(raw.geometry.coordinates[0].slice(0,2)).toEqual([p.lon,p.lat]);
 for(const l of region.lines){const f=owner.features.find(x=>x.properties.IDFERILL===l.sourceId&&x.properties.OBJECTID===l.objectid);expect(f).toBeTruthy();expect(f.geometry.coordinates).toHaveLength(l.vertices.length);}
 expect(owner.features.find(f=>f.properties.IDFERILL===3073).geometry.coordinates[0].slice(0,2)).toEqual([p.lon,p.lat]);
 expect(p).toMatchObject({sourceId:3073,vertexIndex:0,objectid:3380,tier:0,nativeZ:null});expect(kopavogurEndpoint()).toMatchObject({x:p.nativeX,y:p.nativeY});
 expect(ds.lines.some(l=>region.lines.some(r=>r.sourceId===l.sourceId))).toBe(false);
 expect(region.gap).toMatchObject({fromSourceId:2827,toSourceId:2861,authorization:'OWNER_AUTHORIZED_ONE_JUNCTION_GAP'});expect(region.gap.gapM).toBeGreaterThan(16.5);expect(region.gap.gapM).toBeLessThan(16.6);
 expect(region.northGap).toMatchObject({fromSourceId:2811,fromVertexIndex:0,toSourceId:9923,toVertexIndex:0,toDataset:'ring',authorization:'OWNER_AUTHORIZED_ONE_JUNCTION_GAP'});expect(region.northGap.gapM).toBeGreaterThan(21.8);expect(region.northGap.gapM).toBeLessThan(21.9);expect(region.northGap.vertex).toEqual(ds.lines.find(l=>l.sourceId===9923).vertices[0]);
 { const bad2=JSON.parse(fs.readFileSync('server_data/winter-route-kopavogur-region.json','utf8'));expect(bad2.authorizedNorthRampGap.gapM).toBeCloseTo(region.northGap.gapM,6); }
 const end9924=ds.lines.find(l=>l.sourceId===9924).vertices.at(-1),j=region.lines.find(l=>l.sourceId===2811).vertices[0];expect(Math.hypot(end9924.x-j.x,end9924.y-j.y)).toBeLessThanOrEqual(.005);
 const v=id=>region.lines.find(l=>l.sourceId===id).vertices,seam=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 expect(seam(v(3073)[0],v(2823).at(-1))).toBeLessThanOrEqual(.005);expect(seam(v(2823)[0],v(2827).at(-1))).toBeLessThanOrEqual(.005);expect(seam(v(2861)[0],v(2862).at(-1))).toBeLessThanOrEqual(.005);expect(seam(v(2862)[0],v(2811).at(-1))).toBeLessThanOrEqual(.005);
 expect(seam(v(2827)[0],v(2861).at(-1))).toBeGreaterThan(16);
 const bad=JSON.parse(JSON.stringify(region));expect(()=>loadKopavogurRegionDataset({...ds,lines:ds.lines.filter(l=>l.sourceId!==9924)})).toThrow('kopavogur_junction_gap');expect(()=>loadKopavogurRegionDataset({...ds,tier:1})).toThrow('invalid_kopavogur_gap');
 expect(bad.lines).toHaveLength(6);
 });
 it.each([false,true])("reverse=%s: exactly one authorized gap, traversed in order, both road 40 and road 49 parts present",reverse=>{
 const from=reverse?'reykjavik-raudavatn':'kopavogur',to=reverse?'kopavogur':'reykjavik-raudavatn',o=resolveKopavogurOptions(from,to),g=resolveKopavogurGeometry(from,to,o.default,o),gap=loadKopavogurRegionDataset().gap.gapM;
 // 3073START is the selected point itself (zero-length at the line start), so the route first runs on 2823.
 for(const id of [2823,2827,2861,2862,2811])expect(g.allSlices.some(s=>s.sourceId===id)).toBe(true);
 const jumps=[];for(let i=1;i<g.coordinates.length;i++){const d=Math.hypot(g.coordinates[i].x-g.coordinates[i-1].x,g.coordinates[i].y-g.coordinates[i-1].y);if(Math.abs(d-gap)<.001)jumps.push(i);}expect(jumps).toHaveLength(1);
 const order=g.allSlices.map(s=>s.sourceId);const idx=id=>order.indexOf(id);if(reverse){expect(idx(2811)).toBeLessThan(idx(2861));expect(idx(2861)).toBeLessThan(idx(2827));expect(idx(2827)).toBeLessThan(idx(2823));}else{expect(idx(2823)).toBeLessThan(idx(2827));expect(idx(2827)).toBeLessThan(idx(2861));expect(idx(2861)).toBeLessThan(idx(2811));}
 expect(g.lengthM).toBeGreaterThan(gap);const sum=g.allSlices.reduce((n,s)=>n+s.lengthM,0);expect(Math.abs(g.lengthM-sum-gap)).toBeLessThan(.01);
 });
 it("Ártún: north-bound Mosfellsbær route uses the owner-authorized 21.9 m gap and skips the Rauðavatn out-and-back; the south-bound route is unchanged",()=>{
 const r=loadKopavogurRegionDataset(),nb=resolveKopavogurOptions('kopavogur','mosfellsbaer'),sb=resolveKopavogurOptions('mosfellsbaer','kopavogur'),g=resolveKopavogurGeometry('kopavogur','mosfellsbaer',nb.default,nb),h=resolveKopavogurGeometry('mosfellsbaer','kopavogur',sb.default,sb);
 expect(g.allSlices.some(s=>[42244,42243,49926,36803].includes(s.sourceId))).toBe(false);expect(g.allSlices.some(s=>s.sourceId===9923)).toBe(true);expect(g.lengthM).toBeLessThan(17400);expect(g.lengthM).toBeGreaterThan(17300);
 expect(g.coordinates.some((c,i)=>i&&Math.abs(Math.hypot(c.x-g.coordinates[i-1].x,c.y-g.coordinates[i-1].y)-r.northGap.gapM)<.001)).toBe(true);
 expect(h.allSlices.some(s=>[42244,42243,49926].includes(s.sourceId))).toBe(false);expect(h.coordinates.some((c,i)=>i&&Math.abs(Math.hypot(c.x-h.coordinates[i-1].x,c.y-h.coordinates[i-1].y)-r.northGap.gapM)<.001)).toBe(false);expect(Math.abs(h.lengthM-17390)).toBeLessThan(50);
 });
 it.each(['laugarvatn','fludir','thorlakshofn'].flatMap(other=>[false,true].map(reverse=>[other,reverse])))("%s reverse=%s: retained partner approach joins existing R1",(other,reverse)=>{const from=reverse?other:'kopavogur',to=reverse?'kopavogur':other,o=resolveKopavogurOptions(from,to),g=resolveKopavogurGeometry(from,to,o.default,o);expect(g.ok).toBe(true);expect(g.components.length).toBeGreaterThanOrEqual(3);for(const id of other==='laugarvatn'?[2094,2112,2113,3257]:other==='fludir'?[3135,3385,3201,2872,3229]:[2310,2159,2280])expect(g.allSlices.some(s=>s.sourceId===id)).toBe(true);const points=kopavogurForecastPoints(g.pointIds,from,to);expect(points.find(p=>p.id==='kopavogur-town-route').nativeZ).toBeNull();expect(points.find(p=>p.id===other+'-town-route').nativeZ).toBe(other==='fludir'?79.54:null);});
 it("classifies102directions and excludes same-place/Vík/unknown",()=>{expect(pairs).toHaveLength(102);for(const [from,to]of pairs){expect(clientPair(from,to)).toBe(true);expect(identityKindFor(from,to)).toBe('kopavogur');}for(const other of ['kopavogur','vik','unknown','hafnarfjordur'])expect(isKopavogurPair('kopavogur',other)).toBe(false);expect(isKopavogurPair('kopavogur','mosfellsbaer')).toBe(true);expect(isKopavogurPair('mosfellsbaer','kopavogur')).toBe(true);});
 it.each(['stykkisholmur','grundarfjordur','olafsvik','selfoss','reykjavik-raudavatn'].flatMap(other=>[false,true].map(reverse=>[other,reverse])))("%s reverse=%s full-route global100km",(other,reverse)=>{
 const from=reverse?other:'kopavogur',to=reverse?'kopavogur':other,o=resolveKopavogurOptions(from,to);expect(o.offered).toHaveLength(['stykkisholmur','grundarfjordur','olafsvik'].includes(other)?2:1);const min=o.candidates.get(o.default).lengthM;for(const [id,g]of o.candidates)if(o.offered.includes(id))expect(g.lengthM-min).toBeLessThanOrEqual(100000);else expect(g.lengthM-min).toBeGreaterThan(100000);
 });
 it("labels distinguish north/south for Egilsstadir and avoid false Ring Road directions for west corridors",()=>{
 for(const lang of ['en','is']){const labels=resolveKopavogurOptions('kopavogur','egilsstadir').offered.map(id=>translations[lang][winterRouteOptionLabelKey(id)]);expect(labels.some(s=>/Northern|Norður/.test(s))).toBe(true);expect(labels.some(s=>/Southern|Suður/.test(s))).toBe(true);for(const id of ['kopavogur:akureyri:via-vegamot:uncut','kopavogur:akureyri:via-skogarstrond:uncut'])expect(translations[lang][winterRouteOptionLabelKey(id)]).not.toMatch(/northern|southern|norður|suður/);}
 });
 it("rejects excluded full-circle options and malformed geometry options without upstream",async()=>{
 const fetch=vi.fn();vi.stubGlobal('fetch',fetch);const from='kopavogur',to='selfoss',o=resolveKopavogurOptions(from,to),excluded=[...o.candidates.keys()].find(id=>!o.offered.includes(id));expect(excluded).toBeTruthy();const gr=res();await geometryHandler({method:'GET',query:{from,to,option:excluded}},gr);expect(gr.body.status).toBe('unsupported');expect(gr.body.reason).toBe('option_outside_distance_limit');const dr=res();await dataHandler({method:'GET',query:{from,to,option:excluded,geometryId:'wrong'}},dr);expect(dr.statusCode).toBe(400);for(const option of ['wrong',['kopavogur:direct']]){const r=res();await geometryHandler({method:'GET',query:{from,to,option}},r);expect(r.statusCode).toBe(400);}expect(fetch).not.toHaveBeenCalled();
 });
 it("rejects invalid, excluded and mismatched requests before upstream",async()=>{
 const fetch=vi.fn();vi.stubGlobal('fetch',fetch);const o=resolveKopavogurOptions('kopavogur','egilsstadir');
 for(const option of ['wrong','kopavogur:akureyri:via-holtavorduheidi',o.default]){const r=res();await dataHandler({method:'GET',query:{from:'kopavogur',to:'egilsstadir',option,geometryId:'wrong'}},r);expect(r.statusCode).toBe(400);}expect(fetch).not.toHaveBeenCalled();
 });

 it.each(pairs)("%s → %s: real geometry API, points, labels, seams and global100km",async(from,to)=>{
 const o=resolveKopavogurOptions(from,to),r=res();await geometryHandler({method:'GET',query:{from,to}},r);
 expect(r.statusCode).toBe(200);expect(r.body.status).toBe('geometry_only');expect(r.body.selectedOption).toBe(o.default);
 expect(classifyWinterRouteGeometryResponse({httpStatus:200,payload:r.body,applied:{from,to}}).outcome).toBe('geometry_only');
 const missing={...r.body};delete missing.kopavogurVersion;expect(classifyWinterRouteGeometryResponse({httpStatus:200,payload:missing,applied:{from,to}}).outcome).toBe('error');
 const min=Math.min(...[...o.candidates.values()].map(g=>g.lengthM)),seen=new Set();
 for(const option of o.offered){expect(isValidKopavogurOption(option)).toBe(true);const requested=res();await geometryHandler({method:'GET',query:{from,to,option}},requested);expect(requested.body.selectedOption).toBe(option);expect(classifyWinterRouteGeometryResponse({httpStatus:200,payload:requested.body,applied:{from,to,option}}).outcome).toBe('geometry_only');
 const key=winterRouteOptionLabelKey(option);expect(key).not.toBe('winterRouteOptionGeneric');expect(translations.is[key]).toBeTruthy();expect(translations.en[key]).toBeTruthy();expect(translations.en[key]).not.toBe('Via Kopavogur');
 const g=resolveKopavogurGeometry(from,to,option,o);expect(g.ok).toBe(true);expect(g.lengthM-min).toBeLessThanOrEqual(100000);expect(from==='kopavogur'?g.pointIds[0]:g.pointIds.at(-1)).toBe('kopavogur-town-route');
 const fingerprint=JSON.stringify(g.coordinates);expect(seen.has(fingerprint)).toBe(false);seen.add(fingerprint);
 {const r=loadKopavogurRegionDataset(),gapM=r.gap.gapM,ngM=r.northGap.gapM,north=g.coordinates.slice(1).filter((c,i)=>Math.abs(Math.hypot(c.x-g.coordinates[i].x,c.y-g.coordinates[i].y)-ngM)<.001).length;expect(north).toBeLessThanOrEqual(1);if(from!=='kopavogur')expect(north).toBe(0);if(north)expect(g.allSlices.some(s=>s.sourceId===9923)).toBe(true);let authorized=0,usedNorth=0;for(let i=1;i<g.allSlices.length;i++){const a=g.allSlices[i-1].toXY,b=g.allSlices[i].fromXY;if(a&&b){const d=Math.hypot(a.x-b.x,a.y-b.y);if(d>.005){expect(Math.abs(d-gapM)<.001||Math.abs(d-ngM)<.001).toBe(true);if(Math.abs(d-ngM)<.001)usedNorth++;authorized++;}}}expect(usedNorth).toBe(north);expect(authorized).toBe(1+north);}
 const edges=new Set();for(let i=1;i<g.coordinates.length;i++){const a=g.coordinates[i-1],b=g.coordinates[i];if(a.x===b.x&&a.y===b.y)continue;const k=[`${a.x}|${a.y}`,`${b.x}|${b.y}`].sort().join('~');expect(edges.has(k)).toBe(false);edges.add(k);}
 const points=kopavogurForecastPoints(g.pointIds,from,to);for(const p of points)expect(g.coordinates.some(v=>v.x===p.nativeX&&v.y===p.nativeY)).toBe(true);const ep=kopavogurForecastPoint();expect(points.filter(p=>p.nativeX===ep.nativeX&&p.nativeY===ep.nativeY)).toHaveLength(1);
 expect(g.allSlices.some(s=>[3279].includes(s.sourceId))).toBe(false);if(from==='kirkjubaejarklaustur'||to==='kirkjubaejarklaustur')expect(g.pointIds).not.toContain('nupsstadur-route');
 const localPair=from==='neskaupstadur'||to==='neskaupstadur';expect(g.allSlices.some(s=>s.sourceId===2722)).toBe(localPair);expect(g.pointIds.includes('neskaupstadur-route')).toBe(localPair);if(!localPair){expect(translations.is[key]).not.toContain('Norðfjarðargöng');expect(translations.en[key]).not.toContain('Norðfjarðargöng');}
 expect(g.pointIds.includes('thorshofn-route')).toBe(g.coordinates.some(v=>v.x===665452.7800059647&&v.y===637750.8617147706));expect(g.pointIds.includes('raufarhofn-route')).toBe(g.coordinates.some(v=>v.x===636149.2197974474&&v.y===664463.9519105512));expect(g.pointIds.includes('kopasker-route')).toBe(g.coordinates.some(v=>v.x===614814.1598484402&&v.y===647447.7818656634));expect(g.pointIds.includes('husavik-route')).toBe(g.coordinates.some(v=>v.x===574827.1801499414&&v.y===616080.2014150918));for(const [id,region]of [['olafsfjordur-route',loadOlafsfjordurRegionDataset()],['siglufjordur-route',loadSiglufjordurRegionDataset()]]){const p=region.points.find(p=>p.id===id);expect(g.pointIds.includes(id)).toBe(g.coordinates.some(v=>v.x===p.nativeX&&v.y===p.nativeY));}
 if(from==='bildudalur'||to==='bildudalur'){expect(g.pointIds.includes('halfdan-route')).toBe(option.includes(':halfdan:'));expect(g.pointIds.includes('bildudalsvegur-route')).toBe(option.includes(':airport63:'));}
 if(!g.idButurList.includes(907000037))expect(g.pointIds.some(id=>id.startsWith('throskuldar-'))).toBe(false);if(!g.idButurList.includes(907010037))expect(g.pointIds).not.toContain('road68-route-point');
 }
 expect(o.candidates.get(o.default).lengthM).toBe(min);
 },30000);
 it.each([
 ...['mosfellsbaer','laugarvatn','fludir','thorlakshofn','hveragerdi','hvolsvollur','selfoss','skaftafell','kirkjubaejarklaustur','hofn','djupivogur','faskrudsfjordur','reydarfjordur','eskifjordur','neskaupstadur','egilsstadir','reykjavik-raudavatn','kopasker','vopnafjordur','husavik','stykkisholmur'].flatMap(other=>[false,true].map(reverseFirst=>[other,reverseFirst,null])),
 ...resolveKopavogurOptions('kopavogur','grundarfjordur').offered.flatMap(option=>[false,true].map(reverseFirst=>['grundarfjordur',reverseFirst,option])),
 ...resolveKopavogurOptions('kopavogur','bildudalur').offered.flatMap(option=>[false,true].map(reverseFirst=>['bildudalur',reverseFirst,option]))
 ])("%s reverse-first=%s option=%s: marked weather, cache and display",async(other,reverseFirst,onlyOption)=>{
 const oldKey=process.env.OPEN_METEO_API_KEY;process.env.OPEN_METEO_API_KEY='test-key';
 try{
 const fetch=markedFetch();vi.stubGlobal('fetch',fetch);
 {__resetWinterRouteCacheForTests();const order=[['kopavogur',other],[other,'kopavogur']];if(reverseFirst)order.reverse();for(const [from,to]of order){const o=resolveKopavogurOptions(from,to);for(const option of onlyOption?[onlyOption]:o.offered){expect(o.offered).toContain(option);const g=resolveKopavogurGeometry(from,to,option,o);for(let repeat=0;repeat<2;repeat++){const before=fetch.mock.calls.length,r=res();await dataHandler({method:'GET',query:{from,to,option,geometryId:g.geometryId}},r);expect(r.statusCode).toBe(200);expect(r.body.kopavogurVersion).toBe(g.kopavogurVersion);expect(r.body.forecast.available).toBe(true);if(repeat)expect(fetch.mock.calls.length).toBe(before);expect(r.body.forecast.points.map(p=>p.id)).toEqual(g.pointIds);for(const p of r.body.forecast.points){expect(p.returnedLatitude).toBeCloseTo(p.requestedLat,5);expect(p.returnedLongitude).toBeCloseTo(p.requestedLon,5);expect(p.elevation).toBeCloseTo(p.requestedLat*10,3);if(p.id==='kopavogur-town-route'){const def=kopavogurForecastPoint();expect(p.requestedLat).toBe(def.lat);expect(p.requestedLon).toBe(def.lon);expect(p.series.temperature_2m[0]).toBe(def.lat-60);expect(p.routeZ).toBeNull();expect(p.elevation).not.toBe(p.routeZ);}if(p.id==='reydarfjordur-route'){const rp=intermediateReydPoint(['eskifjordur','neskaupstadur'].includes(from));expect(p.requestedLat).toBe(rp.lat);expect(p.requestedLon).toBe(rp.lon);expect(p.series.temperature_2m[0]).toBe(rp.lat-60);}expect(p.series.temperature_2m[0]).toBeCloseTo(p.requestedLat-60,5);}}}}}
 }finally{if(oldKey===undefined)delete process.env.OPEN_METEO_API_KEY;else process.env.OPEN_METEO_API_KEY=oldKey;}
 },30000);
 it.each([false,true])("localFirst=%s: local/ring cache identity preserves the exact endpoint representation",async localFirst=>{
 const oldKey=process.env.OPEN_METEO_API_KEY;process.env.OPEN_METEO_API_KEY='test-key';vi.stubGlobal('fetch',markedFetch());
 try{const order=localFirst?['eskifjordur','egilsstadir','neskaupstadur']:['egilsstadir','neskaupstadur','eskifjordur'];for(const other of [...order,...order])for(const [from,to]of [['kopavogur',other],[other,'kopavogur']]){const o=resolveKopavogurOptions(from,to),g=resolveKopavogurGeometry(from,to,o.default,o),r=res();await dataHandler({method:'GET',query:{from,to,option:o.default,geometryId:g.geometryId}},r);expect(r.statusCode).toBe(200);expect(r.body.kopavogurVersion).toBe(g.kopavogurVersion);const points=r.body.forecast.points.filter(p=>p.id==='kopavogur-town-route'),def=kopavogurForecastPoint(other!=='egilsstadir');expect(points).toHaveLength(1);expect(points[0].requestedLat).toBe(def.lat);expect(points[0].requestedLon).toBe(def.lon);expect(points[0].series.temperature_2m[0]).toBe(def.lat-60);expect(points[0].routeZ).toBeNull();const rp=intermediateReydPoint(['eskifjordur','neskaupstadur'].includes(from)),intermediate=r.body.forecast.points.filter(p=>p.id==='reydarfjordur-route');expect(intermediate).toHaveLength(g.pointIds.includes('reydarfjordur-route')?1:0);if(intermediate.length){expect(intermediate[0].requestedLat).toBe(rp.lat);expect(intermediate[0].requestedLon).toBe(rp.lon);expect(intermediate[0].series.temperature_2m[0]).toBe(rp.lat-60);}}}
 finally{if(oldKey===undefined)delete process.env.OPEN_METEO_API_KEY;else process.env.OPEN_METEO_API_KEY=oldKey;}
 },30000);
});
