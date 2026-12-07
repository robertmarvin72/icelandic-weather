// #493 — bounded Snæfellsnes extension. Existing pair resolvers remain authoritative.
import fs from "node:fs";
import crypto from "node:crypto";
import { composeGeometryPath } from "./geometryComposition.js";
import { loadAkranesRegionDataset } from "./akranesRegionDataset.js";
import { loadGeometryDataset } from "./geometryDataset.js";
import { loadWestfjordsCombinedRegionDataset } from "./westfjordsCombinedRegionDataset.js";
import { loadWestfjordsRegionDataset } from "./westfjordsRegionDataset.js";
import { loadWestfjordsRoad68HolmavikRegionDataset } from "./westfjordsRoad68HolmavikRegionDataset.js";
import { composeSouthViaNCut, composeNorthViaNCut } from "./ringNCutOption.js";
import { composeAkranesApproachToPoint, akranesNetworkForecastPoints } from "./akranesNetworkRoute.js";
import { resolveMixedRingWestfjordsOptions, resolveMixedRingWestfjordsGeometry, composeMixedRetainedEndpoint, MIXED_FORECAST_POINTS, WESTFJORDS_PLACE_IDS } from "./mixedRingWestfjordsRoute.js";
import { RING_OPTION_POINTS, IDBUTUR_NAME_EN, IDBUTUR_NAME_IS_DISPLAY_OVERRIDE } from "./ringOptionsRoute.js";
import { BORGARNES_FORECAST_POINTS, borgarnesEndpointPoint } from "./borgarnesEndpoint.js";

export const SNAEFELLSNES_PLACE_IDS = new Set(["stykkisholmur", "grundarfjordur", "olafsvik"]);
export const SNAEFELLSNES_NETWORK_IDS = new Set([...SNAEFELLSNES_PLACE_IDS,
  "reykjavik-raudavatn", "selfoss", "hella", "egilsstadir", "seydisfjordur", "borgarnes", "akranes", ...WESTFJORDS_PLACE_IDS]);
