# #475 — Travel advisor width and enlarged text — result review

## Jonesy result review (round 1) — against approved-prompt-v1.md

**Verdict: REVISE (R1 real defect missed by the tests, R2 one swallowed assertion).** The four class fixes are small and correct as far as they go, and the render-state inventory and fixtures are good. But the card still visibly overflows at the text-only simulation, in a block the spec never measures, and the green 18/18 therefore does not cover it. This is round 1 of this deliverable.

### Verified

- **Production diff (I diffed against the file I reviewed in the prompt round):** exactly four class edits in `RoutePlannerCard.jsx`: header row `flex-wrap` plus `min-w-0` on the title block; advanced toggle `flex-wrap`, `gap-x-2 gap-y-1`, `min-w-0` on the label span, `shrink-0` on the gear; verdict wrapper `grid grid-cols-1`; verdict heading `break-words`. No other file changed (`RoutePlannerDetailsModal.jsx` and `App.jsx` mtimes unchanged). DOM order is unchanged, so wrapping does not change Tab order.
- **Fixture and invariance:** a pre-edit rendered-facts snapshot is saved and compared after the edit; no verdict literal is hard-coded. The state inventory is accurate. I confirmed `ProLock` is unreachable: `features.js` gives `bestRoutePlanner` `{ tier: "pro", preview: true }` with no `freeDuringExperiment`, so `isFeatureAvailable` returns `preview: true` for every non-Pro user and the `!isPro && !isPreview` branch cannot render.
- **The modal artefact claim is real.** In my own scratch page (isMobile, 375 wide, content 474px wide), a `position:fixed; inset:0` element measures 474px while `document.documentElement.clientWidth` is 375. So skipping the outer modal boundary at that one combined state is justified; the modal's internal layout is still measured.
- Not mine to rerun: the 18/18 spec, 8 files / 160 jsdom tests, lint and build are CC's reported results.

### Conditions

**R1 — The verdict block's content is not measured, and it overflows at the 200% simulation.** `checkAllDescendants` measures the header, the advanced controls, the verdict *heading*, each alternative's name and action, and the explanation toggle. It never measures anything else inside the verdict block (summary, bullets, route-risk line, the escape-suggestion box, the narrative box, the "better days" line, the reasons list, the source note), which the approved prompt required. CC's own screenshot shows the problem. In `evidence/en-375-sim-expanded.png` (311px wide card):
- the escape-suggestion box's destination line ("3 km → Tjaldsvæðið við Jökulsárlón og Breiðamerkursand", `RoutePlannerCard.jsx` ~L1262–1273, `text-sm font-semibold`) runs out of its green box, across the verdict block's border, and is clipped by the card edge: the last word reads "Breiðamerkursan";
- the narrative paragraph inside the white box below it ends with "Breiðamerkursand." sticking out of its box (box right edge about x 237, text to about x 297) and past the verdict block's border (about x 270).

I viewed both areas cropped at full resolution. The cause is the same in both: an unbroken 16-letter word at doubled text inside two nested padded boxes, and the elements have no `min-w-0`/`break-words`. Required: (a) extend the descendant check to every text element in the verdict block, as text-range/self-clip checks plus containment in the block and the card, at 375 IS/EN, 640@dsf2 and the simulation; (b) run it first on the current source and show the RED measurements for the two elements above; (c) fix locally in `RoutePlannerCard.jsx` (wrap/`break-words`/`min-w-0` on those elements only; text and values unchanged); (d) re-save the simulation screenshot after the fix and look at it yourself before reporting. Check the same elements in the Free live-preview card (it shares the verdict block).

**R2 — One assertion is silently swallowed.** In `checkAllDescendants` the adaptive-distance line check ends in `.catch(() => {})`, so a failure there can never fail the test. Make it a normal assertion when the line is present (and record whether it is present in the fixture).

### Notes (not conditions)

- **N1 — Required keyboard/touch evidence is absent.** The approved prompt asked for real Tab to Hide, the advanced toggle, one slider and an alternative's details action, Enter/Space once, an Arrow key on the slider, and the modal's Escape/Close focus return. The spec has none of it and the report only says semantics were not touched. Wrapping keeps DOM order, so the risk is low; Ripley decides whether to require one short keyboard test in round 2.
- **N2 — Only the first RED is shown.** `before-fix-console.txt` has 1 failure (the header count line); the verdict-heading, advanced-toggle and heading-wrap defects are described as found one at a time. `break-words` on the heading was not shown necessary after `grid-cols-1`; it is harmless.
- **N3 — Screenshot order.** The simulation and 375 card screenshots are taken after `checkAllDescendants`, not before, so a failure would leave no image. Move them before the assertions in round 2.
- **N4 — Page-overflow attribution is annotation-only.** The `withSection` / `withSectionHidden` values are not in the report or the log; please quote them. (The 474px figure CC mentions suggests the page overflows at the simulation for some reason; report whether the advisor contributes.)
- **N5 — Still owner-side:** real zoom and phone text-size acceptance, Git, #475 closure.

### Limits respected
No edits by me, no Git, no real API/analytics/tile calls, no `.env*` opened, `docs/ai/CURRENT.md` read only.


## Ripley result assessment round 1 — REVISE

