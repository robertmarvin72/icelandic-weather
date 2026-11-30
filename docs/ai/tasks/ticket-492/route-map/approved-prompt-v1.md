# #492 route-map — Approved prompt v1

Samþykkt 2026-11-26. Eigandi svaraði „Samþykkt“ við ráðlögðum Q1–Q3: notice-hnit í API, fixed markers-only án línu, whole-sectionlokanir ílista. Jonesy kortagátt og B1–B10 samþykki með þessum ákvörðunum er afgreitt. Framkvæma aðeins þegar CURRENT vísar hér, Stage READY_FOR_CC og eigandi segir Prompt approved.

Þetta er eina framkvæmdarheimild kortalotunnar. Forgangur: festar ákvarðanir hér → B1–B10 + C1–C2 → grunntexti. Sögulegar bið-/gagnagáttarsetningar grunntexta eru afgreiddar fyrir þetta umfang. Direct-flow PASS varðveitt; ekki endurvinna samantekt/combobox/tímasleða eða fara í #493landsþekju. Sama globalISENsettingsnægirMVP; enginn nýrrofi, súákvörðun er nú líka skráð í lifandi#492 með sérheimild eiganda.

## Festar ákvarðanir og framkvæmdarmörk

**Q1 JÁ — lítil additiveAPIútvíkkun heimiluð.** `fetchRoadPoints` varðveitir Breidd/Lengd úr núverandi feed sem lat/lon aðeins þegar finite og innan skráðs Iceland-ramma; annars null. `buildNoticePayload` skilar lat/lon eða null í báðum núverandi `/api/winter-route` og `/api/winter-route-data` svörum. Nota fyrirliggjandi CRS4326gildi, ekki geocoding eða ályktuð hnit úr kaflamiðju/modelgrid. Þessi tvö svið breyta hvorki flokkun/notice-status/fetch/cache/aldrigreiningu né identity/röð. Raunhandlercontractpróf fyrir gild/ófull/null/NaN/utanrammahnit og payload íbáðumendpoints; ekki veikja gömlupróf. Engir nýirendpointar/gagnagjafar/veituköll.

**Q2 A — fixedR→Vík/Borgarnes markers-only.** Nota requestedLat/requestedLon fyrir6/4spápunkta og gilda pointnoticehnit. ENGIN Polyline, engin lína milli punkta, engin óraðað WGS84geojsonbrot eða nýfixedroutegeometryvinnsla. SýnilegtISEN „Línuteikning er ekki til fyrir þessa leið“ / „A route line is not available for this route“. Table/listi/fixedidentity halda gildi. Ekki setja upphaf/endam erki á P1/P6/P4 sem endapunkta leiðar, þau eru spápunktar og geta verið innri. Engin slíkendpointmerki fyrir fixedfallback nema raunvaliðendpointígeometrysétil (þaðerekkiíþessariheimild).

**Q3 listi eingöngu fyrir whole-sectionclosure.** Kaflalokun ánpointnoticehnita er áfram skýrtí núverandi lista, ekki staðsett ákorti meðdummycoord og ekkihighlightaIDBUTURslices. Kortið sýnir punktnotices meðgildumlat/lon sem eruívaldalista, ekki fullyrða að punkturinn sé áteiknaðrilínu (aðeins sourcekaflatenging). Noticesánhnitaáframílista meðskýrum texta,aldrei sleppt eða talin semkortmerkt. Weather/notice tákn greinilegaaðskilin.

**Vörpun og raungeometry50áttir.** Hrein dependencylaus LCCinverse í src/lib byggð áreviewstærðum/óháðumviðmiðum hérneðar, ekki import úrapi/tasks eða installproj4. EPSG3057x/y→Leaflet[lat,lng], zónotað, invalidnull ekki „leiðrétt“. Öllgildroutevertices íréttriröð, engin nýsimplification/straightlinegaps. Start/endmerki áfyrsta/síðastageometryhnút, ekki canonicaltowncoord (Westfjordsoffsets411/597/1291m). Stutttexti skýrir leiðarenda/aðkomutakmarkogpunktþekju, aldrei bærmiðja/öruggleið/continuousweather. Estimatedconnectors max~44m: textafyrirvari þegar núestimatedConnectorLengthM>0, EKKI sérteikning/slicesreconstruction samkvæmtC1. Kaflahighlighting ekki íscope samkvæmtC2.

**UI og state.** Lazy sérstakurWinterRouteMap með núverandiLeaflet/react-leaflet,engin nýdependency. Desktopmap sýnilegt þegar gildapplieddata, mobileopnun „Sjá leið á korti“, upphaflokað; pagina/skrun/fókus tapist ekki. Samkvæmtapprovedgeometryidentity/appliedguard,ekkinýr fetchlifecycle. Geometrypayload þráður ímap aðeins fyrir validgeometry/data pair; draft/load/error/unsupported/swap/option gömulmap ekkiundirnýjumhaus. FitBounds á nýroute/mount/opnun, ekki hraðurhour/popup/mínútutikksreset; invalidateSize viðopnun þegarþarf. EittKort,0weatherproviderfetch viðslider/hvernmarker. PopupvalinnUTCslot einsogtable,hiti/vind/hviður/úrkoma+heiti/tími/missingstate úrnúverandipresentation; requestedpointcoords ekki returnedmodelgrid. LabelsISEN/sharedsettings, engin nýlanguagepersistence. Upplýsingar allar líka ílista/töflu, popup skýrtclose/keyboard/touch,enginheildarörugglitur/ETA/autoplay.

