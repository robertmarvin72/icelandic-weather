import {composeSouthViaNCut,composeNorthViaNCut} from "./ringNCutOption.js";
// #493: one retained southern Road30 approach; other local approaches are outside this delivery.
import fs from "node:fs";
import crypto from "node:crypto";
import {isThorlakshofnPair,loadThorlakshofnRegionDataset,thorlakshofnLocalPolicy,composeRingPlusThorlakshofnCandidates} from "./thorlakshofnNetworkRoute.js";
import {composeHveragerdiRingCandidates} from "./hveragerdiNetworkRoute.js";
import {hveragerdiForecastPoint} from "./hveragerdiEndpoint.js";
import {hvolsvollurForecastPoint} from "./hvolsvollurEndpoint.js";
import {skaftafellForecastPoint} from "./skaftafellEndpoint.js";
import {kirkjubaejarklausturForecastPoint} from "./kirkjubaejarklausturEndpoint.js";
import {hofnForecastPoint} from "./hofnEndpoint.js";
import {loadDjupivogurNetworkRegion} from "./djupivogurNetworkRoute.js";
import {composeGeometryPath} from "./geometryComposition.js";
import {loadSnaefellsnesNetworkContext,assembleSnaefellsnesLegs,finalizeRetainedNetworkGeometry,snaefellsnesForecastPoints} from "./snaefellsnesNetworkRoute.js";
const hash=v=>crypto.createHash("sha256").update(JSON.stringify(v)).digest("hex").slice(0,32);
const KLAUSTUR_SUPERSEDED_POINT_IDS=["nupsstadur-route"];
export function isFludirPair(from,to){const other=from==="fludir"?to:to==="fludir"?from:null;return other==="thorlakshofn"||isThorlakshofnPair("thorlakshofn",other);}
export function isValidFludirOption(option){return typeof option==="string"&&/^fludir:[a-z0-9-]+(?::[a-z0-9-]+)*$/.test(option);}
export function loadFludirRegionDataset(){
 const doc=JSON.parse(fs.readFileSync(new URL("../../../server_data/winter-route-fludir-region.json",import.meta.url),"utf8")),line=doc.lines.find(l=>l.sourceId===3229),v=line?.vertices.at(-1),p=doc.points[0];
 if(doc.crs!=="EPSG:3057"||doc.tier!==0||doc.lines.length!==5||doc.lines.some(l=>![3135,3385,3201,2872,3229].includes(l.sourceId)||l.tier!==0||l.veghluti!==1)||line?.objectid!==3959||line.vertices.length!==11||v.x!==p.nativeX||v.y!==p.nativeY||p.nativeZ!==79.54||p.id!=="fludir-town-route")throw new Error("invalid_fludir_region");
 return {...doc,endpoint:{placeId:"fludir",x:v.x,y:v.y},junction:doc.lines.find(l=>l.sourceId===3135).vertices[0],regionVersion:hash(doc)};
}
export function fludirLocalPolicy(){return {policyVersion:"fludir-30-owner-mvp-role1:v1",rules:[3135,3385,3201,2872,3229].map(sourceId=>({sourceId,tier:0,direction:"both",directionBasis:"OWNER_APPROVED_MVP_ASSUMPTION"}))};}
function contextRegion(approach,from,other){
 const base=loadDjupivogurNetworkRegion(approach,from),local=loadFludirRegionDataset(),partner=other==="thorlakshofn"?loadThorlakshofnRegionDataset():null,targets={thorlakshofn:()=>partner.points[0],hveragerdi:hveragerdiForecastPoint,hvolsvollur:hvolsvollurForecastPoint,skaftafell:skaftafellForecastPoint,kirkjubaejarklaustur:kirkjubaejarklausturForecastPoint,hofn:hofnForecastPoint},points=[...local.points,...(targets[other]?[targets[other]()]:[])];
 return {...base,lines:[...base.lines,...local.lines,...(partner?.lines??[])],points:[...base.points,...points],nameEnOverrides:{...base.nameEnOverrides,...Object.fromEntries(points.map(p=>[p.id,p.labelEn]))},regionVersion:hash({base:base.regionVersion,local:local.regionVersion,points,partner:partner?.regionVersion})};
}
export function resolveFludirOptions(from,to){
 if(!isFludirPair(from,to))return {ok:false,reason:"unsupported_pair"};
 const region=loadFludirRegionDataset(),policy=fludirLocalPolicy(),other=from==="fludir"?to:from,context=approach=>contextRegion(approach,from,other),ds=loadSnaefellsnesNetworkContext(context()),r=ds.ring.lines.find(l=>l.sourceId===3781).vertices.at(-1),forward=from==="fludir";
 if(Math.hypot(r.x-region.junction.x,r.y-region.junction.y)>.005)throw new Error("fludir_junction_gap");
 const path=composeGeometryPath({crs:"EPSG:3057",tier:0,lines:region.lines,from:forward?region.endpoint:region.junction,to:forward?region.junction:region.endpoint,mode:"directed",policy});if(path.status!=="geometry_only")return {ok:false,reason:"approach_unavailable"};
 const local={tier:0,result:{...path,linesById:new Map(region.lines.map(l=>[l.sourceId,l]))}},base=other==="thorlakshofn"?composeRingPlusThorlakshofnCandidates("fludir",from,{placeId:"fludir",x:r.x,y:r.y},ds):composeHveragerdiRingCandidates(from,to,{placeId:"fludir",x:r.x,y:r.y},ds,context);if(!base.ok)return base;const candidates=new Map();
 for(const [id,g]of base.candidates){const rest={tier:null,result:{...g,slices:g.allSlices,linesById:g.combinedLinesById}},joined=assembleSnaefellsnesLegs(forward?[local,rest]:[rest,local]);if(joined)candidates.set(id.replace(/^hveragerdi:/,"fludir:"),joined);}
 const sorted=[...candidates].sort((a,b)=>a[1].lengthM-b[1].lengthM||a[0].localeCompare(b[0])),offered=[],seen=new Set();
 for(const [id,g]of sorted){if(g.lengthM>sorted[0][1].lengthM+100000)continue;const k=hash(g.coordinates.map(v=>[v.x,v.y]));if(!seen.has(k)){seen.add(k);offered.push(id);}}
 return {ok:true,ds,candidates,offered,default:offered[0]??null,datasetVersion:ds.ring.datasetVersion,snaefellsnesRegionVersion:ds.version,fludirVersion:hash({version:ds.version,endpoint:region.endpoint,policy,partnerPolicy:other==="thorlakshofn"?thorlakshofnLocalPolicy():null,superseded:KLAUSTUR_SUPERSEDED_POINT_IDS})};
}
export function resolveFludirGeometry(from,to,option,opts=resolveFludirOptions(from,to)){
 if(!opts.ok)return opts;if(!isValidFludirOption(option))return {ok:false,reason:"invalid_option"};if(!opts.offered.includes(option))return {ok:false,reason:"option_outside_distance_limit"};
 const g=finalizeRetainedNetworkGeometry(from,to,option,opts),other=from==="fludir"?to:from,pointIds=g.pointIds.filter(id=>other!=="kirkjubaejarklaustur"||!KLAUSTUR_SUPERSEDED_POINT_IDS.includes(id)),pointChainageKm=Object.fromEntries(pointIds.map(id=>[id,g.pointChainageKm[id]]));
 return {...g,pointIds,pointChainageKm,fludirVersion:opts.fludirVersion,geometryId:hash({base:g.geometryId,endpoint:opts.fludirVersion}),junctionVersion:`fludir-3548start:${option}:v1`};
}
export function fludirForecastPoints(ids,from,to){const other=from==="fludir"?to:from;return snaefellsnesForecastPoints(ids,contextRegion(undefined,from,other));}


