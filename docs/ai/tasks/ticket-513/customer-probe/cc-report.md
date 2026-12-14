# #513 — customer-probe/cc-report.md (FB-07 bounded customer-host probe)

Framkvæmt samkvæmt `approved-prompt-v1.md` í þessari möppu (Jonesy APPROVED án skilyrða). **Niðurstaða: BLOCKED, 0 köll** — `OPEN_METEO_API_KEY` er ekki til staðar í CC's process (aðeins boolean-athugun gerð, aldrei gildi/lengd/prefix skoðað). Script og próf eru engu að síður fullkláruð og sönnuð offline; afhent til eiganda með einni einfaldri handskipun.

## Lesnar heimildir (fyrir skriftu)

- `AGENTS.md`/`CLAUDE.md`, `docs/ai/README.md`, `docs/ai/CURRENT.md` — lesin fersk við upphaf.
- `docs/ai/tasks/ticket-513/interpretation-model-v0.1.md`, `research-report.md`, `test-results.md`, `result-review-fixes.md` (Jonesy PASS + Ripley lokamat per vísi, GO/PARTIAL/NO-GO töflu) — lesin í fullri lengd.
- `docs/ai/tasks/ticket-484/customer-grid-check/customer_grid_probe.py` — lesið sem **fyrirmynd aðeins, ALDREI keyrt**. Sama einnar-tilraunar/marker/sanitized-error mynstur endurnotað, en endurskrifað í Node svo FB-07 hnit má flytja beint inn úr núverandi dependency-free `points.js` í stað þess að endurþýða/exec/eval JS-kóða í Python (sem promptið bannar beinlínis).
- `docs/open-meteo-auth.md` og `api/_lib/openMeteoAuth.js` (Ticket #453) — staðfestir núverandi lykil/host-val mynstur: `customer-api.open-meteo.com` við gildan lykil, annars `api.open-meteo.com`. Þessi probe-skrifta er sjálfstæð frá þeirri production-leið (notar eigin `OPEN_METEO_API_KEY`-lestur, breytir engu í `api/`), en staðfestir að customer-host-strengurinn sem hér er notaður er sá sami og production notar.
- `api/_lib/fjallabakResearch/points.js` — FB-07 lesið beint þaðan (aðeins samþykkt id/lat/lon fyrir FB-07), **aldrei hardcoded** í probe/test/skýrslu. Hnitin eru opinber/samþykkt til birtingar skv. #511/#512 (sjá skráarhausinn), svo lestur þeirra hér brýtur ekki persónuverndar/leyndar-reglu.

## Fast beiðnaplan (óbreytanlegt í þessari lotu)

- Host: `https://customer-api.open-meteo.com/v1/forecast` (aldrei public/production).
- `hourly` í nákvæmri röð: `temperature_2m,cloud_cover,cloud_cover_low,visibility,snowfall,snow_depth,rain,precipitation,wind_speed_10m,wind_gusts_10m,is_day,wind_direction_10m,direct_radiation,diffuse_radiation` (14 breytur). `sunshine_duration` vísvitandi ÚTILOKUÐ þessa lotu (óstaðfest hourly semantics, sjá fyrri rannsókn) — ekki álykta "unavailable" út frá því.
- Föst params: `past_days=4, forecast_days=3, timezone=GMT, timeformat=iso8601, temperature_unit=celsius, wind_speed_unit=ms, precipitation_unit=mm`. Einn punktur, ekkert model/elevation/cell_selection override.
- `apikey` aðeins úr `process.env.OPEN_METEO_API_KEY` (eða `--prompt-key` handvirkt fyrir eiganda) — aldrei úr `.env`-skrá, aldrei úr command-arguments/log.

## Skrár skrifaðar

- `fb07-probe.mjs` — eina keyrsluskriftan. Flytur inn `FJALLABAK_RESEARCH_POINTS` beint úr `api/_lib/fjallabakResearch/points.js` (truflar ekkert í `api/`, aðeins lesið). Útfærir: punkta-staðfestingu (finite/range), 168-klst. ás-útreikning (4 dagar til baka + í dag + 2 fram í tímann), gildis-/einingar-löggildingu per breytu, `analyzeCoverage` (full 14×168 fylki), atomic exclusive-create marker, 30s heildar-timeout gegnum `AbortController` sem nær yfir bæði fetch og body-lestur, 2MiB body-þak með streymdum lestri (ekki `arrayBuffer()` í blindni), `redirect:"manual"` (aldrei fylgt), sanitize-aðeins villuflokkun (`http_client_error`/`http_server_error`/`redirect_not_followed`/`invalid_json`/`response_size_exceeded`/`network_timeout`/`network_or_local_error`), og `--prompt-key` falið-innslátt-tvisvar fyrir eiganda (keyrir **aldrei** sjálfkrafa í CC's ferli, því `process.stdin.isTTY` er ætíð `false` þar).
- `fb07-probe.test.mjs` — 41 próf, bert `node:assert/strict`, engin network, engin raunveruleg marker/úttaksskrá snert (öll próf nota `os.tmpdir()`-afrit eða beina fallsprófun). Sjá "Prófun" hér fyrir neðan fyrir nákvæma keyrslu.

Engin ný dependency, engin breyting í `api/`/`src/`/`package.json`/Vercel-stillingum. `.local-artifacts/ticket-513/customer-probe/` er þegar git-hunsað gegnum núverandi `.local-artifacts/`-reglu í `.gitignore` (ekki breytt).

## Prófun (áður en ein tilraun er notuð)

```
$ node docs/ai/tasks/ticket-513/customer-probe/fb07-probe.test.mjs
...
41/41 tests passed.
$ echo "EXIT_CODE=$?"
EXIT_CODE=0
```

Prófin þekja (sjá nákvæm nöfn í úttakinu): heill/vantandi breyta, null/boolean/strengur/NaN-spilling, rangt einingarheiti, vantandi/tvítekinn/ólöglegur/non-hour tímastimpill, nonzero utc_offset, 4xx/5xx-flokkun, redirect-ekki-fylgt, invalid JSON, 2MiB body-þak, timeout(AbortError)-flokkun, núll-köll við `live=false`/vantandi lykil/núverandi marker (með teljara sem sannar `fetchImpl` er aldrei kallað í þeim tilvikum), nákvæmlega-1-kall-aldrei-endurtekið við villu, og að úttak aldrei inniheldur lykil/hnit/full URL.

Tvær raunverulegar CLI-keyrslur (ekki próf, heldur sjálft scriptið, engin `--live` sent fyrst, svo með `--live` en án lykils) staðfesta sömu hegðun utan prófunarumhverfisins:

```
$ node docs/ai/tasks/ticket-513/customer-probe/fb07-probe.mjs
{"point_id":"FB-07","verdict":"DRY_RUN","calls":0,"error_class":null}

$ node docs/ai/tasks/ticket-513/customer-probe/fb07-probe.mjs --live
{"point_id":"FB-07","verdict":"BLOCKED","calls":0,"error_class":"key_gate_not_satisfied"}
```

Engin marker-skrá og engin `probe-output.json`/`probe-report.md` var búin til af þessum tveimur keyrslum (staðfest með `ls` strax eftir) — nákvæmlega eins og promptið krefst þegar `calls=0`.

## Kallafjöldi og marker-staða

**0 af hámark 1 leyfðri tilraun notuð.** Engin marker-skrá var búin til (hún er aðeins búin til EFTIR að lykil-gátt er staðfest, sem aldrei gerðist). Næsta raunveruleg keyrsla — hvort sem eigandi eða síðar CC undir nýju samþykki — mun enn hafa fulla 1-tilraunar heimild eftir, ÓNOTAÐA af þessari lotu.

## Af hverju BLOCKED: lykilathugun

```
$ node -e "console.log('present_nonblank=' + Boolean((process.env.OPEN_METEO_API_KEY||'').trim()))"
present_nonblank=false
```

Aðeins boolean-niðurstaða skoðuð, aldrei gildi/lengd/prefix — í samræmi við promptsins eigin takmörkun. `OPEN_METEO_API_KEY` er ekki sett í þessu CC-ferli. Engin `.env*`-skrá var lesin eða leituð að; engin Vercel-reikningsskoðun eða vafri notaður.

## Hvað er raun-sannað vs. óprófað

- **Raun-sannað (offline):** fast 14-breytu/host/params-plan, FB-07-hnitalestur úr samþykktum katalog, 168-klst ás-rökfræði, gildis-/einingar-matsfræði, marker-atomicity, 2MiB-þak, redirect-ekki-fylgt, villuflokkun fyrir 4xx/5xx/invalidJSON/timeout/bodylimit, núll-auka-kall-tryggingar, sanitization (enginn lykill/hnit/URL í úttaki) — allt gegn gervi (mock) gögnum, aldrei alvöru netkalli.
- **Óprófað í þessari lotu (heiðarlega ótalið):** sjálf raunveruleg HTTP-svörun customer-hostsins (lögun/einingar/gagnagæði fyrir þessar 3 nýju breytur — vindátt/direct/diffuse — hjá raunverulegum FB-07-punkti), hvort lykillinn sem eigandi hefur í Vercel er gildur gegn customer-host akkúrat núna, og hvort líklegt `model_run`/`freshness` er greinanlegt (skjalfest `UNKNOWN` nema metadata sanni annað). Ekkert af þessu er fullyrt sannað eða ósannað með PASS — réttilega skráð NOT_RUN.

## Handvirk skipun fyrir eiganda (ein, einföld, aldrei lykil í command-arguments)

Til að nota hina einu leyfðu tilraun, keyra úr repo-rótinni (raunverulegt gagnvirkt terminal, ekki sjálfvirkt ferli):

```
node docs/ai/tasks/ticket-513/customer-probe/fb07-probe.mjs --live --prompt-key
```

Þetta biður um lykilinn tvisvar með földu innslátti (sést ekki á skjá, aldrei skrifað í skel-sögu/log/skrá). Útkoman skrifar `probe-output.json`/`probe-report.md` í þessa sömu möppu AÐEINS ef raunkall fer fram. Ef lykill er þegar settur sem `OPEN_METEO_API_KEY` í skelinni sem keyrir þetta má sleppa `--prompt-key` og keyra aðeins `--live` — en `--prompt-key` er öruggari sjálfgefið val því þá er lykillinn aldrei í umhverfisbreytu sem gæti slæðst annað.

Ekki er lagt til neitt `.env`/key-handoff-kerfi — þetta er sú EINA skipun sem þarf.

## Afhending og mörk — staðfesting

```
$ git status --porcelain
 M docs/ai/CURRENT.md
?? docs/ai/tasks/ticket-513/customer-probe/
```

Engin breyting utan `docs/ai/CURRENT.md` og nýju `customer-probe/` möppunnar. Engin `.env*`-skrá lesin, enginn lykilgildi skoðað, ekkert raunlegt netkall gert, engin Git/Drive/GitHub-skrif, enginn commit/push/deploy, engin ný dependency/schema/þjónusta.

## CURRENT-lífsferli

READY_FOR_CC → CC_IN_PROGRESS (sett við upphaf) → þessi `cc-report.md` → CC_COMPLETE (sett strax eftir). Ekkert `probe-output.json`/`probe-report.md` er til í þessari lotu (í samræmi við promptsins eigin fyrirmæli: aðeins skrifa þau ef raunpróf fór fram — hér fór það ekki fram). Eigandi velur hvort/hvenær handvirka skipunin að ofan er keyrð; hafi hann keyrt hana má skrá þá niðurstöðu í sömu lotu samkvæmt promptinu, ekki álykta neitt úr því án talningarinnar sjálfrar. CC skrifar **ekki** `result-review.md` (Jonesy).

## Eigandakeyrsla eftir offline-review — 2026-12-14

Fyrri BLOCKED/0calls er söguleg. Eigandi keyrði samþykkta einu tilraunina með run-probe.ps1 (PowerShell SecureString innsláttur, óbreytt Node --live/marker). Sanitized probe-output.json og probe-report.md eru nú til: HTTP200, calls1, verdict PASS, 168UTC tímaás,14 breytur/2352 valid/no gaps/allar einingar réttar. Vindátt/direct/diffuse hafa öll168valid; radiation ekki all-zero og direction ekki constant, eitt360° gildi skráð sem hringjafngildi. Raw ekki varðveitt. Marker til, 1/1 tilraun notuð; **ekki keyra aftur**.

Ripley las skrár og staðfesti JSON-samræmi/talningar án netkalls. Model_run/freshness áfram UNKNOWN, ekki snjófæris-/nákvæmnisstaðfesting eða sjálfvirk breyting á production-samningi. Næst Jonesy gagnamat sem viðbót við result-review.md, engin ný script-review umferð eða nýtt prompt.
