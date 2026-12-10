// Retained selected Grindavík approach; geometry support never asserts open access.
import fs from "node:fs";
import crypto from "node:crypto";
export function loadGrindavikRegionDataset(){
 const doc=JSON.parse(fs.readFileSync(new URL("../../../server_data/winter-route-grindavik-region.json",import.meta.url),"utf8")),p=doc.points[0],road=doc.lines.find(l=>l.sourceId===53459),alias=doc.lines.find(l=>l.sourceId===2972)?.vertices.at(-1),v=road.vertices[0],rules=new Map(doc.policy.rules.map(r=>[r.sourceId,r]));
 if(doc.crs!=="EPSG:3057"||doc.tier!==0||road.objectid!==4601||p.sourceId!==53459||p.vertexIndex!==0||p.lat!==63.85083976||p.lon!==-22.43242783||p.nativeZ!==null||p.nativeX!==v.x||p.nativeY!==v.y||alias?.x!==v.x||alias?.y!==v.y||rules.get(28163)?.direction!=="reverse"||[28164,27844,27845,27843,28162].some(id=>rules.get(id)?.direction!=="forward"))throw new Error("invalid_grindavik_region");
 for(const path of Object.values(doc.paths))for(const s of path){if(s.sourceId===51203&&Math.min(s.fromIndex,s.toIndex)<5&&Math.max(s.fromIndex,s.toIndex)>3)throw new Error("grindavik_circle_overlap_not_permitted");}
 return {...doc,endpoint:{placeId:"grindavik",x:p.nativeX,y:p.nativeY},regionVersion:crypto.createHash("sha256").update(JSON.stringify(doc)).digest("hex").slice(0,32)};
}
export function grindavikForecastPoint(){return loadGrindavikRegionDataset().points[0];}
