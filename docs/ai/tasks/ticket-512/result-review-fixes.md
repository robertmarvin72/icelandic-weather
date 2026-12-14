# #512 — result-review, lagfæringar C1–C4 (umferð 2)

## Jonesy result-review-fixes v1 — 2026-12-14

Hlutverk: Jonesy (tæknilegur peer review). Ekkert innleitt eða lagað af mér; engin Git/Drive/GitHub-aðgerð, engin live veður-/API-köll, engin `.env*`-opnun. Allar mínar prófanir keyrðar á tilbúnum gögnum í einangruðu umhverfi (engin hnitagildi endurtekin hér).

## Niðurstaða: PASS fyrir C1–C4

Allar fjórar lagfæringar standast sjálfstæða sannprófun. Engin þriðja umferð nauðsynleg. **#512 í heild er ekki full-PASS**: raungæði átta nýju punktanna og raun-production eru NOT_TESTED og bíða eiganda.

## Sjálfstæð sannprófun

- **C1 (kort):** `FjallabakMapInner.jsx` sendir nú aðeins `bounds` + `boundsOptions={{ padding: [24, 24] }}` (engin `center`/`zoom`). Byggði síðuna með raunverulegu react-leaflet 5 og keyrði í raunverulegu Chromium með tilbúnum tíu punktum (~56×60 km dreifing, API stubbað, flísar lokaðar): **10/10 merki innan ramma á tölvu (1264 px) og 10/10 á síma (374 px)** — mældi bounding-box hvers merkis gegn `.leaflet-container`. (Fyrir lagfæringu: 2/10 og 0/10 hjá mér.) Skjáskot CC af síma sýnir merkin á kortinu.
- **C2 (hook):** effectið ræðst nú af `pairKey` (kanónískur strengur), request-ids leidd með `pairKey.split("|")`, `[pairKey]` eru tæmandi deps — engin lint-bæling. Mitt eigið próf úr umferð 1 (A/B-víxl meðan sókn er í gangi, signal-heiðrandi fetch) sem féll þá **stenst nú**. Nýtt próf CC (deferred fetch, `aborted === false`, engin aukasókn, svar birtist) stenst. **Mutation-próf:** setti gömlu deps (`[points, idA, idB]`) aftur í mitt eintak → bæði prófin falla (2 failed); lagfæringin endurheimt → standast. Prófið grípur því villuna í raun.
- **C3 (texti):** `fjallabakResearchPointPickerHint` nú hlutlaus í IS og EN („FB-auðkenni vísa til rannsóknarpunkta … Svæðisaðild getur verið óstaðfest.“ / „FB-xx ids refer to …“); engin tilvísun í FB-07/FB-08 eða fullyrt svæðisaðild; server-katalog fyrirvarar óbreyttir.
- **C4 (M1-próf):** `plugin.test.js` mockar `./manifest.js` (tilbúið FB-07/FB-08 manifest) og `./verificationBudget.js` (spy). Fimm próf: `FB-01` eitt sér, `FB-01`+`FB-07`, `FB-99`, non-verify — öll 400/`unknown_id`/0 upstream/0 `recordAttempt`; jákvætt samanburðarpróf: `FB-07,FB-08` í verify-ham nær til budget. **Keyrði prófið í mínu umhverfi þar sem engin `.local-artifacts` er til: 5/5 PASS** (áður 3/3 féllu með 404) — CI-hreint checkout-vandamálið er leyst.
- **Próf:** `FjallabakResearch.test.jsx` + presentation + mitt C2-próf: 57/57 PASS undir UTC, America/New_York, Asia/Tokyo; `dev/`-prófin 5/5 PASS undir UTC og New_York. Lestur á kóða og þýðingum staðfestir að ekkert annað breyttist (v1-skrár óbreyttar skv. CC).

## Athugasemdir (ekki skilyrði)

- **N1. Frávik frá mörkum prompts.** `approved-prompt-v2.md` (C4) bannaði „að færa/eyða einkamanifesti til að prófa þetta“; cc-report-fixes segir að CC hafi *tímabundið fjarlægt* raunverulega `.local-artifacts/ticket-507/points-manifest.json` til að staðfesta hreinan checkout og síðan endurheimt. Ég staðfesti með skráarlista að skráin er til (189 bæti, breytingartími óbreyttur frá því fyrir lotuna) — ekkert tap. Prófið er mockað og þarf ekki slíka aðgerð; mælt með að CC geri ekki slíkt aftur. Ekki blokkari.
- **N2.** Athugasemd í `FjallabakMapInner.jsx` vísar á `ux-ui/evidence/browser` — röng slóð (á að vera `ticket-512/evidence/browser`). Aðeins texti.
- **N3.** Tekið frá CC, ekki endurkeyrt af mér: full `vitest run` (8741/8748; sjö bilanir ótengdar Fjallabak: 5 WinterRoute-tímamörk + 2 flöktandi full-suite próf sem CC segir standast í einangrun), `lint`, `build`, `dist/`-lekaskönnun, `git status`. Ég gat ekki endurkeyrt þær hér. Ráðlegt að eigandi keyri `npm run build` og leiti í `dist/` að `customer-api.open-meteo.com`, `OPEN_METEO_API_KEY`, `points-manifest`, `"ele"` fyrir birtingu.
- **N4.** Frá umferð 1 óbreytt (ekki hluti lotunnar): `results` í röð fyrsta beiðanda bucketsins (N1 í fyrra review), og gögn úr fyrra pari haldast í `weatherById` við pair-bilun. Engin aðgerð.

