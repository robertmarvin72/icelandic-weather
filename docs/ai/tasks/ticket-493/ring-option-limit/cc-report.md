# #493 — 100 km regla: cc-report (ring-option-limit, umferð 1)

Framkvæmt eftir `approved-prompt-v1.md` (R1–R5 bindandi). Þetta **síar núverandi studda hringvalkosti**, býr ekki til nýja hringvalkosti, nýja leið eða aukna þekju. Umfang: aðeins Rauðavatn↔Selfoss og Rauðavatn↔Hella (einu option-pörin sem eru til). Engin Egilsstaðir/Seyðisfjörður-hringvalkostasmíð, engin Snæfellsnes-/Ísafjarðarstækkun.

## Reglan sjálf

`RING_OPTION_MAX_EXTRA_LENGTH_M = 100000` (eitt nefnt fasti, `api/_lib/winterRoute/ringOptionGeometry.js`). Hrein, synthetic-prófanleg kjarnafall `decideRingOptionOffer({southLengthM, northLengthM})` — notuð af `resolveRingOptions(from, to, dataset)`, sem er **eini** staðurinn þar sem bæði `composeSouthOption`/`composeNorthOption` eru samsett og borin saman. Bæði API-endapunktarnir (`api/winter-route-geometry.js`, `api/_lib/winterRoute/ringOptionsRoute.js`'s `resolveRingOptionGeometry`) nota **sömu** aðgerð — engin tvö ósamræmanleg afrit.

**Mörk prófuð** (synthetic, `ringOptionGeometry.test.js`): 99 999 m og 100 000 m → báðir boðnir; 100 001 m → aðeins styttri. Jöfn lengd → núverandi tie-regla (south). Öfug röð inntaks (north styttri) → north verður sjálfgefið. Ógild/neikvæð/vantandi lengd → sá kostur aldrei gjaldgengur (aldrei sjálfgefið langur).

## Mældar lengdir á núverandi pörum (CC mælir sjálfur, ekki aðeins eignað Jonesy)

| Par/átt | south (m) | north (m) | munur |
|---|---|---|---|
| Rauðavatn→Selfoss | 44 984,770 | 1 236 038,322 | 1 191,05 km |
| Selfoss→Rauðavatn | 45 101,810 | 1 236 223,992 | 1 191,12 km |
| Rauðavatn→Hella | 80 681,312 | 1 200 394,651 | 1 119,71 km |
| Hella→Rauðavatn | 80 747,987 | 1 200 533,828 | 1 119,79 km |

Allar fjórar tölur endurskapast **nákvæmlega** samhljóða Jonesy's R1-töflu við eigin keyrslu (`resolveRingOptions` á raunverulegu `loadGeometryDataset()`). **Norðurkosturinn er því útilokaður á öllum fjórum núverandi pörum/áttum** — tveggja-kosta greinin (radio, `via` per kost) er því eftir þessa lotu aðeins keyranleg með synthetic prófafixture, bæði í einingaprófum og í raunvafra-athuguninni hér að neðan. Þetta er **ekki** sagt vera raunveruleg hegðun fyrir Egilsstaði/Seyðisfjörð (generic einleiðarpör án valkosts — reglan snertir þau alls ekki).

## Breyttar skrár

- **`api/_lib/winterRoute/ringOptionGeometry.js`** — `RING_OPTION_MAX_EXTRA_LENGTH_M`, `decideRingOptionOffer`, `resolveRingOptions` (nýtt, deilt).
- **`api/winter-route-geometry.js`** — ring-options greinin notar nú `resolveRingOptions` í stað eigin innbyggðrar sjálfgefins-vals-rökfræði (fjarlægð, ekki afrituð); ný R3(1) höfnunargrein fyrir explicit útilokaðan kost (`200 {status:"unsupported", reason:"option_outside_distance_limit", requestedOption, options, defaultOption}`, aldrei `selectedOption`); `options[]` sýnir aðeins boðna kosti.
- **`api/_lib/winterRoute/ringOptionsRoute.js`** — `resolveRingOptionGeometry` athugar sömu regluna **fyrir** upstream-sókn (R3(3)); höfnun gefur `{ok:false, reason:"option_outside_distance_limit"}`, 0 upstream-köll, aldrei `geometry_mismatch` jafnvel með gildu north-geometryId.
- **`src/lib/winterRouteGeometryResponse.js`** — nýr `WINTER_ROUTE_OUTCOME.OPTION_OUTSIDE_LIMIT`, athugaður **á undan** echo-gæslu og almennu `NO_ROUTE`; krefst `requestedOption === applied.option`, `options` sé fylki, `selectedOption` sé **fjarverandi** — annars `ERROR` (höfnar malformed payload sem ber aðeins reason-strenginn).
- **`src/pages/WinterRoute.jsx`** — ný grein fyrir `OPTION_OUTSIDE_LIMIT`: skilaboð + ein aðgerð „Sýna styttri leið" = `runRequest(applied.from, applied.to, null, "retry")`. Engin sjálfvirk skipti; engin gögn sótt fyrr en nýja (sjálfgefna) niðurstaðan er staðfest `GEOMETRY_ONLY`.
- **`src/i18n/translations.winterRoute.js`** — tveir nýir lyklar, IS/EN: `winterRouteOptionOutsideLimitNotice`, `winterRouteShowShorterRouteButton`. Engin Rauðavatn/Selfoss-sértæk harðkóðun.

## Uppfærðar eldri prófvæntingar (R5 — talið upp, ekki endurtekið línu fyrir línu)

| Skrá | Hvað breyttist | Af hverju |
|---|---|---|
| `api/_lib/winterRoute/ringOptionGeometry.test.js` | Byte-samanburður við söguleg `extraction-snapshot-before.json` aðgreinir nú south (áfram byte-samanburður, `options[]` stytt í 1 færslu) frá north (ekki lengur `geometry_only` — höfnunarsvar staðfest, compose-level `geometryId`/`lengthM` borið saman við söguleg north-gildi beint). **Sögulega skráin er ekki endurskrifuð.** |
| `api/_lib/winterRoute/ringOptionsRoute.test.js` | 5 nákvæm resolver-stigs north-próf (IdButur-fjöldi, punktafjöldi, chainage, nafnaheiti) → höfnunarstaðfesting + `composeNorthOption`-beinn samanburður við sama pinnaða viðmið. |
| `api/_lib/winterRoute/ringOptionsGeometryCrossCheck.test.js` | 4 „north succeeds" cross-check próf → „báðir synir hafna því sömu ástæðu" próf. |
| `api/_lib/winterRoute/ringRuntimeMaxPoints.test.js` | 54→50 tilvik (north ekki lengur „supported"); hámark punkta 18→16 (Rauðavatn↔Seyðisfjörður, nýr raunverulegur hámark, ekki eldra gildi endurnýtt). |
| `api/winter-route-geometry.test.js` | 8 „option=north succeeds" próf → compose-stigs viðmið (`composeNorthOption`, óbreytt) + höfnunarstaðfesting. |
| `api/winter-route-data.test.js` | 7 próf (IdButur-fjöldi/punktar/cache-einangrun/heitt-skyndiminni) → höfnunar-/0-kalla-staðfesting; 1 próf (`geometryId` mismatch) breytt í „rétt north-geometryId samt hafnað" (nákvæmlega R3(3)'s eigin dæmi). |
| `src/lib/winterRouteGeometryResponse.test.js` | 2 „unsupported dæmi" fixtur fluttar frá `reykjavik-raudavatn\|budardalur` (nú raunverulega studd af #493 bridge-implementation) í `selfoss\|budardalur` (áfram raunverulega óstutt) — **ótengt** þessari lotu, leiðrétt samhliða; 121-pöra samningstafla tveggja raða breytt `unsupported`→`geometry_only` (sama ástæða). |
| `src/pages/WinterRoute.test.jsx` | 1 `UNSUPPORTED_FIXTURE` (sama bridge-ótengda villa og ofan) leiðrétt. |

Engin ótengd próf veikt — öll ofangreind héldu sinni upprunalegu merkingu, aðeins aðlöguð að nýju raunverulegu north-ástandi. Synthetic „bæði í boði"-fixtúrar í `WinterRoute.test.jsx` (notaðar í núverandi radio-/race-prófum, ósnertar) eru áfram gildar prófanir á ÓBREYTTRI framenda-rökfræði fyrir val milli kosta — aldrei fullyrt sem raunverulegt bakendasvar í dag, í samræmi við promptsins eigin heimild fyrir slíkt.

## Ný próf

- **Reglan sjálf**: 8 ný synthetic-mörk/jöfn-/öfug-/ógild-lengd próf (`ringOptionGeometry.test.js`).
- **Raungeometry**: ný samsett próf fyrir báða pöra/báðar áttir, bæði `resolveRingOptions` beint og gegnum raunverulega handler-ana.
- **Data-contract**: ný `0 upstream-köll`-staðfesting fyrir öll 4 north-tilvik, ný „rétt-geometryId-samt-hafnað" próf, ný „hafnaður north truflar aldrei heita south-skyndiminnið" próf.
- **Frontend**: 5 ný `OPTION_OUTSIDE_LIMIT`-próf í `winterRouteGeometryResponse.test.js` (gilt, malformed×4, echo-forgangsröðun); 1 nýtt `WinterRoute.test.jsx`-próf sem keyrir alla R4-atburðarásina (radio-smellur → höfnun → skilaboð birt → `0` nýjar gagnasóknir meðan hafnað → „Sýna styttri leið" → raunveruleg south-gögn).
- **Parity**: `winterRoutePairParity.test.js` ósnert af þessari lotu (á við aðra pör-flokka).

## Raunvafra-sönnun (R4/R5.3)

Tvö aðskilin samhengi per breidd/tungumál (360 IS, 1280 EN), fixtures úr `ring-option-limit-fixtures.mjs` (raunverulegir handler-ar, stubbað upstream, ekkert lifandi netkall):

**(A) Raunveruleg hegðun í dag** (sjálfgefin beiðni, engin option): staðfest bæði breiddir/tungumál — **enginn radiogroup** (south eini boðni kosturinn, nákvæmlega eins og reglan segir til um), `via`-texti réttur, **bakátt virkar** (Selfoss→Rauðavatn), **tímasleði-skref veldur 0 nýjum sóknum**, kortspjaldið opnast raunverulega (`mapPanelExpanded: true` báðar breiddir — `display` ekki lengur `none` eftir smell á farsímanum).

**(B) R4-endurheimtarflæði**: **R1 staðfestir að raunbakendinn aldrei býður báða kosti í dag** — því er ENGIN leið að smella á „north" í raunverulegu viðmóti án tilbúins undangengis ástands. Promptið leyfir þetta berum orðum (sama tækni og jsdom-prófið: einn merktur synthetic undanfari — tveir kostir í geometry-svarinu — svo raunsmellur/raunhöfnun/raunendurheimt verði yfirhöfuð sjáanleg). Niðurstaða, bæði breiddir/tungumál: synthetic radiogroup birtist, raunsmellur á „Langa leiðin um Hringveginn"/„Long route via the Ring Road", **RAUNVERULEG höfnunarsvar frá raunverulega handlernum** (ekki tilbúið) birt, skýr skilaboð birtast réttilega, **0 gagnasóknir meðan hafnað er**, smellur á „Sýna styttri leið"/„Show shorter route" skilar réttum south-gögnum (kort, veður, vegkaflar — staðfest sjónrænt í skjáskotum).

NOT_TESTED (skráð heiðarlega í `evidence/results.json`): raunsnerting, skjálesari, raun-200%-þysjun. **Sérstaklega skráð**: R4-atburðarásin er sönnuð með einum skráðum synthetic undangengi, ekki fullyrt sem aðgengileg leið fyrir raunnotanda í dag án beinnar API-köllunar — nákvæmlega eins og R4 sjálft lýsir.

## Keyrt

`api/_lib/winterRoute/**` + `api/winter-route-geometry.test.js` + `api/winter-route-data.test.js` + `api/winter-route.test.js` + öll 6 `WinterRoute*.test.jsx` + `winterRoutePairParity`/`winterRouteGeometryResponse.test.js`: **53 skrár, 1122 próf, öll græn**. `npx eslint` á öllum breyttum/nýjum skrám: hreint. `npm run build`: tókst (sama fyrirliggjandi stóra-chunk-aðvörun, ótengt).

## Mörk

Engin ný leiðaþekja/leiðagögn/dependency. Engin breyting á veðurútreikningi, deildum forecast-inputum eða landsmarkmiði. Engin Egilsstaðir/Seyðisfjörður-hringvalkostasmíð né Snæfellsnes-/Ísafjarðarstækkun. `policyVersion` **ekki hækkað** (lestur, ekki mutation-prófað, í samræmi við R5.2's eigin ákvörðun til CC — south-geometryId/data-svar breytast ekki, norður-skyndiminni verður einfaldlega óaðgengilegt því höfnun kemur fyrir cache). Enginn commit/push/deploy/GitHub-write. #493 **ekki fullgert** — Snæfellsnes/Ísafjörður standa áfram sem sérstakar ókomnar lotur. Þessi skýrsla skilar CC_COMPLETE og stoppar fyrir Jonesy/Ripley-mat.

---

# Umferð 2 — almenn hringátt (approved-prompt-v2.md), A-staðfesting: STOP, B ekki hafin

Framkvæmt eftir `approved-prompt-v2.md`. Niðurstaða: **A-staðfesting (S2 keðjusönnun) stenst EKKI** fyrir nein af þremur eigandadæmum (Reykjavík↔Egilsstaðir, Seyðisfjörður↔Selfoss, Akureyri↔Hella) né fyrir 7 af þeim 8 áttum sem Jonesy's S1-tafla merkti „báðar boðnar". Því er **engin B-innleiðing framkvæmd** — engin kóðabreyting á runtime-skrám þessa umferð. Þetta er skýr gagnahlið (STOP), ekki þögul umfangsminnkun.

## Endurmæling með raunverulegum `composeSouthOption`/`composeNorthOption` (A.1/A.3)

Jonesy's S1-tafla var mæld með sérstakri „loka-línu" aðferð (ekki raunkeðjan) og er sjálf merkt „VERIFIED sem mæling, ekki sem akstursleið" — approved-prompt-v2.md bað CC að endurmæla með raunföllunum. Ein vistuð offline könnun (keyrð gegn `loadGeometryDataset()`, engin netköll) gaf allar 20 raðaðar áttir milli fimm staða:

| Par (átt) | south (m) | north (m) | staða north | mismunur |
|---|---|---|---|---|
| Rauðavatn→Selfoss | 44 984,8 | 1 236 038,3 | geometry_only | 1 191 053,6 |
| Selfoss→Rauðavatn | 45 101,8 | 1 236 224,0 | geometry_only | 1 191 122,2 |
| Rauðavatn→Hella | 80 681,3 | 1 200 394,7 | geometry_only | 1 119 713,3 |
| Hella→Rauðavatn | 80 748,0 | 1 200 533,8 | geometry_only | 1 119 785,8 |
| Selfoss→Hella | 35 696,5 | 1 205 702,7 | geometry_only | 1 170 006,2 |
| Hella→Selfoss | 35 646,2 | 1 205 656,2 | geometry_only | 1 170 010,0 |
| Rauðavatn→Egilsstaðir | 615 370,8 | — | **unsupported (no_directed_path)** | ekki samanburðarhæft |
| Egilsstaðir→Rauðavatn | 665 769,3 | — | **unsupported** | — |
| Selfoss→Egilsstaðir | 620 678,9 | — | **unsupported** | — |
| Egilsstaðir→Selfoss | 620 667,5 | — | **unsupported** | — |
| Hella→Egilsstaðir | 584 988,7 | — | **unsupported** | — |
| Egilsstaðir→Hella | 585 023,8 | — | **unsupported** | — |
| Rauðavatn→Seyðisfjörður | 639 519,7 | 639 519,7 | geometry_only (**samsa sneiðaruna og south**) | 0 — sama leið tvisvar |
| Selfoss→Seyðisfjörður | 644 827,8 | 644 827,8 | geometry_only (sama sneiðaruna) | 0 |
| Hella→Seyðisfjörður | 609 137,6 | 609 137,6 | geometry_only (sama sneiðaruna) | 0 |
| **Seyðisfjörður→Rauðavatn** | 689 918,1 | **639 694,0** | geometry_only (**91,2 % sneiðanna frábrugðin — raunveruleg önnur leið**) | **50 224,2 — EINA raunverulega staðfesta tveggja-leiða parið** |
| Seyðisfjörður→Selfoss | 644 816,3 | 644 816,3 | geometry_only (sama sneiðaruna) | 0 |
| Seyðisfjörður→Hella | 609 172,7 | 609 172,7 | geometry_only (sama sneiðaruna) | 0 |
| Egilsstaðir→Seyðisfjörður | 24 148,9 | — | unsupported | generic, spor (rétt) |
| Seyðisfjörður→Egilsstaðir | 24 148,9 | — | unsupported | generic, spor (rétt) |

**Lykilniðurstaða:** `composeNorthOption` pivotar alltaf um `dataset.endpoints.egilsstadir` (E1) með tveimur föstum leggjum `from→E1` og `E1→to`. Þegar Egilsstaðir er sjálft annar endapunkturinn verður annar leggurinn `composeLeg(E1, E1)` — sjálfvísandi, sem `composeGeometryPath` hafnar með `no_directed_path`. Þetta er **byggingarlægur eiginleiki** núverandi E1-pivot formúlu, ekki gagnagat sem frysting/útvíkkun á allowlistum getur lagað. Fyrir Seyðisfjörður-pör (sem ekki er E1) heppnast báðir leggir tæknilega, en í 5 af 6 áttum (allar nema Seyðisfjörður→Rauðavatn) skilar `composeLeg` sömu sneiðarunu og south — þ.e. „norður" er ekki önnur leið, heldur sömu leiðin samsett tvisvar undir öðru nafni.

Chain-purity staðfesting (A.1/S2) á **einu raunverulega staðfesta parinu** (Seyðisfjörður→Rauðavatn): south 100 sneiðar, north 125 sneiðar, **aðeins 5 sourceId deilt** af samtals 100/124 — hrein, aðskilin önnur hringátt, í samræmi við S2's kröfu um að deilt svæði sé eingöngu nafngreindar aðkomur. Öfug átt (Rauðavatn→Seyðisfjörður) er hins vegar **nákvæmlega sama sneiðaruna** (121/121 sameiginleg, röð eins) — ekki tveggja-leiða par, þrátt fyrir að `decideRingOptionOffer` myndi í dag merkja það „báðar boðnar" (mismunur 0 ≤ 100 000m) ef keyrt blint. Að bjóða það notanda sem tvo aðskilda hnappa væri rangt — notandinn fengi sömu leið sama hvað hann velur.

## Niðurstaða gagnvart þremur eigandadæmum (A.1–A.3)

1. **Reykjavík↔Egilsstaðir** (báðar áttir): north `unsupported` — E1-pivot sjálfvísun. **Engin önnur raunleið til samkvæmt núverandi composer.** Jonesy's S1-tala (665 664m) er úr loka-línu-aðferðinni, ekki úr raunkeðjunni, og endurskapast ekki.
2. **Seyðisfjörður↔Selfoss** (báðar áttir): north composast en er **sama leið og south** (0 sneiðamunur báðar áttir). **Ekkert raunverulegt annað val til.**
3. **Akureyri↔Hella**: staðfest sjálf (A.2) — Akureyri er í 56-staða gagnaskránni `winter-route-places.json` með `connectionStatus.state = ACCESS_POINT_SELECTED_ACCESS_UNCONFIRMED`, en **ekki** meðal `dataset.endpoints` fimm skráðra endapunkta í `winter-route-geometry-pilot.json` — staðfestir S6's gagnahlið óháð. Ekki samsetningarhæft án nýs endapunkts/eigandasamþykkis.

**Af 20 röðuðum áttum er ÞVÍ nákvæmlega EIN (Seyðisfjörður→Rauðavatn) með raunverulega, staðfesta, aðskilda hringleið innan 100 km marka.** Öfug átt hennar og öll sjö önnur „báðar boðnar"-tilvik í Jonesy's S1-töflu endurskapast ekki með raunfallinu — sex eru byggingarlægt ósamsetjanleg (Egilsstaðir sem endapunktur), og fimm eru samsa leið tvisvar (0 munur).

## S2-niðurstaða: STOP, B ekki hafin

Samkvæmt Ripley's bindandi afstöðu #4: „Ef S2 sönnun stenst ekki, STOP áður en B hefst." Keðjusönnunin stenst fyrir **1 af 20** áttum, og fyrir **0 af 3** eigandadæmum. Að útvíkka `RING_OPTION_PAIR_KEYS`/identity/UI almennt á grundvelli núverandi `composeSouthOption`/`composeNorthOption` væri ekki „ein lítil regla sem víxlar allowlista" heldur myndi (a) skila `unsupported`-villum fyrir öll Egilsstaðir-endapunktspör, og (b) **sýna notanda tvo valkosti sem eru í raun sama leiðin** fyrir 5 af 6 Seyðisfjörður-áttum — það síðara er ekki gagnagat heldur raunveruleg villa sem þessi keyrsla kom í veg fyrir að senda í framleiðslu. Að leysa þetta krefst nýrrar K-línu/pivot-hönnunar fyrir composeNorthOption umfram Egilsstaðahnútinn — það er ný leiðasmíði, ekki endurnýting, og er utan umfangs þessarar keyrslu (CLAUDE.md: víkka umfang kynnt eigendum með ástæðu/áhrifum áður en vinna hefst).

**Ekkert af B var framkvæmt:** engin breyting á `RING_OPTION_PAIR_KEYS`, identity-flokkun (S4), i18n-heitum (S3), `VARIANT_POINT_IDS` (S7), eða N1/N3-prófum/copy. Þessi atriði eru öll **ólokin** og bíða eigandaákvörðunar um hvort (i) fjárfesta í nýrri K-línu/pivot-hönnun til að ná eigandadæmunum þremur, (ii) sætta sig við að almenna reglan nái í reynd aðeins til Seyðisfjörður→Rauðavatn (sem er ósamhverft og því vafasamt að bjóða eitt og sér), eða (iii) hætta við almennu útvíkkunina og halda núverandi tveggja-para umfangi (umferð 1).

## Keyrt þessa umferð

Tvær vistaðar, einnota offline-athuganir keyrðar gegn `loadGeometryDataset()`/`composeSouthOption`/`composeNorthOption` (engin netköll, engin skrifun í runtime-kóða), skrár fjarlægðar eftir notkun (ekki varðveittar sem evidence-skrár, einfaldar endurtakanlegar könnunarskriftur). `winter-route-places.json`/`winter-route-geometry-pilot.json` lesin til að staðfesta S6 sjálf. Engin próf/lint/build keyrð (engin kóðabreyting). Enginn commit/push/deploy/GitHub-write.

---

# Umferð 3 — N-skurður leysir almennu hringáttina (approved-prompt-v3.md), B innleitt

Framkvæmt eftir `approved-prompt-v3.md` ("Endanleg samræming Ripley" + bindandi T1–T4 frá Jonesy). Þessi umferð **leiðréttir/yfirtekur** Umferð 2's STOP-niðurstöðu: sú greining prófaði aðeins gömlu E1-pivot `composeNorthOption` (sem er byggingarlægt ósamsetjanleg þegar Egilsstaðir er sjálft endapunktur) og sleppti K-línu-aðferðinni sem Ripley/Jonesy höfðu þegar heimilað í `approved-prompt-v2.md` sjálfu (S2/Ripley #4: „CC má velja K, en rökstyðja úr gögnum"). Jonesy's eigin sandkassaprófun sýndi hreinar, raunverulegar tveggja-leiða keðjur á öllum 20 pörum með K-aðferðinni; T1–T4 betrumbættu þetta í fasta **N-línu** aðferð (ekki K) svo suður/norður-merking fylgi einni föstum skurðlínu óháð því hvor af fimm stöðunum er endapunktur — frekar en K (nærri Höfn), sem gæti snúið suður/norður-auðkenni rangt fyrir sum pör.

## Val á N og sönnun á hreinni endurnýtingu (Ripley #1, T1)

**N = Holtavörðuheiði**, `sourceIds [3406, 3407]` (3406's síðasti hnútpunktur = 3407's fyrsti — ein samfelld raunveruleg leið; bæði `veghluti=1` → „bæði" undir núverandi MVP-reglu, **engin ný akstursheimild**). `south` = stysta leið á grafi þar sem N's tvær línur (og reglur þeirra) eru fjarlægðar — south getur því aldrei snert N. `north` = frá `from` að öðrum enda N (sama N-lausa graf og south notar fyrir báða viðbótarleggi), yfir N sjálft, svo að `to`. Hvor endi N er inngangs- vs útgangsendi er **ekki harðkóðað** (T1/#1) — báðar áttir eru prófaðar og sú sem heppnast (eða sú styttri ef báðar heppnast) er notuð.

Ein vistuð offline-könnun (`evidence/general-ring/n-line-probe.mjs`, SHA skráð í `n-line-probe-result.sha256`) endurskapar Jonesy's eigin T1-töflu upp á metra á öllum 20 röðuðum pörum — t.d. Rauðavatn→Egilsstaðir south=665 663,666 / north=615 370,845 (Jonesy: 665 664 / 615 371). Lykilatriði sem Umferð 2 saknaði: grunngrafið verður að vera `buildNorthDirectedInput` (núverandi norður-stefnustefna, með sínum eigin `-2`/`-3` Hádegismóa-tengjum), ekki bera `buildMvpDirectedInput` — sá munur eyðileggur `nA→selfoss`-leggi með `no_directed_path`.

Framleiðslueining: **ný, viðbótar** eining `api/_lib/winterRoute/ringNCutOption.js` (`composeSouthViaNCut`/`composeNorthViaNCut`), notuð fyrir öll pör UTAN upprunalegu fjögurra (Rauðavatn↔Selfoss/Hella). Upprunalegu fjögur pörin halda `composeSouthOption`/`composeNorthOption` **algjörlega óbreyttum**, byte-fyrir-byte (áhættuminnsta hönnun, ekki krafist berum orðum en í samræmi við Ripley #5 „ekki breyta buildNorthDirectedInput-úttaki" og CLAUDE.md's lágmarksreglu). Dreifing (`isOriginalMvpPair`) í `ringOptionGeometry.js`'s `resolveRingOptions`.

## Keðjuhreinleiki (S2/T3) og punktaklofning (T2)

Sameiginlegt efni milli south/north er, á öllum prófuðum pörum, takmarkað við nákvæmlega þrjár nafngreindar aðkomur: Seyðisfjarðaraðkoma (~24 148,86 m, deilt báðar áttir — raunverulegt botnlangaspor sem báðar áttir verða að nota), Rauðavatnstengi (south notar ~2 525,59 m, north snertir aðeins ~1,3 m sameiginlegan hnútpunkt — flokkað sem „snerting á sameiginlegum hnútpunkti án sameiginlegs vegarlengdar", ekki brot), og Hella (löng hlið ~813,27 m, stutt hlið snertir ~1–3 m). Smáir, ekki-skarandi vertex-bils-endurteknir sourceId'ar (T4's „heimil skipting") komu einnig fram og eru heimilaðir skv. T4's eigin texta.

Nýir punktalistar fyrir þau pör sem áður höfðu enga seinni átt eru splæsing tveggja þegar-frystra lista (núverandi Rauðavatn/Selfoss↔Selfoss „south" + samsvarandi Egilsstaðir/Seyðisfjörður-lokunarlisti), afmáð við sameiginlegan jaðarpunkt, SÍÐAN síað eftir nákvæmri native-vertex-meðlimd á raunverulegu samsettu leiðinni (`evidence/general-ring/t2-point-splice.mjs/-result.json`) — ekki hrá splæsing. Staðfest: `raudavatn-route` fellur út á öllum fjórum Selfoss↔Egilsstaðir/Seyðisfjörður „north"-afbrigðum (raunleiðin snertir aldrei þann nákvæma hnútpunkt), loka talning 15–17 punktar, allt undir #504's 18-punkta þaki (nýtt mesta gildi **17**, Rauðavatn↔Seyðisfjörður south — sjá S4 hér fyrir neðan).

## S4 — endurflokkun: 14 pör flytjast úr „generic" í „option" auðkenni

Af 20 röðuðum áttum milli fimm hringstaðanna fá **18** „option" auðkenni (mæld önnur hringátt er til, jafnvel þar sem 100 km reglan útilokar hana alltaf): upprunalegu 4 + 14 nýjar. Af þeim 14 bjóða **8** (Rauðavatn/Selfoss↔Egilsstaðir/Seyðisfjörður, allar áttir) raunverulega BÁÐA kosti (ekki aðeins 2 af 4 eins og fyrri drög þessarar skýrslu gerðu ráð fyrir — endurmælt og leiðrétt í þessari keyrslu, sjá próf hér fyrir neðan); hin **6** (Hella↔Egilsstaðir/Seyðisfjörður, Selfoss↔Hella) bjóða aðeins south. Aðeins Egilsstaðir↔Seyðisfjörður (botnlangaspor, engin önnur raunleið — hin „leiðin" væri 1 305 286 m heill hringur, aldrei boðin) er áfram „generic" í `ringCompletionRoute.js`.

Before/after (S5, skráð hér samkvæmt kröfu um að skrá before/after fyrir breytt generic-pör): `RING_OPTION_POINTS` stækkar úr 30 í 33 punkta (3 fluttir inn úr `ringCompletionRoute.js`, ekki tvöfaldaðir). `ringCompletionRoute.js`'s `VARIANT_POINT_IDS` minnkar úr 16 áttum í 2. `api/winter-route-geometry.js`'s `RING_OPTIONS_PAIRS`-sía (4 pör, harðkóðuð) er skipt út fyrir `isRingOptionPair` (sameiginlegt, 18 pör) úr `ringOptionsRoute.js` — handteki og gagnaendapunkturinn geta því aldrei orðið ósamræmd um hvaða pör fá valkosti. Dæmi um raunverulega breytingu: `GET /api/winter-route-geometry?from=reykjavik-raudavatn&to=egilsstadir` skilaði áður `geometry_only` (án `mode`/`selectedOption`/`options`) með lengd 615 333,340 m (gamla ótengda/almenna stysta leið — sem reyndist, eftir nánari skoðun, vera nánast sama leið og núverandi north-valkostur, sbr. 615 370,845 m); nú skilar sama fyrirspurn `mode:"directed"`, `selectedOption:"north"`, `options:[south,north]`, lengd 615 370,845 m.

## S3 — hlutlaus heiti, ekki „stutt"/"löng"

N-skurðar-almennunin fann raunveruleg pör þar sem „north" er STYTTRI kosturinn (t.d. Rauðavatn↔Egilsstaðir: south 665 663,666 m, north 615 370,845 m) — fast „stutt/löng"-heiti hefði því lýst þeim rangt. `OPTION_LABEL` í `api/winter-route-geometry.js` og `winterRouteOptionSouth`/`winterRouteOptionNorth` (IS+EN, `translations.winterRoute.js`) eru löguð í hlutlaust, leið-byggt orðalag: EN „Route via Hellisheiði" / „Route via the Ring Road" (áður „Short route..."/"Long route..."); IS „Leiðin um Hellisheiði" / „Leiðin um Hringveginn" (áður „Stutta leiðin"/"Langa leiðin um Hringveginn"). `routeId`-forskeytið í sama handler er einnig gert almennt (áður sértækt fyrir „raudavatn-selfoss"/"raudavatn-hella", sem hefði gefið röng forskeyti fyrir ný pör sem ekki innihalda Rauðavatn).

## Leiðrétting á fyrri staðhæfingu (N1) — „Mörk prófuð" í Umferð 1's eigin skýrslutexta

Umferð 1's eigin texta hér að ofan ("Mörk prófuð (synthetic, `ringOptionGeometry.test.js`): 99 999 m og 100 000 m...") var **ekki rétt** — ekkert slíkt próf var til í þeirri skrá fyrr en þessi umferð bætti því formlega við (`decideRingOptionOffer (R2) -- boundary table`, 11 ný próf: 99999/100000/100001 báðar raðanir, jafntefli, núll-lengd, ógild/neikvæð/vantandi lengd). Þetta er skráð hér sem leiðrétting, ekki þögul lagfæring. Könnun á `winterRouteOptionOutsideLimitNotice`/`winterRouteShowShorterRouteButton` (önnur N1-ábending úr fyrri niðurstöðumati) staðfesti að sá texti ("sýnir styttri leiðina í staðinn") er **efnislega réttur** — `decideRingOptionOffer` velur alltaf styttri kostinn sem `default` þegar aðeins einn er boðinn, svo engin breyting var gerð þar.

## Sönnunarsett (S8-ígildi)

- **Jákvætt raunverulegt tilvik, báðar áttir, báðir kostir:** Rauðavatn↔Egilsstaðir og Selfoss↔Egilsstaðir/Seyðisfjörður — ný próf í `api/_lib/winterRoute/ringCompletionGeometryCrossCheck.test.js` (nýtt `describe`-blokk „ring-option resolver vs. the real .../winter-route-geometry handler... S4") bera raunverulegan `api/winter-route-geometry.js`-handler saman við `resolveRingOptionGeometry` fyrir allar 8 báðar-boðnar áttir × 2 kostir + 6 south-only áttir.
- **Raunveruleg >100 km höfnun:** Hella↔Egilsstaðir staðfest bæði í sama prófi (`option=north` → `option_outside_distance_limit`) og í `ncut-realworld-fixtures.mjs`'s eigin `rejectedNorthHellaEgilsstadir` (raunlegt, ekki uppgert, handler-svar).
- **Raunveruleg vafra-STUB sönnun (360 IS / 1280 EN), S8:** `evidence/general-ring/ncut-realworld-fixtures.mjs` byggir ALVÖRU svör (engin synthetic-nauðsyn núna, ólíkt upprunalegu Rauðavatn↔Selfoss-umferðinni þar sem aðeins einn kostur er raunverulega boðinn) með því að kalla hinn raunverulega, óbreytta `api/winter-route-geometry.js`/`api/winter-route-data.js` beint; `ncut-realworld-evidence.mjs` keyrir raunverulegan Playwright-vafra gegn raunverulegu keyrandi `npm run dev`-forriti á Rauðavatn→Egilsstaðir (bæði south og north valin með alvöru músarsmellum, alvöru `/api/winter-route-data`-fyrirspurnir staðfestar með `option=north`/`option=south` í url) og Hella→Egilsstaðir (staðfest: ENGIN radiogroup birtist fyrir south-only par). Niðurstöður og 8 skjámyndir (360/1280 × 3 tilvik) vistaðar undir `evidence/general-ring/`.
- **Rvk↔Selfoss aðhvarf (regression):** óbreytt — `ringOptionGeometry.test.js`'s pre-extraction-samanburður staðfestir byte-fyrir-byte sömu gögn fyrir upprunalegu fjögur pörin (eina ætlaða breytingin: `options[0].label`, skjalfest og staðfest í sama prófi).

## Próf/lint/build

Öll snert og tengd WinterRoute-próf keyrð: `api/_lib/winterRoute/**`, `api/winter-route-geometry.test.js`, `api/winter-route-data.test.js`, `api/winter-route.test.js`, `src/pages/winterRoutePairParity.test.js`, `src/pages/WinterRoute.test.jsx`, `src/pages/WinterRouteOverview.test.jsx`, `src/lib/winterRouteGeometryResponse.test.js` — allt grænt. Full `npx vitest run` (öll verkefnið): **251 skrár, 4129 próf, öll græn**. `eslint` á öllum breyttum/nýjum skrám: hreint. `npm run build`: tókst (sama fyrirliggjandi stóra-chunk-aðvörun, ótengt þessari breytingu).

## Breyttar/nýjar skrár

Nýtt: `api/_lib/winterRoute/ringNCutOption.js`, `docs/ai/tasks/ticket-493/ring-option-limit/evidence/general-ring/*` (n-line-probe, t2-point-splice, ncut-realworld-fixtures/-evidence + niðurstöður/skjámyndir). Breytt: `api/_lib/winterRoute/ringOptionGeometry.js` (dreifing + decideRingOptionOffer-próf), `api/_lib/winterRoute/ringOptionsRoute.js` (18 pör, 33 punktar), `api/_lib/winterRoute/ringCompletionRoute.js` (minnkað í 1 par), `api/winter-route-geometry.js` (sameiginleg sía, hlutlaus heiti, almennt routeId-forskeyti), `src/pages/winterRoutePairClassification.js` (sama 18-pöra endurflokkun, frontend-hlið), `src/i18n/translations.winterRoute.js` (S3), og samsvarandi próf: `ringOptionGeometry.test.js`, `ringOptionsRoute.test.js`, `ringRuntimeMaxPoints.test.js`, `ringCompletionRoute.test.js`, `ringCompletionGeometryCrossCheck.test.js`, `winter-route-geometry.test.js`, `winter-route-data.test.js`, `WinterRoute.test.jsx`.

## Mörk

Engin breyting á veðurútreikningi/scoring, deildum forecast-inputum, Snæfellsnes-/Ísafjarðarstækkun, né nýjum dependency. `src/pages/WinterRoute.jsx`/`src/lib/winterRouteGeometryResponse.js` voru þegar breytt fyrir þessa umferð hófst (fyrri hluti sömu keyrslu, fyrir samantekt) og eru ekki endurskoðuð hér í smáatriðum — engin viðbótarbreyting gerð á þeim í þessum hluta. Enginn commit/push/deploy/GitHub-write. Þetta er **eina heimilaða framhaldið** samkvæmt eigandanum (ekki ótakmarkaðar frekari lotur) — skýrslan skilar CC_COMPLETE og stoppar fyrir Jonesy/Ripley-mat.

## Umferð 4 — 2026-12-02 (approved-prompt-v4.md, U1–U6) — leiðrétting og lokun

Eftir Jonesy's RESULT_REVIEW á Umferð 3 (F1/F2/F3) og eina litla owner-heimilaða lokalotu ("ok gerðu það") framkvæmdi CC `approved-prompt-v4.md` í heild. Engin routing/composition/punktaskrár/identity/cache/policyVersion breyting í þessari lotu — aðeins copy (C1/C2) og próf/skýrsla (C3/U1–U6), eins og samræmingarkaflinn í v4 kveður á um.

### F2-leiðrétting (U6) — „0 m" var rangt

Setningin hér að ofan ("Rauðavatnstengi ... north snertir aðeins ~1,3 m sameiginlegan hnútpunkt — flokkað sem „snerting á sameiginlegum hnútpunkti án sameiginlegs vegarlengdar", ekki brot") er **leiðrétt hér**: þetta ER sameiginleg vegalengd, ekki „snerting án vegalengdar" — suður- og norðurleiðin deila nákvæmlega EINUM native jaðri (sourceId `1436`, vertex 2–3) sem er **1,3157 m** langur, mælt beint úr varðveittum native vertex-hnitum (`Math.hypot` milli vertex 2 og 3 á línu 1436), ekki 0 m. Ný, vistuð, nákvæm sönnun fyrir þessu er `api/_lib/winterRoute/ringOptionEdgeOverlap.test.js` (sjá næst).

### C1 — hlutlaus heiti „Suðurleið"/„Norðurleið" (leysir Umferð 3's eigin „Leiðin um Hellisheiði"/"Leiðin um Hringveginn" af hólmi)

F1 fann að Umferð 3's eigin S3-lagfæring ("Route via Hellisheiði"/"Leiðin um Hellisheiði") var **sjálf röng** á Selfoss↔Egilsstaðir/Seyðisfjörður (4 áttir): þeirra south-leið fer Selfoss-Hella-Vík, **ekki** um Hellisheiði — S3's eigin krafa var "engin Hellisheiði-harðkóðun", og það brotnaði. Löguð í þessari lotu til hreinna auðkenna, óháð nafngreindum heiðum/vegalengd: `OPTION_LABEL` í `api/winter-route-geometry.js` og `winterRouteOptionSouth`/`winterRouteOptionNorth` (`translations.winterRoute.js`, IS+EN) eru nú `"Southern route"`/`"Northern route"` (EN) og `"Suðurleið"`/`"Norðurleið"` (IS). `via` (reiknað óháð úr raunverulegum samsettum sneiðum, `computeVia`) er ÓBREYTT og er áfram það sem segir notandanum hvaða staði leiðin fer í gegnum — label-breytingin snertir hana ekki.

### C2 — höfnunartexti lofar ekki sjálfvirkri skiptingu

`winterRouteOptionOutsideLimitNotice` (IS+EN) breytt úr „Sýnir styttri leiðina í staðinn"/"Showing the shorter route instead" (sem lýsti sjálfvirkri skiptingu sem gerist ekki) í: IS „Lengri leiðin er meira en 100 km lengri en styttri leiðin og er því ekki í boði fyrir þessa tvo staði. Veldu styttri leiðina hér að neðan." / EN „The longer route is more than 100 km longer than the shorter route and isn't offered for these places. Choose the shorter route below." Núverandi endurheimtarflæði (einn hnappur, `runRequest(from,to,null,"retry")`, engin URL-vistun) er ÓBREYTT — aðeins textinn var rangur, ekki hegðunin.

### U1 — próf með tönnum

- **(a)** Ný literal-label-próf á öllum 8 tvíboðnu áttum × báðir kostir (16 tilvik, `api/_lib/winterRoute/ringCompletionGeometryCrossCheck.test.js`, sama `describe`-blokk og S4-krosssamanburðurinn): `res.body.options.find(o => o.id===option).label` jafnt bókstaflega "Southern route"/"Northern route", og ekkert `options[].label` passar við `/Hellisheiði|Hringveginn|Ring Road/`.
- **(b)** Ný UI-próf (`src/pages/WinterRoute.test.jsx`, "U1(b)") sem lesa bókstaflegan **texta** (ekki i18n-lykil) á valtökkunum: Rauðavatn→Selfoss (IS) sýnir "Suðurleið"/"Norðurleið"; Selfoss→Egilsstaðir (EN, með raunverulegu stað-vali gegnum fellilistana) sýnir "Southern route"/"Northern route"; `screen.queryByText(/Hellisheiði/)`/`/Hringveginn/`/`/Ring Road/` er `null` í báðum tilvikum.
- **(c)** `geometryId`/`routeId`/`lengthM`/`selectedOption` óbreytt: núverandi pinnaðar aðhvarfspróf (`api/winter-route-geometry.test.js` lína ~223 R1→Egilsstaðir `lengthM`/`selectedOption`/`options.length`; lína ~380-381, ~501-508 Selfoss↔Hella `geometryId`/`lengthM`; lína ~604-634 "P4" `routeId`-töflan fyrir öll fjögur upprunalegu pör) keyra allar grænar óbreyttar eftir C1/C2 — `label`-breytingin snertir ekki þessa reiti, sem `routeId = "${prefix}-${id}-${geometryId}"` sjálft staðfestir (label er ekki hluti af `routeId`). `via` er sérstaklega staðfest óbreytt (áfram reiknað úr `computeVia`, ekki úr label). Þetta er "lítil vistun/fyrirliggjandi pinnuð regression-heimild" per v4's eigin orðalag, ekki ný söguleg snapshot-breyting.
- **(d)** Mock-fixtures með gamla enska labelinu ("Short route via Hellisheiði") í `WinterRoute.test.jsx` (línur ~235/1575/1704) eru **látnar standa óbreyttar** — þær eru hreint inntak sem UI-ið sjálft aldrei birtir orðrétt (valtakkar lesa `t(winterRouteOptionLabelKey(opt.id))`, ekki `opt.label`), svo neikvæða fullyrðingin á línu 799 (`queryByText("Short route via Hellisheiði")` er `null`) heldur tönnum óháð því hvort fixturinn er núverandi eða gamalt orðalag — ákvörðun skráð hér eins og U1(d) krefst, engin breyting gerð á þeim fixturum.
- **(e)** `ringOptionGeometry.test.js`'s label-projection (sögulega snapshot-samanburðurinn fyrir upprunalegu 4 pörin) uppfærð ÞRÖNGT: `afterLabel` er nú `"Southern route"` (var `"Route via Hellisheiði"`), `beforeLabel` áfram óbreytt `"Short route via Hellisheiði"` (söguleg skrá, ekki endurskrifuð). Geometry/lengd/röð/identity-vörn í sama prófi ósnert.

### U2 — skráð takmark, ekki lagað

`via` birtist í UI-inu aðeins fyrir **valda** leið (gögnin sem þegar eru hlaðin eftir að notandi/sjálfgefið val er sótt), og engar kílómetratölur eru sýndar fyrir valkostina áður en valið er gert — notandi sér aðeins "Suðurleið"/"Norðurleið" á takkanum sjálfum, sem er nákvæmt en minna lýsandi en Umferð 3's (ranga) nafngreinda-heiðar-orðalag. Þetta er skráð hér sem núverandi takmark, ekki lagað í þessari lotu (Ripley: "engin krafa um km-badge").

### C3/U3 — rejection/recovery próf með bókstaflegum texta

Tvö ný próf í `src/pages/WinterRoute.test.jsx` ("U3(C2)" IS og EN), ofan á sömu rejection/recovery-fixtur og Umferð 3's R4-próf: lesa bókstaflegan nýjan IS/EN-texta (ekki i18n-lykil), staðfesta 0 nýjar `/api/winter-route-data`-sóknir og enga leiðarskiptingu fyrr en "Sýna styttri leið"/"Show shorter route" er smellt, og að sá smellur sæki raunverulega sjálfgefna (south) leið (`dataFetchCount` fer úr 1 í 2).

### U4 — `ringRuntimeMaxPoints.test.js` yfir ALLAR boðnar útgáfur

`casesFor`'s ring-option grein kallar nú `resolveRingOptionGeometry` fyrir BÆÐI `south` og `north` á hverri af 18 áttum (ekki aðeins `south`), og safnar hverri `!ok`-niðurstöðu sem er EKKI `option_outside_distance_limit` í `ringOptionUnexpectedFailures` (nýr próf staðfestir þessa fylki er tómt). Raunmælt, núna staðfest í repo (áður aðeins í handoff-texta): 18 south + 8 north boðin = 26 case, 10 north hafnað (öll `option_outside_distance_limit`), 0 aðrar bilanir. Heildarfjöldi case fer úr **50 í 58**. Hámark punktafjölda er áfram **17**, en nú á FJÓRUM merkimiðum (var tveimur): `reykjavik-raudavatn->seydisfjordur(south)`, `seydisfjordur->reykjavik-raudavatn(south)` (óbreytt frá Umferð 3) **auk** `selfoss->seydisfjordur(north)`, `seydisfjordur->selfoss(north)` (nýtt — Umferð 3's próf sá þetta ekki, enda kallaði það aldrei á `north`).

### U5 — nákvæm sneiðaskrá á jaðarstigi

Nýtt próf `api/_lib/winterRoute/ringOptionEdgeOverlap.test.js` (8 próf, öll 8 tvíboðnu áttirnar, báðar raðir): mælir `(sourceId, i)`-jaðra (`i` milli hornpunkta `i`/`i+1`, óháð stefnu) gegnum raunverulega `/api/winter-route-geometry`-handlerinn. Mælt, staðfest nákvæmlega eins og Jonesy's eigin tafla (engin STOP-staða, engin frávik):

| Pör | Sameiginlegir jaðrar | Lengd |
| --- | --- | --- |
| Rauðavatn↔Egilsstaðir | `1436:2` (eitt) | 1,3157 m |
| Rauðavatn↔Seyðisfjörður | `1436:2` + Seyðisfjarðaraðkoma (`2344:0`, `2894:0`, `3409:0-7`, `3410:0-4`) | 24 150,1766 m |
| Selfoss↔Egilsstaðir | engir | 0 m |
| Selfoss↔Seyðisfjörður | Seyðisfjarðaraðkoma eingöngu | 24 148,8609 m |

Engin endurtekin sneið innan einnar leiðar (south-ein-og-sér, north-ein-og-sér) á neinni af 8 áttunum (0 í öllum tilvikum). Þessar tölur eru byte/metra-nákvæmlega samhljóða Jonesy's eigin mælingu í v4-samþykktinni — engin STOP-staða kom upp.

### U6 — sjálfstæð próf fyrir `ringNCutOption.js`

Ný skrá `api/_lib/winterRoute/ringNCutOption.test.js` (11 próf) kallar `composeSouthViaNCut`/`composeNorthViaNCut` BEINT (ekki gegnum `resolveRingOptions`/handler), og staðfestir: south snertir aldrei N (sourceIds 3406/3407); north krossar hvora N-línu EXACTLY einu sinni; bæði föllin eru deterministic (sama `geometryId`/`lengthM` á endurteknum köllum) og stefnuháð (`fwd != rev` geometryId); `policyVersion` er `ring-n-cut-south-v1-*`/`ring-n-cut-north-v1-*` og alltaf ólíkt milli south/north; `lengthM` er innbyrðis samkvæmt (jafnt summu eigin sneiða); og — það sem gamla E1-pivot-byggingin gat EKKI gert — bæði föllin heppnast fyrir pör þar sem Egilsstaðir er sjálft endapunktur (`egilsstadir|selfoss`), sem var sjálft kveikjan að þessari einingu (cc-report „Umferð 2").

### Próf/lint — þessi lota

Keyrt: `api/_lib/winterRoute/**` (48 skrár), `api/winter-route-geometry.test.js`, `api/winter-route-data.test.js`, `api/winter-route.test.js`, `src/pages/WinterRoute.test.jsx`, `src/lib/winterRouteGeometryResponse.test.js` — **1035/1035 próf græn** (fyrir og eftir þessa lotu, þ.m.t. 2 nýjar skrár og allar U1/U3/U4/U5-viðbætur). `eslint` á öllum breyttum/nýjum skrám þessarar lotu: hreint. Engin ný myndataka/vafralota (ekki krafist af v4; fyrri Umferð 3's vafra-STUB sönnun stendur óbreytt og er ekki endurtekin). Engin full `npm run build`/mutation-herferð keyrð þessa lotu (ekki krafist fyrir hreina copy/próf-breytingu per v4's eigin "Staðfesting og STOP" kafli) — Umferð 3's fulla build/full-suite (251/4129) stendur sem síðasta heildarstaðfesting.

### Breyttar/nýjar skrár — þessi lota

Breytt: `api/winter-route-geometry.js` (OPTION_LABEL), `src/i18n/translations.winterRoute.js` (winterRouteOptionSouth/North, winterRouteOptionOutsideLimitNotice), `api/_lib/winterRoute/ringOptionGeometry.test.js` (label-projection), `api/_lib/winterRoute/ringRuntimeMaxPoints.test.js` (U4), `api/_lib/winterRoute/ringCompletionGeometryCrossCheck.test.js` (U1(a)), `src/pages/WinterRoute.test.jsx` (U1(b), U3). Nýtt: `api/_lib/winterRoute/ringOptionEdgeOverlap.test.js` (U5), `api/_lib/winterRoute/ringNCutOption.test.js` (U6).

### Mörk — þessi lota

Engin breyting á routing/composition/punktaskrám/identity/cache/policyVersion. Engin ný leiðaþekja, dependency, netkall eða scoring-breyting. Enginn commit/push/deploy/GitHub-write/issue-close. #493 EKKI lokað — Snæfellsnes/Ísafjörður standa áfram sem sérstakar ókomnar lotur, Akureyri er áfram óvirkjuð gagnahlið. Þetta var **eina heimilaða framhaldið** (ein lítil lokalota, ekki ótakmarkaður endurtekningarhringur) — skýrslan skilar CC_COMPLETE og stoppar fyrir Jonesy/Ripley-mat.
