import {composeSouthViaNCut,composeNorthViaNCut} from "./ringNCutOption.js";
// #493: one retained southern Roads37/35 approach; other local approaches are outside this delivery.
import fs from "node:fs";
import crypto from "node:crypto";
import {isFludirPair,loadFludirRegionDataset,fludirLocalPolicy,composeRingPlusFludirCandidates} from "./fludirNetworkRoute.js";
import {loadThorlakshofnRegionDataset,thorlakshofnLocalPolicy,composeRingPlusThorlakshofnCandidates} from "./thorlakshofnNetworkRoute.js";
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
export function isLaugarvatnPair(from,to){const other=from==="laugarvatn"?to:to==="laugarvatn"?from:null;return other==="fludir"||isFludirPair("fludir",other);}
export function isValidLaugarvatnOption(option){return typeof option==="string"&&/^laugarvatn:[a-z0-9-]+(?::[a-z0-9-]+)*$/.test(option);}
export function loadLaugarvatnRegionDataset(){
 const doc=JSON.parse(fs.readFileSync(new URL("../../../server_data/winter-route-laugarvatn-region.json",import.meta.url),"utf8")),line=doc.lines.find(l=>l.sourceId===3257),v=line?.vertices.at(-1),p=doc.points[0];
 if(doc.crs!=="EPSG:3057"||doc.tier!==0||doc.lines.length!==4||doc.lines.some(l=>![2094,2112,2113,3257].includes(l.sourceId)||l.tier!==0||l.veghluti!==1)||line?.objectid!==4293||line.vertices.length!==21||v.x!==p.nativeX||v.y!==p.nativeY||p.nativeZ!==null||p.id!=="laugarvatn-town-route")throw new Error("invalid_laugarvatn_region");
 return {...doc,endpoint:{placeId:"laugarvatn",x:v.x,y:v.y},junction:doc.lines.find(l=>l.sourceId===2094).vertices[0],regionVersion:hash(doc)};
}
export function laugarvatnLocalPolicy(){return {policyVersion:"laugarvatn-37-35-owner-mvp-role1:v1",rules:[2094,2112,2113,3257].map(sourceId=>({sourceId,tier:0,direction:"both",directionBasis:"OWNER_APPROVED_MVP_ASSUMPTION"}))};}
function contextRegion(approach,from,other){
 const base=loadDjupivogurNetworkRegion(approach,from),local=loadLaugarvatnRegionDataset(),partner=other==="fludir"?loadFludirRegionDataset():other==="thorlakshofn"?loadThorlakshofnRegionDataset():null,targets={fludir:()=>partner.points[0],thorlakshofn:()=>partner.points[0],hveragerdi:hveragerdiForecastPoint,hvolsvollur:hvolsvollurForecastPoint,skaftafell:skaftafellForecastPoint,kirkjubaejarklaustur:kirkjubaejarklausturForecastPoint,hofn:hofnForecastPoint},points=[...local.points,...(targets[other]?[targets[other]()]:[])];
 return {...base,lines:[...base.lines,...local.lines,...(partner?.lines??[])],points:[...base.points,...points],nameEnOverrides:{...base.nameEnOverrides,...Object.fromEntries(points.map(p=>[p.id,p.labelEn]))},regionVersion:hash({base:base.regionVersion,local:local.regionVersion,points,partner:partner?.regionVersion})};
}
export function resolveLaugarvatnOptions(from,to){
 if(!isLaugarvatnPair(from,to))return {ok:false,reason:"unsupported_pair"};
 const region=loadLaugarvatnRegionDataset(),policy=laugarvatnLocalPolicy(),other=from==="laugarvatn"?to:from,context=approach=>contextRegion(approach,from,other),ds=loadSnaefellsnesNetworkContext(context()),r=ds.ring.lines.find(l=>l.sourceId===2135).vertices[0],forward=from==="laugarvatn";
 if(Math.hypot(r.x-region.junction.x,r.y-region.junction.y)>.005)throw new Error("laugarvatn_junction_gap");
 const path=composeGeometryPath({crs:"EPSG:3057",tier:0,lines:region.lines,from:forward?region.endpoint:region.junction,to:forward?region.junction:region.endpoint,mode:"directed",policy});if(path.status!=="geometry_only")return {ok:false,reason:"approach_unavailable"};
 const local={tier:0,result:{...path,linesById:new Map(region.lines.map(l=>[l.sourceId,l]))}},base=other==="fludir"?composeRingPlusFludirCandidates("laugarvatn",from,{placeId:"laugarvatn",x:r.x,y:r.y},ds):other==="thorlakshofn"?composeRingPlusThorlakshofnCandidates("laugarvatn",from,{placeId:"laugarvatn",x:r.x,y:r.y},ds):composeHveragerdiRingCandidates(from,to,{placeId:"laugarvatn",x:r.x,y:r.y},ds,context);if(!base.ok)return base;const candidates=new Map();
 for(const [id,g]of base.candidates){const rest={tier:null,result:{...g,slices:g.allSlices,linesById:g.combinedLinesById}},joined=assembleSnaefellsnesLegs(forward?[local,rest]:[rest,local]);if(joined)candidates.set(id.replace(/^hveragerdi:/,"laugarvatn:"),joined);}
 const sorted=[...candidates].sort((a,b)=>a[1].lengthM-b[1].lengthM||a[0].localeCompare(b[0])),offered=[],seen=new Set();
 for(const [id,g]of sorted){if(g.lengthM>sorted[0][1].lengthM+100000)continue;const k=hash(g.coordinates.map(v=>[v.x,v.y]));if(!seen.has(k)){seen.add(k);offered.push(id);}}
 return {ok:true,ds,candidates,offered,default:offered[0]??null,datasetVersion:ds.ring.datasetVersion,snaefellsnesRegionVersion:ds.version,laugarvatnVersion:hash({version:ds.version,endpoint:region.endpoint,policy,partnerPolicy:other==="fludir"?fludirLocalPolicy():other==="thorlakshofn"?thorlakshofnLocalPolicy():null,superseded:KLAUSTUR_SUPERSEDED_POINT_IDS})};
}
export function resolveLaugarvatnGeometry(from,to,option,opts=resolveLaugarvatnOptions(from,to)){
 if(!opts.ok)return opts;if(!isValidLaugarvatnOption(option))return {ok:false,reason:"invalid_option"};if(!opts.offered.includes(option))return {ok:false,reason:"option_outside_distance_limit"};
 const g=finalizeRetainedNetworkGeometry(from,to,option,opts),other=from==="laugarvatn"?to:from,pointIds=g.pointIds.filter(id=>other!=="kirkjubaejarklaustur"||!KLAUSTUR_SUPERSEDED_POINT_IDS.includes(id)),pointChainageKm=Object.fromEntries(pointIds.map(id=>[id,g.pointChainageKm[id]]));
 return {...g,pointIds,pointChainageKm,laugarvatnVersion:opts.laugarvatnVersion,geometryId:hash({base:g.geometryId,endpoint:opts.laugarvatnVersion}),junctionVersion:`laugarvatn-3252start:${option}:v1`};
}
export function laugarvatnForecastPoints(ids,from,to){const other=from==="laugarvatn"?to:from;return snaefellsnesForecastPoints(ids,contextRegion(undefined,from,other));}



