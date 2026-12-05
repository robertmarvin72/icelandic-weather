# #493 — Vesturland og Snæfellsnes: afmarkað gagnahlið fyrir samtengingu

Ripley, 2026-12-04. PROMPT_REVIEW, ekki framkvæmdarheimild. Eigandi heimilar undirbúning Vesturlands/Snæfellsness eftir lok road68-weather-point. Markmið er Akranes, Borgarnes, Stykkishólmur, Grundarfjörður og Ólafsvík í sameiginlegu Frá/Til-kerfi; Búðardalur er þegar í netinu. Allir56eigandastaðir áfram heildarmarkmið. Ekki handvelja aðeins Reykjavík-pör eða einangrað Snæfellsnesnet.

## Afmörkun þessarar lotu

**Gagnaúttekt á fyrirliggjandi skrám, ekki app-innleiðing eða ný netrannsókn.** Núverandi skrár hafa SELECTED_PRODUCT_APPROACH ásamt EXACT_GAP; það er ekki sönnun á samfelldri vegkeðju/akstursstefnu. Fyrsta afhending verður stutt, endurkeyranleg niðurstaða um hvað má innleiða og hvaða nákvæm gögn/ákvarðanir vantar. Ekki hefja tvöfalda gagnarannsókn eða móta almennt leiðaleitarkerfi.

Lesa AGENTS.md, CLAUDE.md, docs/ai/README.md, CURRENT og nationwide-owner-scope.md undir ticket-500. Fyrri network-connection og road68-weather-point eru lokuð, ekki enduropna þau. GitHub #493 landsmarkmið allra56 stendur; Akranes/Borgarnes/Stykkishólmur/Grundarfjörður/Ólafsvík eru þessi næsti svæðispakki, ekki allt landið í einni keyrslu.

## Heimildir sem þegar eru til

- server_data/winter-route-{places,approach-selections,remaining-coverage,acquired-geometry,approach-analysis,place-evidence}.json. Fylgja skráðum evidenceReference/raw-source slóðum; varðveita fyrri vöruaðkomur, ekki velja nýja bæjarmiðju eða hnit sjálfkrafa.
- docs/ai/tasks/ticket-501/owner-packages-2026-11-19/manifest.json, project/{Island-akstursrod-og-GPS.csv,Akranes-Hringvegur.png,Snaefellsnes-Hringvegur.png,Snaefellsnes-fjorar-leidir.png} og vegagerdin-ids/{Vegagerdin-faerdferlar-WGS84.geojson,Vegagerdin-faerdarkaflar-708.csv,Island-stadir-med-IdButur-tillogum.csv,Stadur-faerdarkafli-tengitillogur.csv,Stadfest-kaflasamsvorun.csv,heimildir.json}. Lesa kortin sem svæðis-/leiðarhugmynd eiganda, ekki mælda geometry; CSV-röð/nálægðar-ID-tillaga er ekki staðfest leið. Pakki hefur164staði, en verkefnið heldur samþykktum56lista.
- ticket-500/acquisition/samples/raw-BATCH-3.json og aðrar raw-skrár sem reference rekur; ticket-491/final-validation/samples/wfs-vesturland-4326.json fyrir Borgarnes-viðmið. Ekki gera ráð fyrir að gamla #491-línan sé sama tier/endi og hringgrunnurinn.
- api/_lib/winterRoute/{geometryComposition,geometryDataset,mixedRingWestfjordsRoute,bridgeRoute,ringNCutOption}.js, núverandi loaders/direction-policy og server_data-gagnasöfn þeirra. src/lib/winterRoutePlaces.js, src/lib/winterRouteRoutes.js, src/pages/winterRoutePairClassification.js og geometry/data handlers sýna raunverulegt runtime-umfang.

## Minnsta raunpróf og síðan bounded svæðisúttekt

