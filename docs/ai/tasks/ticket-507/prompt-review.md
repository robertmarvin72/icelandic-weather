# #507 — Fjallabak: tveir rannsóknarpunktar og innri veðursamanburður

## Ripley initial prompt v1 — 2026-12-13

**Til Jonesy prompt-review. EKKI keyrsluheimild fyrir CC.** Eigandi samþykkti 2026-12-13 `ticket-484/fjallabak-prototype-v0.1.md` og bað um prompt með vali tveggja punkta úr fyrirliggjandi gögnum sem fyrsta skrefi. #484 er PARTIAL, ekki NO-GO; þessi heimild nær aðeins afmarkaðri innri frumgerð hér. Ekki krefjast nýs almenns Jóns-viðtals eða fimm til tíu fullstaðfestra sleðastaða fyrir þennan tveggja punkta áfanga.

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

Valregla: fyrst útiloka punkta sem ekki er hægt að styðja innan fyrirhugaðs Fjallabaks-sýningarumfangs (Mýrdalsjökull er ekki sjálfkrafa inni). Meðal nothæfra velja tvo með gagnlegum staðsetningar-/hæðarmun ef fyrirliggjandi gögn styðja hann; ekki hámarka fjarlægð eða hæð þannig að annar fari út fyrir svæðið. Skrá gagnagrundvöll og einfalt endurtakanlegt val, ekki líkan/optimization-framework. Formleg verndarsvæðis-polygon-greining er ekki krafa ef aðeins er fullyrt um landfræðilegt rannsóknarumfang; ekki rugla því við inni/úti á verndarsvæði eða akstursheimild.

Nota birtingarheitin „Rannsóknarpunktur FB-xx“ / „Research point FB-xx“. Nálægðarheiti aðeins ef fyrri gögn styðja nákvæmlega þá nálægð; FB-07 er ekki skálinn Hrafntinnusker og FB-08 er ekki nafngreindur staður á grundvelli AMBIGUOUS. SV-heiti listans og FB-auðkenni ekki tengd af röð eða ágiskun. Hlutverk beggja er weather sampling, ekki afferming/akstursáfangi.

Afhenda `point-selection.md` með tveimur ID, uppruna/hash, rökum um rannsóknarumfang, hlutverk/birtingarheiti og óvissu. **Engin hrá hnit, ferilheiti eða nákvæmir einkatímar í tracked skýrslu.** Einkahnita-manifest með aðeins þessum tveimur punktum má vista í þegar git-hunsaðri `.local-artifacts/ticket-507/`; engin ný geymsluumgjörð. Frumskrár óbreyttar. Eigandans samþykkta valverkefni heimilar þetta innra rannsóknarval samkvæmt reglunum hér, án sérstakrar staðfestingar á hverri línu.

**A lokið með tveimur studdum punktum:** skrá niðurstöðu og halda áfram B innan sama samþykkta prompts, engin ný sjálfvirk review-/samþykkishlið. **Færri en tveir nothæfir:** BLOCKED, lýsa nákvæmu gagnagati í skýrslu, engin veðurköll eða kóðainnleiðing sem þykist skila raunverulegum samanburði. Þetta er gild afmörkuð stöðvun, ekki heimild að leita endalaust eða senda Jón spurningalista.

## B. Minnsta staðbundna innleiðingin eftir A

### Einkagögn og aðgangur

Tillaga til Jonesy: Vite-dev-only síða á `/research/fjallabak` skráð í AppRoutes.jsx með DEV-skilyrði og lazy import. Dev-only miðlag les tveggja punkta local-manifest og sækir customer-veður á server-hlið með núverandi auth-helper. Nýtt afmarkað research-dev miðlag má bæta í litlum helper við `vite.config.js` í stað þess að breyta api/forecast.js eða búa til framleiðslu-API. Velja eina einfalda útfærslu, ekki almennan proxy/config-ramma.

