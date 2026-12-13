# Enduropnun sömu eins-punktsprófunar — v2, 2026-12-12

Eigandi segir „lykill tilbúinn“ eftir leiðbeiningar um að setja fyrirliggjandi samþykktan lykil í sama ferlisumhverfi og CC er ræst úr. Þetta er heimild til að halda áfram þegar viðkomandi aðgangsgátt opnast, ekki sjálfstæð staðfesting á tilvist eða gildi lykils. CC framkvæmir boolean-athugun í sínu ferli eins og áður, án þess að prenta lykil/lengd eða lesa .env. Ripley-umhverfi er ekki notað til að álykta um nýtt CC-ferli.

Fyrri framkvæmd stöðvaðist áður en script var skrifað og áður en nokkur beiðni var send: 0 köll. Eftirfarandi samþykkt efnisumfang er óbreytt frá Jonesy-approved v1: eitt FB-07 customer-kall í mesta lagi, enginn public fallback/retry, raw aðeins í minni, offline-próf fyrir live, G1 sunshine og D1–D4 óbreytt. Engin ný rannsókn eða þriðja review-umferð hafin. Approved v1 og fyrri report/review eru varðveitt óbreytt.

Skil í þessari enduropnun: skrifa `cc-report-resume.md` og Jonesy/Ripley nota `result-review-resume.md` (CURRENT er heimild slóða). Ekki yfirskrifa fyrri cc-report.md/result-review.md. Tilvísanir grunntexta í cc-report.md eiga við cc-report-resume.md hér. Setja CURRENT CC_IN_PROGRESS áður en aðgangsgátt hefst, report-slóð og CC_COMPLETE við skil. Ef lykill enn vantar: stutt BLOCKED/0 köll, ekki endurtaka fleiri athuganir í mörgum runtimes eða hefja nýja sjálfvirka lotu.

## Óbreytt samþykkt efnisumfang úr v1

# #484 — ein customer-veðurprófun á FB-07

## Samþykkt keyrsluprompt v1 — 2026-12-12

**Jonesy APPROVED umferð 1 með G1/D1–D4, felld inn hér. Keyra aðeins á CURRENT READY_FOR_CC sem vísar hingað.** Eigandi heimilar einfalt rannsóknarscript í stað vantaðs probe.py og vill byrja á einum punkti með fyrirliggjandi samþykktum customer-aðgangi. Þetta leysir fyrra bann við nýju probe fyrir þessa einu rannsóknarprófun, ekki fyrir app-/framework-innleiðingu. Eitt veðurkall í mesta lagi; engin sjálfvirk stækkun í tíu punkta.

## Forsendur og afmörkun

Lesa AGENTS/CLAUDE, docs/ai/README.md/CURRENT.md, docs/open-meteo-auth.md, api/_lib/openMeteoAuth.js og lokamat `ticket-484/csv-gpx-crs/result-review.md` / `fb-reference-mapping/result-review.md`.

CSV: `C:/Users/Notandi/Downloads/points.csv`, 604 bæti, SHA256 `8dd37726bf4d26419170ab1ba51b56be15301efca84ce3fc37bd6c5a351aa5e6`. Nota aðeins FB-07 lat/lon. Samþykkt WGS84-tugagráðutúlkun með GPX/námundunarfyrirvara; FB-07 NEAR_REFERENCE við Hrafntinnusker er ekki sami staður og skáli, ekki staðfest aksturs-/affermingarstaður eða veðurþekja. Ekki GPX-lestur eða frekari kortlagning.

Eigandaheimild nær sendingu hnita **þessa eina punkts til samþykkts Open-Meteo customer-hosts** vegna beiðninnar. Engin birting í spjalli/skýrslu/Git eða sending í korta-/aðrar þjónustur. Engin veðurköll eru gerð við prompt-undirbúning eða Jonesy-review.

## Aðgangur fyrst — áður en script er skrifað

Staðfesta aðeins boolean hvort óblankur OPEN_METEO_API_KEY sé tiltækur í keyrsluumhverfi CC. Ekki prenta gildi/lengd/hluta lykils, opna .env-skrár eða nota dotenv, keyra vercel env pull, sækja Vercel-secrets, búa til lykil/áskrift eða biðja eiganda að líma lykil í spjall. Vercel Development/Production-stilling er eigandastaðfest söguleg staða, ekki sönnun um að CC-ferlið hafi lykil.

