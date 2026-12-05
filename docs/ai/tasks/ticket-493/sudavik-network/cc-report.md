# #493 — Súðavík: framkvæmdarskýrsla

2026-12-05 · Codex/Ripley að beinni framkvæmdarheimild eiganda. Eigin prófun/yfirferð hér; engin Jonesy-samþykkt eða nýtt óháð peer-review fullyrt.

## Afhent

Súðavík er almennur Frá/Til-staður við alla 16 fyrri netstaðina, báðar áttir: **32 nýjar áttir, 52 boðnar samsetningar**. Hún birtist einu sinni í Tengistaðir-hópi, með sama staðar-vörn og núverandi korti, tímasleða, færð/tilkynningum og almennum IS/EN-stillingum. Vík heldur eldri fixed-route hegðun.

Nú eru 18 UI-staðir: 17 almennir netstaðir og Vík. Af samþykktum56 eru16 almennir, Vík aðeins eldri fast leið og39 enn ekki í UI; Flókalundur er viðbót utan56. Þetta er ekki lokun #493 eða full landsþekja.

## Minnsta breytingin

Einn endpoint-lesandi les bókstaflegan source3535 vertex0 úr óbreyttum westfjords-region-combined.json. Þar er núverandi sudavikurhlid-route spápunktur þegar fyrir, sömu native-hnit og samþykkt WGS84 66.02459271/-22.99225430. Hann er endurnýttur undir sama id og merkjum („Nærri Súðavík“/„Near Súðavík“). **Engin ný geometry-skrá, geometry-öflun eða spáhnit.**

Þrír litlir endurnýtingarfletir í fyrri composerum: mixed og Akranes geta tekið raunendapunkt í staðbundnu afriti endpoints; Snæfellsnes hefur litla aðkomu að núverandi samsetningar-/lokafrágangsföllum. Gömlu föllin halda sjálfgefnum köllum og allowlistum. On-disk regionVersion/datasetVersion og eldri endpoint-töflur ekki breytt. Ekki 16 harðkóðaðar sérleiðir eða nýr almennur leiðareiknir.

Nýr sudavikNetworkRoute setur saman innri Vestfjarðaleiðir beint, hring-/Borgarnes-pör með núverandi Bröttubrekku/Hrútafjarðarmótum, Akranes með sömu J1/J2-reglu og Snæfellsnes með sama Vegamót/Skógarstrandargrunni. Styttri leið sjálfgefin og lengri aðgreind heild aðeins <=100.000 m lengri. Lykkju-/samfelluvarnir endurnýttar. Fyrst voru raunprófuð Reykjavík, Akranes og Stykkishólmur í báðar áttir áður en handlers/UI voru tengd.

Báðir API-handlerar og frontend fá afmarkaða sudavik-classification/identity. sudavikVersion bindur raunendapunkt og svæðisútgáfur; geometryId tekur með útgáfur/leið og stýrða hringgrunninn. Option/geometryId úr geometry-svari endursent í data-request. Canonical forecast-sókn id-röðuð, birting í ferðastefnu, eigin stefnubundinn cache-lykill. Ógild eða óboðin leið og geometry-mismatch fá ekki upstream-sókn.

## Sannprófun hér

- **513/513 próf, 10 skrár:** sudavikNetworkRoute, snaefellsnesNetworkRoute, mixedRingWestfjordsRoute, akranesNetworkRoute, winter-route-data, winter-route-geometry, WinterRoute, winterRouteGeometryResponse, winterRoutePlaces og pages/winterRoutePairParity.
- Nýju prófin ná öllum32 í raungeometry-handler/frontend og öllum boðnum kostum: endpoint-registry, IDBUTUR/XY-aðild, hnitmót, engar endurteknar brúnir, 100km-regla/default, vantaðri nýrri identity hafnað og forecast-cache-hit. Merkt lat/lon/elevation/series prófuð í báðum beiðnarröðum fyrir Reykjavík, Akranes og Stykkishólm.
- Fyrri **162 Snæfellsnes-samsetningar** bornar saman við varðveitt matrix: geometryId, nákvæm lengthM og pointIds óbreytt. Akranes-J1-v2 og eldri mixed/handler-próf græn. Engin regression-próf fjarlægð; UI-talning uppfærð í18staði/306áttir,273studdar/33óstuddar Vík-tengingar.
- evidence/measure.mjs → matrix.json: **32 áttir/52 samsetningar**, hámarks mælt slice-bil **0,0025451575 m**, innan5mm. N-cut slice án XY sleppt, mæld mót til staðar á hverri leið. Mestu24spápunktar.
- ESLint á snertum kóðaskrám hreint. Production build grænt, fyrirliggjandi Vite chunk-size ábending áfram. Engin ný dependency.
- Bounded Chromium, raun Frá/Til-entrypoint með raunhandlerum og stubbuðum upstream-svörum: Súðavík↔Reykjavík í360px IS, Súðavík↔Stykkishólmur í1280px EN. Staðaval, valkostaskipti, kort/punktar, veður/færð, raun ArrowRight á tímasleða og víxlun enda standast; engin lárétt overflow. EN-skjáskot skoðað. Ytri kortaflísar stöðvaðar, svo línur/punktar sýnileg en lifandi grunnkort ekki sannreynt. Vite/Chromium keyrð saman í heimilaðri localhost-keyrslu og lokað eftir próf.

## Mælingar og mörk

Súðavík→Reykjavík um Bröttubrekku418,342km eða Hrútafjörð462,491km; bakstefna418,168/462,316km. Súðavík→Akranes388,535/432,683km. Súðavík↔Stykkishólmur um Skógarströnd360,386km; um Vegamót/Bröttubrekku447,155km fram/447,141km til baka. Allt planar, ekki staðfest akstursfjarlægð eða lögleg akstursstefna; drivingAccess enn UNVERIFIED.

Stærsta spápunktabil **106,311km** á núverandi Djúpleiðargrunni; ekki fyllt með nýjum gögnum í þessari lotu, sýnt sem punktspártakmörkun. F2/road68-varnir halda og punktur sem aðeins liggur á systurleið er ekki lánaður. Sameiginlegur spátími og nýjasta færð áfram aðskilin.

Ekki keyrt: nýtt peer-review, fullsuite eða lifandi veður-/færðarpróf. Stuðningur annarra fimm Vestfjarðastaða ekki fullyrtur. Engar breytingar á Free/Pro/scoring/greiðslum, ETA eða öryggisráðleggingum. Ekkert commit/stage/push/deploy/GitHub-skrif. Þekjuskrá uppfærð; eigandi ákveður prófun/commit, #493 áfram opið.
