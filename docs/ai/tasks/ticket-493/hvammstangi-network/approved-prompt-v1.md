# Owner-approved execution snapshot v1

2026-12-05: Eigandi heimilar Codex-framkvæmd með „Haltu áfram“. Eigin review, ekki Jonesy-samþykkt.

# #493 — Hvammstangi sem almennur Frá/Til-staður

2026-12-05 · Ripley/Codex · Prompt til yfirferðar. Ekki execution-snapshot eða Jonesy-samþykkt.

## Afhending

Tengja Hvammstanga við alla **22 núverandi almenna netstaði**, báðar áttir: **44 nýjar áttir**. Þar með allir12núverandi Vestfjarðastaðir, Akranes, Borgarnes og þrír Snæfellsnesstaðir; ekki aðeins Reykjavík. Vík áfram fixed-only utan þessarar netvíkkunar. Frekari Norðurlands-/landsþekja bíður og #493 ekki lokað.

Nota núverandi Frá/Til, Tengistaðir-hóp, kort, veður/færð/tilkynningar, tímasleða og almennar IS/EN-stillingar. Enginn nýr hamur, ETA eða sjálfvirk hjáleið. Lesa AGENTS.md, CLAUDE.md, docs/ai/README.md, CURRENT.md, national-place-coverage.md, CI-stability niðurstöðu og núverandi retained-endpoint/ring-point composera. Eigandi hefur heimilað Codex-framkvæmd í fyrri lotum; ef framkvæmd hér er heimiluð skal skrá eigin review, ekki búa til óháða Jonesy-samþykkt.

## Gagnaathugun

Samþykkt winter-route-approach-selections.json#selections.hvammstangi: **3487 START**, WGS84 **65.39804115/-20.94389335**, Norðurbraut við byggð. Valheimild raw-BATCH-5.json **OBJECTID5929/tier-1**,8vertexar. Owner-pakkinn docs/ai/tasks/ticket-501/owner-packages-2026-11-19/vegagerdin-ids/Vegagerdin-faerdferlar-WGS84.geojson hefur3487 **OBJECTID4079/tier0**,4vertexa. Samþykkt endpoint-XY er nákvæmlega sama; innri rúmfræði þrepanna ekki kölluð eins. Probe staðfestir upprunavals-hash og exact OBJECTID/tier.

Þriggja lína gögn:3487 á711 er endpoint-heimild; **3585/3586 á72** eru notaðir tengileggir, samtals **5.844,776m planar**. Allar þrjár tier0 með IDBUTUR907720037. Endpoint3487START=3585END;3585START=3586END. Ekki fara norður eftir3487 sem skyldukrók.

Ný mót við Hringveg: tier0 **3586START** X412279.50193499203/Y540574.5562933269; fyrirliggjandi tier2 **3584vertex0=3825vertex3**, X412279.5021/Y540574.5546. Mældur munur **0,00170134755m**, innan5mm. Varðveita báðar native-framsetningar fyrir sitt graph eins og Akranes; engin snap eða ný tengilína. Ekki setja tier0 ogtier2 í eitt composeGeometryPath-kall eða færa samþykktan endpoint að hringnum.

Evidence/probe.mjs/probe-output.json sannar12áttir við sex hring/Borgarnes-staði, báða N-cut-kosti áður en100km-sía er sett, með raun samsettum vertexum og gömlu helperum. Ekki enn44átta API/weather/UI-stuðningur. Til Reykjavíkur styttri heild185,190km fram/185,015km til baka; Borgarnes118,578/118,565km. Þetta eru planar lengdir og drivingAccessUNVERIFIED.

**Heiti gömlu N-cut-kostanna eru innri tækniheiti.** Frá þessu nýja norðlæga endpoint skilar raw south styttri norðurferð að Egilsstöðum en raw north fer umHoltavörðuheiði. Ekki birta hrátt south/north sem sjálfgefið landfræðilegt leiðarheiti. Nota raunleið, t.d. umHoltavörðuheiði eða umAkureyri, með afmörkuðum IS/EN-lyklum/auðkennum þar sem þarf. Ekki breyta identity/heiti eldri fjölskyldna.

## Minnsta heila innleiðingin

