# #505 — one real GA4 request

Ripley, 2026-12-21. Owner authorized inspection of one real analytics request without application-code or GA4-setting changes.

## Method and observation

Used the owner's already-open Chrome production tab at `https://www.eltumvedrid.is/`. Opened DevTools Network and clicked the existing Northern Lights **Annað kvöld** control once. No synthetic event, injected JavaScript, replay, checkout or code/configuration change. This normal interaction generated real production analytics traffic; it was not a zero-write/offline test. Network also displayed a subsequent request, whose payload was not investigated. Only the first selected request is assessed here.

The selected request was **POST** to `https://region1.google-analytics.com/g/collect`, returning **204 No Content**. Initiator displayed `js?id=G-P0RWYNTLEB:341`. The request details' Payload tab exposed these query-string fields:

| Field | Observed value |
| --- | --- |
| v | 2 |
| tid | G-P0RWYNTLEB |
| en | northern_lights_night_selected |
| ep.source | homepage |
| _ss | 1 |
| epn.days_ahead | 1 |
| ep.forecast_status | success |
| dl | https://www.eltumvedrid.is/ |
| dr | https://www.eltumvedrid.is/ |

The visible query parameter list contained no `cs`, `cm`, `cn` or `utm_*` parameter. The page URL had no campaign query string. This observation is limited to that request's visible query parameters, not a complete historical acquisition/session trace.

`_ss=1` is a session-start flag on this request. The page was already open before capture, so earlier requests, original entry context and any preceding session timeout were not established. Do not describe this as a clean new-browser-session test.

Only this allowlisted evidence is retained. No raw HAR, full request URL, client/session IDs, cookies, browser fingerprint fields or screenshots were saved. DevTools was closed afterwards; existing page selection remains on the following night.

## What this proves

- The deployed app's ordinary UI interaction sends `homepage` as **`ep.source`**, an event parameter, to the real GA4 collector.
- The collector responded successfully at the HTTP layer. This does not prove final processing, report inclusion or a particular acquisition attribution.
- The same request carries the session-start flag. Together with the prior property check, this is relevant evidence, but not a controlled proof that `ep.source` caused the observed **Session source / medium** labels.
- No explicit campaign-source field was observed in this request. A claim that this capture shows `cs=homepage` would be false.

## Recommended decision

The smallest corrective proposal is still to rename the app's UI-context analytics parameter `source` to `ui_source` at the traced callsites, preserving event names/other values and keeping `upgrade_source`/`checkout_source` separate. This avoids the ambiguous name but remains a proposed fix, not an implemented or proven acquisition repair. A subsequent validation should check the renamed wire parameter and fresh session attribution after reporting delay; historical repair is not established. No additional investigation or implementation started automatically. #505 stays unresolved.
