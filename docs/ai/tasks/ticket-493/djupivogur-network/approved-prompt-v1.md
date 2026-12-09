# Owner-approved execution v1

2026-12-09: Eigandi heimilar framkvæmd með „Haltu áfram“. Codex-framkvæmd/eigin úttekt samkvæmt gildandi undantekningu; engin Jonesy-samþykkt fullyrt.

# #493 — Djúpivogur sem almennur Frá/Til-staður

2026-12-09 · Ripley/Codex. Næsta afmarkaða lota eftir Fáskrúðsfjörð, commit `46304191`. Prompt til yfirferðar, ekki framkvæmdarprompt. Gildandi eiganda-undantekning um Codex-framkvæmd/eigin úttekt stendur; engin Jonesy-samþykkt fullyrt.

## Afhending

Tengja Djúpavog við alla 41 núverandi almenna netstaði í báðar áttir: **82 nýjar áttir**. Einn nýr UI-staður og einn nýr bæjar-veðurpunktur. Nota núverandi Frá/Til, leiðarval, kort, veður/færð/tilkynningar, tímasleða og almennar IS/EN-stillingar. Aðrir nýir staðir og Vík utan umfangs. #493 helst opið.

## Sannprófaður grunnur

`server_data/winter-route-approach-selections.json#selections.djupivogur`: SELECTED_PRODUCT_APPROACH/MAP_PRODUCT_APPROVED_VIA_PROMPT, **3761END**, WGS84 **64.65406062/-14.29799027**, native EPSG:3057 **724462.1998132801/469785.7422200404**. Samþykkt bæjaraðkoma á Djúpavogsvegi98 nærri Borgarlandi/íþróttasvæði; ekki færa að höfn eða kalla bæjarmiðju. SourceZ0 verður **nativeZ:null**. Ekki biðja aftur um samþykkt staðarval eða snap vegna sögulegs EXACT_GAP.

Offline-sönnun í `evidence/probe.mjs`, `probe-output.json`, `probe.log`:

- Valinn raw3761: `docs/ai/tasks/ticket-500/acquisition/samples/raw-BATCH-6.json`, SHA256 `ae33e4644b94abc363514507522af5feaf3b4f9a829dce05db16f75c34800c7e`, OBJECTID5568/tier-1/10vertexar.
- Retained runtime-source: `docs/ai/tasks/ticket-501/owner-packages-2026-11-19/vegagerdin-ids/Vegagerdin-faerdferlar-WGS84.geojson`, SHA256 `cab197ad1bdff7d020a782418bb7dfbd7f44297d1e3875d13c36a8a9f57488f2`.3761/OBJECTID4238/tier0/4vertexar, IDBUTUR912010037, road98/VEGHLUTI1. Endapunktur samræmist raw-valinu; ekki jafna innri vertexa ólíkra sourceþrepa.
- Einn nýr localleggur3761, **771.807892m**, báðar áttir. START/v0 native723780.6093966363/470117.51325105364/sourceZ0 tengist literal R1-hnút **3106END/v3/OBJECTID347/tier2 =3589START/v0/OBJECTID924/tier2**, native723780.6097/470117.5108/Z28.2776. XY-bil **2.469756mm**, innan5mm. Ekki krefjast Z-jafnaðar eða færa nativehnúta.
- Afmörkuð ný localpolicy: VEGHLUTI1→both aðeins fyrir3761, eigin policyversion/directionBasis; MVP-forsenda, ekki opinber staðfesting DrivingAccess. Eldri R1/localreglur óbreyttar. Ekki keyra almennan builder sem bætir óviðkomandi leggjum við.
-3762 heldur áfram frá völdum3761END, en retained-gögn sanna ekki aðra R1-tengingu við hinn enda3762. Ekki bæta3762 við eða fullyrða að raunvegurinn sé blindgata.

## Varðveita eldri Djúpavogs-veðurpunkt

