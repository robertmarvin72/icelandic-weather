# #511 — CC-skýrsla, undirbúningslota (K1–K6)

**Tegund:** read-only audit/skjalaafhending. Engin kóðabreyting, engin ný veðursókn, engin key-lesning, engin Git/Drive/GitHub-skrif.

## Lesnar skrár (val, ekki tæmandi)
`issue-source.md`, `prompt-review.md`, `approved-prompt-v1.md` (ticket-511); `docs/open-meteo-auth.md`; `dev/fjallabakResearch/{plugin,core,manifest}.js`; `src/pages/{FjallabakResearch,FjallabakMapInner}.jsx`; `src/hooks/useFjallabakResearch.js`; `api/_lib/winterRoute/cache.js`; `api/forecast.js`; `vercel.json`; `.gitignore`; `docs/ai/tasks/ticket-507/{point-selection,approved-prompt-v1,cc-report,cc-report-time-fix,demo-guide,result-review*}.md`.

## Staðreyndir vs. tillögur
Afhendingarskjalið (`production-readiness.md`) merkir hvern kafla sérstaklega sem **staðreynd** (beint lesið úr nefndri skrá/skjali) eða **tillögu** (mitt mat, krefst eigandaákvörðunar). Dæmi: að `.local-artifacts/ticket-507/points-manifest.json` er git-hunsað er staðreynd (`git check-ignore -v` keyrt, `.gitignore` lína 19); að 2 aukastafir gefi "kílómetra-stærðargráðu" nálgun er tillaga/viðbót úr Jonesy-samþykktu prompti, ekki ný mæling framkvæmd hér.

## Helstu niðurstöður
- **K1:** engin skráð heimild fyrir opinberri birtingu nákvæmra FB-07/FB-08-hnita fannst í repo. Miðatexti sjálfur (úr `issue-source.md`) útilokar að aðgangsheimild ein nægi. Engin ályktun dregin af FB-auðkennum/innri-demo.
- **K2:** þrír valkostir settir fram með nákvæmum geymslustöðum (tracked `api/_lib/**` vs. Vercel-umhverfisbreyta án `VITE_` vs. opinber-þegar-heimiluð punktar), `server_data/**` útilokað sem valkostur (fylgir öllum API-föllum skv. `vercel.json` `functions.includeFiles`).
- **Item 3:** staðfest með beinum kóðalestri að client notar í dag aðeins `id`/`lat`/`lon` (aldrei `ele`) — nákvæm lágmarks-reitalisti til client gefinn.
- **K3:** þrjú lög aðgreind (module-minni per-instance, Vercel CDN `s-maxage` með skráðum takmörkunum/óvissum úr Vercel-skjölum, reiknuð efri mörk `192 × N köll/sólarhring` þar sem `N` = óþekktur fjöldi samtímis heitra instances). Harður þver-instance kvóti aðeins nefndur sem Neon/Postgres-valkostur, ekki innleiddur.
- **K4:** Open-Meteo CC BY 4.0 + tilvísunarskilyrði staðfest úr leyfis-/verðlagningartexta; núverandi ólinkaður texti í lokaðri disclosure staðfestur með beinum JSX-lestri. Geymslu-/cache-leyfi merkt "óstaðfest", ekki "leyft".
- **K5:** fimm atriði skráð fyrir næsta prompt (noindex-header, same-origin, api/_lib-flutningur kjarna, anchor-per-sókn í stað module-frystingar, max-stale notendasýn) — ekkert innleitt.
- **Kafli 7:** skýrslan endar á einum ákvörðunarlið: (a)/(b)/(c) úr K2, engin valin hér.

## Staðfesting á „engum kóða breytt"
```
$ git status --porcelain
 M docs/ai/CURRENT.md
?? docs/ai/tasks/ticket-511/
```
Engar breytingar utan `docs/ai/CURRENT.md` (CURRENT-lífsferli) og nýju `docs/ai/tasks/ticket-511/` skránna sjálfra (`production-readiness.md`, `cc-report.md` — þessar tvær skrár). `prompt-review.md`/`approved-prompt-v1.md`/`issue-source.md` voru þegar til staðar fyrir þessa keyrslu (Ripley/Jonesy). Engin skrá í `src/`, `api/`, `dev/`, `vercel.json`, test- eða config-skrá snert.

## Lykilstaða
`OPEN_METEO_API_KEY`: "eigandastaðfest 2026-10-20, ekki sannreynd" (sbr. `docs/open-meteo-auth.md`). Ekkert `.env*` lesið, enginn lykill prófaður eða skoðaður í þessari lotu.

## CURRENT-lífsferli
READY_FOR_CC → CC_IN_PROGRESS staðfest (sett við upphaf þessarar lotu) → þessi `cc-report.md` → CC_COMPLETE (sett strax eftir þessa skrá). CC skrifar **ekki** `result-review.md` — það er Jonesy. Engin breyting á keyrslukóða, prófum eða stillingum í þessari lotu.

## STOP
Þetta er undirbúningur, ekki framkvæmd. Fyrirhuguð app-innleiðing úr samþykkta promptinu er áfram utan þessarar lotu og bíður eigandaákvörðunarinnar í `production-readiness.md` kafla 7. #511 er ekki merkt lokið hér.
