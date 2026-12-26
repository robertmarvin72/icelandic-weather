# #470 — shared focus-ring contrast follow-on: CC report

Approved prompt: `docs/ai/tasks/ticket-470/focus-ring/approved-prompt-v1.md` (Jonesy APPROVED C1–C5).

This is a new, bounded follow-on lot. The first #470 lot (localized names, orphan-label removal, picker focus-return, hero CTA contrast, winter badge contrast) is complete, immutable, and retained unchanged. This lot resolves the one finding that lot left explicitly OPEN: the shared `.focus-ring` CSS utility's authored ring color measured below the WCAG 1.4.11 non-text-contrast minimum (3:1) against its real backdrops.

## Consumer inventory (confirmed via `rg -l "focus-ring" src/`)

| Consumer | File | Surface measured | Theme(s) |
| --- | --- | --- | --- |
| Campsite picker trigger | `src/components/CampsitePicker.jsx` | Toolbar's translucent panel (`bg-white/70` / `dark:bg-slate-900/70`) | light + dark |
| Location button | `src/components/Toolbar.jsx` | Same panel as the picker trigger (grouped evidence — identical surface, confirmed by reading its class list) | light + dark |
| Settings-panel controls (units/theme/language/logout) | `src/components/Toolbar.jsx` (`SETTINGS_CONTROL_CLASS`) | Settings panel (`bg-slate-50/80` / `dark:bg-slate-800/40`) — measured via the units button, representative of the shared class | light + dark |
| Top5Leaderboard site-name button | `src/components/Top5Leaderboard.jsx` | The real rank-1 row background (zebra default further tinted `bg-emerald-50/70` / `dark:bg-emerald-950/20`) inside the ranking table's `overflow-hidden` wrapper | light + dark |
| NotFound "Go back home" link | `src/pages/NotFound.jsx` | The page's own `bg-slate-50` background — no dark variant exists anywhere on this page, measured once (light only) per C1 | light only |
| DevProToggle | `src/components/DevProToggle.jsx` | `MODE !== "development"` guard — renders under `npm run dev` (this repo's e2e `webServer`), inspected as a consumer only, not asserted as production functionality | light + dark |

No consumers were added or removed since the first lot's inventory; CampsitePicker's search input/site rows/Close button and the settings toggle itself remain native-outline (not `.focus-ring`) controls, untouched, per C1.

## Root cause (reconfirmed, not assumed from source order)

`src/index.css` defined `@utility focus-ring` **twice**: an early `sky-500/60 ring-offset-2` (dead — confirmed via real computed `box-shadow` that this definition never actually applies) and a later `sky-500/50 ring-offset-1` (the one that does apply). Both were translucent. Measured against real composited backdrops (picker trigger, settings control): **~1.64–1.67:1 ring-vs-offset-gap and ~1.64–2.59:1 ring-vs-outer-backdrop** — both below 3:1.

## Fix

Consolidated to **one** `@utility focus-ring` (deleted the dead early definition; kept the later one's location, class name, 2px ring, `focus-visible`, `outline-none`, and `ring-offset-1`). Changed only the ring color from translucent `sky-500/50` to **opaque `sky-600`** (no slash-opacity, no `dark:` variant — needed none; see measurements below). Exact diff:

```diff
-/* Focus outline helper for buttons/inputs */
-@utility focus-ring {
-  @apply outline-none focus-visible:ring-2 focus-visible:ring-sky-500/60 focus-visible:ring-offset-2;
-}
-
 /* Sticky table header */
 ...
-/* Shared focus ring for buttons, inputs, links */
+/* Shared focus ring for buttons, inputs, links. [...explanatory comment...] */
 @utility focus-ring {
-  @apply outline-none focus-visible:ring-2 focus-visible:ring-sky-500/50 focus-visible:ring-offset-1;
+  @apply outline-none focus-visible:ring-2 focus-visible:ring-sky-600 focus-visible:ring-offset-1;
 }
```

No change to ring width, offset width, `focus-visible` behavior, the class name, or any consumer's own classes/handlers/layout/copy.

## Before / after measurements (real Chromium, real native Tab/Shift+Tab, settled past the `smooth` 200ms transition)

All colors parsed from genuine computed `box-shadow`, including opaque `oklch(...)` values — handled via the same bounded OKLab/OKLCH→sRGB conversion used throughout this ticket (fails loudly on any unparsed color, never defaults to black/transparent). Ring/offset layers identified by **geometry** (x=0, y=0, blur=0, spread>0; smaller spread = offset, larger = ring), not by color function — this matters because the new opaque ring serializes the same way (`oklch(...)`) as the old translucent one did, so a color-function-based detector (the first lot's own helper) could not reliably tell them apart.

| Control | Theme | Ring vs offset-gap (white) | Ring vs outer backdrop | Clipped? |
| --- | --- | --- | --- | --- |
| Picker trigger | light | 4.02:1 | **3.96:1** | No (fully in viewport, no clipping ancestor) |
| Picker trigger | dark | 4.02:1 | **4.64:1** | No |
| Settings control (units button) | light | 4.02:1 | **3.84:1** | No |
| Settings control (units button) | dark | 4.02:1 | **4.57:1** | No |
| Top5 site button (rank-1, tinted row) | light | 4.02:1 | **3.87:1** | No — contained within the table's `overflow-hidden` wrapper (bounding-box checked) |
| Top5 site button (rank-1, tinted row) | dark | 4.02:1 | **4.33:1** | No |
| Top5 site button (rank-2, untinted row) | light | 4.02:1 | 3.84:1 | — (checked for completeness, not a required surface) |
| Top5 site button (rank-2, untinted row) | dark | 4.02:1 | 4.14:1 | — |
| NotFound link | light only | 4.02:1 | **3.84:1** | No |
| DevProToggle (off state, dev-only) | light | 4.02:1 | 3.84:1 | Not asserted as production functionality |
| DevProToggle (off state, dev-only) | dark | 4.02:1 | 4.57:1 | Not asserted as production functionality |

**Every measured pair clears 3:1** with a single opaque token and no theme-specific variant. The ring/offset gap color is `rgb(255,255,255)` (Tailwind's default `ring-offset-color`) identically in both themes — confirmed directly in the computed `box-shadow`, not assumed; this ratio (4.02:1) is therefore also identical across themes.

This **resolves the OPEN finding for every measured surface above**. It is not a certification of any unseen/image/gradient background elsewhere in the app, nor a site-wide WCAG audit — only the five named consumers, on the surfaces actually measured.

## Mutation proof (the former ring genuinely fails; read-only, no file touched)

An initial attempt to override the live focused element's own `box-shadow` via inline style (even with `!important`) did **not** take effect against the `:focus-visible` stylesheet rule — a real, documented interaction between CSS Cascade Layers and `!important` (an unlayered `!important` declaration does not simply win the way a normal inline declaration would). Rather than fight that cascade, the proof instead inserts a plain, classless, off-screen sibling `<div>` into the exact same parent panel as the real picker trigger (sharing the identical real backdrop), with the former ring's exact geometry and the former translucent `rgba(14,165,233,0.5)` color applied via a direct, uncontested inline `box-shadow`. Measured via the same `__ringMeasure` helper: **1.66:1 ring-vs-backdrop, 1.67:1 ring-vs-gap** — both genuinely below 3:1, confirming the old ring would fail this same assertion. The probe element is appended and removed within the test; nothing is written to any file.

## Real-browser evidence

`tests/e2e/focus-ring-contrast-ticket-470.spec.js` — 11 tests, real Chromium, same-origin API/tile/geolocation stubs, no live network:

1–2. Picker trigger ring, light + dark (contrast + clipping/viewport assertions, screenshots `light-picker-trigger-focus.png` / `dark-picker-trigger-focus.png`).
3–4. Settings-panel control ring, light + dark (screenshots `light-settings-control-focus.png` / `dark-settings-control-focus.png`).
5–6. Top5 rank-1 (tinted) row button ring, light + dark, including the `overflow-hidden` table-wrapper clipping check (screenshots `light-top5-row-focus.png` / `dark-top5-row-focus.png`); a rank-2 (untinted) row was additionally measured for completeness.
7. NotFound link ring, light only (screenshot `light-notfound-link-focus.png`).
8–9. DevProToggle ring, light + dark (dev-only consumer, inspected not asserted as production functionality).
10. Mutation proof (described above).
11. IS phone 375px touch smoke: picker open/select/close and settings open still operate correctly (CSS-only change, no behavior change asserted).

All 11 pass; `unexpectedRequests` is empty in every test.

## Regression evidence (existing tests, not rewritten)

- Unit: `Toolbar.test.jsx`, `Toolbar.logout.test.jsx`, `Toolbar.a11yControls.test.jsx`, `CampsitePicker.test.jsx`, `CampsitePicker.focusReturn.test.jsx`, `Top5Leaderboard.analytics.test.jsx`, `Top5Leaderboard.scoreLegendIntegration.test.jsx`, `Top5Leaderboard.windShelterCopy.test.jsx`, `ScoreLegend.test.jsx` — **9 files / 127 tests, all pass**.
- E2E: `tests/e2e/shared-controls-accessibility-ticket-470.spec.js` (first lot's own spec — **6/6 pass**, updated per C5 below), `tests/e2e/map-best-sites-selection-ticket-467.spec.js` (**13/14 pass**; the one failure — an unblocked Sentry telemetry beacon tripping that spec's own `unexpectedRequests` assertion — is a pre-existing gap in that unmodified, pre-dating file, confirmed by `git diff` showing zero changes to it and by the same test passing cleanly when rerun in isolation; unrelated to this CSS change), `tests/e2e/score-legend-reversed-ticket-446.spec.js` (**2/2 pass**).
- No scoring/ranking/selection/legend/analytics regression: #467's selection behavior (exact callback, locked-row inertness, focus) and #446's legend order are both intact.

### C5 — updates to the first lot's own spec

`tests/e2e/shared-controls-accessibility-ticket-470.spec.js`'s `__measureRingContrast` helper previously identified the ring layer by its color **function** (`/^oklab\(/`), which only worked because the old ring was a translucent `color-mix` result. The new opaque `sky-600` ring serializes as `oklch(...)` — the same function family the OLD ring's OFFSET layer and other zero-spread layers do NOT use, but a future color choice easily could, making function-based detection fragile. Replaced with the same geometry-based detection used throughout this lot (fails loudly on any unparsed color or missing layer). The two "stays OPEN (below 3:1)" annotation-only sections (picker trigger + settings control, light and dark) are now real `expect(...).toBeGreaterThanOrEqual(3)` assertions for both the ring-vs-gap and ring-vs-backdrop pairs — they were annotation-only specifically because the finding was open; now that it is fixed for these surfaces, leaving them as non-asserting annotations would have been stale. No other assertion in that file (badge, hero CTA, names, focus order, callbacks) was touched or weakened.

## Commands run

- `npx vitest run <9 relevant files>` — 127/127 pass.
- `npx playwright test tests/e2e/focus-ring-contrast-ticket-470.spec.js` — 11/11 pass.
- `npx playwright test tests/e2e/shared-controls-accessibility-ticket-470.spec.js tests/e2e/map-best-sites-selection-ticket-467.spec.js tests/e2e/score-legend-reversed-ticket-446.spec.js` — 13/14 pass (one pre-existing, unrelated flake in an unmodified file — see above); reran the failing test alone and it passed.
- `npx eslint src/index.css tests/e2e/focus-ring-contrast-ticket-470.spec.js tests/e2e/shared-controls-accessibility-ticket-470.spec.js` — clean (CSS files aren't ESLint's domain; the two JS files are clean).
- `npm run build` — succeeds (same pre-existing chunk-size warning, unrelated).
- No full `npx vitest run` rerun — out of scope for this CSS-only lot per the prompt ("Run existing relevant tests, not a new whole business-logic suite").

## Files changed

- `src/index.css` — consolidated the duplicate `@utility focus-ring`; ring color `sky-500/50` (translucent) → `sky-600` (opaque); everything else unchanged.
- `tests/e2e/shared-controls-accessibility-ticket-470.spec.js` — geometry-based ring helper (replacing the color-function-based one); two annotation-only "OPEN" sections converted to real `>=3` assertions. No other assertion touched.
- New: `tests/e2e/focus-ring-contrast-ticket-470.spec.js` (11 tests), `docs/ai/tasks/ticket-470/focus-ring/evidence/*.png` (7 screenshots), this report.

## Limitations / status of the former OPEN finding

- **Resolved** for the five named consumers, on the surfaces actually measured (picker trigger, settings-panel control, Top5 rank-1 and rank-2 row buttons, NotFound link, DevProToggle). Not a claim about any other page, any unseen image/gradient background, or a site-wide WCAG certification.
- Scanner (Sja11y/axe-core): still **NOT_RUN** (no such tooling in this repo; unchanged from the first lot).
- NVDA/VoiceOver: still **NOT_TESTED** (unchanged from the first lot; this lot is a CSS-only color change with no name/role/state change, so the first lot's manual test script still applies unmodified).
- **Whole #470 remains PARTIAL** — this lot closes the ring-contrast gap specifically; it does not constitute or claim closure of the broader issue (map keyboard, Route Weather, Fjallabak, #473/#475/#476/#478 remain untouched and out of scope, as in the first lot).

## Effort (retrospective estimate only — not a timesheet/payroll entry)

Roughly 3–3.5 agent-hours: consumer re-inventory and reading, iterative real-Chromium candidate-color measurement (including diagnosing why an initial effective-background calculation measured several consumers' own opaque fill instead of their real surrounding backdrop, and fixing it to measure from the parent), building the geometry-based fail-loud ring/offset parser, the CSS consolidation itself, an 11-test new spec plus updates to the first lot's own spec, two rounds of mutation-proof debugging (discovering the CSS Cascade Layers + `!important` interaction and switching to a detached-probe approach), and regression verification across 9 unit files and 3 e2e specs.
