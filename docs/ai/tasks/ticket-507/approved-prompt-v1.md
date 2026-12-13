# #507 — Fjallabak: tveir rannsóknarpunktar og innri veðursamanburður

## Samþykkt keyrsluprompt v1 — 2026-12-13

**Jonesy APPROVED umferð 1. G1–G3 og D1–D5 felld inn með eftirfarandi skýringum Ripley. Keyra aðeins þegar CURRENT er READY_FOR_CC og vísar hingað.** Eigandi samþykkti 2026-12-13 `ticket-484/fjallabak-prototype-v0.1.md` og bað um prompt með vali tveggja punkta úr fyrirliggjandi gögnum sem fyrsta skrefi. #484 er PARTIAL, ekki NO-GO; þessi heimild nær aðeins afmarkaðri innri frumgerð hér. Ekki krefjast nýs almenns Jóns-viðtals eða fimm til tíu fullstaðfestra sleðastaða fyrir þennan tveggja punkta áfanga.

### Niðurstaða sem eigandi vill

Staðbundin IS/EN-frumgerð fyrir Fjallabak: kort með tveimur ólíkum veðurpunktum, A/B-val, sameiginlegur spátími, veðurspjöld og fjögurra daga líkanreiknuð hitasaga ásamt klukkustundatöflu fyrir snjókomu/regn. Engin föst leið, snjófærisvísar, röðun eða öryggismat. Innri sýning með Róberti, ekki opinber dreifing.

## 0. Lestur og núverandi forsendur

Lesa AGENTS.md/CLAUDE.md, docs/ai/README.md/CURRENT.md og þessi fyrirliggjandi gögn:
- `docs/ai/tasks/ticket-484/fjallabak-prototype-v0.1.md` (samþykkt afmörkun), `drive-evidence-recheck.md`, `fjallabak-draft-for-jon.md`, `final-assessment.md` með nýjustu viðbót.
- `ticket-484/drive-reconciliation/source-extract.md`, `research-seed.json`, lokamat í `csv-gpx-crs/result-review.md`, `fb-reference-mapping/result-review.md`, `customer-grid-check/result-review-diagnostic.md` og `http400-diagnosis.md`.
- `docs/open-meteo-auth.md`, `api/_lib/openMeteoAuth.js`, `api/forecast.js`, `vite.config.js`, `src/AppRoutes.jsx`, núverandi tungumálastilling og lazy-loaded kortamynstur.

Ripley staðfesti við prompt-gerð: Vite proxy /api/forecast fer beint á public-host og núverandi api/forecast.js notar fastan breytulista/sjö daga spá. Þau flæði skila ekki sjálfkrafa samþykktum rannsóknarglugga. Engin Snowmobile-síða eða ticket-507-keyrsla er til enn. #507 GitHub lesinn 2026-12-13.

Eigandi hefur þegar heimilað innri GPS-úrvinnslu. Tilkynnt notkun/eigin reynsla liggur fyrir um átta Fjallabaksheiti; svarandi og athugunardagur ekki staðfest. Bein notendasvör um skýjahulu/birtu, nýsnævi, hita og 3–4 daga sögu liggja fyrir. Ekki merkja þessi svör ósvarað eða biðja Jón aftur um vinnsluheimild. Þetta er ekki samþykki fyrir opinberri birtingu GPS eða akstursheimild.

## A. Fyrsta framkvæmdarskref: velja tvo punkta, án veðurkalla

**Aðeins fyrirliggjandi gögn.** Fyrst staðfesta staðbundið:
- `C:/Users/Notandi/Downloads/points.csv`: 604 B, SHA256 `8dd37726bf4d26419170ab1ba51b56be15301efca84ce3fc37bd6c5a351aa5e6`, FB-01–FB-10, WGS84-tugagráðutúlkun með fyrri fyrirvara.
- `C:/Users/Notandi/Downloads/Tread 2026-11-02 120311 (1).gpx`: 28,666,694 B, SHA256 `95356d9b7aa938f367cee823f435703bb6b6fd14eddeb7ac730f9360de46b0b1`. Hitt samhljóða afrit er ekki óháð heimild.

