# #493 — Hringáttir: approved prompt v4, texta- og prófalokun

Samþykkt 2026-12-02 eftir Jonesy C1–C3 prompt-review með U1–U6. Eigandi heimilaði þessa afmörkuðu lokalotu með „ok gerðu það“. Framkvæma aðeins þegar CURRENT vísar hingað með READY_FOR_CC og eigandi segir „Prompt approved“. Þetta er eina virka framkvæmdarheimildin; approved-v1/v2/v3 eru saga, ekki endurkeyra. Forgangur: samræming Ripley, U1–U6, síðan C1–C3 grunnur hér að neðan. Review-/framtíðarorðalag grunns er leyst af hólmi með þessu samþykki.

## Samræming Ripley

Framkvæma aðeins copy API/UI í C1/C2, focused próf C3/U1–U5 og dagsetta cc-report leiðréttingu U6. Engin routing/composition/punktaskrár/identity/cache- eða policyVersion breyting. Fyrirliggjandi vinnudiff varðveittur; ekki commit/push/stash/reset/checkout.

Heiti IS Suðurleið/Norðurleið og EN Southern route/Northern route eins og C1; API-label ensku. C2 orðalag hér að neðan samþykkt óbreytt. Via aðeins fyrir valda leið og engar nýjar km-tölur/badges; skrá mörkin, ekki útvíkka UI. Nákvæmar U4/U5 tölur eru mæld viðmið Jonesy, CC staðfestir með raunkóða. Ef raunrange frábrugðið: skila mældum mun, ekki breyta routing eða leyfðu mengi til að láta próf passa.

U1(c) before/after óbreytt geometryId/routeId/lengthM/via/selectedOption er afmörkuð prófun á sama inntaki fyrir/eftir copy, ekki ný söguleg gögn eða breyting á snapshot-frumskrá. Nota litla vistun á þessum reitum eða fyrirliggjandi pinnaða regression-heimild, ekki framework. U5 mæli úr raunhandler, lengd úr varðveittum native vertices með núverandi reglu; exact edge-set sýnir að mestu skýrt leyfð aðkomusvæði, engin breið epsilon-undantekning.

Próffjöldi58 er núverandi survey samkvæmt fyrirliggjandi prófskrárscope U4, ekki fullyrðing um allt56landsverk eða runtime-hardlimit. Raunboðin afbrigði mæld með resolver, hafna aðeins option_outside_distance_limit, aðrar bilanir fella próf.

README-checkpoint: heimild eiganda nær þessari einu litlu lokalotu. Nú er prompt samþykkt, ekki biðja eiganda aftur um sömu framkvæmdaheimild þegar hann sendir Prompt approved til CC. Engin frekari sjálfvirk review-lota. CC setur CC_IN_PROGRESS fyrir framkvæmd, CC_COMPLETE eftir cc-report; engin GitHub-lokun/deploy. Engin fullsuite/mutation/build/ný myndalota nauðsynleg fyrir þessar copy/prófabreytingar. NOT_TESTED vafra-/SR/touch-mörk fyrri lota standa.

## Bindandi U1–U6

**U1 — C1 prófin með tennur.** (a) Raunhandler-próf lesi `options[].label` bókstaflega („Southern route“/„Northern route“) á **öllum 8** tvíboðnu áttum (lykkja, ekki bara Selfoss — sami kóði, lítill kostnaður), að minnsta kosti ein bakátt (Egilsstaðir→Selfoss eða Seyðisfjörður→Selfoss). (b) UI-próf á Selfoss-átt og einni Rauðavatn-átt sýni bókstaflegan texta á valtökkum IS „Suðurleið“/„Norðurleið“ og EN „Southern route“/„Northern route“ — ekki samanburð við sama i18n-lykil — og að „Hellisheiði“ og „Hringveginn“ birtist hvorki í valtökkum né API-label. (c) Staðfesta óbreytt `geometryId`, `routeId`, `lengthM`, `via` og `selectedOption` fyrir sömu inntök. (d) Mock-fixtures með gömlu labeli í `WinterRoute.test.jsx` (t.d. „Short route via Hellisheiði“) eru *inntak*; ef þau eru uppfærð þarf neikvæða fullyrðingin á línu ~799 (`queryByText(...)` er `null`) að vísa á nýja textann svo hún haldi tönnum; ef þau eru látin standa, skrá það. (e) `ringOptionGeometry.test.js` hefur snapshot-samanburð sem aðlagar `options[0].label` — uppfæra *aðeins* þá label-projection, halda geometry/lengd/röð/identity-vörn óskertri.

