# #507 — Fjallabaksfrumgerð UX/UI-lota — Jonesy result-review

## Jonesy result-review v1 (ux-ui) — 2026-12-13

**Niðurstaða: PASS.** J1–J6 eru uppfyllt og ég staðfesti það sjálfur með kóða, 7 skjáskotum, endurkeyrðum prófum og dist-skönnun. Engin krafa um nýja CC-lotu; athugasemdirnar hér að neðan eru valkvæðar. **Gagnaleið, UTC, maskun og ásar eru óbreytt** (ég bar mtime saman: `useFjallabakResearch.js`, `fjallabakResearchPresentation.js`, `fjallabakUtcTime.js`, `dev/fjallabakResearch/plugin.js`, `Header.jsx` og `ServiceNav.jsx` hafa ekki breyst frá fyrri lotum; aðeins síðan, prófið og þýðingarskráin eru ný). **Raun-customer-gögn í þessu viðmóti eru áfram NOT_TESTED** — þessi lota breytir því ekki.

Read-only. Ég opnaði ekki rannsóknarsíðuna á vél eiganda, sendi ekkert veðurkall og snerti hvorki lykil, `.env`, `CURRENT.md`, Git, Drive né GitHub.

### Hvað ég staðfesti sjálfur
- **Kóði vs. J1–J6** (`FjallabakResearch.jsx`):
  - **J1:** vafning `min-h-screen bg-soft-grid …` + `<Header t lang hideTagline rightSlot={<ServiceNav … onLanguageSwitch={setLang} />} />` — nákvæmlega sama mynstur og `WinterRoute.jsx`; hleðsla, `pointsError` og aðalsýn nota sama `header`. Sérstaki IS/EN-takkinn er farinn. A/B-valkostir sýna bara `FB-07`/`FB-08`; ein sameiginleg setning (`fjallabakResearchPointPickerHint`) skýrir merkinguna.
  - **J2:** röðin er fyrirsögn → val → tími → `ComparisonTable` → hitaferlar (alltaf sýnilegir) → þrjú `Disclosure` (kort, klukkustundagögn, um gögnin), öll lokuð sjálfgefið. `Disclosure` er stjórnað af React-state (`preventDefault` á `summary`), kortið notar `forceUnmount` svo `FjallabakMap` er aðeins í DOM á meðan það er opið. Hook/state er ekki snert, svo opna/loka veldur engu nýju weather-fetch og endurstillir hvorki val né tíma.
  - **J3:** `ComparisonTable` notar `rowSpan` fyrir punkt sem er ekki `ok` eða vantar valinn tíma: **ein** skýring í hans dálki, hinn punkturinn óskertur; FB-08-fyrirvarinn er reiknaður af `id` (ekki slotti) í dálkahausnum. Maskað gildi birtist sem „—“ (`valueAtIndex` skilar `null`, aldrei 0).
  - **J4:** ein „preceding hour“-setning (nefnir snjókomu, regn, hviðu; ekki úrkomu sem er ekki sýnd) bæði undir samanburðartöflunni og inni í opnuðum klukkustundagögnum.
  - **J5:** engin tákn.
  - **Um gögnin:** hrátt `anchor` og ISO-sóttímastimpill eru farin úr aðalsýn; í „Um gögnin“ sést mannlæsilegur anchor/sóttími per punkt (gegnum `formatReykjavikHour`), Open-Meteo-uppruni og „líkanakeyrsla óþekkt“.
