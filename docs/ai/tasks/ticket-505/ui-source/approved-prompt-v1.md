# #505 — UI analytics source → ui_source

## Approved implementation prompt v1

Status: APPROVED by Jonesy v1 with C1–C4. This is the execution prompt when referenced by CURRENT.md at READY_FOR_CC. Read the incorporated binding clarifications below before starting.

### Authority and goal

Owner explicitly approved preparation of this bounded implementation: rename analytics UI-context `source` to `ui_source`, preserving checkout attribution. Live GitHub #505 still says RESEARCH ONLY / no implementation until findings reviewed and approved. The owner's subsequent approval authorizes this implementation scope through the usual prompt-review workflow; it does not authorize any GA4 configuration change or GitHub edit/closure.

Deliver the smallest complete rename at the existing `trackEvent` callsites. Keep event names, values, timing, event counts, deduplication and all user behavior unchanged. No new dependency, generic analytics schema/migration framework, legacy dual-send or global monkey-patch. Prefer explicit payload-key edits, not a remapping layer in analytics.js.

### Evidence to read first

- AGENTS.md; CLAUDE.md Analytics Source vs. Checkout Attribution; docs/ai/README.md; CURRENT.md.
- docs/ai/tasks/ticket-505/research-report.md (read the final qualification section first), result-review.md, ga4-readonly-check.md, live-request-check.md.
- src/lib/analytics.js, checkoutSource.js, attribution.js; useCheckoutFlow.js; Pricing.jsx, Subscribe.jsx, Success.jsx; relevant callsites/tests below; api/checkout.js attribution contract read-only.

Verified: the app forwards plain source; a real production northern_lights_night_selected request returned204 with ep.source=homepage and _ss=1. The property shows suspicious labels in built-in Session source / medium; only purchase is currently a key event, and no custom source dimension is registered. **The causal mechanism remains unproven.** This rename removes ambiguous naming; do not claim it fixes GA4 session attribution, all Unassigned traffic or historical data.

### Pre-edit audit and exact scope

Confirm the current flow read-only before editing because Pricing/Subscribe/Success also handle checkout. Build a compact list of each actual `trackEvent` payload carrying UI-context `source`, including shorthand and propagated values. Search current source rather than treating the older research inventory as exhaustive.

Known current carriers:

| File | Events/context |
| --- | --- |
| src/components/HomeDecisionCard.jsx | recommendation_viewed, decision_recommendation |
| src/components/CampsiteComparisonSection.jsx | comparison_upgrade_clicked/comparison_feature_viewed, comparison/homepage |
| src/components/NorthernLightsThreeNight.jsx | night_selected/location_selected/best_night_viewed, surface prop |
| src/components/NorthernLightsCard.jsx | landing_cta_clicked/upgrade_clicked, source argument |
| src/components/WeatherFinder.jsx | weather_finder_upgrade_clicked |
| src/components/RoutePlannerCard.jsx | travel_advisor_upgrade_clicked, pro_lock/free_used_lock/preview_cta |
| src/components/WeatherVoiceShareDialog.jsx | tjaldur_facebook_share_clicked, homepage_decision |
| src/pages/Brochure.jsx | brochure_comparison_cta_click |
| src/pages/Pricing.jsx | pricing_page_viewed/subscription_cta_clicked/checkout_started |
| src/pages/Subscribe.jsx | subscription_cta_clicked/checkout_started |
| src/pages/Success.jsx | checkout_completed/cancellation_started |
| src/hooks/useCheckoutFlow.js | cancellation_started/app |

For these UI-context fields only, change `source: value` to `ui_source: value`, or shorthand `source` to `ui_source: source`. Do not rename local variables, props, callback arguments or resolver functions just to match the emitted key. Preserve their current values and semantics. Any further clearly equivalent frontend trackEvent UI-context source found in the audit is within this narrow rename; list it in the report. A differently meaningful source field is not authorized for blind replacement.

### Checkout and other boundaries

