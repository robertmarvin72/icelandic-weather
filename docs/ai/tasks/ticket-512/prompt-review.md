# #512 — Tíu rannsóknarpunktar, tveir í samanburði

## Ripley initial prompt — umferð 1 — 2026-12-14

**Til Jonesy-review, ekki keyrsluprompt.** Markmið er lágmarks heill samanburður hvaða tveggja samþykktra FB-01–FB-10 sem er á núverandi Fjallabakssíðu. Eigandi heimilar nákvæm id/lat/lon allra tíu í opinberum gagnalista/korti (publication-approval.md). Ekki endurtaka birtingarspurningu eða almenna fyrirspurn til Jóns. #511 er samþykkt og production/mobile/refresh/noindex staðfest; ekki enduropna þá vinnu.

### Lesa og staðfesta fyrst

AGENTS/CLAUDE og docs/ai/README/CURRENT; issue-source/publication-approval hér; #511 implementation approved/report/review; #484 csv-gpx-crs og fb-reference-mapping lokaniðurstöður; #507 point-selection. Lesa points/core/snapshotCache/API, DEV-plugin/manifest/budget og hook/presentation/síðu/kort/próf. Núverandi staða: margar skorður eru hardcoded við tvo punkta: manifest/hook/map/cache; `assignPrimaryAndSecondary` velur hinn af tveimur og virkar ekki fyrir sjálfstætt A/B-val úr tíu. API er fast parameterlaust og sækir alltaf báða. Engin appbreyting í prompt-gerð.

### A — sannanlegur gagnalisti, ekki ný kortlagning

Lesa upprunalegu `C:/Users/Notandi/Downloads/points.csv` (væntur SHA256 `8dd37726bf4d26419170ab1ba51b56be15301efca84ce3fc37bd6c5a351aa5e6`, 604 bytes) eða staðfest sama eintak. Ekki afrita frumskrá í repo. Staðfesta einstök FB-01–FB-10, finite/range lat/lon, finite ele og upprunadálka í minni; núverandi FB07/08 server-hnit verða að passa við þau sömu gildi. Engin endurvalin/reiknuð/giskuð hnit. Vantar uppsprettu/misræmi → STOP með nákvæmri afmarkaðri hindrun.

Skila `point-audit.md` með einni röð per ID: upprunasönnun/hash, hnit/hæð valid booleans (ekki tölugildi), fyrri flokkun, birtingarheimild og live-gagnastöðu. Fyrri niðurstaða: FB07 NEAR_REFERENCE, FB08 AMBIGUOUS, hinir átta UNKNOWN gagnvart aðeins fjórum viðmiðum; engin NAME_SUPPORTED. UNKNOWN er ekki sönnun um að punktur sé utan Fjallabaks og er ekki sjálfvirk útilokun fyrir samþykkta rannsóknarveðursýnatöku. Allir tíu mega vera tiltækir sem research candidates ef uppruni/birtingarheimild standast; sýna óstaðfesta svæðisaðild á UNKNOWN og AMBIGUOUS í vallista/punktaupplýsingum/samanburði. Ekki endurkeyra GIS/GPX/geocoding eða leita nafna. Engin ele í public projection; hrá hæð/datum áfram óstaðfest eins og áður.

Útvíkka server allowlist með aðeins id/lat/lon og litlum fyrirvarareit ef nauðsynlegt; nöfn áfram hlutlaus „Rannsóknarpunktur FB-xx“/EN. Ekki líma staðarnöfn á nálæga punkta. Ekki prenta hnit í skýrslum/test fixtures/skjáskotum; samþykkt server-points skrá er réttur geymslustaður.

### B — sókn fyrir tvo valda, með föstum mörkum

Varðveita `GET /api/fjallabak-research` án query sem backwards-compatible default FB07/08. Bæta við nákvæmlega einni leyfðri query-formu `?ids=FB-01,FB-02` með tveimur aðskildum allowlisted ID. Raða þeim kanónískt í client-request/cache-key svo öfug A/B-röð tvöfaldi ekki cache. Server staðfestir nákvæmlega tvö ids, engar tvíteknar query-breytur/auka params/frjáls hnit/host/breytur/tímar; að öðru leyti 400/405/no-store/0 upstream eins og #511. Enginn almennur proxy/public fallback.

