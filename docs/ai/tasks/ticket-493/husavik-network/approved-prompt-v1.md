# #493 — Húsavík sem almennur Frá/Til-staður

2026-12-07 · Ripley/Codex · Eigandi: „Gerðu það“ eftir tillögu um Húsavík. Owner-approved execution snapshot v1. Eigandi heimilar framkvæmd með „Gerðu það“ eftir tilbúið prompt; eigin yfirferð samkvæmt gildandi undantekningu. Gildandi eiganda-undantekning heimilar framkvæmd/eigin yfirferð hér þegar eigandi biður um framhald. Engin Jonesy-samþykkt búin til.

## Afhending og umfang

Tengja Húsavík í báðar áttir við alla31núverandi almenna netstaði:62nýjaráttir. Fyrirliggjandi Frá/Til er UI-inngangurinn. Endurnýta kort, leiðarval, veður/færð/tilkynningar, tímasleða ogalmennarIS/ENstillingar. Vík ogaðrirnýirvalstaðir utanlotu. #493helstopinn.

## Staðfest gögn

Samþykkt selections.husavik:3092START viðKringlumýri,66.03234853/-17.34984614,MAP_PRODUCT_APPROVED_VIA_PROMPT. AcquisitionrawBATCH6 SHAae33e4644b94abc363514507522af5feaf3b4f9a829dce05db16f75c34800c7e staðfest; OBJECTID5058/tier-1/25vertexar. OwnerWGS84GeoJSON hefur3092 OBJECTID3419/tier0/9vertexa,samaendpoint. Ekki kalla innri geómetríu þrepanna sömu. NativeX574827.1801499414/Y616080.2014150918; sourceZ0→nativeZ:null.

Owner3093END (OBJECTID3420,tier0) hefur nákvæmlega samaWGS84/nativeXY og3092START. Fyrirliggjandi runtime hefur ekki þessa Húsavíkurkeðju. Minnsti staðbundni tier0pakki notar tíu varðveittar línur á85/87, án nýrrar gagnaveitu:

- Kaldakinn/85:3093,2586,2587,2588,3091. Húsavík→3091START43.924,913m.
- Hólasandur/87:3093,2620,2603,2622,2641,2483. Húsavík→2483START49.200,341m.
- Sameiginleg3093 geymd aðeins einu sinni. Nota3093END sem nativeonroute-framsetningu samþykkta3092STARTpunktsins, með rekjanlegu selectionRef ogliteralXY-jafngildi; ekki nýttvöruval. Enginþörf á3092norðurlegg íruntime aðeins tilaðgeymaendahnútinn.
- Fyrri raunmót:3091v0→ring3391v2=2607v0,2,098331mm;2483v0→ring1909v0=3079v3,2,312487mm. Varðveita mismunandi nákvæmnisþrep, enginsnap/endurgerðpilot-lína.

Evidence/probe.mjs ogprobe-output.json staðfesta sourcehash/selection/endapunkt,tier-mun,allar3raun85/87tengingar viðring og14stefndring-sýni. Ekki ennfull62API/forecast/UI-sönnun eða akstursheimild.

## Mældir valkostir og100km

FráHúsavík,planarkm:

| Til | Stysta | Annar innan100km |
|---|---:|---:|
| Akureyri |75,381 umKaldakinn|128,275 umHólasand|
| Reykjavík |446,089 umKaldakinn/Holtavörðuheiði|498,983 umHólasand/Holtavörðuheiði|
| Selfoss |491,071 umKaldakinn|543,965 umHólasand|
| Hella |526,768 umKaldakinn|579,661 umHólasand|
| Egilsstaðir |214,963 umHólasand|257,306 umKaldakinn|
| Seyðisfjörður |239,112 umHólasand|281,455 umKaldakinn|
| Varmahlíð |166,205 umKaldakinn|219,099 umHólasand|

Báðar nálægu aðkomurnar geta því verið boðnar; default fer eftiráfangastað. Ekki festa alltaf85eða87 semdefault. Þetta er ekki ný leiðaregla: ein globalstystaheild ogaðrir aðgreindirkostir<=100000m lengri, yfirbáðar aðkomur,hringáttir/corridorar ogBíldudalsaðkomur. Ekki sía per-approach áðurenglobalminimum er fundið.

Þriðja retained85-strandkeðjan nær274,059km að3147END→ring3264v3=3190v0. Mót1,619608mm. Sýnapróf gefa354,584km tilEgilsstaða,139,621km yfir stystuHólasandsleið; sama139,621km viðbót tilSeyðisfjarðar og362,991km eða meira tilvestari/syðri sýnanna. Því ekki boðin ímældum tilvikum. Sannreyna aðsama útilokun standi fyrir hina núverandiendana áður en10línu-runtimepakki er frystur. Ef strandkostur reynist innan100km ínúverandi62áttum: STOP ogsýna nákvæmahindrun/minnstunauðsynlegubreytingu áður enpakki stækkar. Enginn nýr valstaður áströndinni íþessari lotu.

