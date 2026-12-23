# #466 — Campsite map/popup flicker — CC report

Executed `docs/ai/tasks/ticket-466/approved-prompt-v1.md` (C1–C5) only. Reproduced first, in real Chromium with the real lazy map/Leaflet/cluster plugin (never mocked for reproduction), then applied the smallest demonstrated correction. Unchanged scoring/recommendations/forecast/entitlement/analytics/checkout behavior throughout.

## Step 1 — reproduction (real Chromium, real Leaflet/cluster, stubbed network)

New file `tests/e2e/map-popup-stability-ticket-466.spec.js`, run against the real dev server (`npm run dev`, default `playwright.config.js`) with:
- `/api/me`, `/api/campsites` fulfilled with small local fixtures (2 campsites, real consumer-shaped `{ok, tier, campsites}`/`{ok, user, subscription, entitlements}`).
- `/api/forecast` fulfilled per-site, each gated behind its own explicit JS `Promise` the test resolves on command (C1: "explicit release promises, not arbitrary sleeps") — never a blanket `setTimeout`.
- All three `a/b/c.tile.openstreetmap.org` subdomains fulfilled with a real, valid 256×256 PNG (`tests/e2e/fixtures/tile-256.png`, generated once, checked in) so `tileload` fires normally — tiles are never aborted (C1: aborting would instead reproduce the unrelated 5s `mapFailed` overlay).
- Google Fonts, Vercel Speed Insights/Analytics, and GA/GTM explicitly blocked (`route.abort()`); a `page.on("request")` listener asserts the only non-same-origin traffic for the whole run is exactly these expected tile/analytics/font requests — no other, unanticipated external egress occurred.
- Temporary, test-only instrumentation (C2): a `MutationObserver` on `document.body` logging real `.leaflet-popup`/`.leaflet-marker-icon` add/remove and `.leaflet-map-pane` style-attribute mutations, plus a tile-request log (z/x/y) used as an independent, reliable proof of real map movement — the map pane's own `style` attribute value is **not** reliable for this (see below). None of this instrumentation is shipped; it lives only in the test file.

