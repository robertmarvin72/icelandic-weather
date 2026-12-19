# Jonesy result review — #518 Warmest/Driest missing-data eligibility

Task: ticket-518-warmest-driest-eligibility
Reviewed: `approved-prompt-v1.md` (incl. accepted review clarifications), `cc-report.md`, all changed source/test files, CLAUDE.md.
Date: 2026-12-19

## Verdict: PASS

## Ripley final assessment — PASS for this implementation lot

Read README/CURRENT, approved scope and accepted clarifications, CC report and Jonesy's PASS. Inspected the actual ranking/partition, active-mode UI/cap and unranked-reason diffs. Required-field eligibility matches the two formulas; rank functions and UI share the mode partitions, unchanged computation follows filtering, and combined ranked/unranked identity access remains capped. No application correction or further review round is needed for the approved MVP.

Independently ran from the repository root:

`npx vitest run src/lib/weatherFinderRanking.test.js src/components/WeatherFinder.completeness.test.jsx src/components/WeatherFinder.warmestDriestEligibilityCap.test.jsx src/components/WeatherFinder.calmestEligibilityCap.test.jsx src/components/WeatherFinder.analytics.test.jsx src/components/WeatherFinder.selection.test.jsx src/App.weatherFinderSelection.test.jsx`

**7 files, 183/183 tests PASS, exit 0.** This includes actual ranking, mixed/unranked/cap cases, legacy Calmest behavior, selection/analytics and App selection integration. `git diff --check` exits 0 (line-ending conversion warnings only). No application edit was made by Ripley.

Jonesy's independent 400-set full-valid parity, mixed-invalid oracle, timezone/probe/mutation checks remain attributed to Jonesy, not Ripley's execution. CC's broader 271-test subset, lint/build and mocked browser 2/2 remain attributed to CC. Ripley did not rerun lint/build/browser/full suite or send live requests. These are synthetic correctness checks, not provider missing-data frequency measurements or production acceptance.

N1 is a non-blocking missing invalid-days regression assertion; Jonesy's independent probes establish current correct behavior and the production caller supplies valid effective days. Do not automatically start another implementation round. Retain N2–N5: missing wind can leave all modes unranked despite present temperature/rain; unused metric zero-defaults, first-N coverage limits and generic-heading key naming are not broader fixes or safety guarantees. `hasHazard` remains absent from the inspected current production row path, not permanently inert under future code changes.

CURRENT CLOSED for this lot only; this does not itself close GitHub #518. Next owner checks Weather Finder Warmest/Driest mode changes and site selection in IS/EN and on phone; missing-data cases have synthetic coverage and need not be forced against the live provider. Owner controls commit/push/production and whole-issue closeout. No Git/external mutation or extra task by Ripley.

No MVP blocker. Full-valid ranking is identical to the pre-change code, the new eligibility matches each formula's real inputs, ranked/unranked grouping and the entitlement cap behave as approved, and Calmest is untouched. Notes are non-blocking.

## What I verified independently (sandbox, synthetic fixtures only, no network, no .env)

