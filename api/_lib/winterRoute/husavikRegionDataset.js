import fs from "node:fs";
import crypto from "node:crypto";
export function loadHusavikRegionDataset() {
  const doc=JSON.parse(fs.readFileSync(new URL("../../../server_data/winter-route-husavik-region.json",import.meta.url),"utf8"));
  const v=doc.lines.find(l=>l.sourceId===3093)?.vertices.at(-1),p=doc.points[0];
  if(doc.crs!=="EPSG:3057"||doc.tier!==0||doc.lines.length!==10||v?.x!==p.nativeX||v?.y!==p.nativeY||p.nativeZ!==null)throw new Error("invalid_husavik_region");
  return {...doc,endpoint:{placeId:"husavik",x:v.x,y:v.y},regionVersion:crypto.createHash("sha256").update(JSON.stringify(doc)).digest("hex").slice(0,32)};
}
