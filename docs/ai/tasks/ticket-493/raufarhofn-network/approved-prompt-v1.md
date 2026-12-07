# #493 — Raufarhöfn sem almennur Frá/Til-staður

2026-12-07 · Ripley/Codex. Eigandi: „Gerðu það“ eftir tillögu um Raufarhöfn. Owner-approved execution snapshot v1. Eigandi heimilar framkvæmd með „Gerðu það“ eftir tilbúið prompt; eigin yfirferð samkvæmt gildandi undantekningu. Gildandi eiganda-undantekning um framkvæmd/eigin yfirferð hér stendur þegar eigandi biður um framhald. Engin Jonesy-samþykkt búin til.

## Afhending

Tengja Raufarhöfn í báðar áttir við alla34núverandi almenna netstaði: **68nýjaráttir**. Nota fyrirliggjandi Frá/Til,kort,leiðarval,veður/færð/tilkynningar,tímasleða ogalmennarIS/ENstillingar. Vík ogaðrirnýirvalstaðir utanlotu. #493helstopinn.

## Staðfest gögn — enginn nýr vegur

Samþykkt selections.raufarhofn: **3169START**,WGS84 **66.44545468/-15.94764087**,MAP_PRODUCT_APPROVED_VIA_PROMPT. AcquisitionrawBATCH6 SHAae33e4644b94abc363514507522af5feaf3b4f9a829dce05db16f75c34800c7e staðfest;OBJECTID6009/tier-1/12vertexar. OwnerWGS84GeoJSON hefur samaendpoint á3169OBJECTID4028/tier0/5vertexar. Ekki jafna innri geómetríu þrepanna.

Punkturinn er **þegar íKópaskers-runtime**:3169v0 =3168END/v19 íliteralXY, **636149.2197974474/664463.9519105512**. SourceZ0→nativeZ:null. Region hefur49línur,39Kópaskers+10Húsavíkur. Endurnýta núverandi loadara/línur,ekki nýJSON-afrit eða endurskrifa endpoint/geometry/tier. Einnnýrlogicalraufarhofn-routepunktur við3169v0,rekjanlegtselectionRef. Enginþörf ánýjumveglegg/gagnaveitu.

Evidence/probe.mjs ogprobe-output.json staðfesta sourcehash/rawtier-1/owner/runtime,endpoint-jafngildi,16stefndringsýni og8stefndlocal-sýni viðKópasker/Húsavík. Ekki ennfull68API/forecast/UI/cache-sönnun eða staðfestakstursheimild.

## Brottfarir, aðkomur og mældir kostir

Tvær raunbrottfarir frávaldaendapunktinum:

- **south874:** um3168 tilsuðurs. Offlineprófið lokar3169 tilaðfesta þessa brottför.
- **north870:** um3169 ogMelrakkasléttu/870. Offlineprófið lokar3168.

Endurnýta þrjárraunringaðkomur úrKópaskerspakkanum,Kaldakinn3091v0,Hólasandur2483v0 ogNorðausturvegur3147END. Mældnative-tier0/tier2mót2,098331/2,312487/1,619608mm,engin snap/gagnabrú. Ekki útiloka strand85eðaMelrakkasléttu vegnafyrriútkomu annarsendapunkts.

| Frá Raufarhöfn | Boðnir mældir samplekostir, planar km |
|---|---|
| Kópasker, beinar localkeðjur |41,639 suður874/85;54,641 umMelrakkasléttu|
| Húsavík, beinar localkeðjur |130,639 suður874/85;152,066 umMelrakkasléttu|
| Akureyri |206,021 suður/Kaldakinn;227,447 norður/Kaldakinn;258,914 suður/Hólasandur;280,341 norður/Hólasandur|
| Reykjahlíð |183,714 suður/Hólasandur;205,141 norður/Hólasandur;226,057 suður/Kaldakinn;247,484 norður/Kaldakinn;262,303 suður/strand85|
| Reykjavík |576,728 suður/Kaldakinn;598,155 norður/Kaldakinn;629,622 suður/Hólasandur;651,049 norður/Hólasandur|
| Egilsstaðir |261,464 suður/strand85;320,225 norður/strand85;345,602 suður/Hólasandur|
| Seyðisfjörður |285,613 suður/strand85;344,374 norður/strand85;369,751 suður/Hólasandur|

Þetta eru samplegeometries,ekki loforðumendanleganoption-ID/fjölda ífull68matrix. Sérstaklega erstrand85innan100km tilReykjahlíðar,enKaldakinnutan100km tilEgilsstaða: einn **globalminimum+100000m** eftirfulla aðkomu/corridora samsetningu,ekki per-departure/per-approach forsíun. Stystadefault,dedup/engarendurteknarbrúnir.

## Minnsta heila innleiðing