Binda frumgerðarsýningu við loopback; ekki --host/LAN/tunnel eða Vercel-deploy. Einkamanifest og raunhnit fara ekki í src/public/server_data/tracked fixtures eða build; local-manifest lesið aðeins af dev-server, ekki bundlað. Client sér aðeins valda tvo punkta í þessari innri dev-keyrslu. API-lykill server-only, aldrei URL frá client/log/traceback/Sentry. Engin ný secret-sókn, lykill lesinn úr vafra eða env-flutningsumgjörð. Nota fyrirliggjandi server-stillingu; vanti lykil skrá örugga keyrsluhindrun, engin public-fallback í þessu research-flæði.

Framleiðslu-build hefur hvorki virka research-route né dev-API né private-manifest. Bein ósk á slóð í production/preview skilar ekki einkagögnum. Óskráð slóð ein og sér telst ekki vernd. Engar breytingar á production auth, entitlement, Free/Pro, scoring eða sameiginlegum forecast-inntökum. Fyrst lesa flæðin; ef þessi aðgreining krefst breytinga þar: STOP, rökstyðja áður en umfang er aukið.

### Gagnasókn

Server tekur aðeins við tveimur valin ID, ekki frjálsum hnitum/host/key frá client. Sameiginlegur grunnur 11 breyta eins og customer-probe: temperature_2m, cloud_cover, cloud_cover_low, visibility, snowfall, snow_depth, rain, precipitation, wind_speed_10m, wind_gusts_10m, is_day. Customer `/v1/forecast`, `past_days=4`, `forecast_days=3`, `timezone=GMT`, iso8601, celsius, ms, mm; default best-match/land/elevation. Ekkert nýtt líkan, sólskins/geislunarbreyta eða elevation override.

Eftir A er heimilt að útfæra runtime-sókn þessara tveggja punkta með fyrirliggjandi samþykktum aðgangi. Fyrsta agent-live sannprófun er afmörkuð við **mest 2 customer HTTP-tilraunir alls, eina á hvorn valinn punkt**. Róberts samþykkt við innleiðingu nær sendingu nákvæmra hnita valinna tveggja research-punkta og fyrirliggjandi lykils aðeins til customer-api.open-meteo.com. Engin netkeyrsla í prompt-gerð/review. Enginn retry/public fallback, healthcheck eða viðbótarkall til að fylla gagnagat; mistök/timeout eyða tilraun. Bæði provider-köll teljast þótt flutt séu í einu frontend requesti. Bið eftir svari sameinast svo React StrictMode/rerender/tímaval valdi ekki tvöföldum köllum; endurnýta sótt gögn í minni á dev-server meðan sýningarsessan lifir. Enginn varanlegur raw-weather safngrunnur.

Venjuleg próf/vafraskoðun nota synthetic stubs; live-prófunin ein er skýrt afmörkuð og með teljara, svo endurhleðsla prófa sendi ekki ný live-köll. Frekari fersk live-sýning eftir þessa sannprófun er í höndum eiganda, ekki sjálfvirk agent-endurkeyrsla. Ekki endurstilla #484-merki/kvóta; fyrri raw-svör eru ekki til og teljara-JSON er ekki veðurfixture.

Timeout/response-size þak og sanitized error-meðhöndlun má endurnýta úr fyrirliggjandi mynstrum; engin raw-body/key/full-query í logs/skýrslu. Gögn í minni mega skila réttum gæðum/hlutagögnum til UI. Ekki geyma raw með einkahnitum í repo/screenshot/harness.

### Viðmót

Fjallabak fast valið, tvö ólík A/B-val og lazy-loaded kort með tveimur merktum veðurpunktum. Með aðeins tveimur punktum skiptir val á sama ID og hinn um A/B eða velur hinn sjálfkrafa, svo tveir ólíkir haldist; velja eina skýra reglu og prófa. Kortaval er stýrt af því hvort A eða B er í vali og er samstillt við valreit. Engar tengilínur/leiðir eða losunarpinnar. Nota núverandi basemap-mynstur og attribution, ekki senda GPX/CSV í ytri þjónustu.

Sameiginlegur klukkutímasleði og fyrri/næsti-hnappar fyrir tiltæka núverandi/framtíðarspá. Sýna valinn dag/tíma á Atlantic/Reykjavik. Við fyrsta hleðslu velja fyrstu tiltæku forecast-klukkustund við eða eftir sameiginlegan frozen viðmiðunartíma. Ekki kalla mismunandi A/B-tíma sama samanburð; vanti tímann hjá öðrum sýna gagnavöntun þar.

