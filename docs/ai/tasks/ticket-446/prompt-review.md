# #446 — reverse the visual Top 5 legend

## Ripley prompt v1 — pending Jonesy review

PROMPT_REVIEW only. Jonesy appends APPROVED/REVISE, no implementation. CC executes only a later approved-prompt-vN.md referenced by CURRENT at READY_FOR_CC.

### Owner outcome

Owner explicitly selects [#446](https://github.com/robertmarvin72/icelandic-weather/issues/446) before #470: reverse the existing Best sites legend so it reads from bad/low/red on the LEFT to excellent/high/green on the RIGHT. Ranking and scoring unchanged. #469 is owner committed/pushed, production phone/IS/EN accepted and GitHub closed. #505 monitoring stays parked. #470 is not started.

Entry: homepage → expand Best sites → legend directly below the existing ranked table. Minimum complete change is in the existing ScoreLegend; no redesign, new control, scoring-model work or general scale framework.

### Read and confirm

Read AGENTS.md, CLAUDE.md, docs/ai/README.md/CURRENT.md, src/components/ScoreLegend.jsx, its actual callers via repo search, Top5Leaderboard.jsx (ScoreLegend t prop), src/ui/scoreStyles.js read-only, existing real merged IS/EN keys excellent/goodQuality/fair/poor/bad and Top5Leaderboard.analytics.test.jsx.

Current ScoreLegend has three separate rows: labels excellent/good/fair/poor/bad, gradient green→lime→yellow→orange→red, numeric ticks 70/50/30/15/0. Reverse all three consistently, not just CSS flex direction or just the gradient. Current equal-spaced numbers are existing guide ticks, not a new accurate linear-axis contract. Existing score-pill thresholds are 60/45/30/15, which are not the legend's 70/50/30/15/0 ticks. Do not harmonize ticks/cutoffs under this reversal task; preserve value-to-category associations exactly and report the pre-existing distinction without calling ticks exact category boundaries.

### Authorized minimal implementation

- Left-to-right labels: bad → poor → fair → goodQuality → excellent (actual merged translations, IS Slæmt → Slakt → Sæm → Gott → Frábært).
- Numeric guide ticks: **0 → 15 → 30 → 50 → 70**. Preserve all values, no arithmetic/new scoring.
- Gradient left-to-right: **#ef4444 → #f97316 → #facc15 → #84cc16 → #22c55e**, using the same existing colors reversed.
- Keep text DOM/reading order in the same increasing direction as the visual order; no transform/mirror of text or flex-row-reverse that leaves a misleading accessible reading order. Plain static legend stays static, not a slider/button; do not add tab stops or fake adjustable semantics.
- Reuse current translation keys and layout unless a tiny local wrap/alignment correction is required so the reversed endpoint labels fit phone width. No new wording or tooltip/disclosure needed by default. Existing focus/tooltip interactions in surrounding table must still work; absence of a tooltip on a static legend is not a failure requiring a new feature.
- Keep ranked campsite rows highest-first, IDs, scores, score-pill class mapping/colors, score legend position, native site buttons (#467), wind/shelter block (#469), disclosures and Free/Pro display untouched. Reversing a visual legend must never reverse the top5 data or make low scores rank higher.

### Focused checks

Add a small ScoreLegend.test.jsx using real merged IS/EN translations, asserting exact label order and numeric tick order and reversed gradient color sequence. Check endpoints and middle association (0/bad/red at left, 30/fair/yellow middle, 70/excellent/green right). Tests must fail if any one of the three rows is left unreversed; do not assert only presence of labels. Don't infer geometry from jsdom; use a small real Chromium view for placement.

Run the new component test plus existing Top5Leaderboard analytics/selection tests; these should remain unchanged and continue to verify highest-first fixture order/score text and once-only selection. Add one small integration assertion only if current tests do not establish that the given ranked rows/scores remain unchanged with the real legend. No scoring/service changes needed. Lint touched files and build; no whole geometry/provider suite.

Bounded real-browser verification: homepage expanded Best sites with deterministic same-origin forecast/session mocks and a pinned UTC date. IS phone (~375px touch) and EN desktop suffice; show left/middle/right associations and readable endpoint labels without clipping. Record one clear after screenshot per viewport plus the supplied owner screenshot/current source as before evidence. Scroll legend into viewport and use bounding-box/intersection checks if claiming visibility, not toBeVisible alone. Do not create an exhaustive device or accessibility matrix for static label reversal. No live weather/analytics/payment/tile calls; block/record unexpected external requests, supply valid PNG stubs if the lazy map loads. Use existing browser/test setup, no dependency. Real-device/screen-reader/other-engine/production verification remain unverified unless actually performed.

### Boundaries / report / workflow

No changes to scoring, thresholds, normalization, ranking/sorting/tie-breaks/candidates, recommendation/voice, forecast inputs/cache/provider, entitlements/feature definitions, checkout/analytics/storage or other map/legend systems. No #470 work, broad contrast audit, #469 compass/color follow-up, #468 engine-zero fix or #505 changes. If actual callers reveal a broader incompatible contract, report exact impact and ask owner before expanding; routine presentation reversal is authorized.

Write docs/ai/tasks/ticket-446/cc-report.md: changed rows/colors, file list, before/after, relevant tests/browser results, preserved ranking/score evidence and limits. Any hours are actual duration if known or explicitly labelled retrospective agent-effort estimate with basis; human hours unknown, no payroll claims or spreadsheet writes. Stop when reversal works and relevant checks pass; no optional polish loop.

No stage/commit/push/deploy/stash/reset/checkout/restore, no GitHub/Drive/settings writes, no secret/.env reads, no new dependency/subagent. Read-only Git/scratch copies allowed; preserve owner's worktree. CC follows READY_FOR_CC→CC_IN_PROGRESS→cc-report.md→CC_COMPLETE. Jonesy writes docs/ai/tasks/ticket-446/result-review.md; Ripley final follows. Owner controls Git and issue closure.

## Jonesy review v1

**Verdict: APPROVED with binding clarifications C1–C4.** The prompt is correctly minimal: one component, three rows reversed together, no threshold or ranking work. No implementation was done in this review.

### Verified against source

- `ScoreLegend.jsx` is exactly as described: labels `[excellent, goodQuality, fair, poor, bad]`, `linear-gradient(to right, #22c55e, #84cc16, #facc15, #f97316, #ef4444)`, ticks `70, 50, 30, 15, 0`, three separate rows (the label and tick rows use `justify-between`). The only caller is `Top5Leaderboard.jsx` (`<ScoreLegend t={t} />` inside the `top5.length > 0` table block).
- Merged translations: `excellent/goodQuality/fair/poor/bad` exist only in `translations.common.js` (EN Excellent/Good/Fair/Poor/Bad, IS Frábært/Gott/Sæm/Slakt/Slæmt), no shadowing in other files, and all five labels are distinct in both languages (the current `key={label}` is safe).
- `scorePillClass` thresholds are 60/45/30/15 against the legend's 70/50/30/15/0 ticks, as Ripley says; leave it alone.
- **Both existing Top5Leaderboard suites mock the legend** (`vi.mock("./ScoreLegend", () => null)` in `Top5Leaderboard.analytics.test.jsx` and the #469 copy test), so no existing test renders the real legend with the real table.
- In jsdom the gradient is normalized: `style.background` for the current source returns `linear-gradient(to right, rgb(34, 197, 94), rgb(132, 204, 22), …)`, not the hex string.

### Binding clarifications

**C1 — one ordered definition, all three rows.** Derive labels, ticks and gradient stops from the same increasing order (bad 0 → excellent 70), or at minimum reverse all three and prove each independently. Keep the label-to-tick pairing by index (bad/0, poor/15, fair/30, goodQuality/50, excellent/70) and the color stops in the stated order. No `flex-row-reverse`, no CSS transform.

**C2 — the new unit test must be able to fail per row, and must handle jsdom's color normalization.** Assert the label order, the tick order and the gradient stop order as three separate assertions, comparing colors in a form jsdom actually returns (rgb values, or a small parser), not raw `#ef4444` strings, which would fail against correct code or force a weaker check. Show with a mutation (swap only the labels, only the ticks, only the gradient, in turn) that each assertion kills its own mutant. Use the real merged IS and EN translations.

**C3 — the "existing tests stay unchanged" check does not cover the real legend, so the optional integration assertion is required.** Add one small test that renders `Top5Leaderboard` with the real `ScoreLegend` (no mock) and asserts the ranked rows/scores are unchanged (highest-first, same score text) and that the legend follows the table in the new order. Do not remove the existing `vi.mock` lines from the old suites.

**C4 — browser fixture and measurements.** The legend only renders when `top5` is non-empty, so the browser fixture needs at least one scored site through the real chain; reuse the #467 pattern with a season-independent order assertion or a pinned date (winter ties are fine here because only the legend is under test, but state it). On IS phone (~375 px, touch) and EN desktop, measure the legend with bounding boxes after scrolling it into view: five labels left-to-right in increasing order, no horizontal overlap between neighboring labels, none clipped by the container edges, ticks aligned with the same positions as their labels, and the gradient's left/right ends matching the red/green end (sample canvas pixels or computed `background-image`). A `toBeVisible` alone is not evidence. Valid PNG tile stubs and an abort-and-record catch-all for external requests, as usual.

### Not changed

Everything else stands: no scoring, ranking, threshold, pill-class, copy or analytics changes; no tick/cutoff harmonization; no #470/#469/#468 work; no Git, `.env`, live calls, Drive or GitHub writes. This is review round 1 of #446.

Segðu Ripley: „Jonesy búinn að reviewa prompt“
