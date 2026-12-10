// #493: selected Hringvegur node 2135END (western approach at the retained roundabout); a mid-ring node, distinct from the older R1 points around it.
import crypto from "node:crypto";
import {skaftafellEndpoint,skaftafellForecastPoint} from "./skaftafellEndpoint.js";
import {hvolsvollurEndpoint,hvolsvollurForecastPoint} from "./hvolsvollurEndpoint.js";
import {isHvolsvollurPair} from "./hvolsvollurNetworkRoute.js";
import {hveragerdiEndpoint,hveragerdiForecastPoint} from "./hveragerdiEndpoint.js";
import {kirkjubaejarklausturEndpoint,kirkjubaejarklausturForecastPoint} from "./kirkjubaejarklausturEndpoint.js";
import {hofnEndpoint,hofnForecastPoint} from "./hofnEndpoint.js";
import {composeRingPlusDjupivogurCandidates} from "./hofnNetworkRoute.js";
import {loadDjupivogurNetworkRegion,djupivogurLocalPolicy} from "./djupivogurNetworkRoute.js";
import {composeFaskrudsfjordurRingCandidates} from "./faskrudsfjordurNetworkRoute.js";
import {composeSouthViaNCut,composeNorthViaNCut} from "./ringNCutOption.js";
import {loadSnaefellsnesNetworkContext,assembleSnaefellsnesLegs,finalizeRetainedNetworkGeometry,snaefellsnesForecastPoints} from "./snaefellsnesNetworkRoute.js";
const hash=value=>crypto.createHash("sha256").update(JSON.stringify(value)).digest("hex").slice(0,32);
// Hidden only when Kirkjubæjarklaustur is the other endpoint (2.4 m from its town point, Z0 placeholder); never removed from older routes.
const KLAUSTUR_SUPERSEDED_POINT_IDS=["nupsstadur-route"];
export function isHveragerdiPair(from,to){const other=from==="hveragerdi"?to:to==="hveragerdi"?from:null;return other==="hvolsvollur"||isHvolsvollurPair("hvolsvollur",other);}
export function isValidHveragerdiOption(option){return typeof option==="string"&&/^hveragerdi:[a-z0-9-]+(?::[a-z0-9-]+)*$/.test(option);}
// Neighbour town points join the pool only for their own pair with Hveragerdi (they lie on the Ring Road and must not leak into other routes).
function contextRegion(approach,from,other){
 const base=loadDjupivogurNetworkRegion(approach,from),points=[hveragerdiForecastPoint(),...(other==="hvolsvollur"?[hvolsvollurForecastPoint()]:[]),...(other==="skaftafell"?[skaftafellForecastPoint()]:[]),...(other==="kirkjubaejarklaustur"?[kirkjubaejarklausturForecastPoint()]:[]),...(other==="hofn"?[hofnForecastPoint()]:[])];
 return {...base,points:[...base.points,...points],nameEnOverrides:{...base.nameEnOverrides,"hveragerdi-town-route":"Hveragerði",...(other==="hvolsvollur"?{"hvolsvollur-town-route":"Hvolsvöllur"}:{}),...(other==="skaftafell"?{"skaftafell-town-route":"Skaftafell"}:{}),...(other==="kirkjubaejarklaustur"?{"kirkjubaejarklaustur-town-route":"Kirkjubæjarklaustur"}:{}),...(other==="hofn"?{"hofn-town-route":"Höfn"}:{})},regionVersion:hash({base:base.regionVersion,points})};
}
function composeRingOnly(from,endpoint,ds,otherEndpoint,other){
 const fromHere=from===endpoint.placeId,candidates=new Map();
 for(const [policy,fn]of [["uncut",composeSouthViaNCut],["n-cut",composeNorthViaNCut]]){
  const raw=fn(fromHere?endpoint:otherEndpoint,fromHere?otherEndpoint:endpoint,ds.ring);if(raw.status!=="geometry_only")continue;
  const g=assembleSnaefellsnesLegs([{tier:2,result:raw}]);if(g)candidates.set(`hveragerdi:${other}:${policy}`,g);
 }
 return {ok:true,candidates};
}
export function resolveHveragerdiOptions(from,to){
 if(!isHveragerdiPair(from,to))return {ok:false,reason:"unsupported_pair"};
 const other=from==="hveragerdi"?to:from,context=approach=>contextRegion(approach,from,other),ds=loadSnaefellsnesNetworkContext(context()),endpoint=hveragerdiEndpoint(ds.ring);
 const raw=composeHveragerdiRingCandidates(from,to,endpoint,ds,context);if(!raw.ok)return raw;const {candidates}=raw;
 const sorted=[...candidates].sort((a,b)=>a[1].lengthM-b[1].lengthM||a[0].localeCompare(b[0])),offered=[],seen=new Set();
 for(const [id,g]of sorted){if(g.lengthM>sorted[0][1].lengthM+100000)continue;const key=hash(g.coordinates.map(v=>[v.x,v.y]));if(!seen.has(key)){seen.add(key);offered.push(id);}}
 return {ok:true,ds,candidates,offered,default:offered[0]??null,datasetVersion:ds.ring.datasetVersion,snaefellsnesRegionVersion:ds.version,hveragerdiVersion:hash({version:ds.version,endpoint,policy:djupivogurLocalPolicy(),superseded:KLAUSTUR_SUPERSEDED_POINT_IDS})};
}
export function composeHveragerdiRingCandidates(from,to,endpoint,ds,context){
 const other=from===endpoint.placeId?to:from;
 let candidates=new Map();
 if(other==="hveragerdi")candidates=composeRingOnly(from,endpoint,ds,hveragerdiEndpoint(ds.ring),other).candidates;
 else if(other==="hvolsvollur")candidates=composeRingOnly(from,endpoint,ds,hvolsvollurEndpoint(ds.ring),other).candidates;
 else if(other==="skaftafell")candidates=composeRingOnly(from,endpoint,ds,skaftafellEndpoint(ds.ring),other).candidates;
 else if(other==="kirkjubaejarklaustur")candidates=composeRingOnly(from,endpoint,ds,kirkjubaejarklausturEndpoint(ds.ring),other).candidates;
 else if(other==="hofn")candidates=composeRingOnly(from,endpoint,ds,hofnEndpoint(ds.ring),other).candidates;
 else if(other==="djupivogur"){const base=composeRingPlusDjupivogurCandidates(endpoint.placeId,from,endpoint,ds);if(!base.ok)return base;candidates=base.candidates;}
 else{const base=composeFaskrudsfjordurRingCandidates(from,to,endpoint,ds,context);if(!base.ok)return base;for(const [id,g]of base.candidates)candidates.set(id.replace(/^faskrudsfjordur:/,"hveragerdi:"),g);}
 return {ok:true,candidates};
}
export function resolveHveragerdiGeometry(from,to,option,opts=resolveHveragerdiOptions(from,to)){
 if(!opts.ok)return opts;
 if(!isValidHveragerdiOption(option))return {ok:false,reason:"invalid_option"};
 if(!opts.offered.includes(option))return {ok:false,reason:"option_outside_distance_limit"};
 const g=finalizeRetainedNetworkGeometry(from,to,option,opts),other=from==="hveragerdi"?to:from,hide=other==="kirkjubaejarklaustur"?KLAUSTUR_SUPERSEDED_POINT_IDS:[],pointIds=g.pointIds.filter(id=>!hide.includes(id)),pointChainageKm=Object.fromEntries(pointIds.map(id=>[id,g.pointChainageKm[id]]));
 return {...g,pointIds,pointChainageKm,hveragerdiVersion:opts.hveragerdiVersion,geometryId:hash({base:g.geometryId,endpoint:opts.hveragerdiVersion}),junctionVersion:`hveragerdi-2135end:${option}:v1`};
}
export function hveragerdiForecastPoints(ids,from,to){const other=from==="hveragerdi"?to:from;return snaefellsnesForecastPoints(ids,contextRegion(undefined,from,other));}
export {contextRegion as loadHveragerdiNetworkRegion};
