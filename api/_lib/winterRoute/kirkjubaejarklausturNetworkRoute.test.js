// @vitest-environment node
import {describe,it,expect,vi,afterEach} from "vitest";
import fs from "node:fs";
import crypto from "node:crypto";
import {WINTER_ROUTE_PLACES} from "../../../src/lib/winterRoutePlaces.js";
import {kirkjubaejarklausturEndpoint,kirkjubaejarklausturForecastPoint} from "./kirkjubaejarklausturEndpoint.js";
import {loadGeometryDataset} from "./geometryDataset.js";
import {isKirkjubaejarklausturPair,isValidKirkjubaejarklausturOption,resolveKirkjubaejarklausturOptions,resolveKirkjubaejarklausturGeometry,kirkjubaejarklausturForecastPoints} from "./kirkjubaejarklausturNetworkRoute.js";
import {isHofnPair} from "./hofnNetworkRoute.js";
import {isDjupivogurPair} from "./djupivogurNetworkRoute.js";
import {isKirkjubaejarklausturPair as clientPair,isHofnPair as clientHofnPair,isDjupivogurPair as clientDjupivogurPair,identityKindFor} from "../../../src/pages/winterRoutePairClassification.js";
import {classifyWinterRouteGeometryResponse,winterRouteOptionLabelKey} from "../../../src/lib/winterRouteGeometryResponse.js";
import {winterRouteTranslations as translations} from "../../../src/i18n/translations.winterRoute.js";
import geometryHandler from "../../winter-route-geometry.js";
import dataHandler from "../../winter-route-data.js";
import {__resetWinterRouteCacheForTests} from "./cache.js";
import {computeForecastWindow} from "./forecastFetch.js";
const others=WINTER_ROUTE_PLACES.filter(p=>isKirkjubaejarklausturPair('kirkjubaejarklaustur',p.id)).map(p=>p.id);
const pairs=others.flatMap(id=>[['kirkjubaejarklaustur',id],[id,'kirkjubaejarklaustur']]);
function res(){return {statusCode:200,setHeader(){},status(n){this.statusCode=n;return this;},json(b){this.body=b;return this;},end(){}};}
function markedFetch(){return vi.fn(async input=>{const u=new URL(String(input));let body=[];if(!u.href.includes('faerdpunktar')&&!u.href.includes('faerd2017_1')){const lats=u.searchParams.get('latitude').split(',').map(Number),lons=u.searchParams.get('longitude').split(',').map(Number),hours=computeForecastWindow().expectedHours;body=lats.map((lat,i)=>({latitude:lat,longitude:lons[i],elevation:lat*10,utc_offset_seconds:0,hourly_units:{temperature_2m:'°C',wind_speed_10m:'m/s',wind_gusts_10m:'m/s',precipitation:'mm',weather_code:'wmo code'},hourly:{time:hours,temperature_2m:hours.map(()=>lat-60),wind_speed_10m:hours.map(()=>1),wind_gusts_10m:hours.map(()=>2),precipitation:hours.map(()=>0),weather_code:hours.map(()=>0)}}));}return {ok:true,text:async()=>JSON.stringify(body)};});}
afterEach(()=>{vi.unstubAllGlobals();__resetWinterRouteCacheForTests();});
const OLD_KIR_POINT={id:'kirkjubaejarklaustur-route',lat:63.95659416,lon:-17.45932652,sourceId:1964,vertexIndex:1,nativeX:575503.254,nativeY:384599.86,nativeZ:55.244};
const NUPSSTADUR_POINT={id:'nupsstadur-route',lat:63.79467017,lon:-18.03969197,sourceId:8675,vertexIndex:4,nativeX:547338.551,nativeY:365986.872,nativeZ:0};
describe("Kirkjubæjarklaustur network",()=>{
  it("uses approved 2313END = ring 2313 vertex 6 (a real tier-2 node), real source Z 24.2, bridges the roundabout through retained line 8675 and preserves the older points",()=>{
  const ds=loadGeometryDataset(),e=kirkjubaejarklausturEndpoint(ds),p=kirkjubaejarklausturForecastPoint(),selection=JSON.parse(fs.readFileSync('server_data/winter-route-approach-selections.json')).selections.kirkjubaejarklaustur;
  expect(e).toEqual({placeId:'kirkjubaejarklaustur',x:547336.4823,y:365988.029});
  const a=ds.lines.find(l=>l.sourceId===2313),loop=ds.lines.find(l=>l.sourceId===8675),next=ds.lines.find(l=>l.sourceId===2409);expect(a.tier).toBe(2);expect(a.vertices).toHaveLength(7);expect(a.vertices[6]).toMatchObject({x:e.x,y:e.y,z:24.2});
  expect(a.vertices[4]).toMatchObject({x:loop.vertices[0].x,y:loop.vertices[0].y});expect(a.vertices[5]).toMatchObject({x:loop.vertices[1].x,y:loop.vertices[1].y});expect(loop.vertices[2]).toMatchObject({x:next.vertices[0].x,y:next.vertices[0].y});expect(loop.vertices[3]).toMatchObject({x:next.vertices[1].x,y:next.vertices[1].y});
  expect(p).toMatchObject({id:'kirkjubaejarklaustur-town-route',sourceId:2313,vertexIndex:6,objectid:1070,tier:2,nativeX:e.x,nativeY:e.y,nativeZ:24.2});
  expect(p.lat).toBe(selection.wgs84.latitude);expect(p.lon).toBe(selection.wgs84.longitude);expect(selection.source).toMatchObject({idferill:2313,objectid:5747,tier:-1,stored_field:'end'});
  expect(crypto.createHash('sha256').update(fs.readFileSync(selection.source.file)).digest('hex')).toBe(selection.source.sha256);
  const raw=JSON.parse(fs.readFileSync(selection.source.file)).features.find(f=>f.properties.IDFERILL===2313&&f.properties.OBJECTID===5747);expect(raw.geometry.coordinates.at(-1)).toEqual([e.x,e.y,24.2]);
  expect(crypto.createHash('sha256').update(fs.readFileSync('docs/ai/tasks/ticket-501/owner-packages-2026-11-19/vegagerdin-ids/Vegagerdin-faerdferlar-WGS84.geojson')).digest('hex')).toBe('cab197ad1bdff7d020a782418bb7dfbd7f44297d1e3875d13c36a8a9f57488f2');
  expect(selection.access_status).toBe('EXACT_GAP');expect(selection.approach_is).toContain('Klausturveg');
  const o=resolveKirkjubaejarklausturOptions('kirkjubaejarklaustur','hella'),g=resolveKirkjubaejarklausturGeometry('kirkjubaejarklaustur','hella',o.default,o),points=kirkjubaejarklausturForecastPoints(g.pointIds,'kirkjubaejarklaustur','hella');
  expect(points.find(x=>x.id==='kirkjubaejarklaustur-town-route')).toEqual(p);expect(g.pointIds).not.toContain('nupsstadur-route');
  expect(Math.hypot(NUPSSTADUR_POINT.nativeX-p.nativeX,NUPSSTADUR_POINT.nativeY-p.nativeY)).toBeLessThan(2.5);expect(Math.hypot(OLD_KIR_POINT.nativeX-p.nativeX,OLD_KIR_POINT.nativeY-p.nativeY)).toBeGreaterThan(33000);
 });
 it("throws instead of guessing when the ring node or the roundabout bridge is not the approved literal node",()=>{
  const ds=loadGeometryDataset(),move=id=>({...ds,lines:ds.lines.map(l=>l.sourceId===id?{...l,vertices:[{...l.vertices[0],x:l.vertices[0].x+.01},...l.vertices.slice(1)]}:l)});
  expect(()=>kirkjubaejarklausturEndpoint({...ds,lines:ds.lines.map(l=>l.sourceId===2313?{...l,vertices:[...l.vertices.slice(0,6),{...l.vertices[6],x:l.vertices[6].x+.01}]}:l)})).toThrow('invalid_kirkjubaejarklaustur_endpoint');
  expect(()=>kirkjubaejarklausturEndpoint(move(8675))).toThrow('invalid_kirkjubaejarklaustur_endpoint');expect(()=>kirkjubaejarklausturEndpoint(move(2409))).toThrow('invalid_kirkjubaejarklaustur_endpoint');
 });
 it("classifies 86 directions and excludes same-place/Vík/unknown; older Höfn and Djúpivogur pairs keep their own identity",()=>{
  expect(pairs).toHaveLength(86);expect(others).toHaveLength(43);expect(others).toContain('hofn');expect(others).toContain('djupivogur');
  for(const [from,to]of pairs){expect(clientPair(from,to)).toBe(true);expect(isKirkjubaejarklausturPair(from,to)).toBe(true);expect(identityKindFor(from,to)).toBe('kirkjubaejarklaustur');expect(clientHofnPair(from,to)).toBe(false);expect(clientDjupivogurPair(from,to)).toBe(false);}
  for(const other of ['kirkjubaejarklaustur','vik','unknown','grindavik'])for(const [from,to]of [['kirkjubaejarklaustur',other],[other,'kirkjubaejarklaustur']]){expect(isKirkjubaejarklausturPair(from,to)).toBe(false);expect(clientPair(from,to)).toBe(false);}
  expect(isHofnPair('hofn','djupivogur')).toBe(true);expect(identityKindFor('hofn','djupivogur')).toBe('hofn');expect(identityKindFor('hofn','akureyri')).toBe('hofn');expect(identityKindFor('djupivogur','egilsstadir')).toBe('djupivogur');expect(isDjupivogurPair('djupivogur','hofn')).toBe(false);
 });
 it.each([
  ['hofn',1],['djupivogur',1],['faskrudsfjordur',1],['egilsstadir',1],['stykkisholmur',2],['grundarfjordur',2],['olafsvik',2],['selfoss',1],['reykjavik-raudavatn',1],['hella',1],['akureyri',2],['hvammstangi',1],['isafjordur',2],['husavik',3],['bildudalur',3],['kopasker',5],['raufarhofn',3]
 ].flatMap(([other,count])=>[false,true].map(reverse=>[other,count,reverse])))("%s offers %s option(s), reverse=%s: global minimum+100km rule on whole routes",(other,count,reverse)=>{
  const from=reverse?other:'kirkjubaejarklaustur',to=reverse?'kirkjubaejarklaustur':other,o=resolveKirkjubaejarklausturOptions(from,to);expect(o.offered).toHaveLength(count);
  const min=Math.min(...[...o.candidates.values()].map(g=>g.lengthM));expect(o.candidates.get(o.default).lengthM).toBe(min);expect(o.offered[0]).toBe(o.default);
  for(const [id,g]of o.candidates){if(o.offered.includes(id))expect(g.lengthM-min).toBeLessThanOrEqual(100000);else expect(g.lengthM-min).toBeGreaterThan(100000);}
  const lengths=o.offered.map(id=>o.candidates.get(id).lengthM);expect([...lengths].sort((a,b)=>a-b)).toEqual(lengths);
 });
 it("evaluates both Ring Road directions before the filter: west for Hvammstangi/Hella, east for Egilsstaðir/Höfn, both for Akureyri",()=>{
  const west=resolveKirkjubaejarklausturOptions('kirkjubaejarklaustur','hvammstangi');expect(west.default).toBe('kirkjubaejarklaustur:akureyri:via-holtavorduheidi');expect(west.candidates.has('kirkjubaejarklaustur:akureyri:direct')).toBe(true);expect(west.offered).toEqual([west.default]);
  const east=resolveKirkjubaejarklausturOptions('kirkjubaejarklaustur','egilsstadir');expect(east.candidates.size).toBe(2);expect(east.offered).toEqual([east.default]);expect(east.default).toBe('kirkjubaejarklaustur:akureyri:via-akureyri');
  const ak=resolveKirkjubaejarklausturOptions('kirkjubaejarklaustur','akureyri');expect(ak.offered).toEqual(['kirkjubaejarklaustur:akureyri:via-holtavorduheidi','kirkjubaejarklaustur:akureyri:direct']);expect(ak.candidates.get(ak.offered[0]).lengthM).toBeLessThan(ak.candidates.get(ak.offered[1]).lengthM);
  const sn=resolveKirkjubaejarklausturOptions('kirkjubaejarklaustur','stykkisholmur');expect(sn.offered.every(id=>id.includes(':uncut'))).toBe(true);expect([...sn.candidates.keys()].some(id=>id.endsWith(':n-cut'))).toBe(true);
  const kop=resolveKirkjubaejarklausturOptions('kirkjubaejarklaustur','kopasker');expect(kop.offered).toContain('kirkjubaejarklaustur:kopasker:south870:kaldakinn:n-cut');expect(kop.offered).toContain('kirkjubaejarklaustur:kopasker:south870:kaldakinn:uncut');
  expect(winterRouteOptionLabelKey('kirkjubaejarklaustur:kopasker:south870:kaldakinn:n-cut')).not.toBe(winterRouteOptionLabelKey('kirkjubaejarklaustur:kopasker:south870:kaldakinn:uncut'));
 });
 it("Kirkjubæjarklaustur<->Höfn: one 181 km Ring Road route between the two approved ring nodes, no town leg, never a guessed bridge",async()=>{
  for(const [from,to]of [['kirkjubaejarklaustur','hofn'],['hofn','kirkjubaejarklaustur']]){
   const o=resolveKirkjubaejarklausturOptions(from,to);expect(o.offered).toEqual(['kirkjubaejarklaustur:hofn:uncut']);expect(o.candidates.size).toBe(2);
   const g=resolveKirkjubaejarklausturGeometry(from,to,o.default,o);expect(g.ok).toBe(true);expect(g.lengthM).toBeGreaterThan(180000);expect(g.lengthM).toBeLessThan(182000);
   const ids=['kirkjubaejarklaustur-town-route','kirkjubaejarklaustur-route','fagurholsmyri-route','hofn-route','hofn-town-route'];expect(g.pointIds).toEqual(from==='kirkjubaejarklaustur'?ids:[...ids].reverse());
   expect(g.allSlices.some(s=>s.sourceId===2313)).toBe(true);expect(g.allSlices.some(s=>s.sourceId===55362)).toBe(true);expect(g.allSlices.some(s=>s.sourceId===3761)).toBe(false);expect(g.components).toHaveLength(1);
   for(let i=1;i<g.allSlices.length;i++){const a=g.allSlices[i-1].toXY,b=g.allSlices[i].fromXY;if(a&&b)expect(Math.hypot(a.x-b.x,a.y-b.y)).toBeLessThanOrEqual(.005);}
   const r=res();await geometryHandler({method:'GET',query:{from,to}},r);expect(r.statusCode).toBe(200);expect(r.body.status).toBe('geometry_only');expect(r.body.selectedOption).toBe('kirkjubaejarklaustur:hofn:uncut');expect(r.body.options).toHaveLength(1);expect(r.body.kirkjubaejarklausturVersion).toBeTruthy();expect(r.body.hofnVersion).toBeUndefined();
   expect(classifyWinterRouteGeometryResponse({httpStatus:200,payload:r.body,applied:{from,to}}).outcome).toBe('geometry_only');
  }
 });
 it("Kirkjubæjarklaustur<->Djúpivogur: one 277 km route via the Ring Road plus the retained Djúpivogur town leg, never a guessed bridge",async()=>{
  for(const [from,to]of [['kirkjubaejarklaustur','djupivogur'],['djupivogur','kirkjubaejarklaustur']]){
   const o=resolveKirkjubaejarklausturOptions(from,to);expect(o.offered).toEqual(['kirkjubaejarklaustur:djupivogur:uncut']);expect(o.candidates.size).toBe(2);
   const g=resolveKirkjubaejarklausturGeometry(from,to,o.default,o);expect(g.ok).toBe(true);expect(g.lengthM).toBeGreaterThan(277000);expect(g.lengthM).toBeLessThan(277500);
   const ids=['kirkjubaejarklaustur-town-route','kirkjubaejarklaustur-route','fagurholsmyri-route','hofn-route','hvalnes-route','thvotta-route','djupivogur-town-route'];expect(g.pointIds).toEqual(from==='kirkjubaejarklaustur'?ids:[...ids].reverse());
   expect(g.pointIds).not.toContain('hofn-town-route');expect(g.allSlices.some(s=>s.sourceId===3761)).toBe(true);expect(g.allSlices.some(s=>s.sourceId===2313)).toBe(true);expect(g.components).toHaveLength(2);
   for(let i=1;i<g.allSlices.length;i++){const a=g.allSlices[i-1].toXY,b=g.allSlices[i].fromXY;if(a&&b)expect(Math.hypot(a.x-b.x,a.y-b.y)).toBeLessThanOrEqual(.005);}
   const r=res();await geometryHandler({method:'GET',query:{from,to}},r);expect(r.statusCode).toBe(200);expect(r.body.status).toBe('geometry_only');expect(r.body.selectedOption).toBe('kirkjubaejarklaustur:djupivogur:uncut');expect(r.body.options).toHaveLength(1);
   expect(classifyWinterRouteGeometryResponse({httpStatus:200,payload:r.body,applied:{from,to}}).outcome).toBe('geometry_only');
  }
 });
 it("rejects invalid, excluded, foreign-family, identity-mismatch and same-place requests before upstream",async()=>{
  const fetch=vi.fn();vi.stubGlobal('fetch',fetch);const o=resolveKirkjubaejarklausturOptions('kirkjubaejarklaustur','egilsstadir'),g=resolveKirkjubaejarklausturGeometry('kirkjubaejarklaustur','egilsstadir',o.default,o);
  for(const [option,error,reason]of [['wrong','invalid_option'],['kirkjubaejarklaustur:','invalid_option'],['djupivogur:akureyri:via-akureyri','invalid_option'],['hofn:akureyri:via-akureyri','invalid_option'],['kirkjubaejarklaustur:akureyri:via-holtavorduheidi','unsupported','option_outside_distance_limit'],['kirkjubaejarklaustur:akureyri:direct','unsupported','option_outside_distance_limit'],[o.default+':x','unsupported','option_outside_distance_limit']]){const r=res();await dataHandler({method:'GET',query:{from:'kirkjubaejarklaustur',to:'egilsstadir',option,geometryId:g.geometryId}},r);expect(r.statusCode).toBe(400);expect(r.body.error).toBe(error);if(reason)expect(r.body.reason).toBe(reason);}
  {const r=res();await dataHandler({method:'GET',query:{from:'kirkjubaejarklaustur',to:'egilsstadir',option:o.default,geometryId:'wrong'}},r);expect(r.statusCode).toBe(400);}
  {const r=res();await dataHandler({method:'GET',query:{from:'kirkjubaejarklaustur',to:'egilsstadir',geometryId:g.geometryId}},r);expect(r.statusCode).toBe(400);}
  {const r=res();await geometryHandler({method:'GET',query:{from:'kirkjubaejarklaustur',to:'egilsstadir',option:'bad'}},r);expect(r.statusCode).toBe(400);}
  {const r=res();await geometryHandler({method:'GET',query:{from:'kirkjubaejarklaustur',to:'egilsstadir',option:'kirkjubaejarklaustur:akureyri:direct'}},r);expect(r.statusCode).toBe(200);expect(r.body.status).toBe('unsupported');expect(r.body.reason).toBe('option_outside_distance_limit');}
  {const r=res();await geometryHandler({method:'GET',query:{from:'kirkjubaejarklaustur',to:'kirkjubaejarklaustur'}},r);expect(r.statusCode).toBe(200);expect(r.body.status).toBe('unsupported');expect(r.body.selectedOption).toBeUndefined();}
  for(const [from,to]of [['kirkjubaejarklaustur','kirkjubaejarklaustur']]){const r=res();await dataHandler({method:'GET',query:{from,to,option:'kirkjubaejarklaustur:x',geometryId:'x'}},r);expect(r.statusCode).toBe(400);expect(r.body).toEqual({error:'unsupported',reason:'unsupported_pair'});}
  // Ticket #493 vik-network -- Vík (and Grindavík since its own round) are general network places with their own option families: a foreign-family option is a 400 invalid_option, never a supported route for this family.
  for(const [from,to]of [['kirkjubaejarklaustur','vik'],['vik','kirkjubaejarklaustur'],['kirkjubaejarklaustur','grindavik'],['grindavik','kirkjubaejarklaustur']]){const r=res();await dataHandler({method:'GET',query:{from,to,option:'kirkjubaejarklaustur:x',geometryId:'x'}},r);expect(r.statusCode).toBe(400);expect(r.body.error).toBe('invalid_option');}
  expect(fetch).not.toHaveBeenCalled();
 });
 it.each(pairs)("%s → %s: real geometry API, points, labels, seams, edges and global100km",async(from,to)=>{
  const o=resolveKirkjubaejarklausturOptions(from,to),r=res();await geometryHandler({method:'GET',query:{from,to}},r);
  expect(r.statusCode).toBe(200);expect(r.body.status).toBe('geometry_only');expect(r.body.selectedOption).toBe(o.default);expect(r.body.options.map(x=>x.id)).toEqual(o.offered);expect(r.body.options.map(x=>x.lengthM)).toEqual(o.offered.map(id=>o.candidates.get(id).lengthM));
  expect(classifyWinterRouteGeometryResponse({httpStatus:200,payload:r.body,applied:{from,to}}).outcome).toBe('geometry_only');
  const missing={...r.body};delete missing.kirkjubaejarklausturVersion;expect(classifyWinterRouteGeometryResponse({httpStatus:200,payload:missing,applied:{from,to}}).outcome).toBe('error');
  const min=Math.min(...[...o.candidates.values()].map(g=>g.lengthM)),seen=new Set(),town=kirkjubaejarklausturForecastPoint();
  for(const option of o.offered){
   expect(isValidKirkjubaejarklausturOption(option)).toBe(true);const requested=res();await geometryHandler({method:'GET',query:{from,to,option}},requested);expect(requested.body.selectedOption).toBe(option);
   expect(classifyWinterRouteGeometryResponse({httpStatus:200,payload:requested.body,applied:{from,to,option}}).outcome).toBe('geometry_only');
   const key=winterRouteOptionLabelKey(option);expect(key).toMatch(/^winterRouteOptionKirkjubaejarklaustur\d+$/);expect(translations.is[key]).toBeTruthy();expect(translations.en[key]).toBeTruthy();
   const g=resolveKirkjubaejarklausturGeometry(from,to,option,o);expect(g.ok).toBe(true);expect(g.lengthM-min).toBeLessThanOrEqual(100000);expect(requested.body.geometryId).toBe(g.geometryId);expect(requested.body.kirkjubaejarklausturVersion).toBe(g.kirkjubaejarklausturVersion);
   expect(from==='kirkjubaejarklaustur'?g.pointIds[0]:g.pointIds.at(-1)).toBe('kirkjubaejarklaustur-town-route');expect(g.pointIds.filter(id=>id==='kirkjubaejarklaustur-town-route')).toHaveLength(1);
   const c=g.coordinates;expect(from==='kirkjubaejarklaustur'?c[0]:c.at(-1)).toMatchObject({x:town.nativeX,y:town.nativeY});
   const fingerprint=JSON.stringify(g.coordinates);expect(seen.has(fingerprint)).toBe(false);seen.add(fingerprint);
   for(let i=1;i<g.allSlices.length;i++){const a=g.allSlices[i-1].toXY,b=g.allSlices[i].fromXY;if(a&&b)expect(Math.hypot(a.x-b.x,a.y-b.y)).toBeLessThanOrEqual(.005);}
   const edges=new Set();for(let i=1;i<g.coordinates.length;i++){const a=g.coordinates[i-1],b=g.coordinates[i];if(a.x===b.x&&a.y===b.y)continue;const k=[`${a.x}|${a.y}`,`${b.x}|${b.y}`].sort().join('~');expect(edges.has(k)).toBe(false);edges.add(k);}
   const points=kirkjubaejarklausturForecastPoints(g.pointIds,from,to);expect(points.map(p=>p.id)).toEqual(g.pointIds);for(const p of points)expect(g.coordinates.some(v=>v.x===p.nativeX&&v.y===p.nativeY)).toBe(true);
   expect(g.idButurList.length).toBeGreaterThan(0);expect(g.idButurList.every(Number.isInteger)).toBe(true);if(!g.idButurList.includes(907000037))expect(g.pointIds.some(id=>id.startsWith('throskuldar-'))).toBe(false);
   expect(g.pointIds.includes('kirkjubaejarklaustur-route')).toBe(g.coordinates.some(v=>v.x===OLD_KIR_POINT.nativeX&&v.y===OLD_KIR_POINT.nativeY));expect(g.pointIds).not.toContain('nupsstadur-route');
   const chain=g.pointIds.map(id=>g.pointChainageKm[id]);for(let i=1;i<chain.length;i++)expect(chain[i]).toBeGreaterThanOrEqual(chain[i-1]);
   expect(g.components.length).toBeGreaterThanOrEqual(1);expect(g.components.length).toBeLessThanOrEqual(5);
  }
  expect(o.candidates.get(o.default).lengthM).toBe(min);
 },30000);
 it.each([
  ...['hofn','djupivogur','faskrudsfjordur','egilsstadir','reykjavik-raudavatn','hella','akureyri','kopasker','husavik','stykkisholmur','bildudalur','isafjordur'].flatMap(other=>[false,true].map(reverseFirst=>[other,reverseFirst])),
 ])("%s reverse-first=%s: marked weather, cache, lat/lon, series and separate elevations for every offered option",async(other,reverseFirst)=>{
  const oldKey=process.env.OPEN_METEO_API_KEY;process.env.OPEN_METEO_API_KEY='test-key';
  try{
   const fetch=markedFetch();vi.stubGlobal('fetch',fetch);__resetWinterRouteCacheForTests();const order=[['kirkjubaejarklaustur',other],[other,'kirkjubaejarklaustur']];if(reverseFirst)order.reverse();const def=kirkjubaejarklausturForecastPoint();
   for(const [from,to]of order){const o=resolveKirkjubaejarklausturOptions(from,to);for(const option of o.offered){const g=resolveKirkjubaejarklausturGeometry(from,to,option,o);
    for(let repeat=0;repeat<2;repeat++){const before=fetch.mock.calls.length,r=res();await dataHandler({method:'GET',query:{from,to,option,geometryId:g.geometryId}},r);
     expect(r.statusCode).toBe(200);expect(r.body.kirkjubaejarklausturVersion).toBe(g.kirkjubaejarklausturVersion);expect(r.body.selectedOption).toBe(option);expect(r.body.forecast.available).toBe(true);if(repeat)expect(fetch.mock.calls.length).toBe(before);
     expect(r.body.forecast.points.map(p=>p.id)).toEqual(g.pointIds);
     for(const p of r.body.forecast.points){expect(p.returnedLatitude).toBeCloseTo(p.requestedLat,5);expect(p.returnedLongitude).toBeCloseTo(p.requestedLon,5);expect(p.elevation).toBeCloseTo(p.requestedLat*10,3);expect(p.series.temperature_2m[0]).toBeCloseTo(p.requestedLat-60,5);
      if(p.id==='kirkjubaejarklaustur-town-route'){expect(p.requestedLat).toBe(def.lat);expect(p.requestedLon).toBe(def.lon);expect(p.series.temperature_2m[0]).toBe(def.lat-60);expect(p.routeZ).toBe(24.2);expect(p.elevation).not.toBe(p.routeZ);}
      if(p.id==='nupsstadur-route')throw new Error('nupsstadur-route must be hidden on Kirkjubæjarklaustur pairs');
      if(p.id==='hofn-town-route'){expect(p.routeZ).toBe(4.209);}
      if(p.id==='kirkjubaejarklaustur-route'){expect(p.requestedLat).toBe(OLD_KIR_POINT.lat);expect(p.requestedLon).toBe(OLD_KIR_POINT.lon);expect(p.routeZ).toBe(OLD_KIR_POINT.nativeZ);}
      if(p.id==='djupivogur-town-route')expect(p.routeZ).toBeNull();}
    }}}
   const times=new Set();for(const [from,to]of order){const o=resolveKirkjubaejarklausturOptions(from,to),g=resolveKirkjubaejarklausturGeometry(from,to,o.default,o),r=res();await dataHandler({method:'GET',query:{from,to,option:o.default,geometryId:g.geometryId}},r);times.add(JSON.stringify(r.body.forecast.points.map(p=>p.series.time??p.series.hours??null)));}
   expect(times.size).toBeGreaterThan(0);
  }finally{if(oldKey===undefined)delete process.env.OPEN_METEO_API_KEY;else process.env.OPEN_METEO_API_KEY=oldKey;}
 },60000);
 it("older routes keep their pools: no kirkjubaejarklaustur-town-route leaks into Höfn, Djúpivogur or ring pairs, and nupsstadur-route stays in older routes",async()=>{
  const {resolveHofnOptions,resolveHofnGeometry,hofnForecastPoints}=await import("./hofnNetworkRoute.js"),{resolveDjupivogurOptions,resolveDjupivogurGeometry}=await import("./djupivogurNetworkRoute.js");
  for(const [from,to]of [['hofn','hella'],['hella','hofn'],['hofn','akureyri'],['hofn','stykkisholmur']]){const o=resolveHofnOptions(from,to),g=resolveHofnGeometry(from,to,o.default,o);expect(g.pointIds).not.toContain('kirkjubaejarklaustur-town-route');if(to==='hella'||from==='hella'){expect(g.pointIds).toContain('kirkjubaejarklaustur-route');expect(g.pointIds).toContain('nupsstadur-route');}expect(hofnForecastPoints(g.pointIds,from).map(p=>p.id)).toEqual(g.pointIds);}
  const o=resolveDjupivogurOptions('djupivogur','hella'),g=resolveDjupivogurGeometry('djupivogur','hella',o.default,o);expect(g.pointIds).not.toContain('kirkjubaejarklaustur-town-route');expect(g.pointIds).toContain('kirkjubaejarklaustur-route');expect(g.pointIds).toContain('nupsstadur-route');
 });
});
