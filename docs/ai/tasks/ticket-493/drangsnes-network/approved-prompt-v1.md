# Owner-approved execution snapshot v1

2026-12-05: Eigandi heimilar Codex-innleiðingu með „Haltu áfram“. Eigin review, ekki Jonesy-samþykkt.

# #493 — Drangsnes sem almennur Frá/Til-staður

2026-12-05 · Ripley/Codex · Undirbúningur eftir samþykkta Reykhóla-lotu. Prompt til yfirferðar; ekki execution-snapshot eða Jonesy-samþykkt.

## Afhending

Drangsnes tengist öllum **21 núverandi almenna netstaðnum**, báðar áttir: **42 nýjar áttir**. Reykhólar, Bíldudalur, Þingeyri, Bolungarvík, Súðavík, Akranes og Snæfellsnes eru með, ekki aðeins Hólmavík. Vík er áfram fixed-only utan þessarar netvíkkunar. Ekki loka #493; frekari landþekja bíður.

Nota núverandi Frá/Til, Tengistaðir-hóp, kort, veður/færð/tilkynningar, tímasleða og almennar IS/EN-stillingar. Enginn nýr hamur, tungumálahnappur, ETA eða sjálfvirk hjáleið. Lesa AGENTS.md, CLAUDE.md, docs/ai/README.md, CURRENT.md, national-place-coverage.md og núverandi retained-endpoint composera. Ef Codex framkvæmir að heimild eiganda skal skrá eigin review, ekki búa til Jonesy-samþykkt.

## Varðveitt gögn og niðurstaða athugunar

Samþykkt winter-route-approach-selections.json#selections.drangsnes: **3245 END**, WGS84 **65.69125093/-21.44027942**, Aðalbraut við norðurhluta byggðar. Valheimild er acquisition raw-BATCH-4.json, **OBJECTID6185/tier-1**,19vertexar. Ekki velja fyrsta IDFERILL3245 úr fjölþrepa raw-gögnum.

Owner-pakkinn docs/ai/tasks/ticket-501/owner-packages-2026-11-19/vegagerdin-ids/Vegagerdin-faerdferlar-WGS84.geojson hefur sama3245 sem **OBJECTID4098/tier0**,7vertexar. Samþykkt endpoint-XY er nákvæmlega sama; ekki fullyrða að innri rúmfræði þrepanna sé eins. Probe sannreynir hash og valinn OBJECTID/tier. Valheimildinni ekki breytt.

Minnsta runtime-viðbót: **3890 á643**, **3185/3245 á645**, allt tier0/EPSG3057 og IDBUTUR907100037. Literal XY-keðja3890END=3185START og3185END=3245START. 3890START tengist3370START/3347END á gamla netinu. Lengdir7.217,951m +14.554,834m +756,207m = **22.528,991m planar**. Engin snap, tilbúin tengilína eða ný öflun. Framhald norðan samþykkts endapunkts er ekki skyldukrókur eða ný svæðisvíkkun þessarar lotu.

Evidence/probe.mjs og probe-output.json: **22áttir við11núverandi WF-staði** með raun geometryComposition, auk4aðgreindra Bíldudalsmælinga. Allt geometry_only. Þetta sannar gagnaaðkomuna, ekki42átta API/weather/UI-stuðning eða staðfest akstursheimild.

| Frá Drangsnesi | Planar km, styst mæld leið |
|---|---:|
| Hólmavík | 32,724 |
| Reykhólar | 88,906 |
| Búðardalur | 110,387 |
| Flókalundur | 186,576 |
| Súðavík | 214,215 |
| Bíldudalur um flugvöll | 230,024 |
| Ísafjarðaraðkoma | 235,471 |
| Þingeyri | 241,409 |
| Bolungarvík | 245,981 |
| Tálknafjörður | 247,456 |
| Patreksfjörður | 247,977 |

## Minnsta heila innleiðingin

