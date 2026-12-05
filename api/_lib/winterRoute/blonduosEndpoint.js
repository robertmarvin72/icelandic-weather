// #493: the approved selection is already a native vertex in the pilot ring.
import { loadGeometryDataset } from "./geometryDataset.js";

export function blonduosEndpoint(dataset = loadGeometryDataset()) {
  const line = dataset.lines.find(l => l.sourceId === 2593);
  if (dataset.tier !== 2 || line?.vertices.length !== 2) throw new Error("invalid_blonduos_endpoint");
  const v = line.vertices[1];
  return { placeId: "blonduos", x: v.x, y: v.y };
}

export function blonduosForecastPoint(dataset = loadGeometryDataset()) {
  const endpoint = blonduosEndpoint(dataset);
  return {
    id: "blonduos-route", labelIs: "Blönduós", labelEn: "Blönduós",
    lat: 65.65634119, lon: -20.28373541,
    sourceId: 2593, vertexIndex: 1, tier: 2, objectid: 1155,
    nativeX: endpoint.x, nativeY: endpoint.y,
    // Retained source Z, not a confirmed survey or returned forecast elevation.
    nativeZ: dataset.lines.find(l => l.sourceId === 2593).vertices[1].z,
    selectionRef: "winter-route-approach-selections.json#selections.blonduos",
  };
}
