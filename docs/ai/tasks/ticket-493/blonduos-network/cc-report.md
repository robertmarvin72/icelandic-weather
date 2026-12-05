# #493 — Blönduós: framkvæmd og sannprófun

2026-12-05 · Codex/Ripley að beinni heimild eiganda. Eigin review, ekki óháð Jonesy-samþykkt.

## Afhent

Blönduós tengist öllum23fyrri almennu netstöðunum báðar áttir: **46 nýjar áttir /80 boðnir valkostir**. Núverandi Frá/Til, kort, veður/færð/tilkynningar, tímasleði og almennar IS/EN-stillingar endurnýttar. Sama-staðar-vörn án API. 25UIstaðir,24almennir+Víkfixed. Af56eru23almennir,Víkfixed,32ekkiUI; Flókalundur utan56. #493 áfram opið.

## Gögn og útfærsla

Samþykkt2593END er þegar native vertex1 í núverandi tier2-Hringvegsgrunni: X440934.306/Y573775.47/Z14.483. Valheimild raw-BATCH-5 OBJECTID5668/tier-1 hefur55vertexa; tier2OBJECTID1155 hefur2vertexa með nákvæmlega sama enda-WGS84 65.65634119/-20.28373541. Probe staðfesti hash/exactsource; innri rúmfræði þrepa ekki kölluð eins. Endpoint-lesandi notar native vertex, ekki endurvarpað hnitafrit sem víkur1,84mm. Engar nýjar veglínur, region-keðja, snap, connector eða dummy-zero-leg. Pilot JSON og datasetVersion óbreytt.

Einn nýr blonduos-route punktur í blonduosEndpoint.js, source2593/tier2/vertex1/objectid1155; nativeXY úr loader, WGS84 úr samþykktu vali. Source-z14,483 er upprunagildi, ekki staðfest mæld hæð eða Open-Meteo elevation. Fyrirliggjandi punktar á öðrum XY endurnýttir, þar á meðal gljufura-route. Provenance/hnit og mæld bil skráð áður en API tengdist.

Afmörkuð extraction úr Hvammstanga-composer í composeRetainedRingCandidates: sömu hring/raw-point/anchor/local-leg kallar, en heimilar engan staðbundinn upphafslegg fyrir nýjan endpoint beint á hringnum. Gamli Hvammstanga-wrapperinn heldur upprunalegum útgáfum/identity; allar78snapshot staðfestar óbreyttar strax eftir extraction og aftur í prófum. Nýi resolverinn endurnýtir loadara án afritunar. Nýr Blönduóspunktur aðeins í context nýju fjölskyldunnar, ekki global-pool. Ekki víkkaðir eldri allowlistar.

Blönduós↔Hvammstangi56,845km fær direct, ekki rangt Akureyrar-/Holtavörðuheiðarheiti út frá rawN-cut id. Raun72leggur aðeins á Hvammstanga-endanum, tier2 Blönduós-endinn engin ný mixed-tier-tenging. Mæld gömul Hvammstanga-mót1,70mm varðveitt. Til Reykjavíkur styttri leið umHoltavörðuheiði230,345km fram/230,171km bak; tilEgilsstaða umAkureyri385,200km. Akranes200,538/200,525km; Stykkishólmur235,925km Skógarströnd eða259,157km Vegamót fram/259,144km bak; Drangsnes220,538km Hrútafjörður/281,788km Bröttubrekka. Bíldudalur4kostir: flugvöllur375,734/387,322km ogHálfdán419,679/431,267km (Hrútafjörður/Bröttubrekka). Allar heildir global-min+100km, styttri default, dedup/engar endurteknar brúnir. Réttir systurpunktar á Bíldudalsleiðum. Þessi sjö raunpör voru sannreynd báðar áttir áður en full matrix/API/UI tengdist.

