// #493 — Súðavík uses an existing endpoint and existing route composers.
import crypto from "node:crypto";
import { loadWestfjordsCombinedRegionDataset } from "./westfjordsCombinedRegionDataset.js";
import { MIXED_FORECAST_POINTS, WESTFJORDS_PLACE_IDS, RING_PLACE_IDS, composeMixedRetainedEndpoint } from "./mixedRingWestfjordsRoute.js";
import { composeAkranesMixedRetainedEndpoint } from "./akranesNetworkRoute.js";
import { SNAEFELLSNES_PLACE_IDS, SNAEFELLSNES_NETWORK_IDS, SNAEFELLSNES_OPTIONS, loadSnaefellsnesNetworkContext, composeSnaefellsnesLocalLeg, assembleSnaefellsnesLegs, finalizeRetainedNetworkGeometry, composeSnaefellsnesRetainedEndpoint, snaefellsnesForecastPoints } from "./snaefellsnesNetworkRoute.js";

export function isSudavikPair(from,to) {
  const other=from==="sudavik"?to:to==="sudavik"?from:null;
  return SNAEFELLSNES_NETWORK_IDS.has(other);
}
export function isValidSudavikOption(option) {
  return ["direct","via-baulan","via-hrutafjordur",...SNAEFELLSNES_OPTIONS].includes(option);
}
export function sudavikEndpoint() {
  const ds=loadWestfjordsCombinedRegionDataset();
  const v=ds.lines.find(l=>l.sourceId===3535).vertices[0];
  const point=MIXED_FORECAST_POINTS.find(p=>p.nativeX===v.x&&p.nativeY===v.y);
  if(!point || point.id!=="sudavikurhlid-route") throw new Error("sudavik_endpoint_registry_mismatch");
  return {placeId:"sudavik",x:v.x,y:v.y};
}
const hash=value=>crypto.createHash("sha256").update(JSON.stringify(value)).digest("hex").slice(0,32);
function asLeg(g){return {tier:null,result:{...g,slices:g.allSlices,linesById:g.combinedLinesById}};}
export function resolveSudavikOptions(from,to) {
  if(!isSudavikPair(from,to))return {ok:false,reason:"unsupported_pair"};
  const endpoint=sudavikEndpoint(),forward=from==="sudavik",other=forward?to:from;
  let opts;
  if(SNAEFELLSNES_PLACE_IDS.has(other)) opts=composeSnaefellsnesRetainedEndpoint(from,to,endpoint);
  else {
    const ds=loadSnaefellsnesNetworkContext(),candidates=new Map();
    if(WESTFJORDS_PLACE_IDS.has(other)) {
      const target=ds.wf.endpoints[other];
      const leg=composeSnaefellsnesLocalLeg(ds,forward?endpoint:target,forward?target:endpoint);
      if(leg){const g=assembleSnaefellsnesLegs([leg]);if(g)candidates.set("direct",g);}
    } else for(const option of ["via-baulan","via-hrutafjordur"]) {
      let raw;
      if(other==="akranes") {
        raw=composeAkranesMixedRetainedEndpoint(endpoint,!forward,option);
        if(raw.ok){const g=assembleSnaefellsnesLegs(raw.legs);if(g)candidates.set(option,g);}
      } else if(RING_PLACE_IDS.has(other)) {
        raw=composeMixedRetainedEndpoint(other,endpoint,!forward,option);
        if(raw.ok){const g=assembleSnaefellsnesLegs([asLeg(raw)]);if(g)candidates.set(option,g);}
      }
    }
    const sorted=[...candidates].sort((a,b)=>a[1].lengthM-b[1].lengthM||a[0].localeCompare(b[0]));
    const offered=sorted.filter(([,g])=>g.lengthM<=sorted[0][1].lengthM+100000).map(([id])=>id);
    opts={ds,candidates,offered,default:offered[0]??null,snaefellsnesRegionVersion:ds.version};
  }
  return {ok:true,...opts,datasetVersion:opts.ds.ring.datasetVersion,sudavikVersion:hash({endpoint,version:opts.ds.version})};
}
export function resolveSudavikGeometry(from,to,option) {
  const opts=resolveSudavikOptions(from,to);if(!opts.ok)return opts;
  if(!isValidSudavikOption(option))return {ok:false,reason:"invalid_option"};
  if(!opts.offered.includes(option))return {ok:false,reason:"option_outside_distance_limit"};
  const g=finalizeRetainedNetworkGeometry(from,to,option,opts);
  return {...g,sudavikVersion:opts.sudavikVersion,geometryId:hash({base:g.geometryId,endpoint:opts.sudavikVersion}),junctionVersion:`sudavik:${option}:v1`};
}
export const sudavikForecastPoints=snaefellsnesForecastPoints;
