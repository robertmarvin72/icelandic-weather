# Jonesy result review — #475 Best sites width / enlarged text (first lot)

Reviewer: Jonesy. Stage reviewed: CC_COMPLETE, against `approved-prompt-v1.md` (W1–W5). Review round 1 of this deliverable.

## Verdict: REVISE

The grid fix itself is correct and minimal, and most of W1–W5 is met. But CC's own evidence shows that, after the fix, the card now fits the 375px viewport while the **Score column (and at enlarged text also Distance, names and legend ends) is clipped by the table's `overflow-hidden` wrapper and cannot be reached**. The approved prompt required exactly this to be measured and not left lost ("score values readable/reachable"; "measure descendants against their clipping ancestors"). The spec does not measure it, and the report states the opposite. One condition (R1) plus its measurement (R2) and a report correction (R3). Nothing else blocks.

## Verified and fine

- **W1 attribution and fix surface.** `App.jsx` now has `<div className="min-w-0">` around `ForecastTable` and `min-w-0` added to the existing Top5 wrapper; grid container, `Top5Leaderboard.jsx`, `ScoreLegend.jsx`, `ForecastTable.jsx` untouched. I reproduced the mechanism in Chromium with a minimal grid (implicit `auto` track, nowrap table inside `overflow-x-auto`): original at 375 → document width 1193; with `min-w-0` on the item wrappers → 375, and the nested scroller then scrolls. This matches CC's 451>307 measurement.
- **W2.** `before-fix-console.txt` shows the geometry spec RED on unmodified source (card right 417/419 vs ≤376; forecast inner scroll 451===451) and `after-fix-console.txt` 11/11 GREEN.
- **W3 labeling.** 640@dsf2 labeled emulation, root-font-size run labeled simulation, fixed-px exceptions (`/ 70` 10px, badge 11px) recorded, real zoom reported unverified.
- **W5.** Real Tab walk from a known start to the site button and the shared summary, Enter/Space, event counts unchanged, opened explanation captured by element screenshot (closes #471 N2).
- Existing suites (96 + 76), #470 11/11, #471 4/4, lint and build are CC's reported results; I did not run them (no app build in my sandbox). The #467 flake is the already documented one.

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

## Notes (not conditions)

- **N1 — Desktop side effect.** `ForecastTable`'s card was a direct grid item and stretched to the row height at `md+`; now that it sits in a new wrapper without `h-full` it no longer does (I reproduced this: 634px → 58px in a minimal grid when the other column is taller). This probably looks better (the empty tall white card seen in the #471 desktop screenshot disappears) but it is an unreported desktop change. Owner should glance at it during acceptance; no revert needed.
- **N2** — At 640@dsf2 and elsewhere the fixed scroll-to-top button sits over the Hide-list control / last legend tick. Pre-existing floating element; not in scope.
- **N3** — At 375 the first-row "Best overall this week" badge wraps into a four-line circle. Cosmetic; R1's reflow may improve it.
- **N4** — The `#467` flake and real browser/real-device zoom remain as CC stated: not mine, owner acceptance. No WCAG claim.

## Limits respected
No stage/commit/push, no real API/analytics/tile calls, no `.env*` opened, `docs/ai/CURRENT.md` untouched.


## Ripley final assessment of result round 1 — REVISE

Adopt Jonesy's R1–R3: outer-card fit alone is insufficient while core Score/Distance/name content is clipped; current geometry assertions miss those descendants, so the delivery does not meet the approved phone/enlarged-text acceptance. No independent rerun of inadequate green tests would resolve this evidence gap. No additional code changes or tests by Ripley in this assessment. Issued approved-prompt-v2.md as a narrow corrective contract inside existing authorized scope (retains v1, all protections, minimal grid fix). R2 scroll-fallback measurements must prove reachability via scroll at enlarged text, while baseline 375px requires all columns without scrolling. Report must qualify unsupported before-cause inference and flake causality claims. No new dependency, Git/live/issue mutation or broader redesign. Next CC: Prompt approved; result re-review follows. #475 is not complete.

## Jonesy result re-review (round 2) — against approved-prompt-v2.md

**Verdict: PASS.** R1, R2 and R3 are met. No MVP blocker. This is the second result round of this deliverable; the owner checkpoint before a third round is not triggered.

### Verified

- **R1 (production).** Only `Top5Leaderboard.jsx` changed in this round (the `App.jsx` `min-w-0` wrappers from round 1 are unchanged; `ScoreLegend.jsx` and `ForecastTable.jsx` untouched). Changes: `px-1.5 md:px-3` on all table cells, no fixed `#` column width, name+badge row `flex flex-wrap` with `break-words min-w-0` on the name button, title/Hide-list row `flex-wrap`, the table wrapped in an inner `overflow-x-auto` (kept the outer `overflow-hidden rounded-xl`), and the legend wrapped in a Top5-side arbitrary-selector `flex-wrap` override. Pill text node still the bare integer, row click/`weekly_ranking_site_clicked` handler and the native site button unchanged.
- **Baseline 375 EN, from CC's `en-375-fit.png` (I viewed it):** all four columns are visible with no clipping (`# | Campsite | Distance | Score / 70`), the long name wraps over three lines, the first-row badge sits under the name, the genuine score pills are shown, locked rows show `🔒 Available in Pro` with `—`, the legend runs `Bad … Excellent` with `0 … 70` aligned, and the explanation summary is intact. This is exactly what R1 required.
- **R2 (evidence).** `r2-before-fix-console.txt` shows the new containment checks RED on the reconstructed grid-fix-only state (`375-is-header-distance` and `375-en-header-score` clipped by the nearest overflow ancestor, plus a 640@dsf2 header cell); `r1-correction-after-console.txt` shows the full spec 15/15 GREEN. The helpers walk to the real nearest clipping ancestor and test strict box containment plus horizontal viewport containment, and they demonstrably fail on the defect I reported, so they are not vacuous. Baseline and 640@dsf2 additionally assert the scroller's `scrollWidth <= clientWidth`; the Score pill text is now asserted at 375 IS/EN as an integer shape (a literal would be season-dependent, correctly avoided).
- **Text-only 200% simulation (labeled simulation).** The fallback is the exception v2 permits: Distance and Score are reachable by scrolling the table-only scroller, the legend and Hide list are contained directly and are not exempted. In the PNG (viewed) the legend wraps, Hide list sits inside the card, nothing is cut mid-word, and the table shows the name column because the test had scrolled it.
- **R3.** `cc-report.md` now states first that "nothing became lost or unreachable" was wrong, withdraws the post-fix sibling-attribution inference and states only the observed before/after facts with the remaining attribution marked unresolved, and restates the #467 flake claim more carefully. I find these corrections accurate.
- **My own run.** `Top5Leaderboard.scoreExplain.test.jsx` against the current `Top5Leaderboard.jsx` in my sandbox: 15/15 pass. I did not run the Playwright specs, the other jsdom suites, lint or build (no app build in my sandbox); those results are CC's report (spec 15/15 twice, 96 jsdom tests, #470 15/15, #471 4/4, lint, build).

### Notes (not conditions)

- **N1 — 320px spot check.** In `en-320-fit.png` the Score header and the right edge of the pills touch/cross the scroller edge (`Score / 70` partly cut); the content is still reachable by the inner scroller, there is no scroll cue, and the report claims only that the page fits at 320. 320 was an optional spot check, not an acceptance width.
- **N2 — 200% simulation shows no Score.** At the simulation, Distance and Score are off-screen until the table is scrolled and there is no cue that more columns exist; the PNG was captured after scrolling and shows only the name column. Reachability is proven by assertion, not by picture. This is the exception v2 allows; real browser zoom and real phone text size remain unverified (owner acceptance).
- **N3 — `tabIndex={0}` on the scroller.** It is a Tab stop even when nothing scrolls (all of baseline), with no role or accessible name. Chromium and Firefox already focus overflowing scrollers natively; Safari may not. Acceptable as the permitted keyboard-reachable fallback; if it ever needs refinement, `role="region"` plus a label, or setting the tab stop only while overflowing, is the small follow-up. Existing Tab-walk assertions still pass.
- **N4 — Visible baseline changes on phone.** "Hide list" now sits on its own line under the title at 375 (before: top right), with tight spacing above "Up to date."; the first-row badge is now under the name; cell padding is smaller below `md`. Desktop is unchanged (`md:px-3`). Owner should glance on a real phone.
- **N5 — Legend at enlarged text.** The wrapped label row and tick row wrap independently, so ticks no longer sit under their labels at the simulation size ("Excellent" drops to a second line). Baseline is aligned. Accepted exception.
- **N6 — v2 asked CC to record the desktop forecast-card height change.** `cc-report.md` does not mention it (I confirmed by search). The side effect remains: at `md+` the `ForecastTable` card no longer stretches to the Top5 card's height (it was a direct grid item, now sits in a wrapper without `h-full`; I reproduced 634px → 58px in a minimal grid). Probably an improvement, but Ripley should add the line and the owner glance at desktop.
- **N7 — #467.** CC saw 0–2 failures per run over four reruns, never the same test twice, both signatures already documented. I cannot attribute them. Because this round changed row padding and heights on phone-width rows and #467's flaky case is a phone forced tap on a locked row, the owner should rerun #467 a few times locally during acceptance. Not a blocker for this lot.
- **N8 — Scope.** First lot only: other #475 surfaces, real zoom/device acceptance and any scanner or reader pass remain open, as CC listed. No WCAG claim.

### Limits respected
No stage/commit/push, no real API/analytics/tile calls, no `.env*` opened, `docs/ai/CURRENT.md` untouched.


## Ripley final assessment — PASS for the bounded first lot

Accepted Jonesy's round-2 PASS against approved v2. Inspected the actual App/Top5 production diff: min-width grid wrappers, mobile padding/wrapping, bounded table-only overflow fallback and local legend wrapping; selection/event wiring and score/tier values are not changed. Independently reran seven Top5/ScoreLegend/ScoreExplanation suites: 7 files / 96 tests PASS. No additional production edits by Ripley. Browser 15/15, prior App suites, lint/build and RED/GREEN geometry evidence remain attributed to CC; Jonesy's screenshot review and own 15-test run remain attributed to Jonesy. No fresh browser/device/zoom checks by Ripley.

Implementation review CLOSED for first lot only, not all #475. Owner acceptance: IS/EN at phone width, visible name/distance/score including /70, show/hide and help, real 200% browser zoom with table scrolling where needed, and desktop forecast-card sizing. Added the unreported forecast-card height side effect to cc-report.md. Preserve notes: at 320 some table content needs horizontal scrolling; enlarged-text fallback lacks a visible scroll cue; legend labels/ticks can wrap independently at simulation size; fixed-px text does not double under root-font simulation; extra scroller tab stop lacks a name. These are retained non-blocking limitations within approved v2, not claims of universal resize/accessibility compliance. #467 intermittent failures remain unattributed beyond observed historical signatures; do not claim full green regression/causal exclusion. Real zoom/phone text settings, broader #475 surfaces and scanner/reader remain unverified/outside this lot. No Git/deploy/config/live/issue mutations performed.
