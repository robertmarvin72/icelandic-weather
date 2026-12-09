// #493: selected Hringvegur node 3652END (Hafnarvegur99 junction); distinct from the older R1 point hofn-route.
import crypto from "node:crypto";
import {hofnEndpoint,hofnForecastPoint} from "./hofnEndpoint.js";
import {isDjupivogurPair,loadDjupivogurRegionDataset,djupivogurLocalPolicy,loadDjupivogurNetworkRegion} from "./djupivogurNetworkRoute.js";
import {composeFaskrudsfjordurRingCandidates} from "./faskrudsfjordurNetworkRoute.js";
import {composeSouthViaNCut,composeNorthViaNCut} from "./ringNCutOption.js";
import {composeGeometryPath} from "./geometryComposition.js";
import {loadSnaefellsnesNetworkContext,assembleSnaefellsnesLegs,finalizeRetainedNetworkGeometry,snaefellsnesForecastPoints} from "./snaefellsnesNetworkRoute.js";
const hash=value=>crypto.createHash("sha256").update(JSON.stringify(value)).digest("hex").slice(0,32);
export function isHofnPair(from,to){const other=from==="hofn"?to:to==="hofn"?from:null;return other==="djupivogur"||isDjupivogurPair("djupivogur",other);}
export function isValidHofnOption(option){return typeof option==="string"&&/^hofn:[a-z0-9-]+(?::[a-z0-9-]+)*$/.test(option);}
function contextRegion(approach,from){
 const base=loadDjupivogurNetworkRegion(approach,from),point=hofnForecastPoint();
 return {...base,points:[...base.points,point],nameEnOverrides:{...base.nameEnOverrides,"hofn-town-route":"Höfn"},regionVersion:hash({base:base.regionVersion,point})};
}
// <place><->Djúpivogur: raw R1 leg to the existing Djúpivogur R1 junction 3106END, plus the retained 3761 town leg.
// Shared by Höfn and the places connected after it (they pass their own raw ring endpoint + placeId).
export function composeRingPlusDjupivogurCandidates(placeId,from,endpoint,ds){
 const region=loadDjupivogurRegionDataset(),r=ds.ring.lines.find(l=>l.sourceId===3106).vertices.at(-1),alias=ds.ring.lines.find(l=>l.sourceId===3589).vertices[0],fromPlace=from===placeId;
 if(r.x!==alias.x||r.y!==alias.y||Math.hypot(r.x-region.junction.x,r.y-region.junction.y)>.005)throw new Error("hofn_djupivogur_junction_gap");
 const path=composeGeometryPath({crs:"EPSG:3057",tier:0,lines:region.lines,from:fromPlace?region.junction:region.endpoint,to:fromPlace?region.endpoint:region.junction,mode:"directed",policy:djupivogurLocalPolicy()});
 if(path.status!=="geometry_only")return {ok:false,reason:"approach_unavailable"};
 const local={tier:0,result:{...path,linesById:new Map(region.lines.map(l=>[l.sourceId,l]))}},target={placeId:"djupivogur",x:r.x,y:r.y},candidates=new Map();
 for(const [policy,fn]of [["uncut",composeSouthViaNCut],["n-cut",composeNorthViaNCut]]){
  const raw=fn(fromPlace?endpoint:target,fromPlace?target:endpoint,ds.ring);if(raw.status!=="geometry_only")continue;
  const ringLeg={tier:2,result:raw},g=assembleSnaefellsnesLegs(fromPlace?[ringLeg,local]:[local,ringLeg]);
  if(g)candidates.set(`${placeId}:djupivogur:${policy}`,g);
 }
 return {ok:true,candidates};
}
const composeHofnDjupivogurCandidates=(from,endpoint,ds)=>composeRingPlusDjupivogurCandidates("hofn",from,endpoint,ds);
export function resolveHofnOptions(from,to){
 if(!isHofnPair(from,to))return {ok:false,reason:"unsupported_pair"};
 const context=approach=>contextRegion(approach,from),ds=loadSnaefellsnesNetworkContext(context()),endpoint=hofnEndpoint(ds.ring),other=from==="hofn"?to:from;
 let candidates=new Map();
 if(other==="djupivogur"){const base=composeHofnDjupivogurCandidates(from,endpoint,ds);if(!base.ok)return base;candidates=base.candidates;}
 else{const base=composeFaskrudsfjordurRingCandidates(from,to,endpoint,ds,context);if(!base.ok)return base;for(const [id,g]of base.candidates)candidates.set(id.replace(/^faskrudsfjordur:/,"hofn:"),g);}
 const sorted=[...candidates].sort((a,b)=>a[1].lengthM-b[1].lengthM||a[0].localeCompare(b[0])),offered=[],seen=new Set();
 for(const [id,g]of sorted){if(g.lengthM>sorted[0][1].lengthM+100000)continue;const key=hash(g.coordinates.map(v=>[v.x,v.y]));if(!seen.has(key)){seen.add(key);offered.push(id);}}
 return {ok:true,ds,candidates,offered,default:offered[0]??null,datasetVersion:ds.ring.datasetVersion,snaefellsnesRegionVersion:ds.version,hofnVersion:hash({version:ds.version,endpoint,policy:djupivogurLocalPolicy()})};
}
export function resolveHofnGeometry(from,to,option,opts=resolveHofnOptions(from,to)){
 if(!opts.ok)return opts;
 if(!isValidHofnOption(option))return {ok:false,reason:"invalid_option"};
 if(!opts.offered.includes(option))return {ok:false,reason:"option_outside_distance_limit"};
 const g=finalizeRetainedNetworkGeometry(from,to,option,opts);
 return {...g,hofnVersion:opts.hofnVersion,geometryId:hash({base:g.geometryId,endpoint:opts.hofnVersion}),junctionVersion:`hofn-3652end:${option}:v1`};
}
export function hofnForecastPoints(ids,from){return snaefellsnesForecastPoints(ids,contextRegion(undefined,from));}

export {contextRegion as loadHofnNetworkRegion};
