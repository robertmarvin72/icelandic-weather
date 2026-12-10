// @vitest-environment node
// Ticket #493 vik-network -- general Vík connection (112 directions).
import {describe,it,expect,vi,afterEach} from "vitest";
import {WINTER_ROUTE_PLACES} from "../../../src/lib/winterRoutePlaces.js";
import {loadGeometryDataset} from "./geometryDataset.js";
import {VIK_WGS84,vikEndpoint,vikLegacyFixedRouteEnd,vikForecastPoint} from "./vikEndpoint.js";
import {isVikPair,isValidVikOption,resolveVikOptions,resolveVikGeometry,vikForecastPoints} from "./vikNetworkRoute.js";
import {isVikPair as clientPair,isValidVikOption as clientValid,identityKindFor} from "../../../src/pages/winterRoutePairClassification.js";
import {classifyWinterRouteGeometryResponse,winterRouteOptionLabelKey} from "../../../src/lib/winterRouteGeometryResponse.js";
import {winterRouteTranslations as translations} from "../../../src/i18n/translations.winterRoute.js";
import {WINTER_ROUTE_DIRECT_PAIRS,resolveDirectPairRouteId} from "../../../src/lib/winterRouteRoutes.js";
import geometryHandler from "../../winter-route-geometry.js";
import dataHandler from "../../winter-route-data.js";
import {__resetWinterRouteCacheForTests} from "./cache.js";
import {computeForecastWindow} from "./forecastFetch.js";
import {ROUTE_DEFS,resolveRouteId,DEFAULT_ROUTE_ID} from "./routes.js";

const others=WINTER_ROUTE_PLACES.filter(p=>p.id!=="vik").map(p=>p.id);
const pairs=others.flatMap(id=>[["vik",id],[id,"vik"]]);
const AUTHORIZED_GAPS=[16.568,21.852,34.193,16.952];
function res(){return {statusCode:200,setHeader(){},status(n){this.statusCode=n;return this;},json(b){this.body=b;return this;},end(){}};}
afterEach(()=>{vi.unstubAllGlobals();__resetWinterRouteCacheForTests();});
function markedFetch(){return vi.fn(async input=>{const u=new URL(String(input));let body=[];if(!u.href.includes("faerdpunktar")&&!u.href.includes("faerd2017_1")){const lats=u.searchParams.get("latitude").split(",").map(Number),lons=u.searchParams.get("longitude").split(",").map(Number),hours=computeForecastWindow().expectedHours;body=lats.map((lat,i)=>({latitude:lat,longitude:lons[i],elevation:lat*10,utc_offset_seconds:0,hourly_units:{temperature_2m:"°C",wind_speed_10m:"m/s",wind_gusts_10m:"m/s",precipitation:"mm",weather_code:"wmo code"},hourly:{time:hours,temperature_2m:hours.map(()=>lat-60),wind_speed_10m:hours.map(()=>1),wind_gusts_10m:hours.map(()=>2),precipitation:hours.map(()=>0),weather_code:hours.map(()=>0)}}));}return {ok:true,text:async()=>JSON.stringify(body)};});}
async function withKey(fn){const old=process.env.OPEN_METEO_API_KEY;process.env.OPEN_METEO_API_KEY="test-key";try{await fn();}finally{if(old===undefined)delete process.env.OPEN_METEO_API_KEY;else process.env.OPEN_METEO_API_KEY=old;}}