Tvö veðurspjöld: skýjahula/lágský, hiti, snjókoma, regn, vindur/hviður; skyggni/dagsbirta stutt viðbót. Snjódýpt getur verið í upplýsingum, alltaf m, ekki kölluð nýsnævi. Einfaldur hitaferill A/B og samstillt hourly-tafla fyrir snjókomu/regn fyrir síðustu 96 hourly-slot fyrir frozen fetch-anchor. Nota klukkustundafast anchor (floor UTC), glugga [anchor−96h, anchor); skrá að þetta er sýnaglugginn. Upphaf glugga má ekki færast með framtíðarspátímavali. Engin afleidd summa/skor nauðsynleg. Fyrir hourly-úrkomu merkja API-tímabil merkingarlega rétt, ekki lofa mældu yfirborðsfæri.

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

CC keyrir aðeins approved-prompt sem CURRENT vísar á við READY_FOR_CC, ekki þetta review-skjal. CC setur CC_IN_PROGRESS áður en A hefst; eftir afmarkaða niðurstöðu skrifar report/slóð og CC_COMPLETE. Jonesy result-review, Ripley lokamat, eigandi samþykkir sýningu og ræður Git. Ekki bæta við samþykkishliðum eða þriðju review-lotu sjálfvirkt þegar þetta MVP virkar.

## Beiðni til Jonesy

Yfirfara sérstaklega hvort A-valið sé framkvæmanlegt úr afhentum gögnum, að einkagögn komist ekki í build, að dev-only gagnaleið/kallaheimild sé skýr og tíma-/gæðasamningur nægi fyrir litla tveggja punkta frumgerð. Gefa APPROVED eða REVISE; ekki innleiða eða gera veðurköll. Nefna aðeins sýnda MVP-blockera sem skilyrði; optional hardening ekki blocker.

## Jonesy review v1 — 2026-12-13

**Niðurstaða: APPROVED** — með þremur skilyrðum (G1–G3) sem eru raunverulegir MVP-blockerar, og sjálfgildum D1–D5. Engin ný prompt-umferð nauðsynleg. Fyrsta review-umferð þessa afhendingarhluta.

Read-only rýni; ég hef hvorki séð CSV, GPX, hnit né lykil og gert ekkert veðurkall. Ég las promptið, `fjallabak-prototype-v0.1.md`, og sannreyndi gegn kóðanum: `vite.config.js`, `src/AppRoutes.jsx`, `api/_lib/openMeteoAuth.js`, `package.json` og `.gitignore`.

### Hvers vegna APPROVED
Afmörkunin er raunhæf og heiðarleg: tveir rannsóknarpunktar (ekki skálar/akstursstaðir), engin snjófærisvísar/röðun/öryggismat, dev-only á loopback, einkamanifest utan build, server-only lykill, 11-breytu samningur óbreyttur frá customer-prófuninni, stubbaðar prófanir, strangt þak á live-köll, og skýr „NOT_TESTED/BLOCKED frekar en falskt PASS“ regla. Staðfest í kóða: Vite proxy sendir `/api/forecast` á **public** host (og `/api` annað á `localhost:3000`) svo núverandi dev-leið er ekki rétt gagnaleið; engin Fjallabak-/ticket-507-síða er til; `.local-artifacts/` er í `.gitignore`; `npm run dev` er `vite` án `--host` (loopback sjálfgefið); Leaflet/react-leaflet eru nú þegar í dependencies (engin ný dependency); `src/AppRoutes.jsx` hefur þegar rannsóknarleið (`/research/decision-quiz`) sem fordæmi.

