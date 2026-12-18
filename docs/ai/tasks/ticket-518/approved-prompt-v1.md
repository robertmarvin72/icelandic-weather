# #518 — bounded impact assessment: missing wind data

## Approved execution prompt v1 — 2026-12-18

Jonesy APPROVED without conditions on 2026-12-18. Execute only on owner Prompt approved while CURRENT is READY_FOR_CC. Owner approved a bounded impact assessment **without changes to scoring, ranking or recommendations**. Issue fetched OPEN 2026-12-18: https://github.com/robertmarvin72/icelandic-weather/issues/518.

## Outcome / scope

Give Róbert a short, evidence-based decision about two distinct missing-data problems: (A) hourly wind/gust normalization, and (B) Weather Finder ranking. Reuse #461's already-proven cases, trace their actual consequences, recommend the smallest separate implementation scopes. **Application code and tests stay read-only.** No live data/probes, new framework, production fix or new missing-data policy enacted in this lot.

Read AGENTS.md, CLAUDE.md Wind Data/forecast/scoring/canonical-tone rules, docs/ai/README.md/CURRENT.md, #461 scope-assessment.md, reference-cases.md and final reviews under weather-finder/ and weather-voice/, and #516 final review for the new separate display contract. Do not repeat #437 expert research or redo all consumer inventories.

## Current facts to confirm before analysis

- forecastNormalize.js: matching hourly timestamps set found=true even when wind/gust values are missing. Number(value ??0) turns null/undefined into0; NaN can poison the daily maximum. Daily fallback uses nullish checks, not a finite-value fallback. Wind/gust severe weighting is joint (wind>=22 OR gust>=28 raises the time weight); the SAME weight also affects rain. A proposed validity change may therefore affect more than the missing axis; identify actual coupling, do not fix it.
- Homepage useForecast normalizes then scores; separate validated raw windMaxDisplay/windGustDisplay are added afterwards. Table/Tjaldur/raw-comparison display fixes are committed; do not replace them with this audit's experimental values.
- Finder uses useLeaderboardScores raw daily rows, not hourly normalization. weatherFinderRanking.js computeMetrics coerces non-number/nonfinite to0, averages over its sliced row count, and all THREE modes use avgWind (calmest also avgGust/hazardDays). Existing negative numbers pass toNum. New display completeness hides bad/incomplete wind numbers, but does not change candidate rank or repair missing gust input.
- comparisonUtils excludes missing finite wind values from its mean; scoring has its own fallbacks. Setting windMax=null in isolation is **not proof that unknown stops being calm downstream**. Trace the current consumers before recommending null as a full fix.

## Work — one concise report and one optional small executable case script

### A. Normalizer path and policy impact

