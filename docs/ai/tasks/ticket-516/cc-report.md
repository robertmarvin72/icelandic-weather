# #516 — separate comparison wind display from decision metrics — CC report

Executed `approved-prompt-v1.md`. Additive presentation-only slice on top of the
already-committed #461 table/voice/weather-finder slices — none of those files
touched this round.

## What changed

The existing homepage candidate comparison (`HomeDecisionCard`'s `showCandidate`
section) and Brochure's standalone `InstantComparison` demo both now show an
**honest average daily maximum wind** for the current site and the
already-selected candidate/nearby site, over the same explicit 3-date window,
with a translated qualifier noting the recommendation above uses its own,
unchanged scoring calculation and can differ. The old wind-percentage delta
(`icWindDelta`) in `InstantComparison` is omitted rather than shown with a
mismatched basis. Scoring, ranking, candidate selection, canonical
stay/move/consider tone, CTA, and analytics are all unchanged.

## Files changed

- **`src/lib/comparisonWindDisplay.js`** (NEW) — pure helper, no side effects:
  - `establishComparisonWindowDates(currentRows)`: establishes the shared
    3-date window from the CURRENT side's own first 3 rows only. Dates must be
    valid canonical `YYYY-MM-DD` strings (round-trip Gregorian check — catches
    e.g. Feb 30 rolling into March), unique, and exactly consecutive
    (UTC-safe, correctly spans month/year rollover and leap day). Returns
    `null` — never an invented/partial period — otherwise.
  - `computeComparisonSideWind(rows, dates, field)`: computes ONE side's mean
    for the exact given dates, searching **all** of that side's own rows (not
    just its first 3 — a side's own array may start at an earlier cached
    date), matching by exact date string (never position/offset — so a
    shuffled or date-shifted candidate array is never silently compared
    against the wrong period). A date that is missing OR appears more than
    once (ambiguous duplicate) fails closed for that single date. Returns a
    complete mean only when all 3 dates resolve to one valid
    (`typeof === "number"`, finite, `>= 0`), never-coerced value each.
  - `getComparisonWindDisplay(...)`: combines the two above; if the window
    itself cannot be established, **both** sides report null — neither side
    may independently claim a number without a shared, honestly-stated
    period.
  - Field adapter is always explicit, supplied by the caller, never guessed:
    homepage/current rows use `"windMaxDisplay"`, nearby/leaderboard rows and
    Brochure's synthetic demo rows use `"windMax"` (leaderboard rows are
    already raw-daily, confirmed in #461's audit; Brochure's single demo
    source has no separate raw/weighted distinction).
- **`src/hooks/useComparisonState.js`** — added one new `useMemo` (`windDisplay`),
  reusing the same `best`/`scoresById` dependency pattern as the existing
  `nearbyMetrics` memo immediately above it, calling
  `getComparisonWindDisplay({ currentRows: rows, currentField: "windMaxDisplay", candidateRows: scoresById[best.site.id].rows, candidateField: "windMax" })`.
  Added `windDisplay` to the returned object. **Every pre-existing return
  field (`best`, `currentMetrics`, `nearbyMetrics`, `strength`, `primaryKey`,
  `improvements`, `worseningsCount`, `isStrongOrDecent`, `scoreDiff`, `tier`,
  `showComparison`, `direction`) is otherwise byte-for-byte unchanged** —
  `calcMetrics`/`classifyMetrics`/`classifyDirection`/`selectBestCandidate`/
  `scoreTier`/`metricCap` in `comparisonUtils.js` are untouched and never read
  by the new code.
- **`src/components/HomeDecisionCard.jsx`** — added a `units` prop (default
  `"metric"`, so existing fixtures without it are unaffected) and a new
  compact two-line block rendered **only inside the existing `showCandidate`
  gate** (same `best != null && !model.locked` condition the candidate
  chips/CTA already use — no new entitlement/paywall logic). Reads
  `comparisonState?.windDisplay ?? null` only — never recomputed here, never
  derived from `currentMetrics`/`nearbyMetrics.avgWind`. Converts via the
  existing `convertWind`/`formatNumber`/`WIND_UNIT_LABEL` from `scoring.js`
  (homepage convention: m/s metric, kn imperial — not Weather Finder's own
  mph). Reuses three existing i18n keys as-is
  (`weatherFinderAvgWind`/`weatherFinderPeriodLine`/`weatherFinderInsufficientData`)
  and two new ones (below). Title/body/tone/CTA/comfort chips/candidate
  selection logic are untouched.
