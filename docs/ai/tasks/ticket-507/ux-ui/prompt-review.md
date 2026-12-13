# Fjallabaksfrumgerð — afmörkuð UX/UI-lota (#507)

## Ripley initial prompt v1 — 2026-12-13

**Til Jonesy-review, ekki keyrsluheimild.** Eigandi bað sérstaklega um að samþykktar UX/UI-reglur vefsins nýtist í Fjallabaksfrumgerðinni og heimilaði þetta prompt. Þetta er nýr afmarkaður framsetningarhluti; fyrri #507-smíði og ásalagfæring hafa þegar verið samþykkt/committuð. Ekki enduropna fyrri correctness-review eða sjálfkrafa GitHub-miða.

## Markmið og forsendur

Gera sama tveggja punkta veðursamanburð læsilegan og samræmdan vefnum: samanburður fyrst, ítargögn síðar. Fylgja AGENTS MVP/UX Guardrails, CLAUDE UX Philosophy — Decision First, almennum upplýsingaforgangi í #492 og núverandi Header/ServiceNav. Ekki flytja camping stay/move-ráðleggingar eða WinterRoute-færðarreglur yfir í sleðafrumgerð. Engin ný veður-/snjófæristúlkun, röðun eða „betri staður“ niðurstaða.

Lesa docs/ai/README.md/CURRENT.md, AGENTS/CLAUDE, `ticket-507/approved-prompt-v2.md`, `result-review-time-fix.md`, `chart-axes-report.md`, `demo-guide.md`, síðu/hook/presentation/UTC-próf og `docs/ai/tasks/ticket-492/ux-priority-source.md` sem framsetningarfordæmi (ekki færa route-specific kröfur). Fyrri #484-punktaval/aðgangsathuganir ekki endurkeyrðar.

### Read-only niðurstaða Ripley við prompt-gerð

`src/pages/FjallabakResearch.jsx` setur stórt kort á undan spátíma og veðurspjöldum, endurtekur langar breytulýsingar fyrir A/B, sýnir allar hourly-töflur opnar og birtir hrátt anchor neðst. Hún hefur sérstakan IS/EN-takka en notar þegar global `usePageRouteProps`/`useThemeClass`. Hitaferlar hafa nú sameiginlegan °C-kvarða, dagsetningar/klukkustundir og gaps; það er nýlega samþykkt og skal varðveita.

Núverandi WinterRoute notar sameiginlegan Header með ServiceNav og onLanguageSwitch=setLang. ServiceNav er opt-in, fellur saman í síma, notar sömu language-state og hefur þegar aðgengi-/navigation-próf. Ekki byggja nýjar stillingar/tungumálageymslu eða nýja global-nav merkingu fyrir óopinbera research-slóð.

## Breytingar í þessari lotu

### 1. Sama síða, samræmd umgjörð og skýr byrjun

Halda dev-only `/research/fjallabak` og loopback/privacy-mörkum. Endurnýta Header/Brand/ServiceNav með sömu props og sambærileg sjálfstæð þjónustusíða; ekki breyta þessum shared íhlutum eða bæta research-tengli í almenna valmynd. Sameiginlegi language-takkinn er eini tungumálastillirinn; fjarlægja sértakkanum í frumgerðinni þegar sameiginlegur kemur. Nota global lang/theme óbreytt. Header/nav er leið til stillingar, ekki nýr leiðar-/gagnaástandsstýring.

Ef núverandi tóm/loading/error render leiðir fara fram hjá umgjörðinni, samræma innan síðunnar þannig að notandi haldi samhengi og aðgangi að sömu navigation; engin ný global-layout abstraction. Sama texta-, lita-, spacing- og takkamynstur og vefurinn, dark-class á html eins og nú. Ekki endurhanna forsíðu eða þjónustusíður.

Fyrirsögn segir að þetta sé veðursamanburður á Fjallabaki, research-merki og stutt takmörkun sýnileg án þess að yfirgnæfa samanburð. Staðaval sýnir A/B og FB-auðkenni; stytta endurtekið „Rannsóknarpunktur“ í A/B-valkortum ef sameiginleg skýring gerir merkinguna skýra. Engin ný staðanöfn eða hlutverksbreyting. FB-08-fyrirvari helst hjá réttum punkti við A/B-skipti.

