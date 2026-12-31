# #475 — A/B site comparison width and enlarged text

## Ripley prompt v1 — PROMPT_REVIEW

Discussion only. Owner authorizes a bounded A/B site-comparison lot: reproduce/fix confirmed width/text-resize failures on IS/EN and phone, with calculations/recommendations/access unchanged. Jonesy reviews APPROVED/REVISE; CC executes only a subsequently approved file referenced at READY_FOR_CC. Preserve completed Best-sites and Weather Finder lots; owner reports both committed/pushed/production accepted phone/ISEN. #475 is broader and remains open after this lot. #505 and stale #461 browser-test debt are separate.

### Identify the correct surface first

This lot is CampsiteComparisonSection.jsx: two CampsitePicker A/B controls, daily comparison summaries/factor values, and expandable hourly details; also its local LockedComparisonCard if rendered. NOT HomeDecisionCard's compact recommendation comparison, InstantComparison, RoutePlannerCard or Research Fjallabak. Read current source, immediate App.jsx call site and actual IS/EN strings before implementation. Read actual compareCampsiteForecasts utility, comparisonWindDisplay/utils as used, useComparisonPreview, feature gates and relevant tests to understand protected behavior, not to edit them. Read prior #475 result corrections: fitting outer card alone did not prove contained text/controls, and expanded mobile innerWidth can make viewport assertions vacuous.

Observed source candidates, verify not assume defects: section root p-5; selector grid grid-cols-1 sm:grid-cols-2 with two default min-width children; result wrapper overflow-hidden; A/B legend uses flex spans containing full names; DailyComparisonRow has a fixed 4.5rem date column, min-w-0 result block and an expand control; factor rows already flex-wrap, labels shrink-0; HourlyBreakdown uses fixed time column and a min-w-0 description including winning site name. CampsitePicker is shared by multiple pages; inspect trigger, dropdown search/result names and close action as user-facing dependencies. Confirm actual names/markup of local components; no assumptions from unrelated comparison specs.

### Reproduce first, meaningful geometry RED then GREEN

Use real homepage/component chain with deterministic synthetic forecasts and long realistic Icelandic names. Read actual A/B-selection/auto-selection behavior and preserve it. Test both sites selected, two distinct sites, daily expanded hourly details, same-site/empty/loading/error smoke, and one Free-preview/locked presentation alongside effective Pro. Keep fixture small: include A-better, B-better, similar and a missing-value case if supported, raw wind/gust vs weighted distinction preserved, a genuine zero/rain value and actual units. No scoring-threshold tricks or seasonal hardcoded literals.

Before source edits, write a bounded Chromium geometry regression, run against current source and save RED failure text/measurements/screenshots. If clean at a given size/state, record already met and do not manufacture changes. If all required checks pass, report no change. Check card vs intended parent/design viewport and every required descendant vs BOTH the card border and actual clipping ancestors. Use text-range/self-truncation checks, not only parent rectangles/toBeVisible. At minimum: both selected-site names/triggers, A/B labels, daily date and summary, all factor labels/values/units/winner names, expand/collapse control, hourly time/description, locked-state message/upgrade action. Open-picker popup/search/results must fit and be reachable without cutoff. Capture expanded relevant content fully, not sticky-header/viewport-cropped screenshots.

Check sibling overlap (date/result/expand, names and badges, A/B legend entries, picker search/action), long words and genuine zero. Compare document overflow to fixed configured viewport width, not mobile innerWidth alone; measure with comparison temporarily hidden in scratch browser only to attribute remaining whole-page overflow to other surfaces. Do not hide production UI or alter global overflow to pass. No change based only on class-name speculation.

### Minimal permitted production edits

CampsiteComparisonSection.jsx only, including its local daily/hourly/locked components. If empirically necessary, the immediate App.jsx hosting wrapper may gain a minimal sizing constraint without moving other sections or altering props; identify exact surface before edit. Wrap/stack/min-width/word-break/responsive spacing only. Preserve desktop readability and relative name/value association. No global CSS, sitewide typography/breakpoints, clipping/overflow suppression, hidden factors, shortened translations or reduced text size as a fit workaround. This non-tabular comparison should reflow without horizontal page/card panning; existing vertical hourly/picker scrolling is allowed and must remain keyboard/touch reachable. Required full site identity cannot depend on hover/title-only.

Shared CampsitePicker source is READ/TEST ONLY in this initial scope. If a confirmed defect lives inside it and cannot be correctly fixed through the local allowed layout, STOP and propose the exact smallest shared change plus affected callers; do not apply global selector overrides to hide the issue or silently refactor the shared picker. Likewise STOP before editing HomeDecisionCard/InstantComparison/RoutePlanner/forecast/map/calculation/access modules. A local parent fix must not make the picker dropdown clipped or unreachable; check actual clipping/stacking, not just trigger.

