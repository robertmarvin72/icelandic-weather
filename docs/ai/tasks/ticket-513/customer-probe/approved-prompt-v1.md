# #513 — ein afmörkuð customer-prófun á FB-07

## Samþykkt keyrsluprompt v1 — 2026-12-14

**Jonesy APPROVED umferð 1 án skilyrða. Keyra aðeins með CURRENT READY_FOR_CC og vísun hingað.** Eigandi: „Já, undirbúðu prompt fyrir eina afmarkaða customer-prófun á FB-07 með fyrirfram ákveðnum breytulista fyrir Jonesy-review.“ Fyrri offline rannsókn CLOSED/PASS, 22 native-node próf; ný lota undir sama miða með aðskildum skjölum. Markmið: sannreyna eins punkts gagnaframboð/einingar/þekju fyrir viðbótarbreytur, ekki snjófæri, nákvæmni líkans, sögulegt backtesting eða opinbera viðbót í appi.

### Lesa fyrst

AGENTS/CLAUDE, docs/ai/README/CURRENT; ticket-513 interpretation-model-v0.1/research-report/test-results/result-review-fixes; #484 customer-grid-check/customer_grid_probe.py og test_customer_diagnostic.py sem fyrirmynd (ekki keyra gamla scriptið); docs/open-meteo-auth.md og api/_lib/openMeteoAuth.js; current server points.js (aðeins FB07 val). Fyrri rangur lykill olli400 skv.eiganda, síðar200; ekki hefja almenna lykla-/reikningsgreiningu. Fyrri markerar/kvótar óbreyttir.

### Fyrirfram fryst beiðni: 14 hourly breytur, einn punktur

Host/path **https://customer-api.open-meteo.com/v1/forecast**, GET; aldrei public-host eða production-api. FB-07 latitude/longitude lesin úr samþykkta server-katalognum og staðfest ID, finite/range; engin hnit hardcoded í probe/test/skýrslu. Python má lesa id/lat/lon úr skýrt afmörkuðu samþykktu inntaki eða einfaldast nota lítið Node-script sem importar dependency-free points.js; velja einfaldasta núverandi mynstur og prófa með native runtime. Ekki exec/eval/regex-þýða JS points-kóða í Python.

**hourly, nákvæm röð og listi (engin adaptive breyting):**
```
temperature_2m,cloud_cover,cloud_cover_low,visibility,snowfall,snow_depth,rain,precipitation,wind_speed_10m,wind_gusts_10m,is_day,wind_direction_10m,direct_radiation,diffuse_radiation
```

Föst params: past_days=4, forecast_days=3, timezone=GMT, timeformat=iso8601, temperature_unit=celsius, wind_speed_unit=ms, precipitation_unit=mm; apikey aðeins server/process-memory. Engin model override/elevation override/cell_selection tilraun, sama best-match/default og appið. Einn punktur, ekki fylki af punktum.

**sunshine_duration er ekki umbeðin í þessari lotu.** Nafnið er í hourly Additional-lista en skýr hourly semantics er óstaðfest í fyrri rannsókn; þessi prófun beinist að þremur skjalfestum viðbótum. Ekki álykta unavailable á sunshine út frá því að hún er sleppt. Ekki skipta listanum eftir400 eða bæta við optional param. Ripley endurlas https://open-meteo.com/en/docs 2026-12-14: Hourly Parameter Definition merkir vindátt instant °, direct/diffuse preceding-hour mean W/m². CC les sama kafla read-only áður en keyrsla; ef ósamræmi við þetta fasta plan → STOP fyrir live, ekki velja nýjan lista. Dokumentlestur er ekki veðurkall.

### Heimild og einnar-tilraunar mörk

Útgefið approved-prompt eftir Jonesy-review heimilar **mest eina raunverulega customer HTTP-tilraun alls fyrir FB07 í þessari lotu**, eftir offline tests. 400/401/403/429/5xx/timeout/invalidJSON eða script-galli eyðir tilrauninni; enginn retry/redirect/fallback/healthcheck eða annað punktakall. Ekki kalla núverandi production-endpoint til að athuga lykil, það getur kallað tvo punkta.

