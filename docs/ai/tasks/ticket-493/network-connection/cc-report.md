# CC report — #493 network-connection (approved-prompt-v1.md)

2026-12-03. Executed in full per the approved prompt. `Stage` moved
`READY_FOR_CC → CC_IN_PROGRESS` before any implementation (verified via
`docs/ai/CURRENT.md`), implemented/tested/validated below, then moved to
`CC_COMPLETE`. No commit/push/deploy/GitHub-write at any point. #493
stays open — this round closes only the connection work described in
the approved prompt, not the full 56-place goal.

## Summary

Connected all 5 Ring Road places (reykjavik-raudavatn, selfoss, hella,
egilsstadir, seydisfjordur) to all 6 Westfjords places (budardalur,
flokalundur, isafjordur, holmavik, patreksfjordur, talknafjordur), both
directions, via a shared two-junction resolver (Baulan — the existing
bridge junction — and Hrútafjörður/Staðarskáli, new this round). The one
pre-existing reykjavik-raudavatn↔budardalur pair keeps its own,
completely untouched bridgeRoute.js branch. All other 29 unordered pairs
(58 ordered directions) now resolve via the new `via-baulan`/
`via-hrutafjordur` option, each defaulting to the real shorter total and
offering both only when the real difference is ≤100 km (the same rule
as the existing ring-option-limit feature, applied here between the two
junction totals instead of between two ring directions).

## 1. Minimsta raunpróf fyrst — offline validation (before any code)

Measured directly against the real retained data (no code changes yet):

- **Baulan junction** (existing, unchanged): tier2 `sourceId=2753`'s own
  last vertex (382885.8765, 480099.5847) ↔ tier0 `sourceId=3544`'s own
  vertex 0 (382885.87654, 480099.58724) — the same ~2.5mm cross-tier
  correspondence `bridgeRoute.js` already documents.
- **Hrútafjörður/Staðarskáli junction** (new): tier2 `sourceId=1481`'s
  own last vertex === tier2 `sourceId=3828`'s own vertex 0 exactly
  (402624.2593, 517951.9678/517951.9678 — the ring's own internal node,
  no cross-tier gap there) ↔ tier0 `sourceId=1796`'s own vertex 0
  (402624.25944, 517951.96981, z 4.585). Measured cross-tier XY gap:
  **2.0mm**, matching Jonesy's own PROMPT_REVIEW figure exactly. z
  differs: 1481v2 is 4.0103, 3828v0/1796v0 are 4.5852/4.585 (recorded,
  never averaged/snapped — same discipline as the Baulan bridge).
  Pinned in `mixedRingWestfjordsRoute.test.js`.
- Composed real connectivity from every one of the 5 ring places to
  both junctions, and from both junctions to every one of the 6
  Westfjords places, in both directions, before writing the resolver —
  all succeeded (no `disconnected_graph`), confirmed against the real
  `westfjords-region-combined.json` (`[...region.lines,
  ...region.connectors]`, the same convention every sibling Westfjords
  module already uses) and the real tier-2 pilot dataset.

No STOP condition was hit — every real measurement matched or was
consistent with Jonesy's own PROMPT_REVIEW umferð 2 figures (see §5 for
the exact count reconciliation).

## 2. Composition and route selection

- **Ring leg** (direction-dependent, composed separately per direction,
  never a mechanical reverse): a new, small, explicitly-authorized raw-
  point overload in `api/_lib/winterRoute/ringNCutOption.js`,
  `composeRingLegToPoint(fromPlaceOrPoint, toPlaceOrPoint, dataset)`.
  Accepts either a known place id (looked up in `dataset.endpoints`,
  unchanged) or a raw `{x, y}` point (the Baulan/Hrútafjörður junction's
  own literal vertex) — never a new `dataset.endpoints` entry. Tries the
  existing south-policy (`buildMvpDirectedInput`) and north-policy
  (`buildNorthDirectedInput`) — the same two policies
  `composeSouthOption`/`composeNorthOption` already use — and takes
  whichever succeeds, or is shorter if both do. This deliberately does
  **not** reuse the N-cut subtraction technique (`composeSouthViaNCut`/
  `composeNorthViaNCut`): that technique exists only to avoid/force
  travel through N when composing BETWEEN two ring places; reaching a
  raw junction point needs no such forcing.
  - Before/after regression on the original 20 ring directions: byte-
    for-byte unchanged (`ringNCutOption.test.js`, `ringOptionEdgeOverlap.
    test.js`, `ringOptionGeometry.test.js`, `ringOptionsRoute.test.js`,
    `ringRuntimeMaxPoints.test.js`, `ringCompletionGeometryCrossCheck.
    test.js` — 90/90 green, re-run standalone after the addition).
