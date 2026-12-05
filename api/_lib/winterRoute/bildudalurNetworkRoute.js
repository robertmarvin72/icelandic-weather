// #493: two retained Bíldudalur approaches using existing route composers.
import crypto from "node:crypto";
import { loadBolungarvikRegionDataset } from "./bolungarvikRegionDataset.js";
import { loadBildudalurRegionDataset } from "./bildudalurRegionDataset.js";
import { loadThingeyriRegionDataset } from "./thingeyriRegionDataset.js";
import { sudavikEndpoint } from "./sudavikNetworkRoute.js";
import { WESTFJORDS_PLACE_IDS, RING_PLACE_IDS, composeMixedRetainedEndpoint } from "./mixedRingWestfjordsRoute.js";
import { composeAkranesMixedRetainedEndpoint } from "./akranesNetworkRoute.js";
import { SNAEFELLSNES_PLACE_IDS, SNAEFELLSNES_NETWORK_IDS, loadSnaefellsnesNetworkContext, composeSnaefellsnesLocalLeg, assembleSnaefellsnesLegs, finalizeRetainedNetworkGeometry, composeSnaefellsnesRetainedEndpoint, snaefellsnesForecastPoints } from "./snaefellsnesNetworkRoute.js";

export function isBildudalurPair(from,to) {
 const other=from==="bildudalur"?to:to==="bildudalur"?from:null;
 return other==="thingeyri" || other==="bolungarvik" || other==="sudavik" || SNAEFELLSNES_NETWORK_IDS.has(other);
}
const BASE_OPTIONS=["direct","via-baulan","via-hrutafjordur","via-skogarstrond","vegamot-baulan","vegamot-hrutafjordur"];
const APPROACHES=["halfdan","airport63"];
export function isValidBildudalurOption(option){return APPROACHES.some(a=>BASE_OPTIONS.some(b=>option===`${a}:${b}`));}
export function bildudalurEndpoint(){return loadBildudalurRegionDataset().endpoint;}
const hash=value=>crypto.createHash("sha256").update(JSON.stringify(value)).digest("hex").slice(0,32);
function asLeg(g){return {tier:null,result:{...g,slices:g.allSlices,linesById:g.combinedLinesById}};}
function bildudalurContextRegion(approach){
 const local=loadBildudalurRegionDataset(),bol=loadBolungarvikRegionDataset(),thing=loadThingeyriRegionDataset();
 const lines=[...local.lines,...bol.lines,...thing.lines].filter(l=>l.sourceId!==(approach==="halfdan"?3111:approach==="airport63"?2088:null));
 return {...local,lines,points:[...local.points,...bol.points,...thing.points],nameEnOverrides:{...bol.nameEnOverrides,...thing.nameEnOverrides,...local.nameEnOverrides},regionVersion:hash({bildudalur:local.regionVersion,bolungarvik:bol.regionVersion,thingeyri:thing.regionVersion,approach})};
}
export function resolveBildudalurOptions(from,to){
 if(!isBildudalurPair(from,to))return {ok:false,reason:"unsupported_pair"};
 const region=bildudalurContextRegion(),endpoint=region.endpoint,forward=from==="bildudalur",other=forward?to:from,candidates=new Map();
 for(const approach of APPROACHES){
  const branch=bildudalurContextRegion(approach),ds=loadSnaefellsnesNetworkContext(branch);
  if(SNAEFELLSNES_PLACE_IDS.has(other)){
   const raw=composeSnaefellsnesRetainedEndpoint(from,to,endpoint,branch);
   for(const [id,g] of raw.candidates) candidates.set(`${approach}:${id}`,g);
  }else if(WESTFJORDS_PLACE_IDS.has(other)||["sudavik","bolungarvik","thingeyri"].includes(other)){
   const target=other==="thingeyri"?loadThingeyriRegionDataset().endpoint:other==="bolungarvik"?loadBolungarvikRegionDataset().endpoint:other==="sudavik"?sudavikEndpoint():ds.wf.endpoints[other];
   const leg=composeSnaefellsnesLocalLeg(ds,forward?endpoint:target,forward?target:endpoint);
   if(leg){const g=assembleSnaefellsnesLegs([leg]);if(g)candidates.set(`${approach}:direct`,g);}
  }else for(const option of ["via-baulan","via-hrutafjordur"]){
   let raw,g;
   if(other==="akranes"){raw=composeAkranesMixedRetainedEndpoint(endpoint,!forward,option,branch);if(raw.ok)g=assembleSnaefellsnesLegs(raw.legs);}
   else if(RING_PLACE_IDS.has(other)){raw=composeMixedRetainedEndpoint(other,endpoint,!forward,option,branch);if(raw.ok)g=assembleSnaefellsnesLegs([asLeg(raw)]);}
   if(g)candidates.set(`${approach}:${option}`,g);
  }
 }
 const sorted=[...candidates].sort((a,b)=>a[1].lengthM-b[1].lengthM||a[0].localeCompare(b[0]));
 const fingerprints=new Set(),offered=[];
 for(const [id,g]of sorted){
  if(g.lengthM>sorted[0][1].lengthM+100000)continue;
  const fingerprint=hash(g.coordinates.map(v=>[v.x,v.y]));if(fingerprints.has(fingerprint))continue;
  fingerprints.add(fingerprint);offered.push(id);
 }
 const ds=loadSnaefellsnesNetworkContext(region);
 return {ok:true,ds,candidates,offered,default:offered[0]??null,datasetVersion:ds.ring.datasetVersion,snaefellsnesRegionVersion:ds.version,bildudalurVersion:hash({endpoint,version:ds.version})};
}
export function resolveBildudalurGeometry(from,to,option){
 const opts=resolveBildudalurOptions(from,to);if(!opts.ok)return opts;
 if(!isValidBildudalurOption(option))return {ok:false,reason:"invalid_option"};
 if(!opts.offered.includes(option))return {ok:false,reason:"option_outside_distance_limit"};
 const g=finalizeRetainedNetworkGeometry(from,to,option,opts);
 return {...g,bildudalurVersion:opts.bildudalurVersion,geometryId:hash({base:g.geometryId,endpoint:opts.bildudalurVersion}),junctionVersion:`bildudalur:${option}:v1`};
}
export function bildudalurForecastPoints(ids){return snaefellsnesForecastPoints(ids,bildudalurContextRegion());}
