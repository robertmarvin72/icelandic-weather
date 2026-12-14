# #511 — Óauglýst production-birting Fjallabaksfrumgerðar

## Ripley — initial prompt, umferð 1 — 2026-12-14

**Til Jonesy-review. Ekki keyrsluprompt.**

Heimild: eigandi bað um að byrja á #511. Heimild í [miða #511](https://github.com/robertmarvin72/icelandic-weather/issues/511) nær til opinbers aðgangs án innskráningar á `/research/fjallabak`, ekki sjálfkrafa til birtingar einkahnita/GPS-frumgagna. Markmið er sýning á fundi LÍV 7. janúar 2027. Engin deployment/Git-heimild fylgir þessu prompti.

### Núverandi staða, read-only skoðun Ripley

- #507 og UX/UI-lota hennar eru samþykkt. Eigandi hefur sýnt raunveður á báðum punktum. #484 er áfram PARTIAL.
- AppRoutes lazy-import er innan DEV-skilyrðis; production inniheldur ekki rannsóknarsíðuna.
- `useFjallabakResearch` sækir `/__research/fjallabak/points` og `/weather`; þetta er Vite-only middleware, ekki production API.
- `dev/fjallabakResearch/plugin.js` les git-hunsað `.local-artifacts/ticket-507/points-manifest.json`; points-svar skilar hnitum til loopback-clients. Þetta manifest má ekki einfaldlega færa í public/server_data eða opinbert svar.
- Núverandi veðurkjarni hefur staðfest 168 UTC-tíma/11 breytur, maskun og 96h-sögu. Per-process anchor/cache og varanleg rannsóknarprófunarkvóti eru DEV-lausn, ekki production-cache eða dreifð beiðnatakmörkun.
- Vercel er þegar með SPA rewrite og backend/auth-helper. Production customer-lykill hefur áður verið staðfestur af eiganda en ekki athugaður nú. Ekki lesa/prenta lykla.
- Hook hefur `weatherStatus=error` en síðan þarf að sýna raunverulega endpoint-villu skýrt, ekki endalausa hleðslu. Þetta er nauðsynlegt innan nýju production-gagnaleiðarinnar.

### Fyrsta afmarkaða skref — birtingarhæf gögn og framkvæmanleg tenging

Lesa AGENTS/CLAUDE, docs/ai/README/CURRENT, nýjustu #511-lýsingu, docs/open-meteo-auth.md, #507 point-selection/approved-v2/UX-prompt og niðurstöður. Skoða núverandi route/hook/síðu, Vite-miðlag, manifest/core og sambærilegar server/cache-aðferðir. Ekki endurrannsaka #484 eða biðja Jón aftur um almennar upplýsingar.

1. Finna hvort til sé **skýr heimild fyrir opinberri birtingu nákvæmra sýnatökuhnita FB-07/08**. Vinnsluheimild eða innri demo-heimild nægir ekki. Skrá uppruna heimildar ef hún er til; ekki afrita einkahnit í skýrslu.
2. Ef hún vantar: leggja fram einfaldasta afmarkaða valið fyrir eiganda: annaðhvort skýr heimild fyrir þessum tveimur hnitum eða tveir veðursýnatökupunktar úr viðeigandi opinberri heimild með heimild til endurnotkunar. Ekki velja nýja punkta eða endurnefna FB-auðkenni hljóðlega. Óstaðfest svæðisaðild er áfram fyrirvari, ekki sönnun um einkarétt eða bann við birtingu.
3. Skila stuttri production-tengingartillögu með nákvæmlega þeim reitum sem þurfa til clients (kort þarf samþykkt sýnatökuhnit). Server-geymsla ein og sér felur ekki hnit sem kortið birtir. Hrá GPX/track/ele og einkamanifest þurfa ekki að fara til clients.
4. Velja einfaldasta raunhæfa cache/beiðnatakmörkun með fyrirliggjandi þjónustum. Skýra stöðu milli serverless-instances: ekki fullyrða að process-Map sé dreifð vörn. Leggja til cache-líftíma, afmarkaðan endurnýjunartakt, concurrent-miss dedup og kvóta/takmörkun sem heldur customer-köllum í skefjum. Ekki byggja almennt cache-framework eða bæta dependency/þjónustu við.

**Afhending þessarar fyrstu lotu:** `docs/ai/tasks/ticket-511/production-readiness.md` með heimildarstöðu, lítilli gagnaleiðartillögu og einni skýrri næstu ákvörðun ef þarf. Engin app-innleiðing, schema-migration, ný veðurköll eða deployment í þessari lotu. Þetta er markviss undirbúningur vegna sýnilegs einkagagnamarks, ekki krafa um fulla release-úttekt. Niðurstaðan er ekki fullyrðing um að #511 sé lokið.

