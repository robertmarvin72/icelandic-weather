# #471 — stigagjöf og skýringar með snertingu og lyklaborði

## Ripley initial prompt v1 — PROMPT_REVIEW

Discussion only. Jonesy appends APPROVED / REVISE; CC must execute only a subsequently issued approved-prompt-vN.md referenced by CURRENT at READY_FOR_CC. Owner explicitly approved this bounded lot; no implementation now.

### Markmið og heimild

GitHub #471 (UX-06): essential weekly-score information must not depend on hover. Make the score, applicable maximum and meaning available through touch and keyboard in IS/EN and a phone layout. Preserve scoring, ranking/order/tie-breaks, recommendations and access rules. Working MVP only; fix demonstrated barriers, no general accessibility or scoring redesign. #505 remains parked for the December31 identical-window recheck; #433 implementation is closed and owner has confirmed commit/push/production acceptance.

### Read first and characterize

Read docs/ai/README.md, CURRENT and applicable repo instructions; #471 and actual current source. Start with src/components/Top5Leaderboard.jsx, ScoreLegend.jsx, ScoreExplanation.jsx, src/ui/scoreStyles.js, src/hooks/useLeaderboardScores.js, real i18n merge and existing tests. Inspect only direct caller/feature definitions as necessary. Preserve #439's explanation, #446's reversed legend, #467's native site-selection buttons, #469 shelter disclosure, #470 focus treatment, #433 paid/manual distinctions and current Free/Pro visibility.

Ripley's source observations (verify against current checkout): visible score is a span with title `${weeklyScore}: ${item.score} / 70`; title alone is not a touch/keyboard disclosure. Real ScoreLegend follows the ranked table and already shows 0→15→30→50→70 with bad/red left to excellent/green right. These are guide ticks, NOT the distinct scorePillClass boundaries (60/45/30/15). Do not harmonize them. useLeaderboardScores sums daily points; establish actual displayed day window from real caller/data before writing copy. Do not promise seven complete valid days, fixed dates or a personalized exact denominator if code does not guarantee them.

### Smallest implementation

1. Make each already-visible score's meaning and existing maximum/reference available without hover. Prefer simple visible score/reference text and ONE nearby native details/summary explanation for the table, using established focus-ring and text styles. No new library/modal/per-row tooltip framework; no clickable score pills needed unless a concrete requirement warrants them. A title may remain supplemental but cannot carry unique necessary information.
2. Explain briefly in IS/EN that higher score means better modeled camping-weather comfort, what period/max the current scale represents and that it is not wind speed or an official warning/safety guarantee. Derive truthful wording from actual implementation and reuse existing #439 content where appropriate; do not duplicate the entire long explanation or introduce unsupported confidence/coverage claims. Keep daily 0–10, weekly sum and advisor weighted score distinct. If data/window is incomplete, do not relabel it as verified full-week coverage, invent missing points or normalize to a new score.
3. Shared disclosure summary is a real keyboard-focusable native control, with visible focus and suitable IS/EN accessible name; Enter/Space toggles and tapping works. Do not add tabindex to static text merely for visibility. Text must remain readable on narrow screens and when open; no clipped explanation/score/max, no dependency on color alone. Preserve legend order/values/colors and ranking order.
4. Interaction inside an explanatory control must not accidentally select a campsite or emit weekly_ranking_site_clicked. Keep existing row/site-name click/Enter/Space behavior and single analytics event unchanged. Prefer placing shared help outside clickable rows to avoid event complexity. No extra analytics or browser storage.
5. Free users retain only their existing visible rows; locked scores/site details stay hidden, no Pro disclosures unlocked. Paid and temporary Pro keep existing effective feature access, without checkout/manage/entitlement changes. No network/provider/API/backend changes.

### Acceptance and focused evidence

