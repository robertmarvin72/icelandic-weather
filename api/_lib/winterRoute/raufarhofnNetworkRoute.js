// #493: approved3169START, existing retained49-line region, no new roads.
import crypto from "node:crypto";
import {loadKopaskerRegionDataset} from "./kopaskerRegionDataset.js";
import {isKopaskerPair,loadKopaskerNetworkRegion,composeKopaskerRetainedEndpoint} from "./kopaskerNetworkRoute.js";
import {isValidAkureyriOption} from "./akureyriNetworkRoute.js";
import {isValidHusavikOption} from "./husavikNetworkRoute.js";
import {loadSnaefellsnesNetworkContext,finalizeRetainedNetworkGeometry,snaefellsnesForecastPoints} from "./snaefellsnesNetworkRoute.js";
const hash=value=>crypto.createHash("sha256").update(JSON.stringify(value)).digest("hex").slice(0,32);
export function isRaufarhofnPair(from,to) {
 const other=from==="raufarhofn"?to:to==="raufarhofn"?from:null;
 return other==="kopasker"||isKopaskerPair("kopasker",other);
}
export function isValidRaufarhofnOption(option) {
 if(typeof option!=="string")return false;
 const [prefix,departure,approach,...suffix]=option.split(":");
 if(prefix!=="raufarhofn"||!["south874","north870"].includes(departure))return false;
 if(approach==="local")return suffix.length===0;
 if(!["kaldakinn","holasandur","coast85"].includes(approach))return false;
 const rest=suffix.join(":");return rest.startsWith("husavik:")?isValidHusavikOption(rest):isValidAkureyriOption("akureyri:"+rest);
}
export function loadRaufarhofnRegionDataset() {
 const base=loadKopaskerRegionDataset(),line=base.lines.find(l=>l.sourceId===3169),v=line.vertices[0],also=base.lines.find(l=>l.sourceId===3168).vertices.at(-1);
 if(v.x!==also.x||v.y!==also.y||line.objectid!==4028)throw new Error("invalid_raufarhofn_endpoint");
 const point={...base.points[0],id:"raufarhofn-route",labelIs:"Raufarhöfn",labelEn:"Raufarhöfn",sourceId:3169,vertexIndex:0,objectid:4028,tier:0,nativeX:v.x,nativeY:v.y,nativeZ:null,lat:66.44545468,lon:-15.94764087,idbutur:910270037,selectionRef:"winter-route-approach-selections.json#selections.raufarhofn"};
 return {...base,source:{...base.source,selectionRef:point.selectionRef,selectedSourceId:3169,selectedVertexIndex:0,endpointAlias:"3169 START = 3168 END; source Z 0 is unknown"},points:[point],endpoint:{placeId:"raufarhofn",x:v.x,y:v.y},departures:{south874:{blockedSourceId:3169},north870:{blockedSourceId:3168}},nameEnOverrides:{"raufarhofn-route":"Raufarhöfn"},regionVersion:hash({base:base.regionVersion,point})};
}
function contextRegion(approach) {
 const base=loadKopaskerNetworkRegion(approach),local=loadRaufarhofnRegionDataset();
 return {...base,points:[...base.points,...local.points],nameEnOverrides:{...base.nameEnOverrides,...local.nameEnOverrides},regionVersion:hash({base:base.regionVersion,local:local.regionVersion})};
}
export function resolveRaufarhofnOptions(from,to) {
 if(!isRaufarhofnPair(from,to))return {ok:false,reason:"unsupported_pair"};
 const region=loadRaufarhofnRegionDataset(),ds=loadSnaefellsnesNetworkContext(contextRegion()),opts=composeKopaskerRetainedEndpoint(from,to,region,ds,contextRegion);
 return {...opts,raufarhofnVersion:hash({version:ds.version,endpoint:region.endpoint})};
}
export function resolveRaufarhofnGeometry(from,to,option,opts=resolveRaufarhofnOptions(from,to)) {
 if(!opts.ok)return opts;
 if(!isValidRaufarhofnOption(option))return {ok:false,reason:"invalid_option"};
 if(!opts.offered.includes(option))return {ok:false,reason:"option_outside_distance_limit"};
 const g=finalizeRetainedNetworkGeometry(from,to,option,opts);
 return {...g,raufarhofnVersion:opts.raufarhofnVersion,geometryId:hash({base:g.geometryId,endpoint:opts.raufarhofnVersion}),junctionVersion:`raufarhofn-3169start:${option}:v1`};
}
export function raufarhofnForecastPoints(ids){return snaefellsnesForecastPoints(ids,contextRegion());}
