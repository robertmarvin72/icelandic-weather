# #513 — cc-report-fixes.md (umferð 2, C1–C3 leiðréttingar)

Þessi skýrsla er NÝ, aðskilin skrá — `cc-report.md` (umferð 1) er varðveitt ÓBREYTT sem saga, ekki þegjandi eytt eða endurskrifuð, per `approved-prompt-v2.md`'s eigin fyrirmæli.

Leiðréttingarlota samkvæmt `approved-prompt-v2.md`: þrjú sönnuð atriði úr Jonesy's `result-review.md` (C1, C2, C3) auk smávægilegra samræmingarnóta (N1–N3). **0 live veðurköll, engin lyklaleit/.env-lestur, engin breyting á production/src/api/dev/vercel/package-skrá, engin ný dependency, engin Git/Drive/GitHub-skrif, enginn commit/push/deploy.** Kóðabreytingar einskorðaðar við `docs/ai/tasks/ticket-513/research/*` og skýrslu-/líkanatexta undir `docs/ai/tasks/ticket-513/`.

## C1 — `windowSum` rangt "vænt" gildi + laus tegundaþvingun (FIXED)

**Sönnuð villa (Jonesy):** `freshSnowSummary({snowfall: 168×0.1}, tIndex=10, windowHours=96)` skilaði ranglega `status:"full"` þótt aðeins 11 af 96 umbeðnum klst. væru yfirhöfuð til í röðinni — af því `windowSum` reiknaði "vænt" gildi út frá `indices.length` (fjölda EFTIRLIFANDI/skertra indexa) í stað upprunalega umbeðins gluggastærð. Að auki slapp `true`/strengir/`NaN` inn í summuna gegnum lausan `v == null`-samanburð (`[1,"2",2]` → strengjasamtenging `"122"`).

**Lagfæring:** `windowSum(hourly, field, indices, expectedCount)` tekur nú `expectedCount` sem SÉR, EXPLICIT breytu — alltaf hið raunverulega umbeðna gluggastærð (t.d. `windowHours` sjálft), aldrei afleitt úr `indices.length`. Aðeins gildi sem standast `Number.isFinite(v)` teljast til summu/þekju — allt annað (þ.m.t. `true`, strengir, `NaN`, `Infinity`, `null`, `undefined`) er samræmt meðhöndlað sem vantandi, aldrei þvingað inn.

**Skrár breyttar:** `research/interpretation-model.mjs` (`windowSum`, `freshSnowSummary`, `hoursSinceLastSnowfall`, innri köll í `thawRefreezeSummary`), `research/interpretation-model.test.mjs` (nýtt próf `WINDOW-SUM-CORE` sem æfir `expectedCount` beint óháð `indices.length`; nákvæm C1-regression-próf: `tIndex=10,windowHours=96`→`partial,11/96`; jákvætt mótvægi: `tIndex=100,windowHours=96,allPresent`→`full`; þrjú ný próf fyrir boolean/streng/NaN-spillingu → öll `sum=3,coverage=2/3,partial`), `interpretation-model-v0.1.md` (Vísir 1: "Lágmarksþekja" og "Mótdæmi" raðir endurskrifaðar), `research-report.md` (leiðréttingarnótan efst).

**Sjálfstæð sönnun:** einangrað sandkassaafrit af v1-kóðanum (gamla buggy útgáfan, ALDREI endurskrifuð fram og til baka á working-skrána) keyrt gegn sömu inntökum staðfestir að báðar villurnar ERU til staðar í v1 og ERU horfnar í v2 — sjá `test-results.md` kafla 2.

## C2 — vindrannsóknarmörk borin saman við vitlausa tímaeiningu (FIXED)

**Sönnuð villa (Jonesy):** `windTransportContext`'s innri `band(gust)`-fall flokkaði `wind_gusts_10m` (liðinnar klukkustundar HÁMARK) gegn ISSW-2018/McClung&Schaerer-mörkum sem heimildin sjálf lýsir sem klukkustundar-MEÐALvind ("average wind speed"/"average speed") — allt önnur tímastærð. Hviða 26–27 m/s flokkaðist ranglega sem `"research_band_optimal_drifting_10_25ms"` þótt heimildin sjálf segi >25 m/s þýði "scour", ekki besta skaflamyndun.

