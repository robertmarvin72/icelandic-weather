// @vitest-environment node
import {describe,it,expect,vi,afterEach} from "vitest";
import fs from "node:fs";
import crypto from "node:crypto";
import {WINTER_ROUTE_PLACES} from "../../../src/lib/winterRoutePlaces.js";
import {hofnEndpoint,hofnForecastPoint} from "./hofnEndpoint.js";
import {loadGeometryDataset} from "./geometryDataset.js";
import {isHofnPair,isValidHofnOption,resolveHofnOptions,resolveHofnGeometry,hofnForecastPoints} from "./hofnNetworkRoute.js";
import {isDjupivogurPair} from "./djupivogurNetworkRoute.js";
import {isHofnPair as clientPair,isDjupivogurPair as clientDjupivogurPair,identityKindFor} from "../../../src/pages/winterRoutePairClassification.js";
import {classifyWinterRouteGeometryResponse,winterRouteOptionLabelKey} from "../../../src/lib/winterRouteGeometryResponse.js";
import {winterRouteTranslations as translations} from "../../../src/i18n/translations.winterRoute.js";
import geometryHandler from "../../winter-route-geometry.js";
import dataHandler from "../../winter-route-data.js";
import {__resetWinterRouteCacheForTests} from "./cache.js";
import {computeForecastWindow} from "./forecastFetch.js";
const others=WINTER_ROUTE_PLACES.filter(p=>isHofnPair('hofn',p.id)).map(p=>p.id);
const pairs=others.flatMap(id=>[['hofn',id],[id,'hofn']]);
function res(){return {statusCode:200,setHeader(){},status(n){this.statusCode=n;return this;},json(b){this.body=b;return this;},end(){}};}
function markedFetch(){return vi.fn(async input=>{const u=new URL(String(input));let body=[];if(!u.href.includes('faerdpunktar')&&!u.href.includes('faerd2017_1')){const lats=u.searchParams.get('latitude').split(',').map(Number),lons=u.searchParams.get('longitude').split(',').map(Number),hours=computeForecastWindow().expectedHours;body=lats.map((lat,i)=>({latitude:lat,longitude:lons[i],elevation:lat*10,utc_offset_seconds:0,hourly_units:{temperature_2m:'°C',wind_speed_10m:'m/s',wind_gusts_10m:'m/s',precipitation:'mm',weather_code:'wmo code'},hourly:{time:hours,temperature_2m:hours.map(()=>lat-60),wind_speed_10m:hours.map(()=>1),wind_gusts_10m:hours.map(()=>2),precipitation:hours.map(()=>0),weather_code:hours.map(()=>0)}}));}return {ok:true,text:async()=>JSON.stringify(body)};});}
afterEach(()=>{vi.unstubAllGlobals();__resetWinterRouteCacheForTests();});
const OLD_HOFN_POINT={id:'hofn-route',lat:64.157141,lon:-15.94023451,sourceId:3187,vertexIndex:1,nativeX:648823.46,nativeY:409639.78,nativeZ:16.0042};
describe("Höfn network",()=>{
 it("uses approved 3652END = ring 55362START (0 mm), real source Z, and preserves the older hofn-route point",()=>{
  const ds=loadGeometryDataset(),e=hofnEndpoint(ds),p=hofnForecastPoint(),selection=JSON.parse(fs.readFileSync('server_data/winter-route-approach-selections.json')).selections.hofn;
  expect(e).toEqual({placeId:'hofn',x:684051.542,y:425099.504});
  const a=ds.lines.find(l=>l.sourceId===3652),b=ds.lines.find(l=>l.sourceId===55362);expect(a.tier).toBe(2);expect(a.vertices).toHaveLength(3);expect(a.vertices[2]).toMatchObject({x:e.x,y:e.y,z:4.209});expect(b.vertices[0]).toMatchObject({x:e.x,y:e.y,z:4.209});
  expect(p).toMatchObject({id:'hofn-town-route',sourceId:3652,vertexIndex:2,objectid:1138,tier:2,nativeX:e.x,nativeY:e.y,nativeZ:4.209});
  expect(p.lat).toBe(selection.wgs84.latitude);expect(p.lon).toBe(selection.wgs84.longitude);expect(selection.source).toMatchObject({idferill:3652,objectid:5584,tier:-1,stored_field:'end'});
  expect(crypto.createHash('sha256').update(fs.readFileSync(selection.source.file)).digest('hex')).toBe(selection.source.sha256);
  expect(crypto.createHash('sha256').update(fs.readFileSync('docs/ai/tasks/ticket-501/owner-packages-2026-11-19/vegagerdin-ids/Vegagerdin-faerdferlar-WGS84.geojson')).digest('hex')).toBe('cab197ad1bdff7d020a782418bb7dfbd7f44297d1e3875d13c36a8a9f57488f2');
  // approved selection is the town junction, never the airport road point
  expect(selection.map_recommendation_reason).toContain('Flugvallarvegur');expect(selection.access_status).toBe('EXACT_GAP');
  const o=resolveHofnOptions('hofn','hella'),g=resolveHofnGeometry('hofn','hella',o.default,o),points=hofnForecastPoints(g.pointIds,'hofn');
  expect(points.find(x=>x.id==='hofn-route')).toMatchObject(OLD_HOFN_POINT);expect(points.find(x=>x.id==='hofn-town-route')).toEqual(p);
  expect(Math.hypot(OLD_HOFN_POINT.nativeX-p.nativeX,OLD_HOFN_POINT.nativeY-p.nativeY)).toBeGreaterThan(38000);
 });
 it("throws instead of guessing when the ring node is not the approved literal node",()=>{
  const ds=loadGeometryDataset(),broken={...ds,lines:ds.lines.map(l=>l.sourceId===55362?{...l,vertices:[{...l.vertices[0],x:l.vertices[0].x+.01},...l.vertices.slice(1)]}:l)};
  expect(()=>hofnEndpoint(broken)).toThrow('invalid_hofn_endpoint');
 });
 it("classifies 84 directions and excludes same-place/Vík/unknown; older Djúpivogur pairs stay Djúpivogur",()=>{
  expect(pairs).toHaveLength(84);
  for(const [from,to]of pairs){expect(clientPair(from,to)).toBe(true);expect(isHofnPair(from,to)).toBe(true);expect(identityKindFor(from,to)).toBe('hofn');expect(clientDjupivogurPair(from,to)).toBe(false);}
  for(const other of ['hofn','vik','unknown','grindavik'])for(const [from,to]of [['hofn',other],[other,'hofn']]){expect(isHofnPair(from,to)).toBe(false);expect(clientPair(from,to)).toBe(false);}
  expect(isDjupivogurPair('djupivogur','hofn')).toBe(false);expect(identityKindFor('djupivogur','egilsstadir')).toBe('djupivogur');
 });
 it.each([
  ['djupivogur',1],['faskrudsfjordur',1],['egilsstadir',1],['stykkisholmur',2],['grundarfjordur',2],['olafsvik',2],['selfoss',1],['reykjavik-raudavatn',1],['akureyri',1],['hvammstangi',2],['bildudalur',3],['kopasker',4],['raufarhofn',3]
 ].flatMap(([other,count])=>[false,true].map(reverse=>[other,count,reverse])))("%s offers %s option(s), reverse=%s: global minimum+100km rule on whole routes",(other,count,reverse)=>{
  const from=reverse?other:'hofn',to=reverse?'hofn':other,o=resolveHofnOptions(from,to);expect(o.offered).toHaveLength(count);
  const min=Math.min(...[...o.candidates.values()].map(g=>g.lengthM));expect(o.candidates.get(o.default).lengthM).toBe(min);expect(o.offered[0]).toBe(o.default);
  for(const [id,g]of o.candidates){if(o.offered.includes(id))expect(g.lengthM-min).toBeLessThanOrEqual(100000);else expect(g.lengthM-min).toBeGreaterThan(100000);}
  const lengths=o.offered.map(id=>o.candidates.get(id).lengthM);expect([...lengths].sort((a,b)=>a-b)).toEqual(lengths);
 });
 it("evaluates both Ring Road directions before the filter: Höfn is nearer to Hvammstangi/Hella via the south, but Egilsstaðir via the east",()=>{
  const south=resolveHofnOptions('hofn','hvammstangi');expect(south.default).toBe('hofn:akureyri:via-holtavorduheidi');expect(south.offered).toContain('hofn:akureyri:direct');
  const east=resolveHofnOptions('hofn','egilsstadir');expect(east.candidates.size).toBe(2);expect(east.offered).toEqual([east.default]);
  const sn=resolveHofnOptions('hofn','stykkisholmur');expect(sn.offered.every(id=>id.includes(':uncut'))).toBe(true);expect([...sn.candidates.keys()].some(id=>id.endsWith(':n-cut'))).toBe(true);
 });
 it("Höfn<->Djúpivogur: one 96 km route via the Ring Road plus the retained Djúpivogur town leg, never a guessed bridge",async()=>{
  for(const [from,to]of [['hofn','djupivogur'],['djupivogur','hofn']]){
   const o=resolveHofnOptions(from,to);expect(o.offered).toEqual(['hofn:djupivogur:uncut']);expect(o.candidates.size).toBe(2);
   const g=resolveHofnGeometry(from,to,o.default,o);expect(g.ok).toBe(true);expect(g.lengthM).toBeGreaterThan(96000);expect(g.lengthM).toBeLessThan(96700);
   expect(g.pointIds).toEqual(from==='hofn'?['hofn-town-route','hvalnes-route','thvotta-route','djupivogur-town-route']:['djupivogur-town-route','thvotta-route','hvalnes-route','hofn-town-route']);
   expect(g.allSlices.some(s=>s.sourceId===3761)).toBe(true);expect(g.allSlices.some(s=>s.sourceId===3652)).toBe(true);expect(g.components).toHaveLength(2);
   for(let i=1;i<g.allSlices.length;i++){const a=g.allSlices[i-1].toXY,b=g.allSlices[i].fromXY;if(a&&b)expect(Math.hypot(a.x-b.x,a.y-b.y)).toBeLessThanOrEqual(.005);}
   const r=res();await geometryHandler({method:'GET',query:{from,to}},r);expect(r.statusCode).toBe(200);expect(r.body.status).toBe('geometry_only');expect(r.body.selectedOption).toBe('hofn:djupivogur:uncut');expect(r.body.options).toHaveLength(1);
   expect(classifyWinterRouteGeometryResponse({httpStatus:200,payload:r.body,applied:{from,to}}).outcome).toBe('geometry_only');
  }
 });
 it("rejects invalid, excluded, foreign-family, identity-mismatch and same-place requests before upstream",async()=>{
  const fetch=vi.fn();vi.stubGlobal('fetch',fetch);const o=resolveHofnOptions('hofn','egilsstadir'),g=resolveHofnGeometry('hofn','egilsstadir',o.default,o);
  for(const [option,error,reason]of [['wrong','invalid_option'],['hofn:','invalid_option'],['djupivogur:akureyri:via-akureyri','invalid_option'],['hofn:akureyri:via-holtavorduheidi','unsupported','option_outside_distance_limit'],['hofn:akureyri:direct','unsupported','option_outside_distance_limit'],[o.default+':x','unsupported','option_outside_distance_limit']]){const r=res();await dataHandler({method:'GET',query:{from:'hofn',to:'egilsstadir',option,geometryId:g.geometryId}},r);expect(r.statusCode).toBe(400);expect(r.body.error).toBe(error);if(reason)expect(r.body.reason).toBe(reason);}
  {const r=res();await dataHandler({method:'GET',query:{from:'hofn',to:'egilsstadir',option:o.default,geometryId:'wrong'}},r);expect(r.statusCode).toBe(400);}
  {const r=res();await dataHandler({method:'GET',query:{from:'hofn',to:'egilsstadir',geometryId:g.geometryId}},r);expect(r.statusCode).toBe(400);}
  {const r=res();await geometryHandler({method:'GET',query:{from:'hofn',to:'egilsstadir',option:'bad'}},r);expect(r.statusCode).toBe(400);}
  {const r=res();await geometryHandler({method:'GET',query:{from:'hofn',to:'egilsstadir',option:'hofn:akureyri:direct'}},r);expect(r.statusCode).toBe(200);expect(r.body.status).toBe('unsupported');expect(r.body.reason).toBe('option_outside_distance_limit');}
  {const r=res();await geometryHandler({method:'GET',query:{from:'hofn',to:'hofn'}},r);expect(r.statusCode).toBe(200);expect(r.body.status).toBe('unsupported');expect(r.body.selectedOption).toBeUndefined();}
  for(const [from,to]of [['hofn','hofn']]){const r=res();await dataHandler({method:'GET',query:{from,to,option:'hofn:x',geometryId:'x'}},r);expect(r.statusCode).toBe(400);expect(r.body).toEqual({error:'unsupported',reason:'unsupported_pair'});}
  // Ticket #493 vik-network -- Vík (and Grindavík since its own round) are general network places with their own option families: a foreign-family option is a 400 invalid_option, never a supported route for this family.
  for(const [from,to]of [['hofn','vik'],['vik','hofn'],['hofn','grindavik'],['grindavik','hofn']]){const r=res();await dataHandler({method:'GET',query:{from,to,option:'hofn:x',geometryId:'x'}},r);expect(r.statusCode).toBe(400);expect(r.body.error).toBe('invalid_option');}
  expect(fetch).not.toHaveBeenCalled();
 });
 it.each(pairs)("%s → %s: real geometry API, points, labels, seams, edges and global100km",async(from,to)=>{
  const o=resolveHofnOptions(from,to),r=res();await geometryHandler({method:'GET',query:{from,to}},r);
  expect(r.statusCode).toBe(200);expect(r.body.status).toBe('geometry_only');expect(r.body.selectedOption).toBe(o.default);expect(r.body.options.map(x=>x.id)).toEqual(o.offered);expect(r.body.options.map(x=>x.lengthM)).toEqual(o.offered.map(id=>o.candidates.get(id).lengthM));
  expect(classifyWinterRouteGeometryResponse({httpStatus:200,payload:r.body,applied:{from,to}}).outcome).toBe('geometry_only');
  const missing={...r.body};delete missing.hofnVersion;expect(classifyWinterRouteGeometryResponse({httpStatus:200,payload:missing,applied:{from,to}}).outcome).toBe('error');
  const min=Math.min(...[...o.candidates.values()].map(g=>g.lengthM)),seen=new Set(),town=hofnForecastPoint();
  for(const option of o.offered){
   expect(isValidHofnOption(option)).toBe(true);const requested=res();await geometryHandler({method:'GET',query:{from,to,option}},requested);expect(requested.body.selectedOption).toBe(option);
   expect(classifyWinterRouteGeometryResponse({httpStatus:200,payload:requested.body,applied:{from,to,option}}).outcome).toBe('geometry_only');
   const key=winterRouteOptionLabelKey(option);expect(key).toMatch(/^winterRouteOptionHofn\d+$/);expect(translations.is[key]).toBeTruthy();expect(translations.en[key]).toBeTruthy();
   const g=resolveHofnGeometry(from,to,option,o);expect(g.ok).toBe(true);expect(g.lengthM-min).toBeLessThanOrEqual(100000);expect(requested.body.geometryId).toBe(g.geometryId);expect(requested.body.hofnVersion).toBe(g.hofnVersion);
   expect(from==='hofn'?g.pointIds[0]:g.pointIds.at(-1)).toBe('hofn-town-route');expect(g.pointIds.filter(id=>id==='hofn-town-route')).toHaveLength(1);
   const c=g.coordinates;expect(from==='hofn'?c[0]:c.at(-1)).toMatchObject({x:town.nativeX,y:town.nativeY});
   const fingerprint=JSON.stringify(g.coordinates);expect(seen.has(fingerprint)).toBe(false);seen.add(fingerprint);
   for(let i=1;i<g.allSlices.length;i++){const a=g.allSlices[i-1].toXY,b=g.allSlices[i].fromXY;if(a&&b)expect(Math.hypot(a.x-b.x,a.y-b.y)).toBeLessThanOrEqual(.005);}
   const edges=new Set();for(let i=1;i<g.coordinates.length;i++){const a=g.coordinates[i-1],b=g.coordinates[i];if(a.x===b.x&&a.y===b.y)continue;const k=[`${a.x}|${a.y}`,`${b.x}|${b.y}`].sort().join('~');expect(edges.has(k)).toBe(false);edges.add(k);}
   const points=hofnForecastPoints(g.pointIds,from);expect(points.map(p=>p.id)).toEqual(g.pointIds);for(const p of points)expect(g.coordinates.some(v=>v.x===p.nativeX&&v.y===p.nativeY)).toBe(true);
   expect(g.idButurList.length).toBeGreaterThan(0);expect(g.idButurList.every(Number.isInteger)).toBe(true);if(!g.idButurList.includes(907000037))expect(g.pointIds.some(id=>id.startsWith('throskuldar-'))).toBe(false);
   expect(g.pointIds.includes('hofn-route')).toBe(g.coordinates.some(v=>v.x===OLD_HOFN_POINT.nativeX&&v.y===OLD_HOFN_POINT.nativeY));
   const chain=g.pointIds.map(id=>g.pointChainageKm[id]);for(let i=1;i<chain.length;i++)expect(chain[i]).toBeGreaterThanOrEqual(chain[i-1]);
   expect(g.components.length).toBeGreaterThanOrEqual(1);expect(g.components.length).toBeLessThanOrEqual(5);
  }
  expect(o.candidates.get(o.default).lengthM).toBe(min);
 },30000);
 it.each([
  ...['djupivogur','faskrudsfjordur','egilsstadir','reykjavik-raudavatn','hella','akureyri','kopasker','husavik','stykkisholmur','bildudalur','isafjordur'].flatMap(other=>[false,true].map(reverseFirst=>[other,reverseFirst])),
 ])("%s reverse-first=%s: marked weather, cache, lat/lon, series and separate elevations for every offered option",async(other,reverseFirst)=>{
  const oldKey=process.env.OPEN_METEO_API_KEY;process.env.OPEN_METEO_API_KEY='test-key';
  try{
   const fetch=markedFetch();vi.stubGlobal('fetch',fetch);__resetWinterRouteCacheForTests();const order=[['hofn',other],[other,'hofn']];if(reverseFirst)order.reverse();const def=hofnForecastPoint();
   for(const [from,to]of order){const o=resolveHofnOptions(from,to);for(const option of o.offered){const g=resolveHofnGeometry(from,to,option,o);
    for(let repeat=0;repeat<2;repeat++){const before=fetch.mock.calls.length,r=res();await dataHandler({method:'GET',query:{from,to,option,geometryId:g.geometryId}},r);
     expect(r.statusCode).toBe(200);expect(r.body.hofnVersion).toBe(g.hofnVersion);expect(r.body.selectedOption).toBe(option);expect(r.body.forecast.available).toBe(true);if(repeat)expect(fetch.mock.calls.length).toBe(before);
     expect(r.body.forecast.points.map(p=>p.id)).toEqual(g.pointIds);
     for(const p of r.body.forecast.points){expect(p.returnedLatitude).toBeCloseTo(p.requestedLat,5);expect(p.returnedLongitude).toBeCloseTo(p.requestedLon,5);expect(p.elevation).toBeCloseTo(p.requestedLat*10,3);expect(p.series.temperature_2m[0]).toBeCloseTo(p.requestedLat-60,5);
      if(p.id==='hofn-town-route'){expect(p.requestedLat).toBe(def.lat);expect(p.requestedLon).toBe(def.lon);expect(p.series.temperature_2m[0]).toBe(def.lat-60);expect(p.routeZ).toBe(4.209);expect(p.elevation).not.toBe(p.routeZ);}
      if(p.id==='hofn-route'){expect(p.requestedLat).toBe(OLD_HOFN_POINT.lat);expect(p.requestedLon).toBe(OLD_HOFN_POINT.lon);expect(p.routeZ).toBe(OLD_HOFN_POINT.nativeZ);}
      if(p.id==='djupivogur-town-route')expect(p.routeZ).toBeNull();}
    }}}
   const times=new Set();for(const [from,to]of order){const o=resolveHofnOptions(from,to),g=resolveHofnGeometry(from,to,o.default,o),r=res();await dataHandler({method:'GET',query:{from,to,option:o.default,geometryId:g.geometryId}},r);times.add(JSON.stringify(r.body.forecast.points.map(p=>p.series.time??p.series.hours??null)));}
   expect(times.size).toBeGreaterThan(0);
  }finally{if(oldKey===undefined)delete process.env.OPEN_METEO_API_KEY;else process.env.OPEN_METEO_API_KEY=oldKey;}
 },60000);
 it("older Höfn-neighbour routes keep their pools: no hofn-town-route leaks into Djúpivogur or ring pairs",async()=>{
  const {resolveDjupivogurOptions,resolveDjupivogurGeometry}=await import("./djupivogurNetworkRoute.js");
  const o=resolveDjupivogurOptions('djupivogur','hella'),g=resolveDjupivogurGeometry('djupivogur','hella',o.default,o);expect(g.pointIds).not.toContain('hofn-town-route');expect(g.pointIds).toContain('hofn-route');
 });
});