Setja explicit --live gátt; án hennar engin netleið. Nota lítinn atomic attempt-marker í nýrri git-hunsaðri `.local-artifacts/ticket-513/customer-probe/` slóð, skrifa fyrir sendingu (eftir input/key preflight); existing marker → 0net. Marker inniheldur aðeins attempt/sent timestamp, ekki key/hnit; ekki reset/endurnýta eldri #484/#507 markers. Unit-próf nota tempdir/synthetic state, aldrei alvöru marker. Ein script keyrsla/ferli; ekki nýtt kvótakerfi.

Fyrirliggjandi OPEN_METEO_API_KEY úr process aðeins. Má kanna bool hvort nonblank (aldrei gildi/lengd/prefix). Vantar hann hjá CC → **0 köll, BLOCKED execution**, skila prófuðu scripti og einni einfaldri handvirkri skipun fyrir eiganda, ekki bæta .env/key-handoff kerfi við. Sem hluti af þessari afmörkuðu prófun má handvirka scriptið bjóða **--prompt-key** með földu innslætti sem eigandi keyrir sjálfur; enginn lykill í command-arguments, disk/chat eða logs, enginn sjálfvirkur user-prompt í ómannuðu CC-ferli. Hvorki --prompt-key né breyting umhverfis breytir samtals1 tilraunar mörkum. Ekki setja lykil í nýjar env-skrár eða lesa Vercel-reikning/vafra.

### Minnsta rannsóknarscriptið og hreinsað evidence

Aðeins undir customer-probe/ (eitt script + eitt tests-script ef þarf), án nýrra dependencies/appbreytinga. Endurnýta litla hreina validation/UTC helpers þar sem native-runtime getur lesið þá; ekki byggja almennt probe-framework eða nýja .env loader. Ekkert network við import/offline-próf. Timeout sem nær yfir fetch OG body-lestur (t.d.30s), max body2MiB, enginn redirect/retry. Error output aðeins stöðugur sanitized flokkur/status, engin raw error.message/stack/HTTPbody/requestURL/key/coords. Afla svars í minni, ekki vista raw response eða screenshot.

Sanitized evidence `probe-output.json` + stutt `probe-report.md`:
- point_id FB07, host_path án query, frozen breytulisti, calls0/1, mode, requestedAt/fetchedAt UTC, HTTPstatus, responseSHA256 ef body fékkst, raw_retained:false.
- 168 klst. væntur ás: fjórir heilir fyrriUTC-dagar +sóknardagur+næstu2. Samfelldir/einstakir klst. (3600s), UTCoffset=0, löglegar dagsetningar. Samanburður við fyrirfram reiknaðan expected-day; skrá requested/fetched UTC day og fail-closed/INCONCLUSIVE ef miðnætti veldur ósamræmi, **ekki nýtt kall**. Ná ekki nýrri 96h-for-any-T fullyrðingu.
- Per breyta present/count/valid/null/invalid/missing_slots/actualUnit/unit_ok/coverage. Full matrix14×168=2352 gildi. Engin coercion/zero-fill; boolean er ekki numeric nema binary input er numeric0/1; forecast-model data ekki observations.
- Units: °C, %/% , m visibility, cm snowfall, m snow_depth, mm rain/precipitation, m/s speed/gust, empty string is_day, **° direction**, **W/m² direct/diffuse**. Staðfesta rétta actual unit nákvæmlega; merkja ekki PASS á grundvelli breytuheitis.
- Ranges: finite numbers; cloud0..100, is_day integer0/1, direction0..360 (360 flagga/útskýra hringjafngildi, ekki klippa), aðrar non-temp>=0. Radiation unit/temporal evidence úr docs, ekki halda því fram að0 á nóttu sé missing. Temperature neikvæður heimill. Óvænt negative radiation flagga sem mismatch, ekki sjálfvirkt laga.
- **Data verdict:** PASS ef200/exactaxis/2352 valid/no missing/correctunits/ranges. Annars PARTIAL fyrir usable subset/gaps eða FAIL fyrir transport/invalid axis/body (nákvæm flokkun í report). Mikilvægt: HTTP200 eitt er ekki PASS; 168 gildar0 radiation sannar structural framboð en ekki sannleiksgæði/geislunarhæfi. Evidence styrkir aðeins einn punkt/sókn, ekki alla10/best-match model identity/freshness/veðurfulltrúagæði eða snjófæri. model_run/freshness UNKNOWN nema bein metadata sanni annað.

### Prófa áður en ein tilraun er notuð

