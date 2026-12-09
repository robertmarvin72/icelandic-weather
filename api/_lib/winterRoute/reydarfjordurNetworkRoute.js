// #493: no new roads or policy; one logical endpoint in two retained precisions.
import crypto from "node:crypto";
import {reydarfjordurEndpoint,reydarfjordurForecastPoint} from "./reydarfjordurEndpoint.js";
import {isEskifjordurPair,loadEskifjordurNetworkRegion,loadEskifjordurRegionDataset,eskifjordurLocalPolicy} from "./eskifjordurNetworkRoute.js";
import {loadNeskaupstadurRegionDataset,composeNeskaupstadurRingCandidates} from "./neskaupstadurNetworkRoute.js";
import {composeGeometryPath} from "./geometryComposition.js";
import {loadSnaefellsnesNetworkContext,assembleSnaefellsnesLegs,finalizeRetainedNetworkGeometry,snaefellsnesForecastPoints} from "./snaefellsnesNetworkRoute.js";
const hash=value=>crypto.createHash("sha256").update(JSON.stringify(value)).digest("hex").slice(0,32);
export function isReydarfjordurPair(from,to){const other=from==="reydarfjordur"?to:to==="reydarfjordur"?from:null;return other==="eskifjordur"||isEskifjordurPair("eskifjordur",other);}
export function isValidReydarfjordurOption(option){return typeof option==="string"&&/^reydarfjordur:[a-z0-9-]+(?::[a-z0-9-]+)*$/.test(option);}
function localPair(from,to){return ["eskifjordur","neskaupstadur"].includes(from==="reydarfjordur"?to:from);}
function contextRegion(approach,localOnly=false){const base=loadEskifjordurNetworkRegion(approach),point=reydarfjordurForecastPoint(localOnly);return {...base,points:[...base.points,point],nameEnOverrides:{...base.nameEnOverrides,"reydarfjordur-route":"Reyðarfjörður"},regionVersion:hash({base:base.regionVersion,point})};}
export function resolveReydarfjordurOptions(from,to){
 if(!isReydarfjordurPair(from,to))return {ok:false,reason:"unsupported_pair"};
 const localOnly=localPair(from,to),context=approach=>contextRegion(approach,localOnly),ds=loadSnaefellsnesNetworkContext(context()),endpoint=reydarfjordurEndpoint(ds.ring),candidates=new Map();
 if(localOnly){
  const region=loadEskifjordurRegionDataset(),target=(from==="eskifjordur"||to==="eskifjordur")?region.endpoint:loadNeskaupstadurRegionDataset().endpoint,forward=from==="reydarfjordur",p=reydarfjordurForecastPoint(true),source={x:p.nativeX,y:p.nativeY},path=composeGeometryPath({crs:"EPSG:3057",tier:0,lines:region.lines,from:forward?source:target,to:forward?target:source,mode:"directed",policy:eskifjordurLocalPolicy(region)});
  if(path.status!=="geometry_only")return {ok:false,reason:"approach_unavailable"};
  const g=assembleSnaefellsnesLegs([{tier:0,result:{...path,linesById:new Map(region.lines.map(l=>[l.sourceId,l]))}}]);
  if(g)candidates.set(`reydarfjordur:${target.placeId}:direct`,g);
 }else{
  const base=composeNeskaupstadurRingCandidates(from,to,endpoint,ds,context);if(!base.ok)return base;
  for(const [id,g]of base.candidates)candidates.set(`reydarfjordur:${id}`,g);
 }
 const sorted=[...candidates].sort((a,b)=>a[1].lengthM-b[1].lengthM||a[0].localeCompare(b[0])),offered=[],seen=new Set();
 for(const [id,g]of sorted){if(g.lengthM>sorted[0][1].lengthM+100000)continue;const key=hash(g.coordinates.map(v=>[v.x,v.y]));if(!seen.has(key)){seen.add(key);offered.push(id);}}
 return {ok:true,ds,candidates,offered,default:offered[0]??null,datasetVersion:ds.ring.datasetVersion,snaefellsnesRegionVersion:ds.version,reydarfjordurVersion:hash({version:ds.version,endpoint,point:reydarfjordurForecastPoint(localOnly)})};
}
export function resolveReydarfjordurGeometry(from,to,option,opts=resolveReydarfjordurOptions(from,to)){
 if(!opts.ok)return opts;
 if(!isValidReydarfjordurOption(option))return {ok:false,reason:"invalid_option"};
 if(!opts.offered.includes(option))return {ok:false,reason:"option_outside_distance_limit"};
 const g=finalizeRetainedNetworkGeometry(from,to,option,opts);
 return {...g,reydarfjordurVersion:opts.reydarfjordurVersion,geometryId:hash({base:g.geometryId,endpoint:opts.reydarfjordurVersion}),junctionVersion:`reydarfjordur-2553start:${option}:v1`};
}
export function reydarfjordurForecastPoints(ids,from,to){return snaefellsnesForecastPoints(ids,contextRegion(undefined,localPair(from,to)));}

export {contextRegion as loadReydarfjordurNetworkRegion};