### 2. Samanburður fremst, án nýrrar túlkunar

Röð í aðalsýn: fyrirsögn/stuttur tilgangur → A/B-val → sameiginlegur valinn dagur/tími og núverandi fyrri/næsti-hnappar → samanburður → hitasaga → opnanlegt kort/ítartöflur/gagnaupplýsingar.

Í tölvu samstillt röð fyrir hverja breytu með A og B í skýrum dálkum, ekki tveir ótengdir langir dl-listar. Í síma sami samanburður læsilegur án lárétts skrun-/zoomþarfar; nota eina breyturöð með tveimur merktum gildum eða skýrt staflað mynstur sem heldur A/B-samhengi. Ekki fela aðalgildi til að ná skjáhæð.

Aðalgildi: skýjahula, hiti, snjókoma, vindur og hviður; lágský/regn/skyggni/dagsbirta/snjódýpt varðveitt sem læsilegar viðbótarraðir eða eitt discoverable disclosure „Fleiri veðurupplýsingar“. Engu gildi eytt; engin ný viðmið um hvað sé gott/slæmt. Nota fyrirliggjandi tákn ef þau auðvelda breytuaflestur, alltaf textaheiti/eining með. Tákn breytu er ekki ný afleidd lýsing á veðurlagi. Engin þröskuldslitun, sigurvegari eða stigagjöf.

Stytta endurtekið „liðin klukkustund“ í heitum með einni skýrri sameiginlegri skýringu sem nefnir nákvæmlega hvaða stærðir gilda fyrir undanfarandi klukkustund: snjókoma/regn/úrkoma og hviðuhámark. Ekki gera instantaneous hita/skýr/skyggni að klukkustundarmeðaltali. Einingar alltaf við gildi eða ótvíræðan haus. Vantar gildi → „Gögn vantar“/— með skýrri skýringu, aldrei 0.

### 3. Progressive disclosure fyrir kort og ítargögn

Kortið kemur eftir samanburð/hitasögu, undir native details/summary eða einföldu jafngildu accessible disclosure, **lokað sjálfgefið bæði síma/tölvu**. Nota „Skoða kort“ með skýru opnu/lokuðu ástandi. Kort er áfram lazy-loaded; mount á opnun svo Leaflet fái rétta stærð. Val með korti og A/B-dropdowns heldur fyrri state-reglu, opna/loka gerir ekki nýja weather-fetch, endurstillir hvorki val né tímann. Engar route-línur eða ný kortalög. Preserve OSM attribution og sýnilegan FB-08-fyrirvara.

96h hitaferlar áfram sýnilegir eftir samanburð. Varðveita **sama hitakvarða og sama tímaás á báðum**, Celsius-merkingar, dag/tíma, réttan frozen 96h-glugga og brot við gagnagöt. Ekki endurgera chart-library eða sameina tvö línurit í nýja virkni.

Langar hourly-snjókomu/regntöflur lokaðar sjálfgefið undir „Skoða klukkustundagögn“. Sameiginlegt disclosure fyrir báðar eða eitt per-point, ein skýr útfærsla. Opnun sýnir sömu 96 tímamerki/einingar/gildi og áður og A/B eru rétt merkt. Ekkert annað afrit af töflunum í DOM til að laga responsive uppsetningu. Native details heimilt, touch/keyboard/visible focus virki.

### 4. Tími, gagnaupplýsingar og óvissa

Sameiginlegur valinn spátími og merking líkanreiknaðrar sögu vs spár sýnileg í aðalsýn. Færa raw `anchor`, langa ISO-sótt-stimpla og model-run-tækniskýringu í „Um gögnin“, lokað sjálfgefið. Þar birta sama raunverulega fetched_at og frozen anchor með mannlæsilegum dag/tíma, Open-Meteo uppruna/einingar og fyrirvara um óþekktan líkanakeyrslutíma. Engin ný freshness-regla, nýtt timestamp eða ósönnuð „nýjustu gögn“ merking.

