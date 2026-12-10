// #493: bounded retained chains only. Estimated gaps have negative sourceId/null IDBUTUR.
import crypto from "node:crypto";
import {loadGrindavikRegionDataset} from "./grindavikEndpoint.js";
import {loadKopavogurRegionDataset,kopavogurLocalPolicy} from "./kopavogurEndpoint.js";
import {isKefPair} from "./kefNetworkRoute.js";
import {kopavogurLocalLeg,composeKopavogurRingCandidates,kopavogurContextRegion,kopavogurPartnerPolicy,withNorthRampGap,northRampEndpoint} from "./kopavogurNetworkRoute.js";
import {composeKeflavikBoundedChain} from "./keflavikNetworkRoute.js";
import {loadSnaefellsnesNetworkContext,assembleSnaefellsnesLegs,finalizeRetainedNetworkGeometry,snaefellsnesForecastPoints} from "./snaefellsnesNetworkRoute.js";
const hash=v=>crypto.createHash("sha256").update(JSON.stringify(v)).digest("hex").slice(0,32);
export function isGrindavikPair(from,to){const other=from==="grindavik"?to:to==="grindavik"?from:null;return other==="keflavikurflugvollur-kef"||isKefPair("keflavikurflugvollur-kef",other);}
export function isValidGrindavikOption(option){return typeof option==="string"&&/^grindavik:[a-z0-9-]+(?::[a-z0-9-]+)*$/.test(option);}
function contextRegion(approach,from,other,region){
 const base=kopavogurContextRegion(approach,from,other,{ownPoint:false}),ids=new Set(region.lines.map(l=>l.sourceId)),points=region.points.filter(p=>p.id==="grindavik-town-route"||p.id===(other==="keflavikurflugvollur-kef"?"kef-airport-route":other+"-town-route"));
 return {...base,lines:[...base.lines.filter(l=>!ids.has(l.sourceId)),...region.lines],points:[...base.points,...points],nameEnOverrides:{...base.nameEnOverrides,...Object.fromEntries(points.map(p=>[p.id,p.labelEn]))},regionVersion:hash({base:base.regionVersion,grindavik:region.regionVersion,points})};
}
export function resolveGrindavikOptions(from,to){
 if(!isGrindavikPair(from,to))return {ok:false,reason:"unsupported_pair"};
 const region=loadGrindavikRegionDataset(),kop=loadKopavogurRegionDataset(),forward=from==="grindavik",other=forward?to:from,context=approach=>contextRegion(approach,from,other,region),ds=loadSnaefellsnesNetworkContext(context()),candidates=new Map();
 if(["kopavogur","hafnarfjordur","keflavik","keflavikurflugvollur-kef"].includes(other)){
  const name=(forward?"to:":"from:")+other,g=assembleSnaefellsnesLegs([composeKeflavikBoundedChain(region,name)]);if(!g)return {ok:false,reason:"approach_unavailable"};candidates.set(`grindavik:${other}:direct`,g);
 }else{
  const corridor=composeKeflavikBoundedChain(region,(forward?"to:":"from:")+"kopavogur"),city=kopavogurLocalLeg(kop,forward,kopavogurLocalPolicy());if(!city)return {ok:false,reason:"approach_unavailable"};
  const joined=assembleSnaefellsnesLegs(forward?[corridor,city]:[city,corridor]);if(!joined)return {ok:false,reason:"approach_unavailable"};
  const leg={tier:0,result:{...joined,slices:joined.allSlices,linesById:joined.combinedLinesById}},base=composeKopavogurRingCandidates("grindavik",from,to,{placeId:"grindavik",x:kop.ringJunction.x,y:kop.ringJunction.y},ds,context),variants=[{base,leg}];
  if(forward)variants.push({base:composeKopavogurRingCandidates("grindavik",from,to,northRampEndpoint("grindavik",kop.northGap),ds,context),leg:withNorthRampGap(leg,kop.northGap)});
  for(const v of variants)if(v.base.ok)for(const [id,g]of v.base.candidates){const rest={tier:null,result:{...g,slices:g.allSlices,linesById:g.combinedLinesById}},result=assembleSnaefellsnesLegs(forward?[v.leg,rest]:[rest,v.leg]),key=id.replace(/^(hveragerdi|kopavogur):/,"grindavik:");if(result&&(!candidates.has(key)||candidates.get(key).lengthM>result.lengthM))candidates.set(key,result);}
 }
 if(!candidates.size)return {ok:false,reason:"approach_unavailable"};
 const sorted=[...candidates].sort((a,b)=>a[1].lengthM-b[1].lengthM||a[0].localeCompare(b[0])),offered=[],seen=new Set();for(const [id,g]of sorted){if(g.lengthM>sorted[0][1].lengthM+100000)continue;const k=hash(g.coordinates.map(v=>[v.x,v.y]));if(!seen.has(k)){seen.add(k);offered.push(id);}}
 return {ok:true,ds,candidates,offered,default:offered[0],datasetVersion:ds.ring.datasetVersion,snaefellsnesRegionVersion:ds.version,grindavikVersion:hash({region:region.regionVersion,kop:kop.regionVersion,partnerPolicy:kopavogurPartnerPolicy(other)})};
}
export function resolveGrindavikGeometry(from,to,option,opts=resolveGrindavikOptions(from,to)){
 if(!opts.ok)return opts;if(!isValidGrindavikOption(option))return {ok:false,reason:"invalid_option"};if(!opts.offered.includes(option))return {ok:false,reason:"option_outside_distance_limit"};
 const g=finalizeRetainedNetworkGeometry(from,to,option,opts),other=from==="grindavik"?to:from,pointIds=g.pointIds.filter(id=>other!=="kirkjubaejarklaustur"||id!=="nupsstadur-route");return {...g,pointIds,pointChainageKm:Object.fromEntries(pointIds.map(id=>[id,g.pointChainageKm[id]])),grindavikVersion:opts.grindavikVersion,geometryId:hash({base:g.geometryId,grindavik:opts.grindavikVersion}),junctionVersion:`grindavik-43-literal-ramps:${option}:v1`};
}
export function grindavikForecastPoints(ids,from,to){return snaefellsnesForecastPoints(ids,contextRegion(undefined,from,from==="grindavik"?to:from,loadGrindavikRegionDataset()));}
export {contextRegion as grindavikContextRegion};