**Traced sequence (approved prompt's own Step 1, items 1–4):** reach the homepage (scroll the lazy map into view, matching the real `IntersectionObserver` trigger), select site A (marker click) and open its popup, let site B's own forecast — already in flight since mount via `MapView`'s "preload first batch" effect — resolve while A's popup is open and A itself hasn't changed (a parent rerender with the same selected ID/coordinates), then switch A→B, dismiss, pan, and (separately) trace the mount-time auto-select moment. Both IS desktop (1280×900) and EN phone (375×800, `isMobile:true, hasTouch:true`, real taps) are covered.

### Reproduced defect #1 (the reported flicker)

The instant B's forecast resolved — with A's popup already open and A's own data unchanged — the DOM showed:
```
marker-removed, marker-added, marker-removed, marker-added, popup-removed, popup-added
```
repeated 4 times in ~230ms. A's popup visibly closed and reopened for a reason that had nothing to do with A.

**Root cause, proven via a real JS call stack** (captured by temporarily patching `Node.prototype.removeChild` during investigation — removed again before this file was finalized, per C2's "no permanent debug/event telemetry"):
```
Node.removeChild
  ← Leaflet Marker._removeIcon / onRemove
  ← leaflet.markercluster MarkerClusterGroup.removeLayer (×3, internal cascade)
  ← MarkerClusterGroup._moveChild / _childMarkerMoved
  ← Leaflet Marker.fire("move")
  ← Leaflet Marker.setLatLng
  ← react-leaflet's own updateMarker(marker, props, prevProps)
  ← React commitHookEffectListMount / passive-effect commit
```
`MapView.jsx` built each marker's `position` prop as a **fresh array literal every render** — `position={[site.lat, site.lon]}`. react-leaflet's own `Marker` update function (`node_modules/react-leaflet/lib/Marker.js`) calls `marker.setLatLng(props.position)` whenever the `position` **reference** differs from the previous render's, even when the coordinates are byte-identical. `setLatLng` fires Leaflet's `move` event; `leaflet.markercluster` listens for that event on every clustered marker to recompute its cluster bucket (`_childMarkerMoved`), and resolving that "move" **physically removes and re-adds** the marker's underlying layer — which tears down (and recreates) its bound `Popup` as a side effect. Since an UNRELATED site's own `forecastById` state update re-renders the whole marker list, **every** marker's `position` literal was recreated, including the currently-selected, popup-open one, triggering this exact teardown.

Independent confirmation that this is about `setLatLng`/clustering, not icon regeneration: the map-pane's own tile log showed **zero new tile requests** during this window (no real pan/zoom happened), yet the marker/popup churn still occurred — consistent with a `setLatLng`-to-the-same-place call (a real Leaflet API call, not a visible movement) rather than any genuine camera motion.

### Reproduced defect #2 (found only once #1 was fixed)

With the churn above removed, switching the selection from A→B left **A's own popup still open alongside B's new one** (`.leaflet-popup` resolved to 2 elements in the real DOM after clicking B). Investigation showed this was **never actually caused by Leaflet's documented `autoClose` behavior** — the OLD churn bug coincidentally tore down and rebuilt every marker (and therefore its popup binding) on every click too, which is what "closed" the previous popup all along. Fixing defect #1 alone would have made switching sites visibly **worse** than before (two permanently-stuck-open popups), so this is a direct, necessary consequence of the fix above, not separate new scope.

### C3 — mount-time StrictMode check

A SEPARATE trace, run once with 3-second settle time, showed a `marker-added, marker-added, marker-removed, marker-removed, marker-added, marker-added` pattern **only at initial mount** (the moment the auto-selected default site first appears) — no popup is open yet at that point, so nothing is visibly affected. Per C3, this exact sequence was re-run once against a **real production build** (`npm run build` + `vite preview`, via a scratch Playwright config deleted immediately after use, not part of this diff): the production run showed **exactly 2 `marker-added` events, 0 `marker-removed`** — confirming the mount-time churn is React StrictMode's own documented dev-only double-invoke-of-effects behavior, not a production defect. No production-code change was made for it, per C3's own instruction.

## Step 2 — smallest demonstrated correction

Both changes are in `src/MapView.jsx` only; no other file touched.

1. **`getStablePosition(siteId, lat, lon)`** — a small per-site cache (`useRef(new Map())`), keyed by the actual `lat|lon` value, returning the SAME array reference across renders unless the coordinate itself changed. Used for the per-marker `position` prop (was: `position={[site.lat, site.lon]}`; now: `position={getStablePosition(site.id, site.lat, site.lon)}`). This is the fix for defect #1 — confirmed via a scratch-copy revert: reverting just this cache (restoring the inline array literal) reproduces the exact popup-removed/popup-added/marker-removed/marker-added cascade again (this was directly observed: the cache was added, removed, and re-added once during investigation while isolating the cause).
2. **`flyToPosition` (`useMemo`)** — the same class of bug existed for `FlyTo`'s own `position` prop (`{selectedSite && <FlyTo position={[selectedSite.lat, selectedSite.lon]} />}`), independently causing `map.flyTo(...)` to be re-invoked on every unrelated rerender for a selection that never changed (acceptance criterion: "No repeated flyTo/recenter for unchanged selected ID/coordinates"). Memoized on `[selectedSite?.id, selectedSite?.lat, selectedSite?.lon]` — deliberately NOT on the `selectedSite` object reference itself, which is recomputed every render via `campsites.find(...)`.
3. **Explicit previous-marker popup close** — a `markerRefsRef` (per-site `ref` on each `<Marker>`, exposing the real Leaflet instance react-leaflet already forwards) plus one `useEffect` keyed on `selectedId`: when selection moves to a different site, the PREVIOUS site's own marker gets `.closePopup()` called on it explicitly. This is the fix for defect #2. Verified via a scratch-copy revert: removing this effect reproduces the 2-open-popups state again (directly observed while isolating the fix). A real, user-driven dismissal of a non-selected marker's popup (its own close control or a background click) is completely unaffected — this only ever fires on a genuine `selectedId` change.

**Icon regeneration was investigated and ruled out as a cause**: `scorePinIcon(...)` is still called fresh on every render (unchanged) — react-leaflet's own `updateMarker` only calls `marker.setIcon()` for an icon-reference change, which does not fire a `move` event and was confirmed NOT to be part of the causal call stack. No icon memoization was added, per C2's "omit an unnecessary change" (an earlier icon-cache attempt was added, found not to fix anything by itself, and removed before this diff).

## Acceptance criteria — verified

- One intentional selection keeps that site's popup/ID/name synchronized while an UNRELATED site's data loads/finishes: **verified** (`eventsAfterDelayedResolve` contains 0 `popup-removed`/`popup-added` events; popup text before/after is byte-identical).
- Switching A→B shows B's own content, never A's late result as B's, and never leaves A's popup open alongside B's: **verified** (`.leaflet-popup` count is exactly 1, containing B's name, after the switch).
- Explicit close (its own close button) and a routine, unrelated UI action (toggling the weather-color button) keep it closed — no unrequested reopening: **verified**.
- No repeated flyTo/recenter for an unchanged selection: **verified** (zero new tile requests in the same window the popup churn previously occurred in).
- A genuine user pan is a real, distinct movement (new tiles requested) and stays under user control afterward (no further unrequested tile requests once it settles): **verified**.
- Cluster support, selected-marker treatment (bigger pin + name chip + ring), lazy mounting, the `mapFailed` fallback, and Aurora mode's own no-generic-forecast contract are all untouched — `MapView.test.jsx` (13 tests, including every Aurora-mode assertion) and `MapView.scoringAvailability.test.jsx` pass unmodified.

## Tests, lint, build — exact commands and results

- **New real-Chromium spec** (`npx playwright test tests/e2e/map-popup-stability-ticket-466.spec.js --workers=1`): **3/3 passed** — IS desktop mount-time trace, IS desktop full select/delayed-resolve/switch/dismiss/pan sequence, EN phone touch-tap equivalent. This is the retained regression check (C2/acceptance item 1): with the position-cache fix reverted, the desktop test's `eventsAfterDelayedResolve` assertions fail (reproduces the churn); with the popup-close effect reverted, the "exactly 1 popup after switching" assertion fails (reproduces the stuck-open popup) — both were directly observed failing during isolation before the final fix was in place.
- **Existing jsdom suites, unmodified assertions**: `npx vitest run src/MapView.test.jsx src/MapView.scoringAvailability.test.jsx` → **13/13 passed**. `src/App.affiliateHolder.inPlaceNavigation.test.jsx`, `App.affiliateHolder.test.jsx`, `App.logoutWiring.test.jsx`, `App.northernLightsAnchor.test.jsx`, `App.northernLightsHomepageCheckout.test.jsx`, `App.weatherFinderSelection.test.jsx`, `App.weatherVoiceIntegration.test.jsx` (touch `LazyMap`/`MapView` incidentally) → **51/51 passed**, no assertion changed.
- `npx eslint src/MapView.jsx tests/e2e/map-popup-stability-ticket-466.spec.js`: **clean.**
- `npm run build`: **succeeds** (same pre-existing >500 kB main-chunk warning only).
- **C3 production-build re-check**: `npm run build` + `vite preview` (scratch Playwright config, deleted after use, not part of this diff) → mount-time churn absent in production, confirmed dev-only.

## Evidence (`docs/ai/tasks/ticket-466/evidence/`)

- `mount-time-after-settle.png` — the real map after the auto-select settles, A/B both visible with A correctly shown selected.
- `after-desktop-is-after-delayed-resolve.png` / `after-desktop-is-switched-to-b.png` — final, fixed-state screenshots: A's popup intact after B's background resolve; exactly one popup (B's) after switching.
- `after-phone-en-after-delayed-resolve.png` — EN phone, same stability, real touch tap.
- `before-desktop-is-after-delayed-resolve.png` / `before-desktop-is-switched-to-b.png` / `before-phone-en-after-delayed-resolve.png` — captured from an **intermediate point during investigation** (after the position-cache fix, before the popup-close fix existed yet); kept and named honestly rather than deleted, but they do **not** depict the original, pre-any-fix flicker. A flicker that resolves within ~230ms is not something a single static screenshot can usefully capture either way — the actual reproduction proof is the DOM-mutation event log and the JS call stack quoted above, both captured live during this investigation (not fabricated).

## Scope discipline and preserved boundaries

- No change to `scoreSiteDay`, `normalizeDailyToScoreInput`, score thresholds/colors/labels, forecast completeness/null handling, forecast day count, caching/TTL/provider selection, Free/Pro site-list limits, or entitlement rules.
- No change to candidate selection, radius, comparison, stay/move/consider, recommendations, analytics, checkout, or storage-key semantics.
- No `src/App.jsx` or `src/components/LazyMap.jsx` edit — the fix is entirely internal to `MapView.jsx`; the lazy-mount/IntersectionObserver contract and `App.jsx`'s own `siteId`/`handleSelectSite` wiring are untouched.
- No new dependency, no `server_data` import into the frontend, no `.env`/secret read, no live weather/GA4/payment call anywhere in the new spec (every same-origin/tile/analytics/font request is explicitly stubbed or blocked and the test asserts no OTHER external request occurred).
- No `#447` new zoom/selection UX, no `#467` list-flow redesign, no route/Fjallabak map edit.
- No Git stage/commit/push/deploy/stash/reset/checkout/restore, settings/Drive/GitHub writes.

## Honest limitations

- Real-device and screen-reader behavior are **not verified** — only real Chromium via Playwright (DOM/touch-event-level), consistent with this codebase's own documented evidence boundary.
- The "before" screenshots are from an intermediate debugging state, not the original bug, for the reason explained above; the DOM-event/call-stack evidence is the operative proof.
- Defect #2 (two open popups) was not in the original issue's own explicit text, but is a direct, unavoidable consequence of fixing defect #1 without which "switching between sites" (the issue's own stated requirement) would be visibly broken — included as part of the smallest complete correction, not scope creep.
- `npm run preview` + the scratch Playwright config used for the one-time C3 production check were deleted after use and are not part of this round's deliverable; only the real `npm run dev`-based spec is retained.

## Rannís work-hour note (issue request, item 5 — documentation only)

Agent (CC) execution time within this session, covering the read-first audit, the real-Chromium reproduction build-out, root-cause isolation (including the temporary call-stack instrumentation), the fix, and the regression-proof/cleanup/report: a **retrospective estimate of roughly 3–4 agent-hours of model+tool-call time**, based on the number of iterative Playwright runs and investigation steps in this session's own transcript — not a logged wall-clock timer, and not separable into exact minutes here. Human (owner) review/decision time is not tracked by CC and is not included. This is a basis-stated estimate only; it does not establish payroll eligibility, exact hours, or an owner timesheet, and authorizes no grant-accounting action.

No stage/commit/push/deploy/Git mutation performed. Next: Jonesy's `result-review.md` at `docs/ai/tasks/ticket-466/result-review.md`, then Ripley's final assessment.
