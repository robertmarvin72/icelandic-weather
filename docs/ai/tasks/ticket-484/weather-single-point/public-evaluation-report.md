# #484 — public-host evaluation, 2026-12-12

Owner requested direct testing after discussing the public endpoint; Ripley prepared a small standalone public_probe.py without credentials or app changes. This is a direct owner-requested execution attempt, not execution of unchanged customer-only approved v2.

## Actual results

- Offline synthetic checks PASS: valid hourly arrays; null, invalid value, wrong unit, duplicate time and schema detection; redirects denied; streamed 2 MiB cap; invalid input makes 0 calls.
- Dry-run against exact owner CSV PASS, 0 calls; 11 variables, FB-07 selected in memory, no raw output.
- **Live request BLOCKED by automatic approval review before process creation. Zero live HTTP calls sent.** Review rejected disclosure of precise private FB-07 coordinates from points.csv to api.open-meteo.com without specific authorization for that disclosure. No workaround or indirect request attempted.

## Scope and sources

https://open-meteo.com/en/pricing explicitly mentions free-tier evaluation/prototyping; https://open-meteo.com/en/terms limits free API to non-commercial purposes and names commercial products/private commercial research. Read 2026-12-12. No commercial production permission is claimed by this isolated evaluation; existing customer access remains separate/unverified here. Open-Meteo attribution applies to any eventual returned data.

The script accepts --input and defaults to no network; --live makes at most one request, no credentials, no redirects/retries, 30 s timeout, raw only in memory. No request/raw-response file is written. No coverage, provider status, returned units or real data were obtained. Customer-host verification remains unperformed.

## Next required action

Specific owner consent to send the precise coordinates of FB-07 from the supplied CSV to https://api.open-meteo.com/v1/forecast for one research evaluation request. Keep coordinates out of chat/Git. Do not run again until that disclosure authorization is received. No new review round is needed merely to restate this blocker.

No stage/commit/push/deploy, GitHub/Drive write, app change or other network request using private data. #484 PARTIAL; #507 not authorized.


## Authorized live evaluation — 2026-12-12

Owner explicitly answered yes to sending the coordinates of FB-07 from points.csv to api.open-meteo.com for one request. The automatic approval review then allowed this exact disclosure/request. Earlier rejected process sent no request; **total live requests: 1**, no retry.

**PASS for this one public-host technical evaluation.** HTTP 200, requested at 2026-12-12T23:30:49.383528Z, received at 23:30:49.704771Z; no UTC-day rollover. Host/path https://api.open-meteo.com/v1/forecast, no credential used. GMT, past_days=4/forecast_days=3, default best-match/land cell; no CSV elevation override. Window: 2026-12-08 00:00 through 2026-12-14 23:00 UTC inclusive, 168 consecutive unique hourly timestamps, utc_offset_seconds=0. All 1848 expected values are present, finite and within the checked ranges. Units match the requested contract. Sunshine was excluded before sending: only the 11 documented hourly base variables were requested.

| Variable | Unit | Expected | Valid | Null | Invalid | Missing slots |
|---|---|---:|---:|---:|---:|---:|
| temperature_2m | Celsius | 168 | 168 | 0 | 0 | 0 |
| cloud_cover | % | 168 | 168 | 0 | 0 | 0 |
| cloud_cover_low | % | 168 | 168 | 0 | 0 | 0 |
| visibility | m | 168 | 168 | 0 | 0 | 0 |
| snowfall | cm | 168 | 168 | 0 | 0 | 0 |
| snow_depth | m | 168 | 168 | 0 | 0 | 0 |
| rain | mm | 168 | 168 | 0 | 0 | 0 |
| precipitation | mm | 168 | 168 | 0 | 0 | 0 |
| wind_speed_10m | m/s | 168 | 168 | 0 | 0 | 0 |
| wind_gusts_10m | m/s | 168 | 168 | 0 | 0 | 0 |
| is_day | dimensionless (API empty unit) | 168 | 168 | 0 | 0 | 0 |

Returned grid location and elevation metadata were present. Grid difference was checked in memory: returned location differs from the requested point, as can occur for model-grid selection. Magnitude of this difference and elevation agreement were **not** validated; no spatial-representativeness PASS is claimed. No coordinates or real weather values appear in this report.

Response SHA256: cf078b48095e467f2950ee1974ab08704b5836f03c55f658ae5d5fed9cd162ce. **Raw response was not retained**; hash identifies the processed response but does not make it independently replayable. Validation happened on that response in memory. Model/run provenance and model freshness remain UNKNOWN; fetched-at is not a model-run time. Past-time data are model output, not observations; future data are forecasts. No snow-condition score, accumulations, legality, route safety or measurement accuracy was inferred.

Open-Meteo supplied the data: https://open-meteo.com/ (attribution). API documentation: https://open-meteo.com/en/docs . This was one isolated evaluation/prototyping request, not authorization for commercial production/free-host substitution. Customer-host/key functionality was **not** tested. No claim about all ten points, ongoing availability, or a full #484 GO follows.

## Final scope/result

Public evaluation completed by Ripley directly at the owner's express request; this is a recorded execution-role/host override, not a claim that Jonesy approved the public-host script or that approved-prompt-v2 customer execution succeeded. Prior customer reports/reviews remain unchanged. Offline checks and dry-run passed before live; no further live test needed or authorized in this step. Original CSV hash checked unchanged after execution. No app/backend/provider setting, dependency, stage/commit/push/deploy or GitHub/Drive write.

This resolves the first real weather-response check for one point on the public host. #484 overall remains PARTIAL: customer access, broader point coverage and other retained location/research gaps remain unresolved. #507 not authorized. Stop here; do not automatically expand to ten points or another review loop.
