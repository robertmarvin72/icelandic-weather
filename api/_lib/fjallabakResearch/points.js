// api/_lib/fjallabakResearch/points.js
//
// Ticket #511 -- the two approved public sampling points for the Fjallabak
// research comparison (api/fjallabak-research.js). Coordinates are PUBLIC
// by explicit owner decision: see
// docs/ai/tasks/ticket-511/coordinate-publication-approval.md (2026-12-14,
// "já það má" -- "yes, that's allowed"), scoped to exactly these two
// locations, this public map and the points response they appear in.
//
// Selected directly from the already-approved, now-superseded private
// research manifest (docs/ai/tasks/ticket-507/point-selection.md,
// .local-artifacts/ticket-507/points-manifest.json) -- only `id`/`lat`/`lon`
// are copied here. The approval does NOT cover elevation, the GPX/track
// source data, the original eight-point manifest, or anything beyond these
// two ids: none of that is reproduced in this file or anywhere else
// tracked.
export const FJALLABAK_RESEARCH_POINTS = [
  { id: "FB-07", lat: 63.94498, lon: -19.15786 },
  { id: "FB-08", lat: 63.93747, lon: -18.88312 },
];
