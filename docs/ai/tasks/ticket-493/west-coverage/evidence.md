# #493 west-coverage — Vesturland/Snæfellsnes data audit

## Ripley correction / controlling interpretation — 2026-12-04

Read this correction before using this audit for implementation. Jonesy's result-review N1–N3 supersede the contrary claims retained below and the nearest-vertex interpretation in measure-output.json.

- The claimed 205.4 m Búðardalur cross-package gap is WITHDRAWN. This measured nearest-existing-vertex distance is not a road-connection gap: budardalur-route (Westfjords source2769v3) lies on the owner's retained2769 line segment (0m line distance per Jonesy's independent check). Both representations have the same621.73m line length and identical shared ends; the Westfjords representation inserts one collinear vertex. No snap/connector or missing-data acquisition is justified by205.4m. Future implementation must preserve/reuse that known point/vertex representation for literal-XY membership, not mark it unsupported or silently drop it.
- IDFERILL3797/42573 are stable source identifiers across tiers. OBJECTID and inner vertex count vary; there is no unrelated tier-specific IDFERILL namespace. The claim that3797 is a different unrelated feature is WITHDRAWN. Link sources by IDFERILL plus the verified endpoint, retaining tier/OBJECTID provenance.
- Borgarnes is geometry-GO, not already approved end-to-end runtime routing. The composition core can be reused; ring option/policy and forecast-point lists are pair-specific and must be derived for new endpoints. Remaining pairs in the65-pair/130-direction denominator are UNKNOWN where not traced end-to-end; connectivity of a local approach is not weather/road support for all pairs.
- Stykkishólmur↔Búðardalur85.5vs173.1km means both candidate corridors fit the existing100km length-difference rule (about87.6km); which corridor model is implemented remains a Ripley/owner decision. No new100km maximum forecast-point gap is imposed. Further forecast-point proposals need retained source/vertex evidence, not automatically a new network acquisition round.

This correction is a docs-only final-assessment action. Jonesy's independent measurements remain attributed to Jonesy. Ripley reran measure.mjs and verified measure-output.json was byte-identical; that demonstrates repeatability, not correctness of the withdrawn nearest-vertex interpretation. The raw script/output is retained as historical measured evidence with this explicit limitation. No app/data/network/git action.

