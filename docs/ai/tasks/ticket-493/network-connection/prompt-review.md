# #493 — Samtengja hring- og Vestfjarðanet fyrir Frá/Til

Ripley, 2026-12-03. Umferð 1. PROMPT_REVIEW — ekki framkvæmdarheimild. Jonesy yfirfer; ekkert approved prompt til enn.

## Eigandamarkmið og afmörkun

Eigandi áréttaði: allir 56 samþykktu staðirnir eiga að tengjast í Frá/Til, ekki aðeins sérvalin pör. Þessi lota tengir núverandi hring- og Vestfjarðanet með endurnýtanlegri samsetningu. Reykjavík ↔ Ísafjörður er sannprófunardæmi, ekki sérleið. Eldri takmörkun brúarlotunnar við Reykjavík ↔ Búðardal er víkkuð hér, eftir samþykki þessa prompts; aðrar eldri undanþágur stækka ekki sjálfkrafa.

Lota nær til allra 5 × 6 blandaðra para núverandi neta, báðar áttir (30 óröðuð pör / 60 áttir, þar af Reykjavík ↔ Búðardalur þegar til). Hringstaðir: reykjavik-raudavatn, selfoss, hella, egilsstadir, seydisfjordur. Vestfjarðastaðir: budardalur, flokalundur, isafjordur, holmavik, patreksfjordur, talknafjordur. Ekki búa til 30 handskrifaðar sérleiðir eða sjálfstæðar gagnasóknargreinar fyrir hvert par.

Þetta er áfangi að 56 staða markmiðinu, ekki lokun #493. Vík/Borgarnes eru nú fastir leiðaaðlagarar, ekki almennir hringendapunktar. Að breyta því, virkja Akureyri, Snæfellsnes eða aðra nýja endapunkta er næsti þekjupakki. Skrá þá áfram sem ólokna, ekki fullgerða vegna þessa PASS.

## Lesa og staðfesta fyrst

AGENTS.md, CLAUDE.md, docs/ai/README.md og CURRENT. Nýjasti #493 texti var lesinn 2026-12-03; landsþekjugátlisti setur samtengingu netanna fyrst og allir56 standa. Eigandaáhersla hér tekur af tvímæli um almenna tengingu.

Endurnýta sérstaklega:
- api/_lib/winterRoute/{bridgeRoute.js,geometryComposition.js,geometryDataset.js,westfjordsRegionDataset.js,westfjordsCombinedRegionDataset.js}.
- Núverandi ringOptionGeometry/ringNCutOption/ringOptionsRoute/ringCompletionRoute og Vestfjarða-resolvera/punktaskrár.
- api/winter-route-geometry.js og api/winter-route-data.js; src/pages/winterRoutePairClassification.js; src/lib/winterRouteGeometryResponse.js; WinterRoute.jsx, kort og parity-próf.
- docs/ai/tasks/ticket-493/{ring-westfjords-bridge,bridge-implementation,ring-option-limit}/, sérstaklega samþykktar Baulan-hnútasamsvaranir og Bröttubrekku-punkt.
- 56 staða listi í docs/ai/tasks/ticket-500/nationwide-owner-scope.md og eigandapakkaskrá í docs/ai/tasks/ticket-501/owner-packages-2026-11-19/manifest.json ef þarf að staðsetja varðveitta heimild. Pakki er ekki sjálfkrafa staðfest runtime-tenging.

## Framkvæmd eftir prompt-samþykki

1. **Minnsta raunpróf fyrst, offline.** Áður en API/UI er breytt, sannreyna raunverulega samsetningu Selfoss ↔ Ísafjörður með varðveittum runtime-gögnum og núverandi hjálpurum. Athuga gatnamót, stefnureglur, endapunkta og að leið fari ekki til Rauðavatns/Búðardals og aftur sömu vegleggi að óþörfu. Síðan ein bounded könnun á öllum60 áttum og raunverulega ólíkum hringvalkostum; vista stutta niðurstöðutöflu með lengdum, source/slice-aðild, veðurpunktum og nákvæmum hindrunum. Engin veituköll eða nýir rannsóknarinnviðir. Geometry-only niðurstaða sannar ekki fullt veður-/færðarflæði.
2. **Samsetja um raunveruleg gatnamót.** Hringleggur frá raunverulegum upphafsstað að Baulan/Norðurá, varðveitt brú og viðeigandi Vestfjarðaleggur að enda. Ekki samtengja heilar eldri notendaleiðir blindandi um Rauðavatn eða Búðardal ef það endurtekur jaðra. Nota núverandi stefnuforsendur; ekki óstefnt shortest-path sem staðgengil fyrir samþykkta átt. Halda tier2/tier0 aðskildum í composition og varðveita components/provenance, báða raunverulega Baulan-hnúta og fyrirvara. Enginn tier-samruni, snap, ný connector-lína eða breyting á endapunktum. Meta hvort combined-Westfjords-gögn innihaldi brúarlegginn; ekki gera ráð fyrir því.
3. **Leiðarval og lengdir.** Endurnýta gildandi <=100000 m reglu á heildarlengdum raunverulega ólíkra hringátta fyrir sömu enda. Sjálfgefið styttri; aðeins báðir kostir ef munur er innan marka. Eiginlegur sameiginlegur aðkomuleggur má vera í báðum kostum en enginn jaðar tvítekin innan sömu leiðar. Heiti/via lýsa raunleið, ekki fast Reykjavík-dæmi. Ekki krefjast tveggja kosta þar sem einn raunverulegur leggur er til. Engin breyting á eldri samþykktri hringreglu eða sjálfvirk hjáleið vegna lokunar.
4. **Punktar og færð.** Endurnýta fyrirliggjandi samþykktar punktaskrár, þar á meðal Bröttubrekku. Aðild úr raunverulegum source/slice-ranges og viðeigandi IDBUTUR-skilyrðum; nálægð eða coordinate-only union nægir ekki (ghost-point dæmi eru þegar þekkt). Röðun/chainage af heildarleið, tvítekningar eftir auðkenni fjarlægðar án þess að tapa punktum á leið. Ekki skálda ný hnit eða staðsetja punkt sjálfkrafa. Færðarkaflar eingöngu úr raunleið, réttar jaðarmerkingar, ókortlagt lengdarhlutfall og stærsta punktabil birt heiðarlega. Ekki fela gömul gögn eða raunverulegan gagnaskort.
5. **Einn sameiginlegur niðurstöðugrunnur.** Geometry og data nota sama resolver fyrir blönduð pör/valkosti. Deterministic identity tekur mið af enda, átt, kosti, component-gögnum, tengireglu og punktagrundvelli eftir núverandi mynstri. Frontend classification/validator og backend samræmast. Útgáfu-/geometry-mismatch hafnað; engin gömul gögn undir nýju vali. Cache endurnýtir upstream aðeins fyrir sama canonical hnit-/IDBUTUR-grunn; ekki óaðgreindur all-country bucket. Varðveita TTL/stale/single-flight, current-hour og framendans draft/race/retry samning.
6. **Afköst mæld, ekki gamalt tilbúið þak.** Telja punkta og þjónustuköll á lengstu boðnu samsetningu áður en wire-up lýkur. Fyrra hámark17/18 var mæling/afmörkun eldri gagna, ekki sjálfkrafa almenn runtime-vörn. Athuga raunveruleg mörk núverandi helpera og stærðarsamninga; aldrei klippa punkta hljóðlega. Ef núverandi sókn ræður ekki við nauðsynlega stærð, skrá nákvæma hindrun og minnstu breytingu áður en umfang er aukið.
7. **Sama UI-entrypoint.** Núverandi 11 netstaðir þegar í Frá/Til; ný samsetning nýtist öllum þeirra blönduðu pörum eftir staðfestingu. Enginn nýr hamur, sérvalin demo-leið eða ný síða. Kort/töflur/tilkynningar sýna valda leið, sami spátími alls staðar; nýjasta færð áfram aðskilin. Varðveita tímasleða, sameiginlegt IS/EN-val, farsímaframsetningu og eldri fixed-link meðhöndlun.

