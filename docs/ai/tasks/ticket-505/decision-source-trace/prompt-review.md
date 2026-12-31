# #505 — bounded read-only trace of decision_recommendation attribution

## Ripley initial prompt v1 — PROMPT_REVIEW

Discussion/review only, no implementation. Owner authorizes a bounded READ-ONLY investigation into decision_recommendation after the Dec31 GA4 recheck, without app code or GA4 settings changes. Jonesy appends APPROVED/REVISE; execution only via a later approved-prompt-vN.md at CURRENT READY_FOR_CC. Local research/report files permitted. No new source→parameter rename, no GA4 configuration experiment, no infinite observation loop. #475 owner reports closed with documented limitations; do not revive it.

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

## Jonesy review

Pending. Append APPROVED/REVISE, concrete research blockers separate from optional notes. Review only, no implementation or live analytics probe. Check scope/attribution inference boundaries, ordinary UI read vs collection-write distinction and feasibility of proposed report drilldown.

## Jonesy review v1

**Verdict: APPROVED, with W1-W2 (fold into approved-prompt-v1 as one-line additions).** Read-only, bounded, honest about an unresolved outcome, and the inference boundaries (aggregate rows are not sessions; test coverage is not live acquisition; no rename without a sender defect) are right. Review only: no implementation, no analytics call, no GA4 access by me. Conditions below are limited to demonstrated gaps; everything else is a note.

### What I verified in source (so CC can start from it instead of re-deriving it)

1. `src/components/HomeDecisionCard.jsx` L308-314: `recommendation_viewed` fires from a `useEffect` guarded by `disableAnalytics`, `routePlannerSummary?.ready` and a per-verdict ref; payload carries `ui_source: "decision_recommendation"` and no `source` key. L396: `onUpgrade("decision_recommendation")` is the separate funnel identifier, as the prompt says.
2. `src/lib/analytics.js` is a plain delegate: `ReactGA.initialize(gaId)` once, `ReactGA.send({hitType:"pageview", page})`, `ReactGA.event(name, data)`. `gaId` is read at module load. There is no consent gate, no bootstrap and no per-event transformation in this file, so the "consent/bootstrap" leg of the trace is short. `src/lib/analytics.uiSourceRename.test.js` proves the payload shape through the real module with react-ga4 mocked, and says itself that it is not live ingestion.
3. Checkout leg: `useCheckoutFlow.startCheckout(src)` navigates to `/pricing?email=...&src=<src>`. `api/checkout.js` L131-141 has `decision_recommendation` in `ALLOWED_UPGRADE_SOURCES`; the value reaches Paddle only as `custom_data.upgrade_source` (L373). No GA call, no `utm_*` and no `cs/cm/cn` is built anywhere on that path. The value does appear in the `/pricing` page URL as `src=`; whether GA4 treats `src` as anything acquisition-related is a Google-docs question, not something the code can answer.
4. `src/lib/attribution.js` reads only `utm_*` from the landing URL into localStorage (`campcast_attribution`) for checkout metadata; it never calls GA. The only app-generated `utm_source` I found is `brochure` (`Brochure.jsx` L77-78).
5. Content search for `googletagmanager`, `mp/collect` and `api_secret` finds nothing in `src/`, `api/` or `index.html` (hits are `dist/` build output, docs and e2e scripts only). So the app has no second GA emitter in source. Caveat: the staging search stopped at its file cap (1958 of ~3284 files read), so CC should treat this as "not found by one search", not as proven absence.
6. `vite.config.js` uses `VitePWA` with `registerType: "autoUpdate"`, `navigateFallback: "/index.html"` and `cleanupOutdatedCaches: true`; I did not find `skipWaiting`/`clientsClaim` set explicitly in the config (plugin defaults for `autoUpdate` are a Google/plugin-docs question). This is the concrete place where the "older cached bundle" candidate can be examined offline.
7. Evidence trend already in the repo docs: Nov 1-16 `decision_recommendation / (not set)` 13 of 107 sessions; Dec 14-20 18; post-fix Dec 22-28 4 of 44. The count fell but did not reach zero, which is consistent with several candidates (stale clients, another emitter, a non-`source` mechanism) and discriminates none of them. CC should not read the drop as support for any one.

### Conditions

- **W1 - no GA4 Explorations.** The prompt forbids a "saved exploration/report" but also allows "temporary dimension controls". A GA4 Exploration is persisted in the property the moment it is created, so it is a write to the property even if nobody saves it by hand. Add one sentence: the drilldown is done only in the standard Traffic acquisition report (secondary dimension and/or an unsaved comparison/filter in the report URL); no Exploration, no Library or report-customization edit; if the standard report cannot show the combination, record that and stop.
- **W2 - name the drilldown dimension and its scope.** The prompt leaves "hostname/landing-page" open. Prefer **Landing page** (session-scoped, compatible with Session source / medium and Sessions); use **Hostname** only if the picker offers it, and then label it as event-scoped, meaning it cannot say which host the four sessions started on. One dimension only, as the prompt already says. Any result is a per-row aggregate for four sessions and must not be presented as a link to one browser, version or host. If the dimension is unavailable or incompatible, record that exactly; that is a valid result.

### Notes (not conditions, no extra work)

- N1. Local `dist/` is a build artifact (Dec 31 mtime); it is not evidence of what production served on Dec 22-28. Use it only to read the generated `sw.js` config, and label it as such.
- N2. Official-docs citations: if CC has no web access, write "unverified, no primary source reachable" instead of citing from memory. This follows the prompt's own "do not guess" line.
- N3. Read-only Git: use `show`/`log`/`diff` on `c1977caa...` and HEAD; avoid `git status` (it can refresh the index). The prompt already forbids index mutation, this is the likely accidental route.
- N4. Observation only, do not pursue: the `/pricing?email=...&src=...` URL carries the user's email in its query string, and GA4's default `page_location` is the full URL. That is a possible PII-in-analytics question, unrelated to the acquisition label, and unverified. If CC confirms the URL shape while tracing, record one line in the report; do not open work on it.
- N5. The prompt asks for a GA drilldown from CC; earlier GA4 reading in this ticket was done by Ripley in the owner's browser. If CC has no authenticated GA4 session, the prompt's own fallback ("finish offline work, state the unverified piece") applies and is a valid outcome; no need to wait for access.
- N6. Review-loop checkpoint: this is the first result round of the deliverable, as the prompt states; a third round of the same report goes to the owner first.

### Ranking guidance for the report (suggestions only)

The falsifiable candidates I can see from source: (a) stale/cached bundle still sending `source` (check `sw.js` update behaviour offline; discriminator needs one owner-approved real capture, as the prompt already says), (b) a second sender or domain not covered by the Dec 21 wire check (the check covered `www.eltumvedrid.is` and one event only), (c) a GA4-side mechanism reading something other than the renamed parameter (`src` in page URLs, referrer), which only Google documentation can settle. None is established; the report should say so.

Review complete. Segðu Ripley: „Jonesy búinn að reviewa prompt".