**U2 — Skrá takmörk, ekki bæta við.** UI sýnir `via` aðeins fyrir *valda* leið og engar kílómetratölur; áður en notandi velur sér hann aðeins „Suðurleið/Norðurleið“. Það er nákvæmt en minna lýsandi en gömlu textarnir. Ripley sagði „engin krafa um km-badge“ og ég samþykki það; CC skrái takmarkið í cc-report (ekki laga það í þessari lotu).

**U3 — C2 próf.** Prófið lesi bókstaflegan IS- og EN-texta (ekki lykil), sýni að engin data-sókn og engin leiðarskipti verða fyrr en smellt er, og að smellur sækir default-leið samkvæmt núverandi flæði (endurnota núverandi recovery-próf/fixtures, eins og Ripley segir). Orðalag Ripley má standa óbreytt; ef Ripley vill nefna aðgerðina nákvæmlega er „Notaðu hnappinn hér að neðan til að sýna styttri leiðina“ jafngild, en það er smekksatriði, ekki skilyrði.

**U4 — C3 talning (ringRuntimeMaxPoints).** Prófið kalli á raunverulegan `resolveRingOptionGeometry`/resolver fyrir bæði `south` og `north` á hverju option-pari og útiloki *aðeins* niðurstöðu með `reason === "option_outside_distance_limit"`; hver önnur `!ok` niðurstaða á að **fella prófið** (ekki þegja yfir henni). Mældar staðreyndir í dag, sem prófið má skrá sem *measured-data fact* (ekki nýtt runtime-þak, ekki harðkóðuð pör): 18 south + 8 north boðin = 26 option-case, 10 north hafnað, 0 aðrar bilanir; heildarfjöldi case fer úr 50 í **58**; hámark punkta er **17** (Rauðavatn↔Seyðisfjörður south og Selfoss↔Seyðisfjörður north), þ.e. óbreytt hámark en nú yfir allar boðnar útgáfur. Uppfæra úrelta athugasemd prófsins („north hafnað á öllum raunpörum“) og „50 cases“-fullyrðinguna.

**U5 — C3 nákvæm sneiðaskrá á jaðarstigi.** Nota vertex-jaðra, ekki sourceId-mengi: fyrir hverja leið myndar `slices` mengi `(sourceId, i)` þar sem jaðar `i` er milli hornpunkta `i` og `i+1` (óháð stefnu: `min/max` af `fromIndex/toIndex`). Raunmælt á öllum 8 tvíboðnu áttum (báðar raðir): **enginn jaðar ekinn tvisvar innan einnar leiðar** (0 á öllum), og jaðrar sameiginlegir milli kostanna eru nákvæmlega:
- Rauðavatn↔Egilsstaðir: `1436` vertex 2–3 (1,3157 m) — ekkert annað.
- Rauðavatn↔Seyðisfjörður: `1436` 2–3 (1,3157 m) auk Seyðisfjarðaraðkomu: `2344` 0–1 (1 604,92 m), `2894` 0–1 (640,72 m), `3409` 0–8 (12 864,01 m), `3410` 0–5 (9 039,21 m) — samtals 24 148,86 m + 1,3157 m = 24 150,18 m.
- Selfoss↔Egilsstaðir: **0** sameiginlegir jaðrar.
- Selfoss↔Seyðisfjörður: aðeins Seyðisfjarðaraðkoman (24 148,86 m).
Prófið beri raunsvar handlers saman við þessa leyfðu skrá með `toBeCloseTo` á lengd og nákvæmu jafngildi á `(sourceId, jaðarbil)`; hvaða önnur sameiginleg jaðarsneið sem er fellir prófið. Ef raunmæling CC sýnir annað en þessar tölur: **STOP með mældum mun** áður en kóði er lagaður (eins og Ripley skrifaði), engin epsilon-undantekning. Þetta er regression á núverandi hegðun — ég býst ekki við að það fari rautt.

