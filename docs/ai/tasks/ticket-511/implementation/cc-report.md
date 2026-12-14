# #511 — CC-skýrsla, innleiðingarlota (L1–L2/N1–N5)

Offline end-to-end smíði samkvæmt `implementation/approved-prompt-v1.md`. Engin live provider-köll, enginn lykilaðgangur, engin Git/Drive/GitHub-skrif, enginn deployment í þessari lotu.

## 1. Diff-samantekt (skrár)

**Nýjar:**
- `api/_lib/fjallabakResearch/points.js` — FB-07/FB-08 `id/lat/lon` eingöngu, úr samþykktu einkamanifesti (`coordinate-publication-approval.md`). Hnit ekki endurtekin hér í skýrslunni.
- `api/_lib/fjallabakResearch/core.js` — fluttur `dev/fjallabakResearch/core.js` (óbreytt rökfræði) + ný `confirmCustomerAuth()` (sameinar fyrrum staðbundna athugun úr `plugin.js`) + leiðrétting: timeout nær nú yfir `response.json()` líka, ekki aðeins upphaflega `fetch()`-kallið (sjá kafla 3).
- `api/_lib/fjallabakResearch/snapshotCache.js` — production-only par-cache: TTL/failure-backoff/max-stale/single-flight (L1/L2).
- `api/fjallabak-research.js` — fasti opinberi endapunkturinn.
- `api/_lib/fjallabakResearch/{core,points,snapshotCache}.test.js`, `api/fjallabak-research.test.js`.
- `docs/ai/tasks/ticket-511/implementation/cc-report.md` (þessi skrá).

**Fjarlægðar:** `dev/fjallabakResearch/core.js`, `dev/fjallabakResearch/core.test.js` (fluttar, sjá ofan).

**Breyttar:**
- `dev/fjallabakResearch/plugin.js` — flytur kjarna/`confirmCustomerAuth` úr `api/_lib/fjallabakResearch/core.js` í stað staðbundinnar útgáfu. Engin breyting á DEV-hegðun, manifest-flæði eða verification-budget.
- `src/hooks/useFjallabakResearch.js` — DEV heldur sömu tveggja-kalla runu óbreyttri; production notar nú eitt kall á `/api/fjallabak-research`. Einn `effect`/einn `AbortController` fyrir alla keðjuna (í stað tveggja aðskildra effects + `useRef`-varnar).
- `src/pages/FjallabakResearch.jsx` — (a) `PointStatusNote` sýnir nú `fjallabakResearchWeatherUnavailable` í stað endalausrar "Sæki veður…" þegar allur veðursækingurinn sjálfur bilar (sjá N-atriði að neðan); (b) sýnilegur, **hlekkjaður** Open-Meteo-tilvísunarlína + stutt skýring um möskuð/vantandi gildi, fyrir ofan punktaval — ekki falið í "Um gögnin"; (c) "Eldri gögn"-nóta með raunverulegum upprunalegum sóttíma þegar server merkir svar `stale`.
- `src/i18n/translations.fjallabakResearch.js` — tvær nýjar lyklar: `fjallabakResearchDataByOpenMeteo`, `fjallabakResearchMaskedValuesNote`. `fjallabakResearchOlderData`/`fjallabakResearchWeatherUnavailable` voru þegar til en ónotaðar — nú tengdar.
- `src/AppRoutes.jsx` — `/research/fjallabak` er ekki lengur DEV-skilyrt; `lazy()`-innflutningur er óbreyttur (code-splitting), aðeins build-útilokunin er fjarlægð (viljandi, sjá kafla 4).
- `vercel.json` — tvær nýjar `headers`-færslur (`/research/fjallabak`, `/research/fjallabak/`) með `X-Robots-Tag: noindex`. Núverandi CSP-færsla fyrir `/research/decision-quiz` ósnert.
- `src/config/researchQuizCsp.test.js` — uppfærð til að finna CSP-regluna eftir `source` í stað staðsetningar/lengdar (því `headers`-fylkið hefur nú 3 færslur, ekki 1); ný próf fyrir noindex-færslurnar sjálfar.
- `src/lib/fjallabakResearchPresentation.js`, `src/lib/fjallabakUtcTime.js` — aðeins commentary-tilvísanir í gömlu `dev/fjallabakResearch/core.js`-slóðina uppfærðar á nýju `api/_lib/...`-slóðina. Engin rökfræði breytt.

## 2. Production-gagnasamningur (projection, item 5)

`GET /api/fjallabak-research` (engin query, 405/400 fyrir allt annað):
```
{ points: [{id,lat,lon}], anchor, results: [{id,status,errorClass?,fetchedAt?,anchor?,hourly?,hourlyUnits?,stale?}] }
```
`hourly`/`hourlyUnits` eru aðeins kanónísku 168 tímarnir + föstu 11 breyturnar/einingarnar. **Aldrei** sent: `coverage`, hrá upstream-metadata, `returned` grid-hnit/elevation, einkaslóðir eða lyklar — staðfest með beinni `Object.keys()`-samanburðarprófun í `api/fjallabak-research.test.js`.

