# #461 — aðgreina birtingarvind frá skorunarvindi

## Ripley — Initial prompt v1 — 2026-12-17

For Jonesy prompt review only. Not execution authorization. Owner: Róbert. Issue: https://github.com/robertmarvin72/icelandic-weather/issues/461 (open, fetched 2026-12-17, no comments).

### Outcome and bounded scope

Prepare the smallest actionable separation of physical wind display/text values from time-weighted scoring inputs. This first lot is a **read-only application audit plus implementation proposal**, using #437's existing findings rather than repeating that research. Write task evidence/docs only; do not change application code, tests, provider requests or shared data contracts yet. The issue explicitly requires owner-approved scope before effects on recommendation/text criteria/safety triggers. Current source confirms those consumers share `windMax`.

Deliver one concise consumer matrix and one recommended first implementation slice, with concrete sample outputs and remaining consumers. Owner will choose that implementation scope after result review. Audit completion is not whole-ticket completion.

### Already confirmed by Ripley (verify current paths, do not assume old line numbers)

- `src/lib/forecastNormalize.js`: hourly wind and gust are multiplied by hour-of-day weights before maxima are computed. With no matching hourly data, `windMax`/`windGust` fall back to provider daily maxima. Null hourly entries are currently coerced to zero. Preserve this scoring behavior; identifying it is not permission to fix it.
- `src/hooks/useForecast.js` normalizes daily/hourly and supplies the homepage rows. Follow the actual row construction to `src/App.jsx` and its consumers.
- `ForecastTable.jsx` displays `r.windMax`, conditionally displays `r.windGust >= 15`, shows a scoring tooltip, and also computes warnings from these values. Changing a displayed gust must not silently change badge visibility or warning thresholds.
- `comparisonUtils.js` averages the first three `windMax` values and uses that result in classification; `HomeDecisionCard.jsx` also uses row wind/gust in rough-weather detection. `useWeatherVoice.js` passes weighted `windMax` to `weatherVoiceEngine.js` thresholds.
- `weatherFinderRanking.js` computes both ranking and displayed metrics from shared values. **#444 already added a presentation helper**: inspect `weatherFinderDisplay.js`, `WeatherFinderCard.jsx` and their current callers before proposing another path or reviving old missing-data bugs.
- `useLeaderboardScores.js` builds rows from raw provider daily fields, not necessarily the homepage normalizer. `CampsiteComparisonSection.jsx` also uses raw daily fields. Do not claim every similarly named field is weighted.

### Required reads

Read AGENTS.md, relevant CLAUDE.md rules (forecast/scoring/gating, canonical tone, semantic weather labels), docs/ai/README.md and CURRENT.md. Read #437 `research-report.md`, relevant F-02 / INV-A09–A14 rows in `inventory.md`, and applicable `reference-cases.md` (locate the exact retained reference-case file if named differently). Read #444's final report/review and current display implementation; #460 only for relevant missing-data constraints. No repeat expert-source research.

### Work

