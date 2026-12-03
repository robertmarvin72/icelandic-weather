# #493 — Samtengja hring- og Vestfjarðanet um Baulan og Hrútafjörð

Ripley, 2026-12-03. Sjálfstætt framkvæmdarprompt eftir Jonesy ACCEPT_WITH_NOTES umferð2; V2–V7, B1–B5 og D1–D7 samræmd hér. Eigandi samþykkti bæði gatnamót og styttri-sjálfgefin/100km reglu. Keyra aðeins þegar CURRENT er READY_FOR_CC. Ekki framkvæma sögulega review-kafla.

## Markmið og heimildir

Tengja alla núverandi5hringstaði við alla6Vestfjarðastaði í báðar áttir með sameiginlegri samsetningu, ekki30sérleiðum. Hringur: reykjavik-raudavatn, selfoss, hella, egilsstadir, seydisfjordur. Vestfirðir: budardalur, flokalundur, isafjordur, holmavik, patreksfjordur, talknafjordur. Alls30óröðuð pör/60áttir; Reykjavík↔Búðardalur þegar virkt og sérstök varðveisla hér að neðan. Allir56eigandastaðir áfram markmið #493; þessi lota lokar ekki miðanum. Vík/Borgarnes sem almennir endapunktar, Akureyri/Snæfellsnes og aðrir staðir áfram eftirstöðvar.

Lesa AGENTS.md, CLAUDE.md, docs/ai/README.md og CURRENT. Read-only staðfesta data-flow áður en skrifað er: api/winter-route-geometry.js, api/winter-route-data.js, api/_lib/winterRoute/{bridgeRoute,geometryComposition,geometryDataset,westfjordsRegionDataset,westfjordsCombinedRegionDataset,ringNCutOption,ringOptionGeometry,ringOptionsRoute,ringCompletionRoute}.js og Vestfjarða-resolvera/punktaskrár; src/pages/winterRoutePairClassification.js, src/lib/winterRouteGeometryResponse.js, WinterRoute.jsx, kort og parity-próf. Endurnýta mynstrin; enginn almennur router eða hreinsun systureininga.

Varðveittar heimildir: docs/ai/tasks/ticket-493/{ring-westfjords-bridge,bridge-implementation,ring-option-limit}/. 56-listi: docs/ai/tasks/ticket-500/nationwide-owner-scope.md; eigandapakkar: docs/ai/tasks/ticket-501/owner-packages-2026-11-19/manifest.json. Review umferð2 er uppruni samanburðarmælinga Jonesy; þær eru ekki keyrsla CC og verða ekki endursagðar sem eigin mæling án endurkeyrslu.

## 1. Minnsta raunpróf fyrst — offline

Áður en API/UI er breytt, endurmæla Selfoss↔Ísafjörð og Egilsstaðir↔Hólmavík um bæði gatnamót á raunvarðveittum gögnum. Síðan ein bounded60átta könnun með báðum gatnamótum, punktum, færðartengingu og valforsendum. Geometry-only sannar ekki fulla gagnabindingu. Ekki nýir rannsóknarinnviðir eða netköll.

Baulan: tier2 síðasti vertex source2753 / upphaf3103 ↔ tier0 source3544v0, fyrri samþykkt samsvörun með2,545mm bili. Hrútafjörður/Staðarskáli: ný eigandaheimiluð samsvörun tier0 source1796v0 ↔ tier2 source3828v0/source1481v2. Prófið skráir bókstafleg x/y/z allra þriggja Hrútafjarðarvertices,2,0mm XY-bilið og aðkomulínu eftir átt (1481að sunnan,3828að norðan). Jonesy mældi y517951,9698 vs517951,9678 og z4,585m á1796v0/3828v0 vs4,010m á1481v2; z-munur0,575m er skráður, ekki jafnaður. Sannreyna tengingu beggja hliða. Frávik í þessari nákvæmu hnútasamsvörun → STOP með mældri ástæðu, ekki ný tolerance/snap-regla.

Halda tiers aðskildum í composition-köllum; báðir raunvertices, components/provenance og útgáfur varðveitt. Engin ný tengilína yfir millimetra-bil, enginn tier-samruni eða ný endapunktshnit. Combined-Westfjords-gögn innihalda brúarlegginn en hafa annað regionVersion en gamla brúin.

## 2. Samsetning og leiðarval

Hringleggur er stefnuháður: X→gatnamót og gatnamót→X samsett sérstaklega, ekki reverse á framleið. Vestfjarðaleggur notar núverandi óstefnda samsetningu, drivingAccess UNVERIFIED. Ekki fullar eldri leiðir um Rauðavatn/Búðardal sem endurtaka jaðra að óþörfu.

Heimil lítil viðbót í ringNCutOption.js: hrá-punkts hjálparfall/yfirhleðsla fyrir{x,y}, því núverandi föll lesa dataset.endpoints[placeId]. Ekki breyta dataset.endpoints eða hegðun núverandi kalla. Fyrir/eftir regression á öllum20hringáttum: geometryId/lengthM/slices óbreytt byte-fyrir-byte; ringNCutOption.test.js(11) og ringOptionEdgeOverlap.test.js(8) áfram standast.

