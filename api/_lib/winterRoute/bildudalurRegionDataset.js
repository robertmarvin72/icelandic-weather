// #493: seven retained lines, two approaches and the approved endpoint.
import fs from "node:fs";
import crypto from "node:crypto";

export function loadBildudalurRegionDataset() {
  const doc = JSON.parse(fs.readFileSync(new URL("../../../server_data/winter-route-bildudalur-region.json", import.meta.url), "utf8"));
  const ids = [2273, 2088, 3111, 34243, 2997, 2319, 2318];
  if (doc.crs !== "EPSG:3057" || doc.tier !== 0 || doc.lines.length !== ids.length || !ids.every(id => doc.lines.some(l => l.sourceId === id))) {
    throw new Error("invalid_bildudalur_region");
  }
  const vertex = doc.lines.find(l => l.sourceId === 2273).vertices[0];
  const end = doc.lines.find(l => l.sourceId === 2088).vertices.at(-1);
  const point = doc.points[0];
  const east = doc.lines.find(l => l.sourceId === 3111).vertices[0];
  if(vertex.x !== east.x || vertex.y !== east.y) throw new Error("bildudalur_fork_mismatch");
  if (vertex.x !== end.x || vertex.y !== end.y || vertex.x !== point.nativeX || vertex.y !== point.nativeY) {
    throw new Error("bildudalur_endpoint_mismatch");
  }
  return { ...doc, endpoint: { placeId: "bildudalur", x: vertex.x, y: vertex.y },
    regionVersion: crypto.createHash("sha256").update(JSON.stringify(doc)).digest("hex").slice(0, 32) };
}
