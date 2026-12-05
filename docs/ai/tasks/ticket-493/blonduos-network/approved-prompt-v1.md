# Owner-approved execution snapshot v1

2026-12-05: Eigandi heimilar Codex-innleiðingu með „Ok höldum áfram“. Eigin review, ekki Jonesy-samþykkt.

# #493 — Blönduós sem almennur Frá/Til-staður

2026-12-05 · Ripley/Codex · Prompt til yfirferðar eftir samþykkta og að sögn eiganda committaða Hvammstanga-lotu. Ekki execution-snapshot eða Jonesy-samþykkt.

## Afhending

Tengja Blönduós við alla **23 núverandi almenna netstaði**, báðar áttir: **46 nýjar áttir**. Hvammstangi, allir12núverandi WF-staðir, Akranes, Borgarnes og Snæfellsnes eru með. Vík áfram fixed-only utan víkkunar. Ekki taka Skagaströnd/Varmahlíð eða aðra nýja staði í sömu lotu. #493 áfram opið.

Nota núverandi Frá/Til, Tengistaðir-hóp, kort, veður/færð/tilkynningar, tímasleða og almennar IS/EN-stillingar. Enginn nýr hamur, ETA eða sjálfvirk hjáleið. Lesa AGENTS.md/CLAUDE.md/docs/ai/README.md/CURRENT.md/national-place-coverage.md, Hvammstanga-resolver og skráðar CI/fullcoverage-takmarkanir. Ef Codex framkvæmir að heimild eiganda skal skrá eigin review, ekki búa til Jonesy-samþykkt.

## Samþykktur endpoint er þegar í runtime

winter-route-approach-selections.json#selections.blonduos: **2593 END**, WGS84 **65.65634119/-20.28373541**, Hringvegur/Flóðabakki. Upprunaval raw-BATCH-5.json **OBJECTID5668/tier-1**,55vertexar. Sömu raw-gögn hafa2593 **OBJECTID1155/tier2**,2vertexa, og endahnitið er nákvæmlega sama WGS84. Probe sannreynir hash og exact OBJECTID/tier; ekki velja fyrsta IDFERILL úr fjölþrepa gögnunum.

Núverandi loadGeometryDataset() hefur2593tier2 með tveimur vertexum. Nota **vertex1** X440934.306/Y573775.47/Z14.483 bókstaflega sem nýjan runtime-valpunkt. Sjálfstæð endurvörpun samþykkts WGS84 víkur1,8414mm frá native-tier2, innan5mm; þetta er samanburður framsetninga, ekki ný cross-tier-tenging. Ekki nota endurvarpaða hnitafritið í graph/punktaaðild. **Engar nýjar veglínur, region-keðja, snap eða tengilína þarf að búa til.** Valheimild og pilot-dataset/útgáfa óbreytt.

Evidence/probe.mjs/probe-output.json sannar14áttir við sex hring/Borgarnes-staði og Hvammstanga, með raunN-cut/helper/assembly. Báðir innri stefnu-kostir metnir, styttri100km-framboð reiknað. Þetta er offline geometry-próf, ekki46átta API/weather/UI-stuðningur eða staðfest akstursheimild.

| Frá Blönduósi | Styttri planar km |
|---|---:|
| Hvammstangi | 56,845 |
| Borgarnes | 163,734 |
| Reykjavík | 230,345 |
| Selfoss | 275,327 |
| Hella | 311,024 |
| Egilsstaðir | 385,200 |
| Seyðisfjörður | 409,349 |

## Minnsta heila innleiðingin

