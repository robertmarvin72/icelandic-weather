# Owner-approved execution snapshot v1

2026-12-05: Eigandi heimilar Codex-innleiðingu með „Gerðu það“. Eigin yfirferð hér; engin Jonesy-samþykkt fullyrt.

# #493 — Bíldudalur sem almennur Frá/Til-staður

2026-12-05 · Ripley/Codex · Undirbúningur eftir samþykkta Þingeyrar-lotu. Ekki execution-heimild; engin Jonesy-samþykkt eða app-innleiðing fullyrt.

## Afhending

Bíldudalur tengist öllum **19 núverandi almennu netstöðunum**, báðar áttir: **38 nýjar áttir**. Bolungarvík, Súðavík, Þingeyri, Akranes og Snæfellsnes eru með; ekki aðeins Tálknafjörður/Reykjavík. Vík er enn eldri fixed-route-staður utan þessarar netvíkkunar. Reykhólar og Drangsnes verða áfram ólokið framhald. Ekki loka #493.

Nota núverandi Frá/Til-entrypoint, viðeigandi presentation-hóp, kort, tímasleða, veður/færð/tilkynningar og almennar IS/EN-stillingar. Enginn nýr hamur, tungumálahnappur, ETA eða sjálfvirk hjáleið.

## Varðveitt gögn og niðurstaða undirbúnings

Lesa AGENTS.md, CLAUDE.md, docs/ai/README.md, CURRENT.md, national-place-coverage.md og núverandi retained-endpoint composera. Varðveita samþykktar Þingeyrar/Bolungarvíkur/Súðavíkur/Snæfellsnes/Akranes-lotur og J1-v2. Ef Codex framkvæmir hér að heimild eiganda skal skrá eigin yfirferð, ekki búa til óháð Jonesy-review.

Samþykkt aðkoma: winter-route-approach-selections.json#selections.bildudalur, **source2273 START**, WGS84 **65.67709936/-23.61288347**, syðri aðkoma við upphaf vegar inn í byggð. Ekki nýr miðbæjar- eða nyrðri aðkomupunktur. Í owner-pakkanum er hún bókstaflega **2088 END = 3111 START**: gaffall milli Hálfdánar og austari Bíldudalsvegar. Source2273 er á619; tengileggirnir eru á63.

evidence/probe.mjs er offline gagnaathugun með raun geometryComposition, núverandi Vestfjarða-/Bolungarvíkur-/Þingeyrargrunni og sjö nýjum varðveittum owner-línum. Engin veituöflun. probe-output.json hefur **18 staðaáttir** við níu núverandi WF-staði, prófaðar sem styst leið og með hvorri aðkomu þvingaðri: **54 geometry-only mælingar**. Þetta er ekki fullyrðing um38átta weather/data/UI-stuðning eða staðfesta akstursheimild.

| Áfangastaður | Um Hálfdán, km | Um flugvöll/veg63 austur, km |
|---|---:|---:|
| Tálknafjörður | 17,432 | 118,500 |
| Patreksfjörður | 28,761 | 104,154 |
| Flókalundur | 87,392 | 43,448 |
| Þingeyri | 141,531 | 82,651 |
| Ísafjarðaraðkoma | 174,317 | 115,437 |
| Súðavík | 189,312 | 130,432 |
| Bolungarvík | 184,826 | 125,947 |
| Hólmavík | 242,279 | 198,335 |
| Búðardalur | 259,866 | 215,922 |

Tölur eru planar og nær samhverfar í þessum óstefnda svæðisgrunni, ekki aksturstími/öryggi. Til Tálknafjarðar er munurinn **101,068km**, því austari leiðin er yfir100km-mörkum; til Patreksfjarðar er hann75,393km og til Flókalundar43,944km. Endurmæla heilar framleiðsluleiðir áður en boð/default er ákveðið; ekki harðkóða töfluna.

Nýja svæðisframboðið er afmarkað við **2088 Hálfdán**, **3111 Bíldudalur–flugvöllur**, **34243/2997/2319/2318 Flugvöllur–Dynjandisheiði** og **2273 endpoint-heimild**. 3361 Miklidalur er þegar í gamla grunninum og má ekki koma inn sem önnur ósamrýmanleg framsetning sama sourceId. 619-leggir2697/2100 út í Ketildali eru ekki runtime-umfang þessarar lotu.

## Leiðarstefna til samþykktar með þessari lotu

Varðveita tvær raunverulegar aðkomur sem aðgreinda kosti þar sem **heilar** leiðir standast100km-regluna: um Hálfdán og um Bíldudalsflugvöll/veg63 austur. Þetta eru ekki tvö nöfn á sömu rúmfræði. Í probe er önnur þvinguð með því að útiloka3111 við gaffalinn, hin með því að útiloka2088; það afmarkar aðeins nýju aðkomuna. Ekki senda allar ferðir um Tálknafjörð eða einn fastan pivot.

Fyrir hring-/Akranes-/Snæfellsnes-pör þarf að bera saman nauðsynlegar samsetningar þessara aðkoma við núverandi meginleiðir. Styttri heild sjálfgefin; lengri aðgreind heild aðeins <=100.000m lengri en **styst boðna heildin**, ekki parvís keðjureikningur. Engin sjálfvirk margföldun óþarfra hringkróka, lykkja eða tvítekinna kosta. Hálfdán/Hrútafjörður getur fallið út þótt Hálfdán/Bröttubrekka sé innan marka; meta heildirnar.

