# #493 — Reykjahlíð (Mývatn) sem almennur Frá/Til-staður

2026-12-07 · Ripley/Codex · Eigandi: „ok gerðu það“ eftir tillögu um Reykjahlíð. Owner-approved execution snapshot v1. Eigandi heimilar framkvæmd með „Haltu áfram“ eftir tilbúið prompt; eigin yfirferð samkvæmt gildandi undantekningu. Gildandi eiganda-undantekning heimilar framkvæmd/eigin yfirferð hér þegar eigandi biður um framhald. Engin Jonesy-samþykkt búin til.

## Afhending

Tengja Reykjahlíð (Mývatn),auðkenni reykjahlid-myvatn,íbáðar áttir viðalla32núverandi almenna netstaði:64nýjaráttir. Núverandi Frá/Til erUI-inngangurinn. Endurnýta kort/valkosti/veður/færð/tilkynningar/tímasleða ogalmennarIS/ENstillingar. Vík ogaðrirnýirvalstaðir utanlotu. #493helstopinn.

## Staðfestur gagnagrunnur

Samþykkt selections.reykjahlid-myvatn velur3566START, nativeEPSG3057 [596178.6007,572933.0514],WGS84 65.63990944593598/-16.910730687949837. ÞettaWGS84 er varðveitt vörpun úrnativehnitum,ekkinýrownerWGS84snap. Framvörpun sannprófuð:6,98e-10m fránativepunkti.

Punkturinn er þegar ípilot-runtime: tier2 IDFERILL3566/v0=1909/v2, literalXY-jafngildi. Source3566OBJECTID1220,IDBUTUR810040037,2vertexar. VarðveittnativeZ **289.604** frá3566, ekki null/0. Hliðarlína1909 hefur289.6038 viðsamaXY; ekki jafna eða endurskrifa gögn vegna0.0002mZmunar. Spálíkanshæð áfram aðskilin frásourceZ.

Rawheimild docs/ai/tasks/ticket-483/samples/wfs-vegnr1-all.json#IDFERILL=3566&OBJECTID=1220&tier=2 staðfest íprobe.mjs,þar meðallirnativevertexar viðruntime/sourceSHA. SourceCSVtilvísun íselections ogwgs84_derivation standa. Enginn nýrvegur/runtimevegapakki þarf fyrir Reykjahlíðarendann; endurnýta núverandiHúsavíkur85/87pakka þarsemþarf. Ekki breyta pilotJSON/datasetversion/eldrigeómetríu.

Evidence/probe.mjs/probe-output.json hefur24stefndgeometry-sýni, ekki ennfull64API/forecast/UI/cache-sönnun eða akstursheimild.

| FráReykjahlíð | Styttri planar km | Boðinn annar kostur ísýni |
|---|---:|---|
| Akureyri |82,949|enginn|
| Varmahlíð |173,773|enginn|
| Reykjavík |453,657 umHoltavörðuheiði|enginn|
| Selfoss |498,639|enginn|
| Hella |534,336|enginn|
| Egilsstaðir |161,888|enginn|
| Seyðisfjörður |186,037|enginn|
| Borgarnes |387,046|enginn|
| Húsavík |53,075 umHólasand|95,418 umKaldakinn|
| Dalvík |123,624|enginn|
| Ólafsfjörður |142,221|enginn|
| Siglufjörður |159,237|enginn|

Allt íbáðar áttir meðgildandiN-cut/compositiongrunninum. Þetta er ekki nýregla umleiðafjölda: mæla allaheila kosti, stystadefault ogaðrir aðgreindirkostir aðeins<=100000m yfirglobalminimum. Húsavíkur85/87munur42,342940km; Hólasandurdefault. Ekki yfirtakaþekju/valkosti úrnálægumMývatnsspápunkti ánraungeómetríu.

## Minnsta heila innleiðing

