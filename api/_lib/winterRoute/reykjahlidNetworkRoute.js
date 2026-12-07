// #493: retained Reykjahlíð endpoint, with both existing Húsavík approaches.
import crypto from "node:crypto";
import {reykjahlidEndpoint,reykjahlidForecastPoint} from "./reykjahlidEndpoint.js";
import {isHusavikPair,isValidHusavikOption,composeHusavikRetainedEndpoint,loadHusavikNetworkRegion} from "./husavikNetworkRoute.js";
import {isValidAkureyriOption,composeAkureyriRetainedRingEndpoint} from "./akureyriNetworkRoute.js";
import {loadSnaefellsnesNetworkContext,finalizeRetainedNetworkGeometry,snaefellsnesForecastPoints} from "./snaefellsnesNetworkRoute.js";
const hash=value=>crypto.createHash("sha256").update(JSON.stringify(value)).digest("hex").slice(0,32);
export function isReykjahlidPair(from,to) {
 const other=from==="reykjahlid-myvatn"?to:to==="reykjahlid-myvatn"?from:null;
 return other==="husavik"||isHusavikPair("husavik",other);
}
export function isValidReykjahlidOption(option) {
 if(typeof option!=="string"||!option.startsWith("reykjahlid:"))return false;
 const suffix=option.slice(11);
 return suffix.startsWith("husavik:")?isValidHusavikOption(suffix):isValidAkureyriOption("akureyri:"+suffix);
}
function contextRegion(approach) {
 const base=loadHusavikNetworkRegion(approach),point=reykjahlidForecastPoint();
 return {...base,points:[...base.points,point],regionVersion:hash({base:base.regionVersion,point})};
}
export function resolveReykjahlidOptions(from,to) {
 if(!isReykjahlidPair(from,to))return {ok:false,reason:"unsupported_pair"};
 const ds=loadSnaefellsnesNetworkContext(contextRegion()),endpoint=reykjahlidEndpoint(ds.ring),other=from==="reykjahlid-myvatn"?to:from;
 const husavik=other==="husavik",base=husavik?composeHusavikRetainedEndpoint(from,to,ds,contextRegion,endpoint):composeAkureyriRetainedRingEndpoint(from,to,endpoint,ds,contextRegion);
 if(!base.ok)return base;
 const rename=id=>husavik?`reykjahlid:${id}`:`reykjahlid:${id.slice(9)}`;
 return {...base,candidates:new Map([...base.candidates].map(([id,g])=>[rename(id),g])),offered:base.offered.map(rename),default:base.default?rename(base.default):null,reykjahlidVersion:hash({version:ds.version,endpoint})};
}
export function resolveReykjahlidGeometry(from,to,option) {
 const opts=resolveReykjahlidOptions(from,to);if(!opts.ok)return opts;
 if(!isValidReykjahlidOption(option))return {ok:false,reason:"invalid_option"};
 if(!opts.offered.includes(option))return {ok:false,reason:"option_outside_distance_limit"};
 const g=finalizeRetainedNetworkGeometry(from,to,option,opts);
 return {...g,reykjahlidVersion:opts.reykjahlidVersion,geometryId:hash({base:g.geometryId,endpoint:opts.reykjahlidVersion}),junctionVersion:`reykjahlid-3566v0:${option}:v1`};
}
export function reykjahlidForecastPoints(ids){return snaefellsnesForecastPoints(ids,contextRegion());}

export {contextRegion as loadReykjahlidNetworkRegion};
