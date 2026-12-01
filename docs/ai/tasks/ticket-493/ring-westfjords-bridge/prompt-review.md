# #493 — Fyrsta tenging Hringvegar við Vestfirði: afmörkuð gagnastaðfesting

Ripley, 2026-12-01. Eigandi hóf #493 eftir lokayfirferð #492. PROMPT_REVIEW, ekki framkvæmdarheimild. Jonesy yfirfer og Ripley gefur út approved prompt fyrir CC samkvæmt docs/ai/README.md.

## Markmið

Staðfesta minnsta endurnýtanlega brú milli núverandi hringhluta og Vestfjarðahluta áður en þeir eru tengdir í appinu. Aðalviðmið: Reykjavík (reykjavik-raudavatn) ↔ Búðardalur sem fyrsta samsett leið; skrá hvort sama brú geti tengt áfram við fyrirliggjandi Ísafjarðarleið. Ekki búa til sérleið fyrir hvert par. Þessi lota skilar einni GO/BLOCKED niðurstöðu með nákvæmri minnstu innleiðingartillögu; hún er ekki app-innleiðing eða full landsþekja.

Heimild: lifandi #493 lesinn 2026-12-01 við skráningu 100 km reglunnar; landsþekjuviðbót 24. nóvember forgangsraðar samtengingu hópanna. Allir 56 staðir samkvæmt docs/ai/tasks/ticket-500/nationwide-owner-scope.md halda gildi. Gamlar 11-staða tölur í issue eru sögulegar; staðfesta núverandi UI/studd pör úr kóða, ekki yfirfæra þær eða gera fulla landsúttekt aftur.

Kóðalestur Ripley: api/winter-route-geometry.js hefur sérgreinar og innri junction-1-60-baulan ↔ budardalur; westfjordsCombinedRegionDataset.js les tier0/EPSG3057 sameinaðan Vestfjarðagrunn. Núverandi ring-options/parity eru sérstök. Þessar staðreyndir sanna ekki enn að dataset geti sameinast með réttum endapunktum, áttum, veðurpunktum og færð. Ekki kalla geometry_only staðfesta akstursheimild.

## Fyrsta og eina rannsóknarlotan

Lestu AGENTS.md, README, CURRENT og fyrri #493 infrastructure-audit.md/result-review.md; endurnýttu nýjustu niðurstöður #500/#501/#503 um viðeigandi gögn, ekki endurlesa alla sögu. Staðfestu vinnudiff read-only. Engin app-/runtime-/prófunarskrá breytt í þessari lotu.

1. Finndu núverandi hringgrunn og veg1/60-tengingu, Búðardalsaðkomu og aðliggjandi fyrirliggjandi Vestfjarðakeðju. Byrja í api/winter-route-geometry.js, api/_lib/winterRoute/geometryDataset.js, westfjordsRegionDataset.js, westfjordsCombinedRegionDataset.js og viðeigandi server_data JSON. Skráðu nákvæmar slóðir, CRS/tier, endapunkta, sourceId/IDBUTUR og núverandi connector-reglur. Ekki sameina tiers eða snap-a hnúta til að fá græna niðurstöðu.
2. Endurkeyrðu eina litla offline tengikönnun á varðveittum gögnum: eru raunverulegir tengihnútar og leið frá Rauðavatni um núverandi junction til Búðardals í báðar áttir? Skila mældum tengibilum/staðsetningum og auðkennum, ekki aðeins nöfnum. Fyrirliggjandi samþykkt connector má endurnýta með heimild; ný brú/epsilon/tilbúin lína er ekki heimiluð. Aðskildu geometry, leiðarstefnuforsendur og staðfesta akstursheimild. Núverandi OWNER_APPROVED_MVP_ASSUMPTION/UNVERIFIED merkingar halda gildi.
3. Staðfestu hvort fyrirliggjandi veðurpunktar og færðarkaflar ná yfir brúna sjálfa, í réttri röð og með hvaða þekjugloppum. Byrja í api/winter-route-data.js og api/_lib/winterRoute núverandi ringOptionsRoute/ringCompletionRoute/budardalurHolmavikRoute/westfjords*Route og server_data. Ekki nægja að sýna full gögn í hvorum enda en skilja brúna eftir án þeirra. Ekki búa til ný forecast-hnit/staðanöfn/road-ID; sýndu nákvæmlega hvað er endurnýtanlegt og hvað vantar.
4. Leitaðu fyrst að zip/skráðu útdrætti eða manifest í workspace og heimildatilvísunum fyrri lota. Notaðu rg --files með zip/manifest/coverage sem afmörkun; ekki víðtæk leit um tölvu notanda. Eigandi sagði að tengingar væru í zip; ef zip finnst ekki, skráðu það nákvæmlega og haltu áfram með varðveitt gögn. Ekki fullyrða að gögn séu ekki til af því að zip er ekki á staðnum. Ekki hlaða niður nýjum gögnum.
5. Skilaðu stuttri samþættingartillögu fyrir núverandi /winter-route Frá/Til entry point: hvaða fáar skrár þurfa breytingu til að geometry og data samþykkji sama brúaða par, identity/option/race/cache haldist og map/table fylgi sama applied vali. Engin ný föst leið í fellilista, almenn router-arkitektúr eða UI-endurhönnun. Hvað þarf að prófa fyrir báðar áttir og núverandi hring-/Vestfjarðapör?

