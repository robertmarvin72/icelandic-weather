# #507 — tímaás / A-B-samstilling / gildissvið (v2) — Jonesy result-review

## Jonesy result-review v2 (time-fix) — 2026-12-13

**Niðurstaða: PASS.** Allar fjórar sýndu villurnar (axis-brot sem ok, gildi utan sviðs sem ok, sami index á A og B, host-local tímaþáttun) eru lagfærðar og ég staðfesti það sjálfur. Engin krafa um nýja CC-lotu. **Live customer-veður er áfram NOT_TESTED/BLOCKED, 0 sendingar** (lykill ekki í CC-ferli) — óbreytt gild niðurstaða.

Read-only rýni. Ég las `approved-prompt-v2.md`, `cc-report-time-fix.md`, `core.js`, `fjallabakUtcTime.js`, `fjallabakResearchPresentation.js`, hook, síðu, þýðingar, demo-guide og prófaskrár. Ég sendi ekkert veðurkall, opnaði engan lykil/`.env` og snerti hvorki `CURRENT.md`, Git, Drive né GitHub.

### Hvað ég staðfesti sjálfur
- **Prófin (endurkeyrð óháð CC):** í sandkassa-afriti keyrði ég hreinu skrárnar (`core.test.js` 32, `fjallabakResearchPresentation.test.js` 18, `fjallabakUtcTime.test.js` 11) með vitest undir `TZ=UTC`, `America/New_York` og `Asia/Tokyo`: **61/61 PASS í öllum þremur.** Síðuprófin (13, React/jsdom) og `manifest`/`verificationBudget` (7+4) keyrði ég **ekki** (repo/`node_modules` eru ekki hjá mér); ég les síðuprófin og tek talningu CC til gagns.
- **H1 (einn UTC-parsari):** öll þáttun á `hourly.time` í kjarna, `historyWindowIndices`, framsetningu og hook fer um `parseUtcIso`/`indexOfUtcTime`/`buildExpectedUtcHours`. Mín fyrri villa er leiðrétt með mælingu: sama gagnasett og anchor `2026-12-13T10:00Z` gefur nú 96 raufar og síðustu rauf `10:00Z` undir UTC **og** New York (áður raufar 6–101, síðasta 05:00). Ekki fleiri hrein `Date.parse` á tímamerki án offsets í Fjallabak-kóða.
- **H2 (strangur ás):** `validateHourlySeries` ber `hourly.time` (eftir canonical UTC-normalization) saman við nákvæman 168-lista úr anchor og krefst `utc_offset_seconds === 0` (vantar/null/`"0"`/3600 → `utc_offset_mismatch`). Mínar prófanir: færsla um 1 klst. → `axis_mismatch`; ás sem fæst úr beiðni eftir UTC-miðnætti miðað við anchor → `axis_mismatch` (fellur lokað, ekki þögul færsla); `+00:00`-stafsetning sama augnabliks samþykkt (í samræmi við samræmingu Ripley). Í `fetchPointWeather`: B með offset 3600 → `{status:"error", errorClass:"invalid_time_axis"}`, A óbreyttur `ok` með 168 raufum og fyrstu rauf `2026-12-09T00:00:00.000Z`.
- **H3 (tímamerki, ekki index):** hook geymir `selectedTimeIso`, sleðinn kemur úr `buildExpectedUtcHours(anchor)` (óháð svörum), `WeatherCardBody` finnur eigin index með `indexOfTime` fyrir hvorn punkt og sýnir „Gögn vantar“ ef tíminn finnst ekki (engin nálgun); A/B-skipti snerta ekki `selectedTimeIso`; sameiginlega tímalínan notar valda tímamerkið beint. Saga/tafla leitar eftir eigin tímamerkjum punktsins.
- **H4 (gildissvið, mín prófun):** `cloud_cover` 100 samþykkt, 100.5 → ein rauf maskuð (`null`); neikvæður hiti samþykktur; `is_day` bool → öll breytan maskuð; strengur `"5"` sem hiti → breytan maskuð; `null` í snowfall → ein rauf maskuð; `rain` með 167 gildi → öll breytan maskuð; einingar `km/h` fyrir vind, `"x"` og **vantandi lykill** fyrir `is_day` (vænt `""`) → breytan maskuð (ekki þögult samþykki). `coverage.ok=false` þegar eitthvað er maskað; masking er aldrei klippt/núllfyllt.
- **D4 endurstaðfest á nýju byggingunni** (`dist/assets/index-DmH6LHRX.js` og `.map`, gerð eftir síðustu kóðabreytingu): engin `FjallabakResearch*`/`FjallabakMapInner*` chunk; 0 hit fyrir `__research`, `points-manifest`, `local-artifacts`, `OPEN_METEO_API_KEY`, `FJALLABAK_RESEARCH`, `buildExpectedUtcHours`, `parseUtcIso`, `fjallabakUtcTime`, `validateHourlySeries`; sourcemap `sources` með „jallabak“ er aðeins `translations.fjallabakResearch.js`; `FjallabakResearch` kemur einu sinni í `.map` (slóðarstrengur í `AppRoutes.jsx` sourcesContent, leyft skv. D4). Þýðingartextinn er áfram í main bundle (C1, óbreytt, utan umfangs).
- **Mörk virt:** `plugin.js` (mtime óbreyttur frá v1) og cache-hegðun eru óbreytt skv. mínum lestri; skýrsla CC segir einnig `verificationBudget.js`, `manifest.js`, `vite.config.js` og `AppRoutes.jsx` óbreytt (ég bar mtime ekki saman á þeim); engin ný dependency, engin ný customer-beiðni. Demo-guide skjalar nú þegar „stöðva með Ctrl+C og ræsa `npm run dev` aftur eftir tímabundna villu“ (línur 43–45), sem nær einnig yfir `invalid_time_axis`.