// Raw R1 plus existing southern Roads37/35, shared with subsequent retained endpoints.
export function composeRingPlusLaugarvatnCandidates(placeId,from,endpoint,ds){
 const region=loadLaugarvatnRegionDataset(),r=ds.ring.lines.find(l=>l.sourceId===2135).vertices[0],forward=from===placeId;
 if(Math.hypot(r.x-region.junction.x,r.y-region.junction.y)>.005)throw new Error("laugarvatn_junction_gap");
 const path=composeGeometryPath({crs:"EPSG:3057",tier:0,lines:region.lines,from:forward?region.junction:region.endpoint,to:forward?region.endpoint:region.junction,mode:"directed",policy:laugarvatnLocalPolicy()});if(path.status!=="geometry_only")return {ok:false,reason:"approach_unavailable"};
 const local={tier:0,result:{...path,linesById:new Map(region.lines.map(l=>[l.sourceId,l]))}},target={placeId:"laugarvatn",x:r.x,y:r.y},candidates=new Map();
 for(const [policy,fn]of [["uncut",composeSouthViaNCut],["n-cut",composeNorthViaNCut]]){const raw=fn(forward?endpoint:target,forward?target:endpoint,ds.ring);if(raw.status!=="geometry_only")continue;const ring={tier:2,result:raw},g=assembleSnaefellsnesLegs(forward?[ring,local]:[local,ring]);if(g)candidates.set(`${placeId}:laugarvatn:${policy}`,g);}
 return {ok:true,candidates};
}
