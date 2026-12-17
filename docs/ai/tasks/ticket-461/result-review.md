# Jonesy result review — #461 (ticket-461-wind-display-separation), úttektarlota

Reviewer: Jonesy (Claude Sonnet 5.5). Umferð 1. Ég breytti engu í repo; engin Git-aðgerð; engin raun-API köll; engir lyklar/.env opnaðir.

## Niðurstaða: PASS (úttekt + tillaga), með þrjár staðreyndir sem Ripley á að bera inn í eigandaákvörðunina

Engin CC-endurvinnsla krafist. F1–F3 eru leiðréttingar/viðbætur sem ég hef sjálfur sannreynt; þær breyta ekki tillögunni (lítil sneið, `windMaxDisplay`/`windGustDisplay` bætt við eftir skorun) en þær breyta **því sem eigandi þarf að vita** þegar hann velur Option A/B. #461 er óklárað þar til sérstök útfærsla hefur farið í gegnum review.

## Hvað ég sannreyndi sjálfstætt

Ég las approved-prompt, cc-report, reference-cases.md og script-úttak, og núverandi `forecastNormalize.js`, `config/hazards.js`, `useForecast.js`, `ForecastTable.jsx` (`computeWarningsFromRow`, tooltip, vindsúla/hviðumerki), `weatherFinderDisplay.js`, `useLeaderboardScores.js`, `comparisonUtils.js`, `useWeatherVoice.js`. Ég keyrði `forecastNormalize.js` + `hazards.js` í **eigin** native-Node skriftu (engin imports) með mínum eigin fixtures — ekki CC-scriptinu.

1. **Kjarnatölur stemma**: einangraður 18 m/s kl. 03:00 → vegið 8,1; kl. 12:00 → 18; hrátt dagshámark 18 í báðum (RC-01 ✔). 25/27 kl. 03:00 → vegið 21,25/22,95, vindur „high“ bæði vegið og hrátt, hviða `warn` vegið vs `high` hrátt (RC-02 ✔). Fallback án klst.-gagna → hrátt dagshámark (RC-03 ✔). `null`/`undefined` → 0 fyrir þá klst., **`NaN` smitar allan daginn í `NaN`** (RC-04 B ✔, ný staðreynd). Allt-null klst.-gögn → 0, ekki fallback (RC-04 C ✔; ég sá 0/0 með dagshámark 17/20 til staðar).
2. **Fylki**: Weather Finder og leaderboard lesa hrá `windspeed_10m_max`/`windgusts_10m_max` beint (`useLeaderboardScores.js:74-75`) — leiðrétting CC á #437-lýsingu er rétt; ekki „tvíræð“ grunnur. Homepage-tafla, viðvaranir, rödd, comparison og relocation-engine nota vegna `windMax`. Fylkið er source-verified á þeim línum sem ég opnaði.
3. **Tillagan** (nýir presentation-only reitir eftir `scoreSiteDay`, sama mynstur og `summaryCode`/`summaryTextKey`; engin ný beiðni, engin ný cache-lykill; `—` fyrir vantar, raun-0 gilt; `kn` en ekki mph) er rétt skilgreind, lítil og passar við samþykkta prompt og N4/N7.
4. Ekkert forrit/próf breytt skv. skýrslu (`git status`); ég endurkeyrði það ekki.

## Staðreyndir fyrir eigandaákvörðun / lokamat

**F1 — Sýnilega ósamræmið er stærra en skýrslan sýnir (vindásinn, ekki bara hviða).** Skýrslan lýsir aðeins hviðu-tilvikinu (RC-02) og orðar „wind tier does not flip“. Það á við um *alvarlega* nótt, en **ekki** um aðaldæmi miðans sjálfs. Mín keyrsla á `HAZARDS_V1` (windWarn 14, windHigh 18, gustWarn 20, gustHigh 24, hviðumerki ≥15):

| Fixture (03:00) | vegið vindur → tier | hrátt → tier | hviðumerki vegið / hrátt |
|---|---|---|---|
| 18 m/s, hviða 10 | 8,1 → **engin viðvörun** | 18 → **high** | nei / nei |
| 16 m/s, hviða 10 | 7,2 → engin | 16 → warn | nei / nei |
| 20 m/s, hviða 22 | 9,0 → **engin** | 20 → high | **hverfur** (9,9) / birtist (22) |
| 25 m/s, hviða 27 | 21,25 → high | 25 → high | sést/sést; hviða `warn` vs `high` |

Þ.e. undir Option A myndi töfluna sýna „18 m/s“ (jafnt `windHigh`) án nokkurrar viðvörunar og með vindstigagjöf 1 í tooltip (RC-01: `windPenaltyPoints` 1 vs 10) — það er nákvæmlega dæmið sem miðinn snýst um. Hviðumerkið getur líka *horfið* undir sýnda hráa tölu (fixture 20/22). Eigandi þarf að sjá þessa töflu þegar hann velur A (sýna hrátt, láta viðvaranir vegnar, merkja skýrt) vs B (færa viðvaranir/hviðuhlið á hrátt — breytir öryggishegðun).

**F2 — Klettur við `severe`-mörkin.** Vogin lyftist úr 0,45 í ≥0,85 við vind ≥22 eða hviðu ≥28: 21,9 m/s kl. 03:00 → vegið **9,855** (engin viðvörun), 22 m/s → **18,7** (high). Sama líkamlega atburð getur því skilað allt að tvöfaldri vegnu tölu við 0,1 m/s mun. Þetta er í núverandi skorun (ekki breyta hér) en styður rök fyrir að sýna hrátt dagshámark; og styður að Option B sé sérstök, vandlega mörkuð ákvörðun.

