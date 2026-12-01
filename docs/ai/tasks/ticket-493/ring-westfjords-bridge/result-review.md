# #493 — Hringvegur↔Vestfirðir brú: Jonesy result review (ring-westfjords-bridge)

## Jonesy result review — umferð 1 (2026-12-01)

**Niðurstaða: ACCEPT_WITH_NOTES — GO_CONDITIONAL er réttur og heiðarlegur útkomuflokkur.** CC afgreiddi lotuna eins og B1–B6 báðu um: endurskapaði allar viðmiðunartölur mínar án frávika, bjó hvorki til connector né veðurpunkt, lagði fram eina já/nei-spurningu og skráði eitt UNKNOWN í stað þess að fela það. Engin lagfæring á skýrslunni er nauðsynleg til að halda áfram. Fjórar athugasemdir (N1–N4) þarf næsta innleiðingarprompt að taka afstöðu til; N1 er sú mikilvægasta og breytir því hvernig eigandaspurningin ætti að hljóma.

**Merking.** *Sandbox (mitt):* keyrði `evidence/bridge-probe.mjs` óbreytt á varðveittum `server_data` (SHA-256 þriggja skráa **eins og CC skráði**) — úttakið `bridge-probe-results.json` er **bæti-fyrir-bæti eins og CC skilaði** (`cmp`); keyrði sjálfur atriði 13/14 (viðbótarkeyrsluna sem er ekki í vistuðu skriftunni) og þrjár eigin viðbótarmælingar (N1–N3 hér að neðan) með raunverulegum `composeGeometryPath`/loaderum í afriti í sandbox; ekkert skrifað í repo. *CC-fullyrt, ekki endurskapað af mér:* að engin `.zip` sé til á `docs/`, `server_data/`, `.local-artifacts/`, `outputs/` (`rg --files` hjá CC; ég hef aðeins hluta af trénu), að engin forecast-hnit/punktar séu á línunum utan þeirra sem ég leitaði að í `api/_lib/winterRoute/*.js` (mín leit stemmir, sjá N3), 288/164-tölur pakkans (INFERRED hjá CC sjálfum), og að engin `api/`/`src/`/próf-skrá hafi verið breytt (ég sá ekki `git diff`; treysti skýrslunni, **ekki staðfest af mér**).

### Samræmi við B1–B6
| Liður | Mat | Athugasemd |
|---|---|---|
| B1 þrjár niðurstöður, mæla en ekki búa til, ein já/nei-spurning | **Stenst** | GO_CONDITIONAL; −6 lagt til en hvergi skrifað; spurningin afmörkuð og aðgreind frá Bröttubrekku. Sjá þó N1 um orðalag. |
| B1(2) „sama IDFERILL-hnúturinn, leita að öðru hnútapari" | **Að hluta** | Bil 2,545 mm staðfest (dx 0,039 mm, dy 2,545 mm). `evidence.md` segir ekki beint hvort leitað var að öðru sameiginlegu hnútapari og að ekkert fannst; ég met það ekki hindrun (eina cross-tier tengingin er sama gatnamót), en það er óstaðfest. |
| B2 lengdir per helming með tier-merki | **Stenst** | 100 887,765 m (tier 2) og 42 155,203 m (tier 0) aðskildar; engin ómerkt heildarlengd. 100 km reglan skráð sem snertir ekki brúna. |
| B3 veðurpunktar/færðarkaflar/gloppatillaga | **Stenst** | z 402,6972 m við 3544 v62, 8 483,8 m frá hnút og 33 671,4 m frá Búðardal; `nordura-route` = sami hnútur og brúin; tillaga merkt „ekki búin til". IdButur-röð 904070037→905030037→805030037. |
| B4 runtime-samningur (4. identity-gerð, leiddir punktalistar) | **Stenst** | 6 atriða lágmarkstillaga; ekkert innleitt. Sjá N1 um skref 2. |
| B5 ein .mjs, SHA-256, viðmið | **Stenst** | Importar repo-föllin; viðmið endurskapað; áttir INFERRED, `drivingAccess` UNVERIFIED. Sjá N3 um tvö atriði í skriftunni. |
| B6 zip/manifest | **Stenst** | Manifest lesið, zip-frumrit ekki í workspace, 288 tillögur meðhöndlaðar sem INFERRED. |