Svar inniheldur **allan leyfðan points-katalog** (aðeins samþykkta reiti/fyrirvara) en `results` aðeins tvo umbeðna. Upphaf síðu sækir sjálfgefið FB07/08, ekki tíu veðurspár. Val á nýju pari sækir aðeins það par, A/B swap sama pars sækir ekki aftur. Opnun korts/details eða breyting spátíma sækir ekki veður. Engin forsókn allra para/punkta eða sjálfvirkur poll.

Minnsta lausn með núverandi #511-rökum: refactor snapshot-cache í sjálfstæða bucket-state fyrir kanónískt par (hámark 45 pör fyrir 10 punkta), sama TTL15/failure-backoff15/max-stale60/single-flight og L2 heilu-pars fallback. Engin shared global lastGood milli para, svo A/B fari aldrei í rangt par. Ekki nota DEV ótímabundið point-cache í production. Ekki ný DB/schema/dependency/þjónusta. Ekki kalla CDN/module-cache harðan kvóta.

Sama-par concurrency = mest tvö provider-köll per refresh; annað par þarf hugsanlega tvö ný köll, jafnvel þótt annar punkturinn hafi sést áður — þessi takmörkun er heiðarlega skráð. Þetta forðast 10 köll á hverja opnun en dregur ekki fullkomlega úr tvítekningu þvert á pör. Í keyrsluskýrslu tölusetja verstafall per heitt instance (45 pör × 192 = 8640 tilraunir/24h miðað við samfellda notkun allra para; venjulegt eitt par 192; cold starts/instances bæta við). Engin sjálfvirk keyrsla allra para. Ekki byggja flóknara almennt per-point cache nema Jonesy sýni að einfaldari pair-cache geri MVP rangt/ónothæft; ekki innleiða nýja infra fyrir óskilgreinda mögulega umferð.

Customer-only auth, 11 breytur/168 UTC/96h-saga/maskun/einingar/projection/timeout/no redirects frá #511 óbreytt. Sömu cache-header reglur: fresh both-ok CDN60, annars no-store. Kanónísk query afmarkar CDN-variantana við endanlegt safn; ekki álykta ósanna CDN-key-meðhöndlun sem vörn.

### C — sjálfstætt A/B-val og kort

Báðir vallistar og kort sýna alla tiltæka punkta. Upphaf FB07/08 eins og nú. Að velja nýjan punkt í A heldur B óbreyttum nema A sé valið núverandi B, þá **skipta A/B**; samsvarandi regla fyrir B. Kortsmellur velur A samkvæmt sömu reglu. Prófa t.d. FB01/FB10, FB03/FB06 og swap, ekki bara fyrsta tvíeykið. Enginn third-point valkostur endurstillir hitt slotið sjálfkrafa.

Kort fitBounds fyrir alla punkta á opnun, skýr A/B merki en hlutlaus merki fyrir hina, popup með réttu ID/fyrirvara. Lazy-load og mount-on-open/disclosure/mobile/IS/EN/dark/noindex/engin opinber nav-tenging áfram.

Hook ræður við katalog >=2 í stað length===2. Gagnasókn fylgir kanóníska parinu; abort/obsolete-response-vörn tryggir að hæg gömul niðurstaða geti ekki yfirskrifað nýtt par. Engin röng gömul gildi undir nýjum punktahaus meðan hleðsla stendur. SelectedTimeIso varðveitt ef það er á væntum nýjum ás, annars velja gildan sjálfgefinn tíma. A/B bera alltaf saman sama tímastimpil með lookup, ekki index-fallback. Sameiginleg °C/time axes úr völdum tveimur einum; aðrir átta hafa ekki áhrif á kvarða eða fetch. Stöðuvillur/hlutabilanir/stale sýnileg, ekki föld í details.

DEV áfram nothæft án þess að endurskrifa núverandi private tveggja-punkta manifest eða afnema fyrri verification-budget. Einfaldast nota samþykktan server-katalog í owner-demo DEV en skilja validation/private manifest og verification mode óbreytt; skrá nákvæmlega valda aðferð. Stöðva ef það krefst að núllstilla persisted prófunarteljara eða víkka eldri live-heimild. Production-prófun á tilbúnum gögnum verður að sýna tíu-punkta-flæðið óháð DEV leið.

### Prófun og raunveður — skýrar afmarkanir

