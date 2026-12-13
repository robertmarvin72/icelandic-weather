# #484 customer-grid-check — Jonesy result-review (diagnostic follow-up)

## Jonesy result-review v2 — 2026-12-13

**Niðurstaða: PASS** fyrir greiningarbreytinguna og fyrir þessa einu customer-beiðni á FB-07: **customer-auth-response PASS, coverage PASS (11 × 168 = 1848 gild gildi), grid-/hæðarsamanburður COMPLETE.** **Orsök fyrra HTTP 400 er áfram óþekkt.** Veðurfulltrúagildi (hvort veðrið eigi við FB-07) er UNVERIFIED. #484 áfram PARTIAL, #507 ekki heimilað.

Þetta er **eftiráúttekt**: ég samþykkti ekki þessa breytingu né seinni sendinguna fyrirfram (sjá F1). Read-only rýni; ég sendi ekkert kall og sá hvorki lykil, CSV né hnit. Ég las `http400-diagnosis.md`, `account-log-check.md`, `customer-diagnostic-output.json`, `customer-diagnostic-sent.marker`, `customer_grid_probe.py` (breytta), `test_customer_diagnostic.py` og CURRENT.md, og keyrði offline-prófin sjálfur í einangruðu afriti (0 netköll, engin raunmerki/hnit).

### Hvað ég staðfesti
- **Úttak stemmir við skýrslu.** HTTP 200, `calls=1`, `PASS`, 168 tímar (nákvæmur UTC-gluggi, offset 0), allar 11 breytur með 168 gild gildi, 0 null/ógild/vantandi, allar einingar rétt (°C, %, %, m, cm, m, mm, mm, **m/s**, **m/s**, tóm fyrir `is_day`), engin UTC-dagaskipti, hash `8f7388a6…57400fa` jafnt í skýrslu og skrá. Grid: `<1km`; hæð: `returned_lower`, `near_bin_boundary`. Engin hnit, lykill, URL eða raw í úttaki.
- **Merkið á undan beiðni.** Diagnostic-merkið (`15:17:27.9426`) er ~1 ms á undan `requested_at_utc` (`.9439`); svar `15:17:28.16`.
- **Breytur óbreyttar frá fyrra kalli.** `params` í scriptinu (latitude/longitude/hourly/timezone/timeformat/past_days/forecast_days/einingar/apikey) eru nákvæmlega þær sömu og í 400-kallinu sem ég las; breytingin snertir aðeins greiningu, ekki beiðnina.
- **Breytingin er lítil og rétt afmörkuð.** `--diagnose-400` notar sérstakt merki/úttak (`customer-diagnostic-*`), upprunalegu `customer-probe-*` skrárnar eru ósnertar; `run()` athugar nú merki **eða** úttak áður en lykill er beðinn um; villutexti lesinn bundinn í minni og aðeins fastur flokkur vistaður (`api_key_rejected`/`subscription_or_plan_rejected`/`quota_or_rate_limit`/`request_parameter_rejected`/`unknown`), aldrei texti; `_clean_key` hafnar nú gæsalappa-umbúnum lykli.
- **Prófin standast.** Ég keyrði 4 `unittest`-próf (flokkar án endurómunar, 400 → duplicate-neitun án yfirskriftar, úttak eitt og sér blokkar fyrir lykilinnslátt, gæsalappir hafnað) og `--self-test`: allt OK, 0 netköll. CSV-greinar sjálfsprófsins sleppti ég (CSV er ekki í mínu umhverfi).
- **Reikningsathugun (`account-log-check.md`) er heiðarlega afmörkuð.** API Standard virk (19. nóv–19. des 2026, síðasti reikningur greiddur), 42.614 köll skráð, lykill skráður í Vercel fyrir All Environments (gildi ekki lesið), framleiðsla 200 á `/api/forecast` (uppruni/cache ekki staðfestur). Ekkert af þessu sannar að lykill sleginn í terminal hafi verið sá sami; skýrslan segir það sjálf.

