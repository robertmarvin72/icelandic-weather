# #505 — bounded GA4 source/medium investigation

## Ripley initial prompt — Jonesy review only

Owner authorizes a bounded RESEARCH-ONLY investigation of GA4 acquisition attribution. No application, test/config, GA4 or GTM setting changes. Produce evidence and a minimal proposed fix/validation plan, not an implementation. Findings require owner review before a separate implementation prompt.

### Question and historical observation

Issue #505 reports November1–16,2026 sessions: (not set)32, homepage/(not set)21, decision_recommendation/(not set)13, direct/(none)18, Facebook6 and google/organic1; approximately73.6% Unassigned is the owner's report. These are historical observations, not freshly verified analytics. Do not infer the denominator, report dimension/scope or root cause merely from those labels.

Determine whether current or relevant historical code can send internal UI context as acquisition source/medium, distinguish that from valid event metadata/checkout attribution, and state exactly what GA4/GTM evidence remains needed. Distinguish code-confirmed payload behavior, GA semantics supported by official documentation, and unverified property-level attribution effects.

### Read-only repository trace

Read AGENTS.md, CLAUDE.md Analytics/Checkout attribution boundaries, docs/ai/README.md/CURRENT.md and live #505. Inspect:

- `src/lib/analytics.js`, all initialization/pageview/event entrypoints (`src/main.jsx`, App/router lifecycle, actual callers). Locate every direct ReactGA/gtag/dataLayer/GTM injection/config/set/event/send and consent initialization path; check `index.html`, source and relevant deploy/build config. Trace relevant calls rather than listing every unrelated event in the app.
- `source`, `medium`, `campaign`, `campaign_source`, `campaign_medium`, UTM/query handling and page/referrer overrides, especially homepage, canonical recommendation, upgrade/checkout, campaign landing and Brochure links. Trace argument spread/merges and persistence, not a keyword-only inventory. A `source` object key alone is not proof it changes session acquisition.
- `src/lib/attribution.js`, `checkoutSource.js`, actual Pricing/Subscribe/Success paths, api/checkout.js and any analytics consumption. Separate event UI metadata, first-touch UTM storage (`campcast_attribution`) and checkout `upgrade_source`/`checkout_source` from GA acquisition fields. Do not change payment/session/database data or inspect credentials.
- Installed/pinned `react-ga4` version and implementation of relevant event/initialize/send/set methods if available locally, plus existing analytics/attribution tests. Determine what the library forwards/maps instead of assuming names are harmless or reserved. Read only relevant package files, no dependency upgrade/install.
- Read-only Git history around the observation window and relevant analytics changes only, if needed. Current code may differ from November1–16; identify commits/data-path changes or explicitly leave the deployed revision unknown. Local Git history is not proof a commit was deployed at that time.

Ripley checked current source: analytics.js initializes ReactGA with VITE_GA_MEASUREMENT_ID and forwards trackEvent(name,data) to ReactGA.event(name,data) unchanged. HomeDecisionCard uses source:decision_recommendation for events and onUpgrade context. Checkout's allowlist also includes that same string, but that is a DIFFERENT semantic layer. attribution.js persists first URL UTM values with referrer/path/time. These are starting evidence, not a root-cause verdict.

### Proportional evidence, no measurement pollution

1. Produce a compact flow table: entrypoint/callsite -> fields -> library/config behavior -> destination/semantic scope -> evidence. Include representative homepage/recommendation and genuine UTM/referral examples, missing-medium case and internal-navigation link handling. No new audit framework or exhaustive generated event catalogue.
2. Verify risky forwarding with the smallest local synthetic check using existing tests or a scratch script with spies/mocks at the transport boundary. If needed inspect the actual library's resulting queued command, not just a mock that echoes the same object. Do not inject analytics into the real site, send GA collect/Measurement Protocol events, open production merely to generate traffic, turn on debug mode in production, modify cookies/storage in the owner's live browser, or query a real visitor's data. Scratch fixtures use fake paths/identifiers, no client/user identifiers.
3. Use current official Google Analytics/Google tag documentation read-only to verify source/medium/event-vs-session/campaign semantics and historical reprocessing/recovery limits. Cite exact page URLs and access date. If network/docs access is unavailable, label that claim unverified rather than invent behavior. Do not claim a raw `source` event parameter definitely rewrites session source without documented semantics and/or actual payload/property evidence. No generic SEO/marketing survey.
4. GA4/GTM property inspection is optional read-only evidence ONLY if an existing authenticated connector/session supports it without changing state or exposing personal data; no approval/config/publishing/debug enablement or sign-in work is required for this research lot. Otherwise list exact property checks for later owner verification and complete the code-backed report. Do not mistake repository absence of GTM code for proof of no externally injected tags. Scope readouts to aggregate dimensions/configuration, no raw user-level exports.