1. Trace current raw data → normalization → scoring/row assembly → selected consumers. Include homepage ForecastTable numeric column/gust badge/scoring tooltip/warnings; homepage comparison/canonical decision; Weather Finder display/ranking; weather voice text/trigger; campsite comparison; hourly modal. Briefly register relocation/route-planner and remaining `windMax`/`windGust` consumers, with precise unresolved boundaries. Use `rg`; no exhaustive whole-product audit. Mark live vs standalone/demo/legacy surfaces.
2. Consumer matrix: source field/function; weighted or raw; time window/timezone; wind vs gust; units/conversion; missing-value behavior; visible IS/EN wording; shared decision/threshold dependency; selected for proposed slice vs deferred with reason. Distinguish source-verified, synthetic-executed and unknown. Do not infer production frequency from code.
3. Define a minimal proposed presentation contract using existing requested data. Recommend raw **provider daily maximum wind and daily maximum gust**, separately named and explicitly per provider calendar day, if available. State whether hourly-only derivation is necessary; do not call partial hourly maxima a full-day maximum. Specify null/nonfinite/negative/missing behavior without inventing mean wind or calm. Raw hourly wind is not a gust; a mean of daily maxima is not mean wind. Keep weighted score fields separate and unchanged. Assess existing cache/row enrichment requirements without implementing them or adding dependencies.
4. Produce offline synthetic reference cases using only pure existing modules, if execution helps prove the issue: identical isolated 18 m/s event at 03:00 versus 12:00, corresponding distinct gust values; daily-only fallback; absent/partial/null/NaN data; true zero; metric/imperial formatting; IS/EN proposed labels. Explicitly show old scoring input versus proposed display value. For the isolated 18 event with other hours zero and sub-severe gusts, expected weighted wind is 8.1 at 03:00 vs18 at12:00, while raw daily maximum is18 in both. Use hand expectations, label all examples synthetic. No browser/provider requests. Scripts may live under this task folder; do not import fetch/cache/hooks/components with side effects.
5. Recommend **one** small implementation slice, preferably the homepage numeric wind/gust display plus necessary presentation-only row plumbing. Identify exactly what remains unchanged (scores, ordering, stay/move/consider, voice conditions, safety triggers, badge visibility) and what is deferred. If keeping existing triggers while changing the displayed number creates a visible inconsistency, illustrate it and offer the smallest explicit owner decision; do not hide it or silently broaden scope. Include IS/EN proposed period/maximum labels and honest scoring-tooltip wording. Do not implement a new mean, change thresholds or remove warnings to avoid the issue.
6. Define focused acceptance/tests for the proposed slice: day/night raw display parity with unchanged weighted scoring, daily fallback, missing vs zero, wind/gust separation, units/languages, unchanged score/rank/recommendation/trigger outputs for identical inputs, browser check of selected UI. Name relevant existing tests after locating them, not invented paths. Do not require a full suite or live API check for this audit.

### Deliverables and stopping

Write `docs/ai/tasks/ticket-461/cc-report.md` with matrix, evidence/reference cases, proposed contract, recommended slice, unresolved consumers and one clear owner decision. Small supporting script/output only if useful; no framework, no sprawling artifact set. No application change. No newly claimed official meteorological classification or source endorsement. No live weather call, secrets/.env, Drive or GitHub mutation, stage/commit/push/deploy, or dependency installation.

If an existing source is missing, record the concrete limitation and continue independent work; do not fabricate it. Stop before any broader implementation. Jonesy should assess correctness and actionable MVP scope, not require optional hardening. Before a third review round apply the README owner checkpoint.

Once an approved prompt exists and owner sends Prompt approved: verify CURRENT READY_FOR_CC, set CC_IN_PROGRESS, perform this audit, write report and set CC_COMPLETE with exact report path. Jonesy result review then Ripley final assessment of this lot; clearly state #461 remains unfinished until the separately approved implementation. No automatic next implementation round.

---

## Jonesy review v1 — 2026-12-17

Reviewer: Jonesy (Claude Sonnet 5.5). Prompt-review, engin útfærsla, engin keyrsla, engin Git/Drive/GitHub-aðgerð. Ég las prompt Ripley og bar fullyrðingar hans við núverandi `forecastNormalize.js`, `useForecast.js`, `ForecastTable.jsx`, `weatherFinderDisplay.js`, `comparisonUtils.js`, `useWeatherVoice.js` og `useLeaderboardScores.js`.

### Niðurstaða: APPROVED

Engin skilyrði. Fullyrðingar í promptinu stemma við kóðann: tímavogir 0–6→0,45, 6–9→0,75, 9–22→1,0, annars 0,75; `severe` (vindur ≥22 eða hviða ≥28) lyftir vog í ≥0,85; `windMax`/`windGust` eru vegin hámörk með fallback á `windspeed_10m_max`/`windgusts_10m_max` aðeins þegar engin klukkustundagögn finnast fyrir daginn; `null` í klst.-gögnum verður 0 (`Number(x ?? 0)`); `ForecastTable` sýnir `windMax`, hviðumerki aðeins ef `windGust >= 15`, tooltip og viðvaranir (`HAZARDS_V1`) nota sömu vegnu gildi; `comparisonUtils` meðaltalar fyrstu þrjá `windMax`; röddin fær `todayRow.windMax`. Handreiknað dæmi Ripley er rétt: einangraður 18 m/s kl. 03:00 með undir-alvarlegri hviðu → 18·0,45 = **8,1**; kl. 12:00 → **18**; óvegið dagshámark 18 í báðum tilvikum.

Umfangið (read-only úttekt + ein tillaga um litla sneið, eigandi velur) er rétt, því birting á hráu gildi við hlið vegins viðvörunargildis veldur sýnilegu ósamræmi sem er ákvörðun eiganda, ekki CC. Ég mæli ekki með að stökkva beint í útfærslu.

