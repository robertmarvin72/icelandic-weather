# #518 — bounded impact assessment: missing wind data — CC report

Read-only audit only. **No application code, test, provider, or cache file was
changed.** No scoring/ranking/recommendation behavior was altered. Evidence
below is either traced from source (source-verified) or produced by running
unmodified repo functions against synthetic fixtures with hand-computed
assertions (synthetic-executed) — never from live data, and never a
production-frequency claim.

Executable evidence: `docs/ai/tasks/ticket-518/scratch/case-matrix-script.mjs`
(retained), run via the sibling `#461` loader (reused, not duplicated):

```
node --import ../../ticket-461/scratch/extensionless-loader.mjs ./case-matrix-script.mjs
```

**51/51 hand-computed assertions passed, exit code 0** (output retained
verbatim in `scratch/output.txt`). Every assertion uses `node:assert/strict`
and would throw — and exit non-zero — on any mismatch; nothing here is a bare
`console.log`.

## A. Normalizer path (`forecastNormalize.js` → `scoreSiteDay`)

Consumers reached by the normalizer's time-weighted `windMax`/`windGust`:
homepage `useForecast` rows → `scoreSiteDay` (table class/points) and
`comparisonUtils.calcMetrics` (via `HomeDecisionCard`/`InstantComparison`'s
decision metrics — **execution verified** via #516's own tests, not just
cited); `relocationEngine`'s warnings→`roughWeatherWindow` (**source-verified
only** — #517 owns tracing this further, not re-audited here). The
already-committed `windMaxDisplay`/`windGustDisplay` raw display fields
(table, Tjaldur, #516 comparison) are computed independently from the
provider's own daily field and are **not** affected by anything in this
section — confirmed by re-reading `useForecast.js`'s `validDailyMax`.

| Case | Current normalized value | Reachable penalty/score/class consequence | Evidence |
|---|---|---|---|
| A1 — full valid, true calm | `windMax=0`, `windGust=0` | `windPen=0`, `finalClass="Good"` | synthetic-executed |
| A2 — RC-01: isolated 18 m/s, 03:00 vs 12:00 (identical physical event) | `windMax` 8.1 vs 18 | `windPenaltyPoints` 1 vs 10 → **`scoreSiteDay.finalClass` flips "Ok"→"Bad"**, same temp/rain/code input, only the hour differs | synthetic-executed (RC-01 reproduced + extended to the real class output, which RC-01 itself never computed) |
| A3 — no matching hourly day | daily fallback, `windMax===rawDailyMax` | identical to the raw value (no ambiguity when hourly is absent) | synthetic-executed (RC-03 reproduction) |
| A4a — one `null` hour (timestamp matches) | invisible gap; other hours still drive the max | no visible consequence | synthetic-executed |
| A4b — one `NaN` hour | **entire day's `windMax` becomes `NaN`** (`?? 0` only catches `null`/`undefined`; `Math.max(prev,NaN)` is always `NaN`) | `windPenaltyPoints(NaN)` falls through every real branch to the function's own final `return 10` — **the maximum wind penalty, silently, no error** → `finalClass="Bad"`. The SAME `NaN` windMax also makes `gustPenaltyPoints` return **0** even against a real, large, valid gust (25 m/s) — `diff = gust - NaN = NaN`, `!Number.isFinite(diff)` short-circuits to 0. **The two invalid-input paths do not behave the same way**: one maximizes a penalty, the other silently zeroes a different one. | synthetic-executed (new — RC-04 Case B only showed the poisoned `windMax` value itself, not this downstream asymmetry) |
| A4c — every hour `null` | `windMax=0`, indistinguishable from true calm | same as A1 | synthetic-executed (RC-04 Case C reproduction) |
| A4d — hourly `time` matches but the `windspeed_10m` **array itself** is entirely absent (not just null values) | `windMax=0` — **identical result to A4c**, even though "provider omitted the field" and "provider explicitly reported null for every hour" are conceptually different failure modes | synthetic-executed (not previously distinguished in #461's own evidence; the accepted review guidance for this ticket explicitly asked for it) |
| A5 — true zero, full day | `windMax=0`, not `null` | unchanged reference | synthetic-executed (RC-05 reproduction) |
| A6 — daily field absent, no hourly | `windMax=null`, never `0` | unchanged reference | synthetic-executed (RC-06 reproduction) |
| A7a — one hour: wind **missing**, gust severe (30 m/s), rain present | `windMax` stays `0` (indistinguishable from calm) | the severity floor (`rawWind>=22 OR rawGust>=28`) still engages from the **valid** gust alone, raising that hour's weight to 0.85 for `windGust` (→25.5) **and for rain at the same hour** (0.45→0.85, rain contribution 4.25 instead of the night-hour 2.25 it would otherwise get) — rain was never invalid, but its weighting changed because a *different*, unrelated axis was severe | synthetic-executed — concrete joint-weight/rain coupling the approved prompt asked to trace, not just assert exists |
| A7b — converse: wind severe (25 m/s), gust **missing** | `windMax=21.25` (floor-weighted), `windGust` stays `0` despite the severe wind | same rain-weight coupling as A7a, from the opposite axis | synthetic-executed |
| A8 — partial hourly time axis (12 of 24 hours present, real spike hour entirely absent from the data) | `windMax` reflects only the covered half | **no incompleteness signal anywhere in the normalizer's own output** — unlike the daily-field completeness checks `#461` added for the table/Weather Finder display, the hourly path has no equivalent coverage awareness at all | synthetic-executed |

**Two minimal policy options for A** (neither implemented; owner decision
required before either is built):

1. **Explicit insufficient-status propagation.** Any hour with an invalid
   (not just missing) wind/gust value marks that day's `windMax`/`windGust`
   as `null`/unknown rather than `0` or a poisoned `NaN`, and that status is
   threaded through to every actual consumer (table class/points,
   `calcMetrics`, `relocationEngine`'s warnings). This is the larger,
   coordinated option — it touches `scoreSiteDay`'s callers, not just the
   normalizer, and #517 would need to separately assess the
   `relocationEngine`/warning-trigger consequence before any verdict-facing
   change is made. **Cost, demonstrated here, not assumed:** a raw/qualified
   fallback is not free — A4b shows a single bad hourly sample can already
   swing a real `finalClass` from "Ok" to "Bad" today; an insufficient-status
   propagation must decide what a consumer does with "unknown" (if it
   silently defaults to a value, it can reintroduce exactly this kind of
   swing under a different name).
2. **Clearly qualified valid-daily fallback.** When hourly data for a day is
   entirely unusable (not just partially gapped), fall back to the
   provider's own raw daily max (already what A3/A6 do when hourly is
   *absent* — this would extend the same fallback to the *partially present
   but unusable* case, e.g. A4b's NaN-poisoned day), with the understanding
   that a raw daily max is a *different quantity* from a time-weighted
   value (RC-01's whole point) and can itself increase or decrease a day's
   wind penalty depending on when in the day the peak actually occurred —
   **not an equivalence, a qualified substitution that must be labeled as
   such everywhere it surfaces.**

Valid, fully-present data (A1, A5) and the existing weight/threshold rules
are unchanged in both options unless the owner explicitly decides otherwise.

## B. Weather Finder ranking path (`weatherFinderRanking.js`, unmodified)

All cases below call the REAL `rankCalmest`/`rankWarmest` directly (not a
reimplementation) against hand-built synthetic sites.

| Case | Composite result | Consequence | Evidence |
|---|---|---|---|
| B1 — A `[10,null,10]` vs B `[8,8,8]` | A: avgWind 6.6667, score 4.6667; B: score 5.6 | **A (incomplete) ranks ahead of B (genuinely calmer)** — reproduces #461 weather-finder's own pinned, accepted limitation; display correctly shows A as incomplete, rank is unaffected | synthetic-executed |
| B2 — headline: 100% missing wind (all 3 days `null`) vs a real, mildly-windy complete site | missing-data site scores **0 — the theoretical calmest score possible** | a site with **zero actual wind data for the entire window** ranks ahead of a real site that is genuinely a bit windy; display correctly withholds a number for the missing site, the rank still puts it first | synthetic-executed |
| B3 — complete valid wind, **gust missing** vs an otherwise-identical **genuinely-zero-gust** site | **identical composite score** (3.5) for both | the existing display completeness (`getWindWindowCompleteness`) checks **`windMax` only, never `windGust`** — a site's card can show a fully "complete" wind number while its rank still silently treats a wholly-unknown gust as a true zero, with no visible indication | synthetic-executed (new finding — not previously documented in #461's own weather-finder evidence) |
| B4 — true zero control, all 3 days | score `0` — **identical to B2's 100%-missing result** | rank/score cannot distinguish "genuinely calm" from "completely unknown"; only the separate display check can | synthetic-executed |
| B5 — full valid control | score 5.8, unchanged reference | — | synthetic-executed |
| B6 — a genuinely 2-day-long forecast, Finder asked for a 5-day window | rank silently averages over the 2 real days (`avgWind=5`), **not flagged incomplete by the ranking engine itself** | the separate display completeness check correctly calls this incomplete for the requested 5-day window — a real, demonstrated divergence between what is scored/ranked and what is displayed, exactly the failure mode the approved prompt named explicitly | synthetic-executed |
| B7 — `hasHazard` | repo-wide source search: `weatherFinderRanking.js` reads `day.hasHazard === true`; **no real production row-building code (`useLeaderboardScores.js`'s `computeScoreFromData`) ever sets this field** — only test fixtures do (`App.weatherFinderSelection.test.jsx`, `WeatherFinder.*.test.jsx`, `weatherFinderRanking.test.js`). Confirmed structurally with a fixture that *does* set it: the formula term works (adds `hazardDays*0.1` correctly) when fed the field | **`hazardDays` is a permanently inert term in real production ranking** — not a bug in the formula, but a term that currently never fires outside tests | source-verified (field-wiring) + synthetic-executed (confirms the formula itself works when fed the field) |
| B8 — warmest, missing wind vs complete wind, identical temp | missing-wind site scores **higher** (10.5 vs 9.5) — the 0-coerced `avgWind` reduces `rankWarmest`'s `-avgWind*0.1` penalty term | the same zero-coercion issue reaches warmest (and, by the same formula shape, driest) too, at a smaller weight (0.1 vs calmest's 0.7) — **one example shown, not a parallel fix built for every mode** | synthetic-executed |

**Missing temperature/rain is a separate, unaudited boundary** — `computeMetrics`
coerces non-finite `tmax`/`rain` to 0 the same way it does `windMax`, so a
site missing temperature data would silently look "cold" to `rankWarmest`
and a site missing rain data would silently look "dry" to `rankDriest`. This
audit does not certify overall rank quality — only the wind/gust axis was
traced, per the approved prompt's own scope.

**One recommended SMALL first slice for B** (not implemented): gate Calmest
eligibility on complete, valid wind **AND** gust over the selected window
(reusing `getWindWindowCompleteness`-style validity, extended to also check
`windGust` — B3 shows why gust needs its own check, not just wind's), moving
a currently-ranked-but-incomplete site into an explicit "insufficient data" /
unranked group instead of silently competing on a partially-fabricated score.
**Consequence, not implemented, stated for owner review:** under Free's
existing `weatherFinderResultsCount` limit, demoting incomplete sites out of
the ranked list could shrink the visible Calmest result count (never add new
access, never change raw shared forecast input, never touch Warmest/Driest
unless separately decided) — if too few sites qualify, Free's results could
legitimately show fewer than today, which is a product trade-off the owner
should see before approving, not a side effect to discover afterward.

## C. Owner decision, dependencies, closeout

**A and B are separate decisions**, confirmed independently reachable and
independently scoped:

- **A (normalizer) is the larger, more coordinated change.** It reaches the
  homepage table's class/points display, `calcMetrics`'s decision input, and
  (source-verified only, not executed here — #517's own scope)
  `relocationEngine`'s warnings/`roughWeatherWindow`. A4b demonstrates a real,
  already-reachable score-class flip ("Ok"→"Bad") from a single bad hourly
  sample; actually changing who sees what penalty requires each of those
  consumers to agree on what "unknown" means, which is explicitly **not**
  decided by this audit. **Recommend A only be scoped for implementation
  after #517's own Route Planner impact assessment**, since A touches the
  same normalizer that feeds #517's subject.
- **B (Finder ranking) is smaller and self-contained** — `weatherFinderRanking.js`
  has no other consumer beyond the Finder's own three modes, and the
  recommended slice (gate Calmest eligibility on wind+gust completeness) does
  not require coordinating with any other feature. **Recommend B as the
  first slice to implement, if the owner wants to act on either finding now**
  — smaller surface, one already-drafted acceptance shape (above), and no
  dependency on #517's unfinished work.

**Minimal acceptance checks for a future B implementation** (not built here):
real `rankCalmest` output unchanged for all-complete fixtures; an
incomplete-wind-or-gust site is excluded from the ranked/scored list and
shown in a separate insufficient-data group; Free's existing result-count
limit and raw shared forecast input remain untouched; Warmest/Driest
unaffected unless separately approved.

This audit does not authorize any change to current scores, lists, or
recommendations. Any future implementation of A or B needs its own prompt,
its own review, and explicit owner approval — including for the displayed
(table/Finder) consequence, since both already-committed `#461` display
slices read fields this audit's options could affect.

## Limitations

- No live weather data or probe was used; every case above is a synthetic,
  hand-chosen fixture chosen to exercise a real, reachable code branch —
  **not** a claim about how often real providers actually omit data.
- `relocationEngine`/Route Planner verdict consequences are **source-verified
  only** (traced via #461's own scope-assessment, not re-executed here) —
  marked `unknown` for actual verdict-flip proof; #517 owns that audit.
- `comparisonUtils`'s own exclude-missing-from-mean behavior (distinct from
  Finder's include-as-zero behavior) was read but not re-executed here — it
  was already proven correct in #516's own test suite, cited not repeated.
- #442 (wider comparison/precipitation presentation) and #462 (wording) are
  untouched and out of scope.
- #461 and #516 are closed under their own accepted scope and are **not**
  reopened by this audit.
- #460 is a different, already-closed route-risk unknown-data fix — not
  evidence that either problem here is solved.

## Evidence retained

- `docs/ai/tasks/ticket-518/scratch/case-matrix-script.mjs` — the full
  51-assertion script (retained, not deleted).
- `docs/ai/tasks/ticket-518/scratch/output.txt` — the verbatim exit-0 run
  output.

No full test suite, lint, build, or browser check was run or required for
this read-only assessment, per the approved prompt. No live weather call,
secret/.env read, new dependency, Git/Drive/GitHub write, or
stage/commit/push/deploy/stash/reset/worktree/index mutation occurred.

Next: Jonesy's `result-review.md`, then Ripley's final assessment of this
audit lot only — not whole-ticket completion. No automatic implementation
round follows; A and B each need their own separately approved prompt.
