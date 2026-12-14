# #511 — Fjallabak á óauglýstri production-slóð

## Samþykkt keyrsluprompt v1 — innleiðing — 2026-12-14

**Jonesy APPROVED umferð 1 með L1–L2 felld inn. Keyra aðeins þegar CURRENT er READY_FOR_CC og vísar hingað.**

### Heimild og markmið

Eigandi samþykkti nákvæmar FB-07/08-staðsetningar á opinbera kortinu, sjá `../coordinate-publication-approval.md`. Fyrri undirbúningslota CLOSED/PASS; lesa `../production-readiness.md` með Ripley-leiðréttingum og `../result-review.md` N1–N3. #511-heimildatexti í `../issue-source.md`.

Afhenda lágmarks virka public slóð `/research/fjallabak` og afmarkaða server-gagnaleið, án login/navigation/sitemap-tengils. Núverandi samanburður/UX/IS/EN helst. Þessi keyrsla undirbýr birtingu, gerir ekki commit/push/deployment. Raun-production-próf bíður birtingarheimildar og verður ekki merkt PASS á grundvelli mocks.

### Lesa fyrst

AGENTS/CLAUDE, docs/ai/README/CURRENT; #507 samþykkt correctness-v2 og UX/UI-lotu; AppRoutes, síðan/kort/hook/presentation/UTC/próf; dev/fjallabakResearch core/plugin/manifest; api/_lib/openMeteoAuth og winterRoute forecastFetch/cache; vercel.json, public robots/sitemap. Staðfesta núverandi flæði áður en skrifað er. Engin .env-/lyklaleit.

### Einfaldasta heila gagnaleið

1. Skrá nákvæmlega FB-07/FB-08 `id/lat/lon` í nýja server-only skrá `api/_lib/fjallabakResearch/points.js` úr núverandi einkamanifesti. Það má lesa það staðbundið **aðeins til að velja þessa þrjá reiti fyrir þessa tvo punkta**. Ekki afrita skjalið sjálft, ele, track, GPX eða hina átta punkta. Ef manifest vantar eða uppspretta passar ekki við fyrri point-selection: STOP með stuttri ástæðu, ekki giska. Samþykkt sýnatökuhnit mega birtast í points-svari; þau eru ekki leyndarmál lengur.
2. Einn fastur endpoint `/api/fjallabak-research`, GET án query, skilar báðum punktum og einni samræmdri veðurniðurstöðu. Hafna **öllum** query-strengjum/óþekktum færibreytum með 400, öðrum aðferðum 405 (Allow GET); 0 upstream við höfnun. Engin frjáls ids/hnit/URL/host/breytur/tímar, CORS wildcard eða almennur proxy. Same-origin notkun; CORS er ekki aðgangsstýring.
3. Flytja endurnýtanleg kjarnarök úr dev/core í `api/_lib/fjallabakResearch/` og láta DEV flytja þau þaðan, án þess að breyta DEV-prófunarkvóta eða einkamanifestflæði. Production flytur aldrei úr dev/. Client flytur aldrei server-modules. Engin tvöföld afrit rökfræði eða breyting á shared forecast/scoring/gating.
4. Customer-only í **öllum** umhverfum: endurnýta auth-helper með skýrri customer-host+nonblank-key athugun eins og núverandi research/WinterRoute. Vantar key → skýr ótiltæk niðurstaða, 0 upstream; engin public fallback/retry/redirect að öðrum host. Fastar 11 breytur, past_days=4/forecast_days=3/GMT/168 tímar/einingar og maskun frá #507 óbreytt. Takmarkað timeout sem nær yfir body-lestur líka; aldrei logga upstream URL/key/raw body.
5. Projection: svar `{points:[{id,lat,lon}],anchor,results:[{id,status,errorClass?,fetchedAt?,anchor?,hourly?,hourlyUnits?,stale?}]}` eftir stöðu. `hourly` aðeins kanónískir tímar og föstu 11 breyturnar; `hourlyUnits` aðeins þeirra einingar. Engin raw response metadata/returned-grid coords/elevation, coverage/afritað maskedHourly, private paths eða lyklar. Bæta aðeins cache/stale-reitum sem UI notar. Stöðutexti/fyrirvarar óbreyttir, sýna sjálfstæða hlutabilun.

### Afmarkað cache og sóknartakmörkun

Eitt fast snapshot-bucket fyrir báða punkta per heitt instance, single-flight fyrir allt parið. Velheppnaðar niðurstöður lifa 15 mín.; **15 mín. failure-backoff** fyrir óheppna tilraun svo bilun veldur ekki nýju customer-kalli á hverja page-beiðni. Hlutabilun fær sama endurnýjunartakt. Max-stale er 60 mín. frá raunverulegri successful sókn, aldrei endurstimpla gamalt gagn sem nýtt. Sýna „Eldri gögn“ með raunverulegum sóttíma þegar fallback er notað; eftir 60 mín. ekki sýna gömlu gildin sem núgild veðurgögn, heldur skýra ótiltæka stöðu. Enginn sjálfvirkur poll/retry á client.