1. **Byrja á Borgarnesi:** rekja valda aðkomu og nálæga raunlega vegferla að núverandi hringneti; nota composition eða litla beina endpoint-prófun á varðveittum gögnum. Skrá CRS/tier, sourceId/IDFERILL vs IDBUTUR, XY/WGS84 og raunbil milli réttra aðliggjandi enda. Borgarnes er nú aðeins fast Reykjavík→Borgarnes adapter-par í UI. Það er ekki almenn Frá/Til-tenging eða heimild til að flytja punktinn yfir í hringnet með snap.
2. Síðan ein bounded yfirferð hinna4staðanna og helstu sameiginlegu vegkeðja svæðisins. Greina allar viðeigandi tengingar við núverandi hring-/Búðardalsnet og innbyrðis leiðir, ekki þvinga allt um Borgarnes eða Reykjavík ef varðveitt gögn hafa aðra styttri raunleið. Kort eiganda um4Snæfellsnesleiðir skulu fá skýra stöðu: gögn/keðja til, nákvæm hindrun eða utan þessa afmarkaða innleiðingarvalds. Enginn þeirra hverfur hljóðlega.
3. Nota rétta röð vertices og slices; ekki nearest-endpoint fallback eða samruna tier-gagna. Aðgreina source-línugeometry, grafssamfellu, vöruaðkomu og akstursaðgang/stefnuforsendu. Akranes skráir þegar um2,5m bil við hringtorg21441; endurmæla rétt endapunktapar ef það skiptir valda keðju máli, ekki lýsa öllu svæðinu BLOCKED út frá heiti einu eða laga með gervilínu. F-vegir/ferjur ekki sjálfgefnar tengingar.
4. Skrá hvaða IDBUTUR-færðarkaflar tilheyra hverri raunkeðju (margir ferlar samaID geta verið nauðsynlegir), og hvaða samþykktir veðurpunktar liggja á henni. Greina raunverulega vöntun á veðurpunktum á fjallvegum/berskjölduðum köflum; skila nákvæmum tillögum að varðveittum vertices með fyrirmynd/source ef nauðsynlegt, en ekki bæta nýjum punktum í app eða nefna þá veðurstöðvar. Engin live-veðursókn þarf til að meta geometry/registry.
5. Útfærslutillaga á að tengja þessa5staði við **alla11núverandi almenna netstaði** og innbyrðis eftir gagnastuðningi. Borgarnes/Búðardalur ekki tvítalin; Vík er enn fixed-route staður og almenn Vík-virkjun er skráð sér eftirstöð. Sýnilegt staðaval jafngildir ekki studdu pari. Skila derived pair-þekju út frá endurnýtanlegum leggjagrunni, ekki smíða sérleiðir fyrir pör. Nákvæmar óstuddar tengingar skráðar; ekki lýsa öllu markmiðinu fullgerðu með dæmapari.

## Afhending og næsta skref

Ein stutt evidence.md í þessari möppu og lítið evidence/ úttak/skrift aðeins ef þarf til að endurtaka mælinguna; ekki möppuheitið coverage/ vegna gildandi gitignore. Nota m.a. töflu með5röðum: samþykkt aðkoma/uppruni, raunvegkeðja/tengihnútur og áttir, tier/CRS/bil, IDBUTUR, fyrirliggjandi veðurpunktar/nákvæm vöntun, og VERIFIED/INFERRED/UNKNOWN með ástæðu. Minniháttar millitöflur leyfðar ef þær gera rétta grein fyrir mörgum tengingum.

GO/PARTIAL/BLOCKED skal snúa að **næstu nákvæmlega skilgreindu innleiðingu**, ekki öryggi vegar. Ef gögn duga: lýsa minnsta samfellda innleiðingarpakka, fyrirhuguðum endurnýtanlegum resolver/loader-tengipunktum og forecast/road binding, hvaða runtime-skrár þyrfti að snerta, með focused acceptance dæmum (Stykkishólmur↔Egilsstaðir, Ólafsvík↔Ísafjörður, Akranes↔Grundarfjörður, Borgarnes↔Hólmavík; ekki aðeins Reykjavík). 100km reglan metur heildarlengdir þegar tveir raunhæfir kostir eru til; ekki flytja heiti south/north blindandi á Snæfellsnesleiðir. Styttri ekki öruggari. Nýlegt veður/færð, F1canonical cache og F2punktasérreglur verða varðveitt í síðar samþykktu framkvæmdarprompti.

Ef gögn duga ekki: skrá nákvæman missing source/vertex/IDBUTUR/tengingu eða eigandaval og minnstu afmörkuðu næstu aðgerð. Ekki leita endalaust eða afla nýrra gagna í þessari lotu. Óháðar niðurstöður annarra4staða ljúka í sömu bounded úttekt; ein hindrun er ekki ástæða til að sleppa þeim. Optional hardening er ekki blocker. Allra56markmið minnkar ekki við PARTIAL.