**Lagfæring (einfaldasta leyfða leiðin, per promptsins eigin undanþágu):** ÖLL per-gildis bandflokkun fjarlægð. Fallið skilar nú `windSpeedMs`/`windGustMs` sem hreinum lýsandi gildum, auk FASTS (ekki breytilegs) strengs `windResearchBandApplied: "not_applied (temporal mismatch...)"` — sami strengur óháð inntaki, sem sannar enga falda greinarmun eftir eftir. Bókunarheimildirnar eru varðveittar eingöngu sem skjalfestur fastagagnapakki `WIND_RESEARCH_REFERENCE_MS` (manneskju-samanburður, aldrei beitt í kóða). `transportableSnowLikely` endurnefnt `recentSnowPresent` (N4 frá Jonesy: gamla nafnið ofsagði hvað raunverulega er reiknað).

**Ripley's viðbótarkrafa fylgt:** einfaldlega að skipta `wind_gusts_10m` út fyrir `wind_speed_10m` ("stundarhraði", ekki heldur staðfest klukkustundarmeðaltal) og kalla það "lagfært" var EKKI gert — hvorugt gagnasvæðið passar við heimildina, svo flokkun er fjarlægð með öllu fyrir bæði.

**Skrár breyttar:** sömu þrjár + `interpretation-model-v0.1.md` (öll Vísir 4-kaflinn endurskrifaður: staða/pseudocode/mótdæmi/dæmi/GO-PARTIAL-NO-GO), `research-report.md` (ný "Leiðrétting (C2...)" málsgrein eftir ISSW-tilvitnunum).

**Sjálfstæð sönnun:** sama einangraða sandkassaafrit staðfestir að v1-kóðinn flokkar BÆÐI gust=26 og gust=27 sem `"research_band_optimal_drifting_10_25ms"` — röng niðurstaða samkvæmt heimildinni sjálfri — og að v2-kóðinn skilar sama, föstum `windResearchBandApplied`-streng fyrir bæði gildin, sem sannar enga flokkun er eftir.

## C3 — "sunshine_duration ekki til" ofsögn (FIXED)

**Sönnuð villa (Ripley):** fyrri orðalag ("EKKI til sem klukkustundabreyta hjá Open-Meteo yfirhöfuð") var sterkara en Ripley's eigin bein lestur á sömu Open-Meteo-skjalasíðu sýndi — nafnið `sunshine_duration` ER sýnilegt í hourly-hlutans "Additional Variables"-lista, EN engin skýr hourly skilgreining/eining/tímamerking fannst í þeirri sömu töflu sem lesin var (aðeins daily/15-mín eru skjalfest þar með fullri skilgreiningu).

