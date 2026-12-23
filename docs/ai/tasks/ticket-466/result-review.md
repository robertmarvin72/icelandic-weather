# #466 — Campsite map/popup flicker — Jonesy result review

**Verdict: PASS.** The reported flicker (an open popup closing and reopening, plus a repeated `flyTo`, whenever *anything* re-rendered the map) is real, I reproduced it independently with the old code, and the fix removes it. Three non-blocking notes below (N1 is the one worth reading). No Git, `.env`, live API or tile-server access; nothing in the app was changed by me.

Reviewed: `approved-prompt-v1.md` (+ my C1–C5), `cc-report.md`, the `MapView.jsx` diff (three hunks), `tests/e2e/map-popup-stability-ticket-466.spec.js`, the tile fixture and the evidence screenshots (viewed the report's description; screenshots are intermediate/after states as CC itself states).

## Independent verification

**My own real-Chromium harness** (scratch Vite app, real Leaflet 1.9.4 + react-leaflet 5 + react-leaflet-cluster 4, the repo's real `MapView.jsx` old vs new, same forecast pipeline with gated `/api/forecast`, valid-PNG tile stub, all other external requests aborted — none attempted). Sequence: select A (popup open) → another site's forecast resolves / parent re-renders with the same selection → switch to B → close → updates → pan:

| variant | after unrelated forecast resolve / parent rerender | flyTo calls | popups after A→B | after close + updates |
|---|---|---|---|---|
| **old** (repo before) | `setLatLng`×3, marker removed+added ×3, **popup removed + popup added** | **1 per render** | 1 | stays closed, flyTo again |
| **new** (CC) | **no DOM events at all** | **0** | 1 | stays closed, 0 flyTo |
| new minus hunk 1 (position cache) | churn returns (same event list as old) | 0 | 1 | – |
| new minus hunk 2 (FlyTo memo) | no churn | **1 per render** | 1 | 2 flyTo |
| new minus hunk 3 (popup close effect) | no churn | 0 | **1** (see N2) | – |

Repeated with CC's own coordinates (A 64.1/−21.9, B 64.2/−18.5, A pre-selected so the map has flown to zoom 8) for old, new and minus-hunk-2/3 (old vs new reproduce the same picture there), and the new / minus-hunk-3 variants additionally under StrictMode and a touch/mobile context (no churn, one popup). So CC's root cause — a fresh `position={[lat, lon]}` array per render makes react-leaflet call `marker.setLatLng`, which fires `move`, which markercluster handles by removing/re-adding the marker layer and its popup — is confirmed by my own event log, and the FlyTo effect re-firing on a fresh `[lat, lon]` array per render is confirmed separately. Icon regeneration is **not** a cause: with hunk 1 in place the marker/popup DOM stays untouched even though `scorePinIcon` still runs every render (Leaflet reuses the div element), matching CC's decision to leave icons alone.

**Other checks:** `MapView.test.jsx` + `MapView.scoringAvailability.test.jsx` 13/13 in UTC and Asia/Tokyo (unmodified, including aurora assertions); the diff is `MapView.jsx` only plus the new spec/fixture/evidence (no scoring, forecast, entitlement, App or LazyMap change); `getStablePosition` re-creates the array when lat/lon change; the `ref` callback and `selectedId` effect are StrictMode-safe. I did not re-run CC's Playwright spec, lint, build or the 51 App tests (the full app isn't in my sandbox); I rely on the report for those.

## Notes (non-blocking)

- **N1 — the `FlyTo` hunk has no test that can fail, and the report's "verified" overstates it.** Reverting hunk 2 re-fires `flyTo` on every render (my harness: +1 per resolve/bump), yet the retained spec's proxy for "no repeated flyTo" is *new tile requests*, and a `flyTo` to the current centre/zoom requests none — in my runs old and "minus hunk 2" both showed 0 new tiles while `flyTo` fired once per render. The spec's pan check also has no re-render after the pan, so it cannot catch a snap-back either. My prompt's C2 asked for a per-hunk failing proof; it exists for hunk 1 (CC observed it, and my harness agrees) but not for hunk 2. The code is correct; only the guard is missing. Cheap optional follow-up: after the pan, click the weather-colour toggle (or resolve another forecast) and assert the map did not move back (e.g. marker bounding box unchanged).
- **N2 — I could not reproduce the need for hunk 3 (close the previously selected marker's popup).** CC reports that without it, switching A→B in the real app left two popups open. In my minimal harness — desktop and touch, StrictMode on/off, CC's coordinates, map already flown to A, direct A→B switch — Leaflet's native `autoClose` left exactly one popup with or without the effect. Possibly the real app differs in some way I did not reproduce; I cannot confirm or refute CC's observation. The hunk is small and harmless (it only fires on a real `selectedId` change and only closes the old marker's popup), so I would keep it; the report should just not present it as independently established.
- **N3 — phone coverage is the weaker leg.** The phone test uses a near site whose marker sits under A's open popup, so it closes A first and then taps B; the "switch with A's popup open" case is covered on desktop only. Stated by CC; fine for the MVP. Real-device and screen-reader checks remain unverified (as reported). The "before" screenshots are intermediate states (honestly labelled); the operative evidence is the DOM event/call-stack record, which my harness reproduces.

Also: the Rannís note is a clearly labelled retrospective estimate with its basis and without payroll claims — acceptable; the position cache is never pruned (trivial, bounded by site count).

## Outcome
Nothing requires further CC work. No issue closure, commit or push was done; that is the owner's.

Segðu Ripley: „Jonesy búinn að reviewa CC“

## Ripley final assessment — PASS

Read approved-prompt-v1/C1–C5, CC report, Jonesy's independent real-Leaflet old/new/hunk probes, production diff and retained e2e fixture/spec. The demonstrated marker-position reference churn causes same-coordinate setLatLng→markercluster remove/re-add→popup teardown; the per-site stable-coordinate cache directly addresses it. FlyTo memo is keyed on actual selection identity/coordinates and addresses the independently observed repeat-call defect. Changes remain local to MapView; scoring, forecast pipeline, cache, entitlement, recommendations, App and LazyMap are unchanged. No production correction by Ripley.

Independently ran `npx vitest run src/MapView.test.jsx src/MapView.scoringAvailability.test.jsx src/App.weatherFinderSelection.test.jsx src/App.northernLightsHomepageCheckout.test.jsx`: **4 files,20/20PASS,exit0**. Inspected diff and ran diff-check. These jsdom tests verify preserved branches/consumers; their unconditional Popup mocks do not establish actual Leaflet popup stability. CC's3Chromium cases/lint/build/production-mount check and Jonesy's independent browser/hunk results remain attributed; Ripley did not repeat those browser runs or claim production acceptance.

Evidence qualifications (override any stronger earlier report wording):

- N1 retained as a non-blocking regression-test gap. No-new-tiles is NOT proof of zero flyTo calls at the same centre/zoom; the retained spec does not catch removal of the FlyTo memo. Jonesy's direct call instrumentation independently establishes the old/new behavior; no mandatory new test round for correct code.
- N2 previous-popup-close effect: CC reports real-app two-popup reproduction and a failing revert; Jonesy's scratch app did not reproduce that additional effect's necessity. Keep the small selectedId-only close effect within the selection-switching scope, but do not describe its necessity as independently established or universal native-autoClose behavior.
- N3 ENphone covers touch select/dismiss with A closed before tapping B; direct switch with A open is desktop evidence. Real devices/screen-reader software unverified. Before screenshots are intermediate states; DOM/call-stack evidence is the reproduction proof.
- The spec stubs known external services but its unexpected-request listener records rather than universally blocks unmatched requests. CC reports none attempted. Do not call the harness a universal no-egress firewall; no new hardening work is required for this scope.
- Rannís note is CC's retrospective agent-effort estimate, not measured human working hours or payroll/grant evidence. No hours were added to an owner timesheet.

Whitespace check: plain git diff --check flagged CRLF carriage returns on MapView's changed lines as trailing whitespace. Read-only `git -c core.whitespace=cr-at-eol diff --check` passed; no line-ending rewrite or app edit was made.

Approved popup-stability MVP **PASS**, CURRENT→CLOSED. Optional notes do not require another review loop. Owner next manually checks the homepage campsite map on desktop and phone: select A, wait for data, switch to B, dismiss and pan/zoom; map/popup should remain stable. Owner controls commit/push/production checks/issue closure. No app edits, Git/settings/external writes or live analytics/provider/tile calls by Ripley. #505 monitoring stays parked.
