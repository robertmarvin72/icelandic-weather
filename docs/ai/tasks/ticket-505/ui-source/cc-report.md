# #505 — UI analytics `source` → `ui_source` — CC report

Executed `docs/ai/tasks/ticket-505/ui-source/approved-prompt-v1.md` (C1–C4) only. **Payload-key rename only** — no event names, values, timing, dedup, checkout/backend/GA-settings, scoring/ranking/recommendations, UI copy/layout, or entrypoints changed. No stage/commit/push/deploy/Git mutation. No live GA4/GTM call.

## Fresh audit (not the older research inventory — every call site re-found by searching current source)

Searched the whole `src/` tree for every `trackEvent(...)` payload carrying a `source` key (literal, shorthand, or computed), including variable-built objects and spreads. **22 individual `trackEvent` calls across 12 files**, all renamed:

| # | File : line(s) | Event(s) | Prior value |
|---|---|---|---|
| 1 | `HomeDecisionCard.jsx:312` | `recommendation_viewed` | literal `"decision_recommendation"` |
| 2 | `RoutePlannerCard.jsx:116` | `travel_advisor_upgrade_clicked` | literal `"pro_lock"` |
| 3 | `RoutePlannerCard.jsx:148` | `travel_advisor_upgrade_clicked` | literal `"free_used_lock"` |
| 4 | `RoutePlannerCard.jsx:1644` | `travel_advisor_upgrade_clicked` | literal `"preview_cta"` |
| 5 | `WeatherFinder.jsx:381` | `weather_finder_upgrade_clicked` | literal `"weather_finder"` |
| 6 | `Brochure.jsx:85` | `brochure_comparison_cta_click` | literal `"brochure_comparison"` |
| 7–9 | `NorthernLightsThreeNight.jsx:242,270,363` | `northern_lights_night_selected`, `northern_lights_location_selected`, `northern_lights_best_night_viewed` | shorthand `surface` prop (`"homepage"` or `"landing"` depending on mount site) |
| 10 | `WeatherVoiceShareDialog.jsx:62` | `tjaldur_facebook_share_clicked` | computed `SURFACE_HOMEPAGE_DECISION` (`"homepage_decision"`) |
| 11 | `Pricing.jsx:49` | `pricing_page_viewed` | computed `params.get("src") || "direct"` |
| 12 | `Pricing.jsx:111` | `subscription_cta_clicked` | shorthand local `source` (= `resolveCheckoutSource()`) |
| 13 | `Pricing.jsx:221` | `checkout_started` | shorthand local `source` (same) |
| 14–15 | `NorthernLightsCard.jsx:208,210` | `northern_lights_landing_cta_clicked`, `northern_lights_upgrade_clicked` | shorthand `source` param (passed in via `onUpgrade(source)`) |
| 16 | `CampsiteComparisonSection.jsx:116` | `comparison_upgrade_clicked` | literal `"comparison"` |
| 17 | `CampsiteComparisonSection.jsx:369` | `comparison_feature_viewed` | literal `"homepage"` |
| 18 | `Subscribe.jsx:113` | `subscription_cta_clicked` | shorthand local `source` (= `resolveCheckoutSource()`) |
| 19 | `Subscribe.jsx:166` | `checkout_started` | shorthand local `source` (same) |
| 20 | `useCheckoutFlow.js:38` | `cancellation_started` | literal `"app"` |
| 21 | `Success.jsx:24` | `checkout_completed` | computed `readCheckoutSource()` |
| 22 | `Success.jsx:106` | `cancellation_started` | literal `"success_page"` |

This is a **superset** of both the approved prompt's own 12-row "known current carriers" table and Jonesy's N1 addendum — every row from both is covered, plus the exact individual callsite count (prior documents estimated "roughly a dozen," this audit found 22 across 12 files).

