# #484 — one customer test on FB-07 with grid/elevation check (CC report)

Executed `docs/ai/tasks/ticket-484/customer-grid-check/approved-prompt-v1.md`.
CC built `customer_grid_probe.py` and ran only offline self-tests; the
owner ran the one live attempt themselves, in their own terminal, exactly
as the approved prompt requires. This report documents the real, already-
consumed result.

## Result: FAIL — HTTP 400, 1/1 call sent

The owner invoked the handed-off command four times. Exactly **one** of
those four reached the network; the other three were correctly refused
before ever sending anything, by design:

| # | Owner's invocation | Outcome | Calls | Notes |
|---|---|---|---|---|
| 1 | `--live --prompt-key` | `BLOCKED` / `key_gate_not_satisfied` | 0 | The key gate refused — the two hidden entries were empty, didn't match, or contained a disallowed character. The gate deliberately collapses all of these into one non-specific class so no information about the key's shape or length ever leaks; which exact sub-reason applied here is unknown and was not probed further. No marker was created, so this attempt cost nothing. |
| 2 | `--live --prompt-key` | `FAIL` / `http_error`, HTTP 400 | **1** | **The one real customer-host request this round's budget allows.** The key gate passed this time, the one-shot marker was created, and the request was sent to `https://customer-api.open-meteo.com/v1/forecast`. The customer host responded **HTTP 400 Bad Request**. |
| 3 | `--live --prompt-key` | `BLOCKED` / `marker_already_present` | 0 | Correctly refused — the marker from attempt #2 already existed. Did not overwrite the real result. |
| 4 | `--live --prompt-key` | `BLOCKED` / `marker_already_present` | 0 | Same as #3. |

**Total real customer-host requests sent: 1 (the approved maximum for this
round, now consumed).** The exclusive-create marker worked exactly as
designed in a real, repeated-invocation scenario — not just in the offline
self-test.

## Persisted sanitized artifacts (already on disk, as designed)

- `docs/ai/tasks/ticket-484/customer-grid-check/customer-probe-sent.marker`
  — a single UTC timestamp (`2026-12-13T14:51:21.869755+00:00`), nothing
  else.
- `docs/ai/tasks/ticket-484/customer-grid-check/customer-probe-output.json`
  — the sanitized final result, written in the script's own `finally`
  block:
  ```json
  {
    "point_id": "FB-07",
    "host_path": "https://customer-api.open-meteo.com/v1/forecast",
    "calls": 1,
    "mode": "customer_grid_check",
    "raw_retained": false,
    "requested_at_utc": "2026-12-13T14:51:21.870968+00:00",
    "verdict": "FAIL",
    "error_class": "http_error",
    "http_status": 400
  }
  ```
  No key, coordinate, raw response body, or full URL appears in either
  file — confirmed by direct read of both files' full contents.

## Coverage / grid / elevation analysis: not reached

HTTP 400 means the customer host rejected the request before returning a
usable body — there is no `hourly`/`hourly_units`/`latitude`/`longitude`/
`elevation` payload to analyze. The 11-variable coverage table, the
grid-distance band, and the elevation-difference band are all **N/A for
this attempt**, not PARTIAL or UNKNOWN-with-a-value — nothing was
returned to evaluate.

## What a 400 here does and doesn't mean

HTTP 400 is a client-side request-rejection status from the customer
host. Plausible causes include (not narrowed down further, since the
approved prompt explicitly forbids a second diagnostic call this round):
an invalid/unrecognized API key value, a key not provisioned for this
particular host/plan, or some other request-parameter issue on the
customer host's side specifically (the identical parameter set, used
without a key against the public host in the earlier `weather-single-point`
round, returned HTTP 200). **This is not evidence the key is correctly
configured and merely slow to propagate, and it is not evidence the key
is wrong either** — distinguishing those requires either a separate,
newly-authorized bounded call or the owner checking the key directly
against their Open-Meteo account/dashboard, neither of which is in this
round's scope.

## DoD-delta

**Observed this round:** the customer request answered HTTP 400; cause unknown; access unverified. One request was sent under the approved one-shot, no-retry, no-raw-persistence constraints.
The one-shot marker protection is now proven in a genuine multi-invocation
scenario, not just a unit test.

**Not resolved, and not to be inferred from this result:**
- Customer-host access is **not** confirmed working (the opposite of the
  public-host PASS from the earlier round).
- No grid/elevation metadata comparison was possible for this attempt.
- Whether the configured key is valid, provisioned for this host, or
  simply mismatched to this exact request is **unknown** — out of this
  round's scope to investigate further.
- The weather probe's real customer-access question is **still open**,
  now with a specific failure mode instead of no data point at all.
- **#484 remains PARTIAL. #507 is not authorized by this round.**

## Next call requires a new approved round

Per D1, the marker file is permanent until a **new, separately recorded
owner decision** — this script instance will refuse every further `--live`
attempt against this same marker path, by design, regardless of how many
more times it is invoked. Diagnosing or retrying the 400 (e.g. after
checking/rotating the key) needs its own new bounded prompt, not an
automatic continuation here.

## Scope confirmation

No retry was attempted or would have been possible past the first real
send. No key, coordinate, raw response body, or full URL was logged,
printed, or committed anywhere, including in this report. No app/backend
change, new dependency, or Git/GitHub/Drive write action was taken.
`points.csv` is unchanged. Next step is Jonesy's result-review and
Ripley's final assessment.
