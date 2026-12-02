# #493 — Raunhæfir Hringvegsvalkostir: 100 km regla

Ripley, 2026-12-01. PROMPT_REVIEW, ekki framkvæmdarheimild. Eigandi bað að halda áfram eftir samþykkta Rauðavatn↔Búðardalur-lotu. Næsta afmarkaða verk er 100km-reglan; Jonesy yfirfer áður en approved prompt er gefið út.

## Samþykkt regla og markmið

Eigandi samþykkti og heimilaði skráningu í #493 hinn1.des: bjóða lengri Hringvegsleið aðeins ef hún er að hámarki100km lengri en sú styttri. Styttri er sjálfgefin, nákvæmlega100km innan marka. Reykjavík→Selfoss á ekki að bjóða langa hringinn um landið. Regla: lengthLongM - lengthShortM <= 100000, nota óafrúnnuð gild samanburðarhæf núverandi lengthM, ekki display-km, loftlínu, ETA, öryggis-/veðurskor. Valbreyting við lokun er aldrei sjálfvirk hjáleið.

Heimild eigandakröfu: https://github.com/robertmarvin72/icelandic-weather/issues/493, kafli „Eigandaákvörðun 1. desember 2026: Raunhæfir valkostir um Hringveginn“. Full reglan er endursögð hér svo engin ný netrannsókn sé nauðsynleg.

## Read-only fyrst og mörk

Lestu AGENTS.md, docs/ai/README.md og CURRENT, síðan núverandi geometry/data/route-option samning. Staðfestu diff og varðveittu eigandabreytingar. Byrja í api/winter-route-geometry.js, api/_lib/winterRoute/{ringOptionGeometry.js,ringOptionsRoute.js}, api/winter-route-data.js, src/pages/WinterRoute.jsx og src/lib/winterRouteGeometryResponse.js. Finndu alla valkostanotendur og caching/identity áður en skrifað er.

Kóðalestur Ripley: aðeins Rauðavatn↔Selfoss og Rauðavatn↔Hella hafa south/north option-samning; Egilsstaðir/Seyðisfjörður eru nú generic einleiðarpör. Þessi lota **síar þegar studda hringvalkosti**, býr ekki til nýja hringvalkosti, nýja leið eða aukna þekju. Mögulegt +~50km á Egilsstaðaáætlun Jonesy úr fyrri lotu er UNKNOWN, ekki heimild til nýs valkosts. Snæfellsnes/Ísafjörður/önnur pör standa í #493 en eru ekki innleidd hér.

## Minnsta heila framkvæmd

1. Endurnýtanleg lítil hrein valkostaregla á núverandi composed niðurstöðum: aðeins studdir valkostir með gildri finite nonnegative heildarlengd eru samanburðarhæfir. Styttri sjálfgefin; við jafna lengd halda stöðugri núverandi tie-reglu. Báðir í boði ef mismunur <=100000m, annars aðeins sá styttri. Ekki breyta compose/slices/punktum/vegkafla-geómetríu eða eyða undirliggjandi skilgreiningum. Ein regla notuð af geometry og data, ekki tvö ósamræmanleg afrit. Enginn almennur policy/config-rammi.
2. Geometry-svar sýnir aðeins boðna valkosti. Ef einn er í boði þarf ekki radio/flipa fyrir val milli hringátta; valinn auðkenni/identity haldast rétt svo data fái raunverulegan valkost. Ekki fela valkost í UI en leyfa eldri beiðni að velja hann í hljóði. Sjálfgefin beiðni án option velur styttri; explicit option sem er yfir100km-mörkum er hafnað með skýrum stöðugum reason (t.d. option_outside_distance_limit), ekki hljóðlega skipt í styttri. Ógilt option helst viðeigandi validation-villa. Óþekkt/ógild lengd gerir ekki langan kost sjálfgefið gjaldgengan: skrá gagnagat og skila skýrri höfnun ef ekki er hægt að staðfesta styttra valið; ekki búa til lengdir. Ef aðeins einn composition-kostur er studdur, má bjóða hann sem eina studda leið, án loforðs um samanburð við óstudda kostinn.
3. Data-handler samþykkir sömu valkosti samkvæmt sömu reglu **fyrir upstream-sókn**, þar með talin bein option=north slóð. Höfnun á útilokuðum kosti veldur0 upstream-köllum. Núverandi geometryId/selectedOption/datasetVersion/policyVersion samræmi, cache/single-flight/race halda. Ef option-policy version þarf breytingu, endurnýta núverandi version-mynstur og prófa að eldri cache blandist ekki nýrri reglu; ekki endursmíða caching.
4. UI/eldri tenglar: sýna skýr IS/EN-skilaboð um að áður valinn kostur sé utan100km-markanna, með núverandi leið til að sýna sjálfgefna styttri leið (eða einni einfaldri aðgerð ef engin er til). Ekki sýna gömul veður/færð sem nýju leiðina; ekki auto-switch vegna lokana eða gagnabilunar. Eftir skipti á staðapari eða invalid option þarf viðeigandi applied/draft/retry að vera rétt. Halda millistaðaheitum þegar tveir gjaldgengir kostir eru í boði. Öll ný copy í i18n, IS/EN; engin sértæk Reykjavík/Selfoss-harðkóðun á mörkum.