## Óprófað (NOT_TESTED — eigandi, eftir deployment)

Raungæði átta nýju punktanna (checklist í `cc-report.md`: 01/02, 03/04, 05/06, 09/10, ≤8 ný customer-köll); `X-Robots-Tag: noindex` og `Cache-Control` á raunslóð; kortið á síma með raunflísum; Open-Meteo skilmálar um skyndiminni/opinbera birtingu. Verstafall kostnaðar (öll 45 pör, 8640 customer-köll/24h per heitt instance) er opinbert og óauglýst — eigandi ætti að vita það áður en birt er. Commit gerir öll tíu hnit opinber í opinberu repo (samkvæmt heimild `publication-approval.md`) — Git er þitt.

## Mörk

Allar breytingar innan heimilaðs umfangs lotunnar (kort, hook, þýðing, DEV-próf, tengd próf/browser-script/docs). Ég breyti ekki `CURRENT.md`; #512 og GitHub-miði ekki lokuð á grundvelli offline-smíði.

## Ripley lokamat — 2026-12-14

**PASS fyrir offline-innleiðingu og C1–C4.** Sjálfstætt lesið review/skýrslu og kóðaforsendur: bounds án center/zoom, pairKey-effect, hlutlaus IS/EN texti og manifest/budget mocks. Ripley endurkeyrði allar **12 markvissu skrárnar: 166/166 PASS**. Lint/build/full-suite og raunvafrasönnun eru eignuð CC/Jonesy, ekki endurkeyrð hér. Jonesy staðfesti 10/10 merki innan ramma á síma/tölvu og deferred-swap regression sjálfstætt; engin þriðja umferð nauðsynleg.

Ferlishliðrun: CC greindi frá tímabundinni fjarlægingu einkamanifests þrátt fyrir skýrt bann prompts; Jonesy staðfesti endurheimt og ekkert tap. Þetta var óþarft og á ekki að endurtaka; hreinn checkout skal sannast með mocked filesystem/manifest eða einangruðu afriti, ekki hreyfingu frumgagna. Engin slík aðgerð í lokayfirferð Ripley.

CURRENT CLOSED fyrir smíði/lagfæringar, **#512 í heild áfram PARTIAL** þar til nýju átta raungögnin eru staðfest. Næst eigandi getur prófað production-build með tilbúnum gögnum; plain npm run dev sýnir viljandi aðeins eldri tveggja-punkta DEV-safnið. Eftir eigandastýrða birtingu: velja 01/02,03/04,05/06,09/10 einu sinni hvert og staðfesta raunveður/gagnagöt, síma og kort. Engin ný provider-köll, key/.env-lestur, stage/commit/push/deploy/GitHub-/Drive-skrif hér.

Kostnaðartakmörkun stendur: cache er per-par/per-instance; samfelld notkun allra 45 para getur kostað um 8640 customer-köll/24h per heitt instance, eitt par um192. Ekkert hard distributed quota. Þetta er ekki sjálfvirk sókn allra para.

## Heildarlokamat #512 — production-samþykki — 2026-12-14

**PASS fyrir umbeðið MVP; #512 tilbúið til lokunar eiganda.** Eftir afmarkaða Node ESM-lagfæringu (production-import-fix.md; native Node regression, 39/39 próf, lint/build PASS) staðfesti eigandi fyrst að production virkaði aftur. Eigandi hefur nú staðfest: **„Öll pörin virka og allir tíu punktarnir sjást á kortinu í síma.“** Þetta svar kemur eftir afmarkaðan prófunarlista 01/02,03/04,05/06,09/10 með veðri, tímaflakki og hitasögu; production-virkni nýju átta og kortsýn allra tíu á síma telst eigandastaðfest. Ekki fullyrt um mældan API-kallafjölda, tæmandi hráa 168-slot greiningu eða veðurfulltrúagæði í landslagi.

Fyrri Jonesy PASS fyrir C1–C4 og Ripley 166/166 staðfesting standa. Fyrri NOT_TESTED/PARTIAL um eigandaprófun nýju punktanna er leyst af þessari production-samþykkt. Rannsóknarflokkanir UNKNOWN/AMBIGUOUS, fyrirvarar um svæðisaðild/færi/aðkomu, cache/kostnaðartakmörkun og aðrir áður skráðir óstaðfestir rekstrarþættir eru áfram óbreyttir; engin ný rannsóknar-/öryggisfullyrðing.

Engin frekari lota nauðsynleg fyrir samþykkt MVP. CURRENT áfram CLOSED; engin GitHub-lokun, Git-skrif eða ný veðurköll framkvæmd af Ripley.