- Markviss próf: katalog/10 unique IDs/uppsprettujafnræði gömlu tveggja án hnitaafrita; þrjú ólík pör/swap/keep-other/duplicate invalid; method/query whitelist og 0 upstream við höfnun; cold page mest2 upstream, same-pair cache/single-flight, ólíkt par/sérstakt error/stale/expiry og enginn krossparaleki; UTC/coverage/einingar og bad response áfram.
- Hook/UI async: öfug svararöð, abort/StrictMode, valinn tími, loading/error/partial/stale, correct headers/data, allar10 options/markers og fyrirvarar IS/EN/mobile. Browser synthetic á síma/tölvu (intercept fyrir goto, engin real API/OSM-köll), prófa ytri punkta og fitBounds. Vistun nokkurra nauðsynlegra screenshots + stutt script eftir fyrirliggjandi mynstri, ekki heilt nýtt test-framework.
- Keyra viðeigandi Fjallabak API/core/cache/hook/UI/UTC/DEV tests + lint/build. Leak-scan eins og #511, public samþykkt hnit ekki leyndarmál en ekkert ele/raw tracks/key/private manifest til clients/builds. Fyrri tvíeykis regression áfram.
- **Engin ný live veðurköll í þessari innleiðingarkeyrslu**, engin key/.env-leit. Raunveðurgæði hinna átta eru NOT_TESTED, ekki PASS frá mocked tests. Afhenda stuttan fyrirliggjandi-API post-deploy checklist fyrir eiganda: velja fjögur pör sem ná yfir nýju átta, þ.e. 01/02,03/04,05/06,09/10, staðfesta 168h/einingar/göt/per-point errors og skrá fetchedAt; hámark8 nýjar customer-tilraunir ef cache miss, engin retry/backfill. Þetta er áætlun, ekki núverandi framkvæmdarheimild fyrir agent-live/deploy.

### Afhending og STOP

`point-audit.md` + `cc-report.md`: hvers punktar heimildir/flokkun/live-staða, skrár/diff, test/browser evidence og cache-kostnaður, sýnileg PARTIAL/óprófað. Heildar-#512 verður ekki full-PASS ef nýju raungögnin hafa ekki verið staðfest. Hverfi einhver punktur vegna raunverulegrar input/birtingarhindrunar, skrá hann sérstaklega og halda honum utan public til lausnar, ekki búa til gögn eða merkja UNKNOWN sem heimildarhöfnun.

CC fylgir CURRENT READY_FOR_CC → CC_IN_PROGRESS → cc-report → CC_COMPLETE. Jonesy skrifar result-review. Enginn stage/commit/push/deploy, GitHub-/Drive-skrif, ný lykilsókn, birting annarra GPS-gagna, stigagjöf/röðun/aðkomu-/snjófærisfullyrðingar, ný þjónustusvæði/dependencies/schema. Stöðva aðeins við sýnt vandamál utan samþykkts umfangs, ekki optional polish. Fyrri #511 skjöl óbreytt; ócommittaðar lokanótur #511 eru eigandans gögn og varðveittar.

---

## Jonesy review v1 — 2026-12-14

Hlutverk: Jonesy (tæknilegur peer review). Ekkert innleitt; engin Git/Drive/GitHub-aðgerð, engin veður-/API-köll, engin `.env*`-opnun. Ég opnaði ekki `points.csv` (einkainntak utan repo) og staðfesti því ekki hash/dálka — það er CC-skref A.

### Niðurstaða: APPROVED með skilyrði M1 (ein stutt skýring í prompt) og athugasemdum N1–N6

Promptið er afmarkað, byggir á #511-rökum og heldur öllum föstum mörkum (customer-only, 11 breytur/168 UTC, TTL/backoff/max-stale, engin ný live köll, engin ele). Ég las `snapshotCache.js`, `api/fjallabak-research.js`, `dev/fjallabakResearch/{plugin,core}.js`, `fjallabakResearchPresentation.js` (`assignPrimaryAndSecondary`) og `FjallabakMapInner.jsx` til að sannreyna forsendurnar um „hardcoded við tvo punkta“ — þær standast (`points.length !== 2` í korti, `assignPrimaryAndSecondary` velur „hinn af tveimur“, `bothOkResults` krefst 2 niðurstaðna sem helst rétt fyrir par).

### Skilyrði

