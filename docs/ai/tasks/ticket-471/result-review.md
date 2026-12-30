# Jonesy result review — #471 touch/keyboard score explanations

Reviewer: Jonesy. Stage reviewed: CC_COMPLETE, against `approved-prompt-v1.md` (V1–V6).

## Verdict: PASS

No MVP blocker found. All six conditions V1–V6 are met by the code, the copy and the tests. Notes N1–N6 below are informational; none is a condition.

## What I verified myself

- **Scope.** By mtime, `ScoreLegend.jsx`, `ScoreExplanation.jsx`, `scoreStyles.js`, `useLeaderboardScores.js` and `scoring.js` are unchanged. Only `Top5Leaderboard.jsx`, `translations.common.js`, the new jsdom test and the new e2e spec changed (plus the two evidence PNGs).
- **V1 (copy matches code).** EN/IS `weeklyScoreExplainMeaning` and `weeklyScoreExplainWindow` say: higher = better modeled camping-weather comfort; modeled estimate, not a wind reading / official warning / safety guarantee; sum of each loaded forecast day's score (0–10), up to 7 days, max 70. No "complete/verified", no "0 = worst", no pill cutoffs, no reuse of the #439 "unavailable if any day is missing" claim. Matches the clamped 0–10 per day in `scoreSiteDay` and the 7-day forecast window.
- **V2 (markup).** One native `<details>/<summary>` placed after the `sortedBy` line and before `<hr />`, outside `<table>`; `summary` carries `focus-ring`; no analytics call and no storage added.
- **V3 (pill).** The pill text node is still the bare `{item.score}`; its `title` is unchanged. `/ 70` lives in the `<th>` as a separate muted block span under "Score" / "Stig".
- **V5 (i18n).** Three new keys exist in both `en` and `is`, are real strings and differ between languages; the test uses the real `translations` object, so a raw-key leak would fail.
- **V6 (fixtures/events).** The e2e spec routes every `**/api/**`, tile, analytics, font and Sentry call before navigation, records any non-stubbed external request, uses Free and Pro fixtures, a genuine weekly 0 produced by the real scoring pipeline (site with high wind/gust/rain and cold temperature), and asserts 0 `weekly_ranking_site_clicked` for the disclosure toggles and exactly 1 for a real row click. No season-dependent matchers; dates are generated relative to today.
- **jsdom suite, in my sandbox:** `Top5Leaderboard.scoreExplain.test.jsx` → 15/15 pass (real translations, jsdom).
- **Mutation testing (my own, on `Top5Leaderboard.jsx`), all killed:** (1) remove `focus-ring`; (2) move the disclosure into a table cell; (3) put `/ 70` inside the pill; (4) remove the header `/ 70`; (5) break a translation key. Zero survivors.
- **Evidence PNGs.** I viewed both. The EN desktop shot shows the focused summary with a clear blue ring. The IS 375px shot shows the header `Stig / 70`, the pills 35/35/0 (genuine zero shown as "0") and the opened disclosure.

## Notes (not conditions)

- **N1 — Pre-existing: the ranking card is wider than the 375px viewport in IS.** In the new IS phone screenshot, the card's right edge, the "Fela lista" button, the location chip, the legend's last label and the disclosure's right border run past the screen edge. The same overflow is visible in the pre-#471 #446 evidence (`is-phone-legend-reversed.png`), so #471 did not cause it. But the new explanation inherits it (lines run to the card edge), and the e2e `scrollWidth <= clientWidth` checks measure only the table wrapper and the `<details>` itself, so they cannot detect a card wider than the viewport. Suggest a separate ticket; not an MVP blocker for #471.
- **N2 — Evidence PNG crops the opened text.** The IS screenshot is viewport-only, so the opened explanation body is mostly below the fold; the open/close state is proven by the `open` property assertion, not by the picture.
- **N3 — "Tab reaches the summary" is slightly overstated in the test title.** The test focuses the summary programmatically and does a Tab/Shift+Tab round trip to restore keyboard modality. The Enter and Space toggles and the `:focus-visible` ring are real Chromium events, which is what V4 required.
- **N4 — Weak jsdom test.** "existing placements untouched" asserts only that the raw key `scoreExplanationTitle` is absent. It adds little; the unchanged mtimes are the stronger proof.
- **N5 — Not run by me.** I did not run the Playwright specs or the full-area regression (no app build in my sandbox). The e2e 4/4, #470 11/11 and 84-file/1304-test results are CC's report. I also did not run lint/build. The #467 Sentry-telemetry flake noted by CC is unrelated.
- **N6 — Known residual limits (unchanged by this ticket).** The explanation does not say what the legend ticks (0/15/30/50/70) mean versus the pill colour cutoffs. A missing-data day and a genuine 0 both collapse into `points ?? 0` in the leaderboard sum, so a "0" can mean either; the copy ("days the app has loaded") is worded so it stays true.

## Hard limits respected
No stage/commit/push, no real API/analytics/tile calls, no `.env*` opened, no changes to `docs/ai/CURRENT.md`.


## Ripley final assessment — PASS with stated limits

Reviewed Jonesy's PASS and CC report against approved V1–V6 and inspected the actual production diff: only a separate /70 header reference, a native shared details/summary outside the clickable table, and three IS/EN copy keys. Numeric pills, scoring, rank, recommendations, access, legend and existing explanation remain unchanged in this diff.

Independently reran seven focused component suites: scoreExplain, analytics, windShelterCopy, scoreLegendIntegration, manualProAccess, ScoreLegend and ScoreExplanation — 7 files / 96 tests PASS. No implementation changes by Ripley. Browser checks (4/4), broader 1304 tests, lint/build and screenshots remain attributed to CC; Jonesy's mutation checks remain attributed to Jonesy. Ripley did not rerun browser checks or establish real-device/production acceptance.

Accept Jonesy's N1–N6 as non-blocking for this bounded delivery, with precise limits: existing IS card can exceed a 375px viewport and inherited explanation border/text width is not proven viewport-contained; self/wrapper scrollWidth checks do not establish viewport fit. Keyboard evidence proves native Enter/Space toggling after programmatic focus and a Tab/Shift+Tab round trip, not a full end-to-end Tab journey from page start. These are not described as comprehensive mobile/accessibility verification. No scanner or screen-reader audit performed. Existing missing-data-zero ambiguity and guide-tick/color-cutoff difference are not fixed.

Implementation review CLOSED; GitHub issue remains open for owner local/production acceptance. Next owner checks Best sites → visible Stig/Score /70 → Hvað þýðir þessi einkunn?/What does this score mean? on phone and with keyboard, IS/EN. If inherited width prevents reading on the owner's device, record concrete failure before planning a bounded responsive-layout follow-up. No issue creation/closure, Git mutation, production/config actions or extra implementation authorized/performed here. #505 remains parked until its December31 comparison recheck.


### Owner visual correction — header alignment

Owner screenshot showed Stig vertically above the other headers because its /70 second line enlarged the row while th cells defaulted to vertical middle. Direct presentation-only correction: the ranking thead now applies [&_th]:align-top so all title first lines share top alignment, preserving the visible /70 second line and unchanged padding/numeric pills. Focused scoreExplain + scoreLegendIntegration tests: 2 files /17 PASS. No new automated test added for this low-impact CSS alignment; owner visual confirmation after reload remains pending. No scoring/ranking/access changes or Git mutations.
