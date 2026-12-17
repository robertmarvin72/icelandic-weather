# #461 — bounded implementation: homepage daily wind maxima

## Approved implementation prompt v1 — 2026-12-17

Jonesy APPROVED without conditions on 2026-12-17. Execute on owner handoff Prompt approved while CURRENT is READY_FOR_CC. Owner explicitly approved Option B after the audit PASS: raw daily wind/gust display AND raw-basis ForecastTable wind/gust caution evaluation and gust visibility. This is a new implementation deliverable, not an audit correction round. Preserve all parent task audit artifacts.

### Required context and smallest complete outcome

Read AGENTS.md, relevant CLAUDE.md rules, docs/ai/README.md/CURRENT.md, parent ticket-461 cc-report.md, result-review.md including Ripley's corrections, and reference-cases.md. Do not repeat the audit or expert research. Existing UI entrypoint is the homepage forecast table, reached by selecting a campsite.

Show actual provider daily maximum wind and gust in ForecastTable, with matching table cautions. Keep existing weighted scoring inputs and every other decision consumer unchanged. No API/provider/gating changes, new thresholds, dependencies, architecture or new page.

### Data flow and field contract

1. Inspect current useForecast row assembly, App rowsWithDay spread, ForecastTable numeric/warning/gust/tooltip paths before edits. `forecastCache.js` already requests daily windspeed_10m_max/windgusts_10m_max with windspeed_unit:ms; api/forecast.js forwards this. Source evidence, not proof every response has valid values. No live request needed.
2. Add `windMaxDisplay` and `windGustDisplay` to useForecast rows **after** `scoreSiteDay(row)`, following summaryCode/summaryTextKey's presentation-only enrichment pattern. Read the same row/date's provider daily maxima, align against daily.time (current normalized map order may be used if verified). Do not substitute a different day or derive maxima from a partial hourly series.
3. Valid raw daily values are typeof number, finite and >=0. Missing key/slot, null, undefined, string/boolean, NaN, Infinity, negative become null. Genuine zero remains zero. Never fall back to weighted windMax/windGust, including when display fields are absent. Keep wind and gust independent. A small local pure helper is permitted if useful for focused validation; no framework/configuration layer.
4. Do not modify forecastNormalize.js or scoreSiteDay/scoring logic, legacy windMax/windGust values, existing summary/rain/temperature fields or provider/cache contracts. App's spread should carry the added fields; no extra fetch/cache version or forecast clipping. Decision code may receive enriched rows but must continue reading its existing fields.

### ForecastTable behavior — approved B

- Main wind number reads windMaxDisplay; gust badge number/tooltip reads windGustDisplay. Reuse existing convertWind, formatNumber and WIND_UNIT_LABEL (m/s or kn, not mph). Invalid wind shows the existing dash; invalid gust has no fabricated number/badge.
- The gust badge remains conditional at **15 m/s**, now evaluated on valid windGustDisplay in base m/s BEFORE unit conversion. This gate change is explicitly authorized.
- In `computeWarningsFromRow`, ONLY wind/gust axes move to valid display fields. Keep HAZARDS_V1 thresholds/comparators exactly unchanged: windWarn14, windHigh18, gustWarn20, gustHigh24 (verify actual source). Rain/temperature axes remain unchanged. All table consumers of this same warning set (row emphasis, caution labels/reasons/aria and source-note visibility) must agree with it; do not leave one dependent table affordance on legacy fields. Preserve HazardSourceNote / own-assessment vs official-warning distinction.
- Missing raw wind/gust means no evidence for a caution on that axis; do not add safe/calm/low-risk copy or clear a valid rain/temp caution. No global missing-data redesign.
- The score pill/points/class stay exactly unchanged, even when a raw maximum now produces stronger table caution. This is intentional: the score uses time weights. Keep scoring tooltip numeric wind bound to legacy windMax; clarify IS/EN that this is the scoring input and **can be time-weighted** (daily-only fallback is raw). Do not convert this weighted quantity to an asserted physical wind maximum. Preserve other tooltip values. No raw value fed into score calculation.
- Use i18n keys for new/changed copy. Clear date-neutral period wording for every forecast row: IS “Mesti vindur dagsins”, EN “Daily max wind”; gust tooltip IS “Mesta vindhviða dagsins”, EN “Daily max gust”. Compact mobile header may remain short if a readable nearby explanation supplies daily-max meaning; a hover-only title is insufficient on phone. One short shared table note is enough: explain numbers are daily maxima and scoring wind can be weighted by time of day. Exact concise phrasing may be adapted without another copy-only owner gate. Do not label future days “Today's max”.

### Explicit unchanged boundaries

No edits to scoring rules/weights, normalization zero/NaN behavior, rankings/ordering, comparisonUtils, HomeDecisionCard.hasRoughWeather or canonical stay/move/consider/CTA, weather voice conditions/text, Weather Finder, leaderboard, CampsiteComparisonSection, Route Planner/relocation/routeRisk, thresholds, entitlement/payment, units conversion or data sources. #461 is only partially completed by this slice: remaining text/recommendation consumers stay documented/deferred, not silently called fixed.

### Focused checks (existing tests actually located)