### Sjálfstæð staðfesting mín (sandbox)
- **Probe-endurkeyrsla:** sömu SHA-256 (`e2abdc59…8274`, `a6f40d35…4480`, `e077fb36…535b`) og sama úttak, `cmp` án munar. Þ.e. gagnagrunnurinn er sá sem CC mældi og útkoman er ákvörðuð (engin handahófskennd/tímaháð hegðun).
- **Atriði 13/14:** Rauðavatn→Egilsstaðir **615 333,340 m**, →Seyðisfjörður **639 482,201 m** — nákvæmlega eins og CC.
- **Atriði 15 (+50,3 km) áfram UNKNOWN:** CC hafnaði að velja „norðurleiðina" sjálfur; það er rétt hegðun. Mín +50,3 km var áætlun af línuheitum, **ekki mæling**; ég dreg hana ekki sem staðreynd.
- **Eigin viðbótarmæling (sjá N1):** ein `composeGeometryPath`-köll með öllum línum merktum tier 2 og −6 tengingunni gefur Rauðavatn→Búðardalur **143 042,970 m** (54 slices; = 100 887,765 + 0,0025 + 42 155,203) og Rauðavatn→Ísafjörður **403 135,742 m** (91 slices). Án −6: `unsupported / disconnected_graph` — svo tengingin (eða skeyting tveggja kalla) er nauðsynleg, eins og CC segir.

### Athugasemdir

