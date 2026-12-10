import {composeSouthViaNCut,composeNorthViaNCut} from "./ringNCutOption.js";
// #493: one retained Road38 approach; other local approaches are outside this delivery.
import fs from "node:fs";
import crypto from "node:crypto";
import {isHveragerdiPair,composeHveragerdiRingCandidates} from "./hveragerdiNetworkRoute.js";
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
export function isThorlakshofnPair(from,to){const other=from==="thorlakshofn"?to:to==="thorlakshofn"?from:null;return other==="hveragerdi"||isHveragerdiPair("hveragerdi",other);}
export function isValidThorlakshofnOption(option){return typeof option==="string"&&/^thorlakshofn:[a-z0-9-]+(?::[a-z0-9-]+)*$/.test(option);}
export function loadThorlakshofnRegionDataset(){
 const doc=JSON.parse(fs.readFileSync(new URL("../../../server_data/winter-route-thorlakshofn-region.json",import.meta.url),"utf8")),line=doc.lines.find(l=>l.sourceId===2280),v=line?.vertices.at(-1),p=doc.points[0];
 if(doc.crs!=="EPSG:3057"||doc.tier!==0||doc.lines.length!==3||doc.lines.some(l=>![2310,2159,2280].includes(l.sourceId)||l.tier!==0||l.veghluti!==1)||line?.objectid!==3817||line.vertices.length!==20||v.x!==p.nativeX||v.y!==p.nativeY||p.nativeZ!==null||p.id!=="thorlakshofn-town-route")throw new Error("invalid_thorlakshofn_region");
 return {...doc,endpoint:{placeId:"thorlakshofn",x:v.x,y:v.y},junction:doc.lines.find(l=>l.sourceId===2310).vertices[0],regionVersion:hash(doc)};
}
export function thorlakshofnLocalPolicy(){return {policyVersion:"thorlakshofn-38-owner-mvp-role1:v1",rules:[2310,2159,2280].map(sourceId=>({sourceId,tier:0,direction:"both",directionBasis:"OWNER_APPROVED_MVP_ASSUMPTION"}))};}
function contextRegion(approach,from,other){
 const base=loadDjupivogurNetworkRegion(approach,from),local=loadThorlakshofnRegionDataset(),targets={hveragerdi:hveragerdiForecastPoint,hvolsvollur:hvolsvollurForecastPoint,skaftafell:skaftafellForecastPoint,kirkjubaejarklaustur:kirkjubaejarklausturForecastPoint,hofn:hofnForecastPoint},points=[...local.points,...(targets[other]?[targets[other]()]:[])];
 return {...base,lines:[...base.lines,...local.lines],points:[...base.points,...points],nameEnOverrides:{...base.nameEnOverrides,...Object.fromEntries(points.map(p=>[p.id,p.labelEn]))},regionVersion:hash({base:base.regionVersion,local:local.regionVersion,points})};
}
export function resolveThorlakshofnOptions(from,to){
 if(!isThorlakshofnPair(from,to))return {ok:false,reason:"unsupported_pair"};
 const region=loadThorlakshofnRegionDataset(),policy=thorlakshofnLocalPolicy(),other=from==="thorlakshofn"?to:from,context=approach=>contextRegion(approach,from,other),ds=loadSnaefellsnesNetworkContext(context()),r=ds.ring.lines.find(l=>l.sourceId===36807).vertices[3],forward=from==="thorlakshofn";
 if(Math.hypot(r.x-region.junction.x,r.y-region.junction.y)>.005)throw new Error("thorlakshofn_junction_gap");
 const path=composeGeometryPath({crs:"EPSG:3057",tier:0,lines:region.lines,from:forward?region.endpoint:region.junction,to:forward?region.junction:region.endpoint,mode:"directed",policy});if(path.status!=="geometry_only")return {ok:false,reason:"approach_unavailable"};
 const local={tier:0,result:{...path,linesById:new Map(region.lines.map(l=>[l.sourceId,l]))}},base=composeHveragerdiRingCandidates(from,to,{placeId:"thorlakshofn",x:r.x,y:r.y},ds,context);if(!base.ok)return base;const candidates=new Map();
 for(const [id,g]of base.candidates){const rest={tier:null,result:{...g,slices:g.allSlices,linesById:g.combinedLinesById}},joined=assembleSnaefellsnesLegs(forward?[local,rest]:[rest,local]);if(joined)candidates.set(id.replace(/^hveragerdi:/,"thorlakshofn:"),joined);}
 const sorted=[...candidates].sort((a,b)=>a[1].lengthM-b[1].lengthM||a[0].localeCompare(b[0])),offered=[],seen=new Set();
 for(const [id,g]of sorted){if(g.lengthM>sorted[0][1].lengthM+100000)continue;const k=hash(g.coordinates.map(v=>[v.x,v.y]));if(!seen.has(k)){seen.add(k);offered.push(id);}}
 return {ok:true,ds,candidates,offered,default:offered[0]??null,datasetVersion:ds.ring.datasetVersion,snaefellsnesRegionVersion:ds.version,thorlakshofnVersion:hash({version:ds.version,endpoint:region.endpoint,policy,superseded:KLAUSTUR_SUPERSEDED_POINT_IDS})};
}
export function resolveThorlakshofnGeometry(from,to,option,opts=resolveThorlakshofnOptions(from,to)){
 if(!opts.ok)return opts;if(!isValidThorlakshofnOption(option))return {ok:false,reason:"invalid_option"};if(!opts.offered.includes(option))return {ok:false,reason:"option_outside_distance_limit"};
 const g=finalizeRetainedNetworkGeometry(from,to,option,opts),other=from==="thorlakshofn"?to:from,pointIds=g.pointIds.filter(id=>other!=="kirkjubaejarklaustur"||!KLAUSTUR_SUPERSEDED_POINT_IDS.includes(id)),pointChainageKm=Object.fromEntries(pointIds.map(id=>[id,g.pointChainageKm[id]]));
 return {...g,pointIds,pointChainageKm,thorlakshofnVersion:opts.thorlakshofnVersion,geometryId:hash({base:g.geometryId,endpoint:opts.thorlakshofnVersion}),junctionVersion:`thorlakshofn-2280end:${option}:v1`};
}
export function thorlakshofnForecastPoints(ids,from,to){const other=from==="thorlakshofn"?to:from;return snaefellsnesForecastPoints(ids,contextRegion(undefined,from,other));}

