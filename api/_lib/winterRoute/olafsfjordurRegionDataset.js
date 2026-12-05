import fs from "node:fs";
import crypto from "node:crypto";
import { loadSiglufjordurRegionDataset } from "./siglufjordurRegionDataset.js";

export function loadOlafsfjordurRegionDataset() {
  const doc = JSON.parse(fs.readFileSync(new URL("../../../server_data/winter-route-olafsfjordur-region.json", import.meta.url), "utf8"));
  const base = loadSiglufjordurRegionDataset(), line = doc.lines[0], point = doc.points[0];
  const join = base.lines.find(l => l.sourceId === 3565).vertices[4], vertex = line?.vertices[1];
  if (doc.crs !== "EPSG:3057" || doc.tier !== 0 || doc.lines.length !== 1 || line.sourceId !== 15361 ||
      line.vertices[0].x !== join.x || line.vertices[0].y !== join.y || vertex?.x !== point.nativeX || vertex?.y !== point.nativeY) throw new Error("invalid_olafsfjordur_region");
  return { ...doc, lines: [...base.lines, line], points: [...base.points, ...doc.points], approaches: base.approaches,
    endpoint: { placeId: "olafsfjordur", x: vertex.x, y: vertex.y },
    regionVersion: crypto.createHash("sha256").update(JSON.stringify({ base: base.regionVersion, doc })).digest("hex").slice(0, 32) };
}