### Fyrirhuguð innleiðing eftir að nauðsynlegar forsendur liggja fyrir

Þetta er umfang næsta keyrsluprompts, **ekki heimild til að sleppa skrefinu að ofan**:
- Public lazy route, bein slóð/refresh, enginn navigation/sitemap-tengill; route-specific X-Robots-Tag eða meta robots, án SEO-áhrifa á aðrar síður.
- Afmarkað API með tveimur server-leyfðum punktum, föstum breytum/tímabili/customer-host, validation á ids og aðferð; engin notandastýrð hnit/provider/URL/variables eða public fallback.
- Samþykkt public projection; einkagögn og lykill aðeins server-side; ekki hrá upstream-svör/villur/URL í svörum/loggum. Skilgreint cache og beiðnatakmörkun áður en endpoint verður opinbert.
- Endurnýta gildisprófun og UTC-rök, varðveita 96h-sögu, sameiginlegt tímaval, maskun, IS/EN/UX og FB-08-fyrirvara ef sami punktur er áfram notaður. Anchor/cache má ekki festast til æviloka server-ferlis eða vísa í ósamræmt UTC-dagabil.
- Skýrar endpoint-/hlutabilanir, engin endalaus loading-sýn. Engin ráðlegging um færi/aðkomu eða stigagjöf.
- Markviss API/hook/UI/cache/noindex próf, lint/build; athuga client/sourcemap/responses fyrir leyndarmálum/einkagögnum með tilbúnum gögnum fyrst. Production-gagnasókn og mobile/refresh staðfest eftir sérstaklega heimilaða birtingu; enginn mock-PASS fyrir production.

### Mörk og STOP

Engar breytingar á camping/aurora/scoring/Free-Pro/checkout. Engar nýjar dependencies eða þjónustur. Engin afritun GPS-frumgagna, einkamanifests eða lykla í tracked skrár; ekki lesa .env/lykilgildi. Engin public-provider köll. Engin Git/GitHub/Drive-skrif eða deployment. Vantar birtingarheimild eða nýja innviði: skila skýrum afmörkuðum ákvörðunarlið, ekki innleiða framhjá hindrun. Ekki enduropna samþykkta UX-vinnu eða setja optional polish sem blocker.

### Prófun og skýrsla þessarar lotu

Read-only audit og skjalaafhending; engin þörf á fullri test/lint/build keyrslu þar sem enginn keyrslukóði breytist. Vísa á raunverulegar skrár og greina staðfestar staðreyndir frá tillögum/óprófuðu. CC fylgir CURRENT-lífsferli og skrifar cc-report.md. Jonesy result-review, síðan Ripley lokamat fyrir þessa undirbúningslotu. Ekki merkja heildar-#511 PASS fyrr en production-skilyrði hans eru staðfest.


## Jonesy review v1 — 2026-12-14

**APPROVED með K1–K6.** Fyrsta umferð. Þetta er read-only undirbúningslota (eitt skjal, enginn keyrslukóði), svo skilyrðin eru fá og einbeitt að því sem getur annars klikkað: hver ákveður um hnitin, hvað „cache/kvóti“ þýðir í raun á Vercel, og eitt leyfisatriði sem var ekki í promptinu. Ég sendi ekkert veðurkall, las engan lykil/`.env` og snerti hvorki Git, Drive né GitHub.

### Hvað ég staðfesti í kóða og skjölum
- AppRoutes: lazy-import rannsóknarsíðunnar er innan `import.meta.env.DEV` (línur ~162–236) — staðfest. Production hefur því enga síðu.
- `vercel.json`: SPA-rewrite `/(.*) → /` er til; `headers`-færsla fyrir `/research/decision-quiz` er fordæmi fyrir slóðarsérstakt header; `functions["api/**/*.js"].includeFiles = "server_data/**"` — sem þýðir að allt í `server_data/` fylgir **öllum** api-föllum (því má einkamanifest ekki fara þangað, eins og Ripley segir).
- `docs/open-meteo-auth.md`: production-lykill er **eigandastaðfestur (2026-10-20), ekki sannreyndur**; Preview óþekkt; sameiginlegi `resolveOpenMeteoAuth` fellur aftur á public-host utan Production, en `api/_lib/winterRoute/forecastFetch.js` (`resolveWinterRouteForecastAuth`) gerir það **aldrei** í neinu umhverfi — rétt fordæmi fyrir nýja endapunktinn (customer-only, engin public-varaleið).
- Cache-fordæmi: `api/_lib/winterRoute/cache.js` — module-minni, TTL (5/15 mín.), „last known good“ glugga (30/60 mín.) og single-flight; skjalfest sem **ekki** dreift. Það passar við lýsingu Ripley á process-Map.
- `api/forecast.js` notar `Access-Control-Allow-Origin: *` og `Cache-Control: no-store`; hvorugt á að afrita óhugsað í nýja endapunktinn (sjá K3, K5).
- Hook setur `weatherStatus="error"` en síðan notar það aðeins til að slökkva á tímahnöppum (taflan sýnir „Sæki veðurgögn…“ áfram) — Ripley hefur rétt fyrir sér að þetta þarf að laga í production-leiðinni (ég skráði þetta sem N5 í UX-review).
- `Footer.jsx` hefur tilvísun í Open-Meteo með hlekk (`footerDataBy` + `https://open-meteo.com/`), en rannsóknarsíðan notar ekki Footer; hún sýnir „Open-Meteo“ aðeins sem texta inni í lokuðu „Um gögnin“ (sjá K4).

