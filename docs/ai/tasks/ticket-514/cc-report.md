# #514 — cc-report.md (snjókomusummur með gagnaþekju)

Framkvæmt samkvæmt `approved-prompt-v1.md` (Jonesy APPROVED án skilyrða). **Client-only breyting: engin ný API/köll, ekkert breytt í hook/state/cache/server/points/auth/gating/scoring.**

## Lesnar heimildir (fyrir skriftu)

- `AGENTS.md`/`CLAUDE.md`, `docs/ai/README.md`, `docs/ai/CURRENT.md`.
- `docs/ai/tasks/ticket-513/interpretation-model-v0.1.md`, `result-review-fixes.md` (lokamat: GO fyrir líkanreiknaðar snjókomusummur MEÐ raunþekju og sögu/spá-aðgreiningu, EKKI púðurmat — nákvæmlega umfang þessa tiketts).
- `docs/ai/tasks/ticket-513/research/interpretation-model.mjs`/`.test.mjs` — lesið sem **dæmi um index-clip-villuna (C1) sem ekki má endurtaka**, ALDREI flutt inn í client-kóða.
- `src/pages/FjallabakResearch.jsx`/`.test.jsx`, `src/hooks/useFjallabakResearch.js`, `src/lib/fjallabakResearchPresentation.js`, `src/lib/fjallabakUtcTime.js`, `src/i18n/translations.fjallabakResearch.js`, `api/_lib/fjallabakResearch/core.js` (read-only — staðfestir `status.hourly.snowfall`/`hourlyUnits.snowfall`/`fetchedAt` samninginn og að ógild/einingarangsvör gildi eru ÞEGAR möskuð í `null` af server áður en client sér þau; client-helperinn endurtekur samt sína eigin gildis-/einingaskoðun sem varnarlag, sama varnarstíll og #513-leiðréttingin).
- `docs/ai/tasks/ticket-512/evidence/browser/browser-check.mjs` — endurnýtt mynstur fyrir nýja browser-athugun, ekki nýtt framework.

## Nýjar/breyttar skrár

- **`src/lib/fjallabakSnowfall.js`** (nýtt) — hreinn, dependency-laus helper. `snowfallWindowSummary({times,values,unit,endTimeIso,windowHours})`: tímamerkja-undirstaða (ekki array-index), vænt endingartímamerki `T-(H-1)h…T`, `expectedHours` er ALLTAF hið sannlega umbeðna gluggastærð (aldrei afleitt úr fjölda tiltækra raufa — forðast #513's C1-villuflokk beinlínis). Ás staðfestur stranglega (`buildHourIndex`): sérhver tímamerking verður að þáttast, vera á heilli klukkustund, vaxandi, einstök — annars er ÖLL summan `unknown` með `reason`. Rangt/vantandi eining → `unknown`, aldrei cm-fullyrðing. Aðeins `Number.isFinite(v) && v>=0` telst gilt — boolean/strengur/NaN/Infinity/neikvætt/null/undefined aldrei talið, aldrei sem 0. Einfalt vantandi-klst.-gat í annars gildri röð → `partial`, `sumCm:null` (ekkert skáldað hlutsummutal). `snowfallSourceContext({fetchedAtIso,endTimeIso})`: gagnauppruna-flagg eingöngu (aldrei forecast-nákvæmni), `containsForecast` miðast við "síðustu heilu UTC-klst. við fetchedAt" (gólfað), staðfest nákvæmlega á 11:59:59/12:00:01-mörkunum (N3). `buildPointSnowfallSummary` setur saman öll fjögur gluggana + uppruna fyrir einn punkt. `classifySnowfallSumForDisplay` (N1): `0<sumCm<0.05` → merkt `tiny`, aldrei birt sem villandi „0,0 cm"; raun-0 er EKKI tiny.
- **`src/lib/fjallabakSnowfall.test.js`** (nýtt) — 26 Vitest-próf: öll fjögur gluggastærðir full summa, nákvæm vinstri/hægri-brún, UTC-dagamörk + Z-viðskeyti vs númer-offset jafngildi, T í framtíð (ekkert skáldað „næst"), **T nálægt upphafi með 96h glugga og aðeins 11 tiltækum → partial, `expectedHours:96`** (bein C1-regression-staðfesting), boolean/strengur/NaN/Infinity/neikvætt/null/undefined allt útilokað án þvingunar, raun-0 er gilt og full-núll-gluggi er leyfilegur, tvítekin/ólöglegt-tímabil/off-hour/non-monotonic tímaás → öll `unknown`/`ambiguous_time_axis`, off-hour T sjálft → `unknown`/`invalid_end_time`, rangt/vantandi eining → `unknown`/`unit_mismatch`, einfalt vantandi-klst.-gat → `partial` með réttum rauntölum, algjörlega vantandi gögn → `unknown` án hruns, N3-mörkin (11:59:59/12:00:01) nákvæmlega, N1-tiny-positive/raun-0/0.05-mörk.
- **`src/i18n/translations.fjallabakResearch.js`** — 10 nýir lyklar í bæði `en`/`is` (ekkert hardcode-að í íhlut): `fjallabakResearchViewSnowfallTotals`, `fjallabakResearchSnowfallIntro`, `fjallabakResearchSnowfallContainsForecast`, `fjallabakResearchSnowfallSourceUnknown`, `fjallabakResearchSnowfallWindowLabel`, `fjallabakResearchSnowfallCoverageSuffix`, `fjallabakResearchSnowfallPartial`, `fjallabakResearchSnowfallUnknown`, `fjallabakResearchSnowfallTinyPositive`, `fjallabakResearchSnowfallLimitation`.
- **`src/pages/FjallabakResearch.jsx`** — ný `SnowfallCell`/`snowfallSourceNoteText`/`SnowfallTotalsTable` innri íhlutir (endurnýta núverandi `columnHeader`/`PointStatusNote`/rowSpan-nótu-mynstur úr `ComparisonTable` fyrir samræmi) + ein ný `snowfallOpen` state-breyta + einn nýr `<Disclosure>` beint eftir `ComparisonTable` og fyrir hitaferla-titilinn, lokaður sjálfgefið, enginn nýr route/toggle utan þess. Fjórar raðir (24/48/72/96h), skýrir A/B/ID hausar (sama `columnHeader` og núverandi samanburðartafla, þ.m.t. `areaUnverified`-fyrirvari), cm við gildi. Loading/error/key_missing/án `ok` → sama `PointStatusNote` og núverandi (aldrei gömul summa undir nýju ID — gatt á `statusA?.status==="ok"`/`statusB?.status==="ok"` nákvæmlega eins og núverandi `ComparisonTable`'s `aOk`/`bOk`). **Engin breyting á `useFjallabakResearch.js`, `fjallabakResearchPresentation.js`, `fjallabakUtcTime.js` eða neinu server/API/hook/cache-skrá.**
- **`src/pages/FjallabakResearch.test.jsx`** — 7 ný próf (+ 0 breyting á núverandi 30, öll áfram PASS): lokað sjálfgefið + opna sýnir nákvæmlega 4 raðir + opna/loka sendir 0 auka-fetch; full-summa+þekja fyrir `ok`-punkt ásamt EINNI (ekki fjórfaldri) stöðunótu fyrir `key_missing`-punkt + takmörkunartexti + enskt tungumál; að stíga tímarennu uppfærir báðar súlur og sendir samt 0 auka-fetch; A/B-skipti heldur réttum summum undir réttum nýjum hausum (ekki víxlað/staðnað); `partial` (vantandi-klst.-gat) og `unknown` (röng eining) raðir samtímis með réttum rauntölum, aldrei „NaN"; „Eldri gögn"-staða og snjókomusummur virka saman án villu; villu-staða punkts sýnir venjulega villunótu, aldrei summu undir nýju ID.

## Prófun

```
$ npx vitest run src/lib/fjallabakSnowfall.test.js
26/26 PASS

$ npx vitest run src/pages/FjallabakResearch.test.jsx
37/37 PASS (30 núverandi óbreytt + 7 ný)
```

**N5 — UTC + a.m.k. ein non-UTC TZ (per-command, ekki varanleg kerfisbreyting):**
```
$ TZ="America/New_York" npx vitest run src/pages/FjallabakResearch.test.jsx src/lib/fjallabakSnowfall.test.js src/lib/fjallabakResearchPresentation.test.js src/lib/fjallabakUtcTime.test.js
4 files, 100/100 PASS

$ npx vitest run <sömu skrár> (sjálfgefið TZ)
4 files, 100/100 PASS
$ echo "TZ=$TZ"   → tómt strax á eftir, staðfestir engin varanleg breyting
```

`npm run lint`: hreint. `npm run build`: tókst (D4-aðferð endurnotuð):
- `grep -l "fjallabakResearchViewSnowfallTotals\|ambiguous_time_axis" dist/assets/*.js` → fannst aðeins í `FjallabakResearch-*.js` (executable research-chunk) fyrir `ambiguous_time_axis` (raunverulegur keyrslukóði); `fjallabakResearchViewSnowfallTotals` (hrein i18n-strengsstaðreynd) fannst EINNIG í `index-*.js`-aðalbúnti — staðfest **FORGAMALT** (sama staðan fyrir `fjallabakResearchViewHourlyData`, þegar skjalfest sem C1-takmörkun í #507's `cc-report-time-fix.md`: öll Fjallabak-þýðingaskjalstrengir fara nú þegar inn í aðalbúnt óháð route-lazy-loading). Ekkert NÝTT lekur: keyranlegi helper-kóðinn sjálfur (`ambiguous_time_axis`/`snowfallWindowSummary` o.fl.) er ALDREI í aðalbúnti, aðeins í research-chunk-inu.
- Full `npm test`/raunveðurpróf EKKI endurkeyrð — í samræmi við promptsins eigin undanþágu ("engin app/src/api/dev-skrá nema þessi afmarkaði listi breytist").

## Browser-sönnun (létt synthetic, #512-mynstur endurnotað)

`docs/ai/tasks/ticket-514/evidence/browser/browser-check.mjs` keyrt gegn `npx vite preview --port 5190` (staðfest laust fyrir ræsingu, stöðvað með réttu Windows-PID á eftir via `taskkill`, staðfest `netstat` hreint fyrir og eftir; eigandans eigin dev-ferli á 5173 ósnert allan tímann). Öll gögn algjörlega tilbúin (synthetic 2-punkta katalog, engin raunhnit), `/api/fjallabak-research` stubbað gegnum `context.route` ÁÐUR en `page.goto`, OSM-flísar aborted — **ekkert raunverulegt netkall, enginn lykill, engin `.env`-lesning**.

```
PASS [a-phone-is-light] production build serves the page (DEV=false)
PASS [a-phone-is-light] disclosure is closed by default
PASS [a-phone-is-light] four window rows (24/48/72/96h) visible
PASS [a-phone-is-light] a full value shows cm + coverage count
PASS [a-phone-is-light] N1: the tiny-positive point shows the '<0,1 cm' label, never a misleading 0,0 cm
PASS [a-phone-is-light] the short limitation note is visible
PASS [a-phone-is-light] no horizontal page overflow on phone with the disclosure open
PASS [a-phone-is-light] opening the disclosure made exactly 0 extra requests
PASS [b-desktop-en-dark] English copy renders
PASS [b-desktop-en-dark] English four window rows (24h/48h/72h/96h) visible
PASS [b-desktop-en-dark] N1 English tiny-positive label visible
PASS [b-desktop-en-dark] English limitation note visible
PASS [b-desktop-en-dark] no horizontal page overflow on desktop with the disclosure open
PASS [b-desktop-en-dark] stepping the time slider while the disclosure is open sends 0 extra requests

14/14 checks passed.
```

Skjáskot: `a-phone-is-light-snowfall-open.png`, `b-desktop-en-dark-snowfall-open.png` (sama möppu).

## Þekja/forecast-regla — staðfest hegðun

- `expectedHours` er alltaf hin sannlega umbeðna gluggastærð, aldrei fjöldi tiltækra raufa (C1-forðun beinlínis prófuð, sjá "T nálægt upphafi"-prófið að ofan).
- `containsForecast` er gagnauppruna-flagg eingöngu, sýnt EINU SINNI per punkt (ekki fjórfalt), aldrei forecast-nákvæmni-fullyrðing; `fetchedAt` vantandi/ógilt → `sourceKnown:false` → „Gagnauppruni óstaðfestur", aldrei fölsk „aðeins saga"-fullyrðing.
- `sumCm` er `null` nema `status==="full"` — ENGINN skáldaður hlutsummutal fyrir `partial`.
- Rangt/vantandi eining → `unknown`, aldrei cm-tala.
- Allt reiknað af raw cm án millinámundunar; aðeins framsetningarlagið (`classifySnowfallSumForDisplay`) rúnnar í 1 aukastaf fyrir birtingu.

## Handvirkur eigandaprófunarlisti (raunvafri, ekki gert af CC hér)

- [ ] Opna „Skoða snjókomusummur" á raun-síðu (production), staðfesta fjórar raðir birtast rétt fyrir sjálfgefið par.
- [ ] Velja nýtt `selectedT` (sleði/skref) og staðfesta allar fjórar tölur uppfærast samtímis fyrir bæði A og B.
- [ ] Skipta A/B (sama par) og staðfesta tölurnar fylgja réttu ID-i, ekki víxlaðar.
- [ ] Opna á síma (þröngur skjár) og staðfesta engin lárétt yfirflæðing.
- [ ] Skipta um tungumál (IS/EN) með samantektina opna og staðfesta allur texti þýðist, þ.m.t. takmörkunarsetningin.

## Afhending og mörk — staðfesting

```
$ git status --porcelain
 M docs/ai/CURRENT.md
 M src/i18n/translations.fjallabakResearch.js
 M src/pages/FjallabakResearch.jsx
 M src/pages/FjallabakResearch.test.jsx
?? docs/ai/tasks/ticket-514/
?? src/lib/fjallabakSnowfall.js
?? src/lib/fjallabakSnowfall.test.js
```

Nákvæmlega innan heimilaðs umfangs (`client-helper/tests, FjallabakResearch.jsx/tests, i18n-þýðingar og ticket-514 evidence/docs`) — ekkert `api/`, `src/hooks/useFjallabakResearch.js`, `src/lib/fjallabakResearchPresentation.js`, `src/lib/fjallabakUtcTime.js`, `vite.config.js`, `package.json` eða önnur server/cache/auth/gating-skrá snert. Engin ný dependency/schema/þjónusta. Engin núllfylling, engin snjódýptar-/vatnsgildis-umbreyting, engin ný GPS-/færisályktun. Ekkert `.env*` lesið, enginn lykill skoðaður, ekkert nýtt live-kall. Engin Git/Drive/GitHub-skrif, enginn commit/push/deploy. #513's prófmerki (1/1 notað) ósnert.

## CURRENT-lífsferli

READY_FOR_CC → CC_IN_PROGRESS (sett við upphaf) → þessi `cc-report.md` → CC_COMPLETE (sett strax eftir). CC skrifar **ekki** `result-review.md` (Jonesy). Enginn sjálfvirkur þriðji hringur — ef frekari vinna (t.d. eigandaprófunarlistinn að ofan, eða frekari fínpússun) reynist nauðsynleg þarf stutta eigandaákvörðun.
