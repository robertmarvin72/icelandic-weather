# #518 B — Calmest: full wind/gust coverage before ranking — CC report

Executed `calmest/approved-prompt-v1.md` — a new, bounded implementation
deliverable following the read-only #518 assessment (`../cc-report.md`,
untouched/preserved). Only the Calmest mode of Weather Finder is affected;
Warmest, Driest, scoring, normalizer, candidate selection, canonical
decision, Route Planner, Weather Voice, #516's raw comparison display,
provider/cache, and tier/unit conventions are all unchanged.

## What changed

Weather Finder's Calmest tab no longer lets an incomplete wind/gust forecast
win a rank by having its missing values coerced to calm `0`. A site is
Calmest-eligible only when its full selected window (first N rows, N =
effective days) has **both** `windMax` and `windGust` as valid, finite,
non-negative numbers. An ineligible site is excluded from `rankCalmest`'s own
returned array — not merely hidden after scoring — and instead appears in a
separate, capped "Unranked — insufficient data" group: name, a generic
missing-data reason, and the same period line ranked cards already show, but
**no** rank number, composite score, or wind number of any kind (even when
only gust is missing and wind itself is complete).

## Files changed

- **`src/lib/weatherFinderRanking.js`**:
  - Added `isCalmestWindGustEligible(forecast, days)` (local): the same
    first-N-row window convention as the existing `getWindWindowCompleteness`
    (display-only, wind axis alone, **kept unchanged**), but requiring BOTH
    `windMax` and `windGust` valid (`typeof === "number"`, finite, `>= 0`)
    for every one of the first N rows. Invalid day count, short/sparse
    forecast, or any invalid value on either axis (including a real `0`
    being valid, and only the Nth row mattering — a row at N+1 is never
    inspected) makes the site ineligible.
  - Added `partitionCalmestEligibility(campsites, options)` (exported): applies
    the exact same `filterSites` presence/radius filter `rankCalmest`/
    `rankWarmest`/`rankDriest` already use, then splits the result into
    `{ eligible, ineligible }`, preserving filtered-list order in both. This
    is the single shared predicate both `rankCalmest` (below) and the Finder
    UI (`WeatherFinder.jsx`) call — never two independently-derived filters
    that could disagree.
  - `rankCalmest` now computes `partitionCalmestEligibility(...).eligible`
    first and only scores/sorts that subset. Its own return-array contract
    (shape, sort order, tie behavior) is otherwise byte-for-byte unchanged —
    an eligible site's score/metrics are computed by the exact same code as
    before this ticket. `rankWarmest`/`rankDriest`/`computeMetrics`/`toNum`
    are untouched.
- **`src/components/WeatherFinderCard.jsx`**:
  - Extracted the existing name-selection button/plain-text logic (previously
    inlined per render) into a small shared `NameControl` component, used by
    both the existing ranked card and the new unranked row — byte-identical
    selection/callback behavior between the two groups, never reimplemented.
  - Added `export function WeatherFinderUnrankedRow({ result, period, t,
    onSelect })`: name + a generic reason (`weatherFinderCalmestUnrankedReason`)
    + period, no rank/score/wind number. Uses the same responsive
    flex-col-below-`sm`/flex-row-at-`sm`+ split as the ranked calmest/warmest
    card (needed because the reason text is longer than a single mobile
    line — see "self-caught bug" below).
  - Updated `getCalmestDisplay`'s own doc comment (previously claimed the
    "zero-coercion ranking limitation is retained unchanged", now stale for
    Calmest) to explain that its own "Insufficient data" branch is now
    effectively unreachable for calmest specifically (ranked cards only ever
    receive already-eligible results), while remaining shared, unchanged code
    for warmest.
