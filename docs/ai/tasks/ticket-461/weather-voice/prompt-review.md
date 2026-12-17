# #461 — Tjaldur: raw daily wind for weather voice

## Ripley initial prompt v1 — 2026-12-17

For Jonesy prompt review only, not execution authorization. Owner explicitly approved preparing this bounded implementation: Tjaldur wind interpretation uses raw daily maximum, while scoring, ranking and recommendations remain unchanged. This is a new deliverable after the committed homepage-table slice, not a correction round for that slice.

## Outcome and existing entrypoint

On the existing homepage WeatherVoiceCard, Tjaldur selects its wind condition from the same valid provider daily maximum already supplied as `todayRow.windMaxDisplay`. It must not interpret a missing raw value as calm or fall back to weighted `todayRow.windMax`. No new UI surface, API call, dependency, threshold, mean-wind calculation or scoring change.

Read AGENTS.md, relevant CLAUDE.md weather-voice/own-assessment/canonical-tone/forecast-gating rules, docs/ai/README.md/CURRENT.md, parent #461 audit final assessment and implementation/result-review.md. Inspect actual current hook/engine and its tests before editing; do not repeat the audit.

## Verified starting point

- `useForecast.js` already adds strictly validated `windMaxDisplay`/`windGustDisplay` AFTER scoreSiteDay; daily values align1:1 with provider daily.time. Main table raw-max cautions are already implemented and committed. Leave them alone.
- `useWeatherVoice.js` finds today's row only after enabled/site/provenance/loading/error gates. It currently calls `evaluateWeatherVoice({tmax:todayRow.tmax, windMax:todayRow.windMax, rain:todayRow.rain, code:todayRow.code})`.
- `weatherVoiceEngine.js` is a pure four-field engine; invalid/incomplete inputs return exactly `{show:false}`. Wind limits are >5, >10, >15 m/s, fixed priority/voiceLevel policy. Engine uses unrounded base m/s. These limits differ intentionally from table caution limits14/18/20/24; do not unify them.
- Engine result drives episode identity, selected text/mood/safety tier and supplementary presentation. Share eligibility and voice-specific CTA are downstream of that same presentation. Canonical HomeDecisionCard stay/move/consider and scoring have independent data paths.

## Smallest implementation

1. Change the homepage voice adapter to pass valid `todayRow.windMaxDisplay` as the engine's `windMax` argument. Retain the engine's existing parameter name to avoid blind global renaming. Strict number/finite/>=0 validation is already in useForecast and engine; if hook-local validation is necessary, keep it minimal. No Number(x) coercion, no weighted fallback, no deriving raw max from hourly series. Real0 remains valid. Invalid/missing raw value causes silence via the existing engine contract, including when old weighted wind is valid.
2. Preserve tmax, rain and code input values and their current semantics. In particular rain remains the existing normalized input; this lot is not a rain interpretation correction. Keep all engine predicates/thresholds/order and voiceLevel/safety-library policy unchanged. Changes in which wind condition wins over rain/cold are an intended consequence of the newly approved wind input, not permission to change precedence.
3. Update current engine/type/hook documentation where it incorrectly says homepage voice wind is time-weighted. Explain raw provider daily max at the adapter boundary, per provider calendar day, not current wind/mean wind. No new public explanatory panel is required. No `.ts`/`.tsx` or TypeScript types; existing JSDoc only.
4. Preserve provenance, today selection/UTC rollover, stale-episode invalidation, exposure/history/analytics and selection caching. A raw wind change across a voice-condition boundary must replace or clear the displayed episode without stale joke/supplement/share remnants. Existing deterministic safety text must still replace jokes for cautious/serious results. Do not edit message libraries, official-warning links or invent a new official warning classification. This lot changes existing condition selection only.
5. Natural downstream effects of a changed voice result (mood/text, voiceLevel, existing supplement/share eligibility, voice CTA appearing/disappearing per existing policy) are expected. Do not freeze an old shareable episode or old voice action merely to preserve previous presentation. Do NOT change the CTA resolver, navigation target, recommendation verdict/criteria or canonical recommendation CTA. Document these distinctions in the report.

