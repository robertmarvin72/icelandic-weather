# #442 — Side-by-side forecast values and truthful precipitation copy

## Ripley initial prompt — Jonesy review only

Owner authorized a bounded current/candidate comparison with actual forecast values and clear precipitation wording. Scoring, thresholds and recommendations must stay unchanged. Existing #439 workflow is CLOSED; no parallel task. This is implementation prompt review, not CC execution authorization.

### Goal / smallest complete user flow

On the homepage's existing HomeDecisionCard, show current site and the already-selected nearby candidate side by side in a compact accessible table of temperature, wind and precipitation for the SAME 3 calendar dates. Primary information is both numeric values with their quantities, units and period, not a delta alone. Keep canonical tone, winner/candidate selection, recommendation, gating and CTA logic unchanged. Use a simple responsive comparison rather than new charts/controls/dashboard.

### Read and verify before writes

Read AGENTS.md, CLAUDE.md Wind Data/canonical homepage/canonical tone/forecast gating/distance, docs/ai/README.md/CURRENT.md, live #442 and retained #437 relevant findings. Reuse #516 display contract and tests, #518 closure-assessment, #462 wording/closure and #439 explanation/result-review. Do not reopen those implementations or repeat research.

Trace HomeDecisionCard -> useComparisonState -> selected candidate/raw row sources, useForecast, useLeaderboardScores, comparisonWindDisplay, comparisonUtils, current gating/analytics/units/i18n, and InstantComparison's separate Brochure use. Confirm exact identity/date flow before edits. Relevant tests include comparisonWindDisplay, useComparisonState, HomeDecisionCard, InstantComparison.windDisplay/tempQualifier/analytics, canonical-tone/planner regressions and App selected-site integration. Locate real tests, do not guess filenames.

Source-verified findings: calcMetrics computes decision wind/temp means and rain sum over first3 AVAILABLE row values and may use normalized/time-weighted current rain. Those metrics are NOT safe raw-quantity display sources. #516 already adds windDisplay for a shared exact3-date window: current windMaxDisplay after scoring, candidate raw-daily windMax, exact-date matching/coverage, no partial-average rescue. HomeDecisionCard currently uses a small wind comparison and comfortReasons; comparisonState.best is the chosen identity. InstantComparison is Brochure only, not the homepage. Do not introduce another candidate chooser.

### Authorized presentation data boundary

1. Reuse #516's established current-first3 canonical consecutive UTC-safe date window and exact-date matching. Candidate rows may be shuffled or start earlier; missing/duplicate matching date makes that side/metric incomplete. If the current shared period cannot be established, do not invent dates or compare independent periods; show honest unavailable-period copy inside the permitted comparison area. No new arbitrary window selector or planner-days synchronization.
2. **Wind:** retain the exact #516 raw mean of daily maxima contract/helper, explicit per-side field adapter and current unit conversion. It is not mean hourly wind or peak over the whole window. Keep raw display out of decisions and keep suppressed weighted-wind percentage suppressed.
3. **Temperature:** show mean of provider daily maximum temperatures for the exact same3 dates, explicitly labeled “Meðaltal dagshámarkshita” / “Average daily high”. Current `tmax` is raw daily max; candidate `tmax` is raw daily max. Only finite numbers count; negative/zero are valid. Require all3 matching dates for a number, never fill missing with0 or average fewer days.
4. **Precipitation:** show sum of RAW provider daily `precipitation_sum` for those same3 dates, labeled “Úrkoma samtals” / “Total precipitation”, mm (or the already-established equivalent units if the actual app converts precipitation). It is forecast precipitation, including liquid-equivalent forms, not necessarily rain-only. Do not label this as measured rainfall, snow depth or a guaranteed dry period.
5. To achieve item4 on the current side, authorize a small additive presentation-only field (e.g. precipitationDisplay) in useForecast, copied from the same date's daily.precipitation_sum AFTER existing score computation, finite number >=0 or null. Candidate row rain is already raw-daily via useLeaderboardScores. Preserve normalized row.rain and calcMetrics inputs EXACTLY; no raw substitution there. No provider query/cache/schema migration, fetch, new dependency or broader shared forecast rewrite. Add derived presentation properties in useComparisonState alongside windDisplay; never feed them into selection/classification/scoreTier/metricCap/planner/analytics decision calculations. Helper reuse/generalization may be minimal, preserving existing #516 exports/behavior, not a framework.
6. Invalid/sparse/short/duplicate-date/missing metric values withhold that side's number: display `—` and a short insufficient-data explanation for the exact period. Genuine0 wind/precipitation and negative/zero temperatures are valid. A valid other side may remain visible, but an incomplete pair cannot support a weather-superiority label/delta for that metric. Input validity and complete required dates do not certify forecast accuracy or all upstream data.