`ringOptionsRoute.js` hefur þegar **djupivogur-route**, „Leiðarpunktur nærri Djúpavogi“/„Route point near Djúpivogur“,64.73397433/-14.3387266, source3265/v0, native721864.801/478526.3063/Z20.6113. Hann er annar staður á Hringveginum.

Nýi bæjarpunkturinn skal hafa **djupivogur-town-route** og heitið Djúpivogur. Ekki yfirskrifa, endurnefna eða færa eldri punktinn. Báðir mega birtast þegar þeir liggja á raunleið; rétt aðgreind heiti, native/lat/lon og forecastseries/cache fyrir hvorn. Nýi punkturinn aðeins í eigin context/pool.

## Leiðir og 100km-regla

Probe samsetur locallegg og báðar hráar R1-áttir, og sex western anchor/policy-candidates fyrir hvern Snæfellsnesstað í báðar áttir. Planar sýni frá Djúpavogi:

| Til | Boðnir km |
|---|---|
| Fáskrúðsfjörður |100.726155|
| Reyðarfjörður |116.911251|
| Egilsstaðir |146.378776|
| Reykjavík |520.934127|
| Selfoss |475.832317|
| Stykkishólmur |682.808894 /728.536165 /767.503752|
| Grundarfjörður |689.061277 /749.639828 /788.607415|
| Ólafsvík |707.249542 /775.707834|

Snæfellsnesfjöldi er einnig3/3/2 í bakátt; nákvæmar stefnubundnar lengdir íprobe. Styst er umVegamót/suður; aðrir boðnir umSkógarströnd. Þriðji Grundarfjarðarkostur er um99.546km yfir globalminimum og á að haldast. Lengri Ólafsvíkurkostir utan100km eiga ekki að birtast. Ekki afrita Fáskrúðsfjarðar-Ólafsvíkurþriggja-kosta væntingu. Engin krafa um samhverfar lengdir.

Samsetja **alla heila hráa candidates áður en ein globalminimum+100000m-sía er beitt**, styst default, geometry-dedup og engin endurtekin physicalbrún. Ekki forsía með offered-lista eldra endpoint eða aðeins eftir lengd R1-leggs. Endurnýta scoped bothRingDirections opt-in; gömul defaults/optionID/versions/úttak óbreytt. Aðgreina raunverulega kosti um sama corridor svo ID rekist ekki saman.

## Minnsta heila innleiðing

1. Eigið lítið runtimeJSON með retained3761 eingöngu og source/projection/hash-vörnum. Einn nýr staður/punktur, eigin localpolicyversion/identity/context/cache. Valsskrá og hinir55 eigandastaðir óbreyttir.
2. Endurnýta raw R1/sourcepoint-composition úr Fáskrúðsfjarðar-fjölskyldu með minnsta nauðsynlega export/parameter-yfirborði; ekkert nýtt routingframework. Djúpavogs-localleggur fyrir framan/eftir raun R1-hnút3106END. Beint raw R1par við Fáskrúðsfjörð, Reyðarfjörð og aðra R1-staði; Eskifjörður/Neskaupstaður með núverandi Reyðarfjarðar-localkeðjum. Ekki fara óþarflega í bæjarpívot. Allar gildar norðurstrandar-/Melrakkasléttu-/Bíldudals-/Snæfellsnesaðkomur áður en global-sía er metin.
3. Reyðarfjarðar-intermediatepunktur: canonical2553/R1-native þegar komið er frá Djúpavogi eftir R1; local2812START-framsetning þegar komið er frá Eskifirði/Neskaupstað. Staðfesta gegn rauncoordinates eftir samsetningu, einn logicalpunktur. Eldra2.542925mm-bil má ekki valda snap, tvítekt eða týndum veðurpunkti. Aðeins Neskaupstaðar-grein fullyrði Norðfjarðargöng ef geometry fer þar.
4. Geometry/data-dispatch, frontend classification/identity/dataeligibility, valstaður og sama-stað-noAPI. Nativepunktar aðeins á raunleið með IDBUTUR-vörnum, réttri röð/sourceZ og aðskildu model-elevation. Mæla/birta raunspápunktabil. Rétt IS/EN-heiti eftir raunleið, ekki tæknileg policyheiti.
5. Varðveita tímasleða/sama spátíma allra punkta, nýjustu færð aðskilda, eldri tengla, retry/draft/race. Invalid/excluded/identity-mismatch hafnað áður en upstream er kallað.

