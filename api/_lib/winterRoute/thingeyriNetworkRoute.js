// #493: Thingeyri approach extension using existing route composers.
import crypto from "node:crypto";
import { loadBolungarvikRegionDataset } from "./bolungarvikRegionDataset.js";
import { loadThingeyriRegionDataset } from "./thingeyriRegionDataset.js";
import { sudavikEndpoint } from "./sudavikNetworkRoute.js";
import { WESTFJORDS_PLACE_IDS, RING_PLACE_IDS, composeMixedRetainedEndpoint } from "./mixedRingWestfjordsRoute.js";
import { composeAkranesMixedRetainedEndpoint } from "./akranesNetworkRoute.js";
import { SNAEFELLSNES_PLACE_IDS, SNAEFELLSNES_NETWORK_IDS, SNAEFELLSNES_OPTIONS, loadSnaefellsnesNetworkContext, composeSnaefellsnesLocalLeg, assembleSnaefellsnesLegs, finalizeRetainedNetworkGeometry, composeSnaefellsnesRetainedEndpoint, snaefellsnesForecastPoints } from "./snaefellsnesNetworkRoute.js";

export function isThingeyriPair(from,to) {
  const other=from==="thingeyri"?to:to==="thingeyri"?from:null;
  return other === "bolungarvik" || other === "sudavik" || SNAEFELLSNES_NETWORK_IDS.has(other);
}
export function isValidThingeyriOption(option) {
  return ["direct","via-baulan","via-hrutafjordur",...SNAEFELLSNES_OPTIONS].includes(option);
}
export function thingeyriEndpoint() { return loadThingeyriRegionDataset().endpoint; }
const hash=value=>crypto.createHash("sha256").update(JSON.stringify(value)).digest("hex").slice(0,32);
function asLeg(g){return {tier:null,result:{...g,slices:g.allSlices,linesById:g.combinedLinesById}};}
export function resolveThingeyriOptions(from,to) {
  if(!isThingeyriPair(from,to))return {ok:false,reason:"unsupported_pair"};
  const region=thingeyriContextRegion(),endpoint=region.endpoint,forward=from==="thingeyri",other=forward?to:from;
  let opts;
  if(SNAEFELLSNES_PLACE_IDS.has(other)) opts=composeSnaefellsnesRetainedEndpoint(from,to,endpoint,region);
  else {
    const ds=loadSnaefellsnesNetworkContext(region),candidates=new Map();
    if(WESTFJORDS_PLACE_IDS.has(other) || other === "sudavik" || other === "bolungarvik") {
      const target=other === "bolungarvik" ? loadBolungarvikRegionDataset().endpoint : other === "sudavik" ? sudavikEndpoint() : ds.wf.endpoints[other];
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
  return {ok:true,...opts,datasetVersion:opts.ds.ring.datasetVersion,thingeyriVersion:hash({endpoint,version:opts.ds.version})};
}
export function resolveThingeyriGeometry(from,to,option) {
  const opts=resolveThingeyriOptions(from,to);if(!opts.ok)return opts;
  if(!isValidThingeyriOption(option))return {ok:false,reason:"invalid_option"};
  if(!opts.offered.includes(option))return {ok:false,reason:"option_outside_distance_limit"};
  const g=finalizeRetainedNetworkGeometry(from,to,option,opts);
  return {...g,thingeyriVersion:opts.thingeyriVersion,geometryId:hash({base:g.geometryId,endpoint:opts.thingeyriVersion}),junctionVersion:`thingeyri:${option}:v1`};
}
export function thingeyriForecastPoints(ids) { return snaefellsnesForecastPoints(ids,thingeyriContextRegion()); }

// Only this new family combines the two independently-versioned additions.
// Bolungarvík data is reused from its loader, never copied into the new JSON.
function thingeyriContextRegion() {
  const local=loadThingeyriRegionDataset(),bol=loadBolungarvikRegionDataset();
  return {...local,lines:[...local.lines,...bol.lines],points:[...local.points,...bol.points],
    nameEnOverrides:{...bol.nameEnOverrides,...local.nameEnOverrides},
    regionVersion:hash({thingeyri:local.regionVersion,bolungarvik:bol.regionVersion})};
}