Fyrir hvert blandað par reikna heildarleið um hvort gatnamót; innan hvors endurnýta styttri gildan hringlegg. Sannreyna að lengri hringleggur sé ekki líka innan100km af stystu heildarleið. Jonesy mældi lágmarksmun252,2km(Baulan)/353,2km(Hrútafjörður); ef raunmæling kallar á fleiri en þessa tvo kosti, STOP með nákvæmri vöruspurningu, ekki nýtt valkostakerfi.

Styttri heildarleið sjálfgefin, hin aðeins ef óafrúnnaður munur<=100000m. Nákvæmlega100km heimilt. Ekki loftlína/ETA/veðurmat. Enginn jaðar tvítekin innan leiðar; eðlileg sameiginleg aðkoma milli kosta leyfileg. Lengdir líkanlengdir, ekki staðfest akstursvegalengd. Lokun birtist án sjálfvirkrar hjáleiðar.

**D1 staðfest af Ripley:** Styttri leið er áfram sjálfgefin þrátt fyrir þynnri punktþekju, stærsta bil birtist fyrir valda leið eina og tillaga um nýjan Hrútafjarðar-/Strandapunkt með samþykktum hnitum er skráð sem næsti þekjupakki, ekki framkvæmd hér. Jonesy mældi64–84km stærsta bil um Baulan og129–187km um Hrútafjörð, sem er sjálfgefinn á20áttum. Þetta eru heiðarlega sýnd punktspágöt, ekki samfelld veðurþekja eða góð skilyrði.

## 3. Gögn og punktaaðild

Endurnýta samþykktar frystar punktaskrár hrings/brúar/Vestfjarða, þar á meðal Bröttubrekku. Punktur aðeins með þegar(sourceId,vertexIndex) er innan raunverulegs sneiðabils leiðarinnar og gildandi sérreglur (t.d.IDBUTUR fyrir Þröskulda) standast. Ekki coordinate-only union eða næsti nálægi punktur. Chainage/röð af heildarleið, dedupe eftir id, rétt í bakátt. Ný hnit/punktar ekki heimiluð. Engin óskráð klipping punkta. Sýna stærsta raunpunktabil og ókortlagða lengd.

Færð og tilkynningar eingöngu fyrir raunverulega IDBUTUR-kafla valinnar leiðar; varðveita jaðarmerkingar og þekktan gagnaskort, freshness/stale/unknown og source-tíma. Heimilir fyrirliggjandi tengibútar aðeins -1/-2/-3 á hring og -4/-5 á Vestfjörðum með eigin reglum. estimatedConnectorLengthM og fyrirvarar haldast, líka á bakleið til Rauðavatns með-2/-3. Enginn nýr-6/snap. Áætluð tenging ekki merkt staðfest akstursheimild.

## 4. Identity, API, cache og UI

Einn sameiginlegur resolver fyrir nýju blönduðu pörin í geometry/data; identity háð from/to, átt, kosti, component-gagnaútgáfum, stöðugri hnútareglu og punktagrundvelli samkvæmt núverandi mynstri. Mismatch hafnað, engin gömul gögn undir nýju vali.

Valmatrix:
- Tveir boðnir kostir: selectedOption=via-baulan eða via-hrutafjordur; options[] með2færslum.
- Selfoss/Hella↔Búðardalur: sama option-sjálfsmynd, aðeins via-baulan, options[] með1færslu, enginn valtakki.
- Reykjavík(Rauðavatn)↔Búðardalur: gamla bridge-greinin/svar/cache/identity/lengd óbreytt, option hunsað eins og í dag. Mæla báða nýju kosti í samanburðartöflu; ekki flytja gamla parið. Jonesy mældi328,7vs143,1km og~37m mun eldri óstefndrar brúar og stefnuháðs viðmiðs. Ef preservation rekst á nauðsynlegan boðinn kost → STOP, ekki þögul migration.
- south/north á öðrum blönduðum pörum →400 invalid_option. via-* á eldri hring-/almennum pörum fylgir núverandi höfnunar-/hunsunarsamningi: skrá raunhegðun fyrir/eftir og varðveita hana. Eldra brúarpar undanþága hér að ofan.
- Explicit via-hrutafjordur utan100km á Selfoss/Hella↔Búðardalur hafnað með núverandi option_outside_distance_limit/endurgerðarmynstri; data400ánupstream. Ekki rugla útilokuðum kosti við invalid_option. Geometry-stöðukóði fylgir núverandi mynstri og er skráður. Engin sjálfvirk skipting í höfnunarsvari.

Frontend identityKindFor/validator, gating og winterRouteOptionLabelKey þekkja nýja samninginn; ekki láta bridge/region grein gleypa hann. IS: „Um Bröttubrekku“/„Um Hrútafjörð“. EN: „Via Bröttubrekka“/„Via Hrútafjörður“. Prófa bókstafleg heiti og raun-via úr leið; ekki hardcoded Hellisheiði/south/north heiti á þessum kostum. Þýðingar í i18n.

