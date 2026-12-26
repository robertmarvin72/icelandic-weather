# #468 — Jonesy result review

**Verdict: PASS** (no-change for application code; notes N1–N4; one owner decision recorded below).

Reviewed: `cc-report.md`, `approved-prompt-v1.md` (C1–C5), `src/hooks/useRoutePlanner.dateCoverage.test.js`, `tests/e2e/route-planner-day-coverage-ticket-468.spec.js`, both evidence screenshots, and the engine/hook/card sources. No implementation, no Git, no `.env`, no live calls; my checks used synthetic fixtures only.

## What I verified independently

- **No application file changed.** Every file under `src/` outside the new test has a modification time older than the approved prompt; the only new files are the hook test, the e2e spec and the evidence.
- **The no-change conclusion matches the data contract.** `fetchOpenMeteo` requests `forecast_days=7` in `Atlantic/Reykjavik` (UTC), start is UTC tomorrow (index 1, or 2 for a payload cached just before midnight), so a 1–5 day window is always inside the returned 7 days. A missing interior date or short trailing coverage needs a malformed payload. Null individual values are already the #518 neutral path.
- **Hook test: 17/17 pass** in my sandbox under UTC, America/New_York and Asia/Tokyo, with the real engine and service running (only `getForecast` mocked).
- **Mutation testing (mine), all killed:** start date = today (14 failures); start date from the local calendar instead of UTC (killed under New York, survives under UTC as expected); engine `slice(idx, idx+days-1)`; engine start shifted by one (`slice(idx+1, …)`); `days` passed to the engine +1. The exact-date assertions, the pinned-clock sanity checks and the month/year rollover cases do their job.
- **C2 claim is correct.** `relocationEngine.js` builds `windowDaysExplained` with `baseByDate.get(date) || {points: 0, pointsRaw: 0}` and passes it straight into `decideCandidate` → `getDayCounts`, so a candidate day with no matching base date is counted against a fabricated zero. The hook does not change this (`d.baseSitePoints ?? null` keeps the engine's 0). CC correctly classified it as malformed-payload-only, engine-origin, and did not patch it from the hook (that would change better/same/worse counts).
- **Item 3 (unavailable base/result) is satisfied by existing behavior.** The `UNAVAILABLE` result carries `startDateISO`/`days`, the card shows `routePlannerScoringUnavailable`, which already says the data is missing "for the selected days" / "fyrir valda daga" (EN and IS), and `RoutePlannerCard.test.jsx` covers it. CC's 193/193 existing route-planner tests passed unmodified.
- **Phone evidence screenshot** shows the 5th row (Thu 12/31) inside the viewport after scrolling, with five consecutive dates; the desktop flow asserts exact date labels after each 2→5→3 change.

## Owner decision (not for this lot)

The engine's `|| {points: 0, …}` base fallback is only reachable if two sites in one response have different date sets, which the provider contract (same 7 consecutive days for every coordinate) does not allow. My recommendation: no fix now. If you want it closed, a separate engine ticket should make such a day unavailable (and exclude it from the counts) with its own decision tests, because it changes computed verdicts. The new C2 test deliberately pins today's behavior (`baseSitePoints === 0`) and will need updating when that ticket lands.

## Notes

**N1 — the phone "real scroll" assertion cannot fail.** The test ends with `await expect(rows.nth(4)).toBeVisible()` and the comment says this requires viewport visibility. It does not: Playwright's `toBeVisible` only needs a non-empty box and no `visibility:hidden`. I confirmed in Chromium that a row clipped by an `overflow:auto` container is `isVisible() === true` while its bounding rect is outside the container. The screenshot proves the outcome is true today, but the assertion would also pass with a broken modal scroll. Use `toBeInViewport()` (or compare the row rect with the scroll region rect) if this spec is kept. The phone test also asserts only the row count, not the dates (a locale quirk in this Chromium build; dates are covered in the component test and the EN desktop test).

**N2 — C3's clock pinning was applied to the component tests, not to the browser spec.** The e2e builds its 7 dates from the real clock at module load and does not pin Chromium's time (`page.clock.setFixedTime`). It is not season-dependent (the fixture differs hugely between base and candidate), but a run that straddles UTC midnight could disagree with the app's "tomorrow". Minor, because the component tests with exact pinned dates and rollovers are the real proof.

**N3 — report arithmetic and evidence.** The table says "18 cases" and "15 assertions"; the file has 3 pinned dates × (1 sanity + 4 day counts) = 15 tests plus 2 malformed-payload tests = 17. The desktop screenshot shows the modal top, not the day list, so it does not by itself evidence the dates; the text assertions do.

**N4 — C4 coverage of Free preview is narrow but enough.** The Free test proves the disabled pill, no slider and unchanged upgrade CTA; the preview's one-day dates are covered by the 1-day hook case, not in the browser. Acceptable for a no-change result.

## Not an issue / unchanged

No scoring, ranking, access, analytics or storage change; no new UI or availability framework; Rannís note is a labelled retrospective estimate; no Drive or GitHub writes.

Segðu Ripley: „Jonesy búinn að reviewa CC“


## Ripley final assessment — PASS (no application-code change)

Read the approved v1/C1–C5, CC report, Jonesy review and both new test files; inspected read-only Git diff/status. No tracked application-code diff is present; new source-tree file is a test. Independently ran:

`npx vitest run src/hooks/useRoutePlanner.dateCoverage.test.js src/hooks/useRoutePlanner.test.js src/components/RoutePlannerCard.test.jsx`

**3 files, 72/72 tests PASS.** The real hook/service/engine chain with only the forecast boundary mocked confirms exact requested base/candidate date arrays for 1/2/3/5 days across the retained pinned dates, including month/year rollover. Existing card unavailable behavior remains covered. No scoring, recommendation, access or production UI change was needed for these demonstrated cases. Accept the approved no-change delivery; no optional test-hardening loop.

Evidence limits/corrections: the date-coverage file has 12 healthy-window cases plus 3 clock sanity cases plus 2 malformed-payload cases = 17 tests, not 18 coverage cases. CC's browser 3/3, wider regression, lint/build and screenshots are attributed and were not independently rerun by Ripley. Jonesy's timezone/mutation checks are attributed to Jonesy. N1–N4 remain: phone viewport intersection is supported by the retained screenshot, not by toBeVisible alone; browser clock is not pinned and can race UTC midnight; desktop screenshot does not show the date list, whose evidence is in assertions; Free browser evidence verifies gating, not one-day dates. Real devices/screen readers/other engines/production were not verified here.

The healthy 7-consecutive-day contract plus requested tomorrow/maximum5 explains the tested no-change outcome; wording such as "never possible" is not a universal operational guarantee against cache/request timing, inconsistent responses or upstream faults. Those were not exhaustively assessed. In particular the confirmed engine fallback to zero is a genuine unresolved out-of-scope finding when dates do not align, not a justified interpretation of absent data. It remains reported for a separate owner decision; no engine fix, follow-up ticket or recommendation change is authorized by this PASS. The characterization test intentionally records today's faulty fallback and must change with any future approved fix.

**PASS for this bounded verification lot**, not certification of every malformed-payload recommendation. CURRENT → CLOSED for the workflow; GitHub issue remains owner-controlled. Owner can check Pro 2→5→3 dates and last-row reachability in the existing details on phone/IS/EN, then commit/push the tests and task history. No need to pretend there is a new visual feature. No app edits, Git writes, live provider/settings/GitHub/Drive actions by Ripley. #505 stays parked.