## Ný eigandaregla um hringvalkosti

Eigandi samþykkti 2026-12-01 og #493 body var uppfært: lengri Hringvegsleið birtist aðeins ef heildarlengd hennar er að hámarki 100 km umfram styttri (<=100000 m; nákvæmlega mörk innan). Styttri sjálfgefin; raunverulegar leiðarlengdir, ekki loftlína/ETA/veður/öryggi. Reykjavík→Selfoss skal því ekki bjóða langan hring. Samanburður í réttri akstursstefnu, gömul option-slóð má ekki sýna aðra leið hljóðlega. Vantar samanburðarhæfar lengdir => gagnagat, ekki tilbúin gildi.

Þessi lota innleiðir EKKI regluna eða breytir gömlum valkostum. Skráðu aðeins hvar lengdir/valkostir liggja í núverandi samningi og hvort hún snertir fyrirhugaða brú eða þarf sérstaka litla innleiðingarlotu. Ekki láta aðskilda regluna stöðva gagnakönnun brúarinnar; ekki gleyma henni við næsta innleiðingarprompt.

## Afhending og samþykktarskilyrði

- Vista evidence.md með lítilli töflu: geometry/hnútar, áttir/forsendur, veðurpunktar, færðarkaflar, þekjugloppur, runtime-samningur; hvert atriði VERIFIED/INFERRED/UNKNOWN og nákvæm heimild. Ein lítil vistuð offline .mjs-könnun með JSON niðurstöðu nægir þar sem mæling er nauðsynleg; ekki nýtt audit-framework, engin myndafylki eða full56-pörun.
- GO aðeins ef fyrirliggjandi gögn styðja þessa afmörkuðu brú fyrir geometry og veður/færð með skýrum samþykktum forsendum og sýnilegum þekjumörkum. Annars BLOCKED með nákvæmri hindrun og minnstu næstu aðgerð. GO er gagnaniðurstaða, ekki heimild til innleiðingar í sömu keyrslu.
- Skráðu hvort áframhald til Ísafjarðar nýtir þegar studda keðju eða hefur sérstaka hindrun; ekki stækka í allar blandaðar leiðir í þessari lotu.
- cc-report.md: hvað var lesið/keyrt, niðurstaða, minnstu næstu breytingar og raunveruleg takmörk. Engar tilbúnar PASS-tölur. Focused existing próf aðeins ef þau skýra óvissa tengingu; engin fullsuite/lint/build fyrir docs-only gagnakönnun.

## Mörk og STOP

Engin lifandi Vegagerðar-/Open-Meteo-/kortaköll, nýjir lyklar eða dependency, greidd þjónusta, gagnasöfnun, backend-/UI-innleiðing, tier-samruni eða ný akstursforsenda. Ef varðveitt gögn duga ekki: skila nákvæmu BLOCKED, ekki byrja ótakmarkaða rannsókn eða biðja um samþykki áður en óháð gagnleg vinna er lokið. Óbindandi polish/herðing hindrar ekki GO. Engin breyting á landsmarkmiði eða sjálfvirk lokun #493/#492. Enginn commit/push/deploy/GitHub-write.

