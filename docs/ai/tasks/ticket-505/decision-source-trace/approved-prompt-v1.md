# #505 — bounded read-only trace of decision_recommendation attribution

## Approved research prompt v1

Approved by Jonesy prompt review v1 with binding W1–W2 incorporated below. Owner authorizes a bounded READ-ONLY investigation into decision_recommendation after the Dec31 GA4 recheck, without app code or GA4 settings changes. Execute only this research contract when referenced by CURRENT at READY_FOR_CC. Local research/report files permitted. No new source→parameter rename, no GA4 configuration experiment, no infinite observation loop. #475 owner reports closed with documented limitations; do not revive it.

### Precise question / known evidence

Why does Session source / medium still contain decision_recommendation / (not set) in the fixed Dec22–28,2026 window? Distinguish what the current code/retained evidence shows from what can actually be attributed to those FOUR historical sessions. A legitimate result is unresolved with ranked falsifiable hypotheses and one concrete next check, not forced root cause.

Read ticket-505/research-report.md, ga4-readonly-check.md, live-request-check.md, ui-source approved/report/review and production-verification.md, acquisition-comparison-2026-12-30.md and -31.md. Dec21 deployment/wire chronology is recorded there. Both readings: total44 sessions; decision_recommendation4; homepage1; standalone(not set)14. All8 rows unchanged. GA4 still says mostly complete. The Dec21 post-fix wire proof is for homepage in ONE northern-lights request, not decision_recommendation, not proof every domain/client is current. Historic pre-fix capture showed ep.source=homepage, NOT cs=homepage. Do not rewrite any historical observation.

### First bounded path: code → ordinary event → any acquisition linkage

Trace current HomeDecisionCard.jsx recommendation_viewed (ui_source=decision_recommendation), analytics.js ReactGA delegation/init/pageview, consent/bootstrap/config routes, real App upgrade callback/useCheckoutFlow and server checkout source allowlist/metadata. Current HomeDecisionCard also onUpgrade('decision_recommendation'); this is a distinct application funnel identifier and must not be conflated with GA session acquisition or automatically renamed. Trace actual use until the value stops or reaches a collection/config call. Search source/build/config and relevant Git history for exact identifier plus source/medium/campaign/utm_source/campaign_source/ReactGA.set/gtag config/event/duplicate initialization. Exclude .env*, secrets, user databases/raw telemetry, node_modules noise except the narrowly relevant installed react-ga4 behavior already cited.

Read-only Git is allowed (show/log/diff) to compare the known rename commit c1977caafe0d3a3492d8754faabf6dc231263424 and current HEAD; don't mutate worktree/stage/fetch/push/deploy or create a branch. Verify exact file+line/commit for statements; tests are supporting contract, not proof of live GA acquisition. No production app/test code edits, package installs or new instrumentation. A small offline harness may live under this task's scratch only if indispensable and imports nothing that auto-loads real credentials/network; otherwise use existing isolated tests/source, don't build a testing platform.

Look for existing host/redirect/canonical/PWA/cache/deployment evidence that could distinguish www.eltumvedrid.is vs eltumvedrid.is vs campcast.is and cached/older bundles. Treat host/version as candidates, not blame. Don't fetch every domain/page, clear caches/service workers or change consent. Current bundle/commit evidence cannot identify an older session unless direct retained evidence links it. Historical report values may reflect attribution context; app parameter coincidence alone is not causality.

### Bounded GA4 / connected read-only evidence, if available

Prefer existing authenticated GA4 property539052796 (account395849162). Read only existing reports/property definitions relevant to the exact source label; verify property/date/dimension/metric and parameter scope, no other property. Use standard report filters/temporary dimension controls if available to narrow the decision_recommendation row in the fixed Dec22–28 window by date and a relevant hostname/landing-page dimension. Choose ONE useful drilldown rather than all permutations; if dimension combination is unavailable/incompatible or dates alone cannot identify a session, say so. Don't replace session-source with first-user/event-source and call it the same measurement. Any filter count/row totals should be reconciled to original4 as far as GA4 permits; don't invent session-level joins from aggregate reports.

Inspect existing config evidence only if a direct gap requires it (Google tag/GTM source mappings/custom definitions/measurement ID/domain configuration). No create/modify event, custom dimension, saved exploration/report, conversion/key-event toggle, filter, attribution model, tag, consent, referral list, stream or permissions. Reading current settings isn't proof of historical settings. Don't request new OAuth/API scope or credentials; a login/access barrier is documented for owner, not bypassed. If GA4 access not available, finish offline work and state precise unverified piece. No BigQuery/export setup or paid tool.