## Unchanged scope

No scoring/normalization/weights, site ordering, ranking, comparisonUtils, HomeDecisionCard/hasRoughWeather or stay/move/consider, Weather Finder, leaderboard, Route Planner/relocation/risk, table cautions/fields, gust-based voice rule, thresholds, unit conversion, provider/cache/auth/gating/payment, message rewrite or new data. Wind is wind, not gust: a high windGustDisplay must not drive voice wind conditions. #462 wording/meteorological naming and unresolved consumers remain deferred.

## Focused verification

Located existing tests: `src/hooks/useWeatherVoice.test.js`, `.voiceLevel.test.jsx`, `.exposureLifecycle.test.jsx`, `.analytics.test.jsx`, `.shareSnapshot.test.js`, `.supplement.test.jsx`; `src/App.weatherVoiceIntegration.test.jsx`; `src/lib/weatherVoiceEngine.test.js`, `weatherVoiceVoiceLevel.test.js`; `src/hooks/useForecast.windDisplay.test.js`, `.scoringInvariance.test.js`; `src/lib/comparisonUtils.test.js`; `src/components/HomeDecisionCard.test.jsx`. Inspect them and use the minimum relevant bundle; no exhaustive suite required. Add a focused new hook test file if that keeps fixtures clear.

- Real hook/integration test: same raw18 event at03:00/12:00 selects the same extreme_wind/serious result despite legacy8.1/18 difference; engine must receive18. With all other fields valid, raw16 and legacy7.2 must select extreme_wind. Converse: raw4 with legacy18 must follow the existing nonwind rules, not extreme_wind. Use a warm clear dry fixture to make expected nonwind condition explicit.
- Boundary cases show raw5/just above5,10/just above10,15/just above15 retain existing strict comparators; unit settings do not convert voice input away from base m/s. Keep gust independent.
- Parametrize raw absent/null/undefined/string/boolean/NaN/Infinity/negative against valid weighted input: no voice/no old fallback; true0 allows existing nonwind rule evaluation. Daily-only provider data still supplies raw max through useForecast. Include actual useForecast→voice integration for at least the divergent case, rather than proving only a stubbed engine received an arbitrary value.
- Two dates with different wind values and today's date selection; existing provenance/loading/error suppression remains. Rerender valid raw→missing and across a wind-condition boundary: no stale presentation, supplement or share snapshot. Reuse existing lifecycle tests, no new lifecycle framework. Update old voice fixtures with explicit raw fields where preserving their original intended outcome; do not add production fallback to save old tests. Existing engine-only fixtures retain their windMax parameter unchanged.
- For identical raw/day data, toggling ONLY weighted wind must not change voice. For identical normalized input, scoring/ranking/canonical recommendation outputs remain unchanged by row enrichment/voice selection. Use existing scoring/decision regressions and actual source-diff evidence; do not claim night/day scores should match.
- Run the focused changed hook/integration tests, existing engine/voice-level and relevant scoring/decision regressions; lint/build once. One small browser check, synthetic API stubs installed before navigation, IS and EN, desktop and phone: raw18/weighted8.1 produces existing serious voice, raw-missing clears it, canonical recommendation/score unchanged. Reuse browser patterns from the committed table lot, block unstubbed weather requests, no new harness/dependency. Pre-existing375px homepage overflow is documented; do not broaden into layout repair or claim it is fixed.

## Report, workflow and limits

Preserve all prior #461 artifacts. Once approved, Ripley creates weather-voice/approved-prompt-v1.md and CURRENT READY_FOR_CC. On owner Prompt approved, CC verifies pointer, sets CC_IN_PROGRESS, implements this scope, writes `docs/ai/tasks/ticket-461/weather-voice/cc-report.md`, populates pointer and sets CC_COMPLETE. Jonesy result at weather-voice/result-review.md, then Ripley final assessment. Do not run initial prompt-review.md directly.

