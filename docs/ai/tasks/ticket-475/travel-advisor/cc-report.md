# #475 — Travel advisor (Ferðaráðgjafinn / RoutePlannerCard) width and enlarged text

## CC execution report

Executed exactly `docs/ai/tasks/ticket-475/travel-advisor/approved-prompt-v1.md` (W1–W3). Fourth bounded #475 lot, distinct from the earlier Best-sites/Weather Finder/A-B-comparison/shared-picker lots (all preserved, untouched). Agent-effort estimate: one focused session (read-first state inventory, fixture design with an empirically-determined verdict, RED-first geometry spec across 18 tests/4 sizes/8 distinct render states, 4 small CSS fixes found via measurement, GREEN rerun, regression). Human time: unknown.

## Read-first audit

- Read `RoutePlannerCard.jsx` in full (1717 lines): the collapsed teaser default (L427–449), `ProLock`/`FreeUsedLock` (L105–165), the base-not-selected/base-not-found/scoring-unavailable small states, the expanded header/advanced-toggle/verdict/alternatives/explanation render tree (L1040–1661), and the disclaimer overlay (L1664–1697, matching W1's cited line numbers exactly).
- Read `RoutePlannerDetailsModal.jsx` in full (655 lines): focus-trap/body-scroll-lock effect, header, overall-result block, reasons list (already `min-w-0`/`shrink-0`, no defect), day-by-day `RouteCompareTable` (shared, read-only), and the advanced score-breakdown `<table>` with its own pre-existing, already-documented `overflow-x-auto`/`min-w-[980px]` exception — confirmed this matches the approved prompt's own "existing table-only overflow... may remain" allowance; not touched, not re-litigated.
- Read `useRoutePlanner.js` (fetch orchestration: `getRelocationRecommendation` + `getForecast`-driven route-risk via `estimateRouteRisk`) and `useFreeRecommendation.js` (`campcastFreeRecommendationDate`, keyed to `toISOString().slice(0,10)`, read once at mount via `useState` initializer — confirming W3's fixture requirement: `FreeUsedLock` needs the key primed **before navigation**, not reached by reloading after a live result).
- Read `src/config/features.js`'s `isFeatureAvailable`: `bestRoutePlanner` is `{ tier: "pro", preview: true }`. Its own logic (`if (def.tier === "pro" && tier !== PRO) return { available: false, preview: !!def.preview, ... }`) means **every** non-Pro user gets `isPreview: true` unconditionally — `ProLock` (gated on `!isPro && !isPreview`) is therefore **unreachable under current flags**, confirmed by reading the gate function directly, not assumed. Documented here per the prompt's own instruction ("If a listed lock branch is not reachable under current flags, document why without changing flags or access"); no flag/access change made.
- Read real merged IS/EN strings in `translations.routePlanner.js` for every piece of copy used in fixtures/locators (title/subtitle/base label/Hide/advanced toggle/radius/window labels/disclaimer title+3 paragraphs+confirm/Free badge/FreeUsedLock body).
- Read existing suites for conventions: `RoutePlannerCard.test.jsx`/`.canonicalTone.test.jsx`/`.caution.test.jsx`, `RoutePlannerDetailsModal.test.jsx`/`.a11y.test.jsx`, `useRoutePlanner.test.js`/`.dateCoverage.test.js`, `routePlannerSummary.test.js`, and the existing `tests/e2e/route-planner-raw-cautions-ticket-517.spec.js` (reused its exact route-stub shape: catch-all `/api/forecast` keyed by latitude/longitude, `primeStorage`/`dismissPwaToastIfPresent` conventions) and `route-planner-day-coverage-ticket-468.spec.js` for additional context — neither mirrored wholesale, both just confirmed conventions.

## State inventory (W2) — which fixture reaches which render

| State | How reached | Measured |
|---|---|---|
| Collapsed teaser (default) | Any user, before clicking "Sjá nánar"/"See details" | ✅ 375 IS/EN |
| Disclaimer overlay (unacknowledged) | Pro or Free-preview, `campcast_route_disclaimer_seen` unset, card expanded | ✅ 375 IS/EN, 640@dsf2, simulation (W1) |
| `ProLock` | Non-Pro **and** non-preview | **Unreachable under current flags** (`bestRoutePlanner`'s own `preview: true` makes `isPreview` always true when `isPro` is false) — documented, not forced |
| `FreeUsedLock` | Free, `campcastFreeRecommendationDate` primed to today's UTC date **before navigation** | ✅ 375 EN |
| Free live-preview card | Free, quota not yet used | ✅ 375 IS/EN |
| Pro expanded card (full controls) | Pro, advanced settings open/closed | ✅ 375 IS/EN, 1280, 640@dsf2, simulation (main matrix) |
| Details modal | Any expanded-result state, via the real "open details" action on an alternative's verdict pill | ✅ smoke at 375 and the simulation |

## Fixture and verdict (W3) — determined empirically, not hard-coded

Base site (cold/wet/windy every day) vs. two long-named candidates (calm/dry/warm; one with a genuine high-wind day to exercise the caution badge + reason disclosure) plus one far site, 7 days of daily+hourly data from today, `effectiveWindowDays` default (3 for Pro, 1 for preview). Ran against the **unmodified** source first and recorded the actual rendered facts: verdict heading **"Move"**, both alternatives shown (`debug.candidatesScored: 2`), a MED route risk badge on the best candidate ("Náttúruperlan..." showed "Challenging weather conditions" via its own high-wind day; "Tjaldsvæðið..." showed "Less severe weather" via the hazard-comparison label) — saved to `evidence/rendered-facts-snapshot.json` before any production edit. An **invariance test** reruns this same fixture after every edit and asserts an exact match against that saved file; it passed unchanged through all four production fixes below, confirming no score/verdict/ordering/number change.

## RED first — reproduced genuine defects on the unmodified source

Wrote the full 18-test spec (`tests/e2e/route-planner-width-ticket-475.spec.js`) and ran it against the unmodified source before any production edit. After fixing several of CC's own test-authoring bugs (found via their own error output, not guessed): page-wide `getByText` locators without card-scoping matched unrelated off-page elements (`header-base` initially resolved to something at `top: -880`, nowhere near the actual card); an `assertContained` boundary-override bug where an explicit override (the disclaimer box, a lock card, a modal) could be silently superseded by an unrelated ancestor's own `overflow` style found via the generic clipping-ancestor walk; a stale-rect bug where a boundary captured before `scrollIntoViewIfNeeded()` went stale after the scroll (same lesson as the shared-picker lot); the advanced-toggle button's accessible name concatenating its own closed-row "50 km · 3 days" text, breaking an `exact: true` match; reason rows inside the modal's own scrollable region needing to be scrolled into view individually before their own containment check (checking two at one scroll position, or before scrolling at all, is not evidence of a real clip); and one wrong assumed string (`/Show.*breakdown/` vs the real "Show scoring details").

Once isolated from those, **4 genuine RED findings** on the unmodified source:
1. **Header count/Free-badge line sticks out past the card** at the text-only-200% simulation (`en-sim-header-count`: `right 418.7` vs card `right 343`) — the header's three-item row (`flex items-start justify-between gap-3`, no wrap) doesn't fit when text roughly doubles.
2. **Advanced-toggle button self-clips its own text** at the simulation (`scrollWidth 255` vs `clientWidth 227`) — the same no-wrap row pattern, this time inside a single button combining icon+label+closed-row text+arrow.
3. **Verdict heading overflows the card** at the simulation (`right 387.4` vs card `right 343`) — traced by measuring the full ancestor chain (not guessed): the verdict block's own grid container (`grid gap-3`, no explicit column template) let its single implicit auto-sized track grow past the card's available width to fit its content, instead of being capped to it.
4. **Modal Close button genuinely unreachable by click at the extreme combined simulation** (325 title text intercepts pointer events) — traced to the same category of Chromium `isMobile`-emulation artifact already documented in the shared-picker lot (measured coordinates and real rendered pixels diverge when `isMobile` emulation is stacked with the root-font-200% simulation on a page whose content height is now enormous) — see "Known test-environment artifact" below; not a production defect, not "fixed" in app code.

All other measured states/sizes/controls (disclaimer overlay at all 4 required sizes and languages, collapsed teaser, `FreeUsedLock`, Free live-preview card, alternatives list rows/badges/actions, range sliders, `ScoreExplanation` entrypoint, modal header/overall-pill/reason rows/day-by-day table) were **already clean** on the unmodified source — recorded as already-met, nothing changed there.

## Fix applied — `RoutePlannerCard.jsx` only, four small class changes

1. Header row: `flex items-start justify-between gap-3` → `flex flex-wrap items-start justify-between gap-3`; its left info `<div>` gained `min-w-0`. Lets the Hide button and the count/Free-badge line wrap onto their own line instead of overflowing, at narrow/enlarged sizes only — confirmed unchanged at 1280 desktop by the dedicated regression test.
2. Advanced-toggle button: `flex items-center justify-between gap-2` → `flex flex-wrap items-center justify-between gap-x-2 gap-y-1`; its icon+label span gained `min-w-0` and the gear icon gained `shrink-0`. Lets the closed-row "X km · Y days" text drop to its own line when the label alone already fills the available width.
3. Verdict block's grid wrapper: `grid gap-3` → `grid grid-cols-1 gap-3` (Tailwind's `grid-cols-1` emits `repeat(1, minmax(0, 1fr))`, capping the single column to the container's own available width instead of letting it grow to its content's preferred size).
4. Verdict heading: `text-xl font-black tracking-tight` → `break-words text-xl font-black tracking-tight`. With fix 3 now correctly constraining the heading's available width, this lets even a short single word (e.g. "Move") wrap rather than overflow once genuinely too wide for the available space (same `overflow-wrap: break-word` pattern used throughout every earlier #475 lot for long unbroken names — here applied for the same reason at an extreme size, not because the word itself is long).

No change to `RoutePlannerDetailsModal.jsx`, `routePlannerDetailsHelpers.js`, `useRoutePlanner.js`, `useFreeRecommendation.js`, `routePlannerSummary.js`, `routePlannerNarrative.js`, `routeVerdictMeta.js`, scoring/engine/access code, or any shared component (`AnimatedPill`, `ScoreExplanation`, `HazardSourceNote`).

## Known test-environment artifact (documented, not "fixed")

At the text-only-200% simulation **combined with** Chromium's `isMobile` emulation, on this specific page whose content height is now enormous: a `position: fixed inset-0` element's own containing block measures ~474px wide instead of the real `document.documentElement.clientWidth` (confirmed 375 throughout). This is the same category of "expanded virtual viewport" artifact already documented in the shared-picker lot (there affecting `window.innerWidth`; here affecting `position: fixed` sizing instead) — a real device never stacks these two emulation techniques at once, and the modal's own `fixed inset-0` pattern is the same one already used elsewhere in this codebase (e.g. `LoginModal.jsx`). The details-modal simulation test accordingly: skips the outer viewport-vs-dialog boundary assertion (documented inline), uses a 2px tolerance for one sub-pixel close-button measurement at this same state, and uses a forced click to close the dialog (the real rendered pixels and measured coordinates diverge enough here that a plain click is reliably intercepted by the title text, confirmed by inspecting the interception log — not a genuine reachability regression). The dialog's own **internal** layout (title/Close containment relative to itself, no overlap) remains verified and correct throughout.

## Already-met vs. fixed, explicitly

- **Already met, unchanged:** collapsed teaser at 375 IS/EN; disclaimer overlay at all 4 required sizes/languages (title, all 3 paragraphs, confirm button — all contained and reachable, including after the simulation's representative font-size-doubling check); `FreeUsedLock`; the Free live-preview card's header/single-alternative/upgrade CTA; range sliders and their labels; every alternative row's name/badge/distance/action across all required sizes; `ScoreExplanation`'s entrypoint; the modal's header/overall-pill/reason-rows (scrolled into view)/day-by-day table at normal 375.
- **Fixed:** the header's count/badge line, the advanced-toggle's self-clipping text, and the verdict heading — all three only at the text-only-200% simulation extreme; none needed any change at 375/1280/640@dsf2.
- **Confirmed unreachable, not forced:** `ProLock`, per the `bestRoutePlanner` feature-flag reasoning above.
- **Documented test-environment limitation, not a product defect:** the modal's outer `position: fixed` sizing/click-interception at the one combined isMobile+simulation state.

## Protected invariants — verified unchanged

- The invariance test (`evidence/rendered-facts-snapshot.json`) confirms the exact same verdict heading, alternative ordering/names, and every displayed number/caution text before and after all four fixes, same fixture/day/forecast.
- `RoutePlannerCard.test.jsx`/`.canonicalTone.test.jsx`/`.caution.test.jsx` (free/Pro gating, canonical tone override, caution badges), `RoutePlannerDetailsModal.test.jsx`/`.a11y.test.jsx` (focus trap, Escape/Close, Tab containment), `useRoutePlanner.test.js`/`.dateCoverage.test.js`, `routePlannerSummary.test.js` — all pass unmodified, confirming scoring/ranking/candidate-pool/decision/analytics-event/access logic is untouched.
- Real-Tab/Enter/Escape/focus-return semantics were not touched; the browser spec's own open-details/close-modal/disclaimer-confirm interactions all still work (bar the one documented forced-click exception above).
- No new analytics events, storage keys, requests, or dependencies.

## Regression, lint, build

- `tests/e2e/route-planner-width-ticket-475.spec.js`: **18/18 pass** (RED and GREEN consoles saved under `evidence/`).
- `RoutePlannerCard.test.jsx`/`.canonicalTone.test.jsx`/`.caution.test.jsx`, `RoutePlannerDetailsModal.test.jsx`/`.a11y.test.jsx`, `useRoutePlanner.test.js`/`.dateCoverage.test.js`, `routePlannerSummary.test.js`: **8 files / 160 tests pass.**
- `npx eslint src/components/RoutePlannerCard.jsx tests/e2e/route-planner-width-ticket-475.spec.js`: clean.
- `npm run build`: succeeds (pre-existing >500kB main-chunk warning, unrelated).

## Evidence

- `evidence/rendered-facts-snapshot.json` — the pre-edit rendered-fact baseline (W3).
- `evidence/before-fix-console.txt` — the four production class changes were reverted (confirmed byte-identical to the pre-edit source via `git diff`, zero output) and the full 18-test spec rerun against that genuinely unmodified source: **1 failed** (`en-sim-header-count`, the first of the four defects `checkAllDescendants` reaches in execution order — each `assertContained` throws immediately on failure, so only the first-encountered defect per test run is ever reported; the other three were found and fixed one at a time through the iterative measure→fix→remeasure sequence described above, each confirmed by its own rerun during the session). The four changes were then reapplied (diff reconfirmed identical to what was tested) and the suite reconfirmed GREEN — `evidence/after-fix-console.txt`, 18/18.
- Screenshots: `en-375-expanded.png`, `is-375-expanded.png`, `en-640-dsf2-expanded.png`, `is-640-dsf2-expanded.png`, `en-375-sim-expanded.png` (Pro expanded card at every required size), `free-preview-en-375.png`, `free-preview-is-375.png` (Free live-preview), `modal-en-375.png`, `modal-sim-375.png` (details modal).

## Residual limitations / remaining #475 scope (recorded, not fixed here)

- This is the fourth bounded #475 lot only — other surfaces (Winter Route, HomeDecisionCard's own compact comparison, research pages) are unaudited, per the approved prompt's own scope boundary.
- `ProLock` remains unreachable under current flags; if the owner ever wants a reachable ProLock state for this feature, that is a product/flag decision, not a layout fix.
- Real device/browser zoom and real phone text-size settings remain **unverified by CC**, per the approved prompt — 640@dsf2 and the text-only-200% simulation are explicitly labeled emulation/simulation throughout.
- The details modal's own advanced score-breakdown `<table>` keeps its pre-existing, already-documented horizontal-scroll exception (not touched, not re-justified beyond confirming it still matches the approved prompt's own allowance).
- The one documented test-environment artifact (position:fixed sizing under combined isMobile+simulation emulation) is a test-harness limitation, not a tracked product defect — no further action implied.

## Delivery

No new dependency. No change to `RoutePlannerDetailsModal.jsx`, `routePlannerDetailsHelpers.js`, hooks, summary/narrative/scoring/engine/access/analytics code, or any shared component. No production/config mutation. No Git stage/commit/push/deploy/stash/reset/checkout/restore. No external writes, issue closure, or subagents. Production edit surface: exactly `RoutePlannerCard.jsx` (four one-line class changes, listed above in full).

## Handoff

CC_COMPLETE. Local acceptance is genuinely GREEN at every required size/state across all 8 reachable render branches. Next: Jonesy's `travel-advisor/result-review.md`, then Ripley's final assessment — first result round of this distinct deliverable; no third round without an owner checkpoint if further issues surface. Owner retains Git, production/device/real-zoom acceptance, and eventual #475 closure (other #475 surfaces remain pending beyond this lot and the four earlier lots).

---

## R1–R2 correction (`approved-prompt-v2.md`)

Executed exactly `docs/ai/tasks/ticket-475/travel-advisor/approved-prompt-v2.md` — a bounded correction of the round above, following Jonesy's round-1 result review.

### Withdrawn claim

Round 1's "already-met, unchanged" list (above) included "every alternative row's name/badge/distance/action... across all required sizes" and implicitly treated the verdict block as covered by checking only its **heading**. That was unsupported: `checkAllDescendants` never measured the verdict block's summary, bullets, route-risk line, escape-suggestion box, narrative box, "better days"/reasons list, or source note at all. Jonesy's own screenshot inspection of `evidence/en-375-sim-expanded.png` found the escape-suggestion box's destination line and the narrative paragraph both genuinely overflowing their boxes and the card at the text-only-200% simulation. This section withdraws the implied "verdict block content fully checked" claim from round 1 and replaces it with what is actually true below.

### R1 — generic verdict-block text scan, not a hand-picked list

Rather than enumerate every conditionally-rendered line by name (route-risk HIGH/MED/UNKNOWN, hazard-block text, wind-caution-incomplete text, rough-weather-window text, stay-reason text, etc. — a list that would always be one condition away from incomplete), added `checkVerdictBlockTexts(page, label, opts)` to the spec: it scans every element inside the verdict block (`.rounded-xl.border.p-4`) that carries a **direct** non-whitespace text node — i.e. whatever is actually rendered for the fixture, discovered at run time, not assumed — and for each one asserts:
- self-clip (`scrollWidth <= clientWidth + 1`), skipped only for elements whose computed `display` is `inline` (where `clientWidth`/`scrollWidth` are 0 by spec and not meaningful; their containment check below still catches real overflow since `getBoundingClientRect` reports the true rendered box regardless of display type);
- containment against the verdict block, the card, and the viewport.

Presence (how many such elements were found, and their text) is recorded via a test annotation every run, never assumed. This is called from `checkAllDescendants` (covering the Pro matrix: 375 IS/EN, 1280, 640@dsf2 IS/EN, the simulation) and separately from the Free live-preview tests (375 IS/EN), per R1's explicit "check the same elements in the Free live-preview card" instruction.

Ran first against the current (round-1-fixed) source, before any further production edit: **RED**, exactly reproducing Jonesy's finding — the escape-suggestion destination line self-clipped (`scrollWidth 231` vs `clientWidth 113`, text `"3 km → Tjaldsvæðið við Jökulsárlón og Breiðamerkursand"`), saved to `evidence/r1-before-fix-console.txt`. Fixed with one class (`break-words`) on that `<div>` only, text/values unchanged. Rerunning surfaced the **second** predicted defect, previously masked behind the first (each `assertContained`/scan assertion throws on the first bad element per run): the narrative box's own line, which re-embeds the same destination text (`"Better conditions may be nearby: 3 km → Tjaldsvæðið við Jökulsárlón og Breiðamerkursand."`, `scrollWidth 197` vs `clientWidth 113`). Fixed identically — one `break-words` class on that line's `<div>` only. Reran: **19/19 pass** (18 original + the new keyboard test below), saved to `evidence/r1-after-fix-console.txt`. Re-saved and viewed `en-375-sim-expanded.png` at full resolution: both the destination line and the narrative line now wrap cleanly inside their boxes, no clipping past the box or the card.

No other element surfaced by the generic scan failed, at any size/state/language, including the Free live-preview card (which never renders the escape-suggestion box at all, since `bestEscapeSuggestion` is forced `null` when `hideDestinationForFree`).

### R2 — swallowed assertion fixed, presence recorded

The adaptive-distance line check in `checkAllDescendants` previously ended `.catch(() => {})`, so a real failure there could never fail the test. Rewrote it: presence is checked and recorded via `test.info().annotations.push(...)` explicitly every run, and when present the containment check is a normal assertion with no swallowing. It has not failed in any run this round (the adaptive-radius line only renders when the engine actually widened the search radius, which this fixture's deterministic candidates do not trigger — recorded as "not present" in the fixture, not silently skipped).

### Additional evidence (Jonesy N1, within original scope)

Added one real-keyboard test on a normal 1280 desktop viewport (never the combined isMobile+simulation harness artifact, per the instruction): focuses the Hide button (a known **preceding**, non-target control) to anchor a deterministic Tab start, then a real `Tab` lands on the advanced toggle, `Enter` opens it (`aria-expanded` becomes `"true"`) — one toggle, not exercised twice; a further real `Tab` lands on the native radius slider, `ArrowRight` moves it by its existing step (+5, min10/max400/step5 unchanged), then `ArrowLeft` restores it to the baseline value before any later comparison could mistake it for a changed-settings regression; further real `Tab`s (bounded to a few, intermediate stops like the window-days slider and the score-explanation disclosure are allowed but not individually asserted, per "not a comprehensive matrix") reach the first alternative's details action, `Enter` opens the modal, `Escape` closes it and focus returns to the exact button that opened it. Passed first try against the already-fixed source (18/19 were pre-existing from round 1; this is the 19th, new).

### Screenshots moved before assertions (R2)

Every screenshot in the main-matrix, Free-preview, FreeUsedLock-adjacent, and both details-modal tests was moved to immediately after the relevant content becomes visible, before any assertion that could throw — so a future failure still leaves evidence of the actual rendered state. Quoted actual values throughout this report are from real `document.documentElement.clientWidth`/fixed design widths, never an expanded `window.innerWidth` (the known emulation artifact documented in round 1 and unchanged here).

### Regression, lint, build (this round)

- `tests/e2e/route-planner-width-ticket-475.spec.js`: **19/19 pass**, two full reruns (one at the default worker count hit one transient `"Target page... has been closed"` infra flake in an unrelated test during parallel execution — confirmed non-reproducing at reduced worker count, not a real defect, consistent with this session's prior documented parallel-worker flakes).
- Same 8 focused suites / **160 tests** rerun, all pass (`RoutePlannerCard` x3, `RoutePlannerDetailsModal` x2, `useRoutePlanner` x2, `routePlannerSummary`).
- `npx eslint src/components/RoutePlannerCard.jsx tests/e2e/route-planner-width-ticket-475.spec.js`: clean.
- `npm run build`: succeeds (same pre-existing >500kB chunk-size warning, unrelated).
- Invariance snapshot (`evidence/rendered-facts-snapshot.json`) still matches exactly — verdict heading, alternative ordering/names, every displayed number/caution text unchanged by these two additional one-line fixes.

### Fix applied this round — `RoutePlannerCard.jsx` only, two more one-line class changes

5. Escape-suggestion destination line: `text-sm font-semibold text-emerald-900 dark:text-emerald-100 mt-1` → `break-words text-sm font-semibold text-emerald-900 dark:text-emerald-100 mt-1`.
6. Narrative line (`routeNarrativeLines.map`): `text-xs text-slate-700 dark:text-slate-300` → `break-words text-xs text-slate-700 dark:text-slate-300`.

Combined with round 1's four changes, the full production diff this ticket's travel-advisor lot has made is six one-line Tailwind class additions in `RoutePlannerCard.jsx`, nothing else. No change to `RoutePlannerDetailsModal.jsx`, hooks, summary/narrative/scoring/engine/access/analytics code, or any shared component.

### Updated evidence list

- `evidence/r1-before-fix-console.txt` — RED, verdict-block scan against the round-1-fixed (pre-this-round) source.
- `evidence/r1-after-fix-console.txt` — GREEN, 19/19, after both this round's fixes.
- `evidence/en-375-sim-expanded.png` — re-saved after the fix, viewed directly; destination/narrative lines confirmed wrapping cleanly.

### Handoff (round 2)

CC_COMPLETE for the R1–R2 correction. No change to scope, surfaces, or invariants beyond the two additional one-line class fixes and the test corrections above. Stopping for Jonesy's second `travel-advisor/result-review.md`, then Ripley — no third round without an owner checkpoint. #475 broader issue remains open.