**U6 — Skýrslu-/F2-leiðrétting.** Dagsett viðbót í `cc-report.md` á að segja að sameiginlega sneiðin á `1436` við Rauðavatn er **1,3157 m (jaðar 2–3)**, ekki „snerting án sameiginlegrar vegarlengdar“, og greina C1/C2 (copy) frá C3 (próf) og frá routing-innleiðingunni; engin ný vafra-/myndafullyrðing nema hún sé raunverulega keyrð (Ripley sagði ekki ný myndalota — þá er „vafra-STUB“ prófið frá umferð 3 óbreytt og ekki endurtekið).


## Samþykktur C1–C3 grunnur


Eigandi heimilaði „ok gerðu það“ eftir tillögu um litlu textalagfæringuna til að loka hringáttalotunni. Þetta er skýr heimild eftir nýjasta eigandacheckpoint. PROMPT_REVIEW: ekki framkvæma fyrr en Jonesy samþykkir og Ripley gefur út sjálfstætt approved-prompt-v4. Eldri approved-v1/v2/v3 eru immutable saga, ekki fyrirmæli um endurkeyrslu þeirra. Þessi tillaga afmarkar alla næstu framkvæmd; engin routing-endurvinna eða ný landsþekja.

### Það sem virkar og á að varðveita

Almennar tvær N-skurðarhringáttir og <=100000m regla virka á núverandi studdum pörum samkvæmt Jonesy og targeted-prófum. Ekki breyta ringNCutOption.js, composition, punktalistum, source geometry, default-valrökum, identity/cache eða veður-/færðarútreikningi í þessari lotu. Markmið aðeins rétt texti + focused próf og heiðarleg lokaskýrsla.

### C1 — rétt heiti í API og IS/EN

Lestu README/CURRENT, nýjasta result-review og núverandi diff read-only; varðveittu allar fyrirliggjandi breytingar. Í api/winter-route-geometry.js OPTION_LABEL og src/i18n/translations.winterRoute.js winterRouteOptionSouth/North nota hlutlaus heiti **„Suðurleið“ / „Norðurleið“**, EN **„Southern route“ / „Northern route“**. Halda south/north sem auðkennum, actual via úr völdum leiðargögnum áfram óbreytt. Ekki nota Hellisheiði sem almennt heiti og ekki kalla aðeins norðurleiðina „Hringveginn“; báðar geta verið á Hringvegi. Engin ný leiðarsértæk copy-tafla eða sértæk Selfoss-regla. Uppfæra aðeins væntingar sem heimiluð textabreyting snertir, ekki söguleg snapshot-frumgögn.

Targeted regression: raunhandler Selfoss→Egilsstaðir og Selfoss→Seyðisfjörður sýnir réttu option-label á báðum kostum; a.m.k. ein bakátt. UI-próf á Selfoss-átt sýnir rétt literal IS/EN-heiti (ekki bara samanburð við sömu translations-lykla) og actual via áfram frá geometry. Að öðru leyti samningur/hver gögn/leið/lengd óbreytt.

### C2 — hætta að lofa sjálfvirkri leiðarskiptingu

winterRouteOptionOutsideLimitNotice segir enn „Sýnir styttri leiðina í staðinn“ / „Showing the shorter route instead“. Þetta er rangt á höfnunarskjá sem bíður eftir „Sýna styttri leið“; að backend velji default í annarri beiðni réttlætir ekki textann. Breyta í:

IS: „Lengri leiðin er meira en 100 km lengri en styttri leiðin og er því ekki í boði fyrir þessa tvo staði. Veldu styttri leiðina hér að neðan.“
EN: „The longer route is more than 100 km longer than the shorter route and isn’t offered for these places. Choose the shorter route below.“

