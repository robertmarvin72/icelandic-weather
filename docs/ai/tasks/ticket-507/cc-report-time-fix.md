# #507 — v2 narrow regression fix: tímaás/A-B-samstilling/gildissvið (H1–H5)

CC, 2026-12-13. Framkvæmt undir `approved-prompt-v2.md` (H1–H5, Jonesy APPROVED umferð 2). Varðveitir v1-smíði ([cc-report.md](cc-report.md)) og A-val ([point-selection.md](point-selection.md)) óbreytt. Engin ný customer-beiðni, ekkert nýtt punktamanifest, engin budget-endurstilling.

## Samantekt

**Niðurstaða: afmörkuð correctness-leiðrétting lokið.** Allar fjórar sýndu villurnar (axis-brot samþykkt sem PASS, 150% ský/-3mm regn samþykkt, A/B blandað eftir sameiginlegri array-stöðu í stað tímamerkis, host-local tímaþáttun í stað UTC) eru lagfærðar og staðfestar með 85 markvissum prófum alls (29 fleiri en v1; einnig endurskrifuð eldri próf) (sjá "Próf" að neðan), þ.m.t. keyrsla undir `TZ=America/New_York`. Lint/build standast. Live customer-veður áfram **NOT_TESTED/BLOCKED, 0 sendingar** (lykill fjarverandi, óbreytt frá v1).

## Sýnda villan sem var lagfærð

Ripley endurkeyrði 56 v1-próf (öll PASS) en fann samt með sjálfstæðri synthetic-athugun:
1. `validateHourlySeries` samþykkti 168 vaxandi/einstök tímamerki með 30 mínútna fráviki sem `ok:true` (athugaði aðeins fjölda/tvítekningu/röð, ekki að tímaröðin væri sá nákvæmi vænti listinn).
2. `cloud_cover=150` og `rain=-3` voru samþykkt sem gild gildi (engin gildissviðsathugun).
3. Viðmótið notaði sömu `selectedIndex` tölu beint á sjálfstæða A/B-tímalista án `indexOfTime`-samsvörunar — mismunandi klukkustundir hefðu getað borist saman sem jafngildar.
4. (Jonesy, H1) `Date.parse`/`new Date(iso)` á Open-Meteo's eigin offset-lausu GMT-strengjum ("2026-01-07T06:00") er túlkað sem **host-local** tími, ekki UTC — staðfest rangt á vél sem er ekki í UTC (allt rétt á eigandans vél, sem er UTC, en rangt annars staðar).

## Breyttar/nýjar skrár

**Ný skrá:**
- `src/lib/fjallabakUtcTime.js` (H1) — eini sameiginlegi UTC-þáttarinn: `parseUtcIso` (offset-laus strengur = UTC, aldrei host-local; hafnar ógildum/yfirfljótandi dagsetningum í stað þess að "leiðrétta" þær), `canonicalUtcIso`/`normalizeToCanonicalUtcIso` (ein kanónísk framsetning svo mismunandi stafsetningar sama augnabliks beri saman sem jafngildar), `isSameUtcInstant`, `indexOfUtcTime` (nákvæm augnabliks-leit, aldrei nálgun), `buildExpectedUtcHours` (168 vænt UTC-klukkustrengir úr frozen anchor, upphaf 00:00 UTC fjórum dögum fyrr). Client-safe, núll háð.
- `src/lib/fjallabakUtcTime.test.js` — 11 próf.