1. Endpoint-lesandi úr fyrirliggjandi2593vertex1 og einn nýr rekjanlegur Blönduós-spápunktur nema sama nativeXY eigi þegar id. WGS84 úr samþykktu vali og nativeXY úr tier2. Source-z14,483 er upprunagildi, ekki staðfest mæld hæð eða Open-Meteo elevation. Lítið punktametadata-skrá/literal samkvæmt staðbundnu mynstri dugar; ekki afrita veglínur til að búa til region-skrá. Sýna provenance/hnit og mæld bil áður en veður tengist.
2. Nýr afmarkaður Blönduós-resolver endurnýtir Hvammstanga raw-ring-point aðferð. Lítil nauðsynleg extraction af composition-hjálparfalli heimil svo nýi staðurinn geti byrjað beint á hringpunkti **án** Hvammstanga-leggs. Ekki láta allar ferðir fara umHvammstanga/Reykjavík sem pivot, ekki dummy-zero-leg, ekki nýr routing-rammi. Gamlar allowlistar og identity/lengd/punktasett haldast; ekki víkka Hvammstanga-fjölskyldu í stað nýrrar.
3. Hvammstangi↔Blönduós notar raun72legginn aðeins á Hvammstanga-endanum og directed ring-leg þar á milli. Aðrir hring/Borgarnes-staðir þurfa engan nýjan tier0legg. Akranes/Snæfellsnes/WF nota núverandi helpera/raunmót og loadara, án JSON-afritunar. Meta heilar samsetningar; stysta default og lengri aðeins<=100.000m yfir sama global-minimum. Engar lykkjur, endurteknar brúnir eða tvítaldir geometry-kostir. Bíldudalsaðkomur Hálfdán/flugvöll meta báðar og binda rétta systurpunkta.
4. **Leiðarheiti ráðast af raunleið, ekki raw N-cut id.** Probe notar vísvitandi uncut-policy/n-cut-policy sem innri lýsingar. Hvammstangi↔Blönduós56,845km fer hvorki umAkureyri néHoltavörðuheiði: nota direct/viðeigandi beina-leiðarframsetningu, aldrei rangt via-akureyri út frá raw south. Til Reykjavíkur fer styttri leið umHoltavörðuheiði; tilEgilsstaða umAkureyri. Endurnýta IS/EN-lykla þar sem þeir lýsa raunleið; ekkert almennt áttamerkingar-framework.
5. Ný classification/identity/data-eligibility, Frá/Til, sama-staðar-vörn og geometry/data-dispatch samræmd. Stable identity/cache bindur fyrirliggjandi ring-version, notaðar viðbætur/punkta/mót/stefnu. Client sendir option/geometryId úr geometry-svari; data endurreiknar. Invalid/óboðið/mismatch nær ekki upstream. Canonical sókn id-röðuð, display í ferðastefnu. Draft/race/retry endurnýtt.
6. Nýi Blönduóspunkturinn er í samhengi nýju leiðafjölskyldunnar; ekki breyta óvart gömlum Hvammstanga-/hringleiðar-pointIds með því að setja hann í global point-pool. Allir punktar raun on-route nativeXY; IDBUTUR ogF2/road68-varnir halda. Sami spátími fyrir alla, nýjasta færð aðskilin og gagnaskortur/stale/notices skýr. Engar Free/Pro/scoring/greiðslubreytingar.

## Sannprófun og STOP

Fyrst sanna Blönduós↔Reykjavík/↔Egilsstaðir/↔Hvammstangi/↔Akranes/↔Stykkishólmur/↔Drangsnes/↔Bíldudalur báðar áttir áður en full matrix/UI er byggt. Sérstaklega beinn56,845km Hvammstanga-kostur án Akureyrar/Holtavörðuheiðar og réttur72leggur aðeins á Hvammstanga-endanum; ekkert nýtt mixed-tier-mót á Blönduósi.

Focused matrix allra46átta/boðinna kosta í raunhandler/frontend: source/endpoint/stefnur/slices, mót<=5mm, engar lykkjur/tvíteknar brúnir, native-punktaaðild/IDBUTUR, global100km/default, rétt raunleiðarheiti, identity og bil. Invalid/mismatch/óboðinn kostur/sama staður. Merkt lat/lon/elevation/series/cache-hit í báðum áttum/beiðnarröðum fyrir hring/Hvammstanga/Akranes/Snæfellsnes og Bíldudals-systurpunktar.

Regression fyrri78Hvammstanga/64Drangsnes/62Reykhóla/98Bíldudals/56Þingeyrar/54Bolungarvíkur/52Súðavíkur/162Snæfellsnes geometryId/lengd/pointIds; Akranes/J1. Ekki breyta pilot-datasetVersion. Lint/build; ein fullcoverage-lokakeyrsla ef sameiginleg composition er snert, með maxWorkers=4 eins og síðasta stöðuga keyrsla. Varðveita CSV CRLF-reglu og afmörkuð matrix-timeout. Ekki kalla default/hostedCI græna án þeirrar raunkeyrslu; gömlu3timer-villurnar/skilyrði áfram skráð.

Ein bounded Chromium-lota með raunhandlerum/stubbuðum upstream: Blönduós↔Hvammstangi360pxIS og↔Stykkishólmur1280pxEN. Staðaval, raunheiti/boðnir kostir, kort/punktar, veður/færð, tímasleði, víxlun og sama staður án API. Bið eftir réttu data-svari við valkostaskipti. Ekki lifandi veitupróf eða exhaustive herferð.

Skrá cc-report/eigin result-review ef framkvæmd hér, CURRENT og þekjuskrá. Eftir innleiðingu25UIstaðir,24almennir+Víkfixed; af56eru23almennir,Víkfixed,32ekkiUI; Flókalundur utan56. Heildarparity600áttir,553studdar/47óstuddar Vík-tengingar, staðfesta úr raunlista. #493áframopið.

STOP ef samþykkt endpoint finnst ekki í retained graph, ný raunmót>5mm eða þarf nýjan endpoint/snap/öflun/dependency/breiðari routingstefnu. Sýna nákvæma hindrun og einföldustu ákvörðun, ekki stækka sjálfkrafa. DrivingAccessUNVERIFIED; planar lengdir ekki staðfest akstursfjarlægð. Engin commit/stage/push/deploy/GitHub-skrif eða lokun#493.
