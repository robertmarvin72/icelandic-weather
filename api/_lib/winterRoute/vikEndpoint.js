// #493: selected Hringvegur node 3849 START (Vík), the internal junction of 3849/23041 within IDBUTUR 801100037. A mid-ring node: 3849 vertex 0 equals 23041's last vertex literally in XY (no snap, no new leg).
// This is NOT the end of the legacy fixed route raudavatn-vik (segments.js), which continues east along 23041 (610.09 m in the tier-2 ring chord, 622.58 m in the tier-0 owner polyline, "about 629 m" in the retained south-connections note). The legacy route and its P6 point stay untouched.
import {loadGeometryDataset} from "./geometryDataset.js";
export const VIK_WGS84={lat:63.41782798,lon:-19.00028197};
export function vikEndpoint(ds=loadGeometryDataset()){
 const a=ds.lines.find(l=>l.sourceId===3849),b=ds.lines.find(l=>l.sourceId===23041),v=a?.vertices[0],w=b?.vertices.at(-1);
 // 3849 vertex 0 carries the real native height (6.3938 m); 23041 is a Z0 placeholder line, so only X/Y are compared with it.
 if(ds.tier!==2||!b||a.vertices.length!==2||b.vertices.length!==2||a.idbutur!==801100037||b.idbutur!==801100037||v?.x!==499985.9121||v?.y!==323611.5093||v.z!==6.3938||w?.x!==v.x||w?.y!==v.y)throw new Error("invalid_vik_endpoint");
 return {placeId:"vik",x:v.x,y:v.y};
}
// End of the final road piece of the legacy fixed route (23041 vertex 0); only used to document and test the difference from the general Vík point.
export function vikLegacyFixedRouteEnd(ds=loadGeometryDataset()){const v=ds.lines.find(l=>l.sourceId===23041)?.vertices[0];if(!v)throw new Error("invalid_vik_legacy_end");return {x:v.x,y:v.y};}
export function vikForecastPoint(){const p=vikEndpoint();return {id:"vik-town-route",labelIs:"Vík",labelEn:"Vík",lat:VIK_WGS84.lat,lon:VIK_WGS84.lon,sourceId:3849,vertexIndex:0,objectid:1257,tier:2,nativeX:p.x,nativeY:p.y,nativeZ:6.3938,selectionRef:"winter-route-approach-selections.json#selections.vik"};}