No live collection probe is authorized in this lot: do not reload production app/trigger recommendation/checkout, synthesize/replay a gtag event, attach synthetic UTMs, issue collector requests or clear/reset browser storage/session to test attribution. Such traffic would alter analytics, unlike reading GA4. If a real decision_recommendation request is the minimum missing evidence, propose ONE normal-interaction capture with allowlisted fields as a separate owner decision, don't perform it automatically. Existing sanitized captures can be read. No HAR/raw client or session IDs/cookies/full sensitive collection URLs retained; record aggregate counts and required nonidentifying evidence only.

When consulting official GA semantics, use current primary Google documentation and cite precise URLs/what is actually documented. Do not guess that an arbitrary event parameter named source definitely populates sessionSource or definitely cannot. Distinguish documented acquisition fields from custom event params and server payment metadata. No external change or third-party contact/message.

### Expected output and stop

Write decision-source-trace/cc-report.md (research deliverable, no separate mandatory implementation). Include:
1. Concise evidence-backed conclusion: confirmed current flow vs historical attribution still unknown.
2. Exact identifier map: sender, event/config field, consumer/storage/domain if known, acquisition relevance and evidence level. Keep ui_source, source, utm_source, upgrade_source/checkout_source separate.
3. Chronology Dec21 deployment/wire check, Dec22–28 sessions, identical Dec30/31 readings; what each proves/doesn't prove.
4. One selected GA drilldown/config finding if accessible, with date/dimension/metric/totals and limitations; unchanged/not accessible are valid results. No pretending aggregate rows link to the same individual sessions.
5. Ranked hypotheses with supporting/contradicting evidence, falsifiable minimum next check; no new parameter rename recommendation without finding a specific sender/mapping defect. Historical recovery only if actually supported, not implied.
6. Source references/official citations, precise read-only actions and boundaries, unresolved access/privacy/retention limits. Recommend one next bounded action OR explain sufficient evidence for research closure; do not automatically close #505 or open follow-up work.

Stop when the exact code path and one useful report evidence route are exhausted. Do not expand into general GA4 audit, revenue/checkout redesign, #350/#250, every domain/device or further week-long waits without a concrete reason. Optional findings are notes, not more work. State inspected vs uninspected and tests run/why; no full suite/lint/build required for docs-only research. If existing tests are run, isolated synthetic/offline only and don't claim they prove live acquisition.

Record actual duration only if tracked, otherwise retrospective agent-effort estimate/human unknown; no fabricated timesheet/payroll. No code/config/GA4 changes, Git stage/commit/push/deploy/stash/reset/checkout/restore, live SQL/secret files, new dependencies, external messages/issue writes/subagents. Preserve existing working docs/code. Local task reports/scratch only; no shared product-doc churn.

CC READY_FOR_CC→CC_IN_PROGRESS→decision-source-trace/cc-report.md→CC_COMPLETE; Jonesy decision-source-trace/result-review.md then Ripley final. Owner controls any later collection probe, settings/code fix, Git and issue closure. First result round of this distinct read-only deliverable; review-loop checkpoint applies.


## Incorporated binding clarifications W1–W2

W1: GA4 drilldown is ONLY in the standard Traffic acquisition report, using its secondary dimension and/or temporary unsaved comparison/filter in the report URL. No Exploration at all (it persists automatically), Library action or report-customization edit. If the standard report cannot show the combination, record the exact limitation and stop that leg.

W2: Prefer ONE Landing page dimension (session-scoped) alongside Session source / medium and Sessions for decision_recommendation in Dec22–28. Use Hostname only if offered, clearly label it event-scoped and do not infer which host started those sessions. Reconcile aggregate counts to4 only as available; no per-browser/session/version/host linkage inferred. Unavailable/incompatible dimension is a valid finding. No additional dimension permutations or persisted report construction.

## Evidence and handoff reminders

Jonesy's source review is a starting pointer, not final proof of absence of another sender: independently search relevant source without silently accepting the review sandbox's file-cap limitation. Keep checkout src/upgrade_source distinct from ui_source and acquisition. Local dist/service-worker output is current local build evidence only, not Dec22–28 production provenance. No causal interpretation of changes between different historical time windows with different totals.

If primary documentation is inaccessible, label semantics unverified rather than cite memory. If authenticated GA4 unavailable to CC, finish offline research and state the precise requested standard-report read for Ripley/owner, no new credentials/scopes/probe or idle waiting. No direct production app/collector interaction authorized. If the already-traced pricing URL contains email, note only that unverified adjacent privacy observation without retaining real email/URL or expanding this acquisition task.

Use read-only git show/log/diff, avoid git status/index refresh in this restricted research lot. No app/test/config/GA4 changes; local research artifacts only. CC verifies CURRENT READY_FOR_CC→CC_IN_PROGRESS, writes cc-report.md→CC_COMPLETE; Jonesy result-review.md then Ripley final. First result round of this report; no extra prompt review required in approved scope. Owner controls subsequent live probe/code/settings action and #505 closure.
