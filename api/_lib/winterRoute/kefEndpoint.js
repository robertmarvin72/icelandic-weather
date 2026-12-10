// KEF airport approach, not Keflavík town or a confirmed terminal-door entrance.
import fs from "node:fs";
import crypto from "node:crypto";
import {loadKeflavikRegionDataset} from "./keflavikEndpoint.js";
export function loadKefRegionDataset(){
 const doc=JSON.parse(fs.readFileSync(new URL("../../../server_data/winter-route-kef-airport-region.json",import.meta.url),"utf8")),road=doc.lines.find(l=>l.sourceId===3488),ring=doc.lines.find(l=>l.sourceId===10563),p=doc.points[0],v=road.vertices.at(-1),a=ring.vertices[2],b=ring.vertices[4],junction=road.vertices[0];
 const dx=b.x-a.x,dy=b.y-a.y,f=((junction.x-a.x)*dx+(junction.y-a.y)*dy)/(dx*dx+dy*dy),residual=Math.hypot(junction.x-a.x-f*dx,junction.y-a.y-f*dy);
 if(doc.crs!=="EPSG:3057"||doc.tier!==0||road.objectid!==4253||road.sourceVertexCount!==11||ring.sourceVertexCount!==8||ring.vertices.length!==9||ring.sourceIndexByRuntimeVertex[3]!==null||ring.vertices[3].x!==junction.x||ring.vertices[3].y!==junction.y||!(f>0&&f<1)||residual>.005||p.sourceId!==3488||p.vertexIndex!==10||p.lat!==63.99929831||p.lon!==-22.62803395||p.nativeX!==v.x||p.nativeY!==v.y||p.nativeZ!==null)throw new Error("invalid_kef_region");
 const town=loadKeflavikRegionDataset(),existing=town.lines.find(l=>l.sourceId===3465);
 if(Math.hypot(existing.vertices.at(-1).x-ring.vertices[0].x,existing.vertices.at(-1).y-ring.vertices[0].y)>.005)throw new Error("invalid_kef_town_junction");
 return {...doc,lines:[...doc.lines,existing],endpoint:{placeId:"keflavikurflugvollur-kef",x:p.nativeX,y:p.nativeY},townEndpoint:town.endpoint,regionVersion:crypto.createHash("sha256").update(JSON.stringify({doc,existing})).digest("hex").slice(0,32)};
}
export function kefForecastPoint(){return loadKefRegionDataset().points[0];}