## Focused próf

- Hrein regla: munur99999m og100000m => báðir;100001m => aðeins styttri. Öfug röð inntaks, jafnar lengdir, ógild/vantar lengd og einn unsupported kostur. Jákvætt innan-marka tilvik má vera lítill synthetic prófafixture; ekki fullyrða að það sé raunvalkostur á generic-pari.
- Raungeometry bæði Rauðavatn↔Selfoss og Rauðavatn↔Hella, báðar áttir: endurmæla núverandi south/north-lengdir, skila aðeins gjaldgengum kosti, sjálfgefið styttri. Explicit útilokað option skilar skýrri höfnun, ekki annarri geometry undir sama identity. Báðir innan marka með rauncomposed fixture eða hreinregluprófi; ekki nýtt runtime-par fyrir prófið.
- Data-contract með stub upstream: sömu mörk/höfnun,0köll þegar option hafnað, rétt selectedOption/geometryId fyrir leyfðan kost; sama spátímaval, föst forecast-input/færðarregla óbreytt. Component-próf á einum/tveimur boðnum kostum og á gömlum útilokuðum valkosti með skýrri endurheimt; race eða gömul gögn ekki falin.
- Núverandi pair-/identity-parity fyrir option/generic/region/bridge og stöðutölur óbreyttar (ekki telja falda option sem nýja óstudda staðaparsátt). Regression á nýju bridge-pari og a.m.k. núverandi generic/region-pari. Uppfæra eldri langhring-væntingar aðeins vegna heimilaðrar reglubreytingar, ekki veikja ótengd próf.
- Ein lítil raunvafra-STUB athugun með fixtures úr raungeometry/data-handlerum, engin lifandi veður/Vegagerð/tiles:360IS og1280EN. Reykjavík→Selfoss: einn kostur, styttri gögn rétt; gömul explicit north-beiðni fær skýr skilaboð og löglega endurheimt; bakátt virkar. Tímasleði/kort haldast í núverandi flæði. Vista lítil script/JSON og fá screenshots í ring-option-limit/evidence, skrá raunverulega assertion/gagnasókn; engar sjálfvirkar mutations vinnuskráa. Ekki nýtt myndafylki á landinu.
- Ný rule/geometry/data/framenda-próf og viðeigandi ring-option/parity/bridge-regression; lint snertar skrár og build einu sinni. Ekki fullsuite/mutation-herferð/óumbeðna CI-viðgerð. NOT_TESTED raun200%/touch/SR ef óprófað.

## Afhending og STOP

cc-report.md skráir nákvæm boðin/heft option og lengdir fyrir núverandi pör/áttir, hvaða protocol/identity-reitir breyttust og hvers vegna, próf/vafrasönnun/köll. Skýrt: reglan virk á núverandi supported options; engin ný Egilsstaðir/Seyðisfjörður hringvalkostasmíð og engin Snæfellsnes- eða Ísafjarðarstækkun í þessari lotu.

Ef read-only audit sýnir að lágmarksreglan þarf ný route-gögn/leiðaþjónustu eða almenna samningsendursmíði, ljúka óháðum gagnlegum athugunum og STOP með nákvæmri hindrun/minnstu lausn áður en umfang vex. Nýjar dependencies/gagnaveitur/netrannsókn/ETA/gating/scoring óheimil. Engin breyting á veðurútreikningi/shared forecast-inputum, #492 útliti eða landsmarkmiði56staða. Optional polish ekki blocker.

CURRENT READY_FOR_CC -> CC_IN_PROGRESS -> CC_COMPLETE með cc-report og stoppa fyrir Jonesy/Ripley. Enginn commit/push/deploy/GitHub-write/issue-close. #493 áfram opinn; þriðja review-umferð sama deliverable þarf eigandaval samkvæmt README.

