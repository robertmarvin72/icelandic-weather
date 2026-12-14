# #513 customer-probe — Jonesy result review — 2026-12-14

Hlutverk: Jonesy. Ég keyrði ekkert gegn raunverulegu API, notaði engan lykil, opnaði enga `.env*`-skrá og snerti ekki Git/Drive/GitHub/`CURRENT.md`. Allar prófanir mínar eru í sandkassa utan repo með gervi-lykli (`FAKEKEY…`), gervi-svörum og localhost-þjóni.

## Niðurstaða: **PASS fyrir afhendingu — live: BLOCKED / NOT_RUN (0 köll, engin gagnaniðurstaða enn)**

Þetta er **ekki** PASS á gögnum. CC fann ekki `OPEN_METEO_API_KEY` í sínu ferli (aðeins boolean-athugun), svo 0 af 1 leyfðri tilraun er notuð; scriptið og próf eru tilbúin og eigandi á eftir að keyra eina handskipun. Ég skrifa gagnamat (`probe-output.json`) þegar hann hefur keyrt.

## Staðfest sjálfstætt

- **Prófin:** `node fb07-probe.test.mjs` (bert node v22, afrit með sömu möppubyggingu og `points.js`): **41/41, exit 0** undir `TZ=UTC`, `America/New_York`, `Asia/Tokyo`. Engin marker-/output-skrá varð til í repo-afriti við prófin.
- **Beiðnin:** URL úr mock-fetch hefst á `https://customer-api.open-meteo.com/v1/forecast?`, með `past_days=4`, `forecast_days=3`, 14 breytur í frystri röð; params eins og `buildUpstreamUrl` í `core.js`. Hnit koma úr `points.js` (FB-07 staðfest `id`, range).
- **Flokkun (eigin mock-svör, `now`=2026-12-14T15:30Z):** heilt 14×168 svar → `PASS` (1 kall); vantandi `direct_radiation` → `PARTIAL`; röng eining á vindátt → `PARTIAL`; vindátt 360 → `PASS` með `circular_360_count` (ekki klippt); 361 → `PARTIAL`; neikvæð geislun → `PARTIAL`; 167 klst. → `PARTIAL`; geislun allt 0 → `PASS` + sérmerking (N4 frá mér tekið); 500/302/400 → `FAIL` með réttum flokki; enginn lykill → `BLOCKED`, 0 köll. Bæti: `°` (C2 B0) og `W/m²` (C2 B2) í frumkóða eru rétt UTF-8, svo einingasamanburður virkar.
- **Eitt kall hámark:** annað `run` með sama marker → `BLOCKED marker_already_present`, 0 fetch (samtals 1 fetch yfir tvær keyrslur); marker er skrifaður eftir lykil-gátt og fyrir sendingu, `wx`.
- **Leki:** í JSON/report/skilagildi fannst hvorki gervi-lykillinn, hnitaútdráttur (`63.94`/`19.15`) né `apikey`, í öllum ofangreindum tilvikum.
- **Timeout (N2 frá mér):** með localhost-þjóni og styttum 1,5 s frest: *stöðvaður body* og *drip-body* (1 bæti/300 ms) → `FAIL network_timeout`, 1 kall, ~1,5 s í báðum tilvikum. Heildarfrestur nær því yfir body-lestur (`AbortController` á `fetch` + lesturinn) — réttilega leyst. (Afritið með styttum frest eytt; production-skráin óbreytt.)
- **Falinn innsláttur:** í gervi-terminal (pty) sést lykillinn **ekki** (echo=nei) bæði við samsvörun og ósamsvörun (`null` → BLOCKED án marker). Sjá N1 um prompt-texta.
- **Mörk:** `git status` (skv. CC): aðeins `CURRENT.md` + `customer-probe/`; ekkert í `api/`/`src/`/`package.json`. Ég endurkeyrði ekki `git status`; lint á ekki við (`.mjs` utan eslint-umfangs).

## Athugasemdir (ekki skilyrði; engin hindrar eina keyrslu)

