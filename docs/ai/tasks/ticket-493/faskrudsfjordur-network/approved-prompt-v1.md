# Owner-approved execution v1

2026-12-09: Eigandi heimilar framkvæmd með „Halt áfram“. Framkvæmd og eigin úttekt samkvæmt gildandi eiganda-undantekningu; engin Jonesy-samþykkt fullyrt. Eftirfarandi umfang varðveitt.

# #493 — Fáskrúðsfjörður sem almennur Frá/Til-staður

2026-12-09 · Ripley/Codex. Eigandi bað um áframhald eftir Reyðarfjarðar-lotuna, committaða sem `3b61174c`. Þetta er afmarkað prompt til yfirferðar, ekki samþykkt framkvæmdarprompt. Gildandi eiganda-undantekning um framkvæmd/eigin úttekt stendur; engin Jonesy-samþykkt búin til.

## Afhending

Tengja Fáskrúðsfjörð við alla **40 núverandi almenna netstaði í báðar áttir: 80 nýjar áttir**. Einn nýr UI-staður og einn logical veðurpunktur. Engir nýir vegleggir eða stefnuregla. Nota fyrirliggjandi Frá/Til, leiðarval, kort, veður/færð/tilkynningar, tímasleða og almennar IS/EN-stillingar. Djúpivogur/aðrir nýir staðir og Vík utan umfangs. #493 helst opið.

## Samþykktur staðarpunktur og source

`server_data/winter-route-approach-selections.json#selections.faskrudsfjordur`: SELECTED_PRODUCT_APPROACH/MAP_JUNCTION_APPROVED_VIA_PROMPT, **2536END**, nativeEPSG:3057 **733763.5297/501861.908**, WGS84 **64.93458924724804/-14.051426350254996**. Þetta er samþykkt bæjaraðkoma við tengingu Hringvegar og Búðavegar955, ekki bæjarmiðja. Ekki biðja aftur um sama staðarval, velja eldri ósamþykktan2536START við gangamunna eða færa punktinn inn í bæinn. Eldri access_statusEXACT_GAP heimilar ekki snap og gengur ekki framar nú staðfestri native-tengingu.

Staðfest í `evidence/probe.mjs`, `probe-output.json` og `probe.log`:

- Source `docs/ai/tasks/ticket-483/samples/wfs-vegnr1-all.json`, SHA256 `305f60d6f1f17918c058cbd047735681e56d6f9aad99f9e16f50de9419d6983a`: valinn2536/OBJECTID5271/tier-1/69vertexar. `road-links.csv` staðfestir sama END; SHA256 `bf25ff0f68f0d7e7b46f4beb3fa7619c6e91fd8a1ad7c3f8d71eb24937db10c7`.
- Núverandi R1-runtime:2536END/v2/OBJECTID627/tier2/3vertexar, IDBUTUR911440037. LiteralXY-alias **3843START/v0/OBJECTID1099/tier2/5vertexar**. Endapunktarnir samræmast rawtier-1; innri geometría þrepanna er ekki jöfnuð.
- **Valda2536END hefur sourceZ0 → nativeZ:null.** Alias3843START hefurZ3.845 á sömuXY. Ekki afrita3.845 sem hæð valda punktsins eða krefjast samaZ sem tengiskilyrðis. Source-Z allra geometryvertices er varðveitt, líka þegar leiðin byrjar á3843. Veðurlíkanselevation er sérsvið.
- Engin ný sourceöflun/runtimevegJSON/policy/dependency. R1pilot/-1/-2/-3/AkranesJ1 og fyrirliggjandi8+1localreglur óbreyttar.

## Raunleiðarsýni og 100km-reglan

| Frá Fáskrúðsfirði | Planar km, boðin sýni |
|---|---|
| Reyðarfjörður |16,185097, einn kostur|
| Egilsstaðir |45,652621, einn kostur|
| Eskifjörður |33,316054; öfugt33,313231|
| Neskaupstaður |51,852105; öfugt51,849282|
| Reykjavík |620,116666 suður /661,197717 norður|
| Selfoss |575,014857, einn kostur; hinn706,179856 er131,164999km lengri|
| Ólafsvík |713,949265 umSkógarströnd;714,450521 umVegamót/styttri hringátt;806,432082 umVegamót/lengri hringátt|

**Ekki afrita Selfoss-tveggja-kosta væntingu frá fyrri lotu.** Í hina áttina eru575,026275/706,122644km; munur131,096369km. Hinn kosturinn er rétt útilokaður samkvæmt sömu global100km-reglu.

### Nauðsynleg afmörkuð breyting á vestur-candidates

