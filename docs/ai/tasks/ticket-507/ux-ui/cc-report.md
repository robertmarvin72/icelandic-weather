# #507 — Fjallabaksfrumgerð UX/UI-lota: CC report

CC, 2026-12-13. Framkvæmt undir `ux-ui/approved-prompt-v1.md` (J1–J6, Jonesy APPROVED). Fyrri #507-smíði/correctness (`approved-prompt-v1.md`/`v2.md`, `cc-report.md`, `cc-report-time-fix.md`) og ásalagfæring (`chart-axes-report.md`) eru óbreytt — þessi lota er eingöngu framsetning sömu gagna/gagnaleiðar.

## Hvað var þegar uppfyllt (óbreytt)

- Dev-only `/research/fjallabak`, loopback-mörk, `import.meta.env.DEV`-hlið, `apply:"serve"` miðlag — allt óbreytt.
- Gagnaleið: `useFjallabakResearch` hook, `selectedTimeIso`, UTC-þáttun, maskun/gildissvið, 96h-gluggi — **ekkert af þessu snert**. `git status` staðfestir: aðeins `src/pages/FjallabakResearch.jsx`, `src/pages/FjallabakResearch.test.jsx` og `src/i18n/translations.fjallabakResearch.js` breytt; `dev/fjallabakResearch/*`, `src/hooks/useFjallabakResearch.js`, `src/lib/fjallabakResearchPresentation.js`, `src/lib/fjallabakUtcTime.js`, `vite.config.js`, `src/AppRoutes.jsx` ósnert.
- Sameiginlegur hita-/tímaás (chart-axes-fix) varðveittur óbreyttur í `HistoryChart` (sami SVG-kóði, sama `temperatureScale`-útreikning úr báðum punktum).

## Hvað breyttist

| Regla (J) | Breyting | Sannprófun |
| --- | --- | --- |
| J1 — sameiginleg umgjörð | `Header`/`ServiceNav` (sama mynstur og `WinterRoute.jsx`) umlykja alla render-vegi (hleðsla, villa, aðalsýn); sérstaki IS/EN-takkinn fjarlægður, `onLanguageSwitch={setLang}` eini tungumálastýrir. | Sjónræn skoðun (a)–(d); próf staðfesta `Tjaldsvæði`-tengil/hamborgaravalmynd til staðar á öllum þremur render-vegum. |
| J1 — stytt endurtekning | A/B-valkort sýna aðeins `FB-07`/`FB-08` (ekki „Rannsóknarpunktur“ fjórum sinnum); ein ný sameiginleg skýringarsetning fyrir ofan valið. | Próf `shortens the repeated point label...`; skjáskot (a). |
| J2 — samanburður fyrst, hitasaga sýnileg, kort/töflur/„Um gögnin“ lokuð sjálfgefið, kort raunverulega ómountað lokað | Ný röð: fyrirsögn → val → tími → `ComparisonTable` → `HistoryChart` (alltaf sýnileg) → þrjú `Disclosure`-einingar (kort, klukkustundagögn, um gögnin), öll `open=false` sjálfgefið. Kortið notar `forceUnmount` svo `FjallabakMap` er **only** í DOM meðan opið. | Próf `the map is closed by default and only mounts...`; `opening/closing the map does not trigger a new weather fetch...`; skjáskot (a)/(c) „opened“. |
| J3 — ein stöðuskýring per dálki | `ComparisonTable` notar `rowSpan` fyrir punkt sem er ekki `ok` EÐA vantar valinn tíma: EIN skýring í stað raðar af „—“. Hinn punkturinn heldur öllum sínum gildum óskertum. FB-08-fyrirvari er alltaf reiknaður af `id`, ekki slotti, svo hann fylgir réttum punkti eftir skipti. | Próf `shows ONE status note...` (telur nákvæmlega 1 tilvik í texta), `renders a network-error note...`, `shows the FB-08 area-unverified caveat...regardless of slot`; skjáskot (e). |
| J4 — ein „preceding hour“-skýring, sýnileg á báðum stöðum | Löng viðskeyti „(liðin klukkustund)“ fjarlægð úr `snjókoma`/`regn`/`hviða`-heitum; ein ný þýðingarlykil-setning (`fjallabakResearchPrecedingHourNote`, nefnir **aðeins** snjókomu/regn/hviðu — ekki `precipitation`, sem er ekki sýnd) birt bæði undir samanburðartöflunni og inni í opnuðu klukkustundagagna-disclosure. | Próf staðfestir textann á báðum stöðum (`liðna klukkustund` í `fjallabak-hourly-disclosure`); skjáskot (a)/(b). |
| J5 — tákn valkvæð | Engin tákn bætt við (lágmarkslausn, eins og eigandi bað um). | — |
| J6 — sjónræn sannprófun | Sjá næsta kafla. | — |
| Section 4 — tími/gagnaupplýsingar í „Um gögnin“ | Hrátt `anchor` og ISO-`fetchedAt` fjarlægð úr aðalsýn; ný `Disclosure` „Um gögnin“ sýnir Open-Meteo-uppruna, „Líkanakeyrsla: óþekkt“, og **mannlæsilegan** `anchor`/`fetchedAt` (gegnum `formatReykjavikHour`, ekki hrátt ISO) per punkt. Gagnavöntun/villa/FB-08-fyrirvari eru áfram í aðalsýn, ekki aðeins hér. | Próf `'Um gögnin' is closed by default...` staðfestir enginn hrár ISO-strengur ("2026-01-04T12:00:01") birtist neins staðar, opið eða lokað. |