- **Hitaferlar varðveittir:** `HistoryChart` er óbreyttur að efni (sameiginlegur °C-kvarði úr báðum punktum, sameiginlegur tímaás úr væntum lista, brot við gagnagöt).
- **Próf (endurkeyrð óháð CC):** í sandkassa-afriti með React 19, jsdom og Testing Library keyrði ég `FjallabakResearch.test.jsx` (**19** próf) ásamt `fjallabakResearchPresentation.test.js` (18) og `fjallabakUtcTime.test.js` (11): **48/48 PASS undir `TZ=UTC` og `TZ=America/New_York`.** Harnessið er einfaldað (aðeins `translations.common` + Fjallabak-þýðingar, ekki heil svíta repo) og kjarnaprófin (`dev/*`, 43) keyrði ég ekki aftur nú. Sérprófun mín: eftir smell á tungumálatakkann í ServiceNav er `localStorage.lang === '"en"'` — varanleg stilling virkar (prófið sjálft athugar það ekki, sjá N2).
- **Skjáskot (7, skoðuð sjálf):**
  - **(a) sími IS light:** fyrirsögn, A/B-val, tími og samanburðartafla sýnileg strax á 360×800 án skrunar (nær niður í „Snjódýpt“); hamborgaravalmynd úr ServiceNav; engin lárétt yfirflæði; opnað: kort fær fulla breidd (grátt vegna stubbaðra flísa, eins og til var ætlast), klukkustundagögn og „Um gögnin“ rétt.
  - **(b) sími EN dark:** EN-texti, dökkt þema, læsilegt.
  - **(c) tölva IS dark:** tveir skýrir dálkar, ServiceNav með tenglum og tungumálatakka; opnað: tveir hitaferlar hlið við hlið með sama kvarða, kort 710 px breitt.
  - **(d) tölva EN light:** læsilegt, rétt þýðing.
  - **(e) sími með FB-08 í `invalid_time_axis`:** ein rauð skýring í dálki FB-08, FB-07 með öll gildi, FB-08-fyrirvarinn áfram sýnilegur, ekkert lárétt yfirflæði.
- **Sjónræn aðferð:** `browser-check.mjs` notar tilbúin hnit (`lat≈10–11, lon≈20–21`), `context.route` á `/__research/fjallabak/*` og OSM-flísar (`abort`) **áður** en `goto`, aðskilið Vite-ferli á porti 5190, `lang`/`theme` með `addInitScript`; engin raunhnit/lykill í handritinu.
- **D4 á nýrri byggingu** (`dist/assets/index-CQDo54_L.js` + `.map`, gerð eftir síðustu kóðabreytingu): engin `FjallabakResearch*` chunk; 0 hit fyrir `__research`, `points-manifest`, `local-artifacts`, `OPEN_METEO_API_KEY`, `FJALLABAK_RESEARCH`, `buildExpectedUtcHours`, `parseUtcIso`, `fjallabakUtcTime`, `ComparisonTable`; í sourcemap `sources` með „jallabak“ aðeins `translations.fjallabakResearch.js`; `FjallabakResearch` kemur einu sinni í `.map` (slóðarstrengur í `AppRoutes.jsx` sourcesContent, leyft). Þýðingartextinn er áfram í main bundle (C1, óbreytt).

### Athugasemdir (engin krefst leiðréttingar)
- **N1 — Talning í skýrslu.** Skýrslan segir 20 síðupróf; skráin hefur 19 (13 → 19). Samtalan **91** (32+7+4+18+11+19) er rétt.
- **N2 — Tungumálastilling ekki beint prófuð.** Prófið staðfestir aðeins að textinn skiptist; „varanleg stilling“ (krafa í prompt) er fullnægt af kóðanum (`useLanguage` → localStorage; ég staðfesti með eigin viðbótarsetningu), en engin varanleg próf-fullyrðing er til. Valkvætt: ein lína í prófið.
- **N3 — „Bounding box“ í vafraskriftu er veikara en skýrslan segir.** Handritið athugar aðeins að `.leaflet-container` sé til; skjáskotin sýna þó rétta stærð korts bæði á síma og tölvu, svo niðurstaðan stendur.
- **N4 — Snyrting á 360 px.** Í villuástandi (e) brotnar hausinn „Rannsóknarpunktur FB-08“ við bandstrikið („FB-“/„08“). Valkvætt: `whitespace-nowrap` á auðkennið.
- **N5 — Eldra, ekki nýtt:** ef `/weather`-beiðnin sjálf bregst (`weatherStatus === "error"`) eða niðurstaða vantar, sýnir taflan „Sæki veðurgögn…“ áfram í stað villu, því síðan notar ekki `weatherStatus`. Á einnig við fyrir þessa lotu, var þegar svona; dev-only. Valkvætt.
- **N6 — Skjáskot í fullri síðu** (a opnað, c opnað) sýna sticky-Header endurtekinn um miðja mynd; það er eðlilegt við „fullPage“ töku með sticky-þætti en ekki útlitsgalli. Fyrstu-sýnar skjáskotin sýna Header á réttum stað.
- **N7 — Dökk útgáfa Header-merkisins** (sameiginlegt `Brand`-myndaskjal) sýnir dökkan rétthyrning á dökkum bakgrunni; sameiginlegur hluti, utan umfangs.
- **N8 — „Fleiri veðurupplýsingar“** er ekki sérstakt disclosure heldur aukaraðir í sömu töflu; prompt leyfði hvort tveggja og ekkert gildi tapast.
- **N9 — Prófafixtúra:** síðuprófin nota stubbað tímabil sem skarast aðeins við vænta ásinn úr anchor (ekki full 168 klst.); prófin standast og snerta ekki rökin sem fyrri lotur sönnuðu (UTC/ás eru í sér prófum).

