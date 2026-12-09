// #493: selected Hringvegur node 2313 END (Hringvegur/Klausturvegur at the 1/205 roundabout). The ring already links it to 2409 through retained line 8675
// (no snap/bridge); not the older nupsstadur-route/kirkjubaejarklaustur-route points.
import {loadGeometryDataset} from "./geometryDataset.js";
const same=(a,b)=>a&&b&&a.x===b.x&&a.y===b.y;
export function kirkjubaejarklausturEndpoint(ds=loadGeometryDataset()){
 const a=ds.lines.find(l=>l.sourceId===2313),loop=ds.lines.find(l=>l.sourceId===8675),next=ds.lines.find(l=>l.sourceId===2409),v=a?.vertices[6];
 if(ds.tier!==2||a.vertices.length!==7||v?.x!==547336.4823||v?.y!==365988.029||v.z!==24.2||!loop||!next
  ||!same(a.vertices[4],loop.vertices[0])||!same(a.vertices[5],loop.vertices[1])||!same(loop.vertices[2],next.vertices[0])||!same(loop.vertices[3],next.vertices[1]))throw new Error("invalid_kirkjubaejarklaustur_endpoint");
 return {placeId:"kirkjubaejarklaustur",x:v.x,y:v.y};
}
export function kirkjubaejarklausturForecastPoint(){const p=kirkjubaejarklausturEndpoint();return {id:"kirkjubaejarklaustur-town-route",labelIs:"Kirkjubæjarklaustur",labelEn:"Kirkjubæjarklaustur",lat:63.79468083177732,lon:-18.039733574570896,sourceId:2313,vertexIndex:6,objectid:1070,tier:2,nativeX:p.x,nativeY:p.y,nativeZ:24.2,selectionRef:"winter-route-approach-selections.json#selections.kirkjubaejarklaustur"};}
