# #493 — Drangsnes: framkvæmd og sannprófun

2026-12-05 · Codex/Ripley að beinni heimild eiganda „Haltu áfram“. Framkvæmd og eigin review hér; engin óháð Jonesy-samþykkt fullyrt.

## Afhent

Drangsnes tengist öllum21fyrri almennu netstöðunum í báðar áttir: **42 nýjar áttir /64 boðnir valkostir**. Núverandi Frá/Til, kort, veður/færð/tilkynningar, tímasleði og almennar IS/EN-stillingar endurnýttar. Sama-staðar-vörn án API-sóknar.

23 UI-staðir:22almennir+Víkfixed. Af56eigandastöðum eru21almennir,Víkfixed og34ekkiUI; Flókalundur er viðbót utan56. #493 áfram opið.

## Gögn og leiðaval

Ný þriggja lína tier0/EPSG3057 svæðisskrá úr varðveittum owner-pakka: **3890 á643 og3185/3245 á645**, samtals22.528,991m frá gamla netinu. IDBUTUR907100037. IDFERILL/OBJECTID/tier/uppruni/hash og raunvertexar varðveittir. Nýr loader sannreynir literal XY-keðju3890END=3185START,3185END=3245START og punkt. 3890START tengist3370START/3347END á gamla netinu samkvæmt probe. Engin snap, ný tengilína eða gagnaöflun.

Samþykkt endpoint er3245END úr acquisition OBJECTID6185/tier-1,19vertexar. Runtime owner3245 erOBJECTID4098/tier0,7vertexar. Enda-XY nákvæmlega eins; innri rúmfræði ekki fullyrt eins. Generator staðfestir upprunavals-hash og exact OBJECTID/tier. Eldri valheimild/gagnaskrár óbreyttar.

Einn nýr spápunktur **drangsnes-route**, source3245tier0vertex6: WGS84 65.69125093/-21.44027942, EPSG3057 X387891.1750317418/Y579232.2557657235. Generator fann ekki fyrirliggjandi registry-punkt á sama XY. NativeZ36,1161 er varðveitt source-z, ekki staðfest mæld hæð eða Open-Meteo elevation. Source/hnit og mæld punktabil skráð áður en API var tengt; enginn millipunktapakki eða hæðarsókn.

Afmarkaður Drangsnes-resolver endurnýtir retained-endpoint composera og Reykhóla-mynstur. Bolungarvíkur-, Þingeyrar-, Bíldudals- og Reykhólagrunnur endurnýttir úr loaderum, ekki afritaðir. Útgáfur allra notaðra grunna í identity/cache; gömlu resolverarnir/allowlistarnir óbreyttir.

Báðar Bíldudalsaðkomur boðnar:230,024km umflugvöll/273,968km umHálfdán,43,944km munur. Force-branch aðeins í nýju samhengi; réttir systurpunktar. Heilar leiðir bornar við sömu stystu heild+100.000m; styttri default. Til Reykjavíkur253,642/293,334km fram og253,468/293,159km til baka (Bröttubrekka/Hrútafjörður). Akranes223,835/263,526km fram. Stykkishólmur195,686km umSkógarströnd eða282,454km umVegamót/Bröttubrekku fram/282,441km til baka. Reykhólar88,906km. Þessi fimm raunpör voru sannreynd báðar áttir áður en API/UI var tengt.

Geometry/data dispatch og frontend classification/identity/data-eligibility samræmd. Fyrirliggjandi IS/EN-heiti duga; source-road-heiti hefur staðbundna EN-framsetningu. Client endursendir geometry option/ID, data endurreiknar og hafnar invalid/óboðnu/mismatch fyrir upstream. Canonical sókn id-röðuð, display í ferðastefnu. Draft/race/retry-flæði endurnýtt.

## Sannprófun

- **546/546 focused próf í15skrám:** drangsnesNetworkRoute, reykholarNetworkRoute, bildudalurNetworkRoute, thingeyriNetworkRoute, bolungarvikNetworkRoute, sudavikNetworkRoute, snaefellsnesNetworkRoute, mixedRingWestfjordsRoute, akranesNetworkRoute, winter-route-data, winter-route-geometry, WinterRoute, winterRouteGeometryResponse, winterRoutePlaces og pages/winterRoutePairParity.
- Nýju7prófin ná source/OBJECTID/tier/endpoint, öllum42áttum og64kostum í raunhandler/frontend, raunmótum<=5mm, engum endurteknum brúnum, on-route punktum/IDBUTUR, global100km/default og Bíldudals-systurpunktum. F2/road68-varnir halda. Invalid/mismatch/óboðinn kostur nær ekki upstream.
- Merkt lat/lon/elevation/series/cache-hit í báðum áttum og beiðnarröðum fyrir Reykjavík/Akranes/Stykkishólm/Bíldudal og alla boðna kosti þeirra.
- Fyrri62Reykhóla/98Bíldudals/56Þingeyrar/54Bolungarvíkur/52Súðavíkur/162Snæfellsnes-samsetningar óbreyttar í geometryId/nákvæmri lengd/pointIds. Akranes/J1 regression græn. Eldra unmapped-próf notar nú óinnleiddan Hvammstanga í stað Drangsness; prófið heldur unsupported-vörninni og ný Drangsnes-próf sanna nýja hegðun. Engin próf fjarlægð. Heildarparity506áttir,463studdar/43óstuddar Vík-tengingar.
- evidence/measure.mjs/matrix.json:42áttir/64kostir, maxslice0,0025451575m, max22spápunktar, stærsta punktabil106,311km (m.a. Ísafjarðaraðkoma↔Drangsnes á Djúpleið). Hnitlaus synthetic N-cut mót sleppt; raunmót mæld. Generator endurkeyrður byte-identical.
- ESLint á snertum kóða hreint; production build grænt með fyrirliggjandi chunk-size ábendingu. Engar dependencies.
- Bounded Chromium með raunhandlerum/stubbuðum upstream: Drangsnes↔Bíldudalur360pxIS og↔Stykkishólmur1280pxEN. Raunstaðaval, báðir boðnir kostir, bið eftir réttu data-svari við skipti, systurpunktar, kort, veður/færð, ArrowRight á tímasleða, víxlun og sama staður án API standast. Engin lárétt overflow. IS-skjáskot skoðað. Ytri flísar stöðvaðar; lifandi grunnkort ekki prófað. Þjóni lokað eftir prófið.

## Mörk og næsta skref

Eigin review, ekki óháð peer-review. Fullsuite/lifandi veitur ekki keyrt. DrivingAccessUNVERIFIED; planar lengdir ekki staðfest akstursfjarlægð eða heimild. Punktspárbil106,311km á fyrirliggjandi Djúpgrunni skráð/sýnt; engin samfelld spá fullyrt. Sami spátími fyrir alla punkta, nýjasta færð aðskilin. Engin ETA, öryggisskor, sjálfvirk hjáleið eða Free/Pro/scoring/greiðslubreyting.

Næst eigandaprófun Drangsnes↔Bíldudalur með báðum aðkomum og↔Stykkishólmur, síðan commit-ákvörðun. Frekari landþekja bíður; #493 ekki lokað. Ekkert commit/stage/push/deploy/GitHub-skrif.
