# #484 HTTP400 diagnosis — 2026-12-13

Owner explicitly requested finding and fixing the HTTP400 after account inspection. Ripley acts directly for this bounded diagnostic fix, preserving the prior approved prompt and historical failure artifacts; this is not execution of the old one-call authorization.

## Finding
The old probe discarded the provider error body, making the historical 400 impossible to diagnose retrospectively. No raw body was retained. Request parameters match the documented forecast interface; no specific parameter defect has been demonstrated. Production proxy uses legacy variable aliases/different coverage and therefore is not an identical request. Cause remains unproven, including whether the key entered then matched the account key.

## Minimal changes
- Optional --diagnose-400 consumes at most one new request using distinct customer-diagnostic-sent.marker / customer-diagnostic-output.json. No original marker deletion or output replacement. Same FB-07, customer host, variables and dates; no public fallback or automatic retry. Owner request authorizes this bounded follow-up, not repeated diagnostics.
- Bounded error JSON read in memory; fixed provider_error_category only (api_key_rejected, subscription_or_plan_rejected, quota_or_rate_limit, request_parameter_rejected, unknown). Provider text never persisted/printed. Categories are provider-message interpretation, not independently proved root causes.
- Reject quote-wrapped key entry locally (a possible mistake, not established as the historical cause). Check existing marker OR output before requesting hidden input; preserve prior output even if marker is missing.
- Self-test now tolerates already retained real artifacts and verifies they stay unchanged; tests use temporary guard paths.

## Verification
4 focused offline diagnostic tests PASS; existing offline self-test PASS (0 network calls). git diff --check PASS. Tests cover safe classification/nonJSON/size limit, 400 plus duplicate refusal and retained output, output-only guard, quoted key rejection. No app/auth/config/dependency changes.

## Owner handoff
Run once in a real terminal, enter the same account key twice without shell quotes:

    python docs/ai/tasks/ticket-484/customer-grid-check/customer_grid_probe.py --input "C:/Users/Notandi/Downloads/points.csv" --live --prompt-key --diagnose-400

Ripley does not run live or move the key from the browser to tools. Waiting for sanitized customer-diagnostic-output.json; do not run again after any HTTP attempt. Existing historical artifacts are unchanged. Root-cause fix/live PASS not claimed yet. #484 PARTIAL, #507 not authorized.

Docs checked: https://open-meteo.com/en/docs (2026-12-13).

## Owner live result — 2026-12-13 15:17 UTC

**Customer-auth-response PASS; coverage PASS; metadata comparison COMPLETE.** Owner executed the diagnostic once in their own terminal. Ripley read the retained sanitized JSON and verified its counters against the owner-provided output. HTTP200, calls=1, 168 consecutive UTC hours, 11 variables × 168 = 1848 valid values, zero null/invalid/missing, all expected units including wind m/s. UTC day unchanged.

API-returned horizontal location is in the <1km band. Returned elevation is lower than CSV ele, absolute difference near a configured 100m or 300m bin boundary; sanitized output cannot distinguish which boundary, so no more precise claim is supported. Default DEM/downscaling elevation and unknown CSV vertical datum retain their caveats. Weather representativeness UNVERIFIED; model run/freshness UNKNOWN. Raw response not retained. Response SHA256: 8f7388a67e3b407a8476c4632c626f328446915c18aaa051c63b331e357400fa.

This demonstrates that the entered key and requested parameters worked for this one customer request. Historical HTTP400 cause remains UNKNOWN: no earlier reason or key value was retained, and diagnostic request did not change the weather parameter set. No claim that quote rejection fixed the original cause.

New diagnostic marker/output are retained, original HTTP400 marker/output unchanged. No retry, public fallback or additional live request. Stop testing here; next Jonesy review of this direct diagnostic change/result, then overall #484 closure assessment. #484 remains PARTIAL, #507 not authorized.

## Owner clarification and final assessment — 2026-12-13

After the successful request, the owner explicitly confirmed: “Ég var að setja inn rangan lykil áðan.” The prior wrong-key input is now owner-confirmed, replacing UNKNOWN as the reported explanation. The original error body/key was not retained, so this is attributed to owner confirmation, not independent forensic proof. No request-parameter correction was needed to obtain HTTP200; quote rejection is not claimed as the demonstrated cure.

Total customer requests in this task: **2** (original HTTP400 + separately owner-authorized diagnostic HTTP200). Earlier public evaluation: 1 separate historical request. No further calls.
