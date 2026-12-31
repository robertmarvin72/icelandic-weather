# #475 — approved corrective implementation prompt v2

Ripley result assessment: REVISE, adopting Jonesy's result review R1–R3. This is a bounded correction within the already owner-authorized first lot, not scope expansion or a new feature. The immutable v1 contract remains below; this corrective section takes precedence. No new prompt-review gate is introduced because the fixes are explicitly required by the existing accepted criteria and Jonesy's result review.

Keep the minimal App grid-wrapper fix. Do not call this lot PASS until all required table information is reachable and the actual clipping regression is demonstrated RED then GREEN. Owner has not accepted this implementation. Preserve current working changes, no Git mutation or live services.

## Required corrective scope — R1–R3

## R1 (condition) — Score column is clipped after the fix at 375, and more at enlarged text

Evidence from CC's own PNGs (viewed by me):

- `en-375-fit.png` (EN, 375px, long-name fixture): the table header reads `# | Campsite | Distance`; **there is no Score header and no score pill in any row**. The table sits inside `div.overflow-hidden.rounded-xl` (`Top5Leaderboard.jsx` L303), which now has the real card width (343px) instead of the old ~417px, so the fourth column is cut off with no scroll. Before the fix the over-wide card happened to leave room for it. Score is the core value of this card.
- `text-only-200pct-simulation.png` (375px, root font doubled): header shows only `# | Campsite`; names are cut ("Breiðamerku…"), locked rows read "Availabl…", legend ends "Excell" with labels touching ("BadPoorFairGoodExcell"), and the "Hide list" control extends past the card's right border (card edge ≈ x342, control to ≈ x370). Distance and Score are gone.
- The report says nothing required "became lost or unreachable" and lists only title, Hide list and summary. The table columns, legend end label and Hide-list-within-card were never measured, and `toBeVisible` does not detect clipping by an overflow-hidden ancestor.

Required: at 375px IS and EN (the baseline acceptance widths) with the existing long-name fixture, every column header and value in the table (`#`, name, Distance, Score incl. `/ 70` and the zero pill) must be visible without any horizontal panning or inner scroll. Use the smallest reflow that does it, within the approved surface (Top5Leaderboard.jsx plus the existing wrappers), e.g. let the name cell wrap/break long words (`min-w-0`, `break-words`), keep the badge from forcing width, trim cell padding below `md`. Do not hide a column, shorten translations or shrink text. For the text-only 200% simulation only, if full reflow is concretely unavoidable, a table-only inner horizontal scroll (replacing `overflow-hidden` on that one wrapper with `overflow-x-auto`) is acceptable if documented, the scroller is reachable by keyboard, and no content is simply cut; "Hide list" must stay inside the card either way (wrap/stack it).

## R2 (condition) — Measure descendants against clipping ancestors, RED first

Add to the spec a check that, for the header cells, each row's cells (names, Distance, Score pill, the `/ 70` span, the first-row badge), the legend's first/last label and tick, and the Hide-list control, each element's rect lies inside the rect of its nearest clipping ancestor (the `overflow-hidden`/`auto` wrapper, or the card for the header controls) and inside the viewport. Run it at IS and EN 375, 640@dsf2 and the text-only simulation. Per W2, run it first on the current code and keep the failing output (it should fail now on the Score column), then fix, then keep the GREEN output in `evidence/`. Also assert the Score pill text for at least one real row, not only at 1280px (the current Pro "0" assertion runs at desktop only). I did not see an IS 375 screenshot; IS must be covered by this measurement.

## R3 (condition) — Correct the report

Update `cc-report.md` to state the measured result: card fits; table columns status before/after R1; which enlargement checks passed and which required an inner scroll. Remove or qualify "nothing required became lost or unreachable".


## Measurement clarification

At baseline 375px IS and EN, every required column/value must fit with no inner horizontal scrolling, including long name/badge, Distance, Score, /70 and zero. Do not merely verify outer card width. Text ranges must not be clipped even if their parent td fits. At the text-only 200% simulation, a narrowly justified keyboard-accessible TABLE-ONLY scroll fallback is permitted by R1. In that case R2 means demonstrate all content reachable after appropriate scroll positions, not require all scrollable columns to fit simultaneously; report this exception explicitly. Keep legend and Hide-list control within card/viewport without clipping/overlap, outside any table-only scrolling if needed. No hidden column, shrunk font, shortened translation or global overflow suppression. No changes inside ForecastTable or ScoreLegend without the existing STOP rule; use the allowed Top5 layout surface.

