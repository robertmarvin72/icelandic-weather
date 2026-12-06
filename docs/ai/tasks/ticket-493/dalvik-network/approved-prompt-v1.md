# #493 — Dalvík sem almennur Frá/Til-staður

2026-12-05 · Ripley/Codex · Owner-approved execution snapshot v1. Eigandi: „Innleiddu“. Framkvæmd/eigin review hér, ekki Jonesy-samþykkt.

## Afhending og mörk

Tengja Dalvík í báðar áttir við alla **29 núverandi almenna netstaði: 58 nýjar áttir**. Þar með Ólafsfjörð, Siglufjörð, Varmahlíð, Sauðárkrók, Skagaströnd, Blönduós, Hvammstanga, núverandi hringstaði, Akranes/Borgarnes, Snæfellsnes og Vestfirði. Vík fixed-only og aðrir nýir valstaðir utan lotu. Nota fyrirliggjandi Frá/Til/Tengistaðir, kort, veður/færð/tilkynningar, tímasleða og almennar IS/EN-stillingar.

Lesa AGENTS.md/CLAUDE.md/docs/ai/README.md/CURRENT.md/þekjuskrá, Ólafsfjarðar-lotu og composeSiglufjordurRetainedEndpoint. Gildandi eiganda-undantekning heimilar framkvæmd/eigin review hér þegar eigandi biður um framhald; ekki búa til Jonesy-samþykki. Eigandi hefur nú heimilað framkvæmd lotunnar. #493 áfram opið.

## Sönnuð gögn

Samþykkt selections.dalvik: **3567 START**,65.96755395/-18.52948806. Acquisition raw-BATCH-6.json SHA-256 staðfest, valheimild OBJECTID5907/tier-1 með18vertexum. Owner WGS84GeoJSON (docs/ai/tasks/ticket-501/owner-packages-2026-11-19/vegagerdin-ids/Vegagerdin-faerdferlar-WGS84.geojson) hefur3567 OBJECTID4074/tier0 með8vertexum og nákvæmlega sama endpoint-WGS84. Ekki kalla innri geómetríu þrepanna sömu.

Punkturinn er **þegar í Siglufjarðar-runtime**,3567v0 =3501END/v6 í literalXY. Native X521391.63975792675/Y607957.582034484. SourceZ0 er óþekkt: nýr logical dalvik-route punktur fær **nativeZ:null**, ekki0 sem mælda hæð. **Enginn nýr vegleggur eða runtime-vegagagnapakki þarf**, engin snap/endurgerð gömlu lína eða breyting ápilot/eldri dataset-version. Notaðar runtime-línur úrnúverandi Siglufjarðar/Ólafsfjarðar-loadurum, ekki afritaðar ínýja31línuskrá.

Evidence/probe.mjs/probe-output.json sannar20stefnd geometry-sýni við10staði, source-hash/tier/OBJECTID/endpoint ogbáðar aðkomur. Þetta er ekki full58áttaAPI/weather/UI/cache-stuðningur eða akstursheimild. Lágheiði/3362 er ekki íprófaða línusafninu.

### Staðbundin pör og heiti

- **Dalvík↔Ólafsfjörður18.596,662m**, ein tier0leið um **Múlagöng**. Fer ekki umHéðinsfjarðargöng/Siglufjörð/Hringveg.
- **Dalvík↔Siglufjörður35.612,234m**, ein tier0leið um **Múlagöng og Héðinsfjarðargöng**. Nota rauninnri tengingu3565v3 við2978END. **Ekki neyða leiðina umvaldaÓlafsfjarðarpunktinn15361END**: sá endpoint-pívot bætir793,784m við og fer út afréttu gegnumleiðinni. Ólafsfjarðarspápunkturinn erþví ekki sjálfkrafa onroute þótt ekið séumbyggðina.
- Sýnapróf áHringvegsalternatívum þessara tveggja para gefur same-place/assembly-höfnun eða kosti utan100km frábeinu leiðunum; þeir eru ekki boðnir.
- Suður eftir **Dalvíkurvegi/82**,32.850,774m að3017START/ring3015v2=2995v0; fyrra raunmót2,257836mm. Þessi aðkoma fer **hvorki umMúlagöng né Héðinsfjarðargöng**. Ekki endurnýta austariÓlafsfjarðar/Siglufjarðarheiti óbreytt.
- Hinn kosturinn fer norður umMúlagöng/Héðinsfjarðargöng/Siglufjörð/Strákagöng/Hofsós,136.359,410m að2656START/ring2733v0=2734v2; mót1,961036mm. T.d. heitið „Um Siglufjörð og Hofsós“ lýsir þessari leið.

| Frá Dalvík | Styttri planar km | Annar boðinn kostur km |
|---|---:|---:|
| Reykjavík |395,734 suður82|420,885 umSiglufjörð|
| Selfoss |440,716 suður82|465,867 umSiglufjörð|
| Hella |476,413 suður82|501,564 umSiglufjörð|
| Varmahlíð |115,850 suður82|141,001 umSiglufjörð|
| Sauðárkrókur |128,388 umSiglufjörð/bein75|140,223 suður82|
| Egilsstaðir |285,513 suður82|ekkiboðinn|
| Seyðisfjörður |309,661 suður82|ekkiboðinn|

TilReykjavíkur/Selfoss/Hellu/Varmahlíðar25,151km munur; báðar aðkomur boðnar ogsuður82 sjálfgefin. TilSauðárkróks er hinsvegar vestari bein75leiðin styst; ekki165,374kmVarmahlíðarkrókur. Vestari kostur tilEgilsstaða/Seyðisfjarðar er181,866km lengri ogáekki aðvera boðinn. Hrá candidate-sýni geyma fleiri leiðir tilgreiningar, ekki endanlegan notendalista.

