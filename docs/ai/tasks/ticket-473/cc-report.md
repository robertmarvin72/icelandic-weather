# #473 — truthful billing status/action in Bestu staðirnir (Top5Leaderboard) — CC report

Executed exactly `docs/ai/tasks/ticket-473/approved-prompt-v1.md` (W1 incorporated). Scope: `Top5Leaderboard.jsx`'s paid-Pro status/action block only. No access rule, auth, payment API, checkout, login, portal hook, schema, pricing, ranking, scoring, weather, recommendation, or analytics change.

## Read-first audit — confirmed exactly as the prompt describes

- **`src/components/Top5Leaderboard.jsx`** (read in full before editing): the Free/manual-only/paid-Pro three-way branch (`isManualOnly ? … : isPro ? … : …`) matches the prompt's audit exactly. Confirmed **N1 (dead branches)**: `getProLabel()`'s own `isMonthly`/`isYearly` → `manageSubscription` path and `handleCtaClick`'s `onManageSubscription()` calls are only ever reachable from the **Free CTA branch**, which itself only renders when `!isManualOnly && !isPro` — i.e. with `isPro` already false. These branches are genuinely dead given the current render structure; left untouched, no test added that assumes they execute.
- **`src/App.jsx`**: `onManageSubscription={openBillingPortal}`, `onUpgrade={startCheckout}`, `proUntil={me?.entitlements?.proUntil ?? null}`, `subscription={me?.subscription ?? null}` (L608-616) — unchanged by this task; `entitlements.isPro` is `serverPro` (`me.entitlements.pro`), confirmed via `App.jsx:108-110`.
- **`src/hooks/useCheckoutFlow.js`** (read in full, unchanged): `openBillingPortal` posts `/api/billing-portal`, `window.location.assign(url)` on success, existing toasts for the missing-customer (409) and error cases — not touched.
- **`api/billing-portal.js`** (read in full, read-only): `POST /customers/{paddle_customer_id}/portal-sessions` with **no request body at all** — no `subscription_ids` — returns `urls.general.overview`. This is the direct evidence for W1: the general overview link is not established by this app's own code to offer subscription-specific actions for every paid user, which is why the new hint says only "view payments and invoices and update payment details," never "manage/cancel/change your subscription."
- **`api/_lib/getMe.js:101-126`** (read-only): `paid = subProActive || passProActive` — a subscription or an active pass both produce `paid:true`/`accessSource:'paid'` with no distinguishing field; `proUntil` can be a subscription, pass, or (separately) manual end date. Confirms the prompt's instruction never to infer "recurring subscription" from `isPro`/`paid`/plan/a non-null `subscription` alone — the new copy makes no such claim.
- **`src/i18n/translations.common.js`**: confirmed `manageSubscription`/`billingPortal`/`proManageHint`/`openingBillingPortal` are genuinely shared — `manageSubscription` is also used by `src/pages/Success.jsx:250`, `billingPortal`/`openingBillingPortal` by `useCheckoutFlow.js`. None of these shared keys' **values** were edited; new ranking-local keys were added instead.
- **Existing tests read first**: `Top5Leaderboard.manualProAccess.test.jsx` (asserted the old shared `manageSubscription`/`proManageHint` keys — retargeted, see below), `.analytics.test.jsx`/`.scoreExplain.test.jsx`/`.scoreLegendIntegration.test.jsx`/`.windShelterCopy.test.jsx` (none referenced the billing action — reran unmodified).

## Observed-vs-fixed matrix

| State | Observed (pre-change) | Fixed? |
|---|---|---|
| Anonymous Free | CTA → `onUpgrade('weekly_ranking')` → login modal (not pricing directly) — already truthful | **Already correct, unchanged.** Destination is login first, per N6 — not rewritten. |
| Signed-in Free | Same CTA, destination `/pricing?...` via `startCheckout` | **Already correct, unchanged.** |
| Free with stale subscription/`proUntil` metadata (not currently `isPro`) | Renders the ordinary Free CTA (entitlement, not stale metadata, is authoritative) | **Already correct, unchanged** — confirmed with a new fixture test. |
| Paid Pro (monthly, yearly, pass-like `subscription:null`, mixed paid+manual) | `proActive` ✓ (kept) + ambiguous `"Manage"` button + `proManageHint` ("Manage your subscription and invoices.") | **Fixed**: button text → `weeklyRankingOpenBillingPortal` ("Open billing portal"/"Opna greiðslusíðu"); hint → `weeklyRankingBillingPortalHint` (W1 text below). `proActive` is untouched — still a generic access statement. |
| Canceled Pro with a real supplied access-until | `proUntil` date shown (unchanged) + the same billing action | **Access-until presentation untouched**; only the button/hint text changed, same as every other paid state. |
| Manual-only (with or without `manualUntil`) | `proActiveManual`, real `manualUntil` when present, `proManualHint`, **no** billing button | **Already correct, unchanged** — confirmed for both with- and without-`manualUntil` fixtures; the new button/hint never render here. |
| Older/partial `me` (no `me.entitlements` at all) | Falls back to `isPro` from `entitlements` prop, shows the paid block | **Already correct, unchanged** (existing fallback test rerun green). |

