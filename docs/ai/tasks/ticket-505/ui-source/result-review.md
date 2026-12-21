# #505 — UI analytics `source` -> `ui_source` — Jonesy result review

Reviewer: Jonesy. Scope: `cc-report.md` against `approved-prompt-v1.md` (C1–C4 from "Jonesy review v1"). No implementation, no Git/GitHub/GA action, no `.env` access, no real analytics calls by me.

## Verdict: PASS (notes N1–N3 for Ripley's closure decision; none is an MVP blocker)

## What I verified independently

1. **The code change is exactly a key rename.** I diffed all 12 production files against the pre-change copies I had staged earlier. The diff is 22 lines/22 callsites and nothing else: `source: X` -> `ui_source: X`, shorthand `source` -> `ui_source: source`. Values, event names, other payload fields, `upgrade_source: source` (Pricing API body), `onUpgrade(source)`, `resolveCheckoutSource`/`readCheckoutSource`, `?src=` construction, `qr_source` — all untouched. File-size deltas match key-only edits byte for byte (e.g. Pricing +25 = 3+11+11, Subscribe +22, NorthernLightsCard +22, Success +6).
2. **Checkout boundaries.** Pricing's `/api/checkout` body line (`...(source ? { upgrade_source: source } : {})`) is untouched; Subscribe's body still has no `upgrade_source`; no `api/**`, `checkoutSource.js`, `attribution.js`, `analytics.js` change (mtimes predate the task).
3. **Leftover search.** I re-ran a text search over all of `src` for `source:`/`source,`/`source }`/`source=`: remaining non-test hits are `attribution.js` (UTM storage), `fjallabakSnowfall.js`/`fjallabakTemperature.js` (data provenance), `Top5Leaderboard.jsx` (`upgradeSource`, different key), `FjallabakResearch.jsx`/translations (unrelated). No remaining analytics `source` key. Tests not updated (`Pricing.pass/auroraFeature/renewal`, `Subscribe.renewal`, `useWeatherVoice`, `weatherVoiceTypes`) contain no analytics `source` assertion.
4. **Tests.** The 19 touched/related test files (list taken from CC's report, including the 3 new files and `NorthernLightsCard*`, `analytics.affiliateGA`, `checkoutSource`) = 388/388 in UTC, America/New_York and Asia/Tokyo (plus a second New York run).
5. **Mutation check (C2).** I reverted each callsite to `source` in a scratch copy, one at a time: **17 of 22 callsites are caught by a failing test** (HomeDecisionCard, Pricing subscription_cta_clicked, Subscribe both events, Success both, useCheckoutFlow, CampsiteComparison both, WeatherFinder, WeatherVoiceShareDialog, RoutePlanner x3, NorthernLightsThreeNight x3). All scratch files restored and `cmp`-verified against the device copies.
6. **Docs.** `AGENTS.md:175` and `CLAUDE.md:284` now name `ui_source` as the analytics layer and keep `upgrade_source`/`checkout_source` unchanged; historical task artifacts untouched.
7. **C4** is documented in the report with the right framing (fresh sessions only, persistence = not the cause, disappearance = consistent but not proof, no claim of repair). 

## Notes

- **N1 — Live-rule docs state the cause as fact.** `CLAUDE.md:284` says the bare `source` parameter "was a live naming collision in the real GA4 property". The research and the approved prompt explicitly say the mechanism is unproven; this rename is an experiment. Suggest softening to "possible naming collision" (one-line doc edit; the same sentence in `AGENTS.md:175` is milder: "to avoid colliding with GA4's own ... naming").
- **N2 — Five callsites have no test that fails on revert, and only two are disclosed.** Survivors: `Brochure.jsx` (disclosed), `NorthernLightsCard.jsx` x2 (disclosed, dead-path card), and two Pricing funnel events: `pricing_page_viewed` (`Pricing.jsx:49`) and `checkout_started` (`Pricing.jsx:221`) — not disclosed. The code is correct by diff, so this is a regression-guard gap on two real funnel events; a Pricing test asserting `ui_source` on those two events would close it.
- **N3 — Intermittent failure in an unrelated test.** `NorthernLightsCard.test.jsx` ("stale event ... exactly once") failed in 2 of ~9 sandbox runs (once New York, once during a mutation run on another file) and passed in isolation with both the old and the new `NorthernLightsCard.jsx`; it does not depend on the renamed lines. Treat as pre-existing flakiness in my sandbox, not a #505 regression; I cannot rule out load-related timing.

## Could not verify

CC's lint and `npm run build` results, Playwright (none needed), the full suite (not run by CC either), Git state (self-reported: read-only), and any real GA behaviour — as the report says, offline tests prove the new payload contract, not GA4 acquisition recovery.

## Owner checkpoint

First review round of this deliverable, no REVISE issued. Owner decisions: whether N1 (doc wording) and N2 (two Pricing assertions) are worth a small follow-up or can be left as noted; the post-deploy check and fresh-session comparison window in the report are for the owner to run after deploy.

Segðu Ripley: „Jonesy búinn að reviewa CC“

## Ripley final assessment — PASS

Inspected the approved prompt/C1–C4, CC report and Jonesy's review. Independently reviewed the 12 production-file diffs: 22 analytics payload-key edits only; values, events, callback arguments and control flow unchanged. Read-only Git diff showed no api/**, analytics.js, checkoutSource.js or attribution.js change. Pricing keeps upgrade_source; Subscribe retains its existing omission. No production code correction was needed.

Independently ran:

`npx vitest run src/lib/analytics.uiSourceRename.test.js src/lib/checkoutSource.test.js src/hooks/useCheckoutFlow.analytics.test.js src/pages/Pricing.upgradeSource.test.jsx src/pages/Pricing.staleSource.test.jsx src/pages/Subscribe.uiSource.test.jsx src/pages/Success.analytics.test.jsx`

Result: **7 files, 29/29 tests PASS, exit0**. jsdom reported unsupported document navigation during mocked checkout tests; assertions still passed. This is mocked local validation, not a real payment or analytics ingestion test. CC's 411-test/lint/build results and Jonesy's broader/mutation/timezone runs remain attributed to those reviewers; Ripley did not repeat those broader checks. No full-suite claim.

N1 resolved with a documentation-only correction to CLAUDE.md: possible naming collision, attribution effect unproven. N2 retained as a non-blocking regression-guard gap: five callsites are not caught by individual revert tests (Brochure, two NorthernLightsCard, Pricing pricing_page_viewed and checkout_started), although their key-only diffs are correct. No new optional test round. N3 intermittent legacy NorthernLightsCard test behavior is Jonesy's observation, not independently reproduced by Ripley.

Clarification of Jonesy's summary item7: the approved C4 and CC report do NOT establish that persistence means the parameter was never a cause. Persistence means the rename has not established a solution; mixed clients and processing delays remain confounders. Disappearance is consistent with the hypothesis, not causal proof.

The requested rename MVP is complete. CURRENT -> CLOSED for this implementation lot only. #505 is not demonstrated fixed or ready for automatic issue closure. Owner next commits/pushes when satisfied, checks one deployed event for ep.ui_source and absence of ep.source, records deployment time, then inspects the first seven complete property-timezone days of fresh sessions. No live check, deploy, Git mutation, settings change or new investigation performed by Ripley.