Nota skýr IS/EN-heiti eftir raunleið, t.d. „Um Hálfdán“ og „Um Bíldudalsflugvöll“, og núverandi millistöð/corridor þegar þarf að aðgreina tvo kosti með sömu aðkomu. Flugvallarheiti merkir leið um nágrenni flugvallar á veg63, ekki nýja flugvallar-/flugbrautaraðkomu. Ekki kalla staðbundna aðkomu „norður-/suðurleið um landið“ ef það lýsir ekki raunleið.

## Minnsta heila innleiðingin

1. Lítil rekjanleg runtime-svæðisskrá úr varðveittum owner-pakka, sjö framangreindar línur, EPSG:3057/tier0 og IDFERILL/OBJECTID/tier/uppruni/hash. Einn endpoint-lesandi úr2273START og próf á báðum gaffalmótum. Raunvertexar varðveittir; engin snap, ný tengilína eða ný öflun. Gömlu dataset-skrárnar og útgáfur þeirra óbreyttar.
2. Endurnýta núverandi retained-endpoint/composition helpera með minnstu nauðsynlegu aðlögun. Nýja samhengi getur notað núverandi Þingeyrar- og Bolungarvíkurviðbætur án afritunar og bindur allar notaðar útgáfur í identity/cache. Ekki nýr almennur routing-rammi eða38fastar sérleiðir. Gamlar allowlistar og köll haldast; nýr staður verður ekki „studdur“ með allowlist-viðbót einni.
3. Lágmarks punktaval: einn Bíldudals-endapunktur og **einn raunvertex á Hálfdáni**, svo heiðin falli ekki milli bæjarpunkta. Austari nýi63leggurinn er um35,633km að gömlu tengingunni; velja einnig einn rekjanlegan innri vertex þar, nema fyrirliggjandi registry sanni fullnægjandi raunpunkt á þeirri leið. Hámark þrjár nýjar registry-færslur í þessari lotu; sýna source/vertex/hnit og mæld bil áður en veðursókn er tengd. Endurnýta id ef raunpunktur er þegar til.
4. Source2088 hefur aðeins z=0 í owner-pakkanum samkvæmt athugun. Ekki nota það til að velja „hæsta punkt“ eða fullyrða staðfesta hæð. Velja varðveittan innri vertex með rekjanlegri staðsetningu, t.d. nær miðri mældri chainage, og merkja sem leiðarpunkt á Hálfdáni, ekki mælistöð/hæsta skarð. `nativeZ:null` þar sem hæð er óþekkt. Enginn nýr punktapakki annars staðar á landinu.
5. Frá/Til-listi, sama-staðar-vörn, geometry/data-dispatch, frontend classification/identity/data-eligibility, option/geometryId-echo og draft/race/retry-flæði samræmd. Canonical sókn id-röðuð, display eftir ferðastefnu. Ógild/mismatched beiðni nær ekki upstream.
6. Aðeins raun on-route XY-punktar/IDBUTUR, Þröskulda/road68-varnir haldnar. Hálfdán-punktur má ekki leka inn á austari systurleið. Sami spátími fyrir alla punkta, nýjasta færð aðskilin, gagnaskortur/stale/notices skýr. Litlar nauðsynlegar IS/EN-viðbætur; ekki endurvinna samþykktar eldri síður.

## Prófun og STOP

Fyrst sanna raun end-to-end pör Bíldudalur↔Reykjavík,↔Akranes,↔Stykkishólmur og↔Þingeyri í báðar áttir, með báðum aðkomum áður en full matrix/UI er byggt. Nýja aðkoman má ekki taka með sér blindan krók eða tvítekna leggi við mót.

Matrix allra38átta og raunboðinna valkosta: endar/source/slices/stefnur, raunmót <=5mm, engar lykkjur/tvítalning, stysta default/100km, identity, IDBUTUR/punktar/gap. Sérpróf fyrir Tálknafjörð yfir100km-mörkum, Patreksfjörð innan marka og Hálfdán-punktaaðild. Ómælanlegum synthetic N-cut slice-mótum sleppt en ný gaffal-/svæðismót alltaf mæld.

Raunhandler/frontend-parity allra38; invalid/mismatch/óboðinn valkostur/sama staður. Merkt lat/lon/elevation/series eftircache-hit í báðum áttum/beiðnarröðum fyrir hring-/Akranespar og Snæfellsnespar. Markviss regression Þingeyrar56/Bolungarvíkur54/Súðavíkur52/Snæfellsness162 og J1 þar sem snert er á sameiginlegum kóða. Lint og build eftir frontend-breytingu, engin sjálfvirk exhaustive herferð.

Ein bounded raunvafralota með raunhandlerum og merktum upstream-stubbum: Bíldudalur↔Tálknafjörður og↔Reykjavík eða↔Stykkishólmur,360px IS/1280px EN, raunFrá/Til,víxlaenda,rétt valkosta-/punktaaðild,kort,veður/færð og tímasleði. Stubbar ekki kallaðir lifandi staðfesting.

Skrifa cc-report.md og eigin result-review ef Codex framkvæmir, uppfæra CURRENT og þekjuskrá með sannreyndum niðurstöðum/takmörkunum. DrivingAccess UNVERIFIED, planar lengdir ekki staðfest akstursfjarlægð. Engin ETA, öryggisskor, sjálfvirk hjáleið eða Free/Pro/scoring/greiðslubreyting. Stoppa þegar38áttaMVP virkar og relevant checks standast.

STOP ef varðveitt gögn duga ekki, ný mót fara yfir5mm eða þarf fleiri en þessa þrjá punkta/nýja öflun/dependency/routingstefnu utan ofangreindra tveggja aðkoma. Sýna nákvæma hindrun og einföldustu ákvörðun, ekki stækka sjálfkrafa. Reykhólar/Drangsnes ekki innleidd hér. Engin commit/stage/push/deploy/GitHub-skrif eða lokun #493.