Preserve calculations/values, compare winner/reasons/thresholds/date/hour windows, factor display source/units/null-to-dash behavior, missing data vs genuine zero, IS/EN wording meaning and daily/hourly associations. Never substitute weighted scoring wind for raw wind/gust display, normalize scores, invent missing values or change a recommendation. Keep A/B selection identities/defaults/same-site validation, expansion fetch/state and analytics counts/payloads unchanged. Preserve Free preview consumption/lock behavior (including currently live results remaining visible as designed), paid/manual Pro gating, upgrade and picker keyboard/focus-return semantics. No added events, storage, requests or providers. No behavior refactor disguised as responsive markup.

### Resize evidence honestly labeled

- Baseline 375 CSS-px phone IS and EN, plus normal desktop 1280. Optional 320 spot check, called narrow width not zoom.
- 640 CSS-px @dsf2 as layout-equivalent emulation of 1280-window 200% browser zoom, NOT real zoom or proof text doubled.
- 375px root-font doubled as text-only SIMULATION. Assert representative computed sizes before/after and list all relevant fixed-px exceptions. This is not proof every rendered text doubles or of real device text size.
- Real browser zoom/phone settings remain owner acceptance unless genuinely performed/recorded. No new browser framework or scanner required.

At enlarged sizes measure the same full data/control list, not just title/names. Use Pro to ensure full results/controls exist and Free/locked smoke to cover its presentation. Non-tabular content wraps; page vertical scroll is fine. No passing claim from card fit while factor values/hourly text/expand controls are clipped. Desktop compare actual before/after geometry (two selector columns at sm+, sensible date/value/action associations); wrap long names if necessary but don't degrade every normal desktop row into phone layout. Explain intentional visible changes.

### Focused tests

Use real merged IS/EN translations and actual data props. Route-stub API, tiles, fonts, analytics/Sentry and other external traffic BEFORE navigation. No real user data/credentials/live forecasts; reject unexpected egress. Real Tab navigation from known prior control to both picker triggers and day expand control, Enter/Space action once, visible in-bounds focus; touch A/B selection and daily expand/collapse. Preserve picker focus return/close behavior; do not claim traversal from programmatically focusing the target alone. Assert numeric fixture/winner/reason/order and preview/Pro behavior unchanged before/after layout.

Run relevant CampsiteComparisonSection tests including tempLabel, comparison utility/raw-wind display tests and actual compareCampsiteForecasts/preview tests discovered from source; CampsitePicker regression suites because it is a dependency (no shared source edits authorized), targeted lint/build. Add meaningful geometry regression for demonstrated failure, don't mirror responsive classes alone. Existing comparison-wind-display-ticket-516.spec.js targets different compact/InstantComparison surfaces: do not present it as direct proof this A/B section works. Reuse its fixture conventions only if useful. No full weather-route coverage/device matrix/scanner/screen reader; #470 waiver stays.

### Delivery and stop

Write site-comparison/cc-report.md and small synthetic evidence, with already met vs fixed, exact before/after geometry, state/data/access/event invariants, changed files/why, test commands and failures, resize methods/exceptions/unverified real acceptance, and remaining #475 surfaces. Preserve history and correct unsupported prior inferences explicitly. Nondeterminism alone does not establish no regression. No whole-site/WCAG certification or closing #475 merely from this lot. Record measured time if available, otherwise retrospective agent-effort estimate with human time unknown; no fabricated timesheet/payroll.

No dependencies, production/config/SQL/secret changes, Git stage/commit/push/deploy/stash/reset/checkout/restore, external writes/issue closure/subagents. Preserve unrelated working changes; read-only Git/scratch allowed. STOP for concrete scope expansion; optional polish is not a blocker. Stop when requested bounded behavior passes focused checks; workflow checkpoint before third review round applies.

CC READY_FOR_CC→CC_IN_PROGRESS→site-comparison/cc-report.md→CC_COMPLETE; Jonesy site-comparison/result-review.md; Ripley final. Owner controls Git, real device/zoom/production acceptance and issue closure.

## Jonesy review

Pending. Append APPROVED/REVISE, concrete blockers separate from optional notes; no implementation.

## Jonesy review v1

**Verdict: APPROVED, with binding conditions W1–W3.** The target surface is identified correctly, the protected behaviour list is complete, the RED-first order, "clean means already met", fixed-width-not-`innerWidth` and honest enlargement labeling all carry over from the earlier #475 lots. W1 corrects a factual premise about the picker that otherwise forces a pointless STOP; W2 and W3 say how to classify and measure the picker, where the likely defects actually are. Everything else is optional.

