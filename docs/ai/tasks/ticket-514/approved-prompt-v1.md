# #514 — snjókomusummur með gagnaþekju

## Samþykkt keyrsluprompt v1 — 2026-12-14

**Jonesy APPROVED umferð 1 án skilyrða. Keyra aðeins með CURRENT READY_FOR_CC og vísun hingað.** Eigandi samþykkti að gera þetta sér innleiðingarskref eftir #513; Ripley stofnaði https://github.com/robertmarvin72/icelandic-weather/issues/514. Markmið: lítil lokuð samantekt24/48/72/96h snjókomu fyrir valda A/B-punkta úr **þegar sóttum** gögnum. Ekkert nýtt API/input/veðurkall.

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

## Skýringar úr Jonesy-review N1–N5

- **N1 — lítil jákvæð snjókoma:** ekki birta jákvæða full-summu sem0,0cm eftir námundun. Ef 0<sumCm<0.05 sýna „<0,1 cm“/„<0.1 cm“ með þýðinga-/format-mynstri; raun0 áfram0,0cm/0.0cm. Annars1aukastafur. Bæta regression fyrir0,04cm og raun0; þetta breytir ekki rawútreikningi/þekju.
- **N2 — engin þörf á forecastHours kerfi:** halda einföldu containsForecast/source-unknown merki samkvæmt grunnprompti, ekki bæta nýjum mælikvarða eða sértakki við. Merkið má vera eitt perpunkt í samantekt fremur en fjórfalt endurtekið, svo lengi sem skýrt er við hvorn það á.
- **N3 — viðmið er áfram eigin sóttími punkts:** ekki breyta fetchedAt/anchor eða samræma cache. FetchedAt getur verið mismunandi við heila klst. og fyrra snapshot getur lifað í weatherById; sameiginlegt nýtt anchor má ekki ranglega færa gömul gögn úr spá í liðna sögu. Halda merkinu scoped við punkt/per-source viðmið sem grunnpromptið skilgreinir, með uppruna-óstaðfest ef það vantar. Þetta er ekki fullyrðing um útgáfutíma líkans. Heiðarlegur mismunur tveggja fetchedAt er leyfilegur; ekki nýtt backend/freshness-kerfi til að jafna merkin. Prófa að11:59:59 og12:00:01 séu rétt túlkuð samkvæmt þessari skráðu reglu.
- **N4 — helper-edge vs raunhæft UI:**11/96 nálægt upphafi nægir sem helper-próf, UI partial með null í miðjum glugga og engu subtotal. Ekki smíða slider-tímaflakk aftur fyrir anchor til að prófa þetta.
- **N5 — UTC:** nýr helper notar parseUtcIso; meaningful tests keyrð í UTC og a.m.k. einu nonUTC-TZ með child-process/per-command TZ, án þess að breyta varanlegu kerfistímabelti. Jonesy getur endurprófað fleiri TZ. Engin raw Date.parse/new Date(str) á offsetlausum gögnum.

Engin breyting á approved umfangi/heimildum: client presentation og focused tests aðeins,0 provider-köll, enginn key/.env/Git/Drive/GitHub/deployment aðgangur. CC á cc-report, Jonesy á result-review og CURRENT transitions samkvæmt docs/ai/README.
