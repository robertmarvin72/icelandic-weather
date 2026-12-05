# #493 — Snæfellsnes tengt almenna leiðanetinu

2026-12-05 · Ripley/Codex · Afmarkað framkvæmdarplan til yfirferðar.

Eigandi hefur óskað eftir næsta prompti og heimilað að Codex geti sinnt innleiðingu/prófunum meðan CC/Jonesy eru í vikulás. Þetta skjal er undirbúningur; engin Jonesy-samþykkt er fullyrt og engin ný app-innleiðing hefur hafist. Við framkvæmd hér skal skrá eigandaheimild og sjálfsyfirferð skýrt í CURRENT í stað þess að búa til falska peer-review sögu.

## Afhending

Stykkishólmur, Grundarfjörður og Ólafsvík verða almennir Frá/Til-staðir. Allir tengjast öllum 13 núverandi netstöðum og hver öðrum í báðar áttir: 3×13+3=42 óstefnd pör, 84 áttir. Núverandi netstaðir: Reykjavík (Rauðavatn), Selfoss, Hella, Egilsstaðir, Seyðisfjörður, Borgarnes, Akranes, Búðardalur, Flókalundur, Ísafjörður, Hólmavík, Patreksfjörður og Tálknafjörður. Vík er enn sérstök fixed-route aðkoma, utan þessarar netvíkkunar. Engin önnur staðaviðbót í lotunni og #493 ekki lokað sjálfkrafa.

UI-entrypoint er núverandi Frá/Til-val á Winter Route. Nota Tengistaðir-hóp, sama kort, veðurpunktatöflu, tímasleða, nýjustu færð og sýnilegar tilkynningar. IS/EN kemur úr almennum stillingum. Ekki bæta við nýjum ham eða staðbundnum tungumálahnappi.

## Gögn og fyrsta raunathugun

Lesa AGENTS.md, CLAUDE.md og docs/ai/README.md. Lesa west-coverage/evidence.md **með controlling corrections efst**, measure.mjs/output og Jonesy result-review. Síðan núverandi geometry/data-handlera, geometryComposition, ringNCutOption, mixedRingWestfjordsRoute, borgarnesRingRoute og akranesNetworkRoute. Akranes J1-v2/samfellupróf skal varðveita.

Nota aðeins varðveitt owner-package: docs/ai/tasks/ticket-501/owner-packages-2026-11-19/, einkum vegagerdin-ids/Vegagerdin-faerdferlar-WGS84.geojson og project/Snaefellsnes-Hringvegur.png, Snaefellsnes-fjorar-leidir.png. Ekki ný netöflun eða dependency. Samþykktar aðkomur koma úr server_data/winter-route-approach-selections.json: Stykkishólmur 3466 START, Grundarfjörður 3774 START, Ólafsvík 2698 START; sannreyna endpoint/source/tier sjálfstætt áður en registry er skrifað.

Byrja á litlum offline rauncomposition-prófum: Stykkishólmur↔Búðardalur, Ólafsvík↔Borgarnes og Grundarfjörður↔Akranes. Þau þurfa að sanna báðar áttir, aðkomur og samskeyti í núverandi kjarna áður en allur matrix/UI er byggður. Fyrri graph-mæling er ekki sönnun fyrir handler-stuðningi.

Búðardals-205,4 m „bil“ er afturkallað í úttekt: þekktur budardalur-route vertex úr Westfjörðum liggur á sama source2769 línubúti (collinear innskot), ekki vöntun á vegi. Varðveita þessa raunframsetningu/punkt og tengdar enda-/lengdarforsendur; ekki snap, ný brú eða enduröflun vegna næsta-vertex-mælingarinnar.

## Leiðarstefna þessa MVP — tillaga til yfirferðar

- Tvær ytri tengingar eru raunverulegar: sunnanverð tenging um Vegamót inn á hring og norðaustur um Skógarströnd til Búðardals/vegar60. Ekki senda öll pör nauðug um Borgarnes, Reykjavík eða einn fastan pivot.
- Nota varðveittar venjulegar leiðir 54/55/56/58/574 og nauðsynleg sameiginleg mót; source-whitelist er afmörkuð eftir raunleiðum, ekki allt landsnetið. 570/Jökulháls, F-vegir og ferjur utan umfangs. Ekki klippa allar 54-línur til að þvinga eina heiði: 54 inniheldur líka sameiginleg tengimót.
- Fyrir hvern raunverulega megin-corridor velja stystu heilu staðbundnu aðkomu úr varðveittum venjulegum vegum. Fjórar leiðir eigandakorts (574 kringum jökul, Fróðárheiði54, Vatnaleið56, Heydalsvegur55) eru gagnagrunnur fyrir þetta val, ekki sjálfkrafa fjórir nýir UI-valkostir. Ekki fullyrða að notandi geti valið allar fjórar í þessu MVP.
- Útreikningur heildarleiða taki með bæði tengimöguleika þar sem þeir mynda mismunandi heilar leiðir. Bjóða styttri sjálfgefið og aðeins aðgreinda lengri meginleið ef hún er <=100.000 m lengri. Ekki sýna tvíteknar rúmfræðilegar leiðir undir ólíkum nöfnum. Núverandi hring-suður/norður og Vestfjarða-corridor merking má ekki verða röng þegar komið er inn um Skógarströnd. Litlar IS/EN-merkingar eiga að lýsa raunleið (t.d. um Vegamót/Skógarströnd); ekki smíða almennan valkostaramma eða margfalda alla valkosti án þörfar.
- Innbyrðis Snæfellsnes-pör fá beina samfellda leið í svæðisgrunni, ekki skyldukrók út á hring. 100 km er lengdarmunur heilla valkosta, ekki hámarkslengd leiðar eða hámarksbil veðurpunkta.