### Source checked

- `CampsiteComparisonSection.jsx` matches Ripley's observations: root `relative z-30 … p-5` with no overflow clip; selectors `grid grid-cols-1 gap-3 sm:grid-cols-2` (L502, plain `<div>` cells); results wrapper `overflow-hidden rounded-xl` (L552, so here there IS a real clipping ancestor, unlike the Finder); A/B legend as `flex flex-wrap` spans with full names; `DailyComparisonRow` date column `w-[4.5rem] shrink-0` and `min-w-0 flex-1` result block, expand button `shrink-0`; factor rows `flex flex-wrap` with `shrink-0` labels; hourly `w-10 shrink-0 font-mono` time column and `min-w-0 flex-1` description; expanded hourly area indented with a fixed `pl-[5.25rem]` (L312). The only fixed-px classes I found are in the picker (below); the section's own sizes are `rem`, so they scale with a root-font simulation.
- `App.jsx` L544: the section is a plain block child of the same container as the Finder (outside the ranking/forecast grid), so no grid-item sizing issue and no App edit is likely.
- **`CampsitePicker.jsx` is not shared by multiple pages.** `grep` over `src/` finds it only in `CampsiteComparisonSection.jsx` (plus the translations file and itself); the homepage's top campsite selector is a different component. Its layout has three fixed-size traits: the trigger label is `truncate max-w-[220px]` in a `whitespace-nowrap` button with `px-4` (L94–101); the popup is `absolute z-[9999] mt-2 w-[360px] max-w-[90vw]`, anchored at the picker's left edge, with `max-h-72 overflow-auto` results (L124–140).

### Binding conditions

**W1 — Correct the picker premise; decide the scope explicitly.** Because the picker has one caller, a layout-only fix there affects only this section. The approved prompt must say which of these applies, and I recommend the first: (a) CC may make the smallest layout-only edit to `CampsitePicker.jsx` (trigger sizing/wrapping, popup width/anchoring classes) if, and only if, a geometry RED demonstrates a defect that cannot be fixed from the section's own markup without selector hacks; open/close, search, selection, focus return, ARIA, availability badge and Closed-site behaviour must stay identical and the picker's own suites must pass; or (b) keep it read/test-only and STOP with the evidence. Either way, no `[&_…]` descendant overrides from the parent to reach into the picker.

**W2 — Classify the trigger truncation, do not mask it.** The trigger clips the selected name by design (`truncate max-w-[220px]`), and its `title` is the generic "select campsite", so the name is not recoverable by hover. Identity is available in full in the A/B legend once results are shown (the legend wraps) and in the open popup's list. Required: measure the trigger for card containment and overlap, record trigger-name truncation separately as "picker design, full name shown at <where>", and flag the empty/same-site/loading states where the trigger is the only place a name appears. Do not count the intentional truncation as a failure of the lot, and do not widen the `220px` cap just to avoid an ellipsis; at the text-only simulation note that the cap does not double (fixed px) while the padding does.

**W3 — Measure the open popup against the fixed design width, for both pickers.** The popup is 360px wide and left-anchored, so the B popup (second column from `sm`, i.e. already at 640@dsf2) and either popup at the doubled-font simulation can extend past the viewport; `max-w-[90vw]` is not reliable because `vw` follows the expanded layout viewport in the mobile-emulated simulation. The popup may legitimately extend past the card (it is an overlay) but not past the viewport, and its search box, results and close action must be reachable. For both A and B at 375, 640@dsf2 and the simulation: open, measure popup rect against the fixed configured width, check the search input, first/last result and close button, then close and confirm focus returns to the trigger (existing behaviour). Run RED on the unmodified source first and keep the output, as in the earlier lots.

### Optional notes (not conditions)

- Likely defect candidates to measure first, not to assume: long single words in the result block / legend (no `break-words`, clipped by the L552 `overflow-hidden`); the fixed `pl-[5.25rem]` indent of the expanded hourly list, which leaves little width at doubled font; the trigger button width in the doubled-font single column; the B popup at `sm`.
- Both locations that clip need two checks: descendants against the L552 wrapper and against the card border box, plus the self-clip/text-range check for names (as in the Finder lot).
- Fixtures: avoid season-dependent literals; use the existing comparison fixture conventions and keep a genuine zero and a missing-value case only where the component renders them.
- Free-preview state depends on `useComparisonPreview` storage; prime or reset storage deterministically in the stubbed browser, do not rely on prior runs.
- Report honestly if a size is already clean.
