# #493 — Snæfellsnes: framkvæmdarskýrsla

2026-12-05 · Codex/Ripley, framkvæmd og eigin yfirferð að beinni beiðni eiganda meðan CC/Jonesy eru í vikulás. Engin Jonesy-samþykkt eða óháð lokaúttekt er fullyrt.

## Afhent

Stykkishólmur, Grundarfjörður og Ólafsvík tengjast öllum 13 fyrri almennu netstöðunum og hver öðrum, báðar áttir: **84 nýjar áttir**, **162 boðnar samsetningar**. Staðalistinn er nú 16 almennir netstaðir auk eldri fixed-route Vík; almennir staðir tengjast allir sín á milli. Þetta er ekki öll 56 staða þekjan.

Nýr snaefellsnesNetworkRoute resolver notar núverandi geometryComposition/N-cut kjarna. Smá útflutningur úr akranesNetworkRoute endurnýtir núverandi Akranes-aðkomuval við bókstaflegan hringpunkt; eldri Akranes-pör breyttust ekki. Nýja lotan bætir ekki almennum graph-reikni við. Regiongrunnur er sameinaður fyrir þessa nýju leiðafjölskyldu við núverandi Vestfjarðagrunn, án breytinga á þeim gömlu skrám eða resolverum.

Frá/Til-listi, frontend/backend pair-classification, identity, geometry/data dispatch og IS/EN-valkostatextar tengdir. Tímasleði og almennar tungumálastillingar varðveitt. Færð er nýjasta staða óháð spátíma. Nýjar cache-identity taka með staði/stefnu/valkost, rúmfræði, hringgrunn og útgáfur svæðisgrunna. Canonical veðursókn er id-röðuð, display-punktar eftir ferðastefnu.

## Leiðir og gögn

- Varðveitt owner-GeoJSON, engin ný netöflun. 46 afmarkaðar source-línur í server_data/winter-route-snaefellsnes-region.json. Venjulegir vegir 54/55/56/58/574 og fjórir nauðsynlegir tengibútar; enginn 570/F-vegur eða ferja.
- Endar úr samþykktum vertexum: 3466 START, 3774 START, 2698 START. Native EPSG:3057 og uppruni/hash varðveitt; script evidence/gen-region.mjs endurgerir skrána.
- Budardalur-route er bókstaflegur þekktur collinear vertex úr source2769, 0 m frá owner-línubúti. Hann er varðveittur í nýja grunninum, ekki skálduð brú vegna eldri 205,4 m nearest-vertex-mælingar.
- Borgarnes-endi úr tier2 source2819 END liggur á owner-hringtorgi30401 innan 2,324 mm. Varðveittur sem innskotinn þekktur raunvertex; upprunalegir vertexar ekki færðir. Ekki bætt við tengilínu eða geometry-pilot breytt.
- Meginleiðir um Vegamót og Skógarströnd, styst aðkoma innan hvers meginvals og <=100.000 m munur á boðnum heildum. Lykkjum/endurnotkun sama raunleggs hafnað, rúmfræðilega eins kostir dedupaðir. Innbyrðis pör fara beint um svæðisgrunn. Kort eigandans með fjórum þverleiðum er nýtt sem grunnur; **ekki afhent sérstakt val allra fjögurra**.
- Stykkishólmur→Búðardalur: Skógarströnd 85.299 m, um Vegamót/Bröttubrekku 172.054 m (öfugt 172.067 m). Báðar boðnar. Ólafsvík↔Borgarnes styttri leið 119.864 m. Grundarfjörður↔Akranes styttri leið 138.484 m.

## Veðurpunktar

16 nýjar registry-færslur: þrír endar og 13 miðpunktar, allir rekjanlegir source/vertexar. Fyrsta val hafði 12; við yfirferð var bætt við midpointum á 2330/3772/2772/3467 fyrir nýju leggjana. Ekki bætt við nýjum Frá/Til-stöðum með þessu. Fyrirliggjandi on-route punktar endurnýttir og Þröskulda/road68 IDBUTUR-varnir haldnar. Nýtt nativeZ:null gefur ekki z=0 úr owner-skrá merkingu staðfestrar hæðar.

Lengsta boðna leið Seyðisfjörður→Ólafsvík um Vegamót/norðurleið er 692.947 m planar og hefur 22 punkta. Stærsta mælda punktabil meðal nýrra leiða **83,642 km**. Þetta er punktspá, ekki samfelld mæling á öllum vegi; engin ný 100 km hámarkspunkta-bilsregla. DrivingAccess enn UNVERIFIED og lengdir planar, ekki staðfest akstursfjarlægð.

## Sannprófun í þessari keyrslu

- evidence/measure.mjs → matrix.json: allar 84 áttir / 162 samsetningar, boð/default/lengd/identity/punktar/bil. Mæld aðliggjandi slice-mót innan 5 mm, hámark **0,0025451575 m**. N-cut slice án XY merkt ómælanlegt, raun svæðismót eru mæld.
- **456/456 próf í átta skrám:** ný snaefellsnesNetworkRoute, akranesNetworkRoute (þar með J1-v2), winter-route-data, winter-route-geometry, WinterRoute, winterRoutePlaces, pages/winterRoutePairParity, winterRouteGeometryResponse. Ný próf sannreyna öll84, raunhandler/classification, samþykkt source-gögn, cache-hit/bakstefnu með merktum lat/lon/elevation/series og höfnun geometry-mismatch án upstream-sóknar.
- Eldri staðafjölda-/paritetspróf uppfærð vegna nýju þriggja staðanna: 17 UI-staðir, 272 mismunandi áttir alls, 241 studd (240 almenna netsins + eldri Reykjavík→Vík), 31 óstudd Vík-tenging. Engin regression-próf fjarlægð.
- ESLint á snertum kóðaskrám hreint. Production build grænt með fyrirliggjandi Vite chunk-size ábendingu; engin dependency bætt við.
- Raun Chromium UI, evidence/browser-check.mjs/results: Ólafsvík↔Borgarnes 360 px IS, Stykkishólmur↔Búðardalur 1280 px EN, Grundarfjörður↔Stykkishólmur 360 px IS. Raunhandlerar svara, upstream gögn stubbuð; staðaval/valkostir/kort/veður/færð, raun ArrowRight á tímasleða og víxlun enda standast. Engin lárétt overflow. Þrjú skjáskot varðveitt; IS-skjáskot skoðað sérstaklega. Kortaflísar/ytri köll stöðvuð, svo skjáskot sýna línu/punkta en ekki lifandi grunnkort.

Fyrstu vafratilraunir gátu ekki opnað sandkassa-localhost; Vite og Chromium síðan keyrð saman í heimilaðri localhost-keyrslu. Fyrsta prófbíð eftir víxlun sá gamla sýnilega data-region; leiðrétt til að bíða eftir raunverulegu bakaleiðarsvari áður en fullyrt er PASS. Þessi frávik voru í prófaumhverfi/prófskrift, ekki falin sem app-lagfæringar.

Fullsuite eða nýtt peer-review ekki keyrt. Veður og færð ekki sannreynd lifandi hjá veitunum; marktæk gögnapróf voru stubbuð og merkt sem slík. Engar breytingar á Free/Pro, scoring, greiðslum, ETA eða öryggisráðleggingum.

Engin commit/stage/push/deploy/GitHub-skrif. #493 áfram opið; eigandi getur nú prófað nýju staðina og ákveðið commit.
