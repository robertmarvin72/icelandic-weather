// #493: selected Akureyri C ring endpoint; isolated context and identity.
import crypto from "node:crypto";
import { akureyriEndpoint, akureyriForecastPoint } from "./akureyriEndpoint.js";
import { loadDalvikNetworkRegion } from "./dalvikNetworkRoute.js";
import { dalvikEndpoint } from "./dalvikEndpoint.js";
import { loadSiglufjordurRegionDataset } from "./siglufjordurRegionDataset.js";
import { loadOlafsfjordurRegionDataset } from "./olafsfjordurRegionDataset.js";
import { composeSiglufjordurRetainedEndpoint } from "./siglufjordurNetworkRoute.js";
import { composeRetainedRingCandidates } from "./hvammstangiNetworkRoute.js";
import { varmahlidEndpoint } from "./varmahlidEndpoint.js";
import { loadSaudarkrokurRegionDataset } from "./saudarkrokurRegionDataset.js";
import { composeGeometryPath } from "./geometryComposition.js";
import { composeSouthViaNCut, composeNorthViaNCut } from "./ringNCutOption.js";
import { isValidBlonduosOption } from "./blonduosNetworkRoute.js";
import { SNAEFELLSNES_NETWORK_IDS, loadSnaefellsnesNetworkContext, assembleSnaefellsnesLegs, finalizeRetainedNetworkGeometry, snaefellsnesForecastPoints } from "./snaefellsnesNetworkRoute.js";
const hash = value => crypto.createHash("sha256").update(JSON.stringify(value)).digest("hex").slice(0,32);
const NORTH_IDS = ["dalvik", "olafsfjordur", "siglufjordur"];
export function isAkureyriPair(from, to) {
  const other = from === "akureyri" ? to : to === "akureyri" ? from : null;
  return [...NORTH_IDS,"varmahlid","saudarkrokur","skagastrond","blonduos","hvammstangi","sudavik","bolungarvik","thingeyri","bildudalur","reykholar","drangsnes"].includes(other) || SNAEFELLSNES_NETWORK_IDS.has(other);
}
export function isValidAkureyriOption(option) {
  if (typeof option !== "string" || !option.startsWith("akureyri:")) return false;
  const suffix = option.slice(9), parts = suffix.split(":");
  return NORTH_IDS.includes(parts[0]) ? ["west76","east82"].includes(parts[1]) && parts.length === 3 && ["direct","via-holtavorduheidi"].includes(parts[2]) : isValidBlonduosOption(suffix);
}
function contextRegion(approach) {
  const base = loadDalvikNetworkRegion(approach), point = akureyriForecastPoint();
  return { ...base, points: [...base.points,point], regionVersion: hash({base:base.regionVersion,point}) };
}
function select(candidates) {
  const sorted = [...candidates].sort((a,b)=>a[1].lengthM-b[1].lengthM || a[0].localeCompare(b[0]));
  const seen = new Set(), offered = [];
  for (const [id,g] of sorted) {
    if (g.lengthM > sorted[0][1].lengthM + 100000) continue;
    const fingerprint=hash(g.coordinates.map(v=>[v.x,v.y]));
    if (!seen.has(fingerprint)) {seen.add(fingerprint);offered.push(id);}
  }
  return offered;
}
export function resolveAkureyriOptions(from,to) {
  if (!isAkureyriPair(from,to)) return {ok:false,reason:"unsupported_pair"};
  const ds=loadSnaefellsnesNetworkContext(contextRegion());
  return composeAkureyriRetainedRingEndpoint(from,to,akureyriEndpoint(ds.ring),ds,contextRegion);
}
// Bounded raw-ring reuse for the retained Húsavík approach junctions.
export function composeAkureyriRetainedRingEndpoint(from,to,endpoint,ds,contextForApproach,retainedRingTarget=null,bothRingDirections=false) {
  const forward=from===endpoint.placeId,other=forward?to:from;
  let candidates;
  if (NORTH_IDS.includes(other)) {
    const local=other==="siglufjordur"?loadSiglufjordurRegionDataset():loadOlafsfjordurRegionDataset();
    const region=other==="dalvik"?{...local,endpoint:dalvikEndpoint(local)}:local;
    const base=composeSiglufjordurRetainedEndpoint(from,to,region,ds,contextForApproach,endpoint);
    if(!base.ok)return base;
    candidates=new Map([...base.candidates].map(([id,g])=>[`akureyri:${other}:${id}`,g]));
  } else if (retainedRingTarget || ["akureyri","varmahlid","saudarkrokur"].includes(other)) {
    candidates=new Map();
    for(const [id,fn] of [["direct",composeSouthViaNCut],["via-holtavorduheidi",composeNorthViaNCut]]) {
      const target=retainedRingTarget ?? (other==="akureyri"?akureyriEndpoint(ds.ring):varmahlidEndpoint(ds.ring)),raw=fn(forward?endpoint:target,forward?target:endpoint,ds.ring);
      if(raw.status!=="geometry_only")continue;
      const ringLeg={tier:2,result:raw};let legs=[ringLeg];
      if(other==="saudarkrokur") {
        const local=loadSaudarkrokurRegionDataset();
        if(Math.hypot(local.junction.x-target.x,local.junction.y-target.y)>.005)throw new Error("akureyri_saudarkrokur_junction_gap");
        const path=composeGeometryPath({crs:"EPSG:3057",tier:0,lines:local.lines,from:forward?local.junction:local.endpoint,to:forward?local.endpoint:local.junction});
        if(path.status!=="geometry_only")continue;
        const leg={tier:0,result:{...path,linesById:new Map(local.lines.map(l=>[l.sourceId,l]))}};
        legs=forward?[ringLeg,leg]:[leg,ringLeg];
      }
      const g=assembleSnaefellsnesLegs(legs);if(g)candidates.set(`akureyri:${id}`,g);
    }
  } else {
    const base=composeRetainedRingCandidates({ds,junction:{ring:endpoint},forward,other,contextForApproach,bothRingDirections});
    candidates=new Map([...base.candidates].map(([id,g])=>[`akureyri:${id}`,g]));
  }
  const offered=select(candidates);
  return {ok:true,ds,candidates,offered,default:offered[0]??null,datasetVersion:ds.ring.datasetVersion,snaefellsnesRegionVersion:ds.version,akureyriVersion:hash({version:ds.version,endpoint})};
}
export function resolveAkureyriGeometry(from,to,option) {
  const opts=resolveAkureyriOptions(from,to);
  if(!opts.ok)return opts;
  if(!isValidAkureyriOption(option))return {ok:false,reason:"invalid_option"};
  if(!opts.offered.includes(option))return {ok:false,reason:"option_outside_distance_limit"};
  const g=finalizeRetainedNetworkGeometry(from,to,option,opts);
  return {...g,akureyriVersion:opts.akureyriVersion,geometryId:hash({base:g.geometryId,endpoint:opts.akureyriVersion}),junctionVersion:`akureyri-2940v2:${option}:v1`};
}
export function akureyriForecastPoints(ids) {return snaefellsnesForecastPoints(ids,contextRegion());}

export { contextRegion as loadAkureyriNetworkRegion };