**Tiles.** CC les officialOSMtilepolicy frumskjal áður enURL/attribution fest og skráirlink/date íreport; endurnýta núverandiOpenStreetMaprasterlayeraðeins efstefna leyfirvefnotkunina og rétt attribution/tilecache/defaultrequesthegðun. Ekki offlineprefetch/bulk/serviceworker tilecache ánýrriheimild. Engin nýpaidservice/key eða tileprovider samanburðarrannsókn. Automatedevidence tilesstubbuð,engin lifandiweather/Vegagerðarköll. Efpolicykrefstaukinnarþjónustu/lykla STOPeiganda,ekki nýservice sjálfkrafa.

**Óþekkt/partialgögn.** Kort ekki heimild tila að fela closure/stale/unknown/missing,aldursheiti/noticeambiguityvarnaglar halda sér. Efgeometryinvalid/hverfur: mapvantartexti/listi/tablevirk, ekki staleeldrimynd. fixedfallbackenginline er samþykkttakmörk, ekki appvilla og ekki uppfylla fullroute-lineclaimmeðmarkerum.

## Focused sönnun og lok

Vörpun prófuð á óháðu töflunni, x/yaxis/NaN/Infinity/invalid og order. Geometryendmarkers first/lastnodeþóttplacescoordmismunur, fixednoPolyline+6/4markers+texti, noticegildhnit vsnull+listpreservation, fitBoundsviðrouteekkiuv/slider/popup, popupgildi2slot/0extraAPI. APIcontract/regression fyrirlat/lon, öllumexistingfieldssamhæfniognormalizationunchanged. Lazybuildchunkstaðfest (Leaflet ekkientry), núverandi choose/fixed/identity/slider/listi/parityregression eftirviðeigandiáhrifum,lint/build/diffcheck;ekki fullsuite/CIcleanupafvana.

VafraSTUB: raunhandlerfixtures E→Sey, R→Selfoss south+north, Hólmavík→Ísafjörður ogVík; Borga rnes4markerfallback líka targetedpróf. FrystbrowserDate/tímarogfreshroad, recordactualn/firstslot. Tilesstub,raunLeafletrender desktop1280/mobile360×IS/EN, mobileopen/close/popup,forecast2slotoglocatable/unlocatednotice,opna→size/boundsrétt,page scroll ekki læst. Viewportundirföstumhaus+hit-test,markers/bounds/state/röðJSON,fonts/lang/theme/DPR, nýscript/fixtures/results/myndir aðeinsroute-map/evidence/. Keepfiles,ekkialdreyeðaold overwrite. Snið líktilsmálotu, ekki fullroute×viewport×language matrix. Raun200%zoom/SR/touchprófaðeðaNOT_TESTED,ekkiCSSzoom/deviceScaleFactor=falskreal. Eigandi meturútlit,eiginkeyrslurCCnákvæmlega nafngreindar.

cc-report requirement→code/source→próf/evidence/NOT_TESTED, fixedlinegap ogwhole-sectionclosurelistonlyótvírætt. Backendbreytingar aðeinsQ1,enginroute/forecast/scoring/entitlement/checkout. EftirworkingMVPchecksstoppa,enginextra-polishlota. #492heildennopið þar tilownerafgreiðirotherkröfur,enginnGitHubissueclose. Enginncommit/push/deploy/GitHubwrite/paidservice/newdependency. STOPutanheimildar skýrt meðminnstulausn áður enframkvæmt.

## Óháð vörpunarviðmið úr Jonesy-yfirferð

**Óháð viðmið fyrir vörpunarpróf (pyproj, EPSG:3057; CC má ekki búa til úr eigin helper):**

| Staður | lat, lon (WGS84) | x, y (EPSG:3057) |
|---|---|---|
| Hallgrímskirkja | 64,1417, −21,9266 | 357569,160 · 407613,548 |
| Ísafjörður | 66,0749, −23,1237 | 313429,117 · 625936,021 |
| Seyðisfjörður | 65,2602, −14,0095 | 732877,291 · 538205,206 |
| Höfn | 64,2539, −15,2082 | 683743,578 · 422336,516 |
| Upprunapunktur | 65,0, −19,0 | 500000,000 · 500000,000 |

Vikmörk ≤ 1e-6° (~0,1 m); próf á röð (x,y → [lat,lng]), NaN/∞/utan Íslands → `null`, aldrei „leiðrétt“.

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

## Samþykktur grunntexti — festar ákvarðanir og B/C ganga framar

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
