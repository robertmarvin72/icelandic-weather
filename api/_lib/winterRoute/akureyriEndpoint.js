// #493: approved C endpoint, retained tier-2 representation; no new road.
import { loadGeometryDataset } from "./geometryDataset.js";
export function akureyriEndpoint(ds = loadGeometryDataset()) {
  const a = ds.lines.find(l => l.sourceId === 2940)?.vertices.at(-1);
  const b = ds.lines.find(l => l.sourceId === 3876)?.vertices[0];
  if (ds.tier !== 2 || !a || a.x !== b?.x || a.y !== b?.y) throw new Error("invalid_akureyri_endpoint");
  return { placeId: "akureyri", x: a.x, y: a.y };
}
export function akureyriForecastPoint() {
  const ds = loadGeometryDataset(), p = akureyriEndpoint(ds);
  return { id: "akureyri-route", labelIs: "Akureyri", labelEn: "Akureyri",
    lat: 65.69570405, lon: -18.12371406, sourceId: 2940, vertexIndex: 2,
    tier: 2, objectid: 331, nativeX: p.x, nativeY: p.y, nativeZ: null,
    selectionRef: "docs/ai/tasks/ticket-493/akureyri-endpoint-decision.md" };
}
