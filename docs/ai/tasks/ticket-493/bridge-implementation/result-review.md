# #493 — Brú og Bröttubrekku-punktur: Jonesy result review (bridge-implementation)

## Jonesy result review — umferð 1 (2026-12-01)

**Niðurstaða: ACCEPT_WITH_NOTES.** Innleiðingin uppfyllir I1–I5 og öll mín sjálfstæða mæling á raunverulegum handlerum stemmir við skýrslu CC. Engin villa fannst sem hindrar að Ripley taki lokaafstöðu. Fimm athugasemdir (N1–N5); **N1 er raunveruleg frávik frá „ekki breyta núverandi svörum“ og þarf ákvörðun Ripley**, hinar eru skráning á mörkum sönnunargagna.

**Merking.** *Sandbox (mitt):* staged breyttar skrár CC og keyrði þær í afriti í sandbox (engin skrif í repo, engin net-köll):
- **Próf:** `bridgeRoute.test.js`, `winter-route-geometry.test.js`, `winter-route-data.test.js` (228 próf), `ringOptionGeometry.test.js` með raunverulegu 503-snapshot, `winterRouteGeometryResponse.test.js`, báðar parity-skrár og `WinterRoute.test.jsx` (144 próf), `WinterRouteMap.test.jsx` (24) og `WinterRouteOverview`/`TimeSlider` — **öll græn**. `WinterRouteFixed.test.jsx` keyrði ég ekki (vantar `docs/…/c4-fixtures.json` í mínu afriti).
- **Eigin black-box mæling** á raunverulegum handler (`api/winter-route-geometry.js`) og `resolveBridgeGeometry`: sjá töflu.
- **7 mutation-neikvæðar stýringar** á afriti (envelope `tier` null→2; cache-lykill án `bridgeVersion`; punkturinn felldur út; validator tekur við tölulegu tier; lon punkts breytt um 6e-6°; bakátt meðhöndluð sem framátt; `geometryId` hunsar `bridgeVersion`): **allar sjö felldu að minnsta kosti eitt próf**; endurheimt = grunnlína 255/255 græn og skrár `cmp`-eins og staged.
- Skoðaði skjáskotin og las `bridge-evidence.mjs`/`results.json` (ekki sjónrænt PASS, sjá N2).

*CC-fullyrt, ekki endurskapað af mér:* 53 skrár / 1 120 próf græn, `eslint` hreint, `npm run build` tókst, „3 upstream-köll“ í I4-prófinu (prófið sjálft keyrt grænt hjá mér, talan ekki sérstaklega mæld), að engin lifandi net-köll hafi verið í prófum/vafra og að engar skrár utan listans hafi verið breyttar (sá ekki `git diff`). Ég keyrði ekki lint, build né vafraskriftuna (þarf dev-þjón/Playwright á fullu repo).

### Sjálfstæð mæling (sandbox) — samanburður við CC
| Atriði | Mín mæling | CC |
|---|---|---|
| Framátt Rauðavatn→Búðardalur: `status`, envelope `tier` | `geometry_only`, `tier: null`, `components` = [tier 2: 100 887,765 m; tier 0: 42 155,203 m] | sama |
| `lengthM` (summa) | 143 042,968 m; bakátt sama; 53 sneiðar, 253 hnit; **engin null-IdButur sneið** | sama |
| Báðir Baulan-hnútar | **eitt** par 2,545 mm í sundur í `coordinates` (vísir 78); 0 tvítekin hnit; bakátt er nákvæm spegilmynd framáttar | sama |
| `geometryId` | ólíkt milli átta; ræðst af báðum helmingum + `bridgeVersion` (mutation M7 sannar) | sama |
| Punktar framátt (km frá Rauðavatni) | 0 / 36,510 / 100,888 / **109,372** / 143,043 í röð `raudavatn`, `grundartangi`, `nordura`, `brottubrekka`, `budardalur` | sama röð |
| Punktar bakátt | `budardalur` 0 → `brottubrekka` 33,671 → `nordura` 42,155 → `grundartangi` 106,533 → `raudavatn` 143,043 | sama röð |
| Færðarkaflar | 13, enginn `unmapped`; fyrsti kafli 1410010037 ≈ 1 m (`isEdgeSegment`) — **sama og núverandi Rauðavatn→Egilsstaðir (1,3 m)**, fordæmi, ekki galli | 13 sneiðar |
| Óbreytt pör (stöður/ástæður) | `selfoss\|budardalur`, `egilsstadir\|budardalur`, `reykjavik-raudavatn\|isafjordur`, `reykjavik-raudavatn\|holmavik` → `unsupported`/`endpoint_mapping_unavailable`, `tier: 2` (eins og í dag); `junction-1-60-baulan\|budardalur` 7 sneiðar, `budardalur\|isafjordur` 38 sneiðar, `reykjavik-raudavatn\|egilsstadir` 119 sneiðar — óbreytt hegðun nema N1 | sama |
| Stærsta bil | 64,4 km milli Grundartanga og Norðurár (sjá skjáskot; texti er úr raunframenda) | sama |

