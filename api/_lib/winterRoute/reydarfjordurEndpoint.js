// #493: selected R1 junction, with the retained tier0 precision alias on local pairs.
import {loadGeometryDataset} from "./geometryDataset.js";
import {loadNeskaupstadurRegionDataset} from "./neskaupstadurNetworkRoute.js";
export function reydarfjordurEndpoint(ds=loadGeometryDataset()){
 const v=ds.lines.find(l=>l.sourceId===2553)?.vertices[0],also=ds.lines.find(l=>l.sourceId===2813)?.vertices.at(-1);
 if(ds.tier!==2||v?.x!==722850.6187||v?.y!==511691.77||v.x!==also?.x||v.y!==also?.y)throw new Error("invalid_reydarfjordur_endpoint");
 return {placeId:"reydarfjordur",x:v.x,y:v.y};
}
export function reydarfjordurForecastPoint(localOnly=false){
 const ring=reydarfjordurEndpoint(),local=localOnly?loadNeskaupstadurRegionDataset().junction:null;
 if(local&&Math.hypot(local.x-ring.x,local.y-ring.y)>.005)throw new Error("reydarfjordur_local_junction_gap");
 return {id:"reydarfjordur-route",labelIs:"Reyðarfjörður",labelEn:"Reyðarfjörður",
  lat:localOnly?65.02999393:65.02999390726326,lon:localOnly?-14.26600882:-14.266008824536579,
  sourceId:localOnly?2812:2553,vertexIndex:0,objectid:localOnly?3563:556,tier:localOnly?0:2,
  nativeX:local?.x??ring.x,nativeY:local?.y??ring.y,nativeZ:null,
  selectionRef:"winter-route-approach-selections.json#selections.reydarfjordur"};
}
