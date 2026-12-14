// api/_lib/fjallabakResearch/points.js
//
// Ticket #511/#512 -- the approved public sampling points for the
// Fjallabak research comparison. Coordinates are PUBLIC by explicit owner
// decision: see docs/ai/tasks/ticket-511/coordinate-publication-approval.md
// (2026-12-14, FB-07/FB-08 only) and
// docs/ai/tasks/ticket-512/publication-approval.md (2026-12-14, all ten
// FB-01..FB-10), scoped to exactly these id/lat/lon values, this public
// map/catalog and the points/results responses they appear in.
//
// Selected directly from the owner's own points.csv (hash-verified in
// docs/ai/tasks/ticket-512/point-audit.md) -- only `id`/`lat`/`lon` are
// copied here. The approval does NOT cover elevation, the GPX/track
// source data, or the private research manifest: none of that is
// reproduced in this file or anywhere else tracked.
//
// `areaUnverified` (#512, N5): a small server-catalog caveat field, one
// per point, derived from the #484 fb-reference-mapping classification
// against the four usable FÍ hut references (NEAR_REFERENCE/AMBIGUOUS/
// UNKNOWN -- see point-audit.md). `true` for every point EXCEPT FB-07
// (the only NEAR_REFERENCE result); `false` does not mean "confirmed
// inside Fjallabak" -- it only means this one point has the closest
// (still air-line-only) reference match of the ten. No point reaches
// NAME_SUPPORTED, so none of the ten carries any named-place label here
// or anywhere else -- always the neutral "Research point FB-xx". This
// replaces the former hardcoded `AREA_UNVERIFIED_POINT_ID` client
// constant: the client now reads this field, never a point-ID literal.
export const FJALLABAK_RESEARCH_POINTS = [
  { id: "FB-01", lat: 64.08778, lon: -19.71192, areaUnverified: true },
  { id: "FB-02", lat: 63.82488, lon: -20.02893, areaUnverified: true },
  { id: "FB-03", lat: 63.8217, lon: -18.96461, areaUnverified: true },
  { id: "FB-04", lat: 64.09237, lon: -19.08673, areaUnverified: true },
  { id: "FB-05", lat: 63.54582, lon: -19.26502, areaUnverified: true },
  { id: "FB-06", lat: 63.82797, lon: -19.52221, areaUnverified: true },
  { id: "FB-07", lat: 63.94498, lon: -19.15786, areaUnverified: false },
  { id: "FB-08", lat: 63.93747, lon: -18.88312, areaUnverified: true },
  { id: "FB-09", lat: 63.67963, lon: -19.09492, areaUnverified: true },
  { id: "FB-10", lat: 63.60612, lon: -19.15277, areaUnverified: true },
];

export const DEFAULT_PAIR_IDS = ["FB-07", "FB-08"];
