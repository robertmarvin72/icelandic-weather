# #433 — local operator Pro grants: CC report

Approved prompt: `docs/ai/tasks/ticket-433/approved-prompt-v2.md` (Jonesy APPROVED D1–D4). Supersedes the historical, immutable, non-executable `approved-prompt-v1.md` (2026-10-05, web-admin design) — nothing from that file's scope (MeProvider/polling/serverTime/timers/366-day cap) was imported.

## Outcome delivered

A registered user can be granted a temporary, ordinary Pro access window by an operator running a local Node command with the existing database credential — no new public endpoint, no admin UI, no `ADMIN_EMAILS` change, no authenticated-email guard used as write authority. Reviewers get ordinary Pro only, never admin rights. **No live schema/grant/deploy was performed by this agent** — the SQL artifact is explicitly "NOT APPLIED," and nothing here touches a real database.

## Existing → proposed access flow

**Existing (unchanged):** `getMeFromRequest` (api/_lib/getMe.js) does 3 sequential queries — session+user, subscription, pass — and returns `entitlements: { pro, proUntil }`. `/api/campsites` and the whole app's Pro gating read `entitlements.pro` directly; nothing else needed to change for a manual grant to unlock real Pro features.

**Proposed (delivered):**
1. Owner applies `docs/payments/sql/user_pro_grant.sql` to the database (their own separate action — not run by this agent).
2. Deploy this code. Until the table exists, `getMe`'s new 4th query fails closed (manual access denied), while session/paid access is completely unaffected — deploy-before-schema is safe.
3. The SVEF reviewer registers normally via the existing login-email flow (unchanged, unverified-email weakness explicit below).
4. Owner runs `node scripts/proGrant.mjs status --user <email-or-uuid>` to confirm the resolved target, then `grant` (preview, then `--apply`).
5. Reviewer refreshes `/api/me`; `entitlements.pro` is now `true` via `paid OR manual`, and every existing Pro-gated surface (campsites list, Top5 count, etc.) just works — no new gating logic anywhere else.
6. Owner can `status`/`revoke --apply` at any time.

## CLI examples (placeholders only — never real emails/dates in this file)

```
node scripts/proGrant.mjs --help

node scripts/proGrant.mjs status --user reviewer@example.com

node scripts/proGrant.mjs grant \
  --user reviewer@example.com \
  --expires 2027-06-01T00:00:00Z \
  --reason "SVEF conference reviewer access" \
  --operator "owner"
# (preview only — no write)

node scripts/proGrant.mjs grant \
  --user reviewer@example.com \
  --expires 2027-06-01T00:00:00Z \
  --reason "SVEF conference reviewer access" \
  --operator "owner" \
  --apply

node scripts/proGrant.mjs revoke --user reviewer@example.com --apply
```

Confirmed offline (real runs, no DB): `--help` works with `POSTGRES_URL` unset; a missing `POSTGRES_URL` fails with a clear nonzero-exit error that never prints its own (absent) value; a past/offset-less/malformed `--expires` fails before any connection is attempted.

## Schema (NOT applied — owner's own separate action)

`docs/payments/sql/user_pro_grant.sql`:

```sql
CREATE TABLE user_pro_grant (
  user_id      uuid         PRIMARY KEY REFERENCES app_user(id),
  expires_at   timestamptz  NOT NULL,
  reason       text         NOT NULL CHECK (char_length(trim(reason)) BETWEEN 1 AND 500),
  granted_by   text         NOT NULL,
  granted_at   timestamptz  NOT NULL DEFAULT now(),
  revoked_at   timestamptz
);
CREATE INDEX user_pro_grant_active_idx ON user_pro_grant (user_id, expires_at) WHERE revoked_at IS NULL;
```

`PRIMARY KEY REFERENCES app_user(id)` gives NOT NULL + UNIQUE + FK with no cascade, matching the approved spec; one row per user, overwritten on regrant (no audit-history table).

## The CLI (scripts/proGrant.mjs + proGrantLib.mjs + proGrantLib.test.mjs)

