# Owner-approved execution v1

2026-12-08: Eigandi heimilar framkvæmd með „Haltu áfram“, þar með talda afmarkaða local-stefnureglu. Framkvæmd og eigin yfirferð samkvæmt gildandi eiganda-undantekningu; engin Jonesy-samþykkt fullyrt. Eftirfarandi umfang varðveitt óbreytt.

# #493 — Neskaupstaður sem almennur Frá/Til-staður

2026-12-08 · Ripley/Codex. Eigandi bað um afmarkað prompt og sannprófun tengingar eftir Vopnafjarðar-lotuna. Þetta er review-/undirbúningsskjal, ekki samþykkt framkvæmdarprompt. Gildandi eiganda-undantekning um framkvæmd/eigin yfirferð stendur; engin Jonesy-samþykkt búin til.

## Afhending

Tengja Neskaupstað í báðar áttir við alla37núverandi almenna netstaði: **74 nýjar áttir**. Fyrirliggjandi Frá/Til, leiðarval, kort, veður/færð/tilkynningar, tímasleði og almennar IS/EN-stillingar. Einn nýr UI-staður og einn logical veðurpunktur. Ekki virkja Eskifjörð/Reyðarfjörð sem nýja valstaði í þessari lotu. Vík/aðrir nýir staðir utan umfangs; #493 helst opinn.

Samþykktur punktur er fyrirliggjandi `selections.neskaupstadur`, **2832START**, WGS84 **65.14719331/-13.71556128**, MAP_PRODUCT_APPROVED_VIA_PROMPT. Ekki biðja aftur um sama staðarval. Þetta er valinn vörupunktur vestan í byggðinni, ekki ferjubryggjuendi eða ný fullyrðing um bæjarmiðju/akstursheimild.

## Staðfest gögn og ný retained-runtime-keðja

- RawBATCH6 SHA256 `ae33e4644b94abc363514507522af5feaf3b4f9a829dce05db16f75c34800c7e`: selected2832/OBJECTID5114/tier-1/22vertexar.
- OwnerWGS84GeoJSON `docs/ai/tasks/ticket-501/owner-packages-2026-11-19/vegagerdin-ids/Vegagerdin-faerdferlar-WGS84.geojson`, SHA256 `cab197ad1bdff7d020a782418bb7dfbd7f44297d1e3875d13c36a8a9f57488f2`:2832/OBJECTID3520/tier0/9vertexar. Ekki jafna innri geometry þrepanna.
- Selected2832START =owner3320END/v19/OBJECTID4329. Literal nativeXY **747614.5396229285/526765.0622534915**, sourceZ0 → **nativeZ:null**. Ekki afrita nativeZ32.8899 úr Vopnafjarðarmynstri.
- Átta nýjar runtime-línur úr varðveittu owner-tier0: **3320,3319,2722,19522,2799,2864,2831,2812**. Ekki ný öflun/provider; engin ástæða til að bæta2832leggnum áfram til ferjubryggju við bara til að ná selectedSTART.
- Keðjan fer um **Norðfjarðargöng**, ekki um Oddsskarð. RuntimeJSON ber raunveruleg sourceId/OBJECTID/tier/IDBUTUR/VEGHLUTI/evidenceRef og óbreytta sourcevertices, framreiknaðar í samaEPSG:3057 og fyrirliggjandi retained-pakkar. Nota sama offline projection-mynstur; engin ný dependency eða runtime-lestur úrdocs/.
- Ein raunR1aðkoma:2812START/v0 við Reyðarfjörð. Native-tier2 **2553START =2813END**. Tier0/tier2mót mælist **2,542925mm**, innan5mm, án snap eða nýrrar brúar.

### Hringtorgið við Reyðarfjörð er tengt í innri sourcehnútum

Ekki draga ályktun um gagnagat af því að næstu línuendapunktar falla ekki saman. Raunleiðin notar **2864v2 =2831v2** og **2831v4 =2812v3**, literalXY/gap0. Óstýrða connectivity-sýnið fer3320→3319→2722→19522→2799→2864[14→2]→2831[2→4]→2812[3→0]. Allir notaðir innri joints hafa gap0.

Probe skráir líka nálægð við endapunkta tilgreiningar, en þau diagnostic-gildi eru **ekki tengingar leiðarinnar**, ekki heimild til snap/vertex-insertion og ekki blocker þegar rauninnri sourcehnútar tengjast. Engin ný gagnaöflun eða áætlaður connector nauðsynlegur hér.

## Afmörkuð local-stefnuregla fyrir þessa lotu