Gagnavöntun, key_missing/netvilla/invalid_time_axis og hlutabilun haldast **sýnileg við viðeigandi punkt í aðalsýn**, ekki aðeins inni í „Um gögnin“. FB-08 óstaðfest svæðisaðild og grunnfyrirvari um að veður staðfesti ekki færi/aðkomu einnig sýnileg. Eldri stöðu sem þegar er skráð má ekki fela; þetta innleiðir ekki fyrri optional OlderData-kerfið eða cache-retry-breytingu.

## Heimilar skrár og óbreytt gagnaleið

Breyta fyrst `src/pages/FjallabakResearch.jsx`, síðuprófum og `src/i18n/translations.fjallabakResearch.js`. Nýr lítill local UI-íhlutur er aðeins réttlætanlegur ef það einfaldar þessa síðu, ekki almennt design-system. Endurnýta stöðug presentation helpers óbreytta eftir því sem hægt er. Hook/state-gagnaleið á ekki að breytast; ef eitt UI-prop þarf laga, skjalfesta að fetch, UTC, selectedTimeIso, maskun og ranges/einingar séu óbreytt.

Ekki breyta dev/fjallabakResearch, manifesti, verification-budget, auth, endpoints, .env/process-env handling, provider-parametrum, UTC-parser, coverage/masking, eiganda-demo-mode, Free/Pro/scoring/checkout, analytics eða common Header/ServiceNav. Engar nýjar dependencies, staðir, veðurkall eða raw-fixture geymsla. Ekki setja private manifest/hnit í build, screenshots eða report. Dist inniheldur enn þýðingartexta eins og áður; ekki hefja hreinsun þeirrar hleðslu.

## Sannprófun í hófi

1. Markviss síðupróf: samanburður er á undan korti; kort/töflur/Um gögnin lokuð við fyrstu sýn; opna/loka sýnir sama efni án nýs weather-fetch eða breytts A/B/tíma. A/B-skipti halda réttum FB-08-fyrirvara, gildum og sameiginlegum ásum.
2. Vöntun/invalid_time_axis/annar punktur bilaður sést með disclosures lokuð. Shared valinn tími virkar áfram; gögn hins punktsins og hitasaga óskert. Allt IS/EN, eina language-control notar existing global setLang og persisted preference. Uppfæra þau fyrri próf sem notuðu sér EN/IS-takkann að nýju Header/Nav-mynstri, ekki fjarlægja language-prófun.
3. Keyra markviss Fjallabak-próf, lint, build og diff-check. Engin fullsvíta sjálfvirkt eða ný provider-sannprófun.
4. **Raunveruleg sjónræn skoðun með synthetic stubbum**: sími 360×800 og tölva 1280×800, IS/EN og light/dark. Skoða fyrstu sýn og opnað efni; console-/DOM-check eitt er ekki sönnun um læsileika. Telja ekki einn screenshot nægja fyrir fjóra óathugaða hamina. Einfaldar screenshots með tilbúnum punktum/gögnum mega fara í task-evidence; engin raunhnit eða einkakortaskjámynd. Stilla stubs **áður en research-síða er opnuð** svo lykill í þegar keyrandi Vite-ferli leiði ekki til nýrra provider-kalla. Nota sér prófunarferli án lykils ef þörf er á, ekki endurræsa/keyra eigandans lifandi ferli eða leita lykils.
5. Staðfesta enga page-horizontal-overflow í síma, texti/gildi/einingar læsileg, native summary og tímahnappar lyklaborðsaðgengileg. Skoða að kort sem var hidden opnist í réttri stærð. Build heldur research-route/module/private-data útilokun; boolean-checks eins og fyrri #507-próf, engin einkagildi prentuð.

Ef vafratól ótiltækt: lýsa afmörkuðu visual NOT_TESTED, ekki false PASS eða tilbúin screenshots. Ekki búa til nýjan browser-/review-ramma til að komast í gegnum þessa litlu lotu.

## Afhending og workflow

