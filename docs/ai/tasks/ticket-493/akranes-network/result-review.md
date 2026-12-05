# #493 — akranes-network: Jonesy result review

## Ripley lokaúttekt — 2026-12-05

**REVISE — M1 staðfest sjálfstætt.** Production-resolver Akranes→Reykjavík og öfugt sýnir 32,1640067 m milli aðliggjandi slice-enda við J1. Source42573 v4 er (359107.4,426128.2), last/v5 er (359138.9,426121.7); loadDatasets notar last. Óháð focused keyrsla: akranesNetworkRoute.test.js og akranesRegionDataset.test.js, **31/31 PASS**, sem sannar ekki samfellu sem prófin vantar. Fyrsta tímabundna athugunarskriftan notaði rangt svarheiti slices og stöðvaðist; leiðrétt í allSlices og framangreind raunbil mæld. Engin app-skrá breytt.

Ekki endurkeyrt af Ripley: heildarsuite/lint/build/Playwright eða fyrir/eftir-matrix Jonesy. Þær niðurstöður eru áfram eignaðar viðkomandi skýrslu. Aðrar athugasemdir Jonesy eru ekki MVP-blockers. #493 áfram opið.

Afmörkuð correction-prompt.md tilbúin, ekki execution-heimild. Tvær prompt-review umferðir eru þegar búnar; samkvæmt README er engin sjálfvirk þriðja umferð. Einfaldasta tillaga: eigandi heimili CC að framkvæma nákvæma M1-leiðréttingu úr Jonesy-review, síðan Ripley sannprófi raunmót/próf áður en PASS kemur. Bíður þess vals; CURRENT helst RESULT_REVIEW.

---

Reviewer: Jonesy (tæknilegur peer reviewer). Skoðað: CC-afhending samkvæmt `approved-prompt-v1.md` (Akranes sem almennur Frá/Til-endi, 24 áttir gegn 12 stöðum): `cc-report.md`, `evidence/{measure,gen,browser}/` og breyttar kóðaskrár (`akranesNetworkRoute.js`, `akranesRegionDataset.js`, `server_data/winter-route-akranes-region.json`, `borgarnesEndpoint.js`, `ringOptionsRoute.js`, `winter-route-data.js`, `winter-route-geometry.js`, `winterRoutePairClassification.js`, `winterRoutePlaces.js`, `winterRouteGeometryResponse.js`, `WinterRoute.jsx` og prófaskrár).

---

## Jonesy result review — umferð 1 (2026-12-05)

**Niðurstaða: CHANGES_REQUIRED (lítil, afmörkuð lagfæring á J1; ekki ný hönnun).** Allt annað stenst sjálfstæða mælingu: svæðisskráin, J2, 24 áttir composast með réttum valkostum og lengdum, fyrri leiðir eru óbreyttar og nafna-/punktareglur eru réttar. En **J1 er tengdur við rangan vertex á hringveginum**: kóðinn les *síðasta* vertex línu 42573, sem er lokaður hringtorgshringur (v5 = v0), í stað v4 sem prompt, `junctionVersion` og `cc-report.md` fullyrða. Afleiðing er ~32 m óbeint bil í 6 áttum (Reykjavík/Selfoss/Hella ↔ Akranes) — nákvæmlega það sem P2 bannaði („STOP ef bil >5 mm eða tengill/snap þarf“) — og prófin sjá það ekki.

### Merking

*Mælt hjá mér (sandbox, offline, engin veituköll, ekkert skrifað í repo):* afrit af repo með CC-skrám yfirlagðar á forbreytingargrunninn (Borgarnes-staða); las `akranesNetworkRoute.js` í heild og mismun allra breyttra skráa; keyrði `resolveAkranesNetworkOptions`/`resolveAkranesNetworkGeometry` fyrir allar 24 áttir (lengd, boðnir valkostir, default, junction, punktar, chainage-bil, IDBUTUR-kaflar, íhlutir, hnit-samfella, tvítekin brot); mældi J1/J2 beint á tier-2/tier-0 gögnum; keyrði fyrri resolvera fyrir/eftir; keyrði 8 prófaskrár (447 próf græn).
*CC-fullyrt, ekki endurkeyrt hjá mér:* heildarkeyrsla 4.318 prófa/258 skrár, `npm run lint`, `npm run build`, Playwright-lotan (13/13), PNG-skjáskotin. Tvær eldri prófaskrár (`ringOptionGeometry.test.js`, `WinterRouteFixed.test.jsx`) hlaðast ekki í mínu afriti því `docs/`-snapshotin vantar (umhverfi mitt).
*Ekki skoðað af mér:* lifandi veður/færð, `drivingAccess`, sjónræn gæði (ekkert sjónrænt PASS).