Geometry/data dispatch og frontend classification/identity/data-eligibility samræmd. Identity/cache bindur ring-version, notaðar viðbætur og nýjan punkt. Client sendir geometry-svars option/ID, data endurreiknar. Invalid/óboðið/mismatch nær ekki upstream. Canonical sókn id-röðuð, display í ferðastefnu; draft/race/retry ogF2/road68-varnir haldnar. Fyrirliggjandi IS/EN-heiti duga; engar nýjar þýðingar.

## Sannprófun

- Markviss47prófa keyrsla:46PASS/1ný prófvænting leiðrétt. Hún hafði gleymt fyrirliggjandi Gljúfurárpunkti á Blönduós↔Hvammstangi; vænting uppfærð í raun on-route þriggja punkta lista og prófið endurkeyrt PASS. Runtime var rétt og punkturinn ekki fjarlægður.
- Ný9próf ná source/tier/OBJECTID/native endpoint og óbreyttum pilot-version, öllum46áttum/80kostum í raunhandler/frontend, on-route punktum, mótum<=5mm, engum endurteknum brúnum, global100km/default, raunleiðarheitum, beinum Hvammstangakosti og öllum4Bíldudalskostum/systurpunktum.
- Merkt lat/lon/elevation/series/cache-hit í báðum áttum/beiðnarröðum fyrir Reykjavík/Hvammstanga/Akranes/Stykkishólm/Bíldudal og alla boðna kosti þeirra. Invalid/óboðið/mismatch fyrir upstream prófað.
- Fullcoverage lokakeyrsla: npm run test:coverage -- --maxWorkers=4: **4390/4390próf í267skrám PASS**,202,15s. Utility coverage76,92%statements/66,21%branches/92,85%functions/81,45%lines. maxWorkers=4 samkvæmt síðustu stöðugu keyrslu, án CI-config breytinga. Ekki endurkeyrð default eða hostedCI; fyrri3timer-villur síðustu lotu áfram skráðar þar.
- Eldri78Hvammstanga/64Drangsnes/62Reykhóla/98Bíldudals/56Þingeyrar/54Bolungarvíkur/52Súðavíkur/162Snæfellsnes geometryId/lengd/pointIds snapshot-próf innifalin, ásamtAkranes/J1. Nýi punkturinn má ekki leka í eldri Hvammstanga-pointIds. Gamalt unmapped-próf notar nú óinnleidda Skagaströnd í stað Blönduóss; engin próf fjarlægð. All-pair parity600áttir,553studdar/47óstuddar Vík-tengingar.
- evidence/matrix.json:46áttir/80kostir,maxslice2,5451575mm,max14spápunktar/stærsta bil106,311km á fyrirliggjandi Djúpgrunni. Hnitlaus synthetic N-cut mót sleppt, raunmót mæld.
- npm run lint grænt; production build grænt með fyrirliggjandi chunk-size ábendingu. Engar dependencies.
- Bounded Chromium raunhandler/stubbaður upstream: Blönduós↔Hvammstangi360pxIS (einn kostur/þrír punktar) og↔Stykkishólmur1280pxEN (tveir kostir). Raunstaðaval, valkostaskipti með bið eftir réttu data-svari, kort/punktar, veður/færð, ArrowRight á tímasleða, víxlun og sama staður án API standast. Engin lárétt overflow. IS-skjáskot skoðað. Ytri flísar stöðvaðar; lifandi grunnkort ekki prófað. Þjóni lokað.

## Mörk og afhending

DrivingAccessUNVERIFIED, planar lengdir ekki staðfest akstursfjarlægð/heimild. Fyrirliggjandi106,311km Djúp-punktabil sýnt sem takmörkun, ekki samfelld spá. Sami spátími fyrir alla, nýjasta færð aðskilin. Engin lifandi veituprófun/óháð peer-review. Fyrri CSV CRLF-regla og matrix-timeout óbreytt.

Engin ný öflun, snap, ETA, öryggisskor, sjálfvirk hjáleið eða Free/Pro/scoring/greiðslubreyting. Næst eigandaprófun Blönduós↔Hvammstangi/↔Reykjavík/↔Stykkishólmur og commit-ákvörðun. #493 áfram opið. Ekkert commit/stage/push/deploy/GitHub-skrif.
