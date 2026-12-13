# #484 — ein customer-veðurprófun á FB-07

## Ripley — prompt-review, umferð 1, 2026-12-12

**Til Jonesy-review, ekki keyrslu.** Eigandi heimilar einfalt rannsóknarscript í stað vantaðs probe.py og vill byrja á einum punkti með fyrirliggjandi samþykktum customer-aðgangi. Þetta leysir fyrra bann við nýju probe fyrir þessa einu rannsóknarprófun, ekki fyrir app-/framework-innleiðingu. Eitt veðurkall í mesta lagi; engin sjálfvirk stækkun í tíu punkta.

## Forsendur og afmörkun

Lesa AGENTS/CLAUDE, docs/ai/README.md/CURRENT.md, docs/open-meteo-auth.md, api/_lib/openMeteoAuth.js og lokamat `ticket-484/csv-gpx-crs/result-review.md` / `fb-reference-mapping/result-review.md`.

CSV: `C:/Users/Notandi/Downloads/points.csv`, 604 bæti, SHA256 `8dd37726bf4d26419170ab1ba51b56be15301efca84ce3fc37bd6c5a351aa5e6`. Nota aðeins FB-07 lat/lon. Samþykkt WGS84-tugagráðutúlkun með GPX/námundunarfyrirvara; FB-07 NEAR_REFERENCE við Hrafntinnusker er ekki sami staður og skáli, ekki staðfest aksturs-/affermingarstaður eða veðurþekja. Ekki GPX-lestur eða frekari kortlagning.

Eigandaheimild nær sendingu hnita **þessa eina punkts til samþykkts Open-Meteo customer-hosts** vegna beiðninnar. Engin birting í spjalli/skýrslu/Git eða sending í korta-/aðrar þjónustur. Engin veðurköll eru gerð við prompt-undirbúning eða Jonesy-review.

## Aðgangur fyrst — áður en script er skrifað

Staðfesta aðeins boolean hvort óblankur OPEN_METEO_API_KEY sé tiltækur í keyrsluumhverfi CC. Ekki prenta gildi/lengd/hluta lykils, lesa .env-innihald í úttak, keyra vercel env pull, sækja Vercel-secrets, búa til lykil/áskrift eða biðja eiganda að líma lykil í spjall. Vercel Development/Production-stilling er eigandastaðfest söguleg staða, ekki sönnun um að CC-ferlið hafi lykil.

Ef lykill vantar: skila stuttri BLOCKED-skýrslu, 0 köll, nákvæmu næsta skrefi „gera þegar samþykktan lykil tiltækan sem OPEN_METEO_API_KEY í rannsóknarferlinu með öruggri staðbundinni aðferð“. Ekki smíða script eða fleiri review-gögn áður en þessi forsenda er til staðar. Eigandi hefur ekki heimilað public-host fallback.

Nota **eingöngu** `https://customer-api.open-meteo.com/v1/forecast`. Núverandi shared helper hefur public fallback í dev þegar lykill vantar; ekki nota þá hegðun í rannsóknarscripti. Lykill lesinn í minni, HTTPS-URL smíðuð í minni og hvorki URL né request-object loggað. Engin breyting á helper/appinu. Núverandi heimild er fyrir núverandi aðgang, engin ný greiðslu-/provider-stofnun.

## Einfalt, endurkeyranlegt script

Heimilt að skrifa lítið `weather-single-point.mjs` í þessa task-möppu með Node-standard-library og fetch, eða jafn lítið Python-standard-library script. Engin dependency eða nýr almennur runner/config-rammi. Script má fara í repo án gagna/lykils; ekki hardcode hnit eða track-gildi. Lesa skilgreint CSV-input, velja FB-07 með öruggum CSV-lestri (þekkja quoting; ekki brothætt split sem les ranga dálka), staðfesta hash/schema/ID/tölugildi og halda rauninput í minni. Ef einfaldasta rétta CSV-lestrinum er betur sinnt með Python er það eðlilegt val.

Sjálfgefið offline/dry-run; live-beiðni aðeins með skýru `--live`. Dry-run sýnir aðeins boolean/counters og FB-ID, ekki URL/hnit/lykil. Ekkert hliðarverk við import. Engar sjálfvirkar endurtilraunir, batch, multi-location, redirect-fylging, fallback eða bakfylling. Timeout 30 sekúndur og svarstærðarþak 2 MiB, án viðbótarbeiðni. Hámark **1 upstream HTTP-beiðni alls**, jafnvel þótt JSON/variables bregðist; lokaafhending stöðvar eftir fyrsta svar eða villu. 401/403/429/5xx, redirect og timeout eru skráð án hrá-villutexta/URL, engin retry. Þetta nýja þak 1 gengur framar eldri 16-kalla ramma #484.

