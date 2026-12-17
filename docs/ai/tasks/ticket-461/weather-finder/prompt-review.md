# #461 — Weather Finder wind display (Rólegast / Calmest)

## Ripley initial prompt v1 — 2026-12-17

For Jonesy prompt review only, not execution authorization. Owner approved preparing this slice: clarify wind quantity/period and withhold incomplete display values in Weather Finder, with unchanged ranking, scoring and recommendations. Prior table/Tjaldur slices are committed and out of scope. This is a new deliverable, not another correction round.

## Outcome and required context

On the existing homepage Weather Finder's Calmest tab, replace the misleading “avg wind / meðalvindur” description with an honest **average of daily maximum wind speeds**, state the selected forecast-day window, and show the existing insufficient-data label if wind values are incomplete/invalid. Preserve candidate list/order and existing numeric ranking outputs, including known zero-default ranking behavior. No new provider data, dependencies or feature controls.

Read AGENTS.md, relevant CLAUDE.md scope/forecast/gating/canonical-tone rules, docs/ai/README.md/CURRENT.md; parent #461 audit/final assessment; #444 final result-review and current warmest presentation implementation. Do not repeat research or reopen prior approved behavior.

## Current source/data-flow confirmed by Ripley

- WeatherFinder.jsx builds sites from `scoresById[id].rows` supplied by useLeaderboardScores, **raw daily** windMax/windGust, not homepage weighted useForecast rows or windMaxDisplay. Do not switch to those newer fields here.
- weatherFinderRanking.js computeMetrics averages selected rows' windMax, coercing missing/non-numeric values to0; rankCalmest also uses avgGust/hazardDays. Keep all of that unchanged. Complete wind data permits an honest wind number; complete wind does not certify gust availability or rank reliability.
- `weatherFinderDisplay.js` currently exports getTmaxWindowCompleteness; WeatherFinder maps that metadata by **site id**, using the exact sites/options.days used for ranking. Warmest card hides incomplete temperature and states “First {n} forecast days, including today”. Reuse this small presentation-only pattern for wind; do not build a general completeness system.
- WeatherFinderCard calmest branch currently formats metrics.avgWind as m/s, or existing mph conversion ×2.237 in imperial. This Finder-specific unit convention differs from the homepage table's kn; preserve it in this slice, do not silently standardize units.

## Implementation scope

1. Add a small wind completeness helper alongside the existing temperature helper, or equivalently small local logic following that pattern. A valid requested window is a positive integer day count; each of the first N rows must exist and have windMax with typeof number, finite, >=0. Reject null/undefined, strings/booleans, NaN/Infinity, negative values and sparse/missing rows. A genuine0 is valid. If days invalid, no invented period; if forecast shorter thanN or missing a row/value, incomplete. No skipping missing values, shorter-window average, interpolation or raw-hourly derivation. Do not modify the current tmax helper or introduce new date normalization rules.
2. In WeatherFinder, compute metadata from the SAME per-site forecast rows/options.days as ranking, keyed by stable site id before sorted/sliced results lose their forecast rows. Pass appropriate metadata to calmest cards, preserving the warmest path. This metadata never feeds ranking, filters, scores, radius/limits or candidate selection. Keep Free3-day and existing Pro3/5/7 effective-day behavior unchanged; display the actual effective window, not an unentitled control value.
3. For calmest card with complete wind coverage and finite nonnegative result.metrics.avgWind, display the **existing ranking metric** unchanged (current precision/conversion) with an accurate label. Proposed IS “Meðaltal daglegra vindhámarka”; EN “Average daily max wind”. This is NOT mean hourly wind, current wind, highest wind of the whole window, gust speed or a comfort/safety guarantee. Readable period line uses existing weatherFinderPeriodLine with valid windowLength (including today, not “next N future days”). No new gust number.
4. If coverage or displayed metric is invalid, withhold the number entirely and use existing `weatherFinderInsufficientData` (IS “Ófullnægjandi gögn”, EN “Insufficient data”). Retain valid period if known. Missing completeness metadata in a direct card call fails closed; no implicit claim of completeness. Do not show zero, NaN, Infinity, conversion artifact or partial average as full-window wind. Wind coverage depends on windMax only; do not withhold valid wind solely because gust/temperature data is missing, and do not claim rank completeness.
5. Reuse the warmest card's responsive name/metric/period pattern for calmest where useful: phone name readable and metric/period can wrap below; desktop metric block aligned right. Keep driest behavior and warmest behavior unchanged. #444 comments that previously froze calmest markup describe the prior task, not a ban on this newly authorized wind layout. Avoid redesigning all cards or hiding names to fit the longer label. IS/EN strings via i18n only; search shared label consumers before editing shared keys, add local keys if needed. No tooltip-only explanation on mobile.
6. Preserve interactive name selection, callback site id, analytics firing, disclosure state, show more, modes, filters, result limits and feature gating. Add no PII/events or extra fetches.