CC fylgir CURRENT READY_FOR_CC -> CC_IN_PROGRESS -> CC_COMPLETE með cc-report-slóð, stoppar bæði við GO og BLOCKED fyrir result review. Jonesy og Ripley meta áður en sérstakt brúar-innleiðingarprompt er samþykkt. Ekki sjálfvirkur review-hringur; þriðja umferð sama deliverable þarf eigandaákvörðun samkvæmt README.

## Jonesy-review

Bíður fyrstu yfirferðar. Meta hvort þetta sé minnsta nægilega gagnastaðfesting fyrir brúaða MVP-leið, ekki krefjast fullrar landsþekju áður en fyrsta brú er afhent.

---

## Jonesy review — umferð 1 (2026-12-01)

**Niðurstaða: SAMÞYKKJANLEGT með 6 bindandi viðbótum (B1–B6) fyrir approved-prompt-v1.** Umfangið er rétt: ein gagnastaðfesting á einni brú, engin innleiðing, engin full landsþekja. Kóðalestur Ripley stenst. En **prompt eins og það er skrifað ákvarðar nánast fyrirfram niðurstöðuna BLOCKED** (B1), og tvö atriði sem ráða úrslitum um „GO“ eru ekki nefnd: **blandaðar lengdir tveggja upplausna** (B2) og **Bröttubrekka er án veðurpunkts** (B3). Ég mældi þetta offline á varðveittum gögnum svo CC fái nákvæm viðmið til að endurskapa.