R3 also corrects attribution overclaims: equal sibling-visible/hidden measurements AFTER min-w-0 cannot prove which item caused the BEFORE expansion. State the directly observed before/after facts and any unresolved attribution, without inventing measurements. A non-deterministic failure does not by itself prove a change is unrelated; report #467 failure evidence as attributed/history and avoid claiming all regressions must be deterministic.

## Handoff and validation

CC sets CC_IN_PROGRESS, extends the real-browser descendant/clipping checks first and saves the failing output on the CURRENT grid-only fix (no reverting source/Git). Implement R1, run same checks GREEN and relevant focused regression/lint/build; append a clearly labeled correction section to cc-report.md preserving historical measurements, marking superseded conclusions. Record desktop forecast-card height change as a known side effect for owner glance, no unnecessary revert. Report real zoom/device unverified as before. CC_COMPLETE → Jonesy result re-review → Ripley. Existing review is REVISE; do not overwrite it. This is the second result round; follow the workflow checkpoint before a third if concrete blockers remain. #475 stays open after this first lot.

---
## Original approved v1 scope, preserved as the baseline contract

# #475 — first bounded lot: Best sites width and enlarged text

## Approved implementation prompt v1

Approved by Jonesy review v1 with binding W1–W5 incorporated below. Executable only when this contract is referenced by CURRENT at READY_FOR_CC. Owner explicitly authorizes this first lot: fix width/text enlargement in Best sites on IS/EN and phone, with unchanged scoring/ranking/recommendations/access. #475 is broader than this lot; do not claim whole-site completion.

### Context and source audit

Read current workflow and applicable instructions; #475 and current Top5Leaderboard.jsx, its immediate App.jsx grid/container, ScoreLegend.jsx, relevant local CSS, real merged IS/EN translations and existing Top5/ScoreLegend tests. Read ticket-471/result-review.md N1–N3 and its final addendum, and the actual score-explanation-ticket-471 browser spec. #471 is committed/pushed and owner accepted production/phone/ISEN; retain its visible /70, bare integer pills, truthful shared native explanation and header top alignment. #433 is accepted; don't touch admin/payments. #505 remains open pending Dec31 comparison; recent Thorshofn CI test split is separate existing work, do not change it.

Known source observations to verify, not predetermined root cause: App.jsx uses grid gap-4 md:grid-cols-2 around the ranking/forecast region; Top5 root .card uses p-4; heading/hide button uses flex with shrink-0; distance hint/location chip uses a flex row with a truncated inner span; table/legend is inside overflow-hidden. Long site name plus first-row badge shares a flex row. Intrinsic grid/flex/table sizing may push the whole card wider than its containing viewport. Jonesy #471 observed pre-existing IS overflow at 375px: heading controls, location chip, legend end and explanation border ran beyond the screen. The old scrollWidth<=clientWidth checks inside a too-wide card were insufficient.

### Reproduce first, then smallest fix

1. Reproduce with deterministic synthetic data and real IS/EN strings in the real homepage, not an isolated artificial container. Capture BEFORE card/parent/viewport bounds and identify the exact element/intrinsic minimum causing expansion. Include long realistic campsite names, first-row badge, location enabled/disabled label, nonempty distances, genuine zero and regular scores, open and closed ranking/help. Keep fixtures small. Inspect Free vs Pro row presentation without unlocking anything.
2. Apply minimal layout/CSS changes to Top5 and only its necessary immediate sizing ancestor (e.g. min-width constraints, wrapping, flexible stacking or table sizing if demonstrated). Preserve content and actions. Keep desktop two-column behavior where it fits. Do not redesign all tables, globally change typography, change breakpoints across the site or alter forecast/advisor layout unnecessarily.
3. Card must fit its available column/phone viewport; all header controls, site names, distance/score labels and values, /70 reference, ordered legend labels/ticks and opened explanation must be readable/reachable. Prefer wrapping/stacking/reflow; don't hide necessary columns, shorten real translations, shrink text to force fit, or conceal overflow with global overflow-x:hidden/clipping. Long names must remain available without hover. Do not move overflow into an inaccessible off-screen ancestor. If a data-table-only horizontal scroll is concretely unavoidable at enlarged text, document the smallest accessible alternative and have Jonesy assess it; the whole page/card/help must not need horizontal panning. No new tooltip/modal library.
4. Preserve #467 native site button behavior and row click: one selection and one existing weekly_ranking_site_clicked event; toggling help/hide still performs only its intended action. Keep #470 focus-ring visible without clipping and #471 native keyboard/touch disclosure. Do not add nested interactive controls or tab stops to static text.
5. Preserve score values/order/tie-breaks, score styles/thresholds, legend 0→15→30→50→70 order/color/guide meaning, /70 header alignment, unchanged model/copy meaning and all recommendation/access semantics. Free locked scores/site details remain hidden; effective paid/manual Pro unaffected. No analytics/storage/network/API/auth/payment/forecast/cache changes.