**M1. DEV verification-mode má aldrei ná til nýju átta punktanna.**
`fetchPointWeather` með `verify=true` leyfir eitt live kall á hvert id sem hefur ekki marker (`hasAttempted(id)` → `recordAttempt(id)`); `plugin.js` hleypir aðeins ids úr tveggja-punkta manifestinu. Ef DEV-plugin er víkkaður í tíu ids (sbr. „nota server-katalog í DEV“) án varnar fá átta ný ids sjálfkrafa „ófengið“ live-kall í verify-ham — þ.e. víkkun eldri live-heimildar og framhjáhlaup á „ný átta live-gagnasókn er síðara, skýrt hlið“. Bæta í prompt: **í verify-ham er allowlist áfram aðeins FB-07/FB-08 (önnur id → hrein höfnun án marker og án upstream)**; próf sem sýnir það. Einfaldasta leiðin (leyfileg): DEV helst óbreytt með tveimur private-manifest punktum (hook ræður við katalog ≥2), og tíu-punkta-flæðið er sannað á production-leið/tilbúnum gögnum eins og promptið krefst nú þegar. Víkka DEV aðeins ef það er léttvægt og M1 haldið.

### Athugasemdir (ekki skilyrði)

- **N1. Röð ids á server.** Promptið segir client raðar kanónískt en ekki hvað server gerir við öfuga röð. Tillaga: server tekur báðar raðir, notar kanónískan cache-lykil og skilar `results` í kanónískri röð (client uppflettir á id). Þá er *veitandakostnaður* afmarkaður við ≤45 pör óháð CDN-lyklameðferð; CDN-afbrigði eru endanleg (≤90 slóðir) en ekki fullyrt sem vörn. Alternatíft: 400 fyrir ókanónískri röð — líka í lagi. Skrá valið í cc-report.
- **N2. Query-þáttun.** Halda #511 N2-lagfæringunni (bert/tómt query hafnað). Nýja formið: nákvæmlega ein `ids`-breyta (hafna `ids=a&ids=b`, tómu gildi, auka breytum, hástöfum/hvítbilum, þremur ids, tvítekningu `FB-01,FB-01`, óþekktu id) → 400, 0 upstream. Prófa `%2C`-afbrigði.
- **N3. Sjálfgefið kall = FB-07/FB-08-bucket.** Kall án query og `?ids=FB-07,FB-08` verða að deila sama cache-bucket (annars tvöfaldast kostnaður fyrsta parsins). Skrá í próf.
- **N4. Kostnaðartölur.** „45 × 192 = 8640 tilraunir“ eru *customer-köll* (45 pör × 96 tilraunir × 2), ekki tilraunir. Orða rétt í skýrslu. Verstafall er opinbert og óauglýst: hver sem finnur slóðina getur kallað öll 45 pör á 15 mín. fresti per instance; þetta er skráð takmörkun, ekki MVP-hindrun. Eigandi þarf að vita áður en birt er að það eykur áskriftarnotkun hlutfallslega við fjölda para sem nást.
- **N5. UNKNOWN/AMBIGUOUS-orðalag.** Síðutitill/„limitation“-texti segir „Fjallabak“. Með átta UNKNOWN punktum má heildartexti ekki fullyrða að allir tíu séu í Fjallabaki; fyrirvarinn verður að sjást við punktaval/popup/samanburðarhaus (promptið segir það) — bæta við að titill sé hlutlaus eða fyrirvari sé við hlið hans. Fyrirvarareitur komi frá server-katalog (ekki id-hardcode eins og `AREA_UNVERIFIED_POINT_ID` í dag).
- **N6. Umfang.** Þetta er stór lota (audit, API, cache-refactor, hook, kort, DEV, browser-sönnun). Ef CC hittir tímamörk: forgangsröð er (1) point-audit + catalog, (2) pair-cache + `ids`-API, (3) hook/UI/kort + próf, (4) browser-skjáskot. Skjáskot/script eru *ekki* skilyrði fyrir PASS ef jsdom/hook-próf sýna flæðið; ekki endurbyggja framework.

### Staðfest rétt (engin aðgerð)

- Sjálfstætt A/B-val með reglunni „velja núverandi hitt → skipta“ er nauðsynlegt: núverandi `assignPrimaryAndSecondary` getur ekki þetta og þarf nýja reglu + próf á FB01/FB10, FB03/FB06 og swap.
- Engin sameiginleg `lastGood` milli para og engin forsókn/poll; svar inniheldur allan katalog en `results` aðeins tvo; swap sama pars sækir ekki aftur (kanónískur lykill).
- Raungæði nýju átta punktanna eru réttilega NOT_TESTED með post-deploy checklist (01/02, 03/04, 05/06, 09/10, ≤8 ný customer-köll); heildar-#512 getur ekki orðið full-PASS án þess.
- Birtingarheimild nær aðeins til `id/lat/lon` tíu punkta; ekki ele/raw/GPX — promptið heldur því.

