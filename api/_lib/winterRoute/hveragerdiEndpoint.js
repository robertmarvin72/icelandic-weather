// #493: selected Hringvegur node 2135 END (western approach at the retained roundabout). A mid-ring node: 2135 vertex 6 equals 36807 vertex 0 literally (no snap, no new leg).
import {loadGeometryDataset} from "./geometryDataset.js";
export function hveragerdiEndpoint(ds=loadGeometryDataset()){
 const a=ds.lines.find(l=>l.sourceId===2135),b=ds.lines.find(l=>l.sourceId===36807),v=a?.vertices[6];
 if(ds.tier!==2||!b||a.vertices.length!==7||v?.x!==392703.5||v?.y!==389865.057||v.z!==34.298||b.vertices[0].x!==v.x||b.vertices[0].y!==v.y||b.vertices[0].z!==v.z)throw new Error("invalid_hveragerdi_endpoint");
 return {placeId:"hveragerdi",x:v.x,y:v.y};
}
export function hveragerdiForecastPoint(){const p=hveragerdiEndpoint();return {id:"hveragerdi-town-route",labelIs:"Hveragerði",labelEn:"Hveragerði",lat:63.99538228,lon:-21.19270972,sourceId:2135,vertexIndex:6,objectid:112,tier:2,nativeX:p.x,nativeY:p.y,nativeZ:34.298,selectionRef:"winter-route-approach-selections.json#selections.hveragerdi"};}