**Breyttar skrár:**
- `dev/fjallabakResearch/core.js` (H2/H4) — flytur inn `fjallabakUtcTime.js` (server má flytja inn client-safe einingu, ekki öfugt). `validateHourlySeries` endurskrifað í tveimur ströngum skrefum: **(1) ás** — `hourly.time` normaliserað og borið saman **nákvæmlega** við vænta 168-lista úr `buildExpectedUtcHours(anchorIso)`, og `utc_offset_seconds` verður að vera talan `0`; hvort sem bregst → `axisValid:false`, allur punkturinn ógildur (`maskedHourly:null`). **(2) gildissvið/einingar** (aðeins ef ás gildur) — einingafrávik eða vantandi breyta maskar **alla** breytuna; rauf utan leyfilegs sviðs (ský/lágský 0–100, is_day nákvæmlega 0/1, vindur/hviður/skyggni/snjókoma/snjódýpt/regn/úrkoma ≥0, hiti má vera neikvæður) maskar **þá einu rauf** í `null` — aldrei klippt í mörk, aldrei núllfyllt. `coverage.ok` er `false` um leið og eitthvað er maskað. `fetchPointWeather` skilar nú `{status:"error", errorClass:"invalid_time_axis"}` fyrir ás-brot (gögn hins punkts ósnert) og annars `hourly: coverage.maskedHourly` (maskað, ekki hrátt) þegar `status:"ok"`. `historyWindowIndices` notar `parseUtcIso` í stað `Date.parse`.
- `dev/fjallabakResearch/core.test.js` — endurskrifað, 32 próf (frá 20 í v1): ás-samþykki/-höfnun (þ.m.t. nákvæmlega sama 30-mín-villan sem Ripley fann), utc_offset_seconds-kröfur, gildissviðsmöskun fyrir hverja breytu, einingar-missmatch maskar alla breytuna (ekki punktinn), `fetchPointWeather`-samþætting fyrir `invalid_time_axis` og fyrir masked-en-ok.
- `src/lib/fjallabakResearchPresentation.js` (H1/H3) — flytur inn `parseUtcIso`/`indexOfUtcTime` úr nýju einingunni í stað hrás `Date.parse`. `sliderIndices`/`defaultSliderIndex` **endurnefnd og endurhönnuð** í `sliderTimes`/`defaultSliderTime`: taka nú við **vænta 168-listanum** (ekki neins punkts eigin `hourly.time`) og skila **tímamerkjum** (strengjum), ekki vísitölum — sleðinn virkar því þótt báðir punktar séu ógildir. `indexOfTime` er nú `indexOfUtcTime` (nákvæm augnabliks-samsvörun, aldrei nálgun).
- `src/lib/fjallabakResearchPresentation.test.js` — 18 próf (frá 15): endurskrifað fyrir nýju `sliderTimes`/`defaultSliderTime`-samninginn, offset-lausar tímasamanburðarprófanir bætt við.
- `src/hooks/useFjallabakResearch.js` (H3) — `selectedIndex` (vísitala) er alfarið fjarlægð og `selectedTimeIso` (kanónískt UTC-tímamerki) tekur við sem sannleiksgjafi. Sleðaumfang (`expectedHours`/`sliderTimesList`) er reiknað eingöngu úr `anchor` gegnum `buildExpectedUtcHours`, aldrei úr `weatherById`. A/B-skipti (`pickPrimary`/`pickSecondary`) snerta `selectedTimeIso` alls ekki — valinn tími varðveitist sjálfkrafa við skipti, án sérstakrar kóðalínu fyrir það.
- `src/pages/FjallabakResearch.jsx` (H3) — `WeatherCardBody` finnur nú sína EIGIN vísitölu fyrir `selectedTimeIso` með `indexOfTime` fyrir HVORN punkt sjálfstætt (ekki sameiginleg vísitala); finnist tíminn ekki hjá þeim punkti sýnir hann „Gögn vantar“ óháð hinum. Sameiginlega tímamerkið efst (`fjallabak-selected-hour`) kemur beint frá `selectedTimeIso`, ekki lengur af neins punkts eigin fylki — virkar því líka þegar báðir punktar eru í villu. Ný villuskilaboð fyrir `errorClass==="invalid_time_axis"`.
- `src/pages/FjallabakResearch.test.jsx` — 13 próf (frá 10): endurskrifað fyrir nýja tímamerkjasamninginn, auk þriggja nýrra H5-prófa (sentinel/off-grid-punktur blandast ekki saman við hinn punktinn; valinn tími varðveitist við A/B-skipti; möskuð `null`-rauf birtist sem strik án þess að brjóta restina af spjaldinu).
- `src/i18n/translations.fjallabakResearch.js` — ný lykill `fjallabakResearchInvalidTimeAxis` (IS/EN) fyrir H2's "skýr ás-villa".