**Tillaga innan promptins:** á þessum8nýju tier0línum eingöngu, nota fyrirliggjandi MVP-mynstur `VEGHLUTI1→both`, `VEGHLUTI5→forward` eftir source-vertexröð. 2831 er lokað hringtorg meðVEGHLUTI5; hinir7leggir hafa1. Þetta er afmörkuð MVP-forsenda, ekki opinber staðfesting akstursstefnu. Óþekkt role fær enga heimild. DrivingAccessUNVERIFIED stendur.

Ekki útvíkka eða breyta `raudavatnSelfossMvpPolicy`, pilot/R1policy, -1/-2/-3connectorum eða AkranesJ1. Nota nýja localpolicy/útgáfu með skýrri forsendu, ekki kalla eldri pilot-builder sem myndi bæta óviðkomandi Rauðavatnsconnector í nýja svæðið.

Reikna localleið íbáðaráttir með directedcore, ekki mechanicallyreverse. Prófið sýnir Neskaupstaður→R1 **35,664186km**, öfugt **35,667009km**. Tilbaka notar hringtorgið fram eftir source-röð, m.a.2831[5→7] og[0→2], með2812 sem tengist við viðeigandi innri hnút. Sama sourceId getur því birst í fleiri en einu slice án tvítekinnar physicalbrúnar. Ekki bjóða hringtorgsörm sem sjálfstæðan langleiðarvalkost.

## Raunmælingar fyrir promptið

`evidence/probe.mjs` / `probe-output.json` sannreyna sourcehash/selection/alias,8tier0línur, innri hringtorgshnúta, sourceZ-metadata og notuðnative joints. Directedlocal-sýni eru undir **tillögu** aðlocalpolicy, ekki þegar samþykkt/innleidd regla.8stefnd ring-sýni nota sömu localforsendu og fyrirliggjandi R1policy/assembly.

| Frá Neskaupstað | Boðin sýni innan einsglobal100km, planar km |
|---|---|
| Egilsstaðir |65,132 um Fagradal|
| Seyðisfjörður |89,281 um Fagradal|
| Reykjavík |671,966 suðurleið;680,677 norðurleið|
| Selfoss |626,864 suðurleið;725,659 norðurleið|

Báðar áttir reiknaðar sérstaklega íevidence. Selfoss-munurinn er um98,795km: ekki bæta við aukaskilyrði sem útilokar lengri kostinn þrátt fyrir<=100km. Reverse-lengdir geta verið örlítið aðrar vegna directedpolicy; ekki þvinga ósanna samhverfu.

Þetta eru ekki74API/forecast/cache/UI-tilvik eða full corridor-/Bíldudals-/norðurstrandar-matrix. `uncut`/`n-cut` eru tæknipolicyheiti, ekki sjálfkrafa rétt IS/EN-áttalýsing fyrir alla áfangastaði; heiti fylgja raunleiðinni.

## Minnsta heila innleiðing

1. Byggja afmarkað retained-tier0runtimeJSON/loadara fyrir8línur og einn `neskaupstadur-route` punkt við3320END með selected2832START-selectionRef/nativeZ:null. Valsskrá/staðaskrá og hinir55staðir óbreyttir. Engin ný öflun/sourcegeometrybreyting eða leið yfir Oddsskarð.
2. Localdirectedleg aðeinuReyðarfjarðar-R1móti, svo fyrirliggjandi R1- og target-composerar. Eigið namespace/context/identity/versions/cache, source/localpolicy útgáfur rekjanlegar. Lítið nauðsynlegt helper/export/retained-target-yfirborð heimilt, með óbreyttum eldri callers/identities. Endurnýta request-localopts; enginn nýr globalcache eða almennur leiðaleitarrammi.
3. Tengja alla37fyrri netstaði íbáðaráttir, einnig Húsavík/Reykjahlíð og Kópasker/Raufarhöfn/Þórshöfn/Vopnafjörð. Geyma allar heilar hráar candidate-samsetningar fyrir eina **globalminimum+100000m** síu, stystudefault og geometrísk dedup. Báðar ringáttir, fyrirliggjandi corridorar/allar gildar norðurstrandar- ogMelrakkasléttuaðkomur og báðar Bíldudalsaðkomur þarsem þær standast mörkin. Enginn skyldupívot íöðrum bæjarendapunkti og engar endurteknar physicalbrúnir.
4. Nativepunktar/veður aðeins þarsem raunleið nær literalhnútnum, ekki útfrá leiðarheiti. Nýi punkturinn ekki íeldri pool. Varðveita tier/IDBUTUR/slices/source-Z/systurpunkta Bíldudals/road68/Þröskuldavarnir. Mæla og birta raunspápunktabil; enginn óumbeðinn millipunktapakki við göngin eða áleiðinni.
5. Geometry/data-dispatch, frontendflokkun/identity/dataeligibility, staðaval og sama-stað/noAPI-vörn. Stefnuhlutlaus IS/EN-heiti sem lýsa raunleiðum (Norðfjarðargöng/Fagridalur/norður/suður eftir þvísem ávið). Ekki afrita t.d.„Norðurland“ eftir `via-akureyri`-ID ef geometry fer suðurleið. Data hafnar invalid/óboðnum/mismatch fyrir upstream. Sami spátími allra punkta, nýjasta færð aðskilin, retry/draft/race varðveitt.

