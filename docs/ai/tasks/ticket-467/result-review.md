# #467 — Jonesy result review

**Verdict: PASS** (with N1–N4; N1 is a recommended small spec fix, not a product blocker).

Reviewed: `cc-report.md`, `approved-prompt-v1.md` (C1–C5), the diff in `src/components/Top5Leaderboard.jsx`, the added component tests, `tests/e2e/map-best-sites-selection-ticket-467.spec.js`, and the evidence screenshot. No implementation, no Git, no `.env`, no live calls; my checks used synthetic fixtures only.

## What I verified independently

- **Scope is exactly what the report says.** Only the site-name `<span>` in visible ranked rows became `<button type="button" title={selectOnMap} class="… focus-ring">`; no own `onClick`, so Enter/Space/tap/click reach the unchanged `<tr>` handler. Locked rows, ranking/scoring/limits, `App.jsx`/`handleSelectSite`/`mapAnchorRef`, the analytics schema and the disclosure are untouched. No scroll change, which matches C3 (measured: header bottom 109 px vs map top 280–307 px, so not hidden).
- **Component tests: 19/19 pass** in my sandbox (jsdom).
- **Mutation testing of the new tests** (my own): button→span killed (4 tests); an extra `onClick` on the button (double event + double callback) killed; removing `type="button"` killed; moving the hint from `title` to `aria-label` (name change) killed. Surviving: see N3.
- **Native activation in real Chromium (my own minimal probe, no app code):** a `<button>` inside `<tr onclick>` gives exactly +1 per Enter, +1 per Space, +1 per mouse click (desktop) and +1 per `tap()` (`isMobile`+`hasTouch`, 375 px). No double firing, so C1 holds structurally.
- **Visible focus (C2):** the evidence screenshot shows a clear focus ring on the first row button; `.focus-ring` is the project's existing `focus-visible:ring-2` utility, used elsewhere.
- **Demonstrated deviation is real and correctly scoped:** before the change a ranked row had no focusable control (keyboard could not select any site); touch selection already worked, and CC correctly made no touch/scroll change. The "stop if nothing fails" rule did not apply because one failure was demonstrated.
- The unreproducible Step 1.3 (rapid switch with a pending forecast) is correctly explained: a site is only ranked after its forecast has resolved (`useLeaderboardScores` → `useTop5Campsites`), and the substitute back-to-back test is a fair stand-in.

## Notes

**N1 — the e2e fixture is only distinct in summer; today it ties (recommended fix).** The report says each site has a distinct real score "verified against `basePointsFromTemp`/`windPenaltyPoints`" using summer thresholds. `getSeasonForDate` is winter for Oct–Apr. I ran the real `scoreSiteDay` over the fixture's 7 days: for a summer date the weekly points are **70/63/49/28/0**, for a winter date (e.g. 2026-12-26, or any date Oct–Apr) they are **35/35/35/21/0**. The screenshot confirms it (Site One/Two/Three all show 35). With ties and no user location, `useTop5Campsites` keeps `Object.entries(scoresById)` order, i.e. async fetch-completion order (two workers). The spec's order assertions (IS desktop test for rows 0–2, Pro test for rows 0–4) therefore pass only because the stubbed fetches happen to finish in site order, which is exactly the flake the report says was removed (C5). The product fix is unaffected. Minimal fix when convenient: pick forecast values that give a strict order in both seasons (verify with `scoreSiteDay` for one winter and one summer date; winter mostly depends on wind), or pin the browser clock to a fixed summer date. Until then the spec can go red intermittently between October and April.

**N2 — the e2e keyboard test would pass without the fix.** Its assertions sit inside `if (hasButton > 0)`, so against the old code it takes the `else` branch and passes (the report states all 6 tests passed pre-fix; the "before" evidence is a console log). The regression proof for #467 is therefore the jsdom component tests (killed by the button→span mutant), not the e2e. That is acceptable for the MVP, but the e2e should not be cited as a failing-before test. Also the spec writes a screenshot into `docs/ai/tasks/ticket-467/evidence/` on every run (relative to cwd); harmless but a side effect on the repo.

**N3 — the locked-row jsdom assertion is weak.** `getAllByRole("button", {name: /^Site \d$/})` has length 3 even if a button were added to a locked row (its text is the "Available in Pro" label, not a site name). My mutant (a button wrapping the locked label) survives the jsdom suite; it is caught only by the e2e `rows.nth(3).getByRole("button").count() === 0` check. Not a blocker; if touched later, assert on all buttons inside locked `tr`s.

**N4 — C4 was observed, not exercised by Tab.** The first row button is reached with `.focus()` rather than a Tab sequence from the expand control; the report records only that the first Tab after keyboard-expand lands on "Hide list". Whether a further Tab reaches the first row button is not shown, though all row buttons are native and visible, so I expect it to; recorded as a limitation as C4 allowed. Focus staying on an off-screen button after selection is likewise the accepted limitation.

## Not an issue / out of scope (unchanged)

Existing `getAllByRole("row")` analytics tests are untouched and still pass; Free 3 + 2 locked and Pro 5 are unchanged; the pre-existing expand-button focus loss (#376) stays out of scope. The "Rannís" hours note is labelled as a retrospective estimate, as required.

Segðu Ripley: „Jonesy búinn að reviewa CC“


## Ripley final assessment — PASS

Read the approved v1 prompt including C1–C5, CC report, Jonesy review, production/component-test diff and retained browser spec. Independently ran:

`npx vitest run src/components/Top5Leaderboard.analytics.test.jsx src/App.weatherFinderSelection.test.jsx`

Result: **2 files, 23/23 tests PASS**. The production diff is limited to a native site-name button in visible ranking rows; its click bubbles to the existing row action, with no second handler. Existing event fields/order, locked rows, ranking, scoring, recommendations, App handoff and #466 map behavior are unchanged. This corrects the demonstrated keyboard selection failure with minimum product scope. No additional product edits are required.

Jonesy's N1–N4 remain explicit limitations, not verified-away findings: the browser fixture does not guarantee distinct winter scores and its order assertions can depend on completion order; the conditional keyboard browser test does not fail when the button is absent; the locked-row component assertion alone is weak; actual Tab traversal from disclosure to the first row was not fully demonstrated. The component mutation evidence is attributed to Jonesy, not rerun by Ripley. Browser activation/focus evidence is attributed to CC and Jonesy; Ripley did not rerun the browser spec or overwrite its screenshot. N1's possible fixture flakiness is not evidence of a product-ranking change and optional test strengthening does not trigger a new mandatory review round.

The reported pending-request case was not demonstrated through this entry point; the ranked-site cache explanation is accepted as the reason for the bounded substitute check, not as a universal proof that future cache expiry/refetch races cannot occur. No forecast/cache changes were made or authorized. CC's wider 83-test regression, lint and build are reported evidence, not independently rerun here. Real phones, screen readers, other browser engines and production remain unverified by Ripley. Work-hour estimate remains CC's retrospective agent-effort estimate, not human/payroll evidence.

**PASS for the approved MVP implementation.** CURRENT → CLOSED for this workflow only; GitHub issue closure is not performed. Next: owner checks homepage Best sites in phone view, selects two allowed sites, confirms the matching forecast/map, and checks Tab/Enter/Space on a keyboard plus IS/EN. Owner controls commit/push and later production verification/issue closure. No implementation/Git/external/settings writes by Ripley. #505 stays parked.
