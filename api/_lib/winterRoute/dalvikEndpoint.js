// #493: approved point is already a literal vertex in the retained tier0 data.
import { loadSiglufjordurRegionDataset } from "./siglufjordurRegionDataset.js";

export function dalvikEndpoint(region = loadSiglufjordurRegionDataset()) {
  const vertex = region.lines.find(l => l.sourceId === 3567)?.vertices[0];
  const other = region.lines.find(l => l.sourceId === 3501)?.vertices.at(-1);
  if (region.tier !== 0 || !vertex || vertex.x !== other?.x || vertex.y !== other?.y) throw new Error("invalid_dalvik_endpoint");
  return { placeId: "dalvik", x: vertex.x, y: vertex.y };
}
export function dalvikForecastPoint() {
  const endpoint = dalvikEndpoint();
  return { id: "dalvik-route", labelIs: "Dalvík", labelEn: "Dalvík", lat: 65.96755395, lon: -18.52948806,
    sourceId: 3567, vertexIndex: 0, tier: 0, objectid: 4074,
    nativeX: endpoint.x, nativeY: endpoint.y, nativeZ: null,
    selectionRef: "winter-route-approach-selections.json#selections.dalvik" };
}
