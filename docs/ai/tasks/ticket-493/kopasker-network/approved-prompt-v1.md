# #493 — Kópasker sem almennur Frá/Til-staður

2026-12-07 · Ripley/Codex. Eigandi: „Gerðu það“ eftir tillögu um Kópasker. Owner-approved execution snapshot v1. Eigandi heimilar framkvæmd með „Haltu áfram“ eftir tilbúið prompt; eigin yfirferð samkvæmt gildandi undantekningu. Gildandi eiganda-undantekning um framkvæmd og eigin yfirferð hér stendur þegar eigandi biður um framhald. Engin Jonesy-samþykkt er búin til.

## Afhending

Tengja Kópasker í báðar áttir við alla 33 núverandi almenna netstaði: **66 nýjar áttir**. Nota fyrirliggjandi Frá/Til, kort, leiðarval, veður/færð/tilkynningar, tímasleða og almennar IS/EN-stillingar. Vík og aðrir nýir valstaðir utan lotu. #493 helst opinn.

## Staðfest gögn

Samþykkt selections.kopasker: **8674 START**, WGS84 **66.30152838/-16.44081709**, MAP_PRODUCT_APPROVED_VIA_PROMPT. Acquisition raw-BATCH-7.json SHA35ea82930bf346e67f88da4dfeab5318cfb2228379d00787d7adf4dd02984c6c staðfest; OBJECTID5335/tier-1/5vertexar. Owner WGS84GeoJSON hefur sama endpoint á8674 OBJECTID3759/tier0/3vertexar. Ekki jafna innri geómetríu þrepanna.

NativeXY **614814.1598484402/647447.7818656634**. 8674START = **3706END/v26 (OBJECTID4352)** = **2443START/v0**, literalXY-jafngildi. Einn logicalkopasker-route veðurpunktur má nota raun3706END sem framsetningu samþykkta8674START-punktsins, meðselectionRef og upprunasönnun. SourceZ0 er óþekkt → **nativeZ:null**. Ekki færa punktinn að8674END/bæjarmiðju eða bæta við tilbúnumzero-leg.

Evidence/probe.mjs ogprobe-output.json sanna sourcehash, tier/OBJECTID-mun, endpoint-jafngildi,16stefnd ring-sýni og tvær staðbundnar leiðir tilHúsavíkur. Ekki enn66áttaAPI/forecast/UI/cache-sönnun eða staðfest akstursheimild.

## Raunhæfir kostir — stærri retained keðja en í síðustu lotu

Kópasker hefur tvo raunverulega brottfararleggi frá sama samþykkta punktinum:

- Suður um3706 ogNorðausturveg85.
- Norður um2443/870 yfirMelrakkasléttu, síðan874 að85. Ekki sleppa þessum kosti sjálfkrafa: hann er innan100km marka í mældum tilvikum.

Fyrsta afmarkaða85/87/870-könnun sýndi norðurleiðina disconnected. Nákvæm owner-tenging2444END=3169END á874 fannst í sömu varðveittu gögnunum og leysir það. Engin snap/gagnabrú eða ný gagnaveita. Endanleg probe notar85/87/870/874 og báðar brottfarir.

Þrjú raunmót við núverandi tier2Hringveg, eins og í fyrri Húsavíkur-könnun:

| Aðkoma | Localpunktur | Ringpunktar | Mældur mismunur |
|---|---|---|---:|
| Kaldakinn |3091v0|3391v2=2607v0|2,098331mm|
| Hólasandur |2483v0|1909v0=3079v3|2,312487mm|
| Norðausturvegur/Vopnafjarðarheiði |3147END/v21|3264v3=3190v0|1,619608mm|

Þriðja aðkoman var réttilega utan100km fyrirHúsavík/Reykjahlíð; **fyrir Kópasker er hún hins vegar stysta mælda leiðin tilEgilsstaða/Seyðisfjarðar** og þarf að vera inni. Ekki afrita útilokun úr fyrri lotum.

