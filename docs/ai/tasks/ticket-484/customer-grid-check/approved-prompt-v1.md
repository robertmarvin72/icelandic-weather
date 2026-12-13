# #484 — ein customer-prófun FB-07 með grid-/hæðarsamanburði

## Samþykkt keyrsluprompt v1 — 2026-12-13

**Jonesy APPROVED umferð 1 með D1–D4 felldum inn hér. Keyra aðeins á CURRENT READY_FOR_CC sem vísar hingað.** Eigandi óskar einnar customer-prófunar og heimilar nú falinn innslátt lykils þegar rannsóknarscriptið keyrir. Þetta kemur í stað process-env-only kröfu fyrri lotu fyrir þessa rannsókn, án breytingar á app-auth. Engin ný áskrift, varanleg lykilstilling eða fleiri public-prófanir.

## Umfang og staða

Lesa AGENTS/CLAUDE, docs/ai/README.md/CURRENT.md, docs/open-meteo-auth.md, `ticket-484/weather-single-point/public_probe.py`, `public-evaluation-report.md` og `result-review-public.md`, ásamt lokamati `csv-gpx-crs/result-review.md`.

Fyrri public-prófun: PASS á einu FB-07 svari, 11 hourly breytum/168 UTC-tímum, 1848 gildum, engin gagnagöt. Customer-aðgangur óprófaður og fyrra raw-svar ekki varðveitt. **Ekki senda nýja public-beiðni til samanburðar** eða halda að svör á mismunandi tíma eigi að vera tölulega eins.

CSV: `C:/Users/Notandi/Downloads/points.csv`, 604 B, SHA256 `8dd37726bf4d26419170ab1ba51b56be15301efca84ce3fc37bd6c5a351aa5e6`. Aðeins FB-07 lat/lon/ele í minni. Lárétt WGS84-tugagráðutúlkun samþykkt með GPX/námundunarfyrirvara; ele í metrum samkvæmt eiganda og samræmd GPX-tölum, en lóðrétt datum/mælinákvæmni óstaðfest. NEAR_REFERENCE við Hrafntinnusker er ekki sami staður, staðfest veðurstöð eða akstursheimild. Enginn GPX-endurlestur eða staðaval.

Heimild eiganda nær einni sendingu FB-07-hnita og samþykkts API-lykils **aðeins til `https://customer-api.open-meteo.com/v1/forecast`**. Engin hnit/lykill í öðrum þjónustum, logs, repo eða spjalli. Keyrsluþak: **1 customer-HTTP-beiðni alls**, þar með talin 401/403/429, timeout, redirect eða greiningarvilla. Fyrri public-beiðni er söguleg og ekki hluti þessa nýja eins-kallsþaks.

## Einfalt script og raunhæf gagnvirk keyrsla

Heimilt að búa til lítið `customer_grid_probe.py` og proportional offline-próf í þessari task-möppu. Endurnýta rétt coverage/input/transport-mynstur úr public_probe.py í stað nýs frameworks; halda fyrri sögulegu scripti/skýrslum óbreyttum. Engin dependency, appbreyting eða almenn config-/CLI-umgjörð. Lesa CSV með csv-einingu, staðfesta hash/schema/10 einstök ID og FB-07 endanleg gild hnit/ele án raw-output. Stoppa á input-misræmi áður en lykils er óskað.

Sjálfgefið dry-run án network og án lykilinnsláttar. Live aðeins með skýru `--live --prompt-key`. Nota `getpass.getpass()` í raunverulegu terminal með földum innslætti. **Ekki taka við lykli sem CLI-argument, stdin-pipe, chat/tool-texta, .env, dotenv eða skrá**, ekki setja í varanlegt eða tímabundið env; script þarf ekki env-key. Ef engin örugg TTY/hidden-input leið er tiltæk, eða getpass varar við echo, hætta með BLOCKED/0 sendingar án textafallback. Tómt input/Ctrl+C -> stöðva án network/traceback. Halda lykli aðeins í minni; ekki lofa vottuðum minniseyðingum sem Python tryggir ekki.

**CC skal ekki biðja eiganda að senda lykil í CC-spjall eða skrifa hann í write_stdin/tool-call.** Eftir script/offline/dry-run afhendir CC eiganda eina skipun sem hann keyrir sjálfur í VS Code-terminal:

`python docs/ai/tasks/ticket-484/customer-grid-check/customer_grid_probe.py --input "C:/Users/Notandi/Downloads/points.csv" --live --prompt-key`

Nefna `py` í stað `python` aðeins ef python er ekki á PATH. **CC keyrir aldrei --live sjálft**, jafnvel þótt tool/TTY virðist geta það. Eigandi slær lykilinn sjálfur í falinn innslátt í þessu terminal; engin endurræsing VS Code eða env-flutningur. CC bíður hreinsaðs raunúttaks.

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