1. Endpoint/forecast-pointmodule við3169v0,sourceId3169/objectid4028/tier0,réttWGS84,nativeZ:null ogselectionRef. Endurnýta49núverandilínur án afritunar/nýrraJSONvegagagna. Ekki breyta pilot/eldri datasetversion/AkranesJ1.
2. Einangruð Raufarhafnar-parfjölskylda/context/versions/cache. Boundedreuse úrKópaskerscomposer meðöðrum endpoint/brottfararreglum ogbeinumpörum viðKópasker/Húsavík. Lítilnauðsynleg helper-aðlögun heimil,eldriKópaskerscaller-heldursamaendpoint/context/identity. Ekki byggja almennanroutingramma. Varðveita endurnýtingu fyrirliggjandiopts innangeometry-beiðninnar,ekki endurreiknasömukostasamsetningu ívalskrefi;engin persistent/globalcache.
3. Fyrirallaheila kosti kanna báðar874/870brottfarir,allar3raunringaðkomur,núverandihringáttir/corridora ogbáðarBíldudalsaðkomur. Ein global100km-sía. Kópaskers/Húsavíkurpör nota raunbeinar localkeðjur ánskylduhringpívots. Kanna einnig gilda ring-samsetningarkosti ogsýna meðmælingu hvers vegnaþeir séu/eigi ekki boðnir,ekki útiloka útfrá ágiskun.
4. Ekki þvinga leið umvaldaKópaskers/Húsavíkur/Ólafsfjarðarendapunkta efþaðerkrókur. Punktar aðeins þarsemraunleið nærnákvæmum nativehnút. NorðlægMelrakkasléttuleið tilHúsavíkur ferumKópaskershnútinn;suðurleiðin þarfekki aðgeraþað. Sanna meðgeometry,ekkikóðaeftirleiðarheiti. Nativeonroute/tier/IDBUTUR/road68/Þröskuldavarnir ogsysturpunktaaðild Bíldudals.
5. Einnnýrlogicalpunktur,ekkiglobalpool eldri leiða. Gamlar geometryId/lengdir/pointIds óbreytt. Mæla ogsýna raunspápunktabil;gisinstrandspá stendur,enginóumbeðinmillipunktalota. NýrRaufarhafnarpunktur áekki sjálfkrafa aðfara inníeldriKópaskersleiðir íþessarilotu.
6. Geometry/data-dispatch,frontendclassification/identity/dataeligibility,staðaval ogsama-staðar-noAPIvörn. Eiginoptionnamespace ogIS/ENheiti semgreina874suðuraðkomu/Melrakkasléttu ogKaldakinn/Hólasand/Norðausturveg ásamtviðeigandicorridor/göngum. Nota stefnuhlutlaus leiðarheiti semvirka íbáðarferðaáttir. Data hafnarinvalid/óboðnum/mismatch áður enupstreamkallferút. Sami spátímiallpunkta,nýjastafærðaðskilin,retry/draft/racehegðun varðveitt.

## Sannprófun og handoff

Fyrst source/selection/runtime3169v0=3168v19,nativeZ:null,engin nývegagögn. SíðanRaufarhöfn↔Kópasker/Húsavík/Reykjahlíð/Egilsstaðir íbáðarstefnur:réttdefault/raunleiðir oggildirstrand-/Melrakkasléttukostir áeinu globalminimum.

Focused68áttir/allirboðnirkostir gegnumraungeometry-handler/frontend:rétturendi/nativepunktar/tier/IDBUTUR/slices/mót<=5mm,global100km/default/dedup/engarendurteknarbrúnir,réttIS/ENheiti/identity. Merktforecastlat/lon/elevation/series/cache/displayíbáðarstefnur/beiðnarröð;invalid/mismatch/sama-stað/no-upstream. Parameterize per-direction/beiðnarröð fremuren uppsafnaðan timeout. Afmarka hverrarprófafjölskyldu staðalista viðhennar classifier ogvarðveita nákvæmcount-assertions. Ekki hækka gömultímamörk/lækkaassertions ánkonkretrarbilunar.

Regressionúrraunvistuðummatrix:Kópasker274+fyrri1844=samtalsvænt2118;staðfestaúrskrám. EldrigeometryId/lengdir/pointIds/pilot/AkranesJ1óbreytt,enginnRaufarhafnarpunkturíeldrileiðum. Raufarhöfn var áðurunknown/unmapped-sentinel ígeometry-/staðalistaprófum;færa þau neikvæðudæmi yfir áennóinnleiddanstað,óbreyttarassertions,nýRaufarhafnarpör prófuð sérstaklega.

Lint/build ogeinloka-fullcoverage meðmaxWorkers2,engar samhliða coverage. SíðastaKópaskers-fullkeyrsla4846/4846græn;fyrri affiliate-prófsvilla ekki breytt/endurskrifuð,ekkisjálfvirkútrásíaffiliate/analytics efhún birtist aftur.

BoundedChromiumRaufarhöfn↔Kópasker360pxIS og↔Egilsstaðir1280pxEN meðraunhandlers/stubupstream:staðaval/default/boðnirkostir/réttdata/heiti,kort/veður/færð/tímasleði/víxlun/sama-stað/nooverflow. Báðar874/870brottfarir ogaustari85aðkoma prófaðar. Bíðaeftirréttudata viðvalkostaskipti. Raunstaðbundiðgeometry/data efþjónusta erígangi,aðgreintfrástubbum/production.

Skrácc-report/eiginresult-review/CURRENT/þekjuskrá. Eftirlotu36UI/35almennir;af56eru34almennir,Víkfixed,21ekkiUI;Flókalundurutan56. All-pair1260áttir/1191studd/69óstuddVíkpör,staðfestaúrraunlista. Eigandaprófun aðlokum. #493ekkilokað.

## STOP og mörk

STOP ef68réttaráttir/samþykkturendi/pointaðild ekkisannanleg úrretainedgögnum,notuðraunmót>5mm,eðaþarf snap/nýgögn/annanendpoint/dependency/breiðariroutingstefnu. Sýna nákvæmahindrun ogminnstunauðsynlegubreytingu áður enumfangstækkar. EnginETA/gagnaveita/gating/scoring/greiðslubreyting,ferja/Lágheiði/austari73/aðrirnýirvalstaðir. DrivingAccessUNVERIFIED,planarlengdir/punktspá;kortlögðleiðer ekkistaðfestakstursheimild eðaráðleggingumferð. Engincommit/stage/push/deploy/GitHubskrif.