Skila `docs/ai/tasks/ticket-507/ux-ui/cc-report.md`: hvað var þegar uppfyllt (global state, dev-only, sameiginlegir chart-ásar), hvað breyttist, stutt rule→change→verification tafla, próf og sjónræn niðurstaða/takmarkanir. Fyrri #507-skýrslur óbreyttar. Ekki skrifa result-review fyrir Jonesy. CC setur CURRENT CC_IN_PROGRESS fyrir smíði, CC report-slóð og CC_COMPLETE að lokum skv. README.

STOP ef nauðsynleg breyting nær yfir gagnasókn, veðurmerkið/túlkun, punktahlutverk, shared global components eða public deploy. Ekki finna upp recommend/better-site logic til að líkja eftir camping decision-tone. Þetta á að vera einfalt samanburðarviðmót með sömu gögnum.

Enginn stage/commit/push/deploy, GitHub-/Drive-skrif, ný weather-request eða samskipti við Jón. Eigandi ræður Git og endanlegri sýningu. Stöðva þegar framsetningin uppfyllir þessi samþykktu UX-atriði; optional polish ekki blocker og engin ný sjálfvirk review-keðja.

## Beiðni til Jonesy

Gefðu APPROVED/REVISE fyrir þessa framsetningarlotu. Staðfestu upplýsingaforgang/progressive-disclosure, sameiginlega global language/theme-notkun, varðveislu tímaása/gilda og synthetic-vafraprófun án live-kalla. Ekki innleiða eða opna private/live rannsóknarsíðu til að reviewa prompt. Bættu ekki við nýrri gagnavirkni eða almennri design-system vinnu.


## Jonesy review v1 — 2026-12-13

**APPROVED með J1–J6.** Fyrsta umferð fyrir þessa framsetningarlotu. Read-only: ég opnaði ekki rannsóknarsíðuna, sendi ekkert veðurkall og snerti engan lykil/`.env`. Ég las `Header.jsx`, `ServiceNav.jsx`, `Brand.jsx`, `usePageRouteProps.js`, `useLanguage.js`, `WinterRoute.jsx` (Header-notkun), `FjallabakResearch.jsx` og prófið eins og þau standa núna, `chart-axes-report.md` og `ticket-492/ux-priority-source.md`.

### Hvers vegna APPROVED
Lotan er afmörkuð við eina síðu, hún heldur gagnaleiðinni, UTC, maskun og ásum óbreyttum, forbýður nýja túlkun/röðun og krefst raunverulegrar sjónrænnar skoðunar. Staðhæfingar Ripley standast: Header/ServiceNav eru opt-in og `onLanguageSwitch` er eina tungumálastýringin þegar Toolbar vantar (eins og á Route Weather); `usePageRouteProps` skilar nú þegar `setLang` (varanleg `lang` í localStorage); síðan hefur nú sérstakan IS/EN-takka, hrátt `anchor` neðst, kort á undan tíma og spjöld; `ISO`-sóttímastimpill er prentaður hrár í spjaldinu. Engin gagnavirkni er nauðsynleg.