## Nauðsynleg sannprófun og afhending

- Offline raun-gagnapróf á öllum60 áttum og boðnum afbrigðum: endar/samfella, áttir, engin óþörf endurtekin jaðraferð, IDBUTUR og punktaaðild, enginn óheimilaður synthetic connector. Nákvæm coverage fyrir/eftir, þar á meðal núverandi brúarpar. Ekki harðkóða PASS-talningu án mælingar.
- Focused handler-/frontend-parity próf fyrir samsvörun geometry/data/classification. Prófa lengstu leið, víxlaða enda, valkost þar sem hann á við, malformed/mismatch, lokun og gagnaskort; engin upstream-sókn fyrir hafnað val. Stubbuð köll á raunhandlerum staðfesta fjölda kalla, reverse/cache-endurnýtingu og rétta staðsetningu gagnasvara.
- Regression á gömlu brú, hringpörum og Vestfjarðapörum. Litlar refactoring-breytingar má gera ef þær eru nauðsynlegar fyrir sameiginlega samsetningu; ekki almenn hreinsun á öllum resolverum.
- Ein afmörkuð vafralota á /winter-route með raunhandler-fixture og stubbuðu upstream: Reykjavík ↔ Ísafjörður og Selfoss ↔ Hólmavík eða annað ólíkt blandað par; 360px IS og1280px EN, kort opnað, víxlað val, spátími og gögn rétt. Gervi-UI-fixture eitt sannar ekki backend-stuðning. Vista fá skjáskot og stutta endurkeyranlega athugun. Óprófað áfram NOT_TESTED.
- Keyra snert focused próf, lint á breyttum skrám og build einu sinni. Engin almenn mutation/fullsuite-herferð eða CI-viðgerð utan umfangs.
- cc-report.md skráir hvað virkar, nákvæm gagnagöt, mæld þjónustuköll/punktahámark, breyttar skrár og þekju; áframhald allra56 sýnilegt. Uppfæra aðeins viðeigandi þekjuskrá með raunniðurstöðu. #493 opið.

## STOP og umfangsvernd

Ef varðveitt gögn duga ekki fyrir einhverja þessara60 átta: skrá nákvæman gagnalegg/punkt/samning sem vantar og stöðva háða innleiðingu áður en viðmótið lofar almennri tengingu. Ljúka gagnatöflu í sömu afmörkuðu könnun; ekki búa til nýja rannsóknarlúppu eða afhenda sérvalin pör sem fullgerða net-tengingu. Eigandi ákveður nauðsynlegt viðbótarumfang. Raunveruleg staða má vera PARTIAL, en lotan fær ekki fullnaðar-PASS ef heimiluð samtenging er ólokin.

Engar nýjar gagnaveitur, netrannsókn, lyklar, dependencies, nýir endapunktar/hnit, nýjar ferjur/F-vegir eða almenn router-arkitektúr. Núverandi drivingAccess UNVERIFIED og MVP-stefnuforsendur heiðarlega merktar. Engin ETA, brottfararráðlegging, áhættuskorun, breyting Free/Pro eða klipping sameiginlegra forecast-inputa. Optional polish er ekki blocker. Þriðja review-umferð sama afhendingarhluta þarf eigandaákvörðun samkvæmt README.

CURRENT: READY_FOR_CC → CC_IN_PROGRESS → CC_COMPLETE eftir samþykkt prompt; CC stoppar fyrir Jonesy/Ripley. Enginn commit/push/deploy eða GitHub-skrif/lokun. Þetta skjal er eingöngu review-efni.

## Jonesy-review — umferð 1

Bíður Jonesy. Meta sérstaklega hvort sameiginleg Baulan-samsetning og varðveittur punktagrunnur geti staðið undir öllum blönduðum pörum án óþarfrar hjáleiðar, og hvort 100 km regla sé rétt skilgreind fyrir þeirra hringhluta. Engin innleiðing í review.

---

## Jonesy review — umferð 1 (2026-12-03)

**Niðurstaða: REVISE LÍTIÐ — ekki tilbúið sem approved-prompt fyrr en V1 (eigandaákvörðun) og V2–V7 eru felld inn.** Meginhugmyndin er rétt og framkvæmanleg: ein endurnýtanleg samsetning (hringleggur → Baulan → Vestfjarðaleggur) tengir öll 30 pör / 60 áttir **á gögnunum sem eru þegar til**, `westfjords-region-combined.json` inniheldur brúarlegginn, og engin ný hnit, gagnaveita eða connector er nauðsynleg. En prompt gerir ráð fyrir **einu** gatnamóti og spyr ekki um annað sem gögnin hafa: **Hrútafjörður/Staðarskáli**. Það breytir svarinu við spurningunni sem Ripley bað sérstaklega um („án óþarfrar hjáleiðar“) og við spurninguna um 100 km regluna.