### Aðalatriði — M1 (blocker, lítil lagfæring): J1 tengist v5, ekki v4

- `tier2Vertex(tier2, 42573, "last")` í `loadDatasets()` skilar `(359138.9, 426121.7)`. Lína 42573 („Hvalfjarðargöng“, 6 vertexar) er lokaður hringur: v0 = v5 = (359138.9, 426121.7); J1 samkvæmt prompt/`gen`/`junctionVersion` er **v4 = (359107.4, 426128.2)**, 2,30 mm frá upphafi 3795. Bilið milli v4 og v5 er **32,2 m**, ekki 2,30 mm.
- Afleiðing mæld: hring-leggur J1-leiða byrjar á `3796` í v5; `buildCombinedSlicesAndCoords` sleppir fyrsta vertex hvers síðari leggs, svo hnitalistinn fer beint frá tier-0 J1 (359107.4, 426128.2) í (359537.73, 426271.36) — bein lína sem sleppir v5 og 42573-kaflanum. Slice-listinn sýnir `3795 … toXY 359107.4` svo `3796 … fromXY 359138.9` (32 m ósamfella).
- Áhrif á tölur (mælt með v4 í tímabundnu afriti, ekki skrifað í repo): **forward +32,2 m, öfugt +64,4 m** (stefnuháð: í bakstefnu fer leiðin 3796 429,2 m + 42573 61,2 m). Reykjavík 40,802→40,834 / 40,641→40,705 km; Selfoss 85,784→85,816 / 85,740→85,805; Hella 121,481→121,513 / 121,386→121,451. J1/J2-val, boðnir valkostir, default og 100 km-reglan breytast **ekki** (J2-leiðir eru óbreyttar: Borgarnes 36,808 km báðar áttir, norður og Vestfirðir allt J2).
- Afmörkun: aðeins 6 af 24 áttum (þær sem velja J1). J2 er rétt: 3102 síðasti vertex ↔ 3802 v3 = 3740 v0, 1,64 mm / 0 mm; fork 0 mm.
- Af hverju prófin sáu þetta ekki: `junctionVersion` er streng-fasti (`...42573,vertex4`), ekkert próf athugar að síðasta hnit tier-0 leggs jafngildi fyrsta hnit tier-2 leggs innan 5 mm, og samkvæmt `evidence/gen/README.md` er 2,2957 mm mælt milli 3795 og v4, en enginn mælir það vertex sem resolver notar í raun. Þess vegna er fullyrðing `cc-report.md` „literal vertices throughout, never a connector“ röng fyrir J1.
- Lagfæring (step-by-step):
  1. `akranesNetworkRoute.js`: `j1Tier2: tier2Vertex(tier2, 42573, 4)` (útvíkka `tier2Vertex` með tölulegum index) — ekki `"last"`.
  2. Nýtt próf (per J1-átt og J2-átt): `components[0]`/`[1]` samskeyti — fjarlægð milli síðasta hnits tier-0 leggs og fyrsta hnits tier-2 leggs ≤ 5 mm í öllum 24 áttum (bæði stefnur); og `Math.hypot` milli `fromXY`/`toXY` aðliggjandi slice-a á legg-mótum ≤ 5 mm.
  3. Endurkeyra `measure.mjs`/`measure-output.json` og uppfæra J1-tölur í `cc-report.md` (+32,2/+64,4 m) og `evidence/gen/README.md`.
  4. Staðfesta að `RING_*`/`MIXED_FORECAST_POINTS` og 183 fyrri færslur séu enn 0 frávik (ég fékk 0 í dag).