| Frá Kópaskeri | Boðnir mældir heildarkostir, planar km |
|---|---|
| Húsavík, bein staðbundin keðja |97,425 suður;185,281 umMelrakkasléttu|
| Akureyri |172,806 suður/Kaldakinn;225,700 suður/Hólasandur;260,662 norður/Kaldakinn|
| Reykjahlíð |150,500 suður/Hólasandur;192,843 suður/Kaldakinn;238,355 norður/Hólasandur|
| Reykjavík |543,514 suður/Kaldakinn;596,408 suður/Hólasandur;631,370 norður/Kaldakinn|
| Egilsstaðir |265,584 suður/Norðausturvegur;312,388 suður/Hólasandur;316,105 norður/Norðausturvegur;354,731 suður/Kaldakinn|
| Seyðisfjörður |289,732;336,537;340,254;378,880 með sömu aðkomum|

Þetta eru sample-geometries, ekki loforð um lokaoption-ID/heildar66matrix. TilHúsavíkur eru tvær staðbundnar leiðir sannaðar; í innleiðingu þarf einnig að kanna allar gildar samsetningar án lykkja áður en endanlegur notendalisti er frystur. Ekki þvinga Húsavíkurparið út áHringveg og til baka eða um annan bæjarendapunkt.

## Minnsta heila innleiðing

1. Reproducible offlinebygging úr varðveittuownerGeoJSON. Samkvæmt núverandi sex brottför/ringmóta-keðjum ogbeinuHúsavíkurleiðunum þarf **49tier0línur samtals:39nýjar og10endurnýttar úrHúsavíkurpakkanum**. Nákvæm requiredIds/newIds/reusedHusavikIds íprobe-output.json#retainedPackage. Geyma aðeins nýju39 ínýjum pakka og sameina við gamla10 íloadara/context; ekki afrita gömlu pakkana eða breyta pilot/eldriJSON/datasetversion. 8674bæjarstubbur þarf ekki íruntime aðeins tilaðgeyma samaendahnút;3706END er sannanleg framsetning. Engin ný veita/dependency.
2. Einangruð Kópaskers-parfjölskylda/context/versions/cache. Endurnýta bounded retained-ring/composition hjálparföll með litlum nauðsynlegum aðlögunum fyrirAkureyri/Varmahlíð/Sauðárkrók/Reykjahlíð og82/göngleiðir tilDalvíkur/Ólafsfjarðar/Siglufjarðar. Sérstök bein local-samsetning tilHúsavíkur, ánskylduhringpívots. Ekki búa til almennanroutingramma.
3. Meta báðar870brottfarir og allar þrjár raunringaðkomur. Fyrir hverja fulla raunhæfa aðkomu kanna allar núverandi ringáttir/corridora og báðarBíldudalsaðkomur. **Eitt globalminimum+100000m á fullar samsetningar**, ekki per-departure/per-approach forsíun. Stystaheild default,dedup/engarendurteknarbrúnir. RéttHúsavíkurpunktur aðeins þegar raunleið nær samþykkta3092/3093hnútnum;ekki afþví aðleið sé kölluð „umHúsavík“. Ólafsfjarðarendpoint ekki skyldukrókur.
4. Einn nýrlogicalKópaskerspunktur,nativeZ:null,rekjanlegtselectionRef/rawtier-1 ogowner-tengingin. Nativeonroute/tier/IDBUTUR/road68/Þröskuldavarnir og réttBíldudalssysturpunktaaðild. Gamlar geometryId/lengdir/pointIds óbreytt, nýrpunktur ekki íglobalpool eldri leiða. **Mæla og birta raunveruleg spápunktabil**, sem geta verið stærri á nýju strand-/Melrakkasléttuleggjunum. Ekki fullyrða þétta veðurþekju eða bæta við óumbeðnum millipunktapakka til að fela götin.
5. Geometry/data-dispatch,frontendclassification/identity/dataeligibility,staðaval ogsama-staðar-noAPIvörn. Eigin optionnamespace ogIS/ENheiti greina suðurleið/Melrakkasléttu ogKaldakinn/Hólasand/Norðausturveg ásamt raunföstu corridor/göngum eftirþörf. Engin „öruggari/styttri“ fullyrðing nema raunlengd réttlæti styttri. Data hafnarinvalid/óboðnum/mismatch áður enupstreamkallferút. Sami spátími allra punkta,nýjasta færð aðskilin, núverandiretry/draft/racehegðun endurnýtt.