- **Westfjords leg** (undirected, `drivingAccess: "UNVERIFIED"`): the
  existing plain `composeGeometryPath` on `westfjords-region-combined.
  json` (`[...lines, ...connectors]`) — no new composition technique.
- **Decision rule** (`decideMixedOption`, same shape as
  `decideRingOptionOffer`): both junction totals are always computed;
  offered = both if `|baulanTotal - hrutaTotal| <= 100000`, else only the
  shorter; tie → via-baulan. Verified against 6 boundary cases
  (99999/100000/100001/tie/one-invalid/both-invalid).
- **D1 (Ripley-confirmed, not re-litigated here):** the shorter total
  stays the default regardless of point density; the largest real gap is
  shown for the selected route only; a new Hrútafjörður/Strandir-area
  forecast point is **not** added this round (next data package). The
  real measured largest gaps this round: ~64–84 km via Baulan (e.g.
  hella↔holmavik: 64.4 km), ~130–190 km via Hrútafjörður (e.g.
  egilsstadir↔isafjordur: 186.7 km — specifically the Gljúfurá→
  Steingrímsfjarðarheiði stretch, which has no point yet on either side
  of the junction). These are the same order of magnitude Jonesy's own
  review flagged; this is a known, honestly-surfaced gap, not a defect.

## 3. Data and point membership