Ef þessi meginleiðarafmörkun reynist ósamrýmanleg núverandi stefnu/option-samningi skal sýna nákvæmlega hvaða par og leiðir rekast á og einföldustu ákvörðun áður en önnur routingstefna er innleidd. Ekki minnka afhendingu sjálfkrafa í handvalin pör.

## Geometry, identity og gögn

Lítil rekjanleg svæðisskrá í server_data með aðeins nauðsynlegum source-línum, native EPSG:3057, IDFERILL/OBJECTID/tier/upprunaskrá/hash. Engin frontend-innflutningur server_data. Endurnýta núverandi composition-kjarna og afmarkað mót mynsturs Akranes/Vestfjarða. Ekki búa til nýjan almennan graph-leiðareikni.

Nota bókstaflega vertexa og sannreynda framsetningu móta; þekkt cross-tier mót mæld <=5 mm, enginn snap/skálína. Prófa raunnotaða mótavertexa, ekki eingöngu texta í junctionVersion. Halda geometry-pilot/datasetVersion þess og eldri leiðum óbreyttum. Identity/útgáfur nýju leiðanna taki með alla notaða svæðisgrunna, valda leið og mót. Frontend/backend classification, handler-dispatch og identity-validation verði samræmd; route option komi frá geometry-svari. Gamlar fixed-route slóðir og Vík hegðun varðveitt.

Nýir staðarendapunktar fá spápunkta úr samþykktum aðkomuvertexum. Á nýju svæðisleggjunum velja lítið, sameiginlegt safn rekjanlegra source/vertex-punkta sem raunleiðir nota; a.m.k. einn millipunkt þar sem nýr langur leggur annars hefur aðeins enda og ekkert fyrirliggjandi veður. Nákvæmt lágmarkssafn ákvarðast af mældum leggjunum, ekki handahófskenndum hniti eða sjálfvirku þéttu neti. Mæla stærstu bil og skrá takmarkanir; engin ný bindandi 100 km punktaþéttniregla. Sýna valið safn með uppruna/gap áður en veðursókn er víruð, STOP fyrir víðari punktaöflun.

Endurnýta núverandi on-route registry-punkta án nýrra afrits-id. Aðild eftir bókstaflegu XY og viðeigandi IDBUTUR-vörðum (Þröskuldar/road68), dedupe við mót, id-röðuð canonical sókn aðskilin frá display-röð. Cache-hit má ekki færa spágildi milli punkta eða nota annan gagnagrunn undir sömu identity. Ekki gefa z=0 úr owner-skrá merkingu staðfestrar hæðar.

Færð er nýjasta staða, spá sami valdi tími fyrir alla punkta. Nöfn kafla með fyrirliggjandi IS/EN-nafnakortum og litlum nauðsynlegum viðbótum. Gagnaskortur/stale/notices varðveitt. drivingAccess áfram UNVERIFIED þar sem ekkert nýtt sannar annað, planar lengd merkt sem slík. Engin ETA/öryggisskor/brottfararráðlegging, ný veita, Free/Pro/scoring eða greiðslubreyting.

## Sannprófun og lok

Allar 84 áttir og raunboðnir valkostir í litlu task-local evidence/: source/slices, endar, samfella (sleppa hnitlausum N-cut slice-mótum en alltaf mæla raun svæðismót), engar lykkjur/endurnýting sama leggs, identity, IDBUTUR, sjálfgefið val, <=100 km-munur, veðurpunktar/stærsta bil. Markvisst prófa Ólafsvík↔Stykkishólm, Stykkishólm↔Búðardal, Grundarfjörð↔Akranes og einn austur-/Vestfjarðaáfangastað. Fyrri úttektartölur eru viðmið en ekki harðkóðaðar niðurstöður.

Handler/frontend-parity og merkt-fetch/cache-hit í báðum áttum staðfesti rétta lat/lon/elevation/series; prófa invalid/mismatch/óboðinn valkost og sama stað. Endurkeyra viðeigandi eldri regression, þar með Akranes-J1-prófið; ekki krefjast nýrrar exhaustive herferðar. Lint snertar skrár, build einu sinni ef frontend breytist.

Ein bounded raunvafraprófun með merktum handler-fixtures: raun Frá/Til-entrypoint, víxla enda, kort/veður/færð/valkostir/tímasleði; 360 px IS og 1280 px EN. Ein suðurtenging, ein Skógarstrandarleið og eitt innbyrðis par duga. Ekki kalla stubbaða spá lifandi staðfestingu.

Skrifa cc-report.md (Codex sem framkvæmdaraðili), eigin yfirferð í result-review.md og sannar CURRENT-stöður. Engin Jonesy-samþykkt skálduð. Stoppa þegar umbeðið MVP virkar og focused checks standast. Engin commit/stage/push/deploy/GitHub-skrif eða issue-close. Sýna eiganda hvað virkar og raunverulegar takmarkanir; frekari svæðisþekja er sér framhald.