## Jonesy-review

Bíður fyrstu yfirferðar. Meta minnstu samræmdu end-to-end síun núverandi valkosta, ekki gera nýjar leiðir að skilyrði þessarar lotu.

---

## Jonesy review — umferð 1 (2026-12-01)

**Niðurstaða: SAMÞYKKJANLEGT með 5 bindandi viðbótum (R1–R5).** Umfangið er rétt: ein hrein regla, ein sameiginleg notkun í geometry og data, engin ný leið. Tvö atriði í prompti eru þó ósamrýmanleg núverandi kóða og CC myndi annars rekast á þau: **data-resolverinn samsetur í dag aðeins þann valkost sem beðið er um** (R2) og **frontend-flokkunin skilar `ERROR`/almennu „engin leið“ áður en hún nær sértæka skilaboðinu** sem promptið krefst (R3). Auk þess er forsendan „báðir kostir í boði“ **aldrei sönn á raungögnum** (R1) — sem er í lagi, en prófin og skýrslan mega ekki gefa annað í skyn.

**Merking.** *Sandbox (mitt):* las `ring-option-limit/prompt-review.md`, `CURRENT.md`, valkostagreinina í `api/winter-route-geometry.js` (línur ~1211–1280) og data-handlerinn (`option`-gæsla og dispatch), `ringOptionsRoute.js` (`resolveRingOptionGeometry`, `ringOptionCacheKey`), `ringOptionGeometry.js`, valkosta-UI og `runRequest`/`handleSelectOption` í `WinterRoute.jsx` og `classifyWinterRouteGeometryResponse`; **mældi** raunverulegar south/north-lengdir fyrir alla fjóra pör-átta með `composeSouthOption`/`composeNorthOption`/`resolveRingOptionGeometry` á varðveittum gögnum í afriti (ekkert skrifað í repo, engin net-köll). *Ekki gert:* engin próf/lint/build keyrð; las ekki issue #493 né `AGENTS.md` (regla tekin úr prompti); ekki lifandi gögn; ekkert sjónrænt mat. Tölur eru **mínar mælingar til samanburðar**, CC mælir sjálfur og skráir frávik.

### R1 — Á raungögnum er norðurvalkosturinn **alltaf** utan marka (mælt); „báðir í boði“ er aðeins synthetic
| Par/átt | south (m) | north (m) | munur |
|---|---|---|---|
| Rauðavatn→Selfoss | 44 984,770 | 1 236 038,322 | 1 191,05 km |
| Selfoss→Rauðavatn | 45 101,810 | 1 236 223,992 | 1 191,12 km |
| Rauðavatn→Hella | 80 681,312 | 1 200 394,651 | 1 119,71 km |
| Hella→Rauðavatn | 80 747,987 | 1 200 533,828 | 1 119,79 km |

Allir fjórir hafa `geometry_only` á báðum kostum og munurinn er ~11–12× mörkin, svo engin jaðaráhætta. Afleiðing: reglan **fjarlægir norðurkostinn af öllum núverandi option-pörum** og tveggja-kosta greinin (radio, `via` per kost, valskipti) er aðeins keyranleg með synthetic prófafixture — eins og promptið segir. Binda: (a) `cc-report` skráir þessar lengdir (CC mælir sjálfur) og **segir berum orðum** að „báðir í boði“ var aðeins prófað synthetic; (b) lengdir eru bornar saman **per umbeðna átt** (south er stefnubundið: 44 984,77 vs 45 101,81 m), óafrúnnaðar, ekki canonical; (c) reglan er **eitt nefnt fasti** (t.d. `RING_OPTION_MAX_EXTRA_LENGTH_M = 100000`) á einum stað í bakenda; framendinn endurreiknar hana aldrei, heldur les `options` úr svarinu; (d) skýrslan kallar ekki 100 km regluna „innleidda“ fyrir Egilsstaði/Seyðisfjörð (þar er enginn valkostur til að sía; +~50 km er enn UNKNOWN).

