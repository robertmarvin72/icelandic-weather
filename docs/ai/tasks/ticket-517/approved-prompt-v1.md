# #517 — bounded wind/gust impact assessment for Route Planner

## Approved execution prompt v1 — 2026-12-18

Jonesy APPROVED on 2026-12-18 without conditions. Execute only on owner Prompt approved while CURRENT is READY_FOR_CC. Owner approved an impact assessment, **no changes to scoring, ranking or recommendations**. Issue fetched OPEN 2026-12-18: https://github.com/robertmarvin72/icelandic-weather/issues/517. Prior #518 Calmest implementation is committed/accepted; don't reopen it or #461/#516.

## Goal / scope

Explain exactly where changing the Route Planner's wind/gust basis from weighted input to raw daily maxima would affect warnings, hazard windows, candidate blockers and verdicts, and what that implies for the remaining #518 normalizer missing-data decision. Deliver a concise recommendation for ONE next scope, not an implementation. Application and test files are read-only.

Read AGENTS.md, CLAUDE.md wind/scoring/canonical-tone/gating rules, docs/ai/README.md/CURRENT.md, #461 scope-assessment/reference cases, #518 audit/result-review including Ripley corrections and Calmest final review. Reuse already-proven null/NaN/day-night examples; no repeat expert research or global inventory.

## Starting source facts (verify current functions before analysis)

- relocationEngine.js imports only utility/normalizer/scoring/config/hazard-window helpers. Its exported relocationEngine(input) accepts already supplied forecast data; do not import relocationService/hooks/cache/provider code to fetch it.
- Internal computeDayWarnings reads normalized windMax/windGust; pickExplainDay exposes those values and warnings. Defaults14/18 wind and20/24 gust may be configurable through getHazardsConfig; distinguish actual engine config from guessed table values.
- Exported decideCandidate and getCandidateHazardBlocker allow real pure decision checks. Warnings influence hasHazardImprovement, roughWeatherWindow, candidate-only high-hazard blocking, bad-score blocking and veto/downgrade logic. A changed wind tier does not by itself prove the final selected candidate or canonical UI tone changes.
- detectHazardWindow/hazardWindow is a separate path from getRoughWeatherWindow; trace their actual inputs/uses, do not equate identically named concepts. deriveRoutePlannerSummary can downgrade move on routeRisk HIGH; useComparisonState/HomeDecisionCard can further override display tone. Distinguish raw engine recommendation, summary verdict, selected candidate and displayed canonical tone.
- #518 showed joint severe weighting: wind>=22 OR gust>=28 can raise the weight applied to wind, gust AND rain. Any raw/daily-fallback normalizer experiment can therefore alter score and rain as well as warning input. This lot must separate these effects, not relabel a whole daily-only run as an isolated warning change.

## Work and bounded evidence

### 1. One short consumer/decision map

Source-trace normalizeDailyToScoreInput→scoreDaysWithRainStreak→computeDayWarnings/pickExplainDay→decideCandidate→ranked/best→deriveRoutePlannerSummary→canonical display dependencies. List quantities (weighted/raw), date/window, m/s, missing behavior and actual output fields for warning reasons, scoring-component explanations and hazard-window wording. Inspect relevant RoutePlannerCard/DetailsModal/narrative/helper consumers read-only; do not audit unrelated UI. Identify which visible fields are penalty points, which are wind values, which labels are #462 wording work. Existing routeRisk raw/coverage fix #460 remains a separate input, not a duplicate implementation target.

### 2. Small current-behavior matrix using real pure modules

Use one fixed synthetic base and one candidate, and at most3 consecutive days per scenario; reuse existing relocationEngine test fixture shape. All forecasts/config/site distances are explicit. Assert hand expectations against unmodified functions with node:assert (mismatch exits nonzero):

- Full valid calm control and same isolated18m/s event at03:00 vs12:00, same provider daily maxima18, realistic wind/gust pairs where possible. Show normalized values, scores, warnings and actual engine recommendation/candidate, not only a penalty.
- Severe-night25/27 reproduces weighted21.25/22.95 vs raw25/27; wind high both, gust warn→high under current default limits. Show whether this particular case actually changes blocker/verdict; don't assume it does.
- No matching hourly timestamps→daily fallback; all-null or missing variable arrays WITH matching timestamps→existing0; one malformed/nonfinite sample (synthetic robustness, not literal NaN from JSON). One partial-day example suffices; no exhaustive cross-product or new missing-data policy.
- A2/3day warning streak case sufficient to exercise actual rough-window/veto logic. Reuse existing roughWindow/badDayVeto tests as hand-reference. Include a base-also-warned control so candidate-only vs shared high-warning behavior isn't conflated.

### 3. Isolate hypothetical warning-basis changes

Keep original normalized/scored day objects, points/baseSitePoints/delta/distance FIXED. For a small number of explicit wind/gust raw-max cases, construct **hand-derived hypothetical warning arrays** from the actual configured thresholds and pass them into the ORIGINAL exported getCandidateHazardBlocker/decideCandidate. Preserve any nonwind warnings and corresponding base warnings. Label these inputs counterfactual, not current engine output or integrated migration. No copied/private computeDayWarnings function, monkeypatch, transpilation rewrite or shadow decision engine; a small hand-case table is enough.

