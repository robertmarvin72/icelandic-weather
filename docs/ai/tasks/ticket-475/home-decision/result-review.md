# #475 — Homepage decision card (HomeDecisionCard) width and enlarged text — result review

## Jonesy result review (round 1) — against approved-prompt-v1.md

**Verdict: REVISE (R1 unmeasured text overflows at the 200% simulation, R2 evidence images are truncated and mis-described).** The table work is good and I confirm it. But the geometry spec measures only the table cells, and CC's own screenshot shows the card's body text painting out of its content column. This is round 1 of this deliverable.

### Verified

- **Production diff:** against the file I reviewed in the prompt round, exactly five one-line class edits in `HomeDecisionCard.jsx`: both site header `<th>` `truncate` → `break-words`, and `break-words` added to the row-label `<th>` and both value `<td>`. Nothing else changed in that file; CC reports no other production file touched.
- **W1 handled as asked.** The spec measures every label, the six value cells and the headers against their own cell using the painted text range (`Range.getBoundingClientRect`), plus overlap along each row. The current site's header identity is asserted not ellipsized, with the reason documented. RED on the unmodified source: 5 failures, header `scrollWidth 228 vs clientWidth 96` at 375 IS/EN, `228 vs 184` at 640@dsf2, `457 vs 67` at the simulation; the row-label overflow (`"Average daily high"` 195px in a 176px cell) surfaced next. GREEN 14/14.
- **W2 handled as asked.** All five states are reached by real wiring, including the stale-pairing state (a delayed forecast response after switching sites). I looked at the stale-pairing and table-only images: the "updating" header wraps and the current-side cells are dashes.
- **Behaviour:** the pre-edit rendered-facts snapshot is compared after the edit (title, body, candidate, caption, nine table texts); real Tab reaches the candidate CTA and Enter fires its callback once; a touch tap works. I read the keyboard and touch tests; I did not run them. The #516 production-build spec (5/5), the 6 files / 203 jsdom tests, lint and build are CC's reported results.

### Conditions

**R1 — Everything outside the table is unmeasured, and one element visibly overflows.** `checkTableCells` is the only geometry check in the matrix tests; the title, body, pain line, candidate name, distance and comfort pills, caption, qualifier and the CTA are measured nowhere except the Free CTA at 375 (`assertContained` is used once, in the Free test). The approved prompt required text-range/self-overflow for heading, body, caution, candidate, distance and improvement labels, caption, qualifier and each CTA. CC's own `evidence/en-375-sim-full.png` (311px card) shows what that misses: the body sentence "Better weather is likely at Tjaldsvæðið við Jökulsárlón og **Breiðamerkursand** over the next few days…" ends its fourth line at about x 300, while the content column (card padding doubles to 32px) ends at about x 279. I cropped it at full resolution: the unbroken word paints about 20px into the card's right padding and stops 11px short of the card border. The card has no overflow rule, so a slightly longer word would paint outside the card. The body `<div>` (and the title, pain line and candidate-name span) have no `break-words`. Required: (a) extend the check to every text element in the card's content column (a generic scan of elements with direct text, as in the advisor lot, is the cheapest way), comparing each painted text range with the content column and the card, plus self-clip for block elements and containment for the CTA text; run it at 375 IS/EN, 640@dsf2 and the simulation, and in the Free locked and stale states; (b) run it first on the current source and quote the RED for the body line; (c) fix locally in `HomeDecisionCard.jsx` (`break-words` on the affected elements; text unchanged); (d) re-save the images and look at them.

**R2 — Two of the "full card" screenshots are not full, and the report says they are.** The report lists `is-375-full.png`, `en-375-full.png` and `en-375-sim-full.png` as "full card, every required size". `is-375-full.png` is 343×558 and ends at the table's header row (no data rows, no CTA); `en-375-sim-full.png` is 311×2332 and ends at "~6 km as the crow flies", before the table and the CTA. `table-only-sim.png` shows the rows, but the sticky page header overlays its top and hides the first lines of the site names. Re-capture so the whole card, table rows and CTA included, is visible at 375 IS/EN and the simulation (for example scroll the card clear of the sticky header and stitch two captures, or capture the card in two clips), or state the actual capture limitation in the report instead of calling them full.

### Notes (not conditions)

- **N1 — Mid-word breaks in the narrow label column at the simulation.** In `table-only-sim.png` the row labels break inside short words ("Win / d", "Aver / age"), because the three columns get equal thirds of about 200px. Nothing is lost or overlapped; a wider label column would read better, but that is polish and not required.
- **N2 — Candidate header** now also wraps (both headers share the class); its full name remains in the candidate line above the table, so no identity is lost either way.
- **N3 — The `.catch(() => {})` calls in the spec** (the "Later" dismissal and two `waitFor`/focus probes) wrap waits, not geometry assertions; I found no swallowed geometry assertion.
- **N4 — Still owner-side:** real zoom and phone text-size acceptance, Git, and the #475 scope/closure assessment that follows this lot.

### Limits respected
No edits by me, no Git, no real API/analytics/tile calls, no `.env*` opened, `docs/ai/CURRENT.md` read only.


## Ripley result assessment round 1 — REVISE

