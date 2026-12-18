# #516 — R1 recheck — Jonesy result review (second round, R1 only)

## Verdict: PASS

## Ripley final assessment — 2026-12-18: PASS for #516 implementation

R1 resolved. Independently inspected the local/external period branch and new IS/EN key, and reran the helper/hook/HomeDecisionCard/three InstantComparison/comparisonUtils bundle in the actual repository: **7 files, 149/149 PASS**, default local timezone. Brochure now visibly labels the period Example/Dæmi; its fixed dates no longer claim today. Homepage/external wording stays unchanged. Prior reviewed v1 raw-date alignment, separate display inputs and unchanged decision boundary stand; no further correction round needed.

CC lint/build/browser5 and Jonesy's own renders/TZ/mutation checks remain attributed, not independently rerun. No new full-suite/production check: earlier4 Winter Route failures remain report-attributed, not baseline-proven or a green-CI claim. Scores, ranking, recommendation/candidate logic, thresholds and gating source files retain the reviewed unchanged boundary. The tiny raw comparison is descriptive, not a new verdict; it can still disagree with the weighted recommendation. #442 wider presentation, #517 Route Planner and #518 missing-data policy remain separate. #461 stays closed under its accepted scope.

CURRENT CLOSED/PASS means reviewed implementation complete, not GitHub closure or production acceptance. Next owner manually checks homepage candidate wind comparison (IS/EN, units/phone) and Brochure's visible example wording, then controls Git/push and production verification. No application change, Git write, secret read, external mutation or live weather call by Ripley.

R1 is fixed. I rechecked R1 only, plus a regression pass over what the fix could touch.

## What I verified

- **Exact diff.** The only production change is in `InstantComparison.jsx`: `windPeriodText` now uses `weatherFinderPeriodLine` when `externalState` is present and the new `icWindExamplePeriod` otherwise. `translations.common.js` gains that key in IS and EN ("Example: {n} sample days" / "Dæmi: {n} dagar"). `Brochure.jsx`, `HomeDecisionCard.jsx`, `useComparisonState.js` and `comparisonWindDisplay.js` are byte-identical to what I reviewed in round 1.
- **Rendered Brochure text (my own render, both languages).**
  - EN: "8.0 m/s Average daily max wind, Example: 3 sample days" and "3.0 m/s … Example: 3 sample days".
  - IS: "8.0 m/s Meðaltal daglegra vindhámarka, Dæmi: 3 dagar" and "3.0 m/s … Dæmi: 3 dagar".
  - No "including today", "dagurinn í dag" or "forecast days"/"spádagar" anywhere on the page. Means 8.0/3.0 are unchanged and the wind-percentage text is absent.
- **Runs.** 8 files, **151/151 under UTC, America/New_York and Asia/Tokyo.** That covers the helper, hook, HomeDecisionCard, the three InstantComparison test files, comparisonUtils and my own Brochure render test.
- **Mutation.** I made the period text always use the example key, and separately always use the "including today" key. Each failed 2 tests, so both directions are pinned. The external-state assertion in the updated test confirms the homepage path did not inherit the example label.
- **Browser evidence.** CC's Playwright run is report-attributed; I did not run it.

## Notes (non-blocking)

- **N1 — attributed, not re-run by me.** Lint, build, the Playwright reruns, and the round-1 full suite (8973/8977, 4 live-network failures). CC did not rerun the full suite this round, per v2.
- **N2 — carried over from round 1 and unchanged.** No test changes `rows` while `best` stays constant (the code is correct, my probe passed); untracked Playwright config/spec and `outputs/` for the owner to decide on; homepage period line states a count, not dates.

## Decision

No conditions remain. Ready for Ripley's final assessment. Also, `CURRENT.md` points the result review at `result-review-r1.md`, and this file is that one. The round-1 `result-review.md` is preserved.

Segðu Ripley: „Jonesy búinn að reviewa CC“
