# #446 — CC report

Executed per `docs/ai/tasks/ticket-446/approved-prompt-v1.md` (Jonesy-approved, binding clarifications C1–C4). Scope: reverse the existing Best sites score legend so it reads bad/low/red on the LEFT to excellent/high/green on the RIGHT. Ranking and scoring unchanged.

## Changed rows/colors

| Row | Before (left → right) | After (left → right) |
|---|---|---|
| Labels | excellent → goodQuality → fair → poor → bad | bad → poor → fair → goodQuality → excellent |
| Numeric guide ticks | 70 → 50 → 30 → 15 → 0 | 0 → 15 → 30 → 50 → 70 |
| Gradient | #22c55e → #84cc16 → #facc15 → #f97316 → #ef4444 | #ef4444 → #f97316 → #facc15 → #84cc16 → #22c55e |

All three rows are now derived from a single `LEGEND_STOPS` array (`[{labelKey:"bad",tick:0,color:"#ef4444"}, …, {labelKey:"excellent",tick:70,color:"#22c55e"}]`) in one increasing order, per C1 — no `flex-row-reverse`, no CSS transform; each row renders its own values already in the displayed left-to-right order, so DOM/reading order matches the visual order honestly.

## File list

- `src/components/ScoreLegend.jsx` (+23/-10) — the only production change. Confirmed, via a repo-wide search, that `Top5Leaderboard.jsx` (line ~400, `<ScoreLegend t={t} />`, immediately after the ranked table, inside the same `top5.length > 0` block) is the **only real caller**; both existing test files mock it trivially.
- `src/components/ScoreLegend.test.jsx` — new (13 tests).
- `src/components/Top5Leaderboard.scoreLegendIntegration.test.jsx` — new (2 tests, C3).
- `tests/e2e/score-legend-reversed-ticket-446.spec.js` — new (2 real-Chromium tests, C4).

## Before / after

- Before: labels "Excellent · Good · Fair · Poor · Bad" over a green-to-red gradient with ticks "70 · 50 · 30 · 15 · 0".
- After: labels "Bad · Poor · Fair · Good · Excellent" over a red-to-green gradient with ticks "0 · 15 · 30 · 50 · 70" — confirmed in both the unit tests (jsdom) and real Chromium (screenshots below).

## Preserved pre-existing distinction (reported, not aligned)

`src/ui/scoreStyles.js`'s `scorePillClass` uses its own, different weekly-score thresholds (`>=60`/`>=45`/`>=30`/`>=15`/else) for the per-row score pill color, which is **not** the same as the legend's 70/50/30/15/0 guide ticks (equal-spaced labels, never claimed as exact category boundaries). This mismatch predates this ticket and is unchanged by it, per the approved prompt's explicit "do not harmonize ticks/cutoffs under this reversal task."

## Tests

- `src/components/ScoreLegend.test.jsx` (13/13 pass) — uses the real merged `translations` object (`translations[lang]?.[key] ?? key`), run for both `en` and `is`:
  - Label order, tick order, and gradient-stop order (jsdom-normalized `rgb(...)`, confirmed via a throwaway scratch render that jsdom normalizes `#ef4444` etc. even inside the `linear-gradient(...)` string — never raw hex) as three independent assertions.
  - Endpoint/middle association: 0/bad/red left, 30/fair/yellow middle, 70/excellent/green right.
  - **C2 mutation proof**: three local-only test fixtures (`LabelsOnlyWrongLegend`/`TicksOnlyWrongLegend`/`GradientOnlyWrongLegend`, never imported into the app) each reintroduce the OLD order in exactly one row while keeping the other two correct — confirming each row's own assertion fails for that row alone and passes for the other two, so no assertion could pass "by accident." Additionally, a read-only `git show HEAD:...` scratch copy of the actual pre-fix component (imported by a temporary, now-deleted test file — never a worktree reversal) confirmed all three real assertions fail against the genuine original code before being deleted.
  - DOM-order/static-semantics guard: no `flex-row-reverse` class, no `transform` style, no new `button`/`input`/`[tabindex]` anywhere in the legend.
- `src/components/Top5Leaderboard.scoreLegendIntegration.test.jsx` (2/2 pass, C3) — renders `Top5Leaderboard` with the **real** `ScoreLegend` (no mock): ranked rows stay highest-first with unchanged score text (60/50/40), and the real legend's labels row is confirmed, via `compareDocumentPosition`, to follow the table in the new bad→excellent order in the actual rendered DOM.
- Existing suites (`Top5Leaderboard.analytics.test.jsx`, `Top5Leaderboard.windShelterCopy.test.jsx`) — both still mock `ScoreLegend` exactly as before (their own `vi.mock` lines untouched); 61/61 total across all 5 related files, no weakened/removed assertion.
- `tests/e2e/score-legend-reversed-ticket-446.spec.js` (2/2 pass, real Chromium, real app, never mocked) — one scored site through the real chain (season-independent: only the static legend is under test here, not ranking order, so winter/summer scoring ties are a non-issue). IS phone (~375px, touch) and EN desktop, after scrolling the legend into view:
  - Five labels' bounding boxes in strictly increasing left-to-right order, no horizontal overlap between neighbors (±1px rounding tolerance), none clipped past the viewport edges.
  - Numeric ticks' bounding boxes aligned with their corresponding labels (within 40px).
  - The bar's real computed `background-image` contains `rgb(239, 68, 68)` (red) before `rgb(34, 197, 94)` (green) in string order — the real-browser equivalent of the jsdom gradient-order assertion, not a canvas-pixel sample (not needed: the computed style string already names every stop in order).
  - `toBeVisible` alone was never used as evidence — every claim above is a measured bounding box or a parsed computed-style string.
  - Evidence: `docs/ai/tasks/ticket-446/evidence/{is-phone-legend-reversed,en-desktop-legend-reversed}.png`.
- `npx eslint` on all touched files — clean. `npm run build` — succeeds (pre-existing large-chunk warning only).

## Preserved ranking/score evidence

No change to `scoring.js`, `src/ui/scoreStyles.js`, ranking/sorting/tie-breaks, candidate selection, forecast inputs/cache/provider, entitlements/feature definitions, checkout/analytics/storage, the #467 native site buttons/row-selection analytics, the #469 wind/shelter block, or any other map/legend system. The integration test above directly confirms ranked rows/scores are byte-identical to before this change.

## Limitations

- Real device/screen-reader/other-engine/production verification were not performed, per scope — only Chromium (IS phone emulation, EN desktop) was exercised.
- No exhaustive device or accessibility matrix was built for this static label reversal, per the prompt's own explicit instruction not to.

## Work-hour note (Rannís)

Retrospective agent-effort estimate only, not a logged timer: roughly 1.5–2 agent-hours (read-first audit of `ScoreLegend.jsx`/its single caller/`scoreStyles.js`, the single-source-array reversal, the new unit test file including the per-row mutation proof and the pre-fix scratch verification, the real-browser bounding-box/gradient spec, and this report). Human/owner review time is not tracked here and unknown. This is not a payroll or grant-accounting record, and no such system was written to.
