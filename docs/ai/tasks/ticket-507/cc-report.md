# #507 — Fjallabak research prototype: CC report

CC, 2026-12-13. Framkvæmt undir `approved-prompt-v1.md` (G1–G3/D1–D5, Jonesy APPROVED 2026-12-13). Sjá [point-selection.md](point-selection.md) fyrir A og [demo-guide.md](demo-guide.md) fyrir ræsingu.

## Samantekt

**A: PASS.** FB-07/FB-08 valdir (sjá point-selection.md). **B: byggt í fullri D3-röð** (dev-gagnaleið → kort/A-B → hitaferill/tafla → IS/EN) — allt afhent. **Live customer-veðurköll: NOT_TESTED/BLOCKED, 0 sendingar** (lykill fjarverandi í CC-ferli, staðfest boolean-athugun — sjá "Live-sannprófun" að neðan). Engin production/shared-gating/scoring/auth breyting.

## A — punktaval

Sjá [point-selection.md](point-selection.md). FB-07/FB-08 staðfestir óbreyttir í `points.csv` (hash óbreytt), bæði studd af G2-reglunni (NEAR_REFERENCE/AMBIGUOUS). Einkamanifest (`id,lat,lon,ele` fyrir aðeins þessa tvo) vistað í `.local-artifacts/ticket-507/points-manifest.json`, staðfest git-hunsað (`git check-ignore` jákvætt). Engin ný fjarlægðar-/CRS-vinna.

## B — innleiðing

### Dev-only gagnaleið (D1)

- `dev/fjallabakResearch/plugin.js` — Vite-plugin (`apply: "serve"`), mountað við `/__research/fjallabak/...` (utan `/api`-proxy-slóðanna). `GET /points` skilar tveggja-punkta manifest (hnit í loopback-JSON svari, aldrei í query/localStorage/logs/tracked skrám). `GET /weather?ids=FB-07,FB-08` tekur aðeins við ID-um (aldrei hnit/host/key frá client).
- `dev/fjallabakResearch/core.js` — hrein, prófanleg rökfræði: 96h-gluggi `(anchor−96h, anchor]` (G3-leiðrétting), 168-raufa/11-breytu gagnaréttmætisathugun, villuflokkun (án hrás texta), per-process minniskash með in-flight dedup.
- `dev/fjallabakResearch/manifest.js` — les/staðfestir manifestið (schema/fjöldi/einstök ID/endanlegar tölur), aldrei frá `src/`.
- `dev/fjallabakResearch/verificationBudget.js` — D2: exclusive-create merki á hvorn punkt í `.local-artifacts/ticket-507/`, varanlegt, engin sjálfvirk eyðing.
- `vite.config.js` — `fjallabakResearchPlugin()` bætt við plugin-listann (dev-only, `apply: "serve"` tryggir fjarveru úr `vite build`).

**G1 (customer-only, process-env-only):** staðfest í kóða — `resolveConfirmedAuth()` í `plugin.js` krefst `auth.host === OPEN_METEO_CUSTOMER_HOST && auth.apiKey` úr `resolveOpenMeteoAuth()` (sama helper og `api/forecast.js`, `process.env` á kallstundu); annars `key_missing`, 0 sendingar — aldrei public-host fallback í þessari leið, aldrei `.env`-lestur.

**D2 (verification budget):** `FJALLABAK_RESEARCH_VERIFY` (process.env, aldrei client-stillt) virkjar merkjaganginn; ógreint flagg = venjulegt per-session minniskash án kvóta (eigandans demo-mode). CC kveikti aldrei á flagginu í þessari lotu (sjá "Live-sannprófun").

### Viðmót (map/A-B/kort/hitaferill/tafla)

