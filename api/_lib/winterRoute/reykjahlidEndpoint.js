// #493: selected native 3566 START, already retained in the ring dataset.
import {loadGeometryDataset} from "./geometryDataset.js";
export function reykjahlidEndpoint(ds=loadGeometryDataset()) {
 const a=ds.lines.find(l=>l.sourceId===3566)?.vertices[0],b=ds.lines.find(l=>l.sourceId===1909)?.vertices[2];
 if(ds.tier!==2||!a||a.x!==b?.x||a.y!==b?.y)throw new Error("invalid_reykjahlid_endpoint");
 return {placeId:"reykjahlid-myvatn",x:a.x,y:a.y};
}
export function reykjahlidForecastPoint() {
 const ds=loadGeometryDataset(),p=reykjahlidEndpoint(ds),v=ds.lines.find(l=>l.sourceId===3566).vertices[0];
 return {id:"reykjahlid-route",labelIs:"Reykjahlíð (Mývatn)",labelEn:"Reykjahlíð (Mývatn)",lat:65.63990944593598,lon:-16.910730687949837,sourceId:3566,vertexIndex:0,tier:2,objectid:1220,nativeX:p.x,nativeY:p.y,nativeZ:v.z,selectionRef:"winter-route-approach-selections.json#selections.reykjahlid-myvatn"};
}