### Visible comparison / precipitation copy

7. Within the EXISTING permitted showCandidate/locked/unavailable gates, replace the small wind-only comparison with a semantic compact table/grid: metric heading, current-site identity, existing selected candidate identity; quantities above; explicit start/end dates (or unambiguous same3 dates) and3-day period. “Hér” alone is insufficient as the only current identity; reuse existing current-site name prop if already present, otherwise pass only that name through existing parent wiring. Do not fetch it separately or expose hidden identities. Avoid duplicate old wind row. Units and period must be apparent on phone; wrap names, avoid required horizontal scrolling. No new interactions beyond existing selection/CTA.
8. Rain/precipitation-specific comfort reason must not claim absolute dryness or a definitive winner just because the legacy decision metrics found a2mm improvement. Where this selected-candidate card currently renders the rain reason (icReasonDrier), replace its PRESENTATION with neutral “Úrkomusamanburður” / “Precipitation comparison” (or “Minni spáð úrkoma” / “Less forecast precipitation” ONLY if both complete raw totals actually support it). Prefer the neutral label to avoid another significance policy. No “þurrt/dry”, “dry days”, “worth moving for” or percentage improvement derived from these totals. True0 totals can show0mm without a promise of dry ground/travel. Deltas are optional; the MVP can omit them entirely.
9. Do not add green winner styling or change global title/badge/CTA based on these new values. Existing mixed/similar/consider/unavailable canonical precedence and #518 neutral/no-identity state remain. Display may differ from legacy recommendation inputs; add one concise IS/EN qualifier that values summarize the displayed forecast period and scoring/recommendation also uses other considerations; do not claim the new table recalculates a verdict. Preserve source note/official warning separation.
10. Keep changes local. If a shared key alters Brochure/InstantComparison text unintentionally, use a new local key rather than a global string sweep. Existing standalone demo percentages/decision policies are not rewritten in this lot. If shared helper signatures change, update only necessary adapters/tests to retain #516 behavior. No planner modal/comparison redesign or marketing/blog scope.

### Focused correctness and validation

- Test actual display helper/date flow and current after-score raw-precipitation adapter: a night-weighted rain series vs daily raw total MUST display the raw total while normalized rain, points and decision fields remain unchanged; candidate raw rain matches its exact dates. Keep #516 wind regression tests.
- Both wet (e.g.12 vs10mm), both0, tiny and large differences, mixed weather advantages, missing/invalid on each metric, true0 and negative temperatures, shifted/shuffled candidate dates, duplicate/missing dates and month/year rollover. Missing pair yields no invented zero/dry/superiority message. Same3-date period and site identity after candidate switch/data refresh, no stale values.
- Through real hook/component wiring prove all prior decision fields, selected candidate, classifications/tier/scoreDiff/direction and canonical tone/CTA remain unchanged. No mutation of input rows. Tests should target new mapping/gates/copy semantics, not merely mirror helper implementation.
- IS/EN real translations, metric/current supported imperial units, long names, EN desktop + IS phone. Test Free locked/unavailable does not leak candidate name/values/date-derived hidden details; no extra click/rerender analytics. Existing comparison selection/analytics regressions pass. If no candidate, preserve existing state; do not build a new comparison to find one.
- One small mocked browser run with complete multi-day input, all unmocked API requests blocked, verifies actual visible table, readable date/unit/header names, wet-case neutral copy and no new overflow. Keyboard/table semantics with existing test tools, no accessibility framework. No live calls, no unfiltered network-dependent test suite. Run targeted relevant tests, lint touched app/test files and build once; stop after needed checks pass.
- Write cc-report.md with current/candidate raw field provenance and formula/units/date table, before/after UI examples, exact copy, affected files/tests, decision-invariance evidence and retained comparison partial-average/data limitations. Update only directly stale CLAUDE.md #516 comparison-display wording to mention additive temp/precipitation display; no broad docs rewrite or new claim of full-data safety.

