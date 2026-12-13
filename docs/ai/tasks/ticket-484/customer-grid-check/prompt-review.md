# #484 — ein customer-prófun FB-07 með grid-/hæðarsamanburði

## Ripley — prompt-review, umferð 1, 2026-12-13

**Til Jonesy-review, ekki keyrslu.** Eigandi óskar einnar customer-prófunar og heimilar nú falinn innslátt lykils þegar rannsóknarscriptið keyrir. Þetta kemur í stað process-env-only kröfu fyrri lotu fyrir þessa rannsókn, án breytingar á app-auth. Engin ný áskrift, varanleg lykilstilling eða fleiri public-prófanir.

## Umfang og staða

Lesa AGENTS/CLAUDE, docs/ai/README.md/CURRENT.md, docs/open-meteo-auth.md, `ticket-484/weather-single-point/public_probe.py`, `public-evaluation-report.md` og `result-review-public.md`, ásamt lokamati `csv-gpx-crs/result-review.md`.

Fyrri public-prófun: PASS á einu FB-07 svari, 11 hourly breytum/168 UTC-tímum, 1848 gildum, engin gagnagöt. Customer-aðgangur óprófaður og fyrra raw-svar ekki varðveitt. **Ekki senda nýja public-beiðni til samanburðar** eða halda að svör á mismunandi tíma eigi að vera tölulega eins.

CSV: `C:/Users/Notandi/Downloads/points.csv`, 604 B, SHA256 `8dd37726bf4d26419170ab1ba51b56be15301efca84ce3fc37bd6c5a351aa5e6`. Aðeins FB-07 lat/lon/ele í minni. Lárétt WGS84-tugagráðutúlkun samþykkt með GPX/námundunarfyrirvara; ele í metrum samkvæmt eiganda og samræmd GPX-tölum, en lóðrétt datum/mælinákvæmni óstaðfest. NEAR_REFERENCE við Hrafntinnusker er ekki sami staður, staðfest veðurstöð eða akstursheimild. Enginn GPX-endurlestur eða staðaval.

Heimild eiganda nær einni sendingu FB-07-hnita og samþykkts API-lykils **aðeins til `https://customer-api.open-meteo.com/v1/forecast`**. Engin hnit/lykill í öðrum þjónustum, logs, repo eða spjalli. Keyrsluþak: **1 customer-HTTP-beiðni alls**, þar með talin 401/403/429, timeout, redirect eða greiningarvilla. Fyrri public-beiðni er söguleg og ekki hluti þessa nýja eins-kallsþaks.

## Einfalt script og raunhæf gagnvirk keyrsla

Heimilt að búa til lítið `customer_grid_probe.py` og proportional offline-próf í þessari task-möppu. Endurnýta rétt coverage/input/transport-mynstur úr public_probe.py í stað nýs frameworks; halda fyrri sögulegu scripti/skýrslum óbreyttum. Engin dependency, appbreyting eða almenn config-/CLI-umgjörð. Lesa CSV með csv-einingu, staðfesta hash/schema/10 einstök ID og FB-07 endanleg gild hnit/ele án raw-output. Stoppa á input-misræmi áður en lykils er óskað.

Sjálfgefið dry-run án network og án lykilinnsláttar. Live aðeins með skýru `--live --prompt-key`. Nota `getpass.getpass()` í raunverulegu terminal með földum innslætti. **Ekki taka við lykli sem CLI-argument, stdin-pipe, chat/tool-texta, .env, dotenv eða skrá**, ekki setja í varanlegt eða tímabundið env; script þarf ekki env-key. Ef engin örugg TTY/hidden-input leið er tiltæk, eða getpass varar við echo, hætta með BLOCKED/0 sendingar án textafallback. Tómt input/Ctrl+C -> stöðva án network/traceback. Halda lykli aðeins í minni; ekki lofa vottuðum minniseyðingum sem Python tryggir ekki.

**CC skal ekki biðja eiganda að senda lykil í CC-spjall eða skrifa hann í write_stdin/tool-call.** Eftir script/offline/dry-run er næsta skref eitt af eftirfarandi:

- Ef eigandi getur sjálfur slegið í raunverulegt öruggt terminal sem keyrir scriptið, nota það. CC slær lykilinn aldrei inn.
- Annars afhenda eina afritanlega skipun sem eigandi keyrir í sínum VS Code-terminal: `python docs/ai/tasks/ticket-484/customer-grid-check/customer_grid_probe.py --input "C:/Users/Notandi/Downloads/points.csv" --live --prompt-key`. Þá slær eigandi lykilinn sjálfur í falda innsláttinn þar. Þetta krefst hvorki endurræsingar VS Code né flutnings umhverfisbreyta.

Þetta er handvirkt keyrsluskref innan samþykkts umfangs, ekki ástæða nýrrar prompt-review-lotu. CC má gera script tilbúið og bíða raunkeyrslu; **ekki merkja live-prófun PASS eða loka verkefninu** fyrr en sanitized raunúttak hefur borist. Eigandi má líma eingöngu hreinsað loka-JSON í spjall eða afhenda hreinsað summary-output; aldrei lykil/full-URL/raw-svar. Skrá kallafjölda sem óstaðfestan þar til raunkeyrsluniðurstaða fæst. Eftir eina sendingu, ekki keyra aftur þótt úttak vanti; fyrst upplýsa hvað gerðist.

## Customer-beiðni

Fastur customer-host/path án public-fallback, engin redirect-fylging eða retry. Lykill í apikey query aðeins í minni HTTP-client, aldrei í shell-command/traceback/logg. TLS-sannprófun, 30 s timeout, 2 MiB þak með straumlestri; ekki óheft read/json. Telja sendingu áður en transport hefst. Villa -> aðeins sanitized flokkur og HTTP-status ef til, aldrei exception-str/cause/body/full-URL. Ekki senda auth-healthcheck fyrst — sama eina beiðni prófar auth og gögn.

Óbreyttur 11-breytu grunnlisti (sunshine áfram utan þessarar lotu): `temperature_2m,cloud_cover,cloud_cover_low,visibility,snowfall,snow_depth,rain,precipitation,wind_speed_10m,wind_gusts_10m,is_day`.

UTC-dagur við keyrslu, `timezone=GMT`, `timeformat=iso8601`, `past_days=4`, `forecast_days=3`, `temperature_unit=celsius`, `wind_speed_unit=ms`, `precipitation_unit=mm`; best-match/land sjálfgefið. **Enginn elevation override eða elevation=nan**: prófa default-behaviour, ekki móta svarið til að passa ele. 168 vænt tímamerki/1848 gildi; frysta UTC-dag við request og skrá day-rollover.

## Coverage og grid/hæð — sama svar í minni

Endurnýta 11-variable coverage-samning: HTTP200/gilt JSON án error, nákvæmur einstakur röðaður UTC-klukkustundagluggi/offset 0, réttar einingar (°C, %, m, cm, mm, m/s, tóm/dimensionless is_day eftir API-samningi), lengd 168 hver, finite/numeric/no bool, cloud 0–100, is_day 0/1, ekki neikvæð úrkoma/snjódýpt/skyggni/vindur. Null/missing ekki núll. Skýra einstaka unit-frávik, ekki samþykkja allt tómt sem PASS. Past-time líkanasaga ekki mæling; model/run/ferskleiki UNKNOWN ef ósannað; generationtime_ms ekki run-age.

Nýjar athuganir, **engar viðbótar-API-beiðnir**:

1. Staðfesta returned latitude/longitude finite og innan gráðubila; haversine frá requested FB-07 að returned-hnitum, R=6371.0088 km. Þetta er loftlína frá rannsóknarpunkti að API-returned grid-location, ekki bein mæling á líkanaupplausn, veðurfulltrúa-gæðum eða sama stað.
2. Returned `elevation` finite; reikna signed returned-elevation − CSV-ele og absolute-mun í minni. **Ekki kalla returned elevation mælda grid-cell-mean hæð:** docs lýsa sjálfgefnu 90m DEM/downscaling-hæðargildi; það er ekki sjálfkrafa grófa líkanselluhæðin. CSV-ele er heldur ekki sannleiksgildi. Lóðrétt viðmið óstaðfest -> ekki stilla/leiðrétta hitagildi eða votta hæðarsamsvörun.
3. Sanitized birting eingöngu gróf bil: lárétt `<1 km`, `1–5 km`, `>5 km`; absolute hæðarmunur `<100 m`, `100–300 m`, `>300 m`, og formerki (`returned_higher`, `returned_lower`, `equal`, `unknown`). Þetta eru lýsandi bil, **ekki** hæfnis-/PASS-mörk. Innan ±10% af bilmörkum -> `near_bin_boundary` án nákvæms gildis. Missing/invalid metadata -> UNKNOWN og PARTIAL í grid/hæðarhluta.
4. Engin raw-hnit, exact fjarlægð, exact hæð eða munur í output/skrá, engin einkagögn í error/reason. Ekki álykta að lítill munur sanni góða spá eða stór munur sanni ónothæfi. Viðeigandi veðurfulltrúa-gildi er áfram UNVERIFIED; þetta skref afhendir aðeins rekjanlegt fráviksmat.

Heimild: https://open-meteo.com/en/docs , API Parameters/JSON Return Object. Ripley las 2026-12-13: elevation er DEM/downscaling-gildi sjálfgefið; returned lat/lon lýsa notaðri grid-location. Fáar km geta verið eðlileg svörun, ekki ósönnuð PASS-regla. Endurlestur þessarar einu opinberu docs-síðu eftir þörfum leyfður, engin einkagögn í leitum.

## Offline-próf og skil

Fyrir live: proportional próf án secrets/network fyrir dry-run (engin key-prompt/network), getpass/tómt/echo-warning/Ctrl+C gate, rétt 200-JSON, null/missing/duplicate/unit-villa, finite/range metadata, signed hæðarformerki/bilmörk og haversine (sami punktur, samhverfa, þekkt hornbil). Fake transport/próf sýni 302/401/500/timeout/size cap og greiningarvillu -> mest ein sending/engin retry/URL/body-leki. Ekki nota raunlykil/raunhnit í tests. Hver check aðgreind svo parse/metadata-villa eyði ekki öllum sanitized teljurum; aldrei annað live-kall til að fylla gloppu.

Default raw-svar aðeins í minni; engin raw/temp-vistun, engin .gitignore-einkamappa eða ný geymsluheimild. Heimilt að vista **hreinsað** loka-JSON `customer-probe-output.json` í þessari task-möppu ef engin hnit/gildi/lyklar/URL-query eru í því: offline/live-status, UTC/fjöldi kalla/point-ID, coverage/einingar/teljarar, gróf grid/hæðarbil, provenance UNKNOWN og response-hash. Hash ekki staðgengill raw-sönnunar; raw ekki endurspilanlegt. Ekki vista key í summary eða crash dump.

`cc-report.md`: script/próf/keyrsluskipun, hvað var offline vs live, request count/UTC/host-path án query, 11-raða coverage, grid/hæðarbil og óvissa. Aðgreina customer-auth-response PASS, coverage PASS/PARTIAL og metadata-comparison COMPLETE/PARTIAL frá veðurfulltrúa-gildi UNVERIFIED. HTTP 401/403 -> customer-test FAIL með 1 sendingu, ekki „lykill vantar“/0. Enginn lykill/TTY -> BLOCKED/0. Aldrei kalla customer verified af fyrri public-keyrslu. Eitt svar segir ekki að allar app-leiðir séu staðfestar eða tíu punktar virki.

Eftir þessa lotu er markmiðið **heildarlokamat #484 með þekktum takmörkunum**, ekki sjálfvirk tíu-punkta/keyrslu-/kortlagningarlota. Þetta lokar þó ekki #484 sjálft og heimilar ekki #507.

## STOP og workflow