### Enlargement: proof must describe the actual method

Test baseline 375 CSS-px phone width for IS and EN and a normal desktop width; include a 320px spot check if cheap with the same fixture. Separately verify 200% enlargement of text in the scoped card. Browser zoom (200%) is acceptable actual user-facing resize evidence if genuinely set and recorded; report resulting viewport/reflow and distinguish it from text-only zoom. A second narrow viewport alone is NOT 200% enlargement. CSS zoom/transform or deviceScaleFactor alone is NOT proof of browser or text-only zoom. If using a controlled text-only harness, document exactly which rendered text sizes actually double (including fixed px labels), assert representative computed sizes, and explicitly label it simulation, not real browser zoom. Do not silently claim one type proves another. Prefer one real user-facing 200% browser check plus inexpensive deterministic layout automation. Report any unavailable real zoom/text-only evidence as unverified, not PASS. Jonesy should flag an impractical method before implementation, not require a new automation framework.

### Focused validation and acceptance

- Real browser BEFORE/AFTER evidence must detect the original failure: root card rect lies within its column and document viewport, document horizontal scroll does not increase from this card; measure important descendants' text/control bounds against BOTH their clipping ancestors and viewport/card bounds. Self scrollWidth equality alone is insufficient. At 200%, no required control/text becomes lost or unreachable; vertical scrolling/wrapping is fine. Capture opened explanation text fully (scroll or element/full-page screenshot), not just its top edge.
- Use real merged translations, not t=key. IS/EN, one Free fixture with locked rows and one Pro fixture with long realistic content/zero. Measure ranking header, hide control, distance hint, first-row name/badge, /70, legend end labels/ticks, open explanation; empty/loading/collapsed state smoke only, not a combinatorial matrix.
- Real Chromium keyboard: Tab into the existing site action and shared summary without programmatic focus as the only navigation proof; Enter/Space toggle; visible focus is not clipped; touch opens/closes. Assert unchanged selection/event count and no selection on help toggle. Stub APIs, OSM tiles, telemetry, fonts and other external requests before navigation; synthetic data only, no live analytics/events. Reuse local fixtures/spec patterns; no unbounded route matrices or full scanner/screen-reader/device suite. #470 waiver remains in force.
- Run focused existing Top5/ScoreLegend/ScoreExplanation tests and narrowly necessary App layout tests, targeted lint, build. Add only meaningful regression tests that fail on original overflow/layout, don't mirror class names alone. Keep existing semantic/analytics/access assertions; update a structural assertion only if legitimate scoped markup changes require it and explain why. No full geometry/coverage run needed.
- Report already-met vs corrected requirements, actual reproduction/measurements, production files changed and why, unchanged numerical/tier/event evidence. Separate CC vs reviewer vs owner evidence and real zoom vs simulation. No WCAG/full-site certification claim.

### Delivery and stop

Write docs/ai/tasks/ticket-475/cc-report.md plus small synthetic evidence artifacts. Explicitly list remaining #475 surfaces outside Best sites and any known enlarged-text limits; first lot alone does not close #475. Record actual measured duration if available, otherwise clearly retrospective agent-effort estimate and human time unknown; no invented timesheet/payroll entries.

No new dependency/framework, global scoring/rank/advice/access change, feature removal, provider/API requests, production/config/settings mutation, Git stage/commit/push/deploy/stash/reset/checkout/restore, external writes, issue closure or subagents. Read-only Git/scratch permitted; preserve existing working changes. STOP for owner if fixing the demonstrated width requires broader page redesign or changes to protected behavior. Optional adjacent issues are notes, not automatic work/review blockers. Stop when scoped requested behavior and focused checks pass; follow review-loop limits.

CC: CURRENT READY_FOR_CC → CC_IN_PROGRESS → report → CC_COMPLETE. Jonesy reviews result-review.md; Ripley final. Owner controls Git, production acceptance and eventual issue closure.


## Incorporated binding conditions W1–W5

These conditions take precedence over less specific wording above, particularly enlargement evidence: CC may complete the bounded implementation review using the explicitly labeled emulations in W3; genuine browser zoom/phone text resizing remains unverified until owner acceptance, not a requirement to build new automation. Root-font simulation does not prove all text doubled; fixed-px exceptions must be listed. No full-site or WCAG certification.