- For real IS and EN translations, a user can see a visible score with its applicable scale reference and reach/read the explanation with touch or Tab→Enter/Space; no hover required.
- Score values/order/site selection callbacks and event payload/count remain unchanged for the same fixture; locked Free rows reveal no score/data. Test Free and Pro presentation using existing fixtures, including zero score as genuine zero (not absent). Characterize a partial window if encountered without changing computation.
- Existing #446 legend ordering/guide ticks and #439 explanation remain intact; don't weaken existing assertions. Narrowly adapt text assertions only where a deliberate visible presentation change requires it.
- Focused component tests using real relevant components/i18n verify disclosure accessible semantics, keyboard toggle, existing row selection, unchanged numeric fixtures/rank and tier boundaries. Run the existing relevant Top5/ScoreLegend/ScoreExplanation regression suites, targeted lint, build. No full weather geometry suite.
- One bounded route-stubbed Chromium check: IS phone (~375px touch) can tap/read/close; EN desktop can Tab to help and Enter/Space toggle with visible focus. Include EN phone/IS text checks as inexpensive variants if the same fixture supports them. Inspect actual bounds for new score/reference/help and expanded text; jsdom/toBeVisible alone does not prove phone fit/focus. No real device/screen reader/automatic scanner matrix; don't revive waived #470 scanning. State limitations plainly.
- No need to manufacture code changes if existing pieces already pass; document already-met requirements vs confirmed gaps fixed.

### Delivery, constraints and stop

Write docs/ai/tasks/ticket-471/cc-report.md with source audit, precise changed UI/copy, already-met vs fixed items, tests and attributed browser evidence, preserved numeric/access behavior and residual limits. Small synthetic screenshots allowed, no real account/location/secret evidence. Record actual duration if measured, otherwise label agent-effort estimate and human time unknown; no fabricated Rannís timesheet/payroll.

No new dependencies, scoring/threshold/max calculation/cache/ranking/advice/access changes, broad refactor, unrelated copy cleanup, GA4/auth/payment work, backend calls, production/config changes or Git stage/commit/push/deploy/stash/reset/checkout/restore. No external writes, issue closure, Drive messages or subagents. If correct copy requires changing scoring/window or access logic, STOP with concrete smallest owner choice instead of expanding scope. Stop when requested usability works and focused checks pass; optional polish is not a blocker. Follow workflow review-loop limits.

CC: verify approved contract and CURRENT READY_FOR_CC → CC_IN_PROGRESS → report → CC_COMPLETE. Jonesy reviews result-review.md; Ripley final assessment. Owner controls Git/production test/issue closure.

## Jonesy review

Pending. Append APPROVED or REVISE with concrete blockers separated from optional notes; no implementation during review.

## Jonesy review v1

**Verdict: APPROVED** with binding clarifications V1–V6. The prompt's source observations are correct; the clarifications pin the facts the copy and tests must rest on and close the places where a jsdom-only or visibility-only check would pass vacuously. MVP only, nothing widens scope. Verified read-only against source (no live calls).

### Verified against source

