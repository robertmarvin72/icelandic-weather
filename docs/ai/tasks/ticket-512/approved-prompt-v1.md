# #512 — Tíu rannsóknarpunktar, tveir í samanburði

## Samþykkt keyrsluprompt v1 — 2026-12-14

**Jonesy APPROVED umferð 1, M1 og skýringar hér að neðan felld inn. Keyra aðeins með CURRENT READY_FOR_CC og vísun hingað.** Markmið er lágmarks heill samanburður hvaða tveggja samþykktra FB-01–FB-10 sem er á núverandi Fjallabakssíðu. Eigandi heimilar nákvæm id/lat/lon allra tíu í opinberum gagnalista/korti (publication-approval.md). Ekki endurtaka birtingarspurningu eða almenna fyrirspurn til Jóns. #511 er samþykkt og production/mobile/refresh/noindex staðfest; ekki enduropna þá vinnu.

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

Sama-par concurrency = mest tvö provider-köll per refresh; annað par þarf hugsanlega tvö ný köll, jafnvel þótt annar punkturinn hafi sést áður — þessi takmörkun er heiðarlega skráð. Þetta forðast 10 köll á hverja opnun en dregur ekki fullkomlega úr tvítekningu þvert á pör. Í keyrsluskýrslu tölusetja verstafall per heitt instance (45 pör × 192 = 8640 customer-köll/24h miðað við samfellda notkun allra para; venjulegt eitt par 192; cold starts/instances bæta við). Engin sjálfvirk keyrsla allra para. Ekki byggja flóknara almennt per-point cache nema Jonesy sýni að einfaldari pair-cache geri MVP rangt/ónothæft; ekki innleiða nýja infra fyrir óskilgreinda mögulega umferð.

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

## Bindandi skýring M1 og framkvæmdarval úr review

**M1 — engin víkkun DEV-live-heimildar:** Halda DEV-plugin/tveggja-punkta einkamanifest-flæði óbreyttu í þessari lotu. Tíu-punkta-flæðið er sannað með production-grein á tilbúnum gögnum. Í verify-ham eru aðeins FB-07/FB-08 heimil; nýtt id verður að vera hafnað án marker-skrifa og án upstream. Bæta markvissri prófun fyrir nýtt id í verify-ham með stubbuðum marker/fetch. Ekki núllstilla teljara eða veita nýjum átta sjálfkrafa live-tilraunir. Þessi regla gengur framar fyrri valkvæðri tillögu um að víkka owner-demo DEV.

**N1–N3 — kanónískur samningur:** Server samþykkir báðar raðir leyfðs pars, raðar þeim og notar sama kanóníska cache-bucket/result-röð. Query-laust default og explicit FB07/08 deila sama bucket. Client lookup eftir id, aldrei result-array röð. Ein ids-breyta; hafna tómu query, tómu gildi, aukareitum/tvíteknum params, röngu stafsetningarformi/hvítbilum, fleiri/færri en tveimur, sama id tvisvar og óþekktum ids áður en upstream er kallað. URL-encoded comma `%2C` jafngildir kommu, með sömu validation. Prófa bæði same-bucket default/explicit og öfuga röð. Cache hefur ≤45 bucket; CDN getur haft fleiri en 45 URL-afbrigði (röð/encoding), það er ekki kvótavörn.

**N4 — kostnaðartakmörkun:** Reiknidæmið er 45 pör × 96 par-tilraunir × 2 provider-köll = 8640 customer-köll/24h per stöðugt heitt instance þegar öll pör eru nýtt samfellt. Cold starts/instances bæta við; enginn harður dreifður kvóti. Venjulegt eitt valið par ≈192 customer-köll við samfellda notkun. Skrá eiganda þetta fyrir birtingu; ekki nota sjálfvirk allra-para próf gegn provider.

**N5 — óstaðfest svæðisaðild kemur frá katalog:** Fyrirvarareitur á server-katalog lýsir fyrri flokkun, engin AREA_UNVERIFIED_POINT_ID hardcoding. UNKNOWN/AMBIGUOUS sést við val/popup/samanburð og sameiginlegur fyrirsagnar-/tilgangsfyrirvari segir ekki að allir séu staðfest innan Fjallabaks. Hlutlaust research-heiti, ekki ný nöfn eða svæðisfullyrðingar.

**N6 — halda MVP afmörkuðu:** Klára audit/katalog, API/cache, hook/UI/kort og markviss próf. Endurnýta létt browser-mynstur ef tiltækt; ekki eyða lotu í nýtt test-framework. Vanti browser-skjáskot skrá það heiðarlega; jsdom staðfestir ekki raunverulegt Leaflet-fitBounds/mobile-layout. Slík skortur er ekki sjálfvirk ný review-lota ef umbeðin MVP-virkni er annars sönnuð, en ekki merkja ókeyrða sjónræna athugun PASS. Engin ný live/deployment-heimild.
