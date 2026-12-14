# #513 — test-results.md

## Leiðréttingarnóta (umferð 2) — fyrri 16/16 er ÚRELT

**Fyrri niðurstaða í þessu skjali (16/16 PASS) var úrelt og vísandi villandi vegna C1–C3, sannað af Jonesy:**
- Eitt próf ("non-numeric slot excluded, never coerced") PÁSSAÐI af því það fullyrti BEINLÍNIS að spillingin ætti sér stað (`assert additionCorrupted === true`) — nafn prófsins og þýðing þess stangast á. Það próf er **FJARLÆGT** og skipt út fyrir próf sem krefjast RÉTTRAR hegðunar eftir C1-lagfæringu.
- Fullyrðingin "öll tólf skilyrði prompt-listans þakin" var ónákvæm: tilvikið "T nálægt upphafi raðar + stærri gluggi en til er" var ALDREI prófað, og einingamisræmi (ekki það sama og tegundaspilling) var ekki aðgreint.
- Vindbils-prófin studdu óbeint ranga flokkun (hviða notuð í stað meðalvinds).

**Hvað breyttist:** `interpretation-model.mjs` og `interpretation-model.test.mjs` voru bæði lagfærð (C1: `windowSum` notar nú umbeðinn `expectedCount`, ekki `indices.length`; aðeins `Number.isFinite`-gildi teljast; C2: engin vindbilsflokkun lengur á neinu gildi; C3: orðalagsleiðréttingar hafa engin áhrif á keyranlegan kóða). Sjálfstætt staðfest með einangruðu sandkassaafriti af gamla (v1) kóðanum (ekki endurskrifað fram og til baka á working-skrána) að allar fjórar villurnar sem Jonesy sýndi ERU raunverulega til staðar í eldri útgáfunni og ERU horfnar í nýju útgáfunni — sjá "Sjálfstæð fyrir/eftir-sönnun" hér að neðan.

**Ný, raunveruleg keyrsla er skráð hér fyrir neðan — ekki handskrifað "expected" sem "actual".**

## 1. Offline pseudocode tests (native runtime, N2: bare node, never Vitest/Vite) — NÝ KEYRSLA

Exact command run from the repo root:

```
node docs/ai/tasks/ticket-513/research/interpretation-model.test.mjs
```

Exit code: **0**. Result: **22/22 tests passed.**

Full output (unedited, as printed by the script):

