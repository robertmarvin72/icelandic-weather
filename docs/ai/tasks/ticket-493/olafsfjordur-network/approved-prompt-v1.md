# #493 — Ólafsfjörður sem almennur Frá/Til-staður

2026-12-05 · Ripley/Codex · Owner-approved execution snapshot v1. Eigandi: „Haltu áfram“. Framkvæmd/eigin review hér; ekki Jonesy-samþykkt.

## Afhending

Tengja Ólafsfjörð í báðar áttir við alla 28 núverandi almenna netstaði: **56 nýjar áttir**. Siglufjörður, Varmahlíð, Sauðárkrókur, Skagaströnd, Blönduós, Hvammstangi, núverandi hringstaðir, Akranes/Borgarnes, Snæfellsnes og Vestfirðir með. Vík fixed-only og aðrir nýir valstaðir utan lotu. Endurnýta Frá/Til/Tengistaðir, kort, veður/færð/tilkynningar, tímasleða og almennar IS/EN-stillingar.

Lesa AGENTS.md/CLAUDE.md/docs/ai/README.md/CURRENT.md/þekjuskrá og Siglufjarðar-lotu. Eigandi hefur heimilað framkvæmd/eigin review hér við fyrirmæli um framhald vegna kvóta CC/Jonesy; ekki búa til óháð Jonesy-samþykki. Eigandi hefur nú heimilað framkvæmd þessarar lotu. #493 áfram opið.

## Sannað úr varðveittum gögnum

Samþykkt selections.olafsfjordur er **15361 END**, WGS84 **66.06730376/-18.65429271**. Owner GeoJSON docs/ai/tasks/ticket-501/owner-packages-2026-11-19/vegagerdin-ids/Vegagerdin-faerdferlar-WGS84.geojson:15361 OBJECTID3277/tier0, vegur82, IDBUTUR909320037,2vertexar. Native endpoint X515656.6819679636/Y619044.4680559826/Z3.097; retained source-hæð, ekki survey/forecast-hæð.

**Einn nýr leggur**,15361,380,687983m. START X515663.5227147562/Y619425.0945722586/Z1.4232 er nákvæmlega3565END/vertex4 úr Siglufjarðar-runtime. Engin snap/brú eða endurval punkts. Ekki rugla þeirri tengingu við2978END→3565vertex3, sem er áfram innri tenging til Héðinsfjarðar.

Endurnýta núverandi30Siglufjarðarlínur og viðeigandi eldri svæðisloadara, ekki afrita gömul gögn í nýjan31línu pakka eða breyta Siglufjarðar-runtime-version. Þrjár niðurstöður úr prófaðri rúmfræði:

- **Ólafsfjörður↔Siglufjörður:17.809,356m**, eingöngu tier0 um Héðinsfjarðargöng. FráÓlafsfirði:15361v1→0,3565v4→3,2978v4→0,2721,2959,2738,2958,2953,3562,3564 til samþykkta Siglufjarðar-endans. Hvorug leið fer um Dalvík/Hofsós/Hringveg. Prófuð Hringvegs-composition gefur annaðhvort same-place/assembly-höfnun eða kost utan100km frá beinu leiðinni; enginn þeirra boðinn.
- Vestari aðkoma um Héðinsfjarðargöng/Siglufjörð/Strákagöng/Hofsós:118.556,532m að2656START. Fyrirliggjandi ringmót2733v0/2734v2,1,961036mm.
- Austari aðkoma um **Múlagöng/Dalvík**, ekki Héðinsfjarðargöng:51.447,436m að3017START. Fyrirliggjandi ringmót3015v2/2995v0,2,257836mm.

**Bein vestari75leið tilSauðárkróks:110.584,867m**, umSiglufjörð/Hofsós og3066/3038/3067, ánVarmahlíðarkróks. Hrá vestariHringvegsdetour147,571km er ekki önnur nauðsynleg útgáfa sama approach/direct kosts. Austari158,820km er48,235km yfir stystu og á að vera valkvæð.

| Frá Ólafsfirði | Vestari planar km | Austari planar km |
|---|---:|---:|
| Reykjavík |403,082|414,331|
| Selfoss |448,065|459,313|
| Hella |483,761|495,009|
| Egilsstaðir |449,576|304,109|
| Seyðisfjörður |473,725|328,258|
| Varmahlíð |123,198|134,447|
| Sauðárkrókur |110,585 bein75|158,820|

Global100km: báðar tilReykjavíkur/Selfoss/Hellu/Varmahlíðar,11,248km munur; aðeins austari tilEgilsstaða/Seyðisfjarðar,145,467km munur. Ekki endurnota tölur Siglufjarðar.

Evidence/probe.mjs/probe-output.json sannar18stefnd geometry-sýni við9staði, source-hash/endpoint/raun15361→3565tengingu ogbáðar aðkomur. Probe notar aðeins núverandi Siglufjarðarlínur, núverandi75Sauðárkrókslínur og15361; **ekki Lágheiði/3362** þótt15361END snerti þá grein. Þetta er ekki full56áttaAPI/weather/UI/cache-stuðningur eða akstursheimild. Hrá candidate-sýni eru ekki endanlegur valkostalisti.

## Minnsta heila innleiðing

