# #492 — kort af valinni leið, prompt review umferð 1 (2026-11-26)

Eigandi samþykkti sameiginlegt tungumálaval í stillingum og næst kortahlutann. language-mvp-decision.md í foreldramöppu er gild scopeákvörðun: enginn nýr IS/ENrofi, núverandi tungumálakerfi/persistence. Lifandi #492 lesinn2026-11-26, https://github.com/robertmarvin72/icelandic-weather/issues/492. Kortakröfur: raunvalin akstursleið, upphaf/endi, fitBounds, forecastpunktar/tákn+popup meðvalinn tíma, staðsetjanlegar notices/closure (aðrar ílista), samstillt identity, mobileopnun, aðgengilegar upplýsingar utan korts og réttar tileheimildir. Þessi texti er íreview, ekki framkvæmdarheimild.

## Fyrst: kortagagnasamningur, lítið raunhæft check

Núverandi inngangur /winter-route, beintFrá/Til,13UIstaðir/52studdaráttir, 50geometryáttir+2fixedútleiðir. direct-flow undirlotan PASS/CLOSED; GitHub#492heild ekki lokið. Tímasleði og einnnotice-listi varðveitt. Kortið er ekki til.

Read-only staðfest fyrir prompt: geometry-handler buildCoordinates skilar EPSG:3057 x/y/z, ekki WGS84lat/lng. Slices bera sourceId/idbutur/fromIndex/toIndex en ekki per-slicevertices ísvarinu. Forecast/fixedsvör bera requestedLat/requestedLon og returnedgridhnit þar sem tiltækt (nota ósamþykktreturnedgrid-ekki-vegpunkt ef ósamræmi). FixedR→Vík/Borgarnes adapter sækir ÓBREYTT /api/winter-route án geometry; ekki smíða kortlínu milli spápunkta eða bera fixedpair sem geometrysupported. Núverandi MapView er campsite-specific, lazyload pattern í LazyMap/NorthernLightsMap, Leaflet/reactleaflet þegar til; OSMtileurl notað íMapView. Engin proj4 ípackage. Sumar native→WGS84 aðferðir eru íofflineprófum; ekki staðhæfa productionprojection til án skoðunar.

Jonesy á að meta þessa grunnforsendu áður en samþykkt innleiðingarprompt verður til: fyrir hvern roadtype finnast raunroutevertices ísamþykktumretainedgögnum og rétt verifiedEPSG3057→WGS84leið? Þar á meðal tværfixedleiðir (engingeometry íresponse), rawcoords/geometrystatus/estimatedconnectors, validforecastpointcoords og notice-locationcoords. Skila lítilli töflu payloadfield/CRS/consumer/coverage/gap og einföldustu leiðinni að workingmap. Engin lifandi provider/netöflun við þessa athugun. Nota eitt lítið E→Sey raunsvar með stubupstream eða offlinehandler fyrst, ekki byggja almennt kortframework.

Ef fullraunlína eða rétt vörpun/fixedgeometry krefst nýrra gagna/dependency/APIcontract útvíkkunar: skrá tiltekna minnstu lausn og bera scope við eiganda FYRIR implementation. Ekki nýja endless data-rannsókn, ekki valfrjáls ný kortaþjónusta eða fakepolyline. Samþykkt framkvæmdarprompt verður að festa þessa lausn og fixed-route-fallback ef eigi er unnt að sýna hana; ekki skilja CC eftir með blindan „klára allt kort“ scope. Engin gömul routeþekja tapast þó kortagap komi íljós.

## Afmörkuð framsetning sem næsta innleiðing á að uppfylla

Lazyloaded sértækur WinterRouteMap, enginn directLeafletimport í pageeagerbundle. Endurnýta núverandi dependencies/stíl/lazy-pattern, ekki campgroundgating/fetch í MapView draga inn íroadmap. Eitt kort bundið sama appliedroute/option/identity og table. Desktop sýnilegt viðfyrirliggjandi upplýsingar ef lesanlegt; mobile lokaður „Sjá leið á korti“/close toggle svo listi og sleði ekki ýtt nið ur. fitBounds viðgilda nýja route (ekki reset áhverju mínútutikki/hour/popup), invalidateSize þegaropnað/resized eftir þörf. Gestures/skrun hindri ekki síðuna, zoomcontrols meðskýrlabel.

Lína raungeometría, upphaf/endi ólíkmerki og approach-pins ekki gefaí skyn towncenters. Estimatedconnectorar sýnilega aðgreindir ef gögnin leyfa, engin leiðarlína sem trygging samfelldrar weathercoverage eða öruggrarleiðar. Forecastmarkers nota staðfest originalpointcoords viðleið (ekki sjálfkrafa modelreturnedgridcoords), núverandi WeatherIcon/resolveWeatherPresentation með sameiginlega valdaUTCslottinu. Popup hefur naf n/validtime/hita/vind/hviðu/úrkomu meðsömuformatter/missingstates ogtable, enginn nýrscore/ETA. Að breytaslider uppfærir marks/popupúrminni og0APIköll; popup ekki halda gömlumtimegildum.

Staðsetjanlegnotice/closure: nota aðeins actualcoordinate/reference úr payload sem hefur sannreyndatengingu viðvaldaleið. Ekki flytja gagnalausa notice á bæjar-/forecastpunkt eða miðjaheildarleið. Óstaðsetjanlegar upplýsingar áfram sýnilegar ínúverandi lista meðheiðarlegri skýringu, ekki telja þau kortmerkt. Tákn/merki fyrirclosure/notice skýrtólíkveðurtáknum; litur meðtexta, engin heildaröruggmerking. Unknown/stale/missing áfram lista/kortpunkt þar semskiptir máli, ekki fela.

