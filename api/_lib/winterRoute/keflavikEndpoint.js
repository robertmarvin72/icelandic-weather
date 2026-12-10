// #493: owner-selected Keflavík town approach, distinct from KEF.
import fs from "node:fs";
import crypto from "node:crypto";
export function loadKeflavikRegionDataset(){
 const doc=JSON.parse(fs.readFileSync(new URL("../../../server_data/winter-route-keflavik-region.json",import.meta.url),"utf8")),p=doc.points[0],l=doc.lines.find(l=>l.sourceId===25926),gap=doc.lines.find(l=>l.evidenceRef==="owner-authorized:keflavik-10285end-10288end");
 if(doc.crs!=="EPSG:3057"||doc.tier!==0||p.sourceId!==25926||p.vertexIndex!==0||p.objectid!==3341||p.lat!==63.99694042||p.lon!==-22.58882575||p.nativeZ!==null||l.vertices[0].x!==p.nativeX||l.vertices[0].y!==p.nativeY||!gap||Math.abs(Math.hypot(gap.vertices[0].x-gap.vertices[1].x,gap.vertices[0].y-gap.vertices[1].y)-29.446543090811886)>.001||doc.policy.rules.find(r=>r.sourceId===10288)?.direction!=="reverse")throw new Error("invalid_keflavik_region");
 return {...doc,endpoint:{placeId:"keflavik",x:p.nativeX,y:p.nativeY},regionVersion:crypto.createHash("sha256").update(JSON.stringify(doc)).digest("hex").slice(0,32)};
}
export function keflavikForecastPoint(){return loadKeflavikRegionDataset().points[0];}
