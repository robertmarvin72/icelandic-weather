# #475 — shared CampsitePicker trigger and popup bounds — result review

## Jonesy result review (round 1) — against approved-prompt-v1.md

**Verdict: REVISE (evidence only, R1).** The production fix is correct as far as I can verify it, and I do not ask for any production change. What is missing is evidence the approved prompt explicitly required for the popup's contents, and it is cheap to add. This is round 1 of this newly authorized deliverable.

### Verified

- **Scope.** Production edits are only `CampsitePicker.jsx` (trigger `min-w-0 max-w-full`, wrapper `min-w-0 max-w-full`, popup `max-w-[90vw]` replaced by a measured `left`/`maxWidth`) and `Toolbar.jsx` (two `max-w-full` classes on L142/L143, the pre-authorized parent cooperation). No `position: fixed`, no listener left mounted (resize only, cleaned up), no scroll listener. Callers are unchanged.
- **Boundary source.** The only read is `document.documentElement.clientWidth` (in the code line; a comment still mentions `innerWidth` as the thing not to use). Matches W1.
- **RED first.** `before-fix-console.txt`: 5 of 16 fail on the unmodified source: popup right 653 vs 640 at 640@dsf2 EN and IS, the same 653 in the non-mobile cross-check (so it is not an emulation artefact), and trigger right 399.125 vs card boundary 343 at the text-only simulation, seen through both the dedicated test and `checkAllDescendants`. GREEN: `after-fix-console.txt` 16/16. `grep` for `toBeGreaterThan(vw|expectOverflow|skipTriggerCheck` on the spec is empty, as W3 requires.
- **My own check of the clamp (jsdom, real `CampsitePicker.jsx`, mocked rects, `window.innerWidth` deliberately set to 601 while `clientWidth` is 375/640/320/1280).** 7 tests: desktop with room stays `left 0 / maxWidth 360` (unchanged behaviour); 640 right column ends at or before 632; 375 simulation (wrapper at 50px, 179 wide) lands inside [8, 367] with width 337.5; 320 clamps to 288 and fits; wrapper at the far right and far left both stay inside the margins; shrinking `clientWidth` after open and firing `resize` re-clamps. Mutation: reading `window.innerWidth` instead of `clientWidth` (killed 4), removing the right clamp (3), removing the left re-clamp (1), removing the resize listener (1), removing the `0.9` factor (2). The `viewportWidth - margin * 2` term is redundant for any viewport above 160px (`0.9 × width` is already smaller), so removing it is an equivalent mutant, not a gap. This proves the arithmetic, not the layout in the real app; the real-browser numbers are CC's.
- **Behaviour.** Focus return, Closed marker, search autofocus, `onSelectSite` once, query handling are unchanged in the source (the repositioning effect only sets `left`/`maxWidth`; no `focus()`, no `q`/selection writes). CC's 9 files / 115 jsdom tests and lint/build are CC's reported results; I did not run them.
- Not touched: `CURRENT.md` by me, no Git, no `.env*` opened.

### Condition

**R1 — Popup contents are asserted only as "visible", never as contained, and no popup screenshot exists.** The approved prompt required measuring search, list text and Close against the popup rect, pairwise overlap, and element screenshots taken before the boundary assertions. In the spec the popup checks are `toBeVisible()` on the input, first/last result and Close, then the dialog's own left/right. Visible is not contained: the popup is now narrower than before exactly where it matters (337.5px at the 375 simulation, 288px at 320), the list rows are `inline-flex` without `min-w-0`/`break-words`, and the fixtures have only two sites, so nothing exercises a long name beside a narrowed popup, scrolling, or an unbroken word. Also, the report says no new screenshot was introduced; the existing PNGs show the closed section card and so cannot show the popup. Please add, as ordinary assertions plus saved element screenshots taken **before** the boundary asserts, at: 375 text-only simulation (A open with the long name, and the Toolbar popup), 640@dsf2 B open, and 375 IS Toolbar open:
1. search input, first and last list row text (text-range, not only the button box), and Close each inside the popup rect, no pairwise overlap, and the popup itself has no horizontal overflow (`scrollWidth <= clientWidth`, list container included);
2. one unbroken synthetic name (no spaces, longer than the popup, e.g. 40 characters) in the site list at the simulation: either it wraps/clips inside the list rect or, if it overflows, report it as a measured finding and fix only if the fix is a class on the list row inside `CampsitePicker.jsx`;
3. save the PNGs under `campsite-picker/evidence/` (popup open, element screenshot of the dialog plus its trigger) and list them in the report.
RED-first is not needed for assertions that pass on a correct fix; if any fails, show the failing line, then fix the smallest thing. No production change is expected, and none is required if everything passes.

