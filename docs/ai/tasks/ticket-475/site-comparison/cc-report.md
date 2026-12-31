# #475 — A/B site comparison width and enlarged text, bounded third lot

## CC execution report

Executed exactly `docs/ai/tasks/ticket-475/site-comparison/approved-prompt-v1.md` (W1–W3, W1 resolved to option (b) per Ripley's correction: `CampsitePicker.jsx` is also used by `Toolbar.jsx`, so it stays READ/TEST ONLY this round). Agent-effort estimate: one focused session (read-first audit, RED-first geometry spec, two local fixes, GREEN rerun, one confirmed shared-component STOP, regression). Human time: unknown.

## Read-first audit

- `CampsiteComparisonSection.jsx` matched Jonesy's own source read exactly: root `relative z-30 ... p-5` with no overflow clip; picker selectors `grid grid-cols-1 gap-3 sm:grid-cols-2`; results wrapper `overflow-hidden rounded-xl` (a REAL clipping ancestor exists here, unlike the Weather Finder lot); A/B legend as `flex flex-wrap` spans containing the full site names directly as trailing text (not inside their own element); `DailyComparisonRow`'s date column `w-[4.5rem] shrink-0`, result block `min-w-0 flex-1`, expand button `shrink-0`; the winner's name is interpolated directly into the summary sentence string (`comparisonDayBetter`), with no separate name element; factor rows already `flex flex-wrap` with `shrink-0` labels; hourly breakdown's time column `w-10 shrink-0`, description `min-w-0 flex-1` including the winner's name; expanded hourly area indented `pl-[5.25rem]`.
- `App.jsx` L544 confirmed: the section is a plain block child outside the ranking/forecast grid (same region as the Weather Finder lot) — no grid-item sizing issue, no App.jsx edit needed or made.
- `CampsitePicker.jsx` (read-only): trigger is `whitespace-nowrap` with a `truncate max-w-[220px]` name span; the popup is `absolute z-[9999] mt-2 w-[360px] max-w-[90vw]`, anchored at the picker's own left edge, with `max-h-72 overflow-auto` results (vertical scroll, fine). **Confirmed via `grep` that `CampsitePicker` is imported by BOTH `CampsiteComparisonSection.jsx` and `Toolbar.jsx`** — Ripley's correction to Jonesy's original single-caller premise, which is why this round's W1 was resolved to option (b): read/test-only, no edits inside it.
- `compareCampsiteForecasts.js` read in full (weights: wind 3, gust 1, rain 2, temp 1; thresholds 2/1/2 m/s/mm/°C) to design a fixture landing on real A-better/B-better/similar outcomes without any scoring-threshold trick.
- `useComparisonPreview.js`: `sessionStorage` key `campcastComparisonPreviewUsed` — primed/reset deterministically in the browser fixture per Jonesy's own note, never relying on a prior run's state.
- Existing tests read for conventions: `CampsiteComparisonSection.test.jsx`/`.tempLabel.test.jsx`, `CampsitePicker.test.jsx`/`.focusReturn.test.jsx`/`.closedStatusName.test.jsx`.

## W2 — geometry regression written first, shown RED on the unmodified source

`tests/e2e/site-comparison-width-ticket-475.spec.js` was written complete (12 tests reflecting the desired/correct state) and run against the unmodified source BEFORE any edit. Saved: `docs/ai/tasks/ticket-475/site-comparison/evidence/before-fix-console.txt`. Result: **4 of 12 RED**, all genuine (after fixing several test-authoring bugs of CC's own, found via their own error output — a non-exact `getByRole("button", {name:"Close"})` collided with "**Close**d (winter)" status text elsewhere on the page; a stale expand-button locator bound to one toggle label hung on the second tap once the label flipped):
1. **`is-375-day0-winner-name`**: the daily summary sentence (`comparisonDayBetter`, which interpolates the winner's name directly with no separate name element) measured `scrollWidth: 116` vs `clientWidth: 77` at 375px IS — the long compound Icelandic name has no natural break point and overflowed the narrow result column instead of wrapping (IS's longer "Sýna klukkutíma" expand-button text squeezes this column harder than EN's "Show hourly" does — the EN equivalent test at the same width passed cleanly, already met).
2. **`text-only-sim-legend-a`**: the A/B legend's "A: {name}" text (a bare trailing text node after the color dot, not itself a flex item) measured `self.right: 324.4` vs its clipping-ancestor `boundary.right: 302` at the text-only-200% simulation.
3 & 4. **Both 640@dsf2 language variants**: the **second** picker's popup (`"Second campsite"`/`"Seinna tjaldsvæði"`, i.e. the right-hand `sm:grid-cols-2` column) measured `dialogRect.right: 653` vs the fixed `640`-wide viewport — a genuine ~13px overflow. (Reachability — search input, first/last result, close button, focus return — was checked and confirmed working BEFORE this boundary assertion in every case, by deliberately reordering the test so a STOP-worthy failure doesn't abort evidence-gathering for the rest.)

**Already clean on the unmodified source (8/12, no fix manufactured):** the EN 375px hourly-expansion test (sibling overlap, factor label/value/winner, hourly winner name — all already fit); the 320px spot check; the desktop 1280px W3 regression (two columns side by side, correct row order/content); the picker-trigger intentional-truncation classification test; both Free-tier tests (locked card and first-use live results); the real-Tab keyboard test; the touch test.

## Fix applied (W2), entirely inside the approved local surface

**`src/components/CampsiteComparisonSection.jsx`** (no other production file touched):
- The daily summary `<p>` (inside `DailyComparisonRow`): added `break-words`. The interpolated sentence text itself (`comparisonDayBetter`/`comparisonDaySimilar`, winner-name substitution) is completely unchanged — only wrapping behavior changes, letting an unbreakable compound word break across lines instead of overflowing.
- The A/B legend entries: each entry span gained `min-w-0` (so it can actually shrink within the `flex flex-wrap` row — the bare trailing text node after the color dot wasn't itself a flex item and couldn't be targeted directly), and the name text was wrapped in its own new `<span className="min-w-0 break-words">` (the color-dot span got `shrink-0` so it never shrinks instead). Legend values/order/colors unchanged — "A: "/"B: " prefixes and the real site names are byte-identical text, just now wrapped in an element that can break.

## STOP — confirmed defect inside the shared `CampsitePicker.jsx`, not fixed (W1 option (b))

The right-column picker's popup overflows the configured viewport at 640@dsf2 (both EN and IS, ~13px past a 640px-wide viewport), and — more broadly — **even the first (left) picker's own popup overflows at the text-only-200% simulation** (`dialogRect.right: 410.5` vs the fixed 375px design width — the popup's own fixed `w-[360px]` width alone already exceeds a 375px viewport once it's offset by the picker's own left padding, independent of which grid column it's in). Root cause: `CampsitePicker.jsx`'s popup (`absolute ... mt-2 w-[360px] max-w-[90vw] ...`) is anchored at the picker's own left edge with a fixed pixel width and a `max-w-[90vw]` ceiling that, per Jonesy's own W3 condition, is not reliable at the text-only simulation (`vw` tracks the same possibly-expanded mobile layout viewport as `window.innerWidth`, a lesson already learned and documented in the Weather Finder lot's own correction).

Per W1(b) and the owner's explicit scope boundary, **this is not fixed in this lot** — `CampsitePicker.jsx` remains read/test-only, and no `[&_…]` descendant-selector override was applied from the parent to mask it (explicitly forbidden). Reachability was still verified in every failing case before the boundary assertion ran: the search input, first/last result, and close button all remained visible and operable, and focus correctly returned to the trigger after closing — so the popup is **not functionally broken**, but it does genuinely extend past the intended viewport at these two enlargement conditions, contrary to W3's explicit requirement.

**Proposed smallest shared fix (for the owner's decision, not applied here):** make the popup's own horizontal anchoring boundary-aware — e.g. clamp its `left` offset (or switch to anchoring from the trigger's right edge, `right-0`, when there isn't room to the left) based on the trigger's own `getBoundingClientRect()` versus `window.innerWidth`/`document.documentElement.clientWidth`, computed in a `useLayoutEffect`/on open, rather than a fixed `w-[360px] max-w-[90vw]` combination that assumes unlimited room to the right of a left-anchored popup. **Affected callers, both already confirmed in this read-first audit:** `CampsiteComparisonSection.jsx` (this lot, both the A and B pickers) and `Toolbar.jsx` (the other real caller Ripley found — not touched or tested further in this lot, since it is outside this lot's approved scope, but any shared fix would need to be verified there too).

## Already-met vs. fixed, explicitly

- **Already met, unchanged:** desktop two-column layout and row order/content (W3); EN 375px hourly-expansion sibling spacing; 320px narrow-viewport fit; picker-trigger intentional truncation (classified, not a failure, per W2 — full identity remains available in the legend once results render and in the open popup's own list, confirmed directly); Free-tier locked-card and first-use-live-result presentation; keyboard Tab-reachability of both triggers and the day-expand control with Enter/Space acting exactly once each; touch A/B selection and expand/collapse; picker focus-return/close/ARIA/Closed-site behavior (all exercised, none touched).
- **Fixed:** the daily-summary sentence's long-word overflow (IS, 375px); the A/B legend's long-word overflow (text-only-200% simulation).
- **Found, not fixed (STOP, W1 option (b)):** the shared `CampsitePicker` popup's own viewport overflow at 640@dsf2 (right column) and at the text-only-200% simulation (either column) — reported above with the smallest proposed shared change and both real affected callers.

## Tests and evidence

### New: `tests/e2e/site-comparison-width-ticket-475.spec.js` (9/12 pass; the 3 failures are the confirmed, out-of-scope picker STOP above, not local defects)
Same route-stub conventions as the earlier #475 lots. Fixture: `SITE_A` (the long realistic Icelandic name, reused from the earlier lots) and `SITE_B`, with three real forecast days hand-picked against `compareCampsiteForecasts.js`'s own documented weights/thresholds (day 0: A wins on wind, and also wins the separate gust factor with a larger diff than wind — exercising the raw wind-vs-gust display distinction — with a genuine zero rain value for both sites; day 1: B wins on rain alone; day 2: everything within threshold, SIMILAR) plus matching hourly data for day 0 so the hourly breakdown's own winner-name display is exercised too, not just the daily summary.

### Existing suites rerun unmodified and still green
- `CampsiteComparisonSection.test.jsx`/`.tempLabel.test.jsx`, `CampsitePicker.test.jsx`/`.focusReturn.test.jsx`/`.closedStatusName.test.jsx`, `compareCampsiteForecasts.test.js` → **6 files / 53 tests pass.**
- `Toolbar.test.jsx`/`.logout.test.jsx`/`.a11yControls.test.jsx` (the other real `CampsitePicker` caller, confirmed unaffected since that file was never touched) → **3 files / 62 tests pass.**
- Lint (`CampsiteComparisonSection.jsx`, the new spec) clean; build succeeds.

No full weather-route coverage, broad scanner/screen-reader audit, or exhaustive device matrix (#470 waiver stays). `comparison-wind-display-ticket-516.spec.js` was read for fixture conventions only, per the approved prompt's own caution — it targets a different compact/InstantComparison surface and is not presented here as proof this A/B section works.

## Residual limitations / remaining #475 scope (recorded, not fixed here)

- This is the third bounded lot only — it does not close #475. Other homepage surfaces (map, Route Planner cards, Research Fjallabak) are unaudited.
- The `CampsitePicker.jsx` popup-overflow STOP above is unresolved and needs an explicit owner scope decision before any shared-component edit is authorized.
- Real device/browser text-size settings and real browser zoom remain **unverified by CC** per the approved prompt — the 640@dsf2 and text-only-200% checks are explicitly labeled emulation/simulation.
- The pre-existing, unrelated `weather-finder-ticket-461.spec.js` staleness (documented in the Weather Finder lot's own report) is untouched by this lot.
- No automatic accessibility scanner or screen-reader pass (consistent with the project's existing #470 waiver).

## Delivery

No new dependency. No change to `compareCampsiteForecasts.js`, `useComparisonPreview.js`, `CampsitePicker.jsx`, or any calculation/ranking/recommendation/access/analytics logic — `comparison_feature_viewed`/`comparison_campsites_selected`/`comparison_day_expanded`/`comparison_preview_used`/`comparison_preview_locked_viewed`/`comparison_upgrade_clicked` all fire with unchanged payloads/counts (reverified via the existing jsdom suite and the new browser spec's own event-count assertions). No production/config mutation. No Git stage/commit/push/deploy/stash/reset/checkout/restore. No external writes, issue closure, or subagents. Production edit surface was exactly `CampsiteComparisonSection.jsx` (two `break-words`/`min-w-0` additions) — `App.jsx` and `CampsitePicker.jsx` were both read but not modified.

## Handoff (superseded by the R1–R2 correction below)

~~CC_COMPLETE. Next: Jonesy writes `docs/ai/tasks/ticket-475/site-comparison/result-review.md`; then Ripley final assessment.~~ Jonesy's round-1 review (`result-review.md`) returned **REVISE** (conditions R1–R2), adopted by Ripley. The correction below (`approved-prompt-v2.md`) was executed against this same local scope; see it for the current, superseding status.

---

## Correction (R1–R2, round 2)

Executed `docs/ai/tasks/ticket-475/site-comparison/approved-prompt-v2.md` exactly: Jonesy's R1 (measure the full descendant list at every enlarged size, fix only what genuinely fails, local file only) and R2 (save enlarged-size evidence/screenshots even when the known picker-popup STOP assertions fail). No new scope, no edits outside `CampsiteComparisonSection.jsx` and its own test spec.

### Jonesy's round-1 findings, confirmed correct

Round 1's own geometry spec measured far less than required: only card/results containment plus the popups at 640@dsf2, and only the A legend entry, `rows.nth(0)` as a whole box, and the popups at the text-only simulation. Jonesy's arithmetic prediction (date column `w-[4.5rem]` doubling to 144px, card/row padding doubling too, leaving little room for the `shrink-0` expand button and a `min-w-0 flex-1` result block) was source-level inference, not measurement — but it was right in substance, confirmed below.

### R1 — extended the spec to the full required list, ran RED first on the current (round-1-fixed) source

Extended `tests/e2e/site-comparison-width-ticket-475.spec.js` with `checkAllDescendants()` (date, summary sentence + self-clip, every factor label/value/winner + overlap, expand button, both legend entries + self-clip, both picker triggers) and `expandAndCheckHourly()` (first/last hourly time+description, hourly winner-name self-clip and containment), called at 375 IS/EN (expanded hourly), both 640@dsf2 languages, and the text-only simulation — exactly the required size/state matrix.

Run first against the CURRENT local-fixed source (no Git stash/checkout; this round made no production edit yet, so "current" and "unmodified" were the same file) — saved as `evidence/r2-before-fix-console.txt`. Result: **14/15 passed, 1 genuine new failure**:
- `text-only-sim-day0-summary-text`: `scrollWidth: 25` vs `clientWidth: 0` — the result block had collapsed to a genuine **0px width**, exactly Jonesy's predicted row-squeeze (date column 144px + `gap-3` 24px, both doubled, consuming the entire available row width and leaving nothing for the result).

One further instance was found and isolated (not a fix-blocking failure, a second confirmed shared-component defect, same category as the already-documented picker-popup STOP): at the text-only simulation only (confirmed fine at 640@dsf2 and normal 375 by the other passing tests), the shared, read-only `CampsitePicker.jsx` trigger button itself — not just its popup — overflows the card. This was pulled out of `checkAllDescendants` into its own `checkTriggersContained()` helper so it could be skipped from LOCAL acceptance (`skipTriggerCheck: true`) and asserted instead as an expected/documented condition in the existing text-only-simulation STOP test, per the same W1(b)/R2 pattern already used for the popup. `CampsitePicker.jsx` was not touched.

A transient `mouse.wheel: Target page, context or browser has been closed` timeout also appeared once in the keyboard test under parallel workers; it did not reproduce on rerun, consistent with this session's prior experience of such flakes, and is not treated as a finding.

### Fix applied, inside `CampsiteComparisonSection.jsx` only

Two edits, both "wrap/stack the row" as explicitly permitted by R1, needed together (the first alone was insufficient — see below):

1. **`DailyComparisonRow`'s outer row**: `flex items-start gap-3 py-3` → `flex flex-col gap-1.5 py-3 sm:flex-row sm:items-start sm:gap-3`, with the expand button moved out of the inner date+result row into its own sibling flex item. Below `sm` it drops to its own line under the date+result content instead of sharing a row with them; at `sm`+ (a real-viewport-width media query, unaffected by the root-font-size override, so desktop and 640@dsf2 keep the exact prior single-row layout — confirmed unchanged by the still-passing W3 desktop regression test) nothing visually changes.
   - **First attempt insufficient, diagnosed by measurement, not guessed:** moving only the expand button improved the result block from `clientWidth: 0` to `11` but left it still genuinely clipped (`scrollWidth: 25`). Debug instrumentation (temporary, added to the spec and removed again once the fix was confirmed — see below) measured the actual rects and found the row's own available width at this simulation size is only **179px** (card ~311px minus card padding, the results-list's own padding and a 1px border, all doubling too) — of which the still-fixed `w-[4.5rem]` date column alone consumed 144px plus 24px gap, leaving exactly 11px, matching the measured defect precisely.
2. **The date `<span>` and its wrapper**: the wrapper `flex items-start gap-3 sm:min-w-0 sm:flex-1` → `min-w-0 sm:flex sm:min-w-0 sm:flex-1 sm:items-start sm:gap-3`, and the date span's `w-[4.5rem] shrink-0 pt-0.5 ...` → `block ... sm:w-[4.5rem] sm:shrink-0 sm:pt-0.5`. Below `sm` the date now renders as its own block line above the result content (no fixed width, not a flex item), giving the result block the row's full available width; at `sm`+ the exact prior fixed-width-beside-result arrangement is unchanged.
3. A leftover `ml-[4.5rem] ... sm:ml-0` alignment margin on the expand button (meant to visually align it under the result column when the date was a fixed-width sibling) was removed — once the date no longer takes fixed width below `sm`, that margin pushed the button itself (`self.right: 341` vs card `boundary.right: 302`) past the card. The button now has no horizontal margin at any size.
4. **`HourlyComparisonBreakdown`'s per-hour description `<span>`** (a different, unrelated sub-component with its own always-flex row, `w-10 shrink-0` time + `min-w-0 flex-1` description): gained `break-words`. This was the actual cause of the `hourly-winner-name-box` failure surfaced once the day-row fix above was applied and the hourly area could finally be expanded and measured in full — the winner's name (nested two spans deep inside the description span) has no natural break point and was overflowing because `overflow-wrap` was never set on any ancestor; `break-words` on the outer description span is inherited down to the nested name span (CSS `overflow-wrap` is an inherited property) without changing any text, color, or weighting of the existing winner-name styling.

No other markup, class, string, value, or behavior changed. `App.jsx` was not touched.

### Reran to GREEN, debug instrumentation removed

After each of the two remaining fixes, reran the single affected test to confirm the exact predicted improvement before moving on (the standard measure-fix-remeasure discipline from earlier #475 lots). The temporary debug block (a `page.evaluate` dumping card/row/date/result rects plus a `console.log`) used to diagnose the 179px constraint was removed from the spec once the real fix was confirmed — it is not part of the delivered suite.

Full suite rerun: **15/15 pass** (`evidence/r2-after-fix-console.txt`), unchanged from round 1's own count because the two genuinely-known shared-component STOP tests (640@dsf2 right-column popup; text-only-simulation popup-both-sides-and-trigger) are written as self-verifying expected-failure assertions, not skips — they pass by correctly asserting the documented overflow, and would themselves fail if that upstream defect were ever silently fixed. The 13 fully local-acceptance tests all pass for real with no known exceptions.

### Evidence (R2), saved before any boundary assertion in every case

- `evidence/is-375-expanded-hourly.png`, `evidence/en-375-expanded-hourly.png`, `evidence/640-dsf2-en-expanded-hourly.png`, `evidence/640-dsf2-is-expanded-hourly.png`, `evidence/text-only-200pct-simulation-expanded-hourly.png` — all element screenshots of the section card itself (not sticky-header-cropped full-page captures), all captured in the LOCAL-acceptance tests, before the separate dedicated STOP tests run their boundary assertions.
- `evidence/r2-before-fix-console.txt` (RED, 1 genuine failure) and `evidence/r2-after-fix-console.txt` (GREEN, 15/15) — the round-2 measure/fix/remeasure sequence, on top of round 1's own preserved `before-fix-console.txt`/`after-fix-console.txt`.
- The text-only-simulation test's representative font-size-doubling assertion (title `fontSize` before/after, asserted ≥1.9×) and page-overflow attribution (section shown vs. `display:none`'d, both `601` against the fixed 375 design width) are unchanged from round 1 and still pass.

### Already-met vs. fixed — correction to round 1's own claim

Round 1's "Already met, unchanged" list named several enlarged-size items (e.g. "EN 375px hourly-expansion sibling spacing") based on a `rows.nth(0)` whole-box check that, per Jonesy's R1, could not see a child overflowing its own row. That specific claim is **withdrawn as unmeasured, not false** — the actual full-descendant measurement now shows EN 375 (normal 1x text) was genuinely fine (no fix needed there), but the text-only-200%-simulation state was not fine at that same row, and is now fixed as described above. No other round-1 claim is affected; the two round-1 local fixes (daily-summary `break-words`, A/B legend `min-w-0`+`break-words`) are confirmed still correct and necessary, now additionally verified against the full descendant list rather than only the two spots originally checked.

### STOP — unchanged, now with one additional confirmed instance

The `CampsitePicker.jsx` popup overflow (640@dsf2 right column; both A/B popups at the text-only simulation) remains exactly as reported in round 1: confirmed, not fixed, `CampsitePicker.jsx` and `Toolbar.jsx` both read but not modified, same proposed smallest shared fix (boundary-aware popup anchoring). **New this round:** at the text-only simulation specifically, the picker's own **trigger button** (not just its popup) also overflows the card — confirmed fine at 640@dsf2 and normal 375px. Same STOP handling: documented, asserted as an expected condition in the existing simulation STOP test, not fixed, no parent selector-hack workaround applied.

### Regression, lint, build (round 2)

- `tests/e2e/site-comparison-width-ticket-475.spec.js` full suite: **15/15 pass.**
- `CampsiteComparisonSection.test.jsx`/`.tempLabel.test.jsx`, `CampsitePicker.test.jsx`/`.focusReturn.test.jsx`/`.closedStatusName.test.jsx`, `compareCampsiteForecasts.test.js`, `Toolbar.test.jsx`/`.logout.test.jsx`/`.a11yControls.test.jsx`: **9 files / 115 tests pass** (rerun after the row-reflow edit, confirming `Toolbar.jsx`'s own use of the untouched `CampsitePicker` is unaffected).
- `npx eslint src/components/CampsiteComparisonSection.jsx tests/e2e/site-comparison-width-ticket-475.spec.js`: clean.
- `npm run build`: succeeds (pre-existing >500kB main-chunk warning, unrelated to this change).

### Delivery (round 2)

No new dependency. No change to `compareCampsiteForecasts.js`, `useComparisonPreview.js`, `CampsitePicker.jsx`, `Toolbar.jsx`, or any calculation/ranking/recommendation/access/analytics logic. No production/config mutation. No Git stage/commit/push/deploy/stash/reset/checkout/restore. Production edit surface was exactly `CampsiteComparisonSection.jsx` (the `DailyComparisonRow` row/date restructure, the expand-button margin removal, and one `break-words` addition inside `HourlyComparisonBreakdown`'s description span) plus the test spec itself.

## Handoff (round 2)

CC_COMPLETE for this correction. Local acceptance is genuinely GREEN at every required size/state; the shared `CampsitePicker` popup-and-trigger overflow STOP remains open and unresolved, pending an explicit owner scope decision — **this lot's overall status is local PASS / shared-component BLOCKED, not a closed lot and not a closed #475.** Next: Jonesy's second `result-review.md`, then Ripley's final assessment. Owner retains Git, production/real-device zoom acceptance, the `CampsitePicker` popup/trigger scope decision, and eventual #475 closure.

### Cross-reference — shared `CampsitePicker` STOP later resolved

The STOP above (and this report's "already-met vs. fixed" / "Delivery" sections, which correctly state `CampsitePicker.jsx`/`Toolbar.jsx` were unmodified at the time) describe this lot's own history accurately and are left as originally written. The owner subsequently authorized a separate, distinct shared-component task — `ticket-475-shared-campsite-picker-bounds` — which fixed the popup/trigger overflow described here. See `docs/ai/tasks/ticket-475/campsite-picker/cc-report.md` for that fix's own RED/GREEN evidence and the two real-caller verification (this section's A/B pickers, plus `Toolbar.jsx`'s main site selector). This note does not change this lot's own verdict or history; it is a pointer only.
