// #493: existing R1 roundabout node; no new road or direction policy.
import crypto from "node:crypto";
import {mosfellsbaerEndpoint,mosfellsbaerForecastPoint} from "./mosfellsbaerEndpoint.js";
import {isLaugarvatnPair,loadLaugarvatnRegionDataset,laugarvatnLocalPolicy,composeRingPlusLaugarvatnCandidates} from "./laugarvatnNetworkRoute.js";
import {loadFludirRegionDataset,fludirLocalPolicy,composeRingPlusFludirCandidates} from "./fludirNetworkRoute.js";
import {loadThorlakshofnRegionDataset,thorlakshofnLocalPolicy,composeRingPlusThorlakshofnCandidates} from "./thorlakshofnNetworkRoute.js";
import {composeHveragerdiRingCandidates} from "./hveragerdiNetworkRoute.js";
import {hveragerdiForecastPoint} from "./hveragerdiEndpoint.js";
import {hvolsvollurForecastPoint} from "./hvolsvollurEndpoint.js";
import {skaftafellForecastPoint} from "./skaftafellEndpoint.js";
import {kirkjubaejarklausturForecastPoint} from "./kirkjubaejarklausturEndpoint.js";
import {hofnForecastPoint} from "./hofnEndpoint.js";
import {loadDjupivogurNetworkRegion} from "./djupivogurNetworkRoute.js";
import {loadSnaefellsnesNetworkContext,finalizeRetainedNetworkGeometry,snaefellsnesForecastPoints} from "./snaefellsnesNetworkRoute.js";
const hash=v=>crypto.createHash("sha256").update(JSON.stringify(v)).digest("hex").slice(0,32);
const KLAUSTUR_SUPERSEDED_POINT_IDS=["nupsstadur-route"];
const partners={laugarvatn:{load:loadLaugarvatnRegionDataset,policy:laugarvatnLocalPolicy,compose:composeRingPlusLaugarvatnCandidates},fludir:{load:loadFludirRegionDataset,policy:fludirLocalPolicy,compose:composeRingPlusFludirCandidates},thorlakshofn:{load:loadThorlakshofnRegionDataset,policy:thorlakshofnLocalPolicy,compose:composeRingPlusThorlakshofnCandidates}};
export function isMosfellsbaerPair(from,to){const other=from==="mosfellsbaer"?to:to==="mosfellsbaer"?from:null;return other==="laugarvatn"||isLaugarvatnPair("laugarvatn",other);}
export function isValidMosfellsbaerOption(option){return typeof option==="string"&&/^mosfellsbaer:[a-z0-9-]+(?::[a-z0-9-]+)*$/.test(option);}
function contextRegion(approach,from,other){
 const base=loadDjupivogurNetworkRegion(approach,from),partner=partners[other]?.load(),targets={hveragerdi:hveragerdiForecastPoint,hvolsvollur:hvolsvollurForecastPoint,skaftafell:skaftafellForecastPoint,kirkjubaejarklaustur:kirkjubaejarklausturForecastPoint,hofn:hofnForecastPoint},points=[mosfellsbaerForecastPoint(),...(partner?partner.points:targets[other]?[targets[other]()]:[])];
 return {...base,lines:[...base.lines,...(partner?.lines??[])],points:[...base.points,...points],nameEnOverrides:{...base.nameEnOverrides,...Object.fromEntries(points.map(p=>[p.id,p.labelEn]))},regionVersion:hash({base:base.regionVersion,points,partner:partner?.regionVersion})};
}
export function resolveMosfellsbaerOptions(from,to){
 if(!isMosfellsbaerPair(from,to))return {ok:false,reason:"unsupported_pair"};
 const other=from==="mosfellsbaer"?to:from,context=approach=>contextRegion(approach,from,other),ds=loadSnaefellsnesNetworkContext(context()),endpoint=mosfellsbaerEndpoint(ds.ring),base=partners[other]?partners[other].compose("mosfellsbaer",from,endpoint,ds):composeHveragerdiRingCandidates(from,to,endpoint,ds,context);if(!base.ok)return base;
 const candidates=new Map([...base.candidates].map(([id,g])=>[id.replace(/^hveragerdi:/,"mosfellsbaer:"),g])),sorted=[...candidates].sort((a,b)=>a[1].lengthM-b[1].lengthM||a[0].localeCompare(b[0])),offered=[],seen=new Set();
 for(const [id,g]of sorted){if(g.lengthM>sorted[0][1].lengthM+100000)continue;const k=hash(g.coordinates.map(v=>[v.x,v.y]));if(!seen.has(k)){seen.add(k);offered.push(id);}}
 return {ok:true,ds,candidates,offered,default:offered[0]??null,datasetVersion:ds.ring.datasetVersion,snaefellsnesRegionVersion:ds.version,mosfellsbaerVersion:hash({version:ds.version,endpoint,partnerPolicy:partners[other]?.policy(),superseded:KLAUSTUR_SUPERSEDED_POINT_IDS})};
}
export function resolveMosfellsbaerGeometry(from,to,option,opts=resolveMosfellsbaerOptions(from,to)){
 if(!opts.ok)return opts;if(!isValidMosfellsbaerOption(option))return {ok:false,reason:"invalid_option"};if(!opts.offered.includes(option))return {ok:false,reason:"option_outside_distance_limit"};
 const g=finalizeRetainedNetworkGeometry(from,to,option,opts),other=from==="mosfellsbaer"?to:from,pointIds=g.pointIds.filter(id=>other!=="kirkjubaejarklaustur"||!KLAUSTUR_SUPERSEDED_POINT_IDS.includes(id)),pointChainageKm=Object.fromEntries(pointIds.map(id=>[id,g.pointChainageKm[id]]));
 return {...g,pointIds,pointChainageKm,mosfellsbaerVersion:opts.mosfellsbaerVersion,geometryId:hash({base:g.geometryId,endpoint:opts.mosfellsbaerVersion}),junctionVersion:`mosfellsbaer-2469end-2489alias:${option}:v1`};
}
export function mosfellsbaerForecastPoints(ids,from,to){const other=from==="mosfellsbaer"?to:from;return snaefellsnesForecastPoints(ids,contextRegion(undefined,from,other));}
