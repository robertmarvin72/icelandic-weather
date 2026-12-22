# #526 — Map endpoint selection — Jonesy result review

**Verdict: PASS.** No MVP blocker found. Five non-blocking notes (N1–N5), one of which (N1) is a small real behavior flaw that CC already disclosed.

Reviewed: `approved-prompt-v1.md` (C1–C5 incorporated), `cc-report.md`, the 13 new/changed source/test/doc files and the 4 evidence screenshots (I viewed two: desktop selected pair, phone dialog; the initial and blocked-chunk ones I took from the report). No implementation was done in this review; no Git, `.env`, live API, tile server or Drive access.

## Independent verification

- **Test runs (my sandbox, vitest 4 + jsdom):** the four new files (coordinates, selection hook, picker, translations: 40 tests) plus `WinterRoute.test`, `WinterRouteMap/Overview/RoadGroups/TimeSlider`, `winterRoutePlaces`, `winterRouteProjection`: **252/252 in UTC, America/New_York and Asia/Tokyo**; `WinterRouteFixed.test.jsx` 41/41 (UTC, Tokyo). `winterRoutePairParity.test.js` could not run here (needs `api/_lib` files not staged) — it is unaffected by this change (`winterRoutePairClassification.js` untouched per report).
- **C1 coordinates:** exactly 57 ids = `WINTER_ROUTE_PLACES`, 0 missing. 56 copied from `winter-route-places.json` (EPSG:4326) and compared at test time; `flokalundur` computed at module load by the existing `winterRouteProjectToWgs84(307969.53…, 570587.87…)` → lat 65.5764, lon −23.1636 (my own run earlier gave the same). Mutation: perturbing one coordinate, swapping lat/lon, changing the flokalundur constant, dropping an id → all killed by the parity tests. Access-point wording reuses the existing `winterRouteAccessPointDisclaimer` (shown once under the map; visible in the screenshots).
- **C2 empty sentinel:** `""` is used (never `null`); field shows empty text, not a raw id (probe: after the first map click the To input is `""`); `isKnownWinterRoutePlaceId` guards both `submitDisabled` and `handleSubmit`. **My probe** (`fireEvent.submit` with an incomplete draft) → zero fetch, no `applied`; with the `handleSubmit` guard removed the probe fails, so the guard is real and necessary (but see N2).
- **C3:** picker renders markers only — no `Polyline`, no fetch code in the picker components. No `api/**` edit, no new dependency (imports: `react-leaflet`, `leaflet`, `react-dom`, already in use).
- **C4:** every new string has IS+EN keys; key-parity test kills a dropped EN key and a dropped IS key. Submit label is `Sýna ferðaveður` / `Show route weather`; `winterRouteIdleHint` removed (test asserts it is gone in both languages); the `SelectionChangedNotice` copy was updated to the new label. 502/503 e2e literals updated per report; CLAUDE.md Route Weather paragraph added.
- **C5:** evidence is the three real-Chromium cases CC reports (IS desktop, EN phone, blocked chunk); I did not re-run Playwright (needs the dev server). Screenshots match the report (picker below the form, A/B markers, access-point note, phone dialog with Cancel/Use selection, OSM attribution visible). Tiles are stubbed (grey), as required.
- **Selection contract (mutation, 14 mutants on the picker/hook/page):** killed — submit button gating, `disarmIfMatches`, new-pair-clears-B, retain-A/B-at-low-zoom, desktop collapse on submit, Escape-closes-dialog, disarmed click no-op, edit-disarms, zoom-tier gating, reset-re-arms-A. **Survived:** `handleSubmit` guard (N2), dialog "Use selection" disabled-gate, body scroll-lock restore, focus return (N3).
- **Probes (own fixtures, mocked Leaflet like CC's):** same marker for A and B → same-place pair, only A marker titled (existing same-place handling applies); text-commit of A while initially armed disarms, a following map click is a no-op until "Edit"/"New pair" (consistent with "stop automatic selection"); complete-pair swap while armed A keeps armed A (new-pair semantics, no mislabel).

## Notes (non-blocking; none should hold the ticket)

- **N1 — swap while a map pair is half-made targets the wrong slot (CC disclosed it; I reproduced it).** Click Akureyri (A set, B `""`, status "Choose destination (B)"), press swap: From `""`, To `Akureyri`, status still "Choose destination (B)"; the next marker click then overwrites **To** (→ Húsavík) and leaves From empty. No fetch can happen (submit stays guarded), and "Edit A" recovers, but the prompt's contract says swap leaves incomplete states honest and lists swap in the acceptance tests; there is no swap test. Suggested follow-up if the owner wants it: when the draft is incomplete, `handleSwap` also flips the armed target A↔B (≈3 lines + 1 test).
- **N2 — the `handleSubmit` guard has no test that can fail it, and the report overstates it.** The "submit guard" test clicks a *disabled* button, which never reaches the handler; mutant M1 (guard deleted) passes the whole suite, yet the report says "Enter/click/programmatic submit … verified". The code is correct (my `fireEvent.submit` probe proves it); it is a test gap only. Cheap follow-up: submit the form element directly and assert zero fetch.
- **N3 — dialog scroll-lock restore and focus return are verified only in real Chromium (CC's e2e), not in jsdom** (mutants survive jsdom). Acceptable per C5; I did not re-run that e2e.
- **N4 — small UX roughness, not blockers:** markers are unlabeled dots (names only in the `title`/accessible name, so a phone user has no hover and relies on the OSM background labels); the phone dialog's initial view (zoom 6) does not fit all of Iceland in a 343 px-wide map (pan needed); an empty bordered status box remains under the picker before the first submit (the idle hint was removed but its container stayed).
- **N5 — request-parity coverage is one pair.** The prompt asked for ring/long/Westfjords pairs; only one map-vs-text parity test exists. By construction this is low risk (the picker only writes `draftFrom`/`draftTo`; `handleSubmit` is unchanged apart from the guard), so I treat it as covered. Two mutants (major-id list, zoom constant) survive only because the tests import the same constants.

## Checks for Ripley's final

- Nothing here requires CC rework. If Ripley wants N1/N2 closed, they fit one small follow-up (hook `swap` + two tests) and should not reopen the ticket's scope.
- No commit/push/close was done; Git is the owner's.

Segðu Ripley: „Jonesy búinn að reviewa CC“

## Ripley final assessment — REVISE (one bounded correction)

Read approved-prompt-v1.md/C1–C5, CC report and Jonesy review; inspected the page diff, selection hook/tests and picker integration tests. Independently ran `npx vitest run src/hooks/useWinterRouteEndpointSelection.test.js src/lib/winterRouteEndpointCoordinates.test.js src/pages/WinterRouteEndpointPicker.test.jsx src/i18n/translations.winterRoute.endpointPicker.test.js`: **4 files,40/40PASS,exit0**. CC's broader347tests/lint/build/3Chromium cases and Jonesy's additional probes remain attributed; not independently rerun here. Passing current tests does not cover the demonstrated swap sequence.

N1 is a required correctness correction, not new scope: the approved selection contract explicitly requires honest incomplete-state swapping, and C2 explicitly requires the unconfirmed state to move with the swapped endpoint. Existing handleSwap exchanges values but does not notify the armed selection state. Sequence: select Akureyri as A → B empty/armedB; swap → A empty/B Akureyri but still armedB; click Húsavík → B overwritten and A remains empty. This prevents the requested normal next-click completion without a manual recovery. Fix only that transition, without changing full-pair/text-only routing or introducing new selection rules. Jonesy's classification as non-blocking is not adopted for this explicit contract violation.

Also close N2 with one direct form-submit regression that reaches handleSubmit despite the disabled button and asserts zero request/unchanged applied state. The guard code exists; the current disabled-button click is not proof of handler-level protection. Correct the CC report's unsupported Enter/programmatic verification statement when reporting the fix.

N3–N5 and other disclosed gaps remain non-blocking for this MVP; no added screenshot matrix, label/layout redesign, route coverage or old502/503harness repair. New narrowly scoped prompt-review round2 appended for Jonesy. No app edits, live calls, Git/settings changes or issue closure by Ripley. Overall implementation awaits this correction; no PASS/closure yet.

## Jonesy result review v2 — correction round (approved-prompt-v2.md, D1–D3)

**Verdict: PASS.** The wrong-slot swap flaw (N1) and the guard-test gap (N2) are fixed and verified; no new defect found. This is the second review round of #526; no third round is needed.

### What changed (read from source)
- `useWinterRouteEndpointSelection.js`: new `onSwap(preSwapFrom, preSwapTo)`; no-op when nothing is armed; compares `isKnownWinterRoutePlaceId` on the **pre-swap** values; flips A↔B and sets `armedIsNewPair=false` only when exactly one side is unknown; complete-pair and both-empty swaps untouched.
- `WinterRoute.jsx`: one line in `handleSwap` — `endpointSelection.onSwap(draftFrom, draftTo)` (pre-swap values, same tick, no effect). Guard and everything else unchanged.
- Tests: 10 hook tests for `onSwap`, 3 page-level swap tests, 2 direct-`<form>` submit tests (`fireEvent.submit(form)`) plus an in-memory `vi.doMock` proof that the same submit fetches when the guard predicate is forced true.
- `cc-report.md` now has an appended correction section that states plainly that the earlier "Enter/programmatic submit verified" claim was unsupported and that no keyboard-Enter case is run in jsdom. History above it is preserved.

### Independent verification (my sandbox, vitest 4 + jsdom)
- 12 files (hook, picker, coordinates, translations, `WinterRoute`, `Fixed/Map/Overview/RoadGroups/TimeSlider`, `winterRoutePlaces`, `winterRouteProjection`): **309/309 in UTC, America/New_York and Asia/Tokyo.** (`winterRoutePairParity.test.js` still not runnable here; untouched.) I did not re-run lint/build; CC reports both clean.
- **Mutation, D2 set:** (i) no `onSwap` call → killed (page-level test); (ii) flip but `armedIsNewPair` left true → killed (4 tests); (iii) flip on a complete pair / both-empty → killed (3 tests); (iv) pre-swap values replaced by a double/post-swap call → killed; (v) `handleSubmit` guard removed → **now killed** by both direct-submit tests (it survived in round 1). Real behavior matches the report: Akureyri → swap → From empty/To Akureyri/status "Veldu upphafsstað (A)" → click Húsavík → From Húsavík, To Akureyri, disarmed, zero fetch.

### Note (non-blocking)
- **N6 — the "armed target is null" branch of `onSwap` is untested.** Removing the `if (!armedTarget) return` line survives all 162 tests (a swap with exactly one side empty and nothing armed would then silently arm A). The code is correct as written, and the case is narrow (reachable only via Edit-A then a click while B is empty, then swap); no change needed for the MVP. The hook's "mutation-style" tests are stub-based and prove little by themselves — the real defect detection comes from the page/hook behavior tests, which my mutants confirm.

### Outcome
Nothing requires further CC work. Earlier notes N3–N5 stand as non-blocking. No Git or issue action was taken; that is the owner's.

Segðu Ripley: „Jonesy búinn að reviewa CC“

## Ripley final assessment v2 — PASS

Read Jonesy's appended v2 PASS, approved-prompt-v2/D1–D3 and CC's appended correction report. Inspected hook onSwap and page handleSwap: pre-swap IDs, exactly-one-unknown/armed condition, target flip plus new-pairfalse, unchanged complete/both-empty/disarmed branches. N1 wrong-slot overwrite is resolved. Direct-form-submit tests now exercise the handler guard; report correction explicitly distinguishes this from untested browser Enter behavior (N2 resolved).

Independently ran `npx vitest run src/hooks/useWinterRouteEndpointSelection.test.js src/pages/WinterRouteEndpointPicker.test.jsx src/pages/WinterRoute.test.jsx`: **3 files,151/151PASS,exit0**. This includes page map-first/swap/completion, mirrored/repeated and complete-pair cases, and direct incomplete-form submission. Read-only diff showed no api/**, pair-classification or dependency-file edits; diff-check exit0 (line-ending warnings). No app correction by Ripley.

CC's broader280tests/lint/build and original3Chromium checks, and Jonesy's309test/timezone/mutation evidence remain attributed, not independently repeated. Existing browser proof covers ISdesktop/ENphone/blockedchunk with stubbed tiles/APIs, not real phones, screen-reader software or production. N3–N6 remain non-blocking evidence/UX limitations; no automatic additional round. Stub-based mutation-style checks alone are not equivalent to source-mutant evidence; Jonesy's actual mutation results provide that additional evidence.

The approved endpoint-picker MVP and its correction are complete. CURRENT → CLOSED for this implementation. Owner next checks `/route-weather` locally: select A/B, swap after only A and finish the empty side, submit, and phone confirm/cancel. Owner then controls commit/push/production acceptance/issue closure. No Git, deploy, live weather/analytics/tile, settings or issue action by Ripley. #505 measurement window remains parked as recorded.