### Staðfest hjá mér

1. **Svæðisskrá (P1).** `winter-route-akranes-region.json` hefur nákvæmlega 3 tier-0 línur (3797: 5 vertexar, 3795: 34, 3102: 30) með `evidenceRef` í GeoJSON-pakka eiganda (`#IDFERILL=…&OBJECTID=…&tier=0`) og sha256 uppruna; registry-punktur `akranes-route` hefur WGS84 (64.32768822, −22.05256417) eins og í `winter-route-approach-selections.json` og native hnit sem eru bókstaflega síðasti vertex 3797 (hnitalistinn byrjar þar); fork-mót 0 mm bæði. Rauntíma-skráin les endapunkt, J1 og J2 úr línunum (engin tvítekin hnit í kóða).
2. **24 áttir composast, tvítekin brot (edge-pör) í hnitalista: 0.** Allar 24 hafa `components` með réttan fjölda (2 hring/Borgarnes, 3 Vestfirðir), `tier:null`, `datasetVersion`+`akranesRegionVersion`+`policyVersion`+`junctionVersion` (Vestfirðir bæta `regionVersion`).
3. **Lengdir stemma við mínar PROMPT_REVIEW-mælingar (km, A→X / X→A)** — fyrir utan M1: Reykjavík 40,802/40,641 J1; Selfoss 85,784/85,740 J1; Hella 121,481/121,386 J1; Borgarnes 36,808/36,808 J2; Egilsstaðir norður 585,725/585,738 J2 (suður 706,5; munur 120,8 → eitt boðið val); Seyðisfjörður 609,874/609,887 (suður 730,6); Búðardalur 113,434/113,447 (via-hrutafjordur +185,6 → eitt val); Flókalundur 285,908/375,262; Ísafjörður 373,527/453,926; Hólmavík 192,132/231,824; Patreksfjörður 347,309/436,662; Tálknafjörður 361,654/451,008 (munur 89,4/80,4/39,7/89,4/89,4), default via-baulan í öllum, J2 alls staðar í Vestfjarðaleiðum. Reykjavík/Selfoss/Hella/Borgarnes: eina boðna valið er suður; Egilsstaðir/Seyðisfjörður: norður.
4. **Samanburður við eigandamælingu (planar).** Samsett 36,8 (Borgarnes) og 7,87 (Akranes→J1) eins og mín fyrri tala; Akranes→J2 11,96.
5. **Punktar/veðurþekja (O1).** Kjalarnes/Hafnarfjall endurnýtt úr Borgarnes-registry (engin ný auðkenni) og fara aðeins í Akranes-pör; `MIXED_FORECAST_POINTS` er enn 54 færslur og `BORGARNES_FORECAST_POINTS` 3 — óbreytt. Mæld bil (km): Reykjavík 17,8 → 23,1 (öfugt 22,9), Selfoss/Hella 17,8 → 48,1 (öfugt 48,0), Borgarnes 20,4/16,4, norður-/Vestfjarðaleiðir: Akranes→Hafnarfjall 20,4 → 50,9; stærsta bil 78,6 (norður; samsvarar fyrri leið Reykjavík→Egilsstaðir 80,5), 50,9 (Búðardalur), 83,6 (Vestfirðir via-baulan), 106,3 (Ísafjörður via-hrutafjordur — fyrra Djúp-bil, óbreytt). Þetta eru raunveruleg bil, ekki ný punkta.
6. **Ghost-point-vörn (F2/road68).** Ísafjörður via-baulan sýnir hvorki Þröskulda- né road68-punkt (IDBUTUR 907000037/907010037 fjarverandi), via-hrutafjordur sýnir `road68-route-point` með IDBUTUR 907010037 til staðar, Hólmavík via-baulan Þröskulda-punkta með 907000037 til staðar — mælt. CC fann þetta sjálft í einingaprófi og afritaði vörnina — rétt og prófað.
7. **Óbreytt fyrri hegðun.** 183 fyrri færslur (18 hring-valkostir báðar stefnur, ring-completion, 29 mixed-pör × báðar áttir × bæði via, bridge) bornar saman fyrir/eftir: **0 frávik**, `datasetVersion` sama (`f64c379c…`). 44 Borgarnes-færslur (5 hringstaðir × 2 stefnur × 2 valkostir + 6 Vestfjarðastaðir × 2 stefnur × 2 valkostir) óbreyttar: **0 frávik**. `RING_OPTION_POINTS`, `RING_PAIR_KEYS` og `mixedRingWestfjordsRoute.js` bæti-fyrir-bæti jöfn grunni; `ringOptionsRoute.js` fékk aðeins tvær `IDBUTUR_NAME_EN`-færslur, `borgarnesEndpoint.js` aðeins tvö nafngreind export.
8. **Nöfn (P5).** `Hringvegur-Akranesvegur → Ring Road–Akranesvegur` og `Norðan Akrafjalls → North of Akrafjall` birtast í `idButurSections`; `IDBUTUR_NAME_EN`/IS-override notað (ólíkt Borgarnes-hringleið í fyrri umferð — N1 þar er ekki endurtekið).
9. **Frontend/handlers.** Ný `identityKindFor`-gerð `"akranes"`; `isDataEligible` þekkir Akranes (sama galli og Borgarnes-umferðin fann — nú fyrirbyggður); `classifyWinterRouteGeometryResponse` fékk réttan 2/3-íhlutafjölda (CC fann þetta í íhlutaprófi, mín lestur staðfestir lagfæringuna); Akranes bætt einu sinni við í `WINTER_ROUTE_GROUP_GENERAL` (Tengistaðir) — enginn nýr hópur; `WINTER_ROUTE_CLIENT_SAME_PLACE_IDS` óbreytt ({vik, borgarnes}; hegðun akranes↔akranes er CC-fullyrt, ég keyrði hana ekki sérstaklega); Vík útilokuð (`isAkranesNetworkPair`).
10. **Prófin hjá mér:** 8 skrár / 447 próf græn (`akranesNetworkRoute`, `akranesRegionDataset`, `winter-route-data`, `winter-route-geometry`, `winterRoutePlaces`, `winterRoutePairParity`, `WinterRoute`, `winterRouteGeometryResponse`) — sem undirstrikar M1: prófin eru græn þó J1 sé rangt tengt.

