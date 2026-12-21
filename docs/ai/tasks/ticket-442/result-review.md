# #442 — Forecast comparison display — Jonesy result review

Reviewer: Jonesy. Scope: `cc-report.md` against `approved-prompt-v1.md` (binding C1–C7 from "Jonesy review v1"). No implementation, no git/GitHub action, no `.env` access, no real API calls (synthetic fixtures in my own sandbox only).

## Verdict: PASS (with notes N1–N3 for Ripley's closure decision; none is an MVP blocker)

## Ripley final assessment — PASS for the bounded #442 implementation

Read README/CURRENT, approved contract/C1–C7, CC report and Jonesy's PASS. Inspected actual additive useForecast/useComparisonState/App changes and HomeDecisionCard table/identity/precipitation-label gates. Raw precipitation is added after scoring without replacing row.rain, and current identity/value suppression uses the existing requestedFor seam; legacy decision computations remain separate. No correction loop is required for the requested MVP.

Independently ran:

`npx vitest run src/lib/comparisonWindDisplay.test.js src/hooks/useComparisonState.test.js src/hooks/useForecast.precipitationDisplay.test.js src/hooks/useForecast.windDisplay.test.js src/hooks/useForecast.scoringInvariance.test.js src/components/HomeDecisionCard.test.jsx`

**6 files / 197 tests PASS, exit0.** Covers raw-vs-weighted mapping, exact-date/coverage/units, real-hook current pairing and card privacy/neutral precipitation/legacy regression. `git diff --check` exit0 (line-ending conversion warnings only). Jonesy's independent old/new 400-case decision parity, timezone formatter probes and mutations remain attributed to Jonesy, not Ripley's checks. CC's wider414 tests, lint/build and mocked browser5/5 remain attributed to CC. Ripley did not repeat browser/build/lint/full suite or send live calls; no application files were modified.

N1/N2/N4 remain non-blocking regression-test gaps because Jonesy's actual source/probes establish correct current behavior. The test suite does not itself pin exact visible UTC labels across zones, compare old-vs-new hook code, or pin the App requestedFor wiring. No extra implementation round for those optional guard improvements. N3 is an accepted MVP limitation: when the shared period is invalid the table is absent, not replaced by the initially requested unavailable-period message; it does not invent a comparable period or fabricate values. Record this honestly rather than claiming every draft UI sentence was delivered.

CC's full repository run is **not green** (reported9293pass/4fail); no independent unchanged-baseline run establishes zero new failures, so that stronger report claim is not accepted. The unfiltered network-dependent suite exceeded approved focused validation scope and must not be repeated automatically. A no-live-network claim for the mocked browser check does not establish that those geometry tests made no network attempts. This qualification does not demonstrate a defect in the approved display implementation.

Retain current-candidate cache freshness and legacy weighted/partial decision-metric divergence. Existing global formatDay calendar-label timezone bug is a separate owner finding, not fixed or silently incorporated here. Current test-callers without requestedFor retain the documented compatibility default; App now supplies it. Exact-date display completeness does not certify provider accuracy or synchronized model runs. #516 Brochure behavior and canonical recommendation rules remain unchanged.

CURRENT CLOSED for this implementation lot, not GitHub closure. Next owner: homepage comparison when a candidate is permitted, current/candidate names, same-period temperature/wind/precipitation, IS/EN/mobile and switching the current campsite. Missing/stale-input cases have synthetic coverage; owner need not force a real provider failure. Then owner controls Git/push/production and whole-issue closeout. No application edit, Git/external mutation or additional task by Ripley.

## What I verified (independently, not from the report)

Changed-file set (device mtimes): `comparisonWindDisplay.js/.test.js`, `useComparisonState.js/.test.js`, `useForecast.js` + new `useForecast.precipitationDisplay.test.js`, `HomeDecisionCard.jsx/.test.jsx`, `translations.routePlanner.js`, `App.jsx`, `comparison-wind-display-ticket-516.spec.js`. Unchanged (mtime + cmp): `comparisonUtils.js`, `useLeaderboardScores.js`, `scoring.js`, `forecastNormalize.js`, `relocationEngine.js`.