Adopt Jonesy's R1 missing outside-table geometry/body-word overflow and R2 mislabeled/cropped full-card evidence. Table fixes valid, but current14/14 cannot prove the full previously authorized card inventory. Issued approved v2 for direct-text scan/local wrapping and honest complete-or-segmented evidence; no new scope. No independent rerun of incomplete tests claimed, no production edits/tests/Git/live actions by Ripley. Next CC Prompt approved, second result review. Preserve actual decision/metrics/tier/CTA invariance and prior table checks. #475 remains open; scope/closure assessment follows owner acceptance, no automatic further lots.

## Jonesy result re-review (round 2) — against approved-prompt-v2.md

**Verdict: PASS.** R1 and R2 are met; the production change since round 1 is one class. This is the second result round of this deliverable; no third round is needed.

### Verified

- **Production diff:** against the file I reviewed in the prompt round, the whole lot is six one-line class edits in `HomeDecisionCard.jsx`: round 1's five plus `break-words` on the body `<div>` (`mt-1.5 break-words text-sm opacity-90`). No other production file is reported or visible as changed.
- **R1 scan is generic and non-vacuous.** `checkOutsideTableTexts` walks every element in the content column (`div.min-w-0.flex-1`) with a direct text node (skipping `thead`/`tbody`, which have their own per-cell checks, and `sr-only`), and asserts self-clip (`scrollWidth <= clientWidth + 1`, skipped for computed-inline elements) and that the painted text range stays inside the content column and the card. It covers the badge, title, body, pain line, candidate name, distance, each comfort pill, the caption, the qualifier and the CTAs, and is called at 375 IS/EN, 640@dsf2 IS/EN, the simulation, the Free locked IS/EN states and the stale-pairing state. RED first on the round-1 source: exactly one failure, the body line `scrollWidth 224 > clientWidth 201` at the simulation, which is the overflow I pointed at; nothing else failed. GREEN: 14/14 (`r1-after-fix-console.txt`).
- **R2 images are now complete.** I viewed `en-375-sim-full.png` (311×2372): badge, title, body (the long word now wraps as "Breiðamerkursa / nd" inside the content column), candidate line, comfort pills, caption, all three rows with their values, the qualifier and the CTA are all in one image. I viewed `is-375-full.png`: title, body, candidate line, pills, caption, headers, three rows, qualifier and the CTA link are all there. `table-only-sim.png` now shows the caption and the headers without the sticky header over them, though its bottom edge still cuts the last row; the complete simulation image covers that row.
- **Behaviour unchanged:** nothing outside class names changed, so the rendered-facts snapshot, the keyboard/touch tests and the #516 production spec are unaffected; those suite results (203 jsdom tests, 5/5 #516, lint, build) are CC's report and I did not rerun them.

### Notes (not conditions)

- **N1 — Mid-word breaks are visible at baseline in Icelandic, not only in the simulation.** In `is-375-full.png`, at normal 375 text, the row label reads "Meðaltal dagshámarkshit / a" and the candidate header breaks "Breiðamerkursan / d". Nothing is lost or overlapping, and this replaces a few pixels of label text painting into the next cell, but a one-letter orphan on the default phone layout is worth a look on a real device. If the owner dislikes it, the follow-up is a wider label column or less padding in that cell; I do not require it.
- **N2 — The title, pain line and candidate-name span still have no `break-words`.** The scan passes because the fixture's longest word (16 letters) fits by about 4px at the simulation. A longer unbroken name could still overflow there. Not demonstrated, so not a condition.
- **N3 — Still owner-side:** real zoom and phone text-size acceptance, Git, and the #475 scope/closure assessment, which the approved prompt names as the next step.

### Limits respected
No edits by me, no Git, no real API/analytics/tile calls, no `.env*` opened, `docs/ai/CURRENT.md` read only.


## Ripley final assessment — PASS for main decision card lot

Accept Jonesy's second-round PASS. Independently reran four direct card/comparison hook/utility/raw-wind suites: 182 tests PASS. Production diff summary confined to six class-line substitutions in HomeDecisionCard.jsx, no useComparisonState diff. No production edits by Ripley. CC's14/14 browser results, all203 wider tests, #5165/5, rendered-fact invariance, lint/build and complete-card screenshot captures remain attributed to CC; screenshot inspection remains attributed to Jonesy. No independent real-browser/device zoom rerun by Ripley.

Implementation review CLOSED for this lot only. Owner next phone IS/EN, visible current/candidate names, all three table rows/units/dashes/zero/CTA and genuine200% resize acceptance. Words may wrap mid-word at normal375 IS and extreme simulation; retained as a readability limitation, not data loss. Longer unbroken outside-table names than fixture remain unverified, not authorization to add optional new fixes. Image capture changed viewport height for the tall simulation; report is evidence of fixed horizontal layout, not ordinary phone-height/full real-device UX. No full-site/WCAG claim.

After owner acceptance, next is explicit #475 scope/closure assessment with completed lots, real resize evidence limits, unresolved demonstrated issues vs unreviewed surfaces. Do not start another implementation lot automatically. No Git/deploy/config/live/issue actions; #475 itself stays open until that assessment/owner decision. #505 separate.
