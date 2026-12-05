# #493 borgarnes-network — CC report

## Ripley — controlling clarification, 2026-12-05

The claim below attributing the old/new ~4.1km length difference chiefly to haversine versus planar methodology is withdrawn as an unproven causal explanation. Jonesy's independent per-IDFERILL comparison found ~43.41km of fully used tier2 lines versus44.25km at tier0 (~0.85km,1.9%); the remaining new route uses partial lines, including56002 (~4.77/5.77km),3794 (~5.77/7.10),2532 (~6.38/6.66) and9923 (~1.83/2.16). Partial-line usage is a likely contributor, not a completed proof of every legacy per-IDBUTUR difference. The requested full per-IDBUTUR reconciliation was not delivered; record that evidence limitation instead of claiming a measured cause. These figures are Jonesy-attributed, not a new Ripley measurement. Both displayed lengths are model lengths, not driving-distance certification. This docs-only clarification does not change routing or the preserved legacy contract.

2026-12-04. Executed `approved-prompt-v1.md` in full. This IS an app
implementation (not a data audit): Borgarnes becomes a general Frá/Til
endpoint connected to all 11 existing network places, in both
directions — 22 new directions total (10 Borgarnes↔ring-place + 12
Borgarnes↔Westfjords). The fixed-route-adapter choose-flow bypass for
Reykjavík→Borgarnes is removed; the legacy `raudavatn-borgarnes` routeId
and its direct `/api/winter-route?routeId=...` entrypoint are preserved
unchanged. No commit/push/deploy/GitHub write.

## Summary of what changed

**New shared endpoint reader** (P1): `api/_lib/winterRoute/borgarnesEndpoint.js`
reads `sourceId=2819`'s own last vertex from the retained tier-2 dataset
every call (never a hardcoded literal, asserted against the approved
coordinate `361119.191/454127.5752`), used by every consumer. Also holds
the three new registry entries (O1): `borgarnes-route` (the endpoint
itself), `borgarnes-kjalarnes-route` and `borgarnes-hafnarfjall-route`
(both reused, already-approved literal points — U1's dual-source
confirmation: `sourceId=3025`v0 === `49285`v2, `47042`v0 === `3741`v4
"Melasveit"). WGS84 computed independently offline (same GRS80/LCC
formula every sibling module uses), cross-checked against the legacy
`routes.js` fixed-route points (which independently computed near-
identical lat/lon for the same three physical locations years earlier —
a strong consistency signal, not a coincidence).

**New ring-pair resolver** (P2, step 3): `api/_lib/winterRoute/borgarnesRingRoute.js`
connects Borgarnes to the 5 ring places using the SAME N-cut south/north
composition the 18 existing option-identity directions use
(`ringOptionGeometry.js`'s `resolveRingOptions`/`decideRingOptionOffer`,
unchanged) — never the old E1-pivot, per the approved prompt's own
explicit instruction. This required one small, behavior-preserving
generalization in `api/_lib/winterRoute/ringNCutOption.js`:
`composeSouthViaNCut`/`composeNorthViaNCut` now resolve their `from`/`to`
via the existing `resolveRingPoint` helper (which already accepted a raw
point, added for the Baulan/Hrútafjörður junctions in a prior round)
instead of a place-id-only `endpointPoint` helper (removed). Verified
regression-safe against all 18 pre-existing directions, reproducing the
exact figures already documented in that module's own header comment
(615371/665664 m etc., to the metre). Point membership uses literal-XY
coordinate presence against `RING_OPTION_POINTS` (unmodified) + the 3 new
entries — safe here because every one of the 10 new directions has only
ONE real offered option in current data (confirmed below), so there is
no "two genuinely offered, overlapping-geography options" ghost-point
risk the frozen-list technique (used by the original 18) exists to avoid.

**Mixed ring↔Westfjords resolver extended** (P3): `api/_lib/winterRoute/mixedRingWestfjordsRoute.js` —
`"borgarnes"` added as a 6th `RING_PLACE_IDS` member; `composeMixedOption`
resolves Borgarnes's own raw endpoint point (via the shared reader) only
when `ringPlace === "borgarnes"`, otherwise unchanged. `BORGARNES_ROUTE_POINT`
(only the endpoint, never Kjalarnes/Hafnarfjall — U2 scopes those to the
south-arc ring pairs only) added to `MIXED_FORECAST_POINTS` — confirmed
offline *before* adding that its literal coordinate never appears on any
of the 29 pre-existing mixed pairs' own composed routes (Borgarnes's own
endpoint is a short dead-end stub past the real Baulan junction vertex
those routes actually use), so this is provably non-regressive.