Report actual files/checks, before/after raw18/weighted8.1 example, missing-data behavior, unchanged score/recommendation evidence and downstream voice presentation effects. Record remaining deferred #461 consumers; do not claim whole-issue closure. No secret/.env access, live weather call, external writes, dependency install, stage/commit/push/deploy or git stash/reset/worktree/index mutation. Read-only Git inspection is permitted; baseline comparisons use read-only HEAD content/scratch copies. Keep evidence small. If correctness demonstrably requires changing an excluded recommendation/threshold/provider rule, STOP with concrete reason and ask owner; do not silently broaden. Stop once this working MVP passes relevant checks. No automatic third review round without README owner checkpoint.

---

## Jonesy review v1 — 2026-12-17

Reviewer: Jonesy (Claude Sonnet 5.5). Prompt-review, engin útfærsla, engin keyrsla, engin Git/Drive/GitHub-aðgerð. Ég las prompt Ripley og bar hann við núverandi `useWeatherVoice.js`, `weatherVoiceEngine.js`, `weatherVoiceRules.js`, `weatherVoiceTypes.js`, `weatherVoiceShareSnapshot.js`, `WeatherVoiceCard.jsx`, `weatherVoiceSelector.js`/`Supplement.js` og staðfesti að prófin sem nefnd eru séu til.

### Niðurstaða: APPROVED

Engin skilyrði. Staðhæfingar stemma við kóðann:

- `useWeatherVoice.js:170` kallar nákvæmlega `evaluateWeatherVoice({ tmax: todayRow.tmax, windMax: todayRow.windMax, rain: todayRow.rain, code: todayRow.code })` eftir `enabled/site/provenance/loading/error`-hlið ✔; `engineResult` er `useMemo([todayRow])` og `episodeKey` er gildisbyggt, svo breyting á vindflokki skiptir um/hreinsar þátt án sérmeðferðar ✔.
- Vélin er hrein, krefst allra fjögurra reita gildra (`isValidInput`: `windMax` finite og ≥0, annars `{show:false}`), strangar mörk `>5/>10/>15`, óbreytt forgangsröð (extreme_wind → heavy_rain → strong_wind → cold_wet → …) ✔. Hviða kemur hvergi inn ✔. Mörk 5/10/15 eru viljandi ólík hazard-mörkum 14/18/20/24 ✔.
- Samnýtingarskoðun: `weatherVoiceShareSnapshot` les **aðeins** `tmax` og `code` úr `todayRow` (ekki vind), svo deilingarsnið lekur hvorki vegnum né hráum vindi ✔. Dæmi um „natural downstream effects“ (supplement/share/CTA) fylgja `engineResult`/`presentation`, ekki `todayRow.windMax`.
- Eina raunverulega skjalaleiðréttingin sem nauðsynleg er: `weatherVoiceTypes.js:44` segir að `windMax` sé „Time-weighted across the day when hourly data is available“ — það á við um vélina almennt en verður rangt fyrir heimasíðu-adapterinn; promptið krefst réttilega skjalauppfærslu (liður 3).
- Prófin sem talin eru upp **eru til**: `useWeatherVoice.test.js`, `.voiceLevel.test.jsx`, `.exposureLifecycle.test.jsx`, `.analytics.test.jsx`, `.shareSnapshot.test.js`, `.supplement.test.jsx`, `src/App.weatherVoiceIntegration.test.jsx`, `src/lib/weatherVoiceVoiceLevel.test.js` ✔ (lærdómur F3 kominn inn).

### Athugasemdir (valkvæðar, ekki skilyrði)