Ef viðeigandi ferilskrá/kort vantar staðbundið má lesa/sækja nákvæmlega þau úr þegar afhentum Drive-pakka, ef tenging er tiltæk:
- rót https://drive.google.com/drive/folders/1Iv7N2MGVoAaIXGap__wId9SetHS5hWv-
- `484_handoff/data/484_ferlaskra.csv`: file ID `18WfDGXJi8LyR2nq5pKfN7H0si5R19J4e`.
- maps/484_fjallabak.png: `1XxUNt6xyflKJSq0UTf7Z78ctq-Ixh2TY` og maps/484_fjallabak_sampling.png: `1J3yjRbkhkHATxehPVfpa612eJvYH0_aQ`.
- afrit points.csv í weather_probe: `1Xy0b2-uxP1o2GX1XhVSRqz6TwTvkeCWD`; GPX í private_source: `1tfOtBPxthtE6LAU0q-IZc6k8DLhTCCvv`.

Drive-read er afmarkað við þessa pakka/skrár, engin viðtöl, nýjar ytri heimildir, geocoding eða gögn send í kortaþjónustu til að fá nöfn. Ef CC hefur ekki Drive-tool er það ekki ný research-lykkja: nýta staðbundið sem er til; ef nauðsynlegt input vantar skrá nákvæma skrá, ekki spyrja aftur um efni allra gagna.

Velja **nákvæmlega tvo ólíka upprunalega FB-punkta**, ekki búa til skálahnit, miðjuhnit eða nýja punkta. Afmörkuð staðbundin samsvörun við GPX/ferilskrá og lestur afhentra korta er heimil. Fyrri samþykkt CRS-niðurstaða endurnýtt; ekki endurgera allt CRS-verkefnið. Ferilheiti/árstíð eru vísbendingar, ekki sönnun ferðategundar eða nákvæms staðarhlutverks.

Valregla samkvæmt G2: fyrir þennan innri rannsóknarsamanburð er samþykkt afmörkun tveggja frambjóðenda úr fyrri viðmiðavörpun, **FB-07 (NEAR_REFERENCE) og FB-08 (AMBIGUOUS)**. Þetta er afmörkun rannsóknarvals við fjögur FÍ-viðmið, ekki sönnun að báðir séu innan friðlands eða staðfest landfræðileg aðild að tilteknu svæði. FB-08 er á óvissum jaðri um 10km; ekki fullyrða að hann sé örugglega innan 10km eða við nafngreindan stað. Sýna um FB-08 „Staðsetning innan svæðis ekki staðfest“ / „Location within the area unverified“. Báðir halda research-point hlutverki. Þessi fyrirvari er sýnilegur á korti/punktaupplýsingum, ekki falinn í skýrslu.

Endurstaðfesta að þessir tveir ID séu í óbreyttu points.csv; endurnýta skráða samsvörun/óvissu, ekki nýja geocoding-/GIS- eða all-points fjarlægðarleit. UNKNOWN hjá hinum átta þýðir ekki utan Fjallabaks, en þeir eru ekki valdir í þessa lotu. Ekki nota kortalestur til að færa FB-08 upp í staðfest svæði. Ef input eða skráð gögn styðja ekki þetta afmarkaða rannsóknarval: A BLOCKED með nákvæmu gati; ekki finna staðgengilspunkta.

Nota birtingarheitin „Rannsóknarpunktur FB-xx“ / „Research point FB-xx“. Nálægðarheiti aðeins ef fyrri gögn styðja nákvæmlega þá nálægð; FB-07 er ekki skálinn Hrafntinnusker og FB-08 er ekki nafngreindur staður á grundvelli AMBIGUOUS. SV-heiti listans og FB-auðkenni ekki tengd af röð eða ágiskun. Hlutverk beggja er weather sampling, ekki afferming/akstursáfangi.