**W1 — Attribute the width before editing, including the sibling.** The "exact element/intrinsic minimum causing expansion" must be measured with the ForecastTable grid item in the comparison (e.g. each grid item's min-content width, the track width, and the card rect with the sibling temporarily `display:none` in the scratch/browser session, not in source). Record which item sets the track. Allowed fix surface: Top5Leaderboard.jsx and, in `App.jsx`, only the grid container and the two item wrappers (e.g. `grid-cols-1` / `min-w-0`). If the demonstrated cause is the ForecastTable's own content and a fix needs changes INSIDE ForecastTable (or the grid-level change makes the forecast table unreachable), stop and ask the owner; do not edit it in this lot. If the fix is grid-level, show the forecast table's own horizontal scroll still works inside its card (its data reachable; no whole-page panning), because that is a side effect on a surface outside the lot.

**W2 — Write the geometry check first and show it RED on the original.** No Git mutation is allowed, so the "regression test fails on original overflow" requirement can only be met by order: write the Chromium geometry spec, run it against the unmodified source and record the failing measurements (card rect vs column vs viewport; `documentElement.scrollWidth` vs `innerWidth`), then fix, then show GREEN. Keep the before output in the evidence folder. A test that was only ever run after the fix does not count as a regression test.

**W3 — Enlargement evidence: use the right equivalence and label it.** The prompt's "a second narrow viewport alone is NOT 200% enlargement" is correct for text-only zoom but would, read literally, make the layout-equivalent of real browser zoom unprovable in headless Chromium (Playwright cannot set page zoom). Accepted method, nothing new to build:
  1. **Emulated browser zoom 200%**: viewport of half the window width at `deviceScaleFactor: 2` (1280→640; also 375→ the 320 spot check is NOT zoom, label it a narrow-viewport check). Label it "layout-equivalent emulation, not real browser zoom".
  2. **Text-only simulation**: at the 375 viewport set the root font size to 200% (rem scales), assert representative computed sizes before/after, and list the fixed-px text that does NOT double (the `/ 70` span is `text-[10px]`, the badge is `text-[11px]`). Label it "simulation".
  3. **Real browser zoom / real phone text size**: unverified by CC unless genuinely done; report it as unverified and leave it to the owner's acceptance step. Do not claim PASS for it.

**W4 — Measure overlap and attribute to the right ancestor, not only the card.** For the listed elements measure both the card/viewport bounds AND pairwise overlap where siblings sit on one line: the five legend labels (and the five ticks) must not overlap each other, nor may the header/"Fela lista" controls overlap the title, at 375 IS/EN, 640@dsf2 and the text-only simulation. Prefer wrap/stack on the legend rows if they collide. Also compare `documentElement.scrollWidth` with the card hidden, so any remaining page overflow from OTHER sections (WeatherFinder, map, etc.) is reported as a note outside this lot rather than failing the card.

**W5 — Keyboard proof and explanation capture, concretely.** The keyboard check must reach the site button and the shared summary through real Tab presses from a known start (e.g. focus the previous control programmatically ONCE, then Tab; or Tab from the ranking's hide button), not `.focus()` on the target. After Tab, assert the focused element is the target and that its ring box is inside the card and viewport. The #471 notes already document that a wheel scroll suppresses `:focus-visible` until a key press; reuse that helper. Capture the OPENED explanation fully (element screenshot or scroll into view), since the #471 IS shot cut it off at the fold.


## Scope clarification and handoff

Production edit surface is Top5Leaderboard.jsx plus only App.jsx grid container and its two item wrappers. W4 legend wrapping, if necessary, must use narrowly scoped layout treatment from the allowed Top5 wrapper without changing legend values/order/meaning or broad global styles. If this cannot be done correctly inside the allowed surface, report the minimal extra file/change and STOP before expanding; do not silently edit ScoreLegend or ForecastTable. Tests/evidence/report files may be added as required. Preserve unrelated CI changes.

CC READY_FOR_CC → CC_IN_PROGRESS; write the geometry regression and show RED before touching production source, attribute the intrinsic sizing cause including the forecast sibling, apply smallest fix, verify GREEN plus preserved interaction/access and sibling scrolling, then write cc-report.md and set CC_COMPLETE. Jonesy reviews result-review.md; Ripley final. Owner controls real zoom/production acceptance, Git and eventual issue closure. This first lot does not close all of #475. No second prompt review needed inside this approved scope.