### Athugasemdir

- **N1 — `junctionVersion`-strengur lýsir ekki því sem er reiknað.** Meðan M1 er ólagað segir J1-strengurinn „vertex4“ en kóði les v5. Eftir lagfæringu er hann réttur; ef vertex-val breytist þarf `v2` — annars rekur cache/identity ósamræmi (strengurinn er eina auðkennið).
- **N2 — Stefnuháð lengd J1 (32,2 vs 64,4 m).** Eðlilegt (directed policy) en CC-skýrslan og mínar fyrri „sömu lengd báðar áttir“-fullyrðingar eiga ekki við J1-pörin; tölurnar í skýrslunni munu breytast.
- **N3 — EN-heiti „Hvalfjarðargöng til suðurs“ er óþýtt** (nameEn = nameIs) á Akranes↔Reykjavík/Selfoss/Hella. Fyrra gat í `IDBUTUR_NAME_EN`, ekki nýtt hjá CC; lítil eftirfylgd.
- **N4 — Óskráð `unmappedLengthM`**: 13,4 m (Akranes→Reykjavík/Selfoss/Hella) og 44,2 m (Selfoss/Hella→Akranes) — sama mynstur og á fyrri hringleiðum (Selfoss→Reykjavík 44,2 m), ekki nýtt; nefni til skráningar.
- **N5 (CC-fullyrt, óstaðfest):** Playwright 13/13 og skjáskot; ég endurkeyrði ekki. Athugið að lotan hefði ekki fundið M1 (32 m sést ekki í 360 px kortinu).
- **N6 (valkvætt):** `cc-report.md` fullyrðir að `measure.mjs` endurskapi mínar tölur „nákvæmlega“; með M1 lagað munu J1-tölur breytast um 32/64 m — ekki villa í mínum fyrri tölum (þær voru 1 aukastaf), en skýrslan ætti ekki að fullyrða nákvæma samsvörun.