## 3. Afmarkað cache og sóknartakmörkun — nákvæmar tölur (K3/L1/L2)

- **Module/instance-cache (L1):** `snapshotCache.js`, EITT fast bucket fyrir parið (ekki per-point eins og DEV). `SUCCESS_TTL_MS = 15 mín`, `FAILURE_BACKOFF_MS = 15 mín`, `MAX_STALE_MS = 60 mín`. Per-heitt-instance eingöngu — ekki dreift, kaldstart byrjar tómur (sama takmörkun og `winterRoute/cache.js`).
- **Single-flight:** staðfest með prófi — 5 samtímis beiðnir án fyrirliggjandi niðurstöðu deila EINU `fetcher()`-kalli (= 2 raunveruleg customer-köll, eitt per punkt, ekki 2×5).
- **L2-reglan (partial/failed refresh):** nýtt snapshot verður "last known good" AÐEINS ef báðir punktar eru `ok`. Ef ekki og síðasta góða snapshot er ≤60 mín gamalt (endurreiknað við HVERJA afgreiðslu, aldrei framlengt af backoff-bókhaldinu): skilað heilu með upprunalegum `anchor`/`fetchedAt`, merkt `stale:true`. Annars skilað nýja parinu óbreyttu (sinn eigin nýi `anchor`), hinn góði punkturinn áfram lesanlegur. Próf staðfestir sérstaklega að fallback-gluggi geti "runnið út" MEÐAN backoff er enn virkt, án nýs upstream-kalls (sjá `snapshotCache.test.js`, "recomputes staleness fresh on every call").
- **Anchor:** reiknaður `floorToUtcHourIso(new Date())` við HVERJA nýja par-sókn (ekki `getOrCreateAnchorIso`, sem er áfram DEV-only og frystur fyrir ferlislíftíma). Báðir punktar í einu snapshoti deila alltaf sama anchor (eitt `fetcher()`-kall).
- **CDN (Vercel, lag 2):** aðeins fullheppnað, ferskt, bæði-ok svar fær `Cache-Control: public, s-maxage=60, max-age=0`. Öll önnur svör (villa/partial/stale) fá `no-store`. Enginn SWR/stale-if-error (viljandi, sbr. prompt — forðast ósýnilega öldrun ofan á backend max-stale).
- **Reiknuð efri mörk customer-kalla:** versta tilfelli `2 punktar × (24h×60/15mín) = 192 köll/sólarhring PER HEITT INSTANCE`, margfaldað með óþekktum/óstýrðum fjölda samtímis heitra instances — **ekki** harður kvóti, nákvæmlega sama orðalag og í `production-readiness.md`. Engin ný DB/kvótatafla/þjónusta bætt við (sameiginlegt-ástand-valkostur var aðeins NEFNDUR í fyrri lotu, ekki innleiddur hér).

## 4. Build-innifelning (viljandi breyting, ekki leki)

`rm -rf dist && npm run build`: 3060 einingar (áður 3054/3059), `FjallabakResearch-*.js`/`FjallabakMapInner-*.js` eru NÚ TIL STAÐAR í `dist/assets/` — **viljandi**, samþykkt í þessari lotu (síðan er ekki lengur DEV-only).

Grep-skönnun staðfestir ENGAN leka af eftirfarandi í `dist/` (JS + `.map`): `customer-api.open-meteo.com`, `OPEN_METEO_API_KEY`, `FJALLABAK_RESEARCH_VERIFY`, `points-manifest`/`.local-artifacts`, raunveruleg hnitagildi úr `points.js` (ekki endurtekin hér, sjá skrána sjálfa), engin `api/_lib`-tilvísun í neinni `.js`-keyrsluskrá. **Ein leyfð undantekning:** `dev/fjallabakResearch/plugin.js` birtist sem BERT SLÓÐARORÐ inni í `.map`-sourcesContent fyrir `FjallabakResearch.jsx`/`useFjallabakResearch.js` — það er texti úr doc-comment sem lýsir arkitektúr ("in a DEV build this still talks to... `dev/fjallabakResearch/plugin.js`"), ekki raunveruleg kóðatilvísun, ekkert leyndarmál/einkagagn/slóð á diski sem þarf að fela — sama flokkur og AppRoutes-sourcesContent-undantekningin sem samþykkt var í #507.

## 5. Próf

