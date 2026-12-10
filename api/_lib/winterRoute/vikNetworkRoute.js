// #493 Vík: general Frá/Til place at the selected Hringvegur node 3849 START (junction 3849/23041). Ring part is the existing R1 composition; the five Kópavogur-chain places (Kópavogur, Hafnarfjörður, Keflavík, KEF, Grindavík) reuse their retained local chains to R1 9924END and join the ring part to Vík.
// The legacy fixed route raudavatn-vik (segments.js/routes.js) is a separate, unchanged entrypoint that ends ~610 m further east; it never takes part in these pairs.
import crypto from "node:crypto";
import {vikEndpoint,vikForecastPoint} from "./vikEndpoint.js";
import {isGrindavikPair,grindavikContextRegion} from "./grindavikNetworkRoute.js";
import {loadGrindavikRegionDataset} from "./grindavikEndpoint.js";
import {loadKeflavikRegionDataset} from "./keflavikEndpoint.js";
import {loadKefRegionDataset} from "./kefEndpoint.js";
import {loadHafnarfjordurRegionDataset} from "./hafnarfjordurEndpoint.js";
import {loadKopavogurRegionDataset,kopavogurLocalPolicy} from "./kopavogurEndpoint.js";
import {composeGeometryPath} from "./geometryComposition.js";
import {composeSouthViaNCut,composeNorthViaNCut} from "./ringNCutOption.js";
import {kopavogurLocalLeg,composeKopavogurRingCandidates,kopavogurContextRegion,kopavogurPartnerPolicy,withNorthRampGap,northRampEndpoint} from "./kopavogurNetworkRoute.js";
import {hafnarfjordurLocalLeg,hafnarfjordurContextRegion} from "./hafnarfjordurNetworkRoute.js";
import {keflavikContextRegion,composeKeflavikBoundedChain} from "./keflavikNetworkRoute.js";
import {loadSnaefellsnesNetworkContext,assembleSnaefellsnesLegs,finalizeRetainedNetworkGeometry,snaefellsnesForecastPoints} from "./snaefellsnesNetworkRoute.js";
const hash=v=>crypto.createHash("sha256").update(JSON.stringify(v)).digest("hex").slice(0,32);
const KEF="keflavikurflugvollur-kef",KLAUSTUR_SUPERSEDED_POINT_IDS=["nupsstadur-route"],LOCAL=new Set(["kopavogur","hafnarfjordur","keflavik",KEF,"grindavik"]);
export function isVikPair(from,to){const other=from==="vik"?to:to==="vik"?from:null;return other==="grindavik"||isGrindavikPair("grindavik",other);}
export function isValidVikOption(option){return typeof option==="string"&&/^vik:[a-z0-9-]+(?::[a-z0-9-]+)*$/.test(option);}
// Point pool: the partner's own town point joins only for its own pair with Vík (Ring Road neighbours must not leak into other routes); Vík's point joins every Vík pair.
function contextRegion(approach,from,other){
 let base;
 if(other==="kopavogur")base=kopavogurContextRegion(approach,from,"vik",{ownPoint:true});
 else if(other==="hafnarfjordur")base=hafnarfjordurContextRegion(approach,from,"vik");
 else if(other==="keflavik")base=keflavikContextRegion(approach,from,"vik",loadKeflavikRegionDataset());
 else if(other==="grindavik")base=grindavikContextRegion(approach,from,"vik",loadGrindavikRegionDataset());
 else if(other===KEF){const kb=keflavikContextRegion(approach,from,"vik",loadKeflavikRegionDataset()),kef=loadKefRegionDataset(),ids=new Set(kef.lines.map(l=>l.sourceId));base={...kb,lines:[...kb.lines.filter(l=>!ids.has(l.sourceId)),...kef.lines],points:[...kb.points,...kef.points],nameEnOverrides:{...kb.nameEnOverrides,"kef-airport-route":"Keflavík Airport (KEF)"},regionVersion:hash({base:kb.regionVersion,kef:kef.regionVersion})};}
 else base=kopavogurContextRegion(approach,from,other,{ownPoint:false});
 const point=vikForecastPoint();
 return {...base,points:[...base.points,point],nameEnOverrides:{...base.nameEnOverrides,"vik-town-route":"Vík"},regionVersion:hash({base:base.regionVersion,vik:point})};
}
// Retained local chain place <-> R1 node 9924END, in travel order. forwardLocal: the local place is the origin.
function localLeg(other,forwardLocal,kop){
 const city=()=>kopavogurLocalLeg(kop,forwardLocal,kopavogurLocalPolicy()),join=parts=>{if(parts.some(p=>!p))return null;const j=assembleSnaefellsnesLegs(parts);return j?{tier:0,result:{...j,slices:j.allSlices,linesById:j.combinedLinesById}}:null;};
 if(other==="kopavogur")return city();
 if(other==="hafnarfjordur")return hafnarfjordurLocalLeg(loadHafnarfjordurRegionDataset(),kop,forwardLocal,true);
 if(other==="keflavik"){const c=composeKeflavikBoundedChain(loadKeflavikRegionDataset(),forwardLocal?"kopOutward":"kopInward");return join(forwardLocal?[c,city()]:[city(),c]);}
 if(other==="grindavik"){const c=composeKeflavikBoundedChain(loadGrindavikRegionDataset(),(forwardLocal?"to:":"from:")+"kopavogur");return join(forwardLocal?[c,city()]:[city(),c]);}
 const r=loadKefRegionDataset(),raw=composeGeometryPath({crs:"EPSG:3057",tier:0,lines:r.lines,from:forwardLocal?r.endpoint:r.townEndpoint,to:forwardLocal?r.townEndpoint:r.endpoint,mode:"directed",policy:r.policy});
 if(raw.status!=="geometry_only")return null;
 const k={tier:0,result:{...raw,linesById:new Map(r.lines.map(l=>[l.sourceId,l]))}},c=composeKeflavikBoundedChain(loadKeflavikRegionDataset(),forwardLocal?"kopOutward":"kopInward");
 return join(forwardLocal?[k,c,city()]:[city(),c,k]);
}
// Pure R1 part between a ring endpoint of the local chain (9924END or the Ártún ring 9923 START) and Vík.
function ringOnly(other,forwardLocal,from,vik,ds){
 const candidates=new Map();
 for(const [policy,fn]of [["uncut",composeSouthViaNCut],["n-cut",composeNorthViaNCut]]){const raw=fn(forwardLocal?from:vik,forwardLocal?vik:from,ds.ring);if(raw.status!=="geometry_only")continue;const g=assembleSnaefellsnesLegs([{tier:2,result:raw}]);if(g)candidates.set(`vik:${other}:${policy}`,g);}
 return candidates;
}
export function resolveVikOptions(from,to){
 if(!isVikPair(from,to))return {ok:false,reason:"unsupported_pair"};
 const forwardVik=from==="vik",other=forwardVik?to:from,context=approach=>contextRegion(approach,from,other),ds=loadSnaefellsnesNetworkContext(context()),endpoint=vikEndpoint(ds.ring),candidates=new Map(),kop=loadKopavogurRegionDataset();
 if(LOCAL.has(other)){
  const forwardLocal=!forwardVik,leg=localLeg(other,forwardLocal,kop);if(!leg)return {ok:false,reason:"approach_unavailable"};
  const junction={placeId:other,x:kop.ringJunction.x,y:kop.ringJunction.y},variants=[{ring:ringOnly(other,forwardLocal,junction,endpoint,ds),leg}];
  if(forwardLocal)variants.push({ring:ringOnly(other,forwardLocal,northRampEndpoint(other,kop.northGap),endpoint,ds),leg:withNorthRampGap(leg,kop.northGap)});
  for(const v of variants)for(const [id,g]of v.ring){const rest={tier:null,result:{...g,slices:g.allSlices,linesById:g.combinedLinesById}},joined=assembleSnaefellsnesLegs(forwardLocal?[v.leg,rest]:[rest,v.leg]);if(joined&&(!candidates.has(id)||candidates.get(id).lengthM>joined.lengthM))candidates.set(id,joined);}
 }else{
  const base=composeKopavogurRingCandidates("vik",from,to,endpoint,ds,context);if(!base.ok)return base;
  for(const [id,g]of base.candidates)candidates.set(id.replace(/^(hveragerdi|kopavogur|vik):/,"vik:"),g);
 }
 if(!candidates.size)return {ok:false,reason:"approach_unavailable"};
 const sorted=[...candidates].sort((a,b)=>a[1].lengthM-b[1].lengthM||a[0].localeCompare(b[0])),offered=[],seen=new Set();
 for(const [id,g]of sorted){if(g.lengthM>sorted[0][1].lengthM+100000)continue;const k=hash(g.coordinates.map(v=>[v.x,v.y]));if(!seen.has(k)){seen.add(k);offered.push(id);}}
 return {ok:true,ds,candidates,offered,default:offered[0]??null,datasetVersion:ds.ring.datasetVersion,snaefellsnesRegionVersion:ds.version,vikVersion:hash({version:ds.version,endpoint,local:LOCAL.has(other)?{kop:kop.regionVersion,gap:kop.gap,northGap:kop.northGap}:null,partnerPolicy:kopavogurPartnerPolicy(other),superseded:KLAUSTUR_SUPERSEDED_POINT_IDS})};
}
export function resolveVikGeometry(from,to,option,opts=resolveVikOptions(from,to)){
 if(!opts.ok)return opts;if(!isValidVikOption(option))return {ok:false,reason:"invalid_option"};if(!opts.offered.includes(option))return {ok:false,reason:"option_outside_distance_limit"};
 const g=finalizeRetainedNetworkGeometry(from,to,option,opts),other=from==="vik"?to:from,pointIds=g.pointIds.filter(id=>other!=="kirkjubaejarklaustur"||!KLAUSTUR_SUPERSEDED_POINT_IDS.includes(id)),pointChainageKm=Object.fromEntries(pointIds.map(id=>[id,g.pointChainageKm[id]]));
 return {...g,pointIds,pointChainageKm,vikVersion:opts.vikVersion,geometryId:hash({base:g.geometryId,endpoint:opts.vikVersion}),junctionVersion:`vik-3849start-23041end:${option}:v1`};
}
export function vikForecastPoints(ids,from,to){const other=from==="vik"?to:from;return snaefellsnesForecastPoints(ids,contextRegion(undefined,from,other));}
export {contextRegion as vikContextRegion,vikForecastPoint};
