// @vitest-environment node
import {describe,it,expect,vi,afterEach} from "vitest";
import fs from "node:fs";
import crypto from "node:crypto";
import {WINTER_ROUTE_PLACES} from "../../../src/lib/winterRoutePlaces.js";
import {loadNeskaupstadurRegionDataset,neskaupstadurLocalPolicy} from "./neskaupstadurNetworkRoute.js";
import {loadGeometryDataset} from "./geometryDataset.js";
import {isNeskaupstadurPair,isValidNeskaupstadurOption,resolveNeskaupstadurOptions,resolveNeskaupstadurGeometry,neskaupstadurForecastPoints} from "./neskaupstadurNetworkRoute.js";
import {isNeskaupstadurPair as clientPair,identityKindFor} from "../../../src/pages/winterRoutePairClassification.js";
import {classifyWinterRouteGeometryResponse,winterRouteOptionLabelKey} from "../../../src/lib/winterRouteGeometryResponse.js";
import {winterRouteTranslations as translations} from "../../../src/i18n/translations.winterRoute.js";
import geometryHandler from "../../winter-route-geometry.js";
import dataHandler from "../../winter-route-data.js";
import {__resetWinterRouteCacheForTests} from "./cache.js";
import {computeForecastWindow} from "./forecastFetch.js";
const others=WINTER_ROUTE_PLACES.filter(p=>isNeskaupstadurPair('neskaupstadur',p.id)).map(p=>p.id);
const pairs=others.flatMap(id=>[['neskaupstadur',id],[id,'neskaupstadur']]);
function res(){return {statusCode:200,setHeader(){},status(n){this.statusCode=n;return this;},json(b){this.body=b;return this;},end(){}};}
afterEach(()=>{vi.unstubAllGlobals();__resetWinterRouteCacheForTests();});
describe("Neskaupstaður network",()=>{
 it("retains the selected source, all eight original lines and unknown route elevation",()=>{
 const d=loadNeskaupstadurRegionDataset(),p=d.points[0],raw=fs.readFileSync(d.source.file),owner=JSON.parse(raw);
 expect(crypto.createHash('sha256').update(raw).digest('hex')).toBe(d.source.sha256);
 expect(d.lines.map(l=>l.sourceId)).toEqual([3320,3319,2722,19522,2799,2864,2831,2812]);
 for(const l of d.lines){const f=owner.features.find(f=>f.properties.IDFERILL===l.sourceId);expect(l).toMatchObject({objectid:f.properties.OBJECTID,tier:0,idbutur:f.properties.IDBUTUR,veghluti:f.properties.VEGHLUTI});expect(l.vertices).toHaveLength(f.geometry.coordinates.length);expect(l.vertices.map(v=>v.z)).toEqual(f.geometry.coordinates.map(v=>v[2]));}
 expect(p).toMatchObject({sourceId:3320,vertexIndex:19,objectid:4329,nativeZ:null,lat:65.14719331,lon:-13.71556128});
 const selection=JSON.parse(fs.readFileSync('server_data/winter-route-approach-selections.json')).selections.neskaupstadur,source=fs.readFileSync(selection.source.file);expect(crypto.createHash('sha256').update(source).digest('hex')).toBe(selection.source.sha256);
 const selected=JSON.parse(source).features.find(f=>f.properties.IDFERILL===2832&&f.properties.OBJECTID===5114);expect(selected.geometry.coordinates).toHaveLength(22);expect(selected.geometry.coordinates[0].slice(0,2)).toEqual([p.lon,p.lat]);
 expect(owner.features.find(f=>f.properties.IDFERILL===2832).geometry.coordinates).toHaveLength(9);
 expect(loadGeometryDataset().datasetVersion).toBe('f64c379cd8d029922c705bb14a9fa61b0f340358aa29235a7bf4cd639858f92a');
 const policy=neskaupstadurLocalPolicy([...d.lines,{sourceId:999,veghluti:99}]);expect(policy.rules).toHaveLength(8);expect(policy.rules.find(r=>r.sourceId===2831)).toMatchObject({direction:'forward',directionBasis:'OWNER_APPROVED_MVP_ASSUMPTION'});expect(policy.rules.filter(r=>r.sourceId!==2831).every(r=>r.direction==='both')).toBe(true);
 });
 it("classifies all74 directions and excludes same-place/Vík/unknown",()=>{
 expect(pairs).toHaveLength(74);for(const [from,to]of pairs){expect(clientPair(from,to)).toBe(true);expect(identityKindFor(from,to)).toBe('neskaupstadur');}
 for(const other of ['neskaupstadur','vik','unknown','eskifjordur'])expect(isNeskaupstadurPair('neskaupstadur',other)).toBe(false);
 });
 it.each([false,true])("reverse=%s: source-direction roundabout, actual inner joins and Selfoss under100km",reverse=>{
 const from=reverse?'selfoss':'neskaupstadur',to=reverse?'neskaupstadur':'selfoss',o=resolveNeskaupstadurOptions(from,to),g=resolveNeskaupstadurGeometry(from,to,o.default,o);
 expect(o.offered).toHaveLength(2);const diff=o.candidates.get(o.offered[1]).lengthM-g.lengthM;expect(diff).toBeGreaterThan(98000);expect(diff).toBeLessThanOrEqual(100000);
 const circle=g.allSlices.filter(s=>s.sourceId===2831);expect(circle.every(s=>s.direction==='forward')).toBe(true);expect(circle.map(s=>[s.fromIndex,s.toIndex])).toEqual(reverse?[[5,7],[0,2]]:[[2,4]]);
 const local=g.allSlices.filter(s=>[3320,3319,2722,19522,2799,2864,2831,2812].includes(s.sourceId));for(let i=1;i<local.length;i++)expect([local[i-1].toXY.x,local[i-1].toXY.y]).toEqual([local[i].fromXY.x,local[i].fromXY.y]);
 expect(g.allSlices.some(s=>s.sourceId===2722)).toBe(true);expect(g.allSlices.some(s=>s.sourceId===3279)).toBe(false);
 });
 it("rejects invalid, excluded and mismatched requests before upstream",async()=>{
 const fetch=vi.fn();vi.stubGlobal('fetch',fetch);const o=resolveNeskaupstadurOptions('neskaupstadur','egilsstadir');
 for(const option of ['wrong','neskaupstadur:akureyri:via-holtavorduheidi',o.default]){const r=res();await dataHandler({method:'GET',query:{from:'neskaupstadur',to:'egilsstadir',option,geometryId:'wrong'}},r);expect(r.statusCode).toBe(400);}expect(fetch).not.toHaveBeenCalled();
 });

 it.each(pairs)("%s → %s: real geometry API, points, labels, seams and global100km",async(from,to)=>{
 const o=resolveNeskaupstadurOptions(from,to),r=res();await geometryHandler({method:'GET',query:{from,to}},r);
 expect(r.statusCode).toBe(200);expect(r.body.status).toBe('geometry_only');expect(r.body.selectedOption).toBe(o.default);
 expect(classifyWinterRouteGeometryResponse({httpStatus:200,payload:r.body,applied:{from,to}}).outcome).toBe('geometry_only');
 const missing={...r.body};delete missing.neskaupstadurVersion;expect(classifyWinterRouteGeometryResponse({httpStatus:200,payload:missing,applied:{from,to}}).outcome).toBe('error');
 const min=Math.min(...[...o.candidates.values()].map(g=>g.lengthM)),seen=new Set();
 for(const option of o.offered){expect(isValidNeskaupstadurOption(option)).toBe(true);const requested=res();await geometryHandler({method:'GET',query:{from,to,option}},requested);expect(requested.body.selectedOption).toBe(option);expect(classifyWinterRouteGeometryResponse({httpStatus:200,payload:requested.body,applied:{from,to,option}}).outcome).toBe('geometry_only');
 const key=winterRouteOptionLabelKey(option);expect(key).not.toBe('winterRouteOptionGeneric');expect(translations.is[key]).toBeTruthy();expect(translations.en[key]).toBeTruthy();expect(translations.en[key]).not.toBe('Via Neskaupstadur');
 const g=resolveNeskaupstadurGeometry(from,to,option,o);expect(g.ok).toBe(true);expect(g.lengthM-min).toBeLessThanOrEqual(100000);expect(from==='neskaupstadur'?g.pointIds[0]:g.pointIds.at(-1)).toBe('neskaupstadur-route');
 const fingerprint=JSON.stringify(g.coordinates);expect(seen.has(fingerprint)).toBe(false);seen.add(fingerprint);
 for(let i=1;i<g.allSlices.length;i++){const a=g.allSlices[i-1].toXY,b=g.allSlices[i].fromXY;if(a&&b)expect(Math.hypot(a.x-b.x,a.y-b.y)).toBeLessThanOrEqual(.005);}
 const edges=new Set();for(let i=1;i<g.coordinates.length;i++){const a=g.coordinates[i-1],b=g.coordinates[i];if(a.x===b.x&&a.y===b.y)continue;const k=[`${a.x}|${a.y}`,`${b.x}|${b.y}`].sort().join('~');expect(edges.has(k)).toBe(false);edges.add(k);}
 const points=neskaupstadurForecastPoints(g.pointIds);for(const p of points)expect(g.coordinates.some(v=>v.x===p.nativeX&&v.y===p.nativeY)).toBe(true);const ep=loadNeskaupstadurRegionDataset().points[0];expect(points.filter(p=>p.nativeX===ep.nativeX&&p.nativeY===ep.nativeY)).toHaveLength(1);
 expect(g.allSlices.some(s=>[3279].includes(s.sourceId))).toBe(false);
 expect(g.pointIds.includes('thorshofn-route')).toBe(g.coordinates.some(v=>v.x===665452.7800059647&&v.y===637750.8617147706));expect(g.pointIds.includes('raufarhofn-route')).toBe(g.coordinates.some(v=>v.x===636149.2197974474&&v.y===664463.9519105512));expect(g.pointIds.includes('kopasker-route')).toBe(g.coordinates.some(v=>v.x===614814.1598484402&&v.y===647447.7818656634));expect(g.pointIds.includes('husavik-route')).toBe(g.coordinates.some(v=>v.x===574827.1801499414&&v.y===616080.2014150918));expect(g.pointIds.includes('olafsfjordur-route')).toBe(from==='olafsfjordur'||to==='olafsfjordur');expect(g.pointIds.includes('siglufjordur-route')).toBe(from==='siglufjordur'||to==='siglufjordur');
 if(from==='bildudalur'||to==='bildudalur'){expect(g.pointIds.includes('halfdan-route')).toBe(option.includes(':halfdan:'));expect(g.pointIds.includes('bildudalsvegur-route')).toBe(option.includes(':airport63:'));}
 if(!g.idButurList.includes(907000037))expect(g.pointIds.some(id=>id.startsWith('throskuldar-'))).toBe(false);if(!g.idButurList.includes(907010037))expect(g.pointIds).not.toContain('road68-route-point');
 }
 expect(o.candidates.get(o.default).lengthM).toBe(min);
 },30000);
 it.each([
 ...['egilsstadir','reykjavik-raudavatn','kopasker','vopnafjordur','husavik','stykkisholmur'].flatMap(other=>[false,true].map(reverseFirst=>[other,reverseFirst,null])),
 ...resolveNeskaupstadurOptions('neskaupstadur','bildudalur').offered.flatMap(option=>[false,true].map(reverseFirst=>['bildudalur',reverseFirst,option]))
 ])("%s reverse-first=%s option=%s: marked weather, cache and display",async(other,reverseFirst,onlyOption)=>{
 const oldKey=process.env.OPEN_METEO_API_KEY;process.env.OPEN_METEO_API_KEY='test-key';
 try{
 const fetch=vi.fn(async input=>{const u=new URL(String(input));let body=[];if(!u.href.includes('faerdpunktar')&&!u.href.includes('faerd2017_1')){const lats=u.searchParams.get('latitude').split(',').map(Number),lons=u.searchParams.get('longitude').split(',').map(Number),hours=computeForecastWindow().expectedHours;body=lats.map((lat,i)=>({latitude:lat,longitude:lons[i],elevation:lat*10,utc_offset_seconds:0,hourly_units:{temperature_2m:'°C',wind_speed_10m:'m/s',wind_gusts_10m:'m/s',precipitation:'mm',weather_code:'wmo code'},hourly:{time:hours,temperature_2m:hours.map(()=>lat-60),wind_speed_10m:hours.map(()=>1),wind_gusts_10m:hours.map(()=>2),precipitation:hours.map(()=>0),weather_code:hours.map(()=>0)}}));}return {ok:true,text:async()=>JSON.stringify(body)};});vi.stubGlobal('fetch',fetch);
 {__resetWinterRouteCacheForTests();const order=[['neskaupstadur',other],[other,'neskaupstadur']];if(reverseFirst)order.reverse();for(const [from,to]of order){const o=resolveNeskaupstadurOptions(from,to);for(const option of onlyOption?[onlyOption]:o.offered){expect(o.offered).toContain(option);const g=resolveNeskaupstadurGeometry(from,to,option,o);for(let repeat=0;repeat<2;repeat++){const before=fetch.mock.calls.length,r=res();await dataHandler({method:'GET',query:{from,to,option,geometryId:g.geometryId}},r);expect(r.statusCode).toBe(200);expect(r.body.neskaupstadurVersion).toBe(g.neskaupstadurVersion);expect(r.body.forecast.available).toBe(true);if(repeat)expect(fetch.mock.calls.length).toBe(before);expect(r.body.forecast.points.map(p=>p.id)).toEqual(g.pointIds);for(const p of r.body.forecast.points){expect(p.returnedLatitude).toBeCloseTo(p.requestedLat,5);expect(p.returnedLongitude).toBeCloseTo(p.requestedLon,5);expect(p.elevation).toBeCloseTo(p.requestedLat*10,3);if(p.id==='neskaupstadur-route'){expect(p.routeZ).toBeNull();expect(p.elevation).not.toBe(p.routeZ);}expect(p.series.temperature_2m[0]).toBeCloseTo(p.requestedLat-60,5);}}}}}
 }finally{if(oldKey===undefined)delete process.env.OPEN_METEO_API_KEY;else process.env.OPEN_METEO_API_KEY=oldKey;}
 },30000);
});