### Opið / mörk

- Planar, offline, aðeins varðveitt gögn; engin veituköll; ekkert commit/push/GitHub frá mér; ekkert leyndarmál prentað; `drivingAccess` UNVERIFIED.
- #493 áfram opið: Stykkishólmur, Grundarfjörður, Ólafsvík og heildarmarkmið 56 staðir.
- Engin ný review-umferð á sama hluta nema eigandi biðji (README). Ég mæli með að eigandi/Ripley ákveði hvort M1-lagfæringin fái stutta staðfestingu (mæling á 6 J1-áttum + samfelluprófi) eða fari beint í PASS.

### Næsta skref

Ripley: skrá CHANGES_REQUIRED og senda CC stutt fix-verkefni (M1 skref 1–4; engin hönnunarbreyting, engin ný gögn). Eftir fix: 24 áttirnar eru annars tilbúnar — ég sé ekkert annað sem hindrar ACCEPT.

---

## Jonesy result review — umferð 2 (2026-12-05)

Yfirferð á uppfærslu Ripley: lokaúttekt (REVISE) og `correction-prompt.md` (drög, ekki execution-heimild). Stage helst RESULT_REVIEW. Þetta er stutt viðbótarumsögn að ósk eiganda, ekki ný prompt-review umferð.

**Niðurstaða: GO_WITH_CHANGES — drögin eru rétt afmörkuð og hitta M1; þrjár smáar viðbætur svo prófið verði ekki rangt rautt eða of veikt.** Engin ný Jonesy-umferð nauðsynleg ef Ripley tekur þær inn (eða CC fær þær sem athugasemdir við framkvæmd).

### Staðfest hjá mér (sandbox, offline, ekkert skrifað í repo)

- **Óháð mæling á öllum 24 áttum × boðnum valkostum (alls 34 boðnar samsetningar):** bil milli aðliggjandi slice-enda (`toXY` → næsta `fromXY`) er **32 164,01 mm (32,164 m) í nákvæmlega 6 samsetningum** — `3795→3796`/`3796→3795` í Reykjavík/Selfoss/Hella, báðar áttir — sem stemmir við mælingu Ripley (32,1640067 m). **Öll önnur mót eru ≤ 2,55 mm:** J2 `3102↔3740` 1,64 mm; Baulan `2753↔3544` 2,55 mm; Hrútafjörður `1481↔1796` 2,01 mm. 5 mm þröskuldurinn í drögunum er því réttur og rekst ekki á núverandi samþykkt mót.
- **Spá fyrir lagfæringu (tímabundið afrit, ekkert í repo):** J1 með v4: bil 2,30 mm; J1/J2-val, boðnir valkostir og default óbreytt; stefnuháð lenging +32,2 m fram / +64,4 m til baka (öfugt fer leiðin `3796` 429,2 m + `42573` 61,2 m), því stefnuháð en ekki villa.
- Drögin víkja ekki frá `approved-prompt-v1.md`: engin ný gögn, engin ný leiðarstefna, ekkert snap/tengill. Atriði 1 (vertex-index + `junctionVersion` v2), 3 (CC mælir sjálft, endurmat sex J1-átta) og 4 (focused próf + 183 færslur + Borgarnes, enginn víðtækur vafri/heildarsuite) eru rétt hlutföll miðað við áhættu.

### Viðbætur (A1–A3)

