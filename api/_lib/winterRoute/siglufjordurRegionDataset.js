import fs from "node:fs";
import crypto from "node:crypto";

export function loadSiglufjordurRegionDataset() {
  const doc = JSON.parse(fs.readFileSync(new URL("../../../server_data/winter-route-siglufjordur-region.json", import.meta.url), "utf8"));
  const vertex = doc.lines.find(l => l.sourceId === 3564)?.vertices[0], point = doc.points[0];
  if (doc.crs !== "EPSG:3057" || doc.tier !== 0 || doc.lines.length !== 30 || vertex?.x !== point.nativeX || vertex?.y !== point.nativeY) throw new Error("invalid_siglufjordur_region");
  return { ...doc, endpoint: { placeId: "siglufjordur", x: vertex.x, y: vertex.y },
    regionVersion: crypto.createHash("sha256").update(JSON.stringify(doc)).digest("hex").slice(0, 32) };
}