## Afmörkuð sannprófun

Byrja með Djúpivogur↔Fáskrúðsfjörður gegnum raunhandlers og viðmót. Síðan allar82 áttir/allir boðnir kostir með raun geometry-handler/frontend, literal endapunktum/source/IDBUTUR/nativeZ/mótum≤5mm, no-edge-repeat, global100km/default/dedup/identity/heiti. Staðfesta sourceZ0→null og nýja/eldra Djúpavogs-ID aðskilin.

Focused próf: Snæfellsnes3/3/2 í báðar áttir, Grundarfjarðar nær100km-kostur inni og Ólafsvíkur lengri kostir úti; Reykjavík/Selfoss einn. Eskifjörður/Neskaupstaður og stefnubundinn Reyðarfjarðarpunktur. Merkt weather/cache/elevation fyrir nýjan bæjarpunkt og eldri nærri-Djúpavogi-punkt, rétt series/lat/lon í báðar áttir og beiðnaröðum. Invalid/excluded/mismatch/sama-stað ánupstream. Parameterize per par/valkost; ekki risalykkja eða hækka gömul timeout til að fela bilun.

Regression: **3430 fyrri +134 Fáskrúðsfjarðarkostir =3564 eldri samsetningar**, nákvæmlega óbreytt geometryId/lengdir/pointIds. Nýtt `djupivogur-town-route` má ekki leka íeldripool; gamalt `djupivogur-route` skal varðveitast þar. Nota strax per-family Node/batched harness úr Fáskrúðsfjarðar-evidence, request-localopts þar sem resolver tekur við þeim; enginn persistentcache. Viðeigandi sharedhelper/staðalista/parity/geometry/data-próf, lint/build. Færa Djúpavogs unknown-sentinel á ennóinnleiddan stað með sömuassertions. Engin sjálfvirk fullcoverage; ekki fullyrða fullsuitePASS ánkeyrslu.

Bounded Chromium með raunhandlers/stubupstream: IS360 Djúpivogur↔Eskifjörður eða Fáskrúðsfjörður; EN1280↔Grundarfjörður, allir3kostir með réttri data-beiðni eftir skipti. Kort/veður/færð/tímasleði/víxlun/sama-stað/nooverflow, skoða skjámyndir. Raunlocalhost geometry/data ef þjónusta ígangi, aðgreina frá stubbum/production.

Skrá cc-report/result-review/CURRENT/þekjuskrá. Vænt eftirlotu: **43UI/42almennir**; af56 eru41almennir,Víkfixed,14ekkiUI +Flókalundurutan56. All-pair1806/1723studd/83óstuddVíkpör.51selections/55af56 með valið hnit óbreytt. Eigandaprófun aðlokum, #493 opið.

## STOP og mörk

STOP ef source/selected3761END stenst ekki, notað mót>5mm,82 réttar áttir eða réttu Snæfellsneskostirnir nást ekki án snap/nýrra gagna/breiðari routingramma. Sýna nákvæma hindrun og minnstu nauðsynlegu breytingu áður en umfangstækkar. Ekki lækka markmiðið eða fela gilda kosti til að fá græn próf.

Enginn3762leggur, aðrir nýir staðir, ný gagnaveita/dependency, Oddsskarðsleið, ETA/brottfararráðlegging, ferja, gating/scoring/greiðslubreyting. Punktspá/planarlengdir/DrivingAccessUNVERIFIED. Ekkert commit/stage/push/deploy/GitHub. Stöðva þegar umbeðið MVP virkar og viðeigandi checks standast.