### Skilyrði (G) — verða í approved-prompt
- **G1 — Engin public-fallback og engin `.env`-lestur í dev-leiðinni.** `resolveOpenMeteoAuth()` skilar **public host** þegar lykil vantar og `VERCEL_ENV` er óskilgreint (en það er raunin í lokal `vite`), svo bein endurnotkun myndi þegjandi senda nákvæm einkahnit FB-punkta á public-hostinn — nákvæmlega það sem automatic review stöðvaði áður. Dev-miðlagið verður því að krefjast **bæði** `host === OPEN_METEO_CUSTOMER_HOST` **og** non-null `apiKey` og annars skila skýru „lykill vantar“ (0 sendingar, engin hnit út). Lykillinn kemur **eingöngu úr `process.env`** í ferlinu sem keyrir `vite` — ekki úr `loadEnv`/`dotenv`/`.env`-skrám (`.env.local` og `.env.development.local` eru til í repo og freistandi; ekki opna þær). Þar sem lykill var ekki í CC-ferlinu í fyrri lotum (BLOCKED tvisvar) skal `demo-guide.md` segja berum orðum hvernig eigandi ræsir: í sömu skel `$env:OPEN_METEO_API_KEY = Read-Host -MaskInput "key"` og svo `npm run dev`; **live-sannprófun er líklega NOT_TESTED nema lykill sé í ferli CC** — það er gild niðurstaða (sjá prompt, lið 8), ekki ástæða til að leita lykils annars staðar.
- **G2 — Skilgreina „Fjallabaks-sýningarumfang“ svo að A sé ákvarðanlegt.** Promptið krefst þess að útiloka punkta utan umfangs en skilgreinir það hvergi; án reglu velur CC geðþótta eða BLOCKAR að óþörfu. Föst regla (CC fylgir, ekki ný rannsókn): punktur telst innan *rannsóknar*umfangs ef skráð sambandsflokkun í `fb-reference-mapping` (NEAR_REFERENCE eða AMBIGUOUS, þ.e. ≤~10 km loftlína frá einu fjögurra FÍ-viðmiða) styður það; UNKNOWN (>10 km frá öllum fjórum) er ekki sönnun um að punktur sé utan Fjallabaks en **nægir ekki** til að fullyrða að hann sé inni. Af fyrirliggjandi gögnum fullnægja því aðeins FB-07 (<2 km frá Hrafntinnuskeri) og FB-08 (AMBIGUOUS við 10 km); FB-08 skal þá merktur „staðsetning innan svæðis ekki staðfest“ og ekki kenndur við stað. Ef CC telur FB-08 ekki styðja umfangið: A = BLOCKED með nákvæmu gati (gild niðurstaða), ekki kortalestur til að „finna“ punkt. Ekki útvíkka í polygon-/GIS-vinnu.
- **G3 — Söguglugginn á að telja „preceding-hour“ gildi rétt.** Prompt: `[anchor−96h, anchor)`. En `snowfall`/`rain`/`precipitation`/`wind_gusts_10m` eru „sum/max of the preceding hour“ (docs), þ.e. gildi á tímamerki *t* nær yfir klukkustundina *fyrir t*. Með `[anchor−96h, anchor)` fylgir gildið á `anchor−96h` (sem lýsir tíma fyrir gluggann) með og klukkustundin fyrir `anchor` (gildi á `anchor`) fellur út — ein klukkustund skekkt í úrkomutöflunni. Rétt: 96 raufar **`(anchor−96h, anchor]`** fyrir allar breytur svo hiti og úrkoma séu í sömu röð; skrá skýrt „gildi á tíma t = klukkustundin fyrir t“. Þetta stenst enn innan fyrirspurnargluggans (past_days=4 byrjar á 00:00 UTC fjórum dögum fyrr, anchor er alltaf ≥ 00:00 í dag).