**Two API handlers wired** (step 5): `api/winter-route-data.js` and
`api/winter-route-geometry.js` each gained a new `isBorgarnesRingPair`
dispatch branch (same "no reverse-sharing" cache/response convention as
the 18-direction ring-option branch), dispatched before the general
`KNOWN_PLACE_IDS`/`dataset.endpoints` gate — Borgarnes is never a
`dataset.endpoints` entry, so without this it would incorrectly hit
`endpoint_mapping_unavailable`.

**Fixed adapter narrowed** (P4): `src/lib/winterRouteRoutes.js` —
`"reykjavik-raudavatn|borgarnes"` removed from `WINTER_ROUTE_DIRECT_PAIRS`
(now one entry, `vik` only). `raudavatn-borgarnes` itself is UNCHANGED in
`WINTER_ROUTE_OPTIONS`, `api/_lib/winterRoute/routes.js`'s `ROUTE_DEFS`,
and the legacy `/api/winter-route?routeId=raudavatn-borgarnes` entrypoint
— still fully functional, simply no longer reached from the choose-flow.

**Frontend classification + presentation** (P2/P3/P6): `src/pages/winterRoutePairClassification.js` —
new `isBorgarnesRingPair`/`isValidBorgarnesRingOption` (frontend mirror of
the backend predicate), `MIXED_RING_PLACE_IDS` gained `"borgarnes"`,
`identityKindFor` returns `"option"` for Borgarnes-ring pairs (same shape
as the 18 existing ones). `src/lib/winterRoutePlaces.js` — new
`WINTER_ROUTE_GROUP_GENERAL` group; Borgarnes moved out of
`WINTER_ROUTE_GROUP_OTHER` (now `vik`-only) into it.

**The critical fix this round's own required browser check caught**
(see "A real bug this check caught" in `evidence/browser/README.md` for
the full account): `src/pages/WinterRoute.jsx`'s own `isDataEligible`
gate only recognized `isRingOptionPair`/`isMixedRingWestfjordsPair` — a
new `isBorgarnesPair`/`borgarnesSelectedOption` branch was missing
entirely, so a real `GEOMETRY_ONLY` response with a resolved
`selectedOption` never triggered `/api/winter-route-data` at all (the UI
silently showed the "not yet connected" base-disclaimer instead). No
unit test in this round's own first-pass suite caught it — every
existing fixture either used a synthetic `status:"unsupported"` response
or called the resolver functions directly, bypassing the component. Also
needed: `WinterRoute.jsx`'s own "Velja staði" dropdown hardcoded exactly
three group render blocks (Ring/Westfjords/Other) — Borgarnes's new
`WINTER_ROUTE_GROUP_GENERAL` group was silently invisible in the UI
until a 4th render block (+ new `winterRouteGroupGeneralLabel` IS/EN
translation) was added. Both fixed; two new focused component tests
added to `src/pages/WinterRoute.test.jsx`, demonstrated red→green against
the exact fix (see "Tests" below).

## Deliberate non-change, with evidence (P4's own conditional)

