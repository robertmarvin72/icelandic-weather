# #493 — Bíldudalur: framkvæmd og sannprófun

2026-12-05 · Codex/Ripley að beinni heimild eiganda. Eigin yfirferð; ekkert óháð Jonesy-review fullyrt.

## Afhent

Bíldudalur er almennur Frá/Til-staður við alla 19 fyrri netstaðina í báðar áttir: **38 nýjar áttir / 98 boðnar samsetningar**. Núverandi staðaval, víxlun, kort, veður/færð/tilkynningar, tímasleði og IS/EN-stillingar endurnýtt. Sama-staðar-vörn sækir ekki API.

Nú eru 21 UI-staðir: 20 almennir netstaðir og Vík fixed-only. Af 56 eigandastöðum eru 19 almennir, Vík fixed-only og 36 ekki í UI; Flókalundur er viðbót utan 56. #493 er áfram opið.

## Gögn og leiðaval

Ný sjö-línu runtime-skrá úr varðveittum owner-pakka: 2273 endpoint, 2088 Hálfdán, 3111 Bíldudalur–flugvöllur og 34243/2997/2319/2318 austari veg63. IDFERILL/OBJECTID/tier/uppruni/hash og raunvertexar varðveitt. Engin ný öflun, snap eða tengilína. Eldri svæðisskrár og útgáfur óbreyttar; Þingeyrar-/Bolungarvíkurgrunnur endurnýttur án afritunar.

Endpoint er samþykkt2273START=2088END=3111START, WGS84 65.67709936/-23.61288347. Þrír nýir punktar: bildudalur-route úr2273vertex0; halfdan-route úr2088vertex45 (65.64612116/-23.69891057); bildudalsvegur-route úr2319vertex27 (65.62503707/-23.47814642). Innri vertexar valdir nær miðri planar chainage: 7,246km á14,539km Hálfdánarlegg og17,763km á35,633km austurlegg. Þetta er ekki mælistöð/hæsti punktur. Source-z=0 gefur nativeZ:null. Uppruni/hnit skráð áður en API var tengt; sjá evidence/point-selection.json og gen-region.mjs.

Ný afmörkuð leiðafjölskylda notar fyrirliggjandi retained-endpoint composera. Hálfdán/flugvöllur eru aðgreindar raunleiðir með sitthvorum gaffalleggnum útilokuðum í nýja samhengi. Heilar samsetningar við hringleið/Akranes/Snæfellsnes bornar saman við eina stystu heild. Boðnir kostir aðeins <=100.000m lengri; sama rúmfræði ekki tvítalin. IS/EN-heiti segja raunleið og corridor. Til Tálknafjarðar er austurleið101,068km lengri og ekki boðin; til Patreksfjarðar75,393km lengri og báðar boðnar. Reykjavík: airport63/Bröttubrekka og Hálfdán/Bröttubrekka innan marka ásamt airport63/Hrútafirði, en Hálfdán/Hrútafjörður fellur út á heildarsamanburði.

Identity/cache bindur nýjan grunn og endurnýttar útgáfur. Option/geometryId kemur úr geometry-svari; data endurreiknar og hafnar mismatch/ógildu/óboðnu vali fyrir upstream. Canonical sókn id-röðuð; display í ferðastefnu. Hálfdán-punktur kemur aðeins á Hálfdánarleið, austurpunktur aðeins á flugvallarleið. Gömlu F2/road68-varnir halda.

## Sannprófun

- 532 einstök focused próf í13skrám standast eftir tvær talningar-/umfangsvæntingar uppfærðar. Aðalkeyrsla:531PASS/1eldri vænting taldi Bíldudal enn óinnleiddan; geometry-skráin síðan endurkeyrð142/142PASS. Fyrri45prófa keyrsla hafði einnig gamla20staða væntingu sem var uppfærð í21 áður en aðalkeyrslan fór. Óinnleidd Drangsnes-aðkoma varðveitir eldri unsupported-prófið. Ekkert regression-próf fjarlægt.
- Skrár: bildudalurNetworkRoute, thingeyriNetworkRoute, bolungarvikNetworkRoute, sudavikNetworkRoute, snaefellsnesNetworkRoute, mixedRingWestfjordsRoute, akranesNetworkRoute, winter-route-data, winter-route-geometry, WinterRoute, winterRouteGeometryResponse, winterRoutePlaces og pages/winterRoutePairParity.
- Nýju7prófin ná38átta handler/frontend-parity, öllum98kostum, réttum on-route punktum, mótum<=5mm, engum endurteknum brúnum, endpoint, default/100km og Tálkna/Patreks mörkum. Merkt lat/lon/elevation/series og cache-hit prófað í báðum áttum/beiðnarröðum fyrir Reykjavík/Akranes/Stykkishólm og alla boðna kosti þeirra. Höfnunarpróf styrkt fyrir óboðinn airport63/Tálkna-kost og endurkeyrt PASS; frontend skilar option_outside_distance_limit, ekki almennu unsupported.
- Fyrri56Þingeyrar/54Bolungarvíkur/52Súðavíkur/162Snæfellsnes-samsetningar óbreyttar í geometryId/lengd/pointIds. Akranes/J1 regression græn. Heildarparity:420áttir,381studdar,39óstuddar Vík-tengingar.
- evidence/matrix.json:38áttir/98kostir, maxslice0,0025451575m, max25spápunktar, stærsta spápunktabil93,391km. Hnitlaus synthetic N-cut mót sleppt; ný raunmót mæld. Generator endurkeyrður byte-identical.
- ESLint á snertum kóðaskrám hreint; production build grænt með fyrirliggjandi chunk-size ábendingu. Engar dependencies.
- Bounded Chromium: Bíldudalur↔Tálknafjörður360pxIS og↔Stykkishólmur1280pxEN. Raunhandlerar/stubbaður upstream. Staðaval, boðnir valkostir og þeirra punktaaðild, kort, veður/færð, ArrowRight á tímasleða, víxlun og sama-staðar-skilaboð án API standast. Engin lárétt overflow. EN-skjáskot skoðað; sjá browser-results.json/skjáskot. Ytri kortaflísar stöðvaðar; ekki lifandi grunnkortspróf. Þjóni lokað.

## Mörk og afhending

DrivingAccess UNVERIFIED; planar lengdir ekki staðfest akstursfjarlægð/akstursheimild. Punktspá og fyrirliggjandi93,391km hámarksbil sýnt sem takmörkun; engin staðhæfing um samfellda spá. Sami spátími fyrir alla punkta, nýjasta færð aðskilin. Fullsuite, lifandi veður/færð og nýtt óháð peer-review ekki keyrt. Engin ETA, öryggisskor, sjálfvirk hjáleið eða Free/Pro/scoring/greiðslubreyting.

Næst eigandaprófun Bíldudalur↔Tálknafjörður og↔Stykkishólmur og commit-ákvörðun. Reykhólar/Drangsnes og frekari landþekja bíða; #493 ekki lokað. Ekkert commit/stage/push/deploy/GitHub-skrif.