**Merking.** *Sandbox (mitt):* las `api/winter-route-geometry.js` (sérgreinar, junction-ids, allowlistar), `geometryDataset.js`, `westfjordsCombinedRegionDataset.js`, `budardalurHolmavikRoute.js`, `ringOptionsRoute.js`/`ringCompletionRoute.js` (punkta-/pair-töflur), `winter-route-data.js` (haus/imports), `winterRoutePairClassification.js` (framendi), `winter-route-places.json`-tilvísanir og `manifest.json`/`source-note.md` fyrir eigandapakka 2026-11-19; keyrði **hreinan offline lestur** með `composeGeometryPath` úr repo á `winter-route-geometry-pilot.json`, `westfjords-region-1-60-budardalur.json` og `westfjords-region-combined.json` (engin ný gögn, engin net-köll, ekkert skrifað í repo). *Ekki gert:* las ekki `infrastructure-audit.md`/`result-review.md` (eldri #493) eða CSV/PNG pakkans, ekki lifandi #493-body (treysti textanum um 100 km regluna), engin próf/lint/build, engin akstursheimild metin. Allar tölur hér að neðan eru **mínar mælingar til samanburðar**, ekki heimild: CC skal mæla sjálfur og skrá frávik.

### Staðfest við kóðalestur
| Fullyrðing Ripley | Niðurstaða |
|---|---|
| `winter-route-geometry.js` hefur innri `junction-1-60-baulan` ↔ `budardalur` | **Rétt:** `JUNCTION_PLACE_ID`, `isWestfjordsEntryPair`; hnúturinn er aldrei í 56-lista. |
| `westfjordsCombinedRegionDataset.js` les tier 0/EPSG:3057 sameinaðan grunn | **Rétt:** 88 línur, 2 connectors (−4 ≈5 mm, −5 ≈4,39 m), 6 endapunktar; **engar Hringvegarlínur** (athugasemd í kóða: junction→junction á þessu neti gefur „plausible but wrong“ langan krók). |
| ring-options/parity eru sérstök | **Rétt og strangara en lýst:** framendinn hefur **þrjár útilokandi identity-gerðir** (`region`/`option`/`generic`) í `identityKindFor`; blandað svar er viljandi hafnað. Engin cross-par (Hringur↔Vestfirðir) eru til neins staðar. |
| Hringgrunnur er tier 2 | **Rétt:** pilot = tier 2 (255 línur, WFS `vegnr1` + `wfs93`); Vestfirðir = tier 0 (`Vegagerdin-faerdferlar-WGS84.geojson`). |

### B1 — Brúin er cross-tier hnútur; prompt þarf flokkunina GO_CONDITIONAL (mæld staðreynd)

Tier 2 hefur línur 2753/3103 („Baulan-Norðurá“, IdButur 904050037) með sameiginlegan hnút (382885.8765, 480099.5847); tier 0 hefur Bröttubrekku (3544, IdButur 904070037) með fyrsta punkt (382885.8765386, 480099.5872449). **Bilið er 2,545 mm** (dy −2,5449 mm, dx −0,04 mm) — sama gatnamót tveggja upplausna. `geometryComposition.js` samsvarar **eingöngu bókstaflegu XY-jafnræði („no snapping, no epsilon“)**. Mælt: `composeGeometryPath` með tier-0-hnútinn sem endapunkt á tier 2 → **`unsupported / endpoint_not_in_graph`**; með tier-2-hnútinum → rúmar leiðir. Og tier 0 hefur engar Hringvegarlínur, tier 2 hefur engar Bröttubrekkulínur (mælt: 0 af 7).
Prompt segir „ný brú/epsilon/tilbúin lína er ekki heimiluð“ **og** „ekki sameina tiers“, en eina leiðin yfir er einmitt ný 2,5 mm tenging (fordæmi: −4 ≈5 mm og −5 ≈4,39 m, bæði merkt `estimated: true`, bæði sérstaklega samþykkt). Þá er niðurstaðan **fyrirfram BLOCKED** og rannsóknin segir ekkert nýtt. Binda:
1. Þrjár niðurstöður: **GO** (allt til staðar án nýrrar tengingar — mér sýnist það ekki mögulegt), **GO_CONDITIONAL** (gögn og leið til; ein tilgreind tenging krefst eigandasamþykkis) og **BLOCKED** (óvinnanleg hindrun). CC *mælir og leggur til* tengingu (hnútar úr báðum gagnasettum með sourceId/vertexIndex, mælt bil í mm, tillaga að frátekinni neikvæðri sourceId og `estimated: true`-meðhöndlun eins og −4/−5) en **býr hana ekki til, snap-ar ekki og breytir ekki gögnum**.
2. Staðfesta að bilið sé **upplausnar-/umreikningsmunur sama IDFERILL-hnúts** (3544 v0 = 2753 enda = 3103 upphaf skv. athugasemd í `westfjords-region-1-60-budardalur.json`), ekki raunveruleg topologíu-ólíkindi — og leita að öðru sameiginlegu hnútapari; tilkynna ef ekkert annað finnst.
3. Eigandi fær eina spurningu: samþykkja tenginguna (já/nei). Ekkert annað er „ný forsenda“ í þessari lotu.

### B2 — Lengdir tveggja upplausna má ekki leggja saman eða bera saman án merkingar

Mælt (planar, ekki akstursvegalengd): **tier 2 Rauðavatn → Baulan-hnútur ≈ 100 888 m** (um Hvalfjarðargöng, 46 slices, einstök leið), **tier 0 Baulan → Búðardalur ≈ 42 155 m** (7 slices: 3544, 3590, 2649, 3753, 2648, 2647, 2769; allar `forward`). Samanlagt ≈143 km er **blanda tveggja upplausna** (í endapunktatöflu Ripley (2026-11-11) munar tier −1 og tier 2 sömu leiðar um ~8 %; tier 0 gegn tier 2 hef ég ekki mælt). Krafa: skila lengd **per helming með tier-merki** og ekkert „heildarlengd“ nema merkt sem blönduð; ekkert sem er borið saman við 100 km regluna fyrr en samanburðarhæfar lengdir eru til (prompt segir sjálft: vantar lengdir ⇒ gagnagat). Skrá hvar lengd býr í núverandi samningi (`lengthM` í geometry-svari, `routeLengthM`/`routeLengthFraction` í `winter-route-data.js`).
**100 km reglan og brúin (mín áætlun):** tier-2 Rauðavatn→Egilsstaðir ≈615,3 km (norður) vs ≈665,6 km ef norðurleið er lokuð (+50,3 km) — reglan snertir því **núverandi** Rauðavatn↔Egilsstaðir/Seyðisfjörður (í dag án option, `identityKind: generic`), ekki brúna sjálfa; fyrir brúuð pör frá Egilsstöðum er suðurkrókurinn um +250 km, svo ein leið. Þetta eru áætlanir mínar (leiðir lokaðar með línuheitum), CC staðfestir eða leiðréttir; sérstök litla innleiðingarlota fyrir regluna er rétt ályktun.

### B3 — Veðurpunktar og færðarkaflar: Bröttubrekka er án punkts (mælt)

Veðurpunktar sem eru þegar til: tier-2 megin `raudavatn-route`, `grundartangi-route`, **`nordura-route` (sama hnút og brúin, 2753 vertex 2, z ≈61 m)**; vestan megin aðeins `budardalur-route`. **Enginn veðurpunktur á línum 3544/3590/2649/3753/2648/2647** (mælt með leit að sourceId í öllum punktatöflum). Hæsti punktur brúarinnar: **z ≈402,7 m við 3544 vertex 62, 8 484 m frá hnút** — um 8,5 km frá næsta punkti (nordura) og ≈33,7 km frá Búðardal; þ.e. **versti veðurstaður leiðarinnar er óþakinn**. Færðarkaflar (IdButur) eru til á báðum helmingum: ring-megin m.a. 904000037 (Hvalfjarðargöng–Grundartangi), 904040037 (Borgarnes–Baulan), 904050037 (Baulan–Norðurá); vestan megin í réttri röð 904070037 (Bröttubrekka) → 905030037 (Breiðabólstaður–Skógstagl) → 805030037 (Skógstagl–Búðardalur); CC staðfestir röðina úr slices og hvort `idbutur` sé ekki-null á hverri.
Fordæmi: B↔H var samþykkt með sýnilegu gati („enginn punktur fyrstu ~48 km eftir Búðardal“, P3c) — svo GO_CONDITIONAL með sýnilegu þekjugloppi er í samræmi við stefnu. Binda: (a) skrá gloppið sem **þekjumörk með km og z**; (b) CC má *nefna* núverandi hnúta sem **tillögur** (t.d. 3544 v62, hæsti punktur; sama aðferð og Þröskuldapunktur 3321 v47) en **býr ekki til punkt** og merkir hann „proposal, ekki samþykkt“; (c) eigandi/Ripley ákveða í innleiðingarprompti hvort gloppið er samþykkt eða punkti bætt við. Að sýna „full gögn í hvorum enda“ dugar ekki (prompt segir það sjálft).
Búðardalur sjálfur: tvö hnútagildi eru til (`oldNode` = 2769 v0, `insertedNode` 160,15 m frá — sá sem route-endpoint notar). CC skráir hvort er notað og að 160 m frávikið sé sýnilegt (`ownerCoordinateOffsetM`).

### B4 — Runtime-samningur: ný, fjórða identity-gerð; ekki ný pair-tafla fyrir hvert par

Núverandi: `region` (`regionVersion`), `option` (`selectedOption`+`policyVersion`+`datasetVersion`), `generic` (`datasetVersion`); `identityKindFor` og parity-próf hafna blöndun. Brúað par þarf **fjórðu gerð** sem ber **bæði** tier-2 `datasetVersion` og tier-0 `regionVersion` **og auðkenni tengingar** (annars gæti skyndiminni/race blandað eldri helmingi við nýjan). Tillagan (skref 5) skal nefna: fáar skrár (`api/winter-route-geometry.js`, `api/winter-route-data.js`, nýr lítill resolver eins og systureiningar, `src/pages/winterRoutePairClassification.js` + parity-próf `winterRoutePairParity.test.js`/`src/lib/…Parity.test.js`, skyndiminnislykill), og **ekki** frysta punktalista fyrir hvert par: ring-listar eru nú frystir per átt (`VARIANT_POINT_IDS`) en `nordura-route` er sameiginlegur skurðpunktur — punktar brúaðrar leiðar skulu **leiddir af núverandi röðuðum listum** (ring-hluti klipptur við `nordura-route`, vestur-hluti úr núverandi Vestfjarðalistum) til að forðast 30 óháð pör (5 hringstaðir × 6 Vestfjarðastaðir, 60 áttir). Skrá einnig hvernig þetta gengur með `identityKindFor`/UI-höfnun á blönduðu svari, og hvaða prófum (báðar áttir, núverandi hring-/Vestfjarðapör óbreytt, race/cache) þarf.

### B5 — Aðferð og sönnunargögn

Ein vistuð `.mjs` sem **importar** repo-föllin (`composeGeometryPath`, loaders) á varðveittum skrám — ekki endurútfæra hnútasamsvörun — og skilar JSON: hnútar (sourceId/vertexIndex/x/y/z), mælt bil, slices með `idbutur`, tier og lengd per helming, punkta-/færðarþekja, gloppalengdir. **SHA-256 á notuðum `server_data`-skrám** í JSON svo niðurstaðan sé endurkeyranleg. Viðmið til samanburðar (mínar): bil 2,545 mm; tier-2 100 887,77 m; tier-0 42 155,20 m; hámarks-z 402,70 m við 3544 v62, 8 484 m frá hnút. CC skal skrá hvort hann endurskapar þetta; frávik er niðurstaða, ekki villa. Skrá einnig áttir: samsetningin er **óstefnubundin** stysta leið; engar einstefnu-/stefnuforsendur eru módelaðar fyrir þessi pör (stefnureglur eru aðeins til fyrir Rauðavatn↔Selfoss) — því er „báðar áttir“ **INFERRED (samhverft)**, ekki VERIFIED, og `drivingAccess` er áfram `UNVERIFIED`.

### B6 — Zip-leit og afmörkun

Leitin er ekki nauðsynleg á vél notanda: **`docs/ai/tasks/ticket-501/owner-packages-2026-11-19/manifest.json`** skráir bæði zip-skjölin (`Island-verkefnispakki.zip`, `Island-med-Vegagerdar-ID-2026-11-19.zip`; frumrit í `Downloads`, **ekki í workspace**) og útdregnu möppurnar `project/` og `vegagerdin-ids/` (SHA-256 skráð). CC les manifestið og útdráttinn, skráir að zip-frumrit eru ekki í repo, og heldur áfram. Samkvæmt `source-note.md` inniheldur pakkinn **288 *tengitillögur*** (ekki staðfestar keðjur; `IdButur_stadfest` autt á öllum 164 röðum) — þær mega aðeins teljast **INFERRED/tillaga**, ekki VERIFIED tenging. Hvergi í þessari lotu má „tengingar úr zip“ koma í stað mældra hnúta úr geometry. Eigandi nefndi ekki nákvæmt zip-nafn; ef önnur zip finnast við `rg --files` (afmarkað við `docs/`, `server_data/`, `.local-artifacts/`, `outputs/`), skal það skráð með slóð og SHA, ekki sótt.

### Áframhald til Ísafjarðar
Mér sýnist það **nýta þegar studda keðju**: `budardalur|isafjordur` er í `WESTFJORDS_COMBINED_ALLOWLIST`/`westfjordsCompletionRoute` (tier 0); eina cross-tier skeytingin er sama Baulan-hnútur, svo **ein tenging ber allar 30 cross-pör**. CC skal staðfesta með mælingu á `budardalur→isafjordur` (leið og IdButur-röð) og skrá sérstaka hindrun ef einhver (t.d. veðurpunktar á leiðinni Búðardalur–Ísafjörður úr `WESTFJORDS_BATCH_POINTS`/completion), en ekki stækka í öll pör.

### Það sem stenst óbreytt
Engin forsendubreyting (56 staðir, MVP-merkingar, `geometry_only` ≠ akstursheimild); „ein small .mjs“ og „engin fullsuite“; CC stoppar við GO/GO_CONDITIONAL/BLOCKED; 100 km reglan er skráð en ekki innleidd; ekkert commit/push/GitHub.

### Mörk
Mínar tölur eru planar mælingar á varðveittum gögnum með núverandi `composeGeometryPath`, ekki akstursvegalengdir, ekki staðfest akstursheimild og ekki prófun á raunumhverfi. Ég las ekki lifandi #493 né CSV/PNG pakkans. Ekkert sjónrænt mat.

**Næst:** Ripley gefur út `approved-prompt-v1.md` með B1–B6 (orðrétt eða með afmörkuðum frávikum og ástæðu); engin önnur review-umferð nema eigandi biður.