### Scope and STOP

No numeric formula, thresholds (including2mm/1.5m/s), scoring/ranking/selection/radius, recommendation/CTA logic, normalized shared inputs, entitlements/limits, source providers, hazards, shelter, #439 wording, Route Weather/Fjallabak, dependencies or analytics event changes. New display-only completeness is not authorization to change legacy partial-average decisions or improve their policy. No new fetching/configuration or official-warning/safety interpretation.

If required data cannot be obtained additively from existing raw responses/rows, or the presentation cannot meet the existing privacy/decision gate without policy changes, STOP with the concrete gap and smallest owner choice before expanding. Do not silently substitute weighted rain or partial-window totals. No secrets/.env, GitHub/Drive writes, Git stage/commit/push/deploy/stash/reset/restore/checkout/index/worktree mutations. Read-only Git/local scratch allowed. Optional polish is not a blocker.

### Workflow

Jonesy reviews this prompt only and appends APPROVED/REVISE. After approval Ripley issues approved-prompt-v1.md and CURRENT READY_FOR_CC. Owner Prompt approved -> CC verifies pointer, sets CC_IN_PROGRESS, implements approved scope only, writes docs/ai/tasks/ticket-442/cc-report.md and sets CC_COMPLETE with report path. Jonesy result: docs/ai/tasks/ticket-442/result-review.md; Ripley final follows. Preserve previous task histories. No automatic issue closure or adjacent work.


---

# Jonesy review v1

**Verdict: APPROVED** with binding clarifications C1–C7. The scope is realistic and additive; no scoring, threshold or selection change is needed. Two clarifications (C1, C2) are real hazards I found in current source that the prompt does not name.

## Verified against current source (read-only)

- `calcMetrics` slices the first 3 rows and averages/sums over whatever values are valid; `classifyMetrics` thresholds are 1.5 (wind/temp) and 2 mm (rain) — matches the prompt. `useComparisonState` already returns `windDisplay` built with explicit per-side fields (`windMaxDisplay` current, `windMax` candidate).
- Current side: the normalizer sets `tmax: temperature_2m_max?.[i] ?? null` (raw daily high) but `rain: weighted?.rain ?? precipitation_sum?.[i] ?? null` (**time-weighted rain**), so the prompt is right that a new after-score field is needed for precipitation and not for temperature. `useForecast` already adds `windMaxDisplay` after `scoreSiteDay` with `validDailyMax` (finite, >= 0, else null); `precipitationDisplay` fits the same pattern and index alignment (`baseRows` is 1:1 with `daily.time`).
- Candidate side (`useLeaderboardScores`): rows are `rain: precipitation_sum?.[i] ?? null`, `tmax: temperature_2m_max?.[i] ?? null`, `windMax: windspeed_10m_max?.[i] ?? … ?? null` — raw daily, but **unvalidated** (`?? null` only), and the rows are also persisted in the local score cache (`SCORES_CACHE_KEY`), so a candidate's rows can start on an earlier date than the current site's.
- `HomeDecisionCard` has no current-site name prop (only `currentSiteId`, and the label is `decisionWindCompareHereLabel` = "Here"/"Hér"); `App.jsx` has `site` (with `name`) and passes `rowsWithDay`. The current wind line is rendered only inside the `showCandidate` gate (excludes `unavailable` and Free-locked move/consider). `icReasonDrier` is shared with `InstantComparison` (Brochure). `convertTemp`, `convertRain`, `convertWind`, `TEMP_/RAIN_/WIND_UNIT_LABEL`, `formatNumber` exist in `scoring.js`.

## Binding clarifications