- **N1. Falda innsláttinn vantar prompt-texta.** Sannað í pty: úttak er aðeins stýrikóðar — „Open-Meteo customer API key:“ og „Confirm key:“ birtast ekki, því `muted = true` er sett *áður en* `rl.question(prompt)` skrifar textann. Skjárinn verður auður þar til lykill er sleginn inn. Þetta eyðir ekki tilraun (spurt er fyrir marker; ósamsvörun → BLOCKED, 0 köll). **Eigandi þarf að vita:** keyrir skipunina, *sér ekkert prompt*, límir lykilinn + Enter, límir hann aftur + Enter. Tveggja lína lagfæring (skrifa prompt með `process.stdout.write` áður en `muted=true`, kalla `rl.question("", …)`) er valkvæð og má bíða til næstu snertingar. Prófað var á Linux/Node 22; hegðun í Windows-console er óprófuð af mér.
- **N2. Miðnætti → PARTIAL, ekki INCONCLUSIVE.** Ef beiðni fer 23:59:59 og svarið kemur með dag N+1 er ásinn borinn saman við *beiðnisdag*: mælt `PARTIAL`, `exact_168_utc_hour_axis:false`, `utc_day_changed:true`. Prompt bað um INCONCLUSIVE; engin ný kall — rétt. Keyrið ekki nálægt 00:00 UTC; ef það gerist, túlkið sem inconclusive og ekki endurkeyra.
- **N3. `isMain` á Windows.** Skriptan keyrir `run()` aðeins ef `fileURLToPath(import.meta.url) === path.resolve(argv[1])`; ef drifstafur/hástafir í slóð eru ólík (t.d. `c:\` vs `C:\`) gæti skriptan prentað *ekkert* og hætt. Það sendir ekkert og býr ekki til marker. CC sá rétta úttakið í sínu umhverfi; ef eigandi sér engan JSON-línu-úttak: keyra úr rót repo með sömu skipun í PowerShell/cmd með réttri slóð, ekki túlka sem bilun í API.
- **N4. N1 frá prompt-review (raw varðveisla) var ekki tekið upp**; `raw_retained:false` óbreytt, sem er leyfilegt. Afleiðing: finnist summary-galli *eftir* live-svar er tilraunin töpuð (promptið segir það þegar). Prófin og mock-keyrslurnar hér ná helstu leiðum, svo áhættan er lítil.
- **N5.** `model_run`/`model_freshness` eru fastir `UNKNOWN` — rétt skv. prompt.

## Handskipun fyrir eigandann (óbreytt frá CC)

Úr rót repo, í raunverulegu terminal: `node docs/ai/tasks/ticket-513/customer-probe/fb07-probe.mjs --live --prompt-key` (lykillinn sleginn inn tvisvar, ekki í argument/skrá). Skriptan skrifar `probe-output.json` og `probe-report.md` í sömu möppu *aðeins* ef kall fór fram. Ef hann er þegar í `OPEN_METEO_API_KEY` í skelinni dugar `--live` — en `--prompt-key` er öruggara. Aðeins ein tilraun, jafnvel ef hún mistekst.

## Næsta skref

Eigandi ákveður hvort/hvenær hann keyrir. Eftir það: Ripley/CC skrá evidence (`probe-output.json`/prentuð JSON-lína) í sömu lotu og ég skrifa gagnamat í viðbót við þetta skjal (flokkun PASS/PARTIAL/FAIL, einingar og þekja fyrir vindátt/direct/diffuse). Engin þörf á annarri review-umferð fyrir scriptið sjálft.

## Ripley lokamat handoff — 2026-12-14

**PASS fyrir script/offline-afhendingu; live BLOCKED/NOT_RUN, 0/1 tilraun notuð samkvæmt CC-evidence.** Sjálfstætt endurkeyrt `node docs/ai/tasks/ticket-513/customer-probe/fb07-probe.test.mjs`: **41/41 PASS, exit0**. Engin API-/veður-/key-könnun hér. Jonesy localhost-body-timeout/PTY/nonUTC-próf eignuð honum, ekki endurkeyrð.

Ripley lagaði N1 innan samþykkts prompt-key flæðis: prompt-texti skrifaður með stdout áður en readline echo er þaggað; sjálft answer er áfram muted. Native prófin standast, en Windows-gagnvirkt innsláttarskref ekki sjálfstætt prófað hér. Fjarlægði ónauðsynleg hnitatölugildi úr CC-skýrslunni (prompt bannaði endurtekningu þar; samþykkti server-kataloginn óbreyttur). Enginn nýr review-hringur.

CURRENT → BLOCKED vegna ókeyrðrar customer-prófunar, ekki galla í scripti. Eigandi keyrir úr repo-rót: `node docs/ai/tasks/ticket-513/customer-probe/fb07-probe.mjs --live --prompt-key`, falinn lykill tvisvar. Sama einnar-tilraunar heimild; ekki endurtaka ef kall mistekst. Script skrifar sanitized probe-output.json/probe-report.md ef tilraun fór fram. Eftir keyrslu lesa þau í þessari sömu lotu og skrá gagnamat; engin þörf á nýju prompti eða lykilflutningi. Engin stage/commit/push/deploy/Drive/GitHub-aðgerð.

### Windows CLI viðbót — 2026-12-14

Eigandi sér enga framvindu. Read-only skráayfirferð fann hvorki live-marker né probe-output/report. Non-live CLI svaraði DRY_RUN/calls0 á Windows Node24. Ripley fjarlægði þekkta mögulega silent-exit ástæðu: main-path samanburður er nú case-insensitive á Windows, case-sensitive annars. Ekki staðhæft að þetta hafi verið orsök hjá eiganda. Prófað lowercase absolute path með DRY_RUN/calls0 og 41/41 offline próf PASS. Engin key/.env/provider/marker/Git aðgerð. Beðið eiganda að stöðva hugsanlegt key-input-ferli áður en hann ræsir uppfærða skipun; einnar-tilraunar marker-gátt óbreytt.

### Eiganda-CLI staðfesting og PowerShell innsláttur — 2026-12-14

Eigandi staðfesti DRY_RUN/calls0 úr repo-rót. Node falinn innsláttur var prófaður af Ripley með gervilykli í Windows-PTY (bæði prompt sáust, MATCHED, 0net); orsök hang hjá eiganda ekki sönnuð. Til að komast áfram bætti Ripley við afmörkuðum run-probe.ps1 wrapper með Read-Host -AsSecureString tvisvar, tímabundnu process-env inn í óbreytt Node --live og finally endurheimt fyrra env. Enginn key í arguments/skrá/log eða ný netleið; sama atomic1attempt marker. PowerShell parser syntax PASS; wrapper ekki keyrður með raunlykli. Eigandi keyrir sjálfur einu heimiluðu tilraunina. Engin ný provider-köll eða key-leit.

## Eiganda-evidence tilbúið fyrir gagnamat Jonesy — 2026-12-14

Ripley staðfestir tilvist probe-output.json/probe-report.md eftir að eigandi sagði „Búið að keyra“. HTTP200/calls1/168expectedUTC/offset0/14×168=2352valid/no null/invalid/missing/correct units, engin UTC-dagaskipti. JSON-samræmi sannreynt með staðbundnum assertions. Sótt21:10:40UTC; raw_retained:false. Eitt360° gildi merkt, direction ekki constant, radiation ekki all-zero. Þetta er fullnægjandi sönnun samkvæmt samþykktu sanitized-evidence umfangi, ekki endurgreining raw svars.

1/1 tilraun notuð; engin retry/auka-kall heimild. Fyrra script PASS stendur, live BLOCKED leyst. Næst Jonesy skráir gagnamat í viðbót, Ripley síðan lokamat; engin ný prompt/script-review-lota.

---

## Jonesy gagnamat (live evidence) — 2026-12-14

Hlutverk: Jonesy. Ég keyrði engin API-köll, sá engan lykil og opnaði enga `.env*`; ég las sanitized `probe-output.json`/`probe-report.md`, `run-probe.ps1`, uppfærða `fb07-probe.mjs` og `cc-report.md`, og keyrði próf/pty í sandkassa. `CURRENT.md` ósnert.

### Niðurstaða: **PASS** — byggingarlegt framboð (structural availability) vindáttar, direct- og diffuse-geislunar fyrir **FB-07 í einni sókn**

**Sannað af evidence:** HTTP 200, `calls: 1` á customer-host, tímaás nákvæmlega 168 klst. (`exact_168_utc_hour_axis`, `utc_offset_zero`, enginn UTC-dagaskipti), allar 14 breytur til staðar með 168/168 gild gildi, 0 null/invalid/missing (14×168 = **2352** — ég endurreiknaði úr JSON), og **allar einingar réttar**: `°C, %, %, m, cm, m, mm, mm, m/s, m/s, ""` fyrir grunninn og **`°`** (wind_direction_10m), **`W/m²`** (direct, diffuse). Breytulistinn og röðin í JSON er sú frysta. Geislun er ekki allt-0 og vindátt ekki föst. Eitt gildi er `360°` (`circular_360_count: 1`, ekki klippt) — væntanlegt hringjafngildi við 0°.

**Innra samræmi sem ég get athugað:** `requested_at 21:10:40,666Z` / `fetched 21:10:40,935Z` samræmast mtime marker-skrár (21:10:40,665Z) og `probe-output.json` (21:10:40,936Z) — svo evidence er afurð raunkeyrslunnar, ekki handunnið. JSON inniheldur engin hnit, engan `apikey`, engin raw gildi; `raw_retained:false`. Marker er til → 1/1 tilraun notuð, ekki endurkeyra.

**Ekki sannað (heiðarleg mörk):**

- Aðeins **einn punktur (FB-07) og ein sókn** — ekkert um hina níu, né stöðugleika yfir tíma.
- **Gæði/sannleiksgildi gildanna** (að geislun sé trúverðug, vindátt rétt o.s.frv.): evidence hefur engin gildi (by design) og „valid“ þýðir aðeins endanleg tala í leyfðu bili; engin efri mörk á geislun. PASS á byggingu, ekki á veðurnákvæmni.
- **`sunshine_duration`** var vísvitandi ekki beðin — áfram *óstaðfest* (hvorki „til“ né „ekki til“).
- **`model_run`/`model_freshness`**: `UNKNOWN`. Engin ályktun um líkanauðkenni eða ferskleika, ekkert um snjófæri/skorpu/vindflutning.
- Engin breyting á production-samningi (`HOURLY_VARIABLES` í `core.js`) er réttlætt eða gerð af þessu; það er sérinnleiðing eftir eigandaheimild.

### Yfirferð á breytingum eftir fyrri review (ég sá þær nú)

- `fb07-probe.mjs` var breytt af Ripley eftir review mitt: **þrjú hunk** — prompt-texti skrifaður með `process.stdout.write` áður en readline er þaggað (mín N1), og `isMain` ber saman slóðir hástafaónæmt á Windows (mín N3). Ég bar saman við útgáfuna sem ég prófaði (`diff`): engar aðrar breytingar. Með nýju útgáfunni: **41/41** (UTC, Tokyo), pty sýnir bæði prompt-textana en lykillinn kemur **ekki** fram (`match` og `mismatch`), `DRY_RUN`/`calls 0` án `--live`.
- `run-probe.ps1`: `Read-Host -AsSecureString` tvisvar, ber saman, setur `OPEN_METEO_API_KEY` aðeins í process-env og kallar óbreytt `node fb07-probe.mjs --live`, **`finally` endurheimtir fyrra gildi og eyðir breytum**; ekkert er prentað eða skrifað. Þessi leið gefur sömu einnar-tilraunar marker-gátt og forðast Node-readline á Windows. Samþykkt; ég keyrði hann ekki.
- Ripley hefur þegar hreinsað hnitatölur úr `cc-report.md` (rétt).

### Afleiðing fyrir #513 líkanið (tillaga, ekki heimild)

Núverandi 11-breytu samningur nær ekki yfir vindátt/direct/diffuse; evidence sýnir nú að þær eru fáanlegar og rétt einingamerktar fyrir FB-07. Ef eigandi vill nýta þær síðar: vindátt er *instant* (nota hringmeðaltal og `% 360`, aldrei venjulegt meðaltal), `direct/diffuse_radiation` eru *preceding-hour mean* (W/m²) — og engin ný birting/vísir án sérprompts. Þetta bætir ekki við GO-dómum í líkaninu af sjálfu sér.

### Heildarmat

Scriptið (PASS), eina tilraunin (PASS á byggingu) og evidence-meðhöndlun (sanitized, rekjanleg) uppfylla samþykkt prompt. Engin ný review-umferð þarf; engin eigandaákvörðun opin frá mér nema hvort/hvenær á að stækka production-samninginn eða prófa fleiri punkta (hvorugt er hluti af þessari lotu).

## Ripley lokamat customer-prófunar — 2026-12-14

**PASS fyrir þessa einu afmörkuðu FB-07 customer-prófun.** Jonesy gagnamat PASS; Ripley hafði sjálfstætt lesið sanitized JSON/report og staðfest með assertions: HTTP200, calls1, nákvæmur168UTC ás/offset0,14 breytur/2352valid, réttar einingar og0null/invalid/missing. Engin ný net-/veðurkeyrsla eða þörf á endurtekningu. Fyrri41/41 native rannsóknarpróf standa; Jonesy endurkeyrði uppfærða scriptið og yfirfór PowerShell-wrapper.

Ný sönnun: **vindátt (°), bein og dreifð geislun (W/m²)** eru byggingarlega fáanleg fyrir FB07 í þessari sókn. Hvorki geislun allt0 né vindátt föst; eitt360° gildi er hringjafngildi, ekki klippt. Ekki veðurnákvæmni/fulltrúagæði, allir10punktar, líkanauðkenni/freshness, sunshine_duration eða snjófærisstaðfesting. Raw ekki varðveitt samkvæmt heimild.

**1/1 leyfð tilraun notuð.** CURRENT → CLOSED, script/raunprófun/evidence samþykkt; engin ný review-lota. Foreldra-#513 söguleg sannprófun áfram NOT_DONE og útfærsla í app ekki heimiluð. Eigandi stjórnar commit/push/issue disposition; engin Git-/Drive-/GitHub-skrif/deployment eða ný lykil-/provider-aðgerð hér.
