# #461 — Weather Finder wind display (Rólegast / Calmest) — CC report

Executed `weather-finder/approved-prompt-v1.md`. Presentation-only slice on top of
the already-committed table (#461 Option B) and Tjaldur (raw-wind voice) slices —
neither of those files were touched this round (confirmed in the scope section
below).

## What changed

Weather Finder's "Calmest" tab no longer shows the engine's `metrics.avgWind`
unconditionally next to a misleading "avg wind" label. It now:

- shows the **same unchanged ranking metric** (`weatherFinderRanking.js`'s
  `computeMetrics`/`rankCalmest` are byte-for-byte untouched) with an honest
  label — EN "Average daily max wind", IS "Meðaltal daglegra vindhámarka" —
  **only** when the site's windMax coverage for the actual effective window is
  verified complete and finite/non-negative;
- states the real forecast-day period actually used (reusing the existing
  `weatherFinderPeriodLine`/warmest pattern, e.g. "First 3 forecast days,
  including today");
- falls back to the existing `weatherFinderInsufficientData` ("Insufficient
  data" / "Ófullnægjandi gögn") — never a 0-coerced, NaN, or partial-average
  number — when windMax coverage or the final value itself is invalid.

Ranking, scoring, candidate selection, result order, Free/Pro result limits,
radius/day controls, and the Driest/Warmest tabs are all unchanged.

## Files changed

- `src/lib/weatherFinderDisplay.js` — added `getWindWindowCompleteness(forecastRows, days)`,
  mirroring the existing `getTmaxWindowCompleteness` contract exactly (same
  `{complete, windowLength}` shape, same day-count/window rules), checked
  against each row's `windMax` instead of `tmax`. One deliberate difference: a
  **negative** `windMax` is never valid (unlike temperature) — rejected the
  same as `NaN`/`Infinity`/string/boolean/`null`/`undefined`; a genuine `0`
  remains valid. The existing `getTmaxWindowCompleteness`/`isValidTmax` are
  untouched.
- `src/components/WeatherFinder.jsx` — added `calmestCompletenessById`, built
  from the exact same `sites`/`options.days` used for ranking and keyed by
  stable site id (mirrors the existing `warmestCompletenessById` memo
  precisely). Passed to the calmest branch of `WeatherFinderCard` the same way
  warmest's metadata already was.
- `src/components/WeatherFinderCard.jsx` — added `getCalmestDisplay`
  (completeness-gated, mirrors `getWarmestDisplay`'s pattern: requires
  `complete === true` AND a valid positive-integer `windowLength` AND a
  finite/non-negative `metrics.avgWind` — this last check is a card-boundary
  guard in addition to the completeness helper, per the approved prompt).
  Restructured the mode dispatch: **driest** keeps its exact pre-existing,
  byte-for-byte markup/classes; **calmest** now reuses warmest's existing
  responsive name/metric/period layout (explicitly authorized by the approved
  prompt — the prior #444 comment freezing calmest's markup described that
  earlier task, not a ban on this one). Each mode's metric block has its own
  `data-testid` (`weather-finder-calmest-metric` / the existing
  `weather-finder-warmest-metric`) — no mode shares the other's test id.
- `src/i18n/translations.common.js` — `weatherFinderAvgWind` is the sole
  consumer (confirmed via `rg`), so its text was updated in place rather than
  adding a parallel key: EN "avg wind" → "Average daily max wind", IS
  "meðalvindur" → "Meðaltal daglegra vindhámarka" (both exactly as proposed in
  the approved prompt). `weatherFinderPeriodLine`/`weatherFinderInsufficientData`
  are reused unchanged (no new keys, no change to their existing warmest
  semantics).

## Before / after (hand-verified against the real unchanged ranking engine)

| Fixture | Old display | New display |
|---|---|---|
| Daily windMax `[6, 12, 9]`, days=3 | "9.0 m/s avg wind" (always shown) | "9.0 m/s — Average daily max wind" / "First 3 forecast days, including today" (same 9.0, same rank/score — engine untouched) |
| True `[0, 0, 0]` | "0.0 m/s avg wind" (indistinguishable from missing) | "0.0 m/s — Average daily max wind" + period (explicitly proven valid, not missing) |
| `[10, null, 10]`, days=3 | "6.7 m/s avg wind" (fabricated — `null` silently coerced to 0 by the engine's own `toNum`) | "Insufficient data" + period (same site, same rank — only the number is withheld) |

## Retained limitation (explicitly accepted, not fixed this round)

`weatherFinderRanking.js`'s `computeMetrics`/`rankCalmest` are unchanged and
still coerce a missing `windMax` to `0` via `toNum`. A new integration test
(`WeatherFinder.calmestWindCompleteness.test.jsx`, "retained ranking
limitation" describe block) pins this end-to-end through the real
`rankCalmest`: site A `[10, null, 10]` (real avgWind 6.67, from the 0-coerced
hole) ranks **ahead** of site B `[8, 8, 8]` (real avgWind 8.0) even though A's
true data is incomplete, not genuinely calmer. This ticket does not change
that order — it only stops A's card from showing the fabricated "6.7 m/s" and
shows "Insufficient data" instead, while A still occupies the better rank
position. This is the owner-approved scope (ranking/scoring untouched); not a
new bug, not silently fixed, not hidden.

## Test results

Focused bundle (9 files, 164 tests, all passing):
- `src/lib/weatherFinderDisplay.test.js` — existing 12 `getTmaxWindowCompleteness`
  tests unchanged + 15 new `getWindWindowCompleteness` tests (hand example,
  true-zero, missing/null/NaN/Infinity/string/boolean, negative-always-invalid,
  sparse/hole arrays, invalid-days table, non-array input, first-N/N+1
  boundary, no-mutation, independence from windGust/tmax on the same rows).
- `src/lib/weatherFinderRanking.test.js` — existing, unchanged, rerun as a
  regression check (ranking itself untouched).
- `src/components/WeatherFinderCard.test.jsx` — the old "calmest: exact
  pre-existing rendered text, no period line, regardless of a completeness
  prop" test (which deliberately pinned the old always-on, misleading
  behavior as required) is **replaced** with new calmest describe blocks
  mirroring the existing warmest coverage: complete/imperial/true-zero/gust-
  independence (EN), incomplete/absent-metadata/malformed-windowLength/
  invalid-final-avgWind-NaN/incomplete-with-valid-period (EN), complete/
  incomplete (IS). Driest's own test is retained, renamed to its own
  describe block, unchanged assertions.
- `src/components/WeatherFinderCard.select.test.jsx` — one pre-existing test
  ("the metric text still renders correctly alongside the interactive name")
  now passes explicit `completeness={{complete:true, windowLength:3}}` (per
  the approved prompt's own clarification: selection-only tests may keep
  missing metadata and show insufficient-data text; explicit metadata is only
  needed where the test is specifically about the numeric display). All other
  selection tests in this file are unchanged — they don't assert calmest's
  metric text.
- `src/components/WeatherFinder.completeness.test.jsx` — existing warmest
  integration coverage, unchanged, rerun as a regression check.
- `src/components/WeatherFinder.calmestWindCompleteness.test.jsx` — **new**
  file (the "specifically named wind test file" the approved prompt allows):
  Pro 3→5→7 window switch (complete throughout) + Free forced-to-3 regardless
  of days state; completeness keyed by stable site id, not rank position
  (re-verified after a day-window switch); the retained ranking-limitation pin
  described above (direct `rankCalmest` sanity check + real rendered UI order
  + each card's own text); complete windMax with missing/invalid windGust on
  every row still displays (wind coverage depends on windMax only); imperial
  units through the real parent (complete converts via the existing ×2.237
  formula, incomplete never shows a fallback "0 mph").
- `src/components/WeatherFinder.selection.test.jsx`,
  `src/components/WeatherFinder.analytics.test.jsx`,
  `src/App.weatherFinderSelection.test.jsx` — existing, unchanged, rerun as
  regression checks (selection/analytics/map-anchor wiring all reuse complete
  3-day fixtures already, so none needed a completeness prop added).

Extended regression run (comparisonUtils, scoring, weatherVoiceEngine,
HomeDecisionCard, `useLeaderboardScores.windRainIndependence`): all unchanged,
all passing.

Full repository suite (`vitest run`, no filter): **8910/8915 passing, 0
regressions from this change.** The 5 failures are pre-existing, unrelated to
this ticket — `api/_lib/winterRoute/{husavik,raufarhofn,thorshofn}NetworkRoute.test.js`,
three tests that make real live geometry-API network calls and timed out at
30s in this sandboxed environment; none of those files or their consumers
were touched by this round.

Lint: clean (`npm run lint`). Build: succeeds (`npm run build`), no new
chunk/warning beyond the pre-existing >500kB main-chunk notice.

## Browser check

New `playwright.ticket461finder.config.js` (port 4465, own file, doesn't touch
the table/voice slices' own configs/specs) + new
`tests/e2e/weather-finder-ticket-461.spec.js` — same production-build +
fully-mocked-`/api/*` pattern as the table/voice slices, 0 live calls, OSM
tiles aborted. 2/2 scenarios passed on the first run:

- **EN desktop** — two synthetic campsites ("Calm Camp": windMax complete
  `[6,6,6,...]`; "Hole Camp": windMax `[10,null,10,...]`, hole inside the
  Free-forced 3-day window). Calm Camp's row shows "6.0 m/s — Average daily
  max wind" + "First 3 forecast days, including today"; Hole Camp's row shows
  "Insufficient data" and contains no "m/s" text at all. Hole Camp's name is
  still a real, working selection control — clicking it updates
  `localStorage.lastSite` to `"hole-camp"`.
- **IS phone 375** — same two fixtures, Icelandic copy ("6.0 m/s — Meðaltal
  daglegra vindhámarka" / "Fyrstu 3 spádagar, dagurinn í dag meðtalinn" /
  "Ófullnægjandi gögn"). The Weather Finder panel's own container
  (`#weather-finder-panel`) was checked directly for its own `scrollWidth` at
  the 375px viewport (≤377px) — this is a direct, non-stash measurement of
  this component alone, not a before/after diff (git stash/reset/worktree/
  index mutation was explicitly forbidden this round and none was used,
  honoring the prior round's correction). The homepage's pre-existing,
  out-of-scope full-page overflow (Leaflet map, documented in the table
  slice's own evidence) is unrelated and not re-measured here.

Screenshots retained at
`outputs/ticket-461-finder-browser-evidence/calmest-complete-incomplete-{en-desktop,is-phone375}.png`,
visually inspected and confirmed correct (honest label/period on the complete
card, "Insufficient data" on the incomplete card, readable name/metric on both
desktop and 375px phone, desktop metric block right-aligned).

Preview server (port 4465, confirmed only in `TIME_WAIT` after the run via
`netstat`, no active listener) was fully stopped by Playwright's own
`webServer` teardown; the owner's own dev server on port 5173 (PID 55332)
was confirmed untouched throughout.

## Scope confirmation

`git status --porcelain` after this round:

```
 M docs/ai/CURRENT.md
 M src/components/WeatherFinder.jsx
 M src/components/WeatherFinderCard.jsx
 M src/components/WeatherFinderCard.select.test.jsx
 M src/components/WeatherFinderCard.test.jsx
 M src/i18n/translations.common.js
 M src/lib/weatherFinderDisplay.js
 M src/lib/weatherFinderDisplay.test.js
?? docs/ai/tasks/ticket-461/weather-finder/
?? outputs/ticket-461-finder-browser-evidence/
?? playwright.ticket461finder.config.js
?? src/components/WeatherFinder.calmestWindCompleteness.test.jsx
?? tests/e2e/weather-finder-ticket-461.spec.js
```

The prior committed table slice's own files (`useForecast.js`,
`ForecastTable.jsx`, its own test files, `playwright.ticket461.config.js`,
`wind-display-ticket-461.spec.js`) and the prior committed voice slice's own
files (`useWeatherVoice.js`, `weatherVoiceTypes.js`, its own test files,
`playwright.ticket461voice.config.js`, `weather-voice-ticket-461.spec.js`) are
**untouched** by this round. No server/api/cache/provider/package/vite-config
file touched, no new dependency, no key/.env read, no Git/Drive/GitHub write,
no deployment, no `git stash`/`reset`/`worktree`/index mutation (only ordinary
file edits and read-only source/Git inspection, honoring the explicit
instruction not to repeat the table slice's prior process deviation).

## Limitations / deferred (explicitly out of scope, per the approved prompt)

- The retained zero-coercion ranking limitation above is accepted, not fixed.
- Weather Finder's existing m/s↔mph (×2.237) unit convention is preserved
  unchanged — not unified with the homepage table's kn convention.
- Driest and Warmest tabs, scoring, recommendations, canonical decision,
  ForecastTable, Weather Voice, entitlements/payments, and all other #461
  consumers outside this slice are unchanged and were not re-audited this
  round (confirmed only via the unchanged-engine regression tests above).
- #461 as a whole remains open; this is one bounded presentation slice.

Next: Jonesy's `weather-finder/result-review.md`, then Ripley. No automatic
next round.
