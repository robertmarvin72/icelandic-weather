// Ticket #508 -- additive `joinGapM` for the geometry response's slices.
//
// `joinGapM` on slice i (i > 0) is the real measured distance, in metres in
// the dataset's native projected CRS (EPSG:3057), between the LAST vertex of
// slice i-1 and the FIRST vertex of slice i, both in traversal order
// (direction-aware, the same expansion `buildCoordinates` uses). It lets a
// client prove two neighbouring slices really touch (<= 0.005 m, i.e. the
// literal shared endpoint within float precision) or really do not (e.g. the
// owner-authorised 16.568 / 16.952 / 21.852 / 34.193 m junction gaps).
//
// Contract (Ripley review v2, M2):
//   - first slice: null
//   - either slice is an estimated connector (sourceId < 0), a vertex list
//     is missing/empty, or any coordinate is not a finite number: null
//     ("unknown", NEVER 0)
//   - otherwise the measured distance, unmodified: no rounding, no snapping
//     to 0, no tolerance applied here (the client decides what counts as
//     literal).
// Never throws: any failure to expand a slice's vertices is "unknown".

function endpointOf(slice, expand, which) {
  if (!slice || typeof slice.sourceId !== "number" || slice.sourceId < 0) return null;
  let verts;
  try {
    verts = expand(slice);
  } catch {
    return null;
  }
  if (!Array.isArray(verts) || verts.length === 0) return null;
  const p = which === "start" ? verts[0] : verts[verts.length - 1];
  if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.y)) return null;
  return p;
}

export function computeJoinGapsM(slices, expand) {
  return slices.map((slice, i) => {
    if (i === 0) return null;
    const prevEnd = endpointOf(slices[i - 1], expand, "end");
    const thisStart = endpointOf(slice, expand, "start");
    if (!prevEnd || !thisStart) return null;
    const d = Math.hypot(thisStart.x - prevEnd.x, thisStart.y - prevEnd.y);
    return Number.isFinite(d) && d >= 0 ? d : null;
  });
}
