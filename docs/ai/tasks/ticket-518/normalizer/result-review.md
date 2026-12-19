# Jonesy result review — #518A normalizer missing-data policy

Task: ticket-518-normalizer-missing-wind
Reviewed: `approved-prompt-v1.md` (incl. binding resolutions A and B), `cc-report.md`, all changed source/test files, CLAUDE.md.
Date: 2026-12-19

## Verdict: PASS

## Ripley final assessment — 2026-12-19: PASS for this bounded implementation

Read CURRENT/README, approved implementation contract including accepted A/B, CC report and Jonesy's PASS. Inspected actual normalizer/scorer/rain-streak/engine/summary changes and table/map/cards/adaptive-wrapper diffs. Explicit unavailable flags prevent the daily fallback collision and score reconstruction; the neutral base state precedes comparison overrides and excludes candidate identity. No additional implementation or review round is required for the approved MVP.

Independently ran from the repository root:

`npx vitest run src/lib/forecastNormalize.availability.test.js src/lib/scoring.availability.test.js src/lib/relocationEngine.scoringAvailability.test.js src/lib/relocationEngine.rawCautions.test.js src/lib/routePlannerSummary.test.js src/components/ForecastTable.scoringAvailability.test.jsx src/components/HomeDecisionCard.test.jsx src/components/RoutePlannerCard.test.jsx`

**8 files, 205/205 tests PASS, exit 0.** This includes real normalizer/scoring/engine invalid-vs-zero cases and #517 raw-caution regression plus card neutral-state precedence. Jonesy's independent 300-fixture old/new full-valid parity and timezone checks remain attributed to Jonesy, not claimed as Ripley's executions. CC's 627-test regression selection, lint/build and mocked browser 2/2 remain attributed to CC. Ripley did not run the full suite, browser, lint/build or live weather requests.

`git diff --check` flags CR line endings on the eight added MapView lines (displayed as trailing whitespace); no app rewrite was made for this nonfunctional formatting note. Do not describe the check as clean.

Retain Jonesy's non-blocking N1–N6 honestly: neutral homepage analytics may still imply a better location, the existing Free-use mechanism can consume a use for neutral output, all-candidates-skipped wording has the documented limit, and the summary-neutral unit-test gap is covered by Jonesy's actual probes/CC browser rather than a new dedicated test. These are not additional approval conditions or automatic follow-up tasks. Timestamp coverage, invalid-input severe/rain coupling, unflagged leaderboard/Finder missing-data behavior and comparison partial averages are not solved by this slice. #518 as a whole is not certified complete.

CURRENT is CLOSED for this lot. Next owner checks ordinary homepage forecast table/map/planner details in IS/EN and on mobile; missing-data cases are synthetic and need not be forced against the live provider. Owner controls commit/push/production and issue closure. Ripley changed only workflow assessment/pointer, not application files or Git state.

No MVP blocker found. Full-valid behavior is byte-identical to the pre-change code, the new unavailable policy works end to end on the normalizer-driven path, leaderboard/Finder is untouched, and resolutions A and B hold. Notes below are non-blocking; none is a condition.

## What I verified independently (sandbox, synthetic fixtures only, no network, no .env)