### Notes (not conditions)

- **N1 — Popup at the simulation was never RED in this lot.** The dedicated simulation test aborts on its first assertion (the trigger, 399 vs 343), so the popup numbers (410.5 in the earlier lot) were not re-measured before the fix. The earlier lot's figure plus the green result is adequate; no action.
- **N2 — Not exercised in a browser:** reopen after choosing a site, and resize while open. I covered the clamp and resize logic in jsdom (above); the layout effect runs before paint, so a stale `left` from the previous open is not visible. Low risk.
- **N3 — Toolbar `max-w-full` on L142/L143 changes how the picker row wraps between 640 and 1280** (previously it could size to unwrapped content); only 375, 640@dsf2, 1280 and the simulation are measured, all green. Owner should glance at the header at about 768 and 1024.
- **N4 — Stale comment:** the spec header (L15–17) still says `CampsitePicker.jsx` is read/test-only this round; correct it when touching the file for R1.
- **N5 — Real zoom and phone acceptance** remain with the owner; #475 stays open.


## Ripley result assessment round 1 — REVISE (evidence R1)

Adopt Jonesy's evidence-only R1. Clamp arithmetic and outer bounds are supported, but narrowing the popup requires proving search/list names/Close containment and genuine scrolling, not merely toBeVisible. Issued approved-prompt-v2.md for focused assertions/open-popup screenshots; no production change unless actual measured list-row failure permits the smallest class correction. Existing green outer checks are not full content acceptance. No independent rerun of incomplete assertions or code changes by Ripley. Next CC Prompt approved, then second result review. No Git/live/config/issue actions; shared STOP not marked resolved before complete reviewed evidence.

## Jonesy result re-review (round 2) — against approved-prompt-v2.md

**Verdict: PASS.** R1 is met, the list-row fix is minimal and verified, and nothing else in the production surface changed since round 1. This is the second result round of this deliverable; no third round is needed.

### Verified

