// #493: selected Hringvegur node 3652 END (Hafnarvegur 99 junction). No town-road leg; not the older hofn-route point.
import {loadGeometryDataset} from "./geometryDataset.js";
export function hofnEndpoint(ds=loadGeometryDataset()){
 const v=ds.lines.find(l=>l.sourceId===3652)?.vertices[2],also=ds.lines.find(l=>l.sourceId===55362)?.vertices[0];
 if(ds.tier!==2||v?.x!==684051.542||v?.y!==425099.504||v.z!==4.209||v.x!==also?.x||v.y!==also?.y||v.z!==also?.z)throw new Error("invalid_hofn_endpoint");
 return {placeId:"hofn",x:v.x,y:v.y};
}
export function hofnForecastPoint(){const p=hofnEndpoint();return {id:"hofn-town-route",labelIs:"Höfn",labelEn:"Höfn",lat:64.2784739,lon:-15.19843537,sourceId:3652,vertexIndex:2,objectid:1138,tier:2,nativeX:p.x,nativeY:p.y,nativeZ:4.209,selectionRef:"winter-route-approach-selections.json#selections.hofn"};}
