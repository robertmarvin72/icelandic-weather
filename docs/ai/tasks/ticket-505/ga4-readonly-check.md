# #505 — GA4 read-only property check

Ripley, 2026-12-21. Owner explicitly authorized this bounded property inspection. No application code, GA4 settings, custom definitions, key-event status or external records were changed. Only report-view date and dimension controls were used.

## Property and report

Account: Eltum veðrið (`395849162`). Property: EltumVedrid (`539052796`).

Opened the standard **Traffic acquisition** report, selected **Session source / medium**, and set the inclusive report dates to **2026-11-01–2026-11-16**. The report title, date picker and URL confirmed these choices. This is a built-in session-scoped dimension, not a custom event dimension.

[Report](https://analytics.google.com/analytics/web/#/a395849162p539052796/reports/explorer?params=_r.explorerCard..seldim%3D%5B%22sessionSourceMedium%22%5D%26_u.date00%3D20261101%26_u.date01%3D20261116&r=lifecycle-traffic-acquisition-v2)

| Session source / medium | Sessions |
| --- | ---: |
| (not set) | 33 |
| (direct) / (none) | 30 |
| homepage / (not set) | 23 |
| decision_recommendation / (not set) | 13 |
| facebook.com / referral | 3 |
| google / organic | 2 |
| lm.facebook.com / referral | 2 |
| landing / (not set) | 1 |
| m.facebook.com / referral | 1 |
| **Total** | **107** |

The report showed 0 key events for this period. These are today's observed session counts; they do not exactly reproduce the original issue's counts and must not replace that historical evidence or be called a reproduction of its exact metric/filter configuration.

The property's Home card also showed **Sessions by Session source / medium** for Dec 14–20: `decision_recommendation / (not set)` 18 sessions and `homepage / (not set)` 11. Thus the suspicious labels are visible in recent session acquisition too, not confined to the November report.

## Key events

[Admin → Events](https://analytics.google.com/analytics/web/#/a395849162p539052796/admin/events/hub), selected **Key events**: **1–1 of 1**, containing only **purchase**, marked as a key event. Its stream status was **No stream data detected**. Neither `checkout_started` nor `checkout_completed` appeared in this complete key-event list. No star/toggle was changed. This is current configuration, not proof of its historical configuration.

## Custom dimensions

[Admin → Custom definitions](https://analytics.google.com/analytics/web/#/a395849162p539052796/admin/customdefinitions/hub), **Custom dimensions**: **1–2 of 2**.

| Dimension | Scope | Parameter | Last changed |
| --- | --- | --- | --- |
| Plan | Event | plan | Aug 5, 2026 |
| Recommendation type | Event | recommendation_type | Aug 19, 2026 |

No registered custom dimension for `source` was present. No definition was created or edited. Archived definitions, configuration history and custom metrics were not investigated.

## Assessment and smallest next step

The requested three checks are complete. The suspicious UI labels really occur in the built-in **session** acquisition report. An explanation confined to event-scoped key-event attribution or a registered custom `source` dimension does not explain this observation. Absence of such a custom dimension does not establish how GA4 processes the transmitted parameter.

Combined with the preceding offline trace, this makes the app's `source` parameter a concrete diagnostic lead, **not a proven cause**. No live collection payload, session-start sequence or controlled before/after comparison was captured. Other collection/configuration causes remain untested. Historical data repair is not demonstrated.

Next proposed scope: one controlled collection check of an existing event carrying `source` (request contents and sequence, with identifiers redacted), then decide whether a minimal `source` → `ui_source` rename is warranted. That check and any implementation need their own authorized scope; neither was performed here. Preserve `upgrade_source`, `checkout_source`, entitlement and pricing semantics. #505 remains unresolved/open; no automatic follow-up or issue closure.