Afhenda `point-selection.md` með tveimur ID, uppruna/hash, rökum um rannsóknarumfang, hlutverk/birtingarheiti og óvissu. **Engin hrá hnit, ferilheiti eða nákvæmir einkatímar í tracked skýrslu.** Einkahnita-manifest með aðeins þessum tveimur punktum má vista í þegar git-hunsaðri `.local-artifacts/ticket-507/`; engin ný geymsluumgjörð. Frumskrár óbreyttar. Eigandans samþykkta valverkefni heimilar þetta innra rannsóknarval samkvæmt reglunum hér, án sérstakrar staðfestingar á hverri línu.

**A lokið með tveimur studdum punktum:** skrá niðurstöðu og halda áfram B innan sama samþykkta prompts, engin ný sjálfvirk review-/samþykkishlið. **Færri en tveir nothæfir:** BLOCKED, lýsa nákvæmu gagnagati í skýrslu, engin veðurköll eða kóðainnleiðing sem þykist skila raunverulegum samanburði. Þetta er gild afmörkuð stöðvun, ekki heimild að leita endalaust eða senda Jón spurningalista.

## B. Minnsta staðbundna innleiðingin eftir A

### Einkagögn og aðgangur

Vite-dev-only síða á `/research/fjallabak` skráð í AppRoutes.jsx með DEV-skilyrði og lazy import. Dev-only miðlag les tveggja punkta local-manifest og sækir customer-veður á server-hlið með núverandi auth-helper. Nýtt afmarkað research-dev miðlag má bæta í litlum helper við `vite.config.js` í stað þess að breyta api/forecast.js eða búa til framleiðslu-API. Velja eina einfalda útfærslu, ekki almennan proxy/config-ramma.

Binda frumgerðarsýningu við loopback; ekki --host/LAN/tunnel eða Vercel-deploy. Einkamanifest og raunhnit fara ekki í src/public/server_data/tracked fixtures eða build; local-manifest lesið aðeins af dev-server, ekki bundlað. Client sér aðeins valda tvo punkta í þessari innri dev-keyrslu. API-lykill server-only, aldrei URL frá client/log/traceback/Sentry. Engin ný secret-sókn, lykill lesinn úr vafra eða env-flutningsumgjörð. Research-miðlag notar aðeins OPEN_METEO_API_KEY úr process.env í eigin Vite-ferli, ekki loadEnv/dotenv/.env-lestur eða afritun lykils. Ekki opna .env.local eða .env.development.local. Þetta breytir ekki sjálfgefnu Vite-env-flæði annarra apphluta. Eftir resolveOpenMeteoAuth krefjast bæði host === OPEN_METEO_CUSTOMER_HOST og non-null/nonblank apiKey; annars skýr key-missing niðurstaða og 0 sendingar. Default public-fallback helpersins er ekki leyfður hér. Lykilskortur stoppar live, ekki offline-smíði eftir A.

Framleiðslu-build hefur hvorki virka research-route né dev-API né private-manifest. Bein ósk á slóð í production/preview skilar ekki einkagögnum. Óskráð slóð ein og sér telst ekki vernd. Engar breytingar á production auth, entitlement, Free/Pro, scoring eða sameiginlegum forecast-inntökum. Fyrst lesa flæðin; ef þessi aðgreining krefst breytinga þar: STOP, rökstyðja áður en umfang er aukið.

### Gagnasókn

Server tekur aðeins við tveimur valin ID, ekki frjálsum hnitum/host/key frá client. Sameiginlegur grunnur 11 breyta eins og customer-probe: temperature_2m, cloud_cover, cloud_cover_low, visibility, snowfall, snow_depth, rain, precipitation, wind_speed_10m, wind_gusts_10m, is_day. Customer `/v1/forecast`, `past_days=4`, `forecast_days=3`, `timezone=GMT`, iso8601, celsius, ms, mm; default best-match/land/elevation. Ekkert nýtt líkan, sólskins/geislunarbreyta eða elevation override.

