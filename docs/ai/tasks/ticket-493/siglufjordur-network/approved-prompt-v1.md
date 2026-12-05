# #493 — Siglufjörður sem almennur Frá/Til-staður

2026-12-05 · Ripley/Codex · Owner-approved execution snapshot v1. Eigandi: „Haltu áfram“. Framkvæmd/eigin review hér, ekki Jonesy-samþykkt.

## Afhending

Tengja Siglufjörð í báðar áttir við alla 27 núverandi almenna netstaði: 54 nýjar áttir. Varmahlíð, Sauðárkrókur, Skagaströnd, Blönduós, Hvammstangi, núverandi hringstaðir, Akranes/Borgarnes, Snæfellsnes og Vestfirðir með. Vík fixed-only og aðrir nýir valstaðir utan lotu. Endurnýta Frá/Til/Tengistaðir, kort, veður/færð/tilkynningar, tímasleða og almennar IS/EN-stillingar.

Lesa AGENTS.md/CLAUDE.md/docs/ai/README.md/CURRENT.md/þekjuskrá og núverandi retained composition/loadara. Undantekning eiganda heimilar framkvæmd/eigin review hér við fyrirmæli um framhald; ekki búa til Jonesy-samþykki. Eigandi hefur nú heimilað framkvæmd lotunnar. #493 áfram opið.

## Sannað úr varðveittum gögnum

Valið selections.siglufjordur í winter-route-approach-selections.json er3564START,66.1605843/-18.90330291. Owner WGS84GeoJSON í docs/ai/tasks/ticket-501/owner-packages-2026-11-19/vegagerdin-ids/Vegagerdin-faerdferlar-WGS84.geojson inniheldur3564OBJECTID4113/tier0 með nákvæmlega sama WGS84-start; einnig3240END,OBJECTID3933/tier0. Source-tier má ekki rugla við fyrri tier-1 valrannsókn. Native endpoint úr varðveittri endurvörpun X504363.40707516135/Y629407.7147442582/Z20.6434. Þetta er frumgagnahæð, ekki survey eða forecast-hæð.

Báðar aðkomur eru samfelldar með literal XY og raunvertex-slices; probe mældi öll notuð innri línuskil 0m:

- Vestur um Strákagöng/Hofsós,76:3240/3503/3299/3277/3035/3036/3037/3032/3066/2638/2656. Aðkoma að Hringvegi100.747,176m planar.2656START X484011.67490662326/Y561530.4199501206; pilot2733v0=2734v2 XY484011.6747/561530.418. Munur1,961036mm <=5mm.
- Austur um Héðinsfjarðargöng/Dalvík,76/82:3564/3562/2953/2958/2738/2959/2721/2978/3565/2957/54721/3530/3517/3567/3501/3568/3017. Aðkoma68.463,008m planar.3017START X535505.758643494/Y583607.2510574171; pilot3015v2=2995v0 XY535505.7586/583607.2488. Munur2,257836mm <=5mm.

**Ólafsfjarðartengingin er2978END→3565vertex3**, ekki3565END. Endarnir tveir eru16,204m ísundur en það er ekki gagnabil á notuðu leiðinni. Nota raun innri vertex/slice3→0 á3565; engin snap/ágiskuð brú eða ónotaðurstubbur suður að3565END.

**Bein vestari leið til Sauðárkróks** notar3067/3038 á75 við3066,92.775,511m fráSiglufirði. Ekki þvingaSauðárkrók um76aðHringvegi/Varmahlíð og75tilbaka (129,762km vestari detour). Fyrirliggjandi2715/2716/2717 eru þegar íruntime fyrir önnur viðeigandi samsett pör. Ný lágmarksheimild er30owner-línur:11vestari+17austari+2á75. Engin Lágheiði, ferja eða aðrar svæðisleiðir sjálfkrafa.

Evidence/probe.mjs/probe-output.json skrá source-hash/OBJECTID/tier/nativevertices/slices/raunmót og16stefnd geometry-sýni við8staði. Ekki full54áttaAPI/weather/UI/cache-prófun eða staðfest akstursheimild. Probe sýnir hráa samsetningarkandídata, ekki endanlegan notendalista; sérstaklega west76:local75 og vestari Hringvegsdetour tilSauðárkróks mega ekki verða tvær óþarfar útgáfur sömu aðkomu.

| Frá Siglufirði | Vestari km | Austari km |
|---|---:|---:|
| Reykjavík |385,273|431,346|
| Selfoss |430,255|476,328|
| Hella |465,952|512,025|
| Egilsstaðir |431,766|321,125|
| Seyðisfjörður |455,915|345,274|
| Varmahlíð |105,389|151,462|
| Sauðárkrókur |92,776 (bein75)|175,835|

Egilsstaðir/Seyðisfjörður: vestari kosturinn er um110,642km lengri og á því ekki að vera boðinn samkvæmt100kmreglunni. Reykjavík/Selfoss/Hella: báðar aðkomur innan46,074km og eiga að vera valkvæðar.

## Minnsta heila innleiðing