## Exact final copy (both languages, exact strings, and every caller)

New keys, both in `src/i18n/translations.common.js`, used **only** by `Top5Leaderboard.jsx`'s paid-Pro block:

- `weeklyRankingOpenBillingPortal` — EN: **"Open billing portal"** / IS: **"Opna greiðslusíðu"** (the visible button text — also its accessible name, since a native `<button>`'s default accessible name is its own text content; no separate `aria-label` needed).
- `weeklyRankingBillingPortalHint` — EN: **"View payments and invoices and update payment details."** / IS: **"Sjáðu greiðslur og reikninga og uppfærðu greiðsluupplýsingar."** — this is W1's own reviewed final wording verbatim, incorporated directly into the approved prompt; not shortened further since it is already minimal and fact-bound.

Unchanged, reused as-is: the button's `title` attribute still reads `t("billingPortal")` ("Billing portal"/"Greiðslusíða") — the shared key's **value** was not edited, and reusing it here is consistent (not contradictory) with the new visible label, since both name the same destination.

**N3 — recorded, not fixed (per the approved prompt's explicit instruction):** the shared loading-toast key `openingBillingPortal` (IS) says "Opna greiðslugátt…" (literally "open the payment gateway…"), while the shared `billingPortal` title key (and now this new button) says "Greiðslusíða"/"Opna greiðslusíðu" ("payment page"/"open the payment page"). This is a pre-existing wording inconsistency across two different shared surfaces (a toast vs. this button) — out of this bounded task's scope to reconcile, since the toast key is explicitly shared and must not change here.

## Files changed

- `src/components/Top5Leaderboard.jsx` — the paid-Pro block only: button text/hint text swapped to the two new keys, `focus-ring` class added to the button (it previously relied only on the browser's default focus style). No other line changed.
- `src/i18n/translations.common.js` — 2 new keys × 2 languages, added beside the existing `proManageHint`/`manageSubscription`/`billingPortal` keys; nothing else touched.
- `src/components/Top5Leaderboard.manualProAccess.test.jsx` — retargeted the paid/mixed positive assertions and the manual-only negative assertions from the old shared keys to the new local keys (per N2); added one explicit assertion that the OLD shared keys are genuinely absent from this surface now (not just unasserted).
- `src/components/Top5Leaderboard.billingStatusCopy.test.jsx` — **new**, the fixture-matrix states not already covered elsewhere (see Tests below).
- `tests/e2e/top5-leaderboard-billing-status-ticket-473.spec.js` — **new**, the bounded real-Chromium flow.

No other file touched.

## Tests

**Component (jsdom, real merged IS/EN translations):**
- `Top5Leaderboard.manualProAccess.test.jsx` (9 tests, retargeted): manual-only shows no `weeklyRankingOpenBillingPortal`/`weeklyRankingBillingPortalHint` (not merely no-longer-asserting the old keys); paid-only and mixed show the new label/hint and explicitly confirm the **old** shared `manageSubscription`/`proManageHint` text is genuinely gone from this surface; clicking the new button still calls `onManageSubscription` exactly once (unchanged wiring); the older/partial-`me` fallback test (untouched, uses identity `t`, only ever checked the unchanged `proActive` key per N4).
- `Top5Leaderboard.billingStatusCopy.test.jsx` (**new**, 14 tests × 7 cases, both languages): monthly paid (confirms the generic block renders, not the dead `getProLabel`/yearly-upgrade copy — N1), yearly paid, pass-like paid (`subscription:null`, never presented as proof of pass identity), canceled Pro with a real access-until (existing presentation retained, not reinterpreted), Free with stale subscription/`proUntil` metadata (ordinary Free CTA, never a fabricated active-Pro state), manual-only **without** a `manualUntil` (no invented expiry, no billing action), and anonymous Free (destination is login first, per N6).
- **N2's required RED/mutation check**, performed and reverted: temporarily added the new billing-portal button/hint inside the manual-only branch (a scratch backup of the unmodified file was kept outside the repo in the session scratchpad, not via `git stash`/`checkout`), reran `manualProAccess.test.jsx` — both the EN and IS manual-only negative assertions **failed**, each reporting the exact injected button/hint found in the document. Restored the intended file from the scratch backup, reran — 9/9 green again. This demonstrates the retargeted negative assertions genuinely catch the regression they're meant to guard against, not merely pass vacuously.
- Reran unmodified: `Top5Leaderboard.analytics.test.jsx`, `.scoreExplain.test.jsx`, `.scoreLegendIntegration.test.jsx`, `.windShelterCopy.test.jsx`, `useCheckoutFlow.test.js`, `useCheckoutFlow.analytics.test.js` — all pass, confirming no existing assertion was weakened and the callback/analytics/portal-call wiring is untouched.
- **Environment note:** a transient vitest parallel-worker race (`TypeError: Cannot read properties of undefined (reading 'config')` at a `describe.each` call, affecting multiple files simultaneously) appeared intermittently across this session's runs of these suites — confirmed non-reproducing with `--no-file-parallelism`, and re-confirmed passing normally on a subsequent plain rerun. Same category of transient infra flake already documented in earlier #475 lots this session, not a regression from this change.

**Real Chromium (`tests/e2e/top5-leaderboard-billing-status-ticket-473.spec.js`, 4 tests, stubbed same-origin APIs/tiles/fonts/Sentry/analytics, synthetic site only; `/api/billing-portal` intercepted to return a same-origin, non-Paddle stub URL per the review's N7/clarification — a throwing request-listener guard confirms no request to `paddle.com` is ever attempted):**
1. IS phone 375, Free anonymous: a real touch tap on the upgrade CTA opens the login modal (`role="dialog"`) — confirms the actual first destination, not a direct pricing navigation.
2. EN desktop 1280, paid Pro: visible text/accessible name/title all read the same destination ("Open billing portal"/"Billing portal"); a real **Tab** walk from a known preceding control ("Hide list") reaches the button within a bounded number of stops; the shared `.focus-ring` box-shadow is visible once focused; a real **Enter** key press activates it exactly once, producing exactly one `POST /api/billing-portal` and a navigation to the stubbed same-origin URL — never Paddle.
3. IS phone 375, paid Pro: the new label/hint text stays inside its own card (Range-based containment, not just `toBeVisible`); no page horizontal overflow.
4. Manual-only smoke: no billing-portal button rendered at all; zero `/api/billing-portal` requests.

All 4 pass, stable across 2 consecutive runs. Screenshots: `en-1280-paid-focus.png` (visible focus ring, button beside "Pro active ✓"/hint), `is-375-paid-open.png` (IS copy wraps cleanly on a narrow phone), both viewed directly.

**Distinguishing emulation from verification, per the prompt's own requirement:** this is a `subscription:null`/`paid:true` **fixture**, not an API-verified Paddle pass — the component cannot and does not distinguish a pass from a subscription (confirmed by `getMe.js` itself), and this report makes no such claim either. "Pro active ✓" is an access statement only, never evidence of a recurring, auto-renewing subscription. Agent-browser emulation (stubbed Chromium) is not real-device/production/Paddle-sandbox acceptance, which remains the owner's to perform.

## Lint / build

- `npx eslint` on every touched/added file: **clean.**
- `npm run build`: **succeeds** (same pre-existing >500kB main-chunk warning, unrelated).
- No full weather/geometry coverage; no accessibility scanner/reader audit (standing #470 waiver); no WCAG claim.

## Scope discipline

No change to `App.jsx`, `useCheckoutFlow.js`, `api/billing-portal.js`, `api/_lib/getMe.js`, or any access/auth/payment/scoring/ranking/weather/recommendation/analytics logic — all read for provenance only. No new dependency. No `.env*`/secret read, no live Paddle/checkout/login/portal request (confirmed by the request-listener guard in the e2e spec). No Git stage/commit/push/deploy/stash/reset/checkout/restore — the one temporary in-repo mutation for the required N2 RED check was restored from a scratch backup kept outside the repo, confirmed via `git diff` showing only the intended final diff. No external writes, messages, issue closure, or subagents.

Agent-effort estimate: one focused session (read-first audit, retargeted + new fixture-matrix tests, one required RED/mutation demonstration, one real-Chromium flow). Human time: unknown, not tracked.

## Handoff

CC_COMPLETE. Next: Jonesy's `ticket-473/result-review.md`, then Ripley's final assessment — first result round of this deliverable; review-loop checkpoint applies before any third round. Owner controls Git, production acceptance, and #473/GitHub closure.