- Keep `resolveCheckoutSource`, `persistCheckoutSource`, `readCheckoutSource`, priority/fallback behavior, SESSION_KEY=`checkout_source`, localStorage first-touch/UTM attribution, `?src=` URLs, onUpgrade arguments, plan/email routing and all existing callback values unchanged.
- Preserve `/api/checkout` request bodies exactly, including `upgrade_source`, `qr_source`, attribution, plan and email where already present. In particular Pricing currently sends upgrade_source; Subscribe currently does not. **Do not add it to Subscribe in this task.**
- Keep backend ALLOWED_UPGRADE_SOURCES, Paddle metadata/return URLs, entitlements, prices, plans, subscription logic and cancellation behavior unchanged. No api/** edits.
- Do not rename `campaign`, `medium`, UTM parameters, source data in weather/research/configuration or anything outside the identified UI analytics payloads.
- No GA initialization/page_view changes, GTM/GA4 settings, new custom dimension/key event, measurement ID change, consent/privacy change, duplicate-pageview fix or historical migration.
- No scoring, ranking, recommendations, gating, UI copy/layout or entrypoint changes. Existing UI controls are the entrypoints.

### Acceptance and proportionate validation

1. All audited UI-context analytics payloads emit **ui_source with the exact prior value**, and omit the old source key. Event names, all other payload fields, firing conditions and counts remain unchanged. Do not dual-send source for compatibility.
2. Update existing focused payload assertions for affected surfaces (including exact-key WeatherVoiceShareDialog assertions and NorthernLights homepage/landing tests). Add representative explicit negative assertions that source is absent, not merely objectContaining(ui_source).
3. Use the real analytics.js helper with a mocked react-ga4 package boundary and a fake/stubbed GA ID (existing analytics.affiliateGA.test.js pattern) to prove one representative renamed caller/helper path reaches ReactGA.event with ui_source, no source, unchanged event name/metadata and count. Component-only mocks and the package-boundary proof may be separate focused tests; do not build a new harness. Verify that with NO configured GA ID, trackEvent still does not call ReactGA.event. No real GA script/network ingestion in tests.
4. Preserve checkout with focused existing checkoutSource.test.js, useCheckoutFlow.analytics.test.js, Pricing.upgradeSource.test.jsx and Pricing.staleSource.test.jsx. Add/extend the smallest mocked Pricing integration assertion showing the **same checkout attempt** emits ui_source while its API body still carries upgrade_source with the prior value and no new ui_source/source request key. Check Subscribe's mocked body remains unchanged and success analytics keeps readCheckoutSource's result under ui_source. No real login/payment/cancellation.
5. Run affected focused component/analytics/checkout tests, lint touched code and npm run build. Review diff and source search for leftover trackEvent UI-context source (shorthand included). No blanket repo string replacement. Broaden only for a concrete regression. Record exact commands/results; do not claim a full suite was run if it was not.
6. Update only the live analytics-source terminology in AGENTS.md and CLAUDE.md to ui_source vs checkout attribution, consistent with implementation. Preserve historical task artifacts, their original source examples and reviews.
7. Report the rename inventory, checkout preservation proof, test results and remaining GA4 uncertainty in this task's cc-report.md. Offline tests prove the new payload contract, **not** GA4 acquisition recovery. Give a short owner post-deploy check: one normal affected interaction should show ep.ui_source and no ep.source; fresh-session acquisition needs later report inspection, and historical rows remain unchanged/unverified. Do not run live analytics or deploy in this implementation lot.

### Stop conditions and handoff

Stop and explain if the audit reveals a required checkout/backend/GA setting change beyond payload-key edits. Do not fix adjacent attribution gaps. Ordinary outdated payload tests are in scope to update; optional hardening is not a blocker. Do not add another automatic research/review loop once the requested rename works.

No stage/commit/push/deploy, stash/reset/checkout/restore or GitHub/Drive/settings writes. Read-only Git inspection allowed. Preserve unrelated working-tree changes, including the preceding #505 reports.

When executing a later approved prompt, CC must follow README transitions: READY_FOR_CC → CC_IN_PROGRESS before edits; write docs/ai/tasks/ticket-505/ui-source/cc-report.md; populate CURRENT and set CC_COMPLETE. Jonesy's result review belongs at docs/ai/tasks/ticket-505/ui-source/result-review.md. No issue closure is implied.

## Incorporated Jonesy clarifications C1–C4

C1 — Change only trackEvent payload object keys. Keep upgrade_source, qr_source, onUpgrade(source), checkout resolver results, URL src construction and persistCheckoutSource byte-identical. Audit variable-built payloads and spreads as well as inline objects. In cc-report, list the remaining non-test src source-token uses grouped by file/meaning (including unrelated weather/research uses), with enough references to distinguish intentional leftovers from missed analytics keys. Do not rename unrelated tokens.

C2 — Search all test files for analytics-source assertions, including NorthernLightsCard/ThreeNight/Landing, App.northernLights, CampsiteComparisonSection, WeatherFinder, RoutePlannerCard, WeatherVoiceShareDialog, Brochure, Pricing, Subscribe and Success tests. Preserve assertion strength and exact prior values. Use genuine absence assertions or exact payload equality. Identify at least one renamed component test that fails if that callsite is reverted to source; verify this with a scratch-copy or in-memory fixture approach, without temporarily reverting the owner's worktree or using Git mutations. No extra test framework.

C3 — Real analytics.js/package-boundary test: fake stubbed ID -> ReactGA.event exactly once, unchanged event name/other fields, ui_source present/source absent; no ID -> ReactGA.event not called. Stub environment in tests, do not read .env files or load a real GA script/send analytics traffic.

C4 — Document the owner's post-deploy criterion, no live work in this lot: first verify ep.ui_source present and ep.source absent on one normal affected interaction. Record deployment time and propose a concrete full-day fresh-session date range after deployment (e.g. first seven complete property-timezone days after verified deployment; state actual dates once deployment time is known). Compare NEW sessions with Session source / medium homepage or decision_recommendation, not cumulative/last-28-day totals containing pre-deploy rows. If suspicious new-session rows persist, the rename has not established a solution: stop further naming experiments and propose a separate bounded external-tag/consent/identity investigation. Persistence alone does not prove the old parameter never contributed; older clients, mixed versions and processing delays remain possible confounders. Disappearance is consistent with the hypothesis, not controlled causal proof. Do not claim Unassigned traffic or historical data was repaired. This qualification preserves the prompt's evidence limits while incorporating Jonesy's experiment criterion. Do not execute that follow-up automatically.
