# #462 wording implementation — Jonesy result review

**Verdict: PASS (with non-blocking notes).**

## Ripley final assessment — PASS for the approved wording implementation

Read README/CURRENT, approved contract/C1–C5, CC report and Jonesy's PASS. Inspected actual carrier/helper/safety diffs and changed-file scope. New text and fallbacks match the contract; the carrier pushes the selected sentence unchanged. Window selection and numeric/decision files were not changed by this implementation. No app correction or extra review round is required for this bounded MVP.

Independently ran from the repository root:

`npx vitest run src/lib/hazardWindowNarrative.test.js src/lib/weatherVoiceVoiceLevel.test.js src/lib/weatherVoiceLedger.test.js src/components/RoutePlannerCard.test.jsx src/components/RoutePlannerCard.canonicalTone.test.jsx src/components/routePlannerDetailsHelpers.test.js src/pages/Landing.test.jsx`

**7 files, 172/172 tests PASS, exit 0.** Covers real detector-to-both-helper copy, safety fixtures, bilingual standalone carrier, canonical-tone and landing behavior. `git diff --check` exit 0 (line-ending conversion warnings only). Jonesy's broader sandbox/timezone/mutation results and CC's targeted lint/build/browser evidence remain attributed, not Ripley's executions. Ripley did not run lint/build/browser/full suite or provider calls and made no application edits.

Evidence correction: CC's full repository suite is **not green** (reported 9207 pass/6 fail), and no independent unchanged-baseline execution establishes zero new failures. CC's blanket claim that this proves zero new failures is not accepted. Running that unfiltered/network-dependent suite also exceeded the approved focused validation scope; do not repeat it. Whether those real-geometry tests made network attempts is unverified, so the overall run cannot inherit a no-live-network claim from the mocked browser run. These are reporting/scope qualifications, not a demonstrated failure in this text implementation.

The reused #461 Playwright spec is also **not green**: CC reports safety-copy assertions passed before later stale fixture/verdict assertions failed. This is partial browser evidence only, not a complete card/details/landing browser pass. Focused real component/helper/landing tests above and Jonesy's inspection establish requested behavior; desktop/phone real-world owner acceptance is still next. Do not require the owner to fabricate a storm or change data to expose these branches. A separate optional fixture repair is not automatically authorized.

Retain non-blocking N1–N5: title fallback lacks a dedicated missing-key test, dead helper/retired surfaces remain untouched, detector timestamp/zero-default gaps and candidate-first window selection remain limitations. No claim of verified meteorological storm duration or official endorsement. CLOSED for the implementation lot; GitHub #462 is not closed by this assessment. Next owner checks visible text/planner narrative/details and live landing demo in IS/EN/phone, then controls Git/push/production and issue closeout.

Scope reviewed: `approved-prompt-v1.md` (with my C1–C5), `cc-report.md`, and the 12 changed/new files below against CURRENT = CC_COMPLETE for `ticket-462-wording-implementation`.

## What I verified independently

