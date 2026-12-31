# #475 Weather Finder — approved corrective prompt v2

Ripley result assessment REVISE, adopting Jonesy's R1–R3. Bounded correction within the owner's existing authorization and v1 acceptance, no new feature or scope expansion. Keep working name-wrap/Driest/mobile-tab fixes and desktop alignment. This corrective section takes precedence over preserved v1 below. No new prompt-review gate; execute only when CURRENT READY_FOR_CC references this file.

## Required corrections R1–R3

## R1 (condition) — "Hide ranking" sticks out of the card at enlarged text

`evidence/text-only-200pct-simulation.png` (root font doubled, 375px): the title wraps into four short lines and "Hide ranking" is drawn from about x255 to x395 while the card's right border is at about x343, i.e. roughly 50px outside the card. The header row (`WeatherFinder.jsx` L225, `flex items-center justify-between gap-3`, Hide button `shrink-0`) has no room for the doubled title plus Hide. This is the same pattern that was fixed in the Best-sites card. The report says the card "still fits" and that title/Hide "never overlap"; neither is the question, W1(a) asked for containment inside the card's border box.

Required: make the title/Hide row wrap (e.g. `flex-wrap`, with the Hide control dropping to its own line when needed), inert at baseline and desktop, no change to the button's behaviour, label or accessible name. Smallest change only.

## R2 (condition) — Measure what W1(a) listed, at the enlargement sizes, RED first