Existing: `src/hooks/useForecast.scoringInvariance.test.js`, `src/hooks/useForecast.provenance.test.js`, `src/components/ForecastTable.hazardCaution.test.jsx`, `.analytics.test.jsx`, `.temporalSummary.test.jsx`, `.weatherPresentation.test.jsx`; `src/lib/forecastNormalize.windRainIndependence.test.js`, `scoring.windRainIndependence.test.js`, `scoring.test.js`, `comparisonUtils.test.js`, `weatherVoiceEngine.test.js`, `weatherFinderDisplay.test.js`. Inspect current contracts, choose directly relevant coverage. There is no existing generic ForecastTable.test.jsx/useForecast.test.js/forecastNormalize.test.js. New focused files are allowed; name them as NEW, not existing evidence.

Required evidence:
1. Hook integration against mocked provider: full same-date raw fields are added after scoring; scores/class/penalties and all prior scoring-facing row values equal the unmodified normalize→score baseline for identical fixture inputs. Isolated18 at03:00 vs12:00 gives raw18 both, legacy8.1 vs18 retained. Daily-only fallback and partial/all-null/NaN hourly cases do not contaminate valid daily display or change old normalization. Missing raw daily value never borrows weighted value. No additional request.
2. Render actual ForecastTable: raw18 with legacy8.1 now shows18 and high wind caution; raw16 warns; below14 does not. Raw20/22 with legacy9/9.9 shows gust22 (gate>=15), table wind high/gust warn; raw25/27 with legacy21.25/22.95 shows high gust tier. Use physically plausible wind/gust fixtures for new tests where possible; the audit's low-gust fixtures only isolate wind mathematically. Test exact relevant boundaries and one independent wind/gust missing case, true zero, invalid raw with valid weighted, and preserved rain/temp caution. Keep reasons/highest-level selection consistent with existing pattern.
3. Verify table source-note visibility/aria and score-tooltip distinction on a divergent row. Metric/imperial rendering with thresholds still in m/s, both IS/EN including date-neutral label. Update old direct-row fixtures to provide explicit valid raw display fields where testing unrelated table behavior; do not add weighted-field production fallback to keep old tests green.
4. Run focused hook/table/helper tests and relevant existing normalization/scoring/comparison/voice regression tests. Parity means unchanged outputs for identical inputs before/after enrichment, not equal scores between night/day. No full exhaustive suite required. Lint/build once after implementation.
5. One small real-browser check using synthetic stubbed provider responses before page navigation (no live weather call), homepage table at phone and desktop, both languages, same divergent row and raw-missing state. Confirm readable daily-max meaning, consistent cautions/gust visibility, no new overflow, unchanged score, hourly detail still reachable. Reuse existing browser/test tools; no new dependency or harness system. Keep owner's dev server undisturbed; report any browser limitation honestly.

### Deliverables / workflow / stopping

Once Jonesy approves, Ripley creates an immutable approved implementation prompt referenced by CURRENT. On owner's Prompt approved, CC verifies READY_FOR_CC, sets CC_IN_PROGRESS, implements this slice, writes `docs/ai/tasks/ticket-461/implementation/cc-report.md`, updates report pointer and sets CC_COMPLETE. Jonesy reviews at implementation/result-review.md; Ripley final assessment. Do not overwrite parent audit report/review or parent approved-prompt-v1.md.

Report changed files, focused checks, before/after reference examples, approved table-trigger behavior change, unchanged score/decision evidence, limitations and deferred consumers. Keep docs/evidence proportional. No stage/commit/push/deploy, GitHub/Drive changes, secret/.env reads, live provider calls, or dependency installation. If correct behavior needs an excluded decision consumer change, demonstrate why and STOP for owner scope approval; do not broaden. A stronger raw-basis table caution alongside an unchanged weighted score/voice is the explicitly accepted boundary, not permission to synchronize those engines. Stop once this MVP and checks pass; optional hardening does not trigger another loop. Apply README checkpoint before a third review round of this implementation deliverable.

### Accepted review clarifications (same bounded scope)

- Verify display values stay aligned across at least two dates with different daily maxima. The normalizer's one-to-one daily.time map permits using its verified index.
- Inspect shared translation-key consumers; use table-specific new keys where changing a shared key would alter another surface. New tooltip clarification must be translated IS/EN. The explanatory note is visible whenever table wind numbers are visible, not hidden in a separate closed disclosure.
- Verify all production ForecastTable callers get enriched useForecast rows. If an independent production source would lose wind display/cautions, report and STOP for owner scope decision; do not introduce weighted fallback. Test mocks may be updated explicitly.
- Prove warnings use new fields exclusively in BOTH directions (low legacy/high raw and high legacy/low raw). Strict numeric validation applies to gust visibility as well as wind/gust cautions; no Number(x) coercion.
- In cc-report show the accepted remaining cross-surface mismatch: raw18 at03:00 produces a table high caution while the existing weighted score/voice/decision outputs stay unchanged. Do not fix those other consumers or the severe-weight discontinuity.

Jonesy's intended independent result-review checks remain recorded in prompt-review.md. They do not add mandatory three-timezone or mutation-test work for CC beyond the focused validation above; optional hardening must not expand this approved MVP.