Nýdraft/load/error/option/swap eða seinkaðsvar má ekki sýna gamalt kort meðnýjumhaus; nota núverandi requestidentity, ekki sjálfstæða fetching-stjórnun. Þegarunsupported/invalid/missinggeómetría: skýrtkortvantartexti og table/listi áframvirk, enginnfallback áaðraleið. Same-place ekki dummyroute. Ekki routingprovider/geocoding/nýleiðaþekja/maptileframework.

Allarupplýsingar líka utan korts. Keyboard/touchpopupclose/fókuslabels, escape/explicitclose ef tiltækt, ekki focus trap eða auto-scrollforselection ánástæðu. i18nIS/EN fráglobalsettings, nýkerfistexti íi18n, virkarbáðummálum. Raunveitufreetext ekki fundinþýðing. Kortagrunnur/heimildir: staðfesta núverandi OSMTileLayernotkun og attribution link/url samkvæmt officialtilepolicy áður en fariðerí rauntilekeyrslu, engin nýpaidservice/prefetch/bulk/offline tiles. Tilgreinaþjónustu ogheimildirinreport, ekki einungis ©texta. Engin remoteproviderresearchumfram nauðsynlegan primarydoc policycheck.

## Prófunaráætlun til review, ekki nýtt almennt kerfi

Focused helperpróf áprojection með óháðum þekktumreferencepunkta (ef slíkhelper erhluti samþykktar lausnar), coordinateorder/CRS/invalid, same-route/same-hourmodel, markercoords vsmodelgrid, closed/noticelocation/unknownlocations. Componentpróf: maplazy/mobiletoggle, routeidentity/oldreply/option/reverse, sliderpopupvalues/0fetch, missinggeometrylistiheldurvirkni, fixedroutecaseheiðarlegt. Existingchoose/fixed/identity/slider/listi regression óbreytttilgangur; ekki veikja assertedsourcecontracts.

VafriSTUB íroute-map/evidence/ meðfristbrowserDateograunhandlercontract, n/firstslot/fonts/lang/theme/DPR/viewport, tilesstub svoenginköll ápublicprovideríautomatedtest, engin lifandi veður-/Vegagerðarköll. Skoða raunrenderað Leaflet (ekki mockonly) desktop1280/mobile360×IS/EN: opna mobilemap, line/bounds/endpoints, forecastpopup á2slottum, locatable+unlocatednotice, closepopup ogpagescroll. Skrá actualbounds/markerpositions/hittestundirheader, screenshotsnafngreintunsubmitted/applied ekkiheaderonly. Ein staðfesting ágrunnkortþjónustu ef heimiluð meðnýjuapprovedscope, ekki sjálfkrafa netrannsókn/kallakerfi. Raun200%zoom/SR/touchskýrtprófað eðaNOT_TESTED, ekki CSS/deviceScaleFactornefntrealzoom. Vista litlaskriptu+fixtures+JSON, eldrievidenceóbreytt.

Keyra minnstaviðeigandi próf+lint/build/diffcheck eftirimplementation, ekki fullsuite/CIhreinsun eða nýoptionalpolish. CC-report meðmaprequirement→field/source→sönnun/actualscope/NOT_TESTED; skrágapsfixedgeometry/coords áðurenkortfullPASS. #492heildekkilokað sjálfkrafa.

## Workflow

Sameactiveticket492, route-map undirlotan; direct-flowPASSvarðveitt/enginendurvinnsla. Jonesy yfirferkortagagnagáttina og scope fyrst; Ripley gefurapproved-v1/READY_FOR_CC eftirlausn/heimild, CC bíður Prompt approved og skilarCC_COMPLETEmeðreport. Enginncommit/push/deploy/GitHubwrite/issueclose/paidservice/newdependency ánexplicitheimildar. Eigandatungumálaákvörðun localrecord liggur fyrir; GitHubskrifhófnuðafautoreviewogekkiendurreynaánexplicitheimildar.

---

## Jonesy review — umferð 1 (2026-11-26)

**Niðurstaða: kortagagnagáttin er GRÆN fyrir 50 geometry-áttir, GUL fyrir tilkynningar og RAUÐ fyrir tvær fixed leiðir — samþykkt prompt má fara af stað þegar eigandi hefur ákveðið Q1–Q3 hér neðar.** Raunlínur með réttri EPSG:3057→WGS84 vörpun eru til fyrir allar 50 geometry-áttir; vörpun þarf enga nýja dependency. Fixed leiðirnar (Rauðavatn→Vík/Borgarnes) hafa **enga línu í API-svarinu** og engin lína á að verða til án nýrra gagna. Tilkynningar hafa WGS84-hnit í upprunafóðrinu en **server-kóðinn hendir þeim** (þarf lítið additive API-skref). Framsetning og prófaáætlun Ripley er í grunninn rétt; ég bæti við bindandi atriðum (B1–B10) og tveimur áskorunum (C1–C2).

**Merking: sandbox (mitt) vs CC-fullyrt.** Ekkert CC-verk til ennþá. Allt hér að neðan er **mín offline mæling** (Linux/Node 22, vitest, pyproj 3.8 sem óháð viðmið; engin netköll, `OPEN_METEO_API_KEY` ósett/ósýnd): ég keyrði raun-`api/winter-route-geometry.js` handler (óbreyttan, með raun-runtime JSON) fyrir **öll 110 UI-pör** (11 geometry-staðir), og vörpuðu niðurstöðum með bæði tilgátu-LCC (úr `ticket-501/closure-implementation/build-map-data.mjs`) og pyproj/EPSG:3057. Sýni úr geymdu 2026-11-02 tilkynningafóðri (`ticket-485/samples/legacy-faerdpunktar-https.json`, 26 línur) og WGS84-geojson eigandapakka (`ticket-501/owner-packages-2026-11-19`) lesin sem staðreyndir, ekki endurheimt úr neti.