### Athugasemdir (valkvæðar, ekki skilyrði)

- **N1 — alvarlegt næturdæmi**: Dæmið í promptinu (18 m/s, undir `severe`) sýnir stærsta muninn á vegnu og hráu. Bæta við einu dæmi **yfir** `severe`-mörkum á nóttu (t.d. 25 m/s kl. 03:00 → vog 0,85 → 21,25 vegið vs 25 hrátt), því þar liggur raunveruleg ósamræmi við viðvörunarþröskulda. Eitt dæmi nægir.
- **N2 — null vs NaN vs vantar**: Núverandi kóði gerir `null`/`undefined` → 0, en `NaN` fer **ekki** í 0 (`Number(NaN)` er NaN og `Math.max` smitar `windMax` í NaN). Skrá báðar hegðanir sem „source-verified/synthetic-executed“ en ekki laga. Skrá einnig að dagur með klst.-gögn sem eru öll `null` gefur 0 en ekki fallback á dagshámark, og að hlutadagur (færri klst.) gefur hlutahámark í gildi sem er sýnt sem dagshámark — það styður kröfu promptsins um að kalla hlutahámark ekki dagshámark.
- **N3 — staðfesta beiðni og einingu**: Áður en „raw daily max er tiltækt“ er fullyrt, staðfesta í raunverulegri beiðni/proxy/cache-leið að `windspeed_10m_max` og `windgusts_10m_max` eru **beðin um** fyrir sömu staðsetningu og eru í sömu einingu (m/s) og `convertWind` gerir ráð fyrir; `useForecast.js` sjálft nefnir þau ekki, aðeins `normalizeDailyToScoreInput`. Skrá ef einingaforsenda er óstaðfest. Ekkert netkall — lestur á kóða/stillingum nægir.
- **N4 — fordæmi fyrir presentation-only reiti**: `useForecast.js` bætir nú þegar `summaryCode`/`summaryTextKey` við röðina **eftir** `scoreSiteDay` (#400/#402) með skýrri athugasemd um að þeir megi aldrei fara í skorun. Tillagan ætti að nota nákvæmlega það mynstur (t.d. `windMaxDisplay`/`windGustDisplay`, bætt við eftir skorun) frekar en að breyta `normalizeDailyToScoreInput` úttaki. Staðfesta með prófi að `scoreSiteDay`-niðurstöður séu óbreyttar.
- **N5 — viðvaranir eru í .jsx**: Hazard-reglur (`HAZARDS_V1`-samanburður) liggja í `ForecastTable.jsx` og `src/config/hazards`. Ekki flytja inn .jsx í scriptið; leiða sýnilegt ósamræmi (t.d. birt 25 en engin viðvörun) af með handreiknaðri töflu úr `HAZARDS_V1`-gildum, eða úr hreinu falli ef það er til.
- **N6 — breidd fylkis**: Fullt fylki (allir dálkar) aðeins fyrir homepage-töflu/tooltip/viðvaranir, rödd, comparison/decision, Weather Finder og leaderboard/campsite comparison; restin (hourly modal, relocation/route planner, demo/legacy) ein lína hver. Annars verður úttektin stærri en þarf fyrir eina ákvörðun.
- **N7 — ein skýr eigandaákvörðun**: Búast við valkostum eins og (a) sýna hráa dags-hámarkið en láta viðvaranir/hviðumerki/rödd óbreytt (lágmarksbreyting, sýnilegt ósamræmi skjalfest og merkt í tooltip) vs (b) færa líka viðvörunar-/merkisreglur yfir á hrátt (hefur áhrif á öryggis-/ráðleggingahegðun, ekki fyrsta sneið). Mín ráðlegging er (a) ásamt skýru tooltip-orðalagi; CC á að setja fram báða með dæmum, ekki velja (b).

### Hvað ég mun athuga í result-review

Að fylkið sé source-verified (raunverulegar slóðir/línur), að dæmin séu handreiknuð og keyrð með hreinum modulum (8,1 vs 18, og alvarlega næturdæmið), að ekkert forrit/test hafi verið breytt (`git status`), að tillagan sé ein lítil sneið með skýrt hvað er óbreytt, og að engin fullyrðing um hlutahámark sem dagshámark leki inn.

Segðu Ripley: „Jonesy búinn að reviewa prompt“