**Merking.**
*Sandbox (mitt, offline, engin veituköll, ekkert skrifað í repo):* las prompt, `bridgeRoute.js`, bridge-implementation `cc-report.md`, geometry-composition og öll gagnasöfn sem prompt nefnir; mældi með raunverulegum `composeGeometryPath`, `composeSouthViaNCut`/`composeNorthViaNCut` (óbreyttum) og `westfjords-region-combined.json` — **allar tölur hér að neðan eru mælingar mínar í planar EPSG:3057, tier 2 hringur (stefnuháð N-skurðarsamsetning) + tier 0 Vestfirðir (óstefnt, eins og öll núverandi Vestfjarðapör)**. Baulan = síðasti hornpunktur `2753`; Hrútafjörður = `3828` vertex 0.
*Ekki gert af mér:* engin keyrsla á tillögðum kóða (hann er ekki til), engin punkta-/færðarsvör, engin skjámynd, engin akstursvegalengd; `drivingAccess` er UNVERIFIED.

### Staðfest hjá mér
1. **Samsetning virkar á öllum 30 pörum** með Baulan: hringleggur til Baulan er `geometry_only` fyrir öll fimm hringstaðina, og Vestfjarðaleggur frá `3544` vertex 0 til allra sex staða (með núverandi samþykktu tier-0 tengjum `-4`/`-5`, sjá V5).
2. **Combined-gögn innihalda brúarlegginn:** `3544`/`3590`/`2649`/… eru í `westfjords-region-combined.json`; Baulan→Búðardalur þar er **sama `geometryId` og sömu sneiðar** og í `region-1-60-budardalur` (42 155,203 m). Hins vegar er `regionVersion` ólíkt (combined `b93e0334…` vs region `1db44672…`), svo hvaða dataset þessi lota notar ræður identity (V3).
3. **Dæmin úr prompt:** Selfoss→Ísafjörður = 146 024 (hringur) + 302 248 (Vestfirðir) = 448,3 km; Reykjavík→Ísafjörður = 100 925 + 302 248 = 403,2 km; Selfoss→Hólmavík = 266,9 km. Engin endurtekin jaðraferð um Rauðavatn/Búðardal á þessum leiðum.
4. **Tier-0 gögn tengja tvö hring-gatnamót, ekki eitt.** Auk Baulan (`3544` v0 = `2753` endi = `3103` upphaf, 2,5 mm) er `1796` vertex 0 (Hringvegur/vegur 68, Hrútafjörður) = `1481` vertex 2 = `3828` vertex 0 í tier 2 (bil **0,002 m**). Það er skráð sem „`junction`“ í `westfjords-region-1-68-holmavik.json` en **aldrei samþykkt sem brú** — `ring-westfjords-bridge` og `bridge-implementation` fjalla aðeins um Baulan.

### Mælingar — Baulan-eingöngu vs. með Hrútafirði (km, heildarlengd hringleggur + Vestfjarðaleggur)
Hringleggur til Baulan (styttri hringátt): Rauðavatn 100,9 · Selfoss 146,0 · Hella 181,7 · Egilsstaðir 514,4 (um N) · Seyðisfjörður 538,6 (um N). Til Hrútafjarðar: Rauðavatn 151,4 · Selfoss 196,5 · Hella 232,1 · Egilsstaðir 464,0 · Seyðisfjörður 488,1. Vestfjarðaleggur frá Baulan: Búðardalur 42,2 · Flókalundur 214,6 · Ísafjörður 302,2 · Hólmavík 120,9 · Patreksfjörður 276,0 · Tálknafjörður 290,4; frá Hrútafirði: 177,3 · 253,5 · 332,2 · 110,1 · 314,9 · 329,3.

| Hringstaður ↔ Vestfjarðastaður | Um Baulan | Um Hrútafjörð | Hrútafjörður − Baulan |
|---|---|---|---|
| Rauðavatn/Selfoss/Hella ↔ Búðardalur | 143,1 / 188,2 / 223,8 | 328,7 / 373,8 / 409,5 | +185,6 |
| Rauðavatn/Selfoss/Hella ↔ Hólmavík | 221,8 / 266,9 / 302,5 | 261,5 / 306,6 / 342,2 | +39,7 |
| Rauðavatn/Selfoss/Hella ↔ Ísafjörður | 403,2 / 448,3 / 483,9 | 483,6 / 528,7 / 564,3 | +80,4 |
| Rauðavatn/Selfoss/Hella ↔ Flókalundur, Patreksfjörður, Tálknafjörður | t.d. 315,6 / 377,0 / 391,3 (Rvk) | t.d. 404,9 / 466,3 / 480,7 | +89,4 |
| Egilsstaðir/Seyðisfjörður ↔ Búðardalur | 556,6 / 580,7 | 641,3 / 665,4 | +84,7 |
| **Egilsstaðir/Seyðisfjörður ↔ Hólmavík** | 635,3 / 659,4 | **574,0 / 598,2** | **−61,2** |
| **Egilsstaðir/Seyðisfjörður ↔ Ísafjörður** | 816,7 / 840,8 | **796,2 / 820,3** | **−20,5** |
| **Egilsstaðir/Seyðisfjörður ↔ Flókalundur, Patreksfjörður, Tálknafjörður** | 729,1 / 753,2 (Flók.) o.s.frv. | **717,5 / 741,6** o.s.frv. | **−11,6** |

Tvær afleiðingar:
- **Baulan-eingöngu gefur ekki stystu leið á 10 pörum / 20 áttum** (Egilsstaðir og Seyðisfjörður ↔ Flókalundur, Ísafjörður, Hólmavík, Patreksfjörður, Tálknafjörður): leiðin fer framhjá Hrútafirði, suður yfir Holtavörðuheiði að Baulan, vestur um Bröttubrekku og aftur norður að Þröskuldum. Hjáleiðin er 11,6–61,2 km. Hún endurtekur ekki jaðra (ég mældi það ekki sem brot), en hún er nákvæmlega „óþörf hjáleið“ í orðum prompt.
- **100 km reglan á hringáttum er tóm fyrir Baulan:** munur styttri/lengri hringáttar til Baulan er Rauðavatn 1 079 km, Selfoss 989 km, Hella 918 km, Egilsstaðir/Seyðisfjörður 252 km. **Á öllum 30 pörum er því aðeins ein hringátt boðin** (sú styttri). Vestfjarðaleggurinn er sameiginlegur og fellur úr samanburðinum, svo regla á heildarlengdum er stærðfræðilega sú sama og á hringleggnum einum — hún er rétt skilgreind, en hún býr hvergi til „valkost“. Raunverulegu valkostirnir í gögnunum eru **gatnamótin tvö**: ef Hrútafjörður væri leyfður væru tvær leiðir innan 100 km á **27 af 30 pörum** (allt nema Rauðavatn/Selfoss/Hella ↔ Búðardalur).