1. Endpoint/forecast-pointmodule við3566v0,rekjanlegt viðsamþykktselections,réttWGS84/nativeZ289.604. Einnnýrlogicalreykjahlid-routepunktur. Punkturinn mávera endi á1909v2 úrvesturátt þótt3566línan séekki traversed; sömunativeXYmót,ekkitilbúinnzero-leg eðaþörf ánýrrisnapgeómetríu.
2. Einangruð Reykjahlíðar-parfjölskylda/context/identity/versions/cache. Endurnýta boundedraw-ringhelper úrAkureyrar-lotu fyrirfyrri31staði oglitlaHúsavíkurraw-ringtarget-aðlögun fyrirnýjapar Húsavík↔Reykjahlíð. Gömlu callerarnir halda samaendpoint/context/identity. Enginnalmennurroutingrammi,enginnnýrvegur/gagnapakki.
3. Húsavík:báðar85/87fullaðkomur/viðeigandiringáttir bornarsaman áeinu globalminimum;Hólasandur53,075km/Kaldakinn95,418km. Ekki þvinga leið umAkureyrarenda. Dalvík/Ólafsfjörður/Siglufjörður nota raun82/göngleiðir, ekki valinnÓlafsfjarðarendpoint-krók eðaVarmahlíðarpívot. Snæfellsnes/Vestfirðir/báðarBíldudalsaðkomur meðréttumcorridorum/systurpunktum. Einn global100km-sía áfullar samsetningar,dedup/engarendurteknarbrúnir,ekki per-approach forsíun.
4. Nativeonroute/tier/IDBUTUR ogroad68/Þröskuldavarnir. Nýrpunkturekkiíglobalpool eldri leiða;eldri geometryId/lengd/pointIds óbreytt. Punktspá/raungagnagöt áfram sýnd,enginþéttmillipunktalota. Ekki tvítelja fyrirliggjandi spápunkt ákvæmlega samaendi; ef slíktkemurfram,sýna raunáreksturogminnsturéttulausn innanlotu.
5. Geometry/data-dispatch,frontendclassification/identity/dataeligibility,staðaval ogsama-staðar-noAPIvörn. Eiginoptionnamespace/IS-ENheiti semlýsa raunleið,Hólasandi/Kaldakinn/göngum/corridorum eftirþörf; ekki óbreytt röngvia-akureyri-heiti. Data hafnarinvalid/óboðnum/mismatch áður enupstreamkallferút. Sami spátímiallpunkta,nýjasta færðaðskilin. Retry/draft/racehegðun varðveitt.

## Sannprófun

Fyrstsource/nativeendpoint/WGS84vörpun/nonnullofréttsourceZ,ringmót3566/1909 ograunHúsavíkur85/87keðjur. Síðanfocused64áttir/allirboðnirkostir gegnumraungeometry-handler/frontend:rétturendi/punktar/tier/IDBUTUR/slices,raunmót<=5mm,global100km/default/dedup/engarendurteknarbrúnir,réttIS/ENheiti/identity. Merktforecastlat/lon/elevation/series/cache/displaybáðarstefnur/beiðnarröð;invalid/mismatch/sama-stað/no-upstream.

Parameterize per-direction/prófaröð fremurenallar64undiruppsöfnuðumtimeout. Afmarka hverrarparfjölskyldu prófalista viðhennar classifier,óbreyttnákvæm60/62/64count-assertions. ÍHúsavíkur-lotu þurfti aðleiðrétta gamlaAkureyrar-lista semdreginnvarúröllumUIstöðum;ekkireintroduce þannvanda. Nýttneikvættoptionpróf notar gildanóboðinnkost,ekki óvartinvalidauðkenni. Varðveita öllgömulassertions/tímamörk nema konkretbilun sýniþörf.

Regressionúrraunvistuðummatrix:Húsavík182+fyrri1562=samtalsvænt1744;staðfestaúrskrám. EldrigeometryId/lengdir/pointIds/pilotversion/AkranesJ1óbreytt,enginnReykjahlíðarendurpunkturíeldrileiðum. Lint/build ogeinloka-fullcoverage meðmaxWorkers2,engar samhliða coverage-keyrslur.

BoundedChromiumReykjahlíð↔Húsavík360pxIS og↔Reykjavík1280pxEN meðraunhandlers/stubupstream:staðaval/default/báðirHúsavíkurvalkostir/réttdata/heiti,kort/veður/færð/tímasleði/víxlun/sama-stað/nooverflow. Bíðaeftirréttudataeftirvalkostaskipti. Raunstaðbundiðgeometry/data áfyrirliggjandiþjónustu efígangi,aðgreintfráproduction/stubbum.

Skrácc-report/eiginresult-review/CURRENT/þekjuskrá. Eftirlotu34UI/33almennir;af56eru32almennir,Víkfixed,23ekkiUI;Flókalundurutan56. All-pair1122áttir/1057studd/65óstuddVíkpör,staðfestaúrraunlista. Eigandaprófun aðlokum. #493ekkilokað.

## STOP og mörk

STOP ef64réttaráttir/nativeendi/pointaðild ekkisannanleg úrretainedgögnum,notuðraunmót>5mm,eðaþarf snap/nýgögn/annanendpoint/dependency/breiðariroutingstefnu. Sýna nákvæmahindrun ogminnstunauðsynlegubreytingu áður enumfangstækkar. EnginETA/gagnaveita/gating/scoring/greiðslubreyting,ferja/Lágheiði/austari73/aðrirnýirvalstaðir. DrivingAccessUNVERIFIED,planarlengdir ekkistaðfestakstursfjarlægð. Engincommit/stage/push/deploy/GitHubskrif.
