# #472 — accessible homepage weather-source/limitations disclosure — CC report

Executed exactly `docs/ai/tasks/ticket-472/approved-prompt-v1.md` (no conditions). Bounded Toolbar.jsx homepage disclosure only — no scoring, recommendation, access, API, cache, or GA4 change.

## Read-first source audit (file/line evidence for every copy claim)

- **`src/components/Toolbar.jsx`** (pre-change): confirmed Ripley's note exactly. `weatherNearbyHint` + `<span className="cursor-pointer" title={t("weatherNearbyTooltip")}>ⓘ</span>` rendered only inside `season === "winter"` (`getSeasonForDate(new Date())`, the pre-existing Oct–Apr browser-local winter-hint rule — unrelated to and independent from `homepageHero.js`'s own calendar window, per the existing code comment). The span is not a button, has no `role`, and is not keyboard-focusable; its hover-only `title` was the sole explanation.
- **`src/i18n/translations.common.js:381-383` (EN) / `:1078-1080` (IS)**: `weatherNearbyTooltip` literally says "may vary **slightly**" / "**örlítið** frábrugðin" — a quantified claim not established anywhere in code. Not reused in the new copy (see below); the key itself is left in the dictionary, unused, rather than deleted (out of this bounded task's scope, no other call site referenced it — confirmed by `grep`).
- **`src/hooks/useForecast.js`** (read in full): fetches via `getForecast({lat, lon})` (`forecastCache.js`), scores with `scoreSiteDay`/`normalizeDailyToScoreInput` — confirms the forecast is per-site, not a device/user location.
- **`src/lib/forecastCache.js:57-83`**: the actual request is `fetch("/api/forecast?...")` with `timezone: "Atlantic/Reykjavik"`, 7 forecast days, and a 30-minute (`TTL_MS = 30*60*1000`) local cache (memory + localStorage) before refetching — confirms "can be cached, not always live" and the `Atlantic/Reykjavik` timezone claim (not surfaced in copy; not needed).
- **`api/forecast.js:24-33`**: `const latRounded = lat.toFixed(4); const lonRounded = lon.toFixed(4); // Round lat/lon a bit -> better cache hit rate` — confirms the server itself rounds the requested coordinates to 4 decimal places before querying Open-Meteo's `/v1/forecast`. (Separately confirmed `server_data/campsites.limited.json`'s own stored site coordinates already carry at most 4 decimal places, so this rounding is rarely even a real reduction in practice — not stated in user copy, which says "location" rather than quoting a specific decimal precision, since that's an incidental data property, not a documented guarantee.)
- **`api/_lib/openMeteoAuth.js`**: confirms the customer-vs-public Open-Meteo host choice (`OPEN_METEO_CUSTOMER_HOST`/`OPEN_METEO_PUBLIC_HOST`) is an **operational credential/quota decision**, not a different data-source brand — the copy says "Open-Meteo" only, never a specific host/model/station/interpolation/grid size, per the prompt's own instruction.
- **`src/components/Footer.jsx:83-94`**: existing subtle "© … · Data by **Open-Meteo**" attribution link to `https://open-meteo.com/` — reused the identical URL for the new panel's optional link, for consistency with an already-established pattern.
- **`src/components/HazardSourceNote.jsx`** (read in full): the existing "app vs. official warning" tone precedent (`useId` for the sr-only new-tab description, "Caution indicators … are not official weather warnings. Check official warnings at vedur.is."). The new panel's closing sentence echoes this register ("This is not an official weather warning — check official sources for decisions that involve safety.") without duplicating #439's full scoring explanation or inventing new thresholds.
- **`src/components/Toolbar.test.jsx`, `Toolbar.a11yControls.test.jsx`, `Toolbar.logout.test.jsx`**: read in full before editing. None asserted anything about the old `weatherNearbyTooltip` span (no existing test depended on its DOM shape), and the winter-badge/hero-copy tests (`Toolbar.test.jsx`'s "pre-existing browser-local October-April winter hint" describe block) were identified as the ones that must keep passing unmodified — confirmed they do (see Regression).

## Before/after

**Before:** a non-focusable `ⓘ` span, winter-only, explanation only in a hover `title` attribute containing an unsupported "may vary slightly" claim.

**After:** a native `<button type="button">` (`WeatherSourceInfo.jsx`), shown **year-round** next to the unchanged `weatherNearbyHint` label, with:
- `aria-expanded` reflecting open/closed state; `aria-controls` set to the real panel id **only while the panel exists** (per the review clarification — no closed-panel DOM target is required or asserted).
- `aria-label`/`title` both set to the same localized accessible name (icon-only button, same pattern as Toolbar's existing theme-toggle button).
- A 32×32 CSS px (`h-8 w-8`) hit area — above the required 24×24 minimum; 44px was judged impractical here (an inline icon button beside 12px text, unlike a standalone settings-row control) per the review clarification's own "about 44px preferred only where practical" wording.
- Mouse click, touch tap, and native `Enter`/`Space` (it is a real `<button>`, so the browser's own default activation applies with no extra key handler) all toggle the same panel; focus stays on the trigger; the closed panel is removed from the DOM entirely (not `hidden`/`display:none`), so it is never in the accessibility tree or tab order while closed.
- The panel renders in **normal document flow** (not `position:absolute`), the same pattern Toolbar's own existing settings panel already uses — opening it reflows the page instead of overlaying/hiding a neighboring control.

Exact EN panel copy: heading "About this forecast"; body "Forecasts are supplied by Open-Meteo for the selected campsite's location — a modeled forecast, not an on-site measurement, and conditions there can differ because of terrain, elevation or local shelter. Forecasts can change and are briefly cached rather than always live. This is not an official weather warning — check official sources for decisions that involve safety."; link "Open-Meteo" → `https://open-meteo.com/`.

Exact IS panel copy: heading "Um þessa spá"; body "Spáin kemur frá Open-Meteo fyrir staðsetningu valins tjaldsvæðis — líkanareiknuð spá, ekki mæling á staðnum sjálfum, og aðstæður þar geta verið frábrugðnar vegna landslags, hæðar eða skjóls í nágrenninu. Spáin getur breyst og er í skamman tíma í skyndiminni frekar en alltaf í rauntíma. Þetta er ekki opinber veðurviðvörun — skoðaðu opinberar heimildir fyrir ákvarðanir sem varða öryggi."; link "Open-Meteo" (same literal brand string in both languages, like Footer.jsx's own un-translated attribution link).

## Year-round + winter badge preservation

Only the source hint/control/disclosure moved out of `season === 'winter'`; `winterModeActive`'s own div/className, its `title={t("winterModeTooltip")}`, and its own conditional (`season === "winter"`) are **byte-identical** to before (confirmed by `git diff`). Both now live inside the same, unchanged `mt-3 space-y-1` wrapper — `WeatherSourceInfo` is simply the wrapper's first child year-round, with the badge as an optional second child in winter. No change to `getSeasonForDate`, `homepageHero.js`, or any hero-copy cutoff.

Measured in the real Chromium flow (winter-pinned, EN, 1280 desktop): the badge's own `margin-bottom` (Tailwind v4's `space-y-1`, confirmed by reading the generated CSS — `.space-y-1 > :not(:last-child) { margin-block-end: … }`, applied to the wrapper's first child, not a margin-top on the badge) measured **4px** (`toBeCloseTo(4, 0)`), i.e. the exact, unchanged `0.25rem` spacing value — and the badge's own vertical position is strictly below the source row. This is the "measured badge offset" the review clarification asked for, combined with the code-diff proof that the badge's own markup is unchanged.

## Tier/no-data behavior

`WeatherSourceInfo` takes only a `t` prop — no entitlement, forecast, loading, or error state is plumbed into it at all, so it renders identically for Free, Pro, and manual-grant users, and is unaffected by forecast loading/empty/error states (confirmed by inspection, not merely asserted — there is no conditional path in the component that could remove it). No lock, CTA, or paywall was added; no entitlement code was touched.

## Files changed

- `src/components/Toolbar.jsx` — import + the one structural change described above (hero column only; right-column picker/settings untouched).
- `src/components/WeatherSourceInfo.jsx` — **new**, the small local disclosure component (not a reusable popover framework; no new dependency).
- `src/i18n/translations.common.js` — 4 new keys × 2 languages (`weatherSourceInfoLabel`, `weatherSourceInfoHeading`, `weatherSourceInfoBody`, `weatherSourceInfoLink`), added beside the existing `weatherNearbyHint`/`weatherNearbyTooltip` keys; nothing else in this very large file touched.
- `src/components/WeatherSourceInfo.test.jsx` — **new**, focused component tests.
- `src/components/Toolbar.weatherSourceInfo.test.jsx` — **new**, Toolbar-level wiring tests (year-round presence, winter-badge coexistence, no stray analytics/callback firing).
- `tests/e2e/weather-source-info-ticket-472.spec.js` — **new**, the bounded real-Chromium flow.

No other file touched. No dependency added (confirmed `@testing-library/user-event` is **not** installed and was deliberately **not** added — see Tests below).

## Tests

**Component (jsdom, real merged IS/EN translations, never `t = k => k`):**
- `WeatherSourceInfo.test.jsx` (16 tests): closed-by-default state (real accessible name — not title-only — `aria-expanded=false`, no `aria-controls`, panel absent), mouse-click open/close (`aria-expanded`/`aria-controls` resolve to the real panel id while open, removed while closed), native-button-element assertion (focus stays on trigger after a click), the optional Open-Meteo link's href/target/rel/accessible label/new-tab description, the visible hint line is kept, key-parity (both languages have real distinct strings, no raw-key fallback), and two specific anti-regression tests: the body text no longer contains "slightly"/"örlítið" (Ripley's unsupported-claim finding) and doesn't claim instant/live forecasting (only negates it).
- `Toolbar.weatherSourceInfo.test.jsx` (12 tests, ×2 languages): summer shows the hint+trigger but not the winter badge; winter shows both; opening the panel in winter doesn't remove/alter the badge; toggling fires **no** `trackEvent` call and doesn't touch `onUseMyLocation`/`onSelectSite`.
- Full existing `Toolbar.test.jsx` (hero/analytics), `Toolbar.a11yControls.test.jsx`, `Toolbar.logout.test.jsx`, and `CampsitePicker.test.jsx`/`.focusReturn.test.jsx`/`.closedStatusName.test.jsx` (shared-picker regression, since the hero column's layout ancestry was touched) rerun **unmodified** — all pass, confirming no weakened or altered existing assertion.

**Real native keyboard/touch activation is NOT duplicated in jsdom:** jsdom does not implement a native `<button>`'s default `Enter`/`Space` keydown-activation behavior without `@testing-library/user-event`, which is **not an existing dependency** of this repo and this bounded task may not add one. That activation is instead demonstrated in the real-Chromium flow below, which is the authoritative evidence for it.

**Real Chromium (Playwright, `tests/e2e/weather-source-info-ticket-472.spec.js`, 5 tests, stubbed same-origin APIs/tiles/fonts/Sentry/analytics, synthetic site only, zero unexpected requests in every test):**
1. IS phone 375, winter-pinned (`page.clock.setFixedTime`, per the review clarification): a real **touch tap** opens the panel (24×24+ hit-area assertion included); exact IS heading/body copy visible; the winter badge remains visible and its bounding box does not overlap the open panel's; the Settings toggle remains visible; no page horizontal overflow; a second tap closes the panel and removes it from the DOM.
2. EN desktop 1280, summer-pinned (no winter badge, confirming year-round presence in a non-winter month): a real **Tab** walk from the hero CTA button (a known, non-target, DOM-preceding anchor — never `.focus()` on the target itself) reaches the trigger within a bounded number of stops; the shared `.focus-ring` box-shadow is present and its rect is fully inside the viewport (not clipped); `Enter` toggles the panel open, a second `Enter` toggles it closed (exactly once per press); focus remains on the trigger throughout.
3. EN phone 375 text fit (same fixture, cheap addition per the prompt): panel text stays inside its own box (Range-based containment, not just `toBeVisible`); no page overflow.
4. IS phone 375, text-only 200%-simulation (the established #475 method): the panel's own body paragraph's computed font-size genuinely doubles (`text-xs`, a rem-based class, exactly as intended); the panel's and visible text's own painted extent stay mutually contained. **Fixed a real defect found by this check** (see below). No fixed-px exceptions exist in this panel (unlike #475's caption/badge) — heading and body both use rem-based Tailwind classes. Real browser zoom and actual phone text-size settings remain explicitly unverified — labeled as simulation only, not repeated as a full resize audit.
5. Winter badge spacing measurement, described above.

**Genuine defect found and fixed during this lot's own RED-first verification:** the panel's initial width used `max-w-xs` (a **rem**-based Tailwind class, `20rem`). At the 200%-simulation root font-size, that value doubles to `640px` — wider than a 375px phone viewport — which would make the panel itself (not just unbroken text within it) overflow on a very large root font-size. Fixed by changing the class to `max-w-[min(20rem,90vw)]`, which caps the panel at 90% of the real viewport width regardless of root font-size scaling, matching the #475 lot's own established vw-based fix pattern for this class of defect. This was caught by the required simulation check before being shipped, not discovered after.

**Test-authoring correction made while writing the above:** a first version of the "text stays contained" check used a `Range` over the panel's entire DOM subtree, which incorrectly included the link's **sr-only** "(Opens in a new tab)" text. `.sr-only`'s own CSS (`white-space:nowrap; width:1px;height:1px;overflow:hidden;position:absolute`, confirmed by reading the built CSS) still lays the text out at its full unwrapped width internally before clipping it from paint — so a `Range` spanning it reports a wide rect that is never actually visible, a measurement artifact, not a real overflow. Fixed by measuring only the heading, body, and the link's own visible text node, excluding the sr-only descendant — the same "don't geometrically require screen-reader-only labels to paint" rule this project's own earlier #475 lots already established.

## Lint / build

- `npx eslint` on every touched/added file: **clean.**
- `npm run build`: **succeeds** (same pre-existing >500kB main-chunk warning, unrelated).
- No full weather/geometry coverage, no accessibility scanner/reader audit run (the standing #470 waiver applies); no WCAG/full-safety compliance claimed.

## Scope discipline

No change to forecast/API/auth/provider/cache/scoring/ranking/recommendation/caution/access/checkout/analytics/GA4 logic. No new dependency (confirmed `@testing-library/user-event` deliberately not added). No entitlement/plan code touched. No generalization to any other info icon or page. No GPS/device-location copy or value exposed (copy says "the selected campsite's location", never "your location"/"your exact location"). Agent browser emulation (Chromium via Playwright, viewport/root-font simulation) is distinct from real device/browser zoom acceptance, which remains the owner's to verify, as with every prior bounded lot this session.

Agent-effort estimate: one focused session (read-first source audit, component + Toolbar-level jsdom tests, one real-Chromium flow including a RED-first defect catch and fix). Human time: unknown, not tracked.

## Handoff

No Git stage/commit/push/deploy/stash/reset/checkout/restore performed (only read-only `grep`/file reads). No production/config/live API/SQL/credential change. No external writes, messages, issue closure, or subagents. CC_COMPLETE. Next: Jonesy's `ticket-472/result-review.md`, then Ripley's final assessment — first result round of this deliverable; review-loop checkpoint applies before any third round. Owner controls Git, real-device/production acceptance, and #472 closure.