Ef lykill vantar: skila stuttri BLOCKED-skýrslu, 0 köll, nákvæmu næsta skrefi „gera þegar samþykktan lykil tiltækan sem OPEN_METEO_API_KEY í rannsóknarferlinu með öruggri staðbundinni aðferð“. Ekki smíða script eða fleiri review-gögn áður en þessi forsenda er til staðar. Eigandi hefur ekki heimilað public-host fallback.

Nota **eingöngu** `https://customer-api.open-meteo.com/v1/forecast`. Núverandi shared helper hefur public fallback í dev þegar lykill vantar; ekki nota þá hegðun í rannsóknarscripti. Lykill lesinn í minni, HTTPS-URL smíðuð í minni og hvorki URL né request-object loggað. Engin breyting á helper/appinu. Núverandi heimild er fyrir núverandi aðgang, engin ný greiðslu-/provider-stofnun.

## Einfalt, endurkeyranlegt script

Heimilt að skrifa lítið `weather-single-point.mjs` í þessa task-möppu með Node-standard-library og fetch, eða jafn lítið Python-standard-library script. Engin dependency eða nýr almennur runner/config-rammi. Script má fara í repo án gagna/lykils; ekki hardcode hnit eða track-gildi. Lesa skilgreint CSV-input, velja FB-07 með öruggum CSV-lestri (þekkja quoting; ekki brothætt split sem les ranga dálka), staðfesta hash/schema/ID/tölugildi og halda rauninput í minni. Ef einfaldasta rétta CSV-lestrinum er betur sinnt með Python er það eðlilegt val.

Sjálfgefið offline/dry-run; live-beiðni aðeins með skýru `--live`. Dry-run sýnir aðeins boolean/counters og FB-ID, ekki URL/hnit/lykil. Ekkert hliðarverk við import. Engar sjálfvirkar endurtilraunir, batch, multi-location, redirect-fylging, fallback eða bakfylling. Timeout 30 sekúndur og svarstærðarþak 2 MiB, án viðbótarbeiðni. Hámark **1 upstream HTTP-beiðni alls**, jafnvel þótt JSON/variables bregðist; lokaafhending stöðvar eftir fyrsta svar eða villu. 401/403/429/5xx, redirect og timeout eru skráð án hrá-villutexta/URL, engin retry. Þetta nýja þak 1 gengur framar eldri 16-kalla ramma #484.

## Föstu beiðnigögnin

Nota UTC-dagsetningu við keyrslu, ekki fasta dagsetningu úr prompti. `timezone=GMT`, `timeformat=iso8601`, `past_days=4`, `forecast_days=3`, `temperature_unit=celsius`, `wind_speed_unit=ms`, `precipitation_unit=mm`. Sjálfgefið best-match/land-cell, ekki nýtt líkanaval; ekki senda óstaðfesta ele sem elevation-override.

Óska eftir þessum **11 hourly grunnbreytum (sunshine_duration aðeins ef G1 heimilar hana)**, í einni beiðni:

`temperature_2m,cloud_cover,cloud_cover_low,visibility,snowfall,snow_depth,rain,precipitation,wind_speed_10m,wind_gusts_10m,is_day`.

Væntur rannsóknargluggi: fjórir heilir fyrri UTC-dagar + dagurinn í dag + tveir næstu dagar = 168 tímamerki á breytu, 1848 vænt gildi fyrir grunnlistann (2016 aðeins ef sunshine_duration bætist við samkvæmt G1). Þetta er ekki sjálfkrafa 96 klst. fyrir handahófskenndan ferðatíma T og er ekki söguleg mæling.

Heimild fyrir endpoint/parameters/breytum: https://open-meteo.com/en/docs , kaflar API-parameters, Hourly Parameter Definition og JSON Return Object. Ripley las þessa kafla við undirbúning: customer-host/apikey, past_days/forecast_days, einingar og tímamerki eru skjalfest; **engin raunveruleg customer-keyrsla** staðfest hér. Ef þörf er á endurlestri hjá CC, aðeins þessi opinbera docs-síða, engin lykil-/hnitagögn í vefverkfæri. Óstudd breyta/svar -> skrá, ekki breyta listanum og kalla aftur.

## Sannprófa raunverulega svarið, ekki aðeins HTTP 200

