import crypto from "node:crypto";
import {loadKefRegionDataset,kefForecastPoint} from "./kefEndpoint.js";
import {loadKeflavikRegionDataset} from "./keflavikEndpoint.js";
import {isKeflavikPair,resolveKeflavikOptions,keflavikForecastPoints,keflavikContextRegion} from "./keflavikNetworkRoute.js";
import {composeGeometryPath} from "./geometryComposition.js";
import {loadSnaefellsnesNetworkContext,assembleSnaefellsnesLegs,finalizeRetainedNetworkGeometry} from "./snaefellsnesNetworkRoute.js";
const ID="keflavikurflugvollur-kef",hash=v=>crypto.createHash("sha256").update(JSON.stringify(v)).digest("hex").slice(0,32);
export function isKefPair(from,to){const other=from===ID?to:to===ID?from:null;return other==="keflavik"||isKeflavikPair("keflavik",other);}
export function isValidKefOption(option){return typeof option==="string"&&/^kef:[a-z0-9-]+(?::[a-z0-9-]+)*$/.test(option);}
export function resolveKefOptions(from,to){
 if(!isKefPair(from,to))return {ok:false,reason:"unsupported_pair"};
 const forward=from===ID,other=forward?to:from,region=loadKefRegionDataset(),mappedFrom=forward?"keflavik":other,mappedTo=forward?other:"keflavik",raw=composeGeometryPath({crs:"EPSG:3057",tier:0,lines:region.lines,from:forward?region.endpoint:region.townEndpoint,to:forward?region.townEndpoint:region.endpoint,mode:"directed",policy:region.policy});
 if(raw.status!=="geometry_only")return {ok:false,reason:"approach_unavailable"};
 const local={tier:0,result:{...raw,linesById:new Map(region.lines.map(l=>[l.sourceId,l]))}},base=other==="keflavik"?null:resolveKeflavikOptions(mappedFrom,mappedTo);if(base&&!base.ok)return base;
 const original=base?.ds??loadSnaefellsnesNetworkContext(keflavikContextRegion(undefined,mappedFrom,other,loadKeflavikRegionDataset())),ds={...original,extraPoints:[...(original.extraPoints??[]),...region.points],nameEnOverrides:{...original.nameEnOverrides,"kef-airport-route":"Keflavík Airport (KEF)"}},version=hash({base:original.version,airport:region.regionVersion}),candidates=new Map();
 if(!base){const g=assembleSnaefellsnesLegs([local]);if(!g)return {ok:false,reason:"approach_unavailable"};candidates.set("kef:keflavik:direct",g);}
 else for(const [id,g]of base.candidates){const rest={tier:null,result:{...g,slices:g.allSlices,linesById:g.combinedLinesById}},result=assembleSnaefellsnesLegs(forward?[local,rest]:[rest,local]);if(result)candidates.set(id.replace(/^keflavik:/,"kef:"),result);}
 if(!candidates.size)return {ok:false,reason:"approach_unavailable"};
 const sorted=[...candidates].sort((a,b)=>a[1].lengthM-b[1].lengthM||a[0].localeCompare(b[0])),offered=[],seen=new Set();for(const [id,g]of sorted){if(g.lengthM>sorted[0][1].lengthM+100000)continue;const fingerprint=hash(g.coordinates.map(v=>[v.x,v.y]));if(!seen.has(fingerprint)){seen.add(fingerprint);offered.push(id);}}
 return {ok:true,ds,candidates,offered,default:offered[0],datasetVersion:ds.ring.datasetVersion,snaefellsnesRegionVersion:version,kefVersion:hash({version,policy:region.policy})};
}
export function resolveKefGeometry(from,to,option,opts=resolveKefOptions(from,to)){
 if(!opts.ok)return opts;if(!isValidKefOption(option))return {ok:false,reason:"invalid_option"};if(!opts.offered.includes(option))return {ok:false,reason:"option_outside_distance_limit"};
 const g=finalizeRetainedNetworkGeometry(from,to,option,opts),other=from===ID?to:from,pointIds=g.pointIds.filter(id=>other!=="kirkjubaejarklaustur"||id!=="nupsstadur-route");return {...g,pointIds,pointChainageKm:Object.fromEntries(pointIds.map(id=>[id,g.pointChainageKm[id]])),kefVersion:opts.kefVersion,geometryId:hash({base:g.geometryId,kef:opts.kefVersion}),junctionVersion:`kef-3488-10563-boundary:${option}:v1`};
}
export function kefForecastPoints(ids,from,to){
 const other=from===ID?to:from,points=keflavikForecastPoints(ids.filter(id=>id!=="kef-airport-route"),from===ID?"keflavik":other,from===ID?other:"keflavik"),pool=new Map([...points,kefForecastPoint()].map(p=>[p.id,p]));return ids.map(id=>pool.get(id));
}
