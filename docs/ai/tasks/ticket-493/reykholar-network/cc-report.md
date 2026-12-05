# #493 — Reykhólar: framkvæmd og sannprófun

2026-12-05 · Codex/Ripley að beinni heimild eiganda „Haltu áfram“. Framkvæmd og eigin yfirferð hér; engin óháð Jonesy-samþykkt fullyrt.

## Afhent

Reykhólar tengjast öllum 20 fyrri almennu netstöðunum í báðar áttir: **40 nýjar áttir og 62 boðnir valkostir**. Núverandi Frá/Til, kort, veður/færð/tilkynningar, tímasleði og almennar IS/EN-stillingar endurnýttar. Sama-staðar-vörn án API-sóknar.

22 UI-staðir: 21 almennur netstaður og Vík fixed-only. Af 56 eigandastöðum eru 20 almennir, Vík fixed-only og 35 ekki í UI; Flókalundur utan 56. #493 áfram opið.

## Gögn og leiðasamsetning

Þriggja lína tier0/EPSG3057 runtime-viðbót úr varðveittum owner-pakka: **2662/2035 á606 og2973 á607**, 14.064,805m aðkomukeðja. Raunvertexar, IDFERILL/OBJECTID/IDBUTUR/uppruni/hash varðveitt. IDBUTUR905120037. Ný region-loader staðfestir literal XY-mót2662START=2035END og2035START=2973END; gamla60mótið tengist3750START/3754END. Vestari6072062/2061 eru ekki runtime-línur; engin ósönnuð tenging gefin í skyn.

Samþykkt endpoint-source er2662END, OBJECTID5263/tier-1, fimm vertexar. Runtime notar owner OBJECTID3689/tier0 með þremur vertexum. Sömu endpoint-XY staðfest; innri rúmfræði þrepanna ekki kölluð eins. Generator staðfestir hash og exact OBJECTID/tier upprunavals. Valheimild óbreytt.

Einn nýr spápunktur **reykholar-route**, source2662vertex2: WGS84 65.44592572/-22.20532007, EPSG3057 X351384.6864618581/Y553483.6065652808. Registry-leit í generator fann ekki fyrirliggjandi punkt á sama XY. nativeZ15,5287 er varðveitt source-z, ekki fullyrt staðfest mæling eða Open-Meteo elevation. Source/hnit og mæld bil voru skráð áður en API var tengt. Enginn nýr millipunktapakki.

Nýr afmarkaður resolver endurnýtir retained-endpoint composera. Bolungarvíkur-, Þingeyrar- og Bíldudalsgrunnur endurnýttur úr loaderum án afritunar. Nýja samhengi bindur allar notaðar útgáfur í identity/cache; engin breyting á eldri dataset-skrám eða resolverum.

Reykhólar↔Bíldudalur hefur tvær aðgreindar raunleiðir: flugvöllur169,247km og Hálfdán213,191km, munur43,944km, svo báðar boðnar. Force-branch aðeins í nýja samhengi; réttir systurpunktar og IDBUTUR á hvorri leið. Til Reykjavíkur er Bröttubrekka218,059km/Hrútafjörður307,412km fram,217,884/307,238km til baka. Til Akraness188,251/277,605km fram. Til Stykkishólms Skógarströnd160,103km eða Vegamót/Bröttubrekka246,871km fram/246,858km til baka. Heilar leiðir bornar saman við eina stystu heild; lengri kostur aðeins<=100.000m lengri. Fyrst voru þessi fjögur raunpör sannreynd báðar áttir áður en API/UI tengdist.

Geometry/data dispatch og frontend classification/identity/data-eligibility samræmd. Núverandi IS/EN-heiti duga, þar á meðal bæði Bíldudalsheiti; engar nýjar þýðingar nauðsynlegar. Client endursendir geometry option/ID; data endurreiknar. Ógild/óboðin/mismatched beiðni nær ekki upstream. Canonical sókn id-röðuð, display í ferðastefnu. Núverandi draft/race/retry endurnýtt.

## Sannprófun í þessari keyrslu

- **539/539 focused próf í14skrám:** reykholarNetworkRoute, bildudalurNetworkRoute, thingeyriNetworkRoute, bolungarvikNetworkRoute, sudavikNetworkRoute, snaefellsnesNetworkRoute, mixedRingWestfjordsRoute, akranesNetworkRoute, winter-route-data, winter-route-geometry, WinterRoute, winterRouteGeometryResponse, winterRoutePlaces og pages/winterRoutePairParity.
- Nýju7prófin ná samþykktu endpoint og aðgreiningu tier/objectid, öllum40áttum/62kostum í raunhandler/frontend, raun on-route punktum, mótum<=5mm, engum endurteknum brúnum, global100km/default, Bíldudals-systurpunktum og invalid/mismatch/óboðnu vali fyrir upstream. Fyrri afmarkaða45prófa keyrslan hafði eina villu í nýrri prófvæntingu (3689 hafði óvart orðið4089 við talningarskipti); leiðrétt samkvæmt owner-gögnunum áður en539prófa keyrslan varð græn. Runtime-gögn voru rétt.
- Merkt lat/lon/elevation/series/cache-hit í báðum áttum og beiðnarröðum fyrir Reykjavík/Akranes/Stykkishólm/Bíldudal og alla boðna kosti þeirra. F2/road68-varnir halda.
- Fyrri **98 Bíldudals /56Þingeyrar /54Bolungarvíkur /52Súðavíkur /162Snæfellsnes** samsetningar óbreyttar í geometryId, nákvæmri lengd og pointIds. Akranes/J1 regression græn. Heildarparity462áttir,421studdar/41óstuddar Vík-tengingar.
- evidence/measure.mjs/matrix.json:40áttir/62kostir, hæsta mælt slice-bil0,0025451575m; max20spápunktar/stærsta bil93,391km. Hnitlaus synthetic N-cut mót sleppt; raunmót mæld. Generator endurkeyrður byte-identical.
- ESLint á snertum kóða hreint. Production build grænt með fyrirliggjandi Vite chunk-size ábendingu. Engar dependencies.
- Bounded Chromium með raunhandlerum/stubbuðum upstream: Reykhólar↔Bíldudalur360pxIS og↔Stykkishólmur1280pxEN. Raunstaðaval, báðir boðnir kostir, punktar/kort, veður/færð, ArrowRight á tímasleða, víxlun og sama-staðar-skilaboð án API standast; engin lárétt overflow. Valkostaskipti bíða eftir réttu data-svari. Systurpunktaaðild staðfest í skráðum data-svörum. IS-skjáskot skoðað. Ytri kortaflísar stöðvaðar; lifandi grunnkort ekki sannreynt. Þjóni lokað eftir próf.

## Mörk og næsta skref

Eigin review, ekki óháð peer-review. Fullsuite og lifandi veður/færð ekki keyrt. DrivingAccessUNVERIFIED og planar lengdir ekki staðfest akstursfjarlægð/heimild. Punktspártakmörkun93,391km úr fyrri grunni áfram sýnd; sami spátími fyrir alla punkta og nýjasta færð aðskilin. Engin ný öflun, snap, ETA, öryggisskor, sjálfvirk hjáleið eða Free/Pro/scoring/greiðslubreyting.

Næst eigandaprófun Reykhólar↔Bíldudalur með báðum aðkomum og↔Stykkishólmur, síðan commit-ákvörðun eiganda. Drangsnes og frekari landþekja bíða. #493 ekki lokað; ekkert commit/stage/push/deploy/GitHub-skrif.