1. **Changed-file set matches the report exactly.** By mtime listing of `src/lib`, `src/components`, `src/i18n`, `src/pages`, `src/hooks`, `src/config`, `src/test-fixtures`, `tests/e2e`: only these files changed after the approved prompt — `safety.js`, `translations.routePlanner.js`, `translations.landing.js`, `RoutePlannerCard.jsx`, `routePlannerDetailsHelpers.js`, `weatherVoiceLedger.js`, `weatherVoiceVoiceLevel.test.js`, `RoutePlannerCard.canonicalTone.test.jsx`, `RoutePlannerCard.test.jsx`, `Landing.test.jsx`, new `hazardWindowNarrative.test.js`, `tests/e2e/weather-voice-ticket-461.spec.js`. `hazardWindow.js`, `routePlannerNarrative.js` (dead twin), `scoring.js`, `relocationEngine.js`, `weatherVoice{Rules,Engine}.js`, `useWeatherVoice.js`, `Landing.jsx`, `RoutePlannerDetailsModal.jsx`, `hazards.js` all have unchanged mtimes.
2. **Production diff vs my pre-change baseline is minimal and exact** (line-by-line diff): the two IS safety strings; `routeHazardWindowPassingStorm`/`StormyPeriod` EN+IS; `routeEscapeStormTitle` EN+IS; `landingAdvisorMoveExtra` EN+IS; the two helper EN fallbacks; the C1 title fallback literal; carrier reduced to `if (shownHazardWindowNarrative) parts.push(shownHazardWindowNarrative)` with the unused `baseSite` removed from the signature and its one call. `bestHazardWindowNarrative || baseHazardWindowNarrative` untouched. All strings equal the approved contract; roughWeather unchanged.
3. **Pinned fixtures (C2/C3)**: ledger and `weatherVoiceVoiceLevel.test.js` diffs touch only the two `text_is` values; canonicalTone diff touches only the two title constants.
4. **Tests in my sandbox** (changed files overlaid on my own tree, vitest 4 + jsdom): hazardWindowNarrative, weatherVoiceVoiceLevel, weatherVoiceLedger, all RoutePlannerCard tests, RoutePlannerDetailsModal (+a11y), routePlannerDetailsHelpers, Landing, useWeatherVoice* — **334/336 pass in UTC, America/New_York and Asia/Tokyo**; the 2 failures are "released public share files still exist on disk" assertions that need `public/` files my sandbox does not hold (environmental, identical on every run, unrelated to wording). Landing.test.jsx: 6/6 once `framer-motion` was installed in my sandbox.
5. **Mutation testing of the new tests** (13 mutants, restored and compared afterwards):
   - Killed (12): carrier restored with `á <base>` (6 failures); candidate/base selection swapped; stray extra period; helper fallback passingStorm; helper fallback stormyPeriod; IS stormyPeriod reverted; EN passingStorm reverted; escape title EN reverted (8 failures in canonicalTone); landing EN reverted; landing IS reverted; IS strong-wind safety text reverted; roughWeather EN altered (pinned).
   - Survived (1): reverting only the **card's** `|| "🚐 Explore nearby weather options"` fallback literal (RoutePlannerCard.jsx:912). It renders only when the translation key is missing, so no test sees it. Code is correct as written (the report's C1 change is present); equivalent for any real runtime.
6. Confirmed the carrier tests exercise **different base vs candidate windows in both EN and IS** and assert no appended place/hard-coded "á", plus base-only and no-window cases, as the approved prompt required.

## Notes (non-blocking)

- **N1 — e2e spec still red, from an earlier ticket.** CC reports `tests/e2e/weather-voice-ticket-461.spec.js` now fails on its "Stay put / Move camp / Consider moving" assertion because the single-day fixture falls into the #518A neutral state ("Not enough data to compare right now"). That is consistent with the fixture (one daily row) and #518A's completeness rule, and the wording assertion this ticket needed passed in the real build per CC. I could not run Playwright, so this is CC's evidence, not mine. This is a stale spec, not a #462 regression; it needs an owner decision (separate ticket to give the spec a multi-day fixture) before anyone relies on it as an e2e gate.
- **N2 — Not independently verified by me:** `eslint` on touched files, `npm run build`, the full-suite result (9207 pass / 6 unrelated fail incl. network-dependent winterRoute geometry tests), the mocked Chromium run, and the repo-wide stale-string sweep beyond the files I staged. In the files I do hold, the only old-wording hits are the intentional "not old text" assertions in `Landing.test.jsx`. CC's report is internally consistent with everything I did check.
- **N3 — Landing test is partly self-referential** (it compares to `landingTranslations`), but the mutants for both languages were killed, so it is sufficient.
- **N4 — Known limits, unchanged by design:** the dead exported `buildRouteNarrative` in `routePlannerNarrative.js` still has the old `á <site>` pattern (zero importers); hazard-window selection (candidate over base) and detector gaps (stitching across null timestamps, 0-coercion, non-contiguous samples) are still not fixed — copy only.
- **N5 — Standalone sentences:** "…in this window." now appears without any place in the narrative box. Accepted in my C5; no action.

No scope breach found: no threshold, scoring, selection, voice-level, id, entitlement or analytics change; no git/stage/commit by CC per its report.

Owner checkpoint: result review round 1.

Segðu Ripley: „Jonesy búinn að reviewa CC“