Trace normalizeDailyToScoreInput→scoreSiteDay→homepage/comparison and relocation warning/decision consumers far enough to name the concrete affected outputs. Record which path is source-verified vs actually executed. Table/Tjaldur now read raw display fields; do not claim a normalizer change automatically alters their wind values. Actual recommendation change must be supported by a real pure decision call or marked unknown; a wind-penalty change alone does not prove a verdict flip. Avoid a whole Route Planner audit (#517 owns its broader wind-basis impact).

Retain/reproduce a SMALL case matrix against unmodified pure functions:
- Full valid24 hourly samples, true calm0, and isolated18 at03:00 vs12:00 as unchanged reference controls.
- No matching hourly day → existing daily fallback.
- Matching timestamps but all wind/gust null, daily maxima present, then daily maxima missing; distinguish variable absent from timestamp/day absent.
- One missing wind with valid gust, converse missing gust with valid wind, one NaN, and a partial-day time axis. Use a parametrized table for undefined/nonfinite/string/boolean/negative where useful, not an exhaustive cross-product.
- One severe gust case with missing wind (or converse) to expose joint weight/rain coupling.

Show current normalized wind/gust, relevant penalty/score and actual unknown/fallback handling. Propose at most two minimal policy choices: explicit insufficient status propagated to affected decision consumers vs a clearly qualified valid daily fallback where appropriate. Do NOT silently select a completeness percentage or assume raw fallback is equivalent to weighted scoring. A raw fallback can increase a score penalty; demonstrate that cost. An axis-specific fallback can interact with the other axis; explain it. Valid full-data results and current weight/threshold rules must stay unchanged in any future option unless owner explicitly decides otherwise.

### B. Finder ranking path and smallest implementation choice

Use unmodified rankCalmest/rankWarmest/rankDriest on a few hand-explained synthetic sites:
- A wind[10,null,10] vs B[8,8,8], same gust/hazard/other fields, showing A's false calm advantage (6.67 vs8) and existing visible insufficient-data state.
- All missing wind/gust vs valid calm; missing ONLY gust with complete wind; true zero; full valid control. State actual composite score and rank, not only avgWind. Short forecast selected for a longer3/5/7 window must be recorded as incomplete, not a valid shortened comparison. Null does not become “observed zero”.
- Record that warmest/driest ALSO use avgWind, without automatically widening the first fix into every metric/mode. Missing temperature/rain/hazard is a separate boundary; do not certify overall rank quality from wind completeness alone.

Offer one recommended SMALL first slice, for example eligibility for Calmest on complete valid wind AND gust over the selected window, with no-data state if none qualify, versus an explicitly unknown/unranked group. Counterfactual scores/order may be calculated in a tiny offline simulation or by feeding explicitly selected fixtures to the original rank functions, **never by editing application ranking code**. Label hypothetical policy results clearly; no shadow ranking engine/framework. Explain any Free/Pro result-count/empty-state consequence while preserving shared raw inputs and existing access limits.

### C. Owner decision, dependencies and closeout

Separate decisions for A and B. Recommend which to implement first with a concrete reason and scope, show who would change rank/score/verdict, and propose minimal acceptance checks. A may need coordinated consumer handling and be larger than B; say so instead of building it. Future implementation needs its own prompt/review and explicit approval for the displayed impact. This audit does not authorize changes to current scores, lists or recommendations.

## Evidence and execution limits

Use existing #461 scratch/extensionless-loader.mjs only if plain Node imports need it. A task-local script/output is allowed; inspect imports for purity. Import only existing pure modules (normalizer/scoring/ranking/comparison and already-pure decision helpers if needed), not React/JSX/hooks/cache/provider modules. No new harness, dependency or browser shim. If real verdict integration needs app/runtime setup, mark that outcome unknown and give the smallest required later check; do not build a testing system to eliminate every unknown.

Existing relevant tests actually located: src/lib/forecastNormalize.windRainIndependence.test.js, scoring.windRainIndependence.test.js, scoring.test.js, weatherFinderRanking.test.js, weatherFinderDisplay.test.js; src/hooks/useForecast.scoringInvariance.test.js, useLeaderboardScores.windRainIndependence.test.js. Locate only additional directly useful coverage. No new/modified application tests. A focused existing pure test run is optional if it resolves a concrete ambiguity; no full suite, lint/build or browser required for a read-only assessment. Full-suite tests may perform real network calls; do not run them here. Use synthetic fixtures, hand expectations and exit-code/output evidence; log output is not an assertion unless it actually checks expectations.

No false production frequency/prevalence claim: synthetic cases prove reachable behavior, not how often upstream omits data. Evidence columns: source-verified / synthetic-executed / hypothetical-policy / unknown. Do not turn external expert feedback into institutional approval.

## Deliverable / workflow / STOP

Write docs/ai/tasks/ticket-518/cc-report.md: two short impact tables, current/proposed behavior, known downstream coupling, one recommended next slice and separate owner decisions, unchanged full-valid controls and limitations. Retain a small task-local script/output only if used. No sprawling document set or automatic new issues. #461 and #516 are closed; don't reopen them. #517 broader Route Planner impacts and #462 wording remain separate. #460 is a different already-closed route-risk unknown-data fix, not proof these problems are solved.

After Jonesy approves Ripley creates approved-prompt-v1.md, CURRENT READY_FOR_CC. Owner Prompt approved → CC verifies pointer, sets CC_IN_PROGRESS, performs audit only, writes report, populates path and sets CC_COMPLETE. Jonesy result-review.md → Ripley final assessment of this **audit lot only**, not whole-ticket completion.

No app/test/provider/cache changes, secret/.env reads, live network weather calls, dependencies, external writes, stage/commit/push/deploy or stash/reset/index/worktree mutation. Read-only Git/scratch copies allowed. If a real integration result cannot be established inside these limits, record it honestly; do not ask for bigger scope just to perfect the audit. Stop when the owner has sufficient evidence for a minimal next decision. Before any third review round apply README's owner checkpoint.

## Accepted review guidance — same bounded audit

- Record the actual different scoring effects of null vs NaN, including wind/gust/rain penalties, rather than describing every invalid value as calm. Verify real function outputs with hand expectations; a NaN-poisoned wind can receive maximum wind penalty while other gust/severity paths treat invalid data differently.
- Distinguish missing matching timestamps (daily fallback), matching timestamps/all-null values (0), and matching timestamps/missing variable array (undefined coerced0). Do not conflate these.
- Repo-wide source-search hasHazard assignment and real Finder callers. If real leaderboard rows never supply it, state the currently inert hazardDays term and mark explicit hasHazard fixtures test-only; do not infer production runtime prevalence beyond source wiring.
- Use existing pure comparison functions for classification/tier evidence where possible. Local HomeDecisionCard rough-weather logic and full Route Planner verdict are not to be copied into a shadow function; mark unexecuted verdict effects unknown instead.
- Finder counterfactuals state composite scores/order and consequences for limited Free results and no eligible sites. No actual filter/ranking/empty-state implementation.
- Keep one concise A table, one B table and minimal supporting script. Executable evidence must assert hand expectations and fail with a nonzero exit on mismatch, not merely log values.

N1–N6 are bounded execution guidance, not a new gate or permission to enlarge the audit. Scoring/ranking/recommendations stay read-only.
