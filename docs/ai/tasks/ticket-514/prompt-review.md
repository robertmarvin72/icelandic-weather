# #514 — snjókomusummur með gagnaþekju

## Ripley initial prompt — umferð 1 — 2026-12-14

**Til Jonesy-review, ekki keyrsluprompt.** Eigandi samþykkti að gera þetta sér innleiðingarskref eftir #513; Ripley stofnaði https://github.com/robertmarvin72/icelandic-weather/issues/514. Markmið: lítil lokuð samantekt24/48/72/96h snjókomu fyrir valda A/B-punkta úr **þegar sóttum** gögnum. Ekkert nýtt API/input/veðurkall.

### Lesa og staðfesta fyrst

AGENTS/CLAUDE/docs/ai/README/CURRENT; #513 interpretation-model-v0.1, result-review-fixes lokamat (GO fyrir sums með þekju; ekki púður), rannsóknarpróf sem dæmi (ekki importa docs/research í production). #513 customer-probe PASS er framboðspróf3annarra breyta, ekki heimild til að bæta þeim í app. Lesa FjallabakResearch.jsx/tests, disclosure/comparison/history mynstur, useFjallabakResearch, presentation/UTChelpers, translations.fjallabakResearch.js, server core gagnasamning read-only. Staðfesta app-gagnaleið fyrir skrif, ekki snerta server eða shared forecast data.

Núverandi: síða er public lazy route með10punkta, valiðpar/results og selectedTimeIso; 168UTC hourly slot og snowfall cm/undanfarandi-klst-summa, fetchedAt/anchor perpunkt. Compare-first, hitaferlar sýnilegir, kort/hourly/about lokað. Owner-confirmed prod/mobile frá #512. #513 rannsóknarscript hafði clip/expected/type galla sem voru leiðréttir: ekki færa index-only pseudocode í app óbreytt.

### 1. Lítill hreinn helper, timestamps fremur en array-index

Nýr local client-helper (t.d. src/lib/fjallabakSnowfall.js) eða viðeigandi existing presentation-helper ef það einfaldar; próf samhliða. Nota núverandi parseUtcIso til UTC-túlkunar, engar dependencies/backend imports. Fyrir H=24,48,72,96 og hourly T eru vænt endingartímamerki **T−(H−1)h … T**. Þetta telur H heila tímabil (T−Hh,T], þar sem snowfall viðt lýsir (t−1h,t]. Gildi á T−Hh er **ekki** með, áT er með, engin gildi eftirT.

Reikna expectedH áður en gögn skoðuð; map/lookup eftir UTC timestamp og skylda gilt numeric finite >=0 snowfall, unit nákvæmlega cm. Boolean/string/NaN/Infinity/negative/null/undefined/missing timestamp teljast ekki valid og aldrei0. Null er ekki snjókomuleysi. Rétt gild0 telst valid og full-gluggi0cm er leyfilegur.

Ógilt/off-hour T eða óparsandi/duplicate/nonhour/nonmonotonic timeaxis sem gerir röð tvíræða → unknown með skýrri ástæðu, engin dubbað summa/last-value-wins. Einföld missing-hour gap í annars gildri sorted uniquehourly röð → partial með raun/expected og engu skálduðu sloti. Engin endursmíði server validator, aðeins það sem helper þarf til réttrar útreikningar. Wrong/missing unit →unknown, ekki cm-fullyrðing. TIndex10/96h með11tiltækum →valid11/expected96 partial, ekki full. T utan afhents safns: telja vænta slots, ekki „næsti“ index; helper ekki búa til nærstætt T.

Return perglugga: windowHours, validHours, expectedHours, status(full/partial/unknown), sumCm **aðeins full annars null**, containsForecast eða samsvarandi heiðarleg metadata. Summa reiknuð af raw cm án millinámundunar; sýna1aukastaf í UI. Partialsubtotal ekki birt (spara útskýringu). Unknown við0valid, annars partial nema100%valid. Engin timeframe configurable options.

### 2. Saga/spá og núverandi state

Miða glugga við **selectedTimeIso**, ekki now/session anchor/history-index; báðir punktar sama T með eigin gögnum. Sóttími er fasta per-point fetchedAt; aldrei kalla allt 'liðna96h' efT er í framtíð. Einfaldasta texti: „Líkanreiknuð snjókoma í gluggum sem enda á völdum tíma“ og merkja „Inniheldur spá“ þegar endatími gilt tímabils er eftir síðustu heiluUTC-klst við raunverulegan fetchedAt. Þetta merkir gagnauppruna, ekki forecast-accuracy. FetchedAt vantar/ógilt → uppruni óstaðfestur, ekki false fullyrðing „aðeins saga“. Eldri hluti er MODEL_PAST/líkanreiknaður, ekki mældur snjór. Full þekja ≠öll96h eru fortíð eða gæði staðfest.

