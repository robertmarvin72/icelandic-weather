# #517 — bounded wind/gust impact assessment for Route Planner

## Ripley initial prompt v1 — 2026-12-18

For Jonesy prompt review only, not execution authorization. Owner approved an impact assessment, **no changes to scoring, ranking or recommendations**. Issue fetched OPEN 2026-12-18: https://github.com/robertmarvin72/icelandic-weather/issues/517. Prior #518 Calmest implementation is committed/accepted; don't reopen it or #461/#516.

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

## Jonesy review v1 — 2026-12-18

**Verdict: APPROVED** (docs-only audit; no REVISE condition). N1–N8 are execution notes for CC, not blockers. I verified Ripley's source claims against current files and ran my own synthetic probes through the unmodified `relocationEngine`/`deriveRoutePlannerSummary` in a sandbox (TZ=UTC, America/New_York, Asia/Tokyo; no app file changed, no live call).

### Verified facts
- Import chain is pure: `relocationEngine.js` imports only `utils/distance`, `forecastNormalize`, `scoring`, `config/hazards`, `hazardWindow`; none of those import anything. Engine imports are extensionless → the #461 loader is needed for a Node script.
- Actual config: `HAZARDS_V1` wind 14/18, gust 20/24, rain 12/20; override only via `config.hazards`. `useRoutePlanner` passes no `config` → production uses these defaults (resolves the "may be configurable" wording).
- Production forecasts always request hourly `windspeed_10m`/`windgusts_10m` (`windspeed_unit: "ms"`), so the weighted hourly path is the production path; the daily fallback occurs only when no hourly timestamp matches the date.
- 03:00 vs 12:00 isolated 18 m/s (daily max 18 both): 03:00 → weighted 8.1, no warning, windPen 1, engine MOVE; 12:00 → 18, wind high, windPen 10, STAY via `hazardBlockMode: "stay"`. Confirmed (P2a/P2b).
- Severe night 25/27 → weighted 21.25/22.95, wind high + gust warn (P3). Prompt's numbers are right.
- `deriveRoutePlannerSummary` downgrades move→consider on routeRisk HIGH and ignores `hazardBlocked` (P7).

### Notes
- **N1 — severe-night 25/27 cannot change anything; add one case that can.** `warningSeverityRank` collapses to max level, so gust warn→high is a no-op when wind is already high. I ran the original vs counterfactual arrays through `decideCandidate`: identical (stay / `routeHazardBlockerStay`). Keep it as a documented no-change control, but the informative case is night raw just under the severe thresholds, e.g. 03:00 wind 21.9 / gust 27.9 → weighted 9.855/12.555, zero warnings, engine MOVE today; hand-built raw warnings (wind high, gust high) → STAY. That is the realistic "night hides a hazard" case.
- **N2 — `detectHazardWindow` is already raw-basis.** It reads raw hourly values against windWarn 14 / gustWarn 20 / rainWarn 12 per hour, and feeds only narrative (`routeHazardWindow*` keys, no wind number); it does not feed `decideCandidate`. Today it already disagrees with the weighted warnings: in P2a and the N1 case the row has `hazardWindow = passingStorm (1 h)` while warnings are empty and the verdict is MOVE. Put this in the matrix (it is just `row.hazardWindow`) and state it as an existing inconsistency, not as a migration target. Note it also coerces non-number samples to 0.
- **N3 — (b) is only hypothetical.** Score and warnings share one `windMax`: P2a→P2b changes points 8→0 and windPen 1→10 together with the warnings. So any real normalizer change is (c); (b) with fixed scores isolates only the decision logic. The report should say this in one sentence so (b) is not read as an achievable migration.
- **N4 — rough-window veto is hard to reach through the real engine.** Warn-level wind (≥14 m/s) already costs ≥6 penalty points, so candidates usually lose on score first. P5a (candidate warned 3 days at 15/17, base calm): delta −0.11 → STAY (blocker mode consider). P5b (base also warned): MOVE, the veto does not fire since candidate window is not longer than base. Use hand arrays / the existing `roughWindow` and `badDayVeto` tests for the veto, as the prompt already allows; do not engineer a full-engine case.
- **N5 — missing/malformed behavior to state precisely.** (P4a) no hourly → daily 18/20 → high regardless of hour. (P4b) hourly timestamps match but arrays null → `Number(null ?? 0)` = 0 and the daily 20/30 is ignored; no warning, MOVE. (P4c) one non-numeric hourly sample → `windMax` NaN: `typeof NaN === "number"` but `NaN >= 18` is false → no warning, yet windPen 10 / points 0 → `candidateOnlyBadScoreDay` → consider/blocked. "No warning" does not mean "no effect". Label P4c synthetic, as the prompt says.
- **N6 — consumers to add to the map (source trace only).** `RoutePlannerCard` re-derives its own rough-window/rank from `warnings` (`getRoughWeatherWindowFromDays`, ~L655–720) — a second consumer; `displayDecisionLower` (comparisonState override) lives in `RoutePlannerCard`, not only `HomeDecisionCard`; `stay_recommended`/`move_recommended` analytics use the raw `decisionLower`, so a warning-basis change would shift GA4 event rates; `hideDestinationForFree` hides identity for move/consider but not stay, so STAY↔MOVE flips change Free exposure. Mark all UNKNOWN/source-verified, no execution.
- **N7 — best-candidate ordering stays UNKNOWN.** The ranked sort uses `recommendationRank`, `hazardImproved`, delta; showing reordering needs two candidates and a sort replica, which the prompt forbids. Keep it UNKNOWN with the named future test.
- **N8 — keep it small.** Stop after the matrix (calm, 03:00/12:00, N1 case, daily-fallback, null arrays, one NaN, 3-day streak + base-warned control) and one owner proposal. No new policy, no scoring/threshold proposal. My own recommendation to test against: presentation-only/no-decision-change first; any warning-basis change must be a separate owner-approved scope, because it flips MOVE↔STAY for night-only events and also moves scores (c).

Prompt is fit for Ripley to create `approved-prompt-v1.md`. Nothing here authorizes implementation.
