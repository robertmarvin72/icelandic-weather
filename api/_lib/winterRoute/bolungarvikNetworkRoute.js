// #493: Bolungarvik approach extension using existing route composers.
import crypto from "node:crypto";
import { loadBolungarvikRegionDataset } from "./bolungarvikRegionDataset.js";
import { sudavikEndpoint } from "./sudavikNetworkRoute.js";
import { WESTFJORDS_PLACE_IDS, RING_PLACE_IDS, composeMixedRetainedEndpoint } from "./mixedRingWestfjordsRoute.js";
import { composeAkranesMixedRetainedEndpoint } from "./akranesNetworkRoute.js";
import { SNAEFELLSNES_PLACE_IDS, SNAEFELLSNES_NETWORK_IDS, SNAEFELLSNES_OPTIONS, loadSnaefellsnesNetworkContext, composeSnaefellsnesLocalLeg, assembleSnaefellsnesLegs, finalizeRetainedNetworkGeometry, composeSnaefellsnesRetainedEndpoint, snaefellsnesForecastPoints } from "./snaefellsnesNetworkRoute.js";

export function isBolungarvikPair(from,to) {
  const other=from==="bolungarvik"?to:to==="bolungarvik"?from:null;
  return other === "sudavik" || SNAEFELLSNES_NETWORK_IDS.has(other);
}
export function isValidBolungarvikOption(option) {
  return ["direct","via-baulan","via-hrutafjordur",...SNAEFELLSNES_OPTIONS].includes(option);
}
export function bolungarvikEndpoint() { return loadBolungarvikRegionDataset().endpoint; }
const hash=value=>crypto.createHash("sha256").update(JSON.stringify(value)).digest("hex").slice(0,32);
function asLeg(g){return {tier:null,result:{...g,slices:g.allSlices,linesById:g.combinedLinesById}};}
export function resolveBolungarvikOptions(from,to) {
  if(!isBolungarvikPair(from,to))return {ok:false,reason:"unsupported_pair"};
  const region=loadBolungarvikRegionDataset(),endpoint=region.endpoint,forward=from==="bolungarvik",other=forward?to:from;
  let opts;
  if(SNAEFELLSNES_PLACE_IDS.has(other)) opts=composeSnaefellsnesRetainedEndpoint(from,to,endpoint,region);
  else {
    const ds=loadSnaefellsnesNetworkContext(region),candidates=new Map();
    if(WESTFJORDS_PLACE_IDS.has(other) || other === "sudavik") {
      const target=other === "sudavik" ? sudavikEndpoint() : ds.wf.endpoints[other];
      const leg=composeSnaefellsnesLocalLeg(ds,forward?endpoint:target,forward?target:endpoint);
      if(leg){const g=assembleSnaefellsnesLegs([leg]);if(g)candidates.set("direct",g);}
    } else for(const option of ["via-baulan","via-hrutafjordur"]) {
      let raw;
      if(other==="akranes") {
        raw=composeAkranesMixedRetainedEndpoint(endpoint,!forward,option,region);
        if(raw.ok){const g=assembleSnaefellsnesLegs(raw.legs);if(g)candidates.set(option,g);}
      } else if(RING_PLACE_IDS.has(other)) {
        raw=composeMixedRetainedEndpoint(other,endpoint,!forward,option,region);
        if(raw.ok){const g=assembleSnaefellsnesLegs([asLeg(raw)]);if(g)candidates.set(option,g);}
      }
    }
    const sorted=[...candidates].sort((a,b)=>a[1].lengthM-b[1].lengthM||a[0].localeCompare(b[0]));
    const offered=sorted.filter(([,g])=>g.lengthM<=sorted[0][1].lengthM+100000).map(([id])=>id);
    opts={ds,candidates,offered,default:offered[0]??null,snaefellsnesRegionVersion:ds.version};
  }
  return {ok:true,...opts,datasetVersion:opts.ds.ring.datasetVersion,bolungarvikVersion:hash({endpoint,version:opts.ds.version})};
}
export function resolveBolungarvikGeometry(from,to,option) {
  const opts=resolveBolungarvikOptions(from,to);if(!opts.ok)return opts;
  if(!isValidBolungarvikOption(option))return {ok:false,reason:"invalid_option"};
  if(!opts.offered.includes(option))return {ok:false,reason:"option_outside_distance_limit"};
  const g=finalizeRetainedNetworkGeometry(from,to,option,opts);
  return {...g,bolungarvikVersion:opts.bolungarvikVersion,geometryId:hash({base:g.geometryId,endpoint:opts.bolungarvikVersion}),junctionVersion:`bolungarvik:${option}:v1`};
}
export function bolungarvikForecastPoints(ids) { return snaefellsnesForecastPoints(ids,loadBolungarvikRegionDataset()); }
