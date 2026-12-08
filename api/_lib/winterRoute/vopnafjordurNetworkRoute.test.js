// @vitest-environment node
import {describe,it,expect,vi,afterEach} from "vitest";
import fs from "node:fs";
import crypto from "node:crypto";
import {WINTER_ROUTE_PLACES} from "../../../src/lib/winterRoutePlaces.js";
import {loadVopnafjordurRegionDataset} from "./vopnafjordurNetworkRoute.js";
import {loadGeometryDataset} from "./geometryDataset.js";
import {isVopnafjordurPair,isValidVopnafjordurOption,resolveVopnafjordurOptions,resolveVopnafjordurGeometry,vopnafjordurForecastPoints} from "./vopnafjordurNetworkRoute.js";
import {isVopnafjordurPair as clientPair,identityKindFor} from "../../../src/pages/winterRoutePairClassification.js";
import {classifyWinterRouteGeometryResponse,winterRouteOptionLabelKey} from "../../../src/lib/winterRouteGeometryResponse.js";
import {winterRouteTranslations as translations} from "../../../src/i18n/translations.winterRoute.js";
import geometryHandler from "../../winter-route-geometry.js";
import dataHandler from "../../winter-route-data.js";
import {__resetWinterRouteCacheForTests} from "./cache.js";
import {computeForecastWindow} from "./forecastFetch.js";
const others=WINTER_ROUTE_PLACES.filter(p=>isVopnafjordurPair('vopnafjordur',p.id)).map(p=>p.id);
const pairs=others.flatMap(id=>[['vopnafjordur',id],[id,'vopnafjordur']]);
function res(){return {statusCode:200,setHeader(){},status(n){this.statusCode=n;return this;},json(b){this.body=b;return this;},end(){}};}
afterEach(()=>{vi.unstubAllGlobals();__resetWinterRouteCacheForTests();});
describe("Vopnafjörður approved endpoint",()=>{
 it("retains selected3707END=3182START=3671END with real nativeZ32.8899 and49existinglines",()=>{
 const d=loadVopnafjordurRegionDataset(),v=d.lines.find(l=>l.sourceId===3182).vertices[0],n=d.lines.find(l=>l.sourceId===3671).vertices.at(-1),p=d.points[0];expect(d.lines).toHaveLength(49);expect(d.source.selectedSourceId).toBe(3707);expect([v.x,v.y,v.z]).toEqual([n.x,n.y,n.z]);expect(p).toMatchObject({sourceId:3182,vertexIndex:0,tier:0,objectid:3871,nativeX:v.x,nativeY:v.y,nativeZ:32.8899,lat:65.7641206,lon:-14.82399559,labelIs:'Vopnafjörður',labelEn:'Vopnafjörður'});
 const selected=JSON.parse(fs.readFileSync('server_data/winter-route-approach-selections.json')).selections.vopnafjordur;expect(selected).toMatchObject({selection_basis:'RETAINED_CANDIDATE_APPROVED_VIA_PROMPT',source:{idferill:3707,stored_field:'end'}});
 const raw=fs.readFileSync(d.source.file);expect(crypto.createHash('sha256').update(raw).digest('hex')).toBe(d.source.sha256);const owner=JSON.parse(raw),chosen=owner.features.find(f=>f.properties.IDFERILL===3707);expect(chosen.properties).toMatchObject({OBJECTID:4456,NAKVAEMNIFERLIS:0});expect(chosen.geometry.coordinates).toHaveLength(5);expect(chosen.geometry.coordinates.at(-1)).toEqual([p.lon,p.lat,p.nativeZ]);expect(chosen.geometry.coordinates.at(-1)).toEqual(owner.features.find(f=>f.properties.IDFERILL===3182).geometry.coordinates[0]);expect(chosen.geometry.coordinates.at(-1)).toEqual(owner.features.find(f=>f.properties.IDFERILL===3671).geometry.coordinates.at(-1));
 const candidate=JSON.parse(fs.readFileSync('server_data/winter-route-approach-analysis.json')).place_results.vopnafjordur.candidates[0],acquired=fs.readFileSync('docs/ai/tasks/ticket-500/acquisition/samples/'+candidate.raw_source_file);expect(crypto.createHash('sha256').update(acquired).digest('hex')).toBe(candidate.raw_source_sha256);const f=JSON.parse(acquired).features.find(f=>f.properties.IDFERILL===3707&&f.properties.OBJECTID===5587&&f.properties.NAKVAEMNIFERLIS===-1);expect(f.geometry.coordinates).toHaveLength(16);expect(f.geometry.coordinates.at(-1)).toEqual(chosen.geometry.coordinates.at(-1));
 expect(loadGeometryDataset().datasetVersion).toBe('f64c379cd8d029922c705bb14a9fa61b0f340358aa29235a7bf4cd639858f92a');
 });
 it("classifies exactly72 new directions and excludes same-place/Vík/unknown",()=>{
 expect(pairs).toHaveLength(72);
 for(const [from,to]of pairs){expect(isVopnafjordurPair(from,to)).toBe(true);expect(clientPair(from,to)).toBe(true);expect(identityKindFor(from,to)).toBe('vopnafjordur');}
 for(const other of ['vopnafjordur','vik','unknown'])for(const [from,to]of [['vopnafjordur',other],[other,'vopnafjordur']]){expect(clientPair(from,to)).toBe(false);expect(isVopnafjordurPair(from,to)).toBe(false);}
 });
 it.each(pairs)("%s → %s: real geometry API, points, labels, seams and global100km",async(from,to)=>{
 const o=resolveVopnafjordurOptions(from,to),r=res();await geometryHandler({method:'GET',query:{from,to}},r);
 expect(r.statusCode).toBe(200);expect(r.body.status).toBe('geometry_only');expect(r.body.selectedOption).toBe(o.default);
 expect(classifyWinterRouteGeometryResponse({httpStatus:200,payload:r.body,applied:{from,to}}).outcome).toBe('geometry_only');
 const missing={...r.body};delete missing.vopnafjordurVersion;expect(classifyWinterRouteGeometryResponse({httpStatus:200,payload:missing,applied:{from,to}}).outcome).toBe('error');
 const min=Math.min(...[...o.candidates.values()].map(g=>g.lengthM)),seen=new Set();
 for(const option of o.offered){expect(isValidVopnafjordurOption(option)).toBe(true);const requested=res();await geometryHandler({method:'GET',query:{from,to,option}},requested);expect(requested.body.selectedOption).toBe(option);expect(classifyWinterRouteGeometryResponse({httpStatus:200,payload:requested.body,applied:{from,to,option}}).outcome).toBe('geometry_only');
 const key=winterRouteOptionLabelKey(option);expect(key).not.toBe('winterRouteOptionGeneric');expect(translations.is[key]).toBeTruthy();expect(translations.en[key]).toBeTruthy();expect(translations.en[key]).not.toBe('Via Vopnafjordur');
 const g=resolveVopnafjordurGeometry(from,to,option,o);expect(g.ok).toBe(true);expect(g.lengthM-min).toBeLessThanOrEqual(100000);expect(from==='vopnafjordur'?g.pointIds[0]:g.pointIds.at(-1)).toBe('vopnafjordur-route');
 const fingerprint=JSON.stringify(g.coordinates);expect(seen.has(fingerprint)).toBe(false);seen.add(fingerprint);
 for(let i=1;i<g.allSlices.length;i++){const a=g.allSlices[i-1].toXY,b=g.allSlices[i].fromXY;if(a&&b)expect(Math.hypot(a.x-b.x,a.y-b.y)).toBeLessThanOrEqual(.005);}
 const edges=new Set();for(let i=1;i<g.coordinates.length;i++){const a=g.coordinates[i-1],b=g.coordinates[i];if(a.x===b.x&&a.y===b.y)continue;const k=[`${a.x}|${a.y}`,`${b.x}|${b.y}`].sort().join('~');expect(edges.has(k)).toBe(false);edges.add(k);}
 const points=vopnafjordurForecastPoints(g.pointIds);for(const p of points)expect(g.coordinates.some(v=>v.x===p.nativeX&&v.y===p.nativeY)).toBe(true);const ep=loadVopnafjordurRegionDataset().points[0];expect(points.filter(p=>p.nativeX===ep.nativeX&&p.nativeY===ep.nativeY)).toHaveLength(1);
 expect(g.allSlices.some(s=>[3707,3394,2944,2932,3333,3362].includes(s.sourceId))).toBe(false);
 expect(g.pointIds.includes('thorshofn-route')).toBe(g.coordinates.some(v=>v.x===665452.7800059647&&v.y===637750.8617147706));expect(g.pointIds.includes('raufarhofn-route')).toBe(g.coordinates.some(v=>v.x===636149.2197974474&&v.y===664463.9519105512));expect(g.pointIds.includes('kopasker-route')).toBe(g.coordinates.some(v=>v.x===614814.1598484402&&v.y===647447.7818656634));expect(g.pointIds.includes('husavik-route')).toBe(g.coordinates.some(v=>v.x===574827.1801499414&&v.y===616080.2014150918));expect(g.pointIds.includes('olafsfjordur-route')).toBe(from==='olafsfjordur'||to==='olafsfjordur');expect(g.pointIds.includes('siglufjordur-route')).toBe(from==='siglufjordur'||to==='siglufjordur');
 if(from==='bildudalur'||to==='bildudalur'){expect(g.pointIds.includes('halfdan-route')).toBe(option.includes(':halfdan:'));expect(g.pointIds.includes('bildudalsvegur-route')).toBe(option.includes(':airport63:'));}
 if(!g.idButurList.includes(907000037))expect(g.pointIds.some(id=>id.startsWith('throskuldar-'))).toBe(false);if(!g.idButurList.includes(907010037))expect(g.pointIds).not.toContain('road68-route-point');
 }
 expect(o.candidates.get(o.default).lengthM).toBe(min);
 },30000);
 it.each([['thorshofn',1,66725.29150854479],['raufarhofn',2,132427.47558798295],['kopasker',2,136547.2088189563],['husavik',3,182950.4269705119],['akureyri',2,212824.74824679596],['reykjahlid-myvatn',1,129875.59687402603],['egilsstadir',1,129036.33613238094],['reykjavik-raudavatn',2,583532.5246886122]])("%s: measured complete global minimum/options",(other,count,length)=>{
 const o=resolveVopnafjordurOptions('vopnafjordur',other);expect(o.offered).toHaveLength(count);expect(o.candidates.get(o.default).lengthM).toBeCloseTo(length,4);
 if(other==='egilsstadir')expect(o.offered).toEqual(['vopnafjordur:south85:coast85:via-akureyri']);
 if(other==='reykjavik-raudavatn'){expect(o.default).toBe('vopnafjordur:south85:coast85:via-holtavorduheidi');expect(o.offered.some(id=>id.includes(':north85:'))).toBe(true);expect(o.offered.some(id=>id.includes(':south85:'))).toBe(true);}
 },30000);
 it.each(['raufarhofn','kopasker'])("%s: direct local and Melrakkaslétta are retained without a compulsory ring pivot",other=>{
 for(const [from,to]of [['vopnafjordur',other],[other,'vopnafjordur']]){const o=resolveVopnafjordurOptions(from,to);expect(o.offered).toContain('vopnafjordur:north85:local:south85');expect(o.offered).toContain('vopnafjordur:north85:local:north870');for(const option of o.offered.filter(id=>id.includes(':local:'))){const g=resolveVopnafjordurGeometry(from,to,option,o);expect(g.components).toHaveLength(1);expect(g.components[0].tier).toBe(0);expect(g.allSlices.some(s=>s.sourceId===2443)).toBe(option.endsWith(':north870'));}}
 },30000);
 it("keeps the direct Thorshofn chain and excludes the too-long Husavik Melrakkasletta by the global minimum",()=>{
 for(const [from,to]of [['vopnafjordur','thorshofn'],['thorshofn','vopnafjordur']]){const o=resolveVopnafjordurOptions(from,to);expect(o.offered).toEqual(['vopnafjordur:north85:local:south85']);const g=resolveVopnafjordurGeometry(from,to,o.default,o);expect(g.components).toHaveLength(1);expect(g.pointIds).toEqual(from==='vopnafjordur'?['vopnafjordur-route','thorshofn-route']:['thorshofn-route','vopnafjordur-route']);}
 for(const [from,to]of [['vopnafjordur','husavik'],['husavik','vopnafjordur']]){const o=resolveVopnafjordurOptions(from,to),id='vopnafjordur:north85:local:north870';expect(o.default).toBe('vopnafjordur:south85:coast85:husavik:holasandur:direct');expect(o.candidates.get(id).lengthM-o.candidates.get(o.default).lengthM).toBeGreaterThan(100000);expect(o.offered).not.toContain(id);}
 },30000);
 it("rejects invalid/excluded/mismatched geometry before upstream",async()=>{
 const fetch=vi.fn();vi.stubGlobal('fetch',fetch);
 for(const option of ['wrong','vopnafjordur:north85:kaldakinn:via-akureyri','vopnafjordur:north85:kaldakinn:via-holtavorduheidi']){const r=res();await dataHandler({method:'GET',query:{from:'vopnafjordur',to:'hella',option,geometryId:'wrong'}},r);expect(r.statusCode).toBe(400);}
 expect(fetch).not.toHaveBeenCalled();const r=res();await geometryHandler({method:'GET',query:{from:'vopnafjordur',to:'hella',option:'vopnafjordur:north85:kaldakinn:via-akureyri'}},r);expect(r.body.status).toBe('unsupported');expect(classifyWinterRouteGeometryResponse({httpStatus:200,payload:r.body,applied:{from:'vopnafjordur',to:'hella',option:'vopnafjordur:north85:kaldakinn:via-akureyri'}}).outcome).toBe('option_outside_distance_limit');
 });
 it.each([
 ...['thorshofn','raufarhofn','kopasker','reykjahlid-myvatn','husavik','akureyri','dalvik','siglufjordur','olafsfjordur','reykjavik-raudavatn','egilsstadir','saudarkrokur','stykkisholmur'].flatMap(other=>[false,true].map(reverseFirst=>[other,reverseFirst,null])),
 ...resolveVopnafjordurOptions('vopnafjordur','bildudalur').offered.flatMap(option=>[false,true].map(reverseFirst=>['bildudalur',reverseFirst,option]))
 ])("%s reverse-first=%s option=%s: marked weather, cache and display",async(other,reverseFirst,onlyOption)=>{
 const oldKey=process.env.OPEN_METEO_API_KEY;process.env.OPEN_METEO_API_KEY='test-key';
 try{
 const fetch=vi.fn(async input=>{const u=new URL(String(input));let body=[];if(!u.href.includes('faerdpunktar')&&!u.href.includes('faerd2017_1')){const lats=u.searchParams.get('latitude').split(',').map(Number),lons=u.searchParams.get('longitude').split(',').map(Number),hours=computeForecastWindow().expectedHours;body=lats.map((lat,i)=>({latitude:lat,longitude:lons[i],elevation:lat*10,utc_offset_seconds:0,hourly_units:{temperature_2m:'°C',wind_speed_10m:'m/s',wind_gusts_10m:'m/s',precipitation:'mm',weather_code:'wmo code'},hourly:{time:hours,temperature_2m:hours.map(()=>lat-60),wind_speed_10m:hours.map(()=>1),wind_gusts_10m:hours.map(()=>2),precipitation:hours.map(()=>0),weather_code:hours.map(()=>0)}}));}return {ok:true,text:async()=>JSON.stringify(body)};});vi.stubGlobal('fetch',fetch);
 {__resetWinterRouteCacheForTests();const order=[['vopnafjordur',other],[other,'vopnafjordur']];if(reverseFirst)order.reverse();for(const [from,to]of order){const o=resolveVopnafjordurOptions(from,to);for(const option of onlyOption?[onlyOption]:o.offered){expect(o.offered).toContain(option);const g=resolveVopnafjordurGeometry(from,to,option,o);for(let repeat=0;repeat<2;repeat++){const before=fetch.mock.calls.length,r=res();await dataHandler({method:'GET',query:{from,to,option,geometryId:g.geometryId}},r);expect(r.statusCode).toBe(200);expect(r.body.vopnafjordurVersion).toBe(g.vopnafjordurVersion);expect(r.body.forecast.available).toBe(true);if(repeat)expect(fetch.mock.calls.length).toBe(before);expect(r.body.forecast.points.map(p=>p.id)).toEqual(g.pointIds);for(const p of r.body.forecast.points){expect(p.returnedLatitude).toBeCloseTo(p.requestedLat,5);expect(p.returnedLongitude).toBeCloseTo(p.requestedLon,5);expect(p.elevation).toBeCloseTo(p.requestedLat*10,3);if(p.id==='vopnafjordur-route'){expect(p.routeZ).toBe(32.8899);expect(p.elevation).not.toBe(p.routeZ);}expect(p.series.temperature_2m[0]).toBeCloseTo(p.requestedLat-60,5);}}}}}
 }finally{if(oldKey===undefined)delete process.env.OPEN_METEO_API_KEY;else process.env.OPEN_METEO_API_KEY=oldKey;}
 },30000);
});