```
rule-id | test | status | inputs -> actual
--------------------------------------------
THAW-REFREEZE-PATTERN | 0°C boundary: exactly 0 classifies as freeze, not thaw | PASS
  inputs: {"temps":[1,0,-1]}
  actual: {"ruleId":"THAW-REFREEZE-PATTERN","segments":[{"sign":"thaw","startIndex":0,"endIndex":0,"hours":1},{"sign":"freeze","startIndex":1,"endIndex":2,"hours":2}],"patterns":[{"tag":"HYPOTHESIS_THAW_THEN_FREEZE","thawHours":1,"freezeHours":2,"rainDuringThawMm":null,"rainCoverageStatus":"unknown","meanCloudCoverDuringFreezePct":null,"slfRefreezeContextLabel":"unknown_cloud_cover"}]}
THAW-REFREEZE-PATTERN | warmth alone (no prior freeze) yields zero thaw->freeze patterns | PASS
  inputs: {"temps":[2,3,4]}
  actual: {"ruleId":"THAW-REFREEZE-PATTERN","segments":[{"sign":"thaw","startIndex":0,"endIndex":2,"hours":3}],"patterns":[]}
THAW-REFREEZE-PATTERN | frost only (no prior thaw) yields zero thaw->freeze patterns | PASS
  inputs: {"temps":[-2,-3,-1]}
  actual: {"ruleId":"THAW-REFREEZE-PATTERN","segments":[{"sign":"freeze","startIndex":0,"endIndex":2,"hours":3}],"patterns":[]}
THAW-REFREEZE-PATTERN | warmth->frost WITH rain during thaw: rainDuringThawMm sums only the thaw hours | PASS
  inputs: {"temps":[2,3,-1,-2],"rain":[1,2,0,0]}
  actual: {"ruleId":"THAW-REFREEZE-PATTERN","segments":[{"sign":"thaw","startIndex":0,"endIndex":1,"hours":2},{"sign":"freeze","startIndex":2,"endIndex":3,"hours":2}],"patterns":[{"tag":"HYPOTHESIS_THAW_THEN_FREEZE","thawHours":2,"freezeHours":2,"rainDuringThawMm":3,"rainCoverageStatus":"full","meanCloudCoverDuringFreezePct":80,"slfRefreezeContextLabel":"overcast_context (SLF: refreeze/crust often weak or absent -- NOT confirmed to be nighttime cloud specifically)"}]}
THAW-REFREEZE-PATTERN | warmth->frost WITHOUT rain, clear sky during freeze: SLF clear-sky context label | PASS
  inputs: {"temps":[2,3,-1,-2],"rain":[0,0,0,0]}
  actual: {"ruleId":"THAW-REFREEZE-PATTERN","segments":[{"sign":"thaw","startIndex":0,"endIndex":1,"hours":2},{"sign":"freeze","startIndex":2,"endIndex":3,"hours":2}],"patterns":[{"tag":"HYPOTHESIS_THAW_THEN_FREEZE","thawHours":2,"freezeHours":2,"rainDuringThawMm":0,"rainCoverageStatus":"full","meanCloudCoverDuringFreezePct":10,"slfRefreezeContextLabel":"clear_sky_context (SLF: more likely a strong supporting crust by morning -- NOT confirmed to be nighttime cloud specifically)"}]}
THAW-REFREEZE-PATTERN | mixed cloud cover (50%) during freeze yields mixed_sky_context, not clear/overcast | PASS
  inputs: {"temps":[2,3,-1,-2],"cloud_cover":[50,50,50,50]}
  actual: {"ruleId":"THAW-REFREEZE-PATTERN","segments":[{"sign":"thaw","startIndex":0,"endIndex":1,"hours":2},{"sign":"freeze","startIndex":2,"endIndex":3,"hours":2}],"patterns":[{"tag":"HYPOTHESIS_THAW_THEN_FREEZE","thawHours":2,"freezeHours":2,"rainDuringThawMm":0,"rainCoverageStatus":"full","meanCloudCoverDuringFreezePct":50,"slfRefreezeContextLabel":"mixed_sky_context (SLF context unclear at this cloud level)"}]}
FRESH-SNOW-SUM | fresh snow after a refreeze segment: window sum counts only the snowfall hours | PASS
  inputs: {"temps":[2,-1,-2],"snowfall":[0,0.5,1.5]}
  actual: {"ruleId":"FRESH-SNOW-SUM","windowHours":3,"sumCm":2,"coverage":1,"status":"full"}
LIGHT-CONDITIONS | is_day=0 reports night, never computes a whiteout verdict | PASS
  inputs: {"is_day":0}
  actual: {"ruleId":"LIGHT-CONDITIONS","daylight":"night","skyState":"mixed","cloudCoverPct":50,"cloudCoverLowPct":null,"visibilityMeters":9000,"missingInputsForWhiteoutAssessment":["solar_elevation_angle","terrain_aspect_or_shading","surface_contrast_or_albedo"],"note":"overcast + good visibility does NOT confirm or rule out whiteout/flat light; this function never classifies either"}
LIGHT-CONDITIONS | overcast + good visibility (9000m) never asserts whiteout confirmed or ruled out | PASS
  inputs: {"cloud_cover":95,"visibility":9000}
  actual: {"ruleId":"LIGHT-CONDITIONS","daylight":"day","skyState":"overcast","cloudCoverPct":95,"cloudCoverLowPct":null,"visibilityMeters":9000,"missingInputsForWhiteoutAssessment":["solar_elevation_angle","terrain_aspect_or_shading","surface_contrast_or_albedo"],"note":"overcast + good visibility does NOT confirm or rule out whiteout/flat light; this function never classifies either"}
WIND-TRANSPORT-CONTEXT | high wind gust with zero recent snowfall: recentSnowPresent=false, no band classification applied | PASS
  inputs: {"gust":20,"recentSnow":[0,0,0,0,0,0]}
  actual: {"ruleId":"WIND-TRANSPORT-CONTEXT","windSpeedMs":15,"windGustMs":20,"windResearchBandApplied":"not_applied (temporal mismatch: literature thresholds are for hourly-average wind speed; this app's wind_gusts_10m is a preceding-hour max and wind_speed_10m is instant -- neither matches)","recentSnowfallWindowHours":6,"recentSnowfallSumCm":0,"recentSnowfallStatus":"full","recentSnowPresent":false,"windDirectionAvailable":false,"note":"never an automatic wind-slab/avalanche-hazard verdict; see WIND_RESEARCH_REFERENCE_MS for literature values, never applied here"}
WIND-TRANSPORT-CONTEXT | speed=3m/s, gust=20m/s: no gust-derived band classification (C2 regression) | PASS
  inputs: {"speed":3,"gust":20}
  actual: {"ruleId":"WIND-TRANSPORT-CONTEXT","windSpeedMs":3,"windGustMs":20,"windResearchBandApplied":"not_applied (temporal mismatch: literature thresholds are for hourly-average wind speed; this app's wind_gusts_10m is a preceding-hour max and wind_speed_10m is instant -- neither matches)","recentSnowfallWindowHours":1,"recentSnowfallSumCm":0,"recentSnowfallStatus":"full","recentSnowPresent":false,"windDirectionAvailable":false,"note":"never an automatic wind-slab/avalanche-hazard verdict; see WIND_RESEARCH_REFERENCE_MS for literature values, never applied here"}
WIND-TRANSPORT-CONTEXT | gust=26m/s and gust=27m/s: neither is bucketed into any literature band (C2 regression, exact v1 bug) | PASS
  inputs: {"gusts":[26,27]}
  actual: [{"ruleId":"WIND-TRANSPORT-CONTEXT","windSpeedMs":5,"windGustMs":26,"windResearchBandApplied":"not_applied (temporal mismatch: literature thresholds are for hourly-average wind speed; this app's wind_gusts_10m is a preceding-hour max and wind_speed_10m is instant -- neither matches)","recentSnowfallWindowHours":1,"recentSnowfallSumCm":0,"recentSnowfallStatus":"full","recentSnowPresent":false,"windDirectionAvailable":false,"note":"never an automatic wind-slab/avalanche-hazard verdict; see WIND_RESEARCH_REFERENCE_MS for literature values, never applied here"},{"ruleId":"WIND-TRANSPORT-CONTEXT","windSpeedMs":5,"windGustMs":27,"windResearchBandApplied":"not_applied (temporal mismatch: literature thresholds are for hourly-average wind speed; this app's wind_gusts_10m is a preceding-hour max and wind_speed_10m is instant -- neither matches)","recentSnowfallWindowHours":1,"recentSnowfallSumCm":0,"recentSnowfallStatus":"full","recentSnowPresent":false,"windDirectionAvailable":false,"note":"never an automatic wind-slab/avalanche-hazard verdict; see WIND_RESEARCH_REFERENCE_MS for literature values, never applied here"}]
WIND-DIRECTION-HELPER | circular mean of 359° and 1° normalizes to 0°, not 180° and not 360° | PASS
  inputs: {"degrees":[359,1]}
  actual: {"circularMean":0,"wrongPlainMean":180}
FRESH-SNOW-SUM | a null slot inside a FULLY-AVAILABLE 3h window is excluded from the sum, never treated as 0 (status=partial, coverage=2/3) | PASS
  inputs: {"snowfall":[1,null,2]}
  actual: {"ruleId":"FRESH-SNOW-SUM","windowHours":3,"sumCm":3,"coverage":0.667,"status":"partial"}
FRESH-SNOW-SUM | non-numeric slots (true / string / NaN) are excluded, never coerced -- sum=3, coverage=2/3, partial (C1 fix) | PASS
  inputs: {"variants":[["boolean",[1,true,2]],["string",[1,"2",2]],["NaN",[1,null,2]]]}
  actual: {"boolean":{"ruleId":"FRESH-SNOW-SUM","windowHours":3,"sumCm":3,"coverage":0.667,"status":"partial"},"string":{"ruleId":"FRESH-SNOW-SUM","windowHours":3,"sumCm":3,"coverage":0.667,"status":"partial"},"NaN":{"ruleId":"FRESH-SNOW-SUM","windowHours":3,"sumCm":3,"coverage":0.667,"status":"partial"}}
FRESH-SNOW-SUM | unit-mismatch (e.g. wrong physical unit on an otherwise-numeric value) is NOT_TESTED by this research pseudocode -- documented, not asserted | PASS
  inputs: {"note":"see test-results.md"}
  actual: {"status":"NOT_TESTED","reason":"unit-mismatch validation belongs to production core.js, not this research pseudocode"}
FRESH-SNOW-SUM | window boundary is half-open: (T-window) itself is excluded, T is included | PASS
  inputs: {"tIndex":5,"windowHours":3}
  actual: {"indices":[3,4,5]}
FRESH-SNOW-SUM | C1 regression: tIndex=10, window=96h -> only 11 slots exist -> coverage=11/96, status=partial, NEVER full | PASS
  inputs: {"tIndex":10,"windowHours":96}
  actual: {"ruleId":"FRESH-SNOW-SUM","windowHours":96,"sumCm":1.1,"coverage":0.115,"status":"partial"}
FRESH-SNOW-SUM | a 96h window ending at a future-dated T, with all 96 slots present, is reported full (positive control for the C1 fix) | PASS
  inputs: {"tIndex":100,"windowHours":96,"totalLength":168}
  actual: {"ruleId":"FRESH-SNOW-SUM","windowHours":96,"sumCm":9.6,"coverage":1,"status":"full"}
FRESH-SNOW-SUM | zero present slots in the window reports status=unknown, sumCm=null (not 0) | PASS
  inputs: {"snowfall":[null,null,null]}
  actual: {"ruleId":"FRESH-SNOW-SUM","windowHours":3,"sumCm":null,"coverage":0,"status":"unknown"}
FRESH-SNOW-SUM | no snowfall found within the searched range reports unknown_within_searched_range, never 'never snowed' | PASS
  inputs: {"snowfall":[0,0,0]}
  actual: {"hoursAgo":null,"status":"unknown_within_searched_range"}
WINDOW-SUM-CORE | windowSum uses the explicit expectedCount parameter, not indices.length | PASS
  inputs: {"indicesLength":2,"expectedCount":10}
  actual: {"sumValue":3,"coverage":0.2,"status":"partial","present":2,"expected":10}

22/22 tests passed.
```