- `Top5Leaderboard.jsx` L372–378: the visible score is `<span class="pill-pop … scorePillClass(item.score)" title="{weeklyScore}: {item.score} / 70">{item.score}</span>`. The `title` is the only place the "/ 70" scale appears. Confirmed.
- The row `<tr>` carries the selection `onClick` (+ `weekly_ranking_site_clicked`) and a native `<button>` per site name (#467). Locked rows (`lockedTop`) show `—` and no data. `ScoreLegend` is rendered after the `<table>` but INSIDE the `overflow-hidden rounded-xl` wrapper (L414), and the legend ticks are 0/15/30/50/70 while `scorePillClass` cutoffs are 60/45/30/15 (as Ripley said; unchanged).
- `ScoreExplanation.jsx` (#439) is NOT rendered by `Top5Leaderboard` (it is used at the forecast table and Route Planner). Top5 already contains one native `<details>/<summary>` (wind/shelter, ~L593) with `cursor-pointer select-none` and no `focus-ring` class.
- Window and maximum: `forecastCache.js` requests `forecast_days: "7"` (Atlantic/Reykjavik); `useLeaderboardScores` sums `scoreSiteDay(...).points` over every returned day, and `points` is clamped to 0–10 in `scoring.js`, so the maximum is 7 × 10 = 70 when 7 days are returned. Facts that make the copy non-trivial: (a) the leaderboard passes null wind/gust straight in (no `windUnavailable`/`gustUnavailable` flags) and uses `r.points ?? 0`, so a missing-data day is NOT flagged and is not "unavailable" on this path; (b) a failed forecast fetch stores `{score: 0, rows: []}`, indistinguishable from a real zero; (c) scores come from forecasts cached up to 30 minutes and a scores cache up to 6 hours (`campcast:scoresById:v5`).

### Binding clarifications

**V1 — Copy must match what the code does.** State: higher = better modeled camping-weather comfort; the number is the sum of up to 7 daily scores (each 0–10) over the forecast days the app loaded (max 70); it is a modeled score, not a wind speed, not an official warning, not a safety guarantee. Do NOT say or imply: "complete/verified 7 days", "0 means the worst weather" (a 0 can also be a failed load), "data is checked for gaps", fixed dates or "from today" (cached forecasts), colour category cutoffs (the pill's 60/45/30/15 vs the legend's guide ticks stay unexplained and unchanged), or reuse #439's parenthetical "unavailable if any day is missing" (true for the forecast table, false for this leaderboard path). Keep the daily 0–10, weekly sum and the advisor/route weighted score as separate things; do not introduce a new denominator or normalization.

**V2 — Placement and markup.** One shared native `<details>/<summary>` placed OUTSIDE the `<table>`/`<tr>` (e.g. directly after the legend or beside the existing `sortedBy` line), so no event reaches the row handler. The `summary` gets the `focus-ring` utility (the existing summaries do not have it) and an accessible name from its visible text. No tabindex on static text, no new tooltip/modal/library, no analytics event on toggle, no browser storage. Leave `ScoreExplanation` and the #446 legend untouched. Keep the uncontrolled `open` state native (the component re-renders as scores trickle in).

**V3 — Visible reference without breaking the pill or the 375px table.** The pill's text node stays the bare integer (existing assertions and zero-as-genuine-zero depend on it). Put the "/ 70" reference in the column header or in a separate muted element, not inside the pill. The 4-column table is already tight at 375px and sits inside an `overflow-hidden` wrapper, so over-wide content is CLIPPED rather than scrolled: the browser check must assert that the new reference text and the expanded explanation lie fully inside the wrapper's own bounding rect and that `scrollWidth <= clientWidth` for the wrapper, in IS and EN, with the longest realistic strings. `toBeVisible`/`toBeInViewport` alone cannot catch clipping by the wrapper.

**V4 — What jsdom can and cannot prove.** A jsdom click on `summary` toggles `details.open`, but jsdom does not synthesize the browser's Enter/Space activation of a focused `summary`. Therefore Tab → Enter/Space toggling and the visible focus ring are proven ONLY in the real Chromium spec (assert `document.activeElement` is the summary after Tab, `details.open` flips on Enter and on Space, and measure the focus ring by geometry rather than a colour-function match). jsdom tests cover semantics, IS/EN text, one-event-per-row-click, and unchanged order/values. Do not present a jsdom keyboard test as keyboard evidence.

**V5 — i18n proof with the real strings.** Add the new keys to `translations.common.js` for both languages and test with the real merged `translations` (not `t = k => k`): every new key present in IS and EN, no raw-key leak (the real `useT` returns the key itself when missing), EN/IS parity.

**V6 — Browser spec hygiene (from earlier lots).** Route-stub every network call (including OSM tiles) before the first navigation; set language/theme through the real controls or an init script applied once (a `reload` re-runs `addInitScript`); stub forecasts so the table is deterministic, including a Free case (locked rows stay `—`, nothing unlocked) and a Pro case with one genuine `0`; assert the row click still produces exactly one `weekly_ranking_site_clicked` and that clicking/toggling the new disclosure produces none. No season-dependent text matchers.

### Non-binding notes

- If the existing tests already satisfy a requirement, say so in the report rather than adding code (the prompt already allows this).
- The legend's low-contrast tick numbers and the clipped-overflow wrapper are pre-existing; do not fix them here (#470 scan waiver stands).

### Status

PROMPT_REVIEW → Ripley: issue `docs/ai/tasks/ticket-471/approved-prompt-v1.md` with V1–V6 folded in; CURRENT → READY_FOR_CC. No second Jonesy prompt round needed unless scope changes.