### R2 — Ein sameiginleg regla krefst þess að **data-resolverinn samsetji báða kosti** (í dag gerir hann það ekki)
`resolveRingOptionGeometry(from, to, option)` velur `composeSouthOption` eða `composeNorthOption` eftir beiðni og samsetur **aðeins þann kost** (mælt: `option = null` gefur `invalid_option`). Geometry-handlerinn samsetur báða og velur sjálfgefið með innbyggðri rökfræði (`southOk && northOk ? … : …`). Reglan „munur ≤ 100 000 m“ þarf báðar lengdir á báðum stöðum. Binda: **ein hrein hjálparfall í `ringOptionGeometry.js`** (þar sem `compose*Option` búa nú þegar og báðir notendur flytja inn) sem tekur `(from, to, dataset)` og skilar `{ offered: [...], default, byOption: { south:{status,lengthM,excludedReason?}, north:{…} } }`; geometry-handler (bæði `options[]` og sjálfgefið val) og data-resolver nota **bara þetta** — innbyggða sjálfgefna valið í geometry-handlernum er fjarlægt, ekki afritað. Reglutafla (prófuð): báðir `geometry_only` með endanlega ≥0 lengd → bera saman (jafnt → núverandi tie-regla `south ≤ north ? south`; munur ≤ 100 000 → báðir; annars aðeins styttri); aðeins annar studdur → hann einn; engin lengd/NaN/Infinity/neikvæð → kosturinn **ekki gjaldgengur** (aldrei „langur sjálfgefinn“); enginn gjaldgengur → núverandi `unsupported`-hegðun. Mörk prófuð á 99 999 / 100 000 / 100 001 með raunverulegum föllum og öfugri röð inntaks.

### R3 — Höfnun á útilokuðum kosti: nákvæm svarlögun og **frumflokkunin þarf að breytast**
Í `classifyWinterRouteGeometryResponse` kemur skilyrðið `applied.option != null && payload.selectedOption !== applied.option → ERROR` **á undan** `unsupported → NO_ROUTE`. Höfnunarsvar með `status: "unsupported"` og án `selectedOption`-echo (rökrétt, því enginn kostur er valinn) yrði því flokkað sem **almenn villa**, og jafnvel með echo sem almennt „engin leið“ — hvorugt er sértæku skilaboðin/endurheimtin úr lið 4. Binda:
1. Geometry: `200 { status:"unsupported", reason:"option_outside_distance_limit", requestedOption, options: <boðnir>, defaultOption }` (nöfn mega vera önnur, en **ekki** `selectedOption` = útilokaði kosturinn og ekki önnur geometry undir sama identity). Ógilt `option` (hvorki south né north) er áfram `400 invalid_option`; `north` er gilt gildi sem er **hafnað vegna reglu**, ekki sem ógilt.
2. Frontend: nýr afmarkaður outcome (eða `reason`-grein) sem er athugaður **á undan** echo-gæslunni og á undan almennu NO_ROUTE, aðeins fyrir þetta `reason` á option-pari; allar aðrar `unsupported`-leiðir og echo-gæsla óbreyttar (prófa að eldri villutilvik skili sama og áður).
3. Data: sama regla **áður en geometryId er borið saman og áður en cache/upstream** — beiðni með `option=north` og **gildu north-`geometryId`** úr gömlu geometry-svari skal fá regluhöfnun (`400` með `reason`, núverandi `unsupported`-form) en hvorki `geometry_mismatch` né gögn. 0 upstream-köll sönnuð með teljara á stubbuðum `fetch`. Data heldur áfram að krefjast `option` fyrir ring-option-pör (óbreytt `400 invalid_option` ef vantar); UI sendir áfram `selectedOption` úr geometry-svari.

### R4 — UI og „gamlir tenglar“: raunveruleg uppspretta er afmörkuð; endurheimt = ein aðgerð
Í `WinterRoute.jsx` kemur `option` aðeins úr `handleSelectOption` (radio) og endursendingu á `applied.option`; ég fann **enga** URL-/localStorage-varðveislu á `option`. Útilokaður `north` getur því aðeins borist frá (i) opinni flipa/applied-stöðu yfir deploy (retry sendir `north`) eða (ii) beinum API-notendum. Binda: skilaboðin (IS/EN í i18n) sýnd aðeins fyrir R3-outcome, með **einni aðgerð** „Sýna styttri leið“ sem keyrir `runRequest(from, to, null)` (sjálfgefna styttri leið) og skiptir applied/draft rétt; engin sjálfvirk skipti, engin gömul veður/færð undir nýju vali (núverandi generation/key-gæsla og að data sé aðeins sótt eftir `geometry_only` haldast). Radiogroup er þegar falinn þegar `options.length ≤ 1` (`winterRouteHasSelectableOptions`), svo UI-breyting fyrir einn kost er óþörf; staðfesta að `selectedOption` sé enn echo-að og `via` birtist úr eina kostinum. Engin ný ónotuð rökfræði.

