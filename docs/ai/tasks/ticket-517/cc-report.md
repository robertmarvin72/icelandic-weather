# #517 — bounded wind/gust impact assessment for Route Planner — CC report

Read-only audit only. **No application code, test, provider, or cache file was
changed.** No scoring/ranking/recommendation/threshold behavior was altered.
Evidence below is either traced from source (source-verified) or produced by
running unmodified repo functions against synthetic fixtures with
hand-computed assertions (synthetic-executed), or a hand-derived hypothetical
input fed into the original exported decision functions
(hypothetical-input) — never from live data, and never a production-frequency
claim. Unexecuted UI/analytics/multi-candidate-reorder consequences are
marked UNKNOWN / source-only below, not assumed.

Executable evidence: `docs/ai/tasks/ticket-517/scratch/case-matrix-script.mjs`
(retained), run via the sibling `#461` loader (reused, not duplicated):

```
node --import ../../ticket-461/scratch/extensionless-loader.mjs ./case-matrix-script.mjs
```

**42/42 hand-computed assertions passed, exit code 0** (output retained
verbatim in `scratch/output.txt`). Every assertion uses `node:assert/strict`
and would throw — and exit non-zero — on any mismatch.

Per the approved prompt's explicit instruction, **the unfiltered/full
repository suite was not run** this round (it has known live-network tests
and is outside this audit's validation scope). No lint/build/browser check
performed — not required for a docs-only audit.

## 1. Source/consumer map (source-verified)

```
normalizeDailyToScoreInput(daily, hourly)        <- SAME weighted windMax/windGust as the
  │                                                  homepage table's decision input (#461);
  │                                                  time-weighted when hourly present (night
  │                                                  0.45 / commute 0.75 / day 1.0, severity
  │                                                  floor 0.85 when raw wind>=22 OR gust>=28 —
  │                                                  the SAME floor hour also re-weights RAIN,
  │                                                  per #518's own joint-weighting finding).
  ▼
scoreDaysWithRainStreak(days)                    <- calls scoreSiteDay(d) per day (same scoring
  │                                                  function as the homepage table/#518);
  │                                                  windMax/windGust pass through unchanged into
  │                                                  both scoring AND (later) warnings — ONE
  │                                                  shared field, not two.
  ▼
sliceWindow(scored, startDateISO, days)          <- windowDays (first-N-row window, same
  │                                                  convention as #461/#518's own Finder window)
  ▼
computeDayWarnings(d, cfg)                       <- reads d.windMax/d.windGust DIRECTLY (the
  │                                                  WEIGHTED scoring input, never the raw
  │                                                  display fields #461 added for the table/
  │                                                  Tjaldur/#516 comparison). HAZARDS_V1
  │                                                  defaults confirmed identical to
  │                                                  config/hazards.js (windWarn 14/windHigh 18,
  │                                                  gustWarn 20/gustHigh 24, rainWarn 12/
  │                                                  rainHigh 20) — the engine's own `?? 18` etc.
  │                                                  fallbacks are defensive duplicates, not a
  │                                                  separate threshold set.
  ▼
pickExplainDay(d, cfg)                           <- attaches `warnings` (above) + raw scoring
  │                                                  fields (points/pointsRaw/finalClass/windPen/
  │                                                  gustPen/etc.) + baseSitePoints/
  │                                                  baseSiteWarnings (the SAME computeDayWarnings
  │                                                  call applied to the base site's own scored
  │                                                  days) to each day row.
  ▼
decideCandidate({windowDays, deltaVsBase, distanceKm})
  ├─ getDayCounts            <- SCORE-based (points delta), independent of warnings
  ├─ hasHazardImprovement    <- WARNING-based (candRank < baseRank on any day)
  ├─ getCandidateHazardBlocker <- WARNING-based (candRank>=2 "high" -> stay/consider block)
  │                              + a SEPARATE score-based bad-day veto (points <= 4.5)
  └─ getRoughWeatherWindow   <- WARNING-based contiguous-streak veto (Ticket #168);
                                 compares candidate's own streak length against the
                                 BASE's own warned-day COUNT (not per-day equivalence) —
                                 a shared/equally-bad base does not trigger it (A8b below)
  ▼
relocationEngine(input)                          <- assembles `ranked[]` (sort: recommendation-
  │                                                  Rank desc, hazardImproved desc, deltaVsBase
  │                                                  desc, totalRaw desc, total desc, distance
  │                                                  asc, siteId); `best = ranked[0]`.
  │
  ├─ ALSO attaches, per site, a SEPARATE `hazardWindow` field from
  │  detectHazardWindow({hourly, startDateISO, days, hazards}) — reads RAW HOURLY
  │  wind/gust/rain directly, NO time-weighting/decay at all, its own contiguous-
  │  hazard-HOUR-streak detection. This field is NEVER passed into decideCandidate —
  │  it only feeds a presentation narrative (getHazardWindowNarrative: "passingStorm"/
  │  "roughWeather"/"stormyPeriod" translated text). Confirmed structurally separate
  │  from roughWeatherWindow (warning-based, decision-relevant) — the two concepts
  │  share no code and must not be conflated, per the approved prompt's own instruction.
  ▼
deriveRoutePlannerSummary({result, routeRiskData, ...})
  │  decisionLower = result.recommendation (RAW engine verdict from best candidate),
  │  downgraded ONLY if routeRiskData.routeRisk === "HIGH" && decisionLower === "move"
  │  -> "consider". routeRisk itself (routeRisk.js) has NO windMax/windGust reference
  │  at all — confirmed source-independent of this whole question (#460 is a
  │  different, already-closed fix).
  ▼
RoutePlannerCard.jsx / useComparisonState                <- displayDecisionLower =
  comparisonState?.direction-overridden canonical tone (same mechanism as
  HomeDecisionCard — "similar"/"current_better" -> "stay"). hideDestinationForFree
  gates identity exposure on displayDecisionLower (Free sees move/consider locked,
  Pro always sees it, stay always visible). Analytics: stay_recommended/
  move_recommended/travel_advisor_free_used fire on RAW decisionLower (diagnostic,
  unchanged semantics, matches CLAUDE.md); travel_advisor_destination_locked fires
  on displayDecisionLower only once resultsExpanded (matches CLAUDE.md's documented
  Ticket-411-era event-semantics note) — source-confirmed, not re-executed here (UI
  render path, out of this audit's pure-function scope).
  getHazardBlockText/getStayReasonText/getRoughWeatherWindowText (WARNING-based,
  i.e. weighted) and getHazardWindowNarrative (RAW-HOURLY-based, i.e. already raw)
  can BOTH appear as narrative text in the same card — two different bases,
  already a pre-existing fact, not introduced by anything proposed here.
```

Visible-field classification (per the approved prompt's request):
- **Penalty/score points**: `points`, `pointsRaw`, `basePts`, `windPen`, `gustPen`,
  `rainPen` — scoring-component explanations, #462/#439's territory for wording,
  not touched here.
- **Wind values**: `windMax`/`windGust` on each `windowDays[]` entry — the
  WEIGHTED scoring input, shown in `RoutePlannerDetailsModal`'s per-day
  breakdown (read-only inspected, not re-audited in depth — out of this
  bounded assessment's UI scope beyond the narrative/analytics points above).
- **Hazard-window wording**: `routeRoughWeatherWindow{Single,Range}` (warning-
  based) and `routeHazardWindow{PassingStorm,RoughWeather,StormyPeriod}` (raw-
  hourly-based) — both exist today, read different inputs, #462 owns their text.

## 2. Current-behavior matrix (synthetic-executed, real `relocationEngine`/`decideCandidate`)

| Case | Weighted (current) | Raw/counterfactual | Actual engine effect |
|---|---|---|---|
| A1 — full valid calm control | No warnings, no block | — | `recommendation: "move"` (unaffected reference) |
| A2 — identical 18 m/s event, night (03:00) vs day (12:00) | Night: `windMax=8.1`, no warning, not blocked. Day: `windMax=18` (= the raw daily max either way), high wind warning, **hazard-blocked, forced `stay`** | Raw daily max is 18 for both candidates regardless of hour | **Real, demonstrated verdict effect**: the two otherwise-identical candidates get different per-row recommendations (`move` vs `stay`); the engine's own `bestSiteId`/overall `verdict` (`MOVE`) is decided by which one happened to have its spike at night |
| A3 — severe night 25 m/s / 27 m/s gust (#461 RC-02 reproduction, no-change control) | Wind tier "high" (21.25≥18); gust tier only "warn" (22.95<24) | Raw gust (27) would be "high" (≥24) | **No effect** — wind alone already saturates the day's "high" rank; blocker/recommendation identical whichever basis is used (hand-verified, not assumed) |
| A4 — NEW sub-severe night 21.9 m/s / 27.9 m/s gust (just under the 22/28 severity floor) | `windMax=9.855`, `windGust=12.555` — **zero warnings at all**, not blocked, `recommendation: "move"` | Raw 21.9/27.9 both exceed `windHigh`/`gustHigh` (18/24) — would be "high" on **both** axes | **Materially larger, previously undemonstrated divergence**: the full night discount (0.45, no floor) can hide an entirely raw-"high" event with zero warning trace |
| A5 — no matching hourly (daily fallback) | `windMax`/`windGust` already equal the raw daily max directly | Same | No ambiguity (reproduces #461 RC-03 through the full engine, not just the normalizer) |
| A6 — matching hourly, all null | Coerced to `0`, indistinguishable from true calm | — | Unchanged, existing documented behavior |
| A7 — NEW: one NaN hourly sample | Day's `windMax` becomes `NaN`; **no wind warning fires at all** (`NaN >= threshold` is always false) | — | **New asymmetry**: the identical poisoned value simultaneously drives `windPenaltyPoints` to its maximum (per #518), tanking the day's score, while the warning system shows nothing — a user sees a bad day with no stated hazard reason |
| A8a — candidate-only 2-day warned window (hand-reference reproduction) | Downgrades `move`→`consider` | — | Unchanged (#168 veto working as documented) |
| A8b — NEW: base has an equal 2-day warned window (shared bad weather, different dates) | Veto does **not** fire (`candWindow` must be *strictly greater* than `baseWindow`, not merely non-zero) — `move` stands | — | Candidate-only vs shared-bad-weather is correctly distinguished already, by day-count comparison, not per-day equivalence |

## 3. Fixed-score counterfactual experiment (hypothetical-input, isolates warning-basis-only change)

Per the approved prompt's "concept (b)": original `points`/`baseSitePoints`/
`baseSiteWarnings` kept **exactly as the real engine produced them**; only
day0's own `warnings` array is replaced with a hand-derived array built from
the actual configured `HAZARDS_V1` thresholds against the raw value — fed
into the **original, unmodified, exported** `decideCandidate`. No copied
`computeDayWarnings`, no shadow engine.

- **B1 (sub-severe night, A4's fixture)**: original (weighted, zero warnings)
  → `recommendation: "move"`. Counterfactual (raw-threshold warnings: wind
  high + gust high, same fixed points) → `recommendation: "stay"`,
  `hazardBlockMode: "stay"`. **The decision genuinely flips from a fixed-score
  input alone, proving concept (b) is a real, isolable lever** — not merely a
  bigger penalty number.
- **B2 (severe night, A3's fixture)**: counterfactual (raw wind/gust both
  "high") produces the exact same `recommendation`/`hazardBlockMode` as the
  weighted original. **Confirms the earlier "no effect" finding independently**
  via the counterfactual method itself, not just by inspecting warning tiers.

These two results are a counterfactual input experiment only — they do not
represent current behavior, an approved migration, or a claim about how
often raw data would actually look like these particular fixtures.

## 4. `detectHazardWindow` (raw-hourly, narrative-only path)

- **C1**: a 3-consecutive-hour raw-hourly hazard streak is correctly detected
  and classified `"roughWeather"` — confirms this path is already raw and
  entirely separate from `roughWeatherWindow`'s warning-based veto.
- **C2 (invalid-value behavior)**: one `NaN` hourly wind sample is silently
  treated as **non-hazardous** here (`typeof NaN === "number"` passes the
  function's own type check, but `NaN >= threshold` is always `false`) —
  the opposite asymmetry direction from A7's scoring path, in a completely
  separate function with its own, independent invalid-value handling. Not the
  same bug, not the same consumer — recorded separately, as instructed.

## 5. What this does NOT establish (explicit UNKNOWNs)

- **Multi-candidate reordering** among 3+ real candidates from a warning-basis
  change: UNKNOWN in this one/two-candidate audit. A later real-engine test
  with several simultaneous candidates would be needed; no sort replica was
  built here.
- **Canonical UI tone / `HomeDecisionCard` consequence**: `useComparisonState`'s
  own `direction` override (via `comparisonUtils.calcMetrics`, a *separate*
  weighted-`windMax`-based system, not `relocationEngine`'s) is a distinct
  mechanism from everything traced above — this audit did not execute that
  path. Source-only: the existing `displayDecisionLower`/canonical-override
  wiring (confirmed in #461/#516's own prior audits) would still apply on top
  of whatever `relocationEngine`/`deriveRoutePlannerSummary` produces.
- **Analytics payload changes**: `stay_recommended`/`move_recommended`/
  `travel_advisor_free_used`/`travel_advisor_destination_locked` semantics are
  source-confirmed unchanged by anything in this audit (no code was touched);
  their *values* would track whatever `decisionLower`/`displayDecisionLower`
  become under a real future change — not separately re-verified here.
- **Production prevalence**: these are reachable-behavior proofs from
  synthetic fixtures, not a claim about how often real Open-Meteo responses
  actually look like A2/A4/A7's specific shapes. Requested-hourly-fields
  source confirmation (from `forecastCache.js`) does not prove every live
  response has complete hourly coverage.

## 6. Recommendation — one next scope

Three concepts, per the approved prompt's own framing:

- **(a) Descriptive raw display only** — lowest risk, no decision change (same
  pattern already shipped for the homepage table/Tjaldur/#516 comparison).
  Does not address A2/A4/A7's actual blocker/verdict divergence at all.
- **(b) Warning-basis-only migration (scores stay fixed)** — demonstrated here
  as a real, isolable, flip-capable lever (B1). Requires a dedicated data
  boundary: `computeDayWarnings` would need its own raw-daily-max input,
  separate from the field `scoreDaysWithRainStreak` already consumes (today
  they are ONE shared field — this is not a one-line change). A7's NaN
  asymmetry and A6's null-coercion would need an explicit decision for the
  new warning-only path too, not silently inherited from the scoring path's
  own (different) handling.
- **(c) Normalizer/fallback change (scores may also change)** — reuses #518's
  own evidence; its score/rain-coupling boundary and unknowns apply
  unchanged here, no new prototype built.

**Recommended smallest next scope: (b), scoped narrowly and only after an
explicit owner decision on two sub-questions this audit cannot answer alone**:
(i) what the new warning-only raw field should do with an invalid/NaN/missing
value (A7 showed the CURRENT weighted path silently shows no warning — a
future raw path must make its own explicit choice, not inherit that
silently); (ii) whether `detectHazardWindow`'s already-raw narrative should be
reconciled with the new warning text once both are raw-based, or deliberately
kept separate (both are defensible, but the answer changes copy/#462's own
work). Concept (c) should wait for a separate decision and is not blocked by
(b) going first.

## 7. Evidence grade summary

| Evidence | Grade |
|---|---|
| Source map (section 1) | source-verified |
| A1–A8 matrix | synthetic-executed |
| B1–B2 counterfactual | hypothetical-input |
| C1–C2 | synthetic-executed |
| Canonical tone / analytics / multi-candidate reorder consequences | UNKNOWN (source-only, not executed) |

## Scope confirmation

`git status --porcelain` after this round:

```
 M docs/ai/CURRENT.md
?? docs/ai/tasks/ticket-517/
```

No application/test/scoring/ranking/recommendation/threshold/provider file
touched. No new dependency, no key/.env read, no live weather call, no
Git/Drive/GitHub write, no deployment, no `git stash`/`reset`/`worktree`/
index mutation (only ordinary file edits and read-only source/Git
inspection). This audit does not authorize any change to current scores,
warnings, or recommendations.

## Evidence retained

- `docs/ai/tasks/ticket-517/scratch/case-matrix-script.mjs` — the full
  42-assertion script (retained, not deleted).
- `docs/ai/tasks/ticket-517/scratch/output.txt` — the verbatim exit-0 run
  output.

Next: Jonesy's `result-review.md`, then Ripley's final assessment of this
audit lot only — not whole-ticket completion. No automatic implementation
round follows; concept (b) (or any other) needs its own separately approved
prompt before any code change. #518's part A (normalizer) remains a
coordinated dependency for concept (c), unchanged by this round.