Upstream-bucket tekur kanónískan punkta-/IDBUTUR-grunn og nauðsynlegar útgáfur með, ekki óaðgreindan landslykil. Báðar áttir sama grunns deila single-flight/TTL, prófa3köll en ekki6. Tveir kostir deila aðeins ef raunpunktasett og IDBUTUR-grunnur samsvara. Rétt requested-point-röð og svarendurraðað samkvæmt raunparsing-samningi; ekki raska forecastFetch validation eða blanda mismunandi hnitum.

Núverandi /winter-route Frá/Til er entrypoint; enginn nýr hamur/síða eða valstaður. Endurnýta valtakka, kort, einn tilkynningalista, tímasleða og sameiginlegt IS/EN. Sami spátími alls staðar; nýjasta færð aðskilin. Varðveita draft/applied, race/retry og eldri tengla; engin þögul fallback.

## 5. Prófun, afköst og afhending

Vista stutta endurkeyranlega offline coverage-könnun og töflu yfir allar60áttir×bæði gatnamót: komponentar/áttir, lengthM, val/default, identity/version, punktar/IDBUTUR, stærsta bil og tengibútar. Jonesy-viðmið til samanburðar, ekki harðkóðuð PASS:54áttir með2kosti/6með1,40Baulan-default/20Hrútafjörður-default,0endurteknirjaðrar,23/20punktahámark,64–84/129–187km stærsta bil, tengibútar-1..-5. Frávik skráð; aðeins brot á raunverulegri kröfu er blocker, ekki frávik frá áætlaðri tölu eitt.

Mæla punktafjölda og forecast-GET-slóðarlengd lengstu boðnu leiðar án þess að birta lykil/viðkvæma slóð. Ekkert sjálfvirkt17/18þak; aldrei klippa punkta. Stubbun sannar samning/kallafjölda, ekki upstream-þol. Engin ný veitukallsheimild: ef raunpróf er óhjákvæmilegt til að loka staðfestri sóknarhindrun, skrá minnstu beiðni/nákvæman kallafjölda og STOP fyrir netkall. Ekki breyta inputum eða heimila þögult fallback.

Focused próf:
- Rauncomposition á60áttum/báðum kostum, nákvæm junction-x/y/z, áttir, ranges, punktar/bil, connector-provenance og engir endurteknir jaðrar.
- Raunhandler geometry↔data á öllum boðnum kostum, útilokaðir/invalid kostir ánupstream; cache/reverse og mismatch milli kosta, lokun/gagnaskortur/stale,100km jaðarpróf.
- Frontend classification/parity og bókstafleg IS/EN label; rauntalning fyrir/eftir, eldri bridge/ring/Westfjords/fixed áfram. Gamla brúarpar og20hringáttir óbreytt eins og að ofan.
- Ein afmörkuð raunvafra-STUB lota úr raunhandler-fixture: Reykjavík↔Ísafjörður og Egilsstaðir↔Hólmavík eða Ísafjörður; báðir kostir, styttri default, rétt stærsta bil fyrir hvorn kost, víxlun/kort/tímasleði,360pxIS og1280pxEN. Fá skjáskot + stutt endurkeyranleg athugun; gervi schema-fixture eitt sannar ekki backend. Óprófað merkt NOT_TESTED, engin viðgerð utanumfangs.
- Keyra viðeigandi focused próf, lint snertar skrár og build einu sinni. Engin fullsuite/mutation-herferð eða óumbeðin CI-vinna.

cc-report.md skráir nákvæmlega afhenta pör/kosti, gögn/göt, stærðir/köll, snertar skrár, próf og takmörk. Uppfæra viðeigandi þekjuskrá og skrá tillögu Strandapunkts sem eftirstöð; engin sjálfvirk næsta lota. #493 áfram opið, alls56markmið óbreytt.

## Mörk og STOP

Ef varðveitt gögn/hnútasamsvörun/punktasamningur duga ekki fyrir samþykkta samtengingu: ljúka bounded gagnatöflu, skrá nákvæma hindrun og minnstu viðbót, stöðva háða innleiðingu. Ekki sérvalin pör merkt full almenn tenging eða ný rannsóknarlúppa. Mæld þunn punktþekja er samþykkt samkvæmt D1, ekki sjálfkrafa STOP. Optional polish ekki blocker.

Engar nýjar gagnaveitur/lyklar/netrannsókn/dependencies, ný endapunktshnit/veðurpunktar, nýir connectorar, ferjur/F-vegir, almenn router-arkitektúr, ETA/brottfararráðlegging/öryggisskor. Engin breyting Free/Pro, scoring eða klipping sameiginlegra forecast-inputa. DrivingAccess UNVERIFIED og MVP-stefnuforsendur skýrar. Þriðja review-umferð sama afhendingarhluta þarf eigandaval samkvæmt README.

CC: staðfesta READY_FOR_CC, setja CC_IN_PROGRESS áður en innleiðing hefst, skrifa cc-report.md, uppfæra skýrsluslóð og setja CC_COMPLETE; stoppa fyrir Jonesy/Ripley. Enginn commit/push/deploy/GitHub-skrif eða issue-close.