### Bindandi viðbætur (V1–V7)

**V1 — Eigandaákvörðun um Hrútafjörð áður en approved-prompt er gefið út.** Þrjár leiðir, hver með kostnaði: **(A)** Baulan-eingöngu: ein leið á par, engin ný hnútasamsvörun, enginn valkosta-UI; PARTIAL með skráðum 20 áttum sem eru ekki stysta gagnastudda leið (tafla að ofan) — mælt með sem fyrsta pakka. **(B)** Báðar gatnamót, `option` = leið um Baulan eða Hrútafjörð, 100 km regla á þeirri víddinni: rétt svar við „án óþarfrar hjáleiðar“, en þá þarf samþykkta nýja hnútasamsvörun (0,002 m, `1796`v0 ↔ `3828`v0/`1481`v2), ný option-auðkenni (ekki `south`/`north`), valtakka-UI á 27 pörum og punktalista fyrir seinni leiðina — það er stærri lota en prompt lýsir. **(C)** Baulan núna og Hrútafjörður sem skráður næsti pakki. Prompt má ekki segja „án óþarfrar hjáleiðar“ ef (A)/(C) eru valdar; þá á það að segja nákvæmlega hvaða 20 áttir eru ekki stysta leið. Ég tek ekki afstöðu fyrir eiganda; mín tillaga er (A)/(C) með töfluna vistaða sem mælingu.

**V2 — Stefnuforsendur: skilgreina nákvæmlega hvað „nota núverandi stefnuforsendur“ þýðir.** Vestfjarðahlið hefur enga samþykkta stefnureglu (öll núverandi pör þar eru óstefnt; núverandi brú notar aldrei `mode:"directed"`). Hringleggur hefur stefnuháð N-skurðarsamsetningu. Skrifið: hringleggur **stefnuháður** (`X→Baulan` og `Baulan→X` samsettar sérstaklega, ekki `reverseGeometryPath`), Vestfjarðaleggur **óstefnt** og merktur UNVERIFIED. Annars er til dæmis „ekki óstefnt shortest-path“ ómögulegt að uppfylla fyrir Vestfjarðahlutann.

**V3 — Núverandi brúarpar og identity.** Núverandi `reykjavik-raudavatn↔budardalur` er **óstefnt** á tier 2 (143 042,968 m, `bridgeVersion`, `regionVersion` úr `region-1-60`). Ný samsetning gefur 143 080 m (stefnuháð; Rauðavatn→Baulan 100 925 m vs 100 888 m) og annað `regionVersion` ef combined-gögn eru notuð. Prompt þarf að velja berum orðum: **halda núverandi grein byte-fyrir-byte** (mælt með, eins og umferð 3 í ring-option-limit; skrá 37 m mismuninn sem þekktan) **eða** flytja hana með S5-töflu (fyrir/eftir `geometryId`/`lengthM`/`bridgeVersion`/`regionVersion`) og uppfæra sögulegu prófin. „Nákvæm coverage fyrir/eftir“ nær ekki til þessa ákvörðunar án hennar.

**V4 — Punktaaðild: skilgreina regluna.** „Nálægð eða coordinate-only union nægir ekki“ er ekki nóg: núverandi brúarresolver notar *bókstaflega hnitanærveru á samsettri leið*, sem er rétt aðferð fyrir eina leið. Krafan á að vera: punktur er með **þá og því aðeins** að `(sourceId, vertexIndex)` hans liggi innan raunverulegs sneiðabils samsettrar leiðar (sama regla og T2 í ring-option-limit), röðun eftir chainage heildarleiðar, tvítekningar eftir id fjarlægðar. Endurnota frystu skrárnar (hring 33 + brú 5 + Vestfjarða-completion/batch/Búðardalur–Hólmavík), ekki ný hnit.

**V5 — Heimilaðir tengibútar skráðir.** „Enginn óheimilaður synthetic connector“ þarf lista yfir leyfða: hring `-1` (suður), `-2`/`-3` (Hádegismóar, þarf á norðurátt frá Egilsstöðum/Seyðisfirði), tier 0 `-4`/`-5` (áætlaðir; notaðir á leiðum til **Flókalundar, Ísafjarðar, Patreksfjarðar og Tálknafjarðar** — **án þeirra** er Patreksfjörður `disconnected_graph` frá báðum gatnamótum). `estimatedConnectorLengthM` og tilkynning þeirra verða að birtast áfram; ný tengiregla `-6` er ekki leyfð.

**V6 — Punktafjöldi og sókn.** Mæling mín (±2 á þessu stigi): lengsta samsetning er Seyðisfjörður→Ísafjörður/Tálknafjörður ≈ **24 punktar** (15 hringpunktar með Seyðisfjarðargrein, Bröttubrekka, 8 Vestfjarðapunktar) á móti fyrra hámarki 17/18. Í kóðanum er **engin takmörkun**: `forecastFetch.js` setur öll `lat`/`lon` í eina GET-slóð; hvort upstream ræður við stærðina var ekki mælt (engin veituköll). Prompt á að krefjast mældrar punkta- og slóðarlengdar áður en wire-up klárast, og STOP ef sóknin þolir það ekki — **aldrei klippa punkta**.

**V7 — Prófin.** (a) Mælt coverage-tafla á öllum 60 áttum (hringleggur, Vestfjarðaleggur, heildarlengd, boðnar leiðir, punktar, tengibútar) vistuð sem evidence-skrá; engin harðkóðuð PASS-tala. (b) Raunhandler-samanburður geometry↔data fyrir allar 60 áttir, ekki aðeins dæmin. (c) Hafnað val: `400` án upstream-kalls (óbreytt). (d) Parity-prófin telja studdar áttir (54 af 156 samkvæmt bridge-lotu; ég endurmældi það ekki) — nýja talan á að koma úr mælingu, ekki úr prompti. (e) Vafralotan: **Egilsstaðir→Hólmavík eða Ísafjörður** er betra annað dæmi en Selfoss→Hólmavík, því það er par þar sem V1 skiptir máli (og sýnir norðurhringátt, Holtavörðuheiði og Bröttubrekku í sömu leið).

