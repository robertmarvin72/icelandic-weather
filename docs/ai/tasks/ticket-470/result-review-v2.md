# #470 — Jonesy result review v2 (correction R1/R2)

**Verdict: PASS for the R1/R2 correction and for the bounded first lot.** Whole issue #470 stays **PARTIAL**: the authored `.focus-ring` contrast finding is OPEN (owner scope decision), automatic scanner NOT_RUN, NVDA/VoiceOver NOT_TESTED. No Git, .env or live service touched by me.

## Verified

- **R1 (winter badge).** `Toolbar.jsx` diff is exactly `text-sky-300` to `text-sky-700` on the badge element (dark `text-sky-400` unchanged) plus comments; winter logic, dates, copy, tooltip and the slate hint line are untouched. CC's measured pairs: light 1.59:1 before and 5.59:1 after, dark 9.24:1 (unchanged). My independent oklch arithmetic gave 1.67/5.85 (white) and about 8–9 (dark): the small gap is the tinted grid backdrop, so the numbers agree. No other `text-sky-300` remains on the named surface (the other repo hits are `dark:`/hover variants outside this lot).
- **R2 (focus ring, report only).** Report addendum withdraws the v1 "ring passes" wording and the winter-hint "PASS" row, with explicit "superseded rows". Reported ring pairs: picker 1.67:1 light / 2.59:1 dark, settings control 1.64 / 2.58, offset gap 1.67/1.64 in both themes. My own arithmetic from the recorded `sky-500/50` value: 1.67 / 2.57. They match. Finding left OPEN; `index.css` and all ring classes untouched.
- **C1.** The spec now pins `2026-01-15T12:00:00Z` with `page.clock.setFixedTime` (timers keep running) in every test via `pinWinterClock`, before `goto`. `reachedHeroCta` is asserted `true` unconditionally after the native Tab loop, so the former silent skip is gone, and the spec no longer breaks from May to August.
- **Important disclosure by CC, which I confirm reading the spec:** v1's "dark" measurements reloaded the page, and `addInitScript` re-wrote `theme` to light on every navigation, so v1's dark hero-CTA and ring checks were actually light. v2 switches to dark via the real in-app theme button and asserts `html.dark` before measuring. The dark CTA screenshot now shows a genuinely dark page with the winter badge visible. The CTA colour class has no dark variant, so the v1 conclusion (5.37:1) was still correct; it is now backed by a real dark measurement.
- **Mutation proof.** The in-DOM swap back to `text-sky-300` measures 1.59:1 and is asserted `< 4.5`, so the old badge fails the new assertion. This is read-only and no file is touched. It relies on `.text-sky-300` existing in the compiled CSS only because Tailwind v4 extracts that string from the comment in `Toolbar.jsx` and from the spec itself (the real usages elsewhere are `dark:`/hover variants). If those mentions were removed the swap would fall back to an inherited colour and the assertion would fail loudly, not pass silently, so this is only a note (N1).
- Unit side: re-ran in my sandbox with the delivered `Toolbar.jsx`: `Toolbar.test`, `Toolbar.logout.test`, `Toolbar.a11yControls.test`, `CampsitePicker.focusReturn.test` give 4 files / 66 tests, the same as CC and Ripley. Listing the touched component folder shows only `Toolbar.jsx` newer than the v1 delivery; evidence PNGs, the spec and `cc-report.md` were updated. I did NOT run the e2e (it needs the full app); it is read-reviewed, and the badge, ring and dark numbers were cross-checked by arithmetic.

## Notes (non-blocking, no action required for this lot)

- N1: the mutation proof depends on Tailwind picking up `text-sky-300` from comments/spec, as described above. Fails loud if that changes.
- N2: ring measurements are reported as annotations and console output, not a gate; that is the intended design for a known-open, unfixed finding.
- N3: the settle-wait comment in the spec still says "a human would actually see"; harmless wording.
- N4: scope hygiene unchanged from v1 review: check `git status` before committing, since `dist/` and `test-results/` exist locally.

## Open owner decision (not part of this lot)

Authored `.focus-ring` (`sky-500` at 50%, 1px white offset) is below 3:1 in light (about 1.7) and dark (about 2.6) for the picker trigger, location button and every settings-panel control, and for every other caller site-wide. A fix means touching the shared utility (and the duplicate definition at `index.css` L33/L357) or adding local overrides; for reference a solid `sky-600` is about 4:1 on white and 4.4:1 on slate-900. Ripley/owner decide whether to open that as separate scope. This review does not recommend closing #470.

## Round note

Round 2 of this deliverable (v1 REVISE, v2 PASS); no third round needed.


## Ripley final assessment v2 — PASS for bounded first lot; #470 PARTIAL

Read approved v2/C1–C4, report correction addendum, Jonesy v2 result and read-only cumulative Toolbar diff/status. The v2 product correction is the badge light shade sky-300→sky-700, dark shade/season logic/copy unchanged, plus explanatory comment. Existing v1 localized controls, picker focus return and CTA correction remain. Shared index.css/ring classes are not changed. The report explicitly supersedes mistaken v1 winter-badge/ring claims and discloses the invalid original dark-mode measurement setup, corrected in v2 with the real theme button and html.dark assertion.

Independently ran `npx vitest run src/components/Toolbar.test.jsx src/components/Toolbar.logout.test.jsx src/components/Toolbar.a11yControls.test.jsx src/components/CampsitePicker.focusReturn.test.jsx src/components/CampsitePicker.test.jsx src/App.logoutWiring.test.jsx`: **6 files, 85/85 PASS**. This verifies functional/name/callback/selection regressions, not color ratios. CC's pinned-clock Chromium 6/6, before/after badge ratios (1.59→5.59 light;9.24 dark), authored-ring ratios (picker1.67/2.59;settings1.64/2.58), DOM mutation, lint/build and screenshots remain attributed to CC. Jonesy's independent arithmetic and source review are attributed to Jonesy; Ripley did not rerun browser/contrast. Prior full-suite failures are CC-reported only; no claim they were independently proven pre-existing.

R1/R2 are satisfied for this explicitly bounded correction. The existing authored .focus-ring contrast defect remains OPEN, not waived: approximately1.6–2.6:1 for measured pairs, below3:1, requiring a separate owner scope decision before a shared-utility/local-override fix. Duplicate utility note retained. Automatic scanner NOT_RUN and NVDA/VoiceOver NOT_TESTED remain, along with real-device/other-engine/production limits. Do not close #470 from this PASS. N1–N4 are non-blocking for this correction; no third review round or automatic follow-up.

CURRENT → CLOSED for the bounded workflow only. Owner next checks campsite picker choose/Escape/Close focus return via keyboard, settings language/units/theme and readable winter badge in light/dark, plus IS/EN phone. Then owner controls commit/push. Whole #470 stays PARTIAL pending the ring scope decision and outstanding verification. No app edits/Git/live/settings/external writes by Ripley. Agent-effort figures are retrospective, not human/payroll records. #505 stays parked.