**Lagfæring:** orðalag leiðrétt alls staðar (model/report/test-results/data-availability) til "**óstaðfest hourly semantics/raunframboð**", ekki "ekki til"/"ekki hægt". Einnig fjarlægð sjálfmótsagnakennd "deila með 7"/"7:1 hlutfall" snjóvatnsgildis-umreikningsfullyrðing (Open-Meteo's eigin setning er innbyrðis ósamkvæm: 7cm/7=1mm skv. fyrri hlutanum en eigið dæmi segir 7cm=10mm) — stuðullinn var ALDREI notaður í neinum reikningi; aðeins ósamræmið sjálft er nú skráð, enginn "réttur" stuðull gefinn upp.

**Skrár breyttar:** `interpretation-model-v0.1.md` (Vísir 1 heimildar-röð, Vísir 3 heimildar-röð), `research-report.md` (framkvæmdarsamantekt-liður, gagnasamningstafla + málsgrein, ný "Leiðrétting (snjóvatnsgildis-stuðull...)" málsgrein), `test-results.md` (gagnaframboðstafla, `sunshine_duration`-röð).

## N1–N3 — smávægileg samræming (FIXED)

- **N1** (`circularMeanDegrees`): normalisering núna `round1(meanDeg) % 360` — rúnnar FYRST, núllstillir svo, svo nákvæmlega-360,0 verður 0,0 í stað þess að standa óbreytt. Próf hert úr lausu `<1 || >359`-prófi í strangt `assert.equal(result, 0)`.
- **N2** (gluggamerkingar): "24/48/96h" vantaði 72h — staðfest samræmt "24/48/72/96h" alls staðar sem athugað var (líkanaskjal, kóði, prompt).
- **N3** (skýjaþekjumörk + heiðarleiki um nótt-takmörkun): `thawRefreezeSummary`'s SLF-samhengismerki samræmt við sömu `<30`/`30–70`/`>70`-mörk og birtuvísirinn (með nýjum `mixed_sky_context`-millibili í stað tveggja-leiðar skiptingar án miðbils), og skýr takmörkunarathugasemd bætt við bæði kóðakommentar og líkanaskjal um að meðaltalið er EKKI bundið við næturklukkustundir sérstaklega þótt SLF-tilvitnunin sjálf fjalli sérstaklega um næturhiminn — vísvitandi EKKI byggður nýr dag/nótt-vís (ekkert nýtt hönnunarverk leyft í þessari lotu).

## Misleiðandi-PASS leiðrétting (testing-honesty, ekki töluð um sem C-númer en sönnuð af Jonesy)

v1-prófið "a non-numeric slot (unit-mismatch style corruption) is excluded, never coerced" fullyrti í raun `additionCorrupted === true` — þ.e. prófið "sannaði" sjálfa villuna sem rétta hegðun, með nafni sem fullyrti hið gagnstæða. Þetta próf er FJARLÆGT (ekki lagfært á staðnum) og skipt út fyrir heiðarleg próf sem krefjast RÉTTRAR eftir-C1 hegðunar (sjá `test-results.md` próf 10b), auk nýs, skýrt merkts `NOT_TESTED`-prófs fyrir hið raunverulega aðgreinda einingamisræmis-hugtak (próf 10c) — sú staðfesting tilheyrir production's eigin `validateHourlySeries` (`api/_lib/fjallabakResearch/core.js`), ekki þessu rannsóknarskripti.

## Prófun — ný raunkeyrsla (ekki handskrifað expected sem actual)

```
$ node docs/ai/tasks/ticket-513/research/interpretation-model.test.mjs
...
22/22 tests passed.
$ echo "EXIT_CODE=$?"
EXIT_CODE=0
```

Full úttak, einangruð fyrir/eftir-sönnun gegn v1-sandkassaafriti, og uppfærð gagnaframboðs-/sviðsmyndatafla: sjá `test-results.md` (endurskrifuð í þessari lotu — byrjar á stuttri "fyrri 16/16 er úrelt"-nótu, aldrei þegjandi eytt saga).

`npm run lint` EKKI endurkeyrt í þessari lotu (ekkert app-kóða breyttist umfram það sem þegar var staðfest hreint í umferð 1; v2-breytingar eru allar innan `docs/ai/tasks/ticket-513/*`). Full `npm test`/`npm run build` EKKI keyrt — í samræmi við promptsins eigin undanþágu ("Engin þörf á appbuild/full-suite þar sem enginn appkóði breytist").

## Afhending og mörk — staðfesting

```
$ git status --porcelain
 M docs/ai/CURRENT.md
?? docs/ai/tasks/ticket-513/
```

Engin breyting utan `docs/ai/CURRENT.md` og `docs/ai/tasks/ticket-513/`. Ekkert `.env*` lesið, enginn lykill skoðaður, ekkert live-kall, engin Git/Drive/GitHub-skrif, enginn commit/push/deploy framkvæmdur af CC.

## Óbreytt frá umferð 1 (ekki hluti af C1–C3 umfangi)

- Söguleg tilvik: áfram **NOT_DONE** — ekkert hrátt veðursvar varðveitt neins staðar í #484-sönnunargögnum.
- Heimildir sem mistókst (avalanche.ca, þrjár tilraunir) — áfram skráðar sem mistókust, ekki endurreyndar (ekki krafa í v2-prompti).
- 0 live-köll í þessari lotu líka.

## CURRENT-lífsferli

READY_FOR_CC → CC_IN_PROGRESS (sett við upphaf umferðar 2) → þessi `cc-report-fixes.md` → CC_COMPLETE (sett strax eftir). CC skrifar **ekki** `result-review-fixes.md` (Jonesy) og ekki nýjan sjálfvirkan prompt — per promptsins eigin fyrirmæli: "Stoppa eftir sýndu C1–C3 leiðréttingarnar og checks; ef þriðja umferð virðist nauðsynleg þarf stutta eigandaákvörðun, ekki nýjan sjálfvirkan prompt/review-hring."