### Athugasemdir (engin krefst nýrrar lotu)
- **N1 — Talningarmisræmi í skýrslu.** Taflan skráir `fjallabakResearchPresentation.test.js` sem 17, en skráin hefur 18 próf (32+7+4+18+11+13 = **85**, eins og samtalan segir; línurnar leggjast saman í 84). Samtalan er rétt, aðeins ein tala í töflunni.
- **N2 — Ströng krafa um `utc_offset_seconds`.** Ef customer-svar skilar ekki þessu rótarsviði fellur allur punkturinn með „ógild tímaröð“. #484-prófanirnar gerðu ráð fyrir offset 0, svo þetta ætti að standast, en það er **óprófað gegn raunverulegu customer-svari í viðmótinu**; fyrsta eigandakeyrsla skerst úr.
- **N3 — Tímaglugga-villa festist.** Ás sem rennur yfir UTC-miðnætti gagnvart frozen anchor gefur `invalid_time_axis`, og villusvör eru geymd út líftíma dev-ferilsins (C2, óbreytt). Endurræsing lagar það (demo-guide). Mjög ólíkleg í reynd (anchor og beiðni verða til með millisekúndna millibili).
- **N4 — Gagnatvítekning í svari.** `coverage` inniheldur `maskedHourly`, sem tvöfaldar stærð JSON-svars frá dev-þjóni. Skaðlaust í loopback-demo.
- **N5 — Gamalt komment.** Kommentið í `createWeatherCache` um „retry“ er enn villandi (C2); ekki snert, utan umfangs.
- **N6 — Maskað gildi sést sem „—“** án sérstaks „hlutagagna“-borða; fullnægir „gap, ekki núll“ en eigandi sér ekki af útliti hvort um maskað gildi eða vantandi gildi er að ræða. Ásættanlegt fyrir MVP.
- **N7 — CURRENT.** CC uppfærði lífsferilinn skv. samræmingu Ripley; ég hef ekki farið yfir `CURRENT.md` og snerti það ekki.