**C1 — Do not use `formatDay` / `dayLabel` for the visible period dates.** `src/utils/date.js` `formatDay` parses the date as UTC midnight but formats with `Intl.DateTimeFormat` **without** `timeZone: "UTC"`, so it prints the previous day west of UTC. I ran it: `formatDay("2026-07-01")` gives "Wed 01 Jul" in UTC and Asia/Tokyo but **"Tue 30 Jun" in America/New_York and Pacific/Honolulu** (IS the same). A comparison table that states explicit dates must not show a different day than the one actually compared. Format the three dates from the `YYYY-MM-DD` components or with `timeZone: "UTC"` (see `RoutePlannerCard.formatShortDateLabel`, which uses `getUTC*`), and test the label in UTC, America/New_York and Asia/Tokyo. The existing `formatDay` bug (it also affects the forecast table's day labels) is out of scope: do not fix it here; record it in the report as a finding for the owner.

**C2 — Stale rows on site switch; guard the current-site pairing.** When `site` changes, `useForecast` keeps the previous `data`/`rows` until the new fetch resolves (the #408 `requestedFor` seam exists exactly for that). If the new table prints the new site's name next to the old site's rows, the values are mislabeled (the existing #516 wind line has the same exposure today). `App.jsx` already has `requestedFor`, and Weather Voice already uses it to reject stale rows. Reuse that same rule: render the current side's values and name only when `requestedFor` matches the current site's coordinates (otherwise show "—"/insufficient-data for the current side, no name/value mismatch). Add a test that switches `site` while old rows are still present and proves no cross-site pairing. Do not invent a new fetch/loading system.

**C3 — Validate both sides identically.** Both sides are `?? null` raw: accept only `typeof number && Number.isFinite`; precipitation additionally `>= 0`; temperature any finite number (negative/zero valid). Require all three exact dates, one match each (existing #516 duplicate/missing rule). Never `Number(x)`/coerce, never average fewer than three. Convert after averaging with `convertTemp` / `convertRain` / `convertWind` and `formatNumber`, with the matching unit labels; test imperial for all three metrics.

**C4 — Rain chip: neutral only.** Implement the neutral label ("Úrkomusamanburður" / "Precipitation comparison") only. Skip the optional "Less forecast precipitation" variant: it needs a significance policy and the prompt itself prefers neutral. Use a NEW local key; do not edit `icReasonDrier` (Brochure) or the shared `weatherFinderAvgWind` / `weatherFinderPeriodLine` / `weatherFinderInsufficientData` strings (Weather Finder uses them). Add EN/IS key-parity and a real-`t` render test with no raw key leakage (the real `useT` returns the key for a missing key).

**C5 — Existing #516 tests are structure-bound.** `HomeDecisionCard.test.jsx`, `comparisonWindDisplay.test.js`, `useComparisonState.test.js` and the `comparison-wind-display-ticket-516.spec.js` browser spec assert the old wind-line markup. Update only the markup/text assertions for the new table; keep every value, denominator, gating and no-leak assertion. Do not report the old e2e spec as green unless it was updated and run; the new multi-day mocked fixture must be complete (a single-day fixture lands in the #518A neutral state, as seen in #462).

**C6 — No leak, no extra analytics.** Everything new renders only inside the existing `showCandidate` gate. For Free locked and `unavailable` assert the whole card text contains neither the candidate name nor any of the new values/dates, and that `trackEvent` call counts are unchanged versus the pre-change baseline on rerender.

**C7 — Decision-invariance test through the real hook.** Mount `useComparisonState` (or the real App wiring) with a night-weighted current-rain fixture and assert `best`, `currentMetrics`, `nearbyMetrics`, `strength`, `primaryKey`, `improvements`, `scoreDiff`, `tier`, `direction` are deep-equal with and without the new field, and that input rows are not mutated (frozen fixtures).

## Non-blocking notes

- A table that lists "Here" is not sufficient, as the prompt says; pass `site?.name` as a new narrow prop only.
- Semantics: a real `<table>` with `<caption>` (or an equivalent accessible name), `<th scope>` headers; no horizontal scroll at 375 px; wrap long names.
- Retained limits to state in the report: the candidate's cached rows can be older than the current site's fresh forecast; the legacy decision metrics still use weighted/partial values, and the display can legitimately differ from the recommendation (the qualifier says so).
- Copy is CC's own wording; no Veðurstofan endorsement claim.

Owner checkpoint: prompt review round 1.

Segðu Ripley: „Jonesy búinn að reviewa prompt“
