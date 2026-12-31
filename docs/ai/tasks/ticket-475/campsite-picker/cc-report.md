# #475 — shared CampsitePicker trigger and popup bounds

## CC execution report

Executed exactly `docs/ai/tasks/ticket-475/campsite-picker/approved-prompt-v1.md` (W1–W3). This is a newly, explicitly owner-authorized shared-component lot, distinct from the earlier A/B site-comparison lot (which already has its own Ripley/Jonesy PASS and is unchanged here). Agent-effort estimate: one focused session (read-first audit, RED-first reproduction including a required W1 coordinate cross-check, a two-file minimal fix found via measured iteration rather than guessing, GREEN rerun, regression). Human time: unknown.

## Read-first audit

- Read `CampsitePicker.jsx` in full, both real callers (`CampsiteComparisonSection.jsx`'s two A/B instances, `Toolbar.jsx`'s single main-site-selector instance), the picker's own unit suites (`CampsitePicker.test.jsx`/`.focusReturn.test.jsx`/`.closedStatusName.test.jsx`), `Toolbar.test.jsx`/`.logout.test.jsx`/`.a11yControls.test.jsx` (all mock `CampsitePicker` out entirely, confirming they cannot be affected by this lot's edits), and the prior site-comparison `approved-prompt-v2.md`/`cc-report.md`'s STOP packet.
- Confirmed the trigger markup matches the prompt's own description exactly: `inline-flex ... whitespace-nowrap`, `px-4` padding, a `truncate max-w-[220px]` name span, and the popup `absolute ... w-[360px] max-w-[90vw] ... p-3`, left-anchored (no `left`/`right` set, so it sits flush with `panelRef`'s own left edge).
- `Toolbar.jsx` L142–143 confirmed: the picker's immediate hosting row (`flex flex-wrap items-center gap-2 ... backdrop-blur-sm ...`) sits inside a `backdrop-blur-sm` wrapper — the W2 hazard for `position: fixed`/transforms. The fix below never uses `position: fixed` or a transform, specifically to avoid this (see "Fix" below).

## RED first — reproduced the confirmed defects on the unmodified source