Stale per-point áfram sýnilegt með upprunalegum fetchedAt eins og nú; samantektin felur ekki stale-fyrirvara. Loading/error/key_missing/absent result → engar fyrri-pars summur undir nýju ID, heldur hleðsla/ótiltækt/gögn vantar. A/B swap/third-point val/timeflakk halda núverandi vörn; **ekki breyta hook/state/cache í þessari lotu**. Ef read-only audit sýnir að small UI-only masking þarf til að forðast gamla undir nýjum haus, sýna það í report innan þessa scope, ekki víkka fetch-architecture.

### 3. Ein samantekt, lokað sjálfgefið

Endurnýta núverandi Disclosure á rannsóknarsíðunni: **„Skoða snjókomusummur“ / „View snowfall totals“**, beint eftir núverandi ComparisonTable og fyrir hitaferla. Lokað sjálfgefið, enginn nýr toggle/windowselector/route. Opna sýnir fjórar gluggaraðir með skýrum A/B/ID hausum og cm við gildi. Sama einfaldur samanburður á síma/tölvu, engin horizontal page overflow. Valinn tími áfram sýnilegur í aðalsýn.

Per cell: full gildi t.d.1,2cm og þekja24/24klst.; partial „Gögn vantar — 20/24klst.“ (ekkert subtotal); unknown „Gögn ekki tiltæk — 0/24klst.“ eða skýr eininga-/ásvilla, ekki false0. Reuse translations allar nýjar setningar IS/EN, texti skýr og stuttur, ljós/dökk. FB/area-unverified og núverandi research takmörkun helst við punktana. Einn stuttur texti: líkanreiknuð snjókoma er ekki snjódýpt, púður eða staðfest snjófæri. Engin ný öryggisviðvörun, stig/litir/best-point conclusion.

### 4. Markviss sönnun

- Helper: allar4summur úr mismunandi synthetic gildum, exact left/right edge, dagamörk UTC og offsetless/Z, T framtíð, T nálægt upphafi11/96, missing timestamp, null/type/negative/unit, validzero, duplicate/offhour/invalidaxis, allmissing. Native runtime test ekki nauðsynlegt fyrir client-only helper, nota repo Vitest. Ein meaningful nonUTC prófun ef ný dagsetningarregla er notuð; annars núverandi UTChelper tests standa.
- UI: lokað default/opna/keyboard, fjórarraðir báðirID og tungumál, breytaT uppfærir báðar, swap rétt og nýttpar heldurupplýsingumréttum, partial/unknown/error/stale sýnileg. Opna/loka/tímaval útreikningar senda **0aukafetch** (stub contract lesið úr hook fyrst). Engin ten-point forsókn.
- Eitt létt synthetic browser check á phone/desktop, IS/EN og opnum state til að sjá texta/þekju/breidd, stubb fyrirgoto og engin provider eða OSM köll. Reuse #512-scriptmynstur, nýtt framework ekki heimilt. Raunflísar/landfræðilegafulltrúagæði ekki hluti sums-prófunar.
- Keyra focusedhelper/page/presentation/UTC tests sem breyting snertir, lint/build. Build má innihalda researchUI eins og nú, en engin server-key/auth/private manifest/ele/rawGPX. Ekki endurkeyra fullsvítu eða raunveðurpróf til að sannareikning á gögnunum þegar focused checks standast.

### Afhending og mörk

`cc-report.md`: breyttarskrár/hversvegna, exacttests/result, UX-sönnun eða óprófað, coverage/forecast-regla og handvirkur eigandaprófunarlisti (open totals, selectedT, A/B swap, mobile). Jonesy á result-review. CC READY_FOR_CC→CC_IN_PROGRESS→cc-report→CC_COMPLETE.

Heimilar breytingar aðeins client-helper/tests, FjallabakResearch.jsx/tests, i18n-þýðingar og ticket-514 evidence/docs. Núverandi server/points/API/cache/hook/auth/gating/scoring/geislun/vindátt óbreytt, engin dependency/schema. Engin núllfylling/snjódýptar-eða-vatnsgildisconversion, ný hlutverkGPS eða færisályktanir, nýjar þjónustur/productioncalls, stage/commit/push/deploy/GitHub/Drive skrif. Fyrri #513 prófmarker1/1 notaður, ekki snerta. Script/rannsóknarkóði undir docs ekki imported í client. STOP við sýnda nauðsyn utan scope, annars klára þessa fjórar-raða MVP-samantekt og hætta þegar hún virkar og markviss checks standast.

---

## Jonesy review v1 — 2026-12-14

Hlutverk: Jonesy (tæknilegur peer review á prompt). Ekkert innleitt eða keyrt af mér: engin veðurköll, engin lyklaleit/.env-opnun, engin Git/Drive/GitHub-aðgerð, `CURRENT.md` ósnert. Ég las `FjallabakResearch.jsx`, `useFjallabakResearch.js`, `fjallabakResearchPresentation.js`, `fjallabakUtcTime.js`, `api/fjallabak-research.js` og `core.js` og bar saman við promptið.

### Niðurstaða: **APPROVED** — engin skilyrði; athugasemdir N1–N5

