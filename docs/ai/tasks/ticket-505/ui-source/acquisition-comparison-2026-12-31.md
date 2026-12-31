# #505 — identical-window GA4 recheck, 2026-12-31

Ripley read the real GA4 UI at approximately17:08 UTC on2026-12-31. Owner explicitly authorized rechecking December22–28 and comparing yesterday, without code/settings changes. Existing Chrome session; selected property539052796 using the exact stored acquisition report URL/date/dimension. Read-only report navigation, no GA4 configuration, saved-report customization, event injection, production webpage interaction, checkout, deployment or Git mutations. No credentials/raw identifiers exported. Open report remains on the requested acquisition view.

## Report identity and processing label

Traffic acquisition → Session source / medium, Sessions, custom dates Dec22–Dec28,2026 inclusive. Property/account path a395849162p539052796, matching production-verification.md; timezone was previously verified as Iceland/UTC, not reconfigured here. UI confirmed exact dates/dimension/metric and showed all8 source rows within one10-row page. Comparisons disabled in the report URL. UI still says “This report uses mostly complete data.” Do not call the report guaranteed final because the preferred processing buffer has elapsed.

## Comparison with acquisition-comparison-2026-12-30.md

| Session source / medium | Dec30 reading | Dec31 reading | Change |
| --- | ---: | ---: | ---: |
| (not set) |14|14|0|
| (direct) / (none) |13|13|0|
| google / organic |8|8|0|
| decision_recommendation / (not set) |4|4|0|
| facebook.com / referral |2|2|0|
| homepage / (not set) |1|1|0|
| l.facebook.com / referral |1|1|0|
| m.facebook.com / referral |1|1|0|
| Total |44|44|0|

Monitored internal labels remain5/44 sessions (11.36%), unchanged. Standalone(not set) remains14/44 (31.82%), separate from those internal labels; don't infer it shares their cause. The observed processing interval did not remove/reclassify any rows between these two readings. Small sample, no causal inference or demonstrated reduction. No historical repair claim.

## Assessment

#505 remains OPEN; not ready to close as resolved. The single December21 production wire check remains valid evidence of ui_source replacing source for THAT request, but the observed acquisition window still contains the suspicious labels. This recheck does not prove the current deployed client still sends acquisition source, or identify which host/version/session contributed the historical rows. Old/cached clients, other domains, attribution carryover, another sender or report/config behavior remain hypotheses only. No further passive-wait deadline is invented and no naming/settings change is proposed from counts alone.

Next recommended bounded task: trace one persisted label/source path/domain/version with read-only evidence before proposing changes. That follow-up investigation is a recommendation, not performed or automatically authorized as a new live probe by this report. No new GA4 event was generated deliberately to test collection, no DebugView/settings alteration, no GitHub issue comment/state change.

## Files and validation for this turn

Compared actual UI counts to yesterday's stored report; arithmetic sum44 and monitored5 consistent. Only this report plus brief linked follow-up in production-verification.md were written locally. No app code/config or automated tests changed/run. CURRENT not changed: user requested a bounded read-only recheck, no new implementation handoff.
