// #493: two retained precision representations of the same selected junction.
import { loadGeometryDataset } from "./geometryDataset.js";
import { loadSaudarkrokurRegionDataset } from "./saudarkrokurRegionDataset.js";

export function varmahlidEndpoint(dataset = loadGeometryDataset()) {
  const v = dataset.lines.find(l => l.sourceId === 2477)?.vertices[1];
  const other = dataset.lines.find(l => l.sourceId === 2734)?.vertices[0];
  if (dataset.tier !== 2 || !v || v.x !== other?.x || v.y !== other?.y) throw new Error("invalid_varmahlid_endpoint");
  return { placeId: "varmahlid", x: v.x, y: v.y };
}

export function varmahlidForecastPoint(localOnly = false) {
  const ring = loadGeometryDataset(), endpoint = varmahlidEndpoint(ring);
  const v = ring.lines.find(l => l.sourceId === 2477).vertices[1];
  const local = localOnly ? loadSaudarkrokurRegionDataset().junction : null;
  if (local && Math.hypot(local.x - v.x, local.y - v.y) > .005) throw new Error("varmahlid_local_junction_gap");
  return {
    id: "varmahlid-route", labelIs: "Varmahlíð", labelEn: "Varmahlíð",
    lat: 65.55340044, lon: -19.44533505,
    sourceId: localOnly ? 2717 : 2477, vertexIndex: localOnly ? 0 : 1,
    tier: localOnly ? 0 : 2, objectid: localOnly ? 3487 : 1356,
    nativeX: local?.x ?? endpoint.x, nativeY: local?.y ?? endpoint.y,
    nativeZ: localOnly ? null : v.z,
    selectionRef: "winter-route-approach-selections.json#selections.varmahlid",
  };
}
