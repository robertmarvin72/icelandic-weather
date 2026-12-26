# #467 — mobile selection from Best sites

## Ripley prompt v1 — pending Jonesy review

PROMPT_REVIEW only. Jonesy reviews and appends APPROVED/REVISE; do not implement. CC executes only a later approved-prompt-vN.md referenced by CURRENT at READY_FOR_CC.

### Owner scope and outcome

Owner approved checking mobile Best sites selection and fixing demonstrated deviations, **without changing ranking, scoring or recommendations**. [#467](https://github.com/robertmarvin72/icelandic-weather/issues/467) requires selecting a campsite from the list and reaching the corresponding information/map, with touch and keyboard, no lost selection or unintended page movement. #526 is owner accepted; #466 was committed/pushed, accepted on production/phone/IS/EN and closed per owner. The issue's priority-lot gate is satisfied. #505 monitoring stays parked.

Deliver the smallest correct existing flow, not a ranking-card redesign. Entry: homepage → expand **Best sites / Bestu staðirnir** → select an allowed result. Existing Free3/Pro5 limits and locked rows remain intact. Excel15/Drive workbook cited by the issue is provenance, not evidence of today's behavior; no Drive writes or additional research project.

### Read current implementation first

- AGENTS.md, CLAUDE.md canonical decision, Free/Pro forecast and analytics boundaries; docs/ai/README.md/CURRENT.md.
- src/components/Top5Leaderboard.jsx and Top5Leaderboard.analytics.test.jsx. visibleTop/lockedTop derive from getFeatureLimit(topSitesCount); resultsOpen disclosure; current visible-row onClick emits weekly_ranking_site_clicked then onSelectSite(id). The current tr has no native focusable selection action. Rank1 styling is ranking, not a selected-site signal; don't conflate them.
- src/App.jsx: handleSelectSite calls setSiteId then mapAnchorRef.scrollIntoView(smooth,start); passed to ranking and other consumers too. useLocalStorageState(lastSite), site resolution, useForecast/site/requestedFor, ForecastTable, LazyMap selectedId/onSelect. Inspect useForecast stale-result safeguards if needed, read-only before any change.
- src/components/LazyMap.jsx and src/MapView.jsx (now includes #466 stable positions/FlyTo memo/previous-popup close), current map selection/name behavior; do not regress #466 or assume list selection must auto-open a popup if that is not today's contract.
- src/hooks/useTop5Campsites.js, useLeaderboardScores and src/config/features.js read-only: sorting and tie-breaking, candidate source, Free/Pro display limits. No edits to these algorithms or limits.
- src/App.weatherFinderSelection.test.jsx as an existing App-selection test pattern, affected App tests, src/MapView.test.jsx/scoringAvailability and retained tests/e2e/map-popup-stability-ticket-466.spec.js fixture/interception patterns. Mock responses must follow real consumer contracts.

Source findings are leads, not browser proof: selectable results are click-only tr rows; the common selection callback scrolls immediately to the map; ranking card is order-first on phone relative to ForecastTable. Verify which of these causes an actual failure rather than assuming all are bugs.

### Step 1 — bounded real-browser check before production edits

Use real local homepage with deterministic known ranked campsite IDs/complete forecasts; stub same-origin APIs, valid256x256PNG tiles (all used OSM hosts) and external analytics/fonts/assets. Add a catch-all block/record for unexpected outbound calls. No live weather/GA4/payment/tile requests, no secrets/.env inspection. Reuse existing fixture patterns, no new framework/dependency.

Run **ISphone touch** (isMobile:true,hasTouch:true,about375px,tap) and **ENphone keyboard** (Tab then Enter/Space in Chromium; actual browser, not jsdom's assumed native activation). Add one brief desktop selection regression if shared code changes. Exercise:

1. Expand ranking via its real control, select an unlocked non-rank1 site A. Verify actual selectedId/displayed site name, accessible/reachable corresponding forecast and map indication. Distinguish user-intended scroll to map (current selectOnMap label/contract) from spontaneous scrolls/repeated recentering; do not invent a new automatic destination without a demonstrated need.
2. Select B, repeat the same result, then select A again. Follow normal page navigation back to the ranking where necessary. Confirm the correct stable lastSite selection and no accidental double activation from touch/row/button propagation. Close/reopen ranking and allow a background score/forecast update; selected ID must not silently reset to rank1.
3. Gate A/B forecast completion to exercise a rapid switch while an earlier request is pending. Show B's own data or existing loading/error state, not A's data presented as B's. Don't redesign shared forecast code if the existing identity guard already works.
4. Check Free unlocked rows remain selectable and locked entries do not select or reveal more data; Pro's existing visible rows remain usable. Focus on one actionable row per tier; no full device/tier matrix. Preserve current upgrade/manage actions.

Record exact failure steps before edits. A row unreachable by Tab/Enter/Space is a valid demonstrated #467 accessibility failure even if tap already works. If every requested behavior already works, return an evidence-backed no-change result; do not manufacture UX changes.

### Step 2 — minimal correction of proven failure

Allowed surfaces: Top5Leaderboard selection control/semantics and the immediate App selection-to-information/map handoff if necessary. Prefer a native button in the appropriate table cell for accessible selection; keep table semantics. Preserve comfortable touch activation and current row-click convenience where possible, with a single shared action so one gesture produces one callback and one existing analytics event. Use an accessible name identifying the site/action, visible focus, type=button. No clickable-row-only keyboard shim if a small native control suffices. New user-facing strings, if necessary, use IS+EN translation keys; reuse existing accurate labels where possible.

If a scroll/focus adjustment is needed, scope it to the demonstrated ranking trigger. handleSelectSite is shared with other surfaces: don't change all callers by accident. One intended transition per real selection, no effect-driven repeated scrolling after background updates. User can reach corresponding forecast and map with normal keyboard/touch navigation, target is not hidden under the sticky header. Do not send focus into an unrelated control or remount the map to force a visual update. No forced-open popup rule, new zoom levels, new navigation/page/modal or general-purpose focus/scroll framework.

Keep the selected ID as the existing single source of truth/lastSite persistence; do not maintain a second independent selection state in ranking or filter/reorder sites based on selectedId. Existing ranking may legitimately update when data changes; selected site must remain the user's choice unless the existing site-list validity rule requires replacement. Missing/removed IDs follow current rules, not a new routing/entitlement policy.

### Boundaries

No change to scoring.js/forecastNormalize/ranking sorting/tie-breaks/candidate selection/radius/normalization/missing-data interpretation/weatherVoice or stay/move/consider. No changes to useTop5Campsites/useLeaderboardScores algorithms, shared forecast input/day count/cache/provider behavior, list entitlement or Free3/Pro5 display, pricing/checkout, analytics event schema or storage keys. weekly_ranking_site_clicked must retain existing siteId/siteName/rank fields, timing once per activation; no new analytics events.

Do not repair #473 subscription wording, #447 zoom UX, #468 day coverage, map redesign, old e2e helpers, accessibility across unrelated controls, or #505 attribution. Do not import server_data JSON into the browser or add dependencies. If the proven failure requires a shared scoring/forecast/entitlement change beyond the UI handoff, stop with concrete evidence before doing it. Small lifecycle identity guards are in scope only when necessary to the demonstrated UI selection fault; no API edits.

### Acceptance and proportionate validation

- Touch and native keyboard selection choose the exact allowed site once; the matching forecast/map information stays reachable and synchronized through A→B/repeat/background rerender. Intentional map navigation remains understandable; no lost focus/selection or repeated unrequested scroll. Existing locked rows remain nonselectable.
- Add focused component tests for actual keyboard-operable control, once-only callback/event and locked behavior. jsdom fireEvent.keyDown alone is not proof of native button activation; actual ENphone browser test supplies that evidence. Retain existing analytics assertions unchanged except selectors that legitimately follow improved semantics; do not weaken them.
- Add/extend smallest App integration assertion for selectedId→forecast/map/lastSite parity if handoff changes. Show the retained regression fails with the responsible correction absent (read-only baseline/scratch copy if needed; never revert owner's worktree). Existing sorting/score snapshots and fixture result order stay identical.
- Real Chromium check described above: ISphone touch, ENphone keyboard, brief desktop if shared behavior changed. Valid stubbed tiles and no external egress; no screenshot/device matrix. Retain minimal before/after evidence and exact actions/assertions in docs/ai/tasks/ticket-467/evidence/. Report real-device/screen-reader software as unverified unless actually exercised.
- Run relevant Top5Leaderboard analytics/component/App-selection tests, MapView tests if wiring affects it, lint touched files and build. Full suite or #466 browser re-run only if actual changes justify it. No backend geometry/provider tests for this UI task.
- Write docs/ai/tasks/ticket-467/cc-report.md: reproduction/no-change, root cause, changed files, before/after behavior, test commands/results, preserved order/scoring/recommendation/gating boundaries and limitations. Include actual work duration if available or explicitly labelled retrospective agent-effort estimate with basis; human hours unknown unless supplied. No fabricated exact times/payroll claims/Rannís spreadsheet writes or tracking system.

### Workflow and stopping

Once the requested selection flow works and focused checks pass, stop; no optional-polish review loops. No reproduction → report and stop without speculative code edits. No Git stage/commit/push/deploy/stash/reset/checkout/restore or GitHub/Drive/settings writes. Read-only Git and scratch copies allowed. Preserve #466 changes/evidence and #505 measurement records.

After approval: CC verifies CURRENT READY_FOR_CC, sets CC_IN_PROGRESS before work, writes cc-report.md, sets CC_COMPLETE. Jonesy result at docs/ai/tasks/ticket-467/result-review.md, Ripley final follows. No automatic issue closure or new follow-up tickets.

## Jonesy review v1

**Verdict: APPROVED with binding clarifications C1–C5.** The prompt is correctly shaped: reproduce in a real browser first, fix only what fails, no ranking/scoring/entitlement/analytics-schema changes, stop if nothing fails. I checked Ripley's source claims; one failure is already certain from code, two others are plausible but must be demonstrated. No implementation was done in this review.

### Verified against source

- `Top5Leaderboard.jsx`: visible rows are `<tr onClick={...}>` (lines ~270–284) that call `trackEvent("weekly_ranking_site_clicked", {siteId, siteName, rank})` and then `onSelectSite(id)`; a row is not focusable and has no key handler, so **a keyboard user cannot select a result at all** — a certain, demonstrable #467 failure (still to be shown in Chromium per Step 1). Locked rows are `<tr onClick={e => e.preventDefault()}>` with no data and no focusable control; they stay non-selectable. `visibleCount = getFeatureLimit("topSitesCount", …) ?? 3`; `lockedTop` only exists for Free. The disclosure is two different return trees (`!resultsOpen` returns a separate card), so expanding unmounts the button that was focused.
- `App.jsx`: `handleSelectSite = useCallback(id => { setSiteId(id); mapAnchorRef.current?.scrollIntoView({behavior:"smooth", block:"start"}) }, [setSiteId])` is passed to `PageHeader` (site picker), the route planner/comparison section, `WeatherFinder` and the ranking — **all callers scroll to the same map anchor**. `<div ref={mapAnchorRef} className="mt-4">` has **no scroll-margin**, while the header wrap is sticky (z-40; #506 uses `scroll-mt-32 md:scroll-mt-44` for the northern-lights anchor for exactly this reason). The ranking is `order-first md:order-last` and sits above `ForecastTable`, `WeatherFinder` and the map on phone, so the existing "Select on map" contract jumps past the forecast to the map. Whether the map's top lands under the sticky header at 375 px is plausible but **not yet shown**.
- Existing analytics tests click `getAllByRole("row")[n]` and assert exactly-once + event-before-callback ordering; `title={t("selectOnMap")}` is only a tooltip on the `tr`.

### Binding clarifications

**C1 — one action, one callback, one event, whichever way it is activated.** Use a native `<button type="button">` in the site-name cell. The simplest correct design keeps the single `tr` handler and lets the button's click bubble to it (the button has no second handler, or if it has its own handler it must `stopPropagation` so the row handler cannot also fire). Proof required: row click (existing tests, unchanged), button click, Enter and Space in **real Chromium**, and a tap each produce exactly **one** `onSelectSite` and one `weekly_ranking_site_clicked` with the same fields and order (event first). Locked rows stay non-focusable and fire nothing.

**C2 — accessible name and visible focus must be checked, not assumed.** The button's accessible name must identify the site and contain its visible text (label-in-name): visible text = site name, with the action hint from the existing `selectOnMap` string via `title`/`aria-describedby` — a new IS+EN key only if reuse genuinely cannot work. "Visible focus" is asserted in Chromium (computed outline/box-shadow on `:focus-visible` is not `none`, or an equivalent screenshot of the focused button), because the project's global CSS may suppress default outlines.

**C3 — scroll fix only if the real browser shows it is needed, and then at the anchor.** In Step 1 measure, at 375 px (IS phone), the map container's top relative to the sticky header after a ranking selection. If it is hidden or clipped, the minimal fix is a `scroll-mt-*` on the existing `mapAnchorRef` div (the #506 pattern), not a new scroll helper or per-caller flag; state in the report that it affects every `handleSelectSite` caller because they all share that anchor (all intend "show the map"), and check the header-picker and one other caller still land correctly. If it is not hidden, make no scroll change. Keep `behavior:"smooth", block:"start"`, one scroll per real selection, nothing effect-driven.

**C4 — focus after selection and disclosure: observe, record, don't build a framework.** After Enter on a row button the viewport jumps to the map while focus stays on the (now off-screen) button; that is acceptable for this MVP. Record what the next Tab does (Chromium typically scrolls back to the focused control) and report it as a limitation; do not move focus into the map or invent a focus manager. Likewise record whether, after expanding the ranking by keyboard, ordinary Tab reaches the first row button; only if it demonstrably cannot (because the focused expand button unmounts) make the smallest local fix, otherwise leave the existing disclosure untouched.

**C5 — deterministic fixture.** The ranked order comes from per-site forecasts through `useLeaderboardScores`/`useTop5Campsites` (possibly with a user-location input). Give each stubbed site a forecast payload that yields a distinct score, use at least 5 ranked sites (Free must show 3 + 2 locked rows), assert in the test that the fixture's rendered order equals the expected order *before* using it, gate A/B forecast completion explicitly (not sleeps), and stub `/api/me` for one Free and one Pro case (one actionable row each). Tiles are valid 256×256 PNGs for every OSM host used; any other non-same-origin request is aborted and recorded and fails the test.

### Not changed

Everything else stands as written: no change to ranking, scoring, limits, analytics schema/new events, `useTop5Campsites`/`useLeaderboardScores`, MapView (#466 untouched), no #473/#447/#468/#505 work; stop once the flow works; no-reproduction stop; the time-note rule; no Git, `.env`, live calls or Drive writes. This is review round 1 of #467.

Segðu Ripley: „Jonesy búinn að reviewa prompt“