Núverandi endurheimtarhnappur/handler óbreyttur; engin auto-switch, engin URL-virkni. Targeted IS/EN-próf: notice og ein endurheimtaraðgerð sýnileg, engin data-sókn/leiðarskipti fyrr en smellt; eftir smell default-val raunverulega sótt samkvæmt fyrirliggjandi flæði. Reuse núverandi recovery-próf/fixtures, ekki nýtt framework.

### C3 — afmörkuð prófa-/skýrsluafgreiðsla F2/F3

- Leiðrétta ringRuntimeMaxPoints.test.js: telja ALLA raunverulega boðna valkosti á option-pörum, ekki aðeins south eða óháð lengdarsíu. Reuse raunresolveRingOptions/resolver, ekki harðkóða hvaða pör hafi north; útiloka rejected kost með skýrri reglu. Skrá fjölda case og max yfir raunboðin afbrigði sem nýtt measured-data fact; ekki halda gamla50-case-fullyrðingu ef röng. Þetta er próf fyrir núverandi gagnaþekju, ekki nýtt runtime18þak. Ekki bæta nýjum pörum/forecast-punktum eða breyta registry vegna prófs.
- Eitt lítið exact-range regression á raunresolver/raunhandler dugar til að varðveita fyrirliggjandi Jonesy-sönnun: á þeim átta áttum sem bjóða báðar leiðir er enginn sami native edge/vertex-range ekinn tvisvar innan einnar leiðar, og deild positive-length edge-ranges milli kostanna tilheyra nákvæmlega nafngreindum aðkomum. Reuse núverandi slices/vertices og helpers; ekki byggja general graph/mutation/audit framework eða breyta routing til að fá grænt próf. Rauðavatn source1436 v2↔v3 er ~1,3157m deild sneið, ekki0m; Seyðisfjarðaraðkoma source2344/3410/3409/2894 úr raunmælingu. Ef range-gögn sýna annað en Jonesy-sönnun: STOP með mældum mun áður en kóði er lagaður. Ekki almenn epsilon-undantekning sem leyfir aðrar hjáleiðir.
- Dagsett viðbót í cc-report dregur til baka „0m snerting“ og segir nákvæmlega positive-length overlap, ásamt réttri C1/C2-copy-niðurstöðu. Fyrri saga óbreytt. Ekki kalla eldri N3-texta réttan vegna backend-default. Greina C3 próf frá routing-innleiðingu; engin ný vafrasönnun fullyrt nema keyrð.

### Staðfesting og STOP

Keyra snert reglu-/geometry-label-/runtime-count-/exact-range-próf og viðeigandi WinterRoute recovery/response-próf, lint snertar skrár. Engin fullsuite/mutation-herferð, ný vaframyndalota eða build-krafa fyrir aðeins copy/próf; fyrri handler-/vafrasönnun stendur með eignun og mörkum. Nýjar athugasemdir um optional hardening stofna ekki aukaverk.

Ef Copy breyting snertir snapshots, halda frumskrá óbreyttri og þröngt documenta label-projection eins og áður, ekki veika geometry/lengd/röð/identity-vörn. Ef kjarna runtime-galli kemur fram, ljúka óháðum texta/prófaverkum og skila nákvæmu BLOCKED fyrir viðbótarumfang, ekki smíða nýjar leiðir í þessari lotu.

Engin ný dependency/netkall/gagnaveita/gating/scoring/ETA. Akureyri/Snæfellsnes/Ísafjörður utan lotu og áfram #493 verkefni; núverandi fimm-staða hringvirkni áfram sama scope. Enginn commit/push/deploy/GitHub-write/issue-close. CC setur CURRENT CC_IN_PROGRESS við upphaf samþykktrar v4 og CC_COMPLETE eftir dagsettri cc-report viðbót. Þessi heimild nær einni lítilli lokalotu, ekki ótakmörkuðum review-hring.

Jonesy: yfirfara þessa afmörkuðu C1–C3 texta/prófalokun, ekki endurtaka rannsókn á hringkeðju eða bæta við óbindandi release-kröfum.

---


