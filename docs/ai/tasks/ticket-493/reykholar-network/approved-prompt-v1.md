# Owner-approved execution snapshot v1

2026-12-05: Eigandi heimilar Codex-innleiðingu með „Haltu áfram“. Eigin yfirferð hér, engin Jonesy-samþykkt fullyrt.

# #493 — Reykhólar sem almennur Frá/Til-staður

2026-12-05 · Ripley/Codex · Prompt til yfirferðar eftir samþykkta Bíldudals-lotu. Ekki execution-snapshot eða Jonesy-samþykkt.

## Afhending og umfang

Tengja Reykhóla við alla **20 núverandi almennu netstaðina**, báðar áttir: **40 nýjar áttir**. Þar með eru Bíldudalur, Þingeyri, Bolungarvík, Súðavík, Akranes og Snæfellsnes með, ekki aðeins Búðardalur/Hólmavík. Vík er áfram fixed-only utan þessarar netvíkkunar. Drangsnes og frekari landþekja bíða; ekki loka #493.

Nota núverandi Frá/Til-entrypoint og Tengistaðir-hóp, kort, veður/færð/tilkynningar, tímasleða og almennar IS/EN-stillingar. Enginn nýr hamur, tungumálahnappur, ETA, sjálfvirk hjáleið, veita eða dependency. Lesa AGENTS.md, CLAUDE.md, docs/ai/README.md, CURRENT.md, national-place-coverage.md og núverandi retained-endpoint composera. Ef Codex framkvæmir að heimild eiganda skal skrá eigin review, ekki búa til Jonesy-samþykkt.

## Gagnaathugun og samþykktur endpoint

Samþykkt winter-route-approach-selections.json#selections.reykholar: source2662 END, WGS84 **65.44592572/-22.20532007**, Karlseyjarvegur við Reykjabraut. Upprunaval er acquisition raw-BATCH-3.json, **OBJECTID5263/tier-1**, fimm vertexar. Ekki velja fyrsta IDFERILL2662 úr raw-skránni: þar eru fjögur nákvæmniþrep.

Owner-pakkinn docs/ai/tasks/ticket-501/owner-packages-2026-11-19/vegagerdin-ids/Vegagerdin-faerdferlar-WGS84.geojson hefur sama IDFERILL2662 sem **OBJECTID3689/tier0**, þrjá vertexa. Enda-XY er bókstaflega sama og samþykkt val; innri rúmfræði er ekki eins. Nota tier0 runtime eins og fyrirliggjandi svæðisgrunn, með réttu provenance; ekki endurskrifa valheimildina eða fullyrða byte-identical línur milli þrepa. Probe staðfestir hash upprunavalsins og nákvæman valinn OBJECTID/tier.

Minnsta nýja svæðiskeðjan er **2662/2035 á606 og2973 á607**, samtals **14.064,805m planar**. 2662START=2035END og2035START=2973END; 2973START tengist bókstaflega3750START/3754END á60 í varðveittum gögnum. IDBUTUR nýju línanna er905120037. Engin snap, tilbúin lína eða ný öflun.

Western6072062/2061 voru skoðaðir en ná ekki gamla netinu: vestari endi2061 hefur ekki literal vertex-tengingu í owner-pakkanum. Þeir eru ekki runtime-viðbót þessarar lotu og enginn vestari valkostur fullyrtur. Ekki gera upp tengingu/akstursheimild. Þetta hindrar ekki hina sannanlegu austari tengingu við alla núverandi netstaði.

Evidence/probe.mjs skrifar probe-output.json: 20 nýjar WF-áttir við tíu staði, raun geometry_only með þriggja lína viðbót einni. Fyrri prófun með fimm línum skráir60mælingar:20shortest+20east607geometry_only og20west607disconnected_graph. Auk þess fjórar aðgreindar Bíldudals-aðkomumælingar. Þetta er offline geometry-athugun, ekki40átta API/weather/UI-stuðningur eða staðfest akstursleið.

| Frá Reykhólum | Planar km, styst mæld leið |
|---|---:|
| Hólmavík | 57,217 |
| Búðardalur | 74,804 |
| Flókalundur | 125,800 |
| Bíldudalur um flugvöll | 169,247 |
| Þingeyri | 180,633 |
| Tálknafjörður | 186,680 |
| Patreksfjörður | 187,200 |
| Ísafjarðaraðkoma | 213,418 |
| Bolungarvík | 223,928 |
| Súðavík | 228,413 |

## Minnsta heila innleiðingin

