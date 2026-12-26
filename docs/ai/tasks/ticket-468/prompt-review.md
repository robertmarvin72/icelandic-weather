# #468 — selected forecast-day visibility

## Ripley prompt v1 — Jonesy review requested

PROMPT_REVIEW only. Jonesy appends APPROVED/REVISE; no implementation. CC executes only an approved-prompt-vN.md referenced by CURRENT at READY_FOR_CC.

### Authorized outcome and scope

Owner approves [#468](https://github.com/robertmarvin72/icelandic-weather/issues/468): verify all selected forecast dates are represented in the campsite travel advisor result, or clearly explain missing data, and fix demonstrated presentation deviations. Scoring, recommendations and access rules remain unchanged. #467 is owner committed/pushed, production phone/IS/EN accepted and GitHub closed. Prior Winter Route priority gate is satisfied by completed work and owner's explicit selection of this lot. #505 monitoring remains parked.

Entry: homepage → campsite travel advisor / Better weather nearby → existing window settings → result → candidate details/day comparison. This is not /route-weather or Fjallabak. Keep existing controls and product parameters: Pro currently selects 2–5 days; Free preview uses effectiveWindowDays=1. Test one day via that existing preview (and focused component fixture), not by widening the Pro slider or Free entitlement. No new page, date picker, dashboard or general availability framework.

### Read-first audit

Read AGENTS.md, CLAUDE.md and docs/ai/README.md/CURRENT.md. Trace current data flow before edits:

- src/App.jsx RoutePlannerCard integration and canonical homepage decision surface.
- src/components/RoutePlannerCard.jsx: windowDays state/default3, isPreview/effectiveWindowDays, advanced input min2/max5, hook inputs, loading/result/unavailable states, candidate details props and display tone.
- src/hooks/useRoutePlanner.js: tomorrowISODate is UTC; request days=effectiveWindowDays, result reset/cancelled guard, enrichWithBaseDays date-key merge. Do not confuse number of returned rows with requested window.
- src/lib/relocationService.js, relocationEngine.js, routePlannerSummary.js read-only: days/startDateISO, sliceWindow finds start date then positional slice, result.explain.base.windowDays and ranked[].windowDays, unavailable scoring paths, requested-window metadata. These are investigation leads, not proven UI defects. Do not change selection/aggregation or normalize/filter engine data to make tests pass.
- src/components/RoutePlannerDetailsModal.jsx: candidate.windowDays.slice(0,windowDaysCount), verdictRows, labels using days.length, RouteCompareTable and advanced rows. src/components/RouteCompareTable.jsx and routePlannerDetailsHelpers.js: date mapping, truncation, formatting and unavailable values.
- Existing tests alongside these modules: RoutePlannerCard.test/canonicalTone/caution, useRoutePlanner.test, RoutePlannerDetailsModal.test/a11y, RouteCompareTable.test, routePlannerDetailsHelpers.test; scoringAvailability tests and relocation regressions only as relevant to proving unchanged behavior. Preserve #440 modal lifecycle/focus/scroll behavior, #517/#518 unavailable/caution contracts and #439/#442 explanations/comparisons.

Record a small expected-versus-rendered date table for 1/2/3/5 days: requested UTC start date/count, available base/candidate dates, returned dates, visible dates and any missing-data explanation. Do not infer expected dates from the already shortened array. Use existing request metadata/calendar contract. A source payload with missing middle day must not quietly shift later dates into the requested interval. Identify whether any defect is in data production or presentation before proposing edits.

### Reproduce before changing product code

Start with deterministic local fixtures and the actual user entry point. Pin time to a known UTC date and align payload dates, API mocks and any mocked scores with it; no season-dependent ordering assumptions like #467's fixture. Stub existing same-origin APIs using their consumers' real contracts and Free/Pro session states. Block/record unexpected external traffic; no live weather, analytics, tiles, payments or secrets/.env access. If map loads, supply valid tile fixtures for all used OSM hosts. Reuse existing tools/patterns, no dependency.

Use component/hook tests for the 1/2/3/5-day cases, then a bounded real Chromium check: one IS phone (~375px) flow and one EN desktop flow. Exercise actual controls, result and normal details disclosure; hidden advanced details may remain behind existing controls but ordinary date coverage/missingness must be understandable. Cover:

1. Full data: requested days all represented in chronological date alignment, including last day, after 2→5→3 window changes. No silent truncation, stale previous-window detail or missing rows due to viewport height; existing modal scrolling must allow access.
2. Short trailing coverage and one missing interior date (base or candidate): the UI must communicate the requested interval versus unavailable data without substituting another date or inventing values. Use the actual existing engine/hook response to establish what can reach the UI; a synthetic component payload alone is not proof the production path produces that failure.
3. Entirely unavailable base/result and existing loading/error: retain existing neutral/blocked behavior, with an accurate explanation when dates cannot be shown. No fabricated candidate or new successful recommendation.
4. One Free preview and Pro multi-day case: same access/settings/CTA behavior before and after. A disabled/locked setting is not missing data. Do not bypass gating to expose more dates.

Record exact failure and responsible layer. If everything requested already works, deliver evidence-backed no-change report and stop. Do not manufacture a redesign. If the only failure needs an engine, scoring, recommendation or entitlement change, stop and report the concrete blocker to owner before doing that change; do not silently fix it in this lot.

### Minimal permitted correction

Only presentation/date-coverage wiring in RoutePlannerCard, useRoutePlanner's presentation enrichment/metadata, DetailsModal, RouteCompareTable, local display helpers and necessary IS/EN keys, where required by the reproduced failure. Prefer carrying existing requested start/count into the existing result view and adding a short coverage explanation or dated unavailable placeholder. Do not create a new data/availability subsystem. Do not attach placeholders to engine/scoring inputs, ranked arrays or aggregate calculations.

If displaying placeholders, missing values remain unavailable (dash + clear localized explanation), never zero points/calm/dry/same/better/no-warning or part of computed counts/deltas. Keep real valid zero as zero. Do not pass placeholder rows into existing getDayDelta/getVerdict/buildVerdictRows fallbacks: these can interpret absent numeric values as zero/same. Rendering a neutral missing-data row must not change the existing computed better/same/worse counts, aggregate verdict, canonical tone, candidate identity, totals or advice. If a short explanation achieves the acceptance criterion honestly with fewer changes, prefer it over filling every missing row.

Use known requested dates only; do not invent a start date from new Date() during render or from the first surviving row when request metadata says otherwise. Preserve UTC date semantics/month-year rollover. If returned coverage is ambiguous, state that limitation rather than assigning data to the wrong date. No need to harden arbitrary corrupt provider payloads beyond the demonstrated missing-date cases.

### Boundaries and stopping

No edits to scoring/thresholds, raw-versus-weighted wind contracts, relocationEngine/service selection/aggregation, routePlannerSummary verdicts, radius/ranking/candidates, shared forecast data/provider/cache or access/checkout/storage/analytics schema. Preserve valid-data outputs and canonical stay/move/consider text/CTA semantics. Feature-specific Free preview limits remain approved exceptions to shared-input rules. No new warnings/safety claims, no #447 map zoom or other UX tickets, no #505 work, no Drive/GitHub/settings writes. No stage/commit/push/deploy/stash/reset/checkout/restore, no new dependencies/subagents. Read-only Git and scratch copies allowed; preserve owner's worktree.

### Acceptance, checks and report

- Actual selected effective interval has no silently lost dates: all are shown or their unavailable coverage is explained accurately in the ordinary result/detail flow. Valid-date values, scores, ranking, advice and gating unchanged.
- Add focused regression assertions for reproduced defect that fail without the correction, with exact dates rather than row counts alone; full 1/2/3/5, missing interior/trailing and genuine zero versus missing only as relevant to changed code. Preserve existing tests; do not weaken score/verdict expectations. Use read-only baseline/scratch comparison, not worktree reversal.
- Run affected component/hook/helper suites and recommendation/canonicalTone regression where affected, lint changed files, build. Do not run broad backend/geometry suites or an exhaustive browser/device matrix for a display change.
- Retain minimal browser evidence/actions/results in docs/ai/tasks/ticket-468/evidence/; test assertions must fail for missing required behavior, not conditional pass/log only. Real phones/screen readers/other engines/production unverified unless actually checked. Fixture issues are distinct from product defects.
- Write docs/ai/tasks/ticket-468/cc-report.md: date-coverage table, reproduction/no-change result, root cause/layer, minimal diff, preserved inputs/computed outputs/access, tests and limits. Record actual duration if available, otherwise clearly labelled retrospective agent-effort estimate with basis; human hours unknown, no fabricated payroll/Rannis accounting or spreadsheet writes. Excel9/Drive workbook is provenance, not independently read evidence.
- Once requested behavior works and focused checks pass, stop. Optional polish is not a blocker. CC follows READY_FOR_CC→CC_IN_PROGRESS→report→CC_COMPLETE. Jonesy writes result-review.md; Ripley final follows. No automatic issue closure.

## Jonesy review v1

**Verdict: APPROVED with binding clarifications C1–C5.** The prompt is correctly shaped: audit and expected-versus-rendered table first, reproduce through the real path, fix presentation only, stop with a no-change report or an owner decision if the cause is in the engine. No implementation was done in this review.

### Verified against source

- `RoutePlannerCard.jsx`: `effectiveWindowDays = isPreview ? 1 : windowDays` (default 3), slider `min 2 / max 5`, Free preview radius 30 / limit 1. Candidate details receive `windowDaysCount={effectiveWindowDays}`.
- `useRoutePlanner.js`: `startDateISO = tomorrowISODate()` (UTC); `setResult(null)` at the start of every effect run; `enrichWithBaseDays` merges base points by date key and, when the base has no row for a date, **keeps `d.baseSitePoints ?? null`, which is the engine's `0`** (see C2).
- `relocationEngine.js`: `sliceWindow` finds the start date and then slices **positionally** (`idx .. idx+days`); a missing start date returns null, which becomes the existing neutral `UNAVAILABLE` result. For a candidate day whose date is absent from the base window the engine uses `baseByDate.get(date) || {points: 0, pointsRaw: 0}`, i.e. a fabricated zero originating in the engine. Both the normal and the `UNAVAILABLE` outputs already carry `startDateISO` and `days` at the top level, so the UI can read the requested interval from the result without any engine change.
- `RoutePlannerCard.getDayCounts` defaults an absent base value to `0`, so any day that arrives without base data is counted as better/same/worse against zero. This is why a placeholder row must never enter these functions (as the prompt already says).
- Real data contract: `forecastCache.fetchOpenMeteo` requests `forecast_days=7`, `timezone=Atlantic/Reykjavik` (UTC), cached 30 minutes. Start is UTC tomorrow (index 1; index 2 if a cached payload is from just before midnight), so a 5-day window (max) is always fully inside the 7 returned days. Null individual values are already handled by #518 (`scoringUnavailable`).

### Binding clarifications

**C1 — separate "what the UI does with a gapped payload" from "can production produce one", and decide by that.** Per the contract above, a missing interior date or short trailing coverage cannot come from a healthy provider response for 1–5 days; it needs a malformed or truncated payload. CC should still run such a payload (stubbed at the same-origin `/api/forecast` boundary in the real hook and engine) to record what actually reaches the UI, then classify each case in the report as *producible by the provider contract* or *malformed-payload only*. A UI correction is warranted only for a case that is either producible or that makes the UI show a **wrong date or an invented value**; a malformed-only case that already shows real dates honestly gets a no-change note, not a new coverage feature. Real null values inside rows are the #518 path and stay untouched.

**C2 — the zero fallbacks are engine-origin; do not patch them from the hook.** If CC reproduces a candidate day with no matching base date, the `0` base points come from the engine and flow into `getDayCounts`/verdict. Changing the hook to `null` would alter computed better/same/worse counts and therefore the advice, which this lot forbids. Report it as a concrete owner decision (engine layer, with the exact line and a reproduction), do not silently fix it, and do not pass placeholder rows into `getDayCounts`/`getDayDelta`/`getVerdict`. Likewise positional slicing in the engine is not to be changed here.

**C3 — expected dates from the request, with a pinned clock.** Expected start and count come from `result.startDateISO`/`result.days` or the test's own pinned clock, never from the shortened array and never from `new Date()` at render. Pin time explicitly (`vi.setSystemTime`/fake timers in component tests; Playwright `page.clock.setFixedTime` for Chromium, which pins `Date` without stopping timers), build the payload dates from that pinned date, and assert in the test that the pinned date is the intended UTC date and season before relying on it. Scores depend on the season (Oct–Apr is winter), so assert the fixture's actual order or verdict first, as in #467's winter finding. Include a month or year rollover in at least one component case.

**C4 — what to prove in the real browser, and how.** IS phone (~375 px, `isMobile`+`hasTouch`) and EN desktop: pick Pro 2→5→3 through the real slider and assert the exact date list in the details after each change at the **settled** state (gate on the stubbed forecast responses, not on sleeps; a one-frame transient before `setResult(null)` is not a failure unless it persists). On the phone, reach the last row by **real scrolling** inside the existing modal at a realistic viewport height, not by forcing `scrollIntoView`. Free preview: one-day case through the real preview with the Free session stub, checking that the gated slider and CTA are unchanged. Stub every same-origin API with the consumers' real shapes, valid PNG tiles for each OSM host in use, and abort and record everything else.

**C5 — tests must be able to fail, and "no change" is a valid result.** Any regression must assert exact dates and fail without the correction (prove with a read-only scratch copy or mutation, no worktree reversal), and must not hide assertions behind a conditional that passes when the feature is absent (#467 N2). If every producible case already works, deliver the evidence-backed no-change report and add only tests that pass today and would fail if a date were dropped or shifted; do not add a coverage UI for payloads the provider contract cannot produce.

### Not changed

All of the prompt's boundaries stand: no scoring, engine, service, summary, ranking, access, cache or analytics changes; no new date picker/page/availability framework; Free keeps `effectiveWindowDays = 1`; #440/#517/#518/#439/#442 contracts preserved; no Git, `.env`, live calls, Drive or GitHub writes. This is review round 1 of #468.

Segðu Ripley: „Jonesy búinn að reviewa prompt“
