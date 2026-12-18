# #518 — missing wind impact assessment — Jonesy result review

## Verdict: PASS (audit lot only)

## Ripley final assessment — 2026-12-18: PASS, assessment complete

Read approved prompt, CC report, Jonesy's PASS, retained script/imports and current status. Independently reran from repo root:
`node --import ./docs/ai/tasks/ticket-461/scratch/extensionless-loader.mjs ./docs/ai/tasks/ticket-518/scratch/case-matrix-script.mjs`
**51/51 assertions PASS, exit0.** No app/test files changed in current status. No suite/lint/build/browser/live-data run was required or performed by Ripley. This is evidence of synthetic reachable behavior, not production frequency or final recommendation flips.

Owner-facing findings: all-null/missing hourly variables can still become calm0 despite valid daily maxima; NaN can instead cause maximum wind penalty while suppressing gust penalty. Genuine JSON null is the main missing-data concern. Literal NaN is not JSON; malformed numeric strings/internal nonfinite data are robustness cases, not established provider payloads. Normalizer weighting also couples wind/gust/rain, so a coordinated A fix needs #517 impact work rather than a null substitution in isolation. The daily-fallback policy cost is a proposed quantity substitution, not proven neutral: do not mislabel the existing NaN penalty example as an executed simulation of a new fallback.

Finder B is smaller: missing wind/gust can improve the existing composite rank while displayed wind correctly says insufficient. A valid wind display does not certify gust/rank completeness. Negative values are also an invalid-ranking edge, not proven real provider behavior. hasHazard is absent in the inspected current production row construction (CC repo-wide search attributed); this means inactive on that path NOW, not permanently inert after future changes. No wind-policy conclusion certifies missing-temperature/rain behavior.

Recommendation to owner: scope B first — only Calmest eligibility requires complete valid wind AND gust for the actual selected window, leaving full-valid scores/order, Warmest/Driest, shared data, site scores and canonical recommendations unchanged. Incomplete sites become explicitly unranked/insufficient rather than competing as calm. Preserve existing Free/Pro result limits across any ranked/unranked presentation; do not use an extra group to reveal sites beyond entitlement. Fewer ranked results or an honest empty state is an explicit product cost. Real missing-gust prevalence is UNKNOWN; no live sampling is implied or required for this audit. Obtain explicit owner choice before implementing eligibility/UI changes; a separate bounded prompt will define count/empty-state handling. A remains deferred pending #517, not abandoned or fixed.

CURRENT CLOSED is completion of this audit lot only; #518 overall remains open. Next owner decision B as above, followed by a new implementation prompt/review, or defer. No implementation authorization from this PASS, no third review loop. No application edit, Git write, external mutation, secret read or live call by Ripley.

Reviewed `approved-prompt-v1.md` against `cc-report.md` and the retained script/output. The report is accurate, scoped as approved, and gives the owner a usable decision. No conditions.

## What I verified

- **Read-only held.** Every application file I could check (`forecastNormalize.js`, `scoring.js`, `weatherFinderRanking.js`, `weatherFinderDisplay.js`, `comparisonUtils.js`, `relocationEngine.js`, `hazardWindow.js`, `leaderboardUtils.js`) still has the size and modification time it had before this task. No test or app file was touched in `src/lib`.
- **Script purity.** `case-matrix-script.mjs` imports only `node:assert/strict`, `forecastNormalize`, `scoring`, `weatherFinderRanking` and `weatherFinderDisplay` (via the #461 loader). No React, hooks, network or cache modules. I ran it: **51/51 pass, exit code 0**, matching `output.txt`. It uses `assert`, so a mismatch would throw.
- **Independent probes (my own 17 checks, different fixtures, same unmodified functions), all agree with the report:**
  - One NaN hour poisons the day's `windMax`. `windPenaltyPoints(NaN)` returns the maximum, 10. `gustPenaltyPoints(20, NaN)` returns 0. In my fixture the class flips from Ok to Bad against the clean control.
  - All-null hours or absent arrays give 0 even when daily maxima exist (9/12 ignored). The daily fallback appears only when no hourly timestamp matches the date, including when hourly data exists only for another date.
  - Missing wind with severe gust 30 at 03:00 and 2 mm rain: rain weight becomes 0.85 (1.7) instead of 0.45 (0.9). The rain coupling is real.
  - Finder: `[10,null,10]` ranks ahead of `[8,8,8]` with score 4.667. A missing-gust site beats an equal site with a real gust while display marks it wind-complete. A 2-day forecast requested for 5 days averages 2 days while display says incomplete. Driest also ranks the missing-wind site first.
- **hazardDays inert.** In the files I had, nothing except tests sets `hasHazard`, consistent with the report's B7. The repo-wide search itself is CC-attributed.
- **Evidence labelling.** Source-verified, synthetic-executed and unknown are kept apart. Route Planner/verdict consequences are marked source-verified only and handed to #517, as the approved prompt required. No frequency claim is made.

## Notes (non-blocking, for the owner's decision)

- **N1 — how reachable A4b really is.** Provider JSON carries numbers or `null`, not NaN. The realistic path is `null` → 0 (A4c/A4d: unknown reads as calm); NaN needs a non-numeric string in the hourly array. The report's wording "a single bad hourly sample can already swing Ok→Bad" is true for NaN but not for a null sample. Weight the NaN branch as a robustness gap and the null→calm branch as the main exposure.
- **N2 — one extra finding.** `toNum` passes negative wind, so `[-5,-5,-5]` ranks calmest while `getWindWindowCompleteness` rejects it for display (my probe). Provider negatives are unrealistic, so this is only worth a footnote if B is scoped.
- **N3 — B's recommended gust gate has an unknown cost.** The Free result-count trade-off is correctly flagged. How many real sites lack gust data is unknown here, so the owner should treat "complete wind and gust" as a hypothesis to size before approving, not a settled design.
- **N4 — CC-attributed, not independently verified.** The repo-wide `hasHazard` search, "no other consumer of `weatherFinderRanking`", and that no Git/stash operations occurred.

## Decision

The audit gives the owner what is needed: A is larger and should wait for #517; B is small and self-contained. Ready for Ripley's final assessment of this audit lot only. Any implementation needs its own prompt, review and owner approval.

Segðu Ripley: „Jonesy búinn að reviewa CC“