export const SNAEFELLSNES_OPTIONS = ["direct", "via-vegamot", "via-skogarstrond", "vegamot-south", "vegamot-north", "skogarstrond-south", "skogarstrond-north", "vegamot-baulan", "vegamot-hrutafjordur"];
export function isSnaefellsnesPair(from, to) {
  return from !== to && SNAEFELLSNES_NETWORK_IDS.has(from) && SNAEFELLSNES_NETWORK_IDS.has(to) && (SNAEFELLSNES_PLACE_IDS.has(from) || SNAEFELLSNES_PLACE_IDS.has(to));
}
export function isValidSnaefellsnesOption(option) { return SNAEFELLSNES_OPTIONS.includes(option); }
function hash(value) { return crypto.createHash("sha256").update(JSON.stringify(value)).digest("hex").slice(0, 32); }
function load(additionalRegion = null) {
  const region = JSON.parse(fs.readFileSync(new URL("../../../server_data/winter-route-snaefellsnes-region.json", import.meta.url), "utf8"));
  const ring = loadGeometryDataset(), wf = loadWestfjordsCombinedRegionDataset();
  if (additionalRegion) wf.lines = [...wf.lines, ...additionalRegion.lines];
  const merged = [...region.lines, ...wf.lines.filter(l => !region.lines.some(s => s.sourceId === l.sourceId)), ...wf.connectors];
  const baulan = loadWestfjordsRegionDataset().junction;
  const hrut = loadWestfjordsRoad68HolmavikRegionDataset().junction.endpoint;
  const vertex = (id) => ring.lines.find(l => l.sourceId === id).vertices.at(-1);
  const anchors = [
    { id: "vegamot", local: region.endpoints.borgarnes, ring: borgarnesEndpointPoint(ring) },
    { id: "skogarstrond", local: baulan, ring: vertex(2753) },
    { id: "skogarstrond", local: hrut, ring: vertex(1481) },
  ];
  for (const anchor of anchors) if (Math.hypot(anchor.local.x-anchor.ring.x, anchor.local.y-anchor.ring.y) > .005) throw new Error("snaefellsnes_junction_gap");
  return { region, ring, wf, merged, anchors, additionalRegion, extraPoints: additionalRegion?.points, nameEnOverrides: additionalRegion?.nameEnOverrides, version: hash({ region, westfjords: wf.regionVersion, akranes: loadAkranesRegionDataset().regionVersion, additionalRegion: additionalRegion?.regionVersion }) };
}
function localLeg(ds, from, to) {
  const result = composeGeometryPath({ crs: "EPSG:3057", tier: 0, lines: ds.merged, from, to });
  return result.status === "geometry_only" ? { tier: 0, result: { ...result, linesById: new Map(ds.merged.map(l=>[l.sourceId,l])) } } : null;
}
function expand(leg) {
  if (leg.result.coordinates) return leg.result.coordinates;
  const coordinates = [];
  for (const slice of leg.result.slices) {
    const line = leg.result.linesById.get(slice.sourceId);
    let vs = line.vertices.slice(Math.min(slice.fromIndex,slice.toIndex),Math.max(slice.fromIndex,slice.toIndex)+1);
    if (slice.direction === "reverse") vs = vs.reverse();
    coordinates.push(...(coordinates.length ? vs.slice(1) : vs));
  }
  return coordinates;
}
function assemble(legs) {
  const coordinates=[], allSlices=[], combinedLinesById=new Map();
  let lengthM=0;
  for (const leg of legs) {
    const vs=expand(leg); if (!vs.length) return null;
    if (coordinates.length && Math.hypot(coordinates.at(-1).x-vs[0].x,coordinates.at(-1).y-vs[0].y)>.005) return null;
    coordinates.push(...(coordinates.length ? vs.slice(1) : vs));
    for(const [id,line]of leg.result.linesById)combinedLinesById.set(id,line);
    allSlices.push(...leg.result.slices.map(s=>({...s,tier:s.tier??leg.tier,lineName:s.lineName??leg.result.linesById.get(s.sourceId)?.name})));
    lengthM+=leg.result.lengthM;
  }
  // A directed ring loop may pass the same physical edge twice. Never offer it.
  const edges=new Set();
  for(let i=1;i<coordinates.length;i++){
    const a=`${coordinates[i-1].x}|${coordinates[i-1].y}`,b=`${coordinates[i].x}|${coordinates[i].y}`;
    if(a===b)continue;const key=[a,b].sort().join("~");if(edges.has(key))return null;edges.add(key);
  }
  return { coordinates,allSlices,combinedLinesById,lengthM,policyVersion: hash(legs.map(l=>l.result.policyVersion??"undirected-geometry:v1")),components:legs.flatMap(l=>l.result.components??[{tier:l.tier,crs:"EPSG:3057",lengthM:l.result.lengthM,geometryId:l.result.geometryId}]).map((c,i)=>({...c,order:i})) };
}
function buildOptions(from,to,ds) {
  const forward=SNAEFELLSNES_PLACE_IDS.has(from), localId=forward?from:to, other=forward?to:from;
  const endpoint=ds.region.endpoints[localId], candidates=new Map();
  function add(id,legs,extra={}){
    if(legs.some(l=>!l))return;
    const g=assemble(legs);if(!g)return;
    const old=candidates.get(id);if(!old||g.lengthM<old.lengthM)candidates.set(id,{...g,...extra});
  }
  const order=(a,b)=>forward?[a,...b]:[...b,a];
  if(SNAEFELLSNES_PLACE_IDS.has(other)){
    add("direct",[localLeg(ds,ds.region.endpoints[from],ds.region.endpoints[to])]);
  }else if(WESTFJORDS_PLACE_IDS.has(other) || ds.retainedEndpoint?.placeId === other){
    add("via-skogarstrond",[localLeg(ds,forward?endpoint:ds.wf.endpoints[other],forward?ds.wf.endpoints[other]:endpoint)]);
    const opts=ds.retainedEndpoint ? {offered:["via-baulan","via-hrutafjordur"]} : resolveMixedRingWestfjordsOptions(forward?"borgarnes":other,forward?other:"borgarnes");
    for(const option of opts.offered){
      const g=ds.retainedEndpoint ? composeMixedRetainedEndpoint("borgarnes",ds.retainedEndpoint,forward,option,ds.additionalRegion) : resolveMixedRingWestfjordsGeometry(forward?"borgarnes":other,forward?other:"borgarnes",option);
      if(!g.ok)continue;
      const base={tier:null,result:{...g,slices:g.allSlices,linesById:g.combinedLinesById}};
      add(option==="via-baulan"?"vegamot-baulan":"vegamot-hrutafjordur",order(localLeg(ds,forward?endpoint:ds.region.endpoints.borgarnes,forward?ds.region.endpoints.borgarnes:endpoint),[base]));
    }
  }else{
    for(const anchor of ds.anchors){
      const local=localLeg(ds,forward?endpoint:anchor.local,forward?anchor.local:endpoint);
      if(other==="borgarnes"&&anchor.id==="vegamot"){add("via-vegamot",[local]);continue;}
      for(const option of ["south","north"]){
        let ringLegs=[],extra={};
        if(other==="akranes"){
          const r=composeAkranesApproachToPoint(anchor.ring,!forward,option);
          if(!r.ok)continue;ringLegs=r.legs;extra={akranesRegionVersion:r.akranesRegionVersion};
        }else{
          const destination=other==="borgarnes"?borgarnesEndpointPoint(ds.ring):other;
          const fn=option==="south"?composeSouthViaNCut:composeNorthViaNCut;
          const r=forward?fn(anchor.ring,destination,ds.ring):fn(destination,anchor.ring,ds.ring);
          if(r.status!=="geometry_only")continue;ringLegs=[{tier:2,result:r}];
        }
        add(`${anchor.id}-${option}`,order(local,ringLegs),extra);
      }
    }
  }
  const sorted=[...candidates].sort((a,b)=>a[1].lengthM-b[1].lengthM||a[0].localeCompare(b[0]));
  const offered=[],seen=new Set();
  for(const [id,g]of sorted){
    if(g.lengthM>sorted[0][1].lengthM+100000)continue;
    const fingerprint=hash(g.coordinates);if(seen.has(fingerprint))continue;seen.add(fingerprint);offered.push(id);
  }
  return { candidates,offered,default:offered[0]??null };
}
export function resolveSnaefellsnesOptions(from,to){
  if(!isSnaefellsnesPair(from,to))return {ok:false,reason:"unsupported_pair"};
  const ds=load(), opts=buildOptions(from,to,ds);
  return {ok:true,...opts,datasetVersion:ds.ring.datasetVersion,snaefellsnesRegionVersion:ds.version,ds};
}
export function snaefellsnesForecastPoints(ids,additionalRegion = null){
  const ds=load(additionalRegion);const pool=pointPool(ds);return ids.map(id=>pool.get(id));
}
function pointPool(ds){
  return new Map([...RING_OPTION_POINTS,...MIXED_FORECAST_POINTS,...BORGARNES_FORECAST_POINTS,
    ...akranesNetworkForecastPoints(["akranes-route"],"ring"),...ds.region.points,...(ds.extraPoints??[])].map(p=>[p.id,p]));
}
export function resolveSnaefellsnesGeometry(from,to,option){
  const opts=resolveSnaefellsnesOptions(from,to);
  if(!opts.ok)return opts;
  if(!isValidSnaefellsnesOption(option))return {ok:false,reason:"invalid_option"};
  if(!opts.offered.includes(option))return {ok:false,reason:"option_outside_distance_limit"};
  return finalizeRetainedNetworkGeometry(from,to,option,opts);
}

