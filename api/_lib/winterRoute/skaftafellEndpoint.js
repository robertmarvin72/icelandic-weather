// #493: selected Hringvegur node 3513 END (Skaftafellsvegur junction). A mid-ring node: 3513 vertex 2 equals 3514 vertex 0 literally (no snap, no new leg).
import {loadGeometryDataset} from "./geometryDataset.js";
export function skaftafellEndpoint(ds=loadGeometryDataset()){
 const a=ds.lines.find(l=>l.sourceId===3513),b=ds.lines.find(l=>l.sourceId===3514),v=a?.vertices[2];
 if(ds.tier!==2||!b||a.vertices.length!==3||v?.x!==600573.7864||v?.y!==390763.984||v.z!==79.4656||b.vertices[0].x!==v.x||b.vertices[0].y!==v.y||b.vertices[0].z!==v.z)throw new Error("invalid_skaftafell_endpoint");
 return {placeId:"skaftafell",x:v.x,y:v.y};
}
export function skaftafellForecastPoint(){const p=skaftafellEndpoint();return {id:"skaftafell-town-route",labelIs:"Skaftafell",labelEn:"Skaftafell",lat:64.00546696040198,lon:-16.943978236220662,sourceId:3513,vertexIndex:2,objectid:991,tier:2,nativeX:p.x,nativeY:p.y,nativeZ:79.4656,selectionRef:"winter-route-approach-selections.json#selections.skaftafell"};}
