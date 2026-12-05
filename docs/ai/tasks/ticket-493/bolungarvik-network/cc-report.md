# #493 — Bolungarvík: framkvæmdarskýrsla

2026-12-05 · Codex/Ripley, framkvæmd og eigin yfirferð að beinni heimild eiganda. Engin ný Jonesy-samþykkt eða óháð peer-review fullyrt.

## Afhent

Bolungarvík tengist öllum17fyrri netstöðunum, báðar áttir: **34 nýjar áttir og54boðnar samsetningar**. Súðavík, Akranes, Borgarnes og Snæfellsnes eru með. Frá/Til-listi, sama-staðar-vörn, báðir API-endapunktar og frontend identity/data-eligibility tengd. Sama kort, tímasleði, almennar IS/EN-stillingar og nýjasta færð/tilkynningar.

UI er nú19staðir:18almennir netstaðir og Vík fixed-only. Af56eigandastöðum eru17almennir, Vík aðeins eldri Reykjavík→Vík og38ekkiUI. Flókalundur er viðbótarstaður utan56. Þekjuskrá uppfærð; #493 er áfram opið.

## Gögn og endurnýting

Ný server_data/winter-route-bolungarvik-region.json: sex tier0 EPSG:3057 línur úr varðveittum owner-pakka, með source/hash/IDFERILL/OBJECTID/tier-provenance. 2216 Bolungarvíkurgöng,3844/3846 Eyrarhlíð og25603/25602 Flugvöllur–Ísafjörður eru notaðir vegbútar. 2215 varðveitir samþykkta endpoint-heimild. Bæjarleggir2041/2246 voru eingöngu í rannsóknarframboði og ekki færðir í runtime-grunn.

Einn lesandi notar2215START, sannreynt sama native-vertex og2216END og samþykkt WGS84 66.14305273/-23.22252110. Einn nýr bolungarvik-route spápunktur þar, enginn nýr millipunktapakki. nativeZ:null merkir að z=0 úr owner-skrá sé ekki staðfest hæð. Enginn snap, ný tengilína eða ný gagnaöflun. Lokaði25602hringtorgshringurinn varðveittur með innri vertexum; leið að Súðavík er ekki skyldukrókur að Ísafjarðar-valpunkti.

Óbreyttar gömlu combined/geometry-pilot skrárnar og útgáfur þeirra. Núverandi mixed/Akranes/Snæfellsnes helperar taka valkvæða viðbótarlínur í staðbundnum dataset-afritum aðeins fyrir nýju fjölskylduna; gömul köll án viðbótar halda hegðun. Nýja svæðisútgáfan, endpoint og valin heild fara í geometry/cache identity. Point pool fær nýja punktinn aðeins í Bolungarvíkur-samhengi og EN-override fyrir nýja kafla er einnig staðbundið. Þýðingar Codex: „Bolungarvík Tunnel“, „Airport–Ísafjörður“; Eyrarhlíð er sérnafn.

Styttri heild sjálfgefin, lengri aðgreind heild aðeins <=100.000m lengri. Engir endurteknir leggir/lykkjur eða tvítekin rúmfræði boðin. Canonical veðursókn id-röðuð, birting eftir ferðastefnu. Þröskulda/road68-varnir haldnar. Sama spátími allra punkta og nýjasta færð aðskilin.

## Sannprófun hér

- Fyrsta gátt: rauncomposition Bolungarvík↔Reykjavík,↔Akranes,↔Stykkishólmur og↔Súðavík áður en handlers/UI tengd. Allt gengur upp með nýju sex línunum og núverandi mótum.
- **519/519 próf í11skrám:** bolungarvikNetworkRoute, sudavikNetworkRoute, snaefellsnesNetworkRoute, mixedRingWestfjordsRoute, akranesNetworkRoute, winter-route-data, winter-route-geometry, WinterRoute, winterRouteGeometryResponse, winterRoutePlaces og pages/winterRoutePairParity.
- Nýju prófin: allar34áttir í raungeometry-handler/frontend, raunendapunktar/samskeyti <=5mm, engar tvíteknar brúnir, rétt lengd/default/100km, on-route registry/IDBUTUR og F2/road68, vantaðri identity hafnað. Merkt lat/lon/elevation/series og cache-hit í báðum áttum og báðum beiðnarröðum fyrir Reykjavík/Akranes/Stykkishólm. Mismatch/ógild beiðni nær ekki upstream.
- **52fyrri Súðavík-samsetningar** óbreyttar í geometryId/nákvæmri lengthM/pointIds. Fyrra **162Snæfellsnes-snapshot** einnig sannreynt í Súðavík-prófunum. Eldri mixed/Akranes-J1/API/UI regression græn. Engin regression-próf felld niður; fjöldapróf uppfærð í19UI/342áttir alls,307studdar og35óstuddar Vík-tengingar.
- evidence/measure.mjs → matrix.json:34áttir/54samsetningar, hæsta mælda slice-bil **0,0025451575m**, innan5mm. Ómælanlegum N-cut slice án XY sleppt, raunmót mæld. Allt að24spápunktar.
- evidence/gen-region.mjs endurkeyrt: runtime-skráin **byte-identical**. Samþykkt WGS84/source-mót staðfest og gamla hring-/Vestfjarðagrunni ekki breytt.
- ESLint snertar skrár hreint. Build grænt, fyrirliggjandi Vite chunk-size ábending stendur. Engin dependency bætt við.
- Bounded raun Chromium: Bolungarvík↔Súðavík360px IS og↔Stykkishólmur1280px EN. Raunhandlers/upstream-stubbar, staðaval, valkostir þar sem boðnir, kort/punktar, veður/færð, ArrowRight á tímasleða og víxlun enda standast; engin lárétt overflow. IS-skjáskot skoðað. Ytri kortaflísar lokaðar í prófinu, svo lifandi grunnkort ekki sannreynt. Þjóninum lokað eftir keyrslu.

## Mælingar og mörk

Bolungarvík↔Ísafjarðaraðkoma10,539km,↔Súðavík31,766km. Til Reykjavíkur umBröttubrekku413,857km ogHrútafjörð494,256km; bakstefna413,683/494,082km. Til Akraness384,050/464,449km. Til Stykkishólms umSkógarströnd355,901km ogumVegamót/Bröttubrekku442,669km fram/442,656km til baka. Allt planar, ekki staðfest akstursfjarlægð eða lögleg akstursstefna; drivingAccess áfram UNVERIFIED.

Stærsta mælda spápunktabil **106,311km** á núverandi Djúpleiðargrunni. Ekki bætt við nýjum punkti þar í þessari lotu; punktspártakmörkun sýnd. Bolungarvík↔Súðavík hefur aðeins tvo endapunkta, bil31,766km; Ísafjarðar-spápunktur er ekki lánaður af annarri leið sem fer inn á valpunkt Ísafjarðar.

Ekki keyrt: fullsuite, nýtt óháð review eða lifandi veður/færðarflæði. Engin ETA, öryggisskor, Free/Pro/scoring/greiðslubreyting eða sjálfvirk hjáleið. Hinir4Vestfjarðastaðirnir ekki innleiddir. Ekkert commit/stage/push/deploy/GitHub-skrif. Eigandi getur nú prófað lotuna og ákveðið commit; #493áframopið.
