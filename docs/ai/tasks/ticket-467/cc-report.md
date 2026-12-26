# #467 — CC report

Executed per `docs/ai/tasks/ticket-467/approved-prompt-v1.md` (Jonesy-approved, binding clarifications C1–C5). Scope: check mobile/keyboard "Best sites" (Top5Leaderboard) selection and fix only a demonstrated deviation, with ranking/scoring/recommendations unchanged.

## Step 1 — real-Chromium bounded check (before any edit)

New spec: `tests/e2e/map-best-sites-selection-ticket-467.spec.js` (6 tests, real app/Leaflet/react-leaflet-cluster, never mocked; stubbed same-origin `/api/me`, `/api/campsites`, `/api/forecast`, and valid 256×256 PNG tiles for every used OSM host; analytics/fonts/Vercel scripts blocked; any other non-same-origin request is recorded and asserted empty — no live network egress). Five fixture sites with a real, distinct per-site score produced by the actual scoring pipeline (`useLeaderboardScores` → `scoreSiteDay`), never an injected score — verified by hand against `basePointsFromTemp`/`windPenaltyPoints` to land in different threshold buckets (an earlier draft accidentally tied two sites into the same bucket, which was decided only by async fetch-completion order — caught and corrected before relying on it; see C5 note in the spec file). The fixture's actual rendered order is asserted in a dedicated test before any other test treats it as a given.

Run against the **pre-fix** code:

- **ISphone touch** (`isMobile:true, hasTouch:true`, 375px, `tap()`): select a non-rank-1 unlocked site, switch, reselect, background-rerender stability, fast back-to-back switching, locked-rows-inert, Pro's 5 visible rows — **all already worked correctly**. `lastSite`/selected banner stayed correctly synchronized through every sequence; exactly one `weekly_ranking_site_clicked` + one `onSelectSite` per real activation; locked rows fired nothing.
- **ENphone keyboard** (real Chromium, `page.keyboard.press("Enter"/"Space")`, never jsdom): **demonstrated failure** — the ranked `<tr>` had no focusable/native control at all (no `<button>`, no `tabindex`, no key handler). Logged directly from the test: `Row 0 exposes a native button role: false`. Tab/Enter/Space could not select any site. This is the one deviation this task fixes, exactly the case the approved prompt names as "a row unreachable by Tab/Enter/Space is a valid demonstrated #467 accessibility failure even if tap already works."
- **C3 (scroll-mt measurement)** — measured at 375px after a real ranking selection's `scrollIntoView({block:"start"})`: sticky header bottom = 109px, map-anchor top = 280–307px (varies slightly run-to-run with timing, always well clear). **Not hidden/clipped.** Per C3's own instruction ("if it is not hidden, make no scroll change"), **no scroll-mt change was made**.
- **C4 (focus/disclosure observations, recorded not engineered)**:
  - After keyboard-expanding the ranking (Enter on the "Sjá fleiri staði"/"See more campsites" button, which then unmounts), the very next Tab landed on the panel's own "Hide list" button — a sensible, in-context control, not lost to the top of the page. No fix needed/made for this.
  - After Enter-selecting a row (which scrolls the viewport to the map), focus stayed on the now off-screen row button; the next Tab did not itself trigger any further scroll in this run. Recorded as a limitation, not fixed — no focus manager was added.
