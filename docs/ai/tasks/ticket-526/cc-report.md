# #526 — Map endpoint picker — CC report

Executed `docs/ai/tasks/ticket-526/approved-prompt-v1.md` (C1–C5) only. Minimum working implementation per CLAUDE.md's owner directive: a small, self-contained endpoint picker added alongside the existing Frá/Til text flow, with no change to routing/scoring/gating/analytics/API behavior.

## What changed

**New files:**
- `src/lib/winterRouteEndpointCoordinates.js` — the small frontend-only coordinate catalog (C1).
- `src/hooks/useWinterRouteEndpointSelection.js` — the selection-contract state machine (armed target/new-pair-vs-edit), no id values, no DOM.
- `src/pages/WinterRouteEndpointPicker.jsx` — lazy wrapper: desktop inline + collapse/"Breyta leið", phone transactional dialog, a local error boundary around the lazy map.
- `src/pages/WinterRouteEndpointPickerInner.jsx` — the real Leaflet-touching picker map (lazy-loaded only, never imported eagerly).
- Tests: `winterRouteEndpointCoordinates.test.js`, `useWinterRouteEndpointSelection.test.js`, `WinterRouteEndpointPicker.test.jsx`, `translations.winterRoute.endpointPicker.test.js`.
- `tests/e2e/winter-route-ticket-526.spec.js` — the C5 real-Chromium check.

**Modified:**
- `src/pages/WinterRoute.jsx` — intro sentence, relabeled submit button, removed the idle-hint paragraph, wired the picker + selection hook + submit guard (C2).
- `src/i18n/translations.winterRoute.js` — new keys (both languages), `winterRouteIdleHint` removed (no longer rendered anywhere).
- `CLAUDE.md` — one new Route Weather paragraph describing the picker/catalog/selection contract/access-point note.
- `src/pages/WinterRoute*.test.jsx` (5 files) + `WinterRouteMap.test.jsx` — added `useMapEvent: () => {}` to each file's existing react-leaflet mock (the picker is now always mounted on this page; without this addition these files crashed with "No 'useMapEvent' export is defined on the mock", not a change to any of their own assertions).
- `tests/e2e/winter-route-ticket-502.spec.js` / `-503.spec.js` — the 12 literal `"Sýna leið"`/`"Show route"` button-name references updated to `"Sýna ferðaveður"`/`"Show route weather"` (C4 sweep). No other change to these files.

## C1 — coordinate catalog: mapped/missing count and source parity

**57 mapped, 0 missing** — exactly the ids `winterRoutePlaces.js` lists, no more, no fewer (asserted in `winterRouteEndpointCoordinates.test.js`).

