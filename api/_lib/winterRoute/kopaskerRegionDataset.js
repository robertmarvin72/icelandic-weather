import fs from "node:fs";
import crypto from "node:crypto";
import {loadHusavikRegionDataset} from "./husavikRegionDataset.js";
export function loadKopaskerRegionDataset() {
 const doc=JSON.parse(fs.readFileSync(new URL("../../../server_data/winter-route-kopasker-region.json",import.meta.url),"utf8")),base=loadHusavikRegionDataset();
 const v=doc.lines.find(l=>l.sourceId===3706)?.vertices.at(-1),north=doc.lines.find(l=>l.sourceId===2443)?.vertices[0],p=doc.points[0];
 if(doc.crs!=="EPSG:3057"||doc.tier!==0||doc.lines.length!==39||v?.x!==p.nativeX||v?.y!==p.nativeY||v.x!==north?.x||v.y!==north?.y||p.nativeZ!==null)throw new Error("invalid_kopasker_region");
 return {...doc,newLines:doc.lines,lines:[...base.lines,...doc.lines],endpoint:{placeId:"kopasker",x:v.x,y:v.y},regionVersion:crypto.createHash("sha256").update(JSON.stringify({base:base.regionVersion,doc})).digest("hex").slice(0,32)};
}