cc-report.md með skoðuðum heimildum, mælingum/endurtakanlegum skipunum og niðurstöðu. Ekkert app/UI/server_data skrif, nýjir staðir/hnit/tenglar, veituköll/lyklar/dependencies, almenn router, Free/Pro/scoring/forecast-input breyting eða GitHub-skrif. Engin test/fullsuite/build/vafraherferð fyrir hreina gagnalýsingu; keyra aðeins nauðsynleg offline mælipróf. Enginn commit/push/deploy/issue-close. CURRENT READY_FOR_CC→CC_IN_PROGRESS→CC_COMPLETE og stöðva fyrir Jonesy/Ripley. Síðar framkvæmdarprompt er sérstakt handoff eftir þessa niðurstöðu, ekki sjálfvirk keyrsla.

## Jonesy prompt-review — umferð 1

Bíður Jonesy. Meta raunhæfa stærð bounded úttektar, að heimildir séu rétt aðgreindar frá tilgátum og að niðurstaðan leiði beint að nothæfri samtengingu án sérvalinna para eða nýrrar rannsóknarlúppu. Engin innleiðing í review.

Þessi upphaflega review-beiðni er söguleg. Nýjasta Ripley-samræming fyrir umferð2 er aftast í skjalinu.

---

## Jonesy review — umferð 1 (2026-12-04)

**Niðurstaða: GO_WITH_CHANGES.** Afmörkunin er rétt (gagnaúttekt, engin innleiðing, ein skýrsla) og stærðin raunhæf — en aðeins ef sjö atriði hér að neðan fara inn í prompt áður en CC fær það. Án þeirra er raunveruleg hætta á að CC (a) velji ranga heimild/tier, (b) fái falskt „ótengt“ út úr endapunktaleit, (c) noti fjallveg sem „stystu leið“ og (d) leysi svæðið sem „Borgarnes eða ekkert“ þó til sé önnur raunleið. Ég hef þegar mælt kjarnann hér; CC á að **staðfesta og skrá**, ekki enduruppgötva.