Eftir A er heimilt að útfæra runtime-sókn þessara tveggja punkta með fyrirliggjandi samþykktum aðgangi. Fyrsta agent-live sannprófun er afmörkuð við **mest 2 customer HTTP-tilraunir alls, eina á hvorn valinn punkt**. Róberts samþykkt við innleiðingu nær sendingu nákvæmra hnita valinna tveggja research-punkta og fyrirliggjandi lykils aðeins til customer-api.open-meteo.com. Engin netkeyrsla í prompt-gerð/review. Enginn retry/public fallback, healthcheck eða viðbótarkall til að fylla gagnagat; mistök/timeout eyða tilraun. Bæði provider-köll teljast þótt flutt séu í einu frontend requesti. Bið eftir svari sameinast svo React StrictMode/rerender/tímaval valdi ekki tvöföldum köllum; endurnýta sótt gögn í minni á dev-server meðan sýningarsessan lifir. Enginn varanlegur raw-weather safngrunnur.

Venjuleg próf/vafraskoðun nota synthetic stubs; live-prófunin ein er skýrt afmörkuð og með teljara, svo endurhleðsla prófa sendi ekki ný live-köll. Frekari fersk live-sýning eftir þessa sannprófun er í höndum eiganda, ekki sjálfvirk agent-endurkeyrsla. Ekki endurstilla #484-merki/kvóta; fyrri raw-svör eru ekki til og teljara-JSON er ekki veðurfixture.

Timeout/response-size þak og sanitized error-meðhöndlun má endurnýta úr fyrirliggjandi mynstrum; engin raw-body/key/full-query í logs/skýrslu. Gögn í minni mega skila réttum gæðum/hlutagögnum til UI. Ekki geyma raw með einkahnitum í repo/screenshot/harness.

### Viðmót

Fjallabak fast valið, tvö ólík A/B-val og lazy-loaded kort með tveimur merktum veðurpunktum. Með aðeins tveimur punktum skiptir val á sama ID og hinn um A/B eða velur hinn sjálfkrafa, svo tveir ólíkir haldist; velja eina skýra reglu og prófa. Kortaval er stýrt af því hvort A eða B er í vali og er samstillt við valreit. Engar tengilínur/leiðir eða losunarpinnar. Nota núverandi basemap-mynstur og attribution, ekki senda GPX/CSV í ytri þjónustu.

Sameiginlegur klukkutímasleði og fyrri/næsti-hnappar fyrir tiltæka núverandi/framtíðarspá. Sýna valinn dag/tíma á Atlantic/Reykjavik. Við fyrsta hleðslu velja fyrstu tiltæku forecast-klukkustund við eða eftir sameiginlegan frozen viðmiðunartíma. Ekki kalla mismunandi A/B-tíma sama samanburð; vanti tímann hjá öðrum sýna gagnavöntun þar.

Tvö veðurspjöld: skýjahula/lágský, hiti, snjókoma, regn, vindur/hviður; skyggni/dagsbirta stutt viðbót. Snjódýpt getur verið í upplýsingum, alltaf m, ekki kölluð nýsnævi. Einfaldur hitaferill A/B og samstillt hourly-tafla fyrir snjókomu/regn fyrir síðustu 96 hourly-slot fyrir frozen fetch-anchor. Nota klukkustundafast anchor (floor UTC), glugga **(anchor−96h, anchor]**; skrá að þetta eru 96 tímamerki frá anchor−95h til anchor. Rain/snowfall/precipitation og hviðuhámark á t lýsa undanfarandi klukkustund (t−1h,t]; hiti og aðrar instantaneous breytur eru gildi á t. Ekki merkja allan hita/skyggni/skjöld sem klukkustundarmeðaltal eða liðna úrkomu. Sameiginleg röð tímamerkja, rétt per-variable tímabilslýsing. Upphaf glugga má ekki færast með framtíðarspátímavali. Engin afleidd summa/skor nauðsynleg. Fyrir hourly-úrkomu merkja API-tímabil merkingarlega rétt, ekki lofa mældu yfirborðsfæri.