1. **Diff vs. pre-change originals.** I kept the pre-#518A files (forecastNormalize, scoring, relocationEngine, relocationService, routePlannerSummary) and diffed every changed source file. The changes match the report and nothing else changed. `scoreSiteDay` is guarded only on explicit `windUnavailable`/`gustUnavailable`; `useLeaderboardScores` (Finder) and `calcMetrics`/`comparisonUtils.js` are unchanged. Callers that normalize rows (`useForecast`, `MapView`, `relocationEngine`) are the only ones reaching the flags.
2. **Tests.** 11 touched/new test files, 234/234 pass, identical under `TZ=UTC`, `America/New_York`, `Asia/Tokyo`. (MapView needed a stub for `react-leaflet-cluster` and one extra staged file, `auroraBandPresentation.js`, in my sandbox only.) The `rawCautions` test edits changed fixtures only (hourly coverage helper); I diffed them and **no `expect` line changed**. The only changed assertion is the old NaN-windMax one in `useForecast.windDisplay.test.js`, correctly flipped to `windMax: null` + `windUnavailable: true`.
3. **Full-valid parity (the main risk).** 300 seeded fixtures (hourly on every day / on no day / on some days; true-zero daily wind/gust; night and severe spikes; 2-5 day windows; 2-4 candidates) run through the OLD and NEW code: `relocationEngine` result, `deriveRoutePlannerSummary`, normalizer rows (minus the two new flags) and `scoreDaysWithRainStreak` are **byte-identical, 0 diffs**. This covers no-hourly and gust-only/wind-only severe-floor parity.
4. **Own probes (20, all as expected).** True zero valid; all-null hourly + valid daily does NOT fall back (the `??` collision is closed); one bad sample voids the whole axis (other axis intact); short/missing hourly arrays; Infinity/negative/string; no-hourly daily validated per axis; hourly valid + daily null stays available; the retained severe-floor coupling is unchanged; `scoreSiteDay` withholds everything on either flag and unflagged null stays calm; rain-streak wrapper keeps the withheld day null while later days still receive the streak; engine: base withheld in window -> neutral (no zero baseline, no candidates), base withheld only OUTSIDE the window -> normal, withheld candidate excluded while another ranks, all candidates withheld + scoreable base -> existing STAY/empty (not neutral), base forecast missing or window uncovered -> neutral, #517 cap and `windCautionIncomplete` still behave, raw-incomplete-but-scoreable base is not neutral.
5. **Consumers.** `InstantComparison` is not rendered on the homepage (Brochure only); `useComparisonState`'s fallback cannot turn the neutral summary into a candidate on `HomeDecisionCard`/`RoutePlannerCard` (candidate is gated off in the neutral tone). No other consumer of `routePlannerSummary.verdict` exists. Neutral takes precedence over `similar`/`current_better` on both cards (B). `RoutePlannerCard` fires neither `stay_recommended` nor `move_recommended` (A).
6. **Mutation testing (17 mutants, one at a time, restored and `cmp`-verified).** 14 killed: zero-validity, finiteness, whole-day override, `??` fallback collision, gust-axis validity, gust-only withholding, rain-streak withholding, candidate exclusion, base neutral (both `windowScoringIncomplete` and `!baseScore` halves), card candidate gate, ForecastTable total, MapView weekly score, window-scoped (not whole-series) completeness. 3 survived: M11 (see N2), M12 (relocationService early `break`, efficiency only), M14 (`displayDecisionLower` unavailable line — equivalent, the card's early return on raw `decisionLower` already covers it).
7. **CLAUDE.md** updated (normalizer contract, planner contract, stale "#518 part A unaddressed" removed). Wording is accurate except the one clause in N1.

## Non-blocking notes (no condition; Ripley/owner may ignore)

- **N1 — analytics in the neutral Home state.** `HomeDecisionCard` still emits `recommendation_viewed` and `canonical_recommendation_viewed` with `better_location_found: true` (because `"unavailable" !== "stay"`), and, when `comparisonState` is strong, `comparison_viewed` + `better_nearby_found {recommendation: "move"}` while the card shows the neutral message. Users see nothing wrong; only metrics are polluted. CLAUDE.md's "neither stay_recommended nor move_recommended fires" is literally true (those are RoutePlannerCard events). Smallest fix if wanted later: `better_location_found` false for `"unavailable"` and skip the comparison effect when `model.tone === "unavailable"`.
- **N2 — test gap.** Deleting the neutral early return in `deriveRoutePlannerSummary` (mutant M11) passes all CC tests (the card tests feed a hand-built `verdict: "unavailable"` summary; only the browser spec and my probe cover the real chain). I confirmed the real code is correct; one unit test in `routePlannerSummary.test.js` would pin it.
- **N3 — Free quota.** `RoutePlannerCard` calls `markFreeUsed()` for any `result`, including the neutral one, so a Free user's single planner use can be consumed by a no-data result. Rare (needs unusable base wind data); unchanged mechanism, now reachable by a result that shows no advice.
- **N4 — behavior change to be aware of.** A base with no forecast at all or a window not covered by its forecast used to fall to a zero baseline; it now returns the neutral state (same fix, same marker). Consistent with A.
- **N5 — all candidates withheld, base scoreable.** Existing STAY/empty result is kept, as approved. Its copy ("no nearby option clearly looks better", pain line "you do not appear to be missing much better conditions nearby") does not call candidates calm, but the pain line asserts absence about sites that were not evaluated. Rare; acceptable for MVP.
- **N6 — scope of evidence.** `MapView.scoringAvailability.test.jsx` mocks `scoreSiteDay` and the normalizer, so it pins only the weekly-total rule; the real chain is covered by the normalizer/scoring tests. I did not re-run CC's Playwright spec (needs the full repo and a build); I rely on CC's report for that and on the equivalent component/unit checks. Rain weighting with an invalid sample and the severe-floor coupling remain the documented retained limitation. The MapView "…" pin may resemble loading (accepted in the prompt).

## Owner checkpoint
Round 1 of this deliverable. No further round needed.

Segðu Ripley: „Jonesy búinn að reviewa CC“