## Föstu beiðnigögnin

Nota UTC-dagsetningu við keyrslu, ekki fasta dagsetningu úr prompti. `timezone=GMT`, `timeformat=iso8601`, `past_days=4`, `forecast_days=3`, `temperature_unit=celsius`, `wind_speed_unit=ms`, `precipitation_unit=mm`. Sjálfgefið best-match/land-cell, ekki nýtt líkanaval; ekki senda óstaðfesta ele sem elevation-override.

Óska eftir þessum **12 hourly breytum**, í einni beiðni:

`temperature_2m,cloud_cover,cloud_cover_low,visibility,snowfall,snow_depth,rain,precipitation,wind_speed_10m,wind_gusts_10m,sunshine_duration,is_day`.

Væntur rannsóknargluggi: fjórir heilir fyrri UTC-dagar + dagurinn í dag + tveir næstu dagar = 168 tímamerki á breytu, 2016 vænt gildi. Þetta er ekki sjálfkrafa 96 klst. fyrir handahófskenndan ferðatíma T og er ekki söguleg mæling.

Heimild fyrir endpoint/parameters/breytum: https://open-meteo.com/en/docs , kaflar API-parameters, Hourly Parameter Definition og JSON Return Object. Ripley las þessa kafla við undirbúning: customer-host/apikey, past_days/forecast_days, einingar og tímamerki eru skjalfest; **engin raunveruleg customer-keyrsla** staðfest hér. Ef þörf er á endurlestri hjá CC, aðeins þessi opinbera docs-síða, engin lykil-/hnitagögn í vefverkfæri. Óstudd breyta/svar -> skrá, ekki breyta listanum og kalla aftur.

## Sannprófa raunverulega svarið, ekki aðeins HTTP 200

- HTTP-status, JSON/expected object og hvort API gefi error; body aldrei prentað (error-reason getur endurómað query).
- GMT/utc_offset_seconds=0, 168 einstök röðuð klukkustundartímamerki með réttu upphafi/lokum miðað við UTC-beiðniglugga. Skrá breytingu á UTC-degi á meðan beiðni fór fram ef við á, ekki falsa 168-PASS.
- Hver af tólf breytum til, lengd rétt, unit rétt og valid/null/missing/invalid teljarar. Vænt einingar: °C, %/% , m visibility, cm snowfall, m snow_depth, mm rain/precipitation, m/s wind/gusts, s sunshine, binary is_day (API getur merkt einingu tóma). Ekki álykta units út frá breytuheiti einu.
- Endanleg tölugildi, cloud 0–100, is_day 0/1, ekki neikvæð úrkoma/snjódýpt/vindur/skyggni; sunshine 0–3600 fyrir hourly. Hiti má vera neikvæður. Null er ekki núll. Flagga óvæntum gildum, ekki laga raw.
- Fyrri klukkustundir MODEL_PAST (líkanasaga, ekki OBSERVATION); nú-/framtíð FORECAST miðað við fetched-at. Ekki reikna snjófæris-/öryggisskor eða veðursummur. Rain/snowfall/precipitation og sunshine eru tímabilsgildi samkvæmt viðeigandi docs, ekki augnabliksgildi; engin tvítalning regns við heildarúrkomu.
- Returned grid-hnit/hæð bornar saman við requested í minni: skrá að munur hafi verið athugaður og hvort slík metadata séu til, ekki hnit, raunhæð eða nákvæmt staðsetningarfrávik í repo. Enginn tilbúinn PASS-þröskuldur fyrir grid/hæðarsamsvörun; nákvæmni/upplausn óstaðfest. CSV-ele er ekki óháð mæld hæð. Model/run/ferskleiki UNKNOWN ef ekki raunverulega afhent; generationtime_ms er ekki model-run eða uppfærslualdur.

## Gögn, próf og afhending

Default: raw-svar aðeins í minni; **engin hrá-svarsvistun** þar sem eigandi hefur ekki tilgreint einkageymsluslóð. Ekki búa til ignored repo-möppu, OS-temp raw-afrit eða raw-coverage með hnitum. Engin keys/credentials/raw-URL/raw body í skrám, traceback eða shell-command texta. Nota sjálfgefna TLS-sannprófun. Sanitized skýrsla má skrá response-hash í minni til að auðkenna athugað svar, en hash kemur ekki í stað varðveitts raw: segja skýrt „raw ekki varðveitt, ekki endurkeyranleg raw-sönnun“. Geymsla raw síðar þarf staðfesta einkaslóð og sérstakt skráð umfang; ekki nýtt kall hér til að fylla sönnunarpakka.