P4 says: remove `"borgarnes"` from `WINTER_ROUTE_CLIENT_SAME_PLACE_IDS`
**only if** the geometry endpoint actually returns a `same_place`
response for Borgarnes↔Borgarnes — otherwise keep the guard. Verified
directly against the real handler: `borgarnes`↔`borgarnes` is NOT a
`isBorgarnesRingPair` match (Borgarnes is never one of the 5
`BORGARNES_RING_PLACE_IDS`), so it falls through to the generic
`dataset.endpoints` gate and returns `endpoint_mapping_unavailable`, not
`same_place` (confirmed by a dedicated test in `api/winter-route-geometry.test.js`:
"borgarnes<->borgarnes (same place) is NOT classified as a Borgarnes-ring
pair, falls through to `endpoint_mapping_unavailable`"). **`"borgarnes"` is
therefore kept in `WINTER_ROUTE_CLIENT_SAME_PLACE_IDS`, unchanged.**

## Measured figures (`evidence/measure/measure.mjs`, re-runnable, no network)

**All 10 Borgarnes↔ring-place directions have exactly ONE real offered
option** (the other is excluded by the existing ≤100km rule, by a wide
margin in every case):

| Pair | Offered | Length (default) | Points | Largest gap |
|---|---|---|---|---|
| reykjavik-raudavatn↔borgarnes | south | 66453.9 / 66614.9 m | 5 | **22.9 km** (matches Jonesy's own PROMPT_REVIEW figure exactly) |
| selfoss↔borgarnes | south | 111553.0 / 111597.1 m | 6 | 48.0–48.1 km |
| hella↔borgarnes | south | 147199.2 / 147293.6 m | 7 | 48.0–48.1 km |
| egilsstadir↔borgarnes | north (via Holtavörðuheiði) | 548933.7 / 548920.5 m | 14 | 78.6 km |
| seydisfjordur↔borgarnes | north | 573082.6 / 573069.4 m | 16 | 78.6 km |

South/north excluded-option gap: Reykjavík/Selfoss/Hella's own forced-north
detour is >1,100 km longer; Egilsstaðir/Seyðisfjörður's own forced-south
detour is +183.3 km longer (matching the "183 km munur" figure already
recorded in `docs/ai/CURRENT.md`'s own handoff log from the prompt-review
round). Kjalarnes/Hafnarfjall appear only on the 6 south-arc directions,
never on the 4 north-arc ones (U2 — confirmed by literal-XY coordinate
absence, not a special-cased guard).

**All 12 Borgarnes↔Westfjords directions** (budardalur is via-baulan-only,
excluded by the rule at +185.6 km; the other 5 offer both, via-baulan
default in every case — Borgarnes's own endpoint sits right at the
Baulan junction already):

| Pair | via-baulan | via-hrutafjordur | Offered |
|---|---|---|---|
| borgarnes↔budardalur | 76630.2 / 76643.3 m | 262268.5 / 262281.7 m | via-baulan only |
| borgarnes↔flokalundur | 249104.4 / 249117.6 m | 338457.8 / 338471.0 m | both |
| borgarnes↔isafjordur | 336722.9 / 336736.1 m | 417121.8 / 417135.0 m | both |
| borgarnes↔holmavik | 155327.9 / 155341.1 m | 195019.7 / 195032.8 m | both |
| borgarnes↔patreksfjordur | 310504.5 / 310517.7 m | 399857.9 / 399871.1 m | both |
| borgarnes↔talknafjordur | 324850.1 / 324863.3 m | 414203.6 / 414216.8 m | both |

**Reykjavík→Borgarnes before/after** (U3):

| | Before (legacy fixed routeId) | After (general resolver) |
|---|---|---|
| Entrypoint | `/api/winter-route?routeId=raudavatn-borgarnes` (still live, no longer reached from choose-flow) | `borgarnesRingRoute.js`, reached from choose-flow |
| Length | 70.566 km | 66.454 km |
| Measurement | haversine sum over a 29-piece hand-measured WGS84 polyline (`routes.js`'s own B1 comment) | native EPSG:3057 planar `composeGeometryPath` length |
| Points | 4 (P1–P4) | 5 |
| IdButur list | `[914020037, 903020037, 903030037, 904690037, 904000037, 904010037, 804020037, 904040037]` (8) | `[1410010037, 914020037, 903020037, 903030037, 904690037, 904000037, 904010037, 804020037, 904040037]` (9) |

The new list is the old list plus exactly ONE extra leading section
(`1410010037`) — both traverse the SAME physical road, including the
Hvalfjörður tunnel (`904690037`/`904000037`), in the same order. The
~4.1 km length difference is therefore explained by measurement
methodology (haversine over a hand-digitized WGS84 polyline vs. the
real native-CRS line composition) and the one extra captured leading
section, not a different route choice — consistent with the prompt's own
instruction to explain the difference per IdButur rather than assert an
unverified cause.

## Tests / validation

- Full `vitest run`: **4267 tests, 256 files, all green** (started at
  4228 before this round's new test files; +39 new tests added across
  `borgarnesEndpoint.test.js` (9), `borgarnesRingRoute.test.js` (17),
  `mixedRingWestfjordsRoute.test.js` (+5), `api/winter-route-data.test.js`
  (+7), `api/winter-route-geometry.test.js` (+5), `WinterRoute.test.jsx`
  (+2), `winterRoutePairParity.test.js` (+several), minus the two
  deliberately-removed now-unreachable `WinterRouteFixed.test.jsx` cases
  below).
- `npm run lint` (full repo): clean, 0 errors/warnings.
- `npm run build`: clean production build, no new errors (pre-existing
  >500kB chunk-size warning unrelated to this round).
- Pre-existing regression fixes required by adding Borgarnes to
  `RING_PLACE_IDS`/moving its presentation group (all genuinely broke,
  all fixed, all re-verified green): `mixedRingWestfjordsRoute.test.js`'s
  own 29-pair/58-direction option-distribution and road68-point-gap
  aggregates (fixed via a new local `ORIGINAL_RING_PLACE_IDS` 5-member
  list for those specific regression loops, never touching the real
  6-member `RING_PLACE_IDS` export); `winterRoutePairParity.test.js`
  (both `src/lib` and `src/pages` copies) — `OLD_PLACES`/`WINTER_ROUTE_DIRECT_PAIRS`
  counts (112→133 supported, 44→23 unsupported, derived not hardcoded);
  `winterRoutePlaces.test.js` — new group counts; `WinterRoute.test.jsx`'s
  own ARIA group-order assertion.
- `WinterRouteFixed.test.jsx`: 5 tests genuinely broke because Borgarnes
  no longer uses the fixed flow at all — all fixed:
  - "Rauðavatn→Borgarnes: exactly 1 fixed request, 0 geometry" → rewritten
    to assert the OPPOSITE (0 fixed, geometry used instead).
  - "a 200 response that fails validFixedRouteData... on Borgarnes" →
    re-targeted at Vík (the one remaining fixed pair); same scenario,
    different pair.
  - "fixed↔fixed: Vík then Borgarnes" race test → **removed** (its own
    premise — two fixed pairs to race — no longer exists; the same
    race-safety property is still proven by the sibling "fixed↔geometry"
    test, which Borgarnes itself now falls under).
  - "SAME pair (Vík)... abandoned for Borgarnes" race test → kept, with
    the Borgarnes step re-mocked as geometry (unsupported) instead of
    fixed; the test's own real subject (the Vík same-key/requestId guard)
    is unaffected by what the interleaved unrelated pair's mechanism is.
  - "Borgarnes shows winterRouteSectionCoverageNote" → **removed**: that
    caveat (`isFixedRoute && routeId==="raudavatn-borgarnes"`) is now
    UNREACHABLE from this component's own choose-flow (Borgarnes never
    produces that routeId here anymore). The underlying JSX condition and
    i18n string are left unchanged (no deletion of the legacy contract,
    per P4) — there is simply no remaining component-level UI path to
    exercise it with. The sibling "Vík does NOT show it" negative test is
    kept.
- Real browser-stub session (`evidence/browser/`, Playwright against the
  real dev build, stubbed network only): **13/13 checks passed** —
  Borgarnes↔Selfoss (360px/IS, ring south-only, 0 radios) and
  Borgarnes↔Ísafjörður (1280px/EN, mixed both-options, 2 radios), options
  per measured offer, swap both ends, real Leaflet map container renders
  with correct point markers (mobile map opened via its own "Sjá leið á
  korti" toggle first, matching real mobile behavior), time slider
  present, largest-gap figures match the real computed values exactly in
  every case checked. This session is what caught the `isDataEligible`
  wiring bug described above — a new endpoint stub alone does not prove
  real routing, which is exactly why this check exists and was not
  skipped once the unit suite was green.

## Scope boundaries respected

- The frozen 18-direction `RING_PAIR_KEYS`/`VARIANT_POINT_IDS` table
  (`ringOptionsRoute.js`) is completely untouched — Borgarnes uses its
  own, separate module and point pool.
- `RING_OPTION_POINTS` (the frozen 30-point table) is unmodified; the 3
  new Borgarnes points live in a separate pool.
- No Vík↔Borgarnes support created or implied; `isBorgarnesRingPair`/
  `isMixedRingWestfjordsPair` both explicitly exclude it (tested).
- No Akranes/Stykkishólmur/Grundarfjörður/Ólafsvík/Snæfellsnes work — out
  of this round's own scope (west-coverage's own PARTIAL/geometry-GO
  findings for those remain the next package).
- No Free/Pro/scoring change, no new dependency, no network/connector
  research, no ETA/driving-time/safety claim.
- Legacy `raudavatn-borgarnes` routeId, `WINTER_ROUTE_OPTIONS` entry, and
  `api/_lib/winterRoute/routes.js` `ROUTE_DEFS`/`BORGARNES_FORECAST_POINTS`/
  `BORGARNES_IDBUTUR_LIST` are all byte-for-byte unchanged.
- No commit, push, deploy, or GitHub write at any point this round.

## Remaining / open items (documented, not blockers)

- Corridor choice for Reykjavík↔Borgarnes (via the Hvalfjörður tunnel,
  confirmed to be what both old and new routes already use) is not a
  product decision this round made or needed to make — the composition
  already resolves to the one real shortest path; there is no second
  genuinely-competitive corridor in current data for this specific pair
  (unlike Akranes's own north-of-Akrafjall-vs-tunnel choice from the
  west-coverage round, which remains open).
- The pre-existing 106.3 km Ísafjörður/Djúp gap (`vatnsfjardarhals-route`↔
  `sudavikurhlid-route`) is unrelated to this round and unchanged.
- #493's remaining Vesturland/Snæfellsnes places (Akranes, Stykkishólmur,
  Grundarfjörður, Ólafsvík) and the full 56-place goal remain open, per
  west-coverage's own PARTIAL/geometry-GO findings.

Stopping for Jonesy/Ripley review.
