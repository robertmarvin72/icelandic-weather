// #493: selected 2536 END, not the old candidate at the tunnel entrance.
import {loadGeometryDataset} from "./geometryDataset.js";
export function faskrudsfjordurEndpoint(ds=loadGeometryDataset()){
 const v=ds.lines.find(l=>l.sourceId===2536)?.vertices[2],also=ds.lines.find(l=>l.sourceId===3843)?.vertices[0];
 if(ds.tier!==2||v?.x!==733763.5297||v?.y!==501861.908||v.x!==also?.x||v.y!==also?.y)throw new Error("invalid_faskrudsfjordur_endpoint");
 return {placeId:"faskrudsfjordur",x:v.x,y:v.y};
}
export function faskrudsfjordurForecastPoint(){const p=faskrudsfjordurEndpoint();return {id:"faskrudsfjordur-route",labelIs:"Fáskrúðsfjörður",labelEn:"Fáskrúðsfjörður",lat:64.93458924724804,lon:-14.051426350254996,sourceId:2536,vertexIndex:2,objectid:627,tier:2,nativeX:p.x,nativeY:p.y,nativeZ:null,selectionRef:"winter-route-approach-selections.json#selections.faskrudsfjordur"};}