### Hvað þetta segir og segir ekki
- **Segir:** tímaás, A/B-samstilling og gildissvið eru nú rétt og TZ-óháð í kóða, sönnuð með hreinum prófum og eigin prófunum; production-bygging inniheldur áfram engin rannsóknar-/miðlags-/manifest-/lykilgögn.
- **Segir ekki:** að raun-customer-gögn birtist rétt í viðmótinu (óprófað, N2), né neitt um nákvæmni/veðurfulltrúagæði, snjófæri, aðkomu, öryggi eða hvort FB-08 sé innan Fjallabaks. Ekkert GO fyrir opinbera útgáfu; #484 áfram PARTIAL.

### Handoff
Ripley: skrá PASS fyrir v2 time-fix með live NOT_TESTED og N1 sem skýrsluleiðréttingu; eigandi ákveður sýningu. Eigandi keyrir demo-guide í eigin skel (lykill aðeins þar) — væntanlegt: bæði spjöld með gögnum, sameiginlegur tími, 96 raðir í sögu, FB-08 með fyrirvara; ef „ógild tímaröð“ birtist: endurræsa `npm run dev`. Git er í höndum eiganda; nýjar skrár (`src/lib/fjallabakUtcTime*`, `dev/fjallabakResearch/*`, o.fl.) verða að fylgja saman í commit, annars brotnar Vercel-bygging (`vite.config.js` flytur inn plugin). Ekkert stage/commit/push/deploy af minni hálfu.


## Ripley lokamat v2 — 2026-12-13

**PASS fyrir afmarkaða leiðréttingu og offline-smíðaða innri frumgerð. CURRENT CLOSED fyrir þessa afhendingu.** Jonesy PASS samþykkt; engin ný CC-/review-lota. Raun-customer-gögn í þessu viðmóti eru enn NOT_TESTED/BLOCKED vegna lykilskorts í agent-ferli; það er ekki merkt live-PASS eða eigandasamþykkt sýning. GitHub #507 er ekki lokað.

Lesið v2-approved prompt í fyrri handoff, núverandi CURRENT/report/review og breytta UTC-/validation-leið. Sjálfstætt endurkeyrði Ripley allar sex markvissar Fjallabak-prófskrár undir TZ=America/New_York í child-process með afriti env; **85/85 PASS**, móðurferli/system TZ óbreytt. Þetta nær yfir React/jsdom-síðupróf, tímaás, ranges/units, A/B og UTC-parser. Engin raunhnit/lykill/netkall notuð. N1 leiðrétt í skýrslu: presentation 18, samtals 85 (29 fleiri en v1).

Allar fjórar sýndu villurnar eru leystar innan samþykkts MVP: UTC-independent þáttun, væntur 168-tímaás og offset0, val eftir sameiginlegu tímamerki með per-point lookup, maskun ógildra gilda/eininga og heiðarleg coverage. Lint/build/D4 byggingarsönnun áfram eignuð CC og sjálfstæðum byggingarlestri Jonesy, ekki endurkeyrt af Ripley hér; ný raunvafraskoðun ekki framkvæmd (jsdom var samþykkt v2-sannprófun).

N2–N7 eru takmarkanir/optional atriði, ekki ný MVP-verkefni. C1–C3 í demo-guide/skýrslu fylgja áfram: þýðingartexti í main bundle, session-cache geymir villur, sjálfvirk OlderData-merking ekki útfærð. Sýna fetched_at og endurræsa eiganda-dev fyrir ferska sýningu samkvæmt leiðbeiningum; ekki endurstilla agent-verification-merki. Einkamanifest helst utan Git.

Næsta skref eiganda er að ræsa samkvæmt demo-guide í eigin PowerShell-skel og athuga tvö raunveðurspjöld, sameiginlegan tíma, 96h sögu og sýnilegan FB-08-fyrirvara. Það er raunprófun, ekki ný kóðasmíðarlota. Engin live-köll/secret-sókn/Git/Drive/GitHub-skrif hér. #484 PARTIAL, #507 áfram innri frumgerð án opinberrar útgáfu eða sjálfvirkrar GitHub-lokunar.
