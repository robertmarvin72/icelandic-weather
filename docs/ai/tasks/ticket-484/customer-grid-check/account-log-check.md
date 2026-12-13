# #484 — read-only account/log check, 2026-12-13

Owner authorized checking existing Vercel logs and Open-Meteo account status.

## Observed
- Vercel CLI authentication works; project icelandic-weather. CLI v50.9.6 only offers forward-streaming runtime logs, so existing dashboard logs were inspected instead.
- Vercel Environment Variables UI lists OPEN_METEO_API_KEY for All Environments, value masked. No value revealed/read/copied. This proves configuration presence, not validity or which value an existing deployment loaded.
- Existing Vercel Request Logs show numerous GET /api/forecast HTTP 200 responses on www.eltumvedrid.is at 2026-12-13 15:02:39 UTC. One inspected request is Environment production, branch main, deployment dpl_5K8fZSSHKCB2Kf2bvrgkv2YrvRoc; function duration 30ms.
- The inspected details did not expose an upstream host/status or establish cache provenance. These app responses therefore do not independently verify a fresh customer-host request or identify the cause of the research HTTP400.
- Runtime logs in the selected last-three-days window contained aurora refresh job messages, not a customer forecast status proving authentication. These aurora snapshot refresh messages are not evidence of Open-Meteo weather access.
- Open-Meteo pricing links to https://dashboard.open-meteo.com/login. The portal shows an email/verification-code login, no existing authenticated session. Subscription/key status cannot be inspected without owner login. No verification email requested.

## Outcome
App-level production HTTP200 observed; subscription and customer-key validity remain unverified. Research HTTP400 cause remains unknown; #484 PARTIAL, #507 not authorized. No new weather request, probe execution, marker reset, secret read, environment change, deployment or Git operation. Owner can sign in to the already opened Open-Meteo portal before further read-only inspection.

## Authenticated account follow-up — 2026-12-13

Owner logged in and authorized continued read-only inspection.
- Billing portal: API Standard subscription marked Active, current period 19 Nov 2026–19 Dec 2026, latest invoice marked paid. An API key is listed for the plan. No key copied, used, regenerated or recorded in repository/report. The portal displays the key directly in the Billing UI; no reveal action was used.
- Metrics portal: 42,614 API calls for billing period 19.11.2026–19.12.2026. Portal notes GMT+0 and possible 15-minute delay. This is account usage, not evidence that any particular research request succeeded.
- Active subscription and recorded usage now independently observed. Matching the terminal-entered key to the account/Vercel key was not performed; cause of the research HTTP400 remains unknown. Customer coverage/grid/elevation remains unverified.
- No new weather request, account/configuration change, secret transfer, regeneration, marker reset or deployment. #484 remains PARTIAL; #507 not authorized.
