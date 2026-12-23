# #466 — reproduce and fix campsite map/popup flicker

## Ripley prompt v1 — Jonesy review pending

PROMPT_REVIEW, not an execution prompt. Jonesy reviews and appends APPROVED/REVISE, without implementing. CC executes only a later approved-prompt-vN referenced by CURRENT at READY_FOR_CC.

### Authority and minimum outcome

Owner approved this priority lot: reproduce the campsite map/popup flicker, then fix its demonstrated cause, with **unchanged scoring and recommendations**. [#466](https://github.com/robertmarvin72/icelandic-weather/issues/466) requires stable map selection/information through selection, dismissal and switching between sites on desktop and phone. Its gate is satisfied: owner reports #526 committed/pushed, production/phone/IS/EN accepted and allowed closure; #505 is parked for its scheduled observation window. No automated issue changes.

This is the existing **homepage campsite map**, not the new #526 endpoint picker, route-result map or Fjallabak map. Existing homepage map/list are the entrypoints. No redesign, new map library, generalized map-state framework or forecast/scoring overhaul.

### Read current code first

Read AGENTS.md, CLAUDE.md relevant map/lazy/scoring/forecast contracts, docs/ai/README.md/CURRENT.md, live #466 (Excel19 is contextual source, not proof that today's code still fails). Inspect:

- src/MapView.jsx: FlyTo effect/position dependency, MapContainer/TileLayer failure state, weather-mode forecastById/loadingById/errorById, loadForecast, selectedSite, scorePinIcon, MarkerClusterGroup, Marker icon/event handlers and Popup rendering.
- src/components/LazyMap.jsx: IntersectionObserver mount and lazy-import behavior; do not replace lazy-loading with eager Leaflet imports.
- src/App.jsx: siteId/lastSite selection, handleSelectSite's scroll action vs map's inline onSelect→setSiteId, siteList and selectedId props passed to LazyMap, current forecast and comparison consumers. Follow actual hooks/imports for selected-site persistence and list identity as necessary.
- src/MapView.test.jsx, src/MapView.scoringAvailability.test.jsx, existing relevant App selection/marker tests; current Playwright patterns/config and fixture response contracts before mocking. Shared aurora-mode callers of MapView are a regression boundary.

Read-only findings by Ripley (hypotheses only): FlyTo currently depends on position while called with a newly allocated [lat,lon] array; Marker icons and event-handler objects are regenerated while forecast states update. These could cause repeat movement/icon/popup lifecycle effects, but are **not a demonstrated cause**. Do not memoize/refactor broadly just because these lines look suspicious.

### Step 1 — minimal reproduction before edits

Run a local real-Chromium check using the real lazy map, Leaflet and installed cluster plugin (do not replace these with mocks for the reproduction). Stub same-origin data/forecast/session APIs using shapes the current hooks consume; block/stub analytics and **all OSM tile subdomains** with local fake tile responses. No live weather/provider/GA4/payment calls or automated live-tile pan/zoom. Do not read secrets/.env values or change production/configuration.

Use a small realistic fixture containing at least two campsite IDs with distinct names/coordinates and a stable complete forecast. Trace the smallest interaction:

1. Reach the homepage map normally (trigger lazy visibility), select campsite A and open its popup.
2. Let delayed forecast completions for A and another campsite resolve, trigger a parent rerender with the same selected ID/coordinates (as the actual caller can), and observe whether the popup closes/reopens or the map moves again without intent.
3. Switch A→B, then deliberately dismiss the popup using its close control or background; pan/zoom and ensure dismissal is not overridden by a routine update. A fresh intentional selection may reopen it; do not implement permanent forced-open behavior.
4. Run the same essential select/switch/dismiss sequence at phone width. Check a clustered-site case if clustering is necessary for the reproduction, not an exhaustive cluster matrix.

Record short precise steps, before evidence and which observed event causes the unwanted close/reopen/movement (e.g. popupopen/popupclose or movement events correlated with the same selection and forecast completion). Temporary test-only instrumentation is fine; no permanent debug/event telemetry. A timeout/assertion failure without the observed lifecycle is not proof of flicker. Never inspect hidden runtime state instead of the visible behavior.

If the issue is already fixed/cannot be reproduced after these bounded cases: stop production edits, report the actual exercised cases and limitation. Do not invent a cause, create speculative refactors or spend another broad investigation cycle. Return a no-change finding for owner/Ripley assessment; absence of reproduction is not an assertion of universal correctness.

### Step 2 — smallest demonstrated correction

Only after a concrete reproduction, fix the responsible lifecycle/selection interaction in MapView or its immediate LazyMap/App wiring as needed. Keep public component contracts where practical; small local refs/stable coordinate dependencies/selection guards are allowed only if they address the demonstrated trigger. Do not key-remount the whole map or permanently reopen popups on every render to hide the symptom.

Acceptance:

- One intentional marker selection keeps that campsite's popup and selected ID/name synchronized while data loads/finishes and unrelated rerenders occur. Switching to B displays B's own content, never A's late result as B's. Loading/error/real missing-data presentation remains honest.
- Explicit close/background dismissal stays closed through ordinary forecast or parent updates; no unrequested reopening. A subsequent user selection remains usable. Selection indication may remain after closing the popup if that is the current contract; do not silently clear lastSite solely to close a popup.
- No repeated flyTo/recenter for unchanged selected ID/coordinates. Genuine site changes preserve existing intentional movement, and user pan/zoom remains under user control afterwards. Do not implement #447's new zoom/selection UX or #467's list-flow redesign.
- Keep current cluster support, selected-marker treatment, lazy mounting, map failure fallback, theme/language behavior and other map consumers intact. Aurora mode continues to use supplied bands and never fetch/score generic weather. No route/Fjallabak map edits.

### Strict data and decision boundaries

Do not change scoreSiteDay, normalizeDailyToScoreInput, score thresholds/colors/labels, forecast completeness/null handling, number of forecast days, caching/TTL/provider selection, site-list Free/Pro limits or entitlement rules. Do not replace popup scoring with a different ranking source. No changes to candidate selection, radius, comparison, stay/move/consider, recommendations, analytics, checkout or storage-key semantics. Existing async identity checks may be corrected only if the reproduced popup bug requires them; preserve the existing fetch/cache contract.

No server_data imports into the frontend or new dependencies. If the proven cause requires altered shared forecast/scoring/entitlement behavior beyond UI lifecycle, stop with a concrete explanation before doing that work. Likewise, report unrelated defects without fixing them. No blanket memoization, backend work, provider/tile-policy migration or accessibility redesign bundled into this lot.

### Focused verification and reporting

1. Retain a regression test that reproduces the pre-fix sequence and fails without the fix. Use actual Leaflet/cluster Chromium proof for popup stability; existing jsdom mocks render popups unconditionally and cannot alone prove real popup lifecycle correctness. Add the smallest unit test for a new local state branch if helpful, not mirrored implementation tests.
2. Re-run that exact real-browser sequence after the fix on **ISdesktop and ENphone**, with stubbed tiles/APIs, verifying selection A→B, delayed update/same-selection rerender, intentional close and pan/zoom. Keep one short trace/video or before/after screenshots plus lifecycle assertions; screenshots alone cannot prove absence of transient flicker. No four-way matrix or extra browser engines required. Mention real-device/screen-reader checks as unverified if not performed.
3. Run affected MapView tests (including scoringAvailability and aurora fetch-suppression), relevant App selection tests if wiring changed, lint touched files and build. Broaden only for a concrete regression. Do not use old green tests to claim new behavior; preserve their assertion strength. Do not run live-network/backend geometry suites for this task.
4. Write docs/ai/tasks/ticket-466/cc-report.md: exact reproduction or no-reproduction result, root cause/evidence, smallest diff and why it fixes that cause, commands/results, evidence paths, unchanged decision/data boundaries and limitations. Before/after evidence in docs/ai/tasks/ticket-466/evidence/. Do not claim full-suite/production verification without doing it.
5. Issue requests Rannís work-hour recording. In the report record actual session work duration if available, otherwise a clearly labelled retrospective estimate with basis and separate human/agent attribution; do not fabricate exact hours, payroll eligibility or an owner timesheet. No Drive/payroll writes or new time-tracking framework. This documentation does not authorize grant-accounting changes.

### Stop and workflow

Once the demonstrated bug is fixed and these checks pass, stop. If no bug reproduces, stop with evidence rather than adding speculative changes. Optional hardening is not a blocker. No stage/commit/push/deploy/stash/reset/checkout/restore, external messages, GitHub/Drive/settings writes, secrets or live analytics calls. Read-only Git inspection and scratch copies allowed; preserve owner work.

After a later approved prompt: set CURRENT CC_IN_PROGRESS before execution, write cc-report.md and set CC_COMPLETE. Jonesy result-review.md at docs/ai/tasks/ticket-466/result-review.md; Ripley final follows. No issue closure, new follow-up ticket or third automatic review loop. #505 comparison window and prior #526 evidence remain untouched.

## Jonesy review v1

**Verdict: APPROVED with binding clarifications C1–C5.** The prompt is correctly shaped for a ticket whose current cause is unproven: reproduce first in real Chromium with real Leaflet + cluster, fix only a demonstrated cause, otherwise stop with a no-change finding. Scoring, forecast, entitlement and aurora boundaries are drawn where they should be. No implementation was done in this review.

### Verified against source

- `MapView.jsx` line 359: `{selectedSite && <FlyTo position={[selectedSite.lat, selectedSite.lon]} />}` allocates a **new array on every MapView render**; `FlyTo`'s effect is `[position, map]` → `map.flyTo(position, 8, {duration: 1.2})`, so while a site is selected every re-render (each `setForecastById`/`setLoadingById`/`setErrorById` of up to 120 preloads, tile events, parent rerender) re-runs the effect. Ripley's first hypothesis is code-accurate.
- `scorePinIcon(...)` builds a **new `L.divIcon` for every marker on every render** and `eventHandlers` is a new object each time; react-leaflet calls `marker.setIcon` when the icon identity changes, so every marker's DOM is replaced per render. Second hypothesis is code-accurate. Neither is shown to be *the* cause yet — the prompt is right not to assume it.
- `LazyMap` mounts `MapView` via IntersectionObserver (200px margin) behind a lazy import; `App.jsx:602–605` passes `campsites={siteList}`, `selectedId={siteId}` and an inline `onSelect={(id) => setSiteId(id)}` (a new function each App render). `siteId` is `useLocalStorageState("lastSite")`.
- Forecasts come from same-origin `/api/forecast` via `forecastCache` (30-min cache, in-flight coalescing) — so "stub same-origin APIs" is sufficient; no cross-origin weather host needs to be reached. Tiles are `https://{s}.tile.openstreetmap.org/...` (subdomain form).
- `main.jsx` wraps the app in `<StrictMode>`; `playwright.config.js` runs the **dev server** (`npm run dev`) on :5173 with one desktop Chromium project and `retries: 0` locally.

### Binding clarifications

**C1 — stub tiles and the network so the map-failure overlay cannot contaminate the result.** `MapView` shows a full-cover `mapFailed` overlay if tiles error (after 5 s) or the map is not ready; a blocked/aborted tile route would therefore change popup behavior for the wrong reason. Fulfil every `*.tile.openstreetmap.org` request (all of `a/b/c`) with a **valid 256×256 PNG** (so `tileload` fires), and route-abort *and record* every other non-same-origin request; the test fails if any external request was attempted. Gate the `/api/forecast` stubs with explicit release promises (per site) rather than sleeps, so "delayed completion of A and another site" is deterministic.

**C2 — causal evidence per production change, and DOM-level lifecycle observations.**
- Observe lifecycle through visible/DOM behavior (e.g. `MutationObserver` on the popup and marker panes: popup node removed/re-added, marker icon elements replaced, map pane transform changing without a user action), optionally plus temporary test-only instrumentation of Leaflet calls (`flyTo`, `setIcon`, `popupopen`/`popupclose`). Count events **after the forecast-completion/rerender trigger**, not only "popup eventually visible".
- For **each** production hunk CC keeps (FlyTo dependency, icon stabilisation, handler stabilisation, anything else), show on a scratch copy that reverting only that hunk makes the retained regression test fail (or is not needed → drop that hunk). That keeps the fix to the demonstrated cause and prevents bundled "while I'm here" memoization, which the prompt already forbids.

**C3 — do not treat dev-only StrictMode effects as the bug.** The app runs in StrictMode and the e2e config uses the dev server, which double-invokes effects on **mount**. Classify every observed event as mount-time or post-mount and base the root cause only on post-mount events tied to a selection/forecast/parent-rerender trigger. If the symptom reproduces only through mount-time double effects, report that as a dev-only artefact (no production fix) and run the same sequence once against `npm run build` + `vite preview` before concluding either way.

**C4 — phone case must exercise touch.** Run the phone sequence with a touch context (`isMobile: true`, `hasTouch: true`, 375-wide-class viewport) and `tap()`, not mouse `click()`, so Leaflet's tap→click path and popup autoPan/close-on-tap-elsewhere are the real ones; mouse clicks at a narrow width are not the phone case. Keep the stated scope (IS desktop + EN phone, no matrix; real-device/screen-reader checks reported as unverified).

**C5 — guard the shared consumers while stabilising.** If the fix stabilises icons/handlers, keep the rendered icon HTML, `zIndexOffset`, selected-marker treatment and `iconCreateFunction` output byte-identical (existing `MapView.test`/`scoringAvailability` assertions must pass unchanged, and aurora mode must still not fetch). A new "intentional re-centre" rule must not be introduced: after the fix, an unchanged selected ID/coordinates must not re-fly, while a changed selected ID still flies as today.

### Not changed

Everything else stands as written, including the no-reproduction stop, the Rannís time-note rule (labelled estimate, no fabricated hours, no Drive/payroll writes), no Git/stage/commit/push, no `.env`, no live provider/tile/GA4 calls, and "stop once the demonstrated bug is fixed". This is review round 1 of #466.

Segðu Ripley: „Jonesy búinn að reviewa prompt“