Anchor er búið til fyrir nýja par-sókn, fylgir snapshot, og er sameiginlegur fyrir A/B. Gamalt fallback heldur upprunalegum anchor/tímaás. Ekki blanda tveimur mismunandi anchor-ásum í snapshot. Prófa UTC-miðnætti og cache-expiry, nýjan dag/168-tímaás og partial/error. Einfalt að halda heilu eldra snapshoti við failed refresh er heimilt innan max-stale; sýna það heiðarlega.

Á velheppnuðu fresh svari nota CDN `s-maxage=60` (browser max-age=0), án SWR/stale-if-error í þessari lágmarkslausn til að bæta ekki ósýnilegri öldrun við backend max-stale. Villu-/stale-/partial-svör `no-store`. Staðfesta núverandi Vercel header-merki með heimild ef þörf, ekki álykta úr api/forecast no-store. Þetta er CDN-hagræðing, ekki dreifður kvóti.

15 mín. cooldown milli upphafstíma tilrauna þýðir um 192 customer-tilraunir/24h í stöðugu heitu instance fyrir tvo punkta (telja gluggajaðar nákvæmlega í skýrslu); N instances/endurræsingar geta aukið það. Ekki kalla þetta harðan heildarkvóta eða IP-rate-limit. Engin ný DB/kvótatafla, þjónusta eða dependency. Ef Jonesy sýnir að þessi föstu-punkta/cooldown/CDN-mörk nægja ekki fyrir umbeðna MVP-notkun: skýra konkrét ástæðu/ódýrustu viðbót fyrir eiganda áður en umfang er víkkað.

### Route, hook og viðmót

- Public lazy route, sama síða; enginn linkur í almenna valmynd/haus/forsíðu/sitemap. Fyrirliggjandi SPA rewrite nýtt, ekki hreyfa blog/API rewrite.
- `X-Robots-Tag: noindex` aðeins á `/research/fjallabak` í vercel.json (meðhöndla trailing slash ef hún er raunverulega served). Ekki global meta/noindex eða robots Disallow. Prófa að aðrar síður haldi sínum hausum.
- Hook notar fasta production-endpointinn í build; halda DEV research-flæði virku ef einfaldast með DEV-branch. Lesa raunverulegan response-samning áður en tests eru stubbuð. Abort/StrictMode má ekki skilja loading fast eða tvöfalda upstream-köll; rétt cleanup og single-flight. Engin lyklavarsla í browser.
- Raun endpoint-villa/bad response/missing result/key_missing sést skýrt við punktana, ekki endalaus „Sæki“. Hinn punkturinn helst lesanlegur þegar aðeins annar bilar. A/B skipti/sameiginlegt selectedTimeIso/96h gluggi/sameiginlegir °C- og tímaásar/gaps/maskun varðveitt.
- Header/ServiceNav/global language/theme, compare-first og lokaðar details óbreytt. Sýnilegur Open-Meteo-hlekkur við gögnin (ekki falinn í details), stutt IS/EN skýring um meðhöndlun vantaðra/ógildra gilda; ekki ný veðurtúlkun. FB-08-fyrirvari og research/no-access-assurance haldast.

### Samþykki og markviss sannprófun

1. Route virkar í production-build með beinni slóð og refresh, án login. Built preview sannar UI/SPA en ekki serverless/Vercel header; greina það skýrt.
2. API-tests með injected fetch/clock: fixed params, customer-only/missing key, reject query/method 0 calls, bounded error projection, unit/range/168 validation, partial og safe errors. Nota eingöngu tilbúnar hnit/lykla í prófum/sönnunargögnum.
3. Cache-tests: same-time fan-out ≤2 calls, hit ≤TTL 0 ný, expiry cooldown/failure-backoff, endurheimt eftir backoff, stale never beyond60, sama anchor/UTC rollover; ekkert raw error-leak.
4. Hook/UI-tests: success/swap/time/history, endpoint rejection/network/missing point/partial/stale; preserved UX IS/EN. Browser á síma/tölvu með tilbúnum API-gögnum, ljós/dökk sýn til að sjá nýju error/stale/attribution atriðin. Endurnýta fyrra browser-mynstur, ekki endurbyggja sjö skjáskot ef ekkert nýtt krefst þess.
5. Keyra viðeigandi sex Fjallabak-prófskrár (uppfæra slóð við core-flutning) + ný API/hook/cache-tests, lint/build. Build inniheldur nú client research UI **viljandi**, fyrra DEV-only exclusion er afnumið fyrir síðuna; server-key/auth/cache/private manifest/GPX/ele og dev-plugin mega ekki berast í bundle/sourcemaps. Samþykkt public id/lat/lon eru ekki leyndarmál. Engin private data í test fixtures eða skjáskotum.
6. Skila `implementation/cc-report.md`: diff-samantekt, próf, nákvæmir CDN/cache/cooldown-mörk, ný env-þörf (ætti engin nema fyrirliggjandi OPEN_METEO_API_KEY), óprófað og stutt handvirkt post-deploy checklist: raun-slóð/refresh/sími, tveir punktar með raun-customer-gögnum, noindex-header á þessari slóð og ekki forsíðu, source/no leaks. **Engin live provider-köll í þessari keyrslu**, enginn deployment/lyklaaðgangur. Liveproduction bíður eiganda og verður NOT_TESTED í skýrslu.

