// #493: Drangsnes endpoint using existing route composers.
import crypto from "node:crypto";
import { loadBolungarvikRegionDataset } from "./bolungarvikRegionDataset.js";
import { loadThingeyriRegionDataset } from "./thingeyriRegionDataset.js";
import { loadBildudalurRegionDataset } from "./bildudalurRegionDataset.js";
import { loadReykholarRegionDataset } from "./reykholarRegionDataset.js";
import { loadDrangsnesRegionDataset } from "./drangsnesRegionDataset.js";
import { sudavikEndpoint } from "./sudavikNetworkRoute.js";
import { WESTFJORDS_PLACE_IDS, RING_PLACE_IDS, composeMixedRetainedEndpoint } from "./mixedRingWestfjordsRoute.js";
import { composeAkranesMixedRetainedEndpoint } from "./akranesNetworkRoute.js";
import { SNAEFELLSNES_PLACE_IDS, SNAEFELLSNES_NETWORK_IDS, SNAEFELLSNES_OPTIONS, loadSnaefellsnesNetworkContext, composeSnaefellsnesLocalLeg, assembleSnaefellsnesLegs, finalizeRetainedNetworkGeometry, composeSnaefellsnesRetainedEndpoint, snaefellsnesForecastPoints } from "./snaefellsnesNetworkRoute.js";

export function isDrangsnesPair(from,to) {
  const other=from==="drangsnes"?to:to==="drangsnes"?from:null;
  return other === "reykholar" || other === "bildudalur" || other === "thingeyri" || other === "bolungarvik" || other === "sudavik" || SNAEFELLSNES_NETWORK_IDS.has(other);
}
export function isValidDrangsnesOption(option) {
  return ["halfdan:direct","airport63:direct","direct","via-baulan","via-hrutafjordur",...SNAEFELLSNES_OPTIONS].includes(option);
}
export function drangsnesEndpoint() { return loadDrangsnesRegionDataset().endpoint; }
const hash=value=>crypto.createHash("sha256").update(JSON.stringify(value)).digest("hex").slice(0,32);
function asLeg(g){return {tier:null,result:{...g,slices:g.allSlices,linesById:g.combinedLinesById}};}
export function resolveDrangsnesOptions(from,to) {
  if(!isDrangsnesPair(from,to))return {ok:false,reason:"unsupported_pair"};
  const region=drangsnesContextRegion(),endpoint=region.endpoint,forward=from==="drangsnes",other=forward?to:from;
  let opts;
  if(SNAEFELLSNES_PLACE_IDS.has(other)) opts=composeSnaefellsnesRetainedEndpoint(from,to,endpoint,region);
  else {
    const ds=loadSnaefellsnesNetworkContext(region),candidates=new Map();
    if(other === "bildudalur") {
      for(const approach of ["halfdan","airport63"]) {
        const branch=loadSnaefellsnesNetworkContext(drangsnesContextRegion(approach)),target=loadBildudalurRegionDataset().endpoint;
        const leg=composeSnaefellsnesLocalLeg(branch,forward?endpoint:target,forward?target:endpoint);
        if(leg){const g=assembleSnaefellsnesLegs([leg]);if(g)candidates.set(`${approach}:direct`,g);}
      }
    } else if(WESTFJORDS_PLACE_IDS.has(other) || other === "sudavik" || other === "bolungarvik" || other === "thingeyri" || other === "reykholar") {
      const target=other === "reykholar" ? loadReykholarRegionDataset().endpoint : other === "thingeyri" ? loadThingeyriRegionDataset().endpoint : other === "bolungarvik" ? loadBolungarvikRegionDataset().endpoint : other === "sudavik" ? sudavikEndpoint() : ds.wf.endpoints[other];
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
  return {ok:true,...opts,datasetVersion:opts.ds.ring.datasetVersion,drangsnesVersion:hash({endpoint,version:opts.ds.version})};
}
export function resolveDrangsnesGeometry(from,to,option) {
  const opts=resolveDrangsnesOptions(from,to);if(!opts.ok)return opts;
  if(!isValidDrangsnesOption(option))return {ok:false,reason:"invalid_option"};
  if(!opts.offered.includes(option))return {ok:false,reason:"option_outside_distance_limit"};
  const g=finalizeRetainedNetworkGeometry(from,to,option,opts);
  return {...g,drangsnesVersion:opts.drangsnesVersion,geometryId:hash({base:g.geometryId,endpoint:opts.drangsnesVersion}),junctionVersion:`drangsnes:${option}:v1`};
}
export function drangsnesForecastPoints(ids) { return snaefellsnesForecastPoints(ids,drangsnesContextRegion()); }

// Extra regions are reused only inside the new family; old resolvers stay unchanged.
function drangsnesContextRegion(approach) {
  const local=loadDrangsnesRegionDataset(),bol=loadBolungarvikRegionDataset(),thing=loadThingeyriRegionDataset(),bild=loadBildudalurRegionDataset(),reyk=loadReykholarRegionDataset();
  return {...local,lines:[...local.lines,...bol.lines,...thing.lines,...bild.lines,...reyk.lines].filter(l=>l.sourceId!==(approach==="halfdan"?3111:approach==="airport63"?2088:null)),
    points:[...local.points,...bol.points,...thing.points,...bild.points,...reyk.points],
    nameEnOverrides:{...bol.nameEnOverrides,...thing.nameEnOverrides,...bild.nameEnOverrides,...reyk.nameEnOverrides,...local.nameEnOverrides},
    regionVersion:hash({drangsnes:local.regionVersion,bolungarvik:bol.regionVersion,thingeyri:thing.regionVersion,bildudalur:bild.regionVersion,reykholar:reyk.regionVersion,approach})};
}
