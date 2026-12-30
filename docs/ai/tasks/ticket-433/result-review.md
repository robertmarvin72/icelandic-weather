# #433 — Jonesy result review (temporary Pro grants, local operator command)

Reviewed: `approved-prompt-v2.md` (D1–D4) against `cc-report.md` and the delivered files. Read-only review; no implementation, no .env, no live DB/API/analytics, no Git.

## Verdict: PASS (MVP delivered) — two small contract gaps recorded as N1/N2

The requested MVP works as specified: a local operator command grants/inspects/revokes temporary ordinary Pro; the server resolves `pro = paid OR manual` with the manual lookup isolated and fail-closed; the response carries a whitelisted source shape; the paid-guards stop manual-only access from posing as a purchase; the schema is an unapplied artifact; no public endpoint, admin UI, polling, provider or auth change was added. Nothing below blocks the owner outcome. N1 and N2 are real deviations from the approved text and I recommend a direct scoped fix before the first real grant (Ripley's call; each is ~1–5 lines plus a test).

## What I verified independently

Sandbox harness (vitest 3, node + jsdom, rebuilt from the delivered files with the real `getMe.js`, `me.js`, `campsites.js`, `proGrant*.mjs`, `Success.jsx`, `useCheckoutFlow.js`; synthetic fixtures only):

- `getMe.test.js` (11, unchanged), `getMe.manualGrant.test.js` (14), `me.test.js` (6), `campsites.test.js` (3), `proGrantLib.test.mjs` (42): **76/76 pass**. `useCheckoutFlow.test.js` (8) + `Success.test.jsx` (5): **13/13 pass**.
- Source read: the 4th query is sequential, after sub/pass, in its own `try/catch` (sanitized `code=` log, no raw error); predicate `revoked_at is null and expires_at > now()` is in SQL. With no active manual grant `proUntil` is the original expression (stale-sub quirk preserved); with a manual grant only ACTIVE paid ends compete with the manual end. `entitlements` = `{pro, proUntil, paid, manual, manualUntil, accessSource}`; `reason/granted_by/granted_at` are selected but never returned. `/api/me` sets `private, no-store` + `Vary: Cookie` on every branch (405, anonymous, success, 500).
- Unchanged by mtime and by reading: `api/campsites.js`, `api/admin.js` (`getProSummary(testSql)` already existed and reads only `user_subscription`/`user_pass`; `getRevenueSummary` only `paddle_transaction`), `api/checkout.js`, `api/billing-portal.js`, `api/login-email.js`. Server checkout never consulted `getMe`, so the paid-guard work is client-side only, as reported.
- CLI: `node scripts/proGrant.mjs --help` works with `POSTGRES_URL` unset (exit 0); `grant` without it fails with a clear nonzero error that prints no value; the lib imports nothing from `api/` and opens no connection; the connection is created in `main()` and closed in `finally` (`sql.end()`); the error handler prints class/code only. `.test.mjs` naming is collected by `vitest.config.js` (`scripts/**/*.test.mjs`). `.mjs` is not linted (confirmed; the report says so).
- Schema: `docs/payments/sql/user_pro_grant.sql` is headed NOT APPLIED; PK = `user_id` FK `app_user(id)` (no cascade), `expires_at timestamptz not null`, `reason` trimmed-length check 1–500, `granted_by not null`, `granted_at default now()`, `revoked_at null`. Upsert (`on conflict (user_id) do update … revoked_at = null`) matches D2. Syntax reviewed by eye only; it was not executed anywhere.
- Mutation testing (real files, one change at a time):
  - `getMe.js`: `>`→`>=` killed (1 fail); drop `revoked_at is null` killed; remove the catch (rethrow) killed (3); `pro = paid` killed; `accessSource` without `paid_and_manual` killed; manual `proUntil` ignoring `manualUntil` killed (2); no-manual branch `proUntil` replaced killed (5). **Survived:** using the raw (possibly inactive) sub end in the manual branch (see N3).
  - `Success.jsx`: guard `paid ?? pro`→`pro` killed; →`paid` (no fallback) killed. `useCheckoutFlow.js`: guard→`pro`, `currentTier`→`pro`, guard→`paid`-only each killed (2 fails each).
  - `proGrantLib.mjs`: equal-now (`<=`→`<`), ambiguity threshold, regrant-clears-`revoked_at`, revoke `revoked_at is null` filter, status `where user_id`, case-insensitive email (`lower(trim(email))`) — all killed.

## Notes (not blocking the MVP)

**N1 — Impossible calendar dates are silently rolled over (violates the approved "validate impossible dates, do not silently coerce").** `validateExpiry` checks a regex, then `new Date(input)`, and only rejects `Invalid Date`. Verified on the real lib: `2029-02-30T00:00:00Z` → `2029-03-02T00:00:00.000Z`; `2029-06-31…` → `2029-07-01`; `2029-06-01T24:00:00Z` → `2029-06-02`. The unit test for "impossible date" uses month 13 (`2027-13-40`), which JS already rejects, so it does not cover this. Mitigation already in place: the preview prints the resolved absolute UTC instant and days remaining before `--apply`, so a careful operator sees the rolled date. Fix (small): after parsing, compare the Y-M-D H:M:S fields of the parsed instant (in the given offset) against the input fields, or reject `T24` and run a day-of-month check; add a `02-30` / `06-31` / `T24:00:00` rejection test. The report's statement that malformed/impossible dates are rejected is therefore overstated for these inputs.

**N2 — A second "already Pro" purchase guard remains: `src/AppRoutes.jsx` L78 (`PricingInfoRoute.startCheckout`) still tests `me.entitlements.pro`.** A manual-only user pressing Upgrade on the pricing-info page gets "You already have Pro" and cannot continue to `/pricing`, i.e. the approved intent "manual-only may buy" fails on that entry point (the Top5/App path via `useCheckoutFlow` is fixed; `/pricing` itself is not blocked). The report's "PricingInfo.jsx … no change" is correct for the component but missed its route wrapper. Part of this is on my D4 text, which named only `useCheckoutFlow` and `Success`; the v1 contract had listed this guard and I did not carry it forward. Fix: `me?.entitlements?.paid ?? me?.entitlements?.pro` at L78 (+ a test). No other `entitlements.pro` consumer needs changing: `App.jsx`, `NorthernLightsLanding.jsx` and `features.js` use effective Pro for gating by design; `Pricing.jsx` L28 only feeds plan-keyed banners (a manual-only user has `subscription: null`) and an analytics `isPro` property (CC reported this).

**N3 — Test gap (mutation survivor).** No test separates "manual `proUntil` ignores an INACTIVE subscription's end" from "includes it" when that stale end is later than the manual expiry (e.g. status `unpaid`/`paused` with a future `current_period_end`, manual earlier). The source is correct (`subProActive ? subUntil : null`); only the guard test is missing. Optional.

**N4 — `granted_at` is not refreshed on regrant** (upsert does not touch it), so `status` after a regrant shows the original insert time next to the new expiry/reason. Accepted by the "one row, overwrite" design; mention in the runbook if it matters.

**N5 — Not independently re-run by me:** the real-Chromium spec `manual-pro-access-ticket-433.spec.js` (read: route-stubbed, language and viewport parametrized, `toBeInViewport` for the phone check; EN/IS keys exist, `proActiveManual/proManualUntil/proManualHint`, in both languages), the Top5/Pricing/App regression suites (239 total), lint, build and `admin.proSummary.test.js` (needs the full app's imports; I verified `getProSummary` by reading). Those figures are CC's; my own count is the 89 tests above.

**N6 — Pre-existing risk, correctly stated and unchanged:** `login-email` issues a session for any typed address without proving mailbox ownership; the operator command resolves by email, so a grant to a reviewer's address is usable by whoever signs in with it. Short expiry does not fix that. Production use needs the owner's separate decision (already in the report). During deploy-before-schema, `getMe` logs one sanitized `console.error` per request until the table exists (harmless noise; access stays correct).

## Boundaries

No new dependency, endpoint, admin UI, `ADMIN_EMAILS` change, MeProvider/polling, or Paddle/analytics emission found. `useMe` normalization carries the new fields with `paid ?? pro` fallback. I cannot verify "no Git writes" or that the migration was never run; no live access was available to me and none was used.

## Next

Ripley: decide N1/N2 (recommended: direct scoped fix by CC or Ripley, ~5 lines + 2 tests, then a one-line confirmation from me), or accept as documented limits. Owner controls schema apply, deploy, any real grant (needs real reviewer emails + expiry) and closure; I did not touch Git, the issue or CURRENT.


## Ripley final assessment — PASS for implementation; production NOT_TESTED

Read approved v2, CC report, Jonesy review and CLI/server/client/schema sources/diffs. Directly resolved Jonesy N1/N2 within approved scope: calendar-field/leap-year validation prevents Date normalizing Feb30/Jun31/hour24, and PricingInfoRoute now uses paid ?? pro. Added invalid/valid leap+offset and real-route manual/paid/mixed/older-response regression tests. No new public grant endpoint or admin UI.

Independently ran the CLI lib, AppRoutes, getMe original/manual, me, campsites, useCheckoutFlow, Success, useMe normalization and manual Top5 suites: **10 files,131/131 PASS**. Relevant JS ESLint exit0; build exit0 with existing chunk warning; offline node scripts/proGrant.mjs --help exit0 without DB. .mjs is covered by collected tests/help, not ESLint. CC wider239/browser4+#467 and Jonesy sandbox/mutations remain attributed; not rerun by Ripley. SQL is mocked/query-shape tested, not executed on PostgreSQL. N3 inactive-future-paid-end test gap remains optional (correct source guard inspected); N4 regrant keeps original granted_at while expiry/reason overwrite, not an audit history.

MVP: local DB-privileged preview/apply grant/status/revoke, server expiry/revocation and paid OR manual, isolated missing-table fallback, source whitelist and truthful manual UI/no false paid conversion. No live DB, migration, reviewer grant or deployment done. SQL remains NOT APPLIED. Implementation PASS is not production verification or issue closure.

Security wording correction supersedes the report's residual-risk sentence: current login-email gives a session for an arbitrary typed address without mailbox proof. Knowing the reviewer's address can permit impersonation WITHOUT inbox control. Trusting the target address or shortening expiry does not fix this. Local CLI avoids a new public grant endpoint but does not solve recipient authentication. Real schema/deploy/grant requires the owner's separate operational decision and authorization with this limitation explicit; no auth exploit-testing or redesign performed.

CURRENT CLOSED for this implementation only. Next owner reviews/commits/pushes; actual SQL application, production check and real grants are separately authorized operations. Do not close #433 as production verified yet. Ripley changed only N1/N2 code/tests and workflow/report docs, no Git or external/live writes. #505 parked. Effort estimates are retrospective agent effort, not human/payroll records.
