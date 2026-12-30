# #433 — temporary admin-granted Pro access for SVEF

## Ripley prompt v1 — pending Jonesy review

PROMPT_REVIEW only; Jonesy appends APPROVED/REVISE. No implementation until an approved prompt is referenced by CURRENT at READY_FOR_CC.

### Owner outcome / MVP

Owner prioritizes [#433](https://github.com/robertmarvin72/icelandic-weather/issues/433) to admit SVEF award reviewers temporarily. Interpret "admin access" as owner/admin granting reviewers ordinary full Pro functionality, NEVER granting reviewers administrative privileges or adding them to ADMIN_EMAILS. Owner has not supplied real recipients or a deadline; do not invent them or grant access to anybody in this lot. Prepare a working minimal grant/revoke flow using existing admin authentication, with explicit per-grant expiry and reason (e.g. SVEF review).

Existing #470 closed by owner with recorded scanner omission/reader limits; do not revive. #471 not started; #505 monitoring parked.

### Read-only audit before writing (required for access/payment boundaries)

Read AGENTS.md, CLAUDE.md and docs/ai/README.md/CURRENT.md. Trace actual current access sources, consumers, auth and UI:

- api/_lib/getMe.js: validated cc_session/user_session; subscription status/time rules; separate active user_pass query; entitlements.pro OR of valid subscription/pass. Do NOT assume subscription-only from old issue text. api/me.js, api/campsites.js and every actual server consumer of getMe/entitlements/tier; no browser-only grant.
- api/_lib/admin.js ADMIN_EMAILS and actual auth guards/actions in api/admin.js; existing AdminDashboard.jsx route/auth and user list/summary. Pick a small admin section inside this existing entrypoint, no full dashboard redesign/new permission system.
- Actual schema/SQL conventions for app_user, user_pass, subscriptions and existing migrations/schema docs. Read api/_lib/paddle pass/subscription/webhook code and revenue/MRR queries read-only. Paid passes must remain paid passes; do not insert manual grants into a paid ledger/transaction table or fake Paddle records.
- src/hooks/useMe.js normalization currently keeps only pro/proUntil (new source metadata otherwise disappears), useEntitlements/actual tier derivation and consumers of subscription/status/proUntil/manage/upgrade/payments UI, analytics user-tier properties. Search actual uses, not just one component. Retain checkout_source/upgrade_source/ui_source semantics.

Record a concise existing→proposed data-flow table. Stop for owner if the minimum implementation needs unrelated pricing/payment architecture or login redesign; do not build a generic entitlement platform.

### Minimum implementation

1. Add the smallest server-owned manual-grant record separate from paid subscription/pass data: user_id, grant time, expires_at (timezone-aware), reason and revocation state/time; provenance admin/manual explicit. One current record per user with update/revoke is sufficient for MVP, no enterprise audit/event system. Record granting admin identity if available through existing session. Parameterized SQL/foreign key and existing schema patterns. Provide an explicit migration/setup artifact, never run production DDL/DML or read secrets/live accounts. Missing-table rollout must be documented, not silently grant Pro or disable paid access; avoid a new implicit schema-on-request system.
2. Admin can find an EXISTING registered user by exact normalized email or ID, see current manual grant, grant/update future expiry/reason, revoke. Use a small form in existing admin UI with existing server admin guard and explicit write action; no bulk upload, invitations, account creation, email sending, promo code or trial self-service. Recipient must sign in/register normally first. Validate required nonempty reason, unambiguous valid future timestamp, missing/unknown user, and absent/non-admin session. Server performs authorization for EVERY lookup/write and rejects privilege spoofing in body/query/localStorage. Follow existing method/CSRF/origin protections; do not create a GET that changes access.
3. Extend shared server entitlement derivation minimally: pro = existing valid paid subscription OR existing valid paid pass OR unrevoked manual grant with expires_at strictly > now. Expiry/revocation checked on each server access resolution; no cleanup job or perpetual tier mutation. Preserve paid-status rules exactly. Revoking/expiring manual must never remove valid paid access. proUntil and source metadata accurately reflect active sources, not an expired paid end hiding a live grant. Preserve existing unrelated contract quirks unless essential to this flow; report instead of widening.
4. Return minimal non-sensitive source metadata sufficient to distinguish paid subscription/pass from admin/manual (including simultaneous sources without misclassifying paid users); do not expose grant reason/admin identity to public clients. Carry needed metadata through useMe normalization and existing feature gates. Manual users get the same Pro feature/list access, no special feature flag. Do not make their user.tier persistently pro as an authority independent of expiry.
5. Account/Top5 access UI must say temporary Pro access/end date truthfully; no fictional subscription, paid plan, renewal date or billing-portal action when none exists. Paid and mixed users retain legitimate subscription controls. Trace actual displayed surfaces and change only those misleading manual access; use IS/EN keys, current layout/components. Show/update access on normal /me refresh/reload without requiring logout; document existing frontend refresh/cache latency honestly. Server cannot continue granting expired/revoked access; no new global polling system unless necessary and separately justified.
6. Grant/revoke must not invoke Paddle, create user_subscription/user_pass/paddle_transaction rows, revenue/MRR/affiliate conversion, purchase/subscription_started/checkout_completed events or paid conversion counters. If generic Pro is tracked in analytics, retain feature entitlement but add/propagate lightweight explicit access-source distinction at actual existing relevant telemetry boundary, no PII/grant reason and no GA4-console change. Do not globally rewrite attribution or #505. Demonstrate that a manual grant is not labelled a paid subscriber in existing admin metrics/reporting; preserve real paid figures.

### Essential checks

Use mocked SQL/session/Paddle boundaries or existing isolated test DB only if already safely configured; never connect to live DB or run grants for owner/reviewers. No real checkout/email/analytics/weather calls. Cases:

- Nonadmin/anonymous lookup/grant/revoke rejected with zero writes; spoofed target role/source/tier cannot bypass authorization.
- Existing user receives valid future manual grant → server /me pro true with manual provenance → /campsites full and existing Pro UI feature gate behaves normally.
- Expiry exactly now/past, revoked grant and invalid/missing expiry do not grant; genuine future grant does. Revoke+reload returns Free if no paid source. Paid subscription and paid pass keep working regardless of manual expiry/revoke; active mixed case source/end semantics tested.
- Missing user/invalid email-ID/timestamp/reason error is usable; no accidental creation or paid-ledger mutation.
- Small real-browser admin form check with deterministic local stubs (grant confirmation/end displayed, revoke), and recipient manual-vs-paid access UI on IS/EN, one phone layout smoke. Exact callback/write once, no fabricated paid status. Add focused failing-before tests for new branches; current paid access/checkout/webhook regression tests remain unchanged where possible. Run relevant auth/entitlement/admin/UI suites, lint touched files, build. No full weather-geometry suite or live end-to-end purchase.

### Delivery / limits / workflow

Deliver working minimal code, schema artifact and concise owner steps: deploy/migrate in necessary order, users register normally, admin finds user and sets explicit expiry/reason, revoke, recipient refreshes and verifies. No actual migration/deployment/grant is authorized now; owner must explicitly authorize real DB changes with concrete artifact ready to review. Do not request real emails/keys/deadline before they are needed for production operations.

Write docs/ai/tasks/ticket-433/cc-report.md with audit/data-flow, schema/setup, changed surfaces, tests and paid-path/source safeguards, exact limitations and owner production checklist. Actual duration if known or labelled retrospective agent-effort estimate; human/payroll hours unknown. No new dependencies/subagents, role framework, scanner work or unrelated feature polish. No Git stage/commit/push/deploy/stash/reset/checkout/restore, live DB/account mutations, GitHub/Drive writes, external messaging or secret/.env output. Read-only Git/scratch permitted. Stop when authorized MVP works and relevant checks pass.

CC READY_FOR_CC→CC_IN_PROGRESS→cc-report.md→CC_COMPLETE; Jonesy result-review.md then Ripley final. Owner controls Git/push/migration/production grants/closure. No automatic issue closure.

## Jonesy review v1

**Verdict: APPROVED** with binding clarifications C1–C9 below. All are MVP-only: each is a demonstrated boundary in the current source, not polish. Nothing here widens scope. Verified read-only against source (no .env, no live calls).

### Verified against source

- `api/_lib/getMe.js`: session → `user_subscription` → `user_pass` (3 sequential queries). `pro = subProActive || passProActive`. `proUntil` is the later of sub end / pass end and includes an inactive sub's stale end (existing quirk). Ripley's reading is correct.
- `api/me.js` returns only `{ok,user,subscription,entitlements}` with NO cache headers. `api/campsites.js` derives tier from `getMe` (`entitlements.pro`) and already sends `private, no-store` + `Vary: Cookie`. It inherits the effective `pro` automatically.
- `requireAdmin` (`api/admin.js` ~L88) = `getMeFromRequest` + `isAdminEmail(session email)`. It is called per handler. GET with no/unknown `action` FALLS THROUGH to `handleSummary`; POST dispatches by `body.action`, unknown → 400. There is NO Origin/CSRF code anywhere in `api/admin.js`. The only existing protection is `SameSite=Lax` on `cc_session` + POST-only.
- `getProSummary` (admin.js ~L380–430) reads only `user_subscription` + `user_pass`; `getRevenueSummary` reads only `paddle_transaction`. A new grant table is therefore invisible to existing metrics by construction.
- `useMe.js` normalizes to `{pro, proUntil}` only (confirmed). `AdminDashboard.jsx` loads `GET /api/admin` summary and has no client-side route guard (server 403 only).
- Conventions: only `docs/payments/sql/user_pass.sql` exists (uuid PK `gen_random_uuid()`, `timestamptz`, FK `app_user(id)`, "applied manually" header). There is NO `app_user` DDL in the repo.
- **Real client-side blockers for a manual-only user (not in Ripley's text as concrete lines):** `src/hooks/useCheckoutFlow.js` L16 (`me.entitlements.pro` → "You already have Pro" toast, purchase blocked) and L39 (`currentTier`); `src/pages/Success.jsx` L55 (`json.entitlements.pro` → status "active" → fires `checkout_completed` + "payment received" copy).

### Binding clarifications

**C1 — Stale artifact in the task dir (must resolve before CC).** `docs/ai/tasks/ticket-433/approved-prompt-v1.md` (dated 2026-10-05, 15.9 KB) is an EARLIER, different design: operator CLI script, "no public grant endpoint / no admin dashboard", a shared `MeProvider`, 60 s revocation polling, serverTime/timer machinery, 366-day DB cap, `security-followup.md`. No `scripts/proGrant*` or `user_pro_grant.sql` exists in the repo (name search), so it was never implemented. The new prompt contradicts it (admin UI + server actions, no polling). Ripley must (a) issue the new contract as `approved-prompt-v2.md` (do NOT overwrite or reuse v1's name), and (b) state in it that v1 is SUPERSEDED and is not an execution contract: CC must not import its provider/polling/timer/script/cap scope. Owner confirmation of "admin UI instead of operator script" is implied by the owner outcome ("existing admin authentication") and is fine.

**C2 — Admin actions: concrete rules.** All new actions are POST under the existing `body.action` dispatcher, INCLUDING user lookup (a GET with an unknown action silently returns the summary, so no new GET). Each handler calls `requireAdmin` FIRST, before touching body fields or the DB. The granting-admin identity is `me.user.email` from `requireAdmin`, never from body/query. "Existing CSRF/origin protections" = POST-only + `SameSite=Lax`; there is no Origin check to follow. CC must NOT invent a CSRF framework; the report states the actual protection. Test: anonymous and non-admin session → 403 with zero grant writes for lookup, grant, update, revoke; a body carrying `isAdmin/role/email` cannot bypass.

**C3 — Email lookup must tolerate case variants.** `login-email.js` inserts the raw typed email (no lowercasing) and `app_user` DDL is not in the repo, so case-variant rows may exist. Lookup = `lower(trim(email)) = lower(trim($1))` or exact UUID. If more than one row matches, return a usable error listing id/created_at only and grant strictly by id. Never create a user; unknown user → clear 404-style error. Do not assume a case-insensitive unique index.

**C4 — getMe change: isolated, sequential, fail-closed for manual only.** Add the grant query as a 4th sequential query after sub/pass (no `Promise.all` refactor; keep the existing `getMe.test.js` queue order passing UNCHANGED — run it before editing). Wrap ONLY that query in its own try/catch: on error (including a missing table) → manual=false, paid result and the session/user/admin identity unchanged, sanitized log. Reason: `requireAdmin` uses `getMe`; an unguarded throw would lock the admin out (and break every paid user) before the migration is applied. With no active grant, `pro`/`proUntil` must equal today's output byte-for-byte (characterization test, including the stale-sub quirk). Predicate evaluated in SQL against DB `now()`: `revoked_at is null and expires_at > now()` (strict). With an active grant, `proUntil` = latest end among ACTIVE sources only (not a stale expired paid end). One row per user (`unique(user_id)`, upsert on grant/update, re-grant clears `revoked_at`) is accepted for MVP; the report notes that update overwrites the previous reason/expiry (no audit history).

**C5 — Response metadata whitelist.** `entitlements` gains only: `paid` (sub||pass), `manual`, `manualUntil`, `accessSource` ∈ `free|paid|manual|paid_and_manual` (keep `pro`/`proUntil`). Never return grant id, reason, or granting admin to `/api/me` or `/api/campsites`; add a key-whitelist test on `/api/me` (authenticated and anonymous branches). Add `Cache-Control: private, no-store` + `Vary: Cookie` to every `/api/me` branch (it has none today; revocation must not be served from a cache). `useMe` normalization carries the new fields; for an old/partial response `paid` falls back to `pro` (so a stale cached bundle/older server never turns a paid user into "manual").

**C6 — Client purchase/conversion guards (MVP-blocking, verified).** Switch `useCheckoutFlow.js` L16/L39 to `paid ?? pro` so a manual-only user can still purchase and is not told "You already have Pro". `Success.jsx` must set status "active" and fire `checkout_completed` ONLY on `paid ?? pro`; a manual-only user on /success stays in the normal pending/poll path and emits zero `checkout_completed` and shows no "payment received". Everything else (feature gates, campsites list, scoring) keeps consuming effective `pro`. Pricing/PricingInfo/Top5 labels: CC traces actual uses (I only verified the checkout/Success guards) and changes only what would claim a subscription/plan/renewal/Manage for a manual-only user; paid and mixed users keep today's controls. IS+EN keys; show "temporary Pro access until <date>".

**C7 — Explicitly OUT of MVP (do not build).** No shared `MeProvider`, no polling, timers, focus/visibility revalidation, serverTime/clock-skew logic, no `useMe` rewrite beyond normalization (existing `refetchMe`/reload only), no GA4 user-property machinery, no operator CLI, no 366-day DB cap. The server enforces expiry/revocation on every request; a client UI left open can show stale Pro until the next `/me` fetch or reload — document that honestly in the report. Analytics: only guarantee zero `purchase/subscription_started/checkout_completed/affiliate` emission from grant/revoke/expiry/manual state (C6), plus, where an existing tier property is already derived from `pro`, derive/label it so manual is distinguishable if that is a one-line change; otherwise report the limit.

**C8 — Admin metrics.** No metric change required. Provide a test (captured SQL) that `getProSummary`/`getRevenueSummary` contain no grant-table reference, and state that a manual-only user counts as non-Pro in the existing "pro active/expired" summary (correct: it measures paid). Do not add admin counts/dashboards.

**C9 — Schema artifact and security note.**
- `docs/payments/sql/user_pro_grant.sql`: header "NOT APPLIED — owner applies manually"; `user_id uuid not null unique references app_user(id)`; `expires_at timestamptz not null`; `reason text not null` with a trimmed 1–500 length check; `granted_by text not null`; `granted_at timestamptz not null default now()`; `revoked_at timestamptz null`. No cascade. Create-if-not-exists is fine. The report must give the owner order: apply SQL → deploy → grant → verify; and the fallback if deploy goes first (C4 makes it safe: no Pro granted, nothing breaks).
- Expiry input: server parses strictly (ISO with explicit offset/Z), rejects invalid/NaN/past/≤now. The UI converts the picked local datetime to an unambiguous ISO instant.
- **Pre-existing security finding to report, not fix, not exploit-test:** `api/login-email.js` creates/returns a session for ANY typed email with no verification (no token/mail step; verified in source). Consequences for #433: (a) whoever knows an address in `ADMIN_EMAILS` can obtain an admin session, which now also means granting Pro to anyone; (b) a grant to a reviewer's address is usable by anyone who signs in with that address. Production exposure/upstream controls are not verified. cc-report must state this plainly under limits and owner checklist (owner triages separately; short expiries mitigate but do not fix). No auth redesign in this lot.

### Checks (clarification only)

Keep Ripley's list. Additionally: mutation-prove the two new SQL/entitlement predicates — flipping `>` to `>=` on expiry and dropping the revoked filter must each fail at least one test; mocked SQL proves query shape and branching, not database execution (say so). Run `getMe.test.js` before editing. One browser spec with route-stubbed `/api/*` is enough (admin grant/revoke form, manual-only Account/Top5 in IS and EN, one phone width). No Git/live DB/.env as already stated.

### Status

PROMPT_REVIEW → Ripley: issue `approved-prompt-v2.md` incorporating C1–C9 (v1 marked superseded), update CURRENT to READY_FOR_CC. No round-2 review needed unless Ripley changes scope beyond these clarifications.


## Ripley assessment of Jonesy v1 — owner scope decision required

Jonesy APPROVED C1–C9 read. Independently inspected api/login-email.js: arbitrary supplied email is inserted/resolved and a 30-day session immediately issued with no email-possession verification in this handler. api/_lib/admin.js authorizes by session email. External protections are not verified. Therefore new web grant/revoke handlers relying only on that identity would expose privileged mutation through an unverified principal. Merely noting this as an optional limit is insufficient to call that proposed admin authorization correct.

No approved-v2 execution contract issued. CURRENT BLOCKED pending a minimal owner scope choice: (recommended) server/operator-only local grant/revoke command with no new public mutation endpoint/admin UI, using existing privileged deployment access, or separately authorize verified admin authentication before a web form. Do not exploit-test or redesign auth automatically. Owner outcome remains temporary ordinary Pro for SVEF reviewers, not reviewer admin rights. Recipient email-possession weakness also remains explicit; operator-only granting avoids adding the new public privileged endpoint but does not fix recipient identity assurance. No production rollout/grant without explicit owner acceptance of that limitation and separate operational authorization.

An older approved-prompt-v1.md exists (2026-10-05); it is historical and NOT executable from the current pointer. Preserve it unchanged, do not revive its MeProvider/polling/timer/366-day cap scope. Any new approved contract must use v2 or later with explicit supersession and only newly agreed MVP scope. C2–C8/C9 technical clarifications can be reused where applicable after owner choice, not treated as authorization for broad work. No app edits/tests/live DB/auth probe/Git/external writes.


## Ripley revised prompt v2 — local operator command only, pending Jonesy review

**Owner decision:** explicitly approved narrowing #433 to a LOCAL privileged operator command to grant/revoke temporary ordinary Pro, and requests updated Jonesy review. This section replaces the initial web-admin design and supersedes conflicting earlier discussion. Historical approved-prompt-v1.md (2026-10-05) remains immutable and is NOT executable; after approval issue approved-prompt-v2.md with explicit supersession. Do not import the historical provider/polling/serverTime/timer/366-day-cap scope. This is prompt review round2 of the revised deliverable, not authorization to execute yet.

### MVP outcome / entrypoint

Owner runs a documented local Node command under their existing trusted database operator access. A registered SVEF reviewer receives temporary Pro until an explicit expiry; owner can inspect/revoke/regrant. Reviewers get NO administrator rights. No new public endpoint/admin dashboard change, no ADMIN_EMAILS addition, no authenticated-email guard as authority for writes. The privileged boundary is possession of the existing server DB credential/environment, never a user-supplied role or email. No credential pasted in flags/logs/files or exposed to browser. This does not fix existing unverified-email recipient login; report the residual identity risk plainly and do not exploit-test/auth-redesign. No live migration/grant/deployment authorized in this implementation lot.

### Read-first audit and preserve existing paid flow

AGENTS.md/CLAUDE.md/README/CURRENT plus getMe.js, me.js, campsites.js, useMe.js, actual entitlement hook/consumers, useCheckoutFlow.js, Success.jsx, Top5/Pricing/account access UI and current analytics tier derivations. Read paid passes/subscriptions and existing schema convention docs/payments/sql/user_pass.sql. getMe currently has 3 sequential queries (session/sub/pass); run existing getMe.test.js before editing. No new grant table query should invalidate existing session/admin/paid access on schema rollout failure.

### Local command / schema

- Small ESM script under scripts/ using existing postgres dependency and POSTGRES_URL convention, with grant/status/revoke subcommands. Keep argument parsing simple/strict; --help works offline. No network/package/backend framework. Separate testable local operations from CLI entrypoint only as necessary to avoid real DB use in tests, not a generic command platform.
- Status/read can accept exact user ID or normalized email. Case-insensitive trimmed email may match multiple existing raw-case rows; in that case return a usable ambiguity error with IDs/created_at only, require exact ID for mutation. Unknown user fails; never create accounts/send mail. Mutation targets a verified existing user ID; commands do not trust email as proof of operator identity. No app admin session reused for privilege.
- Grant requires explicit ISO expiry with Z/offset and trimmed1–500-character reason, and an operator attribution field if needed for schema (self-reported attribution is not an authentication mechanism; document that). Validate impossible dates/NaN/past/equal-now, do not silently coerce ambiguous timestamps. No default duration or artificial366-day cap. Regrant updates one current record and clears revocation; revoke only manual grant, idempotent where practical. Status shows whether a manual grant is active/expired/revoked without calling it paid.
- Commands that write default to preview/no-write; explicit --apply required. Preview shows resolved target ID and intended expiry/reason without credentials, no grants or schema writes. No batch/unattended invitations. End SQL connection on success/error and return nonzero on failure, no raw DB URL/error credential output.
- docs/payments/sql/user_pro_grant.sql header NOT APPLIED — owner applies manually. Minimum fields: user_id uuid not null unique FK app_user(id) (no cascade), expires_at timestamptz not null, reason text not null trimmed-length1–500 CHECK, granted_by text not null, granted_at timestamptz default now(), revoked_at nullable. PK/other minimal conventions match existing SQL artifact; one record per user, overwrites previous reason/expiry, no audit-history system. Parameterized queries only. No prod DDL/DML, no credential/.env reads by agents, tests mock DB. Operator may explicitly supply env during later authorized execution; no automated env-file loading needed.

### Shared effective access / rollout

Add manual query as fourth sequential getMe query after sub/pass, predicate in SQL revoked_at is null AND expires_at > now(). Wrap ONLY manual query errors: fail closed for manual while preserving paid/session identity; sanitized diagnostic. No Promise.all refactor. Missing table cannot lock out admin or paid users. With no active manual grant preserve existing pro/proUntil byte-for-byte including stale-sub quirk (characterize). With manual active, effective pro=paid OR manual and proUntil latest of ACTIVE source ends, not stale paid dates. Revoked/expired manual never removes paid subscription/pass rights; don't mutate app_user.tier or paid tables.

Metadata whitelist: entitlements keeps pro/proUntil, adds paid(sub||pass), manual, manualUntil, accessSource free|paid|manual|paid_and_manual only. No reason/operator/grant-record leak in /me or campsites. /me every branch private,no-store + Vary:Cookie. useMe carries fields; for older partial server response paid falls back to pro so real paid users aren't misclassified. No MeProvider/poll/timer/focus-revalidation/clock-skew system: existing refetch/reload only. Server enforces per request; already-open client may show stale features until next fetch/reload; document, don't promise instant forced refresh. Full list server checks effective pro through existing campsites resolver.

### Paid UI and analytics boundaries

useCheckoutFlow paid-check/currentTier and Success conversion guard use paid ?? pro rather than effective pro: manual-only may buy, manual state alone never fires checkout_completed or says payment received on /success. Preserve existing paid/past_due/pass behavior; don't redesign payment verification. Manual success-page user stays existing pending path. Trace actual account/Top5/Pricing/PricingInfo subscription controls; show temporary Pro/end truthfully, no fictional renewal/subscription/billing action for manual-only, mixed users retain valid paid controls. IS/EN keys; no layout redesign.

No Paddle calls/rows/purchase/subscription_started/affiliate/paid revenue emission on grant/revoke/expiry. Existing admin paid metrics continue reading subscription/pass/transaction tables ONLY; no new metrics. Add captured-query assertion no grant table included; label limitation that manual-only doesn't count as paid Pro in those summaries. Carry source distinction at existing relevant telemetry boundary if a small actual tier property exists, no new GA4 machinery/custom dimensions/events and no #505 attribution changes. If broader analytics work is necessary, report limit/stop rather than silently expand.

### Essential local proof

Mock existing SQL/session/Paddle boundaries, no live DB/service. Test CLI validation, ambiguity/unknown user, dry-run zero writes, apply grant/status/revoke/upsert by exact ID, parameters and failure exit/connection cleanup. DB credential authority is operator-only; ordinary browser request/session/query cannot reach the command. Assert no new admin/public mutation route was added, no role/client flags accepted as authorization.

Test getMe before/after paid cases and missing-manual-table errors, active/expired/equal-now/revoked manual, mixed active sources, regrant, no-grant contract, metadata whitelist anonymous/authenticated + no-store, useMe normalization and /campsites effective tier. Mutation-proof strict > versus >= and revoked filter via captured SQL assertions (mock query shape is NOT executed database proof). Paid paths must survive all manual states.

One bounded real Chromium recipient-UI check with route-stubbed /api responses: manual-only vs paid IS/EN and one phone smoke; no admin form exists in this scope. Include checkout guard and Success no-false-conversion tests; no live checkout/analytics/mail/weather. Relevant auth/getMe/me/campsites/CLI/UI/payment regression suites, lint changed code, build. No full geometry suite, dependency/OS installation or unrelated scanner work.

### Delivery / STOP

Deliver schema artifact and minimal operator steps: apply SQL → deploy code → user registers normally → status/preview then grant --apply → recipient refresh → inspect → revoke --apply. Deploy-first fallback preserves paid and denies manual until schema exists. Agent cannot execute any production step or grant actual users without separate explicit owner authorization. Do not request recipient emails/end-date before implementation is reviewable.

cc-report.md: existing→proposed access flow, exact CLI examples using placeholders, schema/rollout, source/paid metrics/telemetry boundaries, tests, limits. Explicit pre-existing email-login weakness: knowing reviewer email can allow impersonation; local script avoids a new public grant endpoint but does not establish recipient identity. Don't present short expiry as a fix. Production usage needs owner's separate operational decision; no hidden auth expansion.

No new dependencies, admin UI/endpoints, MeProvider/polling, new role system, operator account creation, pricing changes, global metrics framework, auth redesign, crypto work, live DB/schema/account mutations, Git stage/commit/push/deploy/stash/reset/checkout/restore, GitHub/Drive/messages, secrets output or subagents. Read-only Git/scratch allowed. Actual duration or labelled retrospective agent estimate only, human/payroll time unknown. Stop once correct requested MVP and essential tests pass. If it cannot be achieved inside these boundaries, report concrete blocker before expanding.

After Jonesy approval Ripley issues new approved-prompt-v2.md (historical v1 superseded, not overwritten), CURRENT READY_FOR_CC. CC sets CC_IN_PROGRESS, executes v2 only, writes report and CC_COMPLETE; Jonesy result-review.md then Ripley final. Owner controls Git, schema/deploy/real grants/closure.

## Jonesy review v2 (of Ripley revised prompt v2 — local operator command)

**Verdict: APPROVED.** Ripley's re-scope is correct: my v1 C2/C3 web-admin items fall away, and the remaining v1 clarifications (C4 getMe isolation, C5 metadata/no-store, C6 paid-guards, C8 metrics, C9 schema/security) are all present in the revised prompt. Round count: this is round 2 of the #433 prompt (v1 web design → owner re-scope → v2); the README checkpoint is not triggered. Only the small binding items D1–D4 below; no new scope.

### Verified against source

- `package.json` is `"type": "module"`, `postgres ^3.4.8` is already a dependency, and `scripts/` already holds `.mjs` Node scripts. There is a lib/main precedent: split (`weatherVoiceShareExportLib.mjs` + `weatherVoiceShareExportLib.test.mjs`, with `exportWeatherVoiceShare.mjs` as the entrypoint).
- `vitest.config.js` `include` picks up ONLY `scripts/**/*.test.mjs` (plus `api/**/*.test.js`, `src/**`). A `scripts/*.test.js` would silently never run.
- `eslint.config.js` lints `**/*.{js,jsx}` only; `.mjs` is not linted. "Lint changed code" therefore does not cover the script.
- `api/_lib/getMe.js` creates `postgres(process.env.POSTGRES_URL, …)` at module top level. The script must not import any `api/_lib/*` module.
- `Success.jsx` reads `/api/me` with a raw `fetch` and tests `json.entitlements.pro` (L55); it does not use `useMe`. `useCheckoutFlow.js` L16/L39 use `me.entitlements.pro`. The v2 guards (`paid ?? pro`) must be applied at those exact places.
- `getProSummary`/`getRevenueSummary` read only subscription/pass/transaction tables (unchanged from v1 review).

### Binding clarifications (MVP-only)

**D1 — File layout and testability.** Use `scripts/proGrant.mjs` (entrypoint, CLI parse + `main()`), `scripts/proGrantLib.mjs` (pure/injectable operations taking an injected `sql` tagged-template function and an injected clock where needed), and `scripts/proGrantLib.test.mjs`. The test file MUST be `.test.mjs` or vitest will not collect it. Importing the lib must not read `POSTGRES_URL`, open a connection, or import anything from `api/`. The connection is created only inside `main()` from `process.env.POSTGRES_URL` and closed with `sql.end()` in `finally`; missing `POSTGRES_URL` → clear error, nonzero exit, nothing printed about its value. Since eslint skips `.mjs`, CC proves the script with the vitest suite plus an offline `node scripts/proGrant.mjs --help` run (and says that lint does not cover it).

**D2 — Resolution and rollout semantics.** `status`/`grant`/`revoke` accept an exact UUID or an email. An email that matches exactly one case-insensitive trimmed row is acceptable for grant/revoke; the preview prints the resolved UUID/email/created_at, and the `--apply` write targets that UUID with a parameterized statement (never an email in the write predicate). More than one match → ambiguity error (IDs/created_at only), no write. Grant = single upsert `on conflict (user_id) do update` that also sets `revoked_at = null`. Revoke on a user with no row or an already-revoked row is a harmless idempotent no-op with a clear message. If the grant table does not exist, `status`/`grant`/`revoke` fail visibly (nonzero, sanitized "schema not applied" message) — only `getMe` degrades silently, never the operator tool, so the owner cannot mistake a failed rollout for success.

**D3 — Operator attribution and output.** `--operator <name>` is required for `grant` (stored in the NOT NULL `granted_by`), length-bounded, and documented as self-asserted audit text, not authentication. Preview/status output shows expiry as an absolute UTC instant plus whole days remaining, so a year typo is visible before `--apply`. Output never includes the database URL, driver error parameters, or raw error objects (print the error class/code only).

**D4 — Paid-guard placement.** Apply `paid ?? pro` in `useCheckoutFlow.js` (L16 "already Pro" guard and L39 `currentTier`) and in the `Success.jsx` polling check (`json.entitlements.paid ?? json.entitlements.pro`), including the path that fires `checkout_completed`. Tests: manual-only can reach checkout; manual-only on /success emits zero `checkout_completed` and never reaches the "active" state; paid, past_due/canceled-valid sub, and pass users behave exactly as today; mixed (paid + manual) counts as paid.

### Non-binding notes

- Browser/phone checks stay as Ripley wrote (one route-stubbed Chromium spec, IS/EN, one phone width). Do not extend them to an admin form (none exists).
- Mutation proof as in v1 (`>`→`>=`, drop the `revoked_at is null` filter) via captured-SQL assertions. State again that mocked SQL is not database execution.
- No test or probe of the email-login weakness; the report states it as a pre-existing finding exactly as the prompt says.

### Status

PROMPT_REVIEW → Ripley: issue `approved-prompt-v2.md` (v1 explicitly superseded, not overwritten) with D1–D4 folded in, CURRENT → READY_FOR_CC. No further Jonesy prompt round needed.
