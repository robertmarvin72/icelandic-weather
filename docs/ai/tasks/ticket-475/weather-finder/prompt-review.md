# #475 — Weather Finder width and enlarged text, bounded second lot

## Ripley prompt v1 — PROMPT_REVIEW

Discussion only, no implementation. Owner authorizes a distinct Weather Finder lot within #475: reproduce and fix confirmed width/text-enlargement defects in IS/EN and phone, preserving calculations, ranking, recommendations and access. Jonesy reviews APPROVED/REVISE; CC executes only a subsequently issued approved prompt referenced by CURRENT at READY_FOR_CC.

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

## Jonesy review

Pending. Append APPROVED / REVISE with concrete blockers separate from optional notes. Review only; no implementation.

## Jonesy review v1

**Verdict: APPROVED, with binding conditions W1–W3.** Scope (WeatherFinder.jsx, WeatherFinderCard.jsx, App.jsx `div.mt-4` only if measured necessary), the protected behaviour list, the RED-first order, the clean-baseline-is-allowed clause and the honest enlargement labeling are right and carry over the lessons of the Best-sites lot. W1–W3 only fix points where the prompt, as written, would let CC measure the wrong thing or regress an earlier fix. Everything else is optional.

### Source checked (Ripley's observations all hold)

- `WeatherFinder.jsx` L225: title and Hide button in `flex items-center justify-between gap-3`, Hide is `shrink-0` (the title can wrap, so this row alone is less likely to overflow). L248: the three mode buttons are `flex gap-2` with `px-3 text-sm` and an emoji each, no wrap. L268–291: the Pro radius/day groups wrap at the outer level (`flex-wrap`), but each inner row (`flex gap-1.5`, four radius options, three day options) does not. The card has `p-5`.
- `WeatherFinderCard.jsx`: `NameControl` (L93–110) renders the name in `truncate` inside a `min-w-0 flex-1` button (arrow `shrink-0`), used by ranked and unranked rows. Calmest/Warmest ranked rows and unranked rows are `flex-col` below `sm`; the Driest ranked row (L176–182) is one `flex items-center gap-3` row with a `shrink-0` metric, so a long name is squeezed and ellipsized. The file's comments record that the `sm+` name/metric alignment was fixed earlier (R3); do not regress it.
- `App.jsx` L622: `<div className="mt-4"><WeatherFinder …/></div>` sits outside the ranking/forecast grid, so it is a plain block parent; the grid `min-w-0` issue from the first lot does not apply here. Overflow will therefore show as protrusion past the card border and/or page-level horizontal scroll, not as a clipped box.
- The Finder is collapsed by default (`finderOpen` false), results need forecasts loaded, and Pro-only controls (radius/days) render only when `isPro`; existing specs `weather-finder-ticket-461`, `…-warmest-driest-ticket-518` and `calmest-eligibility-ticket-518` already provide the stubs.

### Binding conditions

**W1 — Measure the right thing for this card.** Unlike the Best-sites table, the Finder card has no `overflow-hidden` ancestor, so an "against the nearest clipping ancestor" check degenerates to the viewport and will pass while content sticks out of the card. Required: (a) each required control and text (every mode button, every radius/day option, title and Hide, each result name with arrow, metric, unit, period and unranked reason, the upgrade button) must lie inside the CARD's own border box (and inside the viewport) horizontally, using text-range rects for text (not only the element box); and no two siblings on one line may overlap. (b) The truncating elements clip THEMSELVES, which an ancestor-based check cannot see: for `.truncate` names assert that the full text is shown (`scrollWidth <= clientWidth`, no ellipsis) after the fix, and capture the current state RED with the long Icelandic name fixture on a ranked row in each mode (including Driest, the single-row layout). (c) Run these RED against the unmodified files first and keep the output; if one of them is already clean at some width, record it as already met and do not "fix" it.

**W2 — Names: wrap, do not lose identity.** If ellipsized names are confirmed as a defect, the minimal fix is letting the name wrap/break inside the existing `NameControl` button (and, for Driest, giving the metric its own line below `sm`, as Calmest/Warmest already do). Keep `NameControl`'s `aria-label`, `title`, `onClick`, arrow and focus ring unchanged, add no `tabIndex`, no tooltip or dialog. Because `NameControl` is shared, verify ranked and unranked rows in all three modes, plus the no-`onSelect` fallback `div` if reachable.

**W3 — Do not regress desktop.** Add a geometry assertion at a normal desktop width (1280): on the ranked rows of each mode, name and metric stay on one line, the metric is right-aligned to the row end, and the row order and content are unchanged; likewise the mode buttons and Pro controls keep their single-row desktop layout. Compare against measurements taken from the unmodified files before editing. Mention the result in the report even if nothing changed.

### Optional notes (not conditions)

- Fixtures: avoid season-dependent literals. In the first lot a score depended on the Oct–Apr winter rule; for Finder metrics prefer asserting shape or computing the expected value from the fixture, and keep the genuine-zero fixture.
- At the text-only 200% simulation the `rem`-based paddings and the page's side padding also double, so the Finder's inner width is much smaller than at baseline; wrapping of the three mode buttons is then expected. No scroll fallback should be needed for this non-tabular card.
- The 320px check is a narrow-viewport spot check only, not zoom (as Ripley wrote).
- Keep the duration line as a retrospective estimate unless actually tracked.

If W1(c) shows the baseline already clean at 375 IS/EN and desktop, report that and stop; do not manufacture a change. If a fix would need more than WeatherFinder.jsx, WeatherFinderCard.jsx and the `mt-4` wrapper, stop and ask the owner.