- HTTP-status, JSON/expected object og hvort API gefi error; body aldrei prentað (error-reason getur endurómað query).
- GMT/utc_offset_seconds=0, 168 einstök röðuð klukkustundartímamerki með réttu upphafi/lokum miðað við UTC-beiðniglugga. Skrá breytingu á UTC-degi á meðan beiðni fór fram ef við á, ekki falsa 168-PASS.
- Hver umbeðin breyta (11 eða 12 samkvæmt G1) til, lengd rétt, unit rétt og valid/null/missing/invalid teljarar. Vænt einingar: °C, %/% , m visibility, cm snowfall, m snow_depth, mm rain/precipitation, m/s wind/gusts, s sunshine, binary is_day (API getur merkt einingu tóma). Ekki álykta units út frá breytuheiti einu.
- Endanleg tölugildi, cloud 0–100, is_day 0/1, ekki neikvæð úrkoma/snjódýpt/vindur/skyggni; sunshine 0–3600 fyrir hourly. Hiti má vera neikvæður. Null er ekki núll. Flagga óvæntum gildum, ekki laga raw.
- Fyrri klukkustundir MODEL_PAST (líkanasaga, ekki OBSERVATION); nú-/framtíð FORECAST miðað við fetched-at. Ekki reikna snjófæris-/öryggisskor eða veðursummur. Rain/snowfall/precipitation og sunshine eru tímabilsgildi samkvæmt viðeigandi docs, ekki augnabliksgildi; engin tvítalning regns við heildarúrkomu.
- Returned grid-hnit/hæð bornar saman við requested í minni: skrá að munur hafi verið athugaður og hvort slík metadata séu til, ekki hnit, raunhæð eða nákvæmt staðsetningarfrávik í repo. Enginn tilbúinn PASS-þröskuldur fyrir grid/hæðarsamsvörun; nákvæmni/upplausn óstaðfest. CSV-ele er ekki óháð mæld hæð. Model/run/ferskleiki UNKNOWN ef ekki raunverulega afhent; generationtime_ms er ekki model-run eða uppfærslualdur.

## Gögn, próf og afhending

Default: raw-svar aðeins í minni; **engin hrá-svarsvistun** þar sem eigandi hefur ekki tilgreint einkageymsluslóð. Ekki búa til ignored repo-möppu, OS-temp raw-afrit eða raw-coverage með hnitum. Engin keys/credentials/raw-URL/raw body í skrám, traceback eða shell-command texta. Nota sjálfgefna TLS-sannprófun. Sanitized skýrsla má skrá response-hash í minni til að auðkenna athugað svar, en hash kemur ekki í stað varðveitts raw: segja skýrt „raw ekki varðveitt, ekki endurkeyranleg raw-sönnun“. Geymsla raw síðar þarf staðfesta einkaslóð og sérstakt skráð umfang; ekki nýtt kall hér til að fylla sönnunarpakka.

Fyrir live: lesa scriptið fyrir leka og prófa offline á litlum tilbúnum svörum: missing-key -> 0 network, góður array-contract, null/missing/wrong unit eða lengd/duplicate time -> rétt flagg, failure/redirect -> engin retry/URL í úttaki. Nota einföld assertions/innspýtt mock, ekki framework; ekki láta test-svar teljast provider-sönnun. Skrifa aðeins proportional offline-próf sem verja þessa branches. Þegar offline-checks standast framkvæma **eina** live-beiðni ef aðgangsgátt er opin, svo stöðva.

Afhending í þessari möppu: script, afmörkuð offline-próf ef sérskrá gagnast og `cc-report.md` með:

- PASS/PARTIAL/BLOCKED/FAIL fyrir eins-punktsprófun, raunfjöldi kalla (0 eða 1), FB-07, UTC-fetched-at, host/path án query, window/model request-val, credential-present boolean (aldrei gildi).
- 11-raða coverage (12 aðeins ef G1 uppfyllt)/units/valid/null/missing/invalid tafla og tímasanity; sanitization/raw-retention takmarkanir, grid/hæð/model-run UNKNOWN þar sem við á.
- Offline-checks aðgreind frá real upstream. Keyrsla hjá CC aðgreind frá eigandastaðfestu Vercel-configi. Engin fullyrðing um alla tíu punkta, stöðugt upstream, fyrirkomulag snjófæris eða customer-plan víðar en þessi beiðni sýnir.
- DoD-delta #484; halda eftir staða-/þekjugötum. Eitt vel heppnað kall er ekki GO fyrir #507, ekki lokun #484 og ekki heimild fyrir næstu 10 köll.

Script/input-hash óbreytt þar sem við á; `git diff --check`. Engin full app-test/lint/build fyrir einangrað rannsóknarscript nema breytingar geri það nauðsynlegt. Skrifa aðeins þessa task-möppu og nauðsynlega CURRENT-reiti. Engin app/backend/DB/provider-stilling, ný dependencies, stage/commit/push/deploy, GitHub-/Drive-skrif, outreach eða kortlagning.

