# #505 — production payload verification and comparison window

Ripley, verified 2026-12-21. Owner authorized one real production GA4 request check and recording deployment time/window. No application code, GA4/GTM settings, consent setting, deployment or Git mutation by Ripley.

## Deployment and time basis

- Commit: `c1977caafe0d3a3492d8754faabf6dc231263424` — fix(analytics): rename UI source parameter to ui_source (#505).
- [Vercel deployment](https://vercel.com/roberts-projects-00879534/icelandic-weather/63cu6DF5dZ4jKCGrUQftV8GfYM3j): **Ready**, **Production**, **Current**, branch main, matching commit. Deployment URL: `icelandic-weather-d2akl00c3-roberts-projects-00879534.vercel.app`.
- Vercel's displayed deployment timestamp: **21 Dec 2026, 22:35:18 GMT**; duration **52s**. The exact timestamp was exposed on the duration group. Record it as the Vercel-displayed deployment timestamp; a separate exact alias-promotion instant was not exposed/verified. Current-production status and the real-domain wire check below establish the update was serving by **22:36:49 GMT** that day. Do not substitute Git commit time for deployment time.
- GA4 [Property details](https://analytics.google.com/analytics/web/#/a395849162p539052796/admin/property/settings): property **EltumVedrid**, ID **539052796**, reporting time zone **(GMT+00:00) Iceland Time**, country Iceland. Read only; Save remained disabled.
- These live UI/HTTP observations establish the date as **2026-12-21**. Earlier CC/review handoff entries dated December22 are not the timing authority for this measurement window; those historical entries are preserved.

## One real production request — PASS

Reloaded the owner's existing `https://www.eltumvedrid.is/` Chrome tab to load the current version. Opened DevTools Network, then clicked the normal Northern Lights **Annað kvöld** control once. No synthetic gtag event, replay, injected script, checkout or purchase was used. Ordinary page loading and the interaction generated real analytics traffic; this was not an offline/no-write check.

Selected a single request:

| Item | Observed |
| --- | --- |
| Collector | https://region1.google-analytics.com/g/collect |
| Method / status | POST / **204 No Content** |
| Measurement ID | G-P0RWYNTLEB |
| Page | https://www.eltumvedrid.is/ |
| Target event | northern_lights_night_selected |
| New parameter | **ep.ui_source=homepage** |
| Old parameter | **ep.source absent** from both visible query fields and request payload |
| days_ahead / forecast_status | 1 / success |
| HTTP response Date | **Mon, 21 Dec 2026 22:36:49 GMT** |

The event was in the POST **request payload**, not the URL query this time. The same request batched northern_lights_card_viewed and affiliate_offer_viewed too; no ep.source occurred in the displayed batch. Only the target event and required transport evidence are assessed. No extra user interaction was initiated to inspect other requests.

No raw HAR, full collection URL, client/session IDs, cookies or fingerprint values were saved. Only the allowlisted fields above are retained. DevTools was closed; the existing page remains on the following-night selection. No report configuration or GA setting was changed.

## Pre-registered seven-day comparison

First seven complete days after verified deployment, using the confirmed GA4 property time zone:

- **Inclusive GA4 dates: December 22–28, 2026.**
- Exact interval: **2026-12-22T00:00:00Z ≤ session start < 2026-12-29T00:00:00Z**.
- Do not include December21's partial deployment day.
- First complete-window review is possible December29; prefer **December31, 2026** to allow approximately48hours after the interval ends for routine processing. This is a proposed review date, not a scheduled automation or a guarantee that reporting is final.
- Report: **Traffic acquisition → Session source / medium**, metric **Sessions**, dates Dec22–28. Here “fresh/new sessions” means sessions beginning in this post-deployment interval, including sessions from returning users; it does not mean the New users metric or only first-time visitors.
- Record total sessions and the counts for `homepage / (not set)`, `decision_recommendation / (not set)` (and other internal UI labels if present), plus `(not set)` separately. Do not use a cumulative/last28days view containing pre-deploy sessions. Acquisition across both existing domains may remain in the same property; this single wire check establishes www.eltumvedrid.is only, not every cached client/domain.
- No collection-period results exist yet; do not report zero suspicious sessions now. If rows persist, the rename has not established a solution: propose a bounded follow-up rather than another naming change. If they disappear, that supports the hypothesis without proving causality. Older tabs/caches, low traffic, mixed versions and processing delay remain limitations. Historical rows are not repaired by this change.

Payload verification is **PASS**. The acquisition comparison remains **pending**; #505 stays open. No reminder/automation or follow-up investigation was created.


## Follow-up on 2026-12-30

Seven-day acquisition check recorded in acquisition-comparison-2026-12-30.md: 44 sessions, decision_recommendation / (not set) 4, homepage / (not set) 1, standalone (not set) 14. Internal labels persist; acquisition resolution is not established. #505 remains open. This supersedes only the earlier statement that collection-period results do not yet exist; historical payload evidence remains unchanged. Preferred processing-buffer recheck remains December 31.


## Follow-up on 2026-12-31

Identical-window GA4 recheck recorded in acquisition-comparison-2026-12-31.md: all8 source rows/counts unchanged vs Dec30, total44, decision_recommendation4, homepage1, standalone(not set)14. UI still mostly complete. #505 remains open; preferred next step is bounded read-only tracing, not another parameter rename or automatic settings change. No code/settings/Git/GitHub mutations.
