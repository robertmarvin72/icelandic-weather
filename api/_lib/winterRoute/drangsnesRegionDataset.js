// #493: retained 643/645 approach and the approved Drangsnes endpoint.
import fs from "node:fs";
import crypto from "node:crypto";

export function loadDrangsnesRegionDataset() {
  const doc = JSON.parse(fs.readFileSync(new URL("../../../server_data/winter-route-drangsnes-region.json", import.meta.url), "utf8"));
  const ids = [3245, 3185, 3890];
  if (doc.crs !== "EPSG:3057" || doc.tier !== 0 || doc.lines.length !== ids.length || !ids.every(id => doc.lines.some(l => l.sourceId === id))) {
    throw new Error("invalid_drangsnes_region");
  }
  const vertex = doc.lines.find(l => l.sourceId === 3245).vertices.at(-1);
  const end = doc.lines.find(l => l.sourceId === 3245).vertices[0];
  const point = doc.points[0];
  const middle=doc.lines.find(l=>l.sourceId===3185).vertices;
  const exit=doc.lines.find(l=>l.sourceId===3890).vertices.at(-1);
  if(end.x!==middle.at(-1).x || end.y!==middle.at(-1).y || middle[0].x!==exit.x || middle[0].y!==exit.y) throw new Error("drangsnes_chain_mismatch");
  if (vertex.x !== point.nativeX || vertex.y !== point.nativeY) {
    throw new Error("drangsnes_endpoint_mismatch");
  }
  return { ...doc, endpoint: { placeId: "drangsnes", x: vertex.x, y: vertex.y },
    regionVersion: crypto.createHash("sha256").update(JSON.stringify(doc)).digest("hex").slice(0, 32) };
}