**Merking.**
*Sandbox (mitt, offline, aðeins lestur á varðveittum gögnum, ekkert skrifað í repo, engin veituköll):* las prompt-review, `server_data/winter-route-{places,approach-selections,remaining-coverage,acquired-geometry}.json`, hringgagnasafnið (`winter-route-geometry-pilot.json`, tier 2, EPSG:3057), `raw-BATCH-3.json` (#500), `wfs-vesturland-4326.json` (#491) og eigandapakkann (`Vegagerdin-faerdferlar-WGS84.geojson`, 1.564 hlutar, `Vegagerdin-faerdarkaflar-708.csv`, `LESTU-MIG.md`). Reiknaði með eigin framvirkri/öfugri LCC (EPSG:3057; stemmir við hringlínur með 2–3 mm á þeim 12 línum sem eru eins í báðum lögum). Byggði vertex-línurit (0,05 m) af tier 0-gögnunum og mældi stystu leiðir. **Ekki** keyrð `composeGeometryPath` (ekkert Vesturlands-gagnasafn til enn) — allar vegalengdir eru planar mælingar á línuriti, ekki composition.
*Ekki skoðað af mér:* PNG-kortin (ekkert sjónrænt mat), git-staða, lifandi gögn/veður.

### Mælt hjá mér (CC á að endurskapa, ekki afrita)
1. **Aðkomuhnútarnir fimm tengjast hringnum án bils í sama laginu.** Endapunktar í `approach-selections` (3797 end, 2819 end, 3466 start, 3774 start, 2698 start) eru eins (lon/lat til 1e-8) í öllum fjórum tier-um (`NAKVAEMNIFERLIS` 2/1/0/−1). Á vertex-stigi (0,05 m) eru allir í **einum samfelldum hluta með hringnum**:

| Staður (aðkomuhnútur) | Tengist hring við | Lengd að hringfestu (planar, tier 0) | IDBUTUR á keðju |
|---|---|---|---|
| Akranes (3797 end) | hringtorg Hvalfjarðarganga, línan `42573`, vertex 4 (Akranesvegur 3795 start) | 7,9 km til hringtorgsins; 37,4 km til Borgarness um Norðan Akrafjalls (vs 44,3 km um göng) | 904020037 (3797, 3795), 904030037 (3102), 904010037, 804020037 |
| Borgarnes (2819 end) | **þegar á hringleiðinni** (2819 v2 er 1,77 m stubbur út frá v1 = `30401` v0, bókstaflega eins) | 17,8 km til Baulan | 904040037 |
| Stykkishólmur (3466 start) | hringtorg Borgarness `30401`, vertex 3 (2897 start) | 95,4 km | 904320037, 904330037, 904270037, 454040037, 904260037, 904040037 |
| Grundarfjörður (3774 start) | sama | 101,7 km | 904310037, 904330037, 904270037, 454040037, 904260037, 904040037 |
| Ólafsvík (2698 start) | sama | 119,9 km (um Fróðárheiði 904290037 + 904280037); 127,7 km um Grundarfjörð | 904300037, 904290037, 904280037, 904270037, 454040037, 904260037, 904040037 |

Öll 24 IDBUTUR sem ég prófaði (keðjurnar fimm, Skógarströnd og Akrafjall) eru í `Vegagerdin-faerdarkaflar-708.csv`. Mörg IDFERILL deila sama IDBUTUR (t.d. 904300037 hefur Route 54 og 574).
2. **Tier-myndin (prompt nefnir tier en greinir ekki heimildirnar):** `raw-BATCH-3.json` hefur fjögur tier per IDFERILL (t.d. 3797: 3 / 3 / 5 / 12 hnútar í tier 2 / 1 / 0 / −1) en aðeins **78** IDFERILL, og **vantar 21 af þeim 39** IDFERILL sem keðjurnar þurfa (Route 54/56 Borgarnes→Vegamót→Vatnaleið: 2897, 3058, 3062, 2460, 2461, 2103, 2772, 2913; Skógarströnd: 2182, 2098, 2099, 2398, 2628, 2627, 2644; Fróðárheiði 2331; Vegamót–Búðir 2257, 2235, 2258, 2259; auk 2819). Eigandapakkinn er eina **heila** heimildin (1.564 hlutar, einn per IDFERILL, allt tier 0). Hringurinn er **tier 2** (grófastur): á þeim 255 línum sem eru í báðum er tier 2 samtals ~**2,1 % styttri** (1.361,8 vs 1.390,5 km), allt að ~8 % á línu; endapunktar eru eins (<1 m) á 253 af 255 (2793 og 10241 víkja 22–23 m). Vestfjarðagögnin eru tier 0 — þannig að að blanda tier 0 við hring tier 2 er þegar viðurkennt fordæmi.
3. **Samskeyti hrings og Vesturlands eru sömu gerðar og áður samþykkt:** geojson-endar `2897` start, `3795` start, `3794` start, `3802` start, `2816` start liggja á hringvertex með **1,9–2,5 mm** bili (til samanburðar Baulan 2,545 mm og Hrútafjörður 2,0 mm). Ekkert gervilínu- eða snap-tilvik þarf.
4. **Gildra í aðferðinni:** endapunktaleit (klasar af endum) gefur **falskt „ótengt“** við ≤5 m (Akranes/Borgarnes og Snæfellsnes tengjast ekki hring fyrr en við ~35 m). Ástæðan er að hringtorg eru **lokaðar línur** (`30401`, `42573`, `21441`) og armar tengjast í hornpunktum þeirra, ekki endum. Rétt aðferð er vertex-graf (eins og composition-kjarninn gerir: bókstafleg XY-jöfnun).
5. **Önnur raunleið sem prompt nefnir ekki:** Route 54 Skógarströnd (904340037, 905000037, 905020037) → Route 60 Skógstagl–Búðardalur (805030037) er samfelld keðja án bils. Stykkishólmur→Búðardalur **85,5 km** vs **173,2 km** um Borgarnes (munur 87,7 km ≤100); Grundarfjörður 106,6 vs 179,5 (72,9); Ólafsvík 132,7 vs 197,6 (64,9). Skógarströnd sem leið til Baulan er 145,5 vs 113,1 km um Borgarnes (munur 32,4 km). Þ.e. 100 km reglan myndi bjóða **báða** kosti á Stykkishólmur/Grundarfjörður/Ólafsvík↔Búðardalur og kosti með 32 km mun á norðurboga; það þarf valkostalíkan (sjá P3).
6. **Fjallvegagildra:** hrein stysta-leið í kassanum notar **Jökulhálsleið 570** (913230037) þegar Fróðárheiði og Grundarfjarðarleið eru tekin út (Ólafsvík→Borgarnes 136,3 km). F-vegir (`F575` Eysteinsdalsleið) eru líka í gagnasafninu. Úttektin verður að vinna af **hvítlista keðja**, ekki „öll línur í kassa“.
7. **Veðurpunktar á svæðinu:** af 53 punktum í `MIXED_FORECAST_POINTS` eru aðeins 5 í kassanum (`grundartangi-route`, `nordura-route`, `brottubrekka-route`, `budardalur-route`, `svinadalur-route`). **Enginn** er á Route 54 Borgarnes→Snæfellsnes, Skógarströnd, Vatnaleið eða Fróðárheiði. Án nýrra punkta er stærsta bil ≥100 km á Grundarfjörð (101,7) og Ólafsvík (119,9) einar sér; PARTIAL/GO á þeim ræðst því að mestu af punktatillögum, ekki af geometry.
8. **Akranes 2,5 m:** staðfest 2,51 m (3797 end → 21441 v0), en **keðjan snertir aldrei `21441`** (3797 → 3795 → hringtorg `42573`, 0 m). Bilið skiptir ekki máli fyrir valda aðkomu; það er nóg að skrá það og loka.

### Breytingar sem ég legg til í prompt (P1–P7)
- **P1 — heimildaröð:** geometry-heimild keðjanna = eigandapakkinn (tier 0, öll 39 IDFERILL). `raw-BATCH-3` (tier −1) aðeins til að staðfesta aðkomuendapunkta (identity í öllum tier). Skrá tier-mapping per aðkomu (`approach-selections` vísar í tier −1 OBJECTID; endapunktar eru eins). **Ein tier innan hverrar keðju**; ekki blanda lögum innan hennar; tier 2 hringur ↔ tier 0 Vesturland aðeins við skráð samskeyti (P2).
- **P2 — samskeyti á vertex-stigi:** mæla `bil til hringvertex` (loop-vertex vísitala + mm-bil) fyrir hvert samskeyti; fordæmi er Baulan/Hrútafjörður (2–2,5 mm, enginn tengibútur). **STOP/skýrsla** ef samskeyti þarf >5 mm, tengilínu eða snap — þá er það eigandaval, ekki CC-ákvörðun. Ekki nota endapunktaklasa sem mælikvarða.
- **P3 — leiðaval, útilokanir og valkostir:** vinna af hvítlista IDBUTUR/vegnúmera; útiloka sjálfgefið F-vegi, 570 Jökulhálsleið, ferjur og afleggjara. Skrá sem **mældar keðjur** (ekki ákveðnar leiðir): Borgarnes-leið, Skógarströnd→Búðardalur, Akrafjall vs göng, Fróðárheiði vs Grundarfjörður, 574-strandleið. **Valkostalíkan (junction vs corridor, og hvað telst „raunhæfur kostur“ svo ekki komi tvítekin 7 km valkostir á Akranes) er eigandaval/Ripley í úttektinni og ekki ákveðið af CC.**
- **P4 — veðurviðmið:** sama viðmið og í fyrri lotum (stærsta bil milli punkta, að endum meðtöldum, <100 km á hverri boðinni leið). Skila bilatöflu per keðja og tillögum að **varðveittum vertexum** með nákvæmu sourceId/vertex (fordæmi: road68, `3278 v27`); engin ný punkt í app, ekki kallaðir stöðvar.
- **P5 — nefnari og dæmi:** pör = 5×11 + C(5,2) = **65 óröðuð pör/130 áttir**; skýrslan á að skila fjölda studd/ekki studd/ástæðu í þeim nefnara (Reykjavík↔Borgarnes merkt sem fast hringpar). Bæta við acceptance dæmum: **Stykkishólmur↔Búðardalur** (Skógarströnd vs Borgarnes) og **Akranes↔Reykjavík-Rauðavatn** (ekki þvinga um Borgarnes; göng 7,9 km).
- **P6 — Akranes 21441:** loka sem „skiptir ekki máli fyrir valda aðkomu“ með mælingunni hér (2,51 m; keðja snertir ekki loop 21441) — engin leit að leiðréttingu.
- **P7 — stærðarvörn:** eitt endurkeyranlegt skrift (vertex-línurit + stysta leið, offline, ≤1 skrá + JSON úttak; engar `api/`/`src/` breytingar), ein `evidence.md`. Ekki búa til almennan leitar-/router-kóða. Kortin (`Snaefellsnes-fjorar-leidir.png`) lesa Ripley/CC sjálf; ég get aðeins sagt að línur eru til fyrir Fróðárheiði, 574 strandleið, Vatnaleið 56 og Skógarströnd 54 — hvaða fjórar eigandi merkir er ekki ákveðið af mér.

### Opið / ekki leyst
Allar tölur eru planar mælingar á tier 0-línuriti, ekki composition; `drivingAccess` UNVERIFIED og stefnuforsendur ekki mældar. Ég hef ekki skoðað PNG-kortin. Valkostalíkan og Skógarströnd sem leið eru eigandaval. Hvort 574-strandleiðin (án Jökulháls) sé samfelld milli Ólafsvíkur og Búða er ekki mælt sérstaklega.

### Næsta skref
Ripley uppfærir prompt með P1–P7 → eigandi→Jonesy: „Review uppfært“. Engin ný CC-lota fyrr en prompt er samþykkt; þetta er stutt úttekt sem ég met sem **GO** á skilgreind afmörkun eftir P1–P7. Ekki fleiri review-umferðir en þarf (README: þriðja umferð krefst eigandavals).

### Mörk
Planar, offline, aðeins varðveitt gögn; ekkert sjónrænt mat; engin veituköll; ekkert commit/push/GitHub frá mér; ekkert leyndarmál prentað. #493 opið; allir 56 staðir áfram heildarmarkmið.

## Ripley — umferð 2, P1–P7 samræmd (2026-12-04)

Jonesy GO_WITH_CHANGES tekið til greina; þetta er uppfært review, ekki samþykkt framkvæmdarprompt. Frumafmörkun helst: aðeins retained-data úttekt, engin app/UI/server_data breyting, ný gögn eða netköll. Eftirfarandi gengur framar óljósum fyrirmælum frumdraga. Mælingar Jonesy eru eignaðar honum og CC endurmælir/staðfestir í einni bounded keyrslu, ekki rannsókn frá grunni.

1. **P1 heimildaröð:** geometry-keðjur úr eigandapakkanum Vegagerdin-faerdferlar-WGS84.geojson (tier0) með samsvarandi708IDBUTUR-skrá. raw-BATCH-3 og tier-1 tilvísanir approach-selections nýtast upprunasannprófun aðkomu, ekki heill svæðisgrafur (Jonesy fann21af39nauðsynlegum IDFERILL utan raw-BATCH-3). Skrá mapping sama aðkomuendapunkts milli tiers. Ein tier innan keðju, hringur tier2 tengist tier0-svæði aðeins um mæld/skráð samskeyti; ólík upplausn hefur áhrif á lengdir, ekki ósýnilegt sameinað graf.
2. **P2 vertex-samskeyti:** mæla til raunverulegs hringvertex, einnig innri vertex á lokuðum hringtorgslínum (30401/42573). Ekki endpoint-klasar sem gefa falskt ótengt. Skrá source/vertex beggja hliða, exact XY/WGS84 og millimetra-bil. 0,05m grafnotkun Jonesy er rannsóknarnálgun, ekki heimiluð runtime-snap/tolerance. Í úttekt má bera saman mæld vertices sem skýra samsvörun, en >5mm seam, ný tengilína eða nauðsynlegt snap fær nákvæma hindrun/STOP á háðri GO-fullyrðingu og eigandaspurningu; ekki fela bil. Engin breyting á composition-kjarna.
3. **P3 afmarkaðar vegkeðjur:** nota skjalfestan hvítlista IDBUTUR/vegnúmera frá raunheimildum og kortum eiganda, ekki allar línur í landfræðilegum kassa. Útiloka F-vegi,570Jökulhálsleið, ferjur og óviðkomandi afleggjara úr þessum sjálfgefna gagnapakka. Staðfesta sem mælda kandidata: Borgarnes-leið, Skógarströnd54→60/Búðardalur, Norðan Akrafjalls vs göng, Fróðárheiði vs Grundarfjörður og574strandleið. Nöfn kandidata eru ekki samþykki fyrir framtíðar-UI-valkostum. CC skráir heildarlengdir/sameiginlega leggi og óvissu; Ripley/eigandi velur síðar raunhæft corridor/junction-valkostalíkan áður en innleiðingarprompt er gefið út. Ekki ákveða nýja skyldu til að birta hvern7km valkost eða rugla leiðarvalkostum við tvíteknar keðjur.
4. **P4 punktabil:** skila mældum bilum per mögulega boðna keðju, að leiðarendum meðtöldum, og varðveittum source/vertex-tillögum þar sem punkta vantar. Nota <100km sem samanburðarmark fyrir skipulag punktatillagna, **ekki nýja almenna lokunar-/öryggiskröfu**: fyrri lotur samþykktu sýnileg106,3km og stærri bil og eigandi hefur ekki fyrirskipað100km hámark punktabila. 100km regla eiganda um lengdarmun LEIÐARVALKOSTA er annað hugtak. Greina geometry-GO frá þörf á nýjum forecast-punktum, sýna stærsta eftirstandandi bil og leggja ákvörðun um næga punktaþekju fyrir eiganda; ekki þögult GO á samfelldri veðurþekju eða sjálfvirkt BLOCKED vegna mælds bils eins. Enginn punktur settur í app í þessari lotu.
5. **P5 nefnari:**5nýir almennir netstaðir×11núverandi netstaðir +10innbyrðis pör =65óröðuð pör/130áttir fyrir þessa úttekt. Borgarnes er nýr ALMENNUR netstaður þótt núverandi Reykjavík→Borgarnes fixed-adapter sé til; hann er ekki tvítalinn sem eitt af11almennu stöðunum. Búðardalur er í11netstöðunum, ekki nýr sjötti svæðisstaður. Skrá stuðning/óvissu/hindrun í þessum nefnara, aðgreina núverandi runtime vs mögulega geometry/gagnastuðning. Acceptance-dæmi að auki Stykkishólmur↔Búðardalur (Skógarströnd vs Borgarnes) og Akranes↔Reykjavík(Rauðavatn) (ekki þvinga um Borgarnes);7,9km hjá Jonesy er að hringtorgsfestu, ekki öll Reykjavík-leiðin.
6. **P6 Akranes:** athuga einu sinni að3797→3795→42573-keðjan notar ekki21441; skrá þá mælda2,51m bil að21441sem óviðkomandi þessari aðkomukeðju, ekki leita leiðréttingar eða hindra aðrar staðaniðurstöður. Þetta afgreiðir fyrri skráða hindrun aðeins fyrir mælda keðju, ekki allar hugsanlegar aðkomur.
7. **P7 stærðarvörn:** ein evidence.md og í mesta lagi eitt lítið task-local offline mæliscript + JSON-úttak. Nota vertex-aðliggjandi línurit og núverandi composition/hjálpara þegar gagnalögun leyfir; niðurstaða grafsmælingar er ekki framkvæmd composition eða akstursstefnuvottun. Ekki búa til runtime-router eða prófunarkerfi. Skoða þrjú nefnd PNG-kort eiganda til að skrá hvaða4Snæfellsnesleiðir eru þar; ef sjónrænt óljóst, skrá óvissu, ekki búa til merkingu. Engin almenn vafra-/testherferð.

Næst Jonesy-review umferð2 á þessum skýringum. Engin ný eigandaákvörðun nauðsynleg til að MÆLA þessar keðjur; samþykki á framtíðarleiðum/punktum/hnútasamsvörunum verður afgreitt við niðurstöðu þessarar úttektar. Enginn approved-prompt enn, CURRENT PROMPT_REVIEW. Allir56staðir standa áfram; engin app/net/git/GitHub-aðgerð.

---

## Jonesy review — umferð 2 (2026-12-04)

**Niðurstaða: GO.** P1–P7 eru tekin upp rétt og í réttri forgangsröð (heimildaröð, vertex-samskeyti, hvítlisti, nefnari, stærðarvörn). Ég sé ekkert sem krefst þriðju umferðar; Ripley getur skrifað approved-prompt með fjórum smáatriðum hér að neðan. Engin ný eigandaákvörðun þarf til að **mæla** keðjurnar (eins og Ripley segir).

**Merking.** *Sandbox (mitt, offline, aðeins lestur á varðveittum gögnum):* las umferð 2 í skjalinu og bar hana við mínar mælingar úr umferð 1; mældi aftur eina atriðið sem var opið hjá mér (574-strandleið án Jökulháls). *Ekki skoðað:* PNG-kort, git, composition (engin Vesturlandsgögn í runtime enn).

### Athugað
1. **P4 (endurskilgreint viðmið): samþykkt.** Rétt hjá Ripley að <100 km er samanburðarmark fyrir punktatillögur, ekki ný lokunarkrafa, og að það er annað hugtak en 100 km munur á *leiðarvalkostum*. Mitt orðalag („sama viðmið og í fyrri lotum“) var of sterkt. Haldið: CC skilar stærsta eftirstandandi bili per boðinni keðju (þegar mælt: Stykkishólmur 95,4, Grundarfjörður 101,7, Ólafsvík 119,9 km frá Borgarnesi, 0 núverandi punktar á þeim) og aðgreinir geometry-GO frá punktaþörf.
2. **P3 / 574-strandleið (mitt opna atriði lokað):** með 570 Jökulhálsleið og F-vegum útilokuðum er Ólafsvík→Borgarnes **119,9 km** um Fróðárheiði, **127,7** um Grundarfjörð og **159,6 km** um hreina 574-strandleið (2617 → 2634 → 3673 → 2635 → 2699 → 2636 → 2678 → 2679 → Búðir → Route 54). Tengingin 2741→2679 (Ólafsvík/Fróðárheiði ↔ Búðir) er aðeins til um 570 (136,3 km), sem er útilokað — CC á að skrá þessa útilokun og áhrif hennar (strandleiðin er 23,7 km lengri en 570-útgáfan) í stað þess að láta hana hverfa þögult.
3. **P5 nefnari:** stemmir (5×11 + 10 = 65/130; Borgarnes nýr almennur staður, Reykjavík↔Borgarnes fast adapter-par aðgreint). Skýringin um 7,9 km (aðeins að hringtorgsfestu) er rétt.
4. **P6:** stemmir við mælingu mína (2,51 m, keðja 3797→3795→42573 snertir ekki 21441).

### Fjögur smáatriði fyrir approved-prompt (ekki blockerar)
- **N1 — „tier-1“ í P1:** Ripley skrifar „tier-1 tilvísanir approach-selections“. Átt er við **tier −1** (fínasta, `NAKVAEMNIFERLIS` −1); `tier 1` er til sem annað lag. Skrifa „tier −1“ til að koma í veg fyrir misskilning.
- **N2 — composition-notkun í P7:** composition-kjarninn tekur aðeins EPSG:3057 og **eitt tier í hverju kalli** (`MIXED_TIER_INPUT`) og jafnar eingöngu á bókstaflegu XY. Þ.e. (a) tier 0-keðja Vesturlands má keyra í gegnum hann **innan síns tier**, en aldrei í einu kalli með hringnum (tier 2) — sá hluti er samskeytamæling (P2), ekki composition; (b) 4326→3057 þarf óháða umbreytingu (sama tækni og í `bridgeRoute.test.js`/`westfjordsCompletionRoute.test.js`, ekki `src/lib` inn í `api/`); mín hefur 2–3 mm frávik frá hringlínum þar sem sömu línur eru í báðum lögum (12 línur, miðgildi 2,3 mm). Allar fullyrðingar „composition staðfestir“ eru því CC-fullyrtar, ekki mínar.
- **N3 — PNG-kort (P7):** ef CC les kortin skal það skráð sem *lestur á korti eiganda* með tilgreindum óvissum, ekki sem mæld geometry, og án sjónræns PASS.
- **N4 — STOP-skilyrði:** halda P2 STOP (>5 mm, tengilína, snap) og bæta við: ef hvítlisti þarf IDBUTUR sem er ekki í `Vegagerdin-faerdarkaflar-708.csv` eða IDFERILL sem er ekki í eigandapakkanum → STOP með nákvæmri skráningu, ekki leit að nýjum heimildum.

### Opið / ekki leyst
Allar tölur eru planar línuritsmælingar (tier 0), ekki composition; `drivingAccess` UNVERIFIED. PNG-kortin óskoðuð af mér. Valkostalíkan (corridor/junction) og framtíðarleiðir eru áfram ákvörðun Ripley/eiganda eftir úttektina.

### Næsta skref
Ripley skrifar approved-prompt með N1–N4 → CURRENT READY_FOR_CC. Engin frekari Jonesy-umferð á promptinu nema eigandi biðji (README: þriðja umferð krefst eigandavals).

### Mörk
Planar, offline, aðeins varðveitt gögn; ekkert sjónrænt PASS; engin veituköll; ekkert commit/push/GitHub frá mér; ekkert leyndarmál prentað. #493 opið; allir 56 staðir áfram heildarmarkmið.