- **D1 — layout/testability.** `proGrantLib.mjs` is pure/injectable (takes an injected `sql` tagged-template fn and an injected `now` where needed); importing it opens no connection, reads no env var, imports nothing from `api/`. The connection is created only inside `proGrant.mjs`'s `main()`, closed in `finally`. `.test.mjs` naming confirmed required — `scripts/**/*.test.mjs` is already in `vitest.config.js`'s include glob (from prior #417 work), so no config change was needed. **ESLint confirmed to skip `.mjs` files entirely** (zero output, exit 0, same as the pre-existing `exportWeatherVoiceShare.mjs`) — proven instead via the 42-test vitest suite plus a real offline `node scripts/proGrant.mjs --help` run (output captured above).
- **D2 — resolution/rollout.** `resolveUser` accepts an exact UUID or email; a unique case-insensitive/trimmed email match resolves one user; 0 matches is an "unknown user" error; 2+ matches is an ambiguity error listing each match's `id`/`created_at` only, with no write possible from that call. Every write (`applyGrant`/`applyRevoke`) is parameterized against the resolved UUID — never the raw email string (asserted directly in the test suite by inspecting the captured query parameters). `applyGrant` is a single `insert ... on conflict (user_id) do update` that also clears `revoked_at`; `applyRevoke` is idempotent (`revoked_at is null` in its own `WHERE`, returns `null` — not an error — when there's no row or it's already revoked). `isSchemaNotAppliedError` recognizes Postgres `42P01` (undefined_table); the CLI entrypoint reports this as a visible, sanitized "schema not applied" error for `status`/`grant`/`revoke` — only `getMeFromRequest` (a different, separate code path) degrades silently.
- **D3 — attribution/output.** `--operator` is required for `grant`, length-bounded (1–200 trimmed chars), and both the help text and a code comment document it as self-reported audit text, not authentication. `formatExpiryPreview` always shows the absolute UTC instant *and* whole days remaining (e.g. a `2027` vs `2037` typo renders as "365 days" vs "3652 days" — directly tested). The CLI's own catch-all error handler never prints `err.message`/`err.stack`/the raw error object — only `err.constructor.name` and `err.code` for unexpected errors, or a hand-written `CliError.message` for validation failures (which never contain driver internals).
- **D4 — see the "Paid guard" section below.**

## getMe.js — the 4th query, and exactly how `pro`/`proUntil` are now computed

Added **after** the existing sub/pass queries (still sequential, no `Promise.all` refactor), wrapped in its own `try/catch`:

```js
select expires_at, reason, granted_by, granted_at
from user_pro_grant
where user_id = ${user.id}
  and revoked_at is null
  and expires_at > now()
limit 1
```

- **Fail-closed, isolated:** any error here (missing table, connection hiccup) is caught, logged with a sanitized message (error class/code only — verified by a test that the raw error text, including a fake connection string embedded in the thrown message, never reaches the log), and treated as `manual = false`. It never throws out of `getMeFromRequest` and never touches the session/sub/pass computation already done above it.
- **`paid`** is exactly the pre-existing `proActive` computation (subscription-or-pass), renamed/aliased, completely unchanged.
- **Effective `pro = paid || manual`.**
- **`proUntil` — two distinct branches, by design:**
  - **No active manual grant:** `proUntil` is **byte-for-byte the pre-existing computation**, including its own pre-existing quirk (characterized, not fixed): `subUntil` is read from `current_period_end` regardless of whether that subscription is actually active, so an expired/canceled subscription with no pass can leave `proUntil` holding a stale (even past) date while `pro` is `false`. Directly tested against the exact original fixture.
  - **Active manual grant:** `proUntil` is the later of the manual `expires_at` and an "active-sources-only" paid-until (subUntil only if `subProActive`, passUntil only if `passProActive`) — the stale/inactive quirk above is explicitly excluded from this branch, so a manual grant never inherits a contaminating stale paid date. Directly tested: an expired/canceled subscription + an active manual grant yields `proUntil` = the manual date only, never the stale 2020-dated subscription end.
- **`accessSource`**: `"paid_and_manual" | "paid" | "manual" | "free"`.
- **Whitelist only** — `entitlements` is `{ pro, proUntil, paid, manual, manualUntil, accessSource }`. No `reason`/`granted_by`/raw grant row ever leaves this function (asserted directly).

`api/me.js` now sets `Cache-Control: private, no-store` + `Vary: Cookie` on **every** branch (GET success, anonymous, 405, 500) — this header pair already existed on `/api/campsites` but was **missing entirely from `/api/me`** before this change (a real gap found during the read-first audit, fixed as part of this same surface).

`/api/campsites` and the rest of the app's Pro gating are **completely unchanged** — confirmed by a new test that feeds a manual-only `entitlements.pro=true` through the real (untouched) `campsites.js` handler and gets the full list, exactly as a paid user would.

## Paid guard (D4) — manual-only can buy, never shows a false conversion

- `useCheckoutFlow.js`: the "already Pro" early-return (was `me?.entitlements?.pro`) and the `cancellation_started` `currentTier` label (was the same) now both read `paid ?? pro`. A manual-only user reaches `/pricing`; a real paid user (or mixed paid+manual) is blocked exactly as before.
- `Success.jsx`: the `/api/me` polling check that flips the page to `"active"` and fires `checkout_completed` now reads `paid ?? pro` too. A manual-only grant never reaches "active," never fires the event, and never shows "Payment received" — confirmed directly (and that a real paid user, and a mixed paid+manual user, both still reach "active" and fire the event exactly once, unchanged).
- The `?? pro` fallback in both places exists only for an older/partial server response that hasn't sent the new `paid` field yet — confirmed a real paid user with only `{pro:true}` (no `paid` key at all) still gets the pre-existing blocked/active behavior.

## Top5Leaderboard — truthful manual-only copy, no fictional billing action

Traced every subscription-control surface named in scope:
- **Top5Leaderboard** (the actual "Pro active" / "Manage subscription" block): **changed**. A new `isManualOnly = isPro && !isPaidAccess` branch (where `isPaidAccess` falls back to `isPro` only when `me.entitlements.paid` is genuinely absent, for the same older-response safety as above) shows new copy — "Temporary Pro access" / "Access until `<real manual date>`" / "This is a temporary access grant, not a paid subscription." — with **no** "Manage" button and **no** billing-portal wiring at all. A real paid user, or a mixed paid+manual user, gets the **exact existing** block unchanged (same text, same button, same `onManageSubscription` wiring — directly regression-tested).
- **Pricing.jsx**: traced, **not changed**. `isYearly`/`isMonthly` (which gate its own "subscription active" messaging) are keyed off the real `subscription.plan` field, which a manual-only user never has (their `subscription` is `null`) — so neither false-messaging box can render for them without any change here. `proActive` itself never blocks the purchase CTA (only feeds those two booleans and one analytics property) — reported as a known, minor, **out-of-scope** limitation: `pricing_page_viewed`'s `isPro` property would read `true` for a manual-only visitor (same as any Pro user), which isn't a revenue metric and isn't named in D1–D4, so it was left alone rather than expanded into new analytics work.
- **PricingInfo.jsx**: traced, no entitlements usage at all — confirmed unaffected, not touched.

New translation keys (`proActiveManual`, `proManualUntil`, `proManualHint`) added to `src/i18n/translations.common.js` for both `is`/`en`, verified non-colliding with any other i18n file.

## Paid metrics / telemetry boundaries

- `admin.js`'s `getProSummary` (the admin dashboard's paid-metrics query, exported for testing) is **completely untouched**. A new captured-query test confirms it still reads only `user_subscription`/`user_pass` and never mentions `user_pro_grant` — the known, explicit, unaddressed limitation is that a manual-only user is correctly **not** counted as paid Pro in that summary (by design — this ticket does not touch admin metrics).
- No Paddle calls/rows/`purchase`/`subscription_started`/affiliate/paid-revenue events are emitted anywhere in the CLI or `getMe.js` — the grant/revoke/status paths touch only `user_pro_grant` and read-only `app_user`.
- No new GA4 machinery, custom dimensions, or events were added; `#505`'s `ui_source` work is untouched.