### Gagnagáttar-tafla (payload-reitur / CRS / neytandi / þekja / gat)

| Gögn | Reitur · CRS | Neytandi á korti | Þekja (mælt) | Gat / ákvörðun |
|---|---|---|---|---|
| Hringvegur + Hellisheiði (tier 2): 20 áttir (R↔Selfoss/Hella m. valkostum, R↔E/Sey, Selfoss/Hella↔E/Sey, E↔Sey) | `coordinates[{x,y,z}]` · **EPSG:3057** | lína | 20/20 `geometry_only`, 16–1197 hnútar; endahnútar = hnit í `winter-route-places.json` **0 m** (E, Sey, Rauðavatn, Selfoss, Hella) | vörpun vantar í production (sjá næstu línu); `z` óþarft (stundum `null`) |
| Vestfirðir (tier 0): 30 áttir | sama · EPSG:3057 („reprojected offline from WGS84“) | lína | 30/30 `geometry_only`, upp í 955 hnúta (Hólmavík↔Ísafjörður) | **endar ≠ staðarhnit í places-skrá: Búðardalur 411 m, Ísafjörður 597 m, Patreksfjörður 1291 m** (Hólmavík, Tálknafjörður 0 m); `accessApproach.ownerCoordinateOffsetM` er ekki á öllum pörum |
| EPSG:3057→WGS84 vörpun | engin í `src/`/`api/` production, engin proj4 | helper `[lat,lng]` fyrir Leaflet | tilgátu-LCC 2SP (a=6378137, 1/f=298.257222101, φ0=65°, λ0=−19°, φ1=64.25°, φ2=65.75°, X0=Y0=500000) = pyproj EPSG:3057 á **öllum 1255 hnútum** í 5 raunsvörum sem ég prófaði (mesti munur < 1e-6 m); fram-og-aftur-próf til í `build-map-data.mjs` (task-local) | **minnsta lausn: ~25 lína hrein helper í `src/lib` (ekki import úr `api/`), engin dependency**; óháð viðmiðspunkt hér neðar |
| Slices | `slices[{sourceId, idbutur, fromIndex, toIndex, direction, lengthM}]` | (valfrjálst) tenging kafla ↔ hnútar | `coordinates.length == Σ(|to−from|+1) − (slices−1)` í **50/50** (teljara-sannreynt, ekki hnúta-jafnræði per mót) | engin per-slice hnit í svari; hlutdeild kafla í línu **má** leiða út en það er auka-flækja → sjá C2 |
| `estimatedConnectorLengthM` / `sourceId<0` | metrar | mögulega aðgreind lína | R↔Selfoss/Hella 44,2 m; Westfjords ≤ 4,4 m; enginn per-hnút-fáni | sjá C1 (ekki teikna sér) |
| Same-place | 1 hnútur, `z:null` | enginn | `status:"same_place"` | **ekki** teikna route; ekkert dummy |
| Unsupported / 400 | `status:"unsupported"` (50 áttir hring↔Vestfirðir), 400 (10 áttir Flókalundur↔hringur) | enginn | engin geometry | texti „kort vantar“, tafla/listi óbreytt |
| Fixed R→Vík / R→Borgarnes | `/api/winter-route`: `{routeId, segments, roadMeta, forecast}` — **enginn geometry-reitur** | — | enginn | **gat — sjá Q2** |
| Spápunktar (öll gagnapör + fixed) | `forecast.points[].requestedLat/requestedLon` (WGS84) + `returnedLatitude/Longitude` (reitur) | merki | tiltækt fyrir öll pör með spá; Vík P1–P6 / Borgarnes P1–P4: **næsti hnútur á tilheyrandi kafla í WGS84-geojson 0–134 m** (annars `returned` reitur allt að ~3 km frá punkti í #485) | nota `requestedLat/Lon`, aldrei `returned*` (B6) |
| Tilkynningar (point notices) | `notices[]` í svari: `idPunktur, astand, category, lysing(En), dagsSkrad, gildirTil, status` — **engin hnit**; hráfóður ber `Breidd/Lengd` (WGS84) + `Austur/Nordur` (EPSG:3057) en `fetchRoadPoints` sleppir þeim | merki | 26/26 sýni með bæði hnitasett; `Austur/Nordur`→WGS84 vs `Breidd/Lengd` **≤ 0,1 m** | **additive API-útvíkkun — Q1** |
| Lokun á heilum kafla (faerd2017_1) | aðeins `idButur`, enginn staður | highlight af kafla | enginn punktur | listi áfram; kortmerking valkvæð — sjá Q3 |
| WGS84 línugögn (eigandapakki) | `Vegagerdin-faerdferlar-WGS84.geojson`, 1564 LineString, EPSG:4326, `IDBUTUR` lykill, `NAKVAEMNIFERLIS=0` | fixed-fallback möguleiki | **21/21** IDBUTUR fixed leiðanna (Vík 13 með 1410010037, Borgarnes 8) fundust, 1 – 25 línur hver, ~1,2 k hnútar | í `docs/`, **ekki runtime**; línur óraðaðar/óstefndar (sjá Q2) |

**Rökstuðningur (mælt):** E→Sey: 16 hnútar, 24,15 km planar (ISN93), 24,07 km haversine eftir vörpun (hlutfall 0,9967 — í samræmi við ISN93 kvarða, sama hlutfall 0,9965–0,9968 á R→Selfoss og Hólmavík→Ísafjörður); endar á (65,25862 N, −14,39029 W) og (65,26022 N, −14,00953 W) = hnit Egilsstaða og Seyðisfjarðar í places-skrá, 0 m.

**Óháð viðmið fyrir vörpunarpróf (pyproj, EPSG:3057; CC má ekki búa til úr eigin helper):**

| Staður | lat, lon (WGS84) | x, y (EPSG:3057) |
|---|---|---|
| Hallgrímskirkja | 64,1417, −21,9266 | 357569,160 · 407613,548 |
| Ísafjörður | 66,0749, −23,1237 | 313429,117 · 625936,021 |
| Seyðisfjörður | 65,2602, −14,0095 | 732877,291 · 538205,206 |
| Höfn | 64,2539, −15,2082 | 683743,578 · 422336,516 |
| Upprunapunktur | 65,0, −19,0 | 500000,000 · 500000,000 |

Vikmörk ≤ 1e-6° (~0,1 m); próf á röð (x,y → [lat,lng]), NaN/∞/utan Íslands → `null`, aldrei „leiðrétt“.

### Einfaldasta leið að virku korti (tillaga)

1. **Línur (50 áttir):** hrein `src/lib/isn93.js` helper (LCC-inverse eins og að ofan) → `coordinates` → `[lat,lng]`; engin proj4, engin API-breyting. Lína aðeins þegar `outcome === geometry_only` og öll hnit gild; annars „kort vantar“-texti.
2. **Spáhnútar:** `requestedLat/Lon` úr núverandi `forecast.points` (öll pör + fixed) — 0 ný köll.
3. **Tilkynningar:** (Q1) additive `lat/lon` í `buildNoticePayload`; án þeirra í svari → „staðsetning ekki í gögnum“ í listanum.
4. **Fixed leiðir:** (Q2) markers-only fallback sem sjálfgefið.

### Ákvarðanir sem eigandi þarf að taka FYRIR approved prompt

- **Q1 — API-útvíkkun fyrir tilkynningar.** Minnsta lausn: `fetchRoadPoints` varðveitir `Breidd/Lengd` (aðeins ef endanleg tölur innan Íslands-ramma, annars `null`), `buildNoticePayload` skilar `lat/lon` (eða `null`) í báðum endpoints (`/api/winter-route`, `/api/winter-route-data`); prófin og núverandi snapshot-/contract-próf uppfærð án þess að veikja þau. Án Q1 verða **engar** tilkynningar á korti (allar áfram í lista). Ég mæli með **já**.
- **Q2 — fixed leiðir (R→Vík/Borgarnes).** Þrír kostir: **(A, sjálfgefið/minnsta)** kort með spámerkjum P1–P6 / P1–P4 (staðfest hnit) **án línu** + texti „Línuteikning er ekki til fyrir þessa leið“; engin lína milli punkta. **(B)** ný lítil föst gagnaskrá (~1,2 k hnútar, ~30–40 KB) úr eigandapakkanum teiknuð sem **aðskildar kaflabrot** (ekki samfelld lína), merkt „kaflar“; **ósannreynt:** brotin eru óröðuð/óstefnd og IDBUTUR geta innihaldið aukagreinar, því mundi hún ekki sanna samfellda leið. **(C)** raða 29-bita keðju Borgarnes (`ticket-491/derivation-29-pieces.md`) og samsvarandi Vík-röðun — ný gagnavinna, utan þessarar lotu. Ég mæli með **A núna**, B/C aðeins sem sér lota ef eigandi vill línu.
- **Q3 — lokanir á heilum kafla á korti.** Gögnin eru ekki staðsett (aðeins `idButur`). Með slices-reglunni (C2) er hægt að lita kaflabrot á geometry-leiðum, ekki á fixed. Ég mæli með að **lokanir á heilum kafla séu eingöngu í listanum** í þessari lotu og kortið sýni aðeins punkt-tilkynningar með hnit; annars verður þetta annað verkefni.

### Bindandi atriði fyrir approved prompt (B1–B10)

- **B1.** Vörpun er `src/lib` helper án dependency og án import úr `api/`; óháð viðmiðspunkt (taflan) + öfugt próf; `null` (ekki leiðrétting) fyrir ógild hnit.
- **B2.** Merki á **línuendum** (fyrsti/síðasti hnútur), ekki á hnitum úr places-skrá: Búðardalur/Ísafjörður/Patreksfjörður víkja 411/597/1291 m. Enginn „bær-pinni“; texti „enda leiðar“ (engin fullyrðing um miðbæ/aðkomu).
- **B3.** `z`, `lengthM`, tier og `drivingAccess:"UNVERIFIED"` ekki túlkað sem ökuleið; sýna lengd aðeins með núverandi „planar“ fyrirvara.
- **B4.** Leaflet línan notar öll hnit óbreytt (≤ 1197 hnútar; engin einföldun, engin `smoothFactor` fullyrðing); lína, merki og popup bundin sama `appliedRoute/option/identity` og taflan.
- **B5.** Ef `coordinates` vantar/ógild/`unsupported`/same-place/400 → „kort vantar“-texti, engin lína, listi/tafla óbreytt; same-place ekki dummy route.
- **B6.** Spámerki **eingöngu** úr `requestedLat/Lon`; aldrei `returned*` (reitur frá módeli getur verið ~3 km frá); popup úr sama UTC-slotti og taflan, 0 API-köll við sleðabreytingu.
- **B7.** Tilkynningamerki aðeins þegar `lat/lon` eru í payload (Q1) og gild; annars í lista með skýringu. **Ekki** fullyrða að punkturinn liggi á valinni línu — aðeins að hann tilheyrir kafla (`idButur`); ósannreynt að hann sé á teiknuðu línunni.
- **B8.** Fixed-fallback fest samkvæmt Q2 (sjálfgefið A) og tilgreint í promptinu með prófi „engin lína“; geometry-áttir óbreyttar.
- **B9.** Engin ný dependency (Leaflet/react-leaflet þegar til); lazy-load með `import()` svo að engin Leaflet-innflutningur lendi í eager bundle; ekkert tile-prefetch/offline.
- **B10.** Tile-/attribution-stefna: CC les **frumskjal** OSM áður en tilteknu URL/`attribution` er fest og skráir heimild í report; ég hef ekki lesið stefnuna (ekkert netkall í þessari yfirferð) — því er það ósannreynt af mér.

### Áskoranir (C)

- **C1 — „estimated connectors sjáanlega aðgreindir“: sleppa.** Þeir eru ≤ 44 m (Rauðavatn–Selfoss/Hella) og ≤ 4,4 m í Vestfjörðum, enginn per-hnút-fáni, og undir einum pixli á fitBounds-þysjun. Betra: skráð athugasemd í texta þegar `estimatedConnectorLengthM > 0`; engin sér-teikning.
- **C2 — kafla-highlighting ekki í þessari lotu.** Þó að slices tessli `coordinates` með einum sameiginlegum hnút (50/50 teljarajafna), hef ég ekki sannað hnútajafnræði per mót né stefnu; það væri annað verkefni (sjá Q3).

### Prófaáætlun Ripley — mat

Rétt í grunninn; bæta við: (1) vörpunarpróf með viðmiðstöflunni, (2) próf að endamerki = fyrsti/síðasti hnútur en ekki places-hnit (Ísafjörður/Patreksfjörður/Búðardalur), (3) fixed-próf: **engin** `Polyline`, 4/6 spámerki, texti til staðar, (4) próf að tilkynning án `lat/lon` er ekki á korti en áfram í lista, (5) próf `fitBounds` kallað við nýja leið en ekki við sleða/popup, (6) lazy-chunk próf (engin `leaflet` í entry). Vafra-evidence: raun-handler fixtures (E→Sey, R→Selfoss south+north, Hólmavík→Ísafjörður, Vík) með frystri klukku; tiles stubbuð; 1280/360 × IS/EN; skrá bounds/markerstaðsetningar/hit-test undir haus — eins og Ripley lýsir. Raun-200% þysjun, skjálesari og snerting: **NOT_TESTED** nema eigandi prófi.

### Mörk þessarar yfirferðar

- Aðeins offline/read-only: engin lifandi veitu-/Vegagerðar-/Open-Meteo-/OSM-köll; engin vafra-/appkeyrsla, ekkert sjónrænt PASS; engin ESLint/build/git/GitHub-aðgerð; `OPEN_METEO_API_KEY` ekki skoðað né birt.
- Tilkynninga-hnit staðfest á **geymdu 26-línu sýni (2026-11-02)**, ekki á núverandi lifandi fóðri; sýni staðfestir að Breidd/Lengd sé samkvæmt Austur/Nordur, ekki að öll lifandi tilvik hafi hnit (því `null`-meðhöndlun í B7).
- Afrit mitt af `api/`+`src/` er frá fyrri yfirferð (CC-umferð 2 af direct-flow); keyrsla á `api/winter-route-geometry.js` er því á þeim kóða, sem er óbreyttur af þessari lotu.
- Tile-stefna ósannreynt (B10); #492 enn opið; GitHub-uppfærsla hafnað af auto-review — eigandi þarf að heimila hana beint; ég fer ekki framhjá.

**Næsta:** Eigandi svarar **Q1 (já/nei), Q2 (A/B/C), Q3 (listi eingöngu)**; Ripley festir svörin og B1–B10 í approved-v1 og setur READY_FOR_CC. Ég stofna ekki aðra umferð nema eigandi biðji.

## Ripley — ákvörðunarpunktur eftir yfirferð, 2026-11-26

Jonesy staðfestir að kortalína fyrir50geometryáttir og hrein dependencylausISN93vörpun séu innan gagna. Þrjár afmarkaðar scopeákvarðanir bíða eiganda fyrirapproved: Q1 bæta við varðveittumgildum noticeBreidd/Lengd semlat/lon íbáðumAPIpayloads (nullþegarvantar), Q2fixedVík/Borgarnesmarkers-onlyánlínu og skýrtexti, Q3whole-sectionclosure list-only en staðsettarpointnoticesámap. Ripley mælir með þessari þrennu sem minnsta rétta MVP, engin fakepolyline/kaflahighlight eða frekarigeometryvinna. Estimatedconnectors aðeinstextafyrirvari, ekki sérteikning, samkvæmtC1/C2. Ekkertapproved-v1/framkvæmd enn, StagePROMPT_REVIEW/eigandiáleik.

Leiðrétting á GitHubheimildarstöðu ífyrrihandoff: eigandi veitti explicit „Já þú mátt uppfæra miðann“ og uppfærsla492tungumálaákvörðunar tókst26.nóv, stateopen. Auto-reviewhöfnunin er því ekki lengur blokk fyrir þá þegarframkvæmduuppfærslu. Engin önnurGitHubbreyting gerðhér. language-mvp-decision.mdstaðfestir.

## Ripley afhending — 2026-11-26

Eigandi samþykkti Q1já/Q2A/Q3listonly íheild („Samþykkt“). Approved-v1 gefiðút meðB1–B10+C1/C2orðréttum ogóháðri vörpunartöflu. Q1additivelat/lon, Q2fixed6/4requestedspámarkersENGINlína/engindummyendpointmerki, Q3whole-sectionclosureílista. Geometry50áttirdependencylausprojection/line-endpins; connectorsaðeinstexti,kaflahighlightutan. SAMEISENglobalsettingsákvörðunGithubstaðfest,enginrofalota. CURRENTREADY_FOR_CC; eigandi→CC Prompt approved. Enginapp/providerköll/commit/push/GitHubwritehér.

## Ripley — kortalota viðgerð 2, prompt-review umferð 2 (2026-11-30)

Fyrri kortaexecution lokiðREVISE íresult-review, óháðRipleyprojection+map27/27. AðeinsR1–R5Jonesy ínæstuviðbót; ekki endurtakaallanapproved-v1eða stofnaframework. Q1já/Q2A/Q3listonly standa, globalISENsettings áfram. Promptreview bíðurJonesysamþykkis áður enapproved-v2gefiðút. Eldrisaga/evidencevarðveitt.

1. R1ForecastPopupContent: skipta5hráu/vöntuðu t-lyklum út fyrir raunlyklasemertilISogEN (tablecolumnlabelsfyrirhiti/vind/hviður/úrkomu) og nýjanchoose/map-validtime lykil semávið núverandi UTCformatter. Ekki endurreisa alla legacylyklaaðþarfalausu. ValinnTÍMIverðursýnilegur, ekki bara „Gildirfyrir“. Vantarhour/nullgildi⇒raununavailable/—, engin gömulgildieðafalskkl00. Popupölnir/displaywrap verður læsilegtá360, mínusmerki/units ekki hulin, ekki overflow-hidden. Hviðu-/úrkomutímabilsmerking frátable greinileg popup ef notandi lesþaðíeinangrun. PrófraunrenderaðpopupáISENathugarlabel+tíma+gildi, enginnhrákey/prefixwinterRoute; statísktparitypróf aðliteral t-lyklaríWinterRouteMap*.jsx séu íbáðumtungumálum. NúWeatherIcon/presentationogpoint.hourlookup varðveitt.
2. R2NoticePopupContent/marker: sýna statusactive/expired/unknown meðnúverandilai stalyklum/rökum, þarmeðprominentexpiredALLUR_AKSTUR_BANN „staðfestuhjáVegagerðinni“ þegarviðá. Expiredpointnotice ekki einsogactiveclosure ámap, unknowngildistími merktóstaðfestur. Engin nýbackendstatus/riskthreshold og ekki breytaeventsísource. Noticeefni/sectionname/section-onlyfyrirvari haldast, coordlessáframílista. Endurnýta núverandirenderhelper/rök þarsemauðvelt, ekki nýttgeneralsharednoticeframework. Prófallar3status+expiredclosure,ekkinýliveproviderköll.
3. R3öllfocusanlegMarkerhnapparskýrheiti íraunLeafletDOM: forecaststaðarheiti (same shortlabelaschoose), notice „Tilkynning: {section}“ ogstaðaefþarf, endpointfyrsti „Upphaf leiðar“/síðasti„Endi leiðar“, bæðiheitiísýnileguPopup ogaðgengisheiti/titleámarker sjálfum. Ekki aðeinsroleimginniídecorativediv. Notice greinilególíklögun/tákn (t.d.!) fráweather, litur ekki einaðgreining; start/end A/B eðaannaðskýrtólíktákn. Forecastmarker skal nota samþykktnúverandiWeatherIcon eða sambærilegtstýrttáknsemmiðlarveðri samkvæmtvalinniUTCstund, ekki ón efndanhringsemhefurengaweathermerkingu. Engin táknmyndasmíði/dependency. Efveðurtákn ericonCSS/Reactrender innanDivIcon, tryggja ekki hráHTML úrprovidertexta (Reactescapedtext/öruggconstanticons). Raunsýnilegurtexti ípopupoglabels,labelsISEN. Leafletzoomlabels stuttISENefnýrmapíhluturinnræðurþeim,ekki endurbæta campsitekort.
4. R4próf: flaky mobiletoggle bíður findByRole eftiractualdata+lazyload, ekki baraumtengdanwinter-route-datawrapper. Endpoint-test≥5hnútar/mismunandi miðhnútar: actualstart/end=varpaðurfirst/last,ekkiindex1eðaplacescoords. FjöldiröðPolylinehnútaóbreytt,nonsimplificationtestmeðmiðhnútum,955realverticesíevidenceJSON. Estimatedconnectortexti>0vs0,planar/leiðartakmörkuntexti,genuinehourmissing ípopup,activevs expiredvsunknown,markerheiti/lögunogpopupi18n. Sýna aðM2/M5/M8/M11/M12falliánafngreindumfocusedprófum eftirfix,endursetjastraxánstash/reset/checkout. Ekkiönnurmuta tionmatrix. ExistingfitBounds/hour0fetch/identity/fixednoPolyline/listi/noticecoordsvarnirstanda.
5. R5evidence eftirR1–R3 íroute-map/evidence/followup/,eldraskráróbreyttar. Vistuðscript/handlerfixtures/results, frystbrowserDateífreshroad+expectedHours,DOMactualn/firstslot/fonts/DPR/viewport/lang/theme/frozenTimeog0aukaAPIátímaskref. RaunLeaflet meðstubtiles/0providerköll, ekki mockkortímyndum. Fullkortiðséstundirföstumhaus+popupopenISogENoglínan/endamerki; scrollmeðheaderbottom+hittest. Element-screenshotmáfylgja efskjárnærekkiöllukorti enekkinotaþaðeinsogsönnunumóhuliðUIíviewport: JSONgeometría+hit-testfyriractualsýnilegaeffect. Hólmavík→Ísafjörður955vertices/loggbounds/markers(px+latlon)/start-endforecastnoticeheiti; tilesrequestcountnefntstubbedTileRequests ekki„live“. VíkfixedenginPolyline,6forecast+staðsettanoticeogcoordlessílista; popupnoticeexpired/unknownrétt. R→Selfossoptionswitchregressionvarðveitt,E→Seylitilsýnisþegarþarf. Desktop1280/mobile360×ISENlítiðforskráðmyndasýni,ekkiallpairsmatrix. Myndirraunverulegaafkorti/popup,ekkisíðuhaus/veðurkortumeinum. Nýjaskýrslan leiðréttirfyrri„955hnútaríevidence“claimtilþesssemmæltvarð.

Enginappscopeútvíkkun: APIQ1hnitnúendurnýtthvaðþegarvirkar,enginnnýbackend/provider/route/calculation/dependency/tilepolicyresearch/campsitefix. Raun200%zoom/skjálesari/snertingNOT_TESTEDnemaactualkeyrsla,ekkifalsevisualPASS. ResizeacrossbreakpointogmapwhendatafailureS2/S3skráðtakmörk,ekkinýbreytinghérnemaþaudemonstra tedblockerírequestedmobileopnun.

Keyramap/projection/noticeunit+viðeigandiWinterRouteregressionsemJSXsnertir/lint/build/diffcheckeinu sinni. Ekki fullsuite/CIhreinsun,ekkiendurtakasamagreentestsafvana. cc-reportdagsettviðbót R1–R5→próf/mynd/JSON/NOT_TESTED,réttmunurJSdom/raunLeafletSTUB/eigandaraunvafri. #492opið, Q2fixedlinegapiðsamþykkt ekki „leyst“. ÞegarworkingMVPstandaststoppa,enginþriðjareviewlota sjálfkrafa. Enginncommit/push/deploy/GitHubwrite.

Jonesyreviewþennanstuttalokalagfæringartexta→Ripleyapproved-v2/READY_FOR_CC→eigandiPromptapproved→CCexecution/report. Ekkiendurkeyrav1semnewprompt.


---

## Jonesy review — umferð 2: viðgerðartexti R1–R5 (2026-11-30)

**Niðurstaða: SAMÞYKKJANLEGT með 7 bindandi viðbótum (V1–V7) — má fara í approved-v2/READY_FOR_CC þegar þær eru felldar inn.** Textinn nær öllum R1–R5, heldur Q1–Q3/B-scope óbreyttu og stofnar ekkert framework. Tvö atriði vil ég þrengja: forecast-merki með WeatherIcon (V1) og „955 hnútar í evidence“ (V6), því bæði eru annars rangt eða dýrara en þau líta út fyrir.

**Merking: sandbox (mitt) vs CC-fullyrt.** Engin ný CC-keyrsla. *Mælt hjá mér núna:* raun-`react-leaflet` + raun-Leaflet **án mocks** í jsdom rendar `WinterRouteMapInner` (markers með `role="button" tabindex="0"`, 1 polyline-path); staðsetningar í px eru markleysa í jsdom (kort 0 px), nöfn/attribute eru marktæk. *Ripley-fullyrt, ekki endurkeyrt af mér:* „27/27 projection+map“. Annað frá fyrstu umferð stendur sem áður.

### V1 — forecast-merki með WeatherIcon: ekki gera að skyldu

R3-textinn segir að spámerki „skal nota WeatherIcon … ekki ónefndan hring“. Það er stærra en R3 krafðist (nöfn + ólík tákn): `WeatherIcon` er React-þáttur, en `L.divIcon` tekur HTML-streng — það þýðir `renderToStaticMarkup`/portals, og `icon` þarf að endurbyggja við hvert sleða-skref, sem **skiptir um DOM-hnút merkis** (fókus tapast, opið popup getur misst tengingu). Popup ber þegar veðurtáknið. **Binding:** spámerki fá fast, sérstætt tákn/lögun (≠ notice ≠ upphaf/endi), nafn og popup; WeatherIcon-í-merki er **valkvætt** og aðeins leyft ef (a) engin ný dependency, (b) próf sýnir að sleðabreyting lokar ekki opnu popup né tekur fókus af merki, (c) enginn hrár HTML-texti frá veitu fer í strenginn.

### V2 — heiti merkis á fókus-hnappnum sjálfum, prófað í raun-Leaflet

Raun-Leaflet DOM sýnir að `divIcon`-merki er `role="button" tabindex="0"`; `aria-label` er ekki hægt að setja með Leaflet-valkostum, en `title` á `Marker` setur `title` á **sama frumefni** (nafn fyrir hnappinn). Hver merkjategund fær nafn þar: spá = sama stutta heiti og í töflu; tilkynning = „Tilkynning: {kafli}“ (+ staða ef ekki gild); upphaf = „Upphaf leiðar“, endir = „Endi leiðar“ (upphaf = `coordinates[0]`, endir = síðasti; nöfnin í i18n, IS/EN). **Binding:** (a) að minnsta kosti ein prófaskrá notar **raun `react-leaflet`/`leaflet` án `vi.mock`** og athugar nafn hvers `.leaflet-marker-icon` og að þau séu ólík; (b) engin innsetning textagilda í HTML-streng `divIcon` (í dag sleppir `endMarkerIcon` aðeins `"`) — nota `title`/React-poppup, ekki strengi með bakenda-heiti.

### V3 — R1: tímalína og skipulag í popup

(a) „Gildir fyrir“-línan notar **sama sniðfall og sleðinn/taflan** fyrir valda UTC-stund (`formatWinterRouteHourFull`/`…ValueText`, það sem sleðamerkið notar), ekki hráan `YYYY-MM-DDTHH:MM`-streng; vantar stund ⇒ „ekki tiltæk“ (M12). (b) Eigandi sá í raunvafra að langur merkimiði **skarast við gildið** — krafa: í raun-Leaflet-evidence mæli `getBoundingClientRect` hverrar merkimiða/gildis-raðar í opnu popup (IS og EN, 1280 og 360) og skrái að **engin skörun** sé; popup brotnar/skiptir línum í stað `overflow-hidden`. (c) Stutt „hviður/úrkoma: síðasta klst.“-athugasemd má vera ein lína í popup. (d) Varnarpróf á lyklum (öll `t("…")` í `WinterRouteMap*.jsx` til í báðum tungumálum og **ekki sama og lykillinn**) er rétt hjá Ripley; bæta við að það nái einnig yfir ný merki/titla (V2).

### V4 — R2: staða tilkynninga, jafngild listanum

Popup og merki eiga að birta **sama texta og listinn** fyrir sömu tilkynningu: virk ⇒ engin viðbót; útrunnin ⇒ `winterRouteNoticeExpired`; óþekktur gildistími ⇒ `winterRouteNoticeUnknownValidity`; útrunnin `ALLUR_AKSTUR_BANN` á kafla sem er ekki `closed` ⇒ áberandi „staðfestu hjá Vegagerðinni“ (sama skilyrði `segment.category !== "closed"`, sem popup-ið getur lesið úr `section`). **Binding:** annaðhvort lítill sameiginlegur hreinn fall fyrir textalykil/stöðu (listinn og popup nota hann) eða afrit með **parity-prófi** (sama tilkynning ⇒ sami texti í lista og popup, fyrir allar 4 stöður); merkið sjálft fær sjónrænan mun fyrir útrunnið/óþekkt (t.d. útlínu í stað fyllingar) auk textans — ekki bara lit.

### V5 — R4: próf og „M-eftirlifendur“

Rétt: `findByRole`/`waitFor` á raunverulegt DOM (ekki umgjörð), ≥ 5 hnútar með miðhnútum, M2/M5/M8/M11/M12 drepin. Viðbætur: (a) **M10** (mobile opið sjálfgefið) verður að falla á **stöðugu** prófi (í dag ver aðeins flaky-prófið það); (b) mutation-keyrslur CC gerðar á **afriti eða afturkræfum `sed`** og skráðar í cc-report sem „mutation → nafn prófs sem féll“; (c) **ein** raunhandler-prófun á hvorn endpoint (`winter-route.js`, `winter-route-data.js`) sem sýnir `lat/lon` (gild + `null`) í `notices[]` með stubbuðu upstream — þetta var í approved-v1 og vantaði (S4); ef CC sleppir því, skrá það sem frávik, ekki þegja.

### V6 — R5: evidence — „955 hnútar“ er inntak, ekki DOM-slóð

Leaflet-`Polyline` einfaldar teikniferil sjálfur (`smoothFactor`=1) og klippir hann að glugga, svo `d` í SVG-slóð er **ekki** 955 punktar. Rétt skilgreining: skrá **inntakshnútafjölda** (svar: 955; varpaðir `latLngs`: 955; ógildir felldir: 0) úr fixture/svari og úr hóp-teljara í prófi, **ekki** úr `path d`; annars verður fullyrðingin aftur ósönn. Viðbætur við Ripley: (a) fixtures úr raunhöndlurum þurfa að láta stubbaða Vegagerðar-point-feed bera `Breidd/Lengd` og innihalda **virka + útrunna + óþekkta** staðsetta tilkynningu og eina ástaðsetta (annars sést R2 ekki); (b) popup-lokahnappur: `elementFromPoint` í miðju hans skilar hnappinum (ekki sticky haus); (c) **IS og EN** popup opinn á a.m.k. einum veðurpunkti og einni tilkynningu, **360 og 1280**; (d) JSON: `n`/fyrsta slot, fonts/DPR/lang/theme/frystur tími, bounds, marker-px + lat/lon með **nöfnum** úr V2, `stubbedTileRequests`, 0 veður-/Vegagerðarköll við sleðaskref; (e) element-skjáskot **af kortinu** (ekki síðuhaus/veðurspjöld) — skjáskot sem sýnir ekki kort eða popup telst ekki sönnun. Fullt fylki ekki krafist; sýni dugar.

### V7 — minni atriði

(a) Leaflet-zoomhnappar: `MapContainer zoomControl={false}` + `<ZoomControl zoomInTitle … zoomOutTitle …/>` með IS/EN-lyklum (litli kostnaðurinn er í lagi, en má sleppa ef CC sýnir fram á að það breyti MapContainer-uppsetningu verulega — þá S-athugasemd). (b) S2/S3/S6 (kort hverfur við gagnabilun, viewport einu sinni, dökkt tile-lag) áfram skráð sem takmörk, ekki lagfærð; Ripley hefur þetta rétt. (c) Heiðarleg skýrsla: leiðrétt „955 hnútar“-fullyrðing og „live“→`stubbedTileRequests`, eins og Ripley segir.

### Mörk þessarar yfirferðar

Texti Ripley og nýleg gögn lesin; engin kóða-/próf-/evidence-keyrsla CC á sér stað; eina nýja keyrsla mín er raun-Leaflet-DOM-könnun í jsdom (ekki vafri). Ekkert sjónrænt PASS; 200 % þysjun/skjálesari/snerting áfram NOT_TESTED nema actual keyrsla; #492 opið; engin commit/push/GitHub-aðgerð af mér.

**Næsta:** Ripley fellir V1–V7 inn í approved-v2 og setur READY_FOR_CC; eigandi „Prompt approved“; CC keyrir; Jonesy yfirferð aðeins ef eigandi biður um hana.

## Ripley afhending kortaviðgerðar 2 — 2026-11-30

Approved-v2gefiðútmeðV1–V7orðréttum/forgangi. Fastnafngefintáknnægja,WeatherIconmarker EKKIskylda,raunLeafletDOMheiti/próf. PopupISEN/UTC,gildisstadanotice/listiparity,merkjanöfn/lögun,955input/projectedekkiSVG,raunhandlerQ1contractpróf,sýnilegtkort/popup+hittest/evidencevarðveitt. CURRENTREADY_FOR_CC; eigandi→CC Prompt approved. Enginapp/providerköll/commit/push/GitHubwritehér,#492opið.
