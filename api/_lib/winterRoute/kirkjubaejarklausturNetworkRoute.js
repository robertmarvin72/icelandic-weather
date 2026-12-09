// #493: selected Hringvegur node 2313END (Klausturvegur junction); distinct from the older R1 points kirkjubaejarklaustur-route and nupsstadur-route.
import crypto from "node:crypto";
import {kirkjubaejarklausturEndpoint,kirkjubaejarklausturForecastPoint} from "./kirkjubaejarklausturEndpoint.js";
import {hofnEndpoint,hofnForecastPoint} from "./hofnEndpoint.js";
import {isHofnPair,composeRingPlusDjupivogurCandidates} from "./hofnNetworkRoute.js";
import {loadDjupivogurNetworkRegion,djupivogurLocalPolicy} from "./djupivogurNetworkRoute.js";
import {composeFaskrudsfjordurRingCandidates} from "./faskrudsfjordurNetworkRoute.js";
import {composeSouthViaNCut,composeNorthViaNCut} from "./ringNCutOption.js";
import {loadSnaefellsnesNetworkContext,assembleSnaefellsnesLegs,finalizeRetainedNetworkGeometry,snaefellsnesForecastPoints} from "./snaefellsnesNetworkRoute.js";
const hash=value=>crypto.createHash("sha256").update(JSON.stringify(value)).digest("hex").slice(0,32);
// The old point sits 2.4 m from the approved town point (same roundabout) with a Z0 placeholder: hidden on Kirkjubæjarklaustur pairs only, never removed.
const SUPERSEDED_POINT_IDS=["nupsstadur-route"];
export function isKirkjubaejarklausturPair(from,to){const other=from==="kirkjubaejarklaustur"?to:to==="kirkjubaejarklaustur"?from:null;return other==="hofn"||isHofnPair("hofn",other);}
export function isValidKirkjubaejarklausturOption(option){return typeof option==="string"&&/^kirkjubaejarklaustur:[a-z0-9-]+(?::[a-z0-9-]+)*$/.test(option);}
// The Höfn town point joins the pool only for the Kirkjubæjarklaustur<->Höfn pair (it lies on the Ring Road, so it must not leak into other routes).
function contextRegion(approach,from,other){
 const base=loadDjupivogurNetworkRegion(approach,from),points=[kirkjubaejarklausturForecastPoint(),...(other==="hofn"?[hofnForecastPoint()]:[])];
 return {...base,points:[...base.points,...points],nameEnOverrides:{...base.nameEnOverrides,"kirkjubaejarklaustur-town-route":"Kirkjubæjarklaustur",...(other==="hofn"?{"hofn-town-route":"Höfn"}:{})},regionVersion:hash({base:base.regionVersion,points})};
}
function composeRingOnly(from,endpoint,ds,otherEndpoint){
 const fromHere=from==="kirkjubaejarklaustur",candidates=new Map();
 for(const [policy,fn]of [["uncut",composeSouthViaNCut],["n-cut",composeNorthViaNCut]]){
  const raw=fn(fromHere?endpoint:otherEndpoint,fromHere?otherEndpoint:endpoint,ds.ring);if(raw.status!=="geometry_only")continue;
  const g=assembleSnaefellsnesLegs([{tier:2,result:raw}]);if(g)candidates.set(`kirkjubaejarklaustur:hofn:${policy}`,g);
 }
 return {ok:true,candidates};
}
export function resolveKirkjubaejarklausturOptions(from,to){
 if(!isKirkjubaejarklausturPair(from,to))return {ok:false,reason:"unsupported_pair"};
 const other=from==="kirkjubaejarklaustur"?to:from,context=approach=>contextRegion(approach,from,other),ds=loadSnaefellsnesNetworkContext(context()),endpoint=kirkjubaejarklausturEndpoint(ds.ring);
 let candidates=new Map();
 if(other==="hofn"){const base=composeRingOnly(from,endpoint,ds,hofnEndpoint(ds.ring));candidates=base.candidates;}
 else if(other==="djupivogur"){const base=composeRingPlusDjupivogurCandidates("kirkjubaejarklaustur",from,endpoint,ds);if(!base.ok)return base;candidates=base.candidates;}
 else{const base=composeFaskrudsfjordurRingCandidates(from,to,endpoint,ds,context);if(!base.ok)return base;for(const [id,g]of base.candidates)candidates.set(id.replace(/^faskrudsfjordur:/,"kirkjubaejarklaustur:"),g);}
 const sorted=[...candidates].sort((a,b)=>a[1].lengthM-b[1].lengthM||a[0].localeCompare(b[0])),offered=[],seen=new Set();
 for(const [id,g]of sorted){if(g.lengthM>sorted[0][1].lengthM+100000)continue;const key=hash(g.coordinates.map(v=>[v.x,v.y]));if(!seen.has(key)){seen.add(key);offered.push(id);}}
 return {ok:true,ds,candidates,offered,default:offered[0]??null,datasetVersion:ds.ring.datasetVersion,snaefellsnesRegionVersion:ds.version,kirkjubaejarklausturVersion:hash({version:ds.version,endpoint,policy:djupivogurLocalPolicy(),superseded:SUPERSEDED_POINT_IDS})};
}
export function resolveKirkjubaejarklausturGeometry(from,to,option,opts=resolveKirkjubaejarklausturOptions(from,to)){
 if(!opts.ok)return opts;
 if(!isValidKirkjubaejarklausturOption(option))return {ok:false,reason:"invalid_option"};
 if(!opts.offered.includes(option))return {ok:false,reason:"option_outside_distance_limit"};
 const g=finalizeRetainedNetworkGeometry(from,to,option,opts),pointIds=g.pointIds.filter(id=>!SUPERSEDED_POINT_IDS.includes(id)),pointChainageKm=Object.fromEntries(pointIds.map(id=>[id,g.pointChainageKm[id]]));
 return {...g,pointIds,pointChainageKm,kirkjubaejarklausturVersion:opts.kirkjubaejarklausturVersion,geometryId:hash({base:g.geometryId,endpoint:opts.kirkjubaejarklausturVersion}),junctionVersion:`kirkjubaejarklaustur-2313end:${option}:v1`};
}
export function kirkjubaejarklausturForecastPoints(ids,from,to){const other=from==="kirkjubaejarklaustur"?to:from;return snaefellsnesForecastPoints(ids,contextRegion(undefined,from,other));}
export {contextRegion as loadKirkjubaejarklausturNetworkRegion};