### R5 — Núverandi próf og snapshot, `policyVersion`, vafrasönnun
1. `north` kemur fyrir í 41/24/25/7 línum í `winter-route-geometry.test.js`/`winter-route-data.test.js`/`WinterRoute.test.jsx`/`winterRouteGeometryResponse.test.js`, og 503 P5(b) snapshot-prófið ber saman **báða** kosti í `options[]` og `option=north`-svör. Binda: **sögulega snapshot-skráin er ekki endurskrifuð**; `south`-afbrigði eru borin saman með skjalfestri projection á `options` (aðeins south-færsla), `north`-afbrigði eru færð yfir í (a) óbreytt compose-stigs viðmið (`composeNorthOption`: `geometryId d0e0996e7500b868364007e1cad20046`, ≈1 236 038,3 m) og (b) ný höfnunarpróf. `cc-report` telur **hverja** breytta væntingu upp (próf, gamalt, nýtt, ástæða „heimiluð reglubreyting“) og staðfestir að ótengd próf voru ekki veikt.
2. `policyVersion`: ég sé ekki þörf á hækkun (south-`geometryId` og data-svar breytast ekki; norður-cache verður óaðgengilegt því höfnun kemur **á undan** cache; data-svar ber ekki `options`). Þetta er lestur, ekki mutation-prófað — CC ákveður og skráir; hækki hann, prófa að eldri cache blandist ekki.
3. Vafra-STUB: vista **raunverulegar assertion í `results.json`** (ekki aðeins fyrirsagnir): enginn radiogroup, `via` til staðar, gömul `north`-endursending sýnir sértæku skilaboðin, endurheimtarsmellur skilar south-gögnum með réttu `selectedOption`, bakátt, **smellur á tímasleða skráður (`clicked: true`) með óbreyttum beiðnafjölda**, og kort opnað ef „kort“ er fullyrt. Skjáskot ná heildarsíðu á báðum stærðum. (Lærdómur úr bridge-lotunni: `results.json` sannaði þá aðeins fyrirsagnir.)

### Það sem stenst óbreytt
Reglan á núverandi composed lengdum, ekki loftlínu/ETA/öryggisskor; engin sjálfvirk hjáleið; engin ný option/leið/Snæfellsnes/Ísafjörður; ein sameiginleg regla; engar nýjar dependencies/gagnaveitur; STOP-skilyrði; `bridge`-par og núverandi identity-gerðir óbreyttar (regression); ekki fullsuite/mutation-herferð; enginn commit/push/GitHub; #493 opið.

### Mörk
Mínar tölur eru planar mælingar á varðveittum gögnum, ekki akstursvegalengdir. Ég keyrði engin próf né vafra, las ekki issue #493, og mat ekki raunveruleg UI-skilaboð (engin ný copy til yfirferðar enn).

**Næst:** Ripley gefur út `approved-prompt-v1.md` með R1–R5 (orðrétt eða með afmörkuðum frávikum og ástæðu); engin önnur review-umferð nema eigandi biður um það.

---

## Ripley — viðgerðarlota v2 til Jonesy-review, 2026-12-01

REVISE fyrsta result-review samþykkt: reglan er rétt í mældum rauntilvikum, en skyldupróf á mörkum eru ekki vistuð. Þessi viðbót er eina næsta framkvæmdartillagan; grunnprompt/approved-v1 eru saga, ekki fyrirmæli um að endurtaka alla fyrri vinnu. Ekki framkvæmd fyrr en Jonesy samþykkir og Ripley gefur út approved-prompt-v2 með CURRENT READY_FOR_CC.

### Afmarkað umfang

