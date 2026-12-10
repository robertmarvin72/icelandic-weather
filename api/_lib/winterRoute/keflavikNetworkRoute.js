// #493: bounded retained chains only. Estimated gaps have negative sourceId/null IDBUTUR.
import crypto from "node:crypto";
import {loadKeflavikRegionDataset} from "./keflavikEndpoint.js";
import {loadKopavogurRegionDataset,kopavogurLocalPolicy} from "./kopavogurEndpoint.js";
import {isHafnarfjordurPair} from "./hafnarfjordurNetworkRoute.js";
import {kopavogurLocalLeg,composeKopavogurRingCandidates,kopavogurContextRegion,kopavogurPartnerPolicy,withNorthRampGap,northRampEndpoint} from "./kopavogurNetworkRoute.js";
import {loadSnaefellsnesNetworkContext,assembleSnaefellsnesLegs,finalizeRetainedNetworkGeometry,snaefellsnesForecastPoints} from "./snaefellsnesNetworkRoute.js";
const hash=v=>crypto.createHash("sha256").update(JSON.stringify(v)).digest("hex").slice(0,32);
export function isKeflavikPair(from,to){const other=from==="keflavik"?to:to==="keflavik"?from:null;return other==="hafnarfjordur"||isHafnarfjordurPair("hafnarfjordur",other);}
export function isValidKeflavikOption(option){return typeof option==="string"&&/^keflavik:[a-z0-9-]+(?::[a-z0-9-]+)*$/.test(option);}
function contextRegion(approach,from,other,region){
 const base=kopavogurContextRegion(approach,from,other,{ownPoint:false}),ids=new Set(region.lines.map(l=>l.sourceId)),points=region.points.filter(p=>p.id==="keflavik-town-route"||p.id===other+"-town-route");
 return {...base,lines:[...base.lines.filter(l=>!ids.has(l.sourceId)),...region.lines],points:[...base.points,...points],nameEnOverrides:{...base.nameEnOverrides,...Object.fromEntries(points.map(p=>[p.id,p.labelEn]))},regionVersion:hash({base:base.regionVersion,keflavik:region.regionVersion,points})};
}
function chainLeg(region,name){
 const linesById=new Map(region.lines.map(l=>[l.sourceId,l])),rules=new Map(region.policy.rules.map(r=>[r.sourceId,r])),coordinates=[],slices=[];let lengthM=0;
 for(const slice of region.paths[name]){
  const line=linesById.get(slice.sourceId),rule=rules.get(slice.sourceId),reverse=slice.toIndex<slice.fromIndex;
  if(!rule||(reverse?rule.direction==="forward":rule.direction==="reverse"))throw new Error("keflavik_chain_policy_mismatch");
  let vs=line.vertices.slice(Math.min(slice.fromIndex,slice.toIndex),Math.max(slice.fromIndex,slice.toIndex)+1);if(reverse)vs=vs.reverse();
  if(coordinates.length&&Math.hypot(coordinates.at(-1).x-vs[0].x,coordinates.at(-1).y-vs[0].y)>.005)throw new Error("keflavik_unapproved_chain_gap");
  const length=vs.slice(1).reduce((n,v,i)=>n+Math.hypot(v.x-vs[i].x,v.y-vs[i].y),0);lengthM+=length;
  slices.push({...slice,tier:0,idbutur:line.idbutur,direction:reverse?"reverse":"forward",lengthM:length,fromXY:vs[0],toXY:vs.at(-1),appliedRule:rule,evidenceRef:line.evidenceRef});coordinates.push(...(coordinates.length?vs.slice(1):vs));
 }
 return {tier:0,result:{coordinates,slices,linesById,lengthM,policyVersion:region.policy.policyVersion}};
}
export function resolveKeflavikOptions(from,to){
 if(!isKeflavikPair(from,to))return {ok:false,reason:"unsupported_pair"};
 const region=loadKeflavikRegionDataset(),kop=loadKopavogurRegionDataset(),forward=from==="keflavik",other=forward?to:from,context=approach=>contextRegion(approach,from,other,region),ds=loadSnaefellsnesNetworkContext(context()),candidates=new Map();
 if(["kopavogur","hafnarfjordur"].includes(other)){
  const name=other==="kopavogur"?(forward?"kopOutward":"kopInward"):(forward?"outward":"inward"),g=assembleSnaefellsnesLegs([chainLeg(region,name)]);if(!g)return {ok:false,reason:"approach_unavailable"};candidates.set(`keflavik:${other}:direct`,g);
 }else{
  const corridor=chainLeg(region,forward?"kopOutward":"kopInward"),city=kopavogurLocalLeg(kop,forward,kopavogurLocalPolicy());if(!city)return {ok:false,reason:"approach_unavailable"};
  const joined=assembleSnaefellsnesLegs(forward?[corridor,city]:[city,corridor]);if(!joined)return {ok:false,reason:"approach_unavailable"};
  const leg={tier:0,result:{...joined,slices:joined.allSlices,linesById:joined.combinedLinesById}},base=composeKopavogurRingCandidates("keflavik",from,to,{placeId:"keflavik",x:kop.ringJunction.x,y:kop.ringJunction.y},ds,context),variants=[{base,leg}];
  if(forward)variants.push({base:composeKopavogurRingCandidates("keflavik",from,to,northRampEndpoint("keflavik",kop.northGap),ds,context),leg:withNorthRampGap(leg,kop.northGap)});
  for(const v of variants)if(v.base.ok)for(const [id,g]of v.base.candidates){const rest={tier:null,result:{...g,slices:g.allSlices,linesById:g.combinedLinesById}},result=assembleSnaefellsnesLegs(forward?[v.leg,rest]:[rest,v.leg]),key=id.replace(/^(hveragerdi|kopavogur):/,"keflavik:");if(result&&(!candidates.has(key)||candidates.get(key).lengthM>result.lengthM))candidates.set(key,result);}
 }
 if(!candidates.size)return {ok:false,reason:"approach_unavailable"};
 const sorted=[...candidates].sort((a,b)=>a[1].lengthM-b[1].lengthM||a[0].localeCompare(b[0])),offered=[],seen=new Set();for(const [id,g]of sorted){if(g.lengthM>sorted[0][1].lengthM+100000)continue;const k=hash(g.coordinates.map(v=>[v.x,v.y]));if(!seen.has(k)){seen.add(k);offered.push(id);}}
 return {ok:true,ds,candidates,offered,default:offered[0],datasetVersion:ds.ring.datasetVersion,snaefellsnesRegionVersion:ds.version,keflavikVersion:hash({region:region.regionVersion,kop:kop.regionVersion,partnerPolicy:kopavogurPartnerPolicy(other)})};
}
export function resolveKeflavikGeometry(from,to,option,opts=resolveKeflavikOptions(from,to)){
 if(!opts.ok)return opts;if(!isValidKeflavikOption(option))return {ok:false,reason:"invalid_option"};if(!opts.offered.includes(option))return {ok:false,reason:"option_outside_distance_limit"};
 const g=finalizeRetainedNetworkGeometry(from,to,option,opts),other=from==="keflavik"?to:from,pointIds=g.pointIds.filter(id=>other!=="kirkjubaejarklaustur"||id!=="nupsstadur-route");return {...g,pointIds,pointChainageKm:Object.fromEntries(pointIds.map(id=>[id,g.pointChainageKm[id]])),keflavikVersion:opts.keflavikVersion,geometryId:hash({base:g.geometryId,keflavik:opts.keflavikVersion}),junctionVersion:`keflavik-10288reverse-29m:${option}:v1`};
}
export function keflavikForecastPoints(ids,from,to){return snaefellsnesForecastPoints(ids,contextRegion(undefined,from,from==="keflavik"?to:from,loadKeflavikRegionDataset()));}

export {contextRegion as keflavikContextRegion};

export {chainLeg as composeKeflavikBoundedChain};