### Skilyrði (K) — verða í approved-prompt
- **K1 — Heimildarskrefið er ákvörðun eiganda, ekki fundur CC.** CC hefur hvorki Drive né (öruggt) GitHub. Skref 1 afmarkast við: leita í repo/`docs/ai`/CURRENT að **skráðri** heimild fyrir opinberri birtingu hnitanna og skrá „fannst ekki í repo“ ef svo er. CC má **ekki** álykta heimild af FB-auðkennum, „innri demo-heimild“ eða því að punktarnir hafi verið valdir í #484/#507. Ef CC getur ekki lesið texta #511 skráir hann „ekki lesið“ og giskar ekki; Ripley (sem hefur GitHub-tengi) bætir viðeigandi heimildartexta (án hnita) við í `ticket-511/` **áður** en CC keyrir ef hún vill að hann sé notaður. Ripley skrái einnig **hvort GitHub-repo sé opið eða lokað**: ef það er opið jafngildir tracked hnitaskrá opinberri birtingu. Skýrslan endar á **einum** ákvörðunarlið fyrir eiganda.
- **K2 — Valkostir hnita: þrír, ekki tveir, og geymslustaður nefndur.** Skýrslan setur fram: (a) skýr heimild eiganda/Jóns fyrir nákvæmum FB-07/08-sýnatökuhnitum; (b) tveir punktar úr opinberri heimild með endurnotkunarleyfi (án þess að endurnefna FB-auðkenni hljóðlega); (c) **nálguð birtingarhnit** (t.d. 2 aukastafir ≈ 1 km, merkt „áætlað“) á korti/í svari, á meðan server notar nákvæm sýnatökuhnit fyrir veðurkallið — krefst samt samþykkis eiganda, en minnkar nákvæmni þess sem verður opinbert; skýra að veðurgildin séu þá enn fyrir nákvæma punktinn. Fyrir hvern valkost: hvar server-hliðar hnit eru geymd í production — tracked skrá í `api/_lib/…` (háð K1-svari um repo-sýnileika), Vercel-umhverfisbreyta **án** `VITE_`-forskeytis (krefst nýrrar deployment-ar), eða annað — og að `server_data/**` er ekki valkostur (fylgir öllum föllum). Engin hrá GPX/track/ele til client.
- **K3 — „Cache/takmörkun“ verður að vera sönn og tölusett.** Tillagan á að greina þrjú lög og segja hvað hvert tryggir: (1) module-minni (fordæmi `winterRoute/cache.js`; **ekki** dreift; hver heit instance hefur sitt eintak); (2) **Vercel CDN** með `s-maxage` á fastri, færibreytulausri slóð: skv. Vercel-skjölunum sem ég las er svar úr föllum aðeins CDN-cache-að þegar `Cache-Control` hefur `s-maxage`, GET/HEAD, ekkert `no-store`/`private`; cache-ið er **svæðisbundið** („segmented by region“); `stale-while-revalidate` og `stale-if-error` eru studd; villusvör (5xx) eru ekki cache-uð; **skjölin segja ekki** hvort cache-lykillinn inniheldur query-streng — CC má ekki fullyrða það og tillagan á að ganga úr skugga um/hanna svo að það skipti ekki máli (t.d. hvaða query-strengur sem er → `400` **án** upstream-kalls); athuga að núverandi proxy-venja er `no-store`, svo opinbert cache-header er meðvituð undantekning, og villusvör verða `no-store`; (3) **reiknuð efri mörk** customer-kalla á sólarhring með nefndum forsendum (TTL, fjöldi punkta, fjöldi svæða/instance), ekki orðin „haldið í skefjum“. Ef harður þverinstance-kvóti er talinn nauðsynlegur má nefna sameiginlegt ástand (Neon/Postgres) sem **valkost merktan sem nýtt schema** og eigandaákvörðun, ekki innleiða eða leggja til sem sjálfgefið.
- **K4 — Open-Meteo-tilvísun er skilyrði fyrir opinberri birtingu.** Open-Meteo-leyfið er CC BY 4.0; síðan (pricing) segir að tilvísun sé skilyrði **einnig fyrir greidd/viðskiptaleg not**, og leyfissíðan krefst hlekks „next to any location Open-Meteo data are displayed“ (dæmi: „Weather data by Open-Meteo.com“ → `https://open-meteo.com/`). Rannsóknarsíðan sýnir í dag aðeins ólinkaðan texta inni í lokuðu „Um gögnin“ og notar ekki Footer. Tillagan á að gera sýnilega, hlekkjaða tilvísun á síðunni að hluta af production-leiðinni og skrá að „indicate if changes were made“ (maskun/afleiðsla) fái stutt orðalag. Ég er ekki lögfræðingur; eigandi staðfestir áskriftarskilmála sína. Geymsla/cache/opinber birting er hvorki leyfð né bönnuð í þeim síðum sem ég las (ekki tekið fram) — skýrslan á að merkja þetta „óstaðfest“, ekki „leyft“.
- **K5 — Atriði sem næsta keyrsluprompt þarf að hafa (skráð nú, ekki innleidd):** (i) `X-Robots-Tag: noindex` sem **header** í `vercel.json` fyrir slóðina (fordæmi: `/research/decision-quiz`), því SPA-rewrite skilar sömu `index.html` og client-meta sést ekki öllum skriðurum; **ekki** `Disallow` í robots.txt fyrir slóðina (það birtir slóðina og kemur í veg fyrir að skriðari sjái `noindex`); enginn sitemap-/valmyndartengill; (ii) nýi endapunkturinn er **same-origin** (ekki `Access-Control-Allow-Origin: *` eins og `api/forecast.js`); (iii) production-kóði í `api/**` má ekki flytja inn úr `dev/` — kjarninn (`core.js`) þarf að flytjast í `api/_lib/…` og dev-pluginið að flytja hann inn þaðan; (iv) vinnsla anchor/ás: anchor verður til við sókn, geymd gögn bera sinn eigin anchor, og dagamörk UTC (sókn rétt eftir miðnætti) fá skilgreinda meðhöndlun — ekki sama „fryst til æviloka ferlis“ og í dev; (v) skilgreind merking fyrir „gögn eldri en max-stale“ (t.d. sama 60 mín. fordæmi og `FORECAST_MAX_STALE_MS`): hvað notandi sér, því valkvæða „Eldri gögn“ (C3) verður nú viðeigandi fyrir opinbera síðu.
- **K6 — Afhending og skýrleiki.** Promptið nefnir bæði `production-readiness.md` og `cc-report.md`: `production-readiness.md` er innihaldið; `cc-report.md` er stutt (≤1 síða): lesnar skrár, **staðreyndir vs tillögur** (greinilega merkt), staðfesting á „engum kóða breytt“ með skrifvörðu `git status`, og að CURRENT-lífsferli var fylgt. Lykilstaða er skráð „eigandastaðfest 2026-10-20, ekki sannreynd“ (eins og í `open-meteo-auth.md`); CC les ekki `.env*` og prófar engan lykil. CC skrifar ekki result-review og breytir engum keyrslukóða, prófum eða stillingum í þessari lotu.

