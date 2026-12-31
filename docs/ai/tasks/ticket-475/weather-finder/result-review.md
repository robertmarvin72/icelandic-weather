# Jonesy result review — #475 Weather Finder width / enlarged text (second lot)

Reviewer: Jonesy. Stage reviewed: CC_COMPLETE, against `approved-prompt-v1.md` (W1–W3). Review round 1 of this deliverable.

## Verdict: REVISE

The main defect (ellipsis-clipped names, Driest single-row layout) is correctly found, shown RED first and fixed minimally, and the desktop non-regression is demonstrated. But CC's own text-only 200% screenshot shows the **"Hide ranking" control protruding past the Finder card's right border**, which W1(a) explicitly required to be contained, and the enlargement checks never measure it (nor the Pro radius/day rows, metric, period or reason lines). One fix condition (R1), the missing measurements (R2) and two report corrections (R3). Nothing else blocks.

## Verified and fine

- **Scope.** Production edits are only `WeatherFinderCard.jsx` (`NameControl` name span `truncate` → `break-words` in both branches; Driest ranked row split into `flex-col` below `sm` / row at `sm+`, same as Calmest/Warmest) and `WeatherFinder.jsx` (mode-tabs row `flex-wrap`). `aria-label`, `title`, `onClick`, arrow, focus ring and the data props are unchanged; no `tabIndex` added; no ranking/display/metric/analytics file touched; `App.jsx` unchanged.
- **W1(b)/W2 RED-first.** `before-fix-console.txt`: 5 of 9 RED, all on self-truncation (`scrollWidth` 314 > `clientWidth` 85–249) of the long Icelandic fixture name, in all three modes including Driest; 4 of 9 already clean and left alone. This is the right check (the element clips itself, which an ancestor-based check cannot see), and nothing was manufactured for the clean cases.
- **W3 desktop.** The 1280px test shows name and metric on one line, metric right-aligned within 20px of the row end, rank-1 order unchanged, in every mode, both before and after.
- **Behaviour.** Real-Tab walk from a known start to a mode button, a result name and a Pro radius control; Enter/Space and touch fire `weather_finder_mode_changed` and `recommendation_destination_clicked` once each; a genuine "0 rain days" is asserted. The existing component suites (130 tests) and the #518 production-build specs are CC's reported results; I did not run them, nor lint/build or the Playwright specs (no app build in my sandbox).
- The fixture is not season-dependent (Finder metrics read raw wind/rain/temperature), as CC confirmed.

## R1 (condition) — "Hide ranking" sticks out of the card at enlarged text

`evidence/text-only-200pct-simulation.png` (root font doubled, 375px): the title wraps into four short lines and "Hide ranking" is drawn from about x255 to x395 while the card's right border is at about x343, i.e. roughly 50px outside the card. The header row (`WeatherFinder.jsx` L225, `flex items-center justify-between gap-3`, Hide button `shrink-0`) has no room for the doubled title plus Hide. This is the same pattern that was fixed in the Best-sites card. The report says the card "still fits" and that title/Hide "never overlap"; neither is the question, W1(a) asked for containment inside the card's border box.

Required: make the title/Hide row wrap (e.g. `flex-wrap`, with the Hide control dropping to its own line when needed), inert at baseline and desktop, no change to the button's behaviour, label or accessible name. Smallest change only.

## R2 (condition) — Measure what W1(a) listed, at the enlargement sizes, RED first

