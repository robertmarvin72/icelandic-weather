# #475 — Travel advisor width and enlarged text

## Ripley initial prompt v1 — PROMPT_REVIEW

Discussion only; no implementation. Owner authorizes bounded responsive fixes to Ferðaráðgjafinn / Betra veður í nágrenninu on IS/EN and phone, preserving calculations, recommendations and access. Jonesy appends APPROVED/REVISE; execution only from a later approved-prompt-vN.md referenced by CURRENT READY_FOR_CC. Preserve accepted Best-sites, Finder, A/B and shared-picker changes. Owner reports latest shared-picker lot committed/pushed and production/phone/ISEN accepted; this alone is not explicit actual200% zoom acceptance. #475 overall stays open. #505 observation and stale #461 spec are separate work.

### Read first / exact surface

Read current workflow/applicable instructions and actual RoutePlannerCard.jsx, its immediate App call/props, RoutePlannerDetailsModal.jsx and helpers, real merged IS/EN copy, hook/free recommendation/feature-gate logic and focused tests. Helpers/hook/summary calculations read-only. Read earlier #475 result corrections: outer-card fit is insufficient, mobile innerWidth may expand, and green expected-defect probes must not disguise a known failure. Use actual current code, not screenshots or assumptions from unrelated route-weather page.

This lot is the homepage advisor card: collapsed/expanded header, base site, Pro advanced radius/day settings, verdict text/cautions, nearby alternatives and explanation, plus its own details modal if a demonstrated resize defect blocks the card's details action. NOT Winter Route / Ferðaveður, HomeDecisionCard compact comparison, CampsiteComparisonSection or research pages.

Confirmed source candidates to MEASURE, not assumed defects: expanded header is flex items-start justify-between gap-3 with title/subtitle/base name, shrink-0 Hide control and candidate-count/Free badge; advanced toggle is another multi-part flex row; Pro settings include range inputs and adaptive-distance labels; advice contains long destination/narrative/caution text; nearby rows combine names, distances, badges and comparison actions. Details modal carries day rows and a score breakdown. Inventory exact rendered structure/conditions before testing. Don't build a giant mode/decision matrix.

### Bounded reproduction, RED before edits

Use synthetic deterministic data in the real homepage/caller chain with actual translated strings. Establish a small fixture set: one ordinary move/consider alternative with long realistic site names and cautions; one stay/no-better-result state; Free preview/locked and Pro controls as actually supported. Include genuine zero and missing raw wind/gust where already displayed, never invent favorable safe/zero data. Reuse #517/#468 browser conventions without season-dependent expected literals or changing engine inputs to force arbitrary results. Determine stable fixtures against current code, record numerical/result snapshot before layout changes.

Write meaningful Chromium assertions before production edits, run on current source, save RED failures/measurements. A clean size/state is already met, not a reason to change it. If all cases pass, report no change. Required measurements at baseline375 IS/EN, ordinary1280 desktop,640@dsf2 and375 root-font200% simulation:
- root card against intended parent border and FIXED configured viewport;
- every present required descendant against card AND relevant clipping ancestor, text-range/self-clip for actual text: header title/subtitle/base site/Hide/count or Free badge; advanced toggle label/current radius-days/arrow; range labels/inputs/endpoints/adaptive-distance lines; verdict/summary/destination and caution/narrative/source-note text; each alternative name/distance/badge/action; explanation summary/body; Free upgrade control;
- pairwise overlap where siblings share a row, and visible keyboard focus not clipped. No sole toBeVisible/own scrollWidth evidence. Never stop measuring at a whole result-box rect while children overflow.
If own details modal is exercised, open it at phone/enlarged sizes and measure header/Close, day values/labels, breakdown/disclosure controls and content against its clipping/scroller/viewport; first/last rows reachable by vertical scroll, buttons not hidden behind footer. Capture evidence BEFORE assertions which may fail. Normal vertical page/modal scroll is fine. Attribute other-section page overflow with advisor hidden only in scratch browser; use fixed design width/clientWidth not expanding innerWidth as proof. No global overflow suppression.

### Minimal implementation surface

Primary RoutePlannerCard.jsx: local layout/markup/classes only. RoutePlannerDetailsModal.jsx allowed only for a measured details-view defect within this advisor flow, preserving exact data and behavior. Immediate App advisor wrapper may receive a minimal measured sizing constraint, no moving unrelated sections/props. Do not edit generic shared components (AnimatedPill, ScoreExplanation, HazardSourceNote), routePlannerDetailsHelpers, useRoutePlanner/useFreeRecommendation, summaries, scoring, thresholds, feature flags, data/cache/provider/analytics/access logic. If a confirmed defect truly needs such a shared/engine change, STOP with exact failure and smallest proposal before expansion.

