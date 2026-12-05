# #493 — borgarnes-network: Jonesy result review

## Eigandasamþykki — 2026-12-05

Eigandi staðfesti „Þetta virkar“ eftir PASS-lokamat og prófunarleiðbeiningar fyrir Borgarnes↔Selfoss/Ísafjörð, víxlun og leiðarvalkosti. Skráð sem samþykki Borgarnes-lotunnar; nákvæm tæki/tungumál/einstök skref ekki tilgreind. PASS/CLOSED stendur fyrir undirlotu, #493 áfram opið fyrir frekari landsþekju. Engin commit/push/GitHub-lokunarheimild felst í skráningunni.

## Ripley — lokamat 2026-12-05

**PASS með skráðum minniháttar takmörkunum.** Borgarnes sem almennur Frá/Til-endi við11netstaði/22áttir er afhent. Jonesy ACCEPT_WITH_NOTES; óháð Ripley keyrsla borgarnesEndpoint.test.js, borgarnesRingRoute.test.js, winter-route-data.test.js, WinterRouteFixed.test.jsx og pages/winterRoutePairParity.test.js með --testTimeout=60000: **188/188 í5skrám**. Þar á meðal endpoint/punktar, merkt cache-gildi, fixed/general race-flæði og parity. Fyrri183færslu comparison/22átta mæling og693próf eru Jonesy-eignaðar; full4267/lint/build/browser13/13 CC-eignaðar, ekki ný Ripley-keyrsla eða sjónrænt PASS.

N1 sum road-section nöfn nota enn hrá íslensk source-heiti í EN á nýju10hringáttunum. Skráð lítil ófullkomin staðfærsla, ekki röng route/data eða ónot­hæft MVP; engin ný CC-lota fyrir hana sjálfkrafa. N2 per-IDBUTUR afstemming vantar: ósönnuð aðalskýring á lengdarmun dregin til baka með controlling clarification efst í cc-report.md og raunmælingar Jonesy eignaðar honum. Ekki fullyrt að full reconciliation hafi verið afhent; þetta er evidence-takmörkun, ekki sönnuð röng geometry. N3 hópur Tengistaðir samþykktur af Ripley sem nothæf núverandi framsetning, engin hópaendurhönnun. N6 fyrri tvöfixedpróf tengdust nú ómögulegri tveggja-fixed-para uppsetningu; núverandi fixed/general próf keyrð hér og græn, ekki fullyrt sjálfstætt að þau sanni sérhvert sögulegt atvik.

Reykjavík↔Borgarnes5punktar/bil22,9–23,1km samkvæmt Jonesy; Selfoss/Hella bil~48km, Ísafjörður umHrútafjörð106,3km áfram sýnt. F1/F2/road68 og eldri legacy-route varðveitt í samþykktu umfangi. DrivingAccess UNVERIFIED, planar-lengdir og stubbuð veðurgildi óbreytt mörk; engin net/raunveituprófun hér.

CURRENT CLOSED undirlotu, #493opið fyrir Akranes/Stykkishólm/Grundarfjörð/Ólafsvík og alla56. Næst eigandi prófar Borgarnes↔Selfoss og Borgarnes↔Ísafjörð, víxlar enda og kosti; síðan commit/push ákvörðun. Engin sjálfvirk viðbótar CC-/review-lota. Engin app/net/git/GitHub-aðgerð frá Ripley, aðeins docs-lokamat.

Reviewer: Jonesy (tæknilegur peer reviewer). Skoðað: CC-afhending samkvæmt `approved-prompt-v1.md` (Borgarnes sem almennur Frá/Til-endi, 22 áttir): `cc-report.md`, `evidence/measure/`, `evidence/browser/` og breyttar kóðaskrár (`borgarnesEndpoint.js`, `borgarnesRingRoute.js`, `ringNCutOption.js`, `mixedRingWestfjordsRoute.js`, `winter-route-data.js`, `winter-route-geometry.js`, `winterRoutePairClassification.js`, `winterRoutePlaces.js`, `winterRouteRoutes.js`, `WinterRoute.jsx`, þýðingar og prófaskrár).

---

## Jonesy result review — umferð 1 (2026-12-04)

**Niðurstaða: ACCEPT_WITH_NOTES.** Kjarninn stenst sjálfstæða mælingu: allar 22 áttir composast, fyrri áttir/pör eru bæti-fyrir-bæti óbreytt, endapunktur er einn lesandi úr 2819, O1/U1–U3 eru rétt útfærð og fixed-adapter breytingin er sú minnsta sem prompt heimilaði. Þrjár athugasemdir (N1–N3) eru ekki blocker fyrir niðurstöðuna en N1 er lítil, raunveruleg viðmótsvilla sem ég mæli með að laga áður en þetta fer lengra; N2 er skjalfestingargalli gegn skýrum fyrirmælum.

### Merking

