// #493: selected Hringvegur node 3513END (Skaftafellsvegur junction); a mid-ring node, distinct from the older R1 points around it.
import crypto from "node:crypto";
import {skaftafellEndpoint,skaftafellForecastPoint} from "./skaftafellEndpoint.js";
import {kirkjubaejarklausturEndpoint,kirkjubaejarklausturForecastPoint} from "./kirkjubaejarklausturEndpoint.js";
import {hofnEndpoint,hofnForecastPoint} from "./hofnEndpoint.js";
import {composeRingPlusDjupivogurCandidates} from "./hofnNetworkRoute.js";
import {isKirkjubaejarklausturPair} from "./kirkjubaejarklausturNetworkRoute.js";
import {loadDjupivogurNetworkRegion,djupivogurLocalPolicy} from "./djupivogurNetworkRoute.js";
import {composeFaskrudsfjordurRingCandidates} from "./faskrudsfjordurNetworkRoute.js";
import {composeSouthViaNCut,composeNorthViaNCut} from "./ringNCutOption.js";
import {loadSnaefellsnesNetworkContext,assembleSnaefellsnesLegs,finalizeRetainedNetworkGeometry,snaefellsnesForecastPoints} from "./snaefellsnesNetworkRoute.js";
const hash=value=>crypto.createHash("sha256").update(JSON.stringify(value)).digest("hex").slice(0,32);
// Hidden only when Kirkjubæjarklaustur is the other endpoint (2.4 m from its town point, Z0 placeholder); never removed from older routes.
const KLAUSTUR_SUPERSEDED_POINT_IDS=["nupsstadur-route"];
export function isSkaftafellPair(from,to){const other=from==="skaftafell"?to:to==="skaftafell"?from:null;return other==="kirkjubaejarklaustur"||isKirkjubaejarklausturPair("kirkjubaejarklaustur",other);}
export function isValidSkaftafellOption(option){return typeof option==="string"&&/^skaftafell:[a-z0-9-]+(?::[a-z0-9-]+)*$/.test(option);}
// Neighbour town points join the pool only for their own pair with Skaftafell (they lie on the Ring Road and must not leak into other routes).
function contextRegion(approach,from,other){
 const base=loadDjupivogurNetworkRegion(approach,from),points=[skaftafellForecastPoint(),...(other==="kirkjubaejarklaustur"?[kirkjubaejarklausturForecastPoint()]:[]),...(other==="hofn"?[hofnForecastPoint()]:[])];
 return {...base,points:[...base.points,...points],nameEnOverrides:{...base.nameEnOverrides,"skaftafell-town-route":"Skaftafell",...(other==="kirkjubaejarklaustur"?{"kirkjubaejarklaustur-town-route":"Kirkjubæjarklaustur"}:{}),...(other==="hofn"?{"hofn-town-route":"Höfn"}:{})},regionVersion:hash({base:base.regionVersion,points})};
}
function composeRingOnly(from,endpoint,ds,otherEndpoint,other){
 const fromHere=from==="skaftafell",candidates=new Map();
 for(const [policy,fn]of [["uncut",composeSouthViaNCut],["n-cut",composeNorthViaNCut]]){
  const raw=fn(fromHere?endpoint:otherEndpoint,fromHere?otherEndpoint:endpoint,ds.ring);if(raw.status!=="geometry_only")continue;
  const g=assembleSnaefellsnesLegs([{tier:2,result:raw}]);if(g)candidates.set(`skaftafell:${other}:${policy}`,g);
 }
 return {ok:true,candidates};
}
export function resolveSkaftafellOptions(from,to){
 if(!isSkaftafellPair(from,to))return {ok:false,reason:"unsupported_pair"};
 const other=from==="skaftafell"?to:from,context=approach=>contextRegion(approach,from,other),ds=loadSnaefellsnesNetworkContext(context()),endpoint=skaftafellEndpoint(ds.ring);
 let candidates=new Map();
 if(other==="kirkjubaejarklaustur")candidates=composeRingOnly(from,endpoint,ds,kirkjubaejarklausturEndpoint(ds.ring),other).candidates;
 else if(other==="hofn")candidates=composeRingOnly(from,endpoint,ds,hofnEndpoint(ds.ring),other).candidates;
 else if(other==="djupivogur"){const base=composeRingPlusDjupivogurCandidates("skaftafell",from,endpoint,ds);if(!base.ok)return base;candidates=base.candidates;}
 else{const base=composeFaskrudsfjordurRingCandidates(from,to,endpoint,ds,context);if(!base.ok)return base;for(const [id,g]of base.candidates)candidates.set(id.replace(/^faskrudsfjordur:/,"skaftafell:"),g);}
 const sorted=[...candidates].sort((a,b)=>a[1].lengthM-b[1].lengthM||a[0].localeCompare(b[0])),offered=[],seen=new Set();
 for(const [id,g]of sorted){if(g.lengthM>sorted[0][1].lengthM+100000)continue;const key=hash(g.coordinates.map(v=>[v.x,v.y]));if(!seen.has(key)){seen.add(key);offered.push(id);}}
 return {ok:true,ds,candidates,offered,default:offered[0]??null,datasetVersion:ds.ring.datasetVersion,snaefellsnesRegionVersion:ds.version,skaftafellVersion:hash({version:ds.version,endpoint,policy:djupivogurLocalPolicy(),superseded:KLAUSTUR_SUPERSEDED_POINT_IDS})};
}
export function resolveSkaftafellGeometry(from,to,option,opts=resolveSkaftafellOptions(from,to)){
 if(!opts.ok)return opts;
 if(!isValidSkaftafellOption(option))return {ok:false,reason:"invalid_option"};
 if(!opts.offered.includes(option))return {ok:false,reason:"option_outside_distance_limit"};
 const g=finalizeRetainedNetworkGeometry(from,to,option,opts),other=from==="skaftafell"?to:from,hide=other==="kirkjubaejarklaustur"?KLAUSTUR_SUPERSEDED_POINT_IDS:[],pointIds=g.pointIds.filter(id=>!hide.includes(id)),pointChainageKm=Object.fromEntries(pointIds.map(id=>[id,g.pointChainageKm[id]]));
 return {...g,pointIds,pointChainageKm,skaftafellVersion:opts.skaftafellVersion,geometryId:hash({base:g.geometryId,endpoint:opts.skaftafellVersion}),junctionVersion:`skaftafell-3513end:${option}:v1`};
}
export function skaftafellForecastPoints(ids,from,to){const other=from==="skaftafell"?to:from;return snaefellsnesForecastPoints(ids,contextRegion(undefined,from,other));}
export {contextRegion as loadSkaftafellNetworkRegion};