export function finalizeRetainedNetworkGeometry(from,to,option,opts) {
  const g=opts.candidates.get(option), ds=opts.ds;
  const pointIds=[],pointChainageKm={},idButurList=[],lengthById=new Map(),nameById=new Map();
  for(const s of g.allSlices){if(s.idbutur==null)continue;if(!lengthById.has(s.idbutur))idButurList.push(s.idbutur);lengthById.set(s.idbutur,(lengthById.get(s.idbutur)??0)+s.lengthM);nameById.set(s.idbutur,s.lineName??g.combinedLinesById.get(s.sourceId)?.name);}
  const pool=pointPool(ds),cum=[0];
  g.coordinates.slice(1).forEach((p,i)=>cum.push(cum[i]+Math.hypot(p.x-g.coordinates[i].x,p.y-g.coordinates[i].y)));
  const onRoute=[];
  for(const p of pool.values()){
    if(p.id.startsWith("throskuldar-")&&!idButurList.includes(907000037))continue;
    if(p.id==="road68-route-point"&&!idButurList.includes(907010037))continue;
    const index=g.coordinates.findIndex(v=>v.x===p.nativeX&&v.y===p.nativeY);
    if(index>=0)onRoute.push({p,index});
  }
  for(const {p,index}of onRoute.sort((a,b)=>a.index-b.index)){pointIds.push(p.id);pointChainageKm[p.id]=cum[index]/1000;}
  const geometryId=hash({from,to,option,version:opts.snaefellsnesRegionVersion,coordinates:g.coordinates,datasetVersion:ds.ring.datasetVersion,policy:g.allSlices.map(s=>s.appliedRule??null)});
  return {ok:true,...g,geometryId,pointIds,pointChainageKm,idButurList,
    idButurSections:idButurList.map(id=>({idButur:id,nameIs:IDBUTUR_NAME_IS_DISPLAY_OVERRIDE[nameById.get(id)]??nameById.get(id),nameEn:ds.nameEnOverrides?.[nameById.get(id)]??IDBUTUR_NAME_EN[nameById.get(id)]??nameById.get(id),routeLengthM:lengthById.get(id),routeLengthFraction:lengthById.get(id)/g.lengthM,isEdgeSegment:lengthById.get(id)<100})),
    unmappedLengthM:g.allSlices.filter(s=>s.idbutur==null).reduce((n,s)=>n+s.lengthM,0),
    datasetVersion:ds.ring.datasetVersion,snaefellsnesRegionVersion:opts.snaefellsnesRegionVersion,
    policyVersion:g.policyVersion,junctionVersion:`snaefellsnes:${option}:v1`,selectedOption:option};
}

// #493 Súðavík: small reuse surface, not another routing implementation.
export { load as loadSnaefellsnesNetworkContext, localLeg as composeSnaefellsnesLocalLeg, assemble as assembleSnaefellsnesLegs };
export function composeSnaefellsnesRetainedEndpoint(from,to,endpoint,additionalRegion = null) {
  const ds=load(additionalRegion);
  ds.retainedEndpoint=endpoint;
  ds.wf={...ds.wf,endpoints:{...ds.wf.endpoints,[endpoint.placeId]:endpoint}};
  return {...buildOptions(from,to,ds),ds,snaefellsnesRegionVersion:ds.version};
}
