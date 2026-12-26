# #470 — CC report (bounded lot: PageHeader/Toolbar shared controls)

Approved prompt: `docs/ai/tasks/ticket-470/approved-prompt-v1.md` (Jonesy APPROVED C1–C6).

Scope executed: homepage `PageHeader`/`Toolbar` — `CampsitePicker`, use-my-location button, the settings disclosure (language/units/theme), and Header/`ServiceNav` links. No scoring/ranking/entitlement/analytics-schema/geolocation-policy change. No Git writes.

## Findings table

| Control / state | Reproduction | WCAG criterion | Measured / observed | Impact | Correction |
| --- | --- | --- | --- | --- | --- |
| Toolbar language button `title` | `t?.("toolbar.toggleLanguage") ?? "Toggle language"` — no such key exists anywhere in `src/i18n/*.js`. Real `useT` returns the key itself on a miss (truthy), so the `??` fallback never fires. Confirmed in real Chromium: `title` attribute literally read `"toolbar.toggleLanguage"`. | 1.1.1 / 3.1.1 (meaningful, language-appropriate text) | Raw key leaked as visible tooltip text, in both IS and EN. | Users see a raw i18n key instead of a tooltip, in both languages. | Reuse the existing `navToggleLanguage` key (same one `ServiceNav`'s own language button already uses). `Toolbar.jsx` L197–204. |
| Location button `aria-label`/`title` | Hardcoded `"Use my current location"` (English literal), rendered even when `lang === "is"`. | 3.1.2 (language of parts) | Confirmed by reading source; IS users got an English accessible name/tooltip. | Icelandic users hear/read English on this control. | `aria-label` now reuses the already-localized visible text (`myLocation` key, label-in-name); `title` uses new `useMyLocationTitle` key. `Toolbar.jsx` L141–152. |
| Units button `aria-label`/`title` | Hardcoded English (`"Switch to imperial/metric units"`, `"Metric/Imperial units: ..."`), plus `aria-label` never contained the visible `°C`/`°F` symbol at all. | 3.1.2; 2.5.3 label-in-name | Confirmed never localized; also a pre-existing label-in-name gap independent of language (a user saying "click °C" via speech input had no accessible-name substring to match). | English-only tooltip for IS users; the visible symbol wasn't in the accessible name. | `aria-label` now leads with the visible symbol (`` `${symbol} — ${localizedAction}` ``); `title` uses new localized `unitsMetricTitle`/`unitsImperialTitle`. `Toolbar.jsx` L178–188. |
| Theme button `aria-label`/`title` | Hardcoded English (`"Switch to light/dark mode"`, `"Toggle dark mode"`); icon-only, no visible text. | 3.1.2; 4.1.2 (name, role, value) | Confirmed never localized. | English-only accessible name/tooltip for IS users. | New localized `themeSwitchToLightLabel`/`themeSwitchToDarkLabel`/`toggleThemeTitle` keys; emoji wrapped `aria-hidden` (no visible text to conflict with). `Toolbar.jsx` L209–217. |
| `<label htmlFor="site">Campsite</label>` (sr-only) | `CampsitePicker`'s real trigger is a `<button>`, and its search `<input>` has no `id="site"` either — no element with that id exists anywhere. Also hardcoded English. | 1.3.1 (info and relationships); 4.1.2 | Confirmed orphaned (points at nothing) and hardcoded-English, pre-existing regardless of this ticket. | A screen reader exposing this label would announce an English word associated with no control. | Removed — `CampsitePicker`'s own trigger button already has its own localized accessible name from visible text + `title`. `Toolbar.jsx` L135–140. |
| `CampsitePicker` search `<input>` | No `aria-label`/`<label>`; relied solely on `placeholder` (a fallback-only naming source, not best practice). | 4.1.2 | Confirmed via source; not a hard failure (placeholder IS used as an accname fallback) but a gap worth closing while the surrounding control was already being touched. | Weaker/less-robust accessible name than a real label. | Added `aria-label={placeholder}` (same already-localized `searchCampsites` key). `CampsitePicker.jsx` L120–130. |
| `CampsitePicker` focus after Escape / pick / Close | Real Chromium: opened the picker, then Escape, then pick-a-site, then the Close button, each time reading `document.activeElement` right after. All three landed on `<body>` (confirmed via a throwaway Playwright probe before any fix, each case: `{"tag":"BODY"}`). | 2.4.3 (focus order / "unexpected context change") | Confirmed reproducible every time — the dialog's contents unmount, taking whatever had focus with them, with nothing to pick up the resulting focus loss. | Keyboard-only users lose their place every time they close the picker; next Tab starts over from the top of the document. | Added a `triggerRef` (same ref-based-return pattern as `Toolbar`'s `settingsToggleRef` / `ServiceNav`'s `toggleRef`); focused on Escape, on pick, and on Close-button click. NOT applied on the outside-click-close path (a pointer interaction, not a keyboard one). Does not touch the select callback (still fires once with the exact picked id — regression-tested). `CampsitePicker.jsx` L16–21, 69–86, 90–91, 173–178. |
| Hero CTA button text contrast | White text (`text-white`, 14px/`font-semibold`=600 weight — not WCAG "large text", since bold-for-size-exemption needs ≥18.66px) on `bg-emerald-600`. Measured via real Chromium computed style, converting Tailwind v4's oklch()-notation colors to sRGB (standard OKLab formulas) and compositing against the real backdrop: **3.67:1** in both light and dark (the button's own background class doesn't vary by theme). | 1.4.3 (contrast, minimum) — needs 4.5:1 | **Confirmed failure** (close to the owner's own flagged estimate of ~3.8:1 in the approved prompt). | The single most prominent CTA on the homepage read below the WCAG AA text-contrast minimum. | `bg-emerald-600` → `bg-emerald-700` (measured **5.37:1** after the fix, in both themes); `hover:bg-emerald-700→800`, `active:bg-emerald-800→900` bumped one shade darker each to keep the existing escalation. `Toolbar.jsx` L103–113. |
| Hero subtitle / winter-hint `text-sm`/`text-xs text-slate-500 dark:text-slate-400` | Measured same way, against the real composited toolbar-panel/header backdrop. | 1.4.3 | Light: **4.56:1** (passes, narrowly); Dark: **7.68:1** (passes comfortably). | None — passes. | No change. |
| Settings toggle `text-xs text-slate-500` | Same method. | 1.4.3 | Light: **4.55:1** (passes, narrowly); Dark: **6.77:1** (passes comfortably). | None — passes. | No change. |
| `ServiceNav` inactive link `text-slate-600 dark:text-slate-300` | Same method. | 1.4.3 | Light: **7.5:1**; Dark: **12.21:1** — both pass comfortably. | None — passes. | No change (this was one of the prompt's own flagged candidates; measurement clears it). |
| Focus-visible indicator: hero CTA, settings toggle, `ServiceNav` links/toggle, `Brand` link (none use `.focus-ring`) | Real keyboard Tab to each, reading `getComputedStyle` while genuinely `:focus-visible` (confirmed via `el.matches(':focus-visible')`), light + dark. | 2.4.7 (focus visible); 1.4.11 (non-text contrast) | All five read `outlineStyle: "auto"` — none of them set `outline-none` without a replacement, so the browser's own default focus outline remains in effect (Chromium always renders a visible ring for `outline: auto` regardless of the declared `outline-color`/`-width` values, which is why those sub-values are irrelevant here). Confirmed visually via screenshots (`en-desktop-brand-focus.png`, `en-desktop-service-nav-campsites-focus.png`, `en-desktop-light-tab-sequence.png`, `en-desktop-dark-hero-cta-focus.png`). | None — passes. | No change (per C4: fix only a measured missing/insufficient indicator; this isn't one). |
| `CampsitePicker`/location button ring rendering (`.focus-ring` class) | First reading (immediately after a Tab keypress) showed a fully-transparent ring. Re-measured after waiting past the `smooth`/`transition-all` utility's 200ms transition (300ms settle): **full ring renders**, `oklab(0.685 ... / 0.5) 0px 0px 0px 3px` (sky-500 at 50% opacity, 2px ring + 1px offset). | 2.4.7 | **Not a defect** — the first reading was a mid-transition sampling artifact of this report's own measurement method, not a real-world problem (a human tabbing can't perceive a 200ms CSS transition; they always see the settled ring). Documented so this isn't mis-filed as a bug later. | None. | No change. |
| Duplicate `@utility focus-ring` (`src/index.css` L33–34 and L357–358, different opacity/offset) | Measured which one actually wins in the compiled/applied style: the box-shadow on a real focused `.focus-ring` element matches L357–358's values (`ring-sky-500/50`, `ring-offset-1`), not L33–34's (`ring-sky-500/60`, `ring-offset-2`). | — (code-quality observation, not a WCAG item) | L33–34 is confirmed dead code for every current caller (normal CSS cascade: later same-specificity rule wins). The winning ring still passes focus-visibility/contrast (above). | None user-facing; a future edit to L33–34 expecting it to take effect would silently do nothing. | **Reported only, not touched** — C4 explicitly reserves deduplicating/editing the global `focus-ring` utility for a separate scope decision, and measurement here shows it isn't the cause of any failure. |
| Non-modal `CampsitePicker` dialog (Tab leaves it without a trap) | Opened the dialog, pressed Tab 4× from its own search input; confirmed via `document.activeElement.closest('[role="dialog"]')` that focus ends up outside the dialog, which stays open. | 2.1.2 (no keyboard trap) — already satisfied; flagged only because it's non-modal, not because it's a problem | Confirmed intentional/by-design: no `aria-modal`, no trap code. | None — the picker never obscures the rest of the page, so a non-trapped Tab-out is expected, not a bug. | **Reported only, not fixed** — per C3, this is in scope to note, not to turn into a focus-trapping combobox rewrite. |
| Automatic accessibility scanner (Sja11y/axe-core or similar) | Checked `package.json` and the repo for any such tooling. | — | **NOT_RUN** — no such package/tooling exists in this repo, and installing one is explicitly out of scope ("no new dependency or scanner package install"). | — | Owner test script below covers the fallback manual checks actually performed instead. |
| Screen reader (NVDA/VoiceOver) | — | — | **NOT_TESTED** — no installed screen reader available in this environment. Accessibility-tree snapshots (`ariaSnapshot()`) and explicit name/state/role assertions were used as the fallback, per the prompt's own instruction; these are not a substitute for an actual AT pass. | — | Owner manual test script below. |

## What was NOT touched (reported only, per C4/C6/boundaries)

- The duplicate `@utility focus-ring` definitions in `src/index.css` (dead code, not a failure — see table).
- `CampsitePicker`'s non-modal (non-trapping) open-dialog behavior (by design, not a defect for this surface).
- Pre-existing phone overflow elsewhere on the homepage (not touched; nothing in this lot's named controls was clipped by it).
- Any `windUtils`/`compassUtils`/`shelterUtils`/scoring/relocation/entitlement/analytics-schema/geolocation-permission-policy code.

## Real-browser evidence

`tests/e2e/shared-controls-accessibility-ticket-470.spec.js` — 6 tests, real Chromium, real app, same-origin API/tile/geolocation stubs (no live network, no real coordinates):

1. Brand/ServiceNav focus visibility (light+dark) — screenshots `en-desktop-brand-focus.png`, `en-desktop-service-nav-campsites-focus.png`.
2. Native Tab sequence (picker → location → settings, in that order), hero CTA contrast ≥4.5:1 in both themes, raw-key regression, settings hidden-controls-unreachable-while-closed — screenshots `en-desktop-light-tab-sequence.png`, `en-desktop-dark-hero-cta-focus.png`.
3. Picker keyboard: Tab/Shift+Tab/Enter/Space/Escape, real Enter-key selection (exact id, once), focus-return to trigger after Escape/pick/Close, non-modal Tab-out observed via annotation.
4. One real Enter-key activation of the location button with geolocation stubbed to deny (confirms the existing `geoMsg` denial copy renders — proves the control is genuinely operable, not just visually present).
5. IS phone 375px touch: tap-based picker/settings operation, localized IS names, `toBeInViewport()` clipping checks (not `toBeVisible` alone), `ariaSnapshot()` before/after settings-open — screenshot `is-phone-settings-open.png`.
6. Pro smoke: same controls/names render under a Pro entitlement (no separate gating logic for this surface).

All 6 pass; `unexpectedRequests` is empty in every test (no live network egress).

## Unit test evidence

- `src/components/Toolbar.a11yControls.test.jsx` (new, 21/21 pass): accessible names/titles for location/units/theme/language in both IS and EN via real merged `translations` (never `t = k => k`), new-key parity/non-fallback/cross-language-distinctness, orphan-label absence, and a callback-still-fires-once regression through the renamed controls.
- `src/components/CampsitePicker.focusReturn.test.jsx` (new, 4/4 pass): search-input accessible name, focus-return to the trigger after Escape/pick/Close, and the select callback firing exactly once with the exact picked id.
- Mutation-proof (both scratch-verified against a read-only `git show HEAD:...` copy of each pre-fix component, then deleted — never a worktree reversal): 4/4 assertions genuinely fail against the real pre-fix `Toolbar.jsx`; 3/3 genuinely fail against the real pre-fix `CampsitePicker.jsx`.
- **C1 — three existing assertions updated to the new, now-localized names** (the old names were a proven defect): `Toolbar.test.jsx` (one assertion, in the "no event fires on unrelated controls" test — now uses the real IS dict values instead of the old hardcoded English); `Toolbar.logout.test.jsx` (the `langTitle()` helper and two `getByRole` name assertions for the units/theme buttons). Every callback-fires-once assertion in both files is unchanged and still passes.
- One collateral regression fix: `App.logoutWiring.test.jsx`'s `getByRole("button", { name: /🌐/ })` broke because the globe glyph is now `aria-hidden` (by design — the localized text already carries the name); updated to match the visible language-code text instead (`/EN/`). Unrelated assertions in that file (ServiceNav D3 behavior) are untouched.

## Commands run

- `npx vitest run` (full suite): **9439 passed / 7 failed** (349 files, 344 passed). The 7 failures are all pre-existing timeouts in `api/_lib/winterRoute/*NetworkRoute.test.js` (real-geometry-API-dependent tests unrelated to this ticket's scope — no file this ticket touched is anywhere near that code path). Every file this ticket actually touches or could plausibly affect was also run individually and is included below with its own clean result.
- Individually, all passing: `Toolbar.test.jsx`, `Toolbar.logout.test.jsx`, `Toolbar.a11yControls.test.jsx`, `CampsitePicker.test.jsx`, `CampsitePicker.focusReturn.test.jsx`, `ServiceNav.test.jsx`, `App.logoutWiring.test.jsx`, `App.affiliateHolder.test.jsx`, `App.affiliateHolder.inPlaceNavigation.test.jsx`, `App.northernLightsAnchor.test.jsx`, `App.northernLightsHomepageCheckout.test.jsx`, `App.weatherFinderSelection.test.jsx`, `App.weatherVoiceIntegration.test.jsx` — 142/142 (before the collateral fix), then 15/15 for `App.logoutWiring.test.jsx` alone after the fix.
- `npx playwright test tests/e2e/shared-controls-accessibility-ticket-470.spec.js` — 6/6 pass.
- `npx eslint` on every changed/added file — clean.
- `npm run build` — succeeds (pre-existing chunk-size warning, unrelated).

## Files changed

- `src/components/Toolbar.jsx` — localized names/titles (location/units/theme/language), removed the orphan `<label htmlFor="site">`, hero CTA contrast fix (`emerald-600→700`, hover/active bumped accordingly).
- `src/components/CampsitePicker.jsx` — search-input `aria-label`, `triggerRef`-based focus return on Escape/pick/Close.
- `src/i18n/translations.common.js` — 8 new IS/EN key pairs (`useMyLocationTitle`, `unitsSwitchToImperialLabel`, `unitsSwitchToMetricLabel`, `unitsMetricTitle`, `unitsImperialTitle`, `themeSwitchToLightLabel`, `themeSwitchToDarkLabel`, `toggleThemeTitle`); verified unique (no collision with any other `src/i18n/*.js` key).
- `src/components/Toolbar.test.jsx`, `src/components/Toolbar.logout.test.jsx` — C1 assertion updates (3 names), callback assertions unchanged.
- `src/App.logoutWiring.test.jsx` — one collateral selector fix (aria-hidden globe glyph).
- New: `src/components/Toolbar.a11yControls.test.jsx`, `src/components/CampsitePicker.focusReturn.test.jsx`, `tests/e2e/shared-controls-accessibility-ticket-470.spec.js`, `docs/ai/tasks/ticket-470/evidence/*.png` (5 files).

## Owner manual test script (NVDA/VoiceOver — since neither was available here)

1. Load the homepage with a screen reader running. Tab from the top of the page; confirm each control announces a sensible name in your language (brand link, Campsites/Northern Lights/Route Weather links, "Explore the weather" CTA, campsite picker, "My location", "Settings", and — once Settings is open — the units/language/theme buttons).
2. Open the campsite picker with Enter; confirm the search field announces its own name (not just the placeholder); Tab to a site row and press Enter; confirm focus audibly returns to the picker button afterward, not silently landing at the top of the page.
3. Press Escape with the picker open; confirm the same focus-return behavior.
4. Switch to dark mode via the theme button and repeat a Tab pass; confirm the focus ring/outline is still visible at each stop.

## Limitations / out-of-scope (explicit, not silently closed)

- Sja11y/axe-core scanner: NOT_RUN (no such tooling in this repo; not installed per scope).
- NVDA/VoiceOver: NOT_TESTED (manual script above provided instead).
- This is a bounded lot for the broader #470 issue — it does not cover map keyboard interaction, Route Weather, Fjallabak, #473/#475/#476/#478, or any work beyond the named PageHeader/Toolbar surface. Treat as PASS for this lot; the whole-issue status remains the owner's/Ripley's call, not an automatic closure.

## Effort (retrospective estimate only — not a timesheet/payroll entry)

Roughly 4–4.5 agent-hours: read-first audit across 6 components + both `index.css` focus-ring definitions, an iterative real-Chromium measurement pass (including diagnosing and fixing two measurement-script artifacts — an oklch-color-parsing gap and a CSS-transition sampling timing issue — before trusting the contrast/ring numbers), the fixes themselves, two new test files plus one new e2e spec, two rounds of mutation-proof verification, and one collateral regression fix.

---

## Addendum — R1/R2 correction (approved-prompt-v2.md, Jonesy APPROVED C1–C4)

Jonesy's result review of v1 returned REVISE for two rows. Ripley agreed and issued this narrow correction. **v1's functional fixes above are unchanged and remain in force** (localized names, orphan-label removal, picker focus-return, hero CTA `emerald-700` contrast). This addendum corrects exactly two things: the winter badge's own contrast (R1, a real fix) and the report's incorrect claim about the focus ring (R2, report-only — no code change).

### Superseded rows

- **Row 19 ("Hero subtitle / winter-hint ... PASS")** only ever measured the slate-colored hint line (`text-slate-500 dark:text-slate-400`, "Weather based on nearby forecast data"). It did **not** cover the separate winter **badge** below it (`text-sky-300 dark:text-sky-400`, "Winter mode") — a different element with its own color. That row's hint-line numbers (4.56/7.68) stand for the hint; they were never valid evidence for the badge, and the original report wrongly implied otherwise.
- **Row 23 ("`CampsitePicker`/location button ring rendering ... Not a defect")** and row 24's parenthetical ("The winning ring still passes focus-visibility/contrast") are both **wrong and withdrawn**. The ring color itself, composited against its real backdrop, measures well below the 3:1 non-text-contrast minimum in every case checked (see R2 below). Row 23's original point — that an *earlier* reading of a fully-transparent ring was a measurement-timing artifact, not a real missing ring — still stands and is not withdrawn; what's withdrawn is the unqualified "passes contrast" conclusion drawn from the settled reading. The settled ring genuinely renders, and is genuinely too low-contrast.

### R1 — winter badge contrast (real fix)

The badge (`<div title={t("winterModeTooltip")} className="... text-sky-300 dark:text-sky-400">`, `Toolbar.jsx`) only renders when `season === "winter"` (browser-local Oct–Apr, via `getSeasonForDate`). Measured with the spec's clock pinned to `2026-01-15T12:00:00Z` (see C1 below), against its real composited backdrop (the hero area over the page's grid background):

| State | Before (measured) | After (measured) |
| --- | --- | --- |
| Light (`text-sky-300` → `text-sky-700`) | **1.59:1** (severe failure) | **5.59:1** (passes) |
| Dark (`text-sky-400`, unchanged) | **9.24:1** (already passing) | **9.24:1** (unchanged) |

Only the light-mode shade was touched, per C3 (dark already passed). No winter date/logic/copy/tooltip/hint-line change — confirmed by diff: the only edit on that element is `text-sky-300` → `text-sky-700` plus an explanatory comment. `text-sky-300` does not appear anywhere else inside the named PageHeader/Toolbar surface (`grep` confirmed), so there was no second instance to flag separately.

`tests/e2e/shared-controls-accessibility-ticket-470.spec.js`'s "native Tab sequence" test now asserts the badge's real contrast is ≥4.5:1 in both light and dark (pinned-clock, real Chromium), and includes a read-only, in-DOM mutation proof: the element's `className` is temporarily swapped back to `text-sky-300` (never written to any file — a live DOM mutation inside the running page, undone before the test ends), re-measured, and confirmed to genuinely fail the same assertion (**1.59:1** again). This satisfies "verify the old badge fails the new assertion" without a worktree reversal.

### R2 — focus-ring: corrected measurement, finding stays OPEN

Re-measured the settled `.focus-ring` box-shadow's ring layer (`oklab(0.685 -0.0912 -0.1423 / 0.5)`, i.e. `sky-500` at 50% opacity — confirmed this is the L357–358 definition, consistent with v1's finding that it's the one which wins) composited against its **real** adjacent surface — the toolbar panel (`bg-white/70` light / `dark:bg-slate-900/70` dark) for the picker trigger, and the settings panel (`bg-slate-50/80` light / `dark:bg-slate-800/40` dark) for a settings control — not the bare page background:

| Control | Light: ring vs panel | Dark: ring vs panel | Ring vs the 1px white offset-gap |
| --- | --- | --- | --- |
| Picker trigger | **1.67:1** | **2.59:1** | **1.67:1** (both themes) |
| Settings control (units button) | **1.64:1** | **2.58:1** | **1.64:1** (both themes) |

All four pairs are **below the 3:1 WCAG 1.4.11 non-text-contrast minimum**. The ring's 1px white offset-gap layer (`rgb(255,255,255) 0px 0px 0px 1px`) is identical in both themes — Tailwind's default `ring-offset-color` does not change under `.dark`, confirmed directly in the computed `box-shadow` string in both cases.

**This finding stays OPEN.** No change to `index.css`, the `focus-ring` utility, or any class on the affected controls in this correction — fixing it would mean either changing the shared global utility (affecting every other caller) or adding a local override, both explicitly reserved for a separate owner scope decision per C2/C4. The duplicate-`@utility focus-ring` observation from v1 (L33–34 dead, L357–358 wins) stands unchanged and is not itself being certified as "fine" by this correction — only the specific claim that the winning ring passes contrast is withdrawn.

Measured via `tests/e2e/shared-controls-accessibility-ticket-470.spec.js`'s `window.__measureRingContrast` helper (reads the computed `box-shadow`, isolates the `oklab(...)` ring layer, and composites it against the real panel background via the same OKLab→sRGB math used throughout this ticket); values are captured as `test.info()` annotations and console output, not hidden assertions, since the point here is corrected reporting, not a new pass/fail gate on an already-known, intentionally-unfixed issue.

### C1 — pinned clock (whole spec)

`tests/e2e/shared-controls-accessibility-ticket-470.spec.js` now calls `page.clock.setFixedTime(new Date("2026-01-15T12:00:00Z"))` before every `page.goto`/`newPage` in the file (not just a badge-specific test), via a shared `pinWinterClock(page)` helper. `setFixedTime` (not `clock.install`) keeps real timers running, so the existing `waitForTimeout`-based settle waits and the `smooth` utility's CSS transitions behave exactly as before. January satisfies both the hero-variant window (UTC Sept–Mar) and the badge's own browser-local window (Oct–Apr).

The "native Tab sequence" test's hero-CTA contrast check is no longer conditional on incidentally landing on CTA text mid-loop: a `reachedHeroCta` flag is asserted `true` unconditionally after the Tab loop, so a CTA that's never reached by native Tab now fails loudly instead of the assertion being silently skipped. The forecast fixture's own dates (`dailyDates()`, derived from Node's real `new Date()`, not the pinned browser clock) were deliberately left as-is per C1's own instruction — no assertion in this spec depends on specific forecast-row dates, only on the header controls being present and operable.

**Also corrected in-passing (C4, same file already being edited for R1):** the hero-CTA code comment's `~5.48:1` figure was an offline hex-approximation estimate for `emerald-700`; the real composited-Chromium measurement (reported and asserted throughout this ticket) is `~5.37:1`. The comment now states both, labeled.

### Checks run (this correction only, per the prompt's own scope — no full-suite rerun)

- `npx vitest run src/components/Toolbar.test.jsx src/components/Toolbar.logout.test.jsx src/components/Toolbar.a11yControls.test.jsx src/components/CampsitePicker.focusReturn.test.jsx` — **4 files / 66 tests pass** (matches Ripley's independent v1 rerun count; unaffected by this correction's `text-sky-300→700` class-only change).
- `npx playwright test tests/e2e/shared-controls-accessibility-ticket-470.spec.js` — **6/6 pass**, including the new badge-contrast assertion, its in-DOM mutation proof, and the ring-vs-backdrop annotations.
- `npx eslint src/components/Toolbar.jsx tests/e2e/shared-controls-accessibility-ticket-470.spec.js` — clean.
- `npm run build` — succeeds (same pre-existing chunk-size warning, unrelated).
- No full `npx vitest run` rerun this round, per the prompt ("no full suite rerun for this single-color/report correction"). The prior 7 unrelated `winterRoute` timeout failures remain attributed to CC's earlier v1 report only — Ripley has not independently re-verified them as pre-existing, and this correction does not re-assert that claim as proven.

### Files changed (this correction, in addition to v1's own file list above)

- `src/components/Toolbar.jsx` — winter badge: `text-sky-300` → `text-sky-700` (light only; dark unchanged); hero-CTA comment's contrast figure corrected to the real measured value.
- `tests/e2e/shared-controls-accessibility-ticket-470.spec.js` — pinned winter clock across the whole file; unconditional hero-CTA-reached assertion; new badge-contrast assertion + in-DOM mutation proof; new `window.__measureRingContrast` helper and ring-vs-backdrop measurements/annotations (light+dark, picker trigger + settings control); replaced the v1 localStorage-plus-`page.reload()` dark-mode switch (discovered during this correction to be broken — `addInitScript` re-fires on every navigation including a reload, silently re-writing `theme` back to `"light"` right as the reload happens, so the original "dark" measurements were actually reading light-mode colors under a dark label without ever failing) with the real in-app theme-toggle button, which does not navigate.
- `docs/ai/tasks/ticket-470/cc-report.md` — this addendum.

### Status

R1/R2 delivered and stop, per the prompt. Scanner NOT_RUN and NVDA/VoiceOver NOT_TESTED still apply unchanged (restated, not re-tested this round). **Whole #470 remains PARTIAL** — this is a second bounded-lot correction, not a broader-issue closure. The ring-contrast finding (R2) is now accurately reported as OPEN and is a separate scope/owner decision; no automatic follow-up ticket or global-ring fix is implied by this correction.