### Athugasemdir (engin krefst leiðréttingar nú)
- 7. janúar 2027 gefur um 3 vikur; tillagan má vera stutt — ein síða með ákvörðunarlið er betri en full úttekt (í samræmi við „lágmarkslausn“-ákvörðun eiganda).
- Fjöldi `api/*.js` fall-skráa er nú þegar um 17 (auk cron); ég veit ekki hvaða Vercel-áskrift gildir, svo ég fullyrði ekkert um function-fjölda-takmörk. Skýrslan má nefna hvort ný skrá bætir við fjölda, en það er ekki skilyrði.
- Ég hef ekki skoðað `public/` (robots/sitemap); CC athugar hvort þar sé fyrirliggjandi robots.txt/sitemap sem nefnir slóðina.

### STOP (viðbót)
STOP ef niðurstaða K1 er „engin heimild“ og eigandi hefur ekki valið (a), (b) eða (c) — þá er engin framhald á innleiðingu, aðeins ákvörðunarliðurinn. STOP ef nokkur tillaga krefst nýrrar þjónustu/dependency/schema án þess að vera merkt sem eigandaákvörðun.

### Handoff
Ripley: fella K1–K6 inn og gefa út `approved-prompt-v1.md` í `ticket-511/` án nýrrar review-umferðar; bæta við heimildartexta úr #511 og repo-sýnileika (K1) ef þú vilt að CC noti þá. Næst CC. Ég skoða skýrsluna sjálfur gegn kóða og skjölum; ég prófa ekkert í production og sendi engin veðurköll.