Allt user-facing copy í IS/EN-þýðingum, fylgir núverandi global tungumálastillingu. Mobile stakast, desktop tvö spjöld; hreyfing/touch/lyklaborð án óþarfa custom-control. Birtast „Rannsóknarfrumgerð“, „Líkanreiknuð saga“ og „Veðurspá“ eftir samhengi; engar mælingar í þessu flæði. Sýna Open-Meteo, fetched_at og valid time/einingar; model_run óþekkt ef vantar, fetched_at ekki endurskírt model_run.

Stutt takmörkun: „Veður fyrir valda punkta. Gögnin staðfesta ekki snjófæri eða aðkomu.“ Skyggni: „Skyggni segir ekki eitt og sér til um skil í snjó.“ Vantar gögn → texti/gat, ekki 0 eða tilbúin fallback. Hinn punkturinn má virka þegar annar bregst, engin betri/verri niðurstaða. Geymd gögn halda raunverulegum dagsetningum og sótt-tíma; ekki endurstimpla þau fersk eða fullyrða um óþekktan líkanakeyrsluferskleika. Við þekktan glugga sem er liðinn sýna „Eldri gögn“, ekki núverandi spá. Ekki innleiða almennan freshness-policy-engine.

## Acceptance og sannprófun

1. A skilar tveimur rekjanlegum, landfræðilega studdum rannsóknarpunktum og sanitized point-selection.md. Engin nafna-/SV-FB-ágiskun, hnit í local-manifest eingöngu.
2. Innri slóð opnanleg og sýningarleiðbeiningar segja nákvæma startup/URL; DEV-leið og gagnasókn eru fjarverandi í production. Skoða build output fyrir einkahnit/manifest-leka í minni, birta aðeins boolean niðurstöðu.
3. Kort/A-B alltaf tveir ólíkir punktar, val samstillt, sama forecast-time og söguanchor; ekkert leiðaval krafist.
4. 11 breytur/168 slots skoðaðar með einingum; wind m/s, snowfall cm, snow_depth m, rain/precip mm. Meta valid/null/missing/invalid og rangar/tvíteknar tímaraðir. Null/bool/NaN/rangt svið verður ekki gild veðurstærð. Hlutagögn leiða ekki til false full-PASS.
5. Prófa tíma nálægt UTC-miðnætti, 96h glugga, framtíðarval án sögutilfærslu og mismunandi A/B timestamps. Gagnagöt rjúfa línu/tafla heldur vöntun, misheppnaður punktur fellir ekki hinn.
6. Markviss tests fyrir punktaval/dry-run með synthetic coordinates, dev-endpoint input/lykilskort/netvillu (0 óviljandi live), shared-time/state og copy IS/EN. Browser með stubs: sími/tölva, global language, A/B/map/slider og horizontal overflow. Ekki nota private coordinates eða raunlykil í tracked test fixtures.
7. `npm run lint`, viðeigandi `vitest run` og `npm run build`, `git diff --check`. Endurkeyra ekki alla stóru route-svítuna sjálfvirkt fyrir þennan einangraða þátt nema raunáhrif krefjist þess. Eldri óskyld föll skrá sérstaklega, ekki fela ný regressions.
8. Live ef samþykktir punktar/örugg server-stilling tiltæk: 2 tilraunir að hámarki eins og ofan, skrá UTC, ID, status, coverage/einingar og kallafjölda án private values. Ef live ekki keyranlegt: lýsa live NOT_TESTED/BLOCKED; stubbed UI má vera afhent og skýrt merkt, aldrei false real-data PASS.

## Afhending og STOP