1. Lítil rekjanleg runtime-viðbót fyrir15361 og einn olafsfjordur-route punkt áEND, meðsource/tier/OBJECTID/IDBUTUR/hash, samþykktuWGS84 ognativeZ3.097. Endurnýta gömlu30línurnar meðnúverandi loadara, enginJSON-afritun eða breyting eldri datasets.
2. Afmörkuð Ólafsfjarðar-parfjölskylda. Endurnýta Siglufjarðar-composition meðlítilli nauðsynlegri helper-aðlögun efþarf, ekki almennur routing-rammi/factory. Ný line/pointcontext aðeins nýju fjölskyldunni; gamla Siglufjarðar-allowlist/geometryId/lengdir/pointIds/útgáfur óbreytt. Allar notaðar útgáfur ínýrri identity/cache.
3. Bein Siglufjarðartenging notar actualtier0slice3565v4↔3 ograunHéðinsfjarðar-keðju, ekkertsyntheticzero-leg/skylduHringvegur. Sérstakt rétt heiti **„Um Héðinsfjarðargöng“ / „Via Héðinsfjarðargöng“** eða jafngilt. Ekki endurnýta Siglufjarðar east82-heitið sem nefnir Dalvík fyrir þetta par.
4. Fyrirhina27 staðina meta báðar fullar aðkomur/corridora saman gegn sama globalminimum;stystadefault,aðgreindir lengri kostir<=100.000m,dedup/engarendurteknarbrúnir. Bæði Bíldudalsapproach/réttir systurpunktar. VestariSauðárkrókskosturinn er110,585km directlocal75, ekki147,571kmVarmahlíðarkrókur. Varmahlíð rawringtarget ánzero-leg. Ekki sía per-approach áður englobal-minimum er fundið.
5. **Ólafsfjarðar-heiti þurfa að vera rétt fyrir Ólafsfjörð:** vestur um Héðinsfjarðargöng/Hofsós, austur um Múlagöng/Dalvík. AustariÓlafsfjarðarleiðin fer ekki um Héðinsfjarðargöng; ekki nota SigluEast-þýðingarlykla óbreytta. Nýir afmarkaðir IS/ENlyklarnir ogoptionvalidation/labelmapping samræmd, eldriSiglufjarðarheiti óbreytt. Bæta viðviðeigandi corridorheiti þarsemvalkostir krefjast.
6. Nativeonroute punktaaðild/IDBUTUR/F2/road68, canonicalforecast/cache/display,báðarstefnur/beiðnarröð. Siglufjarðarpunktur er onroute ávestariÓlafsfjarðarleiðum ogbeinaSiglufjarðarparinu, ekki austariMúlaganga-leiðinni sjálfkrafa. Enginn nýr millipunktapakki; reikna/sýna raunspápunktabil oggagnagöt, ekki fullyrða þéttaþekju. Sami spátími allra ognýjasta færð aðskilin.
7. Geometry/data-dispatch,frontendclassification/identity/dataeligibility, núverandi valhópur ogclient sama-staðar-noAPIvörn. Dataendurreiknar/hafnarinvalid/óboðnum/mismatch fyrirupstream. Draft/race/retry/cache endurnýtt. Engin Free/Pro/scoring/greiðslubreyting/dependency/nýveita/ETA.

## Hófleg sannprófun og STOP

Fyrst sanna directÓlafsfjörður↔Siglufjörður17,809km, báðar tilReykjavíkur/Varmahlíðar ogdirect75Sauðárkróks, aðeinsaustari tilEgilsstaða, ogsampleSnæfellsnes/Bíldudalsaðkomur. Síðan focused56áttaAPI/frontendmatrix/boðnirkostir: source/endpoint/tier/slices/mót<=5mm,nativepunktar/IDBUTUR,global100km/default/dedup/engarendurteknarbrúnir, réttraunheiti IS/EN ogidentity. Merktforecastlat/lon/elevation/series/cache/display báðarstefnur/beiðnarröð;invalid/mismatch/óboðinn/sama-stað/no-upstream höfnun.

Regression162Siglufjarðar/86Varmahlíðar/84Sauðárkróks/82Skagastrandar/80Blönduós/78Hvammstanga ogeldriWF/Snæfellsnes/Akranes identity/lengd/pointIds,pilot-version/AkranesJ1. Lint/build og ein fullcoverage-lokakeyrsla meðmaxWorkers4 vegna sameiginlegra API/frontendslóða; ekki samhliða coverage eða default/hostedCI fullyrðing.

Ein boundedChromiumlota raunhandlers/stubbaðurupstream: Ólafsfjörður↔Siglufjörður360pxIS og↔Reykjavík1280pxEN. Staðaval/boðnirkostir/heiti,biðeftirréttudata,kort/veður/færð/tímasleði/víxlun/sama-staðar-noAPI/nooverflow. Staðbundin raungeometry/data-beiðni meðfyrirliggjandiVite5173/Vercel3000 efígangi; aðgreinafrástubbum ogproduction.

Skrá cc-report/eiginresult-review efhér/CURRENT/þekjuskrá. Eftirinnleiðingu30UIstaðir/29almennir;af56eru28almennir,Víkfixed,27ekkiUI +Flókalundurutan56. All-pair870áttir,813studd/57óstuddVíkpör, staðfestaúrraunlista. #493áframopið.

STOP efraun15361tenging/pointaðild eða56réttaráttir ekki sannanlegar úrvarðveittumgögnum,notuðraunmót>5mm,eðaþarf snap/nýgögn/annanendpoint/dependency/breiðariroutingstefnu. Sýna nákvæmahindrun/einfaldasta val áðurumfangstækkar. Lágheiði,aðrirnýirvalstaðir,ferjur,austari73Skagastrandar utanlotu. DrivingAccessUNVERIFIED,planarlengdir ekki staðfestakstursfjarlægð. Engincommit/stage/push/deploy/GitHubskrif/lokun#493.