describe("Vík general network",()=>{
 it("uses the approved 3849START point (junction 3849/23041) with real tier-2 source, native Z and exact WGS84",()=>{
  const ds=loadGeometryDataset(),e=vikEndpoint(ds),p=vikForecastPoint();
  expect(VIK_WGS84).toEqual({lat:63.41782798,lon:-19.00028197});
  expect(e).toMatchObject({placeId:"vik"});
  expect(p).toMatchObject({id:"vik-town-route",sourceId:3849,objectid:1257,vertexIndex:0,tier:2,nativeZ:6.3938,lat:63.41782798,lon:-19.00028197});
  expect(p.nativeX).toBe(e.x);expect(p.nativeY).toBe(e.y);
  const l3849=ds.lines.find(l=>l.sourceId===3849),l23041=ds.lines.find(l=>l.sourceId===23041);
  expect(l3849.idbutur).toBe(801100037);expect(l23041.idbutur).toBe(801100037);
  expect(l3849.vertices[0]).toMatchObject({x:e.x,y:e.y});
  expect(l23041.vertices.at(-1)).toMatchObject({x:e.x,y:e.y});
 });
 it("keeps the legacy fixed-route end distinct (about 610 m east of the general Vík point), not the general point",()=>{
  const ds=loadGeometryDataset(),e=vikEndpoint(ds),old=vikLegacyFixedRouteEnd(ds),d=Math.hypot(old.x-e.x,old.y-e.y);
  expect(d).toBeGreaterThan(600);expect(d).toBeLessThan(640);expect(old.x).toBeGreaterThan(e.x);
  expect(ROUTE_DEFS.has("raudavatn-vik")).toBe(true);expect(resolveRouteId("raudavatn-vik")).toBeTruthy();expect(DEFAULT_ROUTE_ID).toBe("raudavatn-vik");
  expect(WINTER_ROUTE_DIRECT_PAIRS).toEqual({});
  expect(resolveDirectPairRouteId("reykjavik-raudavatn","vik")).toBeNull();
 });
 it("classifies exactly 112 directions on both sides and excludes same-place/unknown",()=>{
  expect(pairs).toHaveLength(112);
  for(const [from,to] of pairs){expect(isVikPair(from,to)).toBe(true);expect(clientPair(from,to)).toBe(true);expect(identityKindFor(from,to)).toBe("vik");}
  for(const [from,to] of [["vik","vik"],["vik","atlantis"],["atlantis","vik"],["selfoss","hella"]]){expect(isVikPair(from,to)).toBe(false);expect(clientPair(from,to)).toBe(false);}
  for(const o of ["vik:hofn:uncut","vik:akureyri:via-akureyri"]){expect(isValidVikOption(o)).toBe(true);expect(clientValid(o)).toBe(true);}
  for(const o of ["grindavik:hofn:uncut","","vik","vik:",null,undefined,5]){expect(isValidVikOption(o)).toBe(false);expect(clientValid(o)).toBe(false);}
 });
 it("Reykjavík<->Vík: general geometry ends at the approved Vík point in both directions, not at the old fixed-route end",async()=>{
  for(const [from,to] of [["reykjavik-raudavatn","vik"],["vik","reykjavik-raudavatn"]]){
   const r=res();await geometryHandler({method:"GET",query:{from,to}},r);
   expect(r.body.status).toBe("geometry_only");expect(r.body.selectedOption).toBe("vik:akureyri:via-akureyri");expect(r.body.options).toHaveLength(1);
   const ep=vikEndpoint(loadGeometryDataset()),c=from==="vik"?r.body.coordinates[0]:r.body.coordinates.at(-1);
   expect(c.x).toBeCloseTo(ep.x,3);expect(c.y).toBeCloseTo(ep.y,3);
   expect(r.body.lengthM).toBeGreaterThan(172000);expect(r.body.lengthM).toBeLessThan(174000);
  }
  expect(ROUTE_DEFS.has("raudavatn-vik")).toBe(true);
 });
 it("rejects invalid, excluded and mismatched Vík requests before upstream",async()=>{
  const fetch=vi.fn();vi.stubGlobal("fetch",fetch);
  const o=resolveVikOptions("vik","akureyri"),excluded=[...o.candidates.keys()].find(id=>!o.offered.includes(id));
  for(const option of ["wrong","grindavik:akureyri:via-akureyri",excluded].filter(Boolean)){const r=res();await dataHandler({method:"GET",query:{from:"vik",to:"akureyri",option,geometryId:"wrong"}},r);expect(r.statusCode).toBe(400);}
  const r=res();await dataHandler({method:"GET",query:{from:"vik",to:"akureyri",option:o.default,geometryId:"wrong"}},r);expect(r.statusCode).toBeGreaterThanOrEqual(400);
  expect(fetch).not.toHaveBeenCalled();
 });
 it("a closed section on a Vík route stays closed in the data payload",async()=>{
  await withKey(async()=>{
   const fallback=markedFetch(),from="vik",to="hafnarfjordur",o=resolveVikOptions(from,to),g=resolveVikGeometry(from,to,o.default,o),closedId=g.idButurList[0];
   vi.stubGlobal("fetch",async input=>{const u=String(input);if(u.includes("/api/faerd2017_1"))return {ok:true,text:async()=>JSON.stringify([{IdButur:closedId,AstandYfirbord:"LOKAD",DagsSkrad:new Date().toISOString(),DagsKeyrtUt:new Date().toISOString()}])};return fallback(input);});
   const response=res();await dataHandler({method:"GET",query:{from,to,option:o.default,geometryId:g.geometryId}},response);
   expect(response.statusCode).toBe(200);expect(response.body.roadSections.find(s=>s.idButur===closedId).category).toBe("closed");
  });
 });

 it.each(pairs)("%s → %s: real geometry API, points, labels, seams and global 100 km rule",async(from,to)=>{
  const o=resolveVikOptions(from,to),r=res();await geometryHandler({method:"GET",query:{from,to}},r);
  expect(r.statusCode).toBe(200);expect(r.body.status).toBe("geometry_only");expect(r.body.selectedOption).toBe(o.default);
  expect(classifyWinterRouteGeometryResponse({httpStatus:200,payload:r.body,applied:{from,to}}).outcome).toBe("geometry_only");
  const missing={...r.body};delete missing.vikVersion;expect(classifyWinterRouteGeometryResponse({httpStatus:200,payload:missing,applied:{from,to}}).outcome).toBe("error");
  const min=Math.min(...[...o.candidates.values()].map(g=>g.lengthM)),seen=new Set();
  expect(r.body.options.map(x=>x.id)).toEqual(o.offered);
  for(const option of o.offered){
   expect(isValidVikOption(option)).toBe(true);
   const requested=res();await geometryHandler({method:"GET",query:{from,to,option}},requested);expect(requested.body.selectedOption).toBe(option);
   const key=winterRouteOptionLabelKey(option);expect(key).not.toBe("winterRouteOptionGeneric");expect(translations.is[key]).toBeTruthy();expect(translations.en[key]).toBeTruthy();
   const g=resolveVikGeometry(from,to,option,o);expect(g.ok).toBe(true);expect(g.lengthM-min).toBeLessThanOrEqual(100000);
   expect(from==="vik"?g.pointIds[0]:g.pointIds.at(-1)).toBe("vik-town-route");
   const ep=vikEndpoint(loadGeometryDataset()),c=from==="vik"?g.coordinates[0]:g.coordinates.at(-1);expect(c.x).toBeCloseTo(ep.x,3);expect(c.y).toBeCloseTo(ep.y,3);
   const fingerprint=JSON.stringify(g.coordinates);expect(seen.has(fingerprint)).toBe(false);seen.add(fingerprint);
   for(let i=1;i<g.allSlices.length;i++){const a=g.allSlices[i-1].toXY,b=g.allSlices[i].fromXY;if(a&&b){const d=Math.hypot(a.x-b.x,a.y-b.y);if(d>.005)expect(AUTHORIZED_GAPS.some(n=>Math.abs(d-n)<.001)).toBe(true);}}
   const edges=new Set();for(let i=1;i<g.coordinates.length;i++){const a=g.coordinates[i-1],b=g.coordinates[i];if(a.x===b.x&&a.y===b.y)continue;const k=[`${a.x}|${a.y}`,`${b.x}|${b.y}`].sort().join("~");expect(edges.has(k)).toBe(false);edges.add(k);}
   const points=vikForecastPoints(g.pointIds,from,to);for(const p of points)expect(g.coordinates.some(v=>v.x===p.nativeX&&v.y===p.nativeY)).toBe(true);
   const vp=vikForecastPoint();expect(points.filter(p=>p.nativeX===vp.nativeX&&p.nativeY===vp.nativeY)).toHaveLength(1);
   if(from==="kirkjubaejarklaustur"||to==="kirkjubaejarklaustur")expect(g.pointIds).not.toContain("nupsstadur-route");
  }
  expect(o.candidates.get(o.default).lengthM).toBe(min);
 },30000);

 it.each(["reykjavik-raudavatn","grindavik","keflavikurflugvollur-kef","keflavik","hafnarfjordur","kopavogur","mosfellsbaer","selfoss","hvolsvollur","hofn","akureyri","egilsstadir","kopasker","stykkisholmur","bildudalur"].flatMap(other=>[false,true].map(reverseFirst=>[other,reverseFirst])))("%s reverse-first=%s: marked weather and cache in both directions",async(other,reverseFirst)=>{
  await withKey(async()=>{
   const fetch=markedFetch();vi.stubGlobal("fetch",fetch);__resetWinterRouteCacheForTests();
   const order=[["vik",other],[other,"vik"]];if(reverseFirst)order.reverse();
   for(const [from,to] of order){const o=resolveVikOptions(from,to);
    for(const option of o.offered){const g=resolveVikGeometry(from,to,option,o);
     for(let repeat=0;repeat<2;repeat++){const before=fetch.mock.calls.length,r=res();await dataHandler({method:"GET",query:{from,to,option,geometryId:g.geometryId}},r);
      expect(r.statusCode).toBe(200);expect(r.body.vikVersion).toBe(g.vikVersion);expect(r.body.forecast.available).toBe(true);if(repeat)expect(fetch.mock.calls.length).toBe(before);
      expect(r.body.forecast.points.map(p=>p.id)).toEqual(g.pointIds);
      for(const p of r.body.forecast.points){expect(p.returnedLatitude).toBeCloseTo(p.requestedLat,5);expect(p.returnedLongitude).toBeCloseTo(p.requestedLon,5);expect(p.series.temperature_2m[0]).toBeCloseTo(p.requestedLat-60,5);
       if(p.id==="vik-town-route"){const def=vikForecastPoint();expect(p.requestedLat).toBe(def.lat);expect(p.requestedLon).toBe(def.lon);expect(p.routeZ).toBe(6.3938);}}}}}
  });
 },30000);
});