## Residual identity risk (explicit, not a new introduction)

This CLI resolves a target by email the same way the app's own `login-email` flow always has: **without verifying the recipient currently controls that mailbox.** Knowing a reviewer's email lets anyone who later controls that same inbox log in as them — this was already true before this ticket, for every user, via the existing login flow. This local command does not create a new public attack surface for it (no new endpoint, no new UI, no `ADMIN_EMAILS` involvement), but it does not fix the underlying weakness either. **A short expiry window is not presented as a fix for this** — it only bounds how long a successful impersonation could carry Pro access, nothing more. Production usage of this command is the owner's own separate operational decision.

## Tests

| Area | File | Count |
| --- | --- | --- |
| CLI lib (parsing/validation/resolution/mutation/schema-error) | `scripts/proGrantLib.test.mjs` | 42 |
| getMe — pre-existing pass/sub behavior (unchanged) | `api/_lib/getMe.test.js` | 11 |
| getMe — manual grant (active/expired/revoked/mixed/missing-table/whitelist) | `api/_lib/getMe.manualGrant.test.js` | 14 |
| `/api/me` handler — cache headers, response shape | `api/me.test.js` | 6 |
| `/api/campsites` — unchanged, demonstrated with manual-only entitlements | `api/campsites.test.js` | 3 |
| `admin.js` `getProSummary` — captured-query, no grant table | `api/admin.proSummary.test.js` | 3 |
| `useMe` — reset lifecycle (fixture updated for the new shape) | `src/hooks/useMe.reset.test.jsx` | 5 |
| `useMe` — normalization, paid-falls-back-to-pro | `src/hooks/useMe.normalization.test.jsx` | 4 |
| `useCheckoutFlow` — paid ?? pro guard + analytics label | `src/hooks/useCheckoutFlow.test.js` | 8 |
| `Success.jsx` — no false conversion for manual-only | `src/pages/Success.test.jsx` | 5 |
| `Success.jsx` — existing analytics (unchanged) | `src/pages/Success.analytics.test.jsx` | 2 |
| `Top5Leaderboard` — manual-only vs paid vs mixed status block | `src/components/Top5Leaderboard.manualProAccess.test.jsx` | 9 |
| `Top5Leaderboard`/`ScoreLegend`/wind-shelter — existing (unchanged) | 3 files | 44 |
| `Pricing.jsx` — existing (untouched file, unchanged) | 4 files | 45 |
| `App.jsx` — existing entitlement-adjacent suites (unchanged) | 3 files | 38 |
| **Total run together** | 22 files | **239 passed** |