Prefer wrap/stack/min-width/word-break/responsive padding; preserve sensible desktop alignment/space. No smaller text, shortened translations, hidden cautions/values/controls, whole-card horizontal panning, clipping or CSS transforms used to fake fit. Long names/words must be readable without hover-only identity. Existing table-only overflow in the details modal may remain if data-table reflow is genuinely unsuitable: measure full data reachable by scrolling with a keyboard/touch path, no whole-modal/card panning; document exception instead of claiming simultaneous visibility. No generic tooltip/modal/framework rewrite or added dependency.

### Protected invariants

No changes to score/order/ties/candidate pool/thresholds/radius-day defaults/adaptive expansion, stay/move/consider decision, destinations, raw wind/gust cautions and completeness, official-vs-internal warning copy, road-risk/missing-data treatment, narrative windows or recommendation summary passed to HomeDecisionCard. Preserve units/null-as-missing/genuine0 and actual date/day coverage. Same fixture must return identical values/verdict/reasons/candidate ordering before/after. Don't rename a caution to simplify geometry.

Preserve Free recommendation limits/preview destination hiding, live-results/lock behavior and paid/manual Pro feature controls; no exposing locked alternatives or turning manual grants into paid. Range sliders remain native with same min/max/step/value/onChange. Collapsed defaults, advanced toggle, alternative action, modal open/close/Escape/focus return and existing analytics event counts/payloads unchanged. No new callbacks, requests, events or storage. Layout changing which line a control occupies must not change which target its click selects.

### Enlargement / practical focused validation

375 CSS-px IS/EN baseline and1280 desktop compare measured before/after; optional320 spot check explicitly not zoom. 640@dsf2 is layout-equivalent emulation of1280-window200% zoom, NOT actual browser zoom. Root-font200% at375 is text-only SIMULATION: assert representative computed sizes and list fixed-px exceptions (many current badges/Hide use10/11px and do not double). Don't claim universal text enlargement. Genuine browser zoom/phone text settings remain owner acceptance unless actually verified. No new automation framework/scanner or exhaustive engine/device matrix.

Use real merged translations, long names/unbroken words and enough alternatives/day rows to exercise actual scroll only where needed. Cover full enlarged controls with Pro fixture, not Free-only that omits controls. Measure Free controls separately. One small real-browser suite with all API/tiles/fonts/Sentry/analytics/other egress stubbed BEFORE navigation; reject unexpected live calls. At enlarged sizes don't drop measurements for lower narrative/alternatives/modal because header passed. Save full relevant card/modal screenshots not cropped behind sticky header.

Real Tab from known preceding control to Hide/advanced toggle, one slider and an alternative/details action. Enter/Space toggles once, Arrow on native slider changes by intended step (keep calculation consequences consistent), touch toggles/opens as before; focus ring visible. If modal included verify Close/Escape returns to initiating control using existing semantics. Programmatic focus on target alone is not traversal proof.

Run relevant RoutePlannerCard suites, modal/a11y tests if included, hook/dateCoverage/summary/raw-caution/free recommendation regressions as determined by actual dependency trace; existing #517/#468 specs where cheap and directly relevant, not all unrelated routes. Focused lint/build. Add meaningful failing-before geometry test rather than class-name mirrors. Keep existing scoring/access/event assertions; report any unrelated failure accurately, nondeterminism alone is no causal proof. No full geometry coverage or scanner/screen-reader audit; #470 waiver unchanged.

### Report / handoff / STOP

Write travel-advisor/cc-report.md and small synthetic evidence. Include already met vs fixed, exact measurements/RED-GREEN sequence, changed files/why, snapshots of unchanged verdict/metrics/reasons/access/actions, truthful desktop changes, enlargement method/exceptions and unverified actual zoom/device acceptance. List remaining #475 surfaces without expanding work automatically. No whole-site/WCAG certification; this lot does not close #475. Actual measured duration if tracked, otherwise retrospective agent-effort estimate/human unknown, no fabricated timesheet/payroll.

No Git stage/commit/push/deploy/stash/reset/checkout/restore, production/config/SQL/credential changes, external writes/issue closure/subagents/dependencies. Preserve working changes; read-only Git/scratch permitted. STOP if required solution exceeds stated files/behavior; owner decides smallest expansion, no hidden hacks. Stop when requested MVP and focused checks pass; review-loop checkpoint before third round on this distinct deliverable applies. Optional polish does not create another round.

CC READY_FOR_CC→CC_IN_PROGRESS→travel-advisor/cc-report.md→CC_COMPLETE; Jonesy travel-advisor/result-review.md; Ripley final. Owner controls Git and real device/zoom/production acceptance.

## Jonesy review

Pending. Append APPROVED/REVISE with concrete blockers separated from optional notes. Check feasible fixture/measurement scope and protected decision/Free-Pro behavior. Review only, no implementation.

## Jonesy review v1