### Svör við spurningum Ripley
- *Getur sameiginleg Baulan-samsetning og punktagrunnur staðið undir öllum blönduðum pörum?* **Já tæknilega (30/30 tengjast, engin ný gögn), en ekki án óþarfrar hjáleiðar á 10 pörum / 20 áttum** (Egilsstaðir/Seyðisfjörður ↔ fimm Vestfjarðastaðir, 11,6–61,2 km). Hrútafjörður-gatnamótin þarf að ákveða (V1).
- *Er 100 km reglan rétt skilgreind fyrir hringhlutana?* **Já, stærðfræðilega rétt og í samræmi við fyrri lotu** (sameiginlegur Vestfjarðaleggur fellur úr) — en hún býður **enga** tvo kosti á neinu pari með Baulan-eingöngu. Prompt má því ekki lofa valkostum „þar sem hann á við“ sem eðlilegri niðurstöðu; það á að standa að mæling sýndi 0 pör með tvo kosti.

### Mörk
Planar tier-2/tier-0 lengdir, ekki akstursvegalengdir; `drivingAccess` UNVERIFIED; Vestfjarðahlið óstefnt. Ég prófaði ekki punkta-/færðarsvör, vafra eða upstream-takmörk og skoðaði ekki `winter-route-data.js`/framenda-kóða í smáatriðum; punktatalan í V6 er mat. Þetta er review á prompt, ekki framkvæmd; engin keyrsla á CC-kóða. Ekkert commit/push/GitHub frá mér; engin veituköll; ekkert leyndarmál prentað. #493 opið. Þriðja review-umferð á sama afhendingarhluta þarf eigandaákvörðun samkvæmt README.

## Ripley — afgreiðsla yfirferðar 2026-12-03

Jonesy REVISE tekið til greina. Engin approved-prompt útgáfa eða READY_FOR_CC fyrr en V1 er afgreitt. Niðurstöður sandbox og lengdir hér að ofan eru eignaðar Jonesy, ekki sjálfstætt endurmældar af Ripley.

V2–V7 eru felld inn sem eftirfarandi bindandi leiðréttingar á næsta prompti; þær ganga framar ósamræmanlegum texta frumdraga:

1. Hringleggur er samsettur stefnuháð sérstaklega í hvora átt, ekki fenginn með viðsnúningi framleiðar. Vestfjarðaleggur notar núverandi óstefnda samsetningu og drivingAccess UNVERIFIED; engin ný heimild um akstursstefnu.
2. Núverandi Reykjavík(Rauðavatn)↔Búðardalur grein helst óbreytt, með sínum identity-, regionVersion-, lengdar- og cache-samningi. Nýr sameiginlegur resolver nýtist öðrum blönduðum pörum. Skrá ~37m mun á eldri óstefndri brú og stefnuháðu samanburðarviðmiði, ekki breyta sögulegum niðurstöðum eða fela mismun. Nákvæm fyrir/eftir regression heldur þessari undanþágu sýnilegri.
3. Ný punktaaðild krefst (sourceId,vertexIndex) innan raunverulegs sneiðabils; gildandi sérskilyrði svo sem IDBUTUR fyrir Þröskulda haldast. Röð eftir chainage og afrit fjarlægð eftir id. Endurnýta frysta punkta; ekki ný hnit.
4. Leyfðir núverandi tengibútar: hring -1/-2/-3 og tier0 -4/-5, aðeins með sínum fyrirliggjandi reglum og uppruna. estimatedConnectorLengthM og tilheyrandi fyrirvarar haldast. Enginn nýr -6 eða snap.
5. Mæla raunverulegan punktafjölda og myndaða forecast-GET slóð fyrir lengstu boðnu leið; ~24 punktar er óstaðfest mat Jonesy. Stubbun sannar beiðnissamning, ekki að raunveita taki við stærðinni. Ef varðveitt raunpróf duga ekki til þeirrar fullyrðingar skal skrá það og stöðva háða fullnaðarfullyrðingu; ný veitukallsheimild fæst ekki sjálfkrafa með þessum texta. Aldrei klippa punkta.
6. Vista raunmælda 60-átta coverage-töflu og bera raunhandler geometry/data saman á öllum áttum og boðnum afbrigðum; hafnað val 400 án upstream-kalls. Parity-tölur mældar fyrir/eftir, ekki áætlaðar út frá gömlum athugasemdum. Annað vafradæmi Egilsstaðir→Hólmavík eða Ísafjörður, auk Reykjavík↔Ísafjarðar.

**V1 bíður eiganda.** Baulan-eingöngu tengir staðina en er samkvæmt Jonesy 11,6–61,2km lengri en leið um fyrirliggjandi Hrútafjarðargatnamót á20áttum. Innleiðing þess ein og sér getur því aðeins verið merkt afmarkað PARTIAL, án loforðs um stystu gagnastuddu leið. Ripley leggur fyrir eiganda val á (B) báðum gatnamótum núna eða (C) Baulan núna með skráðu Hrútafjarðarframhaldi. B krefst samþykktar á nýrri hnútasamsvörun og leiðarvalkostum; hún er ekki heimiluð af almennu framhaldi einu saman. Markmið allra56 helst óbreytt hvor leið sem er valin. V1 þarf að samræma við undanþágu eldra brúarpars áður en approved-prompt er gefið út.

## Ripley — umferð 2, bæði gatnamót samþykkt af eiganda (2026-12-03)

Eigandi svaraði „Samþykkt“ við tillögu Ripley um **bæði Baulan og Hrútafjörð núna**, styttri leið sjálfgefin og hinn kosturinn innan100km. V1(B) er því samþykkt umfang. Þetta er ekki Jonesy-samþykki á framkvæmdarprompti; síðasta tæknilega niðurstaða var REVISE. Umferð2 fer til Jonesy, ekki beint til CC.

Gildandi drög eru frumdrög með V2–V7 leiðréttingum Ripley hér að framan og eftirfarandi B-viðbótum. Þessi kafli gengur framar eldri Baulan-eingöngu texta og „V1 bíður“ skráningu; eldri kaflar varðveita söguna.

### B1 — Tvær afmarkaðar hnútasamsvaranir

