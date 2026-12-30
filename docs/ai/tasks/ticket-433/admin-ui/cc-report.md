# Ticket #433 — Verified admin user management (Step A + Step B)

Executed against `admin-ui/approved-prompt-v1.md` (S1–S11), which is a new,
separate follow-on round layered on top of the already-completed local CLI
work (`docs/ai/tasks/ticket-433/cc-report.md`). The CLI (`scripts/proGrant.mjs`
/ `scripts/proGrantLib.mjs`) is **unchanged** by this round.

> **Post-handoff correction (2026-12-30, same day):** the owner's own local
> testing (Vite on `:5173` proxying `/api/*` to `vercel dev` on `:3000` via
> `vite.config.js`'s `changeOrigin: true`) found that `isAllowedAdminOrigin`
> rejected every real admin-verify request — the proxy rewrites the `Host`
> header the backend sees but leaves the browser's genuine `Origin` header
> untouched, so Host (`localhost:3000`) and Origin (`localhost:5173`) never
> matched. Fixed in `api/_lib/adminAuth.js` with a narrow carve-out: outside
> production, when BOTH the request's own host and the Origin header are
> genuinely `localhost`/`127.0.0.1` (any port), the mismatch is accepted —
> a real cross-origin attacker's Origin is never "localhost", so this does
> not weaken the check against the CSRF it exists to stop, and it is
> inert in production. 4 new regression tests added
> (`api/_lib/adminAuth.test.js`); full suite rerun green.
>
> Separately, a real operational gotcha also surfaced during this same
> local testing session, worth recording for next time a new secret is
> added this way: the owner had added `ADMIN_ACCESS_PASSWORD` in the Vercel
> dashboard scoped **only to Production**. `vercel dev` runs in the
> Development environment, so it never saw the value at all (it does not
> fall back to reading a same-named local `.env.local` entry once a
> project is linked and the var also exists in the cloud) — every local
> attempt failed closed with the generic "Incorrect password." message
> (by design: `admin_unavailable` and `verification_failed` are
> intentionally indistinguishable in the UI, per S7's anti-enumeration
> requirement, which made this genuinely hard to tell apart from a real
> wrong-password case from the browser alone). Resolved by the owner
> adding Development (and Preview) scope to the existing variable in the
> Vercel dashboard. No code change — purely a deployment-config step, now
> folded into the runbook below as its own explicit line.
>
> A third, UX-only post-handoff change, requested directly by the owner
> after live testing against the real ~114-user table: the original
> exact-UUID/exact-email-only search (S8's binding spec) felt broken for a
> page of this size, since typing a partial email returned nothing. Changed
> to the owner's own preferred approach: fetch one bounded page
> (`USERS_LIST_LIMIT` raised from 50 to 200 to comfortably cover current
> scale — still a bounded page, not an unbounded dump) and filter it
> **live, client-side**, as the admin types (substring match on email or
> id, case-insensitive), with no per-keystroke network round trip.
> `src/hooks/useAdminUsers.js`'s `search(term)` became a parameterless
> `load()`; the server's own exact-match `search` POST param still exists
> and is still covered by its own tests (`api/admin.usersStepB.test.js`)
> for programmatic/future use — the UI just no longer sends it.
>
> A fourth, immediately-following owner request: don't show the whole
> fetched table by default either — only reveal rows once the admin starts
> typing a filter, with an explicit "Show all N users" / "Hide list"
> toggle for when they genuinely want to browse everything. Implemented as
> a `showAll` boolean in `UsersSection`; typing a filter term always shows
> filtered results regardless of `showAll`. New/updated tests in
> `AdminDashboard.test.jsx` cover: hidden-by-default, the show-all/hide
> toggle, live-filter behavior with no extra network calls, and the
> distinct "no users at all" vs. "no users match this filter" messages.
> `tests/e2e/admin-verification-ticket-433.spec.js` updated to type the
> stubbed user's email into the filter before asserting it's visible,
> since it is no longer shown unprompted; both e2e cases rerun green.
>
> Everything below describes the round as originally delivered, with
> these four post-handoff items folded in.

Two-gate scope, executed in order:

- **Step A** — a second, separate privileged "admin reauthentication" check
  (possession of a server-only secret) layered on top of the existing
  ordinary email-session login, applied through ONE shared guard to every
  existing admin-only surface.
- **Step B** — a bounded "Users" tab inside the existing blog
  `AdminDashboard`, started only once Step A's own tests were green.

No live DB/SQL/secret/config change, no production auth probe, no Git
writes, no new dependency. `ordinary customer email login` (`api/login-email.js`)
is untouched — see "Residual risk" at the end; it is not fixed by this round.

---

## Step A — privileged admin reauthentication

### What exists now vs. before

**Before:** `requireAdmin()` (in `api/admin.js`) and a duplicated inline check
in `api/blog-upload.js`'s `onBeforeGenerateToken` both did the same thing:
load the session via `getMeFromRequest`, check `email ∈ ADMIN_EMAILS`. Since
`api/login-email.js` creates a session for **any typed email with zero
verification**, this meant knowing (or guessing) an admin's email was
sufficient to pass every admin check.

**Now:** one new shared module, `api/_lib/adminAuth.js`, exports
`verifyAdminRequest(req)` — a pure, `res`-agnostic decision function. Both
`requireAdmin` (which writes to `res`) and `blog-upload.js`'s
`onBeforeGenerateToken` (which must `throw` instead, to preserve its
existing `message === "Forbidden" ? 403 : 400` mapping) now call this one
function. There is no second, independently-diverging check anywhere.

Admin access now requires **both**:

1. A valid ordinary session whose email is in `ADMIN_EMAILS` (unchanged
   mechanism — still not proof of mailbox ownership).
2. A separate, short-lived **admin proof** — issued only after the current
   session's owner also supplies the server-only `ADMIN_ACCESS_PASSWORD`
   secret via a new password-challenge endpoint.

### New files

| File | Purpose |
| --- | --- |
| `api/_lib/adminAuth.js` | The one shared guard: `verifyAdminRequest`, `verifyAdminPassword`, origin/CSRF check, cookie helpers, throttle, revocation. |
| `api/admin-verify.js` | New endpoint: `POST {action:"verify", password}` issues a proof; `POST {action:"lock"}` revokes it (admin-only "log out of admin"). |
| `docs/auth/sql/admin_auth.sql` | **NOT APPLIED** schema artifact — `admin_proof`, `admin_auth_throttle`. |
| `api/_lib/adminAuth.test.js`, `api/admin-verify.test.js`, `api/admin.authGuard.test.js` | New dedicated Step A test suites (see below). |

### How the proof is bound and re-checked (S2)

`admin_proof` stores `sha256(random 32-byte token)` **and**
`sha256(the exact cc_session raw token it was issued for)` (same hashing
scheme `user_session.token_hash` already uses), plus `user_id`,
`credential_version`, `expires_at` (1 hour), `revoked_at`.

Every subsequent admin request re-validates via **one SQL join**:

```sql
select ap.user_id, ap.credential_version, u.email
from admin_proof ap
join user_session s on s.token_hash = ap.session_token_hash
join app_user u on u.id = ap.user_id
where ap.token_hash = $1
  and ap.session_token_hash = $2
  and ap.revoked_at is null and ap.expires_at > now()
  and s.token_hash = $2
  and s.revoked_at is null and s.expires_at > now()
limit 1
```

The returned email is re-checked against `ADMIN_EMAILS` **in JS, every
request** — never cached on the proof row — and `credential_version` is
compared against `ADMIN_ACCESS_VERSION` (default `"1"`). `user_session.id`
is never referenced. Proven by test: a new/different session, a replayed
proof on a different session, a revoked session, a revoked proof, and a
removed-from-allowlist email are all denied (`api/_lib/adminAuth.test.js`).

### Cookie (S3)

The admin-proof cookie (`cc_admin_proof`) is **host-only** (no `Domain`
attribute — deliberately unlike `cc_session`, which is domain-scoped),
`HttpOnly`, `SameSite=Strict`, `Secure` outside localhost, `Max-Age=3600`.
Exact `Set-Cookie` string asserted by test. Regular `/api/logout` now also
revokes every admin proof bound to that session and clears this cookie in
the **same** combined `Set-Cookie` header call as the session-cookie clear
(a second `res.setHeader("Set-Cookie", ...)` call would have overwritten
the first, not appended — this was refactored via new pure
`sessionCookieClearVariants()` / `adminProofClearCookieString()`
string-builders in `setCookie.js` / `adminAuth.js`, with `clearSessionCookie`
/ `clearAdminProofCookie` now thin wrappers over them). The "Lock admin"
button added to the dashboard calls the same revoke path for the proof
alone (session stays logged in).

### Throttle (S4)

`admin_auth_throttle (email primary key, window_start, attempt_count)`.
One atomic `insert ... on conflict (email) do update ... returning
attempt_count` reserves and reads back the post-increment count **before**
the secret is ever compared; over 8/15min → `429`, secret never touched. A
**non-allowlisted email gets the identical generic failure with zero
throttle writes and zero secret comparisons** — confirmed by test
(`sqlState.calls` stays empty). Accepted trade-off, as specified: anyone who
*knows* the admin email can lock the real admin out of the **web** admin
for up to 15 minutes (DoS, not compromise) — the CLI is unaffected.

One residual nuance worth recording plainly: because only an allowlisted
email ever reaches the throttle path at all, a `429` response itself can
only ever be produced for an admin email — so repeatedly guessing an
unknown email's password and *never* seeing `429` is a (minor, low-value)
side channel for "is this email an admin," distinct from the (also
accepted) DoS trade-off above. This follows directly from S4's own explicit
"no throttle write for non-admin" requirement — there's no way to throttle
a non-admin account without writing a row for it — so eliminating it would
mean deviating from the written instruction rather than a free fix.

### Secret & rotation (S5)

`crypto.timingSafeEqual` on `sha256(provided)` vs `sha256(configured)`
(both fixed 32-byte digests, so no length-based timing signal and no
length-mismatch exception risk). Configured secret must be ≥16 chars or the
check fails closed with `admin_unavailable` (sanitized server log only,
never the value). `ADMIN_ACCESS_VERSION` (default `"1"`) is stored
per-proof; a mismatch invalidates it — **runbook: change the password AND
bump the version together**, or every outstanding proof keeps working
until it naturally expires (≤1h). Nothing derived from the secret is ever
stored in the DB.

### Origin / CSRF (S6)

New `isAllowedAdminOrigin(req)` — built from scratch, matching
`checkout.js`'s own `x-forwarded-proto`/`x-forwarded-host` convention and
`ALLOWED_ORIGINS` list, but doing an **exact parsed-`.origin` equality
check**, never substring/suffix matching. Required for: the verify POST,
the lock action, every `/api/admin` POST action, and blog-upload's
token-generation step specifically (confirmed the real
`@vercel/blob/client` SDK sends `content-type: application/json` for this
exact event, so the check fires correctly for genuine uploads too — the
Blob completion callback is untouched, since it never reaches
`onBeforeGenerateToken` at all). Missing/`null` Origin, a sibling
subdomain, a suffix-lookalike domain, and a wrong scheme are all rejected
— before any DB write. GET stays fully side-effect-free (no origin check
applied there at all).

### Uniform responses (S7)

Any unverified session gets the exact same `403
{error:"admin_verification_required"}` from `requireAdmin`. The verify
endpoint answers a non-allowlisted email's attempt and an allowlisted
email's wrong secret with the **identical** `403
{error:"verification_failed"}` — so the ordinary (unverified) email-login
flow can never be used to discover which emails are admins. Missing
secret/schema produces one fixed `admin_unavailable` instead. Every
auth-related response is `private, no-store`.

### S1's acceptance test (table-driven)

`api/admin.authGuard.test.js` runs every one of the 9 existing
`requireAdmin` call sites (`summary`, `listBlogPosts`,
`getPublishedBlogPostBySlug?preview=draft`, `generateDraft`,
`createBlogPost`, `createBlogMedia`, `updateBlogPost`, `publishBlogPost`,
`deleteBlogPost`) plus blog-upload's token generation
(`api/blog-upload.test.js`), each asserting: unverified → `403`, zero DB
writes; verified → passes the gate (not `403`). Also proves the **public**
`getPublishedBlogPosts` / un-previewed `getPublishedBlogPostBySlug` GETs
never call `verifyAdminRequest` at all, and the existing (untouched) cron
test suites (`api/cron/*.test.js`) still pass unchanged — the cron
`CRON_SECRET` path and the Blob completion callback are both completely
separate from this guard.

### S10 — existing tests updated through one shared fixture

`api/_lib/test/adminAuthTestHelpers.js` is the one shared fixture
(`verifiedAdminResult()`, `UNVERIFIED_ADMIN_RESULT`) used — alongside each
file's own, now-identically-shaped `vi.mock("./_lib/adminAuth.js", ...)` —
by: `admin.blog-create.test.js`, `admin.blog-media.test.js`,
`blog-upload.test.js`, `blog-upload.env-guard.test.js`, `logout.test.js`
(mocks the admin-proof revoke/cookie calls to a fixed sentinel so it stays
focused on logout's own behavior), and `AdminDashboard.test.jsx` (new
password-challenge tests — this file never mocked `getMeFromRequest` to
begin with, since it's a frontend component test working via mocked
`fetch`; the real change needed there was new UI-state coverage, not a
fixture swap). Every file also got the required **negative control**: a
typed admin email with only an ordinary (unverified) session is denied.

`admin.pass.test.js`, `admin.forecast-normalize.test.js`,
`admin.proSummary.test.js` needed **no changes** — verified by rerunning
them unchanged — because none of them exercise the HTTP handler's auth
gate at all (they call exported pure functions / `getProSummary(sql)`
directly).

### If S1–S7 hadn't been achievable with just Node `crypto` + Postgres

They were. No new provider, dependency, or general auth redesign was
needed.

---

## Step B — bounded Users tab (started only after Step A's tests were green)

### What's new

One "Users" section inside the **existing** `AdminDashboard`, reusing the
same verified guard on every read/write (routed through the existing
`/api/admin` POST dispatcher — never a separate endpoint, never falling
through to the default `summary` GET branch):

- `POST {action:"listUsers", search?, offset?}` → a bounded (≤50),
  `created_at desc, id`-ordered page. `search` is either an exact UUID or
  an exact `lower(trim(email))` — never a partial/fuzzy match. Response is
  `private, no-store` and returns only `id, email, createdAt,
  pro/paid/manual/accessSource, manualGrant{expiresAt, revokedAt}` —
  never sessions, IPs, or an unbounded dump.
- `POST {action:"grantUserPro", userId, expiresAt, reason}` — `userId`
  must be an exact UUID (an email in that field is **rejected**, not
  resolved); `expiresAt`/`reason` are validated by **literally importing**
  `validateExpiry`/`validateReason` from `scripts/proGrantLib.mjs`
  (unchanged); the write goes through the CLI's own `applyGrant` (same
  upsert-on-grant semantics); `granted_by` is always the **verified
  session's own email** (`me.user.email`) — a `granted_by` field in the
  request body is accepted but ignored (proven by test).
- `POST {action:"revokeUserPro", userId}` — same UUID-only rule, routed
  through the CLI's own `applyRevoke` (idempotent — a no-match revoke still
  returns `ok:true`).

The CLI (`scripts/proGrant.mjs` / `proGrantLib.mjs`) is untouched; a
dedicated test (`api/_lib/adminAuth.test.js` doesn't need this, but
Round 3's own `proGrantLib.test.mjs` already proves import-side-effect-
freedom — reused, not re-verified here) confirms the import itself opens
no connection.

### One shared "effective access" definition (S8)

`api/_lib/accessStatus.js` is a **new, separate, session-independent**
reimplementation of `getMe.js`'s own paid/manual eligibility rules
(`deriveEffectiveAccess`), needed because the bulk user list derives status
for many users from one page of rows, not a single session.
**`getMe.js` itself was not touched or refactored.** Instead,
`api/_lib/accessStatus.parity.test.js` is the mandatory parity test: the
same 16-case fixture matrix (valid/canceled/past_due/expired subscription,
active/refunded/expired pass, active/expired/revoked manual grant, and
mixed combinations) is run through **both** the real `getMeFromRequest`
(via mocked sequential SQL rows) and `deriveEffectiveAccess`, asserting
identical `{paid, manual, pro, accessSource}` every time.
`getMe.test.js` and `getMe.manualGrant.test.js` pass completely unchanged
(reran, confirmed).

### Reuse, not a second validator

`api/admin.js` imports `CliError, validateExpiry, validateReason,
resolveUser, applyGrant, applyRevoke, isSchemaNotAppliedError` directly
from `../scripts/proGrantLib.mjs`. `resolveUser` is used only to confirm
the target id exists (404 if not) — never to resolve an email, since the
UUID-shape check happens first and rejects anything else outright.

### UI

`src/hooks/useAdminUsers.js` (search/grant/revoke, mirrors
`useAdminBlogPosts.js`'s conventions) + a new `UsersSection` /`GrantForm`
component block inside `AdminDashboard.jsx`. Local datetime picker →
`toISOString()` → server is still the sole authoritative validator
regardless of what the client sends (proven by test: a bad client-side
value would be caught client-side first, but the server independently
rejects an offset-less/past expiry too). No Paddle/checkout/subscription
objects are created anywhere in this flow. This internal admin page has
never used the bilingual `i18n` system for its own copy (confirmed by
grep — only two button labels read `lang` at all); the new copy follows
that existing, English-only, internal-tool convention rather than
inventing new translation keys for a page the rest of the app doesn't
treat as bilingual.

---

## Tests

273 tests across 20 files are new or updated for this round (all green):

- `api/_lib/adminAuth.test.js` — 39 (origin/CSRF, password verify, request
  verify + mutation-proof, cookies, revocation).
- `api/admin-verify.test.js` — 9 (endpoint wiring).
- `api/admin.authGuard.test.js` — 21 (S1 table-driven + origin wiring).
- `api/admin.usersStepB.test.js` — 17 (list/grant/revoke).
- `api/_lib/accessStatus.parity.test.js` — 16 (S8 parity matrix).
- `api/admin.blog-create.test.js`, `admin.blog-media.test.js`,
  `blog-upload.test.js`, `blog-upload.env-guard.test.js`, `logout.test.js`,
  `AdminDashboard.test.jsx`/`upload.test.jsx` — updated + new negative
  controls, all passing.
- `admin.pass.test.js`, `admin.forecast-normalize.test.js`,
  `admin.proSummary.test.js`, `getMe.test.js`, `getMe.manualGrant.test.js`,
  `api/me.test.js`, `api/campsites.test.js`, `proGrantLib.test.mjs` —
  reran unchanged, all passing (regression parity).

Full regression, run after all code changes: `npx vitest run api/` →
**5629/5633 passed** (the 4 failures are pre-existing, network-dependent
`winterRoute*NetworkRoute.test.js` timeouts, in files this round never
touched — confirmed unrelated by name and by the fact they hit a real
geometry API); `npx vitest run src/` → **3871/3871 passed**. `npm run
lint` → clean. `npm run build` → succeeds.

One real-Chromium e2e spec, `tests/e2e/admin-verification-ticket-433.spec.js`
(2/2 passing): password challenge blocks the dashboard → wrong password
shows a generic error → correct password reveals the real dashboard →
Users list shows the stubbed user → grant → row flips to "Revoke" → revoke
→ row flips back → "Lock admin" returns to the challenge; plus one
375×812 phone-viewport smoke covering the same challenge→dashboard
transition. (One test-authoring bug caught and fixed along the way: the
spec's own broad `**/api/admin**` route glob was also matching
`/api/admin-verify` — Playwright tries the most-recently-registered
matching route first — so the verify endpoint's own handler was never
reached; fixed by using a precise regex, `/\/api\/admin(\?.*)?$/`, for the
dispatcher route instead of a trailing-`**` glob. This was a bug in the new
test, not in the product.)

---

## Rollout runbook (not performed by this agent)

1. Apply `docs/auth/sql/admin_auth.sql` (`admin_proof`, `admin_auth_throttle`).
   `docs/payments/sql/user_pro_grant.sql` is reported by the owner as
   already applied — its header comment was updated to say so (prose only,
   no DDL change).
2. Set `ADMIN_ACCESS_PASSWORD` (≥16 chars, a strong secret the owner
   generates) and optionally `ADMIN_ACCESS_VERSION` in deployment config.
   **Scope it to every environment you intend to use it in** — Vercel env
   vars are per-environment; `vercel dev` runs as Development, so a
   Production-only variable is invisible there even with an identical
   local `.env.local` entry. Add Development (and Preview, if used) scope
   too if local testing via `vercel dev` is wanted.
3. Deploy this code.
4. First verify the PUBLIC blog list and a published post load while signed out
   (deployment must bundle the imported scripts/proGrantLib.mjs). Then
   sign in normally with an `ADMIN_EMAILS` account, then pass the new
   password challenge at `/admin`.
5. Verify blog create/edit/upload/publish all still work under the new
   guard.
6. Only then grant any real users via the new Users tab (or the CLI, still
   available as a fallback).

**Between step 3 and step 2 being set** (or if `ADMIN_ACCESS_PASSWORD` is
ever removed/shortened below 16 chars), the web admin is **intentionally**
fully locked — by design, fails closed. The CLI, the cron job, public blog
reads, and all paid-user access continue completely normally throughout;
none of them depend on this secret.

## Residual risk (unchanged, not fixed by this round)

`api/login-email.js` still creates a session for **any typed email with
zero verification**. This round adds a *second, independent* factor for
admin access specifically (the separate secret) — it does not change
ordinary customer login in any way, and does not claim to fix the
underlying recipient-impersonation weakness for ordinary accounts. Anyone
who already knows (or can see leaked in a report, etc.) the configured
admin email can still create an ordinary session as that email — they just
can no longer *also* pass the password challenge without the separate
secret.

## Effort (retrospective agent estimate, not a timesheet)

Roughly 7–8 agent-hours across the read-only audit, Step A implementation
and tests, Step B implementation and tests, full regression, and this
report.