Real-Chromium (`tests/e2e/manual-pro-access-ticket-433.spec.js`, 4/4 pass): manual-only EN desktop (truthful copy, no Manage button), manual-only IS desktop (Icelandic copy, no Stjórna button), a real paid user (existing block unchanged), and an IS phone 375px touch smoke (no clipping, no Stjórna button) — all via route-stubbed `/api/me`/`/api/campsites`/`/api/forecast`, no live DB/auth/checkout/weather, no admin form (none exists in this scope).

Also reran `tests/e2e/map-best-sites-selection-ticket-467.spec.js` (6/6 pass) as a Top5Leaderboard-adjacent regression check.

`npx eslint` on every changed/added `.js`/`.jsx` file — clean. `.mjs` files confirmed skipped by ESLint entirely (not a gap introduced by this ticket). `npm run build` — succeeds (pre-existing chunk-size warning, unrelated).

## Boundaries respected

No new public endpoint/admin UI/`ADMIN_EMAILS` entry. No `MeProvider`/polling/timers. No scoring/ranking/recommendation/forecast/cache/provider/weatherVoice changes. No entitlement/checkout/storage/analytics-schema change beyond the two named D4 guard sites and the whitelisted entitlements shape. No new dependency. No live DB/schema/grant/deploy. No Git writes.

## Effort (retrospective estimate only — not a timesheet/payroll entry)

Roughly 5–6 agent-hours: the read-first audit across getMe/me/campsites/useMe/useCheckoutFlow/Success/Top5Leaderboard/Pricing/PricingInfo/admin.js and the existing SQL convention; designing and building the CLI (entrypoint + lib + 42 tests, including iterating on the exact strict-ISO/ambiguity/schema-error semantics); the getMe.js two-branch `proUntil` design and its own test suite; the paid-guard changes across three files; the Top5Leaderboard truthful-copy branch plus its own fallback-safety fix (caught by an existing regression test); the new captured-query admin test; and the real-Chromium recipient-UI spec (including fixing one of its own test bugs — a hardcoded English-only "scored" wait-text that needed a language parameter).


## Ripley correction addendum

N1/N2 corrected directly: impossible-calendar-date validation with leap/offset regression tests; PricingInfoRoute paid ?? pro guard with real-route tests. Ripley independently10files131testsPASS, JS lint/build/offline helpPASS. Original counts/browser evidence remain attributed to CC. Regrant retains original granted_at. IMPORTANT: the login weakness requires no inbox control, only typing the target address; the contrary wording above is superseded. No live schema/grant/deploy. See result-review.md for full final PASS scope/production limits.