Native Node/Python, exact command/exit. Mockað fetch með synthetic coordinates/key/body: heill14var168axis, missingvar/null/boolean/string/NaN/wrongunit, missing/duplicate/nonhour/invaliddate/offset, 4xx/5xx/invalidJSON, timeout/bodylimit/redirect,no key/no --live/existing marker → rétt höfnun/sanitization/0 auka calls. Prófa1call max líka við error; á engum próftíma alvöru host eða marker. Nota lítil parametrísk tests, ekki appfullsuite. Ef parser/script galli finnst eftirlive má laga offline, **ekki endurtaka netkall**; ekki fabricatea endurkeyrslu frá óvarðveittu raw svari.

### Afhending, niðurstöðutúlkun og STOP

`cc-report.md` stutt: lesnarheimildir, fixedlist, tests/nativecommands, callcount/marker state og hvað er raunsannað vs óprófað. `probe-report.md` og sanitized JSON aðeins ef raunpróf fór fram; ef0calls skrá BLOCKED/not-run ástæðu og owner command án key, ekki setja fake-result-json. Ekki krefjast mannlegrar lykiluppsetningar sem nýrrar review-lotu. Hafi eigandi keyrt síðar skrá hans evidence í sömu lotu, ekki álykta úr screenshot án teljara.

Fyrri research-report/model/test-results óbreytt; bæta síðar viðvísi á probe evidence eftir review, ekki yfirskrifa fyrri NOT_RUN sem saga. Sögulegt backtesting áfram óframkvæmt. Engin viðbót við production-gagnasamning eða túlkunarvísa við PASS; eigandi heimilar sérinnleiðingu síðar.

CC fylgir CURRENT READY_FOR_CC→CC_IN_PROGRESS→skrifar cc-report→CC_COMPLETE; Jonesy á result-review, Ripley lokamat. Engin stage/commit/push/deploy/GitHub/Drive/outreach, ný dependencia/schema, key/.env-leit, rawGPS/ele/body birting. STOP eftir1tilraun eða preflight-hindrun; skila heiðarlegri niðurstöðu og hætta. Ekki reyna fleiribreytur/punkta/provider eða leysa áskrift/reikningsmál sjálfkrafa.

## Skýringar N1–N5 eftir Jonesy samþykki

- **Varðveisla óbreytt:** raw_retained:false; ekki vista raw eða afskræmt heildarveðursvar, heldur aðeins skilgreint sanitized evidence. N1 um einkageymslu er valkvæð eigandaákvörðun sem hefur ekki verið gefin; hún er ekki tekin inn í þetta prompt. Ekki biðja aftur áður en heimilaða prófunin er undirbúin/keyrð. Eftir-live parser-galli veitir enga retry-heimild.
- Heildarfrestur skal vera raunverulega afmarkaður yfir header+body, ekki bara per-socket30s. Native Node AbortController sem lifir gegnum body/stream er einfaldur valkostur; Python má nota raunverulegt heildardeadline. Prófa hægan/hangandi body-lestur sérstaklega, ekki aðeins connect timeout. 2MiB cap stendur.
- Ef Python notar Node til að lesa FB07: gera það áður en lykill er lesinn, capture aðeins id/lat/lon í minni; hvorki prenta subprocess-output né fella það/stdout/stderr í villuboð. Node-only probe er líka heimilt ef faldi owner-inputið er rétt útfært án nýrrar dependency. Eitt native-runtime script fremur en óþörf brú þegar það sparar vinnu.
- Skila per-variable samantektarflöggum `all_zero_radiation` (direct/diffuse) og `constant_direction` þegar við á. Þau eru athugunarflögg, ekki sjálfvirkt FAIL; PASS er aðeins structural/coverage/units innan staðfests scopes, ekki meteorological representativeness. Engin raw gildi í flaggaúttaki.
- Ekki bæta14 breytum í production core. Probe hefur eigið fast request/validation-plan; núverandi hreina UTC-helper má endurnýta með native-runtime prófi. Engar breytingar utan customer-probe/ aðrar en CURRENT-lifecycle og private marker í tilgreindri ignored slóð.
- CC á cc-report/probe report; Jonesy á result-review. Ef execution BLOCKED vegna process-key er script/tests samt afhent með owner-command; ekkert false data PASS og engin ný sjálfvirk lykla-/review-hringrás.