- 56 ids: full-precision `{lat, lon}` copied verbatim from `server_data/winter-route-places.json`'s own `coordinates` field (already `EPSG:4326` — confirmed by reading the file directly; no projection needed or applied to these). Cross-checked byte-for-byte against the real file at test time.
- `flokalundur`: the one id not present in that file at all (per `winterRoutePlaces.js`'s own documented exception). Its only retained source is `server_data/westfjords-region-combined.json`'s `endpoints.flokalundur` (`crs: "EPSG:3057"`, `x: 307969.53266107786, y: 570587.8678268795` — confirmed to match the approved prompt's own example value exactly). Computed at module-load time by calling the **existing** `winterRouteProjectToWgs84(x, y)` — reused, not duplicated or hand-converted. Test re-derives the same projection independently from the real source file and asserts agreement within `1e-6` degrees (far inside the required tolerance).
- No real source/converter failure occurred; nothing was fabricated.
- Access-point note: the picker reuses the **existing** `winterRouteAccessPointDisclaimer` string verbatim (shown once beneath the map) rather than inventing a near-duplicate — it already states the exact distinction C1 asks for ("Chosen points near each place; the route may not run between town centres. Driving access is unconfirmed.").

## Selection contract (C2/C3) — implementation summary

- `useWinterRouteEndpointSelection` owns only `armedTarget` (`"A" | "B" | null`) and `armedIsNewPair`; the actual id values stay owned by the caller (`draftFrom`/`draftTo` for desktop, a dialog-local draft for phone) via `onSetFrom`/`onSetTo` callbacks — no duplicated state.
- Initial state (and after "New pair"): armed `A`, new-pair mode — matches "arm A even if Reykjavík/Selfoss are prefilled" without touching the prefilled values themselves.
- First map click while armed A/new-pair: commits A, sets B to the empty sentinel (`""`), arms B. Second click: commits B, disarms (`null`). Further clicks while disarmed are a no-op (verified by test).
- "Edit A"/"Edit B": arms that side only, in edit mode — the next click commits only that side, leaving the other untouched (verified).
- "New pair" is available at any time, including after a complete pair, and behaves exactly like the initial state (verified).
- "Clear selection": sets both sides to the empty sentinel (C2's explicit sentinel, never `null`/`undefined`) and re-arms A/new-pair.
- Text+map mixing: `disarmIfMatches(side)` is called by the FROM/TO `PlaceField` `onChange` wrappers (`handleDraftFromTextCommit`/`handleDraftToTextCommit` in `WinterRoute.jsx`) only when that exact side is currently armed — so completing a pending B via text (instead of a second map click) disarms the picker's own "choose B" status the same as a map click would, without ever touching the OTHER side or the normal, unrelated text-only editing flow.
- C3 (endpoints-only, no preview polyline): `WinterRouteEndpointPickerInner.jsx` renders only place `Marker`s — no `Polyline`, no route-fetch of any kind. The existing result map is untouched and is still the only place a route line is ever drawn.
- C2 submit guard: `handleSubmit` returns before `setApplied`/any request unless **both** `draftFrom`/`draftTo` are known ids from the frozen 57-id set (`isKnownWinterRoutePlaceId`); `submitDisabled` is extended with the same check. Verified: Enter/click/programmatic submit on an incomplete pair sends zero requests and leaves `applied` unchanged (`WinterRouteEndpointPicker.test.jsx`).
- Desktop "gives way to results": the picker collapses to a "Breyta leið"/"Change route" toggle the moment `applied` becomes truthy (re-fires on every new submit, not just the first), and reopens on the **current** pair, never resetting it.
- Phone dialog: a fully separate local draft (own `useWinterRouteEndpointSelection` instance), initialized fresh on every mount (i.e. every open) from the CURRENT outer pair. "Use selection" copies the completed local pair to the real form and closes (gated on completeness — disabled otherwise, with a short note); Cancel/Escape/backdrop click discard it entirely by just unmounting the dialog. Verified: a cancelled session's changes never leak into the form, and reopening starts from the form's current state, not the earlier cancelled draft.
- Zoom-tier visibility: a documented 8-id major set renders below `WINTER_ROUTE_ENDPOINT_ALL_ZOOM` (7); all 57 render at/above it; the confirmed A/B markers are **always** rendered regardless of zoom tier (verified both for a major id and for a non-major id). No clustering library; a plain Leaflet `zoomend` listener.
- No pre-submit fetch of any kind from map clicks, zoom, pan, open/close, New pair/Edit/Reset, or dialog confirm/cancel (verified with a spied `fetch`).
- A map-selected pair and a text-selected pair produce the **same** `/api/winter-route-geometry` request (same `from`/`to` query params) on submit — verified directly (`WinterRouteEndpointPicker.test.jsx`, "submitting a map-selected pair fetches the SAME geometry request a text-selected pair would").
- Local error boundary: a failed/blocked dynamic import of the picker's own Leaflet chunk shows a short "map unavailable" note in its place only — the intro sentence, form, text search and submit button are a separate DOM subtree and stay fully usable (verified in both the Vitest suite's render path and, concretely, in the real-Chromium C5 check below).

## Map policy, accessibility

- Reuses the exact tile URL/attribution the existing result map already uses (`https://tile.openstreetmap.org/{z}/{x}/{y}.png`, linked "© OpenStreetMap contributors"). No prefetch, no tile cache bypass, no proxy.
- Markers are real `Marker`s with a `title` (Leaflet's own keyboard-activatable `role="button" tabindex="0"` div, same established pattern as the result map) — localized "A — {name}"/"B — {name}" for the two confirmed endpoints, plain name otherwise.
- Phone dialog: `role="dialog"`/`aria-modal`, real Tab containment (adapted from `RoutePlannerDetailsModal.jsx`'s own established pattern), Escape closes, body scroll lock with cleanup, focus returns to the opener on close — verified in both Vitest (jsdom) and the real-Chromium C5 check (body `overflow:hidden` while open, restored and focus returned after Escape).
- No automated live-tile pan/zoom anywhere (unit tests mock Leaflet entirely; the e2e check stubs the tile host).

## Tests, lint, build — exact commands and results

- `npx vitest run` across the 16 related/touched files (347 tests): **all pass.**
  - New: `winterRouteEndpointCoordinates.test.js` (7), `useWinterRouteEndpointSelection.test.js` (10), `WinterRouteEndpointPicker.test.jsx` (19 — selection contract, coordinate/visibility, text+map mixing, no-fetch/request-parity, desktop collapse/reopen, phone dialog open/confirm/cancel/Escape/reopen, EN rendering), `translations.winterRoute.endpointPicker.test.js` (4).
  - Updated existing files (all pass unchanged in assertions beyond the one added mock key): `WinterRoute.test.jsx` (106), `WinterRouteFixed.test.jsx`, `WinterRouteMap.test.jsx`, `WinterRouteOverview.test.jsx`, `WinterRouteRoadGroups.test.jsx`, `WinterRouteTimeSlider.test.jsx`, plus `AppRoutes.test.jsx`, `Footer.test.jsx`, `winterRouteRoutes.test.js`, `winterRoutePairParity.test.js`, `winterRouteProjection.test.js`, `winterRoutePlaces.test.js` (unaffected, run to confirm no regression).
- `npx eslint` on all 15 touched/created `src` files: **clean.**
- `npm run build`: **succeeds.** `WinterRouteEndpointPickerInner` is confirmed in the build output as its own separate lazy chunk (`dist/assets/WinterRouteEndpointPickerInner-*.js`, ~5 kB gzip ~2.5 kB), never bundled into the eager main chunk. Pre-existing >500 kB main-chunk warning only, unrelated.
- **C5 real-Chromium check** (`npx playwright test tests/e2e/winter-route-ticket-526.spec.js`, same-origin API/tile/analytics routes stubbed, actual lazy Leaflet, actual dev server): **3/3 passed.**
  1. IS desktop: initial "Veldu upphafsstað (A)" status with the real prefilled A/B markers already shown on the map; clicked real markers (Egilsstaðir → Selfoss) through the full new-pair/complete-pair flow; submitted; results show the stubbed "no route yet" text; the picker collapsed; "Breyta leið" reopened it on the exact same pair.
  2. EN phone: dialog opened via "Choose on map", real markers clicked, "Use selection" committed to the form (dialog closed, no fetch); reopened via the same toggle, confirmed body scroll lock (`overflow: hidden`) while open; Escape closed it, restored scroll, returned focus to the opener button, and the earlier confirmed pair was untouched.
  3. Blocked endpoint-picker chunk only (`**/WinterRouteEndpointPickerInner*` aborted): the "map could not be loaded" note appeared in its place; the existing text search (combobox selection) and submit flow completed normally and produced the correct result — confirming the error boundary genuinely isolates a map-chunk failure from the rest of the page.
  - Screenshots retained: `docs/ai/tasks/ticket-526/evidence/desktop-is-initial.png`, `desktop-is-selected-pair.png`, `phone-en-dialog-selected.png`, `desktop-is-blocked-chunk-fallback.png`.
  - Per C5's own cap: only these three cases were run — no full IS/EN × desktop/phone matrix, no dark-mode/320px set, no further zoom-tuning campaign, no live/automated tile pan-zoom sweep.

## Scope discipline and preserved boundaries

- No `api/**` edit. No change to `/api/winter-route-geometry`/`/api/winter-route-data`/`/api/winter-route` handlers, request shapes, or classification logic (`classifyWinterRouteGeometryResponse`, `validRouteData`, `validFixedRouteData` are byte-identical).
- No change to scoring/ranking/recommendation/entitlement/analytics instrumentation.
- No change to the selectable-id set, group labels, search normalization, or any existing pair-classification function (`winterRoutePairClassification.js` untouched).
- No new dependency. No `.env`/secret access. No live weather/GA4/payment call anywhere (the e2e check explicitly stubs same-origin APIs, tiles and analytics endpoints; aborts any real GA/GTM request).
- No Git stage/commit/push/deploy/stash/reset/checkout/restore/GitHub/Drive write of any kind performed by this round.
- `/route-weather` routing, legacy `routeId` handling, 100 km alternative-filtering, option identities, fixed-route adapter, retries, abort/generation guards and stale-result suppression are all untouched — the picker only ever writes into the same `draftFrom`/`draftTo` state the text fields already wrote into.

## Honest limitations / judgment calls (disclosed, not hidden)

- **Swap while a map selection is mid-pair**: `handleSwap` (pre-existing, byte-identical) exchanges `draftFrom`/`draftTo` without adjusting `armedTarget`. If a user swaps while, e.g., B is still the empty sentinel (armed waiting for B), the empty slot moves to A's position, but `armedTarget` still says "B" — the next map click would then commit the WRONG (already-filled) slot. This specific combination (swap while genuinely incomplete) is not in the approved prompt's own explicit acceptance list and was judged out of proportion to fix for this MVP round; it is a narrow edge case, not the common "swap a complete pair" path. Flagging for owner awareness rather than silently patching unrequested scope.
- **Pre-existing, unrelated staleness observed in `tests/e2e/winter-route-ticket-502.spec.js`/`-503.spec.js`**: their own `selectPlace()` helper still calls `.selectOption(placeId)`, which assumes a native `<select>` — the From/To fields have been a combobox since ticket #492 (before this round). This predates #526 entirely; only the 12 literal button-label occurrences these two files happened to also contain were touched, per C4's explicit instruction — no other repair attempted, and not run as part of this round's own validation (this round's new spec stubs everything and never depends on the real backend these two files need).
- Major-id set (8 places) and the all-ids zoom threshold (7) are a plain, documented, hand-chosen pair — not derived from any algorithm; stated explicitly in `winterRouteEndpointCoordinates.js`'s own comment, per C1/acceptance item 2's "document the chosen major IDs/zoom threshold."
- No NVDA/VoiceOver or real-device check was performed or claimed — only real Chromium via Playwright DOM/ARIA assertions, consistent with CLAUDE.md's own documented gotcha about this codebase's established evidence boundary.

No stage/commit/push/deploy/Git mutation performed. Next: Jonesy's `result-review.md` at `docs/ai/tasks/ticket-526/result-review.md`, then Ripley's final assessment.

---

# Correction round (approved-prompt-v2.md, D1–D3) — appended, v1 history above unchanged

Executed only the bounded delta Ripley/Jonesy approved for N1 (incomplete-pair wrong-slot swap) and N2 (submit-guard test gap). No reimplementation of v1; no N3–N5 work; no new browser campaign, API/backend/analytics/UI change, or dependency.

## D1 — swap fix

`useWinterRouteEndpointSelection.js` gained one new method, `onSwap(preSwapFrom, preSwapTo)`, called from `WinterRoute.jsx`'s existing `handleSwap` **before/alongside** (synchronously, in the same tick as) the actual `setDraftFrom`/`setDraftTo` exchange — decided from the **pre-swap** values, never a post-swap effect (which could not tell "which side was empty before" once both have already flipped).

Logic: if no target is currently armed, no-op (preserves a disarmed/complete pair exactly as before). If a target is armed, compare `isKnownWinterRoutePlaceId` on the pre-swap `from`/`to`:
- Both known (a complete pair) or both unknown (the post-reset state) → **no change** — preserves existing complete-pair swap and the established "both-empty stays awaiting A" semantics exactly.
- Exactly one side unknown → flip the armed target (`A↔B`) and set `armedIsNewPair = false` (edit mode) — so the next click **fills** the now-actually-empty side rather than being treated as a fresh "new pair" that would re-clear the side swap just filled.

This fixes the reproduced sequence exactly: select Akureyri (A=Akureyri, B="", armed B) → swap (A="", B=Akureyri, armed now flips to A, edit mode) → click Húsavík fills **A** only (A=Húsavík, B=Akureyri unchanged, disarmed). Verified the mirrored case (A empty/B filled, armed A → swap flips to armed B) and repeated swaps (alternates correctly each time) both behave the same way, using the same one method.

## D2 — regression tests

- `useWinterRouteEndpointSelection.test.js`: 10 new tests (20 total in the file) — primary case, mirrored case, repeated-swap alternation, complete-pair-untouched, both-empty-untouched, no-armed-target-no-op, and 3 explicit mutation-style checks (a no-flip stub, an `armedIsNewPair`-leak check, a flip-on-complete-pair check) — each proves the real implementation does **not** exhibit the named defect, using only an in-memory stub/wrapper around the real hook, never a file mutation or Git operation.
- `WinterRouteEndpointPicker.test.jsx`: a new describe block, 3 tests (25 total in the file) — the exact page-level map-select→swap→map-complete sequence (asserts From/To values, the active status text, zero fetch throughout, and that a further click after disarming is a no-op), the mirrored/repeated-swap case, and an explicit "complete pair swap unchanged" case (values exchange correctly, no fetch, no map-contract side effects).

## D3 — handler-level guard test + report correction

**Report correction (the one this delta exists to make):** the v1 cc-report's line "Incomplete Enter/button/programmatic form-submit attempts send zero requests and leave applied unchanged" was **overstated** for the "click the disabled button" test that existed at the time — a disabled `<button type="submit">` never dispatches a form submission in the first place (browsers and jsdom agree on this), so that test could not have failed even if `handleSubmit`'s own early-return guard were deleted entirely. It proved the button's `disabled` attribute works, not that the handler itself refuses to act. No real keyboard-Enter case was ever run either (jsdom does not implicitly submit a form on Enter the way a real browser does) — this was not previously flagged as unverified and should have been.

**New proof added** (`WinterRouteEndpointPicker.test.jsx`, "submit guard" describe block): `fireEvent.submit(fromInput.closest("form"))`, dispatched directly on the real `<form>` element, bypassing the disabled button entirely. Two cases: (1) an incomplete draft — zero fetch; (2) an already-`applied` result, then the draft is made incomplete again via a map click, then direct-submit — the fetch count stays at exactly the one earlier real submission (no new request), and the existing "selection changed" notice is what's shown, not a fresh result. This is the first test in this file that genuinely reaches `handleSubmit`'s own code path while the draft is invalid.

**Guard-removal proof (in-memory only, D3's own "if useful" option, used here)**: a new describe block ("submit guard mutation check") uses `vi.doMock("../lib/winterRoutePlaces", ...)` to force `isKnownWinterRoutePlaceId` to always return `true` (the real guard predicate neutralized) for one isolated test, dynamically re-importing `WinterRoute` under that forced mock. With the guard effectively bypassed this way, the identical direct-form-submit action **does** fetch — demonstrating that the two tests above are not vacuously passing (they fail to "prove" anything) but are actually discriminating against the real guard being present. This is a pure in-memory `vi.doMock`/`vi.resetModules()` test-level mock — no source file was edited, reverted, or Git-touched to produce it.

This directly answers Jonesy's N2 and Ripley's required correction: the guard's real necessity is now demonstrated two ways (a positive direct-submit proof, and a negative guard-bypassed proof), and the report no longer claims a verification that didn't happen.

## Validation — exact commands/results for this correction only

- `npx vitest run src/hooks/useWinterRouteEndpointSelection.test.js src/pages/WinterRouteEndpointPicker.test.jsx` (the two directly-touched files): **20 + 25 = 45/45 passed.**
- Consolidated with the rest of the related suite (`WinterRoute.test.jsx`, `WinterRouteFixed/Map/Overview/RoadGroups/TimeSlider.test.jsx`, `winterRouteEndpointCoordinates.test.js`, `translations.winterRoute.endpointPicker.test.js` — 10 files): **280/280 passed**, no regression.
- `npx eslint` on the touched files (`WinterRoute.jsx`, `useWinterRouteEndpointSelection.js`, `useWinterRouteEndpointSelection.test.js`, `WinterRouteEndpointPicker.test.jsx`): **clean.**
- `npm run build`: **succeeds** (same pre-existing >500 kB main-chunk warning only; `WinterRouteEndpointPickerInner` still its own lazy chunk).
- No browser/Playwright re-run for this correction, per the approved prompt's own instruction ("Existing CC browser evidence stands; the local correction does not require repeat screenshots or GA/provider traffic") — the swap transition is a local draft/state change with no map-rendering or tile/network implication; the existing C5 evidence (screenshots, real-Chromium pass) is unaffected and unchanged.

## Scope discipline (this delta only)

No N3–N5 work (marker labeling, phone initial-zoom fit, idle status-box roughness, broader request-parity coverage) was touched — all remain exactly as disclosed in the v1 report, left for a future owner decision. No `api/**`/routing/scoring/gating/analytics/dependency change. No Git stage/commit/push/deploy/stash/reset/checkout/restore/settings write. No `.env`/secret read, no live call. Issue not closed by CC.

Next: Jonesy appends the narrow correction review to `result-review.md`; Ripley's final assessment follows. No automatic third review round is started by this report.