Nota núverandi Baulan-samsvörun og nýja eigandaheimilaða samsvörun Hrútafjarðar/Staðarskála: tier0 source1796 vertex0 ↔ tier2 source3828 vertex0 / source1481 vertex2. Fyrsta offline-próf endurmælir raunhnit, innbyrðis samsvörun hringhnútanna, bil milli tiers (~0,002m skv. Jonesy) og að báðar hliðar tengist raunleiðum. Varðveita literal vertices, sér composition-köll og provenance hvers tiers, ekkert snap/sameining eða ný lína yfir bilið. Stöðug junction-regla/útgáfa nefnir valda source/vertex-samsvörun. Ósamræmi í varðveittum hnitum eða tengingu → STOP með mældri ástæðu, ekki ný tolerance-regla. Þetta samþykki heimilar ekki önnur gatnamót.

### B2 — Almennt val á milli leiða um þessi gatnamót

Fyrir hvert af30 blönduðu pörunum og hvora ferðastefnu, reikna tvær fullar raunleiðir: um Baulan og um Hrútafjörð. Hringleggur er stefnuháður í hvora átt, Vestfjarðaleggur óstefndur samkvæmt V2. Innan hvers gatnamóts endurnýta gildandi hringáttasamsetningu og velja styttri gildan hringlegg; ef lengri hringleggur gæti sjálfur verið innan100km frá stystu heildarleið skal skrá það áður en valkostum er fækkað. Jonesy mældi enga slíka Baulan-hringvalkosti; ekki alhæfa mælinguna um Hrútafjörð án athugunar. Enginn nýr almennur valkostarouter eða fjórir sjálfvirkir UI-kostir í þessari lotu; ef gögn kalla á það er nákvæm vöruspurning skráð áður en umfang vex.

Nota gildandi <=100000m samanburð á **heildarlengdum** leiðanna milli sömu enda, óafrúnnað. Styttri sjálfgefin; lengri aðeins innan marka. Nákvæmlega100km heimilt. Aldrei merkja styttri öruggari eða betri. Mæla allar60 áttir og raunalternatívur; Jonesy27af30 með tvo kosti er viðmið til samanburðar, ekki harðkóðað samþykktarskilyrði. Enginn jaðar endurtekinn innan sömu leiðar, eðlileg sameiginleg aðkoma má vera í báðum. Lengd/samfella er enn líkanforsenda, ekki opinber akstursheimild.

### B3 — Identity og UI fyrir nýju leiðarvalkostina

Ný stöðug option-auðkenni `via-baulan` og `via-hrutafjordur` fyrir þessi blönduðu pör; þau eru ekki `south`/`north`. IS/EN heiti lýsa raunverulegri aðkomu, t.d. „Um Bröttubrekku“ / „Via Bröttubrekka“ og „Um Hrútafjörð“ / „Via Hrútafjörður“, með viðeigandi raunmillistöðum þar sem núverandi UI sýnir via. Endurnýta núverandi valtakka, ekkert nýtt hamaval. Ekki breyta merkingu south/north á eldri hringpörum. Geometry/data-resolver, API-validation, frontend identity/classification og cache taka valda gatnamótaleið skýrt með; mismunandi kostir mega ekki deila svari nema raunverulegur canonical upstream-punktagrunnur sé sá sami. Svar/lengd/tilkynningar/kort eiga öll við valinn kost.

Ógildur eða nú útilokaður kostur úr eldri tengli fær skýra höfnun/endurheimtaraðgerð samkvæmt núverandi mynstri; ekki þögul skipting og ekki upstream-kall fyrir hafnað data-val. Sameiginlegt tímaval og nýjasta færð halda fyrri merkingu. Þýðingar fara í i18n.

### B4 — Eldra brúarpar varðveitt án mótsagnar

Reykjavík(Rauðavatn)↔Búðardalur helst í sinni eldri grein með óbreyttu svar- og cache-sniði, identity og lengd. Báðar nýju leiðirnar eru samt mældar fyrir þetta par í samanburðartöflunni. Jonesy mældi Hrútafjarðarkost ~185,6km lengri; hann er því ekki boðinn og enginn nýr valtakki þarf þar. Skrá óstefnda eldri brúarundantekningu og ~37m mun við nýtt stefnuháð viðmið. Ef endurmæling sýnir að Hrútafjarðarkostur á þessu pari sé innan100km eða eldri svarvarðveisla hindrar nauðsynlega virkni, STOP með nákvæmri mótsögn; ekki flytja gamla parið hljóðlega. Öll önnur blönduð pör nota sameiginlega samsetningu með báðum gatnamótum.

### B5 — Gögn, próf og afköst beggja leiða

V4–V7 gilda um **hvorn kost**, ekki aðeins sjálfgefinn: nákvæm source/vertex/slice-aðild punkta, viðeigandi IDBUTUR-sérreglur, rétt röð og bil, leyfðir -1..-5 tengibútar með sýnilegri áætlaðri lengd, engir nýir punktar/connectorar. Sannreyna að núverandi punktaskrár dugi einnig um Hrútafjörð; ekki fylla með nálægum punktum af hinni leiðinni.

Evidence-tafla sýnir60 áttir × alla reiknaða kosti með komponentum, heildarlengd, valástæðu/default, version/identity, raunpunktum/IDBUTUR, stærsta bili og tengibútum. Raunhandler geometry/data-samsvörun fyrir alla **boðna** kosti; útilokaðir kostir sérstaklega prófaðir án upstream-sóknar. Prófa100km-mörk sjálfstætt og mismatch á milli gatnamótakosta. Lengsta **boðna** leið ræður sóknarstærðarathugun; skrá hnitafjölda og slóðarlengd án lykils. Engin ný veitukallsheimild hér; ef ný raunveitustærðarstaðfesting er nauðsynleg þarf afmarkaða beiðni með nákvæmum kallafjölda, ekki umfangsmikla rannsókn. Stubbun er merkt sem slík, ekki raunveitu-PASS.

Vafralotan notar Reykjavík↔Ísafjörð og Egilsstaðir↔Hólmavík eða Ísafjörð, með báðum gatnamótakostum þar sem boðnir: styttri sjálfgefin, víxlun, kort/listi/tímasleði rétt, 360 IS og1280 EN. Hin samþykkta hringáttalota helst óbreytt. Allir56 áfram heildarmarkmið; #493 lokast ekki við þessa samtengingu.

### Handoff

V2–V7 og B1–B5 eru næsta afmarkaða prompt fyrir Jonesy-review umferð2. Engin approved-prompt-skrá enn, CURRENT áfram PROMPT_REVIEW. Engin kóða-, net-, git- eða GitHub-aðgerð. Eftir Jonesy APPROVED verður samræmt sjálfstætt approved-prompt búið til og CURRENT sett READY_FOR_CC; ekki framkvæma sögulega review-kafla sem fyrirmæli.