2026-12-04. Bounded offline data audit per approved-prompt-v1.md.
**This is a data audit, not an app implementation.** No `api/`/`src/`/
`server_data/` file was touched. One task-local offline measurement
script (`measure.mjs`, re-runnable, no network) plus its JSON outputs
live next to this file (folder not named `coverage/`, per the approved
prompt's own gitignore note).

## Re-run

```bash
node docs/ai/tasks/ticket-493/west-coverage/measure.mjs
```

Reads only already-retained files (owner tier0 GeoJSON package, the
production ring `geometryDataset.js`, and the existing forecast-point
registries). Independent EPSG:4326→EPSG:3057 forward transform (GRS80,
LCC 2SP), self-checked against a known ring reference point (Rauðavatn)
to sub-millimetre agreement before being used on anything else.

## Method note (N2)

This script does graph-level planar measurement (literal-XY
vertex-adjacency + Dijkstra over a VEGNR-whitelisted subset of the
owner's tier0 package), **not** the production `composeGeometryPath`
core — except for Borgarnes, where the approach point is a literal,
already-present vertex in the **production tier2 ring dataset itself**,
so that one pair was verified with the real `composeGeometryPath`
directly (see §1). All lengths below are planar model lengths, not
confirmed driving distances; `drivingAccess` stays UNVERIFIED
everywhere. Figures Jonesy already measured independently are cited
with attribution; where this round's own script reproduces them, both
are noted and they agree.

---

## 1. Borgarnes — started first, per the approved prompt

**VERIFIED (GO).** Borgarnes's approved approach point (`remaining-
coverage.json#coverage.borgarnes`, `idferill: 2819, stored_field: END`,
native EPSG:3057 `(361119.191, 454127.5752)`, same point as #491's own
`end_borgarnes`/`four_points` P4) is a **literal, already-present
vertex in the production tier2 ring dataset** (`api/_lib/winterRoute/
geometryDataset.js`, `sourceId: 2819`, name "Borgarnes-Baulan", IdButur
`904040037`, byte-identical coordinate). Verified directly with the
real `composeGeometryPath` (not graph approximation):

| From | To | Result |
|---|---|---|
| `reykjavik-raudavatn` | Borgarnes (2819 end) | `geometry_only`, 66 416.3 m |
| Borgarnes (2819 end) | Baulan junction (`sourceId 2753` last vertex) | `geometry_only`, 34 475.0 m |

This vertex is a **dead end** in the current ring graph (no other line
shares its exact coordinate) — a real stub, not a junction; Jonesy's
own separate note about a "1.77 m stub, 17.8 km to Baulan" was not
reconciled against this script's own 34 475.0 m figure this round and
is flagged UNKNOWN (possibly a different sub-measurement or a different
reference point; not investigated further here, not a blocker to the
finding above). The `remaining-coverage.json` entry itself carries a
scope caveat ("piece 2819 is on `ccw_short`, outside [ticket #491's]
own `cw_long`-based validator scope; role/`cum` were never
re-validated against that basis") — this does not affect literal graph
connectivity or the real composition result above, only an older
chainage/role labelling convention from ticket #491 that this round
does not depend on.

**Conclusion:** Borgarnes needs **zero new geometry data** to become a
real, composable ring endpoint — it is already reachable today with the
existing tier2 dataset alone. It is currently wired only as the fixed
Reykjavík→Borgarnes adapter pair (`src/lib/winterRoutePlaces.js`
`WINTER_ROUTE_GROUP_OTHER`, `winterRouteRoutes.js`
`WINTER_ROUTE_DIRECT_PAIRS["reykjavik-raudavatn|borgarnes"]`), not a
general Frá/Til network place.

---

## 2. Akranes

**VERIFIED (GO on data; PARTIAL on product corridor decision).**
Approach point (`approach-selections.json#selections.akranes`,
`idferill: 3797, tier -1, raw-BATCH-3.json`, end vertex) WGS84
`64.32768822,-22.05256417`. Independently re-verified in the owner's
NEW retained tier0 package (`Vegagerdin-faerdferlar-WGS84.geojson`):
the SAME `IDFERILL 3797` number there is a **different, unrelated**
feature (VEGNR 509, "Hringvegur-Akranesvegur", from a separate
acquisition round) — this is exactly N1's warning (tier -1 IDFERILL
numbers are not the same id-space as the tier0 package's own IDFERILL)
— but its own **last vertex is byte-identical** to the Akranes approach
coordinate, confirming it is genuinely the same real road piece, just
independently found by coordinate rather than by number.

Real chain traced in the tier0 package (own `IDFERILL`/`IDBUTUR`, all
VEGNR 509/51, all IdButur `904020037`):
`3797 (Hringvegur-Akranesvegur, "Akranesvegur") → [exact shared vertex]
→ 3795 (Akrafjallsvegur að sunnan) → [exact shared vertex] → 42573
(Hvalfjarðargöng, north mouth roundabout)`.

- **P6 resolved:** the historical "2.5 m gap to roundabout 21441" is
  confirmed **not on this chain**. `21441` is itself a separate closed
  loop (own first=last vertex) whose own loop vertex sits 2.509 m from
  `3797`'s own end — independently re-measured here, matching Jonesy's
  figure exactly. `3797`'s own chain continues through `3795`/`42573`
  instead, never touching `21441`. This closes the OLD blocker for THIS
  specific chain only, per P6 — not a general re-opening of Akranes
  access analysis.
- **Ring seam, independently measured, a GENUINE FIND this round:**
  `sourceId 42573` ("Hvalfjarðargöng") is **also already present in the
  production tier2 ring dataset**, same number, same real tunnel-mouth
  roundabout — but digitized independently (6 vertices in tier2 vs 8 in
  the new package, not byte-identical geometry). Nearest-vertex gap
  measured: **2 mm** — the same order of magnitude as the already-
  accepted Baulan (2.545 mm) and Hrútafjörður (2.0 mm) cross-tier seams.
- Real distances (graph/Dijkstra, this round):
  - ring tunnel-mouth (`42573`) → Akranes: **7.9 km** (matches Jonesy's
    own figure exactly).
  - Akranes ↔ Borgarnes (2819): **37.4 km via "Norðan Akrafjalls"**
    (north of the mountain, VEGNR 51) vs **44.3 km via the tunnel**
    (south of the mountain, same VEGNR 51/509 chain above) — both
    forced/isolated in this round's own graph and matching Jonesy's
    own figures exactly.

**Open for Ripley/owner (P3):** which of the two Akranes↔ring
directions (north-of-Akrafjall vs tunnel) is the intended default/
alternative corridor is a **product decision**, not resolved here (same
category as the Baulan/Hrútafjörður-style "two valid real directions"
choice already used elsewhere in #493 — this round only measures, never
selects a default).

---

## 3/4/5. Stykkishólmur, Grundarfjörður, Ólafsvík

**VERIFIED (GO on data to Borgarnes; PARTIAL on corridor/junction
choice — this is explicitly an owner/Ripley decision per P3, not
resolved here).**

| Place | Approach (tier −1 idferill → tier0 real piece) | WGS84 | To Borgarnes (this round, graph) |
|---|---|---|---|
| Stykkishólmur | 3466 start → tier0 feature confirmed at exact coordinate, IdButur `904320037`, VEGNR 58 "Vatnaleið-Stykkishólmur" | 65.06799806,-22.73935627 | **95.4 km** |
| Grundarfjörður | 3774 start → tier0 `IDBUTUR 904310037`, VEGNR 54 "Grundarfjörður-Vatnaleið" | 64.92345384,-23.27382147 | **101.7 km** |
| Ólafsvík | 2698 start → tier0 `IDBUTUR 904300037`, VEGNR 574 "Grundarfjörður-Ólafsvík" | 64.90014373,-23.72850184 | **119.9 km** (via Fróðárheiði, the global shortest) |

All three figures match Jonesy's own PROMPT_REVIEW re-measurement
exactly (95.4/101.7/119.9 km), independently reproduced here with this
round's own script (not copied from his report).

### P3 — the four Snæfellsnes crossings (per the owner's own
`Snaefellsnes-fjorar-leidir.png`, read visually this round, N3)

The map names and colour-codes exactly four crossing corridors (none of
this is a UI-option commitment, per P3's own instruction):

| # | Map colour | Name | VEGNR | This round's own measured pieces |
|---|---|---|---|---|
| 1 | pink | "Fyrir Snæfellsjökul" (full coastal loop around the tip) | 574 | 11 pieces, confirmed |
| 2 | orange | Fróðárheiði (direct shortcut) | 54 | 1 piece ("Fróðárheiði"), confirmed |
| 3 | green | Vatnaleið (mid-peninsula crossing) | **56** | 2 pieces — **missing from this script's own first-pass whitelist; added after reading the map, see below** |
| 4 | purple | Heydalsvegur (easternmost crossing) | **55** | 2 pieces — **same correction** |

**A genuine mid-audit correction, recorded honestly:** an early draft
of this script's own VEGNR whitelist (`1,51,54,58,60,61,509,574`) did
not include `55`/`56`. With them excluded, Ólafsvík/Grundarfjörður/
Stykkishólmur→Borgarnes measured 133–160 km (not matching Jonesy's
95.4/101.7/119.9 km). Reading the owner's own four-routes map explained
why (two whole named crossings were absent from the graph) and adding
`55`/`56` reproduced Jonesy's figures exactly, including
Stykkishólmur↔Búðardalur-seam "via Borgarnes" (173.1 km here vs
Jonesy's 173.2 km). With the whitelist corrected, excluding only the
single "Fróðárheiði"-named piece from Ólafsvík↔Borgarnes (not the whole
VEGNR 54) gives **127.7 km** as the next-shortest alternative — matching
Jonesy's own "via Grundarfjörður" figure exactly (an earlier,
over-broad exclusion attempt had wrongly removed shared Vegamót-area
connector pieces too, giving 189.3 km; the final script in this folder
no longer makes that mistake). All of Jonesy's own PROMPT_REVIEW
figures for this corridor are now independently reproduced exactly:
119.9 / 127.7 / 159.6 km.

**A separate, remaining limitation (honestly flagged, not hidden):**
forcing each of the 4 named crossings in complete ISOLATION (excluding
every other crossing's own pieces entirely) succeeds for the
Ólafsvík↔Borgarnes pair above, but for Stykkishólmur↔Borgarnes and
Grundarfjörður↔Borgarnes this script's own attempt to isolate `574`-
only/`56`-only/`55`-only produced `DISCONNECTED`/`NODE NOT FOUND`
(see `measure-output.json`'s own
`stykkisholmurBorgarnesCrossings`/`grundarfjordurBorgarnesCrossings`).
`55`/`56` have only 2 digitized pieces each and evidently rely on
shared `54`-tagged connector infrastructure this script's simple
VEGNR-based exclusion cannot isolate cleanly. The **global shortest**
figures (95.4 km / 101.7 km) are solid (independently matching Jonesy
exactly); the per-crossing breakdown for these two pairs specifically
is UNKNOWN this round, not a blocker to the GO-on-data finding above.

### Stykkishólmur↔Búðardalur (Skógarströnd vs via Borgarnes) — explicit acceptance example

- Direct via Skógarströnd (54, "Skógarströnd innri"): **85.5 km**
  (matches Jonesy exactly).
- Via Borgarnes (Skógarströnd excluded, forced): **173.1 km** (matches
  Jonesy's 173.2 km).
- **Caveat:** both figures are to this script's own nearest vertex in
  THIS package's own "Búðardalur-Laugar"/"Skógstagl-Búðardalur" lines,
  which sits **205.4 m** from the existing, already-in-production
  Westfjords tier0 package's own `budardalur-route` point — a real,
  unreconciled cross-package gap (not a Baulan/Hrútafjörður-style few-mm
  seam), flagged here, not resolved. A real Stykkishólmur↔Búðardalur
  implementation would need this gap specifically measured/decided
  before it could be composed end-to-end.

### Akranes↔Reykjavík(Rauðavatn) acceptance example

Not forced through Borgarnes (per P5's own explicit instruction).
Akranes's own real ring seam is the Hvalfjarðargöng tunnel mouth
(`42573`, 2 mm gap, see §2) — independently of Borgarnes entirely.
Reykjavík(Rauðavatn)→that seam is already part of the existing
production ring (same dataset `geometryDataset.js` already composes the
whole ring); the **only** new piece is Akranes's own `42573→3795→3797`
chain (7.9 km) layered on top. The "7.9 km" figure Jonesy cited is to
the roundabout seam only, **not** the whole Reykjavík trip — recorded
here exactly as P5 requires, not conflated.

---

## P4 — weather/forecast point coverage

Checked all 52 unique points across every existing forecast-point
registry in the repo (`RING_OPTION_POINTS`, `BRIDGE_NEW_POINTS`,
`BUDARDALUR_HOLMAVIK_FORECAST_POINTS`, `WESTFJORDS_BATCH_POINTS`,
`WESTFJORDS_COMPLETION_POINTS`) against this round's own Vesturland/
Snæfellsnes candidate lines, restricted to a literal geographic bounding
box (the owner's own nationwide VEGNR 1/60/61 numbers are NOT region-
specific — they also cover the ring and Westfjords roads nationwide; an
earlier un-bounded draft of this same check produced spurious "0 m"
hits against entirely unrelated, far-away points like `hella-route` and
`egilsstadir-route` before this was caught and fixed — the bounding-box
restriction below is the corrected, final version, the only one kept in
`measure.mjs`/`measure-output.json`).

**Result (2 km tolerance): only 2 existing points are anywhere near
this round's own candidate lines** — `grundartangi-route` (0 m, already
on the shared ring) and `budardalur-route` (205.4 m, the seam above).
**Zero existing forecast points are on any of the NEW Akranes/
Stykkishólmur/Grundarfjörður/Ólafsvík-specific road pieces.** This
matches Jonesy's own "0 á Snæfellsnesleiðum" finding exactly
(independently reproduced, not copied).

No new point is proposed or added in this round (none permitted). A
real implementation would need a dedicated point-registry round (same
shape as the road68-weather-point ticket), informed by the real chosen
corridor(s) above — flagged as a real, named follow-on, not estimated
here.

---

## P5 — pair denominator (65 unordered pairs / 130 ordered directions)

5 new general network places (Akranes, Borgarnes, Stykkishólmur,
Grundarfjörður, Ólafsvík) × 11 existing general network places
(`reykjavik-raudavatn, selfoss, hella, egilsstadir, seydisfjordur,
budardalur, flokalundur, isafjordur, holmavik, patreksfjordur,
talknafjordur`) = 55 pairs, + 10 pairs among the 5 new places
themselves (inter-se) = **65 unordered pairs, 130 ordered directions**.
Búðardalur is one of the 11 existing places (not a 6th new one);
Borgarnes is new despite its existing fixed-adapter pair (not double-
counted as one of the 11).

| Group | Pairs | Current runtime support | This round's geometry-data finding |
|---|---|---|---|
| Borgarnes × 11 existing | 11 | 1 (Reykjavík, fixed-adapter only, not general) | Borgarnes↔Reykjavík(Rauðavatn) already composable in tier2 today (§1); the other 10 need the Westfjords/ring-Vesturland seam work this audit did NOT attempt to trace all the way through (out of this round's own bounded scope — P1 said "byrja á Borgarnesi" for the ring side only) |
| Akranes × 11 existing | 11 | 0 | geometry-GO to the ring (§2, 2 mm seam); onward to Westfjords/Egilsstaðir/Seyðisfjörður not traced this round |
| Stykkishólmur/Grundarfjörður/Ólafsvík × 11 existing | 33 | 0 | geometry-GO to Borgarnes/ring (§3-5); onward legs not traced this round |
| 5-new-places inter-se | 10 | 0 | Stykkishólmur↔Grundarfjörður 38.4 km, Grundarfjörður↔Ólafsvík 26.1 km, Stykkishólmur↔Ólafsvík 64.5 km (this round's own graph, not independently cross-checked against Jonesy); Akranes↔{Stykkishólmur,Grundarfjörður,Ólafsvík} and Borgarnes↔{same} not separately isolated this round (would compose as Akranes/Borgarnes-leg + the relevant Snæfellsnes-leg above) |

**This table intentionally does not claim all 130 directions are
GO.** Geometry-level reachability to Borgarnes/the ring is the
confirmed finding for all 5 new places; reachability onward to the
other 10 existing network places (Westfjords/Egilsstaðir/Seyðisfjörður
side) was not traced in this bounded round and is UNKNOWN, not BLOCKED
— a real next step, not a silent gap.

---

## GO/PARTIAL/BLOCKED summary (next precisely-defined implementation, not a general safety verdict)

- **Borgarnes: GO.** Already a literal, composable tier2 ring vertex,
  zero new data. Smallest implementation: wire Borgarnes as a general
  ring endpoint (same shape as `reykjavik-raudavatn`/`selfoss`/etc. in
  `geometryDataset.js#endpoints` + `src/lib/winterRoutePlaces.js` moved
  out of `WINTER_ROUTE_GROUP_OTHER`), reusing the existing ring-option/
  ring-completion resolver pattern unchanged. The old fixed Reykjavík→
  Borgarnes adapter pair would need an explicit, owner-reviewed decision
  about whether it is retired or kept alongside the new general pair
  (not decided here).
- **Akranes: PARTIAL (geometry-GO, corridor choice open).** Real data
  exists end-to-end to the ring (2 mm seam at the Hvalfjarðargöng north
  mouth, same cross-tier-junction pattern as Baulan/Hrútafjörður).
  Smallest implementation: a new small resolver module, same shape as
  `mixedRingWestfjordsRoute.js`, adding this ONE new tier0 "Vesturland"
  region dataset (built offline from the owner's own retained GeoJSON,
  same build-script convention as `westfjords-region-combined.json`)
  and its own junction correspondence. Needs a Ripley/owner decision on
  north-of-Akrafjall vs tunnel as default/alternative (P3) before an
  implementation prompt is written.
- **Stykkishólmur / Grundarfjörður / Ólafsvík: PARTIAL (geometry-GO to
  Borgarnes/ring, corridor/junction choice open).** Real data exists;
  distances to Borgarnes independently confirmed. Needs: (a) a
  Ripley/owner decision on which of the 4 named crossings (574/54/56/55)
  to support and in what combination (P3 — explicitly not this round's
  decision); (b) the 205.4 m Búðardalur-area cross-package seam
  resolved if the Skógarströnd↔Búðardalur leg is wanted; (c) a new
  forecast-point acquisition round (P4 — zero existing points on any of
  these roads today).
- **Reused runtime touchpoints for a future implementation prompt**
  (not built this round): a new tier0 "Vesturland" region dataset +
  loader (same shape as `westfjordsRegionDataset.js`/
  `westfjordsCombinedRegionDataset.js`); a new small resolver (same
  shape as `mixedRingWestfjordsRoute.js`, reusing `composeGeometryPath`,
  `composeRingLegToPoint`-style directed ring-leg composition, and the
  existing F1 canonical-cache/F2 point-guard conventions, both
  preserved unchanged per the approved prompt); the existing geometry/
  data API handlers' own dispatch pattern (a new branch, not a rewrite);
  `src/pages/winterRoutePairClassification.js` gets a new pair-
  classification set (same convention as the existing 5 layers).
  **None of this is implemented in this round.**

## Mörk

No `server_data`/`api`/`src` file changed. No new place/coordinate/
forecast point added anywhere. No network call, API key, or dependency
used. No commit/push/deploy/GitHub write. `drivingAccess` UNVERIFIED
throughout — every length above is a planar model length, not a
confirmed driving route. #493 and the full 56-place owner goal remain
open; this round closes only the Vesturland/Snæfellsnes data audit
described in the approved prompt. A future implementation needs its own
separate approved prompt — this is not an automatic continuation.