Skrifa aðeins þessa task-möppu og nauðsynlega CURRENT-reiti; varðveita eldri script/skýrslur/input. `git diff --check`, targeted offline-próf; engin app-fullsvíta/lint/build nema breyting geri það nauðsynlegt. Engin ný dependency, app/DB/provider-config, varanleg env-stilling, secrets-sókn, .env/dotenv, GPX/GIS/staðaval, outreach, Drive/GitHub-skrif eða stage/commit/push/deploy. Lykil-/hnitaleki, input-hash mismatch, óöruggt input, þörf fyrir annað kall eða nauðsynlegt viðbótarumfang -> stöðva háðan hluta og skýra fyrir eiganda. Ekki endurræsa review-lykkju vegna terminal-afhendingar.

Jonesy rýnir prompt fyrst. Ripley gefur eftir APPROVED út approved-prompt-v1 og CURRENT READY_FOR_CC. CC staðfestir task/stage, setur CC_IN_PROGRESS fyrir smíði/offline-próf. Ef bíður handvirkrar keyrslu eiganda: skrá stutta handoff-athugasemd í CURRENT og halda CC_IN_PROGRESS, segja skýrt að ekkert kall sé enn staðfest, ekki skila fullnaðarrýni af ókeyrðri prófun. Eftir raunskil eða endanlega BLOCKED-afhendingu: cc-report/slóð og CC_COMPLETE. Jonesy result-review, Ripley lokamat; ekki sjálfvirk þriðja review-umferð.

## Jonesy review v1 — 2026-12-13

**Niðurstaða: APPROVED** — með sjálfgildum D1–D4. Engin ný prompt-umferð nauðsynleg. Fyrsta review-umferð þessa afhendingarhluta.

Read-only rýni; ég hef hvorki séð lykil, CSV né hnit, og ekkert veðurkall var gert. Ég bar prompt saman við fyrri lotur (public-evaluation, customer v1/v2 BLOCKED) og við Open-Meteo docs sem ég las 2026-12-12.

### Hvers vegna APPROVED
Promptið leysir raunverulega hindrun fyrri lotna (lykill í röngu ferli) með minnstu viðunandi aðferð: `getpass` í raunverulegu terminal sem eigandi keyrir sjálfur, enginn lykill í spjalli/argument/stdin/env/skrá, CC slær hann aldrei inn. Umfang er þröngt og rétt: ein customer-beiðni (401/403/429/redirect/timeout/greiningarvilla teljast með), fastur host/path án public-fallbacks, sama 11-breytu grunnlista og sama coverage-samningur og public-prófið, **engin elevation-override**, engin viðbótarkall fyrir grid-/hæðarathugun, gróf bil í stað nákvæmra gilda, og skýr aðgreining á „customer-auth PASS“, „coverage PASS/PARTIAL“ og „veðurfulltrúi UNVERIFIED“. Fake-transport próf (302/401/500/timeout/stærðarþak) bæta úr því sem ég benti á í public-review (N4: `run()` var ekki prófað með innsprautuðu svari). Docs-fullyrðingar Ripley um `elevation` (90 m DEM sjálfgefið, `elevation=nan` slekkur á downscaling) og grid-hnit stemma við það sem ég las.