### Næsta skref

Ripley bætir M1 í promptið (N1–N5 eftir vild, helst N1 og N5), gefur út `approved-prompt-v1.md` og setur READY_FOR_CC. Ég breyti ekki `CURRENT.md`.

---

## Ripley lagfæringarprompt — umferð 2 — 2026-12-14

**Til Jonesy-review, ekki keyrsluprompt.** Aðeins C1–C4 úr result-review umferð 1. Ekki endursmíða samþykkt API/cache/katalog eða stækka umfang. Eigandaheimild allra tíu stendur; engin live veðurköll, key/.env-leit, Git/deployment/Drive/GitHub-skrif. Fyrri approved-prompt-v1.md óbreytt saga.

### C1 — allir punktar innan sýnilegs korts

Í FjallabakMapInner.jsx sleppa center/zoom þegar bounds er notað; fjarlægja óþarfan center-útreikning. Nota boundsOptions padding, t.d. [24,24], lazy mount-on-open óbreytt. Eftir opnun á síma/tölvu eiga allir tíu merkipunktar að vera **innan kortsrammans**, ekki bara til í DOM. Uppfæra fyrirliggjandi synthetic browser-script með dreifingu sem reynir á bounds (um 56×60 km kassi, engin raunhnit) og athugun á marker-bounding-box miðjum innan sýnilegs Leaflet ramma. Vafrasönnun hér er nauðsynleg vegna raunverulegs react-leaflet center/zoom forgangs; jsdom-mock sannar ekki fitBounds. Stubba API fyrir goto og loka flísum; ekki snerta eigandans dev-ferli. Nota fyrirliggjandi playwright, ekki nýtt framework.

### C2 — A/B swap aflýsir ekki yfirstandandi sókn sama pars

Pair-fetch effect í useFjallabakResearch skal ráðast af stöðugum kanónískum pairKey (og raunverulega nauðsynlegum stöðugum deps), ekki idA/idB sitt í hvoru lagi. Derive request IDs úr key ef þarf til réttra effect-deps; ekki þagga niður lint-rule með skipun. Swap sama pars má hvorki aborta né senda annað request. Velja nýtt par → swap meðan svar bíður → upprunalegt svar birtist undir réttum ID án loading-festu. Halda cancellation/obsolete-response vörn við raunverulega parbreytingu og StrictMode.

Bæta signal-heiðrandi deferred-fetch regression: deferred promise rejects AbortError við signal.abort; velja nýtt par, swap áður en resolve, staðfesta signal ekki aborted/0 aukaköll og loks rétta data+done. Einnig varðveita próf á svararöð og raunverulegu pair-abort.

### C3 — réttur IS/EN texti fyrir rannsóknarsafnið

Uppfæra fjallabakResearchPointPickerHint í báðum tungumálum til að lýsa rannsóknarpunktum almennt, ekki bara FB07/08 eða fullyrða svæðisaðild. Texti má virka líka fyrir tveggja-punkta DEV-undirsafnið, t.d. „FB-auðkenni vísa til rannsóknarpunkta, ekki staðfestra nafngreindra staða. Svæðisaðild getur verið óstaðfest.“ Sértækir server-katalog fyrirvarar við punktana halda sér. Prófa IS/EN og að úrelt tveggja-punkta fullyrðing hverfi.

### C4 — M1-próf sjálfstætt á hreinum checkout

Mocka loadManifest úr ./manifest.js með tilbúnum FB07/08-manifesti; enginn lestur/háð raunverulegu .local-artifacts. Spy/mock verification-budget svo sýnt sé 0 marker-skrif við höfnun. Prófa sérstaklega eitt af **nýju átta** ids (t.d. FB01), ekki aðeins FB99, bæði eitt sér og blandað við FB07: 400/unknown_id/0 fetch/0 marker í verify-ham. Ekki færa/eyða einkamanifesti til að prófa þetta, engin raunfs-skrif. Laga misleading athugasemdir í test um háð einkaskrá.

### Sannprófun/afhending