Fyrri `composeRetainedRingCandidates` velur aðeins styttri hringlegg við vesturanchora með `composeRingLegToPoint`. Sú stytting nægir ekki fyrir nýja sourcepunktinn: við Vegamót/Borgarnes er munurinn **91,981561km áfram/92,050191km öfugt**, innan100km. Fyrri Reyðarfjarðar/Neskaupstaðar-sönnun124km gildir ekki hér.

Probe samsetur báðar hringáttir og locallegg frá öllum þremur vesturanchorum fyrir þrjá Snæfellsnesstaði, í báðar áttir. Fyrir Ólafsvík eru **þrír** heilir kostir innan eins global100km; lengri Vegamót-kosturinn er92,483km yfir stysta kostinum. Öfugt:713,949265/714,437347/806,487539km, einnig þrír. Stykkishólmur og Grundarfjörður hafa tvo boðna kosti í sýnum; ekki bjóða lengri Vegamót-kost sjálfvirkt af því hringleggurinn einn stenst100km — heila leiðin þarf að standast globalminimum.

Við hina tvo anchorana er hringáttamunur160,941/161,010km og261,883/261,951km (nákvæm gildi íprobe), utan100km. Ekki nota þessa niðurstöðu til að fela Vegamót-kostinn. Bæta við minnsta opt-in-yfirborði fyrir **báðar hráar hringáttir á nýju Fáskrúðsfjarðarpörunum** áður en localleggur, global100km og dedup eru metin. Eldri callers halda default-hegðun, optionIDum, útgáfum og úttaki. Enginn nýr almennur routingrammi. Aðgreina optionID fyrir tvo raunverulega hringkosti um sama corridor; ekki skrifa annan yfir hinn.

## Eskifjörður/Neskaupstaður og Reyðarfjarðarpunkturinn

Þessi tvö targetpör fara frá nýja R1-endapunktinum að **canonical Reyðarfjarðar-R1-hnút2553START**, svo eftir núverandi localkeðjum. Reikna báðar R1áttir að hnútnum, samsetja heila leið og sía síðan global100km; ekki búa til brú eða fara í óþarfa bæjarpívot fyrir önnur pör.

Mikilvægt við intermediate `reydarfjordur-route`:

- Fáskrúðsfjörður→Eskifjörður/Neskaupstaður: R1leggur fyrst, geometry heldur canonicalReyðarfjarðarXY við samsetninguna; nota source2553/tier2-framsetningu.
- Eskifjörður/Neskaupstaður→Fáskrúðsfjörður: localleggur fyrst, geometry heldur literal2812START/tier0-framsetningu; nota þá nativeframsetningu sama logicalpunkts.
- Frávikið er fyrirliggjandi2,542925mm, innan5mm. Probe staðfestir nákvæmlega hvaða framsetning er á rauncoordinates í hvora áttina. Eitt ReyðarfjarðarID/ein veðurfærsla, hvorki tvítekt né punktur felldur út vegna rangrar nativeframsetningar. Eldri leiðir óbreyttar.

Nota scopedcontext/forecastdefinitions eftir pari og stefnu, líkt og fyrirliggjandi Reyðarfjarðarframsetningar. Fyrir Fáskrúðsfjörður↔Reyðarfjörður er hreinn R1leggur með canonicalReyðarfjarðarpunkti. Aðeins targetNeskaupstaður fer umNorðfjarðargöng á þessum localgreinum; heiti annarra kosta mega ekki fullyrða það. Heiti Fáskrúðsfjarðarganga/Fagradals aðeins þar sem raungeometry fer þar.

## Minnsta heila innleiðing

1. Lítið endpoint/forecastpoint-module fyrir2536END í núverandi R1-gögnum, `faskrudsfjordur-route`, nativeZ:null. Einn logicalpunktur og einn nýr UIstaður; engin sourcebreyting/runtimevegJSON. Valsskrá/staðaskrá og hinir55eigandastaðir óbreyttir.
2. Eigið namespace/context/identity/versions/cache. Endurnýta núverandi rawring-/northern-/corridorhelpera og localleggi; minnsta nauðsynlega export/opt-in-helper yfirborð heimilt. Beint R1par við Reyðarfjörð, R1+localpör við Eskifjörð/Neskaupstað, fyrirliggjandi composition við hina37 staðina. Request-localopts endurnýtt; enginn nýr globalcache.
3. Allar40tengingar íbáðaráttir. Heilir hráir candidates úr báðum Hringvegsáttum, gildum norðurstrandar-/Melrakkasléttuaðkomum, báðum Bíldudalsaðkomum og báðum Vegamót-hringáttum. Ein globalminimum+100000m-sía, stystudefault, geometrísk dedup og engar endurteknar physicalbrúnir. Ekki binda regluna við ákveðna bæi eða þvinga gagnsamhverfu.
4. Nativepunktar aðeins á literalXY-hnútum raunleiðar með IDBUTUR-vörnum, réttri röð og einni logicalfærslu. Réttur Reyðarfjarðar-intermediatepunktur eftir stefnu. Nýr Fáskrúðsfjarðarpunktur aðeins íeiginpool. NativeZ aðgreint frá líkanselevation; engir óumbeðnir millipunktar. Mæla/birta raunspápunktabil.
5. Geometry/data-dispatch, frontendflokkun/identity/dataeligibility, valstaður og sama-stað-noAPI. Rétt IS/EN-heiti eftir raunleið, ekki tæknilegum `uncut/n-cut`-heitum. Invalid/excluded/mismatch hafnað fyrirupstream. Varðveita tímasleða, samaspátíma allra punkta, nýjustufærð aðskilda, retry/draft/race og eldri tengla.