### Sjálfgildi (CC fylgir nema Ripley/eigandi segi annað)
- **D1 — Endapunktur utan `/api`.** Vite sendir `/api/forecast` á public-host og `/api/*` á `localhost:3000`; setja rannsóknarendapunktinn á slóð eins og `/__research/fjallabak/...` í plugin með `apply: "serve"` og `configureServer` (ekki í `build`), GET-only, aðeins ID úr manifest. Engin hnit/lykill/host frá client. Hnit mega fara til loopback-vafra (kortið þarf þau) en aldrei í URL, query, localStorage, greiningar-/Sentry-atburði, logg eða tracked skrá.
- **D2 — Þak á live-köll yfir endurræsingar.** Vite endurræsir sig þegar `vite.config.js` breytist og minnistala hverfur þá. Fyrir agent-live sannprófun: einföld talning í `.local-artifacts/ticket-507/` (ein tímastimpilskrá per tilraun, exclusive-create) sem miðlagið athugar áður en customer-kall fer; hámark 2. Þessi vörn gildir aðeins undir sérstöku verification-flaggi; síðari sýning eiganda (í hans höndum) notar sömu server-session-minniskash án þaks. Engin gögn í teljaraskrám.
- **D3 — Forgangsröð og hlutaskil.** B er stórt fyrir einn CC-keyrslu. Röð: (1) A, (2) dev-endapunktur + sameiginlegur tími + tvö spjöld, (3) kort og A/B, (4) 96 klst. hitaferill/tafla, (5) IS/EN og leiðbeiningar. Ef ekki næst allt: skila því sem er heilt, merkja nákvæmlega hvað vantar og **ekki** skera niður próf, G1 eða production-útilokun hljóðlega. Hitaferill má vera einfalt SVG án nýrrar dependency.
- **D4 — Production-útilokun sönnuð, ekki gert ráð fyrir.** Route skráð bak við `import.meta.env.DEV` með lazy import; keyra `npm run build` og skanna `dist/` (og sourcemap) aðeins fyrir boolean: hvort rannsóknarsíða/dev-endapunktur/manifest-slóð sé til staðar; birta aðeins já/nei. Bein ósk á slóðina í preview/production skilar venjulegu NotFound.
- **D5 — Vafrasannprófun á stubbum.** Playwright/vafraskoðun aðeins með tilbúnum hnitum og tilbúnum veðurgögnum; engin skjámynd af raunpunktum í tracked skrám eða skýrslu. Kortakort-beiðnir (OSM) afhjúpa gróft svæði; halda upphafssýn á svæðisstigi (ekki hámarks zoom á punkt) — ábending, ekki blocker.

### STOP-skilyrði (viðbót)
Stöðva háðan hluta ef: dev-miðlag gæti sent hnit á public host eða án lykils (G1); A getur ekki skilað tveimur punktum samkvæmt G2 (BLOCKED, engin B-smíði sem þykist skila samanburði); eða breyting á production auth/entitlement/shared forecast-inntökum virðist nauðsynleg. Þriðja review-umferð um sama afhendingarhlut þarf eigandaákvörðun (README).

### Handoff
Ripley: gefa út `approved-prompt-v1.md` með G1–G3 og D1–D5; CURRENT → READY_FOR_CC. Ég hef ekkert stage/commit/push/deploy/GitHub-skrifað, ekki lokað #507 né #484 og ekki snert CURRENT.


## Ripley — handoff eftir APPROVED, 2026-12-13

Gaf út approved-prompt-v1.md með G1–G3/D1–D5, engin ný review-umferð. G2 afmarkar FB-07/FB-08 sem research-frambjóðendur með sýnilegum FB-08-óvissufyrirvara, ekki staðfesta svæðisaðild. G3 er (anchor−96h,anchor] en instantaneous hiti á t ekki endurmerktur klukkustundargildi. G1 startup leiðrétt í -AsSecureString/NetworkCredential fyrir staðfesta PowerShell 5.1, ekki -MaskInput. D2 fast per-point verification budget yfir restart, agent aldrei owner-mode til að komast fram hjá þaki. D4 aðgreinir harmless slóðarliteral í AppRoutes sourcesContent frá research-module/private-data-leka; ekki krafist nýs architecture til að fjarlægja opinber route-orð. CURRENT READY_FOR_CC; A valið ekki keyrt, enginn code/live/key/Git/Drive/GitHub action. Næst CC með Prompt approved.


## Ripley prompt v2 — afmörkuð leiðrétting eftir result-review, 2026-12-13

Til Jonesy-review, ekki keyrsluprompt enn. V1-smíði og A-val varðveitt. Eigandaumfangið er áfram sami tveggja punkta innri MVP; þessi lota lagar sýnt acceptance-brot, engar nýjar kröfur eða live-sendingar.

