# #475 A/B comparison — approved local correction v2

Ripley REVISE, adopting Jonesy's result conditions R1–R2. This correction only completes the already-authorized local section measurements/fixes. Shared CampsitePicker STOP remains in force; no new shared edit authority or scope expansion, no extra prompt-review gate within this local scope. Execute only when CURRENT READY_FOR_CC references this contract. Original v1 retained below; this corrective section takes precedence.

## Required result corrections

## R1 (condition) — Measure the full list at the enlarged sizes, then fix what fails (local file only)

What is measured now at the enlarged sizes: at 640@dsf2 the card/results containment plus the popups; at the text-only simulation, the A legend entry, `rows.nth(0)` as a box, and the popups. Row-box containment cannot see a child that overflows its row (the row rect does not grow, and the L552 `overflow-hidden` wrapper just clips it). The date, summary text, factor labels/values/units/winner names, the expand/collapse control, the hourly time/description, both picker triggers and the B legend are not measured at those sizes, and the hourly list is never expanded at the simulation. The IS 375 test also asserts the factor values and the expand button only by text.

Why I expect a real defect: at the simulation size `rem` doubles everything (date column `w-[4.5rem]` → 144px, card and row paddings doubled), leaving about 183px of row width for date (144) + gap + the `shrink-0` expand button (about 90px or more) + a `min-w-0 flex-1` result block, so the result block collapses toward zero and the button is pushed past the wrapper edge and clipped. The expanded hourly area's fixed `pl-[5.25rem]` indent (168px at that size) leaves almost nothing for the hourly text. These are inferences from the source, not measurements; CC must measure, not assume.

Required: at 375 IS (expanded hourly), 640@dsf2 (EN and IS) and the text-only simulation (EN, expanded hourly, Pro), measure each descendant individually, with text-range or self-clip checks for text: date, summary sentence, every factor label/value/unit/winner, expand/collapse button, hourly time and description, both picker triggers, A and B legend entries; each against the nearest clipping ancestor (the L552 wrapper), the card border box and the fixed design width (not `innerWidth`), plus sibling overlap (date/result/expand). Run it first on the current source (scratch backup, no Git stash/checkout, keep the failing output in `evidence/`), fix only what fails, inside `CampsiteComparisonSection.jsx` (wrap/stack the row, drop the fixed indent below `sm`, `break-words`; do not hide factors or shrink text), then keep the GREEN output. If a size is already clean, record it as already met. The desktop 1280 two-column check must stay green.

## R2 (condition) — Save the evidence even when the picker STOP assertions fail

`evidence/` holds only `en-375-fit.png`: the simulation and 640@dsf2 screenshots are taken after the failing popup assertions, so they never exist. Capture them (and an expanded-content shot of the card via an element screenshot, not behind the sticky header) before the boundary assertions, or make those two boundary assertions soft, so the enlarged-size evidence is delivered while the STOP stays recorded.


## Scope boundary, evidence and reporting

Complete descendant measurements and allowed local reflow in CampsiteComparisonSection.jsx only; do not touch CampsitePicker, Toolbar, data/preview/access/calculation/analytics or other production files. Measurements RED first on CURRENT local-fixed source, save actual sequence; if a baseline is reconstructed later state that honestly. Keep known popup boundary failures from aborting the local evidence and screenshots: separate the local containment tests from popup-boundary probes, capture before hard/soft boundary assertions. No broad skip or weakened geometry assertions.

Known shared popup boundary probes may be isolated and explicitly annotated as expected failures with the documented STOP reference, ONLY after asserting exact expected popup overflow for the specific affected conditions; keep popup search/selection/close/focus-return tests normal passing tests. Report actual expected-failure counts and unresolved STOP prominently, do not call all requirements PASS because a known failure is annotated. If no annotation is used, retain exact known failures in a separate reported probe run, while local acceptance run must be independently clear. Do not delete/redesign checks to produce a green suite. Do not fix shared geometry via parent selector hacks or expanded mobile innerWidth. This is a concrete documented blocked boundary, not optional polish.

Save IS375 expanded hourly, both 640 languages and EN375 root-font simulation expanded-hourly screenshots/geometry even if popup probe remains red. All descendant text/controls must remain contained in results clip, card and configured viewport, with no inaccessible factors or shrunk type. Prior valid local fixes remain. Preserve desktop two-column behavior and comparison numbers/winner/reason/preview/event rules, focused relevant tests/lint/build. If new required local fix exceeds section surface, STOP with exact proposal.

Append cc-report correction preserving original evidence and qualifying old "no local defects" claims where unmeasured. Delivery result may be local PASS but overall PARTIAL/BLOCKED on shared picker; do not claim completed lot or whole #475. Include a compact owner decision packet: observed popup overflow at 640 and simulation, smallest proposed boundary fix, both actual callers and focused regression needed. No shared implementation until owner explicitly authorizes it.

