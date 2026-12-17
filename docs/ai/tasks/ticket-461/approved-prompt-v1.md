# #461 — aðgreina birtingarvind frá skorunarvindi

## Approved execution prompt v1 — 2026-12-17

Jonesy APPROVED without conditions on 2026-12-17. Execute only on owner handoff Prompt approved while CURRENT is READY_FOR_CC. Owner: Róbert. Issue: https://github.com/robertmarvin72/icelandic-weather/issues/461 (open, fetched 2026-12-17, no comments).

### Outcome and bounded scope

Prepare the smallest actionable separation of physical wind display/text values from time-weighted scoring inputs. This first lot is a **read-only application audit plus implementation proposal**, using #437's existing findings rather than repeating that research. Write task evidence/docs only; do not change application code, tests, provider requests or shared data contracts yet. The issue explicitly requires owner-approved scope before effects on recommendation/text criteria/safety triggers. Current source confirms those consumers share `windMax`.

Deliver one concise consumer matrix and one recommended first implementation slice, with concrete sample outputs and remaining consumers. Owner will choose that implementation scope after result review. Audit completion is not whole-ticket completion.

### Already confirmed by Ripley (verify current paths, do not assume old line numbers)

- `src/lib/forecastNormalize.js`: hourly wind and gust are multiplied by hour-of-day weights before maxima are computed. With no matching hourly data, `windMax`/`windGust` fall back to provider daily maxima. Null hourly entries are currently coerced to zero. Preserve this scoring behavior; identifying it is not permission to fix it.
- `src/hooks/useForecast.js` normalizes daily/hourly and supplies the homepage rows. Follow the actual row construction to `src/App.jsx` and its consumers.
- `ForecastTable.jsx` displays `r.windMax`, conditionally displays `r.windGust >= 15`, shows a scoring tooltip, and also computes warnings from these values. Changing a displayed gust must not silently change badge visibility or warning thresholds.
- `comparisonUtils.js` averages the first three `windMax` values and uses that result in classification; `HomeDecisionCard.jsx` also uses row wind/gust in rough-weather detection. `useWeatherVoice.js` passes weighted `windMax` to `weatherVoiceEngine.js` thresholds.
- `weatherFinderRanking.js` computes both ranking and displayed metrics from shared values. **#444 already added a presentation helper**: inspect `weatherFinderDisplay.js`, `WeatherFinderCard.jsx` and their current callers before proposing another path or reviving old missing-data bugs.
- `useLeaderboardScores.js` builds rows from raw provider daily fields, not necessarily the homepage normalizer. `CampsiteComparisonSection.jsx` also uses raw daily fields. Do not claim every similarly named field is weighted.

### Required reads

Read AGENTS.md, relevant CLAUDE.md rules (forecast/scoring/gating, canonical tone, semantic weather labels), docs/ai/README.md and CURRENT.md. Read #437 `research-report.md`, relevant F-02 / INV-A09–A14 rows in `inventory.md`, and applicable `reference-cases.md` (locate the exact retained reference-case file if named differently). Read #444's final report/review and current display implementation; #460 only for relevant missing-data constraints. No repeat expert-source research.

### Work

