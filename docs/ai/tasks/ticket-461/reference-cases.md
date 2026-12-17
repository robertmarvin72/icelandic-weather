# #461 — Offline synthetic reference cases

All inputs are synthetic/hand-chosen fixtures, not live provider data. Executed with real, unmodified repo modules (`forecastNormalize.js`, `scoring.js`, `config/hazards.js`, `weatherVoiceEngine.js`, `comparisonUtils.js` — all pure, no React/JSX/fetch/hook) via a Node ESM resolve-hook shim (reusing #444's `extensionless-loader.mjs` pattern verbatim). No browser/provider/network/`.env` access. Script: `scratch/reference-cases-script.mjs`; full run output retained verbatim in `scratch/reference-cases-output.txt`.

Run command:
```
node --import ./docs/ai/tasks/ticket-461/scratch/extensionless-loader.mjs ./docs/ai/tasks/ticket-461/scratch/reference-cases-script.mjs
```

## RC-01 — isolated 18 m/s event, 03:00 vs 12:00 (the issue's own worked example)

Other hours calm, sub-severe gust (10 m/s, so the `rawWind>=22 OR rawGust>=28` severity floor never engages). Provider's own raw daily maximum is fixed at 18 m/s either way (a daily max doesn't change with which hour it occurred).

| Time | weighted `windMax` (current scoring input, unchanged) | raw daily max (proposed display) | `windPenaltyPoints(weighted)` | `windPenaltyPoints(raw)` |
|---|---|---|---|---|
| 03:00 | **8.1** | 18 | 1 | 10 |
| 12:00 | **18** | 18 | 10 | 10 |

Matches the issue's own hand expectation exactly (8.1 vs 18). The scoring *input* changes by more than 2x between the two times for an identical physical event; the raw display value the issue wants would not. This is the headline case the whole ticket is about — confirmed live in code, not just asserted.

## RC-02 — severe night example (Jonesy's accepted review clarification)

25 m/s raw wind at 03:00, 27 m/s raw gust (explicitly < 28, so gust alone cannot trigger the severity floor — wind alone does, since 25 ≥ 22).

- Weighted (current scoring input): `windMax=21.25`, `windGust=22.95` (`25×0.85` / `27×0.85`, floor engaged by wind).
- `HAZARDS_V1` wind check: **high** both on weighted (21.25 ≥ 18) and on raw (25 ≥ 18) — no divergence on wind.
- `HAZARDS_V1` gust check: raw 27 ≥ `gustHigh` (24) → **high**; weighted 22.95 < 24 → only **warn**. **This is a real tier divergence purely from time-of-day weighting**, on the gust axis, for a severe night event.
- Weather Voice (`evaluateWeatherVoice`): `extreme_wind / wrecked / severity 3` on both weighted and raw windMax (both exceed `WIND_EXTREME_MS=15`) — unlike #437's milder 18 m/s case, this severe case does **not** flip the voice tone.

Per the accepted-review instruction not to assume no warning fires: the wind warning does fire correctly either way here; the gust warning is the one that silently downgrades from "high" to "warn" on this exact synthetic input.

## RC-03 — daily-only fallback (no hourly data at all)

`normalizeDailyToScoreInput(daily, null)` → `windMax`/`windGust` equal the raw `windspeed_10m_max`/`windgusts_10m_max` fields directly (22/30 in the fixture) — confirmed `windMax === dailyMax` and `windGust === dailyGust`. When hourly is entirely absent, the current scoring input and the proposed raw-display value are **already identical** — the ambiguity only exists when hourly data is present (even partially).

## RC-04 — partial-day gaps: null vs NaN vs all-missing

Fixture: 10 m/s at every hour except hour 5, with hourly.time present (so this is the hourly-present branch, not RC-03's fallback).

- **Case A (one `null` hour)**: coerced to 0 for that hour only; the day's `windMax` stays 10 (driven by the other hours) — the gap is invisible in the result.
- **Case B (one `NaN` hour)** — new finding, not previously documented in #437: `windMax` becomes `NaN` for the **entire day**. `?? 0` only replaces `null`/`undefined`; `NaN` passes through, and `Math.max(previousMax, NaN)` is always `NaN` once it appears, permanently contaminating that day's maximum from that one hour onward. Recorded only, per the approved prompt — no fix proposed.
- **Case C (every hour `null`)**: every hour coerces to 0 → `windMax=0`, indistinguishable from a genuinely calm day (same zero-default class as #437 F-05, confirmed live here for the hourly-present path specifically).

## RC-05 — true zero (genuinely calm day)

All-zero hourly and daily wind/gust → `windMax=0`, `windGust=0`. Confirmed a real zero is returned as `0`, not conflated with missing.

## RC-06 — absent daily field, no hourly fallback

`windspeed_10m_max`/`windgusts_10m_max` keys entirely absent from `daily`, and no hourly data → `row.windMax === null`, `row.windGust === null`. Confirmed missing stays `null`, never silently becomes `0`.

## RC-07 — metric/imperial display formatting (existing, unchanged)

`convertWind(18, "imperial")` → `34.98912`, label `"kn"` (**knots**, not mph) — `WIND_UNIT_LABEL.imperial = "kn"`. `null` stays `null` through conversion. This existing pair is what the proposed raw-daily-max display field would reuse verbatim; no new unit or conversion is introduced by this proposal.

## RC-08 — homepage canonical decision surface is unaffected

`comparisonUtils.calcMetrics`/`classifyMetrics` on a synthetic 3-day window (current `windMax` 10 vs nearby 8.5, diff exactly at the 1.5 m/s "meaningfully better" threshold) → `strength: "decent", primaryKey: "wind"`. Confirms this surface's input stays today's weighted `windMax` — the proposed slice (ForecastTable numeric display only) does not reach this function at all.

## Hand-expectation vs code — summary

Every hand-calculated expectation in this document and in the approved prompt matched the real code's output exactly on the first run; no script bug was found or needed correcting.