// Raw R1 + the existing Road38 approach, shared by subsequent retained endpoints.
export function composeRingPlusThorlakshofnCandidates(placeId,from,endpoint,ds){
 const region=loadThorlakshofnRegionDataset(),r=ds.ring.lines.find(l=>l.sourceId===36807).vertices[3],forward=from===placeId;
 if(Math.hypot(r.x-region.junction.x,r.y-region.junction.y)>.005)throw new Error("thorlakshofn_junction_gap");
 const path=composeGeometryPath({crs:"EPSG:3057",tier:0,lines:region.lines,from:forward?region.junction:region.endpoint,to:forward?region.endpoint:region.junction,mode:"directed",policy:thorlakshofnLocalPolicy()});if(path.status!=="geometry_only")return {ok:false,reason:"approach_unavailable"};
 const local={tier:0,result:{...path,linesById:new Map(region.lines.map(l=>[l.sourceId,l]))}},target={placeId:"thorlakshofn",x:r.x,y:r.y},candidates=new Map();
 for(const [policy,fn]of [["uncut",composeSouthViaNCut],["n-cut",composeNorthViaNCut]]){const raw=fn(forward?endpoint:target,forward?target:endpoint,ds.ring);if(raw.status!=="geometry_only")continue;const ring={tier:2,result:raw},g=assembleSnaefellsnesLegs(forward?[ring,local]:[local,ring]);if(g)candidates.set(`${placeId}:thorlakshofn:${policy}`,g);}
 return {ok:true,candidates};
}
