// #493: two retained Húsavík approaches, one global distance minimum.
import crypto from "node:crypto";
import {loadHusavikRegionDataset} from "./husavikRegionDataset.js";
import {isAkureyriPair,isValidAkureyriOption,composeAkureyriRetainedRingEndpoint,loadAkureyriNetworkRegion} from "./akureyriNetworkRoute.js";
import {composeSouthViaNCut,composeNorthViaNCut} from "./ringNCutOption.js";
import {composeGeometryPath} from "./geometryComposition.js";
import {loadSnaefellsnesNetworkContext,assembleSnaefellsnesLegs,finalizeRetainedNetworkGeometry,snaefellsnesForecastPoints} from "./snaefellsnesNetworkRoute.js";
const hash=value=>crypto.createHash("sha256").update(JSON.stringify(value)).digest("hex").slice(0,32);
export function isHusavikPair(from,to) {
 const other=from==="husavik"?to:to==="husavik"?from:null;
 return other==="akureyri"||isAkureyriPair("akureyri",other);
}
export function isValidHusavikOption(option) {
 if(typeof option!=="string"||!option.startsWith("husavik:"))return false;
 const [,approach,...suffix]=option.split(":");
 return ["kaldakinn","holasandur"].includes(approach)&&isValidAkureyriOption("akureyri:"+suffix.join(":"));
}
function contextRegion(approach) {
 const base=loadAkureyriNetworkRegion(approach),local=loadHusavikRegionDataset();
 return {...base,lines:[...base.lines,...local.lines],points:[...base.points,...local.points],nameEnOverrides:{...base.nameEnOverrides,...local.nameEnOverrides},regionVersion:hash({base:base.regionVersion,local:local.regionVersion})};
}
export function resolveHusavikOptions(from,to) {
 if(!isHusavikPair(from,to))return {ok:false,reason:"unsupported_pair"};
 const ds=loadSnaefellsnesNetworkContext(contextRegion());
 return composeHusavikRetainedEndpoint(from,to,ds,contextRegion);
}
// Bounded reuse for the selected Reykjahlíð ring endpoint; old caller unchanged.
export function composeHusavikRetainedEndpoint(from,to,ds,contextForApproach,retainedRingTarget=null) {
 const region=loadHusavikRegionDataset(),forward=from==="husavik",candidates=new Map();
 for(const [approach,a]of Object.entries(region.approaches)){
  const local=region.lines.find(l=>l.sourceId===a.sourceId).vertices[a.vertexIndex],ring=ds.ring.lines.find(l=>l.sourceId===a.ringSourceId).vertices[a.ringVertexIndex],also=ds.ring.lines.find(l=>l.sourceId===a.alsoRingSourceId).vertices[a.alsoRingVertexIndex];
  if(ring.x!==also.x||ring.y!==also.y||Math.hypot(ring.x-local.x,ring.y-local.y)>.005)throw new Error("husavik_junction_gap");
  const raw=composeGeometryPath({crs:"EPSG:3057",tier:0,lines:region.lines,from:forward?region.endpoint:local,to:forward?local:region.endpoint});
  if(raw.status!=="geometry_only")return {ok:false,reason:"approach_unavailable"};
  const leg={tier:0,result:{...raw,linesById:new Map(region.lines.map(l=>[l.sourceId,l]))}},endpoint={placeId:"husavik",x:ring.x,y:ring.y};
  let base;
  if(retainedRingTarget){
   const rawCandidates=new Map();
   for(const [id,fn]of [["direct",composeSouthViaNCut],["via-holtavorduheidi",composeNorthViaNCut]]){
    const path=fn(forward?endpoint:retainedRingTarget,forward?retainedRingTarget:endpoint,ds.ring);
    if(path.status!=="geometry_only")continue;
    const g=assembleSnaefellsnesLegs([{tier:2,result:path}]);
    if(g)rawCandidates.set(`akureyri:${id}`,g);
   }
   base={ok:true,candidates:rawCandidates};
  }else base=composeAkureyriRetainedRingEndpoint(from,to,endpoint,ds,contextForApproach);
  if(!base.ok)return base;
  for(const [id,g]of base.candidates){
   const remaining={tier:null,result:{...g,slices:g.allSlices,linesById:g.combinedLinesById}};
   const joined=assembleSnaefellsnesLegs(forward?[leg,remaining]:[remaining,leg]);
   if(joined)candidates.set(`husavik:${approach}:${id.slice(9)}`,joined);
  }
 }
 const sorted=[...candidates].sort((a,b)=>a[1].lengthM-b[1].lengthM||a[0].localeCompare(b[0])),offered=[],seen=new Set();
 for(const [id,g]of sorted){if(g.lengthM>sorted[0][1].lengthM+100000)continue;const key=hash(g.coordinates.map(v=>[v.x,v.y]));if(!seen.has(key)){seen.add(key);offered.push(id);}}
 return {ok:true,ds,candidates,offered,default:offered[0]??null,datasetVersion:ds.ring.datasetVersion,snaefellsnesRegionVersion:ds.version,husavikVersion:hash({version:ds.version,endpoint:region.endpoint})};
}
export function resolveHusavikGeometry(from,to,option) {
 const opts=resolveHusavikOptions(from,to);if(!opts.ok)return opts;
 if(!isValidHusavikOption(option))return {ok:false,reason:"invalid_option"};
 if(!opts.offered.includes(option))return {ok:false,reason:"option_outside_distance_limit"};
 const g=finalizeRetainedNetworkGeometry(from,to,option,opts);
 return {...g,husavikVersion:opts.husavikVersion,geometryId:hash({base:g.geometryId,endpoint:opts.husavikVersion}),junctionVersion:`husavik-3093end:${option}:v1`};
}
export function husavikForecastPoints(ids){return snaefellsnesForecastPoints(ids,contextRegion());}

export {contextRegion as loadHusavikNetworkRegion};