1. Lítil rekjanleg tier0-runtime-skrá3487/3585/3586, raunvertexar/sourceId/OBJECTID/IDBUTUR/uppruni/hash. Endpoint-lesandi og útgáfa; mót við tier2 bundin við raun source/index og mæld<=5mm. Eldri dataset óbreytt.
2. Einn nýr Hvammstanga-resolver sem endurnýtir existing ring raw-point helpers (composeSouthViaNCut/composeNorthViaNCut/composeRingLegToPoint), Akranes composeAkranesApproachToPoint og retained local-leg/assembly. **Ekki blint afrita WF-endpoint-mynstrið:** Hvammstangi byrjar á hringnum. Fyrir WF/Snæfellsnes tengja frá nýja hringpunktinum um núverandi raunmót og local-net. Fyrir alla nýrri WF-staði endurnýta loadera, ekki JSON-afrit. Lítil afmörkuð raw-point helper-aðlögun heimil ef nauðsynleg; engin víkkun gömlu allowlistanna eða nýr routing-rammi.
3. Bera saman heilar aðgreindar samsetningar, stysta default og lengri aðeins<=100.000m yfir sama global-minimum. Engar lykkjur/tvíteknar brúnir eða tveir kostir fyrir sama geometry. Ekki senda allar ferðir umReykjavík eða annan fastan bæjarpivot. Hvammstangi↔Bíldudalur skal meta báðar raunverulegu aðkomur Hálfdán/flugvöll með réttum systurpunktum og heildar100km, ekki sjálfvirkt stytta þær niður í einn kost.
4. Einn nýr Hvammstanga-registry-punktur á3487vertex0 nema sama XY eigi þegar id. WGS84 samkvæmt vali; nativeX409682.4324699766/nativeY545765.1045022462, source-z19,4407 sem upprunagildi, ekki staðfest hæð eða Open-Meteo elevation. Endurnýta fyrirliggjandi on-route hringpunkta, sýna provenance/hnit og mæld bil áður en veður tengist; enginn nýr millipunktapakki sjálfkrafa.
5. Samræma Frá/Til, sama-staðar-vörn, geometry/data dispatch og frontend classification/identity/data-eligibility. Identity/cache nær yfir alla notaða grunna/mót/stefnu. Client endursendir option/geometryId úr geometry-svari; data endurreiknar. Invalid/óboðið/mismatch nær ekki upstream. Canonical sókn id-röðuð; display í ferðastefnu. Draft/race/retry endurnýtt.
6. Aðeins raun on-route XY-punktar og IDBUTUR, F2/road68-varnir haldnar. Sami spátími fyrir alla, nýjasta færð aðskilin, gagnaskortur/stale/notices skýr. Engar Free/Pro/scoring/greiðslubreytingar.

## Sannprófun og STOP

Fyrst sanna Hvammstangi↔Reykjavík/↔Egilsstaðir/↔Akranes/↔Stykkishólmur/↔Drangsnes/↔Bíldudalur báðar áttir, rétt raunheiti og báðar Bíldudalsaðkomur þar sem innan100km. Þá matrix allra44átta/boðinna kosta í raunhandler/frontend: endpoint, ferðastefna/source/slices, raunmót<=5mm, engar endurteknar brúnir, on-route punktar/IDBUTUR, default/global100km, geometry identity og bil. Sérpróf fyrir ný mót og að stytta ferð sé ekki falin vegna rangrar N-cut-heitaályktunar.

Invalid/mismatch/óboðinn kostur/sama staður og merkt lat/lon/elevation/series/cache-hit í báðum áttum/beiðnarröðum fyrir hring/Akranes/Snæfellsnes; Bíldudals-systurpunktar. Regression fyrri64Drangsnes/62Reykhóla/98Bíldudals/56Þingeyrar/54Bolungarvíkur/52Súðavíkur/162Snæfellsnes identity/lengd/pointIds og Akranes/J1. Varðveita CI-stability CRLF-reglu og afmörkuð matrix-timeout. Lint/build; focused próf og ein fullcoverage-lokakeyrsla ef sameiginlegum composer er breytt.

Ein bounded Chromium-lota raunhandler/stubbaður upstream: Hvammstangi↔Reykjavík360pxIS og↔Stykkishólmur1280pxEN, staðaval, raunheiti/boðnir kostir, kort/punktar, veður/færð, tímasleði, víxlun og sama staður án API. Ekki lifandi veitupróf.

Skrá cc-report/eigin result-review ef framkvæmd hér, CURRENT og þekjuskrá. Eftir innleiðingu24UIstaðir,23almennir+Víkfixed; af56eru22almennir,Víkfixed,33ekkiUI; Flókalundur utan56. Heildarparity552áttir,507studdar/45óstuddar Vík-tengingar, sannreyna úr raunlista.

STOP ef varðveitt gögn duga ekki, ný raunmót>5mm eða þarf nýjan endpoint/snap/öflun/dependency eða breiðari routingstefnu. Sýna nákvæma hindrun og einföldustu ákvörðun; ekki stækka sjálfkrafa. DrivingAccessUNVERIFIED; planar lengdir ekki staðfest akstursfjarlægð. Engin commit/stage/push/deploy/GitHub-skrif eða lokun#493.