1. Lítil þriggja lína runtime-svæðisskrá, tier0/EPSG3057, raunvertexar og sourceId/OBJECTID/IDBUTUR/uppruni/hash. Endpoint-lesandi og nákvæm próf á valheimild, mótum og að duplicate IDFERILL milli tier sé ekki blandað saman. Eldri gagnaskrár/útgáfur óbreyttar.
2. Endurnýta núverandi retained-endpoint composera í afmarkaðri Reykhóla-fjölskyldu. Þingeyrar-, Bolungarvíkur- og Bíldudalsviðbætur endurnýttar úr loaderum, ekki afritaðar. Binda útgáfur allra notaðra grunna í geometry identity/cache. Enginn almennur routing-rammi eða40fastar sérleiðir.
3. Fyrir Reykhóla↔Bíldudal varðveita báðar raunverulegu aðkomurnar umHálfdán/flugvöll ef heilar leiðir standast100km. Probe:213,191km vs169,247km, munur43,944km. Force-branch aðeins í nýju samhengi, ekki breyta gamla Bíldudals-resolvernum. Hálfdán-/austurpunktur á réttri systurleið. Fyrir hring/Akranes/Snæfellsnes endurnýta raunverulega corridors. Styttri heild default; allir boðnir kostir <=100.000m lengri en sama stysta heildin, rúmfræði ekki tvítalin. Skýr IS/EN-heiti eftir raunleið.
4. Einn nýr registry-punktur á samþykktum Reykhóla-endpoint, nema sama XY eigi þegar id í registry sem hægt er að endurnýta. Þessi14km nýja aðkoma krefst ekki sjálfkrafa nýs millipunktapakka. Sýna source/vertex/hnit og raunmæld spápunktabil áður en veður er tengt. Source-z á tier0-endanum er15,5287, ekki0; varðveita skýran uppruna án þess að kalla þetta staðfesta mælda hæð eða rugla við Open-Meteo elevation. Engin ný hæðarsókn.
5. Frá/Til, sama-staðar-vörn, backend geometry/data dispatch og frontend pair classification/identity/data-eligibility samræmd. Geometry-svar ræður option/geometryId; óboðinn/ógildur/mismatched kostur nær ekki upstream. Canonical punktasókn id-röðuð, display eftir ferðastefnu. Endurnýta draft/race/retry-flæði.
6. Aðeins raun on-route XY-punktar og IDBUTUR; núverandi Þröskulda/road68-varnir haldnar. Sama spátímaval fyrir alla punkta; nýjasta færð aðskilin og gagnaskortur/stale/tilkynningar skýr. Smáar nauðsynlegar IS/EN-viðbætur, ekki endurvinna samþykkt UI.

## Sannprófun og STOP

Fyrst sanna raunleiðir Reykhólar↔Reykjavík,↔Akranes,↔Stykkishólmur og↔Bíldudalur í báðar áttir, þar með báðar Bíldudalsaðkomur, áður en full matrix/UI er byggt.

Síðan focused matrix allra40átta/boðinna kosta: geometry-handler/frontend-parity, endpoint/stefnur/source/slices, raunmót<=5mm, engar endurteknar brúnir, on-route punktar/IDBUTUR, stysta default/global100km, identity og punktabil. Invalid/mismatch/óboðinn kostur/sama staður. Merkt lat/lon/elevation/series/cache-hit í báðum áttum og beiðnarröðum fyrir hring/Akranes/Snæfellsnes; sérpróf fyrir Bíldudals-systurpunkta.

Regression fyrri98Bíldudals/56Þingeyrar/54Bolungarvíkur/52Súðavíkur/162Snæfellsnes-samsetninga í geometryId/lengd/pointIds; Akranes/J1 þar sem snert. Lint/build. Ein bounded vafralota með raunhandlerum/stubbuðum upstream: Reykhólar↔Bíldudalur360pxIS og↔Stykkishólmur1280pxEN, raunstaðaval, valkostaskipti, kort/punktar, veður/færð, tímasleði, víxlun og sama staður án API. Þetta er ekki lifandi veitupróf; ekki sjálfvirk exhaustive herferð.

Skrá cc-report.md, eigin result-review ef Codex framkvæmir, CURRENT og þekjuskrá. Eftir innleiðingu:22UIstaðir,21almennir+Víkfixed; af56eru20almennir,Víkfixed,35ekkiUI; Flókalundur utan56. All-pair parity462áttir,421studdar/41óstuddar Vík-tengingar. Sannreyna talningar úr raunlista, ekki harðkóða stuðning.

STOP ef varðveitt gögn duga ekki, ný raunmót>5mm eða þarf nýjan endpoint/snap/öflun/dependency/breiðari routingstefnu. Þá sýna nákvæma hindrun og einföldustu ákvörðun, ekki stækka sjálfkrafa. DrivingAccess áframUNVERIFIED og planar lengdir ekki staðfestar akstursfjarlægðir. Engar Free/Pro/scoring/greiðslubreytingar. Engin commit/stage/push/deploy/GitHub-skrif eða lokun#493.
