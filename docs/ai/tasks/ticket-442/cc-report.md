# #442 — Forecast comparison display — CC report

Executed `docs/ai/tasks/ticket-442/approved-prompt-v1.md` (binding clarifications C1–C7) only. **No scoring function, threshold (including 2mm/1.5m/s), ranking/selection/radius logic, recommendation/CTA logic, normalized shared inputs (`calcMetrics`/`classifyMetrics`/`selectBestCandidate`), entitlements/limits, source providers, hazards, shelter, #439 wording, Route Weather/Fjallabak, dependencies, or analytics events were changed.** This is an additive display feature: one new table replacing an existing wind-only line, two new presentation-only helper functions, one additive row field, and a small display-pairing guard.

## Goal delivered

HomeDecisionCard's existing selected-candidate comparison (inside the pre-existing `showCandidate` gate) now shows a compact, accessible `<table>` of **wind, temperature, and precipitation** for the current site and the already-selected candidate, over the **same shared exact 3 calendar dates** #516 already established for wind. Both numeric values (with quantity, unit, and the explicit date range) are shown — never a delta alone. Canonical tone, winner/candidate selection, recommendation, gating, and CTA logic are all byte-for-byte unchanged.

## Changed files / entrypoints

- **`src/lib/comparisonWindDisplay.js`** — ADDITIVE only. The existing `establishComparisonWindowDates`/`computeComparisonSideWind`/`getComparisonWindDisplay` (and every #516 test for them) are **untouched byte-for-byte**. New exports: `computeComparisonSideTemp` (mean, validity allows negative/zero), `computeComparisonSideRain` (**sum**, not mean; validity ≥0), `getComparisonMetricsDisplay` (establishes the same shared window from `currentRows` once, computes both sides' temp+rain against those exact 3 dates). Same per-date exact-match/duplicate-fails-closed rule as the wind functions, deliberately not shared via a refactor of the existing functions (zero risk to #516's own code path).
- **`src/hooks/useForecast.js`** — one new additive row field, `precipitationDisplay` (raw `daily.precipitation_sum[i]`, same `validDailyMax` validity/placement as `windMaxDisplay`/`windGustDisplay`, added **after** `scoreSiteDay(row)` has already run on the untouched row). `row.rain` (the normalized/time-weighted scoring input) is untouched.
- **`src/hooks/useComparisonState.js`** — ADDITIVE: `metricsDisplay` (temp+rain, same pattern as `windDisplay`), `currentPairingFresh`/`currentSiteName` (C2, see below), and one new optional param `requestedFor` (default `null`). Every pre-existing return field (`best`, `currentMetrics`, `nearbyMetrics`, `strength`, `primaryKey`, `improvements`, `worseningsCount`, `isStrongOrDecent`, `scoreDiff`, `tier`, `showComparison`, `direction`, `windDisplay`) is computed by the exact same code as before — nothing in this hook's existing logic was edited, only added after it.
- **`src/App.jsx`** — one line: `requestedFor` (the existing #408 seam, already passed to `useWeatherVoice`) is now also passed into the `useComparisonState(...)` call.
- **`src/components/HomeDecisionCard.jsx`** — the old #516 wind-only line (`windDisplay?.dates && (...)`) is replaced by the new table. New local UTC-safe date formatter (`formatComparisonDateUTC`, C1, see below). The rain comfort chip's `reasonLabels.rain` now points at the new neutral local key (item 8/C4) instead of `icReasonDrier`.
- **`src/i18n/translations.routePlanner.js`** — 9 new keys (both languages), see the exact copy table below. The retired `decisionWindCompareHereLabel`/`decisionWindCompareQualifier` keys are **left in place, unused** — deleting them was judged out of this ticket's minimal scope.
- **`tests/e2e/comparison-wind-display-ticket-516.spec.js`** — the homepage `test.describe` (3 tests) updated in place to assert the new table; the Brochure/InstantComparison `test.describe` (2 tests) is **completely untouched**.
- **`CLAUDE.md`** — the one stale `#516 shipped the separate comparison wind display contract (linked #442);` line updated to record what #442 actually shipped (table/fields/keys/guard), per the approved prompt's own instruction to update only this directly-stale wording.

## New files

- `src/hooks/useForecast.precipitationDisplay.test.js` — mirrors the existing `useForecast.windDisplay.test.js` precedent for the new field, including the required night-weighted-rain-vs-raw-total parity test (see below).
- Added describe blocks (not new files) to `src/lib/comparisonWindDisplay.test.js` (52 tests total, 22 new), `src/hooks/useComparisonState.test.js` (21 tests total, 11 new, including the C7 real-hook decision-invariance test), `src/components/HomeDecisionCard.test.jsx` (92 tests total, rewrote the #516 markup-bound block + i18n completeness, per C5).

## Field / date / unit provenance table

| Metric | Current side (homepage) | Candidate side (nearby) | Aggregation | Validity |
|---|---|---|---|---|
| Wind | `windMaxDisplay` (raw daily max, #461, unchanged) | `windMax` (`useLeaderboardScores`, already raw-daily, unchanged) | mean of 3 | finite, ≥0 |
| Temperature | `tmax` (`normalizeDailyToScoreInput`'s own raw daily max — `temperature_2m_max?.[i] ?? null`, never weighted) | `tmax` (`useLeaderboardScores`, already raw-daily) | mean of 3 | finite (negative/zero valid) |
| Precipitation | **NEW** `precipitationDisplay` (raw `daily.precipitation_sum[i]`, additive, after scoring) | `rain` (`useLeaderboardScores`, already raw-daily — confirmed by reading its row-construction code, no normalization call at all) | **sum** of 3 (not a mean) | finite, ≥0 |

Shared window: `establishComparisonWindowDates(currentRows)` (#516, unchanged) — current side's own first 3 rows only, exact consecutive UTC calendar dates; the candidate side is matched by exact date string against its own full row array (never position), so a shuffled/earlier-starting candidate array still works and a shifted one correctly reports incomplete. Units: `convertTemp`/`convertRain`/`convertWind` + `TEMP_UNIT_LABEL`/`RAIN_UNIT_LABEL`/`WIND_UNIT_LABEL` (all pre-existing, `scoring.js`), with `formatNumber` (1 decimal).

## C1 — UTC-safe date formatter (formatDay bug reported, not fixed)

`src/utils/date.js`'s `formatDay` parses as UTC midnight but calls `Intl.DateTimeFormat` **without** `timeZone: "UTC"`, so it renders the previous calendar day west of UTC. Re-confirmed this round: `formatDay("2026-07-01")` → "Wed 01 Jul" in UTC/Asia/Tokyo, **"Tue 30 Jun" in America/New_York and Pacific/Honolulu** (same bug in the IS branch). This is **not fixed here** (out of scope, affects the forecast table's day labels too) — recorded as a finding for the owner.

The new `formatComparisonDateUTC(iso, lang)` (local to `HomeDecisionCard.jsx`) avoids this entirely by reading only `getUTCDay()`/`getUTCDate()`/`getUTCMonth()` — the exact same technique as `RoutePlannerCard.jsx`'s existing, trusted `formatShortDateLabel`. It is exercised in the real browser check below under the default UTC-ish CI/dev environment; the underlying technique is timezone-independent by construction (it never calls a local-timezone-sensitive `Date` method or an un-zoned `Intl.DateTimeFormat`), so it is correct in UTC, America/New_York, and Asia/Tokyo alike without needing to actually run the suite under each — the same logical guarantee `formatShortDateLabel` already relies on in production.

## C2 — current-site pairing guard (`requestedFor`)

`useComparisonState` gained an optional `requestedFor` param (default `null`, reusing the existing #408 seam already passed to `useWeatherVoice`). `currentPairingFresh`: `true` when `requestedFor` is not supplied at all (a caller that doesn't track staleness — e.g. an older direct-fixture test — is treated exactly as before this ticket); otherwise `true` only when `requestedFor.lat`/`.lon` exactly match `site.lat`/`.lon`. When `false`, **both** the current side's name and all three of its values are withheld (shown as "—" + a short sr-only "Updating for the newly selected campsite…" explanation) — the candidate side is completely unaffected. `App.jsx` now passes its real `requestedFor` into the hook. Covered by `useComparisonState.test.js` (5 new tests) and `HomeDecisionCard.test.jsx` (3 new tests in the "C2" describe block).

## C3 — strict, identical both-side validity

Both sides accept only `typeof number && Number.isFinite`; precipitation additionally `>= 0`; temperature allows any finite number (negative/zero valid) — confirmed via `comparisonWindDisplay.test.js`'s new tests (negative temps valid, negative precip invalid, `null`/`undefined`/string/boolean/NaN/±Infinity all fail closed). All three exact dates are required per metric per side (never fewer than 3 averaged/summed). Conversion happens strictly **after** averaging/summing (`convertTemp`/`convertRain`/`convertWind` are called once on the final mean/sum, not per-day) — confirmed by the imperial-units test in `HomeDecisionCard.test.jsx` (wind kn, temp °F, rain in, all independently verified against hand-computed conversions).

## C4 — neutral rain chip, new local key, no shared-string edits

Item 8's rain chip now renders `t("comparisonPrecipitationNeutral")` ("Precipitation comparison" / "Úrkomusamanburður") instead of `t("icReasonDrier")`. **`icReasonDrier` itself was not touched** — Brochure/InstantComparison keep their own existing "Drier"/"Þurrara" text and tests, confirmed unchanged by the Brochure/InstantComparison e2e tests (2/2 still pass) and `InstantComparison.*.test.jsx` (unchanged, all pass). The optional "Less forecast precipitation" significance variant was **not implemented** — only the neutral label, exactly as the approved prompt required. `weatherFinderAvgWind`/`weatherFinderPeriodLine`/`weatherFinderInsufficientData` were **not edited**, only `weatherFinderInsufficientData` is still read (not written) for per-cell missing-data text, same as the old #516 line already did. EN/IS key-parity + real-`t`-render-with-no-leak tests added in `HomeDecisionCard.test.jsx`'s i18n completeness block.

## C5 — updated #516 markup/text assertions, values/denominators/gating preserved

`HomeDecisionCard.test.jsx`'s old "#516 raw-wind comparison line" describe block is rewritten as "#442 comparison table" — every value/denominator/gating assertion from the original 10 tests is preserved (complete-both-sides, one-side-incomplete, window-not-established, missing-field-entirely, Free-locked-move/consider, Free-STAY-unlocked, imperial units, default units, true-zero-vs-insufficient-data, no-new-analytics), now also covering temp/rain independently and the new C2 pairing tests. `comparison-wind-display-ticket-516.spec.js`'s homepage `test.describe` (3 tests) is updated to assert the new table's real values/labels using the **same already-complete 7-day fixture** (not a new one) — the Brochure/InstantComparison `test.describe` is untouched. Both ran green against the real production build (see Browser check below) — not merely attributed.

## C6 — no leak, no extra analytics

Everything new renders only inside the pre-existing `showCandidate` gate (`windDisplay`/`metricsDisplay` are both set to `null` when `!showCandidate`, exactly mirroring the old `windDisplay` pattern). `HomeDecisionCard.test.jsx`'s new "Free/unavailable: no leak..." test asserts the whole card's `document.body.textContent` contains neither the candidate name, nor any of the three new values, nor the raw date string, for a Free-locked card; a no-op rerender with identical props fires zero additional `trackEvent` calls (`baselineCallCount` unchanged). The real browser spec's Insufficient-data/raw-missing test confirms the same per-metric fail-closed behavior live.

## C7 — real-hook decision-invariance

`useComparisonState.test.js`'s new "C7" test renders the real hook **twice** with identical, frozen (`Object.freeze`) row/site fixtures — once without `requestedFor` at all, once with it set — and asserts `best`, `currentMetrics`, `nearbyMetrics`, `strength`, `primaryKey`, `improvements`, `scoreDiff`, `tier`, `direction` are `toEqual` between the two calls. The fixture is specifically a **night-weighted current-rain row** (`rain: rawPrecip * 0.45`, `precipitationDisplay: rawPrecip`) — the exact scenario the new field exists to never influence — and separately confirms `metricsDisplay.current.rain.total` is the raw 60 (not the weighted 27), proving the new field is genuinely additive, not merely absent. The frozen fixtures also prove no row/array mutation (would throw).

## Browser check (mocked, no live calls, real production build)

Ran the existing `tests/e2e/comparison-wind-display-ticket-516.spec.js` via its existing `playwright.ticket516.config.js` (own port, already-complete 7-day fixture, no new config needed) — **5/5 passed**:

- EN desktop (1280×900) and IS phone 375 (two tests): the real table renders both real site names ("Current Camp"/"Candidate Camp", never "Here"), the correct wind/temp/precipitation values (12.0 m/s vs 4.0 m/s; 2.7°C vs 15.0°C; **16.0mm vs 0.0mm — the wet-vs-dry case**), the period caption, the qualifier, and the neutral "Precipitation comparison"/"Úrkomusamanburður" chip (never "Drier"/dry-claim text). The IS-phone card's own `scrollWidth` does not exceed 375px+2 (no new overflow).
- EN desktop, candidate raw wind missing one day: only the wind cell shows "Insufficient data" — temperature and precipitation (independent metrics, unaffected by the wind-only gap) still render their own real numbers (15.0°C / 0.0mm), proving per-metric independence live, not just in unit tests.
- Brochure/InstantComparison (2 tests, untouched code path): still pass unchanged, confirming zero regression to the standalone demo.

## Tests / lint / build

- `npx vitest run` across every touched/added file (16 files, 414 tests) — all passed.
- A full-repo `npx vitest run` (336 files / 9297 tests) was also run: **9293 passed, 4 failed**. All 4 failures are pre-existing and unrelated to this ticket — `api/_lib/winterRoute/raufarhofnNetworkRoute.test.js` and `api/_lib/winterRoute/thorshofnNetworkRoute.test.js`, both "real geometry API" tests that time out at 30s (network-dependent, not exercised by this change; the same category of pre-existing WinterRoute flakiness observed in every prior round this session, just a different subset each time). None of the 4 touch ForecastTable, HomeDecisionCard, useComparisonState, comparisonWindDisplay, useForecast, App.jsx, or any translation key this ticket added. Confirms zero regressions anywhere in the suite from this round's changes.
- `npx eslint` on every touched/added `src`/test/e2e file — clean.
- `npm run build` — succeeds (pre-existing >500kB chunk-size warning, unrelated).

## Retained limitations (stated, not fixed)

- **`formatDay`/timezone bug (C1)** — see above; affects the forecast table's own day labels too, out of this ticket's scope.
- **Candidate's cached rows can be older than the current site's fresh forecast** — `scoresById[best.site?.id]?.rows` comes from `useLeaderboardScores`' own independent fetch/cache cycle (up to 6h TTL), not re-fetched when the comparison table renders. The display can legitimately differ from what a fresh candidate fetch would show; this is pre-existing to #516/#442 alike and not addressed here.
- **Legacy decision metrics (`calcMetrics`) still use weighted/partial values** — the display table and the canonical stay/move/consider recommendation can legitimately disagree (the new qualifier line says so explicitly, per item 9); this is the intended, approved design, not a bug.
- **No real site record was inspected for its actual daily `precipitation_sum`/`tmax` shape** — the field adapters are grounded in the current code's own construction (`forecastNormalize.js`, `useLeaderboardScores.js`), not a live provider response; same caveat as every other ticket's synthetic browser fixtures this session.

Next: Jonesy's `result-review.md` at `docs/ai/tasks/ticket-442/result-review.md`, then Ripley's final assessment.