Promptið er afmarkað og samræmist kóðanum:

- **Gluggaskilgreiningin er rétt.** `snowfall` á slot *t* er summa yfir (t−1h, t]; H slot `T−(H−1)h … T` ná því nákvæmlega yfir (T−Hh, T]. „Vænt H áður en gögn eru skoðuð“ og coverage = gild/vænt er sama lexía og C1 úr #513 (ekki telja bara eftirlifandi index).
- **Gagnaleiðin ber verkið.** Client fær nú þegar `hourly.time` (kanónísk UTC-strengir, nákvæmlega 168 eftir server-vörn), `hourly.snowfall` (ógild gildi og eininga-mismatch þegar maskað í `null`), `hourlyUnits.snowfall`, `fetchedAt` og `anchor` per punkt (`projectPointResult`). Því er krafan „unit nákvæmlega `cm`, annars unknown“ framkvæmanleg og engin server-/hook-breyting þarf.
- **Slider byrjar við „nú“.** `sliderTimes` skilar aðeins tímum ≥ anchor, svo valinn T liggur í raun á bilinu anchor…anchor+72 klst. Prompt vísar réttilega til `selectedTimeIso` og aldrei til „now“-heuristic. Ás-leitun eftir tímastimpli (`indexOfTime`, ekki index) og „T utan safns → unknown“ dekkar líka tilvik þar sem gögn punkts eru úr eldra snapshot (`weatherById` heldur eldri niðurstöðum eftir id) en slider-ásinn er nýr.
- **Mörk og öryggi:** 0 auka-fetch (stub-contract lesið úr hook fyrst), ekkert partial subtotal, ekkert núllfylling, ekkert „púður/snjódýpt/snjófæri“, ekkert nýtt API/provider/hook/cache. Þetta er einmitt sá GO („summur með þekju“) sem #513 skilaði.

### Athugasemdir (ekki skilyrði)

- **N1. Lítil summa sýnist sem „0,0 cm“.** Open-Meteo gefur snowfall með 0,01 cm upplausn; full-gluggi með t.d. 0,04 cm yrði sýndur sem „0,0 cm“ við 1 aukastaf og lítur út eins og *engin snjókoma* — rangt og villandi í nákvæmlega þessu samhengi. Ódýr regla: ef `0 < sumCm < 0,05` sýna „< 0,1 cm“ (IS/EN), annars `toFixed(1)`; raunveruleg 0 áfram „0,0 cm“. Eitt próf.
- **N2. `containsForecast` er eins fyrir alla fjóra glugga.** Allir enda á sama T, svo boolean-merkið er sameiginlegt; hlutfallið er það sem er upplýsandi (T = nú+48 klst. gerir 24/48 h gluggana *alla* spá, 96 h gluggann blandaðan). Annaðhvort *eitt* merki fyrir kortið/diskinn eða — jafn ódýrt — `forecastHours` (fjöldi klst. í glugganum eftir síðustu heilu klst. við sókn) svo textinn geti sagt „þar af spá: 48/96 klst.“. Ekki skylda.
- **N3. Einn viðmiðunartími fyrir spá-reglu A og B.** `fetchedAt` er tekið per punkt við lok sóknar. Ef A og B eru sótt sitt hvorum megin við heila klst. (t.d. 11:59:59 / 12:00:01) gæti „Inniheldur spá“ orðið ólíkt hjá A og B fyrir sama T úr *sama* snapshot (anchor er sameiginlegur). Einfaldast: nota `anchor` snapshotsins (sama gildi og slider notar fyrir „nú“) eða lægra `fetchedAt` beggja sem sameiginlegt viðmið, og sýna `fetchedAt` óbreytt eins og nú. Aðeins jaðartilvik; eitt próf dugar.
- **N4. Ná-upphaf-tilvikið (T = index 10, 96 h → 11/96) er ekki ná­nlegt í UI** þar sem slider byrjar við anchor (index ≥ 96). Haldið því sem helper-einingaprófi (það er rétt vörn), en það þarf ekki UI-próf. Raunhæft partial í UI kemur frá `null` (maskað) slotum, svo prófið „vantar-klst. í miðjum glugga → partial, ekkert subtotal“ er það sem skiptir máli á síðunni.
- **N5. Tímabelti.** Helper-pruf ættu að keyra undir `TZ=UTC`, `America/New_York`, `Asia/Tokyo` (ég geri það í result-review); notið `parseUtcIso` eingöngu og aldrei `new Date(str)` á strengjum án `Z` — það er sama varúð og í #507.

### Næsta skref

Ripley gefur út approved-prompt (N1 og N3 helst inn; N2/N4/N5 eftir vild) og setur READY_FOR_CC. Ég skrifa `result-review.md` þegar CC skilar: ég keyri helper og síðu-próf í jsdom-harness undir þremur tímabeltum, mutation-prófa gluggamörkin og athuga raunverulegt Chromium (sími/tölva) á opnum disk.
