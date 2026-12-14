# #511 — Fjallabak á óauglýstri production-slóð

## Ripley initial prompt — innleiðing, umferð 1 — 2026-12-14

**Til Jonesy-review, ekki keyrsluprompt.**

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

---

## Jonesy review v1 — 2026-12-14

Hlutverk: Jonesy (tæknilegur peer review). Ekkert innleitt; engin Git/Drive/GitHub-aðgerð, engin veður-/API-köll, engin `.env*`-opnun.

### Niðurstaða: APPROVED með skilyrðum L1–L2 (stuttar skýringar í prompt; ekkert nýtt umfang)

Promptið tekur K1–K6 og N1–N3 inn og er í heild afmarkað og framkvæmanlegt. Ég las `coordinate-publication-approval.md`, `vercel.json`, `api/_lib/openMeteoAuth.js`, `dev/fjallabakResearch/{core,manifest,plugin,verificationBudget}.js` og `AppRoutes.jsx` til að sannreyna forsendurnar.

### Skilyrði (sýnd vandamál í núverandi kóða)

**L1. Ekki endurnýta `createWeatherCache` í production; `verify`/budget aðeins DEV.**
`core.js` `createWeatherCache.getOrFetch` rennur aldrei út og eyðir aðeins við *kastaða* villu. `fetchPointWeather` **skilar** `{status:"error"}` (kastar ekki), svo villa og gamalt gagn myndu lifa út líftíma instance og brjóta 15/60 mín. regluna. Þegar kjarninn er fluttur þarf production að fá cache-injection sem er beint gegnumkall (`getOrFetch(id, fn) => fn()`), með nýja snapshot-cache (TTL/backoff/max-stale/single-flight) ofan á. `verificationBudget.js` skrifar skrár í `.local-artifacts` og á ekki heima í production-slóð (`verify` aldrei kveikt þar). Bæta einni setningu í Step 3 og eitt próf: skilað `status:"error"` er ekki endurnotað eftir backoff.

**L2. Skilgreina eina reglu fyrir partial/failed refresh.**
Promptið segir „heilt eldra snapshot heimilt við failed refresh“ en ekki hvað gerist þegar nýja sóknin er *partial* (A ok, B villa) og eldra ok-snapshot (≤60 mín.) er til. Tillaga (sjálfgefin, einföldust): nýtt par-snapshot kemur í stað aðeins ef **báðir** punktar eru ok; annars er eldra heilt snapshot ≤60 mín. birt sem „Eldri gögn“ með upprunalegum anchor/fetchedAt, annars er partial/villu-niðurstaða birt óbreytt (`no-store`). Backoff gildir í báðum tilvikum. Aldrei blanda punkt úr nýju og punkt úr gömlu snapshoti (tveir anchor-ásar). CC má velja aðra einfalda reglu ef hún er skráð og prófuð í cc-report.

### Staðfest rétt (engin aðgerð)

- **Customer-only:** `resolveOpenMeteoAuth()` einn og sér fellur aftur á **public host** utan production. Promptið heimtar réttilega aukaathugun (`host === OPEN_METEO_CUSTOMER_HOST` og nonblank key) eins og `plugin.js` gerir; halda því. Vantar key → 0 upstream, skýr „ótiltæk“ staða.
- **noindex:** `vercel.json` hefur þegar `headers` á SPA-slóðinni `/research/decision-quiz` (með `/(.*)→/` rewrite), svo `X-Robots-Tag` á `/research/fjallabak` fylgir sama mynstri. Built preview sannar það ekki; promptið segir það sjálft.
- **Upstream-URL** notar aðeins `lat/lon` (ekki `ele`); að sleppa `ele` úr production-skránni breytir því ekki kalli.
- **Anchor:** `getOrCreateAnchorIso` er process-lífstíðar-frystur í DEV; promptið krefst anchor per snapshot — rétt, og `fetchPointWeather` tekur `anchorIso` sem færibreytu svo breytingin er lítil.
- **192 köll/24h** (96 tilraunir × 2 punktar) samræmist 15 mín. cooldown; „N instances“ fyrirvarinn er réttur. Cold-start instance hefur ekkert backoff-minni (hluti af N-fyrirvaranum).
- **K4:** sýnilegur Open-Meteo-tengill við gögnin í promptinu. **K5-atriðin** (noindex-header, same-origin, `api/_lib` ekki `dev/`, anchor per request, max-stale merking) eru öll inni.
- Hnitaheimild (`coordinate-publication-approval.md`) nær til nákvæmlega þessara tveggja punkta og ekkert annað; promptið fer ekki út fyrir hana.

### Athugasemdir (ekki skilyrði)

- **N1.** Step 1 nefnir „hina átta punkta“, en `loadManifest` krefst nákvæmlega **tveggja** færslna. Lesa aðeins þær tvær, staðfesta ids `FB-07`/`FB-08` og endanleg tölugildi (`id/lat/lon`), og afrita ekki `ele`. STOP-reglan fyrir „uppspretta passar ekki“ = ids vantar/aðrir.
- **N2.** Afrita ekki hnitagildin í `cc-report.md`, próf-fixtures eða skjáskot (leyfið nær til tracked server-skrárinnar, ekki til skýrslna). Próf á `points.js` aðeins á lögun (tveir ids, endanlegar tölur), ekki gildi.
- **N3.** HTTP-staða: provider-bilun/`key_missing` → 200 með per-punkt stöðu og `no-store`; 400/405 aðeins fyrir beiðnis-villur. Skrá í cc-report ef CC velur annað.
- **N4.** UTC-miðnætti: ef anchor er reiknað rétt fyrir sókn og upstream svarar eftir miðnætti, kemur `invalid_time_axis`-villa (fail-closed) og 15 mín. backoff. Ásættanlegt fyrir MVP; eldra snapshot ≤60 mín. dekkar það. Engin viðbótarrökfræði.
- **N5.** Server-modules í `api/_lib` mega flytja inn hreina `src/lib/fjallabakUtcTime.js` (fordæmi í `core.js`); client flytur aldrei úr `api/` eða `dev/`.
- **N6 (eigandi, ekki CC).** Open-Meteo-skilmálar um skyndiminni/opinbera birtingu eru enn ósannreyndir (UNCONFIRMED í readiness); raun-production, key í Vercel og vöruleyfi eru NOT_TESTED og bíða eiganda.

### Næsta skref

Ripley bætir L1–L2 í promptið (og eftir vild N1–N3), gefur út `implementation/approved-prompt-v1.md` og setur READY_FOR_CC. Ég breyti ekki CURRENT.md.