The enlargement tests (640@dsf2 and the text-only simulation) assert only the three mode buttons and the name truncation. W1(a) required, for each required control and text, containment inside the card's border box and the viewport (and no sibling overlap) in every size. Add to the 640@dsf2 and text-only-simulation runs: the title and Hide control, the first row's metric and period line, the unranked reason line, and — with the Pro fixture — every radius and day option (their inner rows are `flex gap-1.5` without wrap, and the simulation test currently runs the Free fixture, so they are not rendered there; at doubled font four radius buttons plus "Unlimited" will very likely not fit in the card's inner width). If a Pro row overflows, wrap it (`flex-wrap`) within the approved surface; do not shrink text. Per W2 order, run the new assertions first on a scratch backup of the pre-R1 state (as done in the Best-sites correction, no Git stash/checkout), keep the failing output in `evidence/`, then fix and keep the GREEN output.

## R3 (condition) — Two statements in the report

1. **"Card/page still fit" at the text-only simulation is not supported by the page-overflow assertion.** The simulation PNG is 601px wide in a 375 CSS-px mobile-emulated context, so the layout viewport expanded because some section of the page overflows at doubled font; `scrollWidth <= innerWidth` then compares against the expanded width and cannot fail. Report the card-bound measurements (R2) as the proof, state that the page-level overflow at the simulation is real and attributed outside this lot (measure with the Finder hidden in the browser only, as the approved prompt describes), and do not present the `innerWidth` comparison as evidence there.
2. **"Mode-tab wrap … unchanged at baseline/375 normal-text screenshots"** is contradicted by `en-375-fit.png`: the Pro fixture shows "Driest" dropped to a second line at 375 EN. No before screenshot supports "unchanged". Restate it as "wraps only when the three buttons do not fit; at 375 EN the third button now sits on a second line", and say what was measured before the fix, or that it was not.


## Evidence and scope clarification

Write the missing assertions and run them against the CURRENT pre-correction production source first, before R1 edits, recording genuine RED measurements. If work has already begun, preserve exact scratch before/after sources and report that sequence truthfully, never claim RED preceded edits when it did not. No Git stash/checkout/revert or overwritten unrelated changes. Test both IS/EN and Pro at enlarged sizes; quantify every required title/control/text within the Finder CARD border and intended fixed viewport, not expanded mobile innerWidth alone. Check text ranges/self-overflow, not only element rectangles. No scroll fallback for this non-tabular card. Header and Pro option row wrapping is explicitly allowed only to resolve demonstrated overflow; preserve labels/semantics/callbacks and data/access.

Measure page overflow with Finder hidden only in the scratch browser to distinguish outside-lot overflow. A remaining outside-lot page overflow must be documented, not disguised with global CSS or mobile-layout viewport expansion. Maintain baseline/desktop comparison, show mode wrap change at 375 EN honestly. All v1 protected calculation/ranking/eligibility/access/event rules remain mandatory. No updates to unrelated stale #461 assertions in this correction; record them as separate known test debt, no blanket claim that regressions are all green.

Append a correction section to cc-report.md, preserving prior evidence with superseded claims explicitly withdrawn. Save new RED/GREEN containment output and full Finder-card screenshot (avoid sticky-header crop). Run the focused component/ranking/display/App selection checks plus bounded browser spec, lint/build. CC_IN_PROGRESS→CC_COMPLETE then Jonesy second result review and Ripley. Do not change CURRENT to CLOSED yourself. Owner real browser zoom/device acceptance still unverified; #475 remains open for other surfaces. No Git/live/config/issue mutations, new dependencies or third review loop without owner checkpoint.

---
## Original approved v1, retained as baseline

# #475 — Weather Finder width and enlarged text, bounded second lot

## Approved implementation prompt v1

Approved by Jonesy review v1 with binding conditions W1–W3 incorporated below. Owner authorizes a distinct Weather Finder lot within #475: reproduce and fix confirmed width/text-enlargement defects in IS/EN and phone, preserving calculations, ranking, recommendations and access. This is the executable contract when referenced by CURRENT at READY_FOR_CC.

### Read-first context

Read workflow/applicable repo instructions, actual #475 scope and current WeatherFinder.jsx, WeatherFinderCard.jsx (including NameControl and UnrankedRow), the immediate App.jsx wrapper, real merged IS/EN translations, relevant WeatherFinder tests and existing browser specs. Read first-lot ticket-475 result-review/cc-report corrections for geometry pitfalls; preserve accepted Best-sites/min-w-0 fixes. Owner reports first lot committed/pushed/production accepted on phone and IS/EN; this does not establish real 200% zoom evidence unless owner specifically confirms it. #505 is separate, do not change it or assume an old recheck date is still future.

Current observations, verify not presume defects: WeatherFinder expanded title/Hide control is a nonwrapping flex row; three mode buttons use flex gap-2 without wrapping; Pro radius/day controls wrap outer groups but inner button rows do not. NameControl truncates names. Calmest/Warmest and unranked rows already use flex-col below sm with separate metric/reason/period; Driest retains one flex row with shrink-0 metric. Historical comments preserving Driest structure described older lots: this new owner authorization permits presentation-only responsive changes IF a defect is demonstrated, never a metric/eligibility change. Immediate App wrapper is div.mt-4 below the ranking/forecast grid. Do not revisit unrelated grid/card fixes.

### Reproduce before touching production source

Use deterministic synthetic data through real homepage in Chromium. Record IS and EN baseline 375px, normal desktop, and enlarged-text geometry. Include long realistic Icelandic site names, long translated mode/control/reason text, nonempty distances when currently displayed, real zero and regular metrics, ranked+unranked rows, Free locked/upsell and effective Pro controls. Fixtures only need enough cases to exercise those states, not a Cartesian matrix. Existing no-results/collapsed states need cheap smoke checks. No live account/location/provider/analytics data.

Write meaningful browser regression assertions first, run RED against CURRENT unmodified production files, save failures/measurements. A clean baseline is allowed: document already-met behavior and avoid manufacturing a fix. If no scoped defect is reproduced, report that result rather than redesign. Assert card and descendant content versus viewport and true clipping ancestors, not only own scrollWidth or toBeVisible. Include text ranges/names/metric content, not just an unclipped parent box hiding text.

### Smallest permitted implementation

Production surface: WeatherFinder.jsx, WeatherFinderCard.jsx and, only if measured necessary, WeatherFinder's immediate div.mt-4 wrapper in App.jsx. Local responsive classes/markup only: allow wrap/stack, min-width constraints, long-word breaking and modest responsive padding, preserving normal desktop layout when it fits. No global CSS/typography/breakpoint changes, unrelated Top5/ForecastTable/map/route/comparison edits, new dependency or architecture.

Every mode button, Pro radius/day option, header show/hide control, result name/action, metric/unit/period, unranked reason, expansion/show-more and Free upgrade action must remain readable and operable. At 375px IS/EN, no horizontal page/card panning or clipped required content; do not hide buttons/metrics, shorten translations, reduce text sizes or suppress overflow to disguise defects. Prefer natural wrap/stack rather than horizontal scrolling for this non-tabular card. Essential full site identity must be accessible with touch/keyboard rather than a title-only substitute for truncated names. Avoid creating extra dialogs/tooltips; wrap names if necessary to resolve confirmed loss. Keep existing native selection buttons, accessible names/focus and intended order; no new tab stops on text.

Preserve all real behavior: three mode identity/default, effectiveDays/radius limits, partitionCalmest/Warmest/Driest eligibility, completeness/missing-data display, ranked/unranked grouping and absence of rank/numbers for ineligible rows, genuine 0 values, rain-day singular/plural, raw-wind vs scoring distinctions, unit conversion, sorting/ties/limits, Free/paid/manual Pro guards. No changes to weatherFinderRanking.js, weatherFinderDisplay.js, scoring/cache/provider/forecast data or recommendations. No refactoring calculations to support layout. Existing weather_finder_mode_changed/expanded/selection/upgrades and callbacks fire same counts/payloads; no added analytics/storage/network requests. If indispensable behavior changes are found, STOP with concrete smallest owner decision.

### Honest enlargement evidence

Reuse the agreed first-lot evidence approach without enlarging tooling scope:
- 375 CSS-px IS/EN baseline; 320 spot check if cheap, explicitly narrow-width not zoom; ordinary desktop to catch regressions.
- 640 CSS-px at dsf2 as layout-equivalent emulation of 1280-window 200% browser zoom, explicitly NOT real browser zoom and NOT evidence text doubled.
- 375px root font doubled as text-only SIMULATION; assert computed before/after representative font sizes, list fixed-px exceptions (e.g. current 11px period text does not double). Do not claim complete 200% text resizing from that harness.
- Real browser zoom / actual phone text settings remain owner acceptance unless genuinely performed and accurately recorded. No deviceScaleFactor/CSS transform/zoom-only shortcut claimed as real browser/text zoom. No new browser automation framework required.

In each case measure card containment vs viewport/parent, important descendants vs clipping ancestors, and overlap among mode buttons, Pro control options, title/hide, name/arrow/metric blocks, reason/period. Required text may wrap and page may scroll vertically, but no inaccessible content. Attribute unrelated page overflow by measuring with Finder temporarily hidden in scratch browser only; do not silently fail/pass Finder because another section overflows. No production source hiding for this measurement. Capture full expanded relevant content, not a viewport crop omitting the defect.

### Focused verification

Use real merged translations for IS/EN; no raw-key substitution as evidence. One bounded browser suite may reuse existing #461/#518 fixtures. Cover all three modes at phone width with actual metrics and at least one unranked reason; one Free case and one Pro case demonstrate appropriate controls/limits. Include one real zero. Stub API/tiles/fonts/analytics/Sentry/other egress BEFORE navigation; reject unexpected external requests, no live events.

Real Tab navigation from known preceding control to a mode button, a result name/action and relevant Pro control; Enter/Space perform intended action once, focus remains visible/not clipped; touch can change mode/select result/show-hide. Programmatically focusing targets alone is not traversal proof. Changing layout must not reorder result data or accidentally fire callbacks on other controls. Keep existing unit/completeness/selection/analytics assertions intact.

Run focused WeatherFinder/WeatherFinderCard component suites, relevant ranking/display regressions and App.weatherFinderSelection.test.jsx, targeted lint/build. Add only tests meaningful to confirmed defects; real geometry RED/GREEN is the regression proof, jsdom cannot prove browser fit. No full weather-route coverage, broad scanner/screen-reader audit or exhaustive device matrix; #470 waiver stays. Broader tests only for new demonstrated concerns, no repeated unrelated flaky suites as a release gate.

### Report and limits

Write weather-finder/cc-report.md and small synthetic evidence. List already-met vs fixed items, exact BEFORE/AFTER measurements, changed production files and reason, unchanged numerical/eligibility/event/tier evidence, resize method/exceptions and unverified real zoom. Preserve historical logs, correct any superseded inference explicitly; don't infer pre-fix causes from after-only observations. If failures are intermittent report observations/attribution honestly, nondeterminism alone proves no causal exclusion. Record remaining #475 surfaces separately; this lot does not close the whole issue or certify WCAG.

Record measured duration if actually tracked, otherwise label retrospective agent-effort estimate and human time unknown, no fabricated grant/payroll records. No Git stage/commit/push/deploy/stash/reset/checkout/restore, config/credential/live SQL/production changes, external writes, issue closure or subagents. Read-only Git/scratch permitted; don't overwrite unrelated work. Stop at usable requested MVP plus focused checks. Follow review-loop checkpoint before a third round on this deliverable; optional polish isn't a blocker.

CC READY_FOR_CC→CC_IN_PROGRESS→weather-finder/cc-report.md→CC_COMPLETE. Jonesy weather-finder/result-review.md; Ripley final. Owner controls Git, real device/zoom/production acceptance and eventual #475 closure.


## Incorporated binding conditions W1–W3

These concrete requirements take precedence over less specific wording above. In particular use the card border as a boundary even without a clipping ancestor, test self-truncation, preserve shared NameControl semantics, and measure desktop alignment before and after.


**W1 — Measure the right thing for this card.** Unlike the Best-sites table, the Finder card has no `overflow-hidden` ancestor, so an "against the nearest clipping ancestor" check degenerates to the viewport and will pass while content sticks out of the card. Required: (a) each required control and text (every mode button, every radius/day option, title and Hide, each result name with arrow, metric, unit, period and unranked reason, the upgrade button) must lie inside the CARD's own border box (and inside the viewport) horizontally, using text-range rects for text (not only the element box); and no two siblings on one line may overlap. (b) The truncating elements clip THEMSELVES, which an ancestor-based check cannot see: for `.truncate` names assert that the full text is shown (`scrollWidth <= clientWidth`, no ellipsis) after the fix, and capture the current state RED with the long Icelandic name fixture on a ranked row in each mode (including Driest, the single-row layout). (c) Run these RED against the unmodified files first and keep the output; if one of them is already clean at some width, record it as already met and do not "fix" it.

**W2 — Names: wrap, do not lose identity.** If ellipsized names are confirmed as a defect, the minimal fix is letting the name wrap/break inside the existing `NameControl` button (and, for Driest, giving the metric its own line below `sm`, as Calmest/Warmest already do). Keep `NameControl`'s `aria-label`, `title`, `onClick`, arrow and focus ring unchanged, add no `tabIndex`, no tooltip or dialog. Because `NameControl` is shared, verify ranked and unranked rows in all three modes, plus the no-`onSelect` fallback `div` if reachable.

**W3 — Do not regress desktop.** Add a geometry assertion at a normal desktop width (1280): on the ranked rows of each mode, name and metric stay on one line, the metric is right-aligned to the row end, and the row order and content are unchanged; likewise the mode buttons and Pro controls keep their single-row desktop layout. Compare against measurements taken from the unmodified files before editing. Mention the result in the report even if nothing changed.


## Execution clarification and handoff

A baseline width already passing is an already-met requirement, not grounds to invent a change. Because the owner also authorized enlarged-text defects, test the stated emulation/simulation as well: only a confirmed failure there permits an enlargement-only layout correction when baseline is clean. If all required cases are clean, stop with a no-change report. Do not reinterpret clean 375px alone as evidence that enlarged text passed. No wider production surface than WeatherFinder.jsx, WeatherFinderCard.jsx and its immediate App mt-4 wrapper; STOP before expansion.

Keep full site names readable in the scoped fixtures and desktop name/metric alignment functional; no no-wrap mandate on arbitrarily unbounded names that would reintroduce clipping. Test the specified realistic long-name fixtures and report any limits truthfully. Preserve all metric/eligibility/access/event rules. No new prompt-review round required in this approved scope.

CC verifies CURRENT READY_FOR_CC, sets CC_IN_PROGRESS, writes RED geometry evidence before source edits, applies only demonstrated fixes, proves GREEN/unchanged desktop behavior and relevant tests, writes weather-finder/cc-report.md and sets CC_COMPLETE. Jonesy weather-finder/result-review.md then Ripley final. Owner controls Git and real device/zoom/production acceptance. #475 remains open beyond this lot.