- **N1 — allir kallar á vélina/hook-inn**: Áður en breytt er, `rg` yfir `evaluateWeatherVoice(` og `useWeatherVoice(`. Ef einhver annar flötur (landing, route-síða, útflutningur) sendir raðir sem koma **ekki** úr `useForecast` (engar `windMaxDisplay`) mun hann nú þegja. Slíkt á að skrá og STOPPA til eiganda, ekki fylla með veginn vind.
- **N2 — skjöl**: Uppfæra `windMax`-lýsingu í `weatherVoiceTypes.js` (inntakið er „dagshámark í m/s sem kallari leggur til“; heimasíðu-adapterinn leggur til hrátt dagshámark veitanda, `windMaxDisplay`) og hausinn í `weatherVoiceEngine.js`/hook-athugasemd. **Ekki** breyta `rain`-lýsingunni (hún er enn tímavegin og rétt). Engin endurnefning á breytu vélarinnar.
- **N3 — regn heldur áfram að vera vegið**: Eftir breytinguna fær vélin hráan vind en tímavegið regn úr sömu röð (`todayRow.rain` er `weighted?.rain`). Það er samþykkt í promptinu (ekki regnlota), en cc-report ætti að skrá skýrt sem afgangsmisræmi: t.d. hrár vindur 12 m/s kemur nú fram sem `strong_wind` á undan `cold_wet`/`rain` jafnvel þegar regnið er enn vegið.
- **N4 — þögn á vantar-gildi þaggar líka óvindsflokka**: Vélin krefst allra fjögurra reita, svo `windMaxDisplay = null` þaggar nú **alla** rödd (líka `cold`, `rain`, `heavy_rain` sem áður birtust með gildu vegnu gildi). Það er það sem promptið segir; leggið til eitt próf (hrátt null, tmax 3 °C, þurrt, áður `cold` → nú `{show:false}`) og eina línu í skýrslu um þessa afleiðingu.
- **N5 — fixtures**: Fjöldi núverandi hook-/integration-prófa byggir á röðum með aðeins `windMax`. Eins og í #461-töflulotunni dugar hjálpari sem speglar `windMax` → `windMaxDisplay` sjálfgefið, en **nýju** divergence-prófin (raun 18/vegið 8,1, raun 16/vegið 7,2, raun 4/vegið 18) verða að setja báða reiti sérstaklega, svo prófið sanni að aðeins `windMaxDisplay` ræður. Einnig próf sem skiptir **aðeins** `windMax` (óbreytt `windMaxDisplay`) og sýnir óbreytta rödd, eins og promptið krefst.
- **N6 — mörk**: Notið t.d. `5`, `5.0001`, `10`, `10.0001`, `15`, `15.0001` í hreinu hook-prófi með hlýju/heiðríku/þurru fixtúr (excellent/sun_wind/strong_wind/extreme_wind eftir mörkum). Vegna `clear && windMax > 5` (sun_wind) vs `<=5` (excellent) þarf kóði `code` ∈ {0,1}.
- **N7 — browser-athugun**: Ein sviðsmynd með hrátt 18/vegið 8,1 ætti að sýna saman: rödd (serious/extreme_wind), vindviðvörun í töflu (úr #461) og óbreytt stig/`HomeDecisionCard`. Það er samþykkt afgangsmisræmi og gott að sjá á einni skjámynd, með skýrri athugasemd í skýrslu (ekki laga).

### Mín afstaða til umfangs

Lítil, afmörkuð breyting (ein lína í adapter + skjöl + próf) á ákvörðun sem eigandi hefur tekið. Ég mæli ekki með frekari stækkun (engin breyting á regni, þröskuldum, texta eða CTA). Ætti að klárast í einni umferð.

### Hvað ég mun athuga í result-review

Hook-prófin í 3 tímabeltum og mutation á adapter (`windMax` ↔ `windMaxDisplay`, fallback, `Number()`-þvingun, mörk 5/10/15 í vélinni óbreytt), að óbreytt engine/scoring/comparison/HomeDecisionCard próf standist, jaðartilvik ógildra gilda, valid-raw→missing rerender án stale efnis, og skjámyndir.

Segðu Ripley: „Jonesy búinn að reviewa prompt“