1. Trace current raw data → normalization → scoring/row assembly → selected consumers. Include homepage ForecastTable numeric column/gust badge/scoring tooltip/warnings; homepage comparison/canonical decision; Weather Finder display/ranking; weather voice text/trigger; campsite comparison; hourly modal. Briefly register relocation/route-planner and remaining `windMax`/`windGust` consumers, with precise unresolved boundaries. Use `rg`; no exhaustive whole-product audit. Mark live vs standalone/demo/legacy surfaces.
2. Consumer matrix: source field/function; weighted or raw; time window/timezone; wind vs gust; units/conversion; missing-value behavior; visible IS/EN wording; shared decision/threshold dependency; selected for proposed slice vs deferred with reason. Distinguish source-verified, synthetic-executed and unknown. Do not infer production frequency from code.
3. Define a minimal proposed presentation contract using existing requested data. Recommend raw **provider daily maximum wind and daily maximum gust**, separately named and explicitly per provider calendar day, if available. State whether hourly-only derivation is necessary; do not call partial hourly maxima a full-day maximum. Specify null/nonfinite/negative/missing behavior without inventing mean wind or calm. Raw hourly wind is not a gust; a mean of daily maxima is not mean wind. Keep weighted score fields separate and unchanged. Assess existing cache/row enrichment requirements without implementing them or adding dependencies.
4. Produce offline synthetic reference cases using only pure existing modules, if execution helps prove the issue: identical isolated 18 m/s event at 03:00 versus 12:00, corresponding distinct gust values; daily-only fallback; absent/partial/null/NaN data; true zero; metric/imperial formatting; IS/EN proposed labels. Explicitly show old scoring input versus proposed display value. For the isolated 18 event with other hours zero and sub-severe gusts, expected weighted wind is 8.1 at 03:00 vs18 at12:00, while raw daily maximum is18 in both. Use hand expectations, label all examples synthetic. No browser/provider requests. Scripts may live under this task folder; do not import fetch/cache/hooks/components with side effects.
5. Recommend **one** small implementation slice, preferably the homepage numeric wind/gust display plus necessary presentation-only row plumbing. Identify exactly what remains unchanged (scores, ordering, stay/move/consider, voice conditions, safety triggers, badge visibility) and what is deferred. If keeping existing triggers while changing the displayed number creates a visible inconsistency, illustrate it and offer the smallest explicit owner decision; do not hide it or silently broaden scope. Include IS/EN proposed period/maximum labels and honest scoring-tooltip wording. Do not implement a new mean, change thresholds or remove warnings to avoid the issue.
6. Define focused acceptance/tests for the proposed slice: day/night raw display parity with unchanged weighted scoring, daily fallback, missing vs zero, wind/gust separation, units/languages, unchanged score/rank/recommendation/trigger outputs for identical inputs, browser check of selected UI. Name relevant existing tests after locating them, not invented paths. Do not require a full suite or live API check for this audit.

### Deliverables and stopping

Write `docs/ai/tasks/ticket-461/cc-report.md` with matrix, evidence/reference cases, proposed contract, recommended slice, unresolved consumers and one clear owner decision. Small supporting script/output only if useful; no framework, no sprawling artifact set. No application change. No newly claimed official meteorological classification or source endorsement. No live weather call, secrets/.env, Drive or GitHub mutation, stage/commit/push/deploy, or dependency installation.

If an existing source is missing, record the concrete limitation and continue independent work; do not fabricate it. Stop before any broader implementation. Jonesy should assess correctness and actionable MVP scope, not require optional hardening. Before a third review round apply the README owner checkpoint.

Once an approved prompt exists and owner sends Prompt approved: verify CURRENT READY_FOR_CC, set CC_IN_PROGRESS, perform this audit, write report and set CC_COMPLETE with exact report path. Jonesy result review then Ripley final assessment of this lot; clearly state #461 remains unfinished until the separately approved implementation. No automatic next implementation round.

### Accepted review guidance (bounded clarification, not expanded scope)

Jonesy's v1 review is preserved in prompt-review.md. Apply its useful clarifications within this same audit:
- Include one severe night example: isolated 25 m/s at03:00 with appropriate gust below28 gives25×0.85=21.25 weighted versus25 raw; compare actual HAZARDS_V1 thresholds without importing JSX. Do not assume that this particular example produces no warning: calculate the actual outcome.
- Distinguish null/undefined→0 from NaN propagation; include all-null hours (no daily fallback) and partial-day hours. Record only, never fix current scoring behavior.
- Verify requested daily fields and m/s unit assumptions through request/proxy/cache source before claiming availability. No live call.
- Prefer the existing useForecast presentation-only enrichment pattern after scoreSiteDay (summaryCode/summaryTextKey) when proposing display fields. Do not change normalization now.
- Keep the full matrix for the main table/tooltip/warnings, voice, comparison/decision, Finder, leaderboard/campsite comparison. Other consumers need only a concise boundary entry.
- Present the smallest display-only slice with existing triggers unchanged and any inconsistency explicitly explained. Contrast broader trigger migration only as an unapproved owner option; do not implement either option in this audit.
