# #468 — CC report

Executed per `docs/ai/tasks/ticket-468/approved-prompt-v1.md` (Jonesy-approved, binding clarifications C1–C5). Scope: verify every selected forecast date is represented in the campsite travel advisor result (or clearly explained), fix demonstrated presentation deviations only. Scoring/recommendations/access unchanged.

## Outcome: no-change for application code

Every producible (healthy-provider-contract) case already works correctly in both the real engine/hook chain and the real browser UI. The one concrete defect found is **engine-origin** and, per C2, is reported here as an owner decision rather than fixed in this lot. No production file was edited.

## Expected-vs-rendered date table (1/2/3/5 days)

Built with a pinned UTC clock (never `new Date()` at render), expected dates derived independently of the code under test, and the fixture's own order/season asserted before relying on it (C3). Real chain: `useRoutePlanner` → `getRelocationRecommendation` → `relocationEngine` → `enrichWithBaseDays` — only the network boundary (`getForecast`) is mocked, with a real, healthy 7-day Open-Meteo-shaped payload (`forecast_days=7`, no gaps, per `docs/open-meteo-auth.md`/CLAUDE.md).

| Pinned "today" (UTC) | Requested days | Expected dates (base & candidate) | Actual (`result.ranked[i].windowDays` / `result.explain.base.windowDays`) | Match |
|---|---|---|---|---|
| 2026-07-10 | 1 | [07-11] | [07-11] | ✅ |
| 2026-07-10 | 2 | [07-11, 07-12] | same | ✅ |
| 2026-07-10 | 3 | [07-11, 07-12, 07-13] | same | ✅ |
| 2026-07-10 | 5 | [07-11 … 07-15] | same | ✅ |
| 2026-07-30 (month rollover) | 1/2/3/5 | tomorrow=07-31, rolling into 08-01…08-04 | same | ✅ |
| 2026-12-30 (year rollover) | 1/2/3/5 | tomorrow=12-31, rolling into 2027-01-01…01-04 | same | ✅ |

`result.startDateISO` and `result.days` (the request metadata, read directly rather than inferred from array length) matched the expected tomorrow-ISO and requested count in all 18 cases above. `test: src/hooks/useRoutePlanner.dateCoverage.test.js` — 15 passing assertions cover this table (3 pinned-date sanity checks × 4 day-counts, plus the sanity checks themselves).

**Why 1–5 days can never be truncated by the real provider under this product's own parameters**: Open-Meteo always returns exactly 7 consecutive calendar days starting today; `startDateISO` is always tomorrow (index 1). `sliceWindow`'s `slice(1, 1+days)` needs `1+days <= 7`, i.e. `days <= 6` — comfortably inside Pro's own 2–5 slider range and Free's 1-day preview. There is no real-world "requested 5 days, provider only returns 3" scenario reachable through this app's own request shape.

## Malformed-payload classification (C1/C2)

Per C1, ran malformed/inconsistent payloads anyway to record what reaches the UI, then classified each:

1. **Interior date gap** (a candidate's `daily.time` missing one interior date — never producible from the real 7-day contract): `sliceWindow`'s positional continuation returns the candidate's own real, honest dates with the gap simply absent (no re-dating, no fabricated date) — **honest, C1-compliant**. However: **relocationEngine.js's own per-candidate base-injection step** (around `windowDaysExplained = sc.windowDays.map(...)`, the line reading `const baseDay = baseByDate.get(dateKey) || { points: 0, pointsRaw: 0, warnings: [] };`) attaches a **literal 0** `baseSitePoints`/`baseSitePointsRaw` to any candidate day whose date has no matching entry in the base's own window — indistinguishable from "the base genuinely scored zero that day." This fabricated 0 **does** flow into that day's delta and into `decideCandidate`'s own `getDayCounts` (i.e. the real computed `betterDays`/`worseDays`/`aggregateType`/recommendation), not just display. Confirmed and reproduced in `src/hooks/useRoutePlanner.dateCoverage.test.js`'s `"C2 — a candidate day with NO matching base date..."` test.
   - **Classification**: malformed-payload only (not producible today) — **but** it produces an invented value, so per C1 it is not automatically exempt by "shows real dates honestly" alone.
   - **Per C2's explicit instruction, this is reported as a concrete owner decision, not fixed here**: changing the fallback from `0` to `null`/an honest-unavailable marker would change computed `betterDays`/`worseDays`/`aggregateType`/the recommendation itself — out of this lot's scope ("scoring, recommendations... remain unchanged"; "if the only failure needs an engine... change, stop and report"). **Exact location**: `src/lib/relocationEngine.js`, inside the per-candidate loop in `relocationEngine()`, the `windowDaysExplained = sc.windowDays.map((day) => { const dateKey = ...; const baseDay = baseByDate.get(dateKey) || { points: 0, pointsRaw: 0, warnings: [] }; ... })` block (~line 904–921 in the current file). The hook's own separate `enrichWithBaseDays` (`useRoutePlanner.js`) is not the source — it runs on data that already has this value set by the engine and essentially never hits its own `null` fallback branch in practice.
2. **Short trailing coverage** (a candidate's payload truncated to 3 total days when 5 are requested — never producible today): the window honestly shrinks to however many days actually exist from the found start date onward; dates are real, nothing is padded or re-dated. **No UI correction warranted** — confirmed in the same test file's second malformed-payload case.

Positional slicing itself (`sliceWindow`'s `scoredDays.slice(idx, idx+days)`) is unchanged, per C2's explicit instruction not to touch it here.

## Real-browser check (Step 1, C4)

New spec: `tests/e2e/route-planner-day-coverage-ticket-468.spec.js` (3/3 pass, real Chromium, real `RoutePlannerCard`/`RoutePlannerDetailsModal`/`RouteCompareTable`, never mocked; stubbed same-origin APIs/tiles; analytics/fonts/Vercel/Sentry blocked and recorded; no live network egress):

- **EN desktop**: drove the real Pro `windowDays` slider 2 → 5 → 3 via native keyboard activation (`Home`/`End`/`ArrowLeft`, gated on the stubbed forecast response actually settling into the DOM, never a sleep). After **each** change, closed and reopened the candidate's details modal and asserted the exact date list (both row count and each row's formatted date label) matched the newly requested window — **no stale previous-window detail, no silent truncation**.
- **IS phone (375×700)**: same 5-day window: the 5th/last day-by-day row was reached via a genuine scroll of the modal's own existing content region (`el.scrollBy`, not a forced `scrollIntoView` on the row) and confirmed actually visible in the viewport — the pre-existing #440 modal scroll-lock/region already handles this correctly; no change needed.
- **Free preview**: confirmed unchanged — the preview's details pill stays the existing disabled, non-interactive control (no modal ever opens), no advanced/`windowDays` slider is rendered at all, and the existing Pro upgrade CTA is present. `hideDestinationForFree` correctly shows the generic "a nearby campsite" label (not a defect — pre-existing, unrelated-to-this-ticket product rule).

**Why the interactive "2→5→3 stale-detail" risk doesn't reach users**: `RoutePlannerDetailsModal` renders as a fixed, full-viewport overlay (`z-[9999]`) while open; the Pro-only advanced slider lives in the underlying card, which is fully obscured and non-interactive while the modal is open. The only way to reach the slider is to close the modal first, and every reopen calls `openDetails(x)` fresh against the *current* `top3`/`result.ranked` — so a stale, pre-slider-change candidate snapshot is never actually reachable through the real UI. Verified directly in the browser above, not assumed from reading the code alone.

Evidence: `docs/ai/tasks/ticket-468/evidence/en-desktop-5-day-window.png` (5-day details after the 2→5 slider change), `docs/ai/tasks/ticket-468/evidence/is-phone-scrolled-to-last-row.png` (5th row scrolled into view on the 375px phone).

A minor, cross-runtime note (not a product defect, not fixed): this Playwright Chromium build's own `Intl.DateTimeFormat` output for `"is-IS"` did not match Node's own output for the identical call during initial test-writing (Node: `"fim., 31.12."`; this browser: an en-US-shaped string) — purely an ICU/test-environment quirk unrelated to the app, worked around by not asserting locale-formatted date *text* on the phone sub-test (count + real visibility is asserted instead); the EN-locale text assertions on the desktop test do match and were kept.

## Tests

- `src/hooks/useRoutePlanner.dateCoverage.test.js` — new, 17/17 pass (15 healthy-range + 2 malformed-payload classification).
- `tests/e2e/route-planner-day-coverage-ticket-468.spec.js` — new, 3/3 pass (real Chromium).
- Full existing route-planner-related suite re-run: `useRoutePlanner.test.js`, `RoutePlannerCard.test.jsx`, `RoutePlannerCard.canonicalTone.test.jsx`, `RoutePlannerCard.caution.test.jsx`, `RoutePlannerDetailsModal.test.jsx`, `RoutePlannerDetailsModal.a11y.test.jsx`, `RouteCompareTable.test.jsx`, `routePlannerDetailsHelpers.test.js` — 9 files, 193/193 pass, unmodified (no existing assertion touched or weakened).
- `npx eslint` on both new files — clean.
- `npm run build` — succeeds (pre-existing large-chunk warning only, unrelated).

## Preserved boundaries

No change to any application file (`relocationEngine.js`, `relocationService.js`, `useRoutePlanner.js`, `RoutePlannerCard.jsx`, `RoutePlannerDetailsModal.jsx`, `RouteCompareTable.jsx`, `routePlannerDetailsHelpers.js`, `routePlannerSummary.js`, `scoring.js`, `forecastNormalize.js`). No scoring/ranking/entitlement/analytics-schema/storage-key change. No new dependency. No Git writes.

## Limitations

- The engine-origin 0-fallback (above) is reported, not fixed — it requires an explicit owner decision because any fix changes computed recommendation outputs, which this lot forbids.
- Only Chromium was exercised (EN desktop, IS phone). No other engine/device matrix, per scope. Real screen readers/real devices remain unverified.
- The cross-runtime Intl formatting quirk noted above is recorded as an observation, not investigated further — out of this ticket's scope.

## Work-hour note (Rannís)

Retrospective agent-effort estimate only, not a logged timer: roughly 3–3.5 agent-hours (read-first audit of the full relocation/route-planner chain, the real-engine date-coverage and malformed-payload tests including one fixture-construction correction, the real-browser slider/scroll/preview spec including two selector corrections, and this report). Human/owner review time is not tracked here and unknown. This is not a payroll or grant-accounting record, and no such system was written to. The issue's Excel9/Drive workbook is provenance only and was not independently read as evidence.


## Ripley evidence qualification after final review

The table represents 12 healthy-window cases (3 dates × 4 lengths), with 3 clock-sanity tests and 2 malformed cases: 17 tests total. "18 cases" above is a counting error. The browser clock was not pinned; its midnight-race limitation remains. toBeVisible does not prove viewport intersection; the phone screenshot supports the observed scroll outcome, and the desktop date evidence comes from assertions rather than its screenshot. The healthy-provider-contract reasoning is conditional, not a guarantee that all operational/cache/upstream date mismatches are impossible. See result-review.md for final PASS scope and the unresolved engine-origin zero fallback.