---

## Jonesy review — umferð 2 (2026-12-03)

**Niðurstaða: ACCEPT_WITH_NOTES.** Ripley má gefa út sjálfstætt `approved-prompt` (V1(B) er samþykkt umfang eiganda og V2–V7 + B1–B5 standast mælingar mínar) **að því gefnu að D1 sé staðfest í einni setningu af Ripley/eiganda** og D2–D7 séu felld inn sem bindandi texti. D1 er ný mæling sem hvorki ég né Ripley sáum í umferð 1: Hrútafjarðarleiðin hefur 129–187 km bil án veðurpunkts í núverandi frystum punktaskrám, og hún er **sjálfgefin** á 20 áttum. Annað er nákvæmni, ekki ný stefna.

**Merking.**
*Sandbox (mitt, offline, engin veituköll, ekkert skrifað í repo):* mældi **allar 60 áttir × bæði gatnamót × hringleggur stefnuháður í hvora átt** (`X→gatnamót` og `gatnamót→X` samsett sérstaklega með óbreyttu `composeSouthViaNCut`/`composeNorthViaNCut`, Vestfjarðaleggur óstefndur á `westfjords-region-combined.json` með tengjum `-4`/`-5`); reiknaði punktaaðild með regluna `(sourceId, vertexIndex)` innan sneiðabils yfir sameinuð frystu registry (hring 33, brú, Búðardalur–Hólmavík, batch, completion); taldi endurtekna jaðra á hverri leið. Staðfesti mælinguna á núverandi brú sem viðmið: mín aðferð gefur **5 punkta og 64,4 km stærsta bil** fyrir Rauðavatn↔Búðardal, nákvæmlega sömu tölur og CC skráði í bridge-lotunni.
*Ekki gert af mér:* engin keyrsla á kóða sem er ekki til; engin veður-/færðarsvör eða upstream-sókn; engin akstursvegalengd (`drivingAccess` UNVERIFIED); ég skoðaði ekki framenda-/handler-kóða í smáatriðum nema þar sem tilgreint.

### Staðfest hjá mér (VERIFIED)
1. **Valkostir (B2):** **54 áttir bjóða tvo kosti, 6 einn** — nákvæmlega Rauðavatn/Selfoss/Hella ↔ Búðardalur (Hrútafjörður 185,6 km lengri). Mesti mismunur á boðnum pörum er **89,35 km**, næst 100 km mörkunum **10,6 km** — stefnuháðar/óstefndar forsendur snúa engu boði. Sjálfgefið er Baulan á 40 áttum og Hrútafjörður á 20 (Egilsstaðir/Seyðisfjörður ↔ Flókalundur, Ísafjörður, Hólmavík, Patreksfjörður, Tálknafjörður; mismunur 11,6/20,5/61,2 km). Munur milli átta (út/til baka) á sömu leið er ≤174 m.
2. **„Ekki alhæfa um Hrútafjörð“ (B2):** ég athugaði það. Lengri hringátt innan gatnamóts er **aldrei** nálægt: lágmarksmunur styttri/lengri hringáttar er **252,2 km til Baulan** og **353,2 km til Hrútafjarðar** á öllum 60 áttum (frá 252 km til 1 079 km). Engin lengri hringátt er því innan 100 km af stystu heildarleið — engir „fjórir kostir“, engin skráning þarf.
3. **Engir endurteknir jaðrar:** **0 endurteknir (sourceId, jaðar)** á öllum **120** reiknuðum leiðum (60 áttir × 2 gatnamót). Sameiginleg aðkoma milli kostanna er aðeins Vestfjarðarhlutinn frá Þröskuldum — eðlileg eins og B2 leyfir.
4. **B1 hnútasamsvörun stenst, með einni skráningu:** `3828` vertex 0 = `1481` vertex 2 = `1796` (tier 0) vertex 0 í x/y; bilið tier0↔tier2 er **2,0 mm** (`y` 517951,9698 vs 517951,9678). **z-gildin eru ekki öll jöfn:** tier 0 `1796`v0 og tier 2 `3828`v0 = 4,585 m en `1481`v2 = 4,010 m (0,575 m). Planar samsetning notar ekki z, svo þetta breytir engu í lengd, en B1-prófið á að **skrá** það sem mælda staðreynd (engin tolerance-regla, ekkert snap).
5. **B4 stenst:** Rauðavatn↔Búðardalur Hrútafjörður = 328,7 km vs 143,1 km → ekki boðið, eldri greinin helst. Stefnuháð viðmið 143 080 m vs eldri 143 043 m (≈37 m) eins og skráð.
6. **Tengibútar (V5/B5):** á 120 leiðunum koma fyrir `-1`, `-2`, `-3`, `-4`, `-5` og enginn annar. `-2`/`-3` (Hádegismóar, áætlaðir) birtast á leiðum **til baka á Rauðavatn** — `estimatedConnectorLengthM` og fyrirvari verða því að birtast þar; `-4`/`-5` á leiðum til Flókalundar, Ísafjarðar, Patreksfjarðar og Tálknafjarðar (Patreksfjörður er `disconnected_graph` án þeirra).
7. **Punktafjöldi:** hámark **23** (Seyðisfjörður→Ísafjörður/Tálknafjörður um Baulan), **20** um Hrútafjörð, á móti fyrra hámarki 17/18. (Fyrra mat mitt „~24“ var ±2; mælt gildi gildir.) Ég reiknaði ekki slóðarlengd; 23 pör af lengdar-/breiddargráðum eru stutt í samanburði við venjulegar slóðir en upstream-þol er óstaðfest (engin veituköll).