### Skilyrði (J) — verða í approved-prompt
- **J1 — Umgjörð: nákvæmlega sama mynstur og Route Weather.** `WinterRoute.jsx` línur ~2150–2162 eru fyrirmyndin: yfirvafi `min-h-screen bg-soft-grid text-slate-900 dark:bg-slate-950 dark:text-slate-100`, svo `<Header t lang hideTagline rightSlot={<ServiceNav t lang onLanguageSwitch={setLang} />} />`. Núverandi rannsóknarsíða hefur hvorki Header né þennan bakgrunn. **Allir** render-vegir (hleðsla, `pointsError`, tómt) nota sama Header og vafning svo notandi missi ekki leiðsögn. `Header`/`Brand`/`ServiceNav` breytast ekki; sérstaki IS/EN-takkinn fer (ekki tveir virkir tungumálastýrar). Vegna þess að `Brand` notar `Link` og `ServiceNav` notar `useLocation` þarf Router-samhengi: síðuprófin (sem rendera nú án Routers) verða að vefja síðuna í `MemoryRouter` — þetta er hluti af „uppfæra fyrri próf“, ekki ný prófunarvinna. Ath.: ServiceNav sýnir alltaf þrjá opinbera tengla og merkir engan virkan á `/research/fjallabak` (`resolveActiveService` → `null`); það er ásættanlegt og á ekki að breyta ServiceNav. Engin þema-stýring er í Header/ServiceNav; hún bætist **ekki** við (þema kemur úr localStorage eins og nú).
- **J2 — Kort: raunveruleg „mount á opnun“.** Innihald í `<details>` er í DOM þótt það sé lokað, svo `lazy`-kortið mountast ekki sjálfkrafa „við opnun“. Skilyrði: kortið (`FjallabakMap`) er aðeins **rendað á meðan details er opið** (state úr `onToggle`/`open`), og **afmountað þegar það er lokað** (einfaldast og öruggast fyrir Leaflet-stærð; engin viðbótar-weather-fetch af því að veðrið er í hook). Val úr korti, A/B-dropdowns og `selectedTimeIso` eru í hook og lifa af opna/loka. Ef jsdom herma ekki `toggle` á `<details>` má nota `<button aria-expanded>` + `hidden`-svæði (prompt leyfir „jafngildan accessible disclosure“); ekki skrifa próf sem treysta á native-hegðun sem jsdom hermir ekki. Önnur lokuð disclosure (hourly-töflur, „Um gögnin“, „Fleiri veðurupplýsingar“) eru í DOM þótt lokuð séu: próf fyrir „lokað við fyrstu sýn“ athuga `open`-stöðu/`aria-expanded`, **ekki** að texti vanti í DOM; „opnun sýnir sama efni“ ber saman við sama útlestur og áður. Engin tvöföld afrit af töflum.
- **J3 — Samanburður með villu/vöntun á einum punkti.** Í samanburðarsýn (dálkar A/B) sýnir punktur sem er ekki `ok` (`key_missing`, villa, `invalid_time_axis`, `verification_blocked`) **eina** stöðuskýringu í sínum dálki/blokk (núverandi `PointStatusNote`-texta), ekki röð af „—“; punktur sem er `ok` en vantar valinn tíma sýnir „Gögn vantar“ í sínum dálki; hinn punkturinn og sameiginlegur tími haldast óskertir og stöðuskýring sést **með öll disclosure lokuð**. Maskað stakt gildi (`null`) sýnist áfram sem „—“ með einingu í haus, aldrei 0. FB-08-fyrirvarinn fylgir **punktinum** (id), ekki slottinu A/B, einnig í dálkahaus/merki eftir skipti.
- **J4 — „Preceding hour“-skýring á báðum stöðum.** Ein sameiginleg skýring nefnir nákvæmlega snjókomu, regn, úrkomu og hviðuhámark sem gildi fyrir undanfarandi klukkustund; hún verður að vera sýnileg líka þar sem klukkustundartöflurnar (snjókoma/regn) eru opnaðar, ekki aðeins við samanburð. Hiti, ský, skyggni, is_day og snjódýpt eru **ekki** merkt sem klukkustundarmeðaltal. Nákvæmt orðalag er í höndum CC/Ripley; breytulisti skýringar verður að passa við `PRECEDING_HOUR_VARIABLES` (`rain`, `snowfall`, `precipitation`, `wind_gusts_10m`) — `precipitation` er ekki sýnd í samanburði í dag, svo skýringin má ekki nefna gildi sem er ekki sýnt.
- **J5 — Tákn og útlit eru valkvæð.** Veðurtákn eru **ekki** hluti af lágmarkslotu (eigandi hefur beðið um lágmarkslausn). Ef þau eru notuð verða þau að hafa textaheiti/einingu við hlið, engin litun á gildum/þröskuldum og engin ný dependency. Engin afleidd orðun á veðurlagi.
- **J6 — Sjónræn sannprófun: afmarkað fylki og stubbaðferð.** „4 hamir“ í prompt verða túlkuð sem eftirfarandi lágmark (samtals ekki fleiri en ~8 skjáskot): (a) sími 360×800, IS, light — fyrsta sýn **og** með opnuðu korti/töflum/„Um gögnin“; (b) sími 360×800, EN, dark — fyrsta sýn; (c) tölva 1280×800, IS, dark — fyrsta sýn **og** opnað; (d) tölva 1280×800, EN, light — fyrsta sýn; (e) sími með öðrum punktinum í villuástandi (`invalid_time_axis` eða `key_missing`). Þannig er hver þáttur (stærð/tungumál/þema/villa) skoðaður a.m.k. tvisvar án 16 samsetninga. Aðferð: Playwright í sér Vite-ferli **án lykils á öðru porti** (`--port <N> --strictPort`, ekki eigandans ferli), `page.route('**/__research/fjallabak/**', …)` með tilbúnum JSON (tilbúin hnit, FB-07/FB-08-auðkenni) sett **áður** en `goto`; OSM-flísabeiðnir stubbaðar/afbrotnar svo ekkert net sé notað, og stærð korts athuguð með bounding box þegar það opnast; `lang`/`theme` sett með `addInitScript` á `localStorage` (gildin eru JSON-strengir: `"en"`, `"dark"`, því `useLocalStorageState` notar `JSON.parse`), ekki í gegnum UI. Fyrirmynd má endurnota úr `docs/ai/tasks/ticket-510/evidence/browser/browser-check.mjs` í stað nýs ramma. Líka: engin lárétt page-overflow í síma og lyklaborðsaðgengi að `summary`/tímahnöppum (Tab + Enter/Space). Ef Playwright/vafri er ótiltækur: „visual NOT_TESTED“ eins og prompt segir; ekki búa til skjáskot.