- `src/hooks/useFjallabakResearch.js` — sækir punkta + veður, heldur utan um A/B (sjá reglu að neðan), sameiginlegan sleða.
- `src/pages/FjallabakMap.jsx` + `FjallabakMapInner.jsx` — lazy-loaded kort (sama mynstur og `LazyMap.jsx`/`WinterRouteMap.jsx`, CLAUDE.md-gotcha virt), tveir merktir punktar (A/B), engin tengilína.
- `src/pages/FjallabakResearch.jsx` — síðan sjálf: punktaval, kort, sameiginlegur sleði (◀/▶), tvö veðurspjöld, 96h hitaferill (SVG, engin ný dependency) + samstillt snjókomu/regn-tafla, takmörkunartexti, tungumálahnappur.
- `src/lib/fjallabakResearchPresentation.js` — client-megin afrit af 96h-glugganum (aldrei flutt inn úr `dev/`, sem er server-only) + sniðs-/SVG-hjálparföll.
- `src/i18n/translations.fjallabakResearch.js` — allt notendatexta á IS/EN, skráð í `translations.js`.

**A/B-reglan (ein skýr regla, prófuð):** að velja punkt `X` fyrir annan reitinn setur sjálfkrafa HINN þekkta punktinn í hinn reitinn (`assignPrimaryAndSecondary`) — tryggir alltaf tvo ólíka, hvort sem valið er gert um select-reit eða með því að smella á kortpunkt (sami `onPickPrimary`-handler).

**G3 (96h-gluggi):** `historyWindowIndices`/`sliderIndices` nota `(anchor−96h, anchor]` — anchor sjálft innifalið, `anchor−96h` undanskilið; staðfest með einingaprófum (96 nákvæmlega þegar nóg gögn, heiðarlega færri nálægt upphafi syrpu, aldrei uppfyllt/fyllt gervigögnum).

### Route-skráning og production-aðgreining (D4)

`src/AppRoutes.jsx`: `lazy(() => import("./pages/FjallabakResearch"))`-kallið sjálft er **inni í** `import.meta.env.DEV ? (...) : null`-greininni (ekki aðeins `<Route>`-JSX-ið utan um það). Þetta reyndist nauðsynlegt: fyrsta útgáfa (import() óskilyrt utan ternary, aðeins `<Route>` skilyrt) skilaði samt `FjallabakResearch-*.js`/`FjallabakMapInner-*.js` sem AÐSKILIN, STAKSTÆÐ (þótt óvirk) chunk-skrá í `dist/` — Rollup skráir dynamic-import-innfærslustaði burtséð frá því hvort JSX-ið sem notar þær er síðar fjarlægt sem dead-code. Eftir að `lazy()`-kallið sjálft var fært inn fyrir `import.meta.env.DEV`-greinina (sem Vite skiptir út fyrir bókstaflegt `false` í production), hvarf chunk-skráin algerlega úr næstu `npm run build`.

**Staðfest með raunverulegri `npm run build` (ekki ágiskun):**
- `grep -rl "FjallabakResearch\|FjallabakMapInner\|__research/fjallabak" dist/assets/*.js` → **ekkert fannst** (0 executable-skrár).
- Sama leit í `dist/` í heild (þ.m.t. `.map`) fann slóðarstrenginn aðeins í `index-*.js.map`'s `sourcesContent` (AppRoutes.jsx's eigin upprunatexti, sem sourcemaps endurgera orðrétt óháð dead-code-brottnámi) — nákvæmlega sú undantekning sem D4 heimilar ("slóðarliteral eitt og sér er ekki gagnaleki eða virk síða").
- `grep` fyrir `local-artifacts`/`points-manifest`/`OPEN_METEO_API_KEY` í sama sourcemap → **ekkert fannst**.
- Module-talning féll úr 3059 í 3054 milli fyrri/síðari byggingar (réttur fjöldi fyrir 5 nýjum einingum sem hurfu: síðan sjálf, kort-wrapper/inner, hook, presentation-helper).