*Mælt hjá mér (sandbox, offline, engin veituköll, ekkert skrifað í repo):* afrit af repo með CC-skrám yfirlagðar á forbreytingargrunninn; keyrði `resolveBorgarnesRingGeometry`/`resolveMixedRingWestfjordsGeometry` fyrir allar 22 áttir; keyrði fyrri resolvera (18 hring-valkosta, ring-completion, 29 mixed-pör í báðar áttir og báða valkosti, bridge) bæði á grunninum og á CC-útgáfunni og bar saman JSON; las dispatch/classification/WinterRoute-mismun línu fyrir línu; keyrði 12 prófaskrár í api/_lib/winterRoute og lib (187 próf græn) og 13 skrár í api/winter-route*, WinterRoute*, parity og lib (506 próf græn); mældi lengd per IDFERILL á tier 2 gegn tier 0 eigandapakkans fyrir Reykjavík→Borgarnes.
*CC-fullyrt, ekki endurkeyrt hjá mér:* heildarkeyrsla 4.267 prófa/256 skrár, `npm run lint`, `npm run build`, Playwright-lotan (13/13). Tvær prófaskrár (`ringOptionGeometry.test.js`, `WinterRouteFixed.test.jsx`) hlaðast ekki í mínu afriti því `docs/`-snapshotin vantar; það er umhverfi mitt, ekki villa hjá CC.
*Ekki skoðað af mér:* lifandi veður/færð, `drivingAccess`, sjónræn gæði. Ég leit á eitt skjáskot (Borgarnes→Selfoss, 360 px): hann sýnir 6 punkta og 48,1 km stærsta bil í samræmi við mælinguna; það er ekki sjónrænt PASS.

### Staðfest hjá mér

1. **Engar aukaverkanir á fyrri leiðir.** 183 færslur (18 hring-valkostir × báðar stefnur, 2 ring-completion, 29 mixed-pör × báðar áttir × bæði via, bridge) bornar saman fyrir/eftir: **0 frávik** í `geometryId`, lengd, `pointIds`, `idButurList`, `policyVersion`/`junctionVersion`; `datasetVersion` óbreytt. Breytingin á `ringNCutOption.js` (`resolveRingPoint` í stað `endpointPoint`) er því hegðunarvarðveitandi.
2. **22 áttir stemma við mínar fyrri mælingar.** Hring (km, punktar, stærsta bil): Reykjavík 66,454/66,615, 5, 22,9/23,1; Selfoss 111,553/111,597, 6, 48,0/48,1; Hella 147,199/147,294, 7, 48,0/48,1; Egilsstaðir 548,9, 14, 78,6; Seyðisfjörður 573,1, 16, 78,6 — **eitt boðið val í öllum 10** (norður-/suður-valkosturinn útilokaður með >100 km reglunni). Mixed: Búðardalur eitt (via-baulan 76,6), hin fimm bæði (munur 39,7–89,4 km), default via-baulan; stærsta bil 83,6 km (via-baulan) og 106,3 km (Ísafjörður via-hrutafjordur, mælt og skráð). Rangar áttir/tvítekin brot: 0.
3. **O1/U1/U2 rétt útfærð.** `borgarnes-kjalarnes-route` (3025 v0 = 49285 v2) og `borgarnes-hafnarfjall-route` (47042 v0 = 3741 v4, mörk Melasveitar skráð) eru í sérskrá, ekki í `RING_OPTION_POINTS`; birtast aðeins á suðurleiðum Borgarnes↔Reykjavík/Selfoss/Hella (aldrei á norðurleiðum eða Vestfjarðaleiðum) og í réttri röð; engin tvítalning á slice-mótum; WGS84 endurreiknað úr native (frávik frá legacy 2 mm). Reykjavík↔Borgarnes: 5 punktar, 22,9 km — eins og samþykkt viðmið.
4. **P1:** `borgarnesEndpointPoint` les 2819 síðasta vertex úr tier-2 gagnasafni með fullyrðingu um native-hnit; notað af ring-resolver, mixed-resolver og báðum handlerum. **P4:** aðeins `reykjavik-raudavatn|borgarnes` fjarlægt úr `WINTER_ROUTE_DIRECT_PAIRS`; `WINTER_ROUTE_OPTIONS`, `routes.js`, `winter-route.js` og legacy routeId óbreytt (skráarstimplar/diff). Sama-staðar-vörður haldinn með réttum rökum (backend skilar `endpoint_mapping_unavailable` fyrir borgarnes↔borgarnes).
5. **Raunverulegur galli fannst og var lagaður:** `isDataEligible` í `WinterRoute.jsx` þekkti ekki Borgarnes-hringpör (gagnaköll aldrei send) — lagfæringin sést í mismuninum og tvö ný íhlutapróf fylgja. Gott að raunvafra-lotan náði þessu.
6. **Cache/identity:** ring-pör fá aðskilda stefnu-bucket (`borgarnes-ring:` lykill), mixed deilir eftir sama kanónísku punktamengi; merkt-fetch próf fyrir egilsstadir↔borgarnes (báðar raðir) og borgarnes↔isafjordur (deild bucket) eru til staðar.

### Athugasemdir

