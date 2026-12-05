// #493: retained 606/607 approach and the approved Reykhólar endpoint.
import fs from "node:fs";
import crypto from "node:crypto";

export function loadReykholarRegionDataset() {
  const doc = JSON.parse(fs.readFileSync(new URL("../../../server_data/winter-route-reykholar-region.json", import.meta.url), "utf8"));
  const ids = [2662, 2035, 2973];
  if (doc.crs !== "EPSG:3057" || doc.tier !== 0 || doc.lines.length !== ids.length || !ids.every(id => doc.lines.some(l => l.sourceId === id))) {
    throw new Error("invalid_reykholar_region");
  }
  const vertex = doc.lines.find(l => l.sourceId === 2662).vertices.at(-1);
  const end = doc.lines.find(l => l.sourceId === 2662).vertices[0];
  const point = doc.points[0];
  const middle=doc.lines.find(l=>l.sourceId===2035).vertices;
  const exit=doc.lines.find(l=>l.sourceId===2973).vertices.at(-1);
  if(end.x!==middle.at(-1).x || end.y!==middle.at(-1).y || middle[0].x!==exit.x || middle[0].y!==exit.y) throw new Error("reykholar_chain_mismatch");
  if (vertex.x !== point.nativeX || vertex.y !== point.nativeY) {
    throw new Error("reykholar_endpoint_mismatch");
  }
  return { ...doc, endpoint: { placeId: "reykholar", x: vertex.x, y: vertex.y },
    regionVersion: crypto.createHash("sha256").update(JSON.stringify(doc)).digest("hex").slice(0, 32) };
}