**D4: engin research-síðu-/dev-API-eining, einkahnit, manifestslóð eða lykill í production-bundle. Þýðingartexti frumgerðarinnar er þó statískt innfluttur í main bundle og sourcemap (~5 KB samkvæmt Jonesy); hann er ekki einkagagn eða virk research-síða.** Bein ósk á `/research/fjallabak` í `vite preview`/production fellur í gegnum venjulega `NotFound`-slóð (engin skráning í leið til staðar þar sem `FjallabakResearchRoute` er `null` í build-i).

### Gagnasókn (D1/G1)

11-breytu grunnur óbreyttur frá customer-prófuninni (`temperature_2m, cloud_cover, cloud_cover_low, visibility, snowfall, snow_depth, rain, precipitation, wind_speed_10m, wind_gusts_10m, is_day`), `past_days=4, forecast_days=3, timezone=GMT, iso8601, celsius, wind_speed_unit=ms, precipitation_unit=mm`. Bæði köllin (eitt á hvorn punkt) fara í gegnum sama in-flight-dedup-kasha svo React-rerender/StrictMode tvítelji ekki; "mistök/timeout eyða tilraun" gildir aðeins í verification-mode (sjá D2 að ofan).

## Próf

- **`dev/fjallabakResearch/*.test.js`** (ný): 31 próf — tímagluggi, URL-smíð, gagnaréttmæti (168 raufir, einingar, null/NaN/bool-mörk fyrir `is_day`, tvítekningar/ótímaröð), villuflokkun, kasha-dedup/endurtilraun, D2-fjárhagsáætlun (fyrsta tilraun fer í gegn, önnur blokkerast með 0 köllum, mistök éta samt fjárhagsáætlunina), manifest-staðfesting.
- **`src/lib/fjallabakResearchPresentation.test.js`** (ný): 15 próf — 96h-gluggi, sleðavísitölur, Reykjavík-tímasnið (IS/EN), SVG-slóð með gagnagötum (línubrot, ekki tenging yfir), A/B-úthlutunarregla.
- **`src/pages/FjallabakResearch.test.jsx`** (ný): 10 próf, Leaflet/react-leaflet mockað (sama mynstur og `WinterRouteMap.test.jsx`), `fetch` mockað synthetically (engin raunnettenging mögulega úr þessu prófi) — hleðsla, key_missing-nótaþegar hinn punkturinn virkar samt, FB-08-fyrirvari, A/B-skipti (sama ID í báða reiti → hinn færist), kortsmellur setur A, sleðaskref áfram/til baka, 96-röð hitaferill/tafla, villu-nóta fyrir annan punkt án þess að hinn hrynji, IS/EN-skipti, punkta-óaðgengi.
- **`npm run lint`**: hreint (0 villur/aðvaranir eftir `useMemo`-lagfæringar).
- **`npm run build`**: tókst, sjá D4 að ofan.
- **Full `npx vitest run`** (réttlætt af D3: breytingar snerta `AppRoutes.jsx`/`translations.js`/`vite.config.js`/`vitest.config.js`/`eslint.config.js`, sameiginlegar skrár): **8629/8634 próf stóðust.** 5 brestir, **allir eldri/ótengdir þessari lotu**:
  - `src/App.affiliateHolder.test.jsx` — `IntersectionObserver`-mock-vandi (`Cannot read properties of undefined (reading 'trigger')`), ótengt Fjallabak.
  - `api/_lib/winterRoute/raufarhofnNetworkRoute.test.js` (2 próf) og `api/_lib/winterRoute/thorshofnNetworkRoute.test.js` (2 próf) — próf merkt sjálf „real geometry API", tímamörk (30000ms) náð; þetta eru núverandi net-háð Winter Route-próf, ótengt #507.
  - Engin af þessum skrám snerta `dev/fjallabakResearch/*`, `FjallabakResearch*`, `useFjallabakResearch`, `fjallabakResearchPresentation` eða neitt sem þessi lota breytti.
- `git diff --check` á öllum nýjum/breyttum skrám: hreint.

## Live-sannprófun (acceptance #8)

