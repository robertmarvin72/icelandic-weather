# #493 — Bolungarvík sem almennur Frá/Til-staður

2026-12-05 · Ripley/Codex · Afmarkað undirbúningsprompt, ekki execution-heimild. Engin Jonesy-samþykkt eða app-innleiðing fullyrt. Eigandi hefur heimilað undirbúning eftir lokna og samþykkta Súðavík-lotu; við síðari framkvæmd hér skal halda eigin yfirferð aðskilinni frá óháðu review.

## Markmið

Bolungarvík tengist öllum **17 núverandi almennu netstöðunum**, báðar áttir: **34 nýjar áttir**. Þetta nær sérstaklega Súðavík, Akranesi og Snæfellsnesstöðunum þremur; ekki aðeins Ísafirði eða Reykjavík. Vík er enn eldri fixed-route-staður, utan almennu netvíkkunarinnar. Þingeyri, Bíldudalur, Reykhólar og Drangsnes ekki innleidd sjálfkrafa og #493 ekki lokað.

Nota núverandi Frá/Til-entrypoint, presentation-hóp fyrir nýja almenna staði, kort, veður/færð, tímasleða, sama-staðar-skilaboð og almennt IS/EN-val. Enginn nýr hamur, tungumálahnappur eða heildarendurhönnun.

## Lesa fyrst og fyrsta raunathugun

AGENTS.md, CLAUDE.md, docs/ai/README.md, CURRENT.md og national-place-coverage.md. Síðan Súðavík/Snæfellsnes/Akranes/mixed composera og handler/frontend-identity. Varðveita nýjustu samþykktu afhendingarnar, þar á meðal J1-v2.

Samþykkt aðkoma er winter-route-approach-selections.json#selections.bolungarvik: **IDFERILL2215 START**, WGS84 **66.14305273/-23.22252110**, tenging við Bolungarvíkurgöng, ekki nýtt miðbæjarval. Eigandapakki ticket-501/owner-packages-2026-11-19/vegagerdin-ids/Vegagerdin-faerdferlar-WGS84.geojson hefur sama raunhnit. Source2215 START og source2216 END eru sami varðveitti aðkomuvertex; sannreyna bókstaflega og skrá báðar heimildir.

evidence/probe.mjs er endurkeyranleg offline gagnaathugun. Hún prófar átta owner-61-línur sem vanta í núverandi combined-grunn, með upprunaskrá/hash, og notar raun geometryComposition. Niðurstaða í probe-output.json: **14 áttir** við sex eldri Vestfjarðaenda og Súðavík, allt geometry_only. Um10.539m að Ísafjarðaraðkomu,31.766m að Súðavík,98.128m að Flókalundi,158.835m að Patreksfirði,173.181m að Tálknafirði,233.647m að Hólmavík og270.603m að Búðardal. Þetta eru planar offline-mælingar, ekki weather/data/UI-stuðningur, staðfest akstursheimild eða lifandi veitugögn.

Fimm nýir source-bútar nýtast í þessum leiðum: **2216 Bolungarvíkurgöng,3844/3846 Eyrarhlíð,25603/25602 Flugvöllur–Ísafjörður**. Ekki sleppa innri vertexum lokaða hringtorgsins25602 eða nota „last“ í stað raunmótavertex. 2215 er samþykkt endpoint-heimild;2041/2246 bæjarleggir voru í probe-framboðinu en eru ekki sjálfkrafa runtime-umfang.

Fyrst sanna end-to-end rauncomposition Bolungarvík↔Reykjavík,↔Akranes,↔Stykkishólmur og↔Súðavík með fyrirliggjandi helperum/mótum áður en full matrix/UI er byggt. Varðveitt aðkoma ein sannar ekki allar34áttir.

## Minnsta heila innleiðingin