Skila `docs/ai/tasks/ticket-507/point-selection.md`, `cc-report.md` og stuttum `demo-guide.md`. Skýrslan greinir A PASS/BLOCKED, smíðaða virkni, offline/browser/live evidence, call count og takmarkanir. Einkagögn/screenshots ekki í tracked skýrslu; synthetic vafrasönnun heimil, greinilega merkt. Fyrri #484-afhendingar varðveittar. Ekki þróa rannsóknarkerfi/almennan gagnasamning umfram minnstu virkni.

STOP við raunverulegt input-misræmi, færri en tvo studda punkta, þörf fyrir nýjar heimildir/outreach/ósamþykkta birtingu eða breytingu á shared gating/scoring/auth. Lykilskortur stoppar live, ekki alla offline-smíði eftir A. Ekki óska nýrra hnita frá Jóni meðan þegar afhent gögn duga.

Utan umfangs: snjófærisvísar/stig, leiðsögn, aðkomu-/losunarpinnar, opinber færð/snjóflóðasamþætting, myndavélabirting, nýjar veitur/dependencies/DB, landsþekja, greiðslur, forsíðu-/WinterRoute-endurhönnun, deploy eða opinber dreifing. Enginn stage/commit/push, GitHub-/Drive-skrif eða send samskipti.

CC keyrir þetta approved-prompt aðeins þegar CURRENT vísar hingað við READY_FOR_CC; prompt-review.md er ekki keyrsluheimild. CC setur CC_IN_PROGRESS áður en A hefst; eftir afmarkaða niðurstöðu skrifar report/slóð og CC_COMPLETE. Jonesy result-review, Ripley lokamat, eigandi samþykkir sýningu og ræður Git. Ekki bæta við samþykkishliðum eða þriðju review-lotu sjálfvirkt þegar þetta MVP virkar.


## Bindandi G/D-samantekt og framkvæmdarskýringar

Þessi ákvæði ganga framar almennara orðalagi að ofan. Engin ný prompt-umferð er nauðsynleg samkvæmt Jonesy APPROVED.

**G1 — customer-only, process-env-only:** Sjá nákvæma kröfu B hér að ofan. Ekki gera ráð fyrir að lykill sé í CC-ferlinu vegna Vercel-stillingar eða fyrri manual-prófunar. Aldrei leita hans í vafra, skrá, logs eða chat. Vantar key → live NOT_TESTED/BLOCKED, 0 sendingar; stubbed UI og offline próf mega klárast. Ekkert public-host fallback.

Í demo-guide skal nota **PowerShell 5.1-samhæfan** falinn innslátt, hverja skipun í sér línu, og ræsa Vite í sömu skel. Ekki nota -MaskInput sem studdist ekki á vél eiganda. Eigandi keyrir þetta sjálfur; aldrei senda raunlykil í tool/write_stdin eða spjall:

```powershell
$fjallabakSecret = Read-Host "Open-Meteo API-lykill" -AsSecureString
$env:OPEN_METEO_API_KEY = [System.Net.NetworkCredential]::new("", $fjallabakSecret).Password
Remove-Variable fjallabakSecret
npm run dev
```

Þetta er process-env í skel eiganda og barnferli hennar, ekki varanleg stilling. Eftir stöðvun sýningar má eigandi hreinsa það með `Remove-Item Env:OPEN_METEO_API_KEY`. Krefjast ekki restart af VS Code eða nýs lykils. Agent keyrir ekki eiganda-handvirka live-sýningu í stað eiganda; live agent-budget aðskilið samkvæmt B.

**G2 — afmarkað frambjóðendaval:** A velur FB-07/FB-08 á research-basis hér að ofan og varðveitir AMBIGUOUS. Þetta leysir óákvarðaða valreglu en staðfestir ekki landfræðilega/vörulega staðatengingu. Að FB-08 sé rannsóknarframbjóðandi með skýrum fyrirvara er leyfilegt í innri frumgerð; engin aksturs-/svæðisstaðfesting eða almennur staðarpinni.