## Sannprófun og handoff

Byrja með Fáskrúðsfjörður↔Reyðarfjörður og↔Eskifjörður gegnum raunhandlers/viðmót: réttur valinn endapunktur, eitt endpoint og rétt intermediateReyðarfjarðarframsetning í hvora áttina. Síðan focused80áttir/allir boðnir kostir með raungeometry-handler/frontend, source/tier/IDBUTUR/nativeZ/endapunktum/mótum<=5mm, no-edge-repeat, global100km/default/dedup/heiti/identity.

Sérpróf: Ólafsvík hefur þrjá kosti íbáðaráttir, lengri Vegamót-kostur ekki yfirskrifaður eða forsíaður; Stykkishólmur/Grundarfjörður ekki ranglega stækkuð; Selfoss einn kostur og hinn útilokaður með raun131km-mun. AliasZ3.845 má ekki smitast íselectednativeZ:null. Merkt weather/cache/elevation íbáðaráttir/báðum beiðnaröðum, rétt lat/lon/series fyrir Reyðarfjarðarpunkt og nýjan endpoint, einn logicalpunktur. Invalid/excluded/mismatch/sama-stað ánupstream. Parameterize eftirpari/valkosti/beiðnarröð, ekki risalykkja eða hærri gömul tímamörk.

Regression úr vistuðum matrix: **3300fyrri +130Reyðarfjarðarkostir =3430eldri samsetningar**, óbreytt geometryId/lengdir/pointIds og enginn nýr punktur íeldripool. Viðeigandi sharedhelper/Neskaupstaðar/Eskifjarðar/Reyðarfjarðarpróf, geometry-API, staðalisti/parity, lint/build. Færa unknown/unmapped Fáskrúðsfjarðarsentinel áennóinnleiddan stað með sömuassertions; nýpör sérstaklega. Engin sjálfvirk nýfullcoverage samkvæmt afmörkuðu MVPplani; ef raunbilun sýnir víðariáhrif velja minnstu viðeigandi viðbótarsannprófun ogskýra ástæðu. Aldrei fullyrða fullsuitePASS ánniðurstöðu.

BoundedChromium: IS360 Fáskrúðsfjörður↔Eskifjörður, EN1280↔Ólafsvík (allir þrír kostir). Raunhandlers/stubupstream, réttdata eftir hver valkostaskipti, réttheiti/kort/veður/færð/tímasleði/víxlun/sama-stað/nooverflow. Bíða réttrar data-beiðni og skoða skjámyndir. Raunlocalhostgeometry/data efþjónusta ígangi, aðgreint frástubbum/production.

Skrá cc-report/result-review/CURRENT/þekjuskrá. Vænt eftirlotu: **42UI/41almennir**, af56eru40almennir,Víkfixed,15ekkiUI +Flókalundurutan56. All-pair1722/1641studd/81óstuddVíkpör.51selections/55af56meðvaliðhnit óbreytt. Eigandaprófun aðlokum; #493 áfram opið.

## STOP og mörk

STOP ef2536END/3843START stenst ekki literalXY/sourcegögn, notað mót>5mm,80réttaráttir eða þrír réttir Ólafsvíkurkostir nást ekki án snap/nýrra gagna/breiðari routingramma, eða nativeframsetningar Reyðarfjarðarpunkts krefjast breiðari gagnasamningsbreytingar. Sýna nákvæma hindrun og minnstu nauðsynlegu breytingu áður en umfangstækkar. Ekki lækka80áttamarkmiðið, frestapari eða fella rétta hringátt út til að fá græn próf.

Engin nýDjúpavogsvalstaðavirkjun, Oddsskarðsleið, ETA/brottfararráðlegging, ferja, gating/scoring/greiðslubreyting, provider eða dependency. Punktspá/planarlengdir/DrivingAccessUNVERIFIED. Engin commit/stage/push/deploy/GitHub-skrif. Stöðva þegar umbeðið MVP virkar og viðeigandi próf standast.
