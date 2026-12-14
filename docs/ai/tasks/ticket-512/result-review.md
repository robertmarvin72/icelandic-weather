# #512 — result-review, umferð 1

## Jonesy result-review v1 — 2026-12-14

Hlutverk: Jonesy (tæknilegur peer review). Ekkert innleitt eða lagað af mér; engin Git/Drive/GitHub-aðgerð, engin live veður-/API-köll, engin `.env*`-opnun, ekki opnað `points.csv`. Allar mínar prófanir keyrðar á tilbúnum gögnum í einangruðu umhverfi (ekkert hnitagildi er endurtekið hér).

## Niðurstaða: REVISE (fjögur lítil, sýnd atriði C1–C4; engin ný hönnun)

Kjarninn er réttur og vel gerður: audit, katalog, par-cache, `?ids=` API og A/B-reglan standast sjálfstæða prófun. Fjórir gallar fundust sem ég gat sýnt fram á; hver er ~1–5 línur. Þeir ættu að laga áður en birt er. Ef eigandi vill spara CC-umferð er þeim hentugt að Ripley lagi þá beint með prófi (eins og N1/N2 í #511) — ákvörðun eiganda, ekki mín.

## Skilyrði (REVISE)

**C1. Kortið gerir ekki `fitBounds` — flest merki eru utan sjónar við opnun.**
`FjallabakMapInner.jsx` sendir bæði `center`/`zoom={11}` **og** `bounds` í `MapContainer`. Í react-leaflet 5.0.0 hefur `center+zoom` forgang (`if (center != null && zoom != null) setView … else if (bounds != null) fitBounds`), svo `bounds` er hunsað. Í alvöru Chromium (production-build af síðunni, tilbúið API, raunverulegt Leaflet): með raunverulegri dreifingu tíu punkta (~56 × 60 km kassi) eru **2 af 10 merkjum í sjónmáli á tölvu (1264×320) og 0 af 10 á síma (374×320)** við opnun. DOM-talning CC (`.leaflet-marker-icon` = 10) sér merki sem eru utan sjónar, og jsdom-prófin mocka Leaflet, svo hvorugt grípur þetta; skjáskot CC (grátt kort, engin merki) sýnir það reyndar. Prompt krafðist fitBounds fyrir alla punkta. **Lagfæring (staðfest hjá mér):** sleppa `center`/`zoom` þegar `bounds` er til staðar (`<MapContainer bounds={bounds} boundsOptions={{ padding: [24, 24] }} …>`) — þá eru 10/10 í sjónmáli á tölvu og síma. Bæta við athugun sem mælir merki *innan* korts-ramma (ekki bara fjölda).

**C2. A/B-víxl á sama pari meðan sókn þess er í gangi festir „Sæki veður…“ að eilífu.**
Pair-effectið í `useFjallabakResearch.js` hefur `[points, idA, idB]` sem deps og `return () => controller.abort()`. Víxl A/B breytir `idA/idB` → cleanup *aflýsir* sókninni sem er í gangi → nýja keyrslan sér sama kanóníska lykil (`key === loadedPairKeyRef.current`) og hættir án þess að sækja aftur. Niðurstaða: sókn aflýst, engin ný, `weatherStatus` helst `"loading"`. Sýnt með prófi sem heiðrar `AbortSignal` (CC-prófin nota stub sem hunsar signal og resolvar strax). Lagfæring: láta effectið ráðast af kanóníska lykilstrengnum (`const pairKey = points && idA && idB ? canonicalPairKey(idA, idB) : null; … [points, pairKey]`) svo víxl keyrir hvorki cleanup né effect. Bæta við prófi með signal-heiðrandi fetch: velja nýtt par → víxla áður en svar kemur → svar birtist.

**C3. Hjálpartexti við punktaval segir enn „FB-07 / FB-08 eru afmarkaðir rannsóknarpunktar Fjallabaks“.**
`translations.fjallabakResearch.js` (`fjallabakResearchPointPickerHint`, IS+EN) var ekki uppfærður. Með tíu punktum (átta UNKNOWN, FB-08 AMBIGUOUS) er textinn rangur (nefnir aðeins tvo) og fullyrðir svæðisaðild — gegn N5 („sameiginlegur fyrirvari segir ekki að allir séu staðfest innan Fjallabaks“). Sést í báðum skjáskotum CC (m.a. með FB-10/FB-01 valið). Lagfæring: hlutlaus texti, t.d. „FB-01–FB-10 eru afmarkaðir rannsóknarpunktar; svæðisaðild er óstaðfest nema annað sé sýnt; ekki staðfestir nafngreindir staðir“ (IS+EN). Titillinn má vera áfram ef fyrirvarinn er hlutlaus og sést við hvern ekki-FB-07 punkt (hann gerir það).

**C4. `dev/fjallabakResearch/plugin.test.js` er háð git-ignoreraðri einkaskrá — CI fellur.**
Prófin þrjú kalla `/weather` með raunverulega `.local-artifacts/ticket-507/points-manifest.json` (athugasemd í skránni viðurkennir það). `vitest.config.js` tekur með `dev/**/*.test.js` og `ci.yml` keyrir `test:coverage` á hreinum checkout, þar sem skráin er ekki til → `404 manifest_unavailable` í stað `400 unknown_id`. Sýnt: keyrði prófið án skrárinnar → 3/3 falla (`expected 404 to be 400`). Lagfæring: `vi.mock("./manifest.js")` (eða injectable slóð) með tilbúnu tveggja-punkta manifesti (tilbúin hnit), svo prófið sanni M1 án einkagagna.

## Sjálfstæð sannprófun (staðfest rétt)

- **API/cache:** `api/fjallabak-research.test.js`, `snapshotCache.test.js`, `points.test.js`, `core.test.js` + `fjallabakResearchPresentation.test.js`: 101/101 PASS undir UTC, America/New_York, Asia/Tokyo.
- **Mín eigin API-próf (8) PASS:** sjálfgefið kall, `?ids=FB-07,FB-08`, öfug röð og `%2C` deila **einum** bucket (2 upstream alls); 17 ógild form (autt query/`ids`, eitt id, tvítekning, hástafir, bil, þrjú id, aukabreytur, tvíteknar `ids`, óþekkt id, `ids[]`, `IDS`, …) → 400, 0 upstream; `FB-01/FB-10` + `FB-10/FB-01` = eitt par, annað par +2 köll; allar 45 pör → nákvæmlega 45 buckets, ≤90 köll; rétt hnit á rétt id; bilun í einu pari hefur engin áhrif á annað og stale kemur aðeins úr eigin lastGood pars; nýtt par án sögu fær villu án lánaðra gilda; svar ber 10 punkta (`id/lat/lon/areaUnverified` eingöngu, aðeins FB-07 `false`), `results` tveir, enginn `ele`/`coverage`/lykill; samtímis beiðnir (báðar raðir) → single-flight (2 köll), ólík pör → aðskilin; 405 og `key_missing` → 0 upstream.
- **Viðmót (jsdom):** `FjallabakResearch.test.jsx` (29 próf, þ.m.t. 7 ný) + presentation-próf: 55/55 PASS undir UTC, New_York, Tokyo.
- **Lestur:** `points.js` (tíu færslur, aðeins `id/lat/lon/areaUnverified`, engin `ele`), `snapshotCache.js` (Map af bucket, engin sameiginleg `lastGood`, stale reiknað við hverja afgreiðslu), `fjallabak-research.js`, `pickPairSlot`/`canonicalPairKey`, hook (stale-svars-vörn á `loadedPairKeyRef` virkar fyrir A→B→A röð), DEV `plugin.js` óbreytt (M1: unknown id hafnað áður en auth/budget — rétt í kóða; prófið sjálft er C4).
- **Cache-kostnaður í skýrslu** (45×96×2 = 8640 köll/24h per heitt instance, eitt par ≈192) er rétt reiknað og orðað sem takmörkun, ekki kvóti.
- `point-audit.md`: engin hnitagildi, aðeins booleans; FB-07/08 samræmd; flokkun óbreytt; UNKNOWN meðhöndlað sem „óstaðfest“, ekki höfnun.

## Athugasemdir (ekki skilyrði)

- **N1.** `results` kemur í röð *fyrsta beiðanda* bucketsins (ekki kanónískri röð eins og prompt N1 sagði); client uppflettir á id svo engin áhrif. Má laga í leiðinni.
- **N2.** Við pair-bilun heldur `weatherById` (merge) gögnum punkta úr fyrra pari; sá punktur birtist án villumerkis við hlið punktsins sem bilaði. Gögnin eru raunveruleg fyrir þann punkt (með eigin `fetchedAt`), svo ekki rangt; ekki aðgerð nú.
- **N3.** Ég keyrði ekki aftur: fulla `vitest run`, `lint`, `build`, `dist/`-lekaskönnun, `git status` (frá CC; ég byggði aðeins afmarkaða síðu í mínu umhverfi). Ráðlegt að eigandi keyri `npm run build` og leiti í `dist/` að `customer-api.open-meteo.com`, `OPEN_METEO_API_KEY`, `points-manifest`, `"ele"` fyrir birtingu.
- **N4.** `fullPage`-skjáskotið sýnir endurtekinn sticky-haus (Playwright-gripur) og grátt kort af því flísar eru lokaðar — samþykkt.

## Óprófað (NOT_TESTED — eigandi, eftir deployment)

Raungæði átta nýju punktanna (cc-report checklist: 01/02, 03/04, 05/06, 09/10, ≤8 ný customer-köll); noindex/`Cache-Control` á raunslóð; kortið á síma með raunflísum; Open-Meteo skilmálar um skyndiminni/birtingu. **#512 getur ekki orðið full-PASS** án raunstaðfestingar nýju punktanna. Verstafall kostnaðar (öll 45 pör) er opinbert og óauglýst — eigandi ætti að vita það áður en birt er.

## Næsta skref

Lagfæra C1–C4 (CC eða Ripley skv. ákvörðun eiganda) og láta mig staðfesta stuttlega (umferð 2). Ég breyti ekki `CURRENT.md`.

## Ripley lokamat umferðar 1 — 2026-12-14

**REVISE vegna C1–C4.** Lesið CC/Jonesy og sjálfstætt staðfest kóðaforsendur: MapContainer fær center/zoom samhliða bounds; pair-effect cleanup er tengt idA/idB; IS/EN hint nefnir enn aðeins FB07/08 og svæðisaðild; plugin-test hefur ekkert manifest-mock. Jonesy sýndi raunvafra-/async-/clean-checkout bilanir. Engin full test/lint/build endurkeyrsla hér, því hún leysir ekki þessar sýndu eyður í eldri prófum.

Kjarninn/API/pair-cache og heimildir ekki endurhönnuð. Ripley undirbjó afmarkað prompt umferð 2 fyrir þessar fjórar leiðréttingar og nauðsynleg regression-próf. Fyrri approved-v1 og CC-skýrsla varðveitt; engin framkvæmd óyfirfarins prompts. Engin live/key/Git/Drive/GitHub/deployment aðgerð.