CC_IN_PROGRESS → CC_COMPLETE with local evidence, report and continuing STOP; Jonesy second result review then Ripley. Third-review checkpoint applies if further blockers remain; no automatic endless rounds. No Git/live/config/issue mutations or dependencies.

---
## Original approved v1 retained as baseline

# #475 — A/B site comparison width and enlarged text

## Approved implementation prompt v1

Approved following Jonesy prompt review v1 with binding W1–W3 incorporated below. Owner authorizes a bounded A/B site-comparison lot: reproduce/fix confirmed width/text-resize failures on IS/EN and phone, with calculations/recommendations/access unchanged. Execute only this contract when referenced by CURRENT at READY_FOR_CC. Preserve completed Best-sites and Weather Finder lots; owner reports both committed/pushed/production accepted phone/ISEN. #475 is broader and remains open after this lot. #505 and stale #461 browser-test debt are separate.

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


## Incorporated binding conditions W1–W3

These specific measurement/classification requirements take precedence over general wording above, subject to the explicit W1 scope selection below.


**W1 — Correct the picker premise; decide the scope explicitly.** Because the picker has one caller, a layout-only fix there affects only this section. The approved prompt must say which of these applies, and I recommend the first: (a) CC may make the smallest layout-only edit to `CampsitePicker.jsx` (trigger sizing/wrapping, popup width/anchoring classes) if, and only if, a geometry RED demonstrates a defect that cannot be fixed from the section's own markup without selector hacks; open/close, search, selection, focus return, ARIA, availability badge and Closed-site behaviour must stay identical and the picker's own suites must pass; or (b) keep it read/test-only and STOP with the evidence. Either way, no `[&_…]` descendant overrides from the parent to reach into the picker.

**W2 — Classify the trigger truncation, do not mask it.** The trigger clips the selected name by design (`truncate max-w-[220px]`), and its `title` is the generic "select campsite", so the name is not recoverable by hover. Identity is available in full in the A/B legend once results are shown (the legend wraps) and in the open popup's list. Required: measure the trigger for card containment and overlap, record trigger-name truncation separately as "picker design, full name shown at <where>", and flag the empty/same-site/loading states where the trigger is the only place a name appears. Do not count the intentional truncation as a failure of the lot, and do not widen the `220px` cap just to avoid an ellipsis; at the text-only simulation note that the cap does not double (fixed px) while the padding does.

**W3 — Measure the open popup against the fixed design width, for both pickers.** The popup is 360px wide and left-anchored, so the B popup (second column from `sm`, i.e. already at 640@dsf2) and either popup at the doubled-font simulation can extend past the viewport; `max-w-[90vw]` is not reliable because `vw` follows the expanded layout viewport in the mobile-emulated simulation. The popup may legitimately extend past the card (it is an overlay) but not past the viewport, and its search box, results and close action must be reachable. For both A and B at 375, 640@dsf2 and the simulation: open, measure popup rect against the fixed configured width, check the search input, first/last result and close button, then close and confirm focus returns to the trigger (existing behaviour). Run RED on the unmodified source first and keep the output, as in the earlier lots.


## Ripley verification and W1 decision — option (b)

Independent source search found a second real production caller: src/components/Toolbar.jsx imports CampsitePicker and renders it, in addition to CampsiteComparisonSection.jsx. Jonesy's single-caller premise is not correct for the current checkout. Choose W1(b), expressly permitted by the review: CampsitePicker remains READ/TEST ONLY. If a demonstrated defect requires editing inside the picker, STOP with exact RED geometry, smallest proposed change and both affected callers. Do not introduce parent descendant-selector hacks, change Toolbar, or silently grant shared-component edit authority. No new approval gate inside the existing local section surface; this is the original authorized boundary.

W2: intentional selected-name ellipsis is classified separately, not automatically a layout failure and not grounds to widen the 220px cap. Record where full identity is available in results/open list and the empty/same-site/loading states with trigger-only identity. Measure containment of the trigger itself. This classification does not permit new loss of result/legend/hourly name content.

W3 overlays are allowed outside the card border, but must fit the fixed configured viewport and keep search/results/close reachable. Check both A/B at 375, 640@dsf2 and root-font simulation. Vertical list scrolling is allowed; show first/last rows reachable after appropriate scrolling, not simultaneously visible. Preserve focus return, ARIA and Closed-site behavior. A failing shared-popup geometry may trigger W1(b) STOP; do not misreport local-section PASS as complete acceptance when a required interaction remains blocked.

CC READY_FOR_CC→CC_IN_PROGRESS; RED before source edits, then only demonstrated allowed local corrections, focused checks/report→CC_COMPLETE. On a shared-picker STOP, write partial report and concrete boundary evidence for owner, do not manufacture a local workaround or expand scope. Jonesy result review then Ripley final. Owner controls Git, real device/zoom/production acceptance and eventual #475 closure. Historical review text remains unchanged; this contract records the verified correction.
