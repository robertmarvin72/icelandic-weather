# #469 — Jonesy result review

**Verdict: PASS** (notes N1–N5, none blocking).

Reviewed: `cc-report.md`, `approved-prompt-v1.md` (C1–C5), the diffs in `Top5Leaderboard.jsx`, `App.jsx` and `translations.common.js`, the new component test and e2e spec, and the evidence screenshots. No implementation, no Git, no `.env`, no live calls; my checks used synthetic fixtures only.

## What I verified independently

- **Calculation and gating files untouched.** `windUtils`, `compassUtils`, `shelterUtils`, `useForecast`, `scoring`, `features`, `RequireFeature` and `translations.js` all have modification times older than the approved prompt. The only app changes are `App.jsx` (two props plus a derived flag), `Top5Leaderboard.jsx` and `translations.common.js`.
- **Tests: 42/42 pass** in my sandbox (the new 23-test copy file plus the existing #467/analytics file).
- **C1, end to end through the real hook (my own harness).** I mounted the real `useForecast` with a deferred, a resolved and a rejecting `getForecast`, using the same derivation as `App.jsx` (`site.lat === requestedFor.lat && site.lon === requestedFor.lon`) feeding the real `Top5Leaderboard`. Results: A resolved → "For Alpha Camp." with A's direction and index; switch to B (pending) → no "Beta Camp" anywhere, no A values, "Updating…" shown; B resolves → "For Beta Camp." with B's own direction/index; switch to C (forecast fails) → no "Gamma Camp", no B values, "Updating…" stays; back to A → A's values return. So the name is never paired with another site's numbers, including on a failed fetch.
- **Mutation testing of the new tests (mine).** Killed: dropping the match gating (wind and shelter separately), reverting the Pro subtitle, removing the "Updating" line, showing the "For {site}" line for an unmatched forecast, dropping the number from the shelter `aria-label`. See N2 for the two that survive.
- **Copy matches the formula.** EN/IS text says: direction the wind is forecast to blow FROM, weighted toward windier days (the code is a speed-weighted circular mean); the index is a calculated 0–100, higher = calmer and steadier; based on the average of each day's highest wind speed plus how steady the direction stays; not a terrain or local-shelter measurement and no effect on campsite scores; period is "forecast days available (up to 7, starting today)". No "mean wind", no "shelter from X". The second pill and arrow are gone in the Pro view and the Free teaser; the hardcoded Icelandic sales line is gone for everyone; Pro gets a descriptive subtitle, Free keeps the truthful "unlock" wording next to the real upgrade CTA.
- **Existing behavior preserved:** row buttons/analytics (#467), upgrade/manage, Free 3 / Pro 5 and `ScoreLegend` untouched; CC's own regression run (10 files, 95/95) is consistent with that.
- **Genuine zero and missing data (my probe).** `shelter={score: 0}` renders "0 / 100"; null wind/index render "—" with no fallback.

## Notes

**N1 — the C1 browser check was not done.** C1 asked for the A→B and failed-B cases once in real Chromium. The e2e fixture has a single campsite, and the component tests set `selectedSiteForecastMatches` by hand, so the `App.jsx` derivation itself is untested in the repo. My harness shows it is correct; if you want it guarded, a small hook-plus-component test like mine (deferred and rejected `getForecast`) is enough.

**N2 — two C5 behaviors are asserted nowhere.** Neither "genuine `0 / 100` stays visible" nor "missing wind/index stays `—`" has a test. Mutants that break them (`safeShelter?.score ?` and `safeWindDir?.compass ?`) survive all 42 tests. The current code is correct (probe above); this is only a test gap.

**N3 — the shelter `aria-label` is a weak fix.** `aria-label` on a role-less `<span>` is not a reliable accessible name (ARIA does not allow naming a generic element). In Chromium the snapshot of such a span shows only its text content, so the visible "72 / 100" is what assistive tech reads and the High/Medium/Low descriptor is not conveyed there. This is harmless and no worse than before; the test only asserts the attribute. CC logged `ariaSnapshot` output as annotations but asserted nothing on it. A visually hidden suffix would be the robust form, if ever wanted.

**N4 — wording and evidence nits.** The "Updating for the newly selected campsite…" line also shows on first load and permanently after a failed forecast, where "updating" is a little inaccurate; acceptable as the safe choice. In the IS phone screenshot the opened disclosure's text is below the fold and the existing back-to-top button overlaps the summary row; the e2e uses `toBeVisible` (not a viewport check; same caveat as #468 N1), so the screenshot does not show the explanation itself. The EN title still reads "Wind direction & shelter (Pro)" for Pro users (not in scope).

**N5 — limits recorded correctly.** The 8-vs-16-point compass gap (an intermediate direction such as NNE is shown untranslated in IS) and the pill-colour versus label threshold mismatch (e.g. 71–74 is green but "Medium") are reported and deliberately not fixed. No real screen reader, device or other engine was used.

Segðu Ripley: „Jonesy búinn að reviewa CC“


## Ripley final assessment — PASS

Read approved v1 including C1–C5, CC report, Jonesy result and the complete production diff (App, Top5Leaderboard, common translations). Independently ran:

`npx vitest run src/components/Top5Leaderboard.windShelterCopy.test.jsx src/components/Top5Leaderboard.analytics.test.jsx src/App.weatherFinderSelection.test.jsx src/lib/scoring.shelterCallerDistinction.test.js`

**4 files, 48/48 tests PASS.** Immediate App props derive identity from the existing requestedFor coordinates without altering useForecast or request/calculation inputs. The block uses matched values only, names their site, labels wind FROM, removes the misleading opposite-direction decoration and hardcoded IS sales line, and provides native explanatory details with real IS/EN translations. Ranking selection, score/recommendation algorithms and feature gates are unchanged. This meets the bounded requested MVP.

N1–N5 remain qualified, not erased by PASS: CC did not execute the required stale-switch browser sequence; Jonesy's independently reported real-hook harness supplies additional pending/resolved/rejected identity evidence, not a retained App browser regression. Zero/unavailable behavior is correct by source/probe but not covered by the new repo tests. aria-label on generic spans is not a reliable naming mechanism; Chromium's visible number remains available while the descriptor is not assured in the accessibility tree. Phone screenshot/toBeVisible does not itself establish explanation viewport visibility, which the owner should check. Updating wording persists after error; intermediate compass localization and color/descriptor thresholds remain unchanged limitations. These do not demonstrate an incorrect calculation, inaccessible essential explanation or broken action requiring another mandatory review round. No claim of screen-reader certification or real-device/production verification.

CC browser 3/3, scratch mutation checks, wider 95-test regression, lint/build and snapshots are attributed to CC; Jonesy's harness/probes/mutations are attributed to Jonesy. Ripley reran only the 48 tests above and inspected the diff. The report's phrase "minus a stability bonus" is inaccurate: the formula is clamp(100 - windPenalty + stabilityBonus); the actual user copy correctly describes daily maxima and steadiness. No algorithm correction is needed or authorized. Agent work-hour estimate remains retrospective, human/payroll time unknown.

**PASS for #469 implementation.** CURRENT → CLOSED for workflow only. Next owner: homepage → expand Best sites → Wind direction & shelter; read/open explanation on IS/EN and phone, confirm selected-site context changes after choosing another campsite and the existing Free/Pro controls remain normal. Then owner controls commit/push, production verification and GitHub closure. No app edits/Git/live provider/settings/external writes by Ripley. #505 parked; no automatic follow-up work.