(Node version used: v22, same environment as the original run; no TZ dependency in this script since it never parses a date/timestamp.)

## 2. Sjálfstæð fyrir/eftir-sönnun (einangrað sandkassaafrit, ekki working-skráin)

Til að sanna að hverja af fjórum villunum sem Jonesy sýndi sé raunverulega til staðar í gömlu (v1) útfærslunni og horfin í nýju, var ein `.mjs`-afrit af v1-kóðanum (fyrir þessa lagfæringu) vistað í einangraðri sandkassamöppu (ekki í `research/`, ekki hluti af neinni samþykktri afurð) og keyrt gegn stuttu sjálfstæðu athugunarskripti — ekki endurskrifað fram og til baka á working-skrána, í samræmi við promptsins eigin fyrirmæli. Niðurstaða:

```
--- C1a: tIndex=10, window=96h (v1 bug: reports 'full' instead of 'partial') ---
{"ruleId":"FRESH-SNOW-SUM","windowHours":96,"sumCm":1.1,"coverage":1,"status":"full"}
CONFIRMS v1 BUG (wrongly 'full')

--- C1b: [1,true,2] over 3h (v1 bug: true coerced to 1, sum=4 'full') ---
{"ruleId":"FRESH-SNOW-SUM","windowHours":3,"sumCm":4,"coverage":1,"status":"full"}
CONFIRMS v1 BUG (true coerced, sum=4)

--- C2: gust=26/27 m/s (v1 bug: bucketed as 'optimal_drifting_10_25ms') ---
gust=26: research_band_optimal_drifting_10_25ms
CONFIRMS v1 BUG (wrongly in 10-25 band)
gust=27: research_band_optimal_drifting_10_25ms
CONFIRMS v1 BUG (wrongly in 10-25 band)

--- N1: circularMean(359,1) (v1: returns bare 360, not normalized to 0) ---
circularMean: 360
CONFIRMS v1 (un-normalized 360)
```