## Próf

- **Markviss síðupróf** (`src/pages/FjallabakResearch.test.jsx`, endurskrifuð): **19 próf** (áður 13), öll vafin í `MemoryRouter` (J1 — Brand/ServiceNav þurfa Router-samhengi). Ný próf: shared-Header á öllum render-vegum, kort-mount-á-opnun/ómount-á-lokun, engin ný veðursókn við opna/loka, ein stöðuskýring (ekki röð af „—“), FB-08-fyrirvari fylgir ID eftir skipti, „Um gögnin“ aldrei hrátt ISO, stytt valkort-heiti.
- Hinar fimm Fjallabak-prófskrárnar (`dev/fjallabakResearch/*`, `fjallabakResearchPresentation.test.js`, `fjallabakUtcTime.test.js`) **ósnertar og óbreyttar** — 72 próf í þeim skrám; með 19 síðuprófunum eru **91/91 PASS** samtals.
- `npm run lint`: hreint.
- `npm run build`: tókst. D4-boolean endurstaðfest eftir þessa breytingu (sama aðferð og fyrri lotur): module-talning óbreytt (3054); `grep` fyrir `FjallabakResearch|FjallabakMapInner|__research/fjallabak|fjallabakUtcTime|parseUtcIso|buildExpectedUtcHours` í `dist/assets/*.js` → ekkert; sama leit í öllu `dist/` (þ.m.t. `.map`) fyrir `local-artifacts|points-manifest|OPEN_METEO_API_KEY|FJALLABAK_RESEARCH_VERIFY` → ekkert.
- `git diff --check`: hreint (aðeins góðkunn LF→CRLF-aðvörun, engin raunveruleg bil-/línuvilla).

## Sjónræn sannprófun (J6) — raunverulegur vafri, engin netköll

**Aðferð:** sérstakt, lykillaust Vite-ferli á porti **5190** (`--strictPort`, staðfest laust port fyrirfram, aldrei eigandans eigin ferli á 5173/5174 — þau voru staðfest ósnert bæði fyrir og eftir), stöðvað að lokinni keyrslu (`taskkill` á nákvæmlega það PID sem þetta ferli sjálft ræsti, staðfest með `netstat` fyrir/eftir). Playwright (`chromium`, þegar uppsett) með `page.route()` á `/__research/fjallabak/points` og `/weather` — tilbúin FB-07/FB-08-hnit (`lat≈10–11, lon≈20–21`, augljóslega og viljandi fjarri raunverulegu Íslandi til aðgreiningar) og tilbúin 168-tíma veðurgögn sett **áður en `goto`**, svo ekkert raunkall fer nokkurn tíma yfir vír á þetta ferli. Allar OSM-flísabeiðnir `route.abort()`-aðar. `lang`/`theme` sett með `addInitScript` beint í `localStorage` (JSON-strengir, `useLocalStorageState`-samningur), ekki um UI.