The enlargement tests (640@dsf2 and the text-only simulation) assert only the three mode buttons and the name truncation. W1(a) required, for each required control and text, containment inside the card's border box and the viewport (and no sibling overlap) in every size. Add to the 640@dsf2 and text-only-simulation runs: the title and Hide control, the first row's metric and period line, the unranked reason line, and — with the Pro fixture — every radius and day option (their inner rows are `flex gap-1.5` without wrap, and the simulation test currently runs the Free fixture, so they are not rendered there; at doubled font four radius buttons plus "Unlimited" will very likely not fit in the card's inner width). If a Pro row overflows, wrap it (`flex-wrap`) within the approved surface; do not shrink text. Per W2 order, run the new assertions first on a scratch backup of the pre-R1 state (as done in the Best-sites correction, no Git stash/checkout), keep the failing output in `evidence/`, then fix and keep the GREEN output.

## R3 (condition) — Two statements in the report

1. **"Card/page still fit" at the text-only simulation is not supported by the page-overflow assertion.** The simulation PNG is 601px wide in a 375 CSS-px mobile-emulated context, so the layout viewport expanded because some section of the page overflows at doubled font; `scrollWidth <= innerWidth` then compares against the expanded width and cannot fail. Report the card-bound measurements (R2) as the proof, state that the page-level overflow at the simulation is real and attributed outside this lot (measure with the Finder hidden in the browser only, as the approved prompt describes), and do not present the `innerWidth` comparison as evidence there.
2. **"Mode-tab wrap … unchanged at baseline/375 normal-text screenshots"** is contradicted by `en-375-fit.png`: the Pro fixture shows "Driest" dropped to a second line at 375 EN. No before screenshot supports "unchanged". Restate it as "wraps only when the three buttons do not fit; at 375 EN the third button now sits on a second line", and say what was measured before the fix, or that it was not.

## Notes (not conditions)

- **N1 — evidence crop.** In `en-375-fit.png` the rank-1 long-name row is hidden behind the sticky header; the simulation PNG does show it. Prefer an element screenshot of the card for the 375 images.
- **N2 — very narrow name column at 200%.** The long name breaks mid-word over nine short lines because rank, padding and arrow take most of the row; readable and complete, which is what the lot asked for. Only a note.
- **N3 — stale #461 spec.** CC reports `weather-finder-ticket-461.spec.js` (its own preview config) failing 2/2 because it still expects the pre-#518 ranked "Insufficient data" card, and attributes this to `git log` ordering. I did not verify the history; the explanation is consistent with the code comment in `WeatherFinderCard.jsx`. Owner/Ripley should decide whether to update that spec separately; it is not this lot.
- **N4 — real zoom and device.** Unverified, owner acceptance, as stated.
- **N5 — Scope.** Second lot only; other #475 surfaces remain open. No WCAG claim.

## Limits respected
No stage/commit/push, no real API/analytics/tile calls, no `.env*` opened, `docs/ai/CURRENT.md` untouched.


## Ripley result assessment round 1 — REVISE

Adopt Jonesy's R1–R3. Name reflow and desktop alignment evidence are useful, but enlarged-text header containment and Pro controls were required and are unverified/failed in the screenshot; existing green tests cannot establish acceptance. No independent rerun of those incomplete tests would resolve this gap. Issued approved-prompt-v2.md as a narrow correction within existing authorized surface. Require missing measurements RED first, minimal header/option wrapping only where demonstrated, GREEN evidence and precise report correction including expanded mobile viewport and 375 EN tab-wrap change. No additional code/tests/Git/live actions by Ripley. Next CC: Prompt approved; then Jonesy second result review. #475 remains open; no claim of comprehensive resize/accessibility compliance.

## Jonesy result re-review (round 2) — against approved-prompt-v2.md

**Verdict: PASS.** R1, R2 and R3 are met. No MVP blocker. This is the second result round of this deliverable; the owner checkpoint before a third round is not triggered.

### Verified

- **R1.** `WeatherFinder.jsx`: the title/Hide header row is now `flex flex-wrap items-center justify-between gap-2`; Hide's `onClick`, `aria-expanded`, `aria-controls` and label are unchanged. In CC's `text-only-200pct-simulation.png` (viewed) "Hide ranking" now sits on its own line inside the card, under the wrapped title. The earlier ~50px protrusion is gone.
- **R2 measurement and order.** New `checkEnlargementContainment()` covers title and Hide (plus their mutual overlap), each mode's first row name (not truncated), metric, period line (not Driest), the unranked reason in each mode's own wording, and, with the Pro fixture, every radius and day option plus adjacent-option overlap, at 640@dsf2 (EN and IS) and the text-only simulation (card bound against a fixed 375 design width, not the expandable `innerWidth`). `r2-before-fix-console.txt` is RED on the round-1 source exactly on `text-only-sim-hide` (`right 395.2` vs card `right 343`); the two 640@dsf2 Pro variants were already clean, correctly recorded as already met. `r2-after-fix-console.txt`: full spec 10/10. The simulation test now uses the Pro fixture, and the screenshot shows the radius/day rows, so the loops are not vacuous.
- **Second defect, found by the new checks.** Once Hide was fixed, `text-only-sim-radius-3` ("Unlimited") stuck out; CC wrapped only the radius row (`flex flex-wrap gap-1.5`, `WeatherFinder.jsx` L289) and left the Days row alone because it never failed. In the PNG the four radius buttons stack one per line inside the card and the three day buttons fit on one line.
- **R3.** The report now states that the simulation test's `scrollWidth <= innerWidth` could pass vacuously in the mobile-emulated context, replaces it with an attribution measurement (`documentElement.scrollWidth` 601 both with the Finder present and with it hidden in the browser only, design width 375), so the page-level overflow at that size comes from elsewhere, outside this lot; and it corrects the 375 EN tab-wrap statement (no before measurement taken, none claimed; Driest sits on a second line at 375 EN when the three buttons do not fit). I find both accurate against the logs and screenshots.
- Production surface this round: `WeatherFinder.jsx` only (two more `flex-wrap`s); `WeatherFinderCard.jsx`, ranking/display files and `App.jsx` unchanged since round 1. I did not run the Playwright specs, the 130 jsdom tests, the #518 specs, lint or build; those are CC's reported results (full spec 10/10 twice).

### Notes (not conditions)

- **N1 — Radius RED not saved separately.** The "Unlimited" overflow was seen in an intermediate run after the Hide fix and is documented in the report, but only the Hide failure is in `r2-before-fix-console.txt`. The after-log is GREEN; accepted as honestly reported.
- **N2 — Days row is not wrapped.** Three short options fit at the simulation; at narrower widths combined with doubled text they could overflow. Not measured below 375; leave until a real case shows up.
- **N3 — Baseline phone layout.** At 375 EN with the Pro fixture the third mode button sits on a second line, and in the 200% simulation each mode button and radius option takes its own line. Acceptable (wrap instead of overflow), but worth a glance on a real phone.
- **N4 — Stale #461 spec** (`weather-finder-ticket-461.spec.js`, reported failing 2/2) is still separate and I still did not verify its history.
- **N5 — Real browser zoom, real phone text size, 320px scrolling behavior and the page-level overflow at 200% (from some other section, 601px wide) are unverified or outside this lot.** Owner acceptance. No WCAG claim; #475 stays open.

### Limits respected
No stage/commit/push, no real API/analytics/tile calls, no `.env*` opened, `docs/ai/CURRENT.md` untouched.


## Ripley final assessment — PASS for Weather Finder lot

Accepted Jonesy's second-round PASS against approved v2; inspected actual Finder/Card diff: name wrapping, responsive Driest metric placement, mode/header/radius flex wrapping, unchanged callbacks/labels/data flow. Independently reran 11 focused suites: nine component/App selection suites plus weatherFinderRanking and weatherFinderDisplay — 271 tests PASS. No production edits by Ripley. CC's 10/10 browser run, #518 4/4, lint/build and RED/GREEN measurements remain attributed to CC, Jonesy's screenshot inspection to Jonesy. Ripley did not rerun browser tests or real zoom/device checks.

Implementation review CLOSED for this lot only; #475 remains open. Next owner acceptance: IS/EN phone all three modes, full long names/metric/reason text, show/hide, Pro radius/days and genuine 200% browser zoom. Wrapping into extra lines is intended. Preserve the fixed-375 card checks as evidence, not expanded mobile innerWidth as whole-page fit proof. Known other-section page overflow at simulated 200% (601px both Finder shown/hidden) remains outside this lot and not solved. Root-font simulation leaves 11px period text unchanged; no claim of complete text-only enlargement. Below-375 combined enlargement, real device/zoom and broader page surfaces unverified. Stale #461 e2e failures remain explicit separate test debt; no blanket all-tests-green claim. No WCAG/whole-site certification, Git/deploy/config/live/issue mutations or new review loop.
