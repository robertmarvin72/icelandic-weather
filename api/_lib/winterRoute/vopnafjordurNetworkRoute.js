// #493: selected3707END = retained3182START =3671END; no new roads.
import crypto from "node:crypto";
import {loadKopaskerRegionDataset} from "./kopaskerRegionDataset.js";
import {isThorshofnPair,loadThorshofnNetworkRegion,composeThorshofnRetainedEndpoint} from "./thorshofnNetworkRoute.js";
import {isValidAkureyriOption} from "./akureyriNetworkRoute.js";
import {isValidHusavikOption} from "./husavikNetworkRoute.js";
import {loadSnaefellsnesNetworkContext,finalizeRetainedNetworkGeometry,snaefellsnesForecastPoints} from "./snaefellsnesNetworkRoute.js";
const hash=value=>crypto.createHash("sha256").update(JSON.stringify(value)).digest("hex").slice(0,32);
export function isVopnafjordurPair(from,to) {
 const other=from==="vopnafjordur"?to:to==="vopnafjordur"?from:null;
 return other==="thorshofn"||isThorshofnPair("thorshofn",other);
}
export function isValidVopnafjordurOption(option) {
 if(typeof option!=="string")return false;
 let [prefix,departure,approach,...suffix]=option.split(":");
 if(prefix!=="vopnafjordur"||!["north85","south85"].includes(departure))return false;
 if(approach==="melrakkasletta"){if(departure!=="north85")return false;approach=suffix.shift();}
 if(approach==="local")return suffix.length===1&&["south85","north870"].includes(suffix[0]);
 if(!["kaldakinn","holasandur","coast85"].includes(approach))return false;
 if(suffix[0]==="local-ring")return suffix.length===4&&["south874","north870","south870","west85","east85"].includes(suffix[1])&&["kaldakinn","holasandur","coast85"].includes(suffix[2])&&["uncut","n-cut"].includes(suffix[3]);
 const rest=suffix.join(":");return rest.startsWith("husavik:")?isValidHusavikOption(rest):isValidAkureyriOption("akureyri:"+rest);
}
export function loadVopnafjordurRegionDataset() {
 const base=loadKopaskerRegionDataset(),line=base.lines.find(l=>l.sourceId===3182),v=line.vertices[0],also=base.lines.find(l=>l.sourceId===3671).vertices.at(-1);
 if(v.x!==also.x||v.y!==also.y||v.z!==32.8899||v.z!==also.z||line.objectid!==3871)throw new Error("invalid_vopnafjordur_endpoint");
 const point={...base.points[0],id:"vopnafjordur-route",labelIs:"Vopnafjörður",labelEn:"Vopnafjörður",sourceId:3182,vertexIndex:0,objectid:3871,tier:0,nativeX:v.x,nativeY:v.y,nativeZ:v.z,lat:65.7641206,lon:-14.82399559,idbutur:910410037,selectionRef:"winter-route-approach-selections.json#selections.vopnafjordur"};
 return {...base,source:{...base.source,selectionRef:point.selectionRef,selectedSourceId:3707,selectedVertexIndex:4,endpointAlias:"3707 END = 3182 START = 3671 END"},points:[point],endpoint:{placeId:"vopnafjordur",x:v.x,y:v.y},departures:{north85:{blockedSourceId:3182},south85:{blockedSourceId:3671}},nameEnOverrides:{"vopnafjordur-route":"Vopnafjörður"},regionVersion:hash({base:base.regionVersion,point})};
}
function contextRegion(approach) {
 const base=loadThorshofnNetworkRegion(approach),local=loadVopnafjordurRegionDataset();
 return {...base,points:[...base.points,...local.points],nameEnOverrides:{...base.nameEnOverrides,...local.nameEnOverrides},regionVersion:hash({base:base.regionVersion,local:local.regionVersion})};
}
export function resolveVopnafjordurOptions(from,to) {
 if(!isVopnafjordurPair(from,to))return {ok:false,reason:"unsupported_pair"};
 const region=loadVopnafjordurRegionDataset(),ds=loadSnaefellsnesNetworkContext(contextRegion()),opts=composeThorshofnRetainedEndpoint(from,to,region,ds,contextRegion);
 return {...opts,vopnafjordurVersion:hash({version:ds.version,endpoint:region.endpoint})};
}
export function resolveVopnafjordurGeometry(from,to,option,opts=resolveVopnafjordurOptions(from,to)) {
 if(!opts.ok)return opts;
 if(!isValidVopnafjordurOption(option))return {ok:false,reason:"invalid_option"};
 if(!opts.offered.includes(option))return {ok:false,reason:"option_outside_distance_limit"};
 const g=finalizeRetainedNetworkGeometry(from,to,option,opts);
 return {...g,vopnafjordurVersion:opts.vopnafjordurVersion,geometryId:hash({base:g.geometryId,endpoint:opts.vopnafjordurVersion}),junctionVersion:`vopnafjordur-3182start:${option}:v1`};
}
export function vopnafjordurForecastPoints(ids){return snaefellsnesForecastPoints(ids,contextRegion());}

export {contextRegion as loadVopnafjordurNetworkRegion};