Prompt-review lokið. Þetta er approved-prompt-v1; ekki keyra prompt-review.md. CC staðfestir task/stage, setur CC_IN_PROGRESS fyrir smíði/offline-próf. Ef bíður handvirkrar keyrslu eiganda: skrá stutta handoff-athugasemd í CURRENT og halda CC_IN_PROGRESS, segja skýrt að ekkert kall sé enn staðfest, ekki skila fullnaðarrýni af ókeyrðri prófun. Eftir raunskil eða endanlega BLOCKED-afhendingu: cc-report/slóð og CC_COMPLETE. Jonesy result-review, Ripley lokamat; ekki sjálfvirk þriðja review-umferð.


## Bindandi D1–D4 úr Jonesy-review

Þessi ákvæði ganga framar almennari heimildum hér að ofan.

**D1 — varanlegt eins-sendingarmerki:** live-script notar fasta `customer-probe-sent.marker` og `customer-probe-output.json` í þessari task-möppu (slóðir miðað við script, ekki breytilegt cwd). Ef annað er þegar til: neita sendingu, 0 nýjar sendingar; ekki yfirskrifa eldri niðurstöðu með höfnunarúttaki. Dry-run/self-test mega hvorki stofna þetta merki né loka á raunkeyrslu. Eftir input-/TTY-/lykilgátt og áður en transport hefst skal exclusive-create merkiskrá með eingöngu UTC-tímastimpli (engin gögn/lykill), þannig að samhliða/tvísmellt keyrsla komist ekki fram hjá henni. Neita sendingu ef ekki tekst að búa hana til. Ekkert sjálfvirkt cleanup/endurstilling merkis; eyðing aðeins eftir nýja skráða eigandaákvörðun.

Hreinsað loka-JSON frá þessari live-tilraun skrifað í finally í customer-probe-output.json, einnig eftir HTTP/net-/greiningarvillu, og stdout sami hreinsaði payload. Ekki skrifa traceback/cause/query/raw í skrá eða stdout. Preflight-höfnun fyrir marker er ekki ný kallatilraun og má ekki yfirskrifa fyrri summary. Ef summary-skrif bregst: merki áfram, sanitized stdout og greinileg skráningarvilla, aldrei annað kall til að endurgera það. Counter telst sending þegar transport er hafinn; marker einn sannar ekki að HTTP hafi farið út (t.d. hrun á milli), þá reporting UNKNOWN, ekki tryggt 0. Prófa þessar branches með fake transport og tímabundnum tómum prófaslóðum, engum raunkeyrslumerkjum eða secrets.

**D2 — hidden key gate:** krefjast sys.stdin.isatty(); breyta getpass.GetPassWarning í villu, enginn echo-fallback. Biðja tvisvar um lykil, trim ytri whitespace og bera saman; tómt/ósamræmi/innra whitespace/stýritákn/non-ASCII -> stöðva án sendingar, engin birting gildis/lengdar/hluta. Ctrl+C -> hrein stöðvun, engin traceback. URL byggð með urlencode í minni. Sleppa lykilbreytum þegar URL er smíðuð eftir því sem hægt er; ekki lofa vottuðum minniseyðingum eða því að lykill hætti að vera í URL-minni. Engin key-file/env/chat/tool-argument leið.

**D3 — eigandi keyrir:** CC gerir aðeins self-test/dry-run, afhendir eina ofangreinda skipun og heldur CC_IN_PROGRESS með handoff-note þar til raunskil eða endanleg BLOCKED-niðurstaða fæst. Eigandi má afhenda sanitized JSON úr customer-probe-output.json; ekki biðja um annað live-kall til að fá týnt úttak. Rýni metur kóða og hreinsað raunúttak, ekki sjálfstætt endurkeyrt provider-svar. Eftir móttekið úttak skrifar CC cc-report, rétta report-slóð og CC_COMPLETE.

**D4 — frávikstúlkun:** best-match getur sameinað líkön yfir breytur/tíma. Returned lat/lon kallast API-skiluð staðsetning, ekki staðfest grid-center hverrar breytu. Hæðarformerki equal ef abs(returned elevation - CSV ele) < 1 m; annars higher/lower eftir formerki. Þetta fasta 1 m viðmið er aðeins birtingartúlkun flotatölu-/smámunar, ekki mælinákvæmni. Hæðarbil áfram lýsandi með óstaðfestu lóðréttu datum, ekki hæðarvilla í spá; ±10% bilmörk og engin exact gildi óbreytt.

Niðurstaða þessarar lotu hvorki heimilar annað call né #507. Engin breyting á Git/default safety. Markmið eftir þessa lotu er heildarlokamat #484 með núverandi gagnagötum, ekki ný sjálfvirk rannsóknarkeðja.
