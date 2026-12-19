# #462 — IS/EN wording map

Docs-only deliverable per `wording-map/approved-prompt-v1.md`. Nothing in `src/`/`api/` is changed by this document. Every row below is **source-verified against the current repository** (commit at CC_IN_PROGRESS time, branch `main`) — not copied from #437's older inventory without recheck. Where current code has moved on since #437 (via #460/#461/#516/#517/#518/#518A), that is called out explicitly as a correction, not silently folded in.

Grades used below: **VERIFIED** = traced the real call chain and/or ran the retained scratch script (`scratch/verification-script.mjs`, `scratch/output.txt`, 12/12 assertions, exit 0). **INFERRED** = read the code but did not execute it. **UNKNOWN** = stated gap, not guessed.

---

## 0. What has already changed since #437's research (read this first)

#437's research (commit `ffb10f3c…`) found that Weather Voice's `windMax` silently switched basis (time-weighted vs. raw daily max) depending on the hour the wind spiked, producing opposite tone for the identical event (F-02). **This is now fixed for Weather Voice specifically**: `useWeatherVoice.js:182` passes `todayRow.windMaxDisplay` — the provider's own raw daily maximum (#461), strictly validated by `useForecast.js`'s `validDailyMax` — into the engine's `windMax` parameter, not the time-weighted scoring value. The same is true for the main homepage forecast table's wind column (`ForecastTable.jsx:554`, now `r.windMaxDisplay`) and its own wind/gust caution computation (`computeWarningsFromRow`, `windMaxDisplay`/`windGustDisplay`). Route Planner's own per-day wind/gust warnings also moved to a raw basis (`windMaxRaw`/`windGustRaw`, #517). **#460 separately fixed** the all-route-points-failed → fabricated `"LOW"` bug (#437 F-04/RC-17) — `routeRisk.js` now returns `"UNKNOWN"` for incomplete coverage, verified directly in current source.

**What is NOT fixed and remains exactly as #437 found it**: `detectHazardWindow`'s duration-gated "storm" family label (F-03) — confirmed byte-identical to the old research by direct re-read of `hazardWindow.js` and by rerunning the case shapes in this ticket's own scratch script. `safety.js`'s "Hvassviðri"/"Mjög hvassviðri" copy and its sub-Beaufort trigger thresholds (F-02's term-tension half) — unchanged. The homepage canonical decision surface's wind-comparison basis (`comparisonUtils.js`'s `calcMetrics`, feeding `icWindDelta`) — unchanged, still the legacy scoring-weighted value, deliberately out of #461/#516/#517/#518A's own scope (CLAUDE.md: "Canonical comparison metrics remain on their existing basis").

This map's actual proposals (section 2) are about the **still-unfixed wording** — the display-basis fixes above are reported as context, not re-proposed.

---

## 1. Small current inventory