Fyrir live: lesa scriptið fyrir leka og prófa offline á litlum tilbúnum svörum: missing-key -> 0 network, góður array-contract, null/missing/wrong unit eða lengd/duplicate time -> rétt flagg, failure/redirect -> engin retry/URL í úttaki. Nota einföld assertions/innspýtt mock, ekki framework; ekki láta test-svar teljast provider-sönnun. Skrifa aðeins proportional offline-próf sem verja þessa branches. Þegar offline-checks standast framkvæma **eina** live-beiðni ef aðgangsgátt er opin, svo stöðva.

Afhending í þessari möppu: script, afmörkuð offline-próf ef sérskrá gagnast og `cc-report.md` með:

- PASS/PARTIAL/BLOCKED/FAIL fyrir eins-punktsprófun, raunfjöldi kalla (0 eða 1), FB-07, UTC-fetched-at, host/path án query, window/model request-val, credential-present boolean (aldrei gildi).
- 12-raða coverage/units/valid/null/missing/invalid tafla og tímasanity; sanitization/raw-retention takmarkanir, grid/hæð/model-run UNKNOWN þar sem við á.
- Offline-checks aðgreind frá real upstream. Keyrsla hjá CC aðgreind frá eigandastaðfestu Vercel-configi. Engin fullyrðing um alla tíu punkta, stöðugt upstream, fyrirkomulag snjófæris eða customer-plan víðar en þessi beiðni sýnir.
- DoD-delta #484; halda eftir staða-/þekjugötum. Eitt vel heppnað kall er ekki GO fyrir #507, ekki lokun #484 og ekki heimild fyrir næstu 10 köll.

Script/input-hash óbreytt þar sem við á; `git diff --check`. Engin full app-test/lint/build fyrir einangrað rannsóknarscript nema breytingar geri það nauðsynlegt. Skrifa aðeins þessa task-möppu og nauðsynlega CURRENT-reiti. Engin app/backend/DB/provider-stilling, ný dependencies, stage/commit/push/deploy, GitHub-/Drive-skrif, outreach eða kortlagning.

Jonesy rýnir fyrst; eftir APPROVED gefur Ripley út approved-prompt-v1 og CURRENT READY_FOR_CC. CC staðfestir task/stage, setur CC_IN_PROGRESS áður en aðgangsgátt hefst; við niðurstöðu skrifar cc-report, report-slóð og CC_COMPLETE. Jonesy result-review og Ripley lokamat. Engin sjálfvirk þriðja review-umferð eða önnur rannsóknarlota, sbr. README.

## Jonesy review v1 — 2026-12-12

**Niðurstaða: APPROVED** — með skilyrðinu G1 og sjálfgildum D1–D4. Engin ný prompt-umferð nauðsynleg. Fyrsta review-umferð þessa afhendingarhluta.

Read-only rýni; ég hef hvorki séð CSV, lykil né nein hnit, og enginn veðurkall var gerður. Ég las prompt, `docs/open-meteo-auth.md` og opnaði https://open-meteo.com/en/docs sjálfur (lesið 2026-12-12) til að sannreyna breytur/einingar.

### Hvers vegna APPROVED
Umfangið er rétt lítið: einn punktur (FB-07), eitt kall hámark (gengur framar 16-kalla rammanum), eingöngu customer-host, lykilgátt með 0 köllum áður en nokkuð er smíðað, ekkert public-fallback, ekkert retry/redirect, dry-run sjálfgefið og `--live` skýrt, raw ekki vistað, skýrsla aðeins með teljurum, og eitt vel heppnað kall ekki GO fyrir #507. Staðfest í docs: `wind_speed_unit=ms` gilt; `past_days` 0–92 og `forecast_days` 0–16; `timezone` sjálfgefið GMT; `timeformat=iso8601`; `snowfall` cm, `snow_depth` m, `visibility` m, `rain`/`precipitation` mm; snowfall/rain/precipitation/`wind_gusts_10m` eru „preceding hour“ gildi; `cloud_cover_low` er rétt nafn; `is_day` er 0/1. 4 + 3 dagar = 168 klst. stemmir við „Time always starts at 0:00 today and contains 168 hours“ (forecast_days telur daginn í dag með óbeint, ekki beint orðað).

### Skilyrði (G1) — sunshine_duration sem klukkustundabreyta
**G1 — `sunshine_duration` er ekki staðfest sem hourly breyta í docs-síðunni sem prompt vísar í.** Í mínum lestri er hún aðeins í 15-minutely töflunni („Preceding 15 minutes sum“, sekúndur) og daily töflunni, ekki í hourly breytulistanum né Hourly Parameter Definition. Prompt segir „sunshine 0–3600 fyrir hourly“ og að Ripley hafi lesið kaflana, en ég finn enga hourly-skilgreiningu. Hætta: ef hún er ekki studd getur Open-Meteo skilað villu fyrir **alla** beiðnina, og „ekki breyta listanum og kalla aftur“ ásamt þakinu 1 þýðir að eina kallið fer til spillis. Krafa fyrir approved-prompt:
- CC les docs-síðuna aftur **áður en** script er smíðað og skráir hvort `sunshine_duration` sé skjalfest sem hourly (kafli + orðrétt ≤125 stafir).
- Ef ekki skjalfest: taka hana úr listanum (11 breytur, **11 × 168 = 1848 vænt gildi**) og skrá það sem frávik; ekki senda óskjalfesta breytu í eina kallinu. Ef skjalfest: halda 12 og 2016.
- Öll hin 11 breyturnar eru skjalfestar í hourly töflunni (staðfest).

