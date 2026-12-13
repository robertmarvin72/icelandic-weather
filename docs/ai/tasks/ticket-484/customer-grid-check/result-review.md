# #484 customer-grid-check — Jonesy result-review

## Jonesy result-review v1 — 2026-12-13

**Niðurstaða: PASS** fyrir afhendingu CC (heiðarleg FAIL-skýrsla, virt skilyrði approved prompt) með einni orðalagsleiðréttingu (C1). **Prófunarniðurstaðan sjálf er FAIL: customer-host svaraði HTTP 400, 1/1 köll notuð.** Coverage-, grid- og hæðargreining var ekki möguleg (enginn gagnahluti kom). Customer-aðgangur er **óstaðfestur**. #484 áfram PARTIAL, #507 ekki heimilað.

Read-only rýni. Ég las `approved-prompt-v1.md`, `cc-report.md`, `customer_grid_probe.py` (í heild), `customer-probe-output.json`, `customer-probe-sent.marker` og CURRENT.md. Ég sendi ekkert kall, sá hvorki lykil, CSV né hnit og endurkeyrði ekkert.

### Hvað ég staðfesti
- **Úttak og merkiskrá í samræmi við skýrslu.** `customer-probe-output.json`: `calls=1`, `FAIL`, `http_error`, `http_status=400`, host/path án query, `raw_retained=false`; engin hnit, lykill, URL með query eða body. Merkiskráin geymir aðeins tímastimpil (`14:51:21.8697`), sem er ~1 ms *á undan* `requested_at_utc` (`.8709`) — sönnun þess að merkið var búið til áður en beiðnin fór (D1).
- **Scriptið uppfyllir D1–D4.** Lykill tvisvar í `getpass`, `isatty` + `GetPassWarning`→villa, strangt `_clean_key` án þess að afhjúpa lykil; URL smíðuð með `urlencode` og breyta eytt; merki `touch(exist_ok=False)` fyrir transport; hreint JSON skrifað í `finally`; `NoRedirect`, 30 s, 2 MiB straumþak; villa flokkuð aðeins sem flokkur+status; engin `.env`/env/arg. Offline-próf ná til 200/401/302/timeout/stærðarþaks með fölskum transport og athuga að lykill/hnit leki ekki í úttak (þetta lagar það sem ég benti á í public-review).
- **Aðeins eitt kall.** Samkvæmt skýrslu reyndi eigandi fjórum sinnum: ein BLOCKED á lykilgátt (0 köll, ekkert merki), ein raunsending (400), tvær BLOCKED á `marker_already_present`. Ég get aðeins staðfest raunsendinguna sjálfa (skrár á diski); hinar þrjár eru frásögn eiganda/CC, en þær stemma við hönnun og við að merkið sé ekki yfirskrifað.
- **Engin sjálfvirk retry, engin public-fallback, engin raw-vistun.**

### Leiðrétting (C1 — orðalag, Ripley má gera beint)
**C1 — „Resolved this round: the customer-host access question now has a concrete, real answer“ ofmetur.** Við höfum *eina neikvæða athugun með óþekktri orsök*, ekki svar. Skýrslan segir réttilega neðar að aðgangurinn sé óstaðfestur og orsök óþekkt, svo þetta stangast á. Breyta í „observed: customer request answered HTTP 400; cause unknown; access unverified“. Merkisvörnin sönnuð í endurtekinni notkun má standa.

