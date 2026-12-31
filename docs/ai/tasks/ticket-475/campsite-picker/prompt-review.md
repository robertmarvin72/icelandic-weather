# #475 — shared CampsitePicker trigger and popup bounds

## Ripley initial prompt v1 — PROMPT_REVIEW

Discussion/review only. Owner explicitly authorized a distinct bounded shared-component correction after the prior A/B lot's W1(b) STOP: fix trigger width and popup bounds, test both CampsiteComparisonSection (A and B) AND Toolbar, keep functionality/access unchanged. This authorization supersedes the prior read/test-only boundary for the shared picker only within this lot. Local A/B section work already has Ripley/Jonesy PASS; preserve it, do not start a third local-section review. #475 overall remains open, #505 and unrelated test debt separate.

### Evidence and source audit

Read workflow/current instructions, site-comparison approved-v2, result-review round2/Ripley final, cc-report STOP packet and actual tests/e2e/site-comparison-width-ticket-475.spec.js. Read CampsitePicker.jsx, its real callers in CampsiteComparisonSection.jsx and Toolbar.jsx, picker focus-return/Closed-site/search tests and Toolbar/preview selection tests. Repo search must confirm callers before editing.

Confirmed defects in prior evidence, reproduce rather than infer: B popup right=653 vs fixed640 at 640@dsf2, simulation popup right=410.5 vs fixed375, and trigger itself overflows its card in simulation. Current trigger: inline-flex whitespace-nowrap, px-4, selected span truncate max-w-[220px], arrow; popup absolute left-anchored w-[360px] max-w-[90vw], p-3, result list max-h-72 overflow-auto. In root-font simulation padding doubles but fixed pixel name cap does not. Mobile innerWidth/vw can expand with unrelated overflowing content; measuring against them alone can falsely pass. Current STOP tests explicitly assert overflow, so their passing status is NOT correctness evidence; they MUST become normal containment regression assertions in this change.

### Minimal outcome and allowed edit surface

Primary production file CampsitePicker.jsx: smallest layout-only trigger max-width/flex/min-width/wrapping treatment and popup width/horizontal anchoring needed to keep within intended available width/viewport. Do not prescribe a specific positioning algorithm before reproduction. Prefer simple existing CSS/layout where sufficient; if geometry positioning is necessary, minimal local code with correct open/reopen/resize/scroll handling and cleanup, no new positioning package/portal framework or global listeners left mounted. Do not base placement solely on already-expanded mobile innerWidth; document coordinate system and use actual viewport boundary consistently. No hard-coded A/B column-specific offsets. Maintain normal desktop popup usability rather than forcing every instance into a narrow column if avoidable. No global overflow-x:hidden, transforms shrinking text or body-width changes to hide defects.

Only if measurements demonstrate essential parent sizing cooperation, permit a minimal local sizing/wrapping class on the PICKER-hosting wrapper in Toolbar.jsx or on A/B selector grid/item wrappers in CampsiteComparisonSection.jsx. Identify exact parent constraint and effect before editing; no unrelated header/settings/forecast/result changes, no parent descendant-selector hacks. STOP if a broader shared page redesign or a new provider/dependency is required. Tests/evidence/report can change as necessary.

Trigger must fit its real parent/card and fixed design viewport, with arrow/Closed marker/focus ring reachable and no overlap with neighboring Toolbar location/settings controls. Preserve deliberate selected-name ellipsis classification: do not widen 220px merely to show every character and recreate overflow. Full selected identity remains available through accessible button name, popup list and A/B results as already designed; keep current generic title/ARIA meaning. A placeholder/Closed-site label must not disappear. If responsive wrapping is chosen keep readable accessible identity; no new title-only help/dialog/tab stop.

Popup is an overlay: may extend beyond the parent card but must fit fixed intended viewport horizontally, remain visible above content, and keep search, list, and Close action reachable. No new clipping ancestor. Long list names/availability status must wrap/fit within popup without horizontal text cutoff; vertical list scrolling is allowed, and first/last items must be reachable after scrolling. At enlargement, search and Close must stay inside popup; do not shrink typography or shorten real IS/EN strings. Avoid vertical repositioning/full-height redesign unless a demonstrated obstruction prevents existing search/list/Close reachability.

### Protected behavior

Keep component API and caller props/ids/default selection unchanged; no siteList[0] fallback when no selection. Keep case-insensitive query/filter semantics/order, query reset ONLY as current selection behavior, active item styling, selected availability/Closed logic and sr-only names, exact onSelectSite callback once per activation. Preserve open/close toggle, outside-mousedown close, Escape/Close/selection focus return, search autofocus, dialog/search accessible names, aria-expanded/haspopup, existing focus-ring and keyboard semantics; do not add focus trapping/modal semantics. No new analytics/storage/fetch/network/provider requests. Toolbar location/settings/PWA actions and A/B Free preview consumption/live results/paid-manual Pro gating/winners/raw weather displays/recommendations unchanged. Calculations, thresholds, ranking and access modules read-only.

### RED first and regression correction