### Sjálfgildi (CC fylgir nema Ripley/eigandi segi annað)
- **D1 — Lykill aðeins úr process-umhverfi.** Gáttin les aðeins `process.env`/`os.environ` sem boolean. Ekki opna `.env` (orðalagið „lesa .env-innihald í úttak“ má misskiljast sem leyfi), ekki dotenv, ekki `vercel env pull`. Ef lykill er ekki í ferlisumhverfinu CC: BLOCKED, 0 köll.
- **D2 — Engin lykla-/URL-leki í villum.** Fanga undantekningar og prenta aðeins flokk (t.d. `timeout`, `http_4xx`, `network`), aldrei `str(e)`, traceback, `e.url`/`cause` eða URL. Slökkva á sjálfvirkri redirect-fylgd skýrt (`redirect: 'manual'` í Node fetch, eða sérhandler í Python — urllib fylgir redirect sjálfgefið) því redirect gæti sent `apikey` á annan host. 2 MiB þak framfylgt með straumlestri sem hættir, ekki eftir á. Talning kalls = beiðni send, jafnvel þótt svar komi aldrei.
- **D3 — Eitt kall þýðir eitt, líka ef greiningin bilar.** Af því raw er ekki varðveitt tapast kallið ef villa er í greiningarkóða eftir sendingu. Því: skrifa greininguna þannig að hver athugun er sjálfstæð (try/except á athugun, teljarar alltaf prentaðir), prófa hana vel á tilbúnum svörum **áður** en `--live`, og ef greining bilar eftir sendingu: skila PARTIAL/FAIL með því sem náðist og **ekki** keyra aftur — eigandi ákveður. Ekki heimila annað kall án nýrrar eigandaákvörðunar.
- **D4 — PASS-skilgreining og smáatriði.** PASS = HTTP 200, gilt JSON án `error`, GMT/offset 0, rétt fjöldi tímamerkja, allar umbeðnar breytur til með væntum einingum og engin gildi utan marka. Ef hluti breyta er alveg null (líklegast `visibility`/`snow_depth` á þessum stað; docs setja engin líkanamörk á hourly en það er ekki trygging) eða tímafjöldi ≠ væntanlegur → PARTIAL með teljurum, ekki FAIL og ekki retry. `visibility` null er ekki núll. Ekki hardcode einkaslóð CSV í script (taka sem `--input`), og `elevation` í svari er ekki borin saman við CSV-ele sem „rétt“ gildi (prompt segir þetta; haldið).

### STOP-skilyrði (viðbót)
Stöðva ef: lykill vantar í ferlisumhverfi (BLOCKED, 0 köll); CSV-hash/FB-07 ID/tölugildi stemma ekki; script myndi prenta lykil/URL/hnit/raw-body; `sunshine_duration` ekki skjalfest og CC hefur ekki fjarlægt hana; eða seinna kall virðist nauðsynlegt (skila PARTIAL og spyrja eiganda). Þriðja review-umferð um sama afhendingarhlut þarf eigandaákvörðun (README).

### Handoff
Ripley: gefa út `approved-prompt-v1.md` með G1 og D1–D4; leiðrétta „2016 vænt gildi“ skilyrt (2016 með sunshine, 1848 án); CURRENT → READY_FOR_CC. Ég hef ekkert stage/commit/push/deploy/GitHub-skrifað, ekki lokað #484 og ekki snert CURRENT.


## Ripley — samþykkt útgáfa, 2026-12-12

Jonesy APPROVED G1/D1–D4 tekið til greina. Útgefið approved-prompt-v1 með 11-breytu grunnlista/1848 gildum, sunshine aðeins við beina hourly-skjölun fyrir live. Ripley endurlas docs (sunshine í minutely/daily, ekki hourly-töflu); enginn API-aðgangur prófaður. Process-env-only/no dotenv, redirects bannaðir, straumþak, niðurstöðuskil og engin endurkeyrsla eftir sendingu felld inn. CURRENT READY_FOR_CC. Eigandi afhenti review-samtal; repository-review staðfest. Ekkert script, live-kall eða Git/Drive/GitHub hér.