- **Production diff since round 1 is exactly the list row, nothing else.** I diffed the current `CampsitePicker.jsx` against the version I reviewed in round 1: the only changes are the row wrapper `inline-flex … gap-2` → `flex w-full min-w-0 items-center gap-2 …` and the name span `<span>` → `<span className="min-w-0 break-words">` (plus a comment). The clamp/`useLayoutEffect` code is byte-identical, so my round-1 jsdom + mutation results still apply. `Toolbar.jsx` mtime is unchanged from round 1 (1798681614587).
- **The fix is necessary and both classes are needed.** My own browser repro (plain-CSS equivalent of the row, 286px popup, the 63-character unbroken name): old row `scrollWidth 429 / clientWidth 260` (overflow); new row 260/260; new row without `w-full` (still `inline-flex`) 429/260; new row without the word-break 429/260. So CC's diagnosis (the `w-full` is what lets `min-w-0` take effect) is correct and the two-class change cannot be reduced.
- **R1 assertions are real and were RED first.** `checkPopupContentsContained` checks the popup's and the list's own `scrollWidth ≤ clientWidth`, search, Close, first and last row each inside the popup rect (rows scrolled into view and measured against a freshly read dialog rect), search/Close no overlap, and text-range clipping of the first (spaced long name) and last (unbroken) rows. The fixture now has 11 sites so the list genuinely scrolls and the last row is truly the unbroken one. RED on the round-1 source: 4/16 with `scrollWidth 458 vs clientWidth 332` (640@dsf2 B) and `917 vs 286` (simulation A and Toolbar), which is the overflow I predicted from the markup. GREEN: `r1-final-console.txt` 16/16; the forbidden-pattern grep is still empty (CC's report). The suite and the 9-file/115-test jsdom run are CC's results; I did not run them.
- **Screenshots (R1.3).** I viewed all four popup-open images. 640@dsf2 B: popup inside the viewport, search, the wrapped Icelandic long name, short rows, list scrolled with a partial row at the bottom and the Close button below. IS 375 Toolbar: popup inside the page width, rows and "Loka" visible. Simulation A and simulation Toolbar: popup between roughly x 32–345 and 65–368 of the 375 design width, names wrapping, Close present. The last two are low-resolution full-page captures of a 601px-wide page, so the unbroken row at the end of the list is not legible in them; the numeric assertions above carry that proof, and CC states the capture limitation honestly.
- **Behaviour unchanged:** no `focus()`/selection/query writes were added; the row's click target, Closed lock and sr-only text are untouched.

### Notes (not conditions)

- **N1 — A floating button covers Close in one screenshot.** In `640-dsf2-en-b-popup-open.png` the round blue scroll-to-top button sits over the popup's Close button. The popup lives in the picker's `z-20` stacking context, so a fixed page-level control with a higher z-index can be above it. This is existing stacking, not caused by this lot, and Playwright's real click on Close passed, so it depends on the scroll position. Keyboard Escape/Close still work. Owner call whether to raise the picker's stacking later; I do not require it.
- **N2 — Sticky header over the popup in the full-page captures** is a capture artefact of the sticky header, not a layout defect; the numeric rects are the evidence.
- **N3 — The `.overflow-auto` selector in the new helper** couples the test to a Tailwind class on the list; if that class is renamed the helper will fail loudly, not silently.
- **N4 — Still owner-side:** Toolbar header at about 768 and 1024px, real zoom and real phone acceptance, Git, and #475 closure (other surfaces remain). The earlier shared-picker STOP can be recorded as resolved by Ripley on this evidence.

### Limits respected
No edits by me, no Git, no real API/analytics/tile calls, no `.env*` opened, `docs/ai/CURRENT.md` read only.


## Ripley final assessment — PASS for shared picker lot

Accept Jonesy's second-round PASS. Independently reran nine picker/section/comparison utility/Toolbar suites: 115 tests PASS. No new production changes by Ripley. CC's 16/16 real-browser containment/content/scrolling tests, RED/GREEN evidence, lint/build and open-popup screenshots remain attributed to CC; Jonesy's arithmetic/mutation/isolated row-layout and screenshot checks remain attributed to Jonesy. Ripley did not rerun browser or real zoom/device checks.

Earlier shared-picker STOP is resolved in reviewed implementation scope: former expected-overflow tests now assert normal containment and no skipTriggerCheck/expectOverflow remains per CC's recorded grep. Scope includes A/B and Toolbar trigger/popup width/position and measured long-list-word wrap, preserving search/selection/focus/Closed/preview/access/calculation behavior. Local A/B section already PASS; combined implementation review complete, owner acceptance still required.

Owner tests: both A/B pickers and Toolbar open/search/select/Close/Escape, long names and list scrolling, IS/EN phone, genuine200% zoom; glance at header widths about768/1024. Limits: full-page simulation screenshots low-resolution/capture artefacts, geometry assertions carry content proof; a pre-existing floating scroll-to-top control overlaps Close in one position/image, not independently resolved here, verify actual interaction. Real device/zoom and wider-page resize defects remain unverified, no whole-site/WCAG claim. No third local review/optional rework triggered. No Git/deploy/config/live/issue mutations. #475 remains open for broader work.