```
11 markviss skráaheildir (134 próf) -- api/_lib/fjallabakResearch/{core,points,snapshotCache}.test.js,
api/fjallabak-research.test.js, src/pages/FjallabakResearch.test.jsx,
src/config/researchQuizCsp.test.js, api/cron/vercel.cron.test.js,
dev/fjallabakResearch/{manifest,verificationBudget}.test.js,
src/lib/{fjallabakUtcTime,fjallabakResearchPresentation}.test.js
-> 134/134 PASS
```
Full `npx vitest run`: **8711/8716 PASS**. Fimm bilanir eru ÓTENGD, fyrirliggjandi tímamörk í `api/_lib/winterRoute/{bildudalur,raufarhofn,thorshofn}NetworkRoute.test.js` (jsdom "Not implemented: navigation" + testTimeout, sama þekkt flöktandi flokkur og í fyrri #507-lotum — ekki snert af þessari lotu).

`npm run lint`: hreint. `npm run build`: hreint (sjá kafla 4).

## 6. Ný umhverfisbreyta?

**Engin.** Eina breytan sem notuð er áfram `OPEN_METEO_API_KEY` (sama og `api/forecast.js`/`api/_lib/openMeteoAuth.js` nota nú þegar). Lykilstaða skráð "eigandastaðfest 2026-10-20, ekki sannreynd" (`docs/open-meteo-auth.md`) — ekki lesið/prófað hér.

## 7. Óprófað hér + stutt handvirkt post-deploy checklist (eiganda)

Eftirfarandi er **ekki** staðfest af þessari offline-lotu og krefst raun-deployment:
- [ ] Bein slóð `/research/fjallabak` + refresh virkar í raun-production (byggingarpróf hér sannar aðeins SPA/UI, ekki Vercel-serverless-hegðun/headers í raun).
- [ ] Tveir punktar sýna raunveruleg customer-gögn (lykill er owner-confirmed en ekki prófaður hér).
- [ ] `X-Robots-Tag: noindex`-hausinn skilar sér í raun fyrir `/research/fjallabak` (og ekki fyrir forsíðu/aðrar síður) — staðfest aðeins með beinni skoðun á `vercel.json`-JSON hér, ekki með raun-HTTP-höfuðlínu.
- [ ] Sama-origin staðfest í raun (engin óvænt CORS-hegðun frá Vercel sjálfu).
- [ ] Open-Meteo áskriftarskilmálar fyrir geymslu/cache (K4, enn "óstaðfest" frá undirbúningslotu) — eigandi staðfestir sjálfur.
- [ ] Mobile/refresh raunpróf á sama hátt og #507 UX-lotan gerði með tilbúnum gögnum.

## 8. Mörk og afhending — staðfesting

```
$ git status --porcelain
 D dev/fjallabakResearch/core.js
 D dev/fjallabakResearch/core.test.js
 M dev/fjallabakResearch/plugin.js
 M docs/ai/CURRENT.md
 M src/AppRoutes.jsx
 M src/config/researchQuizCsp.test.js
 M src/hooks/useFjallabakResearch.js
 M src/i18n/translations.fjallabakResearch.js
 M src/lib/fjallabakResearchPresentation.js
 M src/lib/fjallabakUtcTime.js
 M src/pages/FjallabakResearch.jsx
 M src/pages/FjallabakResearch.test.jsx
 M vercel.json
?? api/_lib/fjallabakResearch/
?? api/fjallabak-research.js
?? api/fjallabak-research.test.js
?? docs/ai/tasks/ticket-511/
```
Allt innan heimilaðs umfangs ("rannsóknarsíða/kort/hook/þýðingar/próf, nýtt afmarkað API/api-_lib, core-flutningur/DEV-imports, AppRoutes/vercel.json og docs"). Engin breyting á camping/aurora/scoring/Free-Pro/checkout, engar nýjar dependencies/þjónustur/schema. Engin `.env*`-lesning, enginn lykilaðgangur, ekkert live provider-kall, engin Git/Drive/GitHub-skrif, enginn deployment.

## 9. CURRENT-lífsferli

READY_FOR_CC → CC_IN_PROGRESS (sett við upphaf) → þessi `cc-report.md` → CC_COMPLETE (sett strax eftir). CC skrifar **ekki** `result-review.md` (Jonesy). Heildar-#511 er **ekki** merkt lokið — raun-production-staðfesting og birtingarsamþykki fyrir deployment eru eftir, í höndum eiganda/Jonesy/Ripley.

## Eftirfylgni Ripley eftir Jonesy-review

2026-12-14: N1/N2 leiðrétt beint innan samþykkts umfangs (11 einingareitir í projection, tómt query hafnað) og regression-fullyrðingar uppfærðar. Ripley endurkeyrði 134/134 próf, lint og build, allt PASS. Sjá nákvæmt lokamat/takmarkanir í result-review.md. Fyrri skýrsla varðveitt sem saga.
