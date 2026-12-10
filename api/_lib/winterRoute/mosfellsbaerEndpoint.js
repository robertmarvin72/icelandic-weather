// #493: selected Road36 2469END is the literal WGS84 alias of R1 roundabout2489START.
import {loadGeometryDataset} from "./geometryDataset.js";
export function mosfellsbaerEndpoint(ds=loadGeometryDataset()){
 const line=ds.lines.find(l=>l.sourceId===2489),v=line?.vertices[0],end=line?.vertices.at(-1);
 if(ds.tier!==2||line?.vertices.length!==6||v?.x!==369893.94||v?.y!==410897.719||v?.z!==0||end?.x!==v.x||end?.y!==v.y||end?.z!==0)throw new Error("invalid_mosfellsbaer_endpoint");
 return {placeId:"mosfellsbaer",x:v.x,y:v.y};
}
export function mosfellsbaerForecastPoint(){const p=mosfellsbaerEndpoint();return {id:"mosfellsbaer-town-route",labelIs:"Mosfellsbær",labelEn:"Mosfellsbær",lat:64.17602806,lon:-21.67652824,sourceId:2489,vertexIndex:0,objectid:422,tier:2,nativeX:p.x,nativeY:p.y,nativeZ:null,selectionRef:"winter-route-approach-selections.json#selections.mosfellsbaer"};}