1. Lestu README/CURRENT, approved-v1 og nýjustu Jonesy/Ripley niðurstöður í result-review.md. Staðfestu núverandi diff og hvað vantar. Ekki álykta hvers vegna prófin vantaði; skrá það sem hægt er að staðfesta. Ekki breyta runtime-reglu/helper/composition eða gömlum snapshots nema focused-prófin sýni raunverulegan galla innan þegar samþykktrar100km-reglu.
2. Bættu lítilli parametrískri töflu við raunverulega repo-prófaskrá fyrir decideRingOptionOffer: munur99999m og100000m gefur báða kosti,100001m aðeins styttri; south styttri og north styttri; jafnt velur south; null/undefined/NaN/Infinity/neikvæð lengd í hvorum kosti er aldrei gjaldgeng; báðir ógildir gefa offered tómt. Zero er gild nonnegative lengd. Prófa raunverulegt exportað fall, óafrúnnað og án afritaðrar reglu í prófinu. Tilvikum/fjölda í skýrslu skal fylgja raunverulega vistuð próf, ekki ætlaður fjöldi.
3. Bættu við einni lítilli synthetic backend-samningssviðsmynd með tveimur boðnum kostum, bæði geometry og data fyrir gilt option=north innan100km. Endurnýta núverandi dataset-loader mock/synthetic geometry mynstur; ekki ný real-world leið, ekki tilbúið south-data merkt north. Svara með raunhandlerum/resolver og stubbuðu upstream í data. Staðfesta gjaldgengan selectedOption/geometryId og að höfnunarvörn blokki hann ekki. Ef fixture krefst umfangsmikillar nýrrar uppsetningar, nota þrengsta núverandi mock-mynstur og skrá mörkin; ekki þróa nýtt test-framework. Núverandi0upstream við útilokað north heldur áfram grænt.
4. Leiðréttu aðeins winterRouteOptionOutsideLimitNotice í IS/EN: halda skýringu um meira en100km en fjarlægja setninguna sem segist sýna styttri leiðina sjálfkrafa. Tillaga: IS „Lengri leiðin um Hringveginn er meira en 100 km lengri en styttri leiðin og er því ekki í boði fyrir þessa tvo staði. Veldu styttri leiðina hér að neðan.“ EN „The longer route around the Ring Road is more than 100 km longer than the shorter route and isn’t offered for these places. Choose the shorter route below.“ Existing button/handler óbreytt. Nýtt eða aðlagað targeted copy/endurheimtarpróf staðfestir boð um aðgerð og ekkert loforð um automatic switch á báðum tungumálum.
5. Dagsett cc-report viðbót dregur til baka fyrri fullyrðingu um8tilbúin mörkapróf í repo á tíma fyrri afhendingar, án þess að yfirskrifa sögu eða finna upp orsök. Skrá raunverulegar nýjar prófanir/skipanir/fjölda og að both-offered sé synthetic, ekki raunpar. Leiðrétta nýjan notendatexta, ekki segjast hafa keyrt vafra aftur ef það var ekki gert.

### Sannprófun og STOP

Keyra nýju reglu-/synthetic-handlerprófin ásamt ringOptionGeometry/ringOptionsRoute, báðum geometry/data-handler-skrám og viðeigandi frontend outcome/endurheimtarprófum. Lint snertar skrár. Engin fullsuite/mutation-herferð, ný vaframyndalota eða build nauðsynlegt fyrir aðeins próf+copy. Ný próf eiga með beinum expected-gildum að verja <= mörkin, jafntefli og invalid lengdir; ekki krefjast nýrrar mutation-umferðar til að sanna það aftur. Fyrri Jonesy black-box sönnun stendur sem eignuð heimild.

Engin ný dependency/gagnaveita/veituköll/geómetría/leiðaþekja/URL-virkni/gating/scoring. Snæfellsnes/Ísafjörður og nýir Egilsstaðir/Seyðisfjörður valkostir utan umfangs. Ef próf sýna þörf fyrir breiðari breytingu: STOP með nákvæmum galla og minnstu lausn. Optional N4–N7-herðing skapar ekki ný verk. Enginn commit/push/deploy/GitHub-write/issue-close. CURRENT CC_IN_PROGRESS við upphaf samþykktrar v2-keyrslu og CC_COMPLETE eftir cc-report. #493 opið. Þriðji review-hringur krefst eigandacheckpoint samkvæmt README.

Jonesy: meta þessa þröngu N1/N3 viðgerð, ekki nýja almenna regluúttekt.

## Eigandaleiðrétting — 2026-12-01

Eigandi skýrði eftir fyrra result-review að100km-reglan á við almennt um báðar hringáttir, óháð staðapari eða ferðastefnu; Reykjavík↔Egilsstaðir, Seyðisfjörður↔Selfoss og Akureyri↔Hella nefnd. „Um hálfhring“ lýsir dæmunum, ekki nýtt töluskilyrði. Ripley viðurkenndi að afmörkun við gömlu Selfoss/Hella-valkostina væri of þröng. Eigandi: „ok gerðu það“, með áframhaldandi skýringum. Óframkvæmd N1/N3-v2-tillaga hér að ofan er leyst af hólmi með scope-review.md. N1/N3 fylgja enn í leiðréttri lotu; approved-v1 immutable saga, ekki endurkeyra. CURRENT bendir nú á scope-review.md í PROMPT_REVIEW.