### Samræmi við I1–I5
| Liður | Mat |
|---|---|
| I1 envelope `tier: null` + `components[]`, eigin `lengthNote`, validator víkkaður aðeins fyrir bridge, ein-tier svar hafnað | **Stenst** (M1 og M4 felldu próf). `components` hafa `order/tier/crs/lengthM/from/to/geometryId`; ekki `idbutur`/`sourceVertexRange` — prompt leyfði CC að velja lögun. |
| I2 punktur með föstum hnitum, óháð sannprófun, stærsta bil birt | **Stenst** (lat 64,86684473 / lon −21,51703603 = mitt viðmið; M5 felldi próf). Bakendi flytur ekki inn `src`. |
| I3 `isBridgePair` á undan `region`, gating-staðir, óbreytt blönduð pör | **Stenst** í kóða og mælingu. `identityKindFor` athugar bridge fyrst; `isDataEligible` fær `isBridgePair`. |
| I4 `bridgeVersion` fasti, `geometryId` ákvarðandi, cache | **Stenst með N3/N4** (athugasemdir um nákvæmni). |
| I5 röðun vinnu, engin ný gögn, ekkert fullsuite | **Stenst** skv. skýrslu; ekkert STOP. |

### Athugasemdir

**N1 — `tier` bætt við hverja sneið í öllum núverandi geometry-svörum, og sögulegt snapshot-próf var veikt (frávik, þarf ákvörðun).** `buildResponseSlices` skilar nú `tier` á **allar** sneiðar allra para (mælt: t.d. `junction-1-60-baulan|budardalur`, `budardalur|isafjordur`, `reykjavik-raudavatn|egilsstadir` fengu nýjan lykil). Til þess að `ringOptionGeometry.test.js` (503 P5(b), „bæti-fyrir-bæti við snapshot“) stæðist stripar CC nú `tier` úr sneiðum í prófinu. CC skráði þetta heiðarlega, og breytingin er aðeins viðbót (enginn lesari í `src` notar `slice.tier`; ég mældi að ekkert annað breyttist), en I5 sagði „breyta ekki núverandi svörum“. Tvær leiðir: (a) Ripley samþykkir sem skýrt skráða additive breytingu, eða (b) lítil lagfæring síðar: `tier` aðeins á brúarsneiðum (t.d. bætt við í bridge-greininni, ekki í sameiginlegri `buildResponseSlices`) og snapshot-prófið óbreytt. Ég mæli með (b) ef ekkert nýtir `tier` á hverri sneið; ekki blokkerandi. Engin þörf á annarri CC-umferð nema Ripley velji (b).

**N2 — Vafrasönnun er þynnri en skýrslan lætur líta út; ekkert sjónrænt PASS frá mér.** `results.json` geymir aðeins fyrirsögn, `brottubrekkaVisible`, fjórar millifyrirsagnir og beiðnafjölda. Röð 13 vegkafla, röð 5 veðurkorta og textinn „Stærsta bilið … 64,4 km“ eru **ekki** staðfest af skriftunni — þau sjást í 360×IS fullPage-skjáskotinu (ég skoðaði það; 1280×EN-skjáskotið sýnir aðeins efsta hluta síðu). Tímasleða-athugun skráir ekki að smellt hafi verið (`isEnabled().catch(() => false)`, svo „engin ný beiðni“ gæti átt við þótt ekkert væri smellt). **Kortið var ekki opnað** („Sjá leið á korti“ er samanfellt) og aðeins framátt var keyrð í vafra; bakátt er í einingaprófum. CC merkir sjálfur rétt snertingu/skjálesara/200 % sem NOT_TESTED. Ráðlegging: engin ný lota, en `cc-report` á ekki að kalla kort/röð „sjónrænt staðfest“ umfram það sem skjáskotið sýnir; Ripley/eigandi gætu viljað kortaskoðun á raunvafra áður en parið er kynnt.

**N3 — Upstream-cache-lykill notar ekki canonical `geometryId`/helminga-auðkenni.** Ripley bað um „canonical helminga-/geometry-auðkenni ásamt báðum dataset-versionum, bridgeVersion og punktaskrárútgáfu“. Lykillinn er `datasetVersion:regionVersion:bridgeVersion:vN` (án geometryId). Þar sem geometri leiðir af útgefnum gagnasettum og `bridgeVersion` er áhættan lág, og átt skiptir ekki lykli (rétt, mælt með prófi CC). Skrá sem frávik; engin aðgerð.

**N4 — Framendinn ber ekki saman `datasetVersion`/`regionVersion`/`bridgeVersion` milli geometry- og data-svars.** Hann ber saman `geometryId` (sem erfir `bridgeVersion` og helminga-`geometryId`) og krefst þess að allir þrír reitir séu til staðar í data-svari. Það er sama mynstur og aðrar identity-gerðir, og M7 sýnir að breyting á `bridgeVersion` breytir `geometryId`; en hrein `datasetVersion`-breyting án breytingar á geometríu myndi ekki höfnuð. I4 orðaði þetta strangar („version-mismatch → höfnun“). Lágt áhætta; skráð.