Before production edits, add/convert the existing STOP probes to DESIRED normal containment checks and run against CURRENT unmodified source, preserve exact RED measurements. Split out functional reachability assertions so failure does not suppress screenshots/other measurements. No deleting/blanket skipping known failing cases, no green expected-overflow assertions remaining after fix. Do not mutate Git to reconstruct baseline; record actual test/edit order honestly if scratch snapshots are needed. Include prior failing A/B cases and a Toolbar case, even when Toolbar already clean (record already met, don't manufacture fixes).

Use real homepage with synthetic route-stubbed data and real merged IS/EN strings. Test A picker, B picker and Toolbar picker individually; query and select distinct synthetic items through real controls. Both languages baseline375, normal desktop1280; 640@dsf2 as layout-equivalent emulation, NOT real browser zoom; root-font200% at375 as text-only SIMULATION with computed before/after font assertions and fixed-px exceptions listed. Optional320 spot check, not zoom. No exhaustive Cartesian matrix: representative combinations plus all known failures, ensure both callers actually exercised. Real zoom/phone settings remain owner acceptance unless genuinely done, not fabricated evidence.

For trigger measure rect, arrow/status/label text and focus ring vs parent/card AND fixed configured viewport (not expanded innerWidth); preserved deliberate ellipsis is recorded separately. For popup measure rect vs fixed viewport, search/close/list text vs popup, pairwise overlap and first/last results after scrolling. Capture element screenshots before boundary assertion and full relevant controls; no sticky-header crop hiding test content. Attribute unrelated page overflow with picker closed/hidden only in scratch browser, not global-source workaround. Verify when reopening after site choice and after a representative resize/reflow that stale offsets do not leave it off-screen. If position logic uses scroll listeners, verify actual scroll once rather than inventing a full matrix.

### Focused verification

Real Tab from known previous control to Toolbar picker and comparison A/B triggers, Enter/Space open, search autofocus, Escape/Close return to EXACT originating trigger. Select a result via keyboard/touch and assert exact ID/callback/event counts, not extra focus/selection caused by repositioning. Outside-pointer close behavior unchanged (do not force focus return there if current behavior doesn't). Include Closed synthetic site accessible marker and null/unknown selection regression via existing fixtures, one Free preview and Pro selection smoke to prove no access changes. A/B functional checks and local expanded-hourly containment from previous lot stay normal passing assertions.

Run picker unit/focus-return/Closed-site suites, Toolbar relevant suites, CampsiteComparisonSection/preview/calculation regressions and scoped browser spec(s); targeted lint/build. Need not rerun unrelated weather/geometry/scanner suites. Keep untouched tests unless actual intentional layout structure requires a justified assertion update. No claimed full-site/WCAG/scanner/screen-reader certification. #470 waiver stays.

### Delivery and stopping

Write campsite-picker/cc-report.md with both callers, exact reproduced defects/measurements, already-clean cases, minimal files/why, corrected normal-containment test counts (explicitly state prior expected-defect probes replaced), behavior/data/access invariants, evidence methods and real zoom/device limits. Update site-comparison report/result with a short cross-reference to the shared follow-on evidence without rewriting original STOP history or claiming another agent's verdict. Shared STOP is resolved only after new reviewed evidence, not by changing wording. #475 still has other surfaces pending.

Record actual measured duration if available, otherwise clearly retrospective agent-effort estimate/human unknown; no invented time/payroll. No Git stage/commit/push/deploy/stash/reset/checkout/restore, live/config/SQL/credential changes, external writes/issue closure/subagents or dependencies. Preserve unrelated work. Stop at working bounded behavior and focused checks; review-loop checkpoint applies to this distinct newly authorized deliverable, no optional hardening loop.

CC READY_FOR_CC→CC_IN_PROGRESS→campsite-picker/cc-report.md→CC_COMPLETE; Jonesy campsite-picker/result-review.md; Ripley final. Owner controls Git, production/device/real zoom acceptance and eventual #475 closure.

## Jonesy review

Pending. Append APPROVED/REVISE with actual blockers separated from optional notes; no implementation. Check both-caller scope and feasibility of coordinate/boundary evidence.

## Jonesy review v1

**Verdict: APPROVED** with W1–W3 as conditions (each is a clarification of how to evidence/keep the fix honest, not a redesign) and notes N1–N4. No implementation by me. I read `CampsitePicker.jsx` (204 lines), both callers (`Toolbar.jsx` L149 inside the header right column, `CampsiteComparisonSection.jsx` L543/L554 in `grid grid-cols-1 gap-3 sm:grid-cols-2`) and the current spec. Caller scope is verified from the staged files themselves; CC must still grep the whole repo before editing (my sandbox only holds files I staged, and I got this wrong once before).

### Ripley's claims checked against source

- Trigger: `inline-flex … whitespace-nowrap`, `px-4`, name span `truncate max-w-[220px] inline-flex`, arrow span. Confirmed. At the root-font 200% simulation `px-4` doubles but 220px does not, so the trigger is about 64 + 220 + gap + arrow, wider than the roughly 179px row measured in the A/B lot. Consistent with the documented trigger overflow.
- Popup: `absolute z-[9999] mt-2 w-[360px] max-w-[90vw]` with no `left`/`right`, i.e. it sits at the static position, left edge of the picker wrapper. Confirmed. That explains B right = 653 at 640@dsf2 and 410.5 at the simulation.
- Results list `max-h-72 overflow-auto`, search `w-full`, Close button: as described. Names in the list are in `inline-flex` rows without `min-w-0`/`break-words`, so a long synthetic name is a real candidate for popup text overflow; measure it, do not assume.
- The existing STOP tests assert `dialogRect.right > vw` (spec ~L547), so green today means "defect still there". Ripley's requirement to flip them is correct and necessary.

### Conditions

**W1 — Boundary coordinate system: measured fact, use it.** I checked this in my own scratch page (not the app): with Chromium `isMobile`, 375 wide, 601px of overflowing content, `window.innerWidth` = **601**, but `document.documentElement.clientWidth` = **375** and `90vw` = **337.5**. In a non-mobile 375 viewport all three are 375. So: production code, if it measures, must use `documentElement.clientWidth` (or CSS `vw`), never `window.innerWidth`; the existing `max-w-[90vw]` is therefore not vacuous in the emulation. Tests assert against the fixed design width (375 / 640 / 1280), and the primary picker-bounds measurements should also be run once in a non-`isMobile` context of the same width as a cross-check that no expanded-viewport artefact is involved. State in the report which source each number came from.

**W2 — Heads-up that decides the approach, and a Toolbar-specific hazard.**
- At the 375 text-only simulation neither plain left-anchoring nor plain right-anchoring (`right-0`) can fit a 360px popup inside the viewport: the card is inset and its padding doubles, so left-anchored overshoots to the right (410.5) and right-anchored undershoots to the left. The fix therefore needs **both** a width clamp (at most `clientWidth` minus a margin) **and** a horizontal offset (measured, or an equivalent CSS construct), not just an A/B-column flip. Do not accept a fix that only flips B to `right-0`: it would pass 640@dsf2 and fail the simulation.
- The Toolbar picker sits inside a `backdrop-blur-sm` wrapper (Toolbar L142). `backdrop-filter` makes that wrapper the containing block for `position:fixed` descendants. If CC chooses `position: fixed` (or transforms) it must be measured in the Toolbar case specifically, otherwise it will look right in A/B and be wrong in the header. If CC measures with `getBoundingClientRect` and writes an offset, it must recompute on open, on window resize while open, and clean up its listeners (Ripley already requires this).

**W3 — Tests: replace, do not duplicate, and leave no expected-overflow assertion.**
- Existing spec `tests/e2e/site-comparison-width-ticket-475.spec.js`: the two STOP tests become normal containment assertions (popup `left ≥ 0` and `right ≤ fixed width`, trigger contained, search/list/Close inside the popup), and `skipTriggerCheck` is removed so `checkAllDescendants` checks the triggers at the simulation too. After the change `grep -n "toBeGreaterThan(vw\|expectOverflow\|skipTriggerCheck"` on the spec must come back empty; CC should include that grep result in the report.
- The Toolbar case (trigger plus popup) goes on the same real homepage with the same route stubs, at 375 IS/EN, 1280 and the simulation; it may live in the existing spec or a small new one, but not as a second full matrix. A/B at 640@dsf2 and 375 simulation, IS and EN, with a long synthetic site name and one that is unbroken (no spaces), stay in.
- RED first on the unmodified source: the flipped tests must fail with the known numbers (653 vs 640; 410.5 vs 375; trigger overflow at the simulation). If the Toolbar case is already green, record "already met"; do not invent a fix.

### Notes (not conditions)

- **N1 — Is the name ellipsis real?** `truncate` is applied to a span that is `inline-flex` whose children are flex items; `text-overflow: ellipsis` does not paint on flex items, so the selected name may be a hard clip with no "…" today. That is existing behaviour and Ripley's classification (deliberate, name stays available via accessible name, list and results) still holds. Just record what is actually rendered; if the trigger fix needs `min-w-0`/`max-w-full` on that span, keep the accessible name and the Closed marker intact.
- **N2 — Toolbar at desktop is probably clean; at 375 it is not known.** The picker is a flex item in a wrapping row next to the "My location" button, so the realistic risks are the popup near the right edge and the trigger plus neighbour at the simulation, not 1280.
- **N3 — Behaviour regression surface is small and already covered** by the picker focus-return, Closed-site and Toolbar suites that Ripley lists. Focus return on Escape/Close/pick and outside-mousedown (no refocus) must stay as they are; a repositioning effect must not call `focus()` or change `q`/selection.
- **N4 — Review loop.** This is a distinct, newly authorized deliverable, so its first result review is round 1. Real zoom and phone acceptance stay with the owner, and #475 stays open.

### Limits respected
No edits, no Git, no real API/analytics/tile calls, no `.env*` opened, `docs/ai/CURRENT.md` read only.