### Sjálfgildi (CC fylgir nema Ripley/eigandi segi annað)
- **D1 — Ein sending verður að vera framfylgt af scriptinu, ekki aðeins af prompti.** Þar sem eigandi keyrir `--live` handvirkt er hætta á endurkeyrslu (t.d. eftir hrun í greiningu eða mislímt úttak). Script býr til merkiskrá (`customer-probe-sent.marker`, aðeins tímastimpill, engin gögn) með exclusive-create **áður en transport hefst**; ef hún eða `customer-probe-output.json` er til neitar `--live` að senda (0 sendingar) og prentar skýra ástæðu. Hreinsað loka-JSON er skrifað í `finally` svo kall tapist ekki ef greiningarskref bilar; stdout er eingöngu þetta JSON (sama innihald og skráin), engin traceback. Engin sjálfvirk fjarlæging merkisins; aðeins eigandi eyðir því, og aðeins eftir nýja skráða ákvörðun.
- **D2 — Hreinlæti lykilinnsláttar (án þess að sjá lykilinn).** Þar sem falinn innsláttur kemur í veg fyrir að sjá innsláttarvillu og eina kallið brennur á rangan lykil: (a) biðja um lykilinn **tvisvar** og bera saman; ósamræmi eða tómt → stöðva með 0 sendingum; (b) fjarlægja ytra bil, hafna innra bili/stýritáknum/ekki-ASCII (stoppa með 0 sendingum, án þess að prenta lykil, lengd eða hluta); (c) breyta `getpass.GetPassWarning` í villu og krefjast `sys.stdin.isatty()`, annars BLOCKED/0 (Windows `getpass` les úr console og afhjúpar ekki við fall til baka á sama hátt, svo `isatty` er raunveruleg vörn); (d) setja lykilinn í URL með `urllib.parse.urlencode`, aldrei strengjasamsetningu, og eyða breytunni eftir að URL er smíðuð. Engin meðhöndlun á lyklinum utan þessa.
- **D3 — Handoff til eiganda.** CC keyrir `--self-test` og dry-run sjálfur og afhendir síðan **eina** skipun: `python docs/ai/tasks/ticket-484/customer-grid-check/customer_grid_probe.py --input "C:/Users/Notandi/Downloads/points.csv" --live --prompt-key` (nefna `py` í staðinn fyrir `python` ef `python` er ekki á PATH eigandans). CC keyrir **aldrei** `--live` sjálft, jafnvel þótt umhverfið virðist leyfa það, og bíður raunskila. Eina sönnunin er hreinsaða JSON-úttakið sem eigandi límir/afhendir; kallafjöldi er óstaðfestur þar til það berst. Mitt review getur því aðeins metið scriptið og hreinsað úttak, ekki endurkeyrt neitt.
- **D4 — Túlkun grid/hæðar.** (a) Með best-match geta mismunandi breytur/tímar komið úr mismunandi líkönum; returned lat/lon eru „API-skilað staðsetning“, ekki sönnuð grid-staðsetning hverrar breytu — skrá þetta í skýrslu. (b) Skilgreina `equal` fyrir hæðarformerki með fastri vikmörkum (t.d. |munur| < 1 m eða innan námundunar CSV-ele) þannig að flotatölu-samanburður skili ekki rangri „returned_higher/lower“; vikmörkin skráð í kóða og skýrslu. (c) `ele` í CSV er GPS-hæð án staðfests lóðrétts datum (ekki geoid-/ellipsoid-staðfest); hæðarbil eru lýsandi, ekki villa í veðurgildum. (d) Haldið óbreyttu: ±10% `near_bin_boundary`, engin nákvæm gildi í úttaki.

### STOP-skilyrði (viðbót)
Stöðva háðan hluta ef: engin raunveruleg TTY/`isatty` falskt/echo-viðvörun (BLOCKED, 0 sendingar); lykill ósamræmist við endurinnslátt; merkiskrá/úttak er þegar til; CSV-hash/FB-07/ID stemma ekki; úttak myndi innihalda lykil, URL með query, hnit eða raw-gildi; eða annað kall virðist nauðsynlegt (skila PARTIAL/FAIL og spyrja eiganda). 401/403 telst customer-FAIL með 1 sendingu, ekki BLOCKED. Þriðja review-umferð um sama afhendingarhlut þarf eigandaákvörðun (README).

### Handoff
Ripley: gefa út `approved-prompt-v1.md` með D1–D4; CURRENT → READY_FOR_CC. Ég hef ekkert stage/commit/push/deploy/GitHub-skrifað, ekki lokað #484 og ekki snert CURRENT.


## Ripley — samþykkt útgáfa, 2026-12-13

Jonesy APPROVED umferð 1; D1–D4 felld inn í approved-prompt-v1. CC aðeins offline/dry-run og eigandi einn keyrir --live í raunterminal. Getpass tvisvar/TTY án fallback, exclusive marker fyrir transport, sanitized lokaskrá án yfirskriftar eldri output við höfnun; engin sjálfvirk endurstilling. Marker-hönnun aðgreinir forsendugátt/óvissu um sendingu við hrun. API-returned location ekki grid hverrar breytu, 1m equal-birtingarviðmið en engin mælinákvæmnifyrirsögn. CURRENT READY_FOR_CC. Engin smíði eða raunkeyrsla hér, ekkert Git/Drive/GitHub.