## Sannprófun og handoff

Fyrst lítið end-to-end sýni Neskaupstaður↔Egilsstaðir/Reykjavík: réttur valinn punktur, raunhringtorgsferð íbáðaráttir, join<=5mm, réttN/Sdefault og veður/færð. Síðan focused74áttir/allir boðnir kostir gegnum raungeometry-handler/frontend: endpoint/nativepunktar/tier/IDBUTUR/source-policy/slices/mót/global100km/default/dedup/no-edge-repeat/IS-EN/identity. Sérstök próf áhringtorgsframstefnu, reverseSlices og Selfoss98,795km-mörkuninni. Merkt forecastlat/lon/elevation/nativeZ:null/series/cache/beiðnarröð íbáðaráttir áring/norðurströnd/vestfirskum dæmum; invalid/excluded/mismatch/sama-stað án upstream. Parameterize eftir valkosti/beiðnarröð, ekki uppsafnaða langa lykkju eða hærri gömul tímamörk.

Regression úr vistuðum matrix: Vopnafjörður190 +fyrri2856 =vænt **3046eldri samsetningar**; staðfesta úr skrám. geometryId/lengdir/pointIds/pilot/AkranesJ1 og eldri local/R1policy-úttök óbreytt, enginn Neskaupstaðarpunktur áeldri leiðum. Færa núverandi unknown/unmapped Neskaupstaðardæmi yfir áennóinnleiddan stað með sömu assertions, prófa ný pör sérstaklega.

Lint/build og ein loka-fullcoverage meðmaxWorkers2 eftir endanlegan runtime, engin samhliða coverage. Síðasta fullkeyrsla5242/5242próf í280/280skrám PASS,1436,51s. Greina raunbilun og endurkeyra viðeigandi próf; ekki sjálfvirkt önnur heil20+ mínútna svíta eða óskyld affiliate/analytics-vinna. Engin assertion-lækkun/tímamarkahækkun án sýndrar ástæðu.

BoundedChromium Neskaupstaður↔Egilsstaðir360pxIS og↔Reykjavík1280pxEN með raunhandlers/stubupstream: default/boðnir kostir/réttdata/heiti/kort/veður/færð/tímasleði/víxlun/sama-stað/nooverflow. Prófa báðar N/Sleiðir og bíða réttrar data-beiðni við valkostaskipti. Skoða skjámyndir. Raunstaðbundið geometry/data ef þjónusta er ígangi, aðgreint frá stubbum/production.

Skrá cc-report/eigin result-review/CURRENT/þekjuskrá. Vænt eftirlotu: **39UI/38almennir**, af56eru37almennir,Víkfixed,18ekkiUI +Flókalundurutan56. All-pair1482/1407studd/75óstuddVíkpör; staðfesta úr raunlista.51selections/55af56meðvaliðhnit haldast óbreytt. Eigandaprófun aðlokum; ekki loka #493.

## STOP og mörk

STOP ef74réttar áttir/samþykktur endi/raunhringtorgshnútar/localdirectedpolicy eru ekki sannanleg úr retainedgögnum, notuð joins>5mm, eða þarf snap/nýja veitu/annan endpoint/dependency/breiðari routingstefnu. Sýna nákvæma hindrun og minnstu nauðsynlegu breytingu áður en umfang stækkar. Ekki lækka74áttamarkmiðið eða fresta pari sjálfvirkt.

Engin ný Eskifjarðar/Reyðarfjarðar-valstaðavirkjun, Oddsskarðsleið, ETA, ferja, gating/scoring/greiðslubreyting, annar provider eða óumbeðin þétting veðurpunkta. Planarlengdir, punktspá ogDrivingAccessUNVERIFIED; source-role-stefnuregla er MVP-forsenda, ekki opinber staðfesting umferðarréttar. Engin commit/stage/push/deploy/GitHub-skrif.