Converted the two existing STOP probes (previously asserting the overflow itself as an *expected* condition, per the earlier lot's W1(b) scope) into normal containment assertions, removed `skipTriggerCheck` everywhere, switched every `vw`/boundary read from `window.innerWidth` to `document.documentElement.clientWidth` per W1, and added a Toolbar case (trigger + popup, at 375 IS/EN, 1280, 640@dsf2 and the text-only simulation — folded into the *existing* tests at those sizes rather than a second full matrix) plus a dedicated **non-`isMobile` 640 cross-check** required by W1 (confirms `clientWidth === innerWidth === 640` there, so the coordinate-system choice is verified, not assumed).

Ran the full, converted spec against the **current, unmodified** `CampsitePicker.jsx`/`Toolbar.jsx` (saved: `evidence/before-fix-console.txt`). Result: **5 of 16 RED**, reproducing the prompt's own predicted numbers exactly:
1. **640@dsf2 EN** and **2. 640@dsf2 IS**: second (right-column) popup `dialogRect.right: 653` vs `clientWidth 640` (+1 tolerance = 641) — confirms the known `653 vs 640`.
2. **640 non-mobile cross-check**: the SAME `653 vs 640` overflow reproduced in a plain (non-`isMobile`) context — proving the defect is a real popup-anchoring bug, not an `isMobile`-expanded-`innerWidth` artifact (the thing W1 withdrew as a hypothesis).
3. **375 text-only simulation (new dedicated containment test)**: First-campsite trigger `right: 399.125` vs the card boundary `344` — reproducing "trigger itself overflows its card in simulation."
4. **375 text-only simulation (LOCAL-acceptance test, via `checkAllDescendants`)**: the same trigger overflow surfaced again through the full-descendant check (`text-only-sim-trigger-a`), confirming both test paths see the identical real defect.

All 11 other tests (375 IS/EN, 320, 1280 desktop, the new Toolbar checks folded into sizes that were already fine, keyboard, touch, both Free-tier states, trigger-truncation classification) were already green on the unmodified source — recorded as already-met, nothing manufactured there.

## Fix applied, inside the authorized surface

**`src/components/CampsitePicker.jsx`** (primary file):
- Trigger `<button>`: added `min-w-0 max-w-full`. Its own outer wrapper `<div className="relative z-20" ref={panelRef}>` gained the same `min-w-0 max-w-full`. Neither touches the existing `truncate max-w-[220px]` name cap (unchanged, per W2 — not widened, not narrowed) or any text/behavior; it only lets the trigger's own box (and the dialog's anchor point) shrink to fit real available space instead of silently overflowing it when nothing constrains it.
- Popup: `max-w-[90vw]` replaced by a measured, clamped `style={{ left, maxWidth }}`, computed in a `useLayoutEffect` keyed on `open` (recomputed immediately on open, and on `window resize` while open; listener cleaned up on close/unmount — no listener left mounted, no scroll listener, since this stays `position: absolute` relative to the already-`relative` `panelRef` wrapper, which is unaffected by scroll and — critically — unaffected by `Toolbar`'s `backdrop-blur-sm` containing-block hazard for `position: fixed` descendants, which this fix never uses). `maxWidth = min(360, viewportWidth*0.9, viewportWidth - 16)` — never wider than the prior `360px`/`90vw` combination, only ever narrower when the viewport genuinely can't fit that (so normal-size behavior at 375/1280 is provably unchanged — see "already-met" below). `left` starts at `0` (the prior flush-left anchor) and is shifted only as far as needed to keep the popup's own right edge inside `viewportWidth - 8px`, then re-clamped so the left edge never goes past `8px` from the viewport's own left edge either — satisfying W2's "needs both a width clamp AND a horizontal offset, not just an A/B-column flip": there is no column-specific logic at all, every instance (A, B, Toolbar) is positioned from its own real measured rect.
- `document.documentElement.clientWidth` is the only boundary source read, per W1 — never `window.innerWidth`.

**`src/components/Toolbar.jsx`** (parent-cooperation edit, explicitly permitted by the prompt "only if measurements demonstrate essential parent sizing cooperation"): two classes added, no markup/behavior change —
- The picker-hosting row (L143, `flex flex-wrap items-center gap-2 ...`) gained `max-w-full`.
- Its own parent (L142, `relative z-30 flex flex-col items-end gap-1 self-start`) gained `max-w-full`.

**Why both files, not just `CampsitePicker.jsx` alone:** iterative measurement (not guessing) showed the trigger-level `min-w-0 max-w-full` fix alone reduced the Toolbar trigger's overflow from `399.125` to `383.125` (vs. the `376` fixed-viewport boundary) but did not fully resolve it, while it *did* fully resolve both `CampsiteComparisonSection` triggers immediately (they sit in a plain, already-stretched block `<div>`, not a `flex` row). Instrumented the DOM ancestor chain and found the actual cause: Toolbar's picker-hosting row is a `flex flex-wrap` container with **no width constraint of its own**, so CSS resolves its "shrink-to-fit" size from its children's *unwrapped* max-content total (376px) rather than the ~311px genuinely available inside its own card — `max-width: 100%` on a *descendant* cannot fix this, because the descendant's percentage resolves against this same unconstrained ancestor. Adding `max-w-full` to the row (and, since it is itself inside a second `self-start`, also-unconstrained flex-column item, to that item too) forced each level to actually respect the real available width, at which point the trigger's own `max-w-full`/flex-shrink took effect correctly and the overflow resolved to `318` (fully inside both the `343` card boundary and the `376` fixed-viewport boundary). This is exactly the parent-cooperation case the approved prompt anticipated and pre-authorized; no other Toolbar markup, prop, or behavior changed.

## Reran to GREEN

Removed temporary debug instrumentation used only to find the Toolbar ancestor-width cause (never part of the delivered spec). Full 16-test spec: **16/16 pass** (`evidence/after-fix-console.txt`), including the two previously-failing STOP-turned-normal tests, the non-mobile cross-check, and every Toolbar case. Required grep confirms no expected-overflow assertions remain:

```
$ grep -n "toBeGreaterThan(vw\|expectOverflow\|skipTriggerCheck" tests/e2e/site-comparison-width-ticket-475.spec.js
(no output — exit 1)
```

## Already-met vs. fixed, explicitly

- **Already met, unchanged by this lot:** 375 IS/EN full local acceptance (date/summary/factor/expand/hourly/legend), the 320px spot check, the 1280 desktop two-column layout, real-Tab keyboard reachability and focus-return, touch A/B selection, both Free-tier states, and the trigger-truncation classification test — none of these needed any change and none were touched to "pass."
- **Fixed:** the shared `CampsitePicker` popup overflow at 640@dsf2 (right-column, confirmed non-`isMobile`-artifact) and at the text-only-200% simulation (both A and B); the shared trigger overflow at the text-only-200% simulation, for all three real instances (A, B, Toolbar).
- **Preserved exactly:** at every size that was already fine (375, 1280, normal 640 without the font hack), the popup's effective `maxWidth`/`left` are mathematically identical to the prior `w-[360px] max-w-[90vw]` left-anchored behavior — the new logic is a strict superset (same ceiling, same anchor, only engaging the offset/narrower-clamp branches when the old approach would have genuinely overflowed).

## Protected behavior — verified unchanged

- `CampsitePicker.test.jsx` (placeholder vs. real selection, no `siteList[0]` fallback), `.focusReturn.test.jsx` (search autofocus/aria-label, Escape/pick/Close all return focus to the exact trigger, `onSelectSite` fires once with the exact id), `.closedStatusName.test.jsx` (closed-status accessible name, both languages) — all pass unmodified, confirming query/filter semantics, active-item styling, `onSelectSite` callback contract, open/close/outside-click/Escape, and the sr-only Closed marker are all untouched.
- `Toolbar.test.jsx`/`.logout.test.jsx`/`.a11yControls.test.jsx` — all mock `CampsitePicker` out entirely and all pass, confirming Toolbar's own logout/settings/units/theme/PWA controls are unaffected by either file's edit.
- `CampsiteComparisonSection.test.jsx`/`.tempLabel.test.jsx`, `compareCampsiteForecasts.test.js` — pass unmodified; no scoring/comparison/preview logic was read for editing, only for context, and none of it changed.
- Browser spec: real Tab from a known prior control reaches both A/B triggers and the Toolbar trigger (new assertion), Enter/Space opens exactly once, search autofocus and focus-return to the exact originating trigger all still hold for every instance (including the newly-added Toolbar case) — reachability was asserted as ordinary passing checks throughout, never bypassed.
- No calculation/ranking/recommendation/access/analytics/network file was touched or needed to be.

## Regression, lint, build

- `tests/e2e/site-comparison-width-ticket-475.spec.js`: **16/16 pass** (RED before, GREEN after — both consoles saved under `evidence/`).
- `CampsitePicker.test.jsx`/`.focusReturn.test.jsx`/`.closedStatusName.test.jsx`, `CampsiteComparisonSection.test.jsx`/`.tempLabel.test.jsx`, `compareCampsiteForecasts.test.js`, `Toolbar.test.jsx`/`.logout.test.jsx`/`.a11yControls.test.jsx`: **9 files / 115 tests pass.**
- `npx eslint src/components/CampsitePicker.jsx src/components/Toolbar.jsx tests/e2e/site-comparison-width-ticket-475.spec.js`: clean.
- `npm run build`: succeeds (pre-existing >500kB main-chunk warning, unrelated).

Weather/geometry/scanner suites unrelated to this lot were not rerun, per the approved prompt's own scope ("need not rerun unrelated weather/geometry/scanner suites").

## Evidence

- `docs/ai/tasks/ticket-475/campsite-picker/evidence/before-fix-console.txt` — RED run (5/16 failing) against the unmodified `CampsitePicker.jsx`/`Toolbar.jsx`, with the exact reproduced numbers quoted above.
- `docs/ai/tasks/ticket-475/campsite-picker/evidence/after-fix-console.txt` — GREEN run (16/16) after the fix.
- Screenshots for the A/B comparison surface (`is-375-expanded-hourly.png`, `en-375-expanded-hourly.png`, `640-dsf2-{en,is}-expanded-hourly.png`, `text-only-200pct-simulation-expanded-hourly.png`) were already captured by the earlier, separately-reviewed site-comparison lot and continue to be produced by the same (now-extended) tests; no new screenshot path was introduced for this lot specifically, since the Toolbar/picker checks were folded into those same existing tests rather than given a parallel screenshot matrix.

## Cross-reference to the site-comparison lot (no rewrite of its history)

`docs/ai/tasks/ticket-475/site-comparison/cc-report.md`'s own "STOP — confirmed defect inside the shared `CampsitePicker.jsx`, not fixed" section, and `result-review.md`'s Ripley "shared picker BLOCKED" line, are **left exactly as originally written** — they correctly describe that lot's own scope and verdict at the time. This report is the separate, later, owner-authorized resolution of that same STOP, recorded here and pointed to from the site-comparison task's own `CURRENT.md` history (see the handoff note), not by editing the earlier report's or review's wording or verdict.

## Delivery

No new dependency. `useLayoutEffect` is from the already-imported `react` package. No change to `compareCampsiteForecasts.js`, `useComparisonPreview.js`, scoring/ranking/recommendation/access/analytics/network code. No production/config/SQL/secret mutation. No Git stage/commit/push/deploy/stash/reset/checkout/restore. No external writes, issue closure, or subagents. Production edit surface: exactly `CampsitePicker.jsx` (trigger/wrapper width classes + the measured popup-position effect) and `Toolbar.jsx` (two `max-w-full` classes on the picker-hosting wrapper chain, no markup/behavior change) — both read in full before editing, both within the approved surface.

## Handoff (superseded by the R1 correction below)

~~CC_COMPLETE. Local and shared-component acceptance are both genuinely GREEN at every required size/state... Next: Jonesy's `campsite-picker/result-review.md`, then Ripley's final assessment.~~ Jonesy's round-1 review (`result-review.md`) returned **REVISE (evidence only, R1)**: the production fix itself was verified correct (including an independent jsdom arithmetic check of the clamp with mutation testing), but the popup's own CONTENTS were asserted only as `toBeVisible()`, never as actually contained, and no popup-open screenshot existed. Adopted by Ripley. The correction below (`approved-prompt-v2.md`) addresses this; see it for the current, superseding status.

---

## Correction (R1, evidence round)

Executed `docs/ai/tasks/ticket-475/campsite-picker/approved-prompt-v2.md` exactly: added ordinary containment/text-range/no-overlap/self-overflow assertions for the popup's actual contents (search input, first/last list row text, Close button) at the four named cases, plus a genuine vertical-scroll exercise and an unbroken (no-space) long synthetic name, with element screenshots saved before any boundary assertion. No scope expansion; no unrequested production change.

### Fixture change

Extended `SITES` from 2 to 11 entries: the original `SITE_A`/`SITE_B`, 8 short filler sites (`Sýnistaður 1`–`8`), and one new `SITE_UNBROKEN` with a 63-character name with no spaces (`Fjallgarðaheiðarnúpasandvatnabrekkjaskriðjökulhlaupasvæðisheiti`) as the list's deliberate last row. 11 rows genuinely overflow the popup's `max-h-72` list (confirmed necessary — a 2-item list never scrolls, which would have made "last row reachable" vacuous, exactly Jonesy's N1-adjacent concern).

### New helper: `checkPopupContentsContained(page, dialog, label)`

Checks, as ordinary (non-"expected-overflow") assertions: the popup's own `scrollWidth <= clientWidth` (both the dialog and its list container, since a narrowed popup self-clipping its own content is a different failure mode than sticking out past the viewport); search input, first row, last row, and Close button each individually contained inside the dialog's rect; text-range self-clip checks (not just the button box) on the first and last row's own text. First/last rows are each scrolled into view and checked **separately** (not both against one scroll position — scrolling the last row down is a genuine scroll that pushes the first row out of view, so checking both together would be a false failure) and search/Close are checked **before** any row-scrolling (scrolling can move the whole page, not just the inner list, which would make a dialog rect captured earlier stale for anything checked afterward).

### RED first on the current (already-fixed) source

Ran the extended spec first, before any further production change: **4 of 16 failed**, all genuine, all the SAME root cause — the popup list's own `scrollWidth` exceeded its `clientWidth` by exactly the unbroken name's own unwrapped width (e.g. `640dsf2-en-Second campsite: scrollWidth 458 vs clientWidth 332`; `text-only-sim-a`/`toolbar`: `scrollWidth 917 vs clientWidth 286`) — confirming Jonesy's own prediction that the list rows (`inline-flex` with no `min-w-0`/`break-words`) couldn't wrap the one name that actually needed it.

### Fix applied — `CampsitePicker.jsx` list row only, as R1 expressly allowed

Two classes on the existing per-site list row markup (no other file touched this round):
- The row's icon+name wrapper: `font-medium ... inline-flex items-center gap-2` → `flex w-full min-w-0 items-center gap-2 font-medium ...`. Diagnosed by measurement (debug instrumentation added, then removed): the button itself (`w-full`) was already correctly constrained to the available row width, but its `inline-flex` child wrapper — sized by ordinary CSS "shrink-to-fit", not flex-item rules, since the *button* isn't a flex container — was not being capped to that same available width by `min-w-0` alone (the same category of intrinsic-sizing quirk already hit once this session with Toolbar's own picker-hosting row); giving it an explicit `w-full` instead of shrink-to-fit resolved it.
- The name `<span>{s.name}</span>` → `<span className="min-w-0 break-words">{s.name}</span>` — lets the one genuinely unbroken name wrap; every other existing name/value/text in this file is unchanged.

### Reran to GREEN

**16/16 pass** (`evidence/r1-after-fix-console.txt`, then reconfirmed after screenshot-path fixes as `evidence/r1-final-console.txt`). Required grep still empty:
```
$ grep -n "toBeGreaterThan(vw\|expectOverflow\|skipTriggerCheck" tests/e2e/site-comparison-width-ticket-475.spec.js
(no output — exit 1)
```

### Evidence — screenshots, and an honest note on their limits

Saved under `campsite-picker/evidence/`, all captured before their test's boundary assertion:
- `640-dsf2-en-b-popup-open.png` — a tight, correctly combined element-clip screenshot (trigger + open popup together); this size was never problematic.
- `is-375-toolbar-popup-open.png` / `-trigger.png`, `text-only-sim-a-popup-open.png` / `-trigger.png`, `text-only-sim-toolbar-popup-open.png` / `-trigger.png` — **full-page** screenshots, not tight element crops, for a measured, honestly-reported reason: at the 375 text-only-200% simulation specifically, `getBoundingClientRect()`/`window.scrollY` and the pixels `page.screenshot()` actually captures diverge (the Chromium `isMobile` emulation's reported layout viewport balloons past the configured device size to match the page's own enormous rem-doubled content height). Three different capture strategies were tried and verified by inspecting the actual output: plain `locator.screenshot()` (captured unrelated page regions — e.g. the header logo, or a different page section entirely, confirmed by viewing the resulting images), and a manually-computed `clip` from a freshly re-measured rect after an explicit `window.scrollTo` (same wrong-region result, confirmed again by inspection). `fullPage` screenshots were the one approach verified to reliably show the actual target (the element is scrolled near the top first to keep the image a reasonable size) — confirmed by inspecting each resulting image and finding the real trigger/popup content in it. This is a test-evidence-capture limitation specific to this one extreme emulated scenario, not a production defect: the actual geometry assertions in all four cases use `document.documentElement.clientWidth`/real element rects directly (never a screenshot), and all pass.

### Regression (production code changed this round — full focused suite rerun)

- `tests/e2e/site-comparison-width-ticket-475.spec.js`: **16/16 pass.**
- `CampsitePicker.test.jsx`/`.focusReturn.test.jsx`/`.closedStatusName.test.jsx`, `CampsiteComparisonSection.test.jsx`/`.tempLabel.test.jsx`, `compareCampsiteForecasts.test.js`, `Toolbar.test.jsx`/`.logout.test.jsx`/`.a11yControls.test.jsx`: **9 files / 115 tests pass** (unchanged count from the prior round — the list-row markup change doesn't affect any of their existing assertions).
- `npx eslint src/components/CampsitePicker.jsx tests/e2e/site-comparison-width-ticket-475.spec.js`: clean.
- `npm run build`: succeeds (pre-existing >500kB warning, unrelated).

### Spec header corrected (N4)

The stale "`CampsitePicker.jsx` itself is READ/TEST ONLY this round" comment at the top of the spec (left over from the original site-comparison lot) now explicitly states the shared-component fix exists and points to this task.

### Already-met vs. fixed, explicitly (R1 round)

- **Already met, unchanged:** the Toolbar case at 375 IS/EN, 1280 and 640@dsf2 — all were already clean before this round's list-row fix (the RED-confirmed failures were specifically the popup list's horizontal self-overflow caused by the one new unbroken-name row, at 640@dsf2 B and both text-only-simulation cases only).
- **Fixed:** the popup list row's own horizontal self-overflow when a name has no natural break point, at the sizes where it's actually tight enough to matter.
- **Qualified, not retracted:** the prior round's "16/16 pass" was real but, per Jonesy, proved only outer-bounds containment and reachability (`toBeVisible()`), not that the popup's own contents stay inside it — that gap is what this round closes.

## Delivery (R1 round)

No new dependency. No change to `compareCampsiteForecasts.js`, `useComparisonPreview.js`, `Toolbar.jsx`, or any calculation/ranking/recommendation/access/analytics logic this round. No production/config mutation beyond the two `CampsitePicker.jsx` list-row classes described above. No Git stage/commit/push/deploy/stash/reset/checkout/restore. Production edit surface this round was exactly `CampsitePicker.jsx`'s per-site list row (two classes) plus the test spec itself.

## Handoff (R1 round)

CC_COMPLETE for this correction. Popup CONTENT containment, genuine scrolling, and the unbroken-name case are now all verified GREEN at the four named cases, with screenshots saved before every boundary assertion. Next: Jonesy's second `result-review.md`, then Ripley's final assessment — second result round of this newly owner-authorized shared deliverable; no third round without an owner checkpoint. Owner retains Git, production/device/real-zoom acceptance, and eventual #475 closure (other #475 surfaces remain pending beyond this lot and the two earlier local lots).