- **`src/App.jsx`** — one line added: `units={units}` passed to
  `HomeDecisionCard` (the existing `units` state was not previously threaded
  there).
- **`src/i18n/translations.routePlanner.js`** — two new keys, IS+EN, placed
  next to the existing `decision*` keys: `decisionWindCompareHereLabel`
  ("Here" / "Hér") and `decisionWindCompareQualifier` (the "uses its own
  scoring calculation and can differ" sentence).
- **`src/components/InstantComparison.jsx`**:
  - `buildDeltaText`: when `primaryKey === "wind"`, now returns `null`
    unconditionally (was: computed and returned the `icWindDelta` percentage
    string). Rain/temp delta logic is byte-for-byte unchanged.
  - `SiteCard`: the old wind `MetricRow` (driven by `metrics.avgWind`, the
    decision basis) is replaced with a small block gated on a new
    `windAvailable` prop — rendered only when the shared window could be
    established; shows the raw mean or the explicit insufficient-data text
    (never the old silent `MetricRow` null-suppression), plus a one-line
    qualifier reusing `weatherFinderAvgWind` + the pre-interpolated period
    text. Rain/temp rows and the existing temp qualifier are untouched.
  - Component body: added a `windDisplay` `useMemo` — **external mode**
    (`externalState` present, i.e. a real `comparisonState` prop) reads
    `externalState.windDisplay ?? null` only, fails closed if absent, never
    computed from `currentMetrics`/`nearbyMetrics`; **local mode** (Brochure,
    no `externalState`) derives it directly from the same `rows`/
    `scoresById[best.id].rows` already used for the decision metrics, via the
    shared field `"windMax"`. `windAvailable`/`windPeriodText` derived once
    and passed to both `SiteCard` instances.
- **`src/pages/Brochure.jsx`** — added a `date` field to each of the 3 rows in
  both `MOCK_CURRENT_ROWS`/`MOCK_NEARBY_ROWS` (fixed, explicitly-labeled
  example dates `2026-06-10`/`11`/`12` — never "today"; this is a static
  marketing demo, not live weather). `windMax`/`rain`/`tmax` fields are
  otherwise byte-for-byte unchanged — no new field needed since this demo has
  no separate raw/weighted distinction.

## Before / after (hand-verified against the real unchanged ranking/scoring/classification code)

| Fixture | Old display | New display |
|---|---|---|
| Current `windMaxDisplay` `[6,12,9]` (mean 9) vs candidate `windMax` `[3,6,6]` (mean 5), same 3 dates | No wind number in `HomeDecisionCard` at all (field didn't exist); `InstantComparison` showed `metrics.avgWind`-based numbers with a `{pct}% less wind` delta | `HomeDecisionCard`: "Here: 9.0 m/s · {name}: 5.0 m/s — Average daily max wind" + period + qualifier; `InstantComparison`: same contract per side, no percentage delta |
| Raw18/weighted8.1 divergence (same rows, same #461 RC-01 fixture reused) | N/A (no display existed) | `windDisplay.current.mean` = 18 (from `windMaxDisplay`), while `currentMetrics.avgWind` (decision input, unchanged) stays 8.1 — proven via a dedicated unit test reading the SAME row objects through both paths |
| Candidate side missing/duplicate one of the 3 established dates | N/A | That side alone shows "Insufficient data"; the other, complete side still shows its real number |
| Window itself cannot be established (invalid/non-consecutive dates on the current side) | N/A | Neither side shows a number — no invented period |

## Test results

New/updated files, all passing on this run:

- `src/lib/comparisonWindDisplay.test.js` (NEW, 30 tests) — hand cases
  (`[6,12,9]`→9, `[3,6,6]`→5), round-trip Gregorian validity (good consecutive
  triple vs. Feb 30 rejected), leap day, year rollover, true-zero,
  gust-field-never-contaminates, missing/duplicate/invalid-value tables,
  shuffled/offset/earlier-cached-start candidate arrays, non-array/missing
  inputs, no-mutation, and the raw18 divergence end-to-end case.
- `src/hooks/useComparisonState.test.js` (NEW — no pre-existing coverage of
  this hook existed; confirmed by search — 9 tests): every pre-existing
  return field unchanged for the same inputs; the hand case and raw18
  divergence through the real hook; candidate-side incomplete; window
  unestablished; windMaxDisplay missing with legacy windMax valid never
  borrows it; candidate switch and a same-candidate `scoresById` refresh each
  correctly recompute (no stale number).
- `src/components/HomeDecisionCard.test.jsx` (61 pre-existing tests unchanged
  + 13 new #516 tests, 74/74): complete/incomplete/unestablished/missing
  windDisplay, Free move/consider locked → neither wind line nor candidate
  identity shown (existing gate, no new entitlement check), Free **stay**
  (not locked) → both shown, imperial conversion (kn), default units, true
  zero, and a regression guard that no new analytics event fires and the
  known event set is unchanged.
- `src/components/InstantComparison.analytics.test.jsx` /
  `.tempQualifier.test.jsx` — both pre-existing files, **unmodified**, rerun
  unchanged (9/9) — confirms the analytics/temp-qualifier behavior these
  files test is unaffected by the wind-row replacement.
- `src/components/InstantComparison.windDisplay.test.jsx` (NEW, 10 tests):
  external-mode fail-closed (no fallback to the 10/5 decision-basis values,
  wind row omitted when `windDisplay` or its `dates` are absent), one-side
  insufficient-data text, wind-percentage delta never renders, period text
  present, IS copy, rain/temp/qualifier untouched; local/Brochure-mode rows
  with real dates produce the real raw mean (differs from the decision
  mean); rows with no `date` field at all fail closed (no crash, existing
  candidate/classification flow still works).
- `src/lib/comparisonUtils.test.js` — pre-existing, **unmodified**, rerun
  unchanged — confirms `calcMetrics`/`classifyMetrics`/`classifyDirection`
  are untouched.

Full focused + extended regression bundle run together (18 files): **403/403
passing** (the above plus `useForecast.windDisplay`/`.scoringInvariance`,
`useLeaderboardScores.windRainIndependence`, `scoring.test.js`,
`weatherVoiceEngine.test.js`, `weatherFinderDisplay`/`weatherFinderRanking`,
`WeatherFinder.completeness`/`.calmestWindCompleteness`,
`App.weatherFinderSelection`, `AppRoutes.test.jsx`).

Full repository suite (`vitest run`, no filter): **8973/8977 passing, 0
regressions from this change.** The 4 failures are pre-existing, unrelated to
this ticket — `api/_lib/winterRoute/{raufarhofn,thorshofn}NetworkRoute.test.js`,
real live geometry-API network calls that timed out at 30s in this sandboxed
environment (the same class of pre-existing failure independently observed
and attributed in the prior #461 weather-finder round); none of those files
or their consumers were touched by this round.

Lint: clean (`npm run lint`). Build: succeeds (`npm run build`), no new
chunk/warning beyond the pre-existing >500kB main-chunk notice.

## Browser check

New `playwright.ticket516.config.js` (port 4466, own file, doesn't touch any
other ticket's own config/spec) + new
`tests/e2e/comparison-wind-display-ticket-516.spec.js` — same production-build
+ fully-mocked-`/api/*` pattern as every other #461/#516-adjacent spec, 0 live
calls, OSM tiles aborted. **5/5 scenarios passed on the first run:**

- **EN desktop / IS phone 375** — two synthetic campsites ("Current Camp":
  an isolated 18 m/s wind event at 03:00 on day 0 — the same RC-01-style
  fixture reused throughout #461 — producing a real raw(18)-vs-weighted
  divergence, calm/rainy/cold otherwise; "Candidate Camp", ~6km away, calm/
  dry/mild every day, reliably qualifying as `comparisonState.best`). The
  real `HomeDecisionCard` shows "Here: 12.0 m/s · Candidate Camp: 4.0 m/s —
  Average daily max wind" / "First 3 forecast days, including today" / the
  qualifier sentence, alongside a real, unaffected canonical recommendation
  title ("Move camp" in this run — the real, unmocked route-planner engine's
  own verdict, not forced). IS phone scenario confirms the same values in
  Icelandic copy and that the decision card's own container adds no new
  horizontal overflow at 375px (direct measurement, no git stash — none used
  this round, read-only inspection only).
- **EN desktop, raw-missing** — Candidate Camp's raw daily wind is `null` on
  day 1 (inside the 3-day window) despite a valid calm hourly value existing:
  the candidate side of the compact line shows "Insufficient data", the
  current side's real "12.0 m/s" is unaffected.
- **Brochure EN + IS** — the static demo (`/brochure`, no API calls at all)
  shows the real per-row means ("8.0 m/s" / "3.0 m/s", hand-matching
  `(9+7+8)/3` and `(2.5+3+3.5)/3`) with the "Average daily max wind" /
  "Meðaltal daglegra vindhámarka" label, and confirms the old wind-percentage
  delta text ("% less wind" / "minni vindur") is absent.

Screenshots retained at
`outputs/ticket-516-browser-evidence/{divergence-en-desktop,divergence-is-phone375,raw-missing-en-desktop,brochure-en-desktop}.png`,
visually inspected and confirmed correct.

Preview server (port 4466, confirmed no active listener after the run via
`netstat`) was fully stopped by Playwright's own `webServer` teardown; the
owner's own dev server was not running during this check (not something this
round started, stopped, or otherwise affected).

## Scope confirmation

`git status --porcelain` after this round:

```
 M docs/ai/CURRENT.md
 M src/App.jsx
 M src/components/HomeDecisionCard.jsx
 M src/components/HomeDecisionCard.test.jsx
 M src/components/InstantComparison.jsx
 M src/hooks/useComparisonState.js
 M src/i18n/translations.routePlanner.js
 M src/pages/Brochure.jsx
?? docs/ai/tasks/ticket-516/
?? outputs/ticket-516-browser-evidence/
?? playwright.ticket516.config.js
?? src/components/InstantComparison.windDisplay.test.jsx
?? src/hooks/useComparisonState.test.js
?? src/lib/comparisonWindDisplay.js
?? src/lib/comparisonWindDisplay.test.js
?? tests/e2e/comparison-wind-display-ticket-516.spec.js
```

No `#461` table/voice/weather-finder files touched (`useForecast.js`,
`ForecastTable.jsx`, `useWeatherVoice.js`, `weatherVoiceTypes.js`,
`WeatherFinder.jsx`/`WeatherFinderCard.jsx`/`weatherFinderDisplay.js`, or any
of their own tests/Playwright configs/specs). `comparisonUtils.js`,
`weatherFinderRanking.js`, `scoring.js`, `forecastNormalize.js`,
`useLeaderboardScores.js`, and `RoutePlannerCard.jsx` are untouched — no
scoring/ranking/recommendation/candidate-selection/Route-Planner/entitlement/
provider/cache/unit-standardization change. No server/api/package/vite-config
file touched, no new dependency, no key/.env read, no Git/Drive/GitHub write,
no deployment, no `git stash`/`reset`/`worktree`/index mutation (only
ordinary file edits and read-only source/Git inspection).

## Limitations / deferred (explicitly out of scope, per the approved prompt)

- `#517` (Route Planner trigger/warning impact of raw wind) and `#518`
  (missing-data scoring/ranking policy) are untouched and not addressed here.
- `#442` (wider comparison/precipitation presentation) may reuse this same
  display contract (`comparisonWindDisplay.js`) later — not claimed done here.
- The raw-vs-decision contradiction (a displayed raw number can disagree with
  the canonical recommendation's own classification) is an accepted,
  explicitly-documented boundary — shown and explained via the qualifier
  sentence, never "fixed" by this slice.
- Brochure's demo reuses `windMax` as its single raw-value source (no
  separate weighted/raw distinction exists in that synthetic data) — this is
  a deliberate simplification for a static marketing page, not a new
  precedent for real site data.

Next: Jonesy's `result-review.md`, then Ripley. No automatic next round —
#516 and #461 overall remain open.
