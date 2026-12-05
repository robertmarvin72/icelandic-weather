// #493: five approach pieces plus the retained, approved endpoint line.
import fs from "node:fs";
import crypto from "node:crypto";

export function loadBolungarvikRegionDataset() {
  const doc = JSON.parse(fs.readFileSync(new URL("../../../server_data/winter-route-bolungarvik-region.json", import.meta.url), "utf8"));
  const ids = [2215, 2216, 3844, 3846, 25603, 25602];
  if (doc.crs !== "EPSG:3057" || doc.tier !== 0 || doc.lines.length !== ids.length || !ids.every(id => doc.lines.some(l => l.sourceId === id))) {
    throw new Error("invalid_bolungarvik_region");
  }
  const vertex = doc.lines.find(l => l.sourceId === 2215).vertices[0];
  const end = doc.lines.find(l => l.sourceId === 2216).vertices.at(-1);
  const point = doc.points[0];
  if (vertex.x !== end.x || vertex.y !== end.y || vertex.x !== point.nativeX || vertex.y !== point.nativeY) {
    throw new Error("bolungarvik_endpoint_mismatch");
  }
  return { ...doc, endpoint: { placeId: "bolungarvik", x: vertex.x, y: vertex.y },
    regionVersion: crypto.createHash("sha256").update(JSON.stringify(doc)).digest("hex").slice(0, 32) };
}