**Óbreytt af ásettu ráði** (úr v2-mörkum): punktamanifest, `verificationBudget.js`, `manifest.js`, `plugin.js` (fyrir utan enga breytingu — miðlagið sjálft kallar `validateHourlySeries`/`fetchPointWeather` með sama API og áður, aðeins innri samningur þeirra breyttist), `vite.config.js`, `AppRoutes.jsx`, cache-retry-hegðun (C2), þýðingahleðsla (C1), „Eldri gögn“ (C3), redirect/body-limit (N4/N5) — öll þessi atriði eru úr umfangi þessarar lotu samkvæmt `approved-prompt-v2.md`.

## H1 — einn UTC-parsari, staðfest undir öðru tímabelti

Allir staðir sem þátta `hourly.time` (kjarni, `historyWindowIndices`, `indexOfTime`/`sliderTimes`/`defaultSliderTime`, `formatReykjavikHour`, hook) fara nú í gegnum `parseUtcIso`/`indexOfUtcTime`/`buildExpectedUtcHours` úr einu nýju einingunni. Engin varanleg umhverfisbreyting.

**Sjálfstæð staðfesting á að villan var raunveruleg og að lagfæringin er TZ-óháð** (ekki bara fullyrt):
```
TZ=America/New_York  Date.parse("2026-01-07T06:00") → 2026-01-07T11:00:00.000Z   (RANGT, +5h)
sjálfgefið TZ        Date.parse("2026-01-07T06:00") → 2026-01-07T06:00:00.000Z   (rétt, tilviljun)
```
(`new Date().getTimezoneOffset()` undir `TZ=America/New_York` = 300, staðfestir að umhverfisbreytan hefur raunveruleg áhrif í þessu Node-ferli — þetta er ekki falskt PASS vegna óvirks TZ.)

Allar 85 markvissar Fjallabak-prófskrár (`dev/fjallabakResearch/*`, `src/lib/fjallabakResearchPresentation.test.js`, `src/lib/fjallabakUtcTime.test.js`, `src/pages/FjallabakResearch.test.jsx`) keyrðar bæði undir sjálfgefnu TZ og undir `TZ=America/New_York` (PowerShell: `$env:TZ="America/New_York"`, keyrt, svo `Remove-Item Env:TZ`, staðfest `Test-Path Env:TZ` → `False` á eftir — engin varanleg breyting): **85/85 PASS í báðum tilvikum.** Áhrif staðfest með beinni `Date.parse`-tilraun að ofan, ekki aðeins ætlað.

## Próf — heildarniðurstaða

| Skrá | Fjöldi (v1 → v2) |
| --- | --- |
| `dev/fjallabakResearch/core.test.js` | 20 → 32 |
| `dev/fjallabakResearch/manifest.test.js` | 7 → 7 (óbreytt) |
| `dev/fjallabakResearch/verificationBudget.test.js` | 4 → 4 (óbreytt) |
| `src/lib/fjallabakResearchPresentation.test.js` | 15 → 18 |
| `src/lib/fjallabakUtcTime.test.js` | — → 11 (ný) |
| `src/pages/FjallabakResearch.test.jsx` | 10 → 13 |
| **Samtals** | 56 → **85** (nákvæmlega 85 undir báðum TZ-gildum) |

`npm run lint`: hreint. `npm run build`: tókst; D4-boolean-athugun endurtekin eftir þessa breytingu (sjá næst).

## D4 — build-aðgreining endurstaðfest eftir þessa breytingu