## Minnsta heila innleiðing

1. Reproducible offlinebuild úrvarðveittuownerGeoJSON,ekkiweb/fetch. Tier0dataset tíulína,sourceId/objectid/IDBUTUR/vertices/evidenceRef/sha,endpoint3093END og einn nýr logicalhusavik-routepunktur,nativeZ:null. Ekki breyta gömlumJSON/datasetversion/pilot/AkranesJ1. Enginþéttmillipunktalota; raungagnagöt áfram sýnd.
2. Einangruð Húsavíkur-parfjölskylda/context/versions/cache. Endurnýta retainedring/helper/assembly meðlitlum nauðsynlegum aðlögunum. Boundedraw-ringtarget reuse fyrirAkureyri/Varmahlíð/Sauðárkrók ograun82/göngleiðir tilDalvíkur/Ólafsfjarðar/Siglufjarðar. Enginnalmennur routingrammi. Ekki þvinga leið ígegnum valdaÓlafsfjarðarendpointinn eðaVarmahlíð þegar það erkrókur; samsetning máekki endurtaka brúnir eða gera tilbúinnzero-leg.
3. Fyrst sannaHúsavík↔Akureyri/Dalvík/Ólafsfjörð/Siglufjörð og↔Egilsstaði meðbáðum85/87aðkomum,ásamtSnæfellsnesi/Bíldudal. Ein global100km-sía,stystadefault,dedup. Pointnativeonroute/tier/IDBUTUR ogroad68/Þröskuldavarnir,réttirBíldudalssysturpunktar. Húsavíkurpunktur ekki íglobalpool eldri leiða.
4. Geometry/data-dispatch, frontendclassification/identity/dataeligibility,staðaval ogsama-staðar-noAPIvörn. Eiginoptionnamespace/IS-ENheiti lýsaKaldakinn/Hólasandi ograuncorridorum/göngum eftirþörf; ekki endurnýta röngvia-akureyri-heiti sjálfkrafa. Data hafnarinvalid/óboðnum/mismatch áður enupstreamkall ferút. Sama forecast-hour allra,nýjasta færð aðskilin. Núverandi retry/draft/racehegðun varðveitt.

## Sannprófun og handoff

Focusedsource/endpoint/tíu-línu-keðjur/realjunctions ognúverandi62áttir/allirboðnirkostir gegnum raungeometry-handler/frontend. Parameterized per-directionpróf fremur enuppsafnaður54/62átta timeout. Réttnativepunktar,IDBUTUR,slices/mót<=5mm,global100km/default/dedup/engarendurteknarbrúnir,réttIS/ENheiti/identity. Merktforecastlat/lon/elevation/series/cache/display báðarstefnur/beiðnarröð;invalid/mismatch/sama-staðar/no-upstream.

Regressionúrraunvistuðummatrix:Akureyri94,Dalvík174,Ólafsfjörður174,Siglufjörður162 ogfyrri netleiðir,samtalsvænt1562,staðfestaúrskrám. Eldri geometryId/lengd/pointIds/pilotversionóbreytt ogenginnHúsavíkurpunktur íeldrileiðum. NýjastaCImaxWorkers2 ogSiglufjarðarparameterizedpróf varðveitt. Engingömulassertion/timeoutbreyting ánkonkretrarbilunar.

Lint/build ogein loka-fullcoverage meðmaxWorkers2,engin samhliða coverage. BoundedChromiumHúsavík↔Akureyri360pxIS og↔Egilsstaðir1280pxEN meðraunhandlers/stubupstream: staðaval/default/báðirvalkostir/réttdata/heiti,kort/veður/færð/tímasleði/víxlun/sama-stað/nooverflow. Bíðaeftirréttudataeftirvalkostaskipti. Raunstaðbundiðgeometry/data áfyrirliggjandiþjónustu efígangi,aðgreintfráproduction/stubbum.

Skrácc-report/eiginresult-review/CURRENT/þekjuskrá. Eftirlotu33UI/32almennir;af56eru31almennir,Víkfixed,24ekkiUI;Flókalundurutan56. All-pair1056áttir/993studd/63óstuddVíkpör,staðfestaúrraunlista. Eigandaprófun aðlokum. #493ekkilokað.

STOP ef62réttaráttir/endapunktur/pointaðild ekkisannanleg úrretainedgögnum,notuðraunmót>5mm,eðaþarf snap/nýgögn/annanendpoint/dependency/breiðariroutingstefnu. Spyrjaumkonkret nauðsynlegt aukasvið áður enþaðerunnið. EnginETA/gagnaveita/gating/scoring/greiðslubreyting,ferja/Lágheiði/austari73/aðrirnýirvalstaðir. DrivingAccessUNVERIFIED,planarlengdir ekki staðfestakstursfjarlægð. Engincommit/stage/push/deploy/GitHubskrif.