### Sýnd villa

Ripley endurkeyrði 56 próf PASS og synthetic check: validateHourlySeries samþykkir 168 vaxandi tímamerki með 30mín fráviki, 150% cloud_cover og neikvætt rain sem ok=true. Síðan velur sama index í sjálfstæðum A/B-tímalistum án timestamp-samsvörunar. Röngum klukkustundum má því vera blandað saman, þvert á acceptance #4/#5 í v1.

### Eina framkvæmdarverkefnið

1. Lesa v1-approved prompt, cc-report og result-review nýjasta lokamat. Laga validation í dev/fjallabakResearch/core.js með sama expected-168-UTC-hour samningi og #484-probe, miðað við frozen anchor: upphaf 00:00Z fjórum UTC-dögum fyrr, 168 samfelld tímamerki. Túlka Open-Meteo ISO án Z sem GMT/UTC meðvitað; ekki láta kerfistímabelti ráða. Meta utc_offset_seconds=0 þar sem upstream payload er skoðað. Óregluleg/færð/duplicate/ógild röð má ekki vera full-PASS.
2. UI tengir shared valinn timestamp við indexOfTime í HVORUM punkti, ekki sama position í báðum listum. Vanti tímann hjá öðrum sýnir sá punktur gagnavöntun; ekki næsta index/fallback. A/B-skipti varðveita valinn tíma. Fyrir history má aðeins tengja punkta eftir eigin gildum UTC-tímamerkjum; 96h-gluggi og preceding-hour merking óbreytt.
3. Valid numeric/no bool: skýjahula 0–100; is_day 0/1 og rétt dimensionless eining; vindur/hviður/skyggni/snjókoma/snjódýpt/regn/úrkoma >=0; hiti má vera neikvæður. Réttar units pervariable. Ógild gildi/einingar verða ekki birt sem gildar veðurstærðir jafnvel þótt response status sé ok; merkja gap/null eða stoppa háðan hluta með skýrri villu, varðveita gild gögn hins punkts. Ekki falsa 0 eða fela coverage PARTIAL.
4. Markviss regression-próf synthetic: 30mín-gat, dagafærður ás, timezone án Z, mismunandi A/B times með aðgreindum sentinel values, vantar valinn tíma, A/B-skipti, neikvæð úrkoma/150% cloud/bool/unit-villa og leyfilegur neikvæður hiti. Sýna að ólíkir tímar eru ekki bornir saman. Nota stubs, engin raunhnit/lyklar/network.

### Mörk, próf og skil

Engar nýjar customer-beiðnir, engin endurræsing live með lykli, punktamanifest óbreytt, engin budget-reset/owner-mode. Ekki laga optional cache-retry, translation-bundling eða byggja nýtt freshness-kerfi; C1–C3 hafa þegar fengið lágmarks skjalaleiðréttingu. Ekki snerta shared forecast/scoring/gating/auth. Engar nýjar dependencies.

Keyra markviss Fjallabak-próf, lint og build eftir breytingu; sannreyna áfram dev-only/private-data exclusion með boolean checks eins og v1. Full stórsvíta þarf ekki aftur. Browser validation með stubbum fyrir breytt tímaval/gagnavöntun þar sem framkvæmanlegt; segja skýrt ef ekki gert.

Skrifa cc-report-time-fix.md með breyttum skrám, regressionniðurstöðum, live 0, og prófanlegum takmörkunum; varðveita v1 report. Result-review-time-fix.md fyrir næsta Jonesy-review. CURRENT-lifecycle CC_IN_PROGRESS → CC_COMPLETE með réttum slóðum þegar approved v2 hefur verið gefið út. Enginn stage/commit/push/deploy/Drive/GitHub-skrif. Stöðva þegar þessar correctness-kröfur eru uppfylltar.

Jonesy: meta APPROVED/REVISE fyrir þessa einu leiðréttingu. Ekki enduropna #484 eða bæta við optional framleiðsluhörðnun.


## Jonesy review v2 — 2026-12-13

**APPROVED með H1–H5.** Þetta er önnur umferð fyrir þessa afhendingu, ekki sú þriðja. Read-only; ég sendi engin veðurköll og rakst ekki á lykil.