## Explicit retained limitation and exclusions

An incomplete site can still appear near the top because existing ranking treats missing wind/gust as0. Hiding its wind number does not fix rank; document and test this retained behavior. Owner explicitly chose unchanged ranking. Do not filter/reorder/demote it or change zero coercion to make the list look better. No change to scoring, recommendation/CTA, weather voice, ForecastTable, useForecast, useLeaderboardScores, weatherFinderRanking, provider/cache/units/auth/payments, thresholds or other #461 consumers. No new general ranking disclaimer is mandatory; honest missing-value label suffices for this bounded slice. Whole #461 remains subject to unresolved-consumer closeout later.

## Focused acceptance and verification

Existing files located: `src/lib/weatherFinderDisplay.test.js`, `weatherFinderRanking.test.js`; `src/components/WeatherFinder.completeness.test.jsx`, `WeatherFinderCard.test.jsx`, `WeatherFinderCard.select.test.jsx`, `WeatherFinder.selection.test.jsx`, `WeatherFinder.analytics.test.jsx`; `src/App.weatherFinderSelection.test.jsx`. Inspect relevant tests, extend them or add a small specifically named wind test file. Do not invent generic test paths.

- Hand example wind daily maxima[6,12,9] displays9.0 m/s with truthful daily-max label and3-day period, same avgWind/rank as before. True[0,0,0] displays0.0. Distinct gust values must never replace wind.
- Complete3/5/7 windows, invalid day count, too-short forecast, partial/null/all-missing/non-number/nonfinite/negative wind, sparse arrays, missing row; no partial/full-window mixup. Complete wind with missing gust remains displayable, but don't assert rank reliability. Validate invalid final metrics guard at card boundary too.
- Actual WeatherFinder integration with at least two sites whose sorted order differs from input, one incomplete and one complete: ensure metadata stays with site id; incomplete retains its existing position/score/metrics from real rankCalmest and shows no numeric wind. This pins the accepted limitation instead of accidentally “fixing” it. A missing-wind candidate may rank ahead; expected baseline must be hand-explained.
- Day selection changes update period/completeness; effective Free3 and Pro choices remain, with no tier clipping/shared-data change. Existing warmest/driest, selection and analytics regressions pass; compare ranking function outputs before/after presentation for identical fixtures, and inspect that engine/scoring/recommendation files are unchanged.
- IS/EN and metric/imperial, exactly existing mph conversion/precision; missing values never formatted. Direct card missing metadata fails closed. Reuse existing translated period/insufficient labels; do not change their warmest semantics.
- Run focused Finder helper/card/integration/ranking/selection/analytics tests, lint/build once. One small synthetic browser check using existing mocked-API pattern before navigation: desktop+phone, IS/EN, complete+incomplete calmest cards, readable name/label/period, desktop alignment and no new Finder overflow; selectable names still work. Stub/block live weather traffic. Existing homepage-wide phone overflow is outside scope, not newly fixed. Reuse existing tools, no new harness/dependency or live call. No full suite or repeated research required.

## Workflow, deliverables and STOP

After Jonesy approves, Ripley creates weather-finder/approved-prompt-v1.md and CURRENT READY_FOR_CC. On owner Prompt approved CC verifies pointer, sets CC_IN_PROGRESS, implements, writes `docs/ai/tasks/ticket-461/weather-finder/cc-report.md`, populates path and sets CC_COMPLETE. Result review at weather-finder/result-review.md, then Ripley. Preserve parent audit/table/voice artifacts; no overwriting old reports.

Report changed files, focused checks, clear complete/missing before-after examples, unchanged list/rank evidence and retained missing-data ranking limit. No extra artifact framework. No secrets/.env, live weather calls, dependency installation, external writes, stage/commit/push/deploy, stash/reset/index/worktree mutations. Read-only Git allowed; scratch copies for baseline if needed. Stop for concrete owner scope decision if correct requested behavior demonstrably needs excluded engine/data changes. Otherwise stop when the MVP works and focused checks pass. Optional hardening does not block; before a third review round apply the README owner checkpoint.

## Jonesy review v1 — 2026-12-17