Point membership for the mixed routes uses the same **real literal-
coordinate-presence** technique `bridgeRoute.js`/`budardalurHolmavikRoute.
js`/`westfjordsBatchRoute.js`/`westfjordsCompletionRoute.js` already use
— never a hand-curated frozen list (the ring-options module's own
frozen-list technique exists specifically to resolve a south/north
sharing ambiguity that does not exist here: every mixed pair/direction/
option is its own single composed path, so there is no "which
alternative does this point belong to" question to answer). The
combined forecast-point registry (`MIXED_FORECAST_POINTS` in the new
resolver module) merges `RING_OPTION_POINTS` + `BRIDGE_NEW_POINTS` +
`BUDARDALUR_HOLMAVIK_FORECAST_POINTS` + `WESTFJORDS_BATCH_POINTS` +
`WESTFJORDS_COMPLETION_POINTS`, deduped by id — no new points are
defined. Chainage/ordering/dedup follow the same pattern as
`bridgeRoute.js`'s own `onRoute`/`pointChainageKm` computation.
`idButurSections` aggregate in first-occurrence order, same as every
sibling module. `estimatedConnectorLengthM` sums every negative-sourceId
slice across BOTH legs (the ring's own -1/-2/-3 and the Westfjords
side's own -4/-5), same convention as `bridgeRoute.js`.

## 4. Identity, API, cache, UI

- **New shared resolver**: `api/_lib/winterRoute/mixedRingWestfjordsRoute.js`
  — `isMixedRingWestfjordsPair`, `isValidMixedOption`,
  `resolveMixedRingWestfjordsOptions` (both-options decision, used by
  both endpoints, pure/local/no network), `resolveMixedRingWestfjordsGeometry`
  (chosen-option full data), `mixedCacheKey`, `mixedForecastPoints`.
  `isMixedRingWestfjordsPair` explicitly excludes the reserved
  reykjavik-raudavatn↔budardalur pair (delegates to the unchanged
  `bridgeRoute.js` branch).
- **Geometry endpoint** (`api/winter-route-geometry.js`): a new branch,
  checked right after the existing bridge branch, before the
  `KNOWN_PLACE_IDS` gate (same positioning rationale as the bridge
  branch — this pair spans both tiers too). `option=via-baulan|via-
  hrutafjordur` validated the same way `south|north` already is;
  `options[]`/`selectedOption`/`defaultOption` echo the same R2/R3-style
  rejection-for-distance-excluded-option contract as the ring-options
  branch. Labels (API-facing, English, never shown raw in the UI):
  "Via Bröttubrekka" / "Via Hrútafjörður" — named after the real place
  each junction sits at, not an internal "Baulan"/"Hrútafjörður
  junction" codename. Response envelope: `tier: null` + 2-entry
  `components[]`, the same cross-tier shape the bridge pair already
  uses (never a third, different shape). New
  `estimatedConnectorLengthM` field, same convention as every other
  ring/Westfjords branch.
- **Data endpoint** (`api/winter-route-data.js`): a new branch, option
  validated before any network call (400 `invalid_option`); 400
  `unsupported`/`option_outside_distance_limit` for an explicitly
  requested, distance-excluded option, before any upstream fetch (pure/
  local check, same as ring-options' own R3). New response identity
  fields: `regionVersion` + `datasetVersion` + `policyVersion` +
  `selectedOption` + **`junctionVersion`** (the 5th identity shape,
  never `bridgeVersion`). `mixedCacheKey` is built from the **real
  resolved point-id/IdButur set** (sorted) + the versions that can
  change that set — never from the direction-dependent `geometryId` and
  never forcing sharing when the real sets genuinely differ. Measured:
  both directions of `egilsstadir↔isafjordur` (via-hrutafjordur) share
  one bucket (3 upstream calls, not 6); `selfoss↔budardalur` (via-
  baulan) does **not** share across direction (its own
  hellisheidi-east/west asymmetry, same pre-existing convention
  `RING_OPTION_POINTS` already has) — 2+2 calls, correctly NOT forced
  together; the two options for the same pair never share.
- **Frontend**: `src/pages/winterRoutePairClassification.js` gets a 5th
  identity kind, `"mixed"` (checked right after `"bridge"` in
  `identityKindFor`), plus `isMixedRingWestfjordsPair`/
  `isValidMixedOption` (a frontend-only duplicate of the backend
  predicate, same bundler-boundary convention every prior round uses).
  `WinterRoute.jsx`: `hasValidIdentityShape` gets the matching 5th-shape
  branch; `isDataEligible`/`dataOption` get the same P8a-style gate the
  ring-option pairs already have (`isMixedPair && (mixedSelectedOption
  === "via-baulan" || ... === "via-hrutafjordur")`); the GEOMETRY
  response's `tier: null` + 2-component cross-tier check (previously
  bridge-only) now also covers mixed pairs. The existing generic
  options-radio UI (`winterRouteOptionLabelKey`, `opt.id`-keyed,
  `onSelectOption`) needed **no JSX change at all** — it already renders
  whatever `options[]` the geometry response carries. `src/lib/
  winterRouteGeometryResponse.js`: `winterRouteOptionLabelKey` maps
  `via-baulan`/`via-hrutafjordur` to two new i18n keys; the bridge-only
  `tier: null` check is broadened to cover both cross-tier pair kinds.
  **i18n** (`src/i18n/translations.winterRoute.js`): IS "Um
  Bröttubrekku"/"Um Hrútafjörð", EN "Via Bröttubrekka"/"Via
  Hrútafjörður" — literal strings tested (not key-comparisons) in both
  the backend handler and the real-rendered UI.
- The existing rejection-notice copy (section "`OPTION_OUTSIDE_LIMIT`")
  is fully generic ("the longer route... isn't offered for these
  places... choose the shorter route below") and needed no change —
  reused as-is for mixed pairs, same recovery button/flow.

## 5. Testing, performance, delivery

**Numeric survey, independently measured against the real resolver**
(`mixedRingWestfjordsRoute.test.js`, run directly, not re-typed): of the
29 unordered pairs (58 ordered directions) this module's own scope
covers (the one reserved bridge pair's 2 directions are excluded from
this module's own counts, unlike Jonesy's own PROMPT_REVIEW umferð 2
figures, which additionally counted the bridge pair in the full
60-direction matrix) —

- 54 directions offer both options; 4 offer `via-baulan` only
  (`selfoss↔budardalur`, `hella↔budardalur`, both directions — the
  excluded `via-hrutafjordur` is +185.6 km over, matching Jonesy's own
  figure exactly).
- Default is `via-baulan` on 38 directions, `via-hrutafjordur` on 20
  (Jonesy's own 40/20 figures additionally counted the 2 reserved bridge
  directions, both `via-baulan`-equivalent; 40-2=38 reconciles exactly).
- Max real difference among both-offered directions: 89.35 km
  (`flokalundur↔selfoss`), matching Jonesy's own figure to the metre.
- No edge is ever driven twice within one composed mixed route (checked
  on 5 representative pairs/options with the same `(sourceId, vertex-
  edge)` technique `ringOptionEdgeOverlap.test.js` already uses).

**Test files touched/added, all green:**

- `api/_lib/winterRoute/ringNCutOption.js` — additive only (new raw-
  point overload); existing 90 tests across its own + 5 sibling test
  files re-run standalone, unchanged.
- `api/_lib/winterRoute/mixedRingWestfjordsRoute.test.js` (new, 31
  tests): junction coordinates, `decideMixedOption` boundaries,
  representative/full-survey offered-default figures, full data shape,
  rejection/invalid-option handling, cache-key sharing semantics, no-
  duplicate-edge checks.
- `api/winter-route-geometry.test.js` (regression updates): every
  existing "still unsupported"/"400 unknown_place_id" assertion that
  happened to probe a pair now connected by this round (10 such
  assertions across 7 tests) updated to the real new `geometry_only`
  behavior, including a full rewrite of the explicit "regression:
  not-yet-approved mixed pairs" test (now "these are now approved and
  geometry_only"). No other existing assertion changed.
- `api/winter-route-data.test.js` (regression updates + new describe
  block, 11 new tests): 5 generic "unsupported pair" probes that
  happened to land on a now-connected pair swapped to a genuinely
  unmapped place (`keflavik`) or updated to the real `invalid_option`
  behavior; new `"mixed ring<->Westfjords pairs"` describe block
  (option validation, distance-rule rejection, identity shape, geometry
  mismatch, cache sharing/non-sharing, repeated-request TTL, forecast
  point mapping, closure isolation).
- `src/pages/winterRoutePairClassification.js`/`winterRoutePairParity.test.js`
  (regression updates + new describe block, 4 new tests): the repo-
  checked frontend/backend parity test gets a 5th layer
  ("Ticket #493, network-connection"), and the combined 13-place total
  is recomputed (112 supported, up from 54; 44 unsupported, down from
  102) — both numbers derived in the test itself from
  `WINTER_ROUTE_PLACES`, never hardcoded independently of the
  predicates being tested.
- `src/lib/winterRouteGeometryResponse.test.js` (regression updates):
  the exhaustive 121-row real-handler-generated `CONTRACT_121` table
  re-generated against the real handler (110 `geometry_only`/11
  `same_place`/0 remaining unsupported among the 11 UI places — every
  one of them is now connected); a few generic "any unsupported/
  unknown_place_id reason" fixtures that happened to use a pair now
  connected swapped to a still-genuinely-unmapped place.
- `src/pages/WinterRoute.test.jsx` (regression updates + 2 new tests):
  3 tests that relied on `budardalur↔selfoss` being an inert, data-
  ineligible generic placeholder pair updated to the new real
  cross-tier (`tier: null` + 2 components) shape, deliberately omitting
  `selectedOption` so they stay data-ineligible exactly as before (never
  forced to use an unselectable place, since this UI's Frá/Til fields
  only ever offer the 11 UI places); 2 new literal-IS/EN-text tests for
  the `via-baulan`/`via-hrutafjordur` radio labels.

**Full suite**: `npx vitest run` (via `./node_modules/.bin/vitest.cmd
run`, the known working invocation in this shell) — **254 files, 4199
tests, all green**. `npm run lint` — clean, whole repo. `npm run build`
— succeeds (pre-existing >500kB chunk-size warning, unrelated to this
round).

**Bounded real-browser STUB round** (`docs/ai/tasks/ticket-493/network-
connection/evidence/browser/`, re-runnable via its own `README.md`):
Reykjavík↔Ísafjörður at 360px/IS, Egilsstaðir↔Ísafjörður at 1280px/EN,
driving the real dev build in real Chromium via Playwright, stubbing
only `/api/winter-route-geometry`/`/api/winter-route-data` with
fixtures generated from the real, unmocked resolver/handler (never
hand-typed). **8/8 checks passed**: both options render on both pairs;
the option the real resolver actually returns as `default` (`via-baulan`
for Reykjavík↔Ísafjörður, `via-hrutafjordur` for Egilsstaðir↔Ísafjörður)
is the one pre-selected; after switching to the other option, the
page's own largest-gap text matches the real chainage-derived gap for
that option exactly (154.8 km and 78.6 km respectively); the time
slider renders; the real composed route line renders on the map (seen
in the captured screenshot). One real bug was caught and fixed during
this round, but in the **evidence script's own fixture generator**, not
in any production file: an hour-string format mismatch against
`validForecastShape`'s `Date.parse` convention, causing the data
response to be (correctly) rejected as malformed until fixed — see the
evidence `README.md`'s own "one real bug" section for the full account.
Screenshots and the full `results.json` ledger are committed under that
evidence directory.

## Files changed/created this round

```
 M api/_lib/winterRoute/ringNCutOption.js          (additive: composeRingLegToPoint)
?? api/_lib/winterRoute/mixedRingWestfjordsRoute.js       (new resolver)
?? api/_lib/winterRoute/mixedRingWestfjordsRoute.test.js  (new, 31 tests)
 M api/winter-route-geometry.js                    (new mixed-pair branch)
 M api/winter-route-geometry.test.js               (regression updates, see §5)
 M api/winter-route-data.js                        (new mixed-pair branch)
 M api/winter-route-data.test.js                   (regression updates + 11 new tests)
 M src/pages/winterRoutePairClassification.js      (5th identity kind "mixed")
 M src/pages/winterRoutePairParity.test.js          (new layer + recomputed totals)
 M src/lib/winterRouteGeometryResponse.js           (cross-tier check broadened, 2 new label keys)
 M src/lib/winterRouteGeometryResponse.test.js      (regenerated 121-row table, label test)
 M src/pages/WinterRoute.jsx                        (5th identity shape, data-eligibility gate)
 M src/pages/WinterRoute.test.jsx                   (regression updates + 2 new literal-label tests)
 M src/i18n/translations.winterRoute.js             (4 new IS/EN strings)
 M docs/ai/CURRENT.md                               (Stage transitions, this round's handoffs)
?? docs/ai/tasks/ticket-493/network-connection/evidence/browser/  (gen-fixtures.mjs, browser-check.mjs,
      fixtures.json, 4 screenshots, results.json, README.md)
?? docs/ai/tasks/ticket-493/network-connection/cc-report.md       (this file)
```

No change to any `server_data/*.json` file, no new synthetic connector
line, no new dataset, no new dependency, no `drivingAccess` claim beyond
`UNVERIFIED`, no Free/Pro or scoring change, no backend architecture
expansion beyond the one new resolver module this task explicitly
authorized.

## Mörk — deferred, not blockers

- A new Hrútafjörður/Strandir-area forecast point is **not** added this
  round, per D1 (Ripley-confirmed) — the real, honest largest-gap
  figures (up to ~187 km on the Hrútafjörður side) are surfaced as-is,
  not papered over. Flagged as the next data package, not implemented
  here.
- `drivingAccess: "UNVERIFIED"` throughout, unchanged — this round adds
  no driving-authority claim.
- The data-endpoint evidence fixtures' own road/weather VALUES are
  synthetic placeholders (the real identity/length/point/idbutur
  structure is real) — this round never made a live Open-Meteo/
  Vegagerðin network call, per the approved prompt's own "engin ný
  veitukallsheimild" constraint.
- All 56 owner-package places remain the overall #493 goal; this round
  closes only the 5-ring×6-Westfjords connection described in the
  approved prompt. #493 itself stays open.

## Próf/lint/build — this lota

- `./node_modules/.bin/vitest.cmd run` (full suite): 254 files, 4199
  tests, all green.
- `npm run lint`: clean, whole repo.
- `npm run build`: succeeds.
- Bounded real-browser STUB round: 8/8 checks passed (see above).

## Stöðvun (Umferð 1)

CC_COMPLETE. No commit/push/deploy/GitHub-write/issue-close performed or
requested. Stopping for Jonesy/Ripley review (`CC búinn`).

---

## Umferð 2 — 2026-12-03 (approved-prompt-v2.md, F1/F2 leiðrétting + O1–O3)

Jonesy's RESULT_REVIEW umferð 1 (`result-review.md`) found two real
blockers in Umferð 1's own delivery and three neglected deliverables.
Both blockers are now fixed, demonstrated red→green with new tests, and
O1–O3 are delivered. This section **corrects** Umferð 1's own report:
the `78,6 km`/`74,2 km` largest-gap figures claimed there were wrong
(see F2 below) — this is a factual correction, not a new feature.

### F1 (blocker, fixed) — wrong weather on the wrong point after a shared cache-hit on the reverse direction

**The real bug** (Jonesy's own finding, independently reproduced here):
`winter-route-data.js`'s mixed branch built `canonicalPoints` in the
REQUESTING direction's own travel order, but `mixedCacheKey` shares one
cache bucket across BOTH directions whenever their real point sets
match. `buildForecastPayload` looks up `forecastResult.points` by
position via `canonicalIndexById` (built from the CURRENT request's own
`canonicalPoints`) — but `forecastResult.points` is actually indexed in
whichever direction's travel order happened to win the single-flight
fetch. When the two directions' own travel orders differ (which they
almost always do), the second direction's response silently showed
**another point's own weather**, with no error.

**Fix** (one line, per approved-prompt-v2.md F1): `canonicalPoints`
is now `mixedForecastPoints([...geo.pointIds].sort())` — a fixed,
direction-independent order (sorted by id), matching the same
`[from,to].sort()`-style canonical-reorder convention every sibling
Westfjords/bridge module already uses. `displayPoints` keeps
`mixedForecastPoints(geo.pointIds)`, the real requested travel order,
unchanged. No change to fetch/validation/cache-bucket separation logic.

**Red→green, demonstrated directly** (not asserted from memory): the
fix was temporarily reverted (`canonicalPoints = mixedForecastPoints(geo.pointIds)`,
the old behavior) and the new test suite below was re-run — **6 of 6
new F1 tests failed**, reproducing exactly Jonesy's own finding (wrong
`returnedLatitude`/`returnedLongitude` on the second direction's own
response, e.g. point `isafjordur-route` — lat 66.07 — returned for a
request whose real point was `egilsstadir-route` — lat 65.26). The fix
was then restored and the same 6 tests pass.

**New tests** (`api/winter-route-data.test.js`, 6 new, per P1/P2): all
3 pairs P1 names (`egilsstadir↔isafjordur` via-hrutafjordur,
`reykjavik-raudavatn↔isafjordur` via-baulan, `seydisfjordur↔holmavik`
via-hrutafjordur), each in both request orders (forward-then-reverse
and reverse-then-forward, via `Promise.all` so the single-flight race
is real, not simulated), using a MARKED fetch stub
(`mixedForecastApiResponse`, already echoes each request's own
requested latitude/longitude back as `returnedLatitude`/
`returnedLongitude`) — every point on every response is checked against
its own `requestedLat`/`requestedLon` (lat/lon echo) AND its own
`elevation`/`series.temperature_2m[0]` (built from the point's real
position in the single shared upstream request) and against the point-
id order itself. All confirm exactly 1 forecast call / 3 upstream calls
total per pair (shared bucket, not doubled).

### F2 (blocker, fixed) — "ghost" Þröskuldar point on 40 of 112 routes, largest gap underestimated by up to 9.4 km

**The real bug** (Jonesy's own finding, independently reproduced here):
`mixedRingWestfjordsRoute.js` determined point membership by literal
coordinate presence alone, without the Þröskuldar guard
`westfjordsCompletionRoute.js`'s own P3(a) already has.
`throskuldar-south-route` shares its own native x/y with a vertex on
the UNRELATED Gilsfjörður–Klettsháls line (3755 v15 / 3754 v0), so it
was wrongly attached to every `via-baulan` route toward Flókalundur/
Ísafjörður/Patreksfjörður/Tálknafjörður from all 5 ring places, both
directions (40 of 112 routes) — even though none of those routes
actually drive the real Þröskuldar pass (IdButur `907000037` is not on
any of their own real IdButur lists). Consequence: a point not on the
road was sent to the forecast feed and shown as route weather; the real
largest gap on those 40 routes was underestimated (74.2/78.6 km shown,
83.6 km real — up to 9.4 km short); the measured point-count maximum
was 25 instead of the real 24.

**Fix** (per approved-prompt-v2.md F2/P3, literal duplicate of
`westfjordsCompletionRoute.js`'s own small constant, per the approved
prompt's "einfaldasta mynstri" instruction — not a shared import/
refactor across resolvers): `THROSKULDAR_IDS`/`THROSKULDAR_IDBUTUR`
added to `mixedRingWestfjordsRoute.js`; `throskuldar-south-route`/
`throskuldar-pass-route` now count as on-route only when the real
route's own `idButurOrder` actually contains `907000037`.

**Red→green, demonstrated directly**: the guard was temporarily
disabled (`if (false && ...)`) and the new F2 test suite below was
re-run — **3 of 4 new tests failed** exactly as expected (the 4th,
confirming a route that DOES cross Þröskuldar keeps both points, does
not depend on the guard and correctly stayed green throughout). The
guard was then restored and all 4 pass. One test-authoring mistake was
caught and fixed during this exercise: the approved prompt's own prose
names "Egilsstaðir→Hólmavík via-hrutafjordur" as the example route that
DOES cross Þröskuldar, but this module's own real measurement shows the
real `907000037` section is on `egilsstadir↔holmavik`'s **via-baulan**
option instead — the test now asserts the measured pair, not the
prose example.

**New tests** (`api/_lib/winterRoute/mixedRingWestfjordsRoute.test.js`,
4 new, per P2/P3): the exact red example from the approved prompt
(`reykjavik-raudavatn→flokalundur` via-baulan has no Þröskuldar point);
all 5×4×2 = 40 via-baulan directions toward
Flókalundur/Ísafjörður/Patreksfjörður/Tálknafjörður confirmed
Þröskuldar-free; the one real route that does cross `907000037`
(`egilsstadir↔holmavik` via-baulan) keeps both Þröskuldar points in the
correct chainage order; and a full 112-route re-survey confirming the
real max point count is now 24 (not 25) and the real Baulan/Hrútafjörður
gap ranges exactly match Jonesy's own re-measurement (64.4–83.6 km /
128.6–186.7 km).

### N1 — point-membership rule (no code change, per Jonesy's own recommendation)

Jonesy's own finding: literal-XY membership on the real composed path
(plus the existing IdButur special rules, now including the F2 guard
above) correctly keeps `egilsstadir-route` and `nordura-route` on 24
routes each, where a stricter single-`(sourceId,vertexIndex)` rule
(the rule as literally written in the original approved-prompt-v1.md,
following Jonesy's own PROMPT_REVIEW round) would have DROPPED a real
endpoint just because its own line starts on an adjacent source segment.
Per approved-prompt-v2.md P4/N1, no code change was made here — the
existing coordinate-presence technique (now F2-guarded) already matches
the corrected rule; Ripley is to update the written rule in a future
prompt. Measured directly: no OTHER new point id appears in this
comparison beyond `egilsstadir-route`/`nordura-route` — no STOP needed.

### O1 — saved offline coverage table (delivered this round)

`docs/ai/tasks/ticket-493/network-connection/evidence/coverage/`
(`gen-coverage-table.mjs`, re-runnable, no network/server; `README.md`;
`coverage-table.json`, 118 rows — 58 ordered mixed directions × 2
options = 116 rows [offered and distance-excluded alike] + the 2
reserved bridge-pair rows for comparison). Run **after** the F2 fix, so
the gap/point figures are the corrected ones. Summary, matching
Jonesy's own re-measurement exactly: 112 real offered routes (54 both-
option + 4 via-baulan-only), max point count 24, Baulan gap range
64.4–83.6 km, Hrútafjörður gap range 128.6–186.7 km.

### O2 — longest offered route's point count and forecast-GET URL length (delivered this round)

`evidence/coverage/o2-longest-route-path-length.json`: longest offered
route is `seydisfjordur↔isafjordur` (via-baulan), **24** real points,
forecast-GET URL length **1026** characters (own measurement, via the
real `buildForecastUrl` serialization, no `apikey` param present/
logged — close to, but not asserted identical to, Jonesy's own
independent figure of 1037, since that's an inherently small-variance
measured value, not a runtime constant). Stubbing proves the request/
cache contract only, never real upstream byte-limit tolerance, which
remains unconfirmed; no network call was made to produce this number.

### O3 — Reykjavík↔Búðardalur comparison and the Strandir/Hrútafjörður-Hólmavík next-package note (delivered this round)

Recorded in `evidence/coverage/README.md` (no pre-existing dedicated
coverage file for this ticket to update otherwise): the existing,
unchanged `bridgeRoute.js` resolver gives **143 043 m** for
Reykjavík(Rauðavatn)↔Búðardalur; the mixed-composition internals (this
exact pair is deliberately excluded from the public mixed resolver, so
this is a re-stated one-off figure from Umferð 1's own verification,
not recomputed by `gen-coverage-table.mjs`) give **143 080.5 m** via
Baulan (+37.5 m, the already-documented bridge-vs-mixed-composition
difference) and **328 718.8 m** via Hrútafjörður. A new Hrútafjörður–
Hólmavík/Strandir-area forecast point, to close the 128.6–186.7 km
Hrútafjörður-side gaps, is recorded as the next coverage package — not
implemented this round (D1, Ripley-confirmed, unchanged from
approved-prompt-v1.md).

### Bounded browser-fixture re-run (P5, delivered this round)

The SAME two pairs/viewports as Umferð 1 (`reykjavik-raudavatn↔isafjordur`
at 360px/IS, `egilsstadir↔isafjordur` at 1280px/EN) re-run after the F2
fix, from freshly-regenerated real-handler fixtures, now ALSO checking
the largest-gap text on the DEFAULT option's own render (Umferð 1 only
ever checked the gap after switching away from the default — so the
default option's own figure, the one F2 actually got wrong for
`via-baulan` on both these pairs, was never verified the first time).
**10/10 checks passed**: `reykjavik-raudavatn→isafjordur` via-baulan
(default) now correctly shows **83,6 km** (was wrongly 74,2 km in
Umferð 1's own screenshot); `egilsstadir→isafjordur` via-baulan (the
non-default option here) now correctly shows **83.6 km** (was wrongly
78.6 km in Umferð 1's own screenshot, the exact "stemmir nákvæmlega"
figure Jonesy flagged as being the *wrong* value — Umferð 1's own report
had mistakenly treated that match as confirmation). Hrútafjörður-side
figures (154.8 km / 186.7 km) are unchanged, as expected. Umferð 1's own
four screenshots and `results.json` are preserved, unmodified, under
`evidence/browser/umferd1-f2-rangt/` as the historical record of the
wrong F2 result (per the approved prompt: "ekki nýja víðtæka
myndalotu" — this is a re-run of the existing bounded check, not a new
broad screenshot round).

### Full suite / lint / build — this round

`./node_modules/.bin/vitest.cmd run`: **254 files, 4209 tests, all
green** (4199 + 10 new: 6 F1 + 4 F2). `npm run lint`: clean, whole repo.
`npm run build`: succeeds. No new fullsuite/mutation campaign beyond
the one re-run above (per the approved prompt's own scope limit).

### Files changed/added this round

```
 M api/winter-route-data.js                                  (F1: canonicalPoints sorted)
 M api/_lib/winterRoute/mixedRingWestfjordsRoute.js            (F2: Þröskuldar guard)
 M api/winter-route-data.test.js                               (+6 F1 tests)
 M api/_lib/winterRoute/mixedRingWestfjordsRoute.test.js       (+4 F2 tests)
 M docs/ai/CURRENT.md                                          (Stage transitions, this round's handoffs)
?? docs/ai/tasks/ticket-493/network-connection/evidence/coverage/   (O1/O2/O3: script, README, 2 JSON outputs)
?? docs/ai/tasks/ticket-493/network-connection/evidence/browser/umferd1-f2-rangt/  (Umferð 1's own wrong-F2 screenshots/results, preserved as history)
 M docs/ai/tasks/ticket-493/network-connection/evidence/browser/fixtures.json      (regenerated post-F2)
 M docs/ai/tasks/ticket-493/network-connection/evidence/browser/browser-check.mjs  (P5: also checks the default option's own gap text)
 M docs/ai/tasks/ticket-493/network-connection/evidence/browser/results.json       (re-run, 10/10)
 M docs/ai/tasks/ticket-493/network-connection/evidence/browser/*.png              (re-captured, correct gap text)
 M docs/ai/tasks/ticket-493/network-connection/evidence/browser/README.md         (updated with the corrected figures)
 M docs/ai/tasks/ticket-493/network-connection/cc-report.md                       (this Umferð 2 section)
```

No change to routing, option/default/100km rule, junction coordinates,
place lists, or any UI beyond what F1/F2 and the evidence updates
required. No new dataset/connector/dependency/network call. No
`server_data/*.json` change.

### Mörk — Umferð 2

Planar measurements; `drivingAccess` UNVERIFIED, unchanged. F1's own
marked-fetch weather values are stubbed and prove ordering/consistency
only, never real upstream behavior. No network call was made anywhere
in this round. No visual PASS beyond the one bounded re-run above (no
new broad screenshot campaign). `OPEN_METEO_API_KEY` never printed,
only its absence/presence checked where relevant. #493 stays open; all
56 owner places remain the overall goal; Akureyri/Snæfellsnes/other
places remain outstanding, unaffected by this round.

### Stöðvun (Umferð 2)

CC_COMPLETE. No commit/push/deploy/GitHub-write/issue-close performed
or requested at any point in this round. Stopping for one Jonesy/Ripley
result-review of this correction round (`CC búinn`), per
approved-prompt-v2.md's own handoff section — no third result-review
round on this same deliverable without an explicit owner decision.
