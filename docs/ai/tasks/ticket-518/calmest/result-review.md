# Jonesy result review — #518 B Calmest wind/gust eligibility

**Verdict: PASS**

## Ripley final assessment — 2026-12-18: PASS for Calmest implementation

Read approved prompt, report, Jonesy's PASS and actual ranking/parent diff. Independently ran10Finder helper/ranking/card/group/cap/selection/analytics/App-selection test files in the repository's standard Vitest environment: **203/203 PASS**, default local timezone. Inspected the shared strict first-N wind+gust predicate and shared radius/presence partition, real rankCalmest eligibility, ranked-first/unranked remaining-slot cap, and honest no-rankable-data state. Full-valid formula/stable ordering and other-mode logic stay unchanged; no scoring/canonical recommendation source diff. No application correction or further review loop needed.

Accepted result: incomplete wind OR gust cannot acquire a Calmest rank; a real0 remains eligible. Unranked identities have no numeric wind/score/rank, remain selectable and use only slots left within the existing entitlement cap. Free3+eligible shows ranked only; with fewer eligible, unranked names fill remaining slots. Broader rank reliability/accuracy/safety is not established by wind+gust coverage. Warmest/Driest and hourly normalizer partA remain open, not fixed or certified here. hasHazard is absent from inspected current production row construction, not “permanently” inert after future code changes.

CC509tests/lint/build/browser2 and Jonesy independent probes/TZ/mutations/screenshots remain attributed, not independently repeated. CC additionally ran a full repository suite despite the approved no-full-suite method; its reported4 Winter Route failures are not independently baseline-proven. That run may invoke real network code, so CC's blanket no-live-calls statement cannot be extended to it. No green full-suite/CI or zero-total-regression claim. Do not repeat unfiltered/network tests in this scoped validation. Focused tests demonstrate the authorized behavior; no blocker shown in Calmest.

CURRENT CLOSED for this slice. #518 overall remains unfinished because partA and other-mode missing-data policies are deferred. Next owner manually checks Weather Finder→Rólegast, IS/EN/mobile and place selection. Synthetic tests cover missing-data states; owner need not force missing live data. Then owner controls Git/push/production acceptance. No app modification, Git write, external mutation, secret read or live weather call by Ripley.

Reviewer: Jonesy (read-only; no implementation, no Git/GitHub writes, no .env, no real API calls).

## Scope check
Changed source matches the approved prompt: `weatherFinderRanking.js`, `WeatherFinder.jsx`, `WeatherFinderCard.jsx`, `translations.common.js` (3 keys IS+EN), `CLAUDE.md`, tests. Scoring, the hourly normalizer, `useLeaderboardScores`, `rankWarmest`/`rankDriest`/`computeMetrics`/`toNum` are unchanged.

## Independent verification
- Overlaid CC's changed files in my sandbox: 199/199 tests green under TZ=UTC, America/New_York and Asia/Tokyo (ranking, display, WeatherFinder*, WeatherFinderCard*).
- Source read: `isCalmestWindGustEligible` requires valid positive-integer days, `forecast.length >= N`, and every first-N row with finite, >=0 `windMax` AND `windGust`. `partitionCalmestEligibility` reuses `filterSites`, preserves input order. `rankCalmest` scores only the eligible list.
- Mutation testing: 11 mutants, all killed (no gust check, no wind check, zero accepted as valid, `<=` length, `<=` loop bound, loop `windowLength-1` (killed by exactly 1 test), rank all filtered sites, no shared cap, ranked uncapped, heading on every unranked row, partition ignoring `days`).
- 8 own probes passed: full-valid parity against a reconstructed old algorithm (random fixtures incl. ties); rank/partition parity with radius; Warmest still includes incomplete sites (unchanged); Free cap 3 — hidden names not in DOM, single unranked click fires one event with the right id; no-eligible message plus capped unranked rows; Pro 3→5→3 day change moves a site between groups; Driest unaffected; imperial 8.9 mph shown only on the ranked row, Pro >10 expansion keeps one heading and the cap.
- CLAUDE.md edits read: accurate (eligibility requires wind AND gust, excluded from ranking not just hidden, same Free/Pro cap, Warmest/Driest and normalizer part A explicitly stated as unaddressed). No overclaiming.
- IS phone 375px screenshot reviewed: ranked row with wind figure and period, then "ÓRAÐAÐ — GÖGN VANTAR" heading; layout OK (the toast overlaps the unranked row only because it is a transient notification).

## Attributed, not re-run by me
Full suite 9014/9018 (4 live-network winterRoute failures, unrelated), 21-file 509/509 bundle, lint, build, Playwright 2/2 (incl. CC's self-caught IS phone layout fix), and "no Git/stash operation". I have no evidence against them.

## Notes (non-blocking, no action required for MVP)
- N1: CC added `days: 3` to 5 existing ranking tests. Legitimate — the old permissive whole-array fallback is intentionally gone for Calmest.
- N2: New Playwright config/spec and `outputs/ticket-518-calmest-browser-evidence/` are untracked. Owner decides whether to keep them in the repo.
- N3: No production-frequency claim is made (as required). 
- N4: Free consequence as designed: >=3 eligible sites → no unranked group visible; fewer → remaining slots filled with unranked names.
- N5: Warmest/Driest zero-default behaviour and normalizer part A remain open (documented in CLAUDE.md). Generic single unranked reason is acceptable per prompt N7.

No demonstrated MVP blocker. Ready for Ripley's final assessment; Git is the owner's.
