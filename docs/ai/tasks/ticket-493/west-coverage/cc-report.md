# CC report — #493 west-coverage (approved-prompt-v1.md)

## Ripley correction / controlling interpretation — 2026-12-04

Read this correction before using this audit for implementation. Jonesy's result-review N1–N3 supersede the contrary claims retained below and the nearest-vertex interpretation in measure-output.json.

- The claimed 205.4 m Búðardalur cross-package gap is WITHDRAWN. This measured nearest-existing-vertex distance is not a road-connection gap: budardalur-route (Westfjords source2769v3) lies on the owner's retained2769 line segment (0m line distance per Jonesy's independent check). Both representations have the same621.73m line length and identical shared ends; the Westfjords representation inserts one collinear vertex. No snap/connector or missing-data acquisition is justified by205.4m. Future implementation must preserve/reuse that known point/vertex representation for literal-XY membership, not mark it unsupported or silently drop it.
- IDFERILL3797/42573 are stable source identifiers across tiers. OBJECTID and inner vertex count vary; there is no unrelated tier-specific IDFERILL namespace. The claim that3797 is a different unrelated feature is WITHDRAWN. Link sources by IDFERILL plus the verified endpoint, retaining tier/OBJECTID provenance.
- Borgarnes is geometry-GO, not already approved end-to-end runtime routing. The composition core can be reused; ring option/policy and forecast-point lists are pair-specific and must be derived for new endpoints. Remaining pairs in the65-pair/130-direction denominator are UNKNOWN where not traced end-to-end; connectivity of a local approach is not weather/road support for all pairs.
- Stykkishólmur↔Búðardalur85.5vs173.1km means both candidate corridors fit the existing100km length-difference rule (about87.6km); which corridor model is implemented remains a Ripley/owner decision. No new100km maximum forecast-point gap is imposed. Further forecast-point proposals need retained source/vertex evidence, not automatically a new network acquisition round.

This correction is a docs-only final-assessment action. Jonesy's independent measurements remain attributed to Jonesy. Ripley reran measure.mjs and verified measure-output.json was byte-identical; that demonstrates repeatability, not correctness of the withdrawn nearest-vertex interpretation. The raw script/output is retained as historical measured evidence with this explicit limitation. No app/data/network/git action.

2026-12-04. Executed in full per the approved prompt. `Stage` moved
`READY_FOR_CC → CC_IN_PROGRESS` before any data work (verified via
`docs/ai/CURRENT.md`), audited/measured/documented below, then moved to
`CC_COMPLETE`. No commit/push/deploy/GitHub-write at any point. **This
round is a bounded data audit, not an app implementation** — no
`api/`/`src/`/`server_data/` file was touched, no place/coordinate/
forecast point was added anywhere, no network call was made. #493
stays open; this round closes only the Vesturland/Snæfellsnes data
audit described in the approved prompt, nothing broader.

## Summary

Audited the owner's own retained nationwide tier0 road package
(`docs/ai/tasks/ticket-501/owner-packages-2026-11-19/`) for Akranes,
Borgarnes, Stykkishólmur, Grundarfjörður and Ólafsvík — the five new
general Frá/Til network places the next #493 package targets — and
measured their real connectivity to the existing production ring
(`api/_lib/winterRoute/geometryDataset.js`) and to each other. All
findings are written up in **`evidence.md`** (this directory), backed
by **one** re-runnable offline script, **`measure.mjs`**, producing
**one** consolidated JSON output, **`measure-output.json`** (per the
approved prompt's own P7 size guard — an earlier working draft produced
several intermediate JSON files while iterating; all were consolidated
into this one file before finishing, none left behind).

## Full read list (N1/N2/N3)

