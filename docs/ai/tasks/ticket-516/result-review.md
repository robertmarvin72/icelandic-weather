# #516 — comparison wind display — Jonesy result review

## Verdict: REVISE (one small condition, R1)

## Ripley final assessment — 2026-12-18: REVISE, R1 only

Confirmed Jonesy's demonstrated false rendered period: current InstantComparison constructs windPeriodText from weatherFinderPeriodLine for both local fixed-date Brochure and external state. Source comments are not a visible synthetic-data label. This violates the approved prompt; no broader data/decision blocker found in this review.

Independently ran helper/hook/HomeDecisionCard/three InstantComparison/comparisonUtils tests in the actual repo:7files147/147 PASS. These passing tests do not prove the missing demo-copy requirement. CC403tests/lint/build/browser5 and Jonesy TZ/mutation/probe evidence remain attributed. No independent full-suite or production check; CC's4 Winter Route failures are not independently baseline-proven, so no green-full-suite/zero-regression claim.

Issued approved-prompt-v2.md for the exact R1 correction reviewed by Jonesy: local-demo example-period IS/EN plus regression, unchanged homepage/external behavior, no optional expansion. CURRENT READY_FOR_CC with separate r1 report/review paths preserving originals. No extra prompt-review gate for this already specified small result correction. Second result review only; third requires owner checkpoint. No app change, Git write, external mutation, secret read or live weather call by Ripley. #516 remains unfinished until R1 passes; #461 is already closed under its accepted separate scope.

Everything in the decision/data path checks out. One user-visible claim in the Brochure demo is false and contradicts the approved prompt. Round 1 of this deliverable.

## R1 — Brochure demo says "including today" for fixed example dates (condition)

**Approved prompt:** item 7, "These are SYNTHETIC examples… Do not relabel fixed demo dates 'today'", and the Focused-notes line "Mark the fixed dated demo explicitly as an example." My prompt-review N7 said the same.

**Observed (I rendered `Brochure` for `?lang=en` and `?lang=is`, and viewed CC's `brochure-en-desktop.png`):**

- Both site cards read "Average daily max wind, First 3 forecast days, including today", and in IS "Fyrstu 3 spádagar, dagurinn í dag meðtalinn".
- The demo rows are fixed `2026-06-10..12`. Today is in December, so "including today" is false.
- Neither the card nor the page says it is an example. The "example" wording exists only in a code comment (my text search of the rendered output for "example"/"dæmi" found nothing).
- Cause: `InstantComparison` builds `windPeriodText` from `weatherFinderPeriodLine` for every path, including the local/Brochure path.

**Minimal fix (CC's choice of exact wording):** in the local (no `externalState`) path, do not use `weatherFinderPeriodLine`. Use a short example label instead, such as "Example: 3 sample days", optionally with the date range formatted in UTC. Add one IS/EN key and one test asserting the Brochure text contains no "today"/"í dag" and does contain the example wording. Leave the homepage `HomeDecisionCard` wording as it is. Nothing else needs to change.

## What I verified

- **Scope.** Changes are limited to the new `comparisonWindDisplay.js`, `useComparisonState.js` (additive `windDisplay` memo), `HomeDecisionCard.jsx` (new `units` prop and a block inside the existing `showCandidate` gate), the `App.jsx` one-liner, two i18n keys, `InstantComparison.jsx`, `Brochure.jsx` dates and tests. `comparisonUtils.js` is byte-identical to what I staged before the task (same mtime and size).
- **Contract.**
  - The window comes from the current side's first 3 rows, with round-trip Gregorian validation and UTC-safe consecutive-day checks.
  - The candidate is matched by exact date over **all** of its rows, with missing or duplicate dates failing closed.
  - A complete mean needs all 3 values to be finite numbers >= 0.
  - Adapters are explicit: current `windMaxDisplay`, candidate `windMax`.
  - If the window cannot be established, neither side gets a number.
- **My runs:** 147/147 under UTC, America/New_York and Asia/Tokyo across 7 files (helper, hook, HomeDecisionCard, the three InstantComparison files, comparisonUtils). I did not run the 403-test bundle or `App`-level tests.
- **4 own hook probes passed:**
  - Rows arriving after a constant `best` update the display.
  - Planner-selected candidate gets `windDisplay`; a stay verdict gives null.
  - Legacy `windMax` valid with `windMaxDisplay` null gives no current number while `currentMetrics.avgWind` stays 9.
  - A candidate cache starting one day earlier still aligns, and a late-shifted candidate fails closed. Year rollover covered.
- **Mutation, 13 mutants:** 10 killed (duplicates accepted, zero invalid, negatives valid, non-consecutive accepted, partial mean, wrong current field, gust field, Free-locked gate removed, units ignored, wind % restored). 3 survivors: M5 is equivalent (a day overflow always changes the month); M12 as first written was an equivalent mutant (I redid it as M12b, which restores the percent, and it was killed); M11 is N2.
- **Screenshots.** The homepage IS phone card shows both raw means, the period and the qualifier next to an unchanged recommendation. A toast partly covers part of it, which is harmless. The Brochure screenshot shows the R1 text.
- **Unchanged decision evidence.** The hook test compares every pre-existing return field, and I reproduced `currentMetrics.avgWind` staying at the decision basis (9) while the display uses the raw field.

## Notes (non-blocking)

- **N1 — homepage wording.** The homepage line states only "First 3 forecast days, including today", not the actual dates, even though `windDisplay.dates` exists. That is acceptable under the same provider-day-0-is-today convention already accepted for #444 and the Finder. If R1's fix formats dates, the homepage can reuse it, but this is not required.
- **N2 — one test gap (M11 survivor).** No existing test changes `rows` while `best` stays constant. The real code has the right memo dependencies (my probe passes, and the mutant dropping them fails it). Optional one-line test.
- **N3 — hygiene for the owner.** New untracked `playwright.ticket516.config.js`, `tests/e2e/comparison-wind-display-ticket-516.spec.js` and `outputs/ticket-516-browser-evidence/`, same pattern as before.
- **N4 — attributed, not re-run by me.** Full suite 8973/8977 (4 live-network winterRoute failures), the 403-test bundle, lint, build and the Playwright run.

## Decision

REVISE for R1 only. After a small fix plus a test I expect PASS, and I will only recheck the Brochure text and that nothing else moved. This is review round 1 for this deliverable, so the README owner checkpoint does not apply yet.

Segðu Ripley: „Jonesy búinn að reviewa CC“