- **N1 — Heiti vegkafla á 10 nýju hringáttunum eru ótýdd (viðmótsvilla, lítil).** `borgarnesRingRoute.js` setur `nameEn = nameIs` = hrá lína úr gagnasafni og notar hvorki `IDBUTUR_NAME_EN` né `IDBUTUR_NAME_IS_DISPLAY_OVERRIDE` úr `ringOptionsRoute.js` eins og fyrri 18 áttir. Mælt: á Reykjavík→Borgarnes birtist „Suðurlandsv. um Hádegismóa“ (skammstöfun; yfirskrift gefur „Suðurlandsvegur um Hádegismóa“) og „Hvalfjarðargöng-Grundartangi“ í EN-viðmóti (á að vera „Hvalfjörður Tunnel–Grundartangi“); á Borgarnes→Egilsstaðir norður hafa 12 af 29 köflum þýðingu í töflunni sem er ekki notuð. Sömu hráu heiti eru í mixed-einingu fyrir (óbreytt af CC), svo þetta er ósamræmi innan Borgarnes-pöra, ekki afturför. Raunvafra-lotan náði þessu ekki því EN-senan var mixed-par og IS-senan sýnir kaflalista aðeins undir „Sjá alla vegkafla“. Tillaga: nota sömu tvö kort í `resolveBorgarnesRingGeometry` (nokkrar línur) og bæta einu prófi.
- **N2 — Lengdarmunur gamalt/nýtt er ekki skýrður per IDBUTUR og orsök er fullyrt án mælingar.** Prompt (P4) krafðist lengdar per IDBUTUR og bannaði orsakafullyrðingu; `cc-report.md` fullyrðir „haversine vs planar … ein viðbótarleiðsla“ og `measure.mjs` handskrifar 70,566 km og IDBUTUR-listann. Mín mæling á sömu leið (66,454 km, 42 slices): línur sem leiðin notar **í heild** eru 43,41 km á tier 2 vs 44,25 km á tier 0 (**−1,9 %**, ~0,85 km); um 23,05 km liggja á línum sem leiðin notar **aðeins að hluta** (t.d. göng 56002: 4,77 af 5,77 km; 3794: 5,77 af 7,10; 2532: 6,38 af 6,66; 9923: 1,83 af 2,16). Mismunurinn 4,1 km er því að mestu sá munur að samsett leið sleppir hlutum lína sem fasta leiðin tók í heild (samanber að gamla P2 er 1,25 km frá nýju leiðinni) — líkleg skýring, ekki sönnuð hér; „aðferðarmunur haversine/planar“ stenst ekki sem aðalskýring. Ekki blocker: ný leið er samsett stysta leið og lengd er merkt „ekki aksturslengd“.
- **N3 — Nýr sýningarhópur með einum stað.** CC bjó til `WINTER_ROUTE_GROUP_GENERAL` („Connecting places“/„Tengistaðir“) með eingöngu Borgarnes, í stað þess að færa Borgarnes í núverandi netstaðahóp (prompt sagði „almennan netstaðahóp“). Virkar og er prófað, en merkimiðinn er óljós fyrir einn stað; eigandi/Ripley ákveða hvort hann verði eftir.
- **N4 — Veðurþekja Borgarnes↔Selfoss/Hella:** stærsta bil 48 km (Kjalarnes→Hellisheiði) því leiðin snertir ekki Rauðavatn-vertex; skráð heiðarlega, engin ný punkt (eins og prompt bannaði). Fyrir Reykjavík↔Borgarnes er bil 22,9 km áfram → 23,1 km öfugt; CC sýnir aðeins 22,9.
- **N5 (athugun):** `describeOption` fær `${from}-${to}` sem routeId-forskeyti í Borgarnes-greininni (stefnuháð), en fyrri ring-greinin notar stefnulaust forskeyti; ég sá engan neytanda sem skiptir máli, en prófa/staðfesta að `routeId` sé aðeins notað sem lykill á þeirri leið.
- **N6 (óstaðfest):** CC fjarlægði tvö `WinterRouteFixed`-próf (fixed↔fixed kapphlaup og Borgarnes-coverage-note) og fullyrðir að fixed↔geometry-prófið geymi sömu eign; ég hlóð ekki þá skrá og staðfesti það ekki.

### Opið / mörk

- Planar, offline, aðeins varðveitt gögn; engin veituköll; ekkert commit/push/GitHub frá mér; ekkert leyndarmál prentað; `drivingAccess` UNVERIFIED; stubbuð veðurgildi í raunvafra-lotu sanna ekki raunveitu.
- 106,3 km Djúp-bil og eftirstöðvar (#493: Akranes, Stykkishólmur, Grundarfjörður, Ólafsvík; heildarmarkmið 56 staðir) óbreytt og opin.
- Engin ný review-umferð á sama hluta nema eigandi biðji (README).

### Næsta skref

Ripley/eigandi: samþykkja ACCEPT_WITH_NOTES. Mæli með lítilli eftirfylgd fyrir N1 (nafnakort, ~10 línur + próf) og skrá N2 með per-IDFERILL tölunum hér í stað orsakafullyrðingar; N3 er val eiganda. Engin ný CC-lota nauðsynleg fyrir 22 áttirnar sjálfar.
