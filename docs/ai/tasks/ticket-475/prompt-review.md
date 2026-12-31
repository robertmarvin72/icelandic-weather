# #475 — first bounded lot: Best sites width and enlarged text

## Ripley prompt v1 — PROMPT_REVIEW

Discussion/review only. Jonesy appends APPROVED or REVISE. No implementation until an approved-prompt-vN.md is referenced by CURRENT at READY_FOR_CC. Owner explicitly authorizes this first lot: fix width/text enlargement in Best sites on IS/EN and phone, with unchanged scoring/ranking/recommendations/access. #475 is broader than this lot; do not claim whole-site completion.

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

## Jonesy review

Pending. Append APPROVED / REVISE, separating demonstrated MVP blockers from optional notes. Check feasibility of enlargement evidence and that scope stays limited to Best sites plus necessary immediate sizing ancestor. No implementation during prompt review.

## Jonesy review v1

**Verdict: APPROVED, with binding conditions W1–W5.** The scope (Best sites plus its necessary immediate sizing ancestor), the protected behaviours (#467 button/row click, #470 ring, #471 disclosure, scores/order/legend/access) and the "reproduce first, smallest fix" order are right. Nothing below widens the lot; W1–W5 only fix points where the prompt, as written, would send CC down a wrong or impractical path. Everything else is optional.

### What I checked against source

- `App.jsx` L553: the Best-sites card and `ForecastTable` are the two children of ONE `<div className="grid gap-4 md:grid-cols-2">`. Below `md` (768px) there is no column template, so the single implicit track is `auto`: it grows to the largest min-content of its items and the other item stretches to it. Only `md:` uses `minmax(0,1fr)`. Grid items also keep `min-width:auto`.
- `ForecastTable.jsx` L293–295: a 7-day `whitespace-nowrap` table inside `overflow-x-auto`. A nested scroll container still contributes its full min-content to the parent track (only the grid item itself being a scroll container zeroes the automatic minimum), so this sibling can set the track width. The Best-sites root (`.card p-4`) and the chip `max-w-[60%]` + `truncate` are other candidates. I have NOT established which one it is, and I am not predetermining it: the #446 and #471 phone screenshots show the card only moderately wider than the viewport.
- `Top5Leaderboard` is rendered only from `App.jsx` (plus tests), so the "immediate ancestor" is exactly the grid container and the two grid-item wrappers (one is `order-first md:order-last`).
- `ScoreLegend.jsx`: `flex justify-between` rows of five unwrapped labels, `text-[0.7rem]` / `text-[0.65rem]`. They shrink with rem but cannot wrap, so at enlarged text they can collide even when the card fits.
- Relevant to evidence: 200% browser zoom on a 1280px desktop window gives a 640 CSS-px viewport, which is below `md`, so desktop at 200% takes the SAME single-column path as a phone.

### Binding conditions

**W1 — Attribute the width before editing, including the sibling.** The "exact element/intrinsic minimum causing expansion" must be measured with the ForecastTable grid item in the comparison (e.g. each grid item's min-content width, the track width, and the card rect with the sibling temporarily `display:none` in the scratch/browser session, not in source). Record which item sets the track. Allowed fix surface: Top5Leaderboard.jsx and, in `App.jsx`, only the grid container and the two item wrappers (e.g. `grid-cols-1` / `min-w-0`). If the demonstrated cause is the ForecastTable's own content and a fix needs changes INSIDE ForecastTable (or the grid-level change makes the forecast table unreachable), stop and ask the owner; do not edit it in this lot. If the fix is grid-level, show the forecast table's own horizontal scroll still works inside its card (its data reachable; no whole-page panning), because that is a side effect on a surface outside the lot.

**W2 — Write the geometry check first and show it RED on the original.** No Git mutation is allowed, so the "regression test fails on original overflow" requirement can only be met by order: write the Chromium geometry spec, run it against the unmodified source and record the failing measurements (card rect vs column vs viewport; `documentElement.scrollWidth` vs `innerWidth`), then fix, then show GREEN. Keep the before output in the evidence folder. A test that was only ever run after the fix does not count as a regression test.

**W3 — Enlargement evidence: use the right equivalence and label it.** The prompt's "a second narrow viewport alone is NOT 200% enlargement" is correct for text-only zoom but would, read literally, make the layout-equivalent of real browser zoom unprovable in headless Chromium (Playwright cannot set page zoom). Accepted method, nothing new to build:
  1. **Emulated browser zoom 200%**: viewport of half the window width at `deviceScaleFactor: 2` (1280→640; also 375→ the 320 spot check is NOT zoom, label it a narrow-viewport check). Label it "layout-equivalent emulation, not real browser zoom".
  2. **Text-only simulation**: at the 375 viewport set the root font size to 200% (rem scales), assert representative computed sizes before/after, and list the fixed-px text that does NOT double (the `/ 70` span is `text-[10px]`, the badge is `text-[11px]`). Label it "simulation".
  3. **Real browser zoom / real phone text size**: unverified by CC unless genuinely done; report it as unverified and leave it to the owner's acceptance step. Do not claim PASS for it.

**W4 — Measure overlap and attribute to the right ancestor, not only the card.** For the listed elements measure both the card/viewport bounds AND pairwise overlap where siblings sit on one line: the five legend labels (and the five ticks) must not overlap each other, nor may the header/"Fela lista" controls overlap the title, at 375 IS/EN, 640@dsf2 and the text-only simulation. Prefer wrap/stack on the legend rows if they collide. Also compare `documentElement.scrollWidth` with the card hidden, so any remaining page overflow from OTHER sections (WeatherFinder, map, etc.) is reported as a note outside this lot rather than failing the card.

**W5 — Keyboard proof and explanation capture, concretely.** The keyboard check must reach the site button and the shared summary through real Tab presses from a known start (e.g. focus the previous control programmatically ONCE, then Tab; or Tab from the ranking's hide button), not `.focus()` on the target. After Tab, assert the focused element is the target and that its ring box is inside the card and viewport. The #471 notes already document that a wheel scroll suppresses `:focus-visible` until a key press; reuse that helper. Capture the OPENED explanation fully (element screenshot or scroll into view), since the #471 IS shot cut it off at the fold.

### Optional notes (not conditions)

- Free vs Pro fixtures: one locked-row case is enough for the width check; the long realistic names matter more than the tier.
- `scrollWidth <= clientWidth` inside a too-wide card proves nothing; I would not keep it as an assertion in this spec except as an addition to the card/viewport check.
- Do not change the `md` breakpoint; if the fix is `grid-cols-1` it is invisible at `md+`.
- Duration: a retrospective estimate is fine, as Ripley wrote.

If CC hits the W1 stop condition, or the minimal fix needs more than the grid container, the two wrappers and Top5Leaderboard.jsx, report back to the owner before continuing.