Sama aðferð og í v1 (`npm run build` eftir `rm -rf dist`), endurtekin núna því ný skrá (`fjallabakUtcTime.js`) bættist við module-grafið:
- Module-talning: 3054 (óbreytt frá v1 — rétt, því `fjallabakUtcTime.js` er aðeins náð í gegnum `FjallabakResearch.jsx`/hook/presentation, sem öll eru þegar á bak við `import.meta.env.DEV`-greinina).
- `grep -l "FjallabakResearch\|FjallabakMapInner\|__research/fjallabak\|fjallabakUtcTime\|parseUtcIso\|buildExpectedUtcHours" dist/assets/*.js` → **ekkert fannst** (0 executable-skrár).
- `grep -rl "__research/fjallabak\|local-artifacts\|points-manifest\|OPEN_METEO_API_KEY\|FJALLABAK_RESEARCH_VERIFY" dist/` (þ.m.t. `.map`) → **ekkert fannst** — ólíkt v1 er `fjallabakUtcTime.js` nýtt skráarheiti sem `AppRoutes.jsx` sjálft aldrei nefnir, svo það skilur ekki einu sinni eftir sig í sourcemap `sourcesContent`.

**D4 boolean: NEI** — hvorki ný né gömul research-eining, dev-API-client-kóði né manifestslóð er í keyranlegu bundle-i eða sourcemap-innihaldi sem á ekki heima þar.

## Live-sannprófun (óbreytt niðurstaða frá v1)

`OPEN_METEO_API_KEY` áfram fjarverandi í CC-ferlinu (sama boolean-aðeins athugun og í v1 og öllum fyrri #484-lotum). Raunveruleg (ekki mockuð) samþætting við `plugin.js` endurtekin eftir þessa breytingu til að staðfesta að nýja kóðaslóðin virkar rétt: `GET /weather?ids=FB-07,FB-08` → bæði `status:"key_missing"`, **0 netköll**, `.local-artifacts/ticket-507/` inniheldur áfram aðeins `points-manifest.json` (engin ný `verify-*.marker`-skrá, D2-fjárhagsáætlun ósnert, 0/2 notuð). **Live áfram NOT_TESTED/BLOCKED** — gild niðurstaða, ekki breytt af þessari lotu.

## Takmarkanir sem fylgja áfram (óbreytt frá v1, úr umfangi hér)

- C1 (þýðingahleðsla í main bundle), C2 (cache-retry í demo-ham), C3 („Eldri gögn“ ekki útfært) — öll úr umfangi v2, þegar skjalfest í `cc-report.md`/`demo-guide.md`.
- N4/N5 (response-stærðartak/redirect) — úr umfangi.
- Veðurfulltrúagildi, snjófæri, aðkoma, öryggi, lögmæti, FB-08 svæðisaðild — allt áfram UNVERIFIED/óstaðfest, óbreytt frá v1.
- Raungagnaleiðin er enn óprófuð end-to-end með raunverulegu customer-svari (N1 í fyrri result-review.md) — fyrsta eigandakeyrsla verður raunprófið.

## Næstu skref

Jonesy: `result-review-time-fix.md` (ekki búið til af CC, sjá H5). Ripley lokamat. Eigandi samþykkir sýningu og ræður Git — nýjar skrár (`dev/fjallabakResearch/*`, `src/lib/fjallabakUtcTime*`, `src/lib/fjallabakResearchPresentation*`, `src/hooks/useFjallabakResearch.js`, `src/pages/Fjallabak*`, `src/i18n/translations.fjallabakResearch.js`) og breyttar skrár (`vite.config.js`, `src/AppRoutes.jsx`, `src/i18n/translations.js`, `vitest.config.js`, `eslint.config.js`) verða að fylgja saman í einni commit-lotu, annars brotnar byggingin (`vite.config.js` flytur inn `dev/fjallabakResearch/plugin.js`).
