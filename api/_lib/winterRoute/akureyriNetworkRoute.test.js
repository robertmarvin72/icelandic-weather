// @vitest-environment node
import {describe,it,expect,vi,afterEach} from "vitest";
import fs from "node:fs";
import {WINTER_ROUTE_PLACES} from "../../../src/lib/winterRoutePlaces.js";
import {akureyriEndpoint,akureyriForecastPoint} from "./akureyriEndpoint.js";
import {loadGeometryDataset} from "./geometryDataset.js";
import {isAkureyriPair,isValidAkureyriOption,resolveAkureyriOptions,resolveAkureyriGeometry,akureyriForecastPoints} from "./akureyriNetworkRoute.js";
import {isAkureyriPair as clientPair,identityKindFor} from "../../../src/pages/winterRoutePairClassification.js";
import {classifyWinterRouteGeometryResponse,winterRouteOptionLabelKey} from "../../../src/lib/winterRouteGeometryResponse.js";
import {winterRouteTranslations as translations} from "../../../src/i18n/translations.winterRoute.js";
import geometryHandler from "../../winter-route-geometry.js";
import dataHandler from "../../winter-route-data.js";
import {__resetWinterRouteCacheForTests} from "./cache.js";
import {computeForecastWindow} from "./forecastFetch.js";
const others=WINTER_ROUTE_PLACES.filter(p=>!['akureyri','vik'].includes(p.id)).map(p=>p.id);
const pairs=others.flatMap(id=>[['akureyri',id],[id,'akureyri']]);
function res(){return {statusCode:200,setHeader(){},status(n){this.statusCode=n;return this;},json(b){this.body=b;return this;},end(){}};}
afterEach(()=>{vi.unstubAllGlobals();__resetWinterRouteCacheForTests();});
describe("Akureyri approved C endpoint",()=>{
 it("retains selected native ring junction, unknown height and old dataset version",()=>{
 const ds=loadGeometryDataset(),a=ds.lines.find(l=>l.sourceId===2940).vertices.at(-1),b=ds.lines.find(l=>l.sourceId===3876).vertices[0],p=akureyriForecastPoint();
 expect(a).toEqual(b);expect(akureyriEndpoint()).toEqual({placeId:'akureyri',x:a.x,y:a.y});expect(p).toMatchObject({nativeX:a.x,nativeY:a.y,nativeZ:null,tier:2,sourceId:2940,vertexIndex:2,objectid:331,lat:65.69570405,lon:-18.12371406});
 const probe=JSON.parse(fs.readFileSync('docs/ai/tasks/ticket-493/akureyri-network/evidence/probe-output.json'));
 expect(ds.datasetVersion).toBe(probe.runtime.datasetVersion);expect(probe.source.wgs84.slice(0,2)).toEqual([p.lon,p.lat]);
 expect(fs.readFileSync(p.selectionRef,'utf8')).toContain('Eigandi samþykkti C');
 });
 it("classifies exactly60 new directions and excludes same-place/Vík/unknown",()=>{
 expect(pairs).toHaveLength(60);
 for(const [from,to]of pairs){expect(isAkureyriPair(from,to)).toBe(true);expect(clientPair(from,to)).toBe(true);expect(identityKindFor(from,to)).toBe('akureyri');}
 for(const other of ['akureyri','vik','unknown'])for(const [from,to]of [['akureyri',other],[other,'akureyri']]){expect(clientPair(from,to)).toBe(false);expect(isAkureyriPair(from,to)).toBe(false);}
 });
 it.each(pairs)("%s → %s: real geometry API, points, labels, seams and global100km",async(from,to)=>{
 const o=resolveAkureyriOptions(from,to),r=res();await geometryHandler({method:'GET',query:{from,to}},r);
 expect(r.statusCode).toBe(200);expect(r.body.status).toBe('geometry_only');expect(r.body.selectedOption).toBe(o.default);
 expect(classifyWinterRouteGeometryResponse({httpStatus:200,payload:r.body,applied:{from,to}}).outcome).toBe('geometry_only');
 const missing={...r.body};delete missing.akureyriVersion;expect(classifyWinterRouteGeometryResponse({httpStatus:200,payload:missing,applied:{from,to}}).outcome).toBe('error');
 const min=Math.min(...[...o.candidates.values()].map(g=>g.lengthM)),seen=new Set();
 for(const option of o.offered){expect(isValidAkureyriOption(option)).toBe(true);const requested=res();await geometryHandler({method:'GET',query:{from,to,option}},requested);expect(requested.body.selectedOption).toBe(option);expect(classifyWinterRouteGeometryResponse({httpStatus:200,payload:requested.body,applied:{from,to,option}}).outcome).toBe('geometry_only');
 const key=winterRouteOptionLabelKey(option);expect(key).not.toBe('winterRouteOptionGeneric');expect(translations.is[key]).toBeTruthy();expect(translations.en[key]).toBeTruthy();expect(translations.en[key]).not.toBe('Via Akureyri');
 const g=resolveAkureyriGeometry(from,to,option);expect(g.ok).toBe(true);expect(g.lengthM-min).toBeLessThanOrEqual(100000);expect(from==='akureyri'?g.pointIds[0]:g.pointIds.at(-1)).toBe('akureyri-route');
 const fingerprint=JSON.stringify(g.coordinates);expect(seen.has(fingerprint)).toBe(false);seen.add(fingerprint);
 for(let i=1;i<g.allSlices.length;i++){const a=g.allSlices[i-1].toXY,b=g.allSlices[i].fromXY;if(a&&b)expect(Math.hypot(a.x-b.x,a.y-b.y)).toBeLessThanOrEqual(.005);}
 const edges=new Set();for(let i=1;i<g.coordinates.length;i++){const a=g.coordinates[i-1],b=g.coordinates[i];if(a.x===b.x&&a.y===b.y)continue;const k=[`${a.x}|${a.y}`,`${b.x}|${b.y}`].sort().join('~');expect(edges.has(k)).toBe(false);edges.add(k);}
 for(const p of akureyriForecastPoints(g.pointIds))expect(g.coordinates.some(v=>v.x===p.nativeX&&v.y===p.nativeY)).toBe(true);
 expect(g.allSlices.some(s=>[3394,2944,2932,3333,3362].includes(s.sourceId))).toBe(false);
 expect(g.pointIds.includes('olafsfjordur-route')).toBe(from==='olafsfjordur'||to==='olafsfjordur');expect(g.pointIds.includes('siglufjordur-route')).toBe(from==='siglufjordur'||to==='siglufjordur');
 if(from==='bildudalur'||to==='bildudalur'){expect(g.pointIds.includes('halfdan-route')).toBe(option.includes(':halfdan:'));expect(g.pointIds.includes('bildudalsvegur-route')).toBe(option.includes(':airport63:'));}
 if(!g.idButurList.includes(907000037))expect(g.pointIds.some(id=>id.startsWith('throskuldar-'))).toBe(false);if(!g.idButurList.includes(907010037))expect(g.pointIds).not.toContain('road68-route-point');
 }
 expect(o.candidates.get(o.default).lengthM).toBe(min);
 },30000);
 it.each([['dalvik',40675.2642028],['olafsfjordur',59271.9260989],['siglufjordur',76287.4979677]])("%s uses the real82/tunnel path without a selected-town pivot",(other,length)=>{
 const o=resolveAkureyriOptions('akureyri',other),g=resolveAkureyriGeometry('akureyri',other,o.default);expect(o.offered).toHaveLength(1);expect(g.lengthM).toBeCloseTo(length,4);expect(g.allSlices.some(s=>s.sourceId===15361)).toBe(other==='olafsfjordur');
 if(other==='siglufjordur'){const s=g.allSlices.find(s=>s.sourceId===3565);expect([s.fromIndex,s.toIndex]).toEqual([0,3]);}
 });
 it("offers only the measured short route to Hella and Reykjavík",()=>{
 for(const other of ['hella','reykjavik-raudavatn']){const o=resolveAkureyriOptions('akureyri',other);expect(o.offered).toEqual(['akureyri:via-holtavorduheidi']);expect(o.candidates.get('akureyri:via-akureyri').lengthM-o.candidates.get(o.default).lengthM).toBeGreaterThan(100000);}
 });
 it("rejects invalid/excluded/mismatched geometry before upstream",async()=>{
 const fetch=vi.fn();vi.stubGlobal('fetch',fetch);
 for(const option of ['wrong','akureyri:via-akureyri','akureyri:via-holtavorduheidi']){const r=res();await dataHandler({method:'GET',query:{from:'akureyri',to:'hella',option,geometryId:'wrong'}},r);expect(r.statusCode).toBe(400);}
 expect(fetch).not.toHaveBeenCalled();const r=res();await geometryHandler({method:'GET',query:{from:'akureyri',to:'hella',option:'akureyri:via-akureyri'}},r);expect(r.body.status).toBe('unsupported');expect(classifyWinterRouteGeometryResponse({httpStatus:200,payload:r.body,applied:{from:'akureyri',to:'hella',option:'akureyri:via-akureyri'}}).outcome).toBe('option_outside_distance_limit');
 });
 it.each(['dalvik','siglufjordur','olafsfjordur','reykjavik-raudavatn','egilsstadir','saudarkrokur','stykkisholmur','bildudalur'])("%s: marked weather, canonical cache, reverse-first order and display",async(other)=>{
 const oldKey=process.env.OPEN_METEO_API_KEY;process.env.OPEN_METEO_API_KEY='test-key';
 try{
 const fetch=vi.fn(async input=>{const u=new URL(String(input));let body=[];if(!u.href.includes('faerdpunktar')&&!u.href.includes('faerd2017_1')){const lats=u.searchParams.get('latitude').split(',').map(Number),lons=u.searchParams.get('longitude').split(',').map(Number),hours=computeForecastWindow().expectedHours;body=lats.map((lat,i)=>({latitude:lat,longitude:lons[i],elevation:lat*10,utc_offset_seconds:0,hourly_units:{temperature_2m:'°C',wind_speed_10m:'m/s',wind_gusts_10m:'m/s',precipitation:'mm',weather_code:'wmo code'},hourly:{time:hours,temperature_2m:hours.map(()=>lat-60),wind_speed_10m:hours.map(()=>1),wind_gusts_10m:hours.map(()=>2),precipitation:hours.map(()=>0),weather_code:hours.map(()=>0)}}));}return {ok:true,text:async()=>JSON.stringify(body)};});vi.stubGlobal('fetch',fetch);
 for(const reverseFirst of [false,true]){__resetWinterRouteCacheForTests();const order=[['akureyri',other],[other,'akureyri']];if(reverseFirst)order.reverse();for(const [from,to]of order){const o=resolveAkureyriOptions(from,to);for(const option of o.offered){const g=resolveAkureyriGeometry(from,to,option);for(let repeat=0;repeat<2;repeat++){const before=fetch.mock.calls.length,r=res();await dataHandler({method:'GET',query:{from,to,option,geometryId:g.geometryId}},r);expect(r.statusCode).toBe(200);expect(r.body.akureyriVersion).toBe(g.akureyriVersion);expect(r.body.forecast.available).toBe(true);if(repeat)expect(fetch.mock.calls.length).toBe(before);expect(r.body.forecast.points.map(p=>p.id)).toEqual(g.pointIds);for(const p of r.body.forecast.points){expect(p.returnedLatitude).toBeCloseTo(p.requestedLat,5);expect(p.returnedLongitude).toBeCloseTo(p.requestedLon,5);expect(p.elevation).toBeCloseTo(p.requestedLat*10,3);expect(p.series.temperature_2m[0]).toBeCloseTo(p.requestedLat-60,5);}}}}}
 }finally{if(oldKey===undefined)delete process.env.OPEN_METEO_API_KEY;else process.env.OPEN_METEO_API_KEY=oldKey;}
 },30000);
});
