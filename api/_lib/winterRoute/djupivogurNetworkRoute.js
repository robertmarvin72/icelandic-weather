// #493: selected town approach on retained Road98; distinct from the R1 forecast point.
import fs from "node:fs";
import crypto from "node:crypto";
import {isFaskrudsfjordurPair,loadFaskrudsfjordurNetworkRegion,composeFaskrudsfjordurRingCandidates} from "./faskrudsfjordurNetworkRoute.js";
import {composeGeometryPath} from "./geometryComposition.js";
import {loadSnaefellsnesNetworkContext,assembleSnaefellsnesLegs,finalizeRetainedNetworkGeometry,snaefellsnesForecastPoints} from "./snaefellsnesNetworkRoute.js";
const hash=value=>crypto.createHash("sha256").update(JSON.stringify(value)).digest("hex").slice(0,32);
export function isDjupivogurPair(from,to){const other=from==="djupivogur"?to:to==="djupivogur"?from:null;return other==="faskrudsfjordur"||isFaskrudsfjordurPair("faskrudsfjordur",other);}
export function isValidDjupivogurOption(option){return typeof option==="string"&&/^djupivogur:[a-z0-9-]+(?::[a-z0-9-]+)*$/.test(option);}
export function loadDjupivogurRegionDataset(){
 const doc=JSON.parse(fs.readFileSync(new URL("../../../server_data/winter-route-djupivogur-region.json",import.meta.url),"utf8")),line=doc.lines[0],v=line?.vertices.at(-1),p=doc.points[0];
 if(doc.crs!=="EPSG:3057"||doc.tier!==0||doc.lines.length!==1||line.sourceId!==3761||line.objectid!==4238||line.vertices.length!==4||p.id!=="djupivogur-town-route"||v?.x!==p.nativeX||v?.y!==p.nativeY||p.nativeZ!==null)throw new Error("invalid_djupivogur_region");
 return {...doc,endpoint:{placeId:"djupivogur",x:v.x,y:v.y},junction:line.vertices[0],regionVersion:hash(doc)};
}
export function djupivogurLocalPolicy(){return {policyVersion:"djupivogur-98-owner-mvp-role:v1",rules:[{sourceId:3761,tier:0,direction:"both",directionBasis:"OWNER_APPROVED_MVP_ASSUMPTION"}]};}
function contextRegion(approach,from){const base=loadFaskrudsfjordurNetworkRegion(approach,from),local=loadDjupivogurRegionDataset();return {...base,lines:[...base.lines,...local.lines],points:[...base.points,...local.points],nameEnOverrides:{...base.nameEnOverrides,...local.nameEnOverrides},regionVersion:hash({base:base.regionVersion,local:local.regionVersion})};}
export function resolveDjupivogurOptions(from,to){
 if(!isDjupivogurPair(from,to))return {ok:false,reason:"unsupported_pair"};
 const region=loadDjupivogurRegionDataset(),policy=djupivogurLocalPolicy(),context=approach=>contextRegion(approach,from),ds=loadSnaefellsnesNetworkContext(context()),r=ds.ring.lines.find(l=>l.sourceId===3106).vertices.at(-1),alias=ds.ring.lines.find(l=>l.sourceId===3589).vertices[0],forward=from==="djupivogur";
 if(r.x!==alias.x||r.y!==alias.y||Math.hypot(r.x-region.junction.x,r.y-region.junction.y)>.005)throw new Error("djupivogur_junction_gap");
 const path=composeGeometryPath({crs:"EPSG:3057",tier:0,lines:region.lines,from:forward?region.endpoint:region.junction,to:forward?region.junction:region.endpoint,mode:"directed",policy});
 if(path.status!=="geometry_only")return {ok:false,reason:"approach_unavailable"};
 const local={tier:0,result:{...path,linesById:new Map(region.lines.map(l=>[l.sourceId,l]))}},base=composeFaskrudsfjordurRingCandidates(from,to,{placeId:"djupivogur",x:r.x,y:r.y},ds,context);
 if(!base.ok)return base;const candidates=new Map();
 for(const [id,g]of base.candidates){const rest={tier:null,result:{...g,slices:g.allSlices,linesById:g.combinedLinesById}},joined=assembleSnaefellsnesLegs(forward?[local,rest]:[rest,local]);if(joined)candidates.set(id.replace(/^faskrudsfjordur:/,"djupivogur:"),joined);}
 const sorted=[...candidates].sort((a,b)=>a[1].lengthM-b[1].lengthM||a[0].localeCompare(b[0])),offered=[],seen=new Set();
 for(const [id,g]of sorted){if(g.lengthM>sorted[0][1].lengthM+100000)continue;const key=hash(g.coordinates.map(v=>[v.x,v.y]));if(!seen.has(key)){seen.add(key);offered.push(id);}}
 return {ok:true,ds,candidates,offered,default:offered[0]??null,datasetVersion:ds.ring.datasetVersion,snaefellsnesRegionVersion:ds.version,djupivogurVersion:hash({version:ds.version,endpoint:region.endpoint,policy})};
}
export function resolveDjupivogurGeometry(from,to,option,opts=resolveDjupivogurOptions(from,to)){
 if(!opts.ok)return opts;
 if(!isValidDjupivogurOption(option))return {ok:false,reason:"invalid_option"};
 if(!opts.offered.includes(option))return {ok:false,reason:"option_outside_distance_limit"};
 const g=finalizeRetainedNetworkGeometry(from,to,option,opts);
 return {...g,djupivogurVersion:opts.djupivogurVersion,geometryId:hash({base:g.geometryId,endpoint:opts.djupivogurVersion}),junctionVersion:`djupivogur-3761end:${option}:v1`};
}
export function djupivogurForecastPoints(ids,from){return snaefellsnesForecastPoints(ids,contextRegion(undefined,from));}

export {contextRegion as loadDjupivogurNetworkRegion};
