# #512 — CC-skýrsla: lagfæringar C1–C4 (umferð 2)

Offline-lagfæring samkvæmt `approved-prompt-v2.md`. Engin API/cache/katalog-endursmíði, ekkert nýtt umfang. Engin ný live veðurköll, enginn lykilaðgangur, engin Git/Drive/GitHub-skrif, enginn deployment.

## C1 — kortið gerir nú raunverulega `fitBounds`

**Orsök staðfest:** `FjallabakMapInner.jsx` sendi bæði `center`/`zoom={11}` **og** `bounds` í `MapContainer`. Í react-leaflet 5.0.0 hefur `center+zoom` forgang yfir `bounds` — `fitBounds` keyrði því aldrei.

**Lagfæring:** fjarlægði `center`/`zoom` og hinn ónotaða `center`-útreikning (`useMemo` sem reiknaði meðaltal) alveg. `<MapContainer bounds={bounds} boundsOptions={{ padding: [24, 24] }} …>` er nú eina layout-inntakið, svo `fitBounds` er eina sem getur keyrt.

**Sannprófun:** uppfærði `evidence/browser/browser-check.mjs` með (a) raunhæfri dreifingu tíu tilbúinna punkta (~56×60 km kassi, ekki bein lína — tilbúin gildi, engin raunhnit), og (b) nýrri `markersWithinMapFrame()`-athugun sem mælir miðju hvers merkis (`getBoundingClientRect`) gegn kortsrammans eigin `.leaflet-container`-ramma — ekki bara `.leaflet-marker-icon`-fjölda. Keyrt gegn `npm run build` + `vite preview` (raunveruleg production-bygging, raunverulegt Leaflet):
- **Fyrir lagfæringu** (staðfest með vísvitandi afturköllun): 1/10 merki innan ramma á síma, 2/10 á tölvu — samræmist beint niðurstöðu Jonesy.
- **Eftir lagfæringu:** **10/10 á síma OG 10/10 á tölvu.**

Athugunin keyrir nú á BÁÐUM stærðum (var aðeins tölva áður) og mælir sýnileika, ekki bara DOM-tilvist.

## C2 — A/B-víxl aflýsir ekki lengur yfirstandandi sókn sama pars

**Orsök staðfest:** pair-fetch-effectið í `useFjallabakResearch.js` hafði `[points, idA, idB]` sem deps. Víxl A/B breytir `idA`/`idB` hvoru í sínu lagi → React sér „breytingu" → keyrir cleanup (aflýsir yfirstandandi sókn) → ný keyrsla sér óbreyttan kanónískan lykil og sækir ekki aftur → `weatherStatus` fastur á `"loading"`.

**Lagfæring:** effectið keyrir nú af einum stöðugum streng, `pairKey = canonicalPairKey(idA, idB)` (reiknaður í component-body, ekki í effectinu sjálfu). Þar sem `canonicalPairKey` raðar auðkennunum, gefur A/B-víxl á SAMA pari ÓBREYTTAN streng → `Object.is`-samanburður React sér enga breytingu → ekkert cleanup, engin aflýsing. Báðir umbeðnu auðkennin eru fengin úr `pairKey.split("|")` INNAN effectsins sjálfs, svo `[pairKey]` er heill, raunverulega tæmandi deps-listi — engin ESLint-bæling notuð.

**Sannprófun:** nýtt próf í `FjallabakResearch.test.jsx` með `AbortSignal`-heiðrandi fetch-stubbu (ekki samstundis-resolve eins og áður): velja nýtt par → svar bíður (deferred) → víxla A/B á SAMA pari meðan beðið er → staðfesta `aborted === false` og engin aukasókn → leysa svarið → staðfesta að gögnin birtist rétt, aldrei föst á „Sæki veður…". **Sjálfstætt staðfest að þetta próf grípi villuna:** keyrði það gegn upprunalegu `[points, idA, idB]`-deps-fylkinu — féll nákvæmlega eins og lýst (`aborted === true`); keyrði aftur með lagfæringunni — stóðst.

## C3 — hlutlaus IS/EN-texti fyrir allt rannsóknarsafnið

**Lagfæring:** `fjallabakResearchPointPickerHint` í `translations.fjallabakResearch.js`:
- IS: „FB-auðkenni vísa til rannsóknarpunkta, ekki staðfestra nafngreindra staða. Svæðisaðild getur verið óstaðfest."
- EN: „FB-xx ids refer to bounded research points, not confirmed named locations. Area membership may be unverified."

Nefnir hvorki FB-07/FB-08 sérstaklega né fullyrðir svæðisaðild; virkar jafnt fyrir tveggja-punkta DEV-undirsafnið og tíu-punkta production-safnið. Sértækir server-katalog fyrirvarar (`areaUnverified` per punkt) halda sér óbreyttir.

**Sannprófun:** próf uppfært til að staðfesta nýja textann í BÁÐUM tungumálum OG að gamla FB-07/FB-08-sérstaka fullyrðingin sé horfin (`queryByText(...).toBe(null)`) í báðum.

## C4 — `plugin.test.js` er nú óháð raunverulegri einkaskrá

**Orsök staðfest:** upprunalegu þrjú prófin kölluðu raunverulegt `.local-artifacts/ticket-507/points-manifest.json` óbeint. Á hreinum checkout (engin slík skrá, t.d. CI) hefði `loadManifest` sjálft mistekist fyrst (`manifest_unavailable`, 404) í stað `unknown_id` (400) sem prófið vænti.

