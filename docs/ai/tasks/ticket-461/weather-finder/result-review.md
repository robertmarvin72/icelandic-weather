# #461 — Weather Finder wind display — Jonesy result review

## Verdict: PASS

## Ripley final assessment — 2026-12-17: PASS for this Finder display slice

Read approved prompt, CC report, Jonesy's PASS and source diff. Independently reran the eight Finder helper/ranking/card/integration/selection/analytics test files plus App.weatherFinderSelection.test.jsx in the repository's normal Vitest environment: **9 files, 164/164 PASS**, default local timezone. Inspected strict wind completeness over firstN rows, by-site-id/effective-window metadata wiring, fail-closed card display, preserved conversion and the responsive calmest layout. Ranking/scoring/decision/previous table/voice source files have no tracked diff. No app correction needed; CURRENT CLOSED for this slice only.

Accepted outcome: complete windows show the existing average of daily wind maxima with an explicit forecast-day period; incomplete/invalid windows withhold the number. Actual zero remains valid. Temperature/driest behavior, list selection/analytics and ranking outputs remain unchanged. The composite rank includes gust/hazard terms and is not an ordering solely by the displayed wind number. Incomplete sites can still rank ahead under existing zero coercion; that limitation was explicitly accepted and is pinned in integration coverage. Other #461 consumers remain deferred; this PASS does not establish whole-ticket closure.

Jonesy N1 last-in-window test gap is optional: source loop is correct and Jonesy's probe confirms the boundary. No new correction/review loop or implementation expansion. Browser screenshots/probes, multi-timezone/mutation checks and lint/build are attributed to CC/Jonesy, not independently rerun by Ripley. No new full-suite run: CC reports8910/8915 with5 Winter Route failures and attributes them to unrelated live-network timeouts; Ripley has not established unchanged-baseline failure equivalence and therefore does NOT certify a green full suite, zero total regressions or a no-live-calls full-suite run. The focused164 tests passed; unrelated failure classification remains report-attributed, not a blocker demonstrated in this display slice.

Next owner manually checks homepage Weather Finder -> Calmest/Rólegast, readable label/period/name on phone, IS/EN and result selection, then controls Git/production acceptance. Generated outputs/test-results are evidence/runtime artifacts, not required app source; no cleanup/deletion performed. No Git write, external mutation, secret read, live weather request or application modification by Ripley.

Reviewed `approved-prompt-v1.md` against `cc-report.md`, the changed source/tests, and my own independent runs on synthetic fixtures (no live calls, no .env, no repo writes other than this file).

## What I verified

- **Scope.** `weatherFinderRanking.js` is byte-identical to what I staged before the task (same mtime and size). Changes are limited to `weatherFinderDisplay.js` (new `getWindWindowCompleteness`; `getTmaxWindowCompleteness` untouched), `WeatherFinder.jsx` (new `calmestCompletenessById`, same `sites`/`options.days`, keyed by site id, passed only in calmest mode), `WeatherFinderCard.jsx` (`getCalmestDisplay`; driest branch split out), `translations.common.js` (`weatherFinderAvgWind` changed in place; only consumer is the card), plus tests and a Playwright spec/config.
- **Behavior.** Complete window shows the unchanged engine `avgWind` with "Average daily max wind" / "Meðaltal daglegra vindhámarka" and the period line for the effective window; invalid or incomplete shows the existing insufficient-data label with the period retained when known. Card fails closed on missing metadata, `complete:true` without a valid `windowLength`, and `avgWind` NaN/Infinity/string/negative. Driest DOM/classes are unchanged (I asserted the exact class string).
- **My runs.** The 8 Finder-related files (helper, ranking, card, card.select, calmestWindCompleteness, completeness, selection, analytics): **160/160 under UTC, America/New_York and Asia/Tokyo.** I did not run `App.weatherFinderSelection.test.jsx` (needs the whole App tree). CC reports it passing.
- **12 own probes through the real `WeatherFinder` + real `rankCalmest`, all passed:**
  - `null` only on the last in-window day → insufficient.
  - Hole at day 4: 3d complete, 5d/7d insufficient, and back to complete when switching back to 3d.
  - Hole at day 7 only: 5d complete, 7d insufficient.
  - Only 2 rows → insufficient.
  - Rendered order equals engine order with an incomplete site in the middle, and metadata stays bound to the right site id.
  - Imperial genuine `0` → "0.0 mph"; string/negative wind → insufficient; no NaN/Infinity text anywhere.
  - Wind OK with all-null `tmax`: calmest shows wind, warmest shows insufficient. Wind all-null with `tmax` OK: calmest insufficient, warmest shows the temperature (no wrong-map wiring).
  - Gust `null` does not withhold wind.
  - IS strings.
  - Driest unchanged.
  - 9 malformed direct-card metadata/metric combinations all fail closed.
- **Mutation testing, 17 mutants:** 15 killed (zero-invalid, negatives-valid, `<=` length, `<=` loop, gust field instead of wind, card zero/guard/`complete`/`windowLength` checks, ×2.237 conversion, both precisions, wrong helper, wrong map, hard-coded 3-day window). 2 survived; see N1 and N2.
- **Browser evidence.** I viewed both screenshots. Desktop: calmest cards with "6.0 m/s — Average daily max wind" and the period line right-aligned, and the incomplete card showing "Insufficient data" with no m/s. Phone 375 IS: name readable, metric and period wrap below. Matches the report.
- **Retained limitation** (zero-coerced incomplete site can still rank ahead) is pinned by a real-engine integration test and reported honestly, and I reproduced the same order in my probe.

## Notes (non-blocking)

- **N1 — boundary gap in tests (survivor M5).** Mutating the helper loop to `i < windowLength - 1` (last in-window day unchecked) passes every test. No test puts the only invalid value on index N-1. The existing test titled "missing the Nth row invalidates" actually checks `days=4` on 3 rows. Real behavior is correct (my probe covers it). Optional one-line test, e.g. `[10,10,null]` with `days=3` → incomplete.
- **N2 — M17 is an equivalent mutant.** Using the `days` state instead of `options.days` is indistinguishable, because Free has no controls and Pro `effectiveDays === days`. Not a weakness.
- **N3 — repo hygiene for the owner.** New untracked `playwright.ticket461finder.config.js`, `tests/e2e/weather-finder-ticket-461.spec.js` and `outputs/ticket-461-finder-browser-evidence/` (with a `test-results` subfolder). Same pattern as the earlier slices. Decide what to commit; `outputs/` probably should not be.
- **N4 — attributed, not re-run by me.** Full suite 8910/8915 (the 5 failures are the winterRoute live-geometry tests, plausible in a sandbox), lint, build, the Playwright run itself, and `App.weatherFinderSelection`.
- **N5 — product note, unchanged by design.** Shown wind numbers are not monotone down the list (order is wind 0.7 + gust 0.2 + hazard 0.1), and a site with missing data can still sit at the top. Both are owner-accepted.

## Decision

No MVP blocker, no condition. Ready for Ripley's final assessment. #461 as a whole stays open (other consumers deferred).

Segðu Ripley: „Jonesy búinn að reviewa CC“