- **`src/components/WeatherFinder.jsx`**:
  - Computes `calmestPartition = partitionCalmestEligibility(sites, options)`
    once per render (cheap, pure, unconditional so hook count/order never
    depends on `mode`).
  - New `displayItems`: for warmest/driest, the exact unchanged
    `rankFn(sites, options).slice(0, resultsLimit)` wrapped as tagged
    `{ type: "ranked", result, rank }` items (byte-identical behavior). For
    calmest: eligible ranked sites fill the existing
    `getFeatureLimit("weatherFinderResultsCount", entitlements)` cap FIRST
    (Free 3 / Pro 999, read from config, never hardcoded or increased);
    only the remaining slots (if any) are filled from
    `calmestPartition.ineligible`, in the partition's own filtered-list
    order — a ranked site is never displaced by an incomplete one, and no
    identity beyond the cap is ever shown (not even a count).
  - `visibleItems`/`hasMore`/`showAll`/`INITIAL_VISIBLE_COUNT` now operate on
    this one combined, already-capped `displayItems` list for every mode
    identically — expanding past 10 items never bypasses the cap or ranks an
    unknown site.
  - New `calmestHasNoRankableData`: true only when calmest has zero eligible
    sites but at least one filtered candidate exists at all — shown as a
    specific message (`weatherFinderCalmestNoRankableData`) above the capped
    unranked group, distinct from the existing, unchanged
    `weatherFinderNoResults`/`Hint` (shown only when there are zero filtered
    candidates whatsoever, for every mode, exactly as before).
  - Render loop now maps over tagged `displayItems`, inserting the
    `weatherFinderCalmestUnrankedHeading` once immediately before the first
    unranked item actually visible.
  - `handleSelectResult`/`recommendation_destination_clicked` (`weather_finder`
    / `reason: mode`) is unchanged and fires identically for both ranked and
    unranked activations — unranked rows pass a minimal `{id, name}` object
    into the exact same handler, no new event, no PII.