1. Lítil rekjanleg runtime-svæðisskrá fyrir30notuðu línurnar, source/tier/OBJECTID/IDBUTUR/hash og samþykkt endpoint. Tvö raunmót viðtier2, hvornativeframsetning óbreytt. Engin snap, synthetictengilína eða blandað tier ícomposeGeometryPath. Eldri pilot/svæðisgögn óbreytt.
2. Afmörkuð Siglufjarðar-parfjölskylda sem sameinar báðar aðkomur áður en global100km er reiknað. Endurnýta núverandi retained-ring/assembly og remote-loadara. Bæði Bíldudalsapproach og réttir systurpunktar. Fyrir hvert raunapproach/corridor halda stystu fullri samsetningu; bæta beinu75leiðinni tilSauðárkróks inn sem vestari leið, ekki skyldukrók umVarmahlíð. Varmahlíð rawringendpoint ánzero-leg, Sauðárkrókur native-tier0punktur áréttumenda. Ekki velja fyrst tilviljanakennt besta milli-endapunkt og láta það afnema hina aðkomuna.
3. Stysta heild default, aðrir aðgreindir kostir aðeins<=100.000m yfir sama globalminimum, dedup ogengarendurteknarbrúnir/lykkjur. Heiti IS/EN byggð áraunleið: Strákagöng/Hofsós eðaHéðinsfjarðargöng/Dalvík ásamtviðeigandi retainedcorridor þarsemþarf. Ekki endurnýta via-akureyri/heiti nema raunleið réttlæti það. Nýir þýðingarlyklar íi18n efþarf; frontend optionvalidation/labelmapping samræmt viðný option-ID. Enginn almennuroptionframework.
4. Einn siglufjordur-route punktur á3564START (samaXY og3240END), sourceZ20.6434 varðveitt með réttumheimildafyrirvara. Endurnýta aðeins raun on-route registry-punkta. Ekki nýr millipunktapakki sjálfkrafa. Sýna raunmæld spápunktabil/gagnagöt áður enboðna netið er sagt fullnægjandi. Nýtt line/pointcontext aðeins fyrir nýju fjölskylduna; allarnotaðarútgáfur íidentity/cache, engin globalpool breyting áeldri pointIds.
5. Samræma geometry/data-dispatch, frontendclassification/identity/dataeligibility, núverandi valhóp ogclient sama-staðar-noAPI vörn. Dataendurreiknar/hafnarinvalid/óboðnum/mismatch fyrirupstream. Canonical id-röðuð sókn, display eftirferðastefnu; draft/race/retry/cache varðveitt. NativeXY/IDBUTUR/F2/road68varnir, sami spátími allra ogaðskilin nýjasta færð haldast. Engar Free/Pro/scoring/greiðslubreytingar.

## Sannprófun og STOP

Fyrst rauncompose báðar aðkomur viðReykjavík/Egilsstaði/Varmahlíð/Sauðárkrók ogSkagaströnd, ogsampleSnæfellsnes/Bíldudalur. Sérstaklega directlocal75tilSauðárkróks oginnri3565v3,réttglobalthreshold110,642km austur vs46,074km vestur. Síðan focused54áttaAPI/frontendmatrix ogallboðnirkostir: raunendpoint/source/tier/slices/mót<=5mm, nativepunktar/IDBUTUR, global100km/default/dedup/engarendurteknarbrúnir, réttraunheiti/identity. Merktforecastlat/lon/elevation/series/cache/display báðarstefnur ogbeiðnarröð; invalid/mismatch/óboðinn/sama-stað/no-upstream höfnun.

Regression86Varmahlíðar/84Sauðárkróks/82Skagastrandar/80Blönduós/78Hvammstanga ogeldriWF/Snæfellsnes/Akranes identity/lengd/pointIds, pilot-version ogAkranesJ1. Lint/build og ein fullcoverage-lokakeyrsla meðmaxWorkers4 vegna sameiginlegra API/frontendslóða; engar samhliða coverage-keyrslur. Ekki default/hostedCI fullyrðing.

Ein boundedChromiumlota realhandlers/stubbaðurupstream: Siglufjörður↔Sauðárkrókur360pxIS og↔Egilsstaðir1280pxEN. Staðaval/boðnirvalkostir/réttheiti, biðeftirréttudata,kort/punktar/veður/færð/tímasleði/víxlun/sama-stað-noAPI/nooverflow. Ein staðbundin raungeometry/data-beiðni meðfyrirliggjandiVite5173/Vercel3000 efígangi; aðgreinafrástubbum ogproduction.

Skrá cc-report/eiginresult-review efhér/CURRENT/þekjuskrá. Eftirinnleiðingu29UIstaðir/28almennir;af56eru27almennir,Víkfixed,28ekkiUI +Flókalundurutan56. All-pair812áttir,757studd/55óstuddVíkpör, staðfestaúrraunlista. #493áframopið.

STOP ef54áttir meðréttumraunleiðum/pointaðild ekki sannreynanlegar úrvarðveittumgögnum, notuðraunmót>5mm,eðaþarf snap/nýgögn/annanendpoint/dependency/breiðariroutingstefnu. Sýna nákvæmahindrun/einfaldasta val áðurumfangstækkar. DrivingAccessUNVERIFIED;planarlengdir ekki staðfestakstursfjarlægð. Engin nýveita/ETA/öryggisráðlegging/commit/stage/push/deploy/GitHubskrif/lokun#493.