### Mörk og afhending

Heimilar skrár eru rannsóknarsíða/kort/hook/þýðingar/próf, nýtt afmarkað API/api-_lib, core-flutningur/DEV-imports, AppRoutes/vercel.json og docs fyrir þessa lotu. Engar nýjar þjónustur/dependencies/schema, camping/aurora/checkout/analytics, engin almenn endurhönnun eða þekjuaukning. Fyrri samþykkt prompts óbreytt. GitHub-miði ekki lokaður á grundvelli offline-smíði.

CC notar CURRENT READY_FOR_CC → CC_IN_PROGRESS → skrifar implementation/cc-report.md → CC_COMPLETE. Jonesy skrifar implementation/result-review.md, ekki CC. Enginn stage/commit/push/deploy, GitHub/Drive-skrif eða key/.env-lestur. STOP við nýtt óheimilt umfang; annars klára lágmarks end-to-end offline-smíðina og stoppa þegar markviss checks standast.

## Bindandi skýringar úr Jonesy-review (L1–L2)

**L1 — production-cache og DEV verification:** Ekki nota ótímabundið `createWeatherCache` úr gamla DEV-kjarnanum undir production snapshot-cache. Við production-kall á fetchPointWeather nota cache-injection sem er hreint gegnumkall (`getOrFetch(id, fn) => fn()`); nýja snapshot-cache lagið eitt stýrir TTL/backoff/max-stale/single-flight. `verify` er aldrei kveikt í production og verificationBudget/file writes eru aðeins DEV, ekki production-import. Prófa sérstaklega að skilað `{status:"error"}` sé sótt aftur eftir backoff, ekki vistað til lífstíðar instance.

**L2 — ein regla fyrir partial/failed refresh:** Nýtt snapshot kemur í stað síðasta heila góða parsins aðeins ef **báðir** punktar eru ok. Ef ný sókn er partial eða failed og síðasta heila góða snapshot er ≤60 mín. gamalt: skila því heilu sem stale með upprunalegum anchor/fetchedAt, no-store. Annars skila nýju partial/error-pari óbreyttu með sama nýja anchor og no-store, þar sem góði punkturinn helst lesanlegur. Failure-backoff gildir í báðum tilvikum; það má geyma nýja failure/partial-niðurstöðu meðan backoff varir án þess að gera hana að last-known-good. Reikna stale-aldur við hverja afgreiðslu svo backoff geti ekki framlengt 60 mín. gluggann. Aldrei blanda nýjum/gömlum punktum. Prófa þessa reglu, þar á meðal fallback sem rennur út meðan backoff stendur.

### N1–N5 — einföld framkvæmd og prófun

- Manifest hefur aðeins tvær færslur: staðfesta nákvæmlega FB-07/FB-08, endanleg hnit og lögun; afrita aðeins id/lat/lon. Hnitaheimild er í ../coordinate-publication-approval.md. Ekki endurtaka hnitagildin í skýrslum, test fixtures eða synthetic skjáskotum. points.js próf sannar lögun/ids/endankennd/range, ekki afrit af raunhnitagildum.
- Skilgreind HTTP-hegðun: provider-/key_missing-/partial-/stale-niðurstöður → 200 með skýrri per-point stöðu og no-store; 400 fyrir query og 405 fyrir óleyfða aðferð. Óvænt server-villa má vera hreinsað 500 no-store; aldrei raw exception.
- UTC-miðnættissókn sem skilar öðrum væntum degi má falla lokað með invalid_time_axis og backoff; mögulegt eldra gilt snapshot er birt eftir L2. Ekki bæta retry/midnight-framework við.
- Server-kjarni má flytja inn hreint src/lib/fjallabakUtcTime.js; gagnstæð client→server/dev innflutningur er óheimill.
- Engin production/live-verification eða áskriftarskilmálastaðfesting er fullyrt með þessari offline-keyrslu. Post-deploy atriði eru skráð, ekki ný hindrun fyrir heimilaða staðbundna innleiðingu.
