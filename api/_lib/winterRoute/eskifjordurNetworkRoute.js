// #493: selected 2834 END on Strandgata; one retained Road950 line.
import fs from "node:fs";
import crypto from "node:crypto";
import {loadNeskaupstadurRegionDataset,loadNeskaupstadurNetworkRegion,neskaupstadurLocalPolicy,composeNeskaupstadurRetainedEndpoint,isNeskaupstadurPair} from "./neskaupstadurNetworkRoute.js";
import {composeGeometryPath} from "./geometryComposition.js";
import {loadSnaefellsnesNetworkContext,assembleSnaefellsnesLegs,finalizeRetainedNetworkGeometry,snaefellsnesForecastPoints} from "./snaefellsnesNetworkRoute.js";
const hash=value=>crypto.createHash("sha256").update(JSON.stringify(value)).digest("hex").slice(0,32);
export function isEskifjordurPair(from,to){const other=from==="eskifjordur"?to:to==="eskifjordur"?from:null;return other==="neskaupstadur"||isNeskaupstadurPair("neskaupstadur",other);}
export function isValidEskifjordurOption(option){return typeof option==="string"&&/^eskifjordur:[a-z0-9-]+(?::[a-z0-9-]+)*$/.test(option);}
export function loadEskifjordurRegionDataset(){
 const doc=JSON.parse(fs.readFileSync(new URL("../../../server_data/winter-route-eskifjordur-region.json",import.meta.url),"utf8")),base=loadNeskaupstadurRegionDataset(),line=doc.lines[0],v=line?.vertices.at(-1),p=doc.points[0],a=base.lines.find(l=>l.sourceId===2799).vertices.at(-1),b=line?.vertices[0];
 if(doc.crs!=="EPSG:3057"||doc.tier!==0||doc.lines.length!==1||line.sourceId!==2834||line.objectid!==3643||line.vertices.length!==7||v?.x!==p.nativeX||v?.y!==p.nativeY||p.nativeZ!==null||a.x!==b?.x||a.y!==b?.y)throw new Error("invalid_eskifjordur_region");
 return {...doc,lines:[...base.lines,...doc.lines],newLines:doc.lines,endpoint:{placeId:"eskifjordur",x:v.x,y:v.y},junction:base.junction,regionVersion:hash({base:base.regionVersion,doc})};
}
export function eskifjordurLocalPolicy(region){const base=neskaupstadurLocalPolicy(region.lines.filter(l=>l.sourceId!==2834));return {policyVersion:"eskifjordur-950-owner-mvp-role:v1",rules:[...base.rules,...region.newLines.filter(l=>l.sourceId===2834&&l.veghluti===1).map(l=>({sourceId:l.sourceId,tier:0,direction:"both",directionBasis:"OWNER_APPROVED_MVP_ASSUMPTION"}))]};}
function contextRegion(approach){const base=loadNeskaupstadurNetworkRegion(approach),local=loadEskifjordurRegionDataset();return {...base,lines:[...base.lines,...local.newLines],points:[...base.points,...local.points],nameEnOverrides:{...base.nameEnOverrides,...local.nameEnOverrides},regionVersion:hash({base:base.regionVersion,local:local.regionVersion})};}
export function resolveEskifjordurOptions(from,to){
 if(!isEskifjordurPair(from,to))return {ok:false,reason:"unsupported_pair"};
 const region=loadEskifjordurRegionDataset(),policy=eskifjordurLocalPolicy(region);let opts;
 if(from==="neskaupstadur"||to==="neskaupstadur"){
  const target=loadNeskaupstadurRegionDataset().endpoint,forward=from==="eskifjordur",path=composeGeometryPath({crs:"EPSG:3057",tier:0,lines:region.lines,from:forward?region.endpoint:target,to:forward?target:region.endpoint,mode:"directed",policy});
  if(path.status!=="geometry_only")return {ok:false,reason:"approach_unavailable"};
  const g=assembleSnaefellsnesLegs([{tier:0,result:{...path,linesById:new Map(region.lines.map(l=>[l.sourceId,l]))}}]);
  if(!g)return {ok:false,reason:"approach_unavailable"};
  const ds=loadSnaefellsnesNetworkContext(contextRegion()),id="eskifjordur:neskaupstadur:direct";
  opts={ok:true,ds,candidates:new Map([[id,g]]),offered:[id],default:id,datasetVersion:ds.ring.datasetVersion,snaefellsnesRegionVersion:ds.version};
 }else opts=composeNeskaupstadurRetainedEndpoint(from,to,region,contextRegion,policy);
 if(!opts.ok)return opts;
 return {...opts,eskifjordurVersion:hash({version:opts.ds.version,endpoint:region.endpoint,policy})};
}
export function resolveEskifjordurGeometry(from,to,option,opts=resolveEskifjordurOptions(from,to)){
 if(!opts.ok)return opts;
 if(!isValidEskifjordurOption(option))return {ok:false,reason:"invalid_option"};
 if(!opts.offered.includes(option))return {ok:false,reason:"option_outside_distance_limit"};
 const g=finalizeRetainedNetworkGeometry(from,to,option,opts);
 return {...g,eskifjordurVersion:opts.eskifjordurVersion,geometryId:hash({base:g.geometryId,endpoint:opts.eskifjordurVersion}),junctionVersion:`eskifjordur-2834end:${option}:v1`};
}
export function eskifjordurForecastPoints(ids){return snaefellsnesForecastPoints(ids,contextRegion());}

export {contextRegion as loadEskifjordurNetworkRegion};
