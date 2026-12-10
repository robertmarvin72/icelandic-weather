// #493: selected Hringvegur node 3593 END (Hvolsvegur junction). A mid-ring node: 3593 vertex 1 equals 3643 vertex 0 literally (no snap, no new leg).
import {loadGeometryDataset} from "./geometryDataset.js";
export function hvolsvollurEndpoint(ds=loadGeometryDataset()){
 const a=ds.lines.find(l=>l.sourceId===3593),b=ds.lines.find(l=>l.sourceId===3643),v=a?.vertices[1];
 if(ds.tier!==2||!b||a.vertices.length!==2||v?.x!==439003.2622||v?.y!==361386.4806||v.z!==31.488||b.vertices[0].x!==v.x||b.vertices[0].y!==v.y||b.vertices[0].z!==v.z)throw new Error("invalid_hvolsvollur_endpoint");
 return {placeId:"hvolsvollur",x:v.x,y:v.y};
}
export function hvolsvollurForecastPoint(){const p=hvolsvollurEndpoint();return {id:"hvolsvollur-town-route",labelIs:"Hvolsvöllur",labelEn:"Hvolsvöllur",lat:63.75128586,lon:-20.23549109,sourceId:3593,vertexIndex:1,objectid:912,tier:2,nativeX:p.x,nativeY:p.y,nativeZ:31.488,selectionRef:"winter-route-approach-selections.json#selections.hvolsvollur"};}