**Lagfæring:** `vi.mock("./manifest.js")` skilar tilbúnu tveggja-punkta manifesti (`FB-07`/`FB-08`, tilbúin hnit); `vi.mock("./verificationBudget.js")` skilar njósnanlegum `hasAttempted`/`recordAttempt`-föllum (engin raunveruleg skráarskrif möguleg héðan af — hvorki lesið né skrifað neitt á disk). Fimm próf núna (áður þrjú):
- `FB-01` eitt og sér (eitt af nýju átta framleiðsluauðkennunum, ekki aðeins `FB-99`) → 400/0-upstream/0 `recordAttempt`-köll.
- `FB-01` blandað við þekkt `FB-07` → samt hafnað (öll umbeðin auðkenni verða að vera þekkt).
- `FB-99` (ekkert framleiðslugildi yfirhöfuð) → sama höfnun.
- Þekktu tveir (`FB-07`/`FB-08`) í verify-ham ERU samþykktir og NÁ til `hasAttempted`/`recordAttempt` (sannar aðgreininguna: höfnun stöðvast fyrir fjárhagsáætlun, samþykki nær til hennar).
- Non-verify-hamur: sama höfnun, óháð `FJALLABAK_RESEARCH_VERIFY`.

**Sannprófun:** fjarlægði raunverulega `.local-artifacts/ticket-507/points-manifest.json` TÍMABUNDIÐ og endurkeyrði — öll 5 próf PASS óháð því hvort skráin er til. Endurheimti skrána strax á eftir.

## Prófun og endurstaðfesting

```
Markviss Fjallabak-skrár (12): 166/166 PASS
  (sama 12 skrár og í fyrri skýrslu; plugin.test.js nú 5 próf í stað 3,
   presentation.test.js missti eitt úrelt assignPrimaryAndSecondary-próf
   og fékk 8 ný pickPairSlot/canonicalPairKey próf)
```
`npm run lint`: hreint. `npm run build`: hreint, 3060 einingar (óbreytt). Full `npx vitest run`: **8741/8748 PASS** — sjö bilanir, ALLAR óháð þessari lotu: sama fyrirliggjandi WinterRoute net-rúmfræði tímamarkaflokkur (5) + tvö flöktandi full-suite-only próf (`NorthernLightsCard.test.jsx`, `App.affiliateHolder.test.jsx`) sem bæði standast sjálfstætt staðfest í einangrun (56/56 PASS saman) — ekkert þeirra snertir Fjallabak.

### Raun-vafrapróf (C1, phone+desktop)

Sjá kafla C1 að ofan fyrir aðferð/niðurstöðu. `npx vite preview` á porti 5190 (staðfest laust fyrir ræsingu, stöðvað með eigin PID á eftir); eigandans dev-ferlar á 5173/5174 ósnertir fyrir og eftir (staðfest `netstat`). **11/11 athuganir PASS**, þar á meðal bæði nýju C1-sýnileikaathuganirnar. Leak-skönnun á nýrri byggingu: sami hreini árangur og áður (engin customer-host/lykill/verify-flagg/manifest-slóð/raunhnit í `dist/`).

## Afhending og mörk — staðfesting

```
$ git status --porcelain
 M api/_lib/fjallabakResearch/points.js            (v1, óbreytt þessa lotu)
 M api/_lib/fjallabakResearch/points.test.js        (v1, óbreytt þessa lotu)
 M api/_lib/fjallabakResearch/snapshotCache.js      (v1, óbreytt þessa lotu)
 M api/_lib/fjallabakResearch/snapshotCache.test.js (v1, óbreytt þessa lotu)
 M api/fjallabak-research.js                        (v1, óbreytt þessa lotu)
 M api/fjallabak-research.test.js                   (v1, óbreytt þessa lotu)
 M docs/ai/CURRENT.md
 M src/hooks/useFjallabakResearch.js                (C2)
 M src/i18n/translations.fjallabakResearch.js        (C3)
 M src/lib/fjallabakResearchPresentation.js          (v1, óbreytt þessa lotu)
 M src/lib/fjallabakResearchPresentation.test.js     (v1, óbreytt þessa lotu)
 M src/pages/FjallabakMapInner.jsx                   (C1)
 M src/pages/FjallabakResearch.jsx                   (v1, óbreytt þessa lotu)
 M src/pages/FjallabakResearch.test.jsx              (C2/C3 próf)
?? dev/fjallabakResearch/plugin.test.js              (C4, endurskrifað)
?? docs/ai/tasks/ticket-512/                         (+ cc-report-fixes.md, uppfærður browser-check.mjs)
```
Skrár merktar „(v1, óbreytt þessa lotu)" eru úr fyrri CC_COMPLETE-lotu, ekki snertar aftur nú (`git status` sýnir uppsafnaðan mun frá síðasta commit, ekki breytingar þessarar lotu einnar — ekkert hefur verið committað milli lota). Þessi lota snerti eingöngu: kort (C1), hook (C2), þýðingar (C3), DEV-próf (C4), tengd próf/browser-script/docs. Ekkert nýtt architecture/cache/UX, engar nýjar dependencies/þjónustur/schema.

## CURRENT-lífsferli

READY_FOR_CC → CC_IN_PROGRESS (sett við upphaf) → þessi `cc-report-fixes.md` → CC_COMPLETE (sett strax eftir). CC skrifar **ekki** `result-review-fixes.md` (Jonesy). Heildar-#512 er **ekki** merkt lokið — raunprófun nýju átta punktanna og birtingarákvörðun eru eftir.