Sandkassamappan og afritið voru fjarlægð strax eftir þessa sönnun — ekkert af þeim er hluti af neinni afhendingu.

## 3. Scenario coverage against the approved prompt's minimum list (section 4 of v1) — uppfært

| Required scenario | Covered by |
|---|---|
| 0°C boundary | "0°C boundary: exactly 0 classifies as freeze, not thaw" |
| Warmth without confirmed snow cover | "warmth alone (no prior freeze) yields zero thaw->freeze patterns" |
| Frost without prior warmth | "frost only (no prior thaw) yields zero thaw->freeze patterns" |
| Warmth→frost with/without rain | the two 4a/4b tests, plus a new 4c for mixed cloud (N3) |
| Fresh snow after refreeze | "fresh snow after a refreeze segment" |
| Darkness | "is_day=0 reports night" |
| Overcast + good visibility | "overcast + good visibility (9000m)" |
| Wind without fresh snow | "high wind gust with zero recent snowfall" |
| 359°/1° (direction, if used) | the circular-mean test (helper documented/tested, not wired into production rules) |
| Null/missing slot | the 10a test |
| Unit mismatch | **explicitly NOT_TESTED** by this research script (new 10c marker test) — type corruption (10b) is a DIFFERENT concern than a wrong physical unit on an otherwise-valid number; production's own `validateHourlySeries` (api/_lib/fjallabakResearch/core.js) already handles real unit-mismatch masking before any research code would see it |
| Window boundary | "window boundary is half-open" AND the new C1 regression (tIndex near the start of the array with a larger-than-available window) |
| Future T with mixed forecast/history | "a 96h window ending at a future-dated T... is reported full" (now explicitly the POSITIVE control, paired with the C1 regression's negative control) |

Corrected from the superseded claim: this is now an honest, itemized match against each required scenario, with unit-mismatch explicitly marked NOT_TESTED rather than implied-covered.

## 4. Data-availability table — documentation vs. real-tested-in-prior-ticket vs. newly-tested vs. unknown

| Field | In current app (11-var contract) | Documented by Open-Meteo | Real-tested in a prior ticket | Newly tested in #513 | Status |
|---|---|---|---|---|---|
| temperature_2m | Yes | Yes (instant, °C) | Yes (#484 customer FB-07 200, #512 production) | pseudocode only | documented + real-tested |
| cloud_cover | Yes | Yes (instant, %) | Yes (#484/#512) | pseudocode only | documented + real-tested |
| cloud_cover_low | Yes | Yes (instant, %) | Yes (#484/#512) | pseudocode only | documented + real-tested |
| visibility | Yes | Yes (instant, m) | Yes (#484/#512) | pseudocode only | documented + real-tested |
| snowfall | Yes | Yes (preceding-hour sum, cm) | Yes (#484/#512) | pseudocode, multiple tests | documented + real-tested + newly-pseudocode-tested |
| snow_depth | Yes | Yes (instant, m) | Yes (#484/#512) | not used in any #513 rule | documented + real-tested, unused here |
| rain | Yes | Yes (preceding-hour sum, mm) | Yes (#484/#512) | pseudocode, 2 tests | documented + real-tested + newly-pseudocode-tested |
| precipitation | Yes | Yes (preceding-hour sum, mm) | Yes (#484/#512) | not used | documented + real-tested, unused here |
| wind_speed_10m | Yes | Yes (**instant** -- NOT a confirmed hourly average, C2) | Yes (#484/#512) | pseudocode, descriptive only (no band classification, C2) | documented + real-tested + newly-pseudocode-tested |
| wind_gusts_10m | Yes | Yes (**preceding-hour max** -- NOT a confirmed hourly average, C2) | Yes (#484/#512) | pseudocode, descriptive only (no band classification, C2) | documented + real-tested + newly-pseudocode-tested |
| is_day | Yes | Yes (instant, 0/1) | Yes (#484/#512) | pseudocode, 2 tests | documented + real-tested + newly-pseudocode-tested |
| wind_direction_10m | **No** | Yes (instant, °) | No | helper function tested (circular mean), not wired to a rule | documented only, not requested by app |
| direct_radiation | **No** | Yes (preceding-hour mean, W/m²) | No | not used | documented only, unknown real behavior |
| diffuse_radiation | **No** | Yes (preceding-hour mean, W/m²) | No | not used | documented only, unknown real behavior |
| sunshine_duration | **No** | **Name present in hourly "Additional Variables" list; hourly definition/unit/temporal-meaning NOT confirmed by the table read (C3 correction)** | No | not used | **UNCONFIRMED hourly semantics/real availability**, not "unavailable" |
| terrain aspect/shading | N/A — not a weather variable | No | No | No | **not a provider field, structurally unavailable from this data source at any tier** |

## 5. Historical case testing — NOT_DONE (honest limitation, not a false PASS)

Unchanged from the first version of this file (C1–C3 did not touch this section). Per the approved prompt's own allowance ("Vantar varðveitta spá fyrir ferð/óháða færisathugun → skrá að forecast-accuracy-backtest sé óframkvæmdur"), this is recorded as **NOT_DONE**, not as a blocker for sections 1–4, and not as a false BLOCKED/PASS.

Checked directly (not from memory): `docs/ai/tasks/ticket-484/customer-grid-check/customer-probe-output.json` and `customer-diagnostic-output.json` both explicitly set `"raw_retained": false`. Only a SHA256 hash and sanitized coverage counts (168/168 valid, 0 null, per-variable unit-correctness booleans) were ever kept from the one successful customer call (FB-07, HTTP 200) — **not a single real temperature/snowfall/wind value survives anywhere in this repo**.

Conclusion: **0 of the allowed ≤2 historical cases could be run.**

## 6. Live weather calls

**0.** No key presence check, no `.env*` read, no production/customer/public API call was made in this round (P1(b)). Recorded as `live: NOT_RUN — outside v1 authority`, never BLOCKED-for-missing-key and never PASS.