- **`src/i18n/translations.common.js`**: three new keys, IS+EN —
  `weatherFinderCalmestUnrankedHeading` ("Unranked — insufficient data" /
  "Óraðað — gögn vantar"), `weatherFinderCalmestUnrankedReason` ("Missing wind
  or gust data for this period" / "Vantar vind- eða hviðugögn fyrir þetta
  tímabil" — one generic reason, per the accepted simpler option rather than
  per-axis wording), `weatherFinderCalmestNoRankableData` ("No campsites have
  enough wind data to rank right now." / "Engir staðir hafa næg vindgögn til
  að raða núna."). No existing Finder keys edited.
- **`CLAUDE.md`**: updated the two directly-stale Weather Finder passages
  (display-completeness-vs-ranking-eligibility distinction; the "zero-default
  ranking remains a known limitation" line) to state the new Calmest-only
  fixed behavior while explicitly preserving the unchanged Warmest/Driest/
  normalizer limitation language. No broader rewrite.

## Before / after (hand-verified against the real unchanged ranking/scoring code)

| Fixture | Before | After |
|---|---|---|
| A `[10, null, 10]` (valid gust) vs B `[8, 8, 8]` | `rankCalmest` returns both; A (score 4.667, from the 0-coerced null) ranks ahead of B (score 5.6) despite incomplete data | `rankCalmest` returns **only B**; A appears in the unranked group with the generic reason, B is ranked #1 at its unchanged score |
| Complete wind (`7/7/7`), gust `null`/`undefined`/absent on each of the 3 rows | Ranked card, showed "7.0 m/s — Average daily max wind" (display gate only checked wind) | **Unranked** — `getWindWindowCompleteness` (display, wind-only) still correctly reports `complete: true`, but the site is excluded from ranking entirely; no wind number shown anywhere |
| All-missing wind+gust | Ranked at composite score `0` (theoretical "calmest possible", #518's own audit headline finding) | Excluded from `rankCalmest`'s own output entirely — not ranked at any score |
| True `0`/`0` on both axes | Ranked at score `0` | Unchanged — still ranked at score `0` (a genuine zero is valid, not missing) |
| Full valid inputs, including ties | Scored/sorted via `computeMetrics` + the composite formula | **Byte-for-byte unchanged** — same scores, same stable tie order (new regression test added) |

## Self-caught bug (found via the browser check, fixed before reporting)

The first `WeatherFinderUnrankedRow` layout used a single-line flex row (name
+ reason side by side, no responsive split). The Icelandic reason text
("Vantar vind- eða hviðugögn fyrir þetta tímabil") doesn't wrap on its own
and, on a 375px phone viewport, squeezed the name control down to zero
width — Playwright's `toBeVisible()` correctly caught this as the site name
being genuinely hidden (zero bounding box), not a flake. Fixed by giving the
unranked row the same responsive flex-col-below-`sm` / flex-row-at-`sm`+
split the ranked calmest/warmest card already uses for its own longer label.
Re-verified in a real browser afterward (see below).

## Test results

- **`src/lib/weatherFinderRanking.js`'s own test file** — 5 pre-existing
  tests updated to supply an explicit `days: 3` (they previously omitted
  `days` entirely, relying on the old permissive whole-array fallback;
  Calmest eligibility now requires a valid day count, exactly the new,
  intended "invalid days fails closed" behavior — these tests were about
  radius/null-skipping, not eligibility, so supplying the same realistic
  `days` value the real app always passes preserves their original intent).
  Added a new `rankCalmest — #518 wind+gust eligibility` describe block (17
  tests: the A/B hand case, all-missing excluded entirely (never ranked at
  0), gust-only-missing, wind-only-missing (converse), true-zero ranked,
  full-valid-inputs-including-ties byte-identical, a parametrized
  invalid-`days` table (undefined/0/negative/non-integer/string/NaN, all
  fail closed), short/sparse window excluded, final-in-window-row-invalid
  excludes while N+1-invalid is irrelevant, parametrized wrong-type/
  nonfinite/negative tables for each axis independently, `rankWarmest`/
  `rankDriest` confirmed unaffected by an eligibility-failing fixture,
  no-mutation/no-duplicate-identity) plus a new `partitionCalmestEligibility`
  describe block (2 tests: shared presence/radius filtering, preserved
  filtered-list order for the ineligible group). **51/51 passing.**
- **`src/components/WeatherFinder.calmestWindCompleteness.test.jsx`** —
  rewritten (not merely patched): the "Pro 3→5→7" block (full-valid fixtures)
  is unaffected and unchanged; the "keyed by stable site id" block is
  rewritten to prove the ranked/unranked **partition** is keyed correctly
  (not the old display-only completeness story); the block explicitly
  named by the approved prompt as superseded ("retained ranking limitation")
  is fully rewritten to assert the new fixed behavior (A excluded entirely
  from `rankCalmest`'s own array; real UI shows B ranked #1, A unranked); the
  "complete windMax with missing windGust" block is rewritten to assert the
  site is now unranked **while `getWindWindowCompleteness` itself still
  correctly reports wind-complete** — pinning the deliberate divergence
  between display-completeness and ranking-eligibility the approved prompt
  named explicitly; the imperial-units block's "incomplete site" test is
  updated to the new unranked-row text. **13/13 passing.**
- **`src/components/WeatherFinder.calmestEligibilityCap.test.jsx`** (NEW
  file — no prior coverage of these exact cap/grouping scenarios existed):
  Free cap=3 with many complete+incomplete (only ranked identities fill the
  cap, no unranked row at all); 2/1/0 complete sites (ranked-then-unranked
  fill order, honest no-rankable-data message when zero complete); truly
  empty (zero sites) and zero-after-radius-filtering (existing generic
  no-results message, not the new Calmest-specific one); an out-of-radius
  incomplete site never reappears unranked; Pro cap (999) with >10 combined
  items (initial 10-item slice correctly mixes ranked+unranked, expanding
  shows all items with exactly one heading, never bypassing the cap); a
  Pro 3→5→7 day change moving a site between ranked and unranked without a
  stale label. **10/10 passing.**
- **`src/components/WeatherFinderCard.test.jsx`/`.select.test.jsx`** —
  pre-existing, unmodified, rerun as regression checks (the `NameControl`
  extraction is a pure refactor, output byte-identical). **36/36 passing.**
- **`src/components/WeatherFinder.completeness.test.jsx`** (warmest-only),
  **`.selection.test.jsx`**, **`.analytics.test.jsx`**,
  **`src/App.weatherFinderSelection.test.jsx`** — pre-existing, unmodified
  (all their fixtures already supply complete wind+gust data), rerun as
  regression checks confirming zero effect.
- Extended regression (`comparisonUtils`, `scoring`, `weatherVoiceEngine`,
  `HomeDecisionCard`, `AppRoutes`, `useForecast.windDisplay`/
  `.scoringInvariance`, `useLeaderboardScores.windRainIndependence`,
  `comparisonWindDisplay`, `useComparisonState`,
  `InstantComparison.windDisplay`): unchanged, all passing.

**Combined focused + extended bundle: 21 files, 509/509 passing.**

Lint: clean (`npm run lint`). Build: succeeds (`npm run build`), no new
chunk/warning beyond the pre-existing >500kB main-chunk notice.

Full repository suite (`vitest run`, no filter): **9014/9018 passing, 0
regressions from this change.** The 4 failures are pre-existing and
unrelated — `api/_lib/winterRoute/{raufarhofn,thorshofn}NetworkRoute.test.js`,
real live geometry-API network calls that timed out at 30s in this
sandboxed environment, the same class of pre-existing failure independently
observed and attributed in every prior #461/#516/#518 round; none of those
files or their consumers were touched by this round.

## Browser check

New `playwright.ticket518calmest.config.js` (port 4467, own file) + new
`tests/e2e/calmest-eligibility-ticket-518.spec.js` — same production-build +
fully-mocked-`/api/*` pattern as every other #461/#516/#518-adjacent spec, 0
live calls, OSM tiles aborted. **2/2 scenarios passed** (1 failure found and
fixed on the first run — see "self-caught bug" above; both passed cleanly on
the rerun):

- **EN desktop** — "Calm Camp" (complete wind+gust) ranked #1 with "6.0 m/s —
  Average daily max wind" / "First 3 forecast days, including today"; "Gusty
  Hole Camp" (wind complete, gust has a hole at day index 1 — the specific
  #518 case, distinct from #461's own wind-hole fixture) appears under
  "Unranked — insufficient data" with "Missing wind or gust data for this
  period", no "m/s" text anywhere, and is still a real, working selection
  control (clicking it updates `localStorage.lastSite`).
- **IS phone 375** — same two fixtures, Icelandic copy ("Óraðað — gögn
  vantar" / "Vantar vind- eða hviðugögn fyrir þetta tímabil"), and the
  Weather Finder panel's own container confirmed to add no new horizontal
  overflow at 375px (direct measurement, no git stash this round).

Screenshots retained at
`outputs/ticket-518-calmest-browser-evidence/mixed-ranked-unranked-{en-desktop,is-phone375}.png`,
visually inspected and confirmed correct. Preview server (port 4467,
confirmed no active listener after the run via `netstat`) fully stopped by
Playwright's own `webServer` teardown.

## Scope confirmation

`git status --porcelain` after this round:

```
 M CLAUDE.md
 M docs/ai/CURRENT.md
 M src/components/WeatherFinder.calmestWindCompleteness.test.jsx
 M src/components/WeatherFinder.jsx
 M src/components/WeatherFinderCard.jsx
 M src/i18n/translations.common.js
 M src/lib/weatherFinderRanking.js
 M src/lib/weatherFinderRanking.test.js
?? docs/ai/tasks/ticket-518/
?? outputs/ticket-518-calmest-browser-evidence/
?? playwright.ticket518calmest.config.js
?? src/components/WeatherFinder.calmestEligibilityCap.test.jsx
?? tests/e2e/calmest-eligibility-ticket-518.spec.js
```

No scoring/normalizer/`useLeaderboardScores`/candidate-selection/canonical-
decision/Route-Planner/Weather-Voice/ForecastTable/`#516`-display/provider/
cache/tier-data/unit file touched. `comparisonUtils.js` untouched.
`rankWarmest`/`rankDriest`/`computeMetrics`/`toNum` untouched (confirmed by
dedicated regression tests above). No new dependency, no key/.env read, no
Git/Drive/GitHub write, no deployment, no `git stash`/`reset`/`worktree`/
index mutation this round (only ordinary file edits and read-only source/Git
inspection).

## Retained limitations (explicitly out of scope, per the approved prompt)

- **#518 part A** (the hourly normalizer's null→0/NaN-poisoning behavior,
  feeding the homepage table/`calcMetrics`/Route Planner) is untouched —
  this round only implements part B (Finder Calmest ranking).
- **Warmest/Driest** still use the exact same `computeMetrics`/`toNum`
  zero-default behavior as before — a site missing temperature or rain data
  can still silently look "warm"/"dry" to those modes. Not fixed or
  certified here, per the approved prompt's explicit boundary.
- **`hasHazard`** remains permanently inert in real production rows (no
  production row-building code sets it) — unchanged, not a new issue.
- Full wind+gust coverage for Calmest certifies **only** those two axes —
  it does not certify temperature/rain/hazard completeness, forecast
  accuracy, or safety.
- #442 (wider comparison presentation), #462 (wording), #517 (Route Planner
  impact) remain untouched, separately tracked.

Next: Jonesy's `calmest/result-review.md`, then Ripley's final assessment of
this implementation slice. No automatic next round.