1. Lítil runtime-svæðisskrá með fimm notuðu source-línunum og þeirri varðveislu2215 sem þarf fyrir einn endpoint-lesanda. EPSG:3057,tier0,IDFERILL/OBJECTID/tier/uppruni/hash per línu. Nota sömu offline umbreytingu og fyrri svæði. Sannreyna samþykkt WGS84, raunmót við gamla grunninn og varðveita source-vertexa; enginn snap, ný tengilína eða ný öflun. Ekki breyta gömlu combined/geometry-pilot skránum eða útgáfum þeirra. Ný Bolungarvíkur-útgáfa tengist öllum nýjum route/cache-identity.
2. Einn endpoint-lesandi úr varðveittum aðkomuvertex. Einn Bolungarvíkur-spápunktur þar ef enginn fyrirliggjandi registry-punktur er þegar á sama stað. Endurnýta sama id ef fyrir er; enginn nýr millipunktapakki fyrir ~10,54km tengilegginn. Source-z=0 ekki ranglega staðfest hæð.
3. Endurnýta núverandi retained-endpoint og composition helpera með minnstu nauðsynlegu aðlögun fyrir staðbundinn nýjan svæðisgrunn. Ekki búa til34sérleiðir, gera allar Vestfjarðatöflur almennar eða smíða routing-framework. Almenn allowlist-viðbót má ekki gera pör „studd“ án wiring í geometry/data/frontend.
4. Innri Vestfjarðaleiðir beinar úr raunvegbútum; enginn skyldukrókur að Ísafjarðar-valpunktinum ef raunleið að Súðavík greinist fyrr við hringtorgið. Að hringnum/Akranesi/Snæfellsnesi varðveita núverandi mót og corridor-merki. Styttri heild sjálfgefin og lengri aðgreind heild aðeins <=100.000m lengri. Engin tvítekin rúmfræði, lykkja eða endurteknir leggir sem gervivalkostur.
5. Bæði API og frontend classification/identity/data-eligibility, submit/retry og same-place-flæði samræmd. SelectedOption úr geometry-svari, geometryId/útgáfur prófaðar og cache-lykill bundinn raunleið/grunni. Canonical sókn id-röðuð aðskilin frá ferðastefnu í birtingu. Varðveita race/draft og eldri fixed-links.
6. Aðeins on-route punktar og IDBUTUR-kaflar, Þröskulda/road68-varnir áfram. Röð snýst með ferðastefnu. Sama spátími fyrir alla punkta, nýjasta færð aðskilin. Notast við núverandi IS/EN-heiti/nafnakort og litlar nauðsynlegar viðbætur fyrir nýju kaflana. Gagnaskortur/stale/notices áfram sýnilegt. DrivingAccess UNVERIFIED og planar lengdir ekki merktar staðfest akstursfjarlægð. Engin ETA/öryggisráðlegging/FreePro/scoring-breyting.

## Sannprófun og afhending

- Matrix allra34átta og raunboðinna valkosta: endar,source/slices,stefna,real-vertex samskeyti <=5mm,engin snap/loop/default/100km-villa,identity/IDBUTUR/punktar/gap. Sleppa aðeins hnitlausum synthetic N-cut slice-mótum; mæla alltaf nýja svæðismót og raunnotaða hringtorgsvertexa.
- Raunhandler/frontend-parity allra34; invalid/mismatch/óboðinn valkostur/sama staður. Merkt lat/lon/elevation/series, báðar áttir og báðar beiðnarröðir eftircache-hit fyrir eitt hring-/Akranespar og eitt Snæfellsnespar. Ógild beiðni nær ekki upstream.
- Markviss regression eldri leiða, sérstaklega Súðavík,162Snæfellsnes-samsetningar og Akranes-J1. Ekki breyta gömlum geometryId/punktum/default/útgáfum hljóðlega. Lint snertar skrár, build ef frontend breytist; fullsuite ekki sjálfkrafa skilyrði.
- Ein bounded raunvafralota með raunhandlerum og merktum upstream-stubbum: Bolungarvík↔Súðavík og↔Reykjavík eða↔Stykkishólmur,360px IS/1280px EN, raunFrá/Til,víxlaenda,valkostir,kort/veður/færð,tímasleði. Ekki kalla stubbaða spá lifandi staðfestingu.
- Skrifa cc-report.md og eigin result-review ef Codex framkvæmir, uppfæra CURRENT og þekjuskrá með raunverulegri stöðu. Engin Jonesy-samþykkt eða óháð review skáldað. Stoppa þegar34áttaMVP virkar og viðeigandi checks standast.

STOP ef varðveitt gögn duga ekki fyrir nýja legginn, mót fara yfir5mm eða þarf nýtt samþykki á akstursleið/routingstefnu utan framangreinds. Sýna nákvæma hindrun og einföldustu ákvörðun, ekki ný öflun/framework sjálfkrafa. Ekki innleiða hina4Vestfjarðastaðina. Engin dependency,commit/stage/push/deploy/GitHub-skrif eða lokun #493.