## Sannprófun og handoff

Fyrst source/selection/endpoint-alias,nativeZ:null,39nýju/10gömlu línurnar og báðar870/874keðjur með öllumnotuðum raunmótum<=5mm. SíðanKópasker↔Húsavík/Akureyri/Reykjahlíð/Egilsstaðir íbáðarstefnur: réttdefault/fjöldi/raunleið, sérstaklega gildurstrandkostur tilEgilsstaða ogMelrakkasléttukostur innan100km.

Focused66áttir/allirboðnirkostir gegnumraungeometry-handler/frontend: rétturendi/nativepunktar/tier/IDBUTUR/slices/mót<=5mm,global100km/default/dedup/engarendurteknarbrúnir,réttIS/ENheiti/identity. Merktforecastlat/lon/elevation/series/cache/display íbáðarstefnur/beiðnarröð;invalid/mismatch/sama-stað/no-upstream. Parameterize per-direction/beiðnarröð fremurenuppsafnaðtimeout. Afmarka gamlarprófafjölskyldur viðþeirra classifier ogvarðveita nákvæmcount-assertions;ekkihækka gömultímamörk eða lækkaassertions ánkonkretrarbilunar.

Regression úrraunvistuðummatrix:Reykjahlíð100+fyrri1744=samtalsvænt1844;staðfestaúrskrám. EldrigeometryId/lengdir/pointIds/pilot/AkranesJ1óbreytt,enginnKópaskerspunkturíeldrileiðum. Kópasker var áður notað sem „genuinely unmapped“ sentinel ígömlu geometry-prófi og semunknownstaður ístaðalistaprófi; færa slíkneikvæðdæmi yfir áennóinnleiddanstað meðsömuassertions, enprófa nýjuKópaskerspörin ínýjufjölskyldunni.

Lint/build ogeinloka-fullcoverage meðmaxWorkers2,engar samhliða coverage-keyrslur. Fyrri Reykjahlíðar-fullkeyrsla var4749/4750 vegnaóbreyttsaffiliate-prófs(observerundefined),4/4PASSmeðcoverageeinangrað. Ekki fullyrða aðsúsvítahafi veriðgræn eða sjálfkrafa endurvinna affiliate/analytics innanþessarar lotu; aðgreina óskylda bilun ef hún kemur aftur.

BoundedChromiumKópasker↔Húsavík360pxIS og↔Egilsstaðir1280pxEN meðraunhandlers/stubupstream: staðaval/default/boðnirkostir/réttdata/heiti,kort/veður/færð/tímasleði/víxlun/sama-stað/nooverflow. Prófa bæði870brottfarir ogrétta austari85aðkomu. Bíðaeftirréttudata viðvalkostaskipti. Raunstaðbundiðgeometry/data ef fyrirliggjandiþjónusta erígangi,aðgreintfrástubbum/production.

Skrácc-report/eiginresult-review/CURRENT/þekjuskrá. Eftirlotu35UI/34almennir;af56eru33almennir,Víkfixed,22ekkiUI;Flókalundurutan56. All-pair1190áttir/1123studd/67óstuddVíkpör,staðfestaúrraunlista. Eigandaprófun aðlokum. #493ekkilokað.

## STOP og mörk

STOP ef66réttaráttir/samþykkturendi/pointaðild eru ekkisannanleg úrretainedgögnum,notuðraunmót>5mm,eðaþarf snap/nýgögn/annanendpoint/dependency/breiðariroutingstefnu. Sýna nákvæmahindrun ogminnstunauðsynlegubreytingu áðurenumfangstækkar. EnginETA/gagnaveita/gating/scoring/greiðslubreyting,ferja/Lágheiði/austari73/aðrirnýirvalstaðir. DrivingAccessUNVERIFIED ogpunktspá:kortlögð leið er ekki staðfestakstursheimild,eða ráðlegging um aðfara hana. Engincommit/stage/push/deploy/GitHubskrif.