### One concise deliverable

Write `docs/ai/tasks/ticket-505/research-report.md`, then a short `cc-report.md` pointing to it. Include:

- **Finding first:** confirmed code-level cause if proven, else ranked short hypotheses with evidence against/for each. Distinguish symptom reproduced locally from session-attribution impact, and current source from historically deployed source. State what cannot be determined without GA4/GTM access.
- **Relevant code references:** functions/files/lines and small representative payloads with synthetic values. Identify exactly where internal context crosses (or does not cross) an acquisition boundary. No secrets, visitor IDs, full live URLs with personal parameters or screenshots exposing user data.
- **Property verification checklist:** exact dimensions/report scope for the historical figures (session source/medium vs first-user vs event scope), stream/tag IDs duplication, externally supplied tags, campaign overrides/custom definitions/channel grouping/consent/referral/cross-domain questions ONLY where relevant to the observed evidence. “Not verified” is acceptable; do not turn the checklist into automatic configuration work.
- **Minimal proposed fix:** exact smallest file/field/mapping change if warranted, alternatives only if a real unresolved cause needs them. Preserve event names, useful UI context and checkout attribution semantics unless a specific boundary is implicated. No indiscriminate deletion/renaming of all source parameters, no new tracking stack, no event migration without a concrete reason. Recommendations are proposals, not edits.
- **Historical data:** explain whether recovery requires an already-existing raw export/correct dimensions or whether only future collection can be corrected; distinguish changing report interpretation from rewriting collected attribution. Do not promise GA reprocessing or irrecoverability without official support and verified property/export availability. No data import/delete/backfill or property writes.
- **Future validation plan (not executed live here):** owner-approved isolated DebugView/debug-session or test property, representative genuine external campaign entry then internal UI actions, verify payload and scoped dimensions; later acquisition reports after actual processing, with date range/channel definitions clear. Preserve real acquisition while recording UI context separately, avoid duplicate events. Do not promise DebugView alone proves historical session attribution or a processing time not supported by current docs.
- **Limits/next decision:** exact owner choice/access needed before implementation, no automatic code round or issue closure. A report with honest unresolved GA configuration/historical deployment facts can PASS this research lot.

### Validation, scope and STOP

Docs/scratch only under ticket-505 plus required CURRENT transitions. Run only the small relevant offline tests/check necessary to verify claimed local behavior; no app tests/config changes, build, full suite, provider/network-dependent tests, production events or new dependency. Attribute every run and distinguish source-inspected/local-executed/property-unverified/officially-documented conclusions. Existing CI green/red is not research proof.

No GA4/GTM setting/event-definition/channel/filter/consent/dashboard/tag publication changes, measurement uploads, account mutation, app/checkout/entitlement/scoring/recommendation changes, .env/secret reads, GitHub/Drive writes or Git stage/commit/push/deploy/stash/reset/restore/checkout/index/worktree changes. Read-only Git allowed. If evidence needs any of these, mark the gap and give the smallest next owner decision; don't expand scope. Optional hardening or lack of property access does not block a useful clearly bounded report.

### Workflow

Jonesy reviews prompt only, appending APPROVED/REVISE. After approval Ripley creates approved-prompt-v1.md and sets CURRENT READY_FOR_CC. Owner Prompt approved -> CC verifies pointer, sets CC_IN_PROGRESS, performs research only, writes research-report.md and cc-report.md, sets CC_COMPLETE with report path. Jonesy result: docs/ai/tasks/ticket-505/result-review.md; Ripley final assessment follows. Owner reviews findings before any implementation proposal is executed. No automatic issue closure or adjacent work.

---

## Jonesy review v1

Reviewer: Jonesy (prompt review only; no implementation, no Git/GitHub/GA action, no `.env` access).

### Verdict: APPROVED (with binding clarifications C1–C5)

Scope is correctly bounded: research-only, no property writes, synthetic proof only, honest-gap report can PASS. I checked Ripley's "starting evidence" against the files:

- `analytics.js` — confirmed: `initialize(gaId)` with no options; `trackEvent(name, data)` -> `ReactGA.event(name, data)` unchanged; `trackPageView(path)` -> `ReactGA.send({hitType:"pageview", page})`.
- `react-ga4` is 3.0.1 (local `node_modules`). `ga4.ts`: `event(name, params)` -> `gtag("event", name, _toGtagOptions(params))`. `_toGtagOptions` only renames a fixed map (`page`->`page_path`, `userId`, `clientId`, `nonInteraction`, `cookie*`, `contentGroup*`, `hitCallback`...). There is NO `source`/`medium`/`campaign` mapping, so `source` passes through to gtag verbatim. `initialize()` with no options issues `gtag("config", id)` (default automatic page_view), and `AnalyticsTracker` also sends a manual `page_view` with `page_path` — a likely duplicate page_view at load (side-observation, not an attribution claim).
- `HomeDecisionCard.jsx:312` `recommendation_viewed` sends `source: "decision_recommendation"` (also `current_campsite_id`, `userTier`). Other event `source` literals in `src`: `weather_finder`, `pro_lock`, `free_used_lock`, `preview_cta`, `brochure_comparison`, `homepage_decision` (Weather Voice).
- `api/checkout.js:137-145` `ALLOWED_UPGRADE_SOURCES` contains both `"decision_recommendation"` and `"homepage"`; `checkoutSource.js` falls back to `"homepage"`. `attribution.js` stores UTMs only in `localStorage` (`campcast_attribution`) and never calls gtag. `index.html` has no gtag/GTM snippet (repo only; external injection stays unverified, as the prompt says).

Notably, two of the historical labels ("decision_recommendation/(not set)", "homepage/(not set)") are EXACT strings from the checkout/event `source` vocabulary, with no medium. That is evidence for a hypothesis, not a verdict — the prompt rightly refuses to conclude from labels, but CC should treat it as H1 to confirm/refute, not as a coincidence to list last.

### Binding clarifications

**C1 — Explain the exact strings, rank accordingly.** The report's hypothesis ranking must say why the observed source values equal code literals (`decision_recommendation`, `homepage`), and trace which concrete callsite/event could carry `source:"homepage"` (the only `"homepage"` literals are the checkout fallback and the `ALLOWED_UPGRADE_SOURCES` entry; `App.jsx` has `surface="homepage"`, which is a different string). Trace Pricing/Subscribe/Success/`onUpgrade` callers, not just `HomeDecisionCard`; my sandbox copy does not hold those pages, so do not assume they are clean. If no callsite emits `source:"homepage"` as a GA event parameter, say so — then the "homepage" row needs another explanation (e.g. page/landing grouping, custom dimension, or external tag) and must be listed as unverified.

**C2 — Documentation question must be stated precisely.** The core official-docs question is: does a plain event parameter named `source` (or `medium`/`campaign`) on a non-`page_view`/non-`session_start` event influence session-scoped or user-scoped acquisition dimensions, versus the documented override parameters (`campaign_source`, `campaign_medium`, `campaign`, `utm_*` in `page_location`)? Cite exact URLs + access date; if the docs are silent or contradictory, label it "undocumented" and keep the hypothesis ranked, do not assert either direction. Also state which report dimension family (session / first-user / event-scoped "Event source"?) the historical numbers could come from — this is why the checklist item stays.

**C3 — Scratch proof must not read `.env*` or reach Google.** Vitest/Vite auto-load `.env.local` for the test process, so importing `analytics.js` unmocked could hit the REAL measurement ID and, with the real library, inject the gtag script and send hits. The scratch check must (a) use a fake ID (`G-TEST000000` or similar) via `vi.stubEnv`/a plain node script importing `react-ga4` directly, (b) use `ReactGA.initialize(id, { testMode: true })` or spy on `window.dataLayer`/`gtag` so no script loads, (c) never touch `.env*`, and (d) show the actual queued `["event", name, {source: ...}]` command, not an echo of its own mock. Existing tests mock `react-ga4`; that alone proves nothing about forwarding.

**C4 — Domains / return paths are relevant evidence here (keep it bounded).** `index.html` references two hostnames (`campcast.is` default, `eltumvedrid.is` for the OG image) and checkout leaves the app for the payment provider's hosted flow and returns to a success URL. Because the report includes `direct/(none) 18`, list as property questions (not config work): same measurement ID on both hostnames, referral exclusion / unwanted-referral for the payment domain, success-page landing, and whether any `?src=` return parameter reaches `page_location`. Answer from code what you can (`success_url` construction in `api/checkout.js`, `readCheckoutSource`), mark the rest unverified.

**C5 — Minimal fix framing.** If the evidence supports H1, the smallest proposal should rename/namespace only the colliding event parameter (e.g. `ui_source`/`cta_source`) at the existing `trackEvent` callsites and keep `upgrade_source`/`checkout_source` (server-side allowlist) untouched, with a note on dashboards/custom dimensions that currently read `source`. Propose, do not edit; list every callsite that would need the same change (the 7 literals above plus any CC finds), and call out that renaming changes historical-vs-future comparability.

### Non-blocking observation

The probable duplicate page_view (auto config + manual `AnalyticsTracker`) is worth one line in the report if CC's local queue check confirms it; it is outside the #505 question and must not become a second ticket's worth of work here.

### Owner checkpoint

First review round of this prompt. Nothing needed from the owner now.

Segðu Ripley: „Jonesy búinn að reviewa prompt“