### Mat
Ripley hefur rétt fyrir sér og ég tók of létt á þessu: í result-review v1 (N2) mat ég tímaásinn sem „lága hættu“, en acceptance #4/#5 krefst nákvæmrar klukkustundarsamsvörunar og það er ekki prófað. Þetta er sýnt acceptance-brot, ekki optional hardening. Ég staðfesti sjálfur í `core.js`/`fjallabakResearchPresentation.js`/`FjallabakResearch.jsx`: `validateHourlySeries` athugar aðeins fjölda, tvítekningu og vaxandi röð (ekki bil, upphaf né gildissvið); `WeatherCardBody` og línan `sharedTimeIso = statusA…hourly.time[selectedIndex]` nota sama index á hvorn lista. Fyrir v2 gildir einnig: ég bæti við einu nýju atriði (H1) sem Ripley nefndi aðeins í framhjáhlaupi.

**Leiðrétting á mínu eigin v1-mati:** ég skrifaði að `historyWindowIndices` sé rétt og sannreyndi það aðeins undir UTC-tímabelti. `Date.parse("2026-12-13T05:00")` (án `Z`) er túlkað sem **staðartími**. Með sömu gögnum og anchor `2026-12-13T10:00Z` gaf eigin keyrsla: `TZ=UTC` → 96 raufar, síðasta 10:00 (rétt); `TZ=America/New_York` → raufar 6–101, síðasta 05:00; `TZ=Asia/Tokyo` → raufar 20–115, síðasta 19:00. Sama mynstur er í `fjallabakResearchPresentation.js` (`Date.parse` á tímamerki án `Z`). Á vél eiganda (Ísland = UTC) sést þetta ekki, en G3-glugginn er þá aðeins réttur fyrir tilviljun tímabeltis; v2-liður 1 („ekki láta kerfistímabelti ráða“) á við og er óhjákvæmilegur.