// Raw R1 plus existing southern Road30, shared with subsequent retained endpoints.
export function composeRingPlusFludirCandidates(placeId,from,endpoint,ds){
 const region=loadFludirRegionDataset(),r=ds.ring.lines.find(l=>l.sourceId===3781).vertices.at(-1),forward=from===placeId;
 if(Math.hypot(r.x-region.junction.x,r.y-region.junction.y)>.005)throw new Error("fludir_junction_gap");
 const path=composeGeometryPath({crs:"EPSG:3057",tier:0,lines:region.lines,from:forward?region.junction:region.endpoint,to:forward?region.endpoint:region.junction,mode:"directed",policy:fludirLocalPolicy()});if(path.status!=="geometry_only")return {ok:false,reason:"approach_unavailable"};
 const local={tier:0,result:{...path,linesById:new Map(region.lines.map(l=>[l.sourceId,l]))}},target={placeId:"fludir",x:r.x,y:r.y},candidates=new Map();
 for(const [policy,fn]of [["uncut",composeSouthViaNCut],["n-cut",composeNorthViaNCut]]){const raw=fn(forward?endpoint:target,forward?target:endpoint,ds.ring);if(raw.status!=="geometry_only")continue;const ring={tier:2,result:raw},g=assembleSnaefellsnesLegs(forward?[ring,local]:[local,ring]);if(g)candidates.set(`${placeId}:fludir:${policy}`,g);}
 return {ok:true,candidates};
}
