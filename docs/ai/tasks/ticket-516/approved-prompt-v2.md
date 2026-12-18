# #516 — R1-only execution correction

Issued by Ripley 2026-12-18 from Jonesy's result-review R1 and independent source inspection. This is the narrowly reviewed correction to approved-prompt-v1.md, not a new feature scope or an approval of the existing incorrect demo copy. v1 is immutable. CURRENT must point here at READY_FOR_CC and owner must hand off Prompt approved before execution.

## Only requested change

Brochure uses fixed synthetic dates2026-06-10..12, yet InstantComparison's local demo path reuses weatherFinderPeriodLine (including today). Correct that misleading user-visible period; make its synthetic/example status visible in both IS and EN. No data/decision change.

Read docs/ai/README.md/CURRENT.md, approved-prompt-v1.md for unchanged contracts, result-review.md R1, current InstantComparison/Brochure and related translations/tests. Preserve all existing artifacts. Do not reimplement v1 or pursue optional N1/N2.

1. When InstantComparison has NO externalState (current Brochure local/demo path), use a translated example period such as EN "Example: 3 sample days" / IS "Dæmi: 3 dagar" in the wind qualifier, instead of weatherFinderPeriodLine. A variable count from the established display dates is fine. Optional UTC date range only if simpler than the example text; it is not required. Do not call fixed dates today, current, live or a newly fetched forecast. The example wording must be rendered, not just a source comment.
2. Preserve externalState behavior and HomeDecisionCard homepage wording. Reuse the existing i18n structure with one new key per language if appropriate. Do not edit shared Finder period strings. No changes to helper/date alignment, raw means, units, visibility/paywall gates, score, candidate selection, decision metrics, ranking, recommendations, chips/CTA/analytics, temperature/rain or wind-% omission.
3. Add a focused regression that renders the actual Brochure page or its real local InstantComparison with the exact fixed demo dates, in IS and EN, and asserts visible example wording and no "including today" / "dagurinn í dag meðtalinn". Keep the expected means8.0/3.0 and absent wind percentage. Include an external-state/homepage period regression proving it did not inherit the example label. Do not alter unrelated passing tests to match a false claim.
4. Run changed/new tests plus InstantComparison wind/analytics/temp-qualifier tests and the relevant HomeDecisionCard test. Lint/build once. A small retained browser check of Brochure IS/EN with synthetic/no-network setup is sufficient if available; reuse existing config/tooling, no new harness, no full suite/live calls. Report any unexecuted browser evidence honestly. No three-timezone/mutation requirement for this copy-only fix.

## Lifecycle and limits

On owner Prompt approved verify CURRENT READY_FOR_CC, set CC_IN_PROGRESS, execute R1 only and write docs/ai/tasks/ticket-516/cc-report-r1.md. Update CURRENT report path and set CC_COMPLETE. Next Jonesy rechecks R1 only at docs/ai/tasks/ticket-516/result-review-r1.md, then Ripley final. This is the second result-review round; any third round needs the README owner checkpoint.

Report changed files, exact before/after IS/EN rendered text, test counts, unchanged external/homepage behavior and retained limitations. CC's original full-suite4failures are report-attributed; do not claim a green full suite or independently verified baseline equivalence. #461 is already closed under its separate accepted scope, not reopened by this correction (the old report's blanket “#461 remains open” is stale).

No secrets/.env, live weather request, dependencies, external write, stage/commit/push/deploy or stash/reset/index/worktree mutation. Do not fix unrelated optional notes, known overflow or decision-basis differences. Stop after the false demo-period claim is fixed and focused checks pass.