## Minnsta heila innleiðing

1. Lítið endpoint/forecast-point module á3567v0,rekjanlegt við4074/tier0 ogsamþykkt WGS84, unknownsourceZ→null. Endurnýta núverandi geómetríu/loadara. Einn nýr dalvik-route punktur, ekki nýr millipunktapakki.
2. Ný afmörkuð Dalvíkur-parfjölskylda. Endurnýta bounded retained-endpoint helper/assembly eftirfyrirmynd Ólafsfjarðar, meðeigineinangruðu line/pointcontext/versions/cache. Litlar nauðsynlegar helper-aðlaganir heimilar, ekki nýr almennur routing-rammi. Eldri allowlistar/runtime/identity/lengdir/pointIds óbreytt; nýrDalvíkurpunktur ekki íglobalpool eldri leiða.
3. Beinu pörin viðÓlafsfjörð/Siglufjörð nota raunlocalgeometry/slices, ánskylduHringvegs/Ólafsfjarðarendpoint-pívots/zero-leg. Aðrir27staðir: báðar fullar aðkomur/corridorar bornir saman viðsama globalminimum; stystaheild default, aðgreindir kostir<=100.000m,dedup/engarendurteknarbrúnir. Báðar Bíldudalsaðkomur/réttir systurpunktar. Bein75tilSauðárkróks ogVarmahlíð rawringtarget varðveitt. Ekki sía per-approach áðurenglobal-minimum er fundið.
4. Eigin optionnamespace/IS-ENlyklar fyrirDalvík, svo eldri Siglufjarðar/Ólafsfjarðarheiti breytist ekki. DirectÓlafsfjörður:„Um Múlagöng“; directSiglufjörður:„Um Múlagöng og Héðinsfjarðargöng“; suður82:„Um Dalvíkurveg“ eða jafngilt ánMúlaganga/Héðinsfjarðarganga; hin aðkoman umSiglufjörð/Hofsós. Viðeigandi corridorheiti bætt viðþarsemþarf.
5. Nativeonroute/IDBUTUR/F2/road68-varnir ogcanonicalforecast/cache/display,báðarstefnur/beiðnarröð. Siglufjarðarpunktur áraunvestari/directSiglu-leið, Ólafsfjarðarendpoint aðeinsþegarraunleið nærþangað, ekki ágiskað bæjarpívot. Sýna mældspápunktabil/gagnagöt; sami spátími allra ognýjasta færð aðskilin.
6. Samræma geometry/data-dispatch, frontendclassification/identity/dataeligibility, núverandi valhóp ogclient sama-staðar-noAPIvörn. Dataendurreiknar/hafnarinvalid/óboðnum/mismatch fyrirupstream. Draft/race/retry/cache endurnýtt. Engin Free/Pro/scoring/greiðslubreyting/veita/dependency/ETA.

## Sannprófun og STOP

Fyrst sanna bæði beinu pörin18,597/35,612km ánÓlafsfjarðarendpoint-króks, mismunandi default tilReykjavíkur/Sauðárkróks, aðeins suður82tilEgilsstaða, ogsampleSnæfellsnes/Bíldudalsaðkomur. Síðan focused58áttaAPI/frontendmatrix/boðnirkostir: source/tier/endpoint/slices/mót<=5mm,nativepunktar/IDBUTUR,global100km/default/dedup/engarendurteknarbrúnir, réttIS/ENheiti/identity. Merktforecastlat/lon/elevation/series/cache/display báðarstefnur/beiðnarröð;invalid/mismatch/óboðinn/sama-stað/no-upstreamhöfnun.

Regression174Ólafsfjarðar/162Siglufjarðar ogfyrri netleiða identity/lengd/pointIds, pilot-version/AkranesJ1. Lint/build ogein fullcoverage-lokakeyrsla meðmaxWorkers4 vegna sameiginlegra API/frontendslóða. Engar samhliða coverage-keyrslur. Varðveita scoped30sSiglufjarðar-Bíldudalsregression-próf ogendurvinna ekki gamla prófaóstöðugleika ánkonkretrarbilunar. Ný sisterpoint-assertions ínúverandi all-pairmatrix fremurenendurtekin finalizedgeometry-köll ísérprófi. Ekki default/hostedCI fullyrðing.

Ein boundedChromiumlota raunhandlers/stubbaðurupstream: Dalvík↔Siglufjörður360pxIS og↔Reykjavík1280pxEN. Staðaval/boðnirkostir/réttheiti/default,kort/veður/færð/tímasleði/víxlun/sama-staðar-noAPI/nooverflow;bíðaeftirréttudata. Staðbundið raungeometry/data-próf meðfyrirliggjandiVite5173/Vercel3000 efígangi, aðgreintfrástubbum/production.

Skrá cc-report/eiginresult-review efhér/CURRENT/þekjuskrá. Eftirinnleiðingu31UIstaðir/30almennir;af56eru29almennir,Víkfixed,26ekkiUI +Flókalundurutan56. All-pair930áttir,871studd/59óstuddVíkpör, staðfestaúrraunlista. #493áframopið.

STOP efraunendpoint/pointaðild eða58réttaráttir ekki sannanlegar úrvarðveittumgögnum,notuðraunmót>5mm,eðaþarf snap/nýgögn/annanendpoint/dependency/breiðariroutingstefnu. Sýna nákvæmahindrun/einfaldasta val áðurumfangstækkar. Lágheiði,ferjur,austari73Skagastrandar ogaðrirnýirvalstaðir utanlotu. DrivingAccessUNVERIFIED,planarlengdir ekki staðfestakstursfjarlægð. Engincommit/stage/push/deploy/GitHubskrif/lokun#493.
