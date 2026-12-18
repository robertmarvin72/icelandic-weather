# #517 raw-cautions — CC report

Executed `docs/ai/tasks/ticket-517/raw-cautions/approved-prompt-v1.md` only. Real implementation (not an audit round).

## What changed, in one sentence

Route Planner's wind/gust **cautions** (warnings → hazard blocker → rough-weather veto → final recommendation) now read a validated raw provider daily-max field attached to each scored day **after** scoring; the **scoring formula itself (legacy `windMax`/`windGust`, points, penalties, totals) is numerically untouched** for every fixture checked.

## Data boundary (source-verified, unchanged paths)

- `normalizeDailyToScoreInput → scoreDaysWithRainStreak → aggregateSiteWindow`: untouched.
- New private helpers in `relocationEngine.js`: `isValidRawCautionValue(v)` (`number && finite && >=0`; real `0` valid), `buildRawCautionByDate(daily)` (exact-date map; a date occurring more than once in `daily.time` is excluded entirely — never positional/first/last-wins), `isWindowCautionComplete(windowDays, requiredDays)` (requires `windowDays.length === requiredDays` **and** every day's `windMaxRaw`/`windGustRaw` valid — catches a short/missing requested day, not just whatever `sliceWindow` returned).
- `scoreOneSite`: after `scoreDaysWithRainStreak`, attaches `windMaxRaw`/`windGustRaw` to each scored day by exact date, **then** slices the window, then computes `windCautionComplete`. Legacy `windMax`/`windGust`/`points`/`pointsRaw`/penalties are the same objects, same values, untouched.
- `computeDayWarnings`: wind/gust axes now read `d.windMaxRaw`/`d.windGustRaw` (strict typeof/finite check) instead of `d.windMax`/`d.windGust`. Rain/temperature axes and the configured `getHazardsConfig` thresholds/comparators are unchanged. The same raw-basis function is used for `baseByDate`, candidate explain days, and returned base explain days — one function, no second implementation.
- `getCandidateHazardBlocker` / `getRoughWeatherWindow` (the #168 veto): unchanged functions, now fed by the new raw-basis warnings — this is the intended mechanism, not a separate rewrite.
- `detectHazardWindow` (raw-hourly, narrative-only): untouched, still never passed into `decideCandidate`. Confirmed independent via a new test (`relocationEngine.rawCautions.test.js`, "raw-hourly narrative stays independent") — calm raw daily caution + a real hourly hazard streak produces zero daily warnings **and** a real `hazardWindow` narrative at the same time.
- `routeRisk.js`: not touched, not read for this change beyond the existing `routeRiskData?.routeRisk === "HIGH"` downgrade already in `routePlannerSummary.js`.

## Missing-data policy (as specified, items 4–7 of the prompt)

- `hazardImproved` is forced `false` whenever `windCautionIncomplete` is true — a known candidate warning is never compared against an incomplete base/candidate set to fabricate an improvement. Verified with a test where the base's own window is incomplete.
- Unknown/incomplete days contribute **no** warning (not a fabricated calm, not a fabricated hazard) and so cannot extend a rough-weather streak — verified (`roughWeatherWindow.dayCount` counts only the real warn-level days, skipping the unknown one).
- A known high warning on one day is retained even when another day in the same window is unknown (mixed-known-plus-unknown test).
- The cap (item 6) is applied **last**, after every existing blocker/veto, directly in `decideCandidate`: `if (windCautionIncomplete && recommendation === "move") { recommendation = "consider"; aggregateType = "slight"; aggregateKey = "routeAggregateSlight"; }` — reusing the exact existing "consider"/`routeAggregateSlight` constants, never a new aggregate type. `recommendationRank` is computed from the already-capped `recommendation`, so an unknown-data result can never be internally ranked as MOVE (verified: rank `2`, never the MOVE rank `3`). An existing STAY or a stronger known blocker (candidate-only high hazard → STAY) is left exactly as-is — verified with a test where the SAME candidate is both incomplete and independently high-hazard-blocked: `hazardBlocked: true`, `hazardBlockMode: "stay"`, `recommendation: "stay"` (the known blocker wins outright, not merely capped).
- `windCautionIncomplete` is computed by the real engine, always explicitly, for every candidate: `const windCautionIncomplete = !baseScore?.windCautionComplete || !sc.windCautionComplete;` — both base and candidate incompleteness use the same cap. Propagated onto `row`/`explainCandidates[siteId]` (`windCautionIncomplete`, `baseWindCautionComplete`, `candidateWindCautionComplete`), the top-level return (`windCautionIncomplete: !!best?.windCautionIncomplete`), and `explain.base.windCautionComplete`. Verified these all agree for the same date/row in a dedicated "return fields agree" test.
- Direct/legacy `decideCandidate({...})` calls that omit `windCautionIncomplete` default to `false` — every pre-existing hand fixture in `relocationEngine.test.js`/`.timeWeight.test.js`/`.windRainIndependence.test.js`/`.roughWindow.test.js`/`.badDayVeto.test.js`/`.regression.test.js` passed **unmodified**, 19/19, confirming this default preserves old behavior exactly rather than requiring a blanket fixture rewrite (per the accepted review resolution).

## Concrete before/after (same input, old weighted-basis warnings vs new raw-basis warnings)

| Case | Weighted windMax (unchanged scoring input) | OLD warning basis (weighted) | NEW warning basis (raw) | Verdict effect |
|---|---|---|---|---|
| 18 m/s / 22 gust spike at **03:00** (night) | 8.1 | no warning (8.1 < 14 warn) | raw 18/22 → wind **high** | was unblocked → now hazard-blocked, same as the day-spike case |
| 18 m/s / 22 gust spike at **12:00** (day) | 18.0 | wind **high** (18 ≥ 18) | raw 18/22 → wind **high** | unchanged (already blocked) |
| 21.9 m/s / 27.9 gust spike at **03:00** (sub-severe night) | 9.855 (wind), 12.555 (gust) | **no warning at all** (both under the 14/20 warn floor) | raw 21.9/27.9 → wind **high**, gust **high** | was NOT hazard-blocked (could have scored "move") → now hazard-blocked, forced "stay" — the largest divergence exercised |
| 25 m/s / 27 gust, complete, full-day | — | high (already saturates regardless of time-weighting in this configuration) | high | **no change** — explicit control case |

The night/day pair is the exact "same raw18 now triggers the same tier regardless of hour" behavior the prompt asked for; the sub-severe case is the materially larger, previously-silent divergence identified in the prior audit (#517 impact assessment) and now fixed by this implementation.

## Multi-candidate / ordering (item 8 — stated concretely, not claimed unaffected)

New test `relocationEngine.rawCautions.test.js` "multi-candidate engine case": one candidate has a complete 25/27 raw hazard (hazard-blocked, forced "stay"), one is complete and calm (recommendation "move"), one has an incomplete window (otherwise move-worthy, capped to "consider", never internally ranked as move). The unchanged comparator (`ranked.sort` by `recommendationRank` → `hazardImproved` → `deltaVsBase` → `totalRaw` → `total` → `distanceKm` → id) correctly selects the calm, complete candidate as `bestSiteId`, verdict `MOVE`. A fourth, out-of-radius candidate is confirmed excluded from scoring entirely (`debug.candidatesPreselected === 3`) — preselection/radius untouched.

**Adaptive-radius wrapper (`relocationService.js`) — concrete before/after, real mocked run, no network** (new `relocationService.rawCautions.test.js`):

Two campsites near a base: `HIGH` (large temp/rain advantage, would be "move" on score alone) and `LOW` (smaller but real advantage, always complete). `minDeltaToConsider: 10`.

| Run | `HIGH`'s `windCautionIncomplete` | `bestSiteId` | `delta` | `adaptiveRadiusAttempts` | `adaptiveRadiusUsedKm` |
|---|---|---|---|---|---|
| HIGH's raw wind complete | `false` | `high` | **16.89** | 1 (cleared the bar at the first radius step) | 50 |
| HIGH's raw wind incomplete (one day missing) | `true` | `low` | **5.00** | 2 (never cleared the bar; exhausted every radius step) | 100 |

This is a real, demonstrated consequence: capping `HIGH` off "move" demotes it below `LOW` in the unchanged `recommendationRank`-first comparator, so the wrapper selects a different winning candidate and a different winning delta for the identical candidate set — which can and did change how many radius steps the wrapper tried. Per preselection/radius policy, this is unchanged; only the engine's own verdict/ordering changed, as explicitly approved.

## UI (items 9–10, minimal, additive — no new recommendation model)

- `RoutePlannerCard.jsx`: a short IS/EN scoring-vs-caution explanation (`routeWindCautionBasisNote`) rendered once as a sibling of the existing `HazardSourceNote`, inside the existing `showNoteNearVerdict` branch only (same gating as the existing note — not duplicated into the alternatives-list branch). An additive, honest reason line (`routeWindCautionIncomplete`, via new `getWindCautionIncompleteText`) renders whenever `best.windCautionIncomplete` is true, right after any existing hazard-blocker text — never replacing a stronger blocker's own text, never hidden behind it. A short basis-distinction note (`routeWindCautionBasisDistinction`) renders only when the raw-caution rough-window text AND the separate raw-hourly hazard-window narrative are both shown with no hazard blocker present, clarifying they describe different time windows.
- `RoutePlannerDetailsModal.jsx`: the same basis note, once, right after the modal's single existing `HazardSourceNote`, before `RouteCompareTable`.
- `HomeDecisionCard.jsx`: the "consider" branch's body swaps from the old, now-potentially-misleading "not enough benefit" copy to a new shared, candidate-name-free `decisionConsiderBodyDataGap` key whenever `routePlannerSummary.windCautionIncomplete` is true — safe for both Free and Pro, no candidate identity leaked. Canonical tone/CTA precedence (`displayDecisionLower`, locked-CTA rules) is untouched; the cap can only ever push toward "consider"/"stay", never resurrect a "move" CTA.
- `routePlannerDetailsHelpers.js`: wind/gust warning tooltips now show explicit units (`m/s`); rain/temperature tooltips are unchanged (out of this ticket's scope, confirmed by a dedicated test).
- Confirmed unaffected: existing penalty-table labels stay points (not relabeled to m/s), Free/Pro identity/paywall rules, analytics event semantics (raw-engine-diagnostic events keep mount/data-load semantics on the raw verdict; `canonical_recommendation_viewed` keeps reading `model.tone` — their **values** may legitimately shift with the new verdicts, no new event, no new rule, consistent with CLAUDE.md's existing documented split).

## Tests run (all real, no live network)

- `relocationEngine.{test,timeWeight.test,windRainIndependence.test,roughWindow.test,badDayVeto.test,regression.test}.js` — **19/19 passing, unmodified** (confirms the `windCautionIncomplete=false` default preserves every pre-existing hand fixture exactly).
- New `src/lib/relocationEngine.rawCautions.test.js` — **30/30 passing**: night/day tier parity + unchanged weighted score; severe no-change control; sub-severe divergence; configured-threshold override; wind/gust axis independence; real `0`; daily-fallback completeness; last-requested-day-missing vs irrelevant-later-day-invalid; a 7-value invalid-value table (`null`/`undefined`/string/boolean/`NaN`/`Infinity`/negative) per axis; duplicate-date handling; hourly-valid-but-daily-missing never falls back; known-high-plus-unknown-day retains the known high; base-unknown cannot fabricate `hazardImproved`; unknown-MOVE capped to CONSIDER with correct `recommendationRank`; known blocker beats the cap; no fabricated rough-weather streak from unknown; return-field/explain/base-agreement; real #168 rough-window veto still works + base-also-warned control; raw-hourly narrative independence; the multi-candidate engine case; `decideCandidate` direct-call compatibility (both omitted and explicit `windCautionIncomplete`).
- New `src/lib/relocationService.rawCautions.test.js` — **1/1 passing** (the adaptive-radius consequence table above), plus the pre-existing `relocationService.regression.test.js` — **1/1 passing, unmodified**.
- `routePlannerSummary.test.js`, `routeRisk.test.js` — unmodified, passing (routeRisk confirmed untouched by this change).
- `RoutePlannerCard.caution.test.jsx` — **26/26 passing** (24 pre-existing unmodified + 2 new describe blocks: the basis note/data-gap reason/basis-distinction note, 7 new tests).
- `RoutePlannerDetailsModal.test.jsx` — **15/15 passing** (14 pre-existing unmodified + 1 new test for the modal's own basis note, exactly-once, surviving the advanced-table toggle).
- `HomeDecisionCard.test.jsx` — **77/77 passing** (74 pre-existing unmodified + 3 new tests for the `decisionConsiderBodyDataGap` swap, Free + Pro + no-regression-when-complete).
- `useRoutePlanner.test.js`, `RoutePlannerCard.test.jsx`, `RoutePlannerCard.canonicalTone.test.jsx`, `RouteCompareTable.test.jsx`, `routePlannerDetailsHelpers.test.js` (updated for the new wind/gust tooltip units, 1 new test) — all unmodified behavior or newly-added-and-passing.
- **Combined final run: 19 test files, 296/296 passing.**
- `npx eslint` on every touched file — clean.
- `npm run build` — succeeds (pre-existing >500kB chunk-size warning, unrelated to this change).
- Per the approved prompt: **no unfiltered/full repository suite run this round** (contains live-network tests, outside this task's approved validation scope).

## Browser check (one mocked-API Playwright run, real app wiring, no network)

`playwright.ticket517rawcautions.config.js` + `tests/e2e/route-planner-raw-cautions-ticket-517.spec.js`, production build (`vite preview`), `page.route()` mocks for `/api/me`, `/api/campsites`, `/api/forecast` only — **2/2 passing**:

- **EN desktop**: a candidate with a complete, real 25/27 m/s event (spanning two of the three requested days) renders a real "Stay put" canonical title and a real reason in `RoutePlannerCard`'s expanded details — and, critically, shows **no** `windCautionIncomplete` text anywhere, confirming the new data-gap path does not spuriously fire when the raw data is actually complete.
- **IS phone 375px**: a candidate with one requested day's raw wind/gust missing renders `HomeDecisionCard`'s "Íhugaðu að færa þig" (consider) with the new shared data-gap body text (`decisionConsiderBodyDataGap`, Icelandic), and `RoutePlannerCard`'s own expanded details show the additive `routeWindCautionIncomplete` reason line. No new horizontal overflow in the card's own container (`scrollWidth <= 377`).
- What this does **not** establish: real Open-Meteo response shapes for missing daily fields are unknown — both fixtures are synthetic, chosen only to exercise this app's own branches (same caveat as every other #461/#516/#518 browser spec in this repo).

## Explicitly out of scope / untouched (confirmed, not merely assumed)

Normalizer/score formulas, ranking weights, shared forecast fetch, candidate radius/preselection, `comparisonUtils.js`, #518 Warmest/Driest, #462 full wording, #439 wider explanations, `routeRisk.js`'s own raw daily/index1/coverage behavior, `detectHazardWindow`'s own raw-hourly thresholds/invalid-value handling, analytics event names/rules, Free/Pro entitlement and candidate-identity rules. No new dependency, no `.env`/secret read, no live weather/network call, no git stash/reset/worktree/index mutation, no commit.

## Files changed

`src/lib/relocationEngine.js`, `src/lib/routePlannerSummary.js`, `src/lib/routePlannerNarrative.js`, `src/i18n/translations.routePlanner.js`, `src/components/HomeDecisionCard.jsx`, `src/components/RoutePlannerCard.jsx`, `src/components/RoutePlannerDetailsModal.jsx`, `src/components/routePlannerDetailsHelpers.js`. New: `src/lib/relocationEngine.rawCautions.test.js`, `src/lib/relocationService.rawCautions.test.js`, `tests/e2e/route-planner-raw-cautions-ticket-517.spec.js`, `playwright.ticket517rawcautions.config.js`. Test-only additions to: `src/components/HomeDecisionCard.test.jsx`, `src/components/RoutePlannerCard.caution.test.jsx`, `src/components/RoutePlannerDetailsModal.test.jsx`, `src/components/routePlannerDetailsHelpers.test.js`.