Prompt-review lokið. Þetta er approved-prompt-v1, ekki keyra prompt-review.md. CC staðfestir task/stage, setur CC_IN_PROGRESS áður en aðgangsgátt hefst; við niðurstöðu skrifar cc-report, report-slóð og CC_COMPLETE. Jonesy result-review og Ripley lokamat. Engin sjálfvirk þriðja review-umferð eða önnur rannsóknarlota, sbr. README.


## Bindandi G1 / D1–D4

Þessi ákvæði ráða ef grunntexti er almennari.

**G1 — sunshine fyrir live:** eftir að boolean-lykilgátt er opin, áður en script er smíðað, lesa Hourly Parameter Definition á https://open-meteo.com/en/docs og skrá hvort sunshine_duration sé þar skjalfest sem hourly, með kafla/fyrirsögn og örstuttu orðréttu broti ef hún er til. Við endurlestur Ripley í þessari afhendingu sást hún í 15-minutely/daily en ekki hourly-töflunni. Það er ekki staðhæfing um að API styðji hana aldrei; eina kallið á ekki að prófa óskjalfestan valkost. **Sjálfgefið 11 breytur / 1848 vænt gildi.** Bæta sunshine_duration aðeins við ef bein hourly-skjölun finnst fyrir keyrslu: þá 12 / 2016 og s-ekki-3600 mörk samkvæmt hourly-lýsingu. Að öðrum kosti skrá undanskilin-sunshine sem fyrirfram frávik; ekki prófa hana, skipta um API eða taka hana út eftir villu og kalla aftur. Sunshine-unit/range/interval-athuganir grunnprompts gilda aðeins ef hún er raunverulega umbeðin. Allar aðrar 11 eru hourly-grunnlistinn.

**D1 — credential:** aðeins process.env/os.environ. Ekki opna .env, nota dotenv, lesa Vercel-secrets eða sækja lykil annars staðar. Vantar óblankan lykil -> BLOCKED, 0 köll, engin script-smíði. Keyrslulykill er ekki prentaður, heldur aðeins tiltækur já/nei. Ekkert public-fallback.

**D2 — örugg sending/svarstærð:** error-handler sýnir aðeins fyrirfram skilgreindan flokk, aldrei str(e), traceback, e.url, cause, body eða fulla URL. Node fetch redirect:'manual' eða Python handler sem hafnar redirect, engin sjálfvirk fylging. 2 MiB hámark framfylgt í straumlestri, ekki eftir óheft response.text()/json(). Timeout 30 sek. Kallateljari hækkar þegar sending er hafin, líka við timeout/netvillu/greiningarvillu. Hámark 1 sending, engin retry.

**D3 — greining eftir kall:** prófa validator á tilbúnum svörum áður en --live. Einangra mistök einstakra athugana svo sanitised status/teljarar varðveitist í minni eftir því sem hægt er. Ef greining bilar eftir sendingu er niðurstaðan PARTIAL eða FAIL eftir ástæðu; ekki endurkeyra live. Raw-svar ekki varðveitt, engin ósönnuð endurtekningarhæfni. Annað kall þarf sérstaka eigandaheimild.

**D4 — niðurstöðuskilgreining:** PASS aðeins fyrir HTTP 200/gilt JSON án error, UTC-offset 0/GMT, réttan glugga/einstök tímamerki, allar umbeðnar breytur með réttar einingar og gild gögn án gagnagata eða gildissviðsfrávika. Null/missing/ósamræmi lengda eða eininga -> PARTIAL með nákvæmum teljurum; allt-null breyta aldrei PASS, aldrei null->0. Gögn utan sviðs -> PARTIAL/FAIL eftir því hvað prófið getur staðfest, ekki hljóðlaust viðgerð. BLOCKED fyrir óuppfylltar forsendur fyrir sendingu. HTTP/network/schema-svar sem leyfir enga gagnaprófun -> FAIL/PARTIAL með skýrri ástæðu, ekki bara grænt HTTP-kall. Þetta eru tæknileg prófunarheiti, ekki GO eða öryggisniðurstaða.

CSV-slóð skal gefin með --input, ekki hardcode einkaslóð í script. Sameiginlegur prompt-hash/input-CSV óbreytt; scriptið má þekkja fyrirhugað FB-07 og expected hash. Returned elevation ekki metin sem „rétt“ gegn CSV-ele; báðir upprunar/einingar/óvissa aðgreind.

Við lok CC-report/report-slóð og CURRENT CC_COMPLETE, stöðva til Jonesy/Ripley. Eitt call gerir ekki nýja 10-punkta lotu sjálfvirka. Engin Git/Drive/GitHub-aðgerð. #484 PARTIAL, #507 ekki heimilað.
