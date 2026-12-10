// #493 Kópavogur: retained owner-GeoJSON chain 3073>2823>2827 (road 40), ONE owner-authorized junction gap, 2861>2862>2811 (road 49) into R1 node 9924END.
import crypto from "node:crypto";
import {loadKopavogurRegionDataset,kopavogurLocalPolicy,kopavogurForecastPoint} from "./kopavogurEndpoint.js";
import {composeGeometryPath} from "./geometryComposition.js";
import {composeSouthViaNCut,composeNorthViaNCut} from "./ringNCutOption.js";
import {isMosfellsbaerPair} from "./mosfellsbaerNetworkRoute.js";
import {mosfellsbaerEndpoint,mosfellsbaerForecastPoint} from "./mosfellsbaerEndpoint.js";
import {loadLaugarvatnRegionDataset,laugarvatnLocalPolicy,composeRingPlusLaugarvatnCandidates} from "./laugarvatnNetworkRoute.js";
import {loadFludirRegionDataset,fludirLocalPolicy,composeRingPlusFludirCandidates} from "./fludirNetworkRoute.js";
import {loadThorlakshofnRegionDataset,thorlakshofnLocalPolicy,composeRingPlusThorlakshofnCandidates} from "./thorlakshofnNetworkRoute.js";
import {composeHveragerdiRingCandidates} from "./hveragerdiNetworkRoute.js";
import {hveragerdiForecastPoint} from "./hveragerdiEndpoint.js";
import {hvolsvollurForecastPoint} from "./hvolsvollurEndpoint.js";
import {skaftafellForecastPoint} from "./skaftafellEndpoint.js";
import {kirkjubaejarklausturForecastPoint} from "./kirkjubaejarklausturEndpoint.js";
import {hofnForecastPoint} from "./hofnEndpoint.js";
import {loadDjupivogurNetworkRegion} from "./djupivogurNetworkRoute.js";
import {loadSnaefellsnesNetworkContext,assembleSnaefellsnesLegs,finalizeRetainedNetworkGeometry,snaefellsnesForecastPoints} from "./snaefellsnesNetworkRoute.js";
const hash=v=>crypto.createHash("sha256").update(JSON.stringify(v)).digest("hex").slice(0,32);
const KLAUSTUR_SUPERSEDED_POINT_IDS=["nupsstadur-route"];
const partners={laugarvatn:{load:loadLaugarvatnRegionDataset,policy:laugarvatnLocalPolicy,compose:composeRingPlusLaugarvatnCandidates},fludir:{load:loadFludirRegionDataset,policy:fludirLocalPolicy,compose:composeRingPlusFludirCandidates},thorlakshofn:{load:loadThorlakshofnRegionDataset,policy:thorlakshofnLocalPolicy,compose:composeRingPlusThorlakshofnCandidates}};
export function isKopavogurPair(from,to){const other=from==="kopavogur"?to:to==="kopavogur"?from:null;return other==="mosfellsbaer"||isMosfellsbaerPair("mosfellsbaer",other);}
export function isValidKopavogurOption(option){return typeof option==="string"&&/^kopavogur:[a-z0-9-]+(?::[a-z0-9-]+)*$/.test(option);}
function contextRegion(approach,from,other,{ownPoint=true}={}){
 const base=loadDjupivogurNetworkRegion(approach,from),local=loadKopavogurRegionDataset(),partner=partners[other]?.load(),targets={mosfellsbaer:mosfellsbaerForecastPoint,hveragerdi:hveragerdiForecastPoint,hvolsvollur:hvolsvollurForecastPoint,skaftafell:skaftafellForecastPoint,kirkjubaejarklaustur:kirkjubaejarklausturForecastPoint,hofn:hofnForecastPoint},points=[...(ownPoint?local.points:[]),...(partner?partner.points:targets[other]?[targets[other]()]:[])];
 return {...base,lines:[...base.lines,...local.lines,...(partner?.lines??[])],points:[...base.points,...points],nameEnOverrides:{...base.nameEnOverrides,...Object.fromEntries(points.map(p=>[p.id,p.labelEn]))},regionVersion:hash({base:base.regionVersion,local:local.regionVersion,points,partner:partner?.regionVersion})};
}
function legOf(region,from,to,policy){
 const path=composeGeometryPath({crs:"EPSG:3057",tier:0,lines:region.lines,from,to,mode:"directed",policy});if(path.status!=="geometry_only")return null;
 return {tier:0,result:{...path,linesById:new Map(region.lines.map(l=>[l.sourceId,l]))}};
}
// Local leg Kópavogur point <-> R1 node 9924END. The only non-literal join is the owner-authorized 2827START/2861END gap; its length is added to lengthM and its two vertices stay consecutive in the coordinates.
export function kopavogurLocalLeg(region,forward,policy){
 const a=region.lines.find(l=>l.sourceId===region.gap.fromSourceId).vertices[region.gap.fromVertexIndex],b=region.lines.find(l=>l.sourceId===region.gap.toSourceId).vertices[region.gap.toVertexIndex];
 const parts=forward?[legOf(region,region.endpoint,a,policy),legOf(region,b,region.junction,policy)]:[legOf(region,region.junction,b,policy),legOf(region,a,region.endpoint,policy)];
 if(parts.some(p=>!p))return null;const [first,second]=parts.map(p=>assembleSnaefellsnesLegs([p]));if(!first||!second)return null;
 const linesById=new Map([...first.combinedLinesById,...second.combinedLinesById]);
 return {tier:0,result:{coordinates:[...first.coordinates,...second.coordinates],slices:[...first.allSlices,...second.allSlices],linesById,lengthM:first.lengthM+second.lengthM+region.gap.gapM,policyVersion:hash([first.policyVersion,second.policyVersion,region.gap.id]),components:[...first.components,...second.components]}};
}
function ringOnly(placeId,from,endpoint,ds,otherEndpoint,other){
 const forward=from===placeId,candidates=new Map();
 for(const [policy,fn]of [["uncut",composeSouthViaNCut],["n-cut",composeNorthViaNCut]]){const raw=fn(forward?endpoint:otherEndpoint,forward?otherEndpoint:endpoint,ds.ring);if(raw.status!=="geometry_only")continue;const g=assembleSnaefellsnesLegs([{tier:2,result:raw}]);if(g)candidates.set(`${placeId}:${other}:${policy}`,g);}
 return {ok:true,candidates};
}
// Ring part (R1 node 9924END <-> other place) shared with the next family member (Hafnarfjörður); placeId is the local place.
export function composeKopavogurRingCandidates(placeId,from,to,endpoint,ds,context){
 const other=from===placeId?to:from;
 return other==="mosfellsbaer"?ringOnly(placeId,from,endpoint,ds,mosfellsbaerEndpoint(ds.ring),"mosfellsbaer"):partners[other]?partners[other].compose(placeId,from,endpoint,ds):composeHveragerdiRingCandidates(from,to,endpoint,ds,context);
}
// North-bound variant: local leg + the owner-authorized Ártún gap, ring part starting at ring 9923START (forward-only edge). Only used leaving the place; the shorter variant wins per option id.
export function withNorthRampGap(leg,northGap){const r=leg.result;return {tier:0,result:{...r,coordinates:[...r.coordinates,{...northGap.vertex}],lengthM:r.lengthM+northGap.gapM,policyVersion:hash([r.policyVersion,northGap.id])}};}
export function northRampEndpoint(placeId,northGap){return {placeId,x:northGap.vertex.x,y:northGap.vertex.y};}
export function kopavogurPartnerPolicy(other){return partners[other]?.policy();}
export function kopavogurContextRegion(approach,from,other,opts){return contextRegion(approach,from,other,opts);}
export function resolveKopavogurOptions(from,to){
 if(!isKopavogurPair(from,to))return {ok:false,reason:"unsupported_pair"};
 const region=loadKopavogurRegionDataset(),policy=kopavogurLocalPolicy(),forward=from==="kopavogur",other=forward?to:from,context=approach=>contextRegion(approach,from,other),ds=loadSnaefellsnesNetworkContext(context()),endpoint=region.ringJunction;
 const localLeg=kopavogurLocalLeg(region,forward,policy);if(!localLeg)return {ok:false,reason:"approach_unavailable"};
 const base=composeKopavogurRingCandidates("kopavogur",from,to,endpoint,ds,context);if(!base.ok)return base;
 const candidates=new Map(),variants=[{base,leg:localLeg}];
 if(forward){const nb=composeKopavogurRingCandidates("kopavogur",from,to,northRampEndpoint("kopavogur",region.northGap),ds,context);if(nb.ok)variants.push({base:nb,leg:withNorthRampGap(localLeg,region.northGap)});}
 for(const v of variants)for(const [id,g]of v.base.candidates){const rest={tier:null,result:{...g,slices:g.allSlices,linesById:g.combinedLinesById}},joined=assembleSnaefellsnesLegs(forward?[v.leg,rest]:[rest,v.leg]),key=id.replace(/^hveragerdi:/,"kopavogur:");if(joined&&(!candidates.has(key)||candidates.get(key).lengthM>joined.lengthM))candidates.set(key,joined);}
 const sorted=[...candidates].sort((a,b)=>a[1].lengthM-b[1].lengthM||a[0].localeCompare(b[0])),offered=[],seen=new Set();
 for(const [id,g]of sorted){if(g.lengthM>sorted[0][1].lengthM+100000)continue;const k=hash(g.coordinates.map(v=>[v.x,v.y]));if(!seen.has(k)){seen.add(k);offered.push(id);}}
 return {ok:true,ds,candidates,offered,default:offered[0]??null,datasetVersion:ds.ring.datasetVersion,snaefellsnesRegionVersion:ds.version,kopavogurVersion:hash({version:ds.version,endpoint:region.endpoint,gap:region.gap,northGap:region.northGap,policy,partnerPolicy:partners[other]?.policy(),superseded:KLAUSTUR_SUPERSEDED_POINT_IDS})};
}
export function resolveKopavogurGeometry(from,to,option,opts=resolveKopavogurOptions(from,to)){
 if(!opts.ok)return opts;if(!isValidKopavogurOption(option))return {ok:false,reason:"invalid_option"};if(!opts.offered.includes(option))return {ok:false,reason:"option_outside_distance_limit"};
 const g=finalizeRetainedNetworkGeometry(from,to,option,opts),other=from==="kopavogur"?to:from,pointIds=g.pointIds.filter(id=>other!=="kirkjubaejarklaustur"||!KLAUSTUR_SUPERSEDED_POINT_IDS.includes(id)),pointChainageKm=Object.fromEntries(pointIds.map(id=>[id,g.pointChainageKm[id]]));
 return {...g,pointIds,pointChainageKm,kopavogurVersion:opts.kopavogurVersion,geometryId:hash({base:g.geometryId,endpoint:opts.kopavogurVersion}),junctionVersion:`kopavogur-3073start-9924end-gap2827x2861-artun2811x9923:${option}:v2`};
}
export function kopavogurForecastPoints(ids,from,to){const other=from==="kopavogur"?to:from;return snaefellsnesForecastPoints(ids,contextRegion(undefined,from,other));}
export {kopavogurForecastPoint};