**Verdict: APPROVED.** No blockers. Notes N1–N7 are execution guidance, not conditions. No code changed by me; no live calls.

### Verified against source (read-only)

- `useLeaderboardScores.js`: `rows[i].windMax = windspeed_10m_max?.[i] ?? wind_speed_10m_max?.[i] ?? null`, `windGust ?? null`. These are raw provider daily maxima, nulls preserved, not `forecastNormalize` weighted values and not `windMaxDisplay`. The prompt's data-flow claim is correct, so a missing value reaches the helper as `null`.
- `forecastCache.js` requests `windspeed_unit: "ms"`, `forecast_days: 7`. m/s label and 3/5/7 windows are consistent.
- `weatherFinderRanking.js`: `computeMetrics` uses `toNum` (non-finite/non-number → 0, negatives allowed), `sliceForecast` falls back to the whole array for invalid `days`. `rankCalmest` score = `avgWind*0.7 + avgGust*0.2 + hazardDays*0.1`. All matches the "retained zero-coercion limitation" description. A site with all-null wind/gust scores 0 and ranks first. Easy to pin with a hand-explained fixture.
- `weatherFinderDisplay.js` pattern (index loop, no `.every` on sparse arrays, `windowLength: null` for invalid days) is the right template. `WeatherFinder.jsx` already keys `warmestCompletenessById` by site id from the same `sites`/`options.days`. Same placement works for wind.
- `WeatherFinderCard.jsx`: calmest and driest share the `mode !== "warmest"` branch, so the layout change needs a real split (see N2). i18n `weatherFinderAvgWind` is used only by the card; `weatherFinderPeriodLine` / `weatherFinderInsufficientData` exist in IS and EN with the wording the prompt cites.
- Hand example `[6,12,9]` → 27/3 = 9.0 is correct.

### Notes (non-blocking)

- **N1 — one existing test is superseded on purpose.** `WeatherFinderCard.test.jsx` (describe "calmest/driest modes are unaffected by the #444 change", ~L194–209) pins calmest as `3.4 m/s avg wind`, no period line, no "Insufficient data" even with `completeness={{complete:false,...}}`. This directly contradicts the new behavior. Replace it with the new calmest tests and say so in the report; do not "fix" the implementation to keep it green. Keep the driest half unchanged.
- **N2 — split the branch, keep driest byte-identical.** Calmest gets the warmest-style responsive layout; driest must keep the exact current markup/classes. Pin driest with an unchanged-DOM assertion. Do not refactor the shared layout into a helper that alters driest output. Avoid copy-pasting the warmest `data-testid="weather-finder-warmest-metric"` onto calmest; use a distinct id.
- **N3 — displayed number is not the sort key.** List order is the composite score (wind 0.7 + gust 0.2 + hazard 0.1). Shown average-wind values need not be monotone down the list. Do not add copy or tests that imply "sorted by this number". Report this once as a known presentation property, not a defect.
- **N4 — fail-closed side effects on existing tests.** `WeatherFinderCard.select.test.jsx` renders calmest cards without `completeness` in about 10 places, so they now show "Insufficient data". They test selection only and should still pass. Any test asserting calmest metric text needs a `completeness` prop. List the touched tests in the report.
- **N5 — fixtures must use `null`, not `0`/`undefined`.** Real data delivers `null`. Cover `null`, `undefined`, string `"5"`, `NaN`, `Infinity`, `-1`, sparse array hole, short array, and genuine `0` (valid, displays `0.0`). Use `typeof === "number" && Number.isFinite(v) && v >= 0`; no `Number()`/global `isFinite` coercion.
- **N6 — pass the right map to the right mode, and the effective window.** Window = `options.days` (effective; Free is always 3), never the `days` state. Add a cross-test: calmest with `tmax` all null but wind complete shows the number; warmest with wind null but `tmax` complete shows the temperature. This catches the wrong-map wiring bug.
- **N7 — mutation-sensitive boundaries to cover.** Window edge (N vs N+1 rows, null on row N+1 must NOT make window N incomplete, null on row N must), `>= 0` boundary (0 valid, -0.1 invalid), imperial `×2.237` + `toFixed(1)`, and `complete:true` with missing/invalid `windowLength` failing closed (same rule as warmest v4). One shared metadata object between helpers is fine.

### Decision

Approved for CC after Ripley creates `approved-prompt-v1.md`. Scope is bounded and consistent with the owner's MVP directive. The retained ranking limitation is correctly documented as an owner decision, not something to fix here.

Segðu Ripley: „Jonesy búinn að reviewa prompt“