### Athugasemdir (engin krefst leiðréttingar)
- Header er stór (`h-20 md:h-32` merki) og tekur hluta fyrsta skjás á síma; ekki laga það (shared hluti). Prófa í J6 að **samanburðurinn** sé enn sýnilegur að hluta án skrunar á 360×800; ef ekki er það skráð sem takmörkun, ekki ástæða til að breyta Header.
- Prompt segir „liðin/preceding hour“ og „samþykktar hitaferlar“: hitaferlarnir og ásar komu úr `chart-axes-report.md` (Ripley), sem ég hef ekki reviewað sérstaklega; varðveisla þeirra er rétt krafa, en mitt PASS þá nær ekki lengra en til varðveislu.
- Þar sem allt textaefni fer í `translations.fjallabakResearch.js` bætast fleiri strengir við main bundle (C1 óbreytt, utan umfangs).
- Fjöldi nýrra þýðingarlykla/orðalag Ripley í kringum „A/B og FB-auðkenni“ er í höndum CC innan J1–J4; ég set ekki nákvæman texta.

### STOP (viðbót við STOP í prompt)
STOP ef Router-/Header-samþætting krefst breytingar á `Header`, `ServiceNav`, `Brand`, `AppRoutes.jsx` eða vite-plugin; ef kortið getur ekki endurmountast án nýs weather-fetch (þá er hook-vandi, ekki UI); eða ef sjónræn skoðun krefst raunlykils/live-kalls.

### Handoff
Ripley: fella J1–J6 inn og gefa út `approved-prompt-v1.md` í `ticket-507/ux-ui/` án nýrrar review-umferðar. Næst CC. Ég skoða skýrsluna, kóðann og — ef skjáskot eru í evidence — þau sjálf; ég endurkeyri hrein próf og dist-skönnun eftir þörfum (0 netköll).


## Ripley — approved handoff, 2026-12-13

Jonesy APPROVED með J1–J6. approved-prompt-v1.md útgefið, engin ný review-umferð. J4 samræmt: sameiginleg preceding-hour skýring nefnir sýndar stærðir snjókomu/regn/hviðuhámark; heildarúrkomu ekki bætt við til að uppfylla textareglu. J1 umgjörð/all states + MemoryRouter tests, J2 map mount/unmount, J3 sýnileg punktastaða, J5 icons optional, J6 afmarkað synthetic-only 7mynda fylki varðveitt. CURRENT READY_FOR_CC. Engin innleiðing/prof/vafra/live/Git/Drive/GitHub framkvæmd hér. Næst CC Prompt approved.
