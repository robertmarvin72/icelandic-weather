// #493: owner-approved3508END=3259START, existing retained49-line region, no new roads.
import crypto from "node:crypto";
import {loadKopaskerRegionDataset} from "./kopaskerRegionDataset.js";
import {loadKopaskerNetworkRegion} from "./kopaskerNetworkRoute.js";
import {isValidAkureyriOption,composeAkureyriRetainedRingEndpoint} from "./akureyriNetworkRoute.js";
import {isValidHusavikOption,composeHusavikRetainedEndpoint} from "./husavikNetworkRoute.js";
import {loadSnaefellsnesNetworkContext,assembleSnaefellsnesLegs,finalizeRetainedNetworkGeometry,snaefellsnesForecastPoints} from "./snaefellsnesNetworkRoute.js";
import {isRaufarhofnPair,loadRaufarhofnRegionDataset} from "./raufarhofnNetworkRoute.js";
import {loadHusavikRegionDataset} from "./husavikRegionDataset.js";
import {composeGeometryPath} from "./geometryComposition.js";
import {composeSouthViaNCut,composeNorthViaNCut} from "./ringNCutOption.js";
import {reykjahlidEndpoint} from "./reykjahlidEndpoint.js";
const hash=value=>crypto.createHash("sha256").update(JSON.stringify(value)).digest("hex").slice(0,32);
export function isThorshofnPair(from,to) {
 const other=from==="thorshofn"?to:to==="thorshofn"?from:null;
 return other==="raufarhofn"||isRaufarhofnPair("raufarhofn",other);
}
export function isValidThorshofnOption(option) {
 if(typeof option!=="string")return false;
 let [prefix,departure,approach,...suffix]=option.split(":");
 if(prefix!=="thorshofn"||!["west85","east85"].includes(departure))return false;
 if(approach==="melrakkasletta"){if(departure!=="west85")return false;approach=suffix.shift();}
 if(approach==="local")return suffix.length===1&&["south85","north870"].includes(suffix[0]);
 if(!["kaldakinn","holasandur","coast85"].includes(approach))return false;
 if(suffix[0]==="local-ring")return suffix.length===4&&["south874","north870","south870"].includes(suffix[1])&&["kaldakinn","holasandur","coast85"].includes(suffix[2])&&["uncut","n-cut"].includes(suffix[3]);
 const rest=suffix.join(":");return rest.startsWith("husavik:")?isValidHusavikOption(rest):isValidAkureyriOption("akureyri:"+rest);
}
export function loadThorshofnRegionDataset() {
 const base=loadKopaskerRegionDataset(),line=base.lines.find(l=>l.sourceId===3508),v=line.vertices.at(-1),also=base.lines.find(l=>l.sourceId===3259).vertices[0];
 if(v.x!==also.x||v.y!==also.y||line.objectid!==4030)throw new Error("invalid_thorshofn_endpoint");
 const point={...base.points[0],id:"thorshofn-route",labelIs:"Þórshöfn",labelEn:"Þórshöfn",sourceId:3508,vertexIndex:23,objectid:4030,tier:0,nativeX:v.x,nativeY:v.y,nativeZ:null,lat:66.19231148,lon:-15.32679644,idbutur:910180037,selectionRef:"winter-route-approach-selections.json#selections.thorshofn"};
 return {...base,source:{...base.source,selectionRef:point.selectionRef,selectedSourceId:3508,selectedVertexIndex:23,endpointAlias:"3508 END = 3259 START; source Z 0 is unknown"},points:[point],endpoint:{placeId:"thorshofn",x:v.x,y:v.y},departures:{west85:{blockedSourceId:3259},east85:{blockedSourceId:3508}},nameEnOverrides:{"thorshofn-route":"Þórshöfn"},regionVersion:hash({base:base.regionVersion,point})};
}
function contextRegion(approach) {
 const base=loadKopaskerNetworkRegion(approach),raufarhofn=loadRaufarhofnRegionDataset(),local=loadThorshofnRegionDataset();
 return {...base,points:[...base.points,...raufarhofn.points,...local.points],nameEnOverrides:{...base.nameEnOverrides,...local.nameEnOverrides},regionVersion:hash({base:base.regionVersion,raufarhofn:raufarhofn.regionVersion,local:local.regionVersion})};
}
function leg(region,blocked,from,to) {
 const lines=region.lines.filter(l=>!blocked.includes(l.sourceId)),path=composeGeometryPath({crs:region.crs,tier:0,lines,from,to});
 return path.status==="geometry_only"?{tier:0,result:{...path,linesById:new Map(lines.map(l=>[l.sourceId,l]))}}:null;
}
function localLegs(region,blocked,from,to) {
 const result=[],seen=new Set();
 // One retained cycle: cut either the Hólaheiði or Melrakkaslétta arc.
 // Endpoint-adjacent cuts also retain both ways into Kópasker/Raufarhöfn.
 for(const cut of [null,3260,3168,3169,3706,2443]){const l=leg(region,[...blocked,cut],from,to);if(!l)continue;const key=hash(l.result.slices.map(s=>[s.sourceId,s.fromIndex,s.toIndex]));if(!seen.has(key)){seen.add(key);result.push(l);}}
 return result;
}
function junctions(region,ring) {
 return Object.entries(region.approaches).map(([name,a])=>{
 const local=region.lines.find(l=>l.sourceId===a.sourceId).vertices[a.vertexIndex],r=ring.lines.find(l=>l.sourceId===a.ringSourceId).vertices[a.ringVertexIndex],also=ring.lines.find(l=>l.sourceId===a.alsoRingSourceId).vertices[a.alsoRingVertexIndex];
 if(r.x!==also.x||r.y!==also.y||Math.hypot(local.x-r.x,local.y-r.y)>.005)throw new Error("thorshofn_junction_gap");
 return {name,local,ring:r};
 });
}
export function composeThorshofnRetainedEndpoint(from,to,region,ds,contextForApproach,retainedRingTarget=null) {
 const prefix=region.endpoint.placeId,forward=from===prefix,other=forward?to:from,candidates=new Map(),js=junctions(region,ds.ring);
 const target=other==="thorshofn"?loadThorshofnRegionDataset():other==="raufarhofn"?loadRaufarhofnRegionDataset():other==="kopasker"?loadKopaskerRegionDataset():other==="husavik"?loadHusavikRegionDataset():null;
 for(const [departure,d]of Object.entries(region.departures)){
  if(target){
   for(const l of localLegs(region,[d.blockedSourceId],forward?region.endpoint:target.endpoint,forward?target.endpoint:region.endpoint)){
    const g=assembleSnaefellsnesLegs([l]);if(g)candidates.set(`${prefix}:${departure}:local:${g.allSlices.some(s=>s.sourceId===2443)?"north870":"south85"}`,g);
   }
  }
  for(const j of js){
   for(const l of localLegs(region,[d.blockedSourceId],forward?region.endpoint:j.local,forward?j.local:region.endpoint)){
   const sourceSlices=l.result.slices,north=sourceSlices.some(s=>s.sourceId===3169)&&sourceSlices.some(s=>s.sourceId===2443),optionPrefix=`${prefix}:${departure}:${north?"melrakkasletta:":""}${j.name}`;
   if(other==="kopasker"||other==="raufarhofn"||other==="thorshofn"){
    // Measure all ring detours as well as the direct local chains.
    for(const [td,tRule]of Object.entries(target.departures))for(const tj of js){
     const tl=leg(region,[tRule.blockedSourceId],forward?tj.local:target.endpoint,forward?target.endpoint:tj.local);if(!tl)continue;
     for(const [policy,fn]of [["uncut",composeSouthViaNCut],["n-cut",composeNorthViaNCut]]){
      const rg=fn(forward?j.ring:tj.ring,forward?tj.ring:j.ring,ds.ring);if(rg.status!=="geometry_only")continue;
      const rl={tier:2,result:rg},g=assembleSnaefellsnesLegs(forward?[l,rl,tl]:[tl,rl,l]);
      if(g)candidates.set(`${optionPrefix}:local-ring:${td}:${tj.name}:${policy}`,g);
     }
    }
    continue;
   }
   if(retainedRingTarget){
    for(const [policy,fn]of [["uncut",composeSouthViaNCut],["n-cut",composeNorthViaNCut]]){
     const raw=fn(forward?j.ring:retainedRingTarget,forward?retainedRingTarget:j.ring,ds.ring);
     if(raw.status!=="geometry_only")continue;
     const ringLeg={tier:2,result:raw},g=assembleSnaefellsnesLegs(forward?[l,ringLeg]:[ringLeg,l]);
     if(g)candidates.set(`${optionPrefix}:${policy}`,g);
    }
    continue;
   }
   const endpoint={placeId:prefix,x:j.ring.x,y:j.ring.y};
   const base=other==="husavik"?composeHusavikRetainedEndpoint(from,to,ds,contextForApproach,endpoint):composeAkureyriRetainedRingEndpoint(from,to,endpoint,ds,contextForApproach,other==="reykjahlid-myvatn"?reykjahlidEndpoint(ds.ring):null);
   if(!base.ok)return base;
   for(const [id,g]of base.candidates){const remaining={tier:null,result:{...g,slices:g.allSlices,linesById:g.combinedLinesById}},joined=assembleSnaefellsnesLegs(forward?[l,remaining]:[remaining,l]);
    if(joined)candidates.set(`${optionPrefix}:${other==="husavik"?id:id.slice(9)}`,joined);
   }
   }
  }
 }
 const sorted=[...candidates].sort((a,b)=>a[1].lengthM-b[1].lengthM||a[0].localeCompare(b[0])),offered=[],seen=new Set();
 for(const [id,g]of sorted){if(g.lengthM>sorted[0][1].lengthM+100000)continue;const fingerprint=hash(g.coordinates.map(v=>[v.x,v.y]));if(!seen.has(fingerprint)){seen.add(fingerprint);offered.push(id);}}
 return {ok:true,ds,candidates,offered,default:offered[0]??null,datasetVersion:ds.ring.datasetVersion,snaefellsnesRegionVersion:ds.version};
}
export function resolveThorshofnOptions(from,to) {
 if(!isThorshofnPair(from,to))return {ok:false,reason:"unsupported_pair"};
 const region=loadThorshofnRegionDataset(),ds=loadSnaefellsnesNetworkContext(contextRegion()),opts=composeThorshofnRetainedEndpoint(from,to,region,ds,contextRegion);
 return {...opts,thorshofnVersion:hash({version:ds.version,endpoint:region.endpoint})};
}
export function resolveThorshofnGeometry(from,to,option,opts=resolveThorshofnOptions(from,to)) {
 if(!opts.ok)return opts;
 if(!isValidThorshofnOption(option))return {ok:false,reason:"invalid_option"};
 if(!opts.offered.includes(option))return {ok:false,reason:"option_outside_distance_limit"};
 const g=finalizeRetainedNetworkGeometry(from,to,option,opts);
 return {...g,thorshofnVersion:opts.thorshofnVersion,geometryId:hash({base:g.geometryId,endpoint:opts.thorshofnVersion}),junctionVersion:`thorshofn-3508end:${option}:v1`};
}
export function thorshofnForecastPoints(ids){return snaefellsnesForecastPoints(ids,contextRegion());}

export {contextRegion as loadThorshofnNetworkRegion};
