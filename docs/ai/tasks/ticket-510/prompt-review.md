# #510 — Ferðaveður / Route Weather, ný síðuslóð

## Ripley prompt v1 — 2026-12-12

**Til Jonesy: prompt-review eingöngu, APPROVED eða REVISE. Ekki innleiða.** Lesinn nýjasti [#510](https://github.com/robertmarvin72/icelandic-weather/issues/510). Eigandi heimilaði 2026-12-12 leiðréttingu CURRENT.md, lokun fyrri #508-framkvæmdar í verkferli og virkjun #510 í PROMPT_REVIEW. Þetta er ekki execution-prompt.

## Markmið

Endurnefna notendasýnilega þjónustu í **Ferðaveður** (IS) / **Route Weather** (EN) og færa síðuna úr `/winter-route` í `/route-weather`. Núverandi tungumálakerfi gildir, engin ný `/is`-/`/en`-forskeyti. Engin áframsending eða gömul síðuslóð er krafa; nota einfalda nýja route-skráningu. Innri WinterRoute-heiti, skrár og `/api/winter-route*` haldast.

## Núverandi grunnur og afmörkun

- `src/AppRoutes.jsx`: Route path `/winter-route`, component WinterRoute. Núverandi UI-inngangur er m.a. Footer-tengill í `src/components/Footer.jsx`, `footerWinterRoute` textalykill.
- `src/pages/WinterRoute.jsx`: Helmet title og h1 nota geometryTitle; fyrir val default-heading, eftir val raunverulegt Frá→Til-par. Uppfæra heiti/title án að fjarlægja gagnlegt leiðarheiti. Síðutitill skal bera Ferðaveður/Route Weather bæði fyrir og eftir leiðarval, t.d. `Ferðaveður · Eltum Veðrið` og `Reykjavík → Akureyri · Ferðaveður · Eltum Veðrið`. Halda dynamic h1 eftir leiðarval; default h1 og inngangstenglar bera nýja þjónustuheitið.
- Núverandi e2e-próf nota page.goto('/winter-route'); lifandi prófainngangur þarf nýju síðuslóðina, API-matcherar mega ekki breytast.
- Varðveita #508 þéttan færðarlista/hópun og #509 textaval; engin UI-endurhönnun, leiðar-/gagna-/útreikningsbreyting eða almenn refactor/endurnefning.

## Framkvæmd eftir samþykki

1. Lesa AGENTS.md/CLAUDE.md, docs/ai/README.md og CURRENT.md. Leita markvisst að síðuslóðinni og sýnilegu Winter Route-heiti í route/footer/nav, i18n, metadata/SEO/canonical/OG og sitemap/robots ef það er til. Ekki opna .env eða sækja ný gögn fyrir þessa breytingu.
2. Færa route og núverandi innri tengla í `/route-weather`, nýta sama component og tungumálastillingar. Uppfæra raunverulega notendasýnilega i18n-texta/title/lýsigögn sem eiga við þessa síðu. Ekki gera nafnlyklaskipti eða endurnefna WinterRoute.jsx, DOM IDs, analytics-identifiers, data-testid eða API-slóðir vegna yfirborðsleitar.
3. Skoða núverandi URL-parsing og varðveita studdar query/hash-breytur ef þær eru raunverulega notaðar. Ekki bæta við nýrri deep-link virkni eða láta eldri athugasemdir um routeId teljast sönnun um að síða lesi það. Ekki breyta fixed-route API-samhæfni.
4. Uppfæra viðeigandi síðutitil/meta-description/canonical eða aðrar fyrirliggjandi síðu-tilvísanir. Ekki búa til nýtt SEO/sitemap-kerfi ef ekkert er til. Ekki handbreyta generated dist eða sögulegum skjölum, rannsóknarskrám, snapshot-sönnunargögnum í docs eða eldri ZIP-pökkum. Núgildandi sjálfvirk próf mega fá nýja navigation-slóð; ekki endurvinna gömul próf að öðru leyti.
5. Engin redirect-/alias-keðja, ný þjónusta, dependency, API-breyting, tungumálaforskeyti eða önnur umfangsaukning. Ef raunveruleg nauðsynleg hindrun krefst slíks: útskýra minnstu viðbót og fá eigandaákvörðun fyrst.

## Markviss samþykkt og prófun

- Ný slóð opnast gegnum raunverulega route-skráningu og beint URL á IS/EN; footer leiðir þangað og sýnir Ferðaveður/Route Weather. Nota núverandi tungumálastillingar.
- document.title ber nýtt heiti fyrir val og eftir raunverulegt leiðarval; uppfæra viðeigandi description/canonical ef til staðar. Leiðarheiti má áfram vera sýnilegt í titli/h1 þegar leið er valin.
- Núgildandi notendatenglar vísa ekki á gömlu slóðina; `/api/winter-route*` er óbreytt. Söguleg docs/prófgögn eru leyfð leitarniðurstaða og eru ekki lagfærð af handahófi.
- Markviss AppRoutes/Footer/i18n/page-próf eftir því sem breyting snertir; bæta við litlu regression-prófi ef ný route/title-hegðun er ekki varin. Ekki keyra alla routing-matrixu eða coverage vegna heitis og URL.
- Raunverulegur browser: IS/EN, sími/tölva, ný slóð og footer-navigation; velja Frá/Til og Sýna leið, einn leiðarkostur og tímaval, kort og #508-færðarframsetning varðveitt. Fyrirliggjandi fixtures/stub-upstream má nota, skrá það heiðarlega. Engin ný raunkeyrsla allra leiða krafist. Lint/build.
- Skrá hvað var prófað og hvað var ekki, engin production-/tækjaprófun fullyrt án framkvæmdar.

## Afhending

Eftir Jonesy APPROVED gefur Ripley út approved-prompt-v1.md og CURRENT → READY_FOR_CC. CC færir í CC_IN_PROGRESS áður en innleiðing hefst, skrifar cc-report.md og skráir slóðina/CURRENT → CC_COMPLETE þegar lokið. Engin stage/commit/push/deploy/GitHub-skrifun/lokun miða.

MVP: stöðva þegar heiti/URL og viðeigandi checks virka. Valfrjáls snyrting eða söguleg WinterRoute-kóðaheiti eru ekki hindrun. Ekki stofna nýja viðbótarlotu sjálfvirkt.

## Jonesy review v1 — 2026-12-12

**Verdict: APPROVED.** Prompt-review eingöngu; ekkert innleitt, engin appbreyting, Git eða GitHub-aðgerð. Forsendur prompt v1 staðfestar read-only gegn núverandi kóða (afrit af repo með #508 + F1; ekki opnað .env, engin ný gögn sótt). Umfang er lágmarkslausn og samræmist bindandi eigandatilskipun 2026-11-13. Atriðin hér fyrir neðan eru **ekki blokkerandi** og eiga að fylgja approved-prompt-v1.md sem skýringar; þau kalla ekki á aðra Ripley-umferð.

### Staðfest
- Route skráð á **einum** stað: `src/AppRoutes.jsx:199` (`/winter-route` → `WinterRoute`). Eini notendatengill: `src/components/Footer.jsx:68` (`footerWinterRoute`). Engin nav/header/Landing-tengsl, engin tilvísun í index.html, manifest.json eða public.
- **Ekkert sitemap, robots.txt, canonical, meta description eða OG** fyrir þessa síðu. `WinterRoute.jsx:2134–2136` setur aðeins `<title>`. Skref 4 í prompt skreppur því saman í titilinn; ekki búa til neitt nýtt.
- Síðan les **engar** query/hash-breytur úr URL (engin `useSearchParams`/`location.search`/`location.hash`; `URLSearchParams` eru aðeins notuð til að byggja API-beiðnir). Skref 3 er því tómt; ekki bæta við deep-link.
- `vercel.json` rewrite `/(.*)` → `/` og PWA `navigateFallback` ná sjálfkrafa yfir `/route-weather`; engin breyting nauðsynleg. `navigateFallbackDenylist` snertir ekki þessa slóð.
- `WinterRoute` notar hvorki `pathname` né `useLocation`; ~60 `initialEntries={["/winter-route"]}` í `WinterRoute*.test.jsx` eru óvirkar strengir og **þarf ekki** að breyta (ekki gera það, forðast churn).
- Þjónustuheiti birtist aðeins á tveimur stöðum í i18n: `winterRouteDefaultHeading` (IS „Veður á vetrarvegum", EN „Winter road weather") og `footerWinterRoute` (IS „Færð Rauðavatn–Vík", EN „Rauðavatn–Vík road status"; úrelt leiðarsértækt orðalag). Engin próf bera textana sem bókstaf.

### Skýringar fyrir CC (ekki blokkerandi)
1. **Titill/h1 án nýs lykils:** endurnýta `winterRouteDefaultHeading` sem þjónustuheiti (gildi → „Ferðaveður"/„Route Weather"; lykill óbreyttur). Titill: `geometryApplied ? "{leið} · {þjónustuheiti} · {Eltum Veðrið|Chase the Weather}" : "{þjónustuheiti} · {vörumerki}"`. Þannig forðast „Ferðaveður · Ferðaveður · Eltum Veðrið" fyrir leiðarval. h1 helst `geometryTitle` (leið eftir val, þjónustuheiti áður). Breytingin er nokkrar línur í `WinterRoute.jsx` + tvö i18n-gildi.
2. **e2e-endurnefning verður að vera akkeruð.** `tests/e2e/winter-route-ticket-{486,491,502,503}.spec.js` hafa hver eitt `page.goto("/winter-route")`, en líka API-matchera `**/api/winter-route**` sem innihalda strenginn `/winter-route`. Blind leit-og-skipti myndi brjóta API-matcherana. Skipta **aðeins** `page.goto("/winter-route")` (og valfrjálst lýsingartexta í `describe`).
3. **Footer.test.jsx** notar `t = (k) => k`, svo hann sannar aðeins href. Uppfæra href-væntingu í `/route-weather` og bæta við litlu prófi sem les raunverulegt IS/EN-gildi `footerWinterRoute` úr þýðingum (Ferðaveður/Route Weather).
4. **AppRoutes.test.jsx** mockar ekki `./pages/WinterRoute` í dag. Nýtt route-próf þarf `vi.mock("./pages/WinterRoute", …)` með data-testid stub (annars hleðst raunveruleg síða með Leaflet/fetch). Prófa að `/route-weather` vinnur. **Ekki** festa hegðun gömlu slóðarinnar í prófi (hún verður NotFound, sjá 6); eigandi gæti síðar viljað áframsendingu.
5. **Titilpróf:** page-prófin mocka Helmet sem fragment, þannig að `<title>` birtist í DOM og má lesa með `container.querySelector("title")` (fyrir/eftir leiðarval, IS/EN). `document.title` í raunverulegu Helmet staðfestist í Playwright.
6. **Samþykkt áhætta (ákvörðun eiganda):** engin áframsending; `/winter-route` fellur á `NotFound`. Tenglar/bókamerki frá #486 og eldra og útprentaðar slóðir brotna. CC á að skrá þetta í cc-report.md sem þekkta, samþykkta afleiðingu.
7. **„Beint URL á IS/EN":** túlkað sem sama `/route-weather` í báðum tungumálum með núverandi tungumálastillingu (engin `/en/route-weather`, þótt `/en/blog` og `/en/northern-lights` séu til). Prompt segir þetta nú þegar; CC ætti ekki að túlka „beint URL á EN" sem beiðni um forskeyti.
8. **Raunverulegur browser:** nota núverandi Playwright-specs 486/491/502/503 (þau nota stub-upstream) eftir akkeruðu `goto`-uppfærsluna í stað ad-hoc skriftu; skrá heiðarlega að upstream er stubbað. Ef specs keyra ekki í umhverfi CC: skrá það, ekki ætla niðurstöðu.
9. Engin kerfi keyrð með vefslóð sem lykil (analytics, affiliate-holder í `App.jsx` lyklar á `pathname` í minni og virkar sjálfkrafa fyrir nýja slóð).

### Stöðvunarskilyrði (óbreytt)
Ef CC finnur raunverulega þörf fyrir áframsendingu, nýtt SEO-kerfi, API-breytingu eða endurnefningu innri lykla/skráa: stöðva og fá eigandaákvörðun. Engin lykla-/skráaendurnefning, ekkert snert í `api/winter-route*`, #508-hópun eða #509-textavali.

**Næsta skref:** Róbert → Ripley: „Jonesy búinn að reviewa prompt" (Ripley býr til approved-prompt-v1.md og setur CURRENT → READY_FOR_CC).