**N1 — `tier: 0` á −6 og „eitt kall með sameiginlegu tier-merki" eru ósamrýmanleg; spurningin „samþykkir þú −6?" er ófullbúin (hindrar ekki GO_CONDITIONAL, en þarf ákvörðun).** CC lagði til −6 með `tier: 0` sem tengir tier-0 hnútinn við tier-2 hnútinn. `composeGeometryPath` hafnar blönduðum tier-merkjum í einu kalli (mælt: `mixed_tier_input`, „line 3544 tier 0 != input.tier 2"). Mælt hjá mér: eina leiðin í einu kalli er að **endurmerkja allar línur í eitt tier** (tier-merkið er þá aðeins merkimiði, ekki upplausnarábyrgð), sem **færir upplausnarmuninn úr kerfinu**, og þá má ekki leiða tier-merki per helming af kallinu heldur **af upprunalegu `tier` hverrar línu/sneiðar** (annars brýtur það B2). Hin leiðin er tvö köll (tier 2 að tier-2 hnút, tier 0 frá tier-0 hnút) þar sem 2,5 mm samfellan er skjalfest metadata og **enginn connector fer inn í graf** — þá er eigandaspurningin um −6 raunar óþörf. Ripley verður að velja áður en eigandi er spurður; annars gæti eigandi samþykkt hlut sem útfærslan notar ekki. Engir sourceId árekstrar eru milli gagnasettanna (0 sameiginleg), svo `conflicting_identity_geometry` er ekki hætta í sameinuðu kalli.

**N2 — `estimated: true` er ekki gagnareitur í neinni skrá.** Núverandi −4/−5 (og pilot-connectorar) bera engan `estimated`-reit (mælt: 0 tilvik í öllum `server_data/*.json`); „estimated" er **venja í `evidenceRef`** (`pilot-connector:estimated-…`) og í athugasemdum. Tillaga CC (`estimated: true`) „speglar" því ekki fordæmið — innleiðing ætti að nota `evidenceRef`-forskeytið og ekki bæta við nýjum reit nema loader/schema leyfi. (Þetta var einnig ónákvæmt orðalag hjá mér í B1 — „`estimated: true`-meðhöndlun" átti við venjuna, ekki reit.) Samhliða: null-IdButur sneiðar eru skv. P3b aldrei sameinaðar í færðarkafla (`westfjordsCompletionRoute.js`/`westfjordsBatchRoute.js`); −6 þarf próf sem sýnir að hún klippir ekki 904050037/904070037 kafla.

**N3 — Tvö smáatriði í sönnunargögnum, hvorugt breytir niðurstöðu.** (a) `usesOwnConnectorsOnly: true` í skriftunni er **harðkóðað**, ekki reiknað. Mælt: Búðardalur→Ísafjörður (260 092,771 m, 38 slices) notar **aðeins −4** (0,005 m); −5 er ekki á þeirri leið. `evidence.md` atriði 18 segir „AÐEINS þær 2 tengingar" — réttara: „aðeins fyrirliggjandi null-IdButur tengingu (−4)". Niðurstaðan „engin ný tenging þörf fyrir þetta skref" stendur. (b) Veðurpunkta-leit (atriði 8) er `grep sourceId:` í `api/_lib/winterRoute/*.js`; mín eigin leit á sömu skrám gefur eingöngu 2769 (`budardalur-route`) — stemmir. Hún nær ekki til punkta sem gætu verið skilgreindir án `sourceId:` (t.d. hnit eða aðrar töflur); það er þekkt takmörkun, ekki galli.

**N4 — Bröttubrekka-gloppið og tengingin eru tvær aðskildar ákvarðanir; 100 km reglan er þriðja og sjálfstæð.** CC hélt þessu aðskildu (rétt). Næsta prompt þarf: (1) tengingarleið (N1), (2) afstaða til gloppsins: samþykkja sýnilegt gat (fordæmi B↔H) eða bæta við punkti (tillaga 3544 v62; þá verður að liggja fyrir hvort hann er `forecast`-punktur og hvernig `routeLengthFraction`/punktaröð breytist), (3) 100 km reglan sem sérstök lítil lota á núverandi Rauðavatn↔Egilsstaðir/Seyðisfjörður (+~50 km er áætlun, þarf mælingu með skilgreindri „norðurleið" línulista), ekki bundin brúnni.

### Mörk
Planar mælingar á varðveittum gögnum, ekki akstursvegalengdir né akstursheimild (`drivingAccess` UNVERIFIED, áttir INFERRED/samhverfar). Engin próf/lint/build keyrð af mér eða CC (CC segir það sjálft). Ég keyrði aðeins offline lestur í afriti í sandbox; ekkert skrifað í repo, ekkert commit/push/GitHub, engin net-köll. Ekkert sjónrænt mat. Ég las ekki lifandi #493, CSV/PNG pakkans né `infrastructure-audit.md`. #493 helst opið.

**Næst:** Ripley tekur lokaafstöðu og velur tengingarleið (N1) áður en eigandaspurningin er send; eigandi svarar þá einni skýrri já/nei-spurningu og afstöðu til Bröttubrekku-gloppsins. 100 km reglan fær sérstaka litla lotu. Engin önnur review-umferð nema eigandi biður um það.

## Ripley — lokamat gagnalotu og val tæknileiðar, 2026-12-01

**PASS á gagnastaðfestingarlotu; GO_CONDITIONAL fyrir næstu innleiðingu.** Engin app-innleiðing hefur farið fram. Ripley endurkeyrði evidence/bridge-probe.mjs óbreytt offline og staðfesti SHA-256 á bridge-probe-results.json fyrir/eftir: bæti eins. Bil 2,545157 mm og háhnútur 3544 v62, z402,6972 m, 8 483,825 m frá tengingu / 33 671,378 m frá Búðardal endursköpuð. Aðrar Jonesy-viðbótarmælingar eru áfram eignaðar honum. Engin tests/lint/build eða ný netköll nauðsynleg fyrir þessa gagnalotu.

### N1 — valið tvö composition-köll, engin -6 graf-tenging

Ripley velur minnstu leið sem varðveitir núverandi tier-reglu: samsetja hringhelming í tier2 og Vestfjarðahelming í tier0 í sitt hvoru kalli; tengja niðurstöður með nákvæmlega tilgreindum Baulan-endahnútum og skjalfestum 2,545mm samfellumun. Ekki endurmerkja upprunalínur í sama tier, ekki breyta composeGeometryPath eða sameina ósamrýmanleg tier-gagnasett. Enginn sourceId -6, engin null-IdButur sneið eða ný connector-lína í grafi. Tillaga CC um -6 er því ekki valin og já/nei-spurning um hana felld niður; ekkert slíkt samþykki þarf að biðja eiganda um.

Þetta er tæknival fyrir næsta prompt, ekki runtime-breyting í þessari lotu. Næsta implementation-prompt þarf að skilgreina samsetta identity/cache sem inniheldur báðar gagnaversionir og stöðugt auðkenni þessarar tilgreindu hnútasamsvörunar, preserve provenance/tier og aðgreindar lengdir. Samfelld framsetning má ekki fela 2,545mm mun eða gefa út blandaða lengd sem staðfesta akstursvegalengd. Ekki breyta núverandi hring-/Vestfjarða identity- eða þekjusamningi fyrir önnur pör.

### N2–N4 og afmörkun

estimated:true í CC-tillögu er ekki núverandi gagnareitur; það verður ekki bætt við. usesOwnConnectorsOnly er harðkóðað og er ekki mæling: Jonesy staðfesti að Búðardalur→Ísafjörður notar aðeins fyrirliggjandi -4, ekki -5. Niðurstaða um endurnýtingu keðju stendur, ekki sönnun um allar 30 blandaðar leiðir. +50,3km er óstaðfest áætlun Jonesy, ekki niðurstaða Ripley; 100km-regla áfram sérstök innleiðingarlota, ekki bundin þessari brú.

Raunverulegt óleyst eigandaatriði: Bröttubrekka hefur ekki eigin veðurpunkt í núverandi listum. Ripley mælir með að næsta afmörkuð innleiðing bæti við einum forecast-punkti við varðveittan háhnút 3544 v62, frekar en að samþykkja sýnilegt gat á þessum fjallkafla. Það felur ekki í sér nýja gagnaveitu, en er nýr punktur og þarf samþykki eiganda áður en prompt er fryst. Staðfesta WGS84 með núverandi vörpun, heiti/merkingu, route-fraction/röð í báðar áttir og núverandi fetch/caching/call-limit í næsta prompti; ekki framkvæma núna.

CURRENT CLOSED fyrir gagnalotu. Næst ein skýr eigandaspurning um Bröttubrekku-punkt; enginn sjálfvirkur annar review-hringur. #493 áfram opið. Enginn commit/push/deploy/GitHub-skrif eða app-breyting hér.