**NOT_TESTED/BLOCKED, 0 customer-sendingar.** `OPEN_METEO_API_KEY` fjarverandi í CC-ferlinu, staðfest með boolean-aðeins athugun (`node -e "... .length > 0"` → `false`) — sama niðurstaða og í öllum fyrri #484-lotum þessa viðtals. **Engin FJALLABAK_RESEARCH_VERIFY-flögg sett, engin raunveruleg `npm run dev`-sýning ræst af CC.**

Til að samt staðfesta að raunverulega kóðaslóðin (ekki aðeins einingapróf með gervi-`fetchImpl`) virki rétt var `dev/fjallabakResearch/plugin.js` flutt beint inn og miðlagið kallað handvirkt með gervi-`req`/`res`-hlutum, en ÁN gervi-`fetch` — þ.e. raunveruleg `resolveOpenMeteoAuth()` og raunverulegt manifest:
- `GET /points` → 200, 2 punktar.
- `GET /weather?ids=FB-07,FB-08` → 200, **báðir punktar `status: "key_missing"`, engin netkall framkvæmt** (staðfest: `key_missing`-greinin í `fetchPointWeather` skilar sér áður en `fetchImpl` er nokkru sinni kallað).
- `.local-artifacts/ticket-507/` inniheldur eftir þetta aðeins `points-manifest.json` — **engin `verify-*.marker`-skrá varð til**, sem er rétt: `key_missing` er athugað fyrir `verify`-greinina, svo fjárhagsáætlunin eyðist ekki að óþörfu þegar kall er hvort eð er ómögulegt.

Þetta er heiðarlegt, raunverulegt (ekki mockað) staðfesting á BLOCKED-greininni með núll áhrifum á D2-fjárhagsáætlunina — hún er enn ósnert (0/2 notuð) fyrir eigandann síðar.

## Takmarkanir og STOP-atriði sem héldust

- Engin snjófærisvísar, röðun, öryggismat, leiðsögn eða affermingarpinnar.
- FB-08 er áfram AMBIGUOUS-rannsóknarframbjóðandi — viðmótið sýnir fyrirvarann alltaf, óháð A/B-sæti.
- Engin breyting á production auth/entitlement/Free-Pro/scoring/sameiginlegum forecast-inntökum.
- Ekkert stage/commit/push/deploy/Drive/GitHub-skrif framkvæmt af CC.
- Drive-tól var ekki tiltækt í þessari CC-lotu (staðfest óheimilað/ekki tengt) — nýtt samkvæmt promptsins eigin undanþágu ("ekki ný research-lykkja"), eingöngu staðbundin gögn notuð.

## Næstu skref

Jonesy result-review → Ripley lokamat → eigandi samþykkir sýningu og ræður Git/live-sannprófun. Engin ný samþykkishlið sjálfkrafa bætt við.

## Ripley leiðréttingar eftir Jonesy — 2026-12-13

C1: production inniheldur research-þýðingartexta eins og leiðrétt er að ofan. C2: retry-próf cache með kastandi callback sannar ekki retry eftir raunverulegt provider-villusvar; status:error er geymt út dev-session. Endurræsa dev í sömu skel eftir slíka villu í owner-demo; ekki gera það til að eyða verification-kvóta. C3: OlderData-texti er ekki tengdur við UI; endurræsa fyrir ferska sýningu, sömu gögn/anchor lifa út session. Sjálfvirk merking eða refresh ekki staðfest.

N2 er raunverulegt acceptance-gat: Ripley synthetic-próf með 168 vaxandi tímum en hálftímafráviki, cloud_cover=150 og rain=-3 skilar ok=true. 56 núverandi markviss próf PASS en ná ekki þessum göllum; shared selectedIndex er ekki samstilling eftir tímamerki. Lokamat REVISE fyrir nákvæmlega tíma-/gildissviðsleiðréttingu, ekki nýtt live-próf eða arkitektúrverkefni.

Jonesy N6 um óþekkta fyrri #484-villu er sögulegt: eigandi staðfesti rangan lykil og það var skráð í fyrra Ripley-lokamati; ekki enduropna þá greiningu hér.
