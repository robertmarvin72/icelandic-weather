# #493 — Þingeyri: framkvæmdarskýrsla

2026-12-05 · Codex/Ripley, framkvæmd og eigin yfirferð að beinni heimild eiganda. Engin ný Jonesy-samþykkt eða óháð peer-review er fullyrt.

## Afhent

Þingeyri er almennur Frá/Til-staður við alla 18 fyrri netstaðina, báðar áttir: **36 nýjar áttir og 56 boðnar samsetningar**. Þetta nær sérstaklega Bolungarvík, Súðavík, Akranesi og Snæfellsnesi. Nýja staðnum er bætt einu sinni í núverandi Tengistaðir-hóp, með sama korti, tímasleða, nýjustu færð/tilkynningum og almennum IS/EN-stillingum.

UI er nú 20 staðir: 19 almennir netstaðir og Vík fixed-only. Af 56 eigandastöðum eru 18 almennir, Vík aðeins eldri Reykjavík→Vík og 37 ekki í UI. Flókalundur er viðbót utan 56. Þekjuskrá er uppfærð; #493 er áfram opið.

## Gögn og útfærsla

Ný `server_data/winter-route-thingeyri-region.json` varðveitir tvær tier-0 EPSG:3057 línur með IDFERILL/OBJECTID/tier/uppruna/hash: **2399 Vestfjarðavegur–Þingeyri** er nýi tengileggurinn og **2272** geymir samþykkta endpoint-heimild. Einn lesandi staðfestir bókstaflega 2272 START = 2399 END og nýr `thingeyri-route` spápunktur notar samþykkt WGS84 65.86653260/-23.47396873. `nativeZ:null` gefur source-z=0 ekki merkingu staðfestrar hæðar. Enginn nýr millipunktapakki, snap, tengilína eða ný gagnaöflun.

Núverandi Bolungarvíkurgrunnur er endurnýttur úr loader fyrir Þingeyri↔Bolungarvík og sameiginlegar tengingar; hann er ekki afritaður í nýju runtime-skrána. Aðeins nýja Þingeyrar-fjölskyldan sameinar viðbæturnar í staðbundnu samhengi, með útgáfum beggja grunna í identity. Gömlu runtime-skrárnar, helperarnir og þeirra útgáfur eru óbreytt.

Nýr resolver endurnýtir núverandi retained-endpoint composera, með beinum innri svæðisleiðum og núverandi mótum til hrings/Akraness/Snæfellsness. Styttri heild er sjálfgefin, lengri aðgreind heild aðeins ef hún er að hámarki 100.000 m lengri. Lykkju- og samfelluvarnir halda. Fyrst voru sannreynd raunpör við Reykjavík, Akranes, Stykkishólm og Bolungarvík áður en API/UI voru tengd.

Geometry/data-handlerar og frontend hafa afmarkaða Þingeyrar-classification og identity. Option/geometryId er endursent úr geometry-svari; nýja svæðisidentity nær yfir notaða grunna. Canonical sókn er id-röðuð, display-punktar í ferðastefnu og cache-lykill stefnubundinn. Mismatch eða ógild/óboðin leið fær ekki upstream-sókn. Sama-staðar-vörn, submit/retry og draft/race-flæði endurnýtt.

## Sannprófun í þessari keyrslu

- **525/525 próf í 12 skrám:** thingeyriNetworkRoute, bolungarvikNetworkRoute, sudavikNetworkRoute, snaefellsnesNetworkRoute, mixedRingWestfjordsRoute, akranesNetworkRoute, winter-route-data, winter-route-geometry, WinterRoute, winterRouteGeometryResponse, winterRoutePlaces og pages/winterRoutePairParity.
- Nýju prófin ná öllum 36 áttum í raungeometry-handler/frontend og öllum boðnum kostum: raunvertexar/mót innan 5 mm, réttir punktar, engar endurteknar brúnir, IDBUTUR og F2/road68-varnir, default/100 km og höfnun vantaðrar nýrrar identity. Merkt lat/lon/elevation/series og cache-hit sannreynt í báðum áttum og beiðnarröðum fyrir Reykjavík, Akranes og Stykkishólm.
- Fyrri **54 Bolungarvíkur-, 52 Súðavíkur- og 162 Snæfellsnes-samsetningar** óbreyttar í geometryId, nákvæmri lengd og pointIds. Akranes-J1 og eldri API/UI regression standast. Engin regression-próf fjarlægð; talning uppfærð í 20 UI-staði, 380 mögulegar áttir, 343 studdar og 37 óstuddar Vík-tengingar.
- `evidence/measure.mjs` skrifar `matrix.json`: 36 áttir/56 samsetningar, hæsta mælt slice-bil **0,0025451575 m**, innan 5 mm. Hnitlaus N-cut slice-mót sleppt, raunmót mæld. Hámark 23 spápunktar og stærsta mælda punktabil **93,391 km**.
- `evidence/gen-region.mjs` endurkeyrt: tveggja lína runtime-skráin byte-identical. Uppruni, samþykkt WGS84 og tenging við gamla grunninn staðfest án breytinga á honum.
- ESLint á snertum kóðaskrám hreint. Build grænt með fyrirliggjandi Vite chunk-size ábendingu. Engin dependency bætt við.
- Bounded Chromium með raunhandlerum og stubbuðum upstream-svörum: Þingeyri↔Bolungarvík í 360 px IS og Þingeyri↔Stykkishólmur í 1280 px EN. Staðaval, valkostaskipti þar sem boðin, kort/punktar, veður/færð, ArrowRight á tímasleða og víxlun enda standast. Sama Þingeyri í báðum reitum sýnir skilaboð án API-sóknar. Engin lárétt overflow. IS-skjáskot skoðað. Ytri kortaflísar stöðvaðar; lifandi grunnkort ekki sannreynt. Þjóni lokað eftir prófið.

## Mælingar og takmarkanir

Þingeyri↔Ísafjarðaraðkoma 47,454 km, ↔Bolungarvík 57,964 km og ↔Súðavík 62,449 km. Til Reykjavíkur um Bröttubrekku 370,562 km eða Hrútafjörð 459,915 km; bakstefna 370,387/459,741 km. Til Akraness 340,754/430,108 km. Til Stykkishólms um Skógarströnd 312,606 km eða um Vegamót/Bröttubrekku 399,374 km fram/399,361 km til baka. Lengdir eru planar, ekki staðfest akstursfjarlægð eða lögleg akstursstefna; drivingAccess áfram UNVERIFIED.

Stærsta spápunktabil er 93,391 km úr fyrirliggjandi leiðargrunni og áfram sýnt sem punktspártakmörkun. Engin ný punktabílsregla sett. Sami spátími gildir fyrir alla punkta og nýjasta færð er áfram aðskilin. Réttur endpoint-/kaflauppruni er varðveittur; enginn Ísafjarðar-valpunktur notaður sem skyldupivot.

Ekki keyrt: fullsuite, nýtt óháð review eða lifandi veður-/færðarflæði. Bíldudalur, Reykhólar og Drangsnes ekki innleidd hér. Engin ETA, öryggisskor, sjálfvirk hjáleið eða Free/Pro/scoring/greiðslubreyting. Ekkert commit/stage/push/deploy/GitHub-skrif. Næst eigandaprófun og commit-ákvörðun; #493 áfram opið.
