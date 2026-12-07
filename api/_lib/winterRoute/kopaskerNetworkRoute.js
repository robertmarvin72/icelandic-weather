// #493: both870 departures, three real ring junctions, one global minimum.
import crypto from "node:crypto";
import {loadKopaskerRegionDataset} from "./kopaskerRegionDataset.js";
import {isReykjahlidPair,loadReykjahlidNetworkRegion} from "./reykjahlidNetworkRoute.js";
import {reykjahlidEndpoint} from "./reykjahlidEndpoint.js";
import {isValidAkureyriOption,composeAkureyriRetainedRingEndpoint} from "./akureyriNetworkRoute.js";
import {isValidHusavikOption,composeHusavikRetainedEndpoint} from "./husavikNetworkRoute.js";
import {loadHusavikRegionDataset} from "./husavikRegionDataset.js";
import {composeGeometryPath} from "./geometryComposition.js";
import {loadSnaefellsnesNetworkContext,assembleSnaefellsnesLegs,finalizeRetainedNetworkGeometry,snaefellsnesForecastPoints} from "./snaefellsnesNetworkRoute.js";
const hash=value=>crypto.createHash("sha256").update(JSON.stringify(value)).digest("hex").slice(0,32);
export function isKopaskerPair(from,to) {
 const other=from==="kopasker"?to:to==="kopasker"?from:null;
 return other==="reykjahlid-myvatn"||isReykjahlidPair("reykjahlid-myvatn",other);
}
export function isValidKopaskerOption(option) {
 if(typeof option!=="string")return false;
 const [prefix,departure,approach,...suffix]=option.split(":");
 if(prefix!=="kopasker"||!["south870","north870"].includes(departure))return false;
 if(approach==="local")return suffix.length===0;
 if(!["kaldakinn","holasandur","coast85"].includes(approach))return false;
 const rest=suffix.join(":");return rest.startsWith("husavik:")?isValidHusavikOption(rest):isValidAkureyriOption("akureyri:"+rest);
}
export function loadKopaskerNetworkRegion(approach) {
 const base=loadReykjahlidNetworkRegion(approach),local=loadKopaskerRegionDataset();
 return {...base,lines:[...base.lines,...local.newLines],points:[...base.points,...local.points],nameEnOverrides:{...base.nameEnOverrides,...local.nameEnOverrides},regionVersion:hash({base:base.regionVersion,local:local.regionVersion})};
}
function localLeg(region,lines,from,to) {
 const path=composeGeometryPath({crs:region.crs,tier:0,lines,from,to});
 return path.status==="geometry_only"?{tier:0,result:{...path,linesById:new Map(lines.map(l=>[l.sourceId,l]))}}:null;
}
export function resolveKopaskerOptions(from,to) {
 if(!isKopaskerPair(from,to))return {ok:false,reason:"unsupported_pair"};
 return composeKopaskerRetainedEndpoint(from,to,loadKopaskerRegionDataset(),loadSnaefellsnesNetworkContext(loadKopaskerNetworkRegion()),loadKopaskerNetworkRegion);
}
// Bounded reuse for the neighbouring Raufarhöfn endpoint; old caller/context unchanged.
export function composeKopaskerRetainedEndpoint(from,to,region,ds,contextForApproach) {
 const prefix=region.endpoint.placeId,forward=from===prefix,other=forward?to:from,candidates=new Map();
 for(const [departure,d]of Object.entries(region.departures)){
  const lines=region.lines.filter(l=>l.sourceId!==d.blockedSourceId);
  if(other==="husavik"||other==="kopasker"){
   const target=(other==="kopasker"?loadKopaskerRegionDataset():loadHusavikRegionDataset()).endpoint,leg=localLeg(region,lines,forward?region.endpoint:target,forward?target:region.endpoint);
   const g=leg&&assembleSnaefellsnesLegs([leg]);if(g)candidates.set(`${prefix}:${departure}:local`,g);
  }
  // All valid ring detours exceed the direct Kópasker minimum +100km.
  // Measured in raufarhofn-network/evidence/local-kopasker-ring-audit.json.
  if(other==="kopasker")continue;
  for(const [approach,a]of Object.entries(region.approaches)){
   const local=region.lines.find(l=>l.sourceId===a.sourceId).vertices[a.vertexIndex],ring=ds.ring.lines.find(l=>l.sourceId===a.ringSourceId).vertices[a.ringVertexIndex],also=ds.ring.lines.find(l=>l.sourceId===a.alsoRingSourceId).vertices[a.alsoRingVertexIndex];
   if(ring.x!==also.x||ring.y!==also.y||Math.hypot(ring.x-local.x,ring.y-local.y)>.005)throw new Error("kopasker_junction_gap");
   const leg=localLeg(region,lines,forward?region.endpoint:local,forward?local:region.endpoint);if(!leg)return {ok:false,reason:"approach_unavailable"};
   const endpoint={placeId:prefix,x:ring.x,y:ring.y};
   const base=other==="husavik"?composeHusavikRetainedEndpoint(from,to,ds,contextForApproach,endpoint):composeAkureyriRetainedRingEndpoint(from,to,endpoint,ds,contextForApproach,other==="reykjahlid-myvatn"?reykjahlidEndpoint(ds.ring):null);
   if(!base.ok)return base;
   for(const [id,g]of base.candidates){const remaining={tier:null,result:{...g,slices:g.allSlices,linesById:g.combinedLinesById}},joined=assembleSnaefellsnesLegs(forward?[leg,remaining]:[remaining,leg]);
    if(joined)candidates.set(`${prefix}:${departure}:${approach}:${other==="husavik"?id:id.slice(9)}`,joined);
   }
  }
 }
 const sorted=[...candidates].sort((a,b)=>a[1].lengthM-b[1].lengthM||a[0].localeCompare(b[0])),offered=[],seen=new Set();
 for(const [id,g]of sorted){if(g.lengthM>sorted[0][1].lengthM+100000)continue;const fingerprint=hash(g.coordinates.map(v=>[v.x,v.y]));if(!seen.has(fingerprint)){seen.add(fingerprint);offered.push(id);}}
 return {ok:true,ds,candidates,offered,default:offered[0]??null,datasetVersion:ds.ring.datasetVersion,snaefellsnesRegionVersion:ds.version,kopaskerVersion:hash({version:ds.version,endpoint:region.endpoint})};
}
export function resolveKopaskerGeometry(from,to,option,opts=resolveKopaskerOptions(from,to)) {
 if(!opts.ok)return opts;
 if(!isValidKopaskerOption(option))return {ok:false,reason:"invalid_option"};
 if(!opts.offered.includes(option))return {ok:false,reason:"option_outside_distance_limit"};
 const g=finalizeRetainedNetworkGeometry(from,to,option,opts);
 return {...g,kopaskerVersion:opts.kopaskerVersion,geometryId:hash({base:g.geometryId,endpoint:opts.kopaskerVersion}),junctionVersion:`kopasker-3706end:${option}:v1`};
}
export function kopaskerForecastPoints(ids){return snaefellsnesForecastPoints(ids,loadKopaskerNetworkRegion());}
