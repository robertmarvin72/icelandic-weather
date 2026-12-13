# #484 weather-single-point — Jonesy result-review (public-host evaluation)

## Jonesy result-review v3 — 2026-12-12

**Niðurstaða: PASS** fyrir þessa einu afmörkuðu public-host tæknilegu prófun á FB-07 (11 hourly breytur, 168 UTC-tímar, 1848 gildi). **Ekki** PASS fyrir customer-aðgang, aðrar staðsetningar, nákvæmni, landfræðilega réttmæti eða #507. #484 áfram PARTIAL, #507 ekki heimilað.

Read-only rýni. Ég las `public_probe.py` (í heild), `public-evaluation-report.md` og CURRENT.md, og sannreyndi skilmála Open-Meteo. Ég sendi **ekkert** veðurkall, sá hvorki CSV né hnit og endurkeyrði ekkert; skýrslan er því sjálfsskýrsla Ripley sem ég get ekki endurkeyrt (raw ekki varðveitt, ekkert annað kall leyft).

### Script — rýni
Scriptið stenst það sem prompt v1/v2 krafðist fyrir prófunina, að því undanskildu að hostinn er annar (sjá „Frávik“):
- **Eitt kall, engin endurtilraun.** `calls=1` er sett áður en beiðni er send; engin retry-/batch-lykkja; `--live` þarf skýrt; sjálfgefið dry-run (0 köll).
- **Engin redirect-fylgd.** `NoRedirect` skilar `None`, svo 3xx verður `HTTPError` og flokkast `http_error` (lykillinn á ekki við; enginn lykill notaður).
- **2 MiB þak með straumlestri**, 30 s timeout, sjálfgefin TLS-sannprófun.
- **Enginn leki.** Úttak er JSON með flokkum/teljurum; `host_path` án query; villur prentaðar sem flokkur, aldrei `str(e)`/URL/hnit; engin skráarskrif; ekkert hardcode á hnitum (aðeins hash staðfest inntak `points.csv`, öryggislesið með `csv`-einingu, ID-sett og FB-07 sannreynd, hnit áfram aðeins í minni).
- **Greining rétt miðað við D4.** `analyze` krefst nákvæmlega jafns tímalista (168, röðuð, einstök, UTC-byrjun = dagur −4), `utc_offset_seconds==0`, allar 11 breytur til, **eining jöfn væntingu** (þ.m.t. tóm eining fyrir `is_day`), fjöldi = gild = 168, engin gildi utan marka; null→aldrei núll; allt-null breyta getur aldrei orðið PASS. Mörkin (cloud 0–100, is_day 0/1, ekki neikvæð úrkoma/snjódýpt/vindur/skyggni, hiti má vera neikvæður) eru í samræmi við prompt.
- **`sunshine_duration` útilokuð fyrirfram** (breytulistinn hefur 11 breytur, 1848 = 11×168). Samræmist G1 og því sem ég fann sjálfur í docs (aðeins 15-mín/daily, ekki hourly).
- **Tölulegt samræmi.** Gluggi 2026-12-08 00:00 → 2026-12-14 23:00 UTC = 7 dagar = 168; beiðni 23:30:49 og svar 23:30:49 → engin UTC-dagaskipti (sú hætta var raunveruleg því beiðnin var 29 mín fyrir miðnætti); 11×168 = 1848.

### Skýrsla — rýni
Skýrslan er heiðarleg og afmarkar sig vel: raw ekki varðveitt og hash „auðkennir en gerir ekki endurkeyranlegt“; engin hnit/veðurgildi; customer-host ekki prófaður; fyrri stöðvun automatic review fyrir sendingu skráð (0 kalla þá), síðan skýrt eigandasamþykki fyrir þessari einu miðlun; frávik frá CC-ferli og customer-only v2 viðurkennt („execution-role/host override“, ekki sagt að ég hafi samþykkt scriptið). Heildarfjöldi lifandi beiðna 1, rétt skráður.

