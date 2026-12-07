// @vitest-environment node
import {describe,it,expect,vi,afterEach} from "vitest";
import fs from "node:fs";
import {WINTER_ROUTE_PLACES} from "../../../src/lib/winterRoutePlaces.js";
import {loadHusavikRegionDataset} from "./husavikRegionDataset.js";
import crypto from "node:crypto";
import {loadGeometryDataset} from "./geometryDataset.js";
import {isHusavikPair,isValidHusavikOption,resolveHusavikOptions,resolveHusavikGeometry,husavikForecastPoints} from "./husavikNetworkRoute.js";
import {isHusavikPair as clientPair,identityKindFor} from "../../../src/pages/winterRoutePairClassification.js";
import {classifyWinterRouteGeometryResponse,winterRouteOptionLabelKey} from "../../../src/lib/winterRouteGeometryResponse.js";
import {winterRouteTranslations as translations} from "../../../src/i18n/translations.winterRoute.js";
import geometryHandler from "../../winter-route-geometry.js";
import dataHandler from "../../winter-route-data.js";
import {__resetWinterRouteCacheForTests} from "./cache.js";
import {computeForecastWindow} from "./forecastFetch.js";
const others=WINTER_ROUTE_PLACES.filter(p=>isHusavikPair('husavik',p.id)).map(p=>p.id);
const pairs=others.flatMap(id=>[['husavik',id],[id,'husavik']]);
function res(){return {statusCode:200,setHeader(){},status(n){this.statusCode=n;return this;},json(b){this.body=b;return this;},end(){}};}
afterEach(()=>{vi.unstubAllGlobals();__resetWinterRouteCacheForTests();});
describe("Húsavík approved Kringlumýri endpoint",()=>{
 it("retains the approved3092START as literal3093END with unknown height and real ring seams",()=>{
 const local=loadHusavikRegionDataset(),point=local.points[0],v=local.lines.find(l=>l.sourceId===3093).vertices.at(-1);
 expect(local.lines).toHaveLength(10);expect(new Set(local.lines.map(l=>l.sourceId)).size).toBe(10);expect(point).toMatchObject({nativeX:v.x,nativeY:v.y,nativeZ:null,tier:0,sourceId:3093,vertexIndex:18,objectid:3420,lat:66.03234853,lon:-17.34984614});
 const selection=JSON.parse(fs.readFileSync('server_data/winter-route-approach-selections.json')).selections.husavik,raw=fs.readFileSync(selection.source.file);expect(crypto.createHash('sha256').update(raw).digest('hex')).toBe(selection.source.sha256);
 const approved=JSON.parse(raw).features.find(f=>f.properties.IDFERILL===3092&&f.properties.OBJECTID===5058&&f.properties.NAKVAEMNIFERLIS===-1);expect(approved.geometry.coordinates).toHaveLength(25);expect(approved.geometry.coordinates[0].slice(0,2)).toEqual([point.lon,point.lat]);
 const ownerRaw=fs.readFileSync(local.source.file);expect(crypto.createHash('sha256').update(ownerRaw).digest('hex')).toBe(local.source.sha256);const owner=JSON.parse(ownerRaw);expect(owner.features.find(f=>f.properties.IDFERILL===3092).geometry.coordinates[0]).toEqual(owner.features.find(f=>f.properties.IDFERILL===3093).geometry.coordinates.at(-1));
 const baseline=JSON.parse(fs.readFileSync('docs/ai/tasks/ticket-493/husavik-network/evidence/probe-output.json'));expect(baseline.source.objectid).toBe(3419);expect(baseline.source.tier).toBe(0);expect(loadGeometryDataset().datasetVersion).toBe('f64c379cd8d029922c705bb14a9fa61b0f340358aa29235a7bf4cd639858f92a');
 const coast=JSON.parse(fs.readFileSync('docs/ai/tasks/ticket-493/husavik-network/evidence/coast-exclusion.json'));expect(coast.rows).toHaveLength(62);expect(coast.minExtraM).toBeGreaterThan(100000);
 });
 it("classifies exactly62 new directions and excludes same-place/Vík/unknown",()=>{
 expect(pairs).toHaveLength(62);
 for(const [from,to]of pairs){expect(isHusavikPair(from,to)).toBe(true);expect(clientPair(from,to)).toBe(true);expect(identityKindFor(from,to)).toBe('husavik');}
 for(const other of ['husavik','vik','unknown'])for(const [from,to]of [['husavik',other],[other,'husavik']]){expect(clientPair(from,to)).toBe(false);expect(isHusavikPair(from,to)).toBe(false);}
 });
 it.each(pairs)("%s → %s: real geometry API, points, labels, seams and global100km",async(from,to)=>{
 const o=resolveHusavikOptions(from,to),r=res();await geometryHandler({method:'GET',query:{from,to}},r);
 expect(r.statusCode).toBe(200);expect(r.body.status).toBe('geometry_only');expect(r.body.selectedOption).toBe(o.default);
 expect(classifyWinterRouteGeometryResponse({httpStatus:200,payload:r.body,applied:{from,to}}).outcome).toBe('geometry_only');
 const missing={...r.body};delete missing.husavikVersion;expect(classifyWinterRouteGeometryResponse({httpStatus:200,payload:missing,applied:{from,to}}).outcome).toBe('error');
 const min=Math.min(...[...o.candidates.values()].map(g=>g.lengthM)),seen=new Set();
 for(const option of o.offered){expect(isValidHusavikOption(option)).toBe(true);const requested=res();await geometryHandler({method:'GET',query:{from,to,option}},requested);expect(requested.body.selectedOption).toBe(option);expect(classifyWinterRouteGeometryResponse({httpStatus:200,payload:requested.body,applied:{from,to,option}}).outcome).toBe('geometry_only');
 const key=winterRouteOptionLabelKey(option);expect(key).not.toBe('winterRouteOptionGeneric');expect(translations.is[key]).toBeTruthy();expect(translations.en[key]).toBeTruthy();expect(translations.en[key]).toContain(option.includes(':kaldakinn:')?'Kaldakinn':'Hólasandur');
 const g=resolveHusavikGeometry(from,to,option);expect(g.ok).toBe(true);expect(g.lengthM-min).toBeLessThanOrEqual(100000);expect(from==='husavik'?g.pointIds[0]:g.pointIds.at(-1)).toBe('husavik-route');
 const fingerprint=JSON.stringify(g.coordinates);expect(seen.has(fingerprint)).toBe(false);seen.add(fingerprint);
 for(let i=1;i<g.allSlices.length;i++){const a=g.allSlices[i-1].toXY,b=g.allSlices[i].fromXY;if(a&&b)expect(Math.hypot(a.x-b.x,a.y-b.y)).toBeLessThanOrEqual(.005);}
 const edges=new Set();for(let i=1;i<g.coordinates.length;i++){const a=g.coordinates[i-1],b=g.coordinates[i];if(a.x===b.x&&a.y===b.y)continue;const k=[`${a.x}|${a.y}`,`${b.x}|${b.y}`].sort().join('~');expect(edges.has(k)).toBe(false);edges.add(k);}
 for(const p of husavikForecastPoints(g.pointIds))expect(g.coordinates.some(v=>v.x===p.nativeX&&v.y===p.nativeY)).toBe(true);
 expect(g.allSlices.some(s=>[3394,2944,2932,3333,3362].includes(s.sourceId))).toBe(false);
 expect(g.pointIds.includes('olafsfjordur-route')).toBe(from==='olafsfjordur'||to==='olafsfjordur');expect(g.pointIds.includes('siglufjordur-route')).toBe(from==='siglufjordur'||to==='siglufjordur');
 if(from==='bildudalur'||to==='bildudalur'){expect(g.pointIds.includes('halfdan-route')).toBe(option.includes(':halfdan:'));expect(g.pointIds.includes('bildudalsvegur-route')).toBe(option.includes(':airport63:'));}
 if(!g.idButurList.includes(907000037))expect(g.pointIds.some(id=>id.startsWith('throskuldar-'))).toBe(false);if(!g.idButurList.includes(907010037))expect(g.pointIds).not.toContain('road68-route-point');
 }
 expect(o.candidates.get(o.default).lengthM).toBe(min);
 },30000);
 it.each([['dalvik',116056.47176197],['olafsfjordur',134653.13365807],['siglufjordur',151668.70552683]])("%s uses the real82/tunnel path without a selected-town pivot",(other,length)=>{
 const o=resolveHusavikOptions('husavik',other),g=resolveHusavikGeometry('husavik',other,o.default);expect(o.offered).toHaveLength(2);expect(o.default).toContain(':kaldakinn:');expect(g.lengthM).toBeCloseTo(length,4);expect(g.allSlices.some(s=>s.sourceId===15361)).toBe(other==='olafsfjordur');
 if(other==='siglufjordur'){const slice=g.allSlices.find(s=>s.sourceId===3565);expect([slice.fromIndex,slice.toIndex]).toEqual([0,3]);}
 });
 it("changes default with destination and compares all approaches to one minimum",()=>{
 expect(resolveHusavikOptions('husavik','akureyri').offered).toEqual(['husavik:kaldakinn:direct','husavik:holasandur:direct']);
 expect(resolveHusavikOptions('husavik','egilsstadir').offered).toEqual(['husavik:holasandur:via-akureyri','husavik:kaldakinn:via-akureyri']);
 const o=resolveHusavikOptions('husavik','bildudalur');expect(o.offered).toHaveLength(7);const excluded='husavik:holasandur:halfdan:via-baulan';expect(o.candidates.has(excluded)).toBe(true);expect(o.offered).not.toContain(excluded);expect(o.candidates.get(excluded).lengthM-o.candidates.get(o.default).lengthM).toBeGreaterThan(100000);
 });
 it("rejects invalid/excluded/mismatched geometry before upstream",async()=>{
 const fetch=vi.fn();vi.stubGlobal('fetch',fetch);
 for(const option of ['wrong','husavik:kaldakinn:via-akureyri','husavik:kaldakinn:via-holtavorduheidi']){const r=res();await dataHandler({method:'GET',query:{from:'husavik',to:'hella',option,geometryId:'wrong'}},r);expect(r.statusCode).toBe(400);}
 expect(fetch).not.toHaveBeenCalled();const r=res();await geometryHandler({method:'GET',query:{from:'husavik',to:'hella',option:'husavik:kaldakinn:via-akureyri'}},r);expect(r.body.status).toBe('unsupported');expect(classifyWinterRouteGeometryResponse({httpStatus:200,payload:r.body,applied:{from:'husavik',to:'hella',option:'husavik:kaldakinn:via-akureyri'}}).outcome).toBe('option_outside_distance_limit');
 });
 it.each(['akureyri','dalvik','siglufjordur','olafsfjordur','reykjavik-raudavatn','egilsstadir','saudarkrokur','stykkisholmur','bildudalur'].flatMap(other=>[false,true].map(reverseFirst=>[other,reverseFirst])))("%s reverse-first=%s: marked weather, cache and display",async(other,reverseFirst)=>{
 const oldKey=process.env.OPEN_METEO_API_KEY;process.env.OPEN_METEO_API_KEY='test-key';
 try{
 const fetch=vi.fn(async input=>{const u=new URL(String(input));let body=[];if(!u.href.includes('faerdpunktar')&&!u.href.includes('faerd2017_1')){const lats=u.searchParams.get('latitude').split(',').map(Number),lons=u.searchParams.get('longitude').split(',').map(Number),hours=computeForecastWindow().expectedHours;body=lats.map((lat,i)=>({latitude:lat,longitude:lons[i],elevation:lat*10,utc_offset_seconds:0,hourly_units:{temperature_2m:'°C',wind_speed_10m:'m/s',wind_gusts_10m:'m/s',precipitation:'mm',weather_code:'wmo code'},hourly:{time:hours,temperature_2m:hours.map(()=>lat-60),wind_speed_10m:hours.map(()=>1),wind_gusts_10m:hours.map(()=>2),precipitation:hours.map(()=>0),weather_code:hours.map(()=>0)}}));}return {ok:true,text:async()=>JSON.stringify(body)};});vi.stubGlobal('fetch',fetch);
 {__resetWinterRouteCacheForTests();const order=[['husavik',other],[other,'husavik']];if(reverseFirst)order.reverse();for(const [from,to]of order){const o=resolveHusavikOptions(from,to);for(const option of o.offered){const g=resolveHusavikGeometry(from,to,option);for(let repeat=0;repeat<2;repeat++){const before=fetch.mock.calls.length,r=res();await dataHandler({method:'GET',query:{from,to,option,geometryId:g.geometryId}},r);expect(r.statusCode).toBe(200);expect(r.body.husavikVersion).toBe(g.husavikVersion);expect(r.body.forecast.available).toBe(true);if(repeat)expect(fetch.mock.calls.length).toBe(before);expect(r.body.forecast.points.map(p=>p.id)).toEqual(g.pointIds);for(const p of r.body.forecast.points){expect(p.returnedLatitude).toBeCloseTo(p.requestedLat,5);expect(p.returnedLongitude).toBeCloseTo(p.requestedLon,5);expect(p.elevation).toBeCloseTo(p.requestedLat*10,3);expect(p.series.temperature_2m[0]).toBeCloseTo(p.requestedLat-60,5);}}}}}
 }finally{if(oldKey===undefined)delete process.env.OPEN_METEO_API_KEY;else process.env.OPEN_METEO_API_KEY=oldKey;}
 },30000);
});