Report actual original vs counterfactual warning types/levels, blocker/rough-window outputs and recommendation. Raw means or higher warning alone aren't proof of candidate reordering. If a best-site/canonical-tone effect is not executed, mark UNKNOWN, source trace only. Real pure deriveRoutePlannerSummary may be used with explicit fixed routeRisk inputs; don't reconstruct nonexported HomeDecisionCard logic in a script. Read-only source evidence and a named future test suffice for unexecuted UI consequences.

Compare three concepts explicitly: (a) adding descriptive raw display only, (b) changing warning basis while scores stay fixed, (c) altering normalization/fallback so scores/rain may change too. Only (b) needs counterfactual execution here; (c) reuses #518 evidence with boundary/unknowns, no new policy prototype. Avoid suggesting null alone fixes unknown downstream: existing consumers may treat null/NaN differently.

### 4. One owner decision / next-step proposal

Recommend one smallest next scope after the evidence: presentation-only separation with unchanged decisions, or separately approved warning-basis migration with demonstrated consequences, or a coordinated explicit unknown-data contract needed before either. Explain the concrete trade-off and which #518A dependencies remain. Do not automatically demand all three be implemented, create issues or start a code fix. Full-valid scoring/ranking is to stay unchanged unless owner explicitly approves a different task. #462 owns text wording, #439 explanations; neither may move numeric triggers to fit prose.

## Deliverables and validation limits

Write docs/ai/tasks/ticket-517/cc-report.md with a concise source map, small current/counterfactual table, evidence grade (source-verified / synthetic-executed / hypothetical-input / UNKNOWN), recommendation and exact owner approval needed. Keep supporting scratch script/output only if executed; reuse #461 extensionless-loader.mjs if necessary. Inspect the complete import chain for purity. Scripts may import existing pure engine/normalizer/scoring/config/summary helpers and node:assert, never hooks/cache/provider/services/JSX. No new dependency/harness/browser globals or exports in application code just to make an audit easier.

Located relevant existing tests: src/lib/relocationEngine.test.js, .timeWeight.test.js, .windRainIndependence.test.js, .roughWindow.test.js, .badDayVeto.test.js, .regression.test.js; routePlannerSummary.test.js and routeRisk.test.js. Read relevant cases only; a targeted pure run is optional when it resolves an ambiguity. **Do not run the unfiltered/full repository suite:** it has known live-network tests and was outside prior approved validation scopes. No lint/build/browser needed for this docs-only audit. No new/edited app tests. A missing execution path becomes a reported limit, not a reason to build an audit framework or enlarge scope. Don't claim provider failure prevalence, forecast accuracy, official warning classification or green full-suite/CI.

## Workflow / stopping

Jonesy approves review draft → Ripley creates approved-prompt-v1.md, CURRENT READY_FOR_CC. Owner Prompt approved → CC verifies pointer, CC_IN_PROGRESS, audit only, write cc-report.md, populate report path, CC_COMPLETE. Jonesy result-review.md then Ripley final assessment of this audit lot only. No implementation authorization from audit PASS; #517/#518 remain unfinished until owner-scoped followup decisions.

No app/test/scoring/ranking/recommendation/threshold/provider changes, .env/secrets, live weather/network probes, external writes, dependencies, stage/commit/push/deploy or stash/reset/index/worktree mutations. Read-only Git/scratch copies only. Stop once this evidence supports one practical owner decision; optional completeness isn't a blocker. Before a third review round apply README owner checkpoint. Unknowns alone do not authorize another research lot.

## Accepted review guidance — same bounded assessment

- Verify production config defaults versus explicit overrides, and requested hourly units by source only. Requesting hourly fields does not prove every live response has complete hourly coverage; daily fallback frequency remains unknown.
- Keep25/27 severe-night as a no-change-control for max-level warning logic. Add ONE informative just-sub-severe night case (e.g.21.9/27.9 at03:00, weighted9.855/12.555) with explicit base/config fixture and hand raw high warnings; assert actual original vs counterfactual decideCandidate result, not an unqualified verdict claim independent of fixture.
- Include actual row.hazardWindow alongside weighted warnings. detectHazardWindow has a separate raw-hourly/narrative path and its own invalid-value behavior; trace its real uses, do not label it the same as decision rough-weather windows or change it here.
- Fixed-score counterfactual (b) isolates warning logic only; current engine shares normalized values between scoring and warnings. Achieving a future warning-only migration needs a separately scoped data boundary; a real normalizer substitution changes both (c). Do not present the hand-array experiment as an integrated migration.
- Use the existing pure decision exports/hand arrays for hard-to-reach rough-window veto cases; don't engineer a complex full-engine fixture just to force a flip. Distinguish no warning from no score/blocker effect for null/NaN/malformed data.
- Source-map RoutePlannerCard's own warning-derived rough window, canonical display override, raw decision analytics and Free identity exposure. Mark unexecuted consequences source-only/UNKNOWN. Keep multi-candidate reorder UNKNOWN in this small one-candidate audit, name the later real-engine test, no sort replica.
- Stop after the concise matrix and one proposal. Jonesy's exploratory fixture outcomes are review-attributed until CC independently reproduces them with retained inputs/assertions. No numerical threshold/weight policy recommendation is authorized as implementation.

N1–N8 are bounded execution notes, not additional conditions/review gates. No application, scoring, ranking or recommendation changes.