**N5 — Smáatriði (engin aðgerð).** Chainage-gildi (143,0430 km) telja 2,5 mm bilið en `lengthM` (143 042,968 m) ekki — munur 2,5 mm. `winterRouteGeometryResponse.js` í `src/lib` flytur nú inn úr `src/pages/winterRoutePairClassification` (CC skráði það). Fyrsti kafli 1410010037 ≈ 1 m birtist sem „mjög stuttur hluti leiðarinnar“ eins og á núverandi hringleiðum.

### Mörk
Planar mælingar, ekki akstursvegalengdir né akstursheimild (`drivingAccess` UNVERIFIED, áttir INFERRED). Ég keyrði hluta prófa (sjá framar), ekki fullsuite, lint, build né vafraskriftu. Veitukallafjöldi úr stubbun er CC-fullyrtur. Raunsnerting, skjálesari, 200 % og kort í vafra eru NOT_TESTED. Ekkert sjónrænt mat/PASS. Ekkert skrifað í repo; ekkert commit/push/GitHub. #493 er ekki fullgert: 100 km reglan og hugsanleg Ísafjarðarstækkun eru sérstakar lotur.

**Næst:** Ripley tekur lokaafstöðu og velur um N1 ((a) samþykkja additive, eða (b) litla lagfæringu). Engin önnur review-umferð nema eigandi biður um það.

## Ripley — lokamat fyrstu brúarinnleiðingar, 2026-12-01

**PASS fyrir afmarkað Rauðavatn↔Búðardalur MVP-par og einn Bröttubrekku-punkt.** Óháð Ripley-keyrsla: bridgeRoute.test.js, winter-route-geometry.test.js, winter-route-data.test.js, ringOptionGeometry.test.js, winterRouteGeometryResponse.test.js, WinterRoute.test.jsx og WinterRouteFixed.test.jsx — **395/395 í 7 skrám**, vitest run --testTimeout=60000. Kóðalestur staðfestir sameiginlegan bridge-resolver, tvö tier-aðskilin köll og tier:null bridge-envelope. Jonesy black-box/mutations/native mælingar og CC1120/lint/build/vafra eru eignaðar niðurstöður, ekki ný Ripley-vafrasönnun.

**N1 ákvörðun (a): samþykkt additive frávik.** tier-reitur á sneiðum eldri para er viðbót, ekki breytt hnit/röð/lengd. Jonesy staðfesti að ekkert annað breyttist og enginn núverandi frontend-lesari notar slice.tier. Ripley samþykkir sérstaklega þessa skráðu viðbót í þessari afhendingu; ekki kalla núverandi API-svör byte-fyrir-byte óbreytt. Snapshot-prófið stripar þennan eina reit og sannar því aðeins eldri sniðsprojection, ekki fullkomið byte-jafnræði. Þetta er frávik frá upphaflegum I5-mörkum, nú afgreitt í lokamati, ekki sjálfvirk heimild fyrir öðrum útvíkkunum. Engin ný viðgerðarlota vegna N1.

**N2–N5:** dagsett cc-report afmörkun leiðréttir vafraofmat. Kort opið/bakátt/smellur sleða í raunvafra ekki fullstaðfest hér; eigandi getur skoðað nýja parið í báðar áttir. Cache án canonical geometryId og field-by-field version-samanburður vantar miðað við prompt; lág áhætta samkvæmt Jonesy og sameiginlegum resolver/identity-prófum, samþykkt sem skráð takmörk þessa MVP án sjálfvirkrar herðingarlotu. 2,5mm chainage-munur og núverandi 1m edge-kaflafordæmi hindra ekki afhendingu.

Ný þekja: 54 studdar áttir af156, ekki landsþekja. Stærsta punktabil ~64,4km Grundartangi↔Norðurá áfram sýnilegt. Bröttubrekku-punktur ekki samfellt veðurþekjuloforð. drivingAccess UNVERIFIED/áttir INFERRED, raunsnerting/SR/200% og kort í vafra óprófað í þessu lokamati.

CURRENT CLOSED fyrir þessa undirlotu, #493 í heild opið. Næst eigandi skoðar nýju leiðina og ákveður commit; 100km regla og áframhald til Ísafjarðar eru aðskildar óunnar lotur, engin þeirra hafin sjálfkrafa. Enginn commit/push/deploy/GitHub-skrif eða app-breyting í lokamatinu.

## Eigandasamþykki — 2026-12-01

Eftir leiðbeiningar um að skoða Reykjavík↔Búðardal í báðar áttir, opna kort og prófa tímasleða svaraði eigandi: „Þetta virkar“. Skráð sem eigandamat/samþykki nýju leiðarinnar; nákvæm tæki, tungumál og einstök prófunarskref ekki tilgreind. Tæknileg prófunarmörk fyrri skýrslu eru ekki endurmerkt sem sjálfstæð mæling Ripley. PASS/CLOSED stendur fyrir undirlotu, #493 í heild opið. Engin commit/push/GitHub-lokun heimiluð eða framkvæmd með þessari skráningu.
