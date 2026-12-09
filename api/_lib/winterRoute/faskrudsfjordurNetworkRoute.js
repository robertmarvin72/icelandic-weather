// #493: one retained R1 endpoint; both western ring directions opt in here only.
import crypto from "node:crypto";
import {faskrudsfjordurEndpoint,faskrudsfjordurForecastPoint} from "./faskrudsfjordurEndpoint.js";
import {isReydarfjordurPair,loadReydarfjordurNetworkRegion,resolveReydarfjordurOptions,resolveReydarfjordurGeometry} from "./reydarfjordurNetworkRoute.js";
import {reydarfjordurEndpoint} from "./reydarfjordurEndpoint.js";
import {composeNeskaupstadurRingCandidates} from "./neskaupstadurNetworkRoute.js";
import {composeSouthViaNCut,composeNorthViaNCut} from "./ringNCutOption.js";
import {loadSnaefellsnesNetworkContext,assembleSnaefellsnesLegs,finalizeRetainedNetworkGeometry,snaefellsnesForecastPoints} from "./snaefellsnesNetworkRoute.js";
const hash=value=>crypto.createHash("sha256").update(JSON.stringify(value)).digest("hex").slice(0,32);
export function isFaskrudsfjordurPair(from,to){const other=from==="faskrudsfjordur"?to:to==="faskrudsfjordur"?from:null;return other==="reydarfjordur"||isReydarfjordurPair("reydarfjordur",other);}
export function isValidFaskrudsfjordurOption(option){return typeof option==="string"&&/^faskrudsfjordur:[a-z0-9-]+(?::[a-z0-9-]+)*$/.test(option);}
function contextRegion(approach,from){
 const base=loadReydarfjordurNetworkRegion(approach,["eskifjordur","neskaupstadur"].includes(from)),point=faskrudsfjordurForecastPoint();
 return {...base,points:[...base.points,point],nameEnOverrides:{...base.nameEnOverrides,"faskrudsfjordur-route":"Fáskrúðsfjörður"},regionVersion:hash({base:base.regionVersion,point})};
}
export function resolveFaskrudsfjordurOptions(from,to){
 if(!isFaskrudsfjordurPair(from,to))return {ok:false,reason:"unsupported_pair"};
 const context=approach=>contextRegion(approach,from),ds=loadSnaefellsnesNetworkContext(context()),endpoint=faskrudsfjordurEndpoint(ds.ring);
 const base=composeFaskrudsfjordurRingCandidates(from,to,endpoint,ds,context);if(!base.ok)return base;const {candidates}=base;
 const sorted=[...candidates].sort((a,b)=>a[1].lengthM-b[1].lengthM||a[0].localeCompare(b[0])),offered=[],seen=new Set();
 for(const [id,g]of sorted){if(g.lengthM>sorted[0][1].lengthM+100000)continue;const key=hash(g.coordinates.map(v=>[v.x,v.y]));if(!seen.has(key)){seen.add(key);offered.push(id);}}
 return {ok:true,ds,candidates,offered,default:offered[0]??null,datasetVersion:ds.ring.datasetVersion,snaefellsnesRegionVersion:ds.version,faskrudsfjordurVersion:hash({version:ds.version,endpoint})};
}
export function composeFaskrudsfjordurRingCandidates(from,to,endpoint,ds,context){
 const forward=from===endpoint.placeId,other=forward?to:from,candidates=new Map();
 if(["faskrudsfjordur","reydarfjordur","eskifjordur","neskaupstadur"].includes(other)){
  const target=other==="faskrudsfjordur"?faskrudsfjordurEndpoint(ds.ring):reydarfjordurEndpoint(ds.ring);let local=null;
  if(!["faskrudsfjordur","reydarfjordur"].includes(other)){
   const f=forward?"reydarfjordur":other,t=forward?other:"reydarfjordur",o=resolveReydarfjordurOptions(f,t),g=resolveReydarfjordurGeometry(f,t,o.default,o);
   if(!g.ok)return g;local={tier:null,result:{...g,slices:g.allSlices,linesById:g.combinedLinesById}};
  }
  for(const [policy,fn]of [["uncut",composeSouthViaNCut],["n-cut",composeNorthViaNCut]]){
   const raw=fn(forward?endpoint:target,forward?target:endpoint,ds.ring);if(raw.status!=="geometry_only")continue;
   const ringLeg={tier:2,result:raw},g=assembleSnaefellsnesLegs(local?(forward?[ringLeg,local]:[local,ringLeg]):[ringLeg]);
   if(g)candidates.set(`faskrudsfjordur:${other}:${policy}`,g);
  }
 }else{
  const base=composeNeskaupstadurRingCandidates(from,to,endpoint,ds,context,true);if(!base.ok)return base;
  for(const [id,g]of base.candidates)candidates.set(`faskrudsfjordur:${id}`,g);
 }
 return {ok:true,candidates};
}
export function resolveFaskrudsfjordurGeometry(from,to,option,opts=resolveFaskrudsfjordurOptions(from,to)){
 if(!opts.ok)return opts;
 if(!isValidFaskrudsfjordurOption(option))return {ok:false,reason:"invalid_option"};
 if(!opts.offered.includes(option))return {ok:false,reason:"option_outside_distance_limit"};
 const g=finalizeRetainedNetworkGeometry(from,to,option,opts);
 return {...g,faskrudsfjordurVersion:opts.faskrudsfjordurVersion,geometryId:hash({base:g.geometryId,endpoint:opts.faskrudsfjordurVersion}),junctionVersion:`faskrudsfjordur-2536end:${option}:v1`};
}
export function faskrudsfjordurForecastPoints(ids,from){return snaefellsnesForecastPoints(ids,contextRegion(undefined,from));}

export {contextRegion as loadFaskrudsfjordurNetworkRegion};