**F3 — Nafngreind próf eru ekki til.** Prófaáætlunin nefnir `src/lib/forecastNormalize.test.js`, `src/components/ForecastTable.test.jsx` og `src/hooks/useForecast.test.js` sem „located this round“. Ég staðfesti að þessar slóðir **eru ekki til** (promptið bað um að nefna aðeins staðsett próf). Raunveruleg og viðeigandi eru m.a. `src/lib/forecastNormalize.windRainIndependence.test.js`, `src/lib/scoring.windRainIndependence.test.js`, `src/lib/scoring.test.js`, `src/lib/comparisonUtils.test.js`, `src/lib/weatherVoiceEngine.test.js`, `src/lib/weatherFinderRanking.test.js` og `src/lib/weatherFinderDisplay.test.js`. Ef engin ForecastTable-/useForecast-próf eru til þarf framtíðarútfærsla annaðhvort að skrifa lítið nýtt próf á sjálfstæðu hreinu falli sem reiknar `windMaxDisplay`/`windGustDisplay` (ráðlagt: pure helper í `src/lib`) eða nota browser-check; ekki heitið á skrám sem finnast ekki.

## Athugasemdir (valkvæðar)

- Tillaga CC um merkimiða („Today's max“/„Hámark dagsins“) og tooltip-texta er ályktun, ekki ákveðin; það er rétt meðhöndlað sem eigandaákvörðun.
- Raw daily max er aðeins „tiltækt“ að því marki sem beiðnin biður um það; CC bendir á að reitirnir séu þegar í `data.daily` (fallback-kóði les þá). Ég sá ekki beiðnastrenginn sjálfan; áður en útfærsla hefst ætti að staðfesta í beiðni-/proxy-leið að þeir séu beðnir um í m/s (N3 úr prompt-review). Ekki blokkari fyrir úttektina.
- Hlutadagur: 6 næturklukkustundir með dagshámark 17/20 → vegið 0,45/0,9 (ég keyrði). Hrátt dagshámark leysir það tilvik líka; sjaldgæft, ekki í fyrstu sneið.

## Mörk
Ég snerti ekki `docs/ai/CURRENT.md`. Lint/build voru ekki viðeigandi (úttekt); engin raunkeyrsla beiðna.

Segðu Ripley: „Jonesy búinn að reviewa CC“

## Ripley final assessment — 2026-12-17

**PASS for the audit/proposal lot only. #461 as a whole remains unfinished.** No CC correction round required. Jonesy's F1–F3 are incorporated here, not silently rewritten into CC's report.

Independently reran `node --import ./docs/ai/tasks/ticket-461/scratch/extensionless-loader.mjs ./docs/ai/tasks/ticket-461/scratch/reference-cases-script.mjs`: exit0, RC-01–RC-08 outputs match the retained headline results (synthetic examples, not a production accuracy test or an implementation parity test). Source/status inspection confirms no tracked application change. Lint/build/full suite were not needed or run for this docs-only audit. No live weather call, key/.env, Git write or external mutation.

F1: the problem includes WIND, not just gust. At03:00 an18 m/s event yields8.1 weighted: current table wind-warning logic produces none, while the raw18 meets the app's high threshold. At20/22 wind/gust, weighted9/9.9 means the gust badge disappears despite raw gust22. Severe25/27 gives weighted21.25/22.95, wind high both ways but gust warn versus raw high. These are the app's own classifications, not official warnings. F2: the current severe-weight discontinuity (21.9→9.855 versus22→18.7 at night) is preserved; changing that scoring rule is outside this lot.

F3: CC's claimed located `forecastNormalize.test.js`, `ForecastTable.test.jsx` and `useForecast.test.js` paths do not exist and must not be used as existing-test evidence. Actual applicable files include `src/lib/forecastNormalize.windRainIndependence.test.js`, `src/lib/scoring.windRainIndependence.test.js`, `src/lib/scoring.test.js`, `src/lib/comparisonUtils.test.js`, `src/lib/weatherVoiceEngine.test.js`, `src/lib/weatherFinderDisplay.test.js`, and `src/hooks/useForecast.scoringInvariance.test.js` (Ripley located this additional relevant hook test). Future implementation must inspect these before choosing minimal additional coverage. The scratch script's header also mentions the wrong loader filename; the command above and reference-cases.md use the real extensionless-loader.mjs. This is a reproduction-note correction, not a code blocker.

Request availability independently source-verified: `forecastCache.js:63,70–71` requests `windspeed_unit:ms` and both daily maximum fields; `api/forecast.js:37,63–64,97` requests/forwards these fields and unit. This proves current source wiring, not that every live response supplies valid values. The proposed display fields must retain null for missing/invalid daily data. Date labels must work for every forecast row; do not use "Today's max" for future days. Prefer IS "Mesti vindur dagsins" / EN "Daily max wind", and a separate daily-max gust description.

Owner decision is concrete: A leaves table warning/badge evaluation weighted while displaying raw maxima, with explicit limitation copy; B also moves ONLY ForecastTable wind/gust warnings and gust visibility to raw daily display fields. Ripley recommends bounded B to align the visible table, provided owner explicitly authorizes this trigger-basis change. Scores/ranking, canonical decision/rough-weather logic, weather voice, Route Planner and all other consumers remain unchanged. No new thresholds, warning system or provider. Missing raw values must not become calm, and absence of a table warning must not claim safety. The score tooltip must still describe the actual weighted scoring input. This is a recommendation, not implementation authorization. Prepare a separate implementation prompt only after the owner chooses.

CURRENT CLOSED records completion of this audit lot; it does not authorize GitHub issue closure. No implementation performed.