### Hvað þetta segir og segir ekki
- **Segir:** síðan er samræmd við vefinn (Header/ServiceNav, ein tungumálastýring), samanburður kemur fyrst og er læsilegur á síma og tölvu í IS/EN, ljósu og dökku, kort/klukkustundagögn/„Um gögnin“ eru lokuð sjálfgefið og kortið mountast aðeins þegar það er opið, villa á öðrum punkti sést án þess að opna neitt, og engin ný gagnasókn eða framleiðslu-leki hefur bæst við.
- **Segir ekki:** að raun-customer-gögn birtist rétt (óprófað), neitt um veðurfulltrúagæði, snjófæri, aðkomu eða hvort FB-08 sé innan Fjallabaks; ekkert um aðra vafra/tæki en þau fimm hamir sem prófaðir voru; ekkert GO fyrir opinbera útgáfu.

### Handoff
Ripley: skrá PASS fyrir UX/UI-lotuna með live NOT_TESTED, N1 sem skýrsluleiðréttingu; N2–N9 valkvæð. Eigandi ræður sýningu og Git; nýju/breyttu skrárnar (`src/pages/FjallabakResearch*.jsx`, `src/i18n/translations.fjallabakResearch.js` og sönnunargögn) verða að fylgja saman í commit við næstu #507-breytingu. Ekkert stage/commit/push/deploy af minni hálfu.

## Ripley lokamat — 2026-12-13

**PASS.** Samþykkt afmörkuð UX/UI-lota er lokið. Samanburður kemur fyrst, sameiginleg umgjörð og tungumálastýring eru notuð, kort/klukkustundagögn/gagnaupplýsingar eru lokuð sjálfgefið og sameiginlegir hita-/tímaásar varðveittir. Jonesy staðfesti J1–J6 með kóðaskoðun og vistuðum tilbúnum vafragögnum.

Ripley endurkeyrði sjálfstætt allar sex markvissu Fjallabak-prófskrárnar í repository: **91/91 PASS** (32+7+4+18+11+19). Lint/build og sjónræn vafraprófun eru niðurstöður CC/Jonesy, ekki endurkeyrð hér. Leiðrétt talning í cc-report: 19 síðupróf og 72 önnur; orðalag um kortstærðarathugun samræmt raunverulegu handriti/skjáskotum. N2–N9 valkvæðar athugasemdir valda ekki nýrri lotu.

Skýring á live-stöðu: eigandi sýndi þegar raunveruleg veðurgögn fyrir báða punkta fyrir þessa UX/UI-lotu. Nýja uppsetningin var prófuð af CC/Jonesy með tilbúnum gögnum; raun-customer-prófun á henni var ekki endurtekin hér. Engin ný veðurköll eða Git-/Drive-/GitHub-skrif. CURRENT → CLOSED fyrir þessa lotu; það lokar ekki GitHub-miða sjálfkrafa.