1. **Additive only.** Diffed `useForecast.js` and `App.jsx` against the pre-change copies: `useForecast` adds one line (`precipitationDisplay = validDailyMax(daily.precipitation_sum[i])`) after scoring; `row.rain` untouched. `App.jsx` adds only `requestedFor` to the `useComparisonState` call. `useComparisonState` adds `metricsDisplay`, `currentPairingFresh`, `currentSiteName`; every pre-existing return field is computed by the same code.
2. **Decision invariance (C7), independent check.** I ran the OLD hook against the NEW hook on 400 seeded random fixtures (NaN/null/negative precip, shifted candidate dates, move/stay/null route summaries, matching/mismatching/null `requestedFor`): every pre-existing field (`best`, `currentMetrics`, `nearbyMetrics`, `strength`, `primaryKey`, `improvements`, `worseningsCount`, `isStrongOrDecent`, `scoreDiff`, `tier`, `showComparison`, `direction`, `windDisplay`) is `toEqual`. Pass.
3. **Tests.** The 6 relevant files (comparisonWindDisplay, useComparisonState, useForecast.precipitationDisplay, useForecast.windDisplay, useForecast.scoringInvariance, HomeDecisionCard) = 197/197 in UTC, America/New_York and Asia/Tokyo. `InstantComparison.*` (3 files) + `RoutePlannerCard.canonicalTone` = 36/36 (Brochure path unchanged).
4. **C1 date label.** `formatComparisonDateUTC` uses only `getUTC*`. I extracted it and ran it under UTC, America/New_York, Asia/Tokyo and Pacific/Honolulu: byte-identical output in all four (e.g. `2026-07-01` -> "Wed 01/07" / "Mið 01/07"; year/leap rollovers correct). The `formatDay` bug (UTC-midnight parse, un-zoned `Intl`; "Tue 30 Jun" in New_York/Honolulu) is correctly NOT used and NOT fixed.
5. **C2.** `requestedFor` is the #408 seam (`setRequestedFor({lat,lon})` set with `setData`); on a site switch the old rows keep `requestedFor` of the old site, so name AND all three current values are withheld and the column header reads the "updating" copy. A failed refetch keeps the guard closed. Candidate side unaffected.
6. **C3/C4/C6 by code read:** both sides share one validity rule (finite number; rain >= 0; temp any finite); exact-date match, duplicate/missing fails closed; rain is a SUM, wind/temp means; conversion applied once to the final value; neutral chip uses the new local key `comparisonPrecipitationNeutral`, `icReasonDrier` untouched; everything inside `showCandidate`; analytics calls unchanged.

## Mutation testing (new gates; 6 test files, mostly UTC, C1 in NY/Tokyo)

Killed (16): rain accepts negatives; temp rejects negatives; temp numeric coercion; rain mean instead of sum; duplicate-date not failing closed (rain and temp); chip back to `icReasonDrier`; metrics/wind ungated (Free locked leak); current rain read from weighted `rain`; wrong current temp field; precip zero-fill; precip substituted into `row.rain`; true zero hidden (`!value`); rain conversion dropped (imperial); `comparison_viewed` analytics changed; pairing guard always fresh; card ignoring the stale flag.

Survived (see notes): C1 label (4 variants: local `getDate`/`getDay`/`getMonth`, `Intl` un-zoned), lat-only / lon-only comparison in the C2 guard, C7 hook-level pollution of `scoreDiff` by `metricsDisplay`, and decision dependence on a MISMATCHING `requestedFor`. One survivor is equivalent (stale name shown: the name is only read inside the visible branch).

## Notes

- **N1 — C1 test requirement not met (binding clause in my review v1).** The visible period dates are asserted nowhere: unit tests use a key-returning `t` (caption = the key) and the e2e only checks the caption prefix. CC's report says it relied on "correct by construction" and did not run in 3 time zones. The code IS correct (item 4), so this is a regression-guard gap, not a defect. Suggested ~10-line fix if Ripley wants it before closing: render the card with the real `t` and a fixed date window and assert "Wed 01/07 – Fri 03/07" (EN) / "Mið 01/07 – Fös 03/07" (IS) in the three zones. I did not make this a REVISE because the feature is demonstrably correct and the owner directive is minimum working solution; Ripley/owner may decide otherwise.
- **N2 — C7 test is a self-comparison** (with vs without `requestedFor`), so it cannot catch display fields leaking into decision fields; the hardcoded #516 assertions and the `totalRain` pin cover part of it, and my 400-case old-vs-new fuzz shows no leak today. Also the C2 tests move lat and lon together, so lat-only/lon-only guards survive (unrealistic: sites differ in both).
- **N3 — No unavailable-period copy** when the shared window cannot be established (approved item 1 asked for honest copy "inside the permitted comparison area"). The table is simply absent, identical to #516's behaviour. Honest (no invented dates), so acceptable for MVP.
- N4 — The `App.jsx` one-line `requestedFor` wiring is pinned by no test (dropping it silently reverts C2 to fail-open, `requestedFor == null -> fresh`). Visible only by reading `App.jsx`; low risk.
- N5 — Retired keys `decisionWindCompareHereLabel` / `decisionWindCompareQualifier` remain as dead keys (CC disclosed). Candidate caches up to 6 h old and legacy-vs-display disagreement are disclosed, intended limitations; the qualifier line tells the user the suggestion weighs other factors.
- **Owner finding (not fixed, out of scope): `src/utils/date.js` `formatDay` shows the previous calendar day west of UTC** (also affects the forecast table's own day labels). Needs its own ticket.

## Could not verify

Production build, eslint, Playwright (the 5 reported browser checks), the full repo suite (CC reports 4 network-timeout failures in `winterRoute` real-geometry tests — unrelated files, not re-run), App-level integration of the wiring, and a real provider payload. My sandbox only holds the relevant `src` subset; I made no real weather/API calls.

## Owner checkpoint

First review round of this deliverable; no REVISE issued. Nothing needs the owner before Ripley's final assessment, except deciding whether N1 (a small test) is worth a second CC pass or can be left as a noted gap.

Segðu Ripley: „Jonesy búinn að reviewa CC“