Handritið og öll sjö skjáskot liggja í [`evidence/browser/`](evidence/browser/) (`browser-check.mjs` + PNG-skrár), öll ótvírætt merkt synthetic í kóða/nöfnum.

**19/19 athuganir stóðust** yfir fimm atriði (a)–(e):

1. **(a) sími 360×800, IS, light** — fyrsta sýn: fyrirsögn, ham-borgaravalmynd (ServiceNav fellur saman rétt), samanburður sýnilegur strax, engin lárétt síðuskrun. Opnað: kort mountast (leaflet-container staðfest í handriti; stærð skoðuð á skjáskotum), klukkustundagögn og „Um gögnin“ opnast með réttu innihaldi, áfram engin lárétt skrun. Lyklaborð: kort-summary og fyrri-tíma-hnappur fókuserast og virka með Enter.
2. **(b) sími 360×800, EN, dark** — EN-titill, `dark`-class á `<html>`, engin lárétt skrun.
3. **(c) tölva 1280×800, IS, dark** — samanburður sýnilegur, kort opnast líka á tölvu.
4. **(d) tölva 1280×800, EN, light** — EN-titill.
5. **(e) sími, FB-08 í villu (`invalid_time_axis`)** — stöðuskýringin birtist **einu sinni** í aðalsýn með öll disclosure lokuð, FB-07 heldur öllum sínum raungildum, FB-08-fyrirvarinn er áfram sýnilegur fyrir ofan villuna, engin lárétt skrun.

Engin raunhnit, enginn lykill, ekkert raunnetkall (OSM aflokað, `/__research` stubbað á vafrastigi fyrir `goto`).

## Takmarkanir og STOP-atriði sem héldust

- Ekkert í `dev/fjallabakResearch`, auth, endpoints, UTC-parser, coverage/masking, provider-parametrum, Free/Pro/scoring/checkout, analytics eða `Header`/`ServiceNav`/`Brand`/`AppRoutes.jsx`/Vite-plugin var breytt.
- Þýðingartexti er áfram í main production bundle (C1, óbreytt, utan umfangs).
- Veðurtákn ekki bætt við (J5, valkvætt).
- „Fleiri veðurupplýsingar“ sem sérstakt disclosure var ekki útfært — í staðinn eru öll aukagildi (lágský/regn/skyggni/dagsbirta/snjódýpt) einfaldlega aukaraðir í sömu samanburðartöflu, sem er hitt leyfða valið í prompinu (einfaldara, eyðir engu gildi).
- Engin ný dependency.

## Afhending

- `src/pages/FjallabakResearch.jsx`, `src/pages/FjallabakResearch.test.jsx`, `src/i18n/translations.fjallabakResearch.js` — breytt.
- `docs/ai/tasks/ticket-507/ux-ui/evidence/browser/browser-check.mjs` + 7 PNG — ný sönnunargögn, synthetic merkt.
- Fyrri `#507`-skýrslur (`cc-report.md`, `cc-report-time-fix.md`, `chart-axes-report.md`, `demo-guide.md`, `point-selection.md`) **óbreyttar**.
- Ekkert stage/commit/push/deploy/Drive/GitHub-skrif. Eigandi ræður Git — nýju/breyttu skrárnar þurfa að fylgja saman í commit við næstu `#507`-breytingu.

## Næstu skref

Jonesy: `ux-ui/result-review.md` (ekki búið til af CC). Eigandi ákveður sýningu/samþykki.