| Key / surface | Caller | Current text (EN / IS) | Quantity / unit / period | Trigger / config source | Evidence | Grade |
|---|---|---|---|---|---|---|
| `safety_strong_wind` (cautious) | `src/i18n/weatherVoice/safety.js:20-25` → `weatherVoiceEngine.js:110` → `useWeatherVoice.js:182` → `App.jsx` (homepage only) | EN "Strong winds are forecast. Check conditions carefully before choosing your next destination." / IS "Hvassviðri er í spánni. Skoðaðu aðstæður vel áður en þú ákveður næsta áfangastað." | `windMaxDisplay` — raw provider **daily max** (#461, see §0) | `WIND_STRONG_MS = 10`, strict `windMax > 10`, `weatherVoiceRules.js:24` | VERIFIED (read + `useWeatherVoice.js` comment confirms the #461 basis change) | — |
| `safety_extreme_wind` (serious) | same chain | EN "Very strong winds are forecast. Conditions may be hazardous. Check official weather warnings before setting out." / IS "Mjög hvassviðri er í spánni. Aðstæður geta verið varasamar. Athugaðu opinberar veðurviðvaranir áður en þú leggur af stað." | same, raw daily max | `WIND_EXTREME_MS = 15`, strict `windMax > 15`, no upper bound | VERIFIED | — |
| `safety_heavy_rain` (cautious) | same chain | EN "Heavy rain is forecast…" / IS "Mikil rigning er í spánni…" | normalized daily `rain` (mm) — **unchanged basis**, not a raw field | `RAIN_HEAVY_MM = HAZARDS_V1.rainWarn = 12`, `rain >= 12` AND liquid weather-code family evidence | VERIFIED | keep unchanged (not ambiguous, no scale term) |
| `routeHazardWindowPassingStorm` | `routePlannerNarrative.getHazardWindowNarrative` (`RoutePlannerCard.jsx`) **and** `routePlannerDetailsHelpers.getHazardWindowNarrative` (`RoutePlannerDetailsModal.jsx`) — two separate, live, byte-identical implementations, see §1a | EN "A short passing storm is expected." / IS "Stuttur veðurskafli gæti gengið yfir." | raw **hourly** wind/gust/rain, zero-defaulted missing | `detectHazardWindow`: 1-2 consecutive hazard hours | VERIFIED live, both surfaces | **propose** |
| `routeHazardWindowRoughWeather` | same two callers | EN "Rough weather may persist for several hours." / IS "Slæmt veður gæti staðið yfir í nokkrar klukkustundir." | same | 3-5 consecutive hazard hours | VERIFIED live | keep unchanged |
| `routeHazardWindowStormyPeriod` | same two callers | EN "A longer stormy period is expected in this window." / IS "Lengra stormaskeið er líklegt á þessu tímabili." | same | 6+ consecutive hazard hours | VERIFIED live | **propose** |
| `landingAdvisorMoveExtra` | `src/pages/Landing.jsx:73` (`tr("landingAdvisorMoveExtra")`, rendered as the "Move" demo card's `riskText`), route `/iceland-camping-weather` via `AppRoutes.jsx`'s `LandingRoute` | EN "A longer storm period is likely on Route 1 toward Laugardalur." / IS "Lengra stormaskeið er líklegt á Þjóðvegi 1 til Laugardal." | **static demo copy, not driven by any live threshold** | n/a (hardcoded illustrative example) | VERIFIED live — **correction to the #437-era assumption that this key is orphaned, see §5** | **propose** |
| `routeWindCautionIncomplete`, `routeWindCautionBasisNote`, `routeWindCautionBasisDistinction`, `routeRoughWeatherWindowSingle/Range`, `routeHazardBlockerStay/Consider/Short` | `RoutePlannerCard.jsx`/`RoutePlannerDetailsModal.jsx`, #517-era | Already descriptive ("daily maximum", "time-weighted", no scale term); see §4 for full text | raw daily (`windMaxRaw`/`windGustRaw`) for wind/gust warnings; normalized/scoring value for rain/temp warnings (mixed basis, see §3 basis table) | `HAZARDS_V1` (14/18 wind, 20/24 gust, 12/20 rain) | VERIFIED | keep unchanged (already non-scale, already honest about basis) |
| `routeEscapeStormTitle`/`Body` | `RoutePlannerCard.jsx:912-913`/`RoutePlannerDetailsModal.jsx` | EN "🚐 Escape the storm" / "Better conditions may be available nearby." IS "🚐 Forðastu óveðrið" / "Betri aðstæður gætu verið í nágrenninu." | tied to the relocation/escape decision (base has a warning day, candidate's rank is lower, delta qualifies) — not `detectHazardWindow` at all, see non-blocking note | existing warning-rank/delta logic | VERIFIED | keep unchanged (IS "óveður" already non-scale; EN/IS asymmetry noted, not fixed here, see §4) |
| `routeRiskMedTooltip`, `routeWarningHigh`, `routeWarning` | `RoutePlannerCard.jsx`/`RouteCompareTable.jsx` | EN "Wind may affect driving conditions along the route." / "Challenging weather conditions" / "Weather caution". IS parallel, no scale term | raw daily-max basis (`routeRisk.js`, #460-corrected) | `classifyRouteRisk` MED/HIGH tiers | VERIFIED | keep unchanged |
| `nlHighWindNote` | `AuroraNightOutlook.jsx`/`NorthernLightsCard.jsx` | EN "Windy conditions expected — dress warmly if you go out to look." IS parallel | aurora-viewing-window max of raw hourly wind | `HIGH_WIND_MS_THRESHOLD = 12` (`auroraScoring.js`, module-local, not shared with `HAZARDS_V1`) | VERIFIED | keep unchanged (no scale term, comfort-only) |
| `icWindDelta` / `icReasonCalmer` (homepage canonical decision) | `HomeDecisionCard.jsx`/`InstantComparison.jsx` via `comparisonUtils.js` | `icReasonCalmer` "Calmer"/"Rólegra" (CLAUDE.md-preferred pattern); `icWindDelta` "{pct}% less wind"/"{pct}% minni vindur" | mean of the **legacy, possibly time-weighted** scoring `windMax` over first 3 days — unchanged basis, deliberately out of #516/#517/#518A scope | 1.5 m/s "meaningfully better" threshold, `comparisonUtils.js`, independent of `HAZARDS_V1` | VERIFIED | **out of this ticket's scope** — not a storm/scale-named term, flagged only (see §5 non-blocking note); belongs to #442 |

### 1a. Live/dead helper duplication (B2)

Three identical keys (`routeHazardWindow{PassingStorm,RoughWeather,StormyPeriod}`) are read by **two separate, live implementations**:
- `routePlannerNarrative.getHazardWindowNarrative` (exported, imported by `RoutePlannerCard.jsx:19`).
- `routePlannerDetailsHelpers.getHazardWindowNarrative` (exported, imported by `RoutePlannerDetailsModal.jsx:11`) — this one ALSO carries its own English string-literal fallbacks (`|| "A short passing storm is expected."` etc., `routePlannerDetailsHelpers.js:43-49`) that duplicate the translation copy verbatim.

`routePlannerNarrative.js` additionally **exports** a third function, `buildRouteNarrative` (hardcoded Icelandic strings, e.g. `"Betri aðstæður gætu verið í nágrenninu: {destination}."`), that **nothing imports** — confirmed by a repo-wide grep (`buildRouteNarrative` appears in exactly 3 places: its own export, `RoutePlannerCard.jsx`'s own LOCAL function of the same name at line 924, and the one live call site at line 998, which calls the LOCAL one, not the import). **This export is dead/historical** — excluded from the proposals below. Any later implementation of this map's proposals must update BOTH live callers' translation-key usage AND `routePlannerDetailsHelpers.js`'s own literal fallbacks together, or they will silently diverge.

---

## 2. Exact proposed replacement pairs

One recommended pair per item, IS and EN, with rationale and a before/after example. Message ids/condition keys/type names are unchanged. No numeric trigger changes.

### 2.1 `safety_strong_wind` (cautious)

**Rationale**: EN already avoids a Beaufort-named word ("Strong winds"); IS's "Hvassviðri" is itself Beaufort row 8 (17,2-20,7 m/s per the Veðurstofan source register) while the trigger fires from `windMax > 10` — 7,2-10,7 m/s below that row's own start. Per B5, replace the scale-like noun with descriptive wording, not with a different scale-like noun.

- IS before: `"Hvassviðri er í spánni. Skoðaðu aðstæður vel áður en þú ákveður næsta áfangastað."`
- IS after: `"Mikill vindur er í spánni. Skoðaðu aðstæður vel áður en þú ákveður næsta áfangastað."`
- EN: **keep unchanged** — `"Strong winds are forecast. Check conditions carefully before choosing your next destination."` already uses no Beaufort-named English word.

### 2.2 `safety_extreme_wind` (serious)

**Rationale**: same tension, one tier up; "Mjög hvassviðri" is the app's own intensified variant of the row-8 name, not itself an official 13-row term, but still echoes it. The rest of the sentence (serious tone, "check official warnings") is already correctly hedged and unchanged.

- IS before: `"Mjög hvassviðri er í spánni. Aðstæður geta verið varasamar. Athugaðu opinberar veðurviðvaranir áður en þú leggur af stað."`
- IS after: `"Mjög mikill vindur er í spánni. Aðstæður geta verið varasamar. Athugaðu opinberar veðurviðvaranir áður en þú leggur af stað."`
- EN: **keep unchanged** — `"Very strong winds are forecast…"` already non-Beaufort-named.

### 2.3 `routeHazardWindowPassingStorm`

**Rationale**: EN "storm" implies a wind-magnitude event even though the trigger can be rain-only with zero wind/gust (reproduced live, §3). IS "gæti gengið yfir" ("could pass over") asserts future clearing that the data (a count of flagged hours, not a forecast of what happens next) does not support. Replace both with neutral, non-predictive, non-magnitude-specific wording; keep the "short" framing since duration (not magnitude) is genuinely what this tier measures.

- EN before: `"A short passing storm is expected."`
- EN after: `"A short spell of rough weather is expected."`
- IS before: `"Stuttur veðurskafli gæti gengið yfir."`
- IS after: `"Stuttur veðurskafli er í spánni."` (keeps the existing, already non-Beaufort-named noun "veðurskafli"; drops only the clearing-promise verb phrase, mirrors the roughWeather tier's own "er í spánni"-style phrasing for consistency across tiers)

### 2.4 `routeHazardWindowStormyPeriod`

**Rationale**: the headline finding — "stormy period"/"stormaskeið" both lean directly on "Stormur" (Beaufort row 9, 20,8-24,4 m/s), yet this label can fire from 6+ hours of rain alone at `rainWarn` (12 mm/h), with zero wind or gust, reproduced live in this ticket's own scratch script. Replace with the SAME "rough weather" family as the roughWeather tier, distinguished only by duration ("longer"), which is genuinely what sets this tier apart — never implying a wind magnitude or an official storm classification.

- EN before: `"A longer stormy period is expected in this window."`
- EN after: `"A longer spell of rough weather is expected in this window."`
- IS before: `"Lengra stormaskeið er líklegt á þessu tímabili."`
- IS after: `"Langvinnt slæmt veður er líklegt á þessu tímabili."` (reuses roughWeather's own "slæmt veður" noun phrase; "langvinnt" = long-lasting, a plain adjective, not a scale term)

### 2.5 `landingAdvisorMoveExtra` (marketing, §5)

**Rationale**: identical wording pattern to 2.4, live on the public `/iceland-camping-weather` landing page (§1, §5) — same replacement, adapted to the static route example.

- EN before: `"A longer storm period is likely on Route 1 toward Laugardalur."`
- EN after: `"A longer spell of rough weather is likely on Route 1 toward Laugardalur."`
- IS before: `"Lengra stormaskeið er líklegt á Þjóðvegi 1 til Laugardal."`
- IS after: `"Langvinnt slæmt veður er líklegt á Þjóðvegi 1 til Laugardal."`

### 2.6 `routeHazardWindowRoughWeather` — keep unchanged

Already descriptive ("Rough weather may persist…"/"Slæmt veður gæti staðið yfir…"), no Beaufort-named term in either language, and "may persist" does not promise clearing or deny it — it is the pattern the other two tiers above are being aligned toward, not changed itself.

---

## 3. Duration/causality explanation

`detectHazardWindow`'s `isHazardHour = wind>=14 OR gust>=20 OR rain>=12` (raw hourly, zero-defaulted missing samples, `hazardWindow.js:23-29`) selects its `passingStorm`/`roughWeather`/`stormyPeriod` label **purely from the COUNT of consecutive qualifying hours** (1-2 / 3-5 / 6+), never from which condition fired or by how much. Re-verified in this ticket's own scratch script (`scratch/verification-script.mjs`, 12/12 assertions, exit 0), reusing the real exported function, not a reimplementation:

| Case | Hours | Result | What it demonstrates |
|---|---|---|---|
| Wind-only | 2 | `passingStorm` | mildest tier, wind cause |
| Gust-only | 3 | `roughWeather` | mid tier, gust cause |
| **Rain-only, zero wind/gust** | 6 | `stormyPeriod` | **the severest label, from rain alone** — the exact finding this map's §2.4/2.5 proposals are about |
| Mixed (wind→gust→rain) | 7 | `stormyPeriod` | the label does not care which condition(s) contributed |
| Wind-only | 5 | `roughWeather` | upper edge of the 3-5 tier |
| Wind qualifies on all 5 hours, but one hour's own `time` field is `null` (missing timestamp) | 5 total, 4 counted | `roughWeather` (hours=4) | **newly found, not in #437**: a missing/invalid timestamp is filtered out of the sequence BEFORE run-counting, which can silently STITCH two separate real periods either side of a data gap into one apparently-continuous run — the hour-count is not validated proof of continuous physical coverage, confirming the approved prompt's own caution not to treat it as one |
| All hourly values non-numeric (`null`/`"x"`/`undefined`/`NaN`) | — | `null` (no hazard window) | missing/malformed data is coerced to calm, indistinguishable from two genuinely calm hours (retained #437 finding, unchanged) |
| `evaluateWeatherVoice` with `windMax: null` (otherwise valid "excellent"-shaped input) | — | `{show:false}` | **the opposite missing-data policy** from `detectHazardWindow` above: Weather Voice goes silent rather than fabricating calm; full-valid control case (same input, real `windMax`) confirmed active `"excellent"` in the same run |

**Recommendation**: the proposed wording in §2.3/2.4/2.5 uses generic "rough weather"/"slæmt veður" rather than any cause-specific phrase (no "windy", no "wet", no "stormy"), exactly because the trigger is a combined wind-OR-gust-OR-rain stream and the data contract does not say which condition(s) actually fired for a given window. "Passing"/clearing language is dropped for the same reason: the count measures past-and-current flagged hours, not a forecast of what happens after the window ends. This does not require (and does not add) cause detection, a new duration framework, or any change to `detectHazardWindow`'s own types/thresholds/behavior.

---

## 4. Canonical tone and own-assessment check

- **Serious/cautious distinction** (#432): unaffected by §2's proposals — `safety_strong_wind` stays `voice_level: "cautious"`, `safety_extreme_wind` stays `"serious"`; only the wind-word choice inside each message changes, not which tier a message belongs to, its selection rule, or its priority order in `weatherVoiceEngine.js`.
- **Official-warning link** (#436): `safety_extreme_wind`'s "Check official weather warnings before setting out" and `HazardSourceNote.jsx`'s "Caution indicators are calculated by Eltum Veðrið and are not official weather warnings. Check official warnings at vedur.is." are both already phrased as a request to check an official source, never a claim that one exists or that the app's own number carries official status — **verified current, recommend keep unchanged**, consistent with the approved prompt's "record any already-correct behavior rather than expanding the task to fix it."
- **Safety copy as punchline** (#432): `safety.js` is structurally separate from the joke library (`is.js`/`en.js`) and §2's proposed text stays inside that same file/array — no risk of a cautious/serious message becoming selectable as a sarcastic joke.
- **Escape/candidate wording and tone `consider`/`unavailable`**: `routeEscapeStorm*` only renders when the overall relocation decision is `move`/`consider` AND the candidate's own warning rank is strictly lower than the base's (verified in `RoutePlannerCard.jsx`'s `getEscapeSuggestion`, unchanged by this map) — it never fires for `stay` or the #518A neutral `unavailable` state, so it cannot claim a confirmed better place when the canonical tone does not support one. No wording change proposed for this surface (§1, "keep unchanged"); recorded as already-correct.
- **The #518A unavailable planner state**: retained as a boundary, per the non-blocking note — this map adds no new narrative text for it, and none of §2's proposals touch `routePlannerSummary.js`/`HomeDecisionCard.jsx`'s own neutral-state copy.

---

## 5. Marketing alignment

- `landingAdvisorMoveExtra` (`src/pages/Landing.jsx:73`, route `/iceland-camping-weather`) is **live, not orphaned** — a correction to the #437-era assumption (which only checked `Brochure.jsx`, confirmed itself to have zero `landingAdvisor*` references, and treated the key as having no caller). `Landing.jsx` is a separate, real page, registered in `AppRoutes.jsx` via `LandingRoute`. Exact proposed pair: §2.5 above.
- `comparisonCurrentGust`/`comparisonBetterGust` (hardcoded "20 m/s"/"10 m/s" demo numbers) and the generic awareness copy (`landingStat1Value`, `landingBenefit1Text`) carry no storm/scale-named term — **no change needed**.
- `comparisonLessWind` (landing page, IS-only "Minni vindur") and `icWindDelta` (homepage canonical surface, "{pct}% minni vindur"/"% less wind") are the exact raw-metric pattern CLAUDE.md's "Semantic Weather Labels" section says to avoid (preferring "Rólegra"-style comfort language) — found incidentally while building this map, **out of this ticket's scope** (ambiguous wind NAMES/storm narratives, not general semantic-label wording — that is #442's territory per the approved prompt's own boundary), flagged here only, no replacement proposed.
- Retired share pages (`wind_extreme_01-05`/`wind_strong_01-03`, 32 files under `public/share/tjaldur/v1/`): confirmed in #437 (INV-S01) as retired from active selection but still statically reachable by direct URL. **Not re-verified in this round** (outside this map's required scope — no live app surface reads them) — listed here as excluded/historical per the binding clarification, no regeneration or cleanup proposed.

---

## 6. Approval boundary

**Keys proposed to change** (exact pairs in §2, pending owner acceptance before any implementation prompt):
- `safety_strong_wind`, `safety_extreme_wind` (IS text only; EN unchanged)
- `routeHazardWindowPassingStorm`, `routeHazardWindowStormyPeriod` (both IS and EN)
- `landingAdvisorMoveExtra` (both IS and EN — static marketing copy)

**Keys intentionally left unchanged** (already accurate/non-scale, or governed by a separate ticket):
- `safety_heavy_rain`, `safety_cold_wet` — no scale-term issue.
- `routeHazardWindowRoughWeather` — the pattern the other two tiers are aligned toward.
- `routeWindCautionIncomplete`/`routeWindCautionBasisNote`/`routeWindCautionBasisDistinction`/`routeRoughWeatherWindow*`/`routeHazardBlocker*` — already descriptive and basis-honest (#517-era).
- `routeEscapeStormTitle`/`Body`, `routeRiskMedTooltip`, `routeWarningHigh`/`routeWarning`, `nlHighWindNote` — no scale term; EN/IS "storm" vs "óveður" asymmetry on `routeEscapeStormTitle` noted but not fixed (non-blocking).
- `icWindDelta`/`comparisonLessWind` — out of scope (#442), flagged only.

**Unresolved rows requiring an owner choice before implementation**:
1. **B1 — carrier sentence/attribution** (`RoutePlannerCard.jsx`'s local `buildRouteNarrative`, line 936): composes `` `${shownHazardWindowNarrative} á ${baseSite.name}.` `` — a hardcoded Icelandic "á" inside what can be an English sentence (e.g. rendered result: `"A short passing storm is expected. á Base Camp."`). Constructing the exact string shows this is **one** trailing period (from the template), not two adjacent periods — the more significant issue is the hardcoded Icelandic word inside English text, and that `shownHazardWindowNarrative` can be the CANDIDATE's own hazard window while the site name printed is the BASE's. **Smallest option (recommended)**: drop the site-name clause entirely and append a neutral, language-matched phrase instead — e.g. reuse the existing pattern already used elsewhere in this same file (`" í þessu tímabili"`/`" in this window"`) in place of `" á ${baseSite.name}."`. **Larger option**: a separate prompt that decides which window (base vs. candidate) should be named and composes a grammatically correct sentence either way. Which window is shown is selection logic, explicitly out of this map's scope.
2. **B2 — duplicated live helper + dead export**: no wording choice needed here, but any implementation of §2's proposals must update `routePlannerDetailsHelpers.js`'s own English literal fallbacks (`routePlannerDetailsHelpers.js:43-49`) together with the translation keys, or the modal's fallback path will silently keep the old wording if a key is ever missing. `routePlannerNarrative.js`'s own exported `buildRouteNarrative` is dead (zero importers) — excluded from any implementation.

**Factual limitations**:
- This map proposes no new numeric threshold, no cause-detection algorithm, no duration framework, and no scoring/ranking/recommendation change — §0 and §3 explicitly list what is reused unchanged.
- The retired share pages (F-08/INV-S01) and the keyed-host Open-Meteo question (F-01) are #437-era findings not re-verified in this round; they are not reopened or carried forward as blockers here.
- `comparisonUtils.js`'s canonical-surface wind basis (icWindDelta) remains on its pre-#461 basis by deliberate, documented product decision (CLAUDE.md) — this map does not propose changing that, only records it factually in §1/§5.
- No claim is made that any proposed phrase has been reviewed by a meteorologist or carries institutional/Veðurstofan endorsement; "approved" status for this map is the owner's decision, not asserted by this document.

This is the artifact the owner reviews and accepts (in whole, in part, or with changes) before any separate implementation prompt touches production translation files.