### Frávik og athugasemdir (engin krefst leiðréttingar)
- **F1 — Seinni customer-sending var utan samþykkts þaks.** Approved prompt leyfði 1 customer-beiðni; nú hafa verið **tvær** (400, svo 200). Eigandi heimilaði greiningarkallið berum orðum og Ripley skráir það sem sérstaka beina, afmarkaða framkvæmd („not execution of the old one-call authorization“). Ég samþykki það sem skráða frávik, en heildarfjöldi customer-beiðna í #484 er 2 og skal koma fram í lokamati. `calls=1` í hvorri skrá er per-skrá, ekki samtala.
- **N1 — Orsök 400 óleyst; ekki fullyrða viðgerð.** Sama beiðni (sömu breytur, 26 mín síðar) skilaði 200, svo beiðnisniðið er ólíklegur sökudólgur. Líklegustu skýringar (óstaðfestar og ekki aðgreinanlegar): rangur/umbúinn lykill í fyrri innslætti, eða tímabundið svar hjá þjónustuaðila. Gæsalappa-höfnunin er varnarbót, ekki sönnuð lagfæring. Ripley segir þetta rétt.
- **N2 — Flokkunin hefur aldrei verið prófuð gegn raunverulegum skilaboðum.** Kallið skilaði 200, svo `classify_http_error` fékk aldrei raunverulegt villusvar; strengjalistarnir eru ágiskun og prófin nota tilbúin skilaboð. Sumt er grófara en það lítur út (t.d. `"must be"` í `request_parameter_rejected`). Flokkarnir eru túlkun, ekki rótarorsök. Engin ástæða til að útvíkka þetta nú; greiningarkvótinn er notaður.
- **N3 — Hæðarniðurstaðan er gróf.** `near_bin_boundary` felur hvort munurinn er nálægt 100 m eða 300 m og því er aðeins hægt að segja: returned hæð lægri en CSV-hæð, munur um 100 eða 300 m. Returned `elevation` er sjálfgefið 90 m DEM/downscaling-gildi og CSV-hæðin hefur óstaðfest lóðrétt datum; hvorugt er „rétt“ hæð. Ekki álykta að veðurgildi þurfi leiðréttingu eða séu nógu nákvæm.
- **N4 — Þetta staðfestir customer-hostinn fyrir eina beiðni.** Opið atriði í `docs/open-meteo-auth.md` (hvort customer-host svari `wind_speed_unit=ms` með `m/s`) er nú studd athugun fyrir `wind_speed_10m`/`wind_gusts_10m` í þessari einu beiðni; Aurora-leiðin notar annað breytuheiti (`windspeed_10m`), svo vörn #452 er ekki endanlega staðfest. Ekkert um aðra punkta, stöðugleika, líkanakeyrslu/ferskleika (UNKNOWN) eða að „best match“ komi úr sama líkani fyrir allar breytur.
- **N5 — Hreinlæti.** `__pycache__/customer_grid_probe.cpython-314.pyc` liggur í task-möppunni og scriptið hefur breyst frá samþykktri útgáfu; ganga úr skugga um að `__pycache__` sé hunsað/ekki committað (Git er í höndum eiganda). Raw-svar ekki varðveitt; hash auðkennir en gerir ekki endurspilun.
- **N6 — Skráning.** Eldra `result-review.md` (400-niðurstaðan) er sögulegt og óbreytt; þessi skrá er sú sem CURRENT vísar á.

### Hvað þetta segir og segir ekki
- **Segir:** Ein customer-beiðni fyrir FB-07 með virkum lykli skilaði gildu, heilu svari með réttum einingum og meta-gögnum; grid-staðsetning API innan <1 km frá punkti og returned hæð lægri en CSV-hæð (gróft bil). Scriptið og eins-kalls-vörnin virka áfram.
- **Segir ekki:** orsök fyrra 400, að lykill í terminal hafi verið sá sami og í Vercel, neitt um tíu punkta, nákvæmni/veðurfulltrúagæði, snjófæri, öryggi, aðkomu/lögmæti eða GO fyrir #507.

### Handoff
Ripley: skrá customer FB-07 sem PASS (tvær beiðnir alls: 400 óleyst, 200 PASS) með N1–N5; **hætta prófunum hér** (engin þriðja beiðni, merkin haldast) og fara í heildarlokamat #484 með þekktum takmörkunum (weather-leggur: einn punktur, public PASS + customer PASS; aðrir liðir óbreyttir PARTIAL). Ég hef ekkert stage/commit/push/deploy/GitHub-skrifað, ekki lokað #484 og ekki snert CURRENT.


## Ripley lokamat — 2026-12-13

**PASS. Þessi afmarkaða lota er CLOSED.** Jonesy PASS staðfest; customer-aðgangur og coverage PASS fyrir eina FB-07-beiðni, grid-/hæðarsamanburður COMPLETE. 168 UTC-tímar, 11 breytur/1848 gild gildi, engin gögn vantandi, vindur m/s. Hæðarniðurstaða áfram gróf og veðurfulltrúagildi UNVERIFIED; model-run/ferskleiki UNKNOWN.

Eigandi staðfesti eftir raunkeyrsluna að rangur lykill hefði verið sleginn inn áður. Fyrri fullyrðingar um óþekkta orsök varðveitast sem saga; uppfærð skýring er rangur lykill samkvæmt eiganda, ekki sjálfstæð endurheimt villutexta/lykils. Engin sönnuð beiðnisniðsvilla og ekki fullyrt að nýi flokkarinn eða gæsalappavörnin hafi valdið 200.

Sjálfstætt endurkeyrt nú: 4 markviss unittest-próf PASS og existing --self-test PASS, 0 netköll; git diff --check PASS. Hreinsað live-úttak hafði einnig verið lesið og teljarar staðfestir af Ripley; raw ekki varðveitt eða endurspilað. Heild customer-sendinga **2** (400, 200); fyrri public-sending 1 aðskilin. Bæði merki og niðurstöður haldast, engin þriðja customer-sending.

N5 staðfest: Python-cache-skráin er þegar Git-tracked, ekki hunsuð. Þetta er afhendingarhreinlæti, ekki blocker; ekkert git rm/stage/commit gert. Eigandi getur sleppt cache-breytingu við commit og tekið ákvörðun um afskráningu síðar.

#484 í heild er áfram PARTIAL og opinn; #507 ekki heimilað. Næsta efnislega skref er heildarlokamat #484 með fyrirliggjandi takmörkunum, ekki fleiri prófanir. Ekkert stage/commit/push/deploy/Drive/GitHub-skrif.