### Frávik og athugasemdir (engin krefst leiðréttingar)
- **F1 — Ég samþykkti ekki þetta script né public-hostinn fyrirfram.** Jonesy-APPROVED var fyrir customer-only v1/v2. Þessi review er því eftiráúttekt á einni óendurtakanlegri keyrslu, ekki endursamþykki. Ég get ekki staðfest að keyrslan hafi verið nákvæmlega þetta script (skráin í möppunni er 8289 B; ég las hana en sé ekki keyrsluskrá).
- **N1 — Skilmálar: stoðin er „evaluation and prototyping“, einu sinni.** Ég opnaði skilmálana (lesið 2026-12-12). Pricing: „Use the free tier for evaluation and prototyping.“ Terms: „You may only use the free API services for non-commercial purposes.“ með „Undisclosed research at commercial entities.“ talið sem *viðskiptalegt*. Ef appið er með áskriftir/auglýsingar er rannsóknarnotkun á public-hostinum því á gráu svæði nema skilið sem prófun/prototyping. Ein beiðni undir þeirri pricing-setningu er verjandi; endurtekin eða stækkuð public-notkun (10 punktar, rannsóknarbunki, sjálfvirkt) er það ekki án nýrrar ákvörðunar eiganda. Ripley skráir þetta rétt („ekki heimild fyrir framleiðslunotkun“); ég undirstrika að það má ekki verða sjálfgefin leið framhjá customer-lyklinum.
- **N2 — Customer-hegðun enn óstaðfest.** Það sem þetta sýnir (einingar `m/s`, `°C`, tóm `is_day`-eining, öll 11 breyta með 168 gildi) gildir um public-hostinn. `docs/open-meteo-auth.md` skráir enn óstaðfest hvort customer-hostinn svari eins (m.a. `wind_speed_unit=ms` → `m/s` fyrir #452-vörð Aurora-leiðarinnar). Ekki álykta það úr þessari keyrslu.
- **N3 — Grid-athugun lítið upplýsandi.** `grid_location_differs_from_input` er nánast alltaf `true` því API skilar námunduðum/grid-hnitum; skýrslan segir réttilega að stærð fráviks og hæðarsamsvörun hafi **ekki** verið metin og enginn spatial PASS er fullyrtur. Fyrir veðurfulltrúa-fullyrðingu (er þetta nógu nálægt FB-07?) þarf síðar mælda, afmarkaða athugun með samþykktu birtingarformi (t.d. gróft bil).
- **N4 — Sannprófun er sjálfsskýrsla.** Offline-prófin (`--self-test`) prófa `analyze`, `NoRedirect` og stærðarþak, en ekki `run()` með innsprautuðu 200/302/500-svari; lifandi leiðin var aðeins sönnuð af sjálfri keyrslunni. Það nægir fyrir eina kallið, en vægi niðurstöðunnar er „eitt svar tókst“, ekki „scriptið er prófað fyrir endurnotkun“.
- **N5 — Valfrjáls bæting (ekki krafa).** Vista hreinsaða JSON-úttak scriptsins (án hnita/gilda: teljarar, unit-flokkar, hash) sem `public-probe-output.json` svo úttakið sé endurskoðanlegt. Raunhæft aðeins ef Ripley á það enn; ekki keyra aftur til þess.
- **N6 — CURRENT bendir enn á `result-review-resume.md` og `cc-report-resume.md`.** Þetta er rétt sögulega (customer-v2 BLOCKED), en nýja review-skráin þarf slóð í CURRENT (Ripley sér um það).

### Hvað þessi PASS segir og segir ekki
- **Segir:** Á public-hostinum skilaði ein beiðni fyrir FB-07 HTTP 200, gildu JSON, nákvæmum 168 UTC-tímum, 11 breytum með væntum einingum og engum null/ógildum/vantandi gildum, fyrir núverandi líkanaval (best match, land-cell). Fyrri tímar eru líkanasaga, ekki mælingar; framtíð er spá.
- **Segir ekki:** neitt um customer-host/lykil, aðra punkta, stöðugleika, líkanakeyrslu/ferskleika (UNKNOWN), mælinákvæmni, snjófæri, öryggi, lögmæti eða aðkomuleiðir; ekkert GO fyrir #507; engin lokun #484.

### Handoff
Ripley: skrá PASS (public, ein beiðni) með N1–N3 sem takmörkunum; **ekki** opna annað veðurkall eða 10-punkta lotu sjálfkrafa; customer-prófun bíður þess að lykill sé í ferli CC (sjá result-review-resume). Eigandi ákveður hvort og hvernig næsta skref (customer-staðfesting eða afmörkuð grid-athugun) fer fram. Ég hef ekkert stage/commit/push/deploy/GitHub-skrifað, ekki lokað #484 og ekki snert CURRENT.


## Ripley — lokaskráning eftir Jonesy-review, 2026-12-12

**PASS fyrir eina afmarkaða public-host prófun á FB-07.** Jonesy PASS staðfest á disknum. Þetta er lokaskráning framkvæmdaraðila eftir óháða kóðarýni Jonesy, ekki ný sjálfstæð endurkeyrsla á upstream-svari.

Endurlas review/skýrslu og endurkeyrði aðeins `public_probe.py --self-test`: PASS, 0 network calls. git diff --check stenst. Ekkert nýtt veðurkall sent. Raunútkomutölur eru áfram frá upprunalegu einu keyrslunni: HTTP 200, 168 UTC-tímamerki, 11 breytur og 1848 gild gildi, engin null/missing/invalid. Raw-svar ekki varðveitt og ekki hægt að endurspila þá sannprófun óháð; sjálfpróf er ekki staðgengill fyrir það.

N1–N4 varðveitt sem takmarkanir: public evaluation er ekki customer-host staðfesting eða varanleg framleiðsluheimild; hvorki grid-fjarlægð/hæðarsamsvörun né veðurfulltrúa-gildi staðfest; model-run/ferskleiki UNKNOWN; script ekki vottað fyrir endurtekna almenna notkun. Engin ástæða til fleiri prófa/kalla til að afgreiða þessa afmörkuðu lotu. N5 er valfrjáls, ekki ný keyrsluheimild. N6 afgreitt með réttri report/review-slóð í CURRENT; v1/v2 og fyrri customer BLOCKED-afhendingar varðveittar.

CURRENT CLOSED fyrir public-evaluation. #484 áfram PARTIAL/opinn og #507 ekki heimilað. Eigandi ákveður næsta umfang; ekkert sjálfvirkt customer-/grid-/10-punkta verkefni hafið. Ekkert stage/commit/push/deploy/Drive/GitHub-skrif.