`AGENTS.md`, `CLAUDE.md`, `docs/ai/README.md`, `CURRENT.md`,
`docs/ai/tasks/ticket-500/nationwide-owner-scope.md`;
`server_data/winter-route-{places,approach-selections,remaining-
coverage,acquired-geometry,approach-analysis,place-evidence}.json`
(the 5 places' own entries); `docs/ai/tasks/ticket-501/owner-packages-
2026-11-19/{manifest.json,source-note.md,vegagerdin-ids/{heimildir.json,
LESTU-MIG.md,Vegagerdin-faerdferlar-WGS84.geojson,Vegagerdin-
faerdarkaflar-708.csv,...},project/Verkefnislysing.txt}`;
`docs/ai/tasks/ticket-500/acquisition/samples/raw-BATCH-3.json` (the
tier −1 source for the Akranes/Stykkishólmur approach selections);
`api/_lib/winterRoute/{geometryComposition,geometryDataset,
mixedRingWestfjordsRoute,bridgeRoute,ringNCutOption}.js`;
`src/lib/winterRoutePlaces.js`, `src/lib/winterRouteRoutes.js`,
`src/pages/winterRoutePairClassification.js`. Three owner PNG maps read
visually (N3, not measured geometry): `Akranes-Hringvegur.png`,
`Snaefellsnes-Hringvegur.png`, `Snaefellsnes-fjorar-leidir.png` —
descriptions and what each map actually shows are recorded in
`evidence.md`'s own §2/§3-5.

## Method (N2)

Independent EPSG:4326→EPSG:3057 forward transform (GRS80, LCC 2SP),
re-implemented from `src/lib/winterRouteProjection.js`'s own inverse-
formula constants (never imported into any `api/` file, no new
dependency) — self-checked against the production Rauðavatn ring
endpoint to sub-millimetre agreement before being used on anything
real. A literal-XY vertex-adjacency graph + Dijkstra over a documented
VEGNR whitelist (`1,51,54,55,56,58,60,61,509,574`; excludes `570`
Jökulhálsleið; no F-road or ferry maps to any VEGNR in this set) is
**graph-level planar measurement, not the production
`composeGeometryPath` core** — except for Borgarnes, whose approach
point is a literal, already-present vertex in the real tier2 ring
dataset, so that one pair was verified with the real core directly
(see `evidence.md` §1). Every length is a planar model length;
`drivingAccess` stays UNVERIFIED throughout, matching every other
#493 round.

## Key findings (full detail and all figures in `evidence.md`)

1. **Borgarnes is already a literal, composable ring vertex today**
   (`sourceId 2819`, byte-identical coordinate) — real
   `composeGeometryPath` confirms Reykjavík(Rauðavatn)→Borgarnes
   66 416.3 m and Borgarnes→Baulan junction 34 475.0 m. Zero new
   geometry data needed. Currently wired only as the fixed Reykjavík→
   Borgarnes adapter pair, not a general network place.
2. **Akranes: a genuine new finding this round.** Its own real chain
   (`3797→3795→42573`, all tier0, all IdButur `904020037`) reaches
   `sourceId 42573` ("Hvalfjarðargöng" tunnel-mouth roundabout) — which
   is **also already present in the production tier2 ring dataset**,
   same number, independently digitized, with a measured **2 mm**
   cross-tier gap (same order of magnitude as the already-accepted
   Baulan/Hrútafjörður seams). P6's old "2.5 m gap to roundabout 21441"
   is confirmed irrelevant to this real chain (independently
   re-measured at 2.509 m, matching Jonesy exactly, but on a separate
   closed-loop feature this chain never touches). Real distances:
   tunnel-mouth→Akranes 7.9 km; Akranes↔Borgarnes 37.4 km (north of
   Akrafjall) vs 44.3 km (via the tunnel) — both independently
   reproduced, matching Jonesy's own figures exactly.
3. **Stykkishólmur/Grundarfjörður/Ólafsvík→Borgarnes: 95.4/101.7/119.9
   km**, independently reproduced, matching Jonesy exactly. The owner's
   own `Snaefellsnes-fjorar-leidir.png` map names exactly four
   Snæfellsnes crossings (574/54/56/55) — two of which (`55`/`56`) were
   missing from an early draft of this round's own VEGNR whitelist; the
   map read corrected this, and the corrected graph then reproduced
   ALL of Jonesy's own alternative-route figures exactly, including the
   previously-unreconciled Ólafsvík↔Borgarnes via-Grundarfjörður
   (127.7 km) and pure-574-coastal (159.6 km) figures, and
   Stykkishólmur↔Búðardalur-seam via-Borgarnes (173.1 km vs Jonesy's
   173.2 km).
4. **P4 (weather points):** zero existing forecast points are on any of
   the new Akranes/Stykkishólmur/Grundarfjörður/Ólafsvík-specific road
   pieces (only `grundartangi-route`/`budardalur-route`, both already
   on the shared ring/Búðardalur seam, are nearby) — matches Jonesy's
   own "0 á Snæfellsnesleiðum" finding exactly. **A real mid-audit bug
   was caught and fixed here**: an un-bounded first-pass version of this
   check wrongly matched entirely unrelated, far-away existing points
   (e.g. `hella-route`, `egilsstadir-route`) because the owner's package
   is nationwide (VEGNR `1`/`60`/`61` are not region-specific); a
   literal Vesturland/Snæfellsnes bounding box fixed it, documented in
   `evidence.md`'s own P4 section.
5. **A genuine, unreconciled new gap found this round:** the nearest
   vertex in this package's own Búðardalur-area lines to the existing,
   already-in-production Westfjords tier0 package's own
   `budardalur-route` point is **205.4 m** away — a real cross-package
   gap (much larger than the few-mm Baulan/Hrútafjörður seams),
   flagged, not resolved.
6. **P5 denominator**: 65 unordered pairs / 130 ordered directions
   (5 new × 11 existing + 10 new-inter-se). This round traces
   geometry-reachability to Borgarnes/the ring for all 5 new places;
   onward reachability to the other 10 existing network places
   (Westfjords/Egilsstaðir/Seyðisfjörður side) was not traced this
   round and is recorded as UNKNOWN, not BLOCKED — a real next step,
   not a silent gap. Full table in `evidence.md`.

## GO/PARTIAL/BLOCKED (see `evidence.md` for the full reasoning)

- **Borgarnes: GO.**
- **Akranes: PARTIAL** (geometry-GO; north-of-Akrafjall vs tunnel
  corridor choice is an owner/Ripley decision, not resolved here).
- **Stykkishólmur / Grundarfjörður / Ólafsvík: PARTIAL** (geometry-GO to
  Borgarnes/ring; corridor/junction model among the 4 named crossings
  is an owner/Ripley decision; 205.4 m Búðardalur seam and a full new
  forecast-point round are both real, named follow-ons, not resolved
  here).

No place is BLOCKED. No STOP condition was hit (no whitelist IDBUTUR
needed outside the 708-row CSV/owner package; no seam exceeded 5 mm
where a seam was actually load-bearing for a GO finding — the one
larger, 205.4 m Búðardalur gap is flagged as a real limitation on the
Stykkishólmur↔Búðardalur leg specifically, not a STOP on the overall
round, per the approved prompt's own "ein hindrun er ekki ástæða til að
sleppa þeim" instruction).

## Self-corrections made during this round (recorded honestly, not hidden)

- An early VEGNR whitelist draft omitted `55`/`56` (Heydalsvegur/
  Vatnaleið), discovered only after reading the owner's own four-routes
  map; corrected before finishing, and the correction is what let this
  round reproduce every one of Jonesy's own cited figures exactly.
- An early, over-broad piece-exclusion (removing all of VEGNR 54 to
  force "via Fróðárheiði out") also removed shared Vegamót-area
  connector infrastructure, giving a wrong 189.3 km figure where
  Jonesy's own 127.7 km was expected; corrected to exclude only the
  single named "Fróðárheiði" piece, which then matched exactly.
- An early P4 (forecast-point) proximity check was not geographically
  bounded and wrongly matched far-away, unrelated existing points
  because the owner's own package is nationwide, not Vesturland-only;
  corrected with an explicit bounding box.
- Several intermediate JSON output files were produced while iterating
  and consolidated into the one final `measure-output.json` before
  finishing, per P7's own size guard.

## Files delivered

```
?? docs/ai/tasks/ticket-493/west-coverage/evidence.md        (full findings, tables, GO/PARTIAL per place)
?? docs/ai/tasks/ticket-493/west-coverage/measure.mjs         (one re-runnable offline script)
?? docs/ai/tasks/ticket-493/west-coverage/measure-output.json (one consolidated JSON output)
?? docs/ai/tasks/ticket-493/west-coverage/cc-report.md        (this file)
 M docs/ai/CURRENT.md                                         (Stage transitions, this round's handoffs)
```

No other file changed. No test/lint/build/browser run this round (none
required for a pure data audit, per the approved prompt's own explicit
scope limit).

## Mörk

Planar measurements only; `drivingAccess` UNVERIFIED throughout. PNG
map reads are visual observations of the owner's own product-intent
maps, not measured geometry or a route-validity claim. No network call,
API key, or dependency used anywhere in this round. No
`server_data`/`api`/`src` file changed; no new place/coordinate/point
added. #493 and the full 56-place owner goal remain open. A future
implementation (Borgarnes as a general ring endpoint; a new "Vesturland"
tier0 region + resolver for Akranes/Snæfellsnes) needs its own separate
approved prompt — this round is not an automatic continuation into
that work.

## Stöðvun

CC_COMPLETE. No commit/push/deploy/GitHub-write/issue-close performed
or requested at any point. Stopping for Jonesy/Ripley review (`CC
búinn`).