### Athugasemdir (engin krefst leiðréttingar)
- **N1 — 400 er óvenjulegt fyrir hreina lykilvillu.** Prompt spáði 401/403. 400 bendir jafnt til rangs/óvirks lykils og til beiðnisniðs sem customer-hostinn hafnar (sömu breytur skiluðu 200 á public-host, svo breytulistinn er ólíklegri sökudólgur, en ekki útilokaður). Ég get ekki skorið úr; það er það sem gagnaleysið þýðir.
- **N2 — Að lykilgátt standist þýðir ekki að lykillinn sé réttur.** Hún athugar aðeins að tvær færslur séu eins, prentanlegar ASCII og án bils. Lykill límdur með gæsalöppum, annar token (t.d. rangt leyndarmál), eða lykill sem er óvirkur í áætluninni kemst í gegn. Fyrsta tilraun eigandans féll á gáttinni (tómt/ósamræmi/bannað tákn) sem bendir til að innsláttur sé viðkvæmur.
- **N3 — Villutextinn var ekki geymdur, svo greining er blindgata.** Það er rétt samkvæmt prompt (body gæti endurómað query), en afleiðingin er að eina kallið veitir engan flokk fram yfir „400“. Ef Ripley/eigandi heimila nýja umferð ætti hún að vista **aðeins flokk** úr föstum lista (t.d. „api-key-ógild“, „param-ógild“, „annað“) með föstum undirstrengjasamanburði, aldrei texta.
- **N4 — Ódýrari leið áður en annað kall er íhugað (án kalls frá rannsóknarferlinu).** Appið notar customer-hostinn í framleiðslu/Development samkvæmt eiganda. Vercel-function-logs fyrir `/api/forecast` (stöðukóði) og Open-Meteo-reikningurinn (áskriftarstaða, lykill virkur) svara „virkar lykillinn?“ án nýrrar sendingar. Ef framleiðsla fær 200 er vandinn tengdur því hvernig lykillinn var sleginn inn í prófinu; ef hún fær líka 400/401 er vandinn lykill/áskrift.

### Hvað þetta segir og segir ekki
- **Segir:** Ein customer-beiðni fyrir FB-07 með þessum breytum og lykli sem sleginn var inn fékk HTTP 400. Scriptið og eins-kalls-vörnin virka í raun.
- **Segir ekki:** Hvort lykillinn sé ógildur, hvort customer-hostinn svari eins og public-hostinn (einingar, 168 tímar, grid/hæð) eða hvort app-leiðir séu bilaðar. Public-PASS fyrir einn punkt stendur óbreytt og er **ekki** customer-staðfesting.

### Handoff
Ripley: laga C1; skrá FAIL (customer, 400, óþekkt orsök, 1/1) og halda #484 PARTIAL. Ekki opna annað kall sjálfvirkt; merkiskráin helst þar til eigandi tekur nýja, skráða ákvörðun. Eigandi: fara yfir N4 áður en nokkuð er heimilað. Ég hef ekkert stage/commit/push/deploy/GitHub-skrifað, ekki lokað #484 og ekki snert CURRENT.


## Ripley lokamat — 2026-12-13

**BLOCKED fyrir customer/grid/hæðarmarkmiðið; afhending CC samþykkt.** Jonesy PASS fyrir heiðarlega afhendingu er ekki PASS á customer-prófuninni. Raunúttak er FAIL/HTTP 400, calls=1; orsök og customer-aðgangur óstaðfest, coverage/grid/hæð ekki metið. C1 leiðrétt beint í cc-report.md.

Sjálfstætt staðfest sanitized JSON og tilvist merkis; markviss offline-prófun með tilbúnum hnitum/lykli og fake transport staðfesti HTTP400 → FAIL/1, endurtilraun → BLOCKED/0 og fyrra summary óbreytt. Engin raunnetköll, enginn raunlykill eða CSV lesið, raunmerki/úttak ósnert. Öll fyrri offline-próf ekki endurkeyrð; self-test gerir ráð fyrir að raunmerki sé ekki til.

Stöðva hér, engin ný rannsóknar-/review-lota sjálfvirkt. Merki helst. Einfaldasta næsta ákvörðun eiganda er að athuga fyrirliggjandi stöðu í Open-Meteo-reikningi eða fyrirliggjandi app-logs, áður en nýtt kall er heimilað. Slík athugun hefur ekki verið framkvæmd hér og 200 í appi myndi ekki eitt og sér sanna orsök þessarar 400-villu. #484 áfram PARTIAL; #507 ekki heimilað. Ekkert stage/commit/push/deploy/Drive/GitHub-skrif.
