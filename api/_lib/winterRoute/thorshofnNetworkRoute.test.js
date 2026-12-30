// @vitest-environment node
import {describe,it,expect,vi,afterEach} from "vitest";
import fs from "node:fs";
import crypto from "node:crypto";
import {WINTER_ROUTE_PLACES} from "../../../src/lib/winterRoutePlaces.js";
import {loadThorshofnRegionDataset} from "./thorshofnNetworkRoute.js";
import {loadGeometryDataset} from "./geometryDataset.js";
import {isThorshofnPair,isValidThorshofnOption,resolveThorshofnOptions,resolveThorshofnGeometry,thorshofnForecastPoints} from "./thorshofnNetworkRoute.js";
import {isThorshofnPair as clientPair,identityKindFor} from "../../../src/pages/winterRoutePairClassification.js";
import {classifyWinterRouteGeometryResponse,winterRouteOptionLabelKey} from "../../../src/lib/winterRouteGeometryResponse.js";
import {winterRouteTranslations as translations} from "../../../src/i18n/translations.winterRoute.js";
import geometryHandler from "../../winter-route-geometry.js";
import dataHandler from "../../winter-route-data.js";
import {__resetWinterRouteCacheForTests} from "./cache.js";
import {computeForecastWindow} from "./forecastFetch.js";
const others=WINTER_ROUTE_PLACES.filter(p=>isThorshofnPair('thorshofn',p.id)).map(p=>p.id);
const pairs=others.flatMap(id=>[['thorshofn',id],[id,'thorshofn']]);
function res(){return {statusCode:200,setHeader(){},status(n){this.statusCode=n;return this;},json(b){this.body=b;return this;},end(){}};}
afterEach(()=>{vi.unstubAllGlobals();__resetWinterRouteCacheForTests();});
describe("Þórshöfn approved endpoint",()=>{
 it("retains owner-approved3508END=3259START,49existinglines and unknown height",()=>{
 const d=loadThorshofnRegionDataset(),v=d.lines.find(l=>l.sourceId===3508).vertices.at(-1),n=d.lines.find(l=>l.sourceId===3259).vertices[0],p=d.points[0];expect(d.lines).toHaveLength(49);expect(d.source.selectedSourceId).toBe(3508);expect(d.source.selectionRef).toContain("selections.thorshofn");expect([v.x,v.y]).toEqual([n.x,n.y]);expect(p).toMatchObject({sourceId:3508,vertexIndex:23,tier:0,objectid:4030,nativeX:v.x,nativeY:v.y,nativeZ:null,lat:66.19231148,lon:-15.32679644,labelIs:'Þórshöfn',labelEn:'Þórshöfn'});
 const selected=JSON.parse(fs.readFileSync('server_data/winter-route-approach-selections.json')).selections.thorshofn,raw=fs.readFileSync(selected.source.file);expect(crypto.createHash('sha256').update(raw).digest('hex')).toBe(selected.source.sha256);expect(selected).toMatchObject({selection_basis:'OWNER_APPROVED_RETAINED_APPROACH',source:{idferill:3508,objectid:4030,tier:0,stored_field:'end'},owner_approval:{date:'2026-12-08',reply:'Það er fínt'}});
 const owner=JSON.parse(raw),chosen=owner.features.find(f=>f.properties.IDFERILL===3508);expect(chosen.properties.OBJECTID).toBe(4030);expect(chosen.geometry.coordinates).toHaveLength(24);expect(chosen.geometry.coordinates.at(-1).slice(0,2)).toEqual([p.lon,p.lat]);expect(chosen.geometry.coordinates.at(-1)).toEqual(owner.features.find(f=>f.properties.IDFERILL===3259).geometry.coordinates[0]);
 expect(loadGeometryDataset().datasetVersion).toBe('f64c379cd8d029922c705bb14a9fa61b0f340358aa29235a7bf4cd639858f92a');
 });
 it("classifies exactly70 new directions and excludes same-place/Vík/unknown",()=>{
 expect(pairs).toHaveLength(70);
 for(const [from,to]of pairs){expect(isThorshofnPair(from,to)).toBe(true);expect(clientPair(from,to)).toBe(true);expect(identityKindFor(from,to)).toBe('thorshofn');}
 for(const other of ['thorshofn','vik','unknown'])for(const [from,to]of [['thorshofn',other],[other,'thorshofn']]){expect(clientPair(from,to)).toBe(false);expect(isThorshofnPair(from,to)).toBe(false);}
 });
 it.each(pairs)("%s → %s: real geometry API, points, labels, seams and global100km",async(from,to)=>{
 const o=resolveThorshofnOptions(from,to),r=res();await geometryHandler({method:'GET',query:{from,to}},r);
 expect(r.statusCode).toBe(200);expect(r.body.status).toBe('geometry_only');expect(r.body.selectedOption).toBe(o.default);
 expect(classifyWinterRouteGeometryResponse({httpStatus:200,payload:r.body,applied:{from,to}}).outcome).toBe('geometry_only');
 const missing={...r.body};delete missing.thorshofnVersion;expect(classifyWinterRouteGeometryResponse({httpStatus:200,payload:missing,applied:{from,to}}).outcome).toBe('error');
 const min=Math.min(...[...o.candidates.values()].map(g=>g.lengthM)),seen=new Set();
 for(const option of o.offered){expect(isValidThorshofnOption(option)).toBe(true);const requested=res();await geometryHandler({method:'GET',query:{from,to,option}},requested);expect(requested.body.selectedOption).toBe(option);expect(classifyWinterRouteGeometryResponse({httpStatus:200,payload:requested.body,applied:{from,to,option}}).outcome).toBe('geometry_only');
 const key=winterRouteOptionLabelKey(option);expect(key).not.toBe('winterRouteOptionGeneric');expect(translations.is[key]).toBeTruthy();expect(translations.en[key]).toBeTruthy();expect(translations.en[key]).not.toBe('Via Thorshofn');
 const g=resolveThorshofnGeometry(from,to,option,o);expect(g.ok).toBe(true);expect(g.lengthM-min).toBeLessThanOrEqual(100000);expect(from==='thorshofn'?g.pointIds[0]:g.pointIds.at(-1)).toBe('thorshofn-route');
 const fingerprint=JSON.stringify(g.coordinates);expect(seen.has(fingerprint)).toBe(false);seen.add(fingerprint);
 for(let i=1;i<g.allSlices.length;i++){const a=g.allSlices[i-1].toXY,b=g.allSlices[i].fromXY;if(a&&b)expect(Math.hypot(a.x-b.x,a.y-b.y)).toBeLessThanOrEqual(.005);}
 const edges=new Set();for(let i=1;i<g.coordinates.length;i++){const a=g.coordinates[i-1],b=g.coordinates[i];if(a.x===b.x&&a.y===b.y)continue;const k=[`${a.x}|${a.y}`,`${b.x}|${b.y}`].sort().join('~');expect(edges.has(k)).toBe(false);edges.add(k);}
 const points=thorshofnForecastPoints(g.pointIds);for(const p of points)expect(g.coordinates.some(v=>v.x===p.nativeX&&v.y===p.nativeY)).toBe(true);const ep=loadThorshofnRegionDataset().points[0];expect(points.filter(p=>p.nativeX===ep.nativeX&&p.nativeY===ep.nativeY)).toHaveLength(1);
 expect(g.allSlices.some(s=>[3394,2944,2932,3333,3362].includes(s.sourceId))).toBe(false);
 expect(g.pointIds.includes('kopasker-route')).toBe(g.coordinates.some(v=>v.x===614814.1598484402&&v.y===647447.7818656634));expect(g.pointIds.includes('husavik-route')).toBe(g.coordinates.some(v=>v.x===574827.1801499414&&v.y===616080.2014150918));expect(g.pointIds.includes('olafsfjordur-route')).toBe(from==='olafsfjordur'||to==='olafsfjordur');expect(g.pointIds.includes('siglufjordur-route')).toBe(from==='siglufjordur'||to==='siglufjordur');
 if(from==='bildudalur'||to==='bildudalur'){expect(g.pointIds.includes('halfdan-route')).toBe(option.includes(':halfdan:'));expect(g.pointIds.includes('bildudalsvegur-route')).toBe(option.includes(':airport63:'));}
 if(!g.idButurList.includes(907000037))expect(g.pointIds.some(id=>id.startsWith('throskuldar-'))).toBe(false);if(!g.idButurList.includes(907010037))expect(g.pointIds).not.toContain('road68-route-point');
 }
 expect(o.candidates.get(o.default).lengthM).toBe(min);
 },30000);
 it.each([['raufarhofn',2,65702.18407943817],['kopasker',2,69821.91731041152],['husavik',3,158821.9578299301],['akureyri',4,234203.1653890726],['reykjahlid-myvatn',4,196600.88838257082],['egilsstadir',1,195761.6276409257],['reykjavik-raudavatn',4,604910.9418308889]])("%s: measured complete global minimum/options",(other,count,length)=>{
 const o=resolveThorshofnOptions('thorshofn',other);expect(o.offered).toHaveLength(count);expect(o.candidates.get(o.default).lengthM).toBeCloseTo(length,4);
 if(other==='egilsstadir')expect(o.offered).toEqual(['thorshofn:east85:coast85:via-akureyri']);
 if(other==='reykjavik-raudavatn'){expect(o.offered.some(id=>id.includes(':west85:'))).toBe(true);expect(o.offered.some(id=>id.includes(':east85:'))).toBe(true);expect(o.offered.some(id=>id.includes(':melrakkasletta:'))).toBe(true);}
 },30000);
 it.each(['raufarhofn','kopasker','husavik'])("%s: direct local and Melrakkaslétta are retained without a compulsory ring pivot",other=>{
 for(const [from,to]of [['thorshofn',other],[other,'thorshofn']]){const o=resolveThorshofnOptions(from,to);expect(o.offered).toContain('thorshofn:west85:local:south85');expect(o.offered).toContain('thorshofn:west85:local:north870');for(const option of o.offered.filter(id=>id.includes(':local:'))){const g=resolveThorshofnGeometry(from,to,option,o);expect(g.components).toHaveLength(1);expect(g.components[0].tier).toBe(0);expect(g.allSlices.some(s=>s.sourceId===2443)).toBe(option.endsWith(':north870'));}}
 },30000);
 it("rejects invalid/excluded/mismatched geometry before upstream",async()=>{
 const fetch=vi.fn();vi.stubGlobal('fetch',fetch);
 for(const option of ['wrong','thorshofn:west85:kaldakinn:via-akureyri','thorshofn:west85:kaldakinn:via-holtavorduheidi']){const r=res();await dataHandler({method:'GET',query:{from:'thorshofn',to:'hella',option,geometryId:'wrong'}},r);expect(r.statusCode).toBe(400);}
 expect(fetch).not.toHaveBeenCalled();const r=res();await geometryHandler({method:'GET',query:{from:'thorshofn',to:'hella',option:'thorshofn:west85:kaldakinn:via-akureyri'}},r);expect(r.body.status).toBe('unsupported');expect(classifyWinterRouteGeometryResponse({httpStatus:200,payload:r.body,applied:{from:'thorshofn',to:'hella',option:'thorshofn:west85:kaldakinn:via-akureyri'}}).outcome).toBe('option_outside_distance_limit');
 });
 it.each([
 ...['raufarhofn','kopasker','reykjahlid-myvatn','husavik','akureyri','dalvik','siglufjordur','olafsfjordur','reykjavik-raudavatn','egilsstadir','saudarkrokur'].flatMap(other=>[false,true].map(reverseFirst=>[other,reverseFirst,null])),
 // Keep each CPU-heavy Stykkisholmur option within its own test budget.
 // Both directions, both cache orders and repeated-request assertions remain.
 ...resolveThorshofnOptions('thorshofn','stykkisholmur').offered.flatMap(option=>[false,true].map(reverseFirst=>['stykkisholmur',reverseFirst,option])),
 ...resolveThorshofnOptions('thorshofn','bildudalur').offered.flatMap(option=>[false,true].map(reverseFirst=>['bildudalur',reverseFirst,option]))
 ])("%s reverse-first=%s option=%s: marked weather, cache and display",async(other,reverseFirst,onlyOption)=>{
 const oldKey=process.env.OPEN_METEO_API_KEY;process.env.OPEN_METEO_API_KEY='test-key';
 try{
 const fetch=vi.fn(async input=>{const u=new URL(String(input));let body=[];if(!u.href.includes('faerdpunktar')&&!u.href.includes('faerd2017_1')){const lats=u.searchParams.get('latitude').split(',').map(Number),lons=u.searchParams.get('longitude').split(',').map(Number),hours=computeForecastWindow().expectedHours;body=lats.map((lat,i)=>({latitude:lat,longitude:lons[i],elevation:lat*10,utc_offset_seconds:0,hourly_units:{temperature_2m:'°C',wind_speed_10m:'m/s',wind_gusts_10m:'m/s',precipitation:'mm',weather_code:'wmo code'},hourly:{time:hours,temperature_2m:hours.map(()=>lat-60),wind_speed_10m:hours.map(()=>1),wind_gusts_10m:hours.map(()=>2),precipitation:hours.map(()=>0),weather_code:hours.map(()=>0)}}));}return {ok:true,text:async()=>JSON.stringify(body)};});vi.stubGlobal('fetch',fetch);
 {__resetWinterRouteCacheForTests();const order=[['thorshofn',other],[other,'thorshofn']];if(reverseFirst)order.reverse();for(const [from,to]of order){const o=resolveThorshofnOptions(from,to);for(const option of onlyOption?[onlyOption]:o.offered){expect(o.offered).toContain(option);const g=resolveThorshofnGeometry(from,to,option,o);for(let repeat=0;repeat<2;repeat++){const before=fetch.mock.calls.length,r=res();await dataHandler({method:'GET',query:{from,to,option,geometryId:g.geometryId}},r);expect(r.statusCode).toBe(200);expect(r.body.thorshofnVersion).toBe(g.thorshofnVersion);expect(r.body.forecast.available).toBe(true);if(repeat)expect(fetch.mock.calls.length).toBe(before);expect(r.body.forecast.points.map(p=>p.id)).toEqual(g.pointIds);for(const p of r.body.forecast.points){expect(p.returnedLatitude).toBeCloseTo(p.requestedLat,5);expect(p.returnedLongitude).toBeCloseTo(p.requestedLon,5);expect(p.elevation).toBeCloseTo(p.requestedLat*10,3);expect(p.series.temperature_2m[0]).toBeCloseTo(p.requestedLat-60,5);}}}}}
 }finally{if(oldKey===undefined)delete process.env.OPEN_METEO_API_KEY;else process.env.OPEN_METEO_API_KEY=oldKey;}
 },30000);
});