Adopt Jonesy's R1 real nested verdict-text clipping and R2 swallowed adaptive-distance assertion. Existing 18/18 is not full acceptance because required descendants were omitted. Issued approved v2 inside authorized local scope; also request the already-required short normal-viewport keyboard/slider/modal flow and before-assertion screenshots/explicit overflow values from notes N1/N3/N4. No independent rerun of incomplete geometry asserted, no production edits/tests by Ripley. Minimal local RED/GREEN wrap fixes, same rendered verdict/metrics/access, second result review follows. No Git/live/config/issue actions. #475 remains open.

## Jonesy result re-review (round 2) — against approved-prompt-v2.md

**Verdict: PASS.** R1 and R2 are met, the production change since round 1 is two one-line classes, and I confirmed the previously visible overflow is gone in CC's re-saved screenshot. This is the second result round of this deliverable; no third round is needed.

### Verified

- **Production diff:** against the file I reviewed in the prompt round, the full change is six class edits in `RoutePlannerCard.jsx`: the four from round 1 plus `break-words` on the escape-suggestion destination line (L1270) and on the narrative line `<div>` (L1320). Nothing else changed (modal, `App.jsx`, hooks untouched by CC's report and by the staged mtimes I have).
- **R1 scan is generic and non-vacuous.** `checkVerdictBlockTexts` finds every element in the verdict block with a direct non-empty text node at run time (so conditional lines are included when rendered), asserts `scrollWidth <= clientWidth + 1` for non-inline elements, and containment in the block, the card and the viewport, and records which texts were found in an annotation. It runs in `checkAllDescendants` (Pro: 375 IS/EN, 1280, 640@dsf2 IS/EN, simulation) and in the Free live-preview tests. RED first on the round-1 source: `r1-before-fix-console.txt` shows the destination line self-clipped, `scrollWidth 231 vs clientWidth 113`; after fixing it, the narrative line surfaced next (`197 vs 113`), exactly the two elements I found in the screenshot. GREEN: `r1-after-fix-console.txt`, 19/19.
- **Screenshot:** I cropped the re-saved `en-375-sim-expanded.png` at full resolution. The destination line and the narrative line now stay inside their boxes and inside the card; the long word breaks across lines ("Breiðam / erkursan / d" and "Breiðamer / kursand."), which is the intended effect of `break-words` at a 100px column. Mid-word breaks at the extreme simulation are the price of not clipping; readable and complete.
- **R2:** the adaptive-distance assertion is now a normal assertion when the line is present and its presence is recorded; the fixture does not trigger it (the engine does not widen the radius here), so it is "not present", not silently passed.
- **Keyboard evidence (my N1):** one real-keyboard test at 1280: Tab from Hide to the advanced toggle, Enter opens once, Tab to the radius slider, ArrowRight changes it by the existing step and ArrowLeft restores it, Tab to the first alternative's details action, Enter opens the modal, Escape closes it and focus returns to the opening button. I read it in the spec; I did not run it.
- **Screenshots before assertions** (my N3): moved, per CC. The invariance snapshot still matches after both new edits (CC's result).
- Suite counts (19/19 browser, 8 files / 160 jsdom tests, lint, build) are CC's reported results; I did not run them. CC reports one transient "page closed" flake under parallel workers that did not reproduce at reduced workers.

### Notes (not conditions)

- **N1 — Self-clip is not applied to inline elements, and containment is checked against the verdict block, not each element's own sub-box.** A text inside a nested box that overflows only its sub-box but stays within the verdict block would pass unless it is a block element (the self-clip check catches those). Acceptable for MVP; both real defects were caught.
- **N2 — Page-overflow attribution values** (`withSection` / `withSectionHidden`) from my round-1 N4 are still annotation-only and not quoted in the report. Not required.
- **N3 — The modal's outer-boundary skip at the combined isMobile + simulation state remains a documented emulation artefact** (I reproduced that `position:fixed` takes the expanded layout viewport in that emulation); real-device behaviour is owner acceptance.
- **N4 — Still owner-side:** real zoom and phone text-size acceptance, Git, and #475 closure (other surfaces remain: Winter Route, HomeDecisionCard, research pages per the approved prompt).

### Limits respected
No edits by me, no Git, no real API/analytics/tile calls, no `.env*` opened, `docs/ai/CURRENT.md` read only.


## Ripley final assessment — PASS for the bounded advisor lot

Accept Jonesy's second-round PASS. Inspected actual production diff: RoutePlannerCard-only layout classes (header/advanced flex wrap and min widths, constrained verdict grid, word wrap on heading/destination/narrative); no callback/string/engine/access changes in diff. Independently reran eight focused card/modal/hook/date-coverage/summary suites: 160 tests PASS. No production edits by Ripley. CC's 19/19 browser results, rendered-fact invariance snapshot, screenshots, lint/build remain attributed to CC; Jonesy's cropped screenshot inspection and harness reproduction remain attributed to Jonesy. No independent browser/actual-device zoom check by Ripley.

Implementation review CLOSED, not whole #475. Next owner: IS/EN phone and actual200% browser zoom, advanced open/closed sliders, verdict/caution/destination/narrative wrapping, alternatives and details modal Close/Escape. Existing forced simulation click/outer-modal boundary exception is a documented emulation limitation, not full real-device reachability evidence. Adaptive-radius text absent from the fixture is recorded absent; assertion now fails normally when rendered, no swallowed failures. Page overflow attribution remains annotation-only, not claimed resolved or quantitatively verified by Ripley. No further optional work or third review round. No Git/deploy/config/live/issue actions; broader #475 surfaces remain open.