1. **Diff vs. pre-change originals** (`weatherFinderRanking.js`, `WeatherFinder.jsx`, `WeatherFinderCard.jsx`, `translations.common.js`, CLAUDE.md). Changes match the report and nothing else changed. The scoring loop bodies, weights, sort directions, `computeMetrics`, `toNum`, and Calmest's `isCalmestWindGustEligible`/`partitionCalmestEligibility`/`rankCalmest` are untouched. `WeatherFinderUnrankedRow` only gained an optional `reason` prop whose default is Calmest's existing string. `partitionWarmestEligibility`/`partitionDriestEligibility` use the same `filterSites` + window convention as Calmest; the UI uses the same partition functions as the rank functions (one `useMemo` keyed on `[mode, sites, options]`).
2. **Tests.** The 10 relevant Finder test files, 267/267 pass, identical under `TZ=UTC`, `America/New_York`, `Asia/Tokyo`. (CC's 271 also counts `App.weatherFinderSelection.test.jsx`, which I could not run in my sandbox; it is unmodified and tests selection only.) I diffed the edited legacy tests: the only removed assertions are the superseded wind+gust-unaffected invariant (replaced by a gust-only-missing fixture, as clarified) and four `{}`-options controls that now pass `days: 3`. The #444/RC-08 "ranked but Insufficient data" expectations were replaced by unranked ones; complete-site, negative/zero tmax, period and Pro 3/5/7 assertions were kept.
3. **Full-valid parity.** 400 seeded sets (days 2/3/5/7, radius on/off, negative/zero tmax, true-zero rain/wind, rain exactly 1 mm, mixed values, ties): `rankWarmest`/`rankDriest` output is `toEqual` to the OLD module, 0 diffs.
4. **Independent oracle on mixed-invalid fixtures.** 400 sets x 2 modes, ~50% of sites with one invalid value (null/undefined/string/boolean/NaN/±Infinity/negative) in a random field and day, plus short forecasts: new output equals the OLD rank function run only on sites an independent eligibility oracle accepts (scores, metrics, order identical), and both partitions equal the oracle's eligible/ineligible lists in filtered order. Gust alone never excludes either mode; temperature alone never excludes Driest. Invalid `days` (undefined/0/-1/2.5/"3"/NaN/null) returns `[]` for Warmest/Driest and Calmest is identical to the old module; Calmest rank/partition parity on 100 further mixed sets; inputs are not mutated; sparse-array holes inside the window exclude, after the window do not.
5. **UI probes through the real `WeatherFinder`.** Pro 3d -> 5d with a hole on day 4 moves the site from ranked to unranked in both Warmest and Driest and back at 3d (no stale rank); IS strings are used for the Warmest unranked reason (no English leakage); the unranked row carries no number/degree/m/s/rain-day text; ranks are contiguous (1,2) after an unranked site is removed from the sequence; Free cap: 1 eligible + 4 ineligible shows exactly 3 names (1 ranked, 2 unranked); switching Calmest -> Warmest -> Calmest restores Calmest's own reason and never shows the generic one for Calmest or the Calmest one for Warmest; imperial Warmest conversion unchanged (-5/0/10 °C -> 35 °F).
6. **Mutation testing (17 mutants, one at a time, restored and `cmp`-verified).** 16 killed: negative-temperature rejection, dropping tmax from Warmest, requiring gust for Warmest, requiring tmax for Driest, dropping windMax from Driest, Nth-day off-by-one, negative rain accepted, rank functions not using the partition (Warmest and Driest), wrong Warmest reason key, no-rankable message disabled, remaining-slots cap ignored, wrong Driest partition, partition not keyed on mode, reason prop dropped, wrong Driest no-rankable key. 1 survived: M-W6 (invalid day count treated as eligible) — see N1.
7. **CLAUDE.md** updated for both Finder passages; accurate (documents the missing-wind consequence and the retained unused-metric zero-default).

## Non-blocking notes

- **N1 — missing test.** There is no invalid-`days` test for Warmest/Driest (Calmest has one; the approved prompt listed "invalid days" for the new modes). Replacing the fail-closed rule with "eligible" passes every CC test. The code is correct (my probe asserts `[]` for all invalid day counts); one `it.each` mirroring Calmest's would pin it. Only `WeatherFinder` calls these functions in production, and it always passes 3/5/7.
- **N2 — consequence to remember.** A missing daily wind field now leaves a site unranked in all three modes (windMax feeds each formula at weight 0.1/0.1/0.7). If the provider drops that field for every site, the whole Finder shows only the unranked group even with complete temperature/rain. That is the owner-approved policy; CC reported it.
- **N3 — retained limitations as reported.** An eligible Driest result still carries `avgTemp`/`avgGust` from the legacy zero-default (never displayed in Driest cards, so no user-visible effect today); the Warmest ranked-card "Insufficient data" branch is now unreachable but intentionally kept.
- **N4 — naming.** The shared unranked heading key is still named `weatherFinderCalmestUnrankedHeading`; harmless, text is generic.
- **N5 — evidence scope.** I did not re-run ESLint, the production build, `App.weatherFinderSelection.test.jsx` or CC's Playwright spec (needs the full repo/build); those rest on CC's report. The e2e fixtures are synthetic, as CC states.

## Owner checkpoint
Round 1 of this deliverable; no further round needed.

Segðu Ripley: „Jonesy búinn að reviewa CC“