Keyra markviss Fjallabak-próf sem áður (upphafstalning CC169 í 13 skrám er ekki óháð staðfest af Ripley), ný regression-próf, lint/build. Endurnýta synthetic browser-check fyrir C1 á phone/desktop og C2 ef léttvægt; engin real provider/API-köll. Skrá nákvæmar niðurstöður í `cc-report-fixes.md`, ekki fullyrða að gamla 10/10 DOM-talning sanni sýnilegt kort. Raunveðurgæði nýju átta áfram NOT_TESTED.

CC setur CURRENT CC_IN_PROGRESS og CC_COMPLETE við afhendingu eins og venjulega; Jonesy skrifar `result-review-fixes.md`. Heimilar breytingar: kort/hook/IS-EN þýðing og tengd tests/browser-script/docs, ekkert nýtt architecture/cache/aðliggjandi UX. N1 kanónísk result-röð er valkvætt og ekki blocker; N2 fyrri-punktagögn ekki tekið inn sem nýtt verkefni. Stöðva þegar C1–C4 virka og checks standast. Þetta er önnur review-umferð fyrir sömu afhendingu; ekki hefja sjálfvirka þriðju umferð.

---

## Jonesy review v2 — 2026-12-14

Hlutverk: Jonesy (tæknilegur peer review). Ekkert innleitt; engin Git/Drive/GitHub-aðgerð, engin veður-/API-köll, engin `.env*`-opnun.

### Niðurstaða: APPROVED (engin ný skilyrði)

Lagfæringarpromptið er afmarkað við C1–C4, endurhannar ekkert og bannar þriðju umferð sjálfkrafa. Ég bar það saman við kóðann sem ég las í umferð 1 og endurkeyrði forsendurnar: lagfæringarnar sem það lýsir eru þær sömu og ég sannreyndi (C1: kort með `bounds` eingöngu gaf 10/10 innan ramma á tölvu og síma í raunverulegu Chromium; `center+zoom` gaf 2/10 og 0/10). Ég skoðaði einnig þýðingaskrána og síðuna: eini úrelti textinn um „tvo punkta“ er `fjallabakResearchPointPickerHint` (IS+EN); aðrir strengir eru í lagi, svo C3 nær yfir allt sem þarf.

### Óblokkerandi skýringar (valkvæðar, ekki skilyrði)

- **C1.** `bounds` er aðeins lesið við stofnun korts (react-leaflet beitir `fitBounds` einu sinni í ref-callback) — nægir hér þar sem katalog er fastur og kort mountast við opnun. Marker-athugunin á að bera saman bounding-box við `.leaflet-container`-ramma á *bæði* síma (≈374 px) og tölvu (≈1264 px) með tilbúinni ~56×60 km dreifingu; engin raunhnit í script, skýrslu eða skjáskoti.
- **C2.** Ef request-ids eru leidd úr `pairKey` (t.d. `split("|")`) eru þau kanónísk (raðað) — það breytir engu fyrir server (sami bucket) og client uppflettir á id. Eftir *villu* á pari (`weatherStatus: "error"`) sækir víxl sama pars ekki aftur; það er í samræmi við „engin sjálfvirk retry“ og er ekki hluti af þessari lotu.
- **C3.** Texti má vera sá sami og í promptinu eða álíka hlutlaus; prófa bæði IS og EN og að „FB-07 / FB-08“ komi ekki lengur fyrir í strengnum.
- **C4.** `vi.mock("./manifest.js")` og `vi.mock("./verificationBudget.js")` eru hoisted — setja þau efst. Tilbúið manifest þarf `id/lat/lon/ele` (sbr. `loadManifest`-lögun) með tilbúnum gildum. Gagnleg jákvæð samanburðarprófun (valkvæð): `FB-07,FB-08` í verify-ham → nákvæmlega eitt marker-skrif per id (spy), sem sýnir að allowlist-hafnið lokar ekki fyrir leyfð id. Prófið á ekki að opna raunverulega einkaskrá (valkvæð staðfesting: spy á `fs.readFileSync` sýni 0 köll á manifest-slóð).

### Mörk umferðar 2

Þetta er önnur umferð fyrir sömu afhendingu. Ef eitthvað af C1–C4 stenst ekki í niðurstöðunni stoppa ég og spyr eiganda áður en þriðja umferð hefst. Ég skrifa niðurstöðu í `result-review-fixes.md` og breyti ekki `CURRENT.md`.

### Næsta skref

Ripley gefur út lagfæringarprompt (t.d. `approved-prompt-v2.md`) og setur READY_FOR_CC; CC skrifar `cc-report-fixes.md`.