1. Þriggja lína runtime-svæðisskrá með raunvertexum og sourceId/OBJECTID/IDBUTUR/tier/uppruna/hash. Endpoint-lesandi staðfestir samþykktan endapunkt og literal mót. Tier-1 valheimild og tier0-runtime rekjanleg hvort í sínu lagi. Gömlu gagnaskrárnar/útgáfur óbreyttar.
2. Endurnýta Reykhóla-mynstur og núverandi retained-endpoint composera í nýrri Drangsnes-fjölskyldu. Endurnýta Reykhóla-/Bíldudals-/Þingeyrar-/Bolungarvíkurgrunn úr loaderum án afritunar; allar notaðar útgáfur í identity/cache. Ekki nýr almennur routing-rammi eða42fastar sérleiðir. Eldri allowlistar/resolverar haldast.
3. Drangsnes↔Bíldudalur varðveitir báðar raunverulegu aðkomurnar innan100km: probe230,024km umflugvöll og273,968km umHálfdán, munur43,944km. Force-branch aðeins í nýju samhengi. Systurpunktar/IDBUTUR á réttri leið. Fyrir hringleið/Akranes/Snæfellsnes endurnýta raunverulega corridors, styttri heild default og lengri kostur aðeins<=100.000m lengri en sama stysta heildin. Engin tvítalin rúmfræði eða lykkjur. Endurnýta skýr IS/EN-heiti þar sem þau duga.
4. Einn nýr registry-punktur á samþykktum Drangsnes-endpoint nema sami XY-punktur eigi þegar id. Source3245tier0vertex6, EPSG3057 X387891.1750317418/Y579232.2557657235. Source-z36,1161 er varðveitt gagnagildi, ekki staðfest mæld hæð eða Open-Meteo elevation. Sýna punktauppruna/hnit og raunmæld spápunktabil áður en veður er tengt. Enginn sjálfvirkur nýr millipunktapakki eða hæðarsókn.
5. Samræma Frá/Til, sama-staðar-vörn, geometry/data dispatch og frontend classification/identity/data-eligibility. Client notar geometry-svars option/ID; data endurreiknar. Ógilt/óboðið/mismatched val nær ekki upstream. Canonical sókn id-röðuð, display í ferðastefnu. Endurnýta draft/race/retry.
6. Aðeins raun on-route XY-punktar og IDBUTUR; Þröskulda/road68-varnir haldnar. Sami spátími fyrir alla punkta, nýjasta færð aðskilin og gagnaskortur/stale/notices skýr. Litlar nauðsynlegar IS/EN-viðbætur, ekki endurvinna samþykkt UI.

## Sannprófun og STOP

Fyrst sanna Drangsnes↔Reykjavík,↔Akranes,↔Stykkishólmur,↔Reykhólar og↔Bíldudalur í báðar áttir, báðar Bíldudalsaðkomur, áður en full matrix/UI er byggt.

Focused matrix allra42átta/boðinna kosta í raunhandler/frontend: endpoint/stefnur/source/slices, raunmót<=5mm, engar endurteknar brúnir, on-route punktar/IDBUTUR, global100km/default, identity og punktabil. Invalid/mismatch/óboðinn kostur/sama staður. Merkt lat/lon/elevation/series/cache-hit í báðum áttum/beiðnarröðum fyrir hring/Akranes/Snæfellsnes; sérstök Bíldudals-systurpunktapróf.

Regression fyrri62Reykhóla/98Bíldudals/56Þingeyrar/54Bolungarvíkur/52Súðavíkur/162Snæfellsnes-samsetninga í geometryId/lengd/pointIds; Akranes/J1 þar sem snert. Lint/build. Ein bounded Chromium-lota með raunhandlerum/stubbuðum upstream: Drangsnes↔Bíldudalur360pxIS og↔Stykkishólmur1280pxEN. Staðaval, valkostaskipti með bið eftir réttu data-svari, kort/punktar, veður/færð, tímasleði, víxlun og sama staður án API. Þetta er ekki lifandi veitupróf; engin exhaustive herferð.

Skrá cc-report.md, eigin result-review ef Codex framkvæmir, CURRENT og þekjuskrá. Eftir innleiðingu23UIstaðir,22almennir+Víkfixed; af56eru21almennir,Víkfixed,34ekkiUI, Flókalundur utan56. All-pair parity506áttir,463studdar/43óstuddar Vík-tengingar; sannreyna úr raunlista. Ekki kalla þetta fulla landsþekju eða loka#493.

STOP ef varðveitt gögn duga ekki, ný raunmót>5mm eða þarf nýjan endpoint/snap/öflun/dependency/breiðari routingstefnu. Sýna nákvæma hindrun og einföldustu ákvörðun, ekki stækka sjálfkrafa. DrivingAccessUNVERIFIED; planar lengdir ekki staðfestar akstursfjarlægðir. Engar Free/Pro/scoring/greiðslubreytingar. Engin commit/stage/push/deploy/GitHub-skrif.