- Step 1.3 of the approved prompt ("gate A/B forecast completion to exercise a rapid switch while an earlier request is pending") — **architecturally not reproducible from this entry point**: `useTop5Campsites` only lists a site once `useLeaderboardScores` already has a `scoresById` entry for it (i.e. its forecast has already resolved and been cached via the shared `forecastCache`). A ranked row is never clickable before its own forecast request has already completed, so the "pending forecast" window the prompt describes closes before the UI ever exposes a selectable row for that site. Confirmed by reading `src/hooks/useTop5Campsites.js`, `src/hooks/useLeaderboardScores.js`, and `src/lib/forecastCache.js` (module-singleton in-memory cache, no reset hook reachable from a test). The existing stale-response guard (`useForecast`'s own per-effect `aborted` flag, re-armed on every lat/lon change) is untouched and was not redesigned. The spec instead proves the realistic version of this concern — two fast, back-to-back selections of already-available sites settle on the second one, never a mix.

## Step 2 — minimal correction

**File changed:** `src/components/Top5Leaderboard.jsx` (+20/-1 lines). The site-name `<span>` inside each visible ranked row's cell is replaced with a native `<button type="button">` wrapping the same text, reusing the existing `focus-ring` CSS utility and the existing `selectOnMap` translation key as its `title` hint. The button has **no own `onClick`** — its native click (from mouse, tap, or the browser's own Enter/Space activation) bubbles to the unchanged `<tr>` handler, so C1's "one action, one callback, one event, whichever way it is activated" holds structurally, not just by assertion. The button's accessible name is its own visible text — the site name itself — so label-in-name (C2) is satisfied trivially; the `selectOnMap` hint is attached separately via `title`, never folded into the name. Locked rows are untouched (still plain non-interactive `<tr>`s — no button, nothing to Tab into, matching C1/C2's "locked rows stay non-focusable and fire nothing").

No change to `src/App.jsx`, `handleSelectSite`, `mapAnchorRef`, `LazyMap.jsx`, `MapView.jsx`, scoring/ranking/entitlement code, or the `weekly_ranking_site_clicked` event schema.

Re-ran the full Step 1 spec against the fixed code: all 6 tests pass, including the keyboard test now exercising `firstRowButton.focus()` + real `Enter`/`Space` key presses (one real `weekly_ranking_site_clicked` each) and confirming locked rows still expose zero buttons.

## Tests

- `tests/e2e/map-best-sites-selection-ticket-467.spec.js` — 6/6 pass (real Chromium): IS desktop order/tier reference, ISphone touch full selection sequence, ISphone touch fast back-to-back switch, ISphone touch C3 scroll measurement, ENphone keyboard C1–C4, Pro 5-visible-rows.
- `src/components/Top5Leaderboard.analytics.test.jsx` — added a new describe block (4 tests: native button + accessible name, `title` hint, exactly-once click→event→callback bubbling via `fireEvent.click` — jsdom `keyDown` is explicitly NOT used as proof of native key activation, per the acceptance criteria; that proof is the real-Chromium spec above — and locked rows expose zero buttons). All existing tests in this file (analytics, CTA copy, disclosure) pass unmodified. File total: 19/19 pass (was 15).
- Full relevant regression run: `npx vitest run src/components/Top5Leaderboard.analytics.test.jsx src/App.weatherFinderSelection.test.jsx src/MapView.test.jsx src/MapView.scoringAvailability.test.jsx src/App.affiliateHolder.test.jsx src/App.affiliateHolder.inPlaceNavigation.test.jsx src/App.northernLightsHomepageCheckout.test.jsx src/App.northernLightsAnchor.test.jsx src/App.weatherVoiceIntegration.test.jsx src/App.logoutWiring.test.jsx` → 10 files, 83/83 pass.
- `npx eslint src/components/Top5Leaderboard.jsx src/components/Top5Leaderboard.analytics.test.jsx tests/e2e/map-best-sites-selection-ticket-467.spec.js` → clean.
- `npm run build` → succeeds (pre-existing large-chunk warning only, unrelated to this change).

## Evidence

`docs/ai/tasks/ticket-467/evidence/en-phone-focused-row-button.png` — after-fix screenshot of the focused, keyboard-reachable row button on EN phone. The pre-fix "before" state is an *absence* of a control (no button existed to screenshot meaningfully) — its evidence is the test's own logged assertion result, `Row 0 exposes a native button role: false`, captured from the real-Chromium run against the unmodified code before Step 2's edit.

## Preserved boundaries

No change to `scoring.js`, `forecastNormalize.js`, ranking sort/tie-break, candidate selection, `useTop5Campsites`/`useLeaderboardScores` algorithms, Free3/Pro5 display limits, entitlement rules, pricing/checkout, the `weekly_ranking_site_clicked` event schema/fields/timing, or any storage key. `handleSelectSite`/`mapAnchorRef` in `App.jsx` are untouched (shared by WeatherFinder, RoutePlannerCard, PageHeader, and the map — none of them were touched). No `server_data` import into the browser, no new dependency, no Git writes.

## Limitations

- C4's two focus/disclosure observations above are recorded, not engineered against — no focus manager was added. A real screen reader was not exercised; this remains explicitly unverified, as instructed.
- The Step 1.3 rapid-switch-mid-pending scenario is architecturally unreproducible from the Top5Leaderboard entry point (explained above) — this is a property of the existing design (a site must already be scored to be listed), not a gap this task leaves open.
- Only Chromium was exercised (ISphone touch, ENphone keyboard, IS desktop reference). No other engine/device matrix, per scope.

## Work-hour note (Rannís)

Retrospective agent-effort estimate only, not a logged timer: roughly 2.5–3 agent-hours for this round (read-first audit, Step 1 real-browser investigation including one fixture-design correction, the minimal Step 2 fix, focused component tests, and this report). Human/owner review time is not tracked here and unknown. This is not a payroll or grant-accounting record, and no such system was written to.