### Skilyrði (H) — verða í approved-prompt-v2
- **H1 — einn UTC-parsari.** Allt sem þáttar `hourly.time` (kjarni, `historyWindowIndices`, `indexOfTime`, framsetning, hook) fer í gegnum einn hjálparfall sem túlkar `YYYY-MM-DDTHH:mm` sem UTC (t.d. `Date.UTC`/bæta við `Z`), ekki `Date.parse` á streng án offsets. Engin tímabeltisstilling í configs. Sannprófun (einu sinni, ekki varanleg breyting): CC keyrir Fjallabak-prófin einnig með `TZ=America/New_York` (PowerShell: `$env:TZ="America/New_York"; npx vitest run <skrár>`, svo `Remove-Item Env:TZ`) og tilgreinir niðurstöðu; ef TZ hefur ekki áhrif í hans umhverfi segir hann það berum orðum í stað þess að fullyrða PASS.
- **H2 — væntur tímaás úr anchor, strangur samanburður.** Smíða 168 væntan streng-lista úr UTC-dagsetningu frozen anchor: upphaf `00:00` fjórum UTC-dögum fyrr, klukkustundarskref. `hourly.time` verður að vera **nákvæmlega** sá listi (ekki bara „vaxandi“); `utc_offset_seconds` úr svari er geymt og verður að vera `0` (vanti það eða sé ≠0 → ás ógildur). Ás-brot (rangt upphaf/bil/lengd/tvítekning/offset) → **allur punkturinn** „ógild gagnaröð“ án gilda eða sögu; gögn hins punktsins óbreytt. Sérstök tilvik: ef beiðni lendir yfir UTC-miðnætti miðað við anchor kemur ásinn ósamstæður og fellur þá lokað (skýr villuflokkur, ekki þögul færsla); engin endur-festing anchor, engin retry-/cache-breyting (úr umfangi); heimilt að bæta einni línu í demo-guide: „sé villa um tímaglugga: endurræstu `npm run dev`“.
- **H3 — sameiginlegur tími = tímamerki, ás sleða úr væntum lista.** `selectedIndex` er skipt út fyrir valið UTC-tímamerki (strengur) sem kemur úr væntum 168-lista (H2), ekki úr svari neins punkts, svo sleðinn virkar þótt annar punktur sé ógildur. Hvert spjald finnur sinn index með nákvæmri strengjaleit (`indexOfTime`); finnist tíminn ekki → „gagnavöntun“ fyrir þann punkt, aldrei næsti index/nálgun. Línan `sharedTimeIso` notar væntan lista. A/B-skipti halda völdum tíma. Saga (96 klst.) og samanburður raðast eftir tímamerki hvors punkts, ekki eftir stöðu í lista.
- **H4 — gildisreglur, ein ákveðin röð.** Gildi á rauf utan marka (cloud_cover/cloud_cover_low utan 0–100; is_day ekki heiltalan 0/1; vindur/hviður/skyggni/snjókoma/snjódýpt/rain/precipitation <0; ekki-tala/bool/null) → **sú rauf þeirrar breytu** merkt gap/null (ekki 0, ekki klippt í mörk) og sýnd sem „gagnavöntun“; hiti má vera neikvæður; engin efri mörk önnur en 100% fyrir skýjahulu. Einingarfrávik eða breytu vantar → **öll sú breyta** maskuð. Vænt eining `is_day` er tómur strengur `""` (eins og #484-probe); ekki bera saman við annan streng og ekki túlka vantandi lykil sem frávik án þess að skrá það í skýrslu. Birt „coverage“ verður að endurspegla þessa maskun (ok=false þegar eitthvað er maskað); aldrei full-PASS ef eitthvað var maskað.
- **H5 — próf og skil.** Synthetic próf Ripley (30 mín. gat, dagafærður ás, tímabelti án `Z`, ólíkir A/B-tímar með aðgreindum sentinel-gildum, vantar valinn tíma, A/B-skipti, neikvæð úrkoma/150 % ský/bool/unit-villa, leyfilegur neikvæður hiti) **plús**: (a) A gildur og B með ás færðan um 1 klst. → B sýnir enga röng gildi og A sýnir réttu stöðu; (b) H1-keyrsla undir öðru TZ. jsdom-síðupróf með stubbum nægir sem „vafraprófun“ — raunverulegur vafri/Playwright er ekki krafa. CC skrifar **aðeins** `cc-report-time-fix.md`; hann býr **ekki** til `result-review-time-fix.md` (það er mitt skjal; orðalag v2 er tvírætt) og breytir hvorki `approved-prompt-v1.md` né `CURRENT.md`.

### Sjálfgildi og mörk (óbreytt frá v2-prompt)
Engar nýjar customer-beiðnir, engin lykla-/live-keyrsla, manifest óbreytt, budget/owner-mode óbreytt, engar nýjar dependencies, ekkert Git/Drive/GitHub. Ekki laga cache-retry (C2), þýðingahleðslu (C1), „Eldri gögn“ (C3), redirect/stærðartak (N4/N5). Full vitest-svíta þarf ekki; markviss Fjallabak-próf, lint og build, auk D4-boolean-staðfestinga eins og í v1.

### Handoff
Ripley: fella H1–H5 inn og gefa út `approved-prompt-v2.md` án nýrrar umferðar; v1 óbreytt. Næst CC. Þegar CC er búinn skoða ég cc-report-time-fix, `core.js` og UI-leiðina, og endurkeyri tilbúnu TZ-prófið mitt (0 netköll).


## Ripley — samþykkt v2 og handoff, 2026-12-13

Jonesy APPROVED umferð 2. approved-prompt-v2.md gefið út með H1–H5. Tvær samræmingar: nákvæmur tímaássamanburður eftir canonical UTC-normalization (með/án Z geta verið jafngildir tímar); CC breytir CURRENT samkvæmt skyldu-lifecycle í canonical README þrátt fyrir andstætt H5-orðalag. is_day vantar unit-key → mismatch/masking, ekki þögult samþykki. TZ-prófun með temporary env og varðveislu fyrra gildis. Enginn kóði/próf/live-keyrsla hér. CURRENT READY_FOR_CC með nýjum report/review paths. V1 og fyrri afhendingar óbreyttar. Næst CC: Prompt approved.
