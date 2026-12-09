// #493: owner-approved 2832 START = 3320 END; Norðfjarðargöng corridor.
import fs from "node:fs";
import crypto from "node:crypto";
import {loadVopnafjordurNetworkRegion,loadVopnafjordurRegionDataset,isVopnafjordurPair} from "./vopnafjordurNetworkRoute.js";
import {composeThorshofnRetainedEndpoint,loadThorshofnRegionDataset} from "./thorshofnNetworkRoute.js";
import {loadKopaskerRegionDataset} from "./kopaskerRegionDataset.js";
import {loadRaufarhofnRegionDataset} from "./raufarhofnNetworkRoute.js";
import {composeAkureyriRetainedRingEndpoint} from "./akureyriNetworkRoute.js";
import {composeHusavikRetainedEndpoint} from "./husavikNetworkRoute.js";
import {reykjahlidEndpoint} from "./reykjahlidEndpoint.js";
import {composeGeometryPath} from "./geometryComposition.js";
import {loadSnaefellsnesNetworkContext,assembleSnaefellsnesLegs,finalizeRetainedNetworkGeometry,snaefellsnesForecastPoints} from "./snaefellsnesNetworkRoute.js";
const hash=value=>crypto.createHash("sha256").update(JSON.stringify(value)).digest("hex").slice(0,32);
export function isNeskaupstadurPair(from,to){const other=from==="neskaupstadur"?to:to==="neskaupstadur"?from:null;return other==="vopnafjordur"||isVopnafjordurPair("vopnafjordur",other);}
export function isValidNeskaupstadurOption(option){return typeof option==="string"&&/^neskaupstadur:[a-z0-9-]+(?::[a-z0-9-]+)*$/.test(option);}
export function loadNeskaupstadurRegionDataset(){
 const doc=JSON.parse(fs.readFileSync(new URL("../../../server_data/winter-route-neskaupstadur-region.json",import.meta.url),"utf8")),v=doc.lines.find(l=>l.sourceId===3320)?.vertices.at(-1),p=doc.points[0];
 if(doc.crs!=="EPSG:3057"||doc.tier!==0||doc.lines.length!==8||p.nativeX!==v?.x||p.nativeY!==v?.y||p.nativeZ!==null)throw new Error("invalid_neskaupstadur_region");
 return {...doc,endpoint:{placeId:"neskaupstadur",x:v.x,y:v.y},junction:doc.lines.find(l=>l.sourceId===2812).vertices[0],regionVersion:hash(doc)};
}
export function neskaupstadurLocalPolicy(lines){return {policyVersion:"neskaupstadur-92-owner-mvp-role:v1",rules:lines.filter(l=>[1,5].includes(l.veghluti)).map(l=>({sourceId:l.sourceId,tier:0,direction:l.veghluti===1?"both":"forward",directionBasis:"OWNER_APPROVED_MVP_ASSUMPTION"}))};}
function contextRegion(approach){const base=loadVopnafjordurNetworkRegion(approach),local=loadNeskaupstadurRegionDataset();return {...base,lines:[...base.lines,...local.lines],points:[...base.points,...local.points],nameEnOverrides:{...base.nameEnOverrides,...local.nameEnOverrides},regionVersion:hash({base:base.regionVersion,local:local.regionVersion})};}
export function resolveNeskaupstadurOptions(from,to){
 if(!isNeskaupstadurPair(from,to))return {ok:false,reason:"unsupported_pair"};
 const region=loadNeskaupstadurRegionDataset(),policy=neskaupstadurLocalPolicy(region.lines),opts=composeNeskaupstadurRetainedEndpoint(from,to,region,contextRegion,policy);
 if(!opts.ok)return opts;
 return {...opts,neskaupstadurVersion:hash({version:opts.ds.version,endpoint:region.endpoint,policy})};
}
// Bounded reuse for the Eskifjörður source endpoint; original caller unchanged.
export function composeNeskaupstadurRetainedEndpoint(from,to,region,contextForApproach,policy){
 const ds=loadSnaefellsnesNetworkContext(contextForApproach()),forward=from===region.endpoint.placeId,r=ds.ring.lines.find(l=>l.sourceId===2553).vertices[0],alias=ds.ring.lines.find(l=>l.sourceId===2813).vertices.at(-1);
 if(r.x!==alias.x||r.y!==alias.y||Math.hypot(r.x-region.junction.x,r.y-region.junction.y)>.005)throw new Error("neskaupstadur_junction_gap");
 const endpoint={placeId:region.endpoint.placeId,x:r.x,y:r.y},path=composeGeometryPath({crs:"EPSG:3057",tier:0,lines:region.lines,from:forward?region.endpoint:region.junction,to:forward?region.junction:region.endpoint,mode:"directed",policy});
 if(path.status!=="geometry_only")return {ok:false,reason:"approach_unavailable"};
 const local={tier:0,result:{...path,linesById:new Map(region.lines.map(l=>[l.sourceId,l]))}};
 const base=composeNeskaupstadurRingCandidates(from,to,endpoint,ds,contextForApproach);
 if(!base.ok)return base;
 const candidates=new Map();
 for(const [id,g]of base.candidates){const rest={tier:null,result:{...g,slices:g.allSlices,linesById:g.combinedLinesById}},joined=assembleSnaefellsnesLegs(forward?[local,rest]:[rest,local]);if(joined)candidates.set(`${region.endpoint.placeId}:${id}`,joined);}
 const sorted=[...candidates].sort((a,b)=>a[1].lengthM-b[1].lengthM||a[0].localeCompare(b[0])),offered=[],seen=new Set();
 for(const [id,g]of sorted){if(g.lengthM>sorted[0][1].lengthM+100000)continue;const key=hash(g.coordinates.map(v=>[v.x,v.y]));if(!seen.has(key)){seen.add(key);offered.push(id);}}
 return {ok:true,ds,candidates,offered,default:offered[0]??null,datasetVersion:ds.ring.datasetVersion,snaefellsnesRegionVersion:ds.version};
}
export function resolveNeskaupstadurGeometry(from,to,option,opts=resolveNeskaupstadurOptions(from,to)){
 if(!opts.ok)return opts;
 if(!isValidNeskaupstadurOption(option))return {ok:false,reason:"invalid_option"};
 if(!opts.offered.includes(option))return {ok:false,reason:"option_outside_distance_limit"};
 const g=finalizeRetainedNetworkGeometry(from,to,option,opts);
 return {...g,neskaupstadurVersion:opts.neskaupstadurVersion,geometryId:hash({base:g.geometryId,endpoint:opts.neskaupstadurVersion}),junctionVersion:`neskaupstadur-3320end:${option}:v1`};
}
export function neskaupstadurForecastPoints(ids){return snaefellsnesForecastPoints(ids,contextRegion());}

export {contextRegion as loadNeskaupstadurNetworkRegion};

// Existing ring-target dispatch, shared with the Reyðarfjörður R1 endpoint.
export function composeNeskaupstadurRingCandidates(from,to,endpoint,ds,contextForApproach,bothRingDirections=false){
 const other=from===endpoint.placeId?to:from,north={kopasker:loadKopaskerRegionDataset,raufarhofn:loadRaufarhofnRegionDataset,thorshofn:loadThorshofnRegionDataset,vopnafjordur:loadVopnafjordurRegionDataset};
 return north[other]?composeThorshofnRetainedEndpoint(from,to,north[other](),ds,contextForApproach,endpoint):other==="husavik"?composeHusavikRetainedEndpoint(from,to,ds,contextForApproach,endpoint):composeAkureyriRetainedRingEndpoint(from,to,endpoint,ds,contextForApproach,other==="reykjahlid-myvatn"?reykjahlidEndpoint(ds.ring):null,bothRingDirections);
}
