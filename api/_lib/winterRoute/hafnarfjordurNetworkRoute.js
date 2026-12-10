// #493 Hafnarfjörður: retained owner-GeoJSON road 40 (10287>[gap]>2810>[gap]>2910) into the Kópavogur chain (3073>2823>2827>[Kópavogur gap]>2861>2862>2811) and R1 9924END. Two further owner-authorized gaps only.
import crypto from "node:crypto";
import {loadHafnarfjordurRegionDataset,hafnarfjordurLocalPolicy,hafnarfjordurForecastPoint} from "./hafnarfjordurEndpoint.js";
import {loadKopavogurRegionDataset,kopavogurLocalPolicy} from "./kopavogurEndpoint.js";
import {isKopavogurPair,composeKopavogurRingCandidates,kopavogurPartnerPolicy,kopavogurContextRegion,withNorthRampGap,northRampEndpoint} from "./kopavogurNetworkRoute.js";
import {composeGeometryPath} from "./geometryComposition.js";
import {loadSnaefellsnesNetworkContext,assembleSnaefellsnesLegs,finalizeRetainedNetworkGeometry,snaefellsnesForecastPoints} from "./snaefellsnesNetworkRoute.js";
const hash=v=>crypto.createHash("sha256").update(JSON.stringify(v)).digest("hex").slice(0,32);
const KLAUSTUR_SUPERSEDED_POINT_IDS=["nupsstadur-route"];
export function isHafnarfjordurPair(from,to){const other=from==="hafnarfjordur"?to:to==="hafnarfjordur"?from:null;return other==="kopavogur"||isKopavogurPair("kopavogur",other);}
export function isValidHafnarfjordurOption(option){return typeof option==="string"&&/^hafnarfjordur:[a-z0-9-]+(?::[a-z0-9-]+)*$/.test(option);}
function contextRegion(approach,from,other){
 const ctx=kopavogurContextRegion(approach,from,other==="kopavogur"?"hafnarfjordur":other,{ownPoint:other==="kopavogur"}),local=loadHafnarfjordurRegionDataset();
 return {...ctx,lines:[...ctx.lines,...local.lines],points:[...ctx.points,...local.points],nameEnOverrides:{...ctx.nameEnOverrides,...Object.fromEntries(local.points.map(p=>[p.id,p.labelEn]))},regionVersion:hash({kop:ctx.regionVersion,local:local.regionVersion})};
}
function combinedPolicy(){const a=hafnarfjordurLocalPolicy(),b=kopavogurLocalPolicy();return {policyVersion:`${a.policyVersion}+${b.policyVersion}`,rules:[...a.rules,...b.rules]};}
function legOf(lines,from,to,policy){
 const path=composeGeometryPath({crs:"EPSG:3057",tier:0,lines,from,to,mode:"directed",policy});if(path.status!=="geometry_only")return null;
 return {tier:0,result:{...path,linesById:new Map(lines.map(l=>[l.sourceId,l]))}};
}
// Chain of literal segments joined by owner-authorized gaps (gap lengths added to lengthM; gap vertices stay consecutive in the coordinates).
function chainLeg(lines,segments,gapsM,policy){
 const parts=segments.map(s=>{const l=legOf(lines,s.from,s.to,policy);return l?assembleSnaefellsnesLegs([l]):null;});if(parts.some(p=>!p))return null;
 return {tier:0,result:{coordinates:parts.flatMap(p=>p.coordinates),slices:parts.flatMap(p=>p.allSlices),linesById:new Map(parts.flatMap(p=>[...p.combinedLinesById])),lengthM:parts.reduce((n,p)=>n+p.lengthM,0)+gapsM.reduce((n,g)=>n+g,0),policyVersion:hash([...parts.map(p=>p.policyVersion),...gapsM]),components:parts.flatMap(p=>p.components)}};
}
function localLeg(region,kop,forward,toRing){
 const H=id=>region.lines.find(l=>l.sourceId===id).vertices,K=id=>kop.lines.find(l=>l.sourceId===id).vertices,lines=[...region.lines,...kop.lines],policy=combinedPolicy();
 const segs=[{from:H(10287)[0],to:H(10287).at(-1)},{from:H(2810)[0],to:H(2810).at(-1)}],gaps=region.gaps.map(g=>g.gapM);
 if(!toRing){segs.push({from:H(2910).at(-1),to:K(3073)[0]});}
 else{
  segs.push({from:H(2910).at(-1),to:K(2827)[0]},{from:K(2861).at(-1),to:kop.junction});gaps.push(kop.gap.gapM);
 }
 const ordered=forward?segs:[...segs].reverse().map(s=>({from:s.to,to:s.from}));
 return chainLeg(lines,ordered,gaps,policy);
}
export function resolveHafnarfjordurOptions(from,to){
 if(!isHafnarfjordurPair(from,to))return {ok:false,reason:"unsupported_pair"};
 const region=loadHafnarfjordurRegionDataset(),kop=loadKopavogurRegionDataset(),forward=from==="hafnarfjordur",other=forward?to:from,context=approach=>contextRegion(approach,from,other),ds=loadSnaefellsnesNetworkContext(context()),candidates=new Map();
 if(other==="kopavogur"){
  const leg=localLeg(region,kop,forward,false);if(!leg)return {ok:false,reason:"approach_unavailable"};const g=assembleSnaefellsnesLegs([leg]);if(!g)return {ok:false,reason:"approach_unavailable"};candidates.set("hafnarfjordur:kopavogur:direct",g);
 }else{
  const leg=localLeg(region,kop,forward,true);if(!leg)return {ok:false,reason:"approach_unavailable"};
  const base=composeKopavogurRingCandidates("hafnarfjordur",from,to,{placeId:"hafnarfjordur",x:kop.ringJunction.x,y:kop.ringJunction.y},ds,context);if(!base.ok)return base;
  const variants=[{base,leg}];
  if(forward){const nb=composeKopavogurRingCandidates("hafnarfjordur",from,to,northRampEndpoint("hafnarfjordur",kop.northGap),ds,context);if(nb.ok)variants.push({base:nb,leg:withNorthRampGap(leg,kop.northGap)});}
  for(const v of variants)for(const [id,g]of v.base.candidates){const rest={tier:null,result:{...g,slices:g.allSlices,linesById:g.combinedLinesById}},joined=assembleSnaefellsnesLegs(forward?[v.leg,rest]:[rest,v.leg]),key=id.replace(/^(hveragerdi|kopavogur):/,"hafnarfjordur:");if(joined&&(!candidates.has(key)||candidates.get(key).lengthM>joined.lengthM))candidates.set(key,joined);}
 }
 const sorted=[...candidates].sort((a,b)=>a[1].lengthM-b[1].lengthM||a[0].localeCompare(b[0])),offered=[],seen=new Set();
 for(const [id,g]of sorted){if(g.lengthM>sorted[0][1].lengthM+100000)continue;const k=hash(g.coordinates.map(v=>[v.x,v.y]));if(!seen.has(k)){seen.add(k);offered.push(id);}}
 return {ok:true,ds,candidates,offered,default:offered[0]??null,datasetVersion:ds.ring.datasetVersion,snaefellsnesRegionVersion:ds.version,hafnarfjordurVersion:hash({version:ds.version,endpoint:region.endpoint,gaps:region.gaps,kopavogurGap:kop.gap,northGap:kop.northGap,policy:combinedPolicy(),partnerPolicy:kopavogurPartnerPolicy(other),superseded:KLAUSTUR_SUPERSEDED_POINT_IDS})};
}
export function resolveHafnarfjordurGeometry(from,to,option,opts=resolveHafnarfjordurOptions(from,to)){
 if(!opts.ok)return opts;if(!isValidHafnarfjordurOption(option))return {ok:false,reason:"invalid_option"};if(!opts.offered.includes(option))return {ok:false,reason:"option_outside_distance_limit"};
 const g=finalizeRetainedNetworkGeometry(from,to,option,opts),other=from==="hafnarfjordur"?to:from,pointIds=g.pointIds.filter(id=>other!=="kirkjubaejarklaustur"||!KLAUSTUR_SUPERSEDED_POINT_IDS.includes(id)),pointChainageKm=Object.fromEntries(pointIds.map(id=>[id,g.pointChainageKm[id]]));
 return {...g,pointIds,pointChainageKm,hafnarfjordurVersion:opts.hafnarfjordurVersion,geometryId:hash({base:g.geometryId,endpoint:opts.hafnarfjordurVersion}),junctionVersion:`hafnarfjordur-10287start-gaps10287x2810x2910-kopavogurchain-artun2811x9923:${option}:v2`};
}
export function hafnarfjordurForecastPoints(ids,from,to){const other=from==="hafnarfjordur"?to:from;return snaefellsnesForecastPoints(ids,contextRegion(undefined,from,other));}
export {hafnarfjordurForecastPoint};
export {localLeg as hafnarfjordurLocalLeg,contextRegion as hafnarfjordurContextRegion};
