# #493 akranes-network — region-file generation (P1)

Generates `server_data/winter-route-akranes-region.json` from the three
retained owner-package lines (IDFERILL 3797/3795/3102, tier 0). Never a
new network acquisition — reads only the already-retained
`docs/ai/tasks/ticket-501/owner-packages-2026-11-19` package.

```bash
node docs/ai/tasks/ticket-493/akranes-network/evidence/gen/gen-akranes-region.mjs
```

Prints, on every run:

- the independent forward EPSG:4326→EPSG:3057 transform's own self-check
  (against the known Rauðavatn ring reference point, expect ~0 m);
- the shared tier-0 fork gap between all three lines (expect 0 m —
  confirmed by exact raw-WGS84 coordinate match before any transform);
- the approved Akranes approach point (source 3797 END) vs the computed
  value (expect 0 m — same literal coordinate, independently re-derived);
- **P2's own binding gap check**: J1 (3795's own far end) vs the real
  tier-2 `sourceId=42573` vertex 4 (measured 2.2957 mm, matching Jonesy's
  own "2,30 mm" — well under the 5 mm STOP threshold), and J2 (3102's
  own last vertex) vs the real tier-2 `sourceId=3802` vertex 3 /
  `sourceId=3740` vertex 0 (measured 1.6431 mm, matching Jonesy's own
  "1,64 mm").

Re-running produces byte-identical output (deterministic transform,
deterministic owner-package read) — confirmed this round.

## M1 correction (approved-prompt-v2.md) — this script's own J1
## measurement was always correct; the production resolver's was not

Jonesy's result-review (round 1) found a real bug, but **not in this
generation script**: this script's own J1 check above
(`pilot.lines.find(l => l.sourceId === 42573).vertices[4]`) always read
the literal numeric vertex index 4, which is correct, and always
printed the correct 2.2957 mm gap.

The bug was in `api/_lib/winterRoute/akranesNetworkRoute.js`'s own
RUNTIME resolver, which read `tier2Vertex(tier2, 42573, "last")` —
`sourceId=42573` is a CLOSED roundabout loop (6 vertices, vertex 5 ===
vertex 0), so "last" (vertex 5) silently resolved to the SAME point as
vertex 0, a real 32.164 m away from the actual J1 (vertex 4), and
nothing in that module cross-checked it against this script's own
already-correct measurement. Fixed by generalizing that module's own
`tier2Vertex` helper to accept a literal numeric vertex index (not just
"first"/"last") and calling it with `4` for J1 specifically. This
script and `server_data/winter-route-akranes-region.json` itself needed
no changes at all — only the separate resolver module did.