**Verdict: APPROVED** with W1–W3 as conditions (they prevent a measurement gap and two fixture traps, not a redesign) and notes N1–N4. No implementation by me. I read `RoutePlannerCard.jsx` (1717 lines), `RoutePlannerDetailsModal.jsx`, `useRoutePlanner.js`, `useFreeRecommendation.js` and the `App.jsx` call site (L527, a plain `mb-4` block wrapper, no grid). Scope and protected-behaviour sections are sound, and "a clean size/state is already met" is the right stance: several parts of this card already use `flex-wrap` (the alternatives rows at L1408/1518, the caution rows at L1208/1222), so an all-green result for some of it is plausible.

### Conditions

**W1 — The first-visit disclaimer overlay is not in the inventory.** `RoutePlannerCard.jsx` L229/L285–292/L1664–1695: for any Pro or Free-preview user, expanding the card sets `showRouteDisclaimer` unless `localStorage.campcast_route_disclaimer_seen === "true"`, and then an `absolute inset-0 z-20 flex items-center justify-center` overlay (title, three paragraphs, confirm button in a `max-w-md` box) is drawn over the whole card. Two consequences for this lot:
- *Fixtures:* the main matrix must prime that key to `"true"` before navigation. Otherwise the overlay covers every control and intercepts pointer events and the real-Tab path, and any "measured" control is under it. Record in the report that the matrix runs with the disclaimer already acknowledged.
- *Own measurement:* with the key unset, measure the overlay once at 375 IS/EN and at the root-font-200% simulation (and 640@dsf2): title, all three paragraphs and the confirm button against the overlay box, the card and the fixed design width. It is centred inside the card with no scrolling and no `overflow`, so if the card is short (loading/error/collapsed result) and the enlarged text makes the box taller than the card, the box overruns the card top and bottom. Confirm the button stays reachable and nothing is clipped. Keep the localStorage key, confirm behaviour and the absence of dialog semantics as they are (scope).

**W2 — Name every rendered state, including the default one.** The default state is the collapsed teaser (L430–447: `flex items-center justify-between gap-3`, a left `<div>` without `min-w-0`, a `shrink-0` button), which every visitor sees first; the prompt's measurement list is written around the expanded card. Include it at the same four sizes in IS/EN. For non-Pro users the expanded card is one of three different renders: `ProLock` (L105), `FreeUsedLock` (L133), or the live preview card with the Free badge and CTA. Measure all three, and say in the report which fixture reaches which one (see W3). Pro advanced controls open and closed (the closed row carries the "radius km · days" span) are separate states.

**W3 — Two fixture traps.**
- *Free state is consumed per UTC day:* `useFreeRecommendation` stores `campcastFreeRecommendationDate` in localStorage and the card calls `markFreeUsed` on the first live result (L399–409); the next mount in the same storage shows `FreeUsedLock`. Each Free case needs a fresh browser context with clean storage, and the locked case is reached by priming that key to today's UTC date, not by reloading.
- *No verdict literals; snapshot by recording, not by class mirrors:* scoring includes a winter rule (Oct–Apr) and the stay/move/consider result depends on synthetic forecasts, so the fixture must be chosen against current code and assertions must not hard-code "move". The before/after invariance check should be a snapshot of rendered facts (verdict heading text, ordered alternative names, the displayed distances/numbers, the caution texts) saved to the evidence folder from the unmodified source and compared after the edit, same day, same stubs. The hook calls `getRelocationRecommendation` and `getForecast` per candidate, so the route stubs must cover every site in the radius; keep the site list small (a base, two or three long-named candidates, one far site) and reject any unexpected request.

### Notes (not conditions)

- **N1 — Where the likely defects are.** The expanded header (L1042) has up to three flex siblings: the title block (no `min-w-0`, base site name unbroken), the `shrink-0` Hide control, and either the candidates-count div or the Free badge wrapper. Wrapping or stacking that row is the probable fix. The advanced toggle (L1090) and the two range labels are plain blocks; the native ranges are `w-full`. These are hypotheses to measure.
- **N2 — Shared pieces stay read-only.** The alternatives' `AnimatedPill` and the hazard note are shared; if a pill overflows at the simulation, that is a STOP with the exact measurement, as the prompt says.
- **N3 — Details modal looks sound already:** `fixed inset-0`, `max-w-3xl max-h-[85dvh]`, header/footer `shrink-0`, body `overflow-y-auto`, and the only wide element is the `min-w-[980px]` table inside its own `overflow-x-auto`, which the prompt already allows as an exception. Open it once at 375 and the simulation (Pro, via an alternative's details action) and measure; do not edit it unless a defect is shown.
- **N4 — Review loop.** First result review of this distinct deliverable is round 1. Real zoom and phone acceptance remain with the owner; #475 stays open.

### Limits respected
No edits, no Git, no real API/analytics/tile calls, no `.env*` opened, `docs/ai/CURRENT.md` read only.
