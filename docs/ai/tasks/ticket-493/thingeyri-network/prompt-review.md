# #493 — Þingeyri sem almennur Frá/Til-staður

2026-12-05 · Ripley/Codex · Undirbúningur, ekki execution-heimild. Eigandi óskaði eftir gagnaathugun og afmörkuðu prompti. Engin Jonesy-samþykkt eða app-innleiðing fullyrt.

## Markmið

Þingeyri tengist öllum **18 núverandi almennu netstöðunum**, báðar áttir: **36 nýjar áttir**. Þar með teljast Bolungarvík, Súðavík, Akranes og allir þrír Snæfellsnesstaðirnir, ekki aðeins Ísafjörður/Reykjavík. Vík er enn eldri fixed-route-staður, utan þessarar netvíkkunar. Bíldudalur, Reykhólar og Drangsnes eru áfram ólokið framhald; ekki loka #493.

Nota núverandi Frá/Til-entrypoint, viðeigandi núverandi presentation-hóp, kort, veðurtöflu, tímasleða, nýjustu færð/tilkynningar og almennt IS/EN-val. Enginn nýr hamur eða tungumálahnappur.

## Gögn og sannreyndur undirbúningur

Lesa AGENTS.md, CLAUDE.md, docs/ai/README.md, CURRENT.md og national-place-coverage.md. Varðveita samþykktar Bolungarvíkur/Súðavíkur/Snæfellsnes/Akranes-lotur, þar með J1-v2. Codex-framkvæmd/eigin yfirferð skal skráð sem slík meðan eigandi felur vinnuna hingað, ekki sem óháð Jonesy-review.

Samþykkt aðkoma: winter-route-approach-selections.json#selections.thingeyri, **IDFERILL2272 START**, WGS84 **65.86653260/-23.47396873**, aðkoma sunnan við byggð frá Vestfjarðavegi. Ekki nýr miðbæjar- eða flugvallarpunktur. Sá vertex er bókstaflega **2399 END** í varðveittum owner-pakka.

evidence/probe.mjs les aðeins varðveitt owner-GeoJSON og núverandi WF-/Bolungarvíkurgrunn, notar sama offline EPSG:3057-transform og raun geometryComposition. probe-output.json sannar **16 áttir** við núverandi8Vestfjarðastaði. Planar lengdir: Ísafjarðaraðkoma47,454km, Súðavík62,449km, Bolungarvík57,964km, Flókalundur54,833km, Patreksfjörður115,539km, Tálknafjörður129,885km, Hólmavík209,720km og Búðardalur227,307km. Þetta er offline geometry-only undirbúningur, ekki afhent weather/data/UI eða staðfest akstursheimild.

**Einn nýr notaður tengileggur:** source2399, VEGNR622, IDBUTUR906540037 „Vestfjarðavegur–Þingeyri“. Við mót fer hann beint í núverandi source2994 og áfram3003; ekki vantar skáldaðan connector. Source2272 er samþykkt endpoint-heimild og getur verið varðveitt með tengileggnum. Flugvallar-/Haukadalsleggir2759/2757/1968/2599 og Ingjaldssandsvegur624 voru ekki prófaðir sem runtime-umfang og eiga ekki að fylgja sjálfkrafa.

Enginn núverandi MIXED_FORECAST_POINTS punktur er á nákvæmlega sama native-hniti samkvæmt undirbúningi. Sannreyna aftur gegn öllu viðeigandi registry áður en einn Þingeyrar-endapunkts-punktur er bættur við. Enginn nýr millipunktapakki í þessari lotu.

Fyrst sanna raun end-to-end composition **Þingeyri↔Reykjavík,↔Akranes,↔Stykkishólmur og↔Bolungarvík**, í báðar áttir með núverandi helperum. Ekki afgreiða aðeins16innri WF-áttir sem lokaafhendingu36áttaMVP.

## Minnsta heila innleiðingin