- **A1 — Samfelluprófið verður að höndla slice án hnita.** Í 4 samsetningum (Akranes ↔ Egilsstaðir/Seyðisfjörður, norðurleið um Holtavörðuheiði) eru N-cut-slice (`3103→3406→3407→3408`) án `fromXY`/`toXY`. Próf sem les `slice.toXY`/`fromXY` blint **kastar villu (TypeError) á óbreyttum kóða og eftir lagfæringu** — þá væri rautt/grænt ekki marktækt. Orðalag: „sleppa/merkja slice án hnita; mæla aðeins mót þar sem bæði hnit eru til“; og láta prófið staðfesta að minnsta kosti einn mæld mót í hverri samsetningu (J1: tier-0↔tier-2, J2: tier-0↔tier-2).
- **A2 — Rautt-fyrir-lagfæringu og bein vertex-sönnun.** Atriði 2 segir „bregst á fyrri kóða“; bæta við að CC keyri prófið fyrst á óbreyttum kóða og skrái að nákvæmlega J1-samsetningarnar sex falli (≈32 164 mm) en hinar 28 ekki, og að skýrslan sýni þetta. Auk 5 mm þröskulds: staðfesta beint að fyrsti vertex tier-2 leggsins við J1 sé `(359107.4, 426128.2)` (v4 línu 42573), svo prófið verji vertex-valið sjálft en ekki aðeins bilið.
- **A3 — „Aðeins sex áttir breytast“ sem skýr kröfu.** Atriði 3–4 nefna fyrir/eftir á J1-áttum en krefjast ekki sönnunar um það sem má ekki breytast. Bæta við: hinar 18 áttirnar (J2) eiga að vera **bæti-fyrir-bæti** óbreyttar (`geometryId`, `lengthM`, `pointIds`, `junctionVersion`) og á J1-áttum breytast aðeins `geometryId`, `lengthM`, `slices`/`coordinates`, `pointChainageKm` (um ~32/64 m) og `junctionVersion` (v2); `pointIds`, boðnir valkostir, default og `datasetVersion` óbreytt. Mín mæling á núverandi kóða er til samanburðar: 183 fyrri færslur og 44 Borgarnes-færslur 0 frávik.

### Athugasemdir (ekki blocker)

- Ripley hefur rétt fyrir sér að hin atriðin mín (óþýtt EN-heiti, `unmappedLengthM`, Playwright, orðalag í skýrslu) eru ekki MVP-blockers; skýrslan þarf aðeins að leiðrétta fullyrðingar um nákvæma samsvörun/samfellu eins og atriði 3 segir. Playwright-lota þarf ekki að keyra aftur: 32 m breyting sést ekki á 360 px korti og áður tekin skjáskot varða ekki J1.
- `junctionVersion` J1 `v2` ætti einnig að koma fram í `measure-output.json` (CC endurkeyrir það hvort eð er).

### Mörk

- Planar, offline, aðeins varðveitt gögn; ekkert veituköll; ekkert commit/push/GitHub frá mér; ekkert leyndarmál prentað; `drivingAccess` UNVERIFIED; ekkert sjónrænt PASS.
- Ekki ný review-umferð án beiðni eiganda; Ripley sannprófar raunmót og sex J1-áttir sjálfstætt áður en PASS.

### Næsta skref

Eigandi heimilar CC að framkvæma `correction-prompt.md` með A1–A3 felldum inn (Ripley getur bætt þeim við drögin eða sent þær með). Síðan CC_COMPLETE og Ripley sannprófar.


## Ripley — lokun afmarkaðrar J1-v2 lotu (2026-12-05)

**PASS fyrir afmarkaða M1-leiðréttingu, með eigin yfirferð en ekki nýju peer-review.** Eigandi fól Codex að taka við CC og hefur óskað eftir næstu Snæfellsnes-lotu. Staðfesting og takmarkanir eru í gildandi efsta kafla cc-report.md: 34 samsetningar standast, gömul villa endurgerð í minni (6 rauðar), 28 J2-samsetningar JSON-óbreyttar, 411 focused próf/lint og byte-identical sögulegur Borgarnes-matrix. Þetta er lokaúttekt sama aðila sem lauk prófa-/skýrsluvinnu eftir CC, ekki óháð Jonesy-review. Enginn nýr blocker sýndur; eldri athugasemdir standa sem skráðar takmarkanir. CLOSED undirlotu; #493 áfram opið. Engin staðhæfing um commit eða eigandaprófun sem hefur ekki verið skráð.