In every case, **only the object key changed** (`source:` → `ui_source:`, or shorthand `source` → `ui_source: source`). No local variable, prop, callback argument, or resolver function was renamed — `resolveCheckoutSource`/`persistCheckoutSource`/`readCheckoutSource`, the `source` parameter names in `NorthernLightsCard.jsx`'s `handleUpgrade(source)` and `Pricing.jsx`/`Subscribe.jsx`'s local `source` variables, `onUpgrade(source)` call arguments, and `?src=` URL construction are all byte-identical to before.

## Non-test `source`-token audit (C1) — intentional leftovers vs. this rename

Grouped every remaining non-test `\bsource:\s` hit in `src/` after the rename:

- **Intentional leftovers, unrelated to analytics, not touched:** `src/lib/fjallabakSnowfall.js:141` and `src/lib/fjallabakTemperature.js:126` — both `return { windows, source: snowfallSourceContext(...) }`, Fjallabak snow-data provenance/context objects. Nothing to do with GA/`trackEvent`.
- **Differently-named field, correctly excluded from this narrow rename:** `Top5Leaderboard.jsx:159` sends `upgradeSource: "weekly_ranking"` (camelCase, already a distinct name from `source`) on `weekly_ranking_upgrade_clicked` — confirmed by reading the component directly; not a collision with GA4's own `source`/`medium` naming the way a bare `source` key is, and the approved prompt is explicit that "a differently meaningful source field is not authorized for blind replacement."
- **Checkout/attribution layer, explicitly preserved (C1 boundary):** `resolveCheckoutSource`/`persistCheckoutSource`/`readCheckoutSource` (`checkoutSource.js`), `SESSION_KEY = "checkout_source"`, `upgrade_source`/`qr_source` in `/api/checkout` request bodies, `?src=` URL construction in `useCheckoutFlow.js`/`checkoutSource.js`/`Pricing.jsx`'s `goSubscribe`, and `utm_source` in `attribution.js`/`Brochure.jsx`'s outbound link — all read, none edited.
- **Everything else** (`src/lib/scoring.windRainIndependence.test.js`'s own code comment, `App.jsx`'s "source of truth" comment, various `sourceFetchedAt`/aurora-cache fields, `HazardSourceNote.jsx`) is prose or an unrelated field name, not a token.

## Checkout/backend boundaries — verified unchanged

- `resolveCheckoutSource`/`persistCheckoutSource`/`readCheckoutSource`, `SESSION_KEY`, priority/fallback order, `?src=` construction: **byte-identical**, confirmed by diff review and by `checkoutSource.test.js` still passing unmodified.
- `api/checkout.js`'s `ALLOWED_UPGRADE_SOURCES`, Paddle metadata/`success_url`/`cancel_url` construction: **not touched** (no `api/**` edit at all).
- `Pricing.jsx`'s `/api/checkout` body still sends `upgrade_source: source` with the identical value (new test assertion added — see below).
- **`Subscribe.jsx`'s `/api/checkout` body still omits `upgrade_source` entirely** — confirmed unchanged (`checkoutBody = { email, plan, ...attribution, ...qr_source }`, no `upgrade_source` key); the approved prompt explicitly forbids adding it here, and it was not added.

## Test updates (C2) — exact-key assertions, genuine absence checks

13 pre-existing tests across 7 files were failing after the rename (expected — they asserted the old key) and were updated to assert the new key **and** a real `.not.toHaveProperty("source")` (or equivalent exact-object) check, never a weaker `objectContaining` substitute for the removed negative:

- `RoutePlannerCard.test.jsx` (3 tests: preview_cta, free_used_lock, pro_lock)
- `WeatherFinder.analytics.test.jsx` (1)
- `WeatherVoiceShareDialog.test.jsx` (1 — also fixed the `Object.keys(payload).sort()` exact-key-list assertion)
- `CampsiteComparisonSection.test.jsx` (1)
- `NorthernLightsThreeNight.test.jsx` (1)
- `NorthernLightsThreeNight.interactionTier.test.jsx` (2 — one of these previously used `expect.objectContaining({ source: "homepage" })`, which would have silently passed if I'd only swapped the key without adding the negative; replaced with an exact `objectContaining({ ui_source: ... })` **plus** `not.toHaveProperty("source")`)
- `NorthernLightsLanding.homeHandoff.test.jsx` (4 — the "landing query handling" test's unrelated `utm_source=news` URL param, a genuinely different token, was left untouched)

**New focused tests added** for previously-**zero**-coverage callsites (C1/C2's "add representative... assertions" + the prompt's explicit list):
- `HomeDecisionCard.test.jsx` — `recommendation_viewed`'s `ui_source`/no-`source` (1 new test).
- `useCheckoutFlow.analytics.test.js` — `openBillingPortal`'s `cancellation_started` (1 new test; this event had no prior test at all).
- `src/pages/Success.analytics.test.jsx` (**new file** — `Success.jsx` had zero tests of any kind before this round) — `checkout_completed` and `cancellation_started`, both `ui_source`/no-`source`.
- `src/pages/Subscribe.uiSource.test.jsx` (**new file**) — the SAME checkout attempt's `subscription_cta_clicked`/`checkout_started` both carry `ui_source`, while the `/api/checkout` body has **no** `upgrade_source`/`ui_source`/`source` key at all (Subscribe's existing omission, confirmed preserved).
- `Pricing.upgradeSource.test.jsx` — extended its existing `it.each` to additionally assert, for the **same** checkout attempt, `subscription_cta_clicked` carries `ui_source` equal to the resolved value while the `/api/checkout` body's `upgrade_source` is unaffected and the body gains no `ui_source`/`source` key.

**Known gaps, disclosed rather than silently left uncovered:** `Brochure.jsx`'s `brochure_comparison_cta_click` and `NorthernLightsCard.jsx`'s two events had zero prior test coverage and none was added this round — `Brochure.jsx` has no existing test file at all (would require standing up a full page render with `InstantComparison`'s own CTA-visibility logic, a disproportionate new-harness cost for a static marketing page outside the real conversion funnel); `NorthernLightsCard.jsx` is the file `NorthernLightsCard.landingVariant.test.jsx`'s own comments already document as effectively unreachable in the real app (superseded by `NorthernLightsThreeNight.jsx`, its locked/CTA paths "unreachable via any real entitlements shape"). Both renames are lint-clean and verified correct by direct source reading; this is reported as a gap, not hidden.

## C3 — real analytics.js / react-ga4 package-boundary proof

New `src/lib/analytics.uiSourceRename.test.js`, same pattern as the existing `analytics.affiliateGA.test.js` (stub `VITE_GA_MEASUREMENT_ID` before `vi.resetModules()` + dynamic import, `react-ga4` mocked only at the package boundary — no `.env*` read, no real script/network call):
- Fake/stubbed GA id: a `recommendation_viewed`-shaped and a `subscription_cta_clicked`-shaped payload each reach `ReactGA.event` **exactly once**, with `ui_source` present, **no `source` key**, and every other field/the event name unchanged (exact `toEqual`, not partial).
- **No GA id configured:** `trackEvent` never calls `ReactGA.event` for a `ui_source`-carrying event (mirrors the existing affiliate test's own "no ID" case).
- Confirmed via `fetchSpy` that no real network call occurs.

4/4 passed.

## Tests, lint, build — exact commands and results

- `npx vitest run` across every touched/added test file (21 files): **411/411 passed.**
- `npx eslint` on all 25 touched/added `src` files (12 source + 13 test): **clean.**
- `npm run build`: **succeeds** (pre-existing >500kB main-chunk warning, unrelated).
- **No full suite, no provider/network-dependent test, no live analytics call, no deploy** — exactly as scoped. The following targeted files/suites were run (not a blanket repo run): `HomeDecisionCard.test.jsx`, `RoutePlannerCard.test.jsx`, `WeatherFinder.analytics.test.jsx`, `NorthernLightsThreeNight.test.jsx`, `NorthernLightsThreeNight.interactionTier.test.jsx`, `WeatherVoiceShareDialog.test.jsx`, `CampsiteComparisonSection.test.jsx`, `NorthernLightsLanding.homeHandoff.test.jsx`, `checkoutSource.test.js`, `useCheckoutFlow.analytics.test.js`, `Pricing.upgradeSource.test.jsx`, `Pricing.staleSource.test.jsx`, `analytics.uiSourceRename.test.js`, `analytics.affiliateGA.test.js`, `Subscribe.uiSource.test.jsx`, `Success.analytics.test.jsx`, `NorthernLightsCard.test.jsx`, `NorthernLightsCard.landingVariant.test.jsx`, `App.northernLightsAnchor.test.jsx`, `App.northernLightsHomepageCheckout.test.jsx`, `Subscribe.renewal.test.jsx`.

## Docs updated (item 6)

Only the one live analytics-`source`-vs-checkout-attribution explanation in each file was updated to name `ui_source` and reference the #505 rename — `AGENTS.md`'s "Analytics" section and `CLAUDE.md`'s "Analytics Source vs. Checkout Attribution" section. All prior `docs/ai/tasks/ticket-505/` research artifacts (the research report, its qualifications, `result-review.md`, `ga4-readonly-check.md`, `live-request-check.md`, and their original `source` examples) are **left exactly as written** — historical record, not retroactively edited.

## Owner post-deploy verification criterion (C4) — documented, not executed

This implementation did not deploy or run anything live. Once the owner deploys this change:

1. **First check:** perform one normal, real interaction that previously carried the renamed parameter (e.g. view the homepage long enough for `recommendation_viewed` to fire, or click a pricing CTA). In the GA4 real-time/DebugView collector request, confirm `ep.ui_source` is present with the expected value and **`ep.source` is absent** on that request.
2. **Record the actual deployment time** (owner to fill in once deployed) and define the fresh-session comparison window as **the first 7 complete days, in the property's own timezone, starting the day after verified deployment** — do not mix pre-deploy days into the same range.
3. **Compare NEW sessions only**, using the exact same **Session source / medium** report dimension the `ga4-readonly-check.md` confirmed the suspicious labels actually live in, filtered to that fresh date range — not a cumulative or trailing-28-day total that would still contain pre-deploy rows.
4. **If `homepage`/`decision_recommendation`-style rows still appear as Session source/medium in that fresh window**, the rename alone has not established a solution. Per C4: do not run further naming experiments — stop and propose a separate, bounded investigation into external tag injection, consent configuration, or identity/stitching behavior (H2 from the research report) instead.
5. **If those rows disappear in the fresh window, that is consistent with the rename having been the (or a) cause — it is not controlled causal proof.** Older app versions still in users' caches/tabs, mixed client versions during rollout, and GA4's own processing/reporting delay are all real confounders that persistence-testing alone cannot rule out.
6. **This implementation does not claim, and must not be reported as having fixed, the historical November 1–16 "Unassigned" rows or any other past data** — only future collection changes.

This criterion is documented here for the owner to execute later; **no live GA4 check, deployment, or follow-up investigation was performed as part of this report.**

## Scope discipline

No `api/**` edit. No GA4/GTM setting, key event, custom dimension, or measurement-ID change. No scoring/ranking/recommendation/gating/UI-copy/layout/entrypoint change. No new dependency. No `.env*`/secret read. No stage/commit/push/deploy/stash/reset/checkout/restore/GitHub/Drive/settings write — read-only Git inspection only (no mutating command was run). All prior #505 research/review artifacts preserved untouched.

Next: Jonesy's `result-review.md` at `docs/ai/tasks/ticket-505/ui-source/result-review.md`, then Ripley's final assessment. No issue closure, automatic follow-up investigation, or deploy implied by this report.