**G3 — 96h tímamerki:** Nota (anchor−96h, anchor] fyrir sameiginlega röð A/B og frozen floor-UTC anchor. Próf sannreyni nákvæmlega 96 slots, undanskilið anchor−96h, innifalið anchor, og rétta preceding-hour-merkingu úrkomu/hviða. Instantaneous hiti á t helst instantaneous. Gagnasókn með past_days=4/forecast_days=3 veitir gluggann; engin viðbótarköll.

**D1 — dev-endapunktur:** slóð undir `/__research/fjallabak/`, utan Vite /api proxies. Vite-plugin `apply: "serve"`, `configureServer`, GET-only, aðeins tvö manifest-ID; engin custom host/key/coords sem query. Hnit mega vera í loopback-JSON til korts en ekki URL/query, localStorage, analytics/Sentry/logs eða tracked skrám. Ekki breyta host-öryggi appsins eða opna LAN.

**D2 — verification budget þolir restart:** Undir sérstöku agent-verification flaggi skal exclusive-create eitt merki á hvorn valinn punkt í .local-artifacts/ticket-507 áður en transport fer. Merki geymir aðeins UTC-tíma. Samanlagt mest tvær tilraunir og ein á hvorn punkt yfir Vite-restart. Engin auto-delete/override, key/network/400/timeout retry; ein persisted budget-nóta í demo-guide. Hafi agent-ferlið verification-flag ekki virkt má það ekki senda live — offline-only. Eigandi getur síðar sjálfur ræst demo-mode án þessa verification-flags með per-session memory cache, en CC kveikir ekki á óheftu owner-mode til að prófa. No key/client ID can toggle verification off. Concurrent/in-flight sama punktar deila promise, svo rerender/refetch tvítelji ekki.

**D3 — forgangsröð, ekki umfangsaukning:** A → dev-gagnaleið/tvö spjöld/sameiginlegur tími → kort/A-B → hitaferill/tafla → IS/EN/leiðbeiningar. Endanleg full-PASS þarf allt samþykkt flæði. Ef hluti vantar skila heiðarlegum PARTIAL og stuttri nákvæmri eftirstöð, ekki skera niður G1/próf/production-aðgreiningu. Einfalt SVG án nýrrar dependency er nóg fyrir hitaferil.

**D4 — sanna build-aðgreiningu:** DEV route með lazy import. Build/sourcemap scan skilar aðeins boolean um hvort private coords/manifest eða research-page implementation/dev transport séu með í executable bundle eða sources/sourcesContent sem eiga ekki að fara í build. Athuga build/preview sýnir venjulegt NotFound á research-slóð og engan research-endapunkt. Hið opinbera AppRoutes.jsx sourcesContent getur innihaldið upprunalegt DEV-skilyrði og slóðarliteral þó dead-code hafi verið fjarlægt; slóðarliteral eitt og sér er ekki gagnaleki eða virk síða. Það heimilar ekki að research-page module, einkamanifest eða server-secret fari með. Ekki gera sourcemap-áhrif óbreytts route-skráningarmynsturs að nýju arkitektúrverkefni.

**D5 — vafrapróf synthetic:** Kort og veður stubbast með tilbúnum gögnum við síma/tölvu/IS/EN-próf. Engin raunpunktaskjámynd í tracked artifacts. OSM-tilebeiðnir geta gefið gróft svæði; fyrir innri eigandasýningu nota venjulega svæðissýn og attribution, ekkert hrátt GPS-upload eða nýja geocoding-þjónustu.

STOP: public-host án lykils, input-misræmi/ófært A-val, þörf fyrir private publication eða shared production auth/forecast/gating breytingar. Vörumörk/MVP og Git-defaults óbreytt. Tvö research-ID með skýrum fyrirvörum er samþykkt afmörkun, ekki NO-GO fyrir alla hugmyndina og ekki GO fyrir landsþekju.