1. Lítil runtime-svæðisskrá úr owner-pakkanum með2399 og þeirri varðveislu2272 sem einn endpoint-lesandi þarfnast. EPSG:3057,tier0, IDFERILL/OBJECTID/tier/uppruni/hash. Sannreyna samþykkt WGS84,2272START=2399END og2399mót við gamla grunninn. Varðveita raunvertexa, ekkert snap eða ný tengilína. Gömlu dataset-skrárnar/regionVersion/datasetVersion óbreyttar.
2. Einn endpoint-lesandi og einn rekjanlegur Þingeyrar-spápunktur, nema sama raunpunktur sé þegar til og hægt sé að endurnýta id. Source-z=0 er ekki staðfest hæð. Ekki bæta inn fleiri staðapunktum eða nýrri veitu.
3. Endurnýta núverandi retained-endpoint/composition helpera með minnstu nauðsynlegu aðlögun. Fyrir Þingeyri↔Bolungarvík þarf staðbundinn nýi samhengi að geta notað **núverandi** sex-línu Bolungarvíkurgrunn líka; ekki afrita hann í nýja skrá eða rjúfa stuðning við nýjasta staðinn. Útgáfur allra notaðra grunna í identity/cache. Ekki nýr almennur routing-rammi eða36fastar sérleiðir.
4. Innri svæðisleiðir beinar úr raunvegbútum; enginn skyldukrókur að Ísafjarðar-/Búðardals-valpunktum. Hring-/Akranes-/Snæfellsnes-pör nota núverandi raunmót, J1/J2 og réttar corridor-merkingar. Styttri heild sjálfgefin; lengri aðgreind heild aðeins <=100.000m lengri. Engar lykkjur, endurteknir leggir eða tvítekin rúmfræði sem gervivalkostur.
5. Pair-classification beggja megin, geometry/data-dispatch, frontend identity/data-eligibility, same-place, submit/retry, option-/geometryId-echo og draft/race-varnir samræmd. Almenn allowlist-viðbót ein og sér er ekki route-stuðningur. Gamlar leiðir/fixed-links haldast.
6. Canonical veðursókn id-röðuð, display-röð eftir ferðastefnu. Aðeins raun on-route XY-punktar/IDBUTUR og Þröskulda/road68-varnir. Rétt IS/EN-heiti með litlum nauðsynlegum viðbótum, engin endurvinnsla gamalla kafla utan lotu. Sami spátími allra punkta, nýjasta færð aðskilin; gagnaskortur/stale/notices skýr.

DrivingAccess áfram UNVERIFIED þar sem gögn staðfesta ekki annað; planar lengdir ekki staðfest akstursfjarlægð. Engin ETA, öryggisskor, sjálfvirk hjáleið, brottfararráðlegging eða Free/Pro/scoring-breyting.

## Prófun og afhending

- Matrix **allra36átta** og raunboðinna valkosta: endar/source/slices/stefnur, raunmót <=5mm, engin snap/loop, lengd/default/100km, identity, IDBUTUR/punktar/gap. Sleppa aðeins hnitlausum synthetic N-cut slice-mótum; raun nýju svæðismót alltaf mæld.
- Raunhandler/frontend-parity allra36, invalid/mismatch/óboðinn valkostur/sama staður. Merkt lat/lon/elevation/series, cache-hit í báðum áttum og báðum beiðnarröðum fyrir eitt hring-/Akranespar og eitt Snæfellsnespar. Ógild/mismatched beiðni nær ekki upstream.
- Markviss regression Bolungarvíkur54samsetninga, Súðavíkur52, Snæfellsness162 og Akranes-J1 þar sem snert er á sameiginlegum helperum. Ekki breyta geometryId/punktum/default/útgáfum eldri leiða hljóðlega. Lint og build ef frontend breytist, engin sjálfvirk exhaustive herferð.
- Ein bounded Chromium-lota með raunhandlerum og merktum upstream-stubbum: Þingeyri↔Bolungarvík og↔Reykjavík eða↔Stykkishólmur,360px IS/1280px EN. RaunFrá/Til,víxlaenda,valkostir,kort/veður/færð og tímasleði. Stubbuð spá er ekki lifandi staðfesting.
- Skrá cc-report.md og eigin result-review ef Codex framkvæmir; uppfæra CURRENT og þekjuskrá með raunverulegum niðurstöðum/takmörkunum. Stoppa þegar36áttaMVP virkar og viðeigandi checks standast. Engin tilbúin peer-review saga.

STOP ef varðveitti tengileggurinn/endapunkturinn dugar ekki, ný mót fara yfir5mm eða þarf nýja veitu/dependency/routingstefnu utan umfangs. Sýna nákvæma hindrun og einföldustu ákvörðun; ekki sækja meira sjálfkrafa. Ekki innleiða hina3Vestfjarðastaðina. Engin commit/stage/push/deploy/GitHub-skrif eða lokun #493.