### D1 — Hrútafjarðarleiðin er sjálfgefin með þynnri punktaþekju (þarf staðfestingu áður en approved-prompt er gefið út)
Stærsta bil án punkts (km): **Baulan 64–84 km** (núverandi brúarpar 64,4) en **Hrútafjörður 129–187 km** (t.d. Egilsstaðir→Hólmavík 160 km, →Ísafjörður 187 km, Rauðavatn→Ísafjörður 155 km). Ástæða: núverandi skrár hafa enga punkta á Hrútafjörður–Hólmavík-kaflanum (Egilsstaðir→Hólmavík um Hrútafjörð endar á `gljufura-route` → `holmavik-route`). Þar sem prompt bannar nýja punkta þýðir þetta að **á 20 áttum verður sjálfgefna (styttri) leiðin sú með verstu veðurþekju** (Baulan-valkosturinn hefur 79–84 km bil). Þetta er leyfilegt samkvæmt reglunni „styttri sjálfgefin, aldrei merkja öruggari“ og stærsta bil birtist heiðarlega í viðmótinu — en það er vöruákvörðun, ekki tæknileg. **Krafa:** Ripley/eigandi staðfesti í einni setningu að (i) styttri leið sé sjálfgefin þrátt fyrir þynnri þekju og bilið sé birt fyrir **valda** leið (ekki blandað), og að (ii) tillaga um nýjan Hrútafjarðar-/Strandapunkt (með eigandasamþykktum hnitum eins og Bröttubrekku) sé skráð sem næsta aðgerð, **ekki** gerð í þessari lotu. Ef eigandi vill frekar engan sjálfgefinn Hrútafjörð án punkts er það ný ákvörðun og promptið breytist.

### Bindandi viðbætur (D2–D7)
**D2 — Hringlegg-fallið tekur nú aðeins staðaauðkenni.** `composeSouthViaNCut`/`composeNorthViaNCut` lesa `dataset.endpoints[placeId]`; Baulan/Hrútafjörður eru ekki staðir. Leyfð lítil, **viðbótar** breyting: yfirhleðsla/hjálparfall sem tekur hráan punkt `{x,y}` án þess að breyta `dataset.endpoints` eða úttaki núverandi kalla. Regression: allar **20** hringáttir (geometryId/lengthM/slices) og `ringNCutOption.test.js` (11) + `ringOptionEdgeOverlap.test.js` (8) óbreytt, byte-fyrir-byte fyrir/eftir. Fyrri lotur bönnuðu að breyta `ringNCutOption.js`; þessi lota má það aðeins á þennan hátt.

**D3 — Identity/valmatrix skrifuð út.** (a) Pör með tvo kosti: `selectedOption` ∈ {`via-baulan`,`via-hrutafjordur`}, `options[]` lengd 2. (b) **Selfoss↔Búðardalur og Hella↔Búðardalur (4 áttir)**: aðeins `via-baulan` boðið — sama „option“-sjálfsmynd með `options[]` lengd 1 og engan valtakka (eins og south-only pörin í ring-option-limit), ekki ný gerð. (c) Rauðavatn↔Búðardalur: eldri „bridge“-greinin, **`option` hunsað eins og í dag** (ég mæli með því; höfnun þar breytir eldri handler, sem B4 bannar) — skrá hegðunina og prófa hana. (d) `south`/`north` á blönduðum pörum → `400 invalid_option`; `via-*` á hringpörum og almennum pörum → ógilt/hunsað eftir núverandi mynstri (tilgreina). (e) Útilokaður kostur (aðeins Rauðavatn↔Búðardalur-undantekning er til, annars eru allir kostir innan marka) fær sömu höfnun og áður ef hann kemur upp. (f) `identityKindFor` og frontend-validator: ný gerð þarf bæði backend og frontend; `winterRouteOptionLabelKey` þarf nýja lykla (annars fær `via-*` „Valkostur“).

**D4 — Heiti.** IS „Um Bröttubrekku“ / „Um Hrútafjörð“, EN „Via Bröttubrekka“ / „Via Hrútafjörður“ — rétt á öllum 54 tveggja-kosta áttum (báðar leiðir fara um þessi gatnamót). Engin „Hellisheiði“/„south“-heiti; prófa bókstaflegan texta, ekki i18n-lykil, og að `via` komi úr raunsneiðum.

**D5 — B1-prófið.** Skrá bókstaflega: x/y og z allra þriggja hornpunkta, bilið (≈2,0 mm), hvaða tier-2 lína kemur að hnútnum eftir akstursátt (1481 að sunnan, 3828 að norðan), og að báðir hliðar tengjast raunleiðum. Frávik frá þessum tölum → STOP, ekki ný tolerance.

**D6 — Mælt viðmið, ekki harðkóðuð samþykkt.** Coverage-taflan á að endurskapa (með eigin mælingu, ekki úr þessum texta): 54/6 boð, 20 Hrútafjarðar-sjálfgefnar áttir, 0 endurteknir jaðrar, lágmarksmunur hringátta 252/353 km, punktahámark 23/20, stærsta bil 64–84/129–187 km, tengibútasafnið `-1…-5`. Frávik er niðurstaða til skráningar, ekki sjálfkrafa bilun — nema í hlutum sem prompt bannar (nýr tengibútur, endurtekinn jaðar, klippt punktalisti).

**D7 — Cache og sókn.** Upstream-bucket miðast við **kanónískan punkta-/IDBUTUR-grunn**, ekki valkost né átt: báðar áttir sömu leiðar deila einu setti kalla (prófa 3 köll, ekki 6, eins og í bridge-lotunni), og tveir kostir deila aðeins ef punktasett eru nákvæmlega eins. Mæla og skrá punktafjölda og slóðarlengd lengstu **boðnu** leiðar (Seyðisfjörður→Ísafjörður/Tálknafjörður um Baulan = 23 punktar hjá mér); stubbun sannar beiðnisamning, ekki upstream-þol — merkja það.

### Vafralota
Egilsstaðir→Hólmavík eða Ísafjörður er rétt dæmi (Hrútafjörður sjálfgefinn, Baulan boðinn, 160/187 km bil sýnilegt) auk Reykjavík↔Ísafjörður (Baulan sjálfgefinn, Hrútafjörður +80,4 km). Kort/tímasleði/víxlun eins og prompt segir; óprófað áfram NOT_TESTED.

### Mörk
Planar mælingar; `drivingAccess` UNVERIFIED; Vestfjarðahlið óstefnt; punktaaðild mæld með reglunni (sourceId, vertexIndex) yfir sameinuð registry og er ekki sönnun á veðurþekju; punktafjöldi/bil breytast ef registry breytast. Þetta er review á prompt: engin keyrsla á tillögðum kóða, engin upstream-sókn, ekkert sjónrænt. Ekkert commit/push/GitHub frá mér; engin veituköll; ekkert leyndarmál prentað. #493 opið; Akureyri/Snæfellsnes/aðrir staðir standa áfram sem eftirstöðvar. Þriðja umferð á sama afhendingarhluta þarf eigandaákvörðun samkvæmt README.
