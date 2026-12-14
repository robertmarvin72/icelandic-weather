# #513 — Jonesy result review, lagfæringar (umferð 2) — 2026-12-14

Hlutverk: Jonesy. Ég innleiddi ekkert í repo; engin Git/Drive/GitHub-aðgerð, engin veður-/API-köll, engin `.env*`-opnun, `CURRENT.md` ósnert. Allar prófanir mínar eru í sandkassa utan repo.

## Niðurstaða: **PASS** — C1–C3 lagfærð og sönnuð; athugasemdir N1–N3 (ekki skilyrði)

## Staðfest sjálfstætt

- **Prófin:** `node interpretation-model.test.mjs` (bert node v22, afrit í sandkassa): **22/22, exit 0, 0 FAIL** undir `TZ=UTC`, `America/New_York`, `Asia/Tokyo`.
- **Prófin grípa gömlu villurnar (mutation):** ný prófaskrá keyrð gegn v1-útgáfunni af `interpretation-model.mjs` → **14/22, 8 falla**: C1-regression (T=10/96h), `WINDOW-SUM-CORE`, true/streng/NaN-prófið, C2-prófin þrjú (speed 3/gust 20; gust 26/27; recentSnowPresent), circularMean (360≠0) og N3 mixed-cloud. Þ.e. prófin eru ekki innantóm.
- **C1 (eigin probes á v2):** T=10/96h → `partial`, sum 1,1, coverage 0,115 (var `full`/1). T=100 og T=95 (96 klst. til) → `full`. T=0/24h → `partial`. `[1,true,2]`, `[1,"2",2]`, `[1,NaN,2]`, `[1,Infinity,2]`, `[1,undefined,2]` → allt sum 3, coverage 0,667, `partial` (strengurinn gaf áður 122). Allt-null → `null`/`unknown`. Regnsumma í hláku-kafla og meðalský hunsa líka ekki-tölugildi; `NaN` í hita rýfur kafla.
- **C2:** gust 26/27/30 → fastur `windResearchBandApplied: "not_applied …"`; engin band-flokkun á hviðu né `wind_speed_10m`. Ripley/CC halda rétt til haga að `wind_speed_10m` er *instant* (staðfest við fyrri skoðun skjölunar) og skipta ekki bara hviðu út fyrir hraða. Tölurnar lifa aðeins sem `WIND_RESEARCH_REFERENCE_MS` (ekki í reikningi). `transportableSnowLikely` → `recentSnowPresent` (N4).
- **C3:** `sunshine_duration` nú „óstaðfest hourly semantics/raunframboð“ í research-report, líkani, test-results og cc-report-fixes; „deila með 7/7:1“ horfið úr líkani/kóðakommenti og aðeins ósamræmið skráð (heimildin: nafnið er í hourly Additional-lista, engin hourly-skilgreining — samræmist því sem ég sá). Eina eftirstandandi „structurally unavailable“ varðar *landslag/aspect* (ekki veðurbreytu) — rétt.
- **N1–N3 frá fyrri umferð:** `circularMean([359,1])` = **0** (líka [350,10]=0, [90,270]=180, [359.97,0.01]=0); 24/48/72/96 samræmt; ský `<30 / 30–70 / >70` með `mixed_sky_context` og „ekki staðfest að þetta sé næturský“-fyrirvari.
- **Heiðarleiki skjala:** `test-results.md` byrjar á „fyrri 16/16 er úrelt“-nótu, scenario-tafla merkir einingamisræmi `NOT_TESTED` (ekki lengur „þakið“), `cc-report.md` varðveitt óbreytt, ný `cc-report-fixes.md`. GO/PARTIAL/NO-GO í líkaninu nefnir áfram nákvæma afmarkaða framsetningu (vindur: „lýsandi gildi + nýsnjósamhengi“, NO-GO fyrir bil/vindhjúp/snjóflóð); „vindbil“ er horfið úr næsta-skrefs-kaflanum.
- **Ekki endurkeyrt af mér:** `git status` (CC: aðeins `CURRENT.md` + `ticket-513/`). Lint ekki nauðsynlegt: `eslint.config.js` nær aðeins yfir `**/*.{js,jsx}`, `.mjs` undir `docs/` er utan þess; `vitest.config.js` `include` nær ekki til `docs/`.

## Athugasemdir (ekki skilyrði)

- **N1.** IS/EN vinddæmið í líkaninu segir „flytjanlegur snjór EKKI til staðar skv. þessari einföldu athugun“. `recentSnowPresent=false` þýðir aðeins *engin líkanreiknuð snjókoma síðustu 6 klst.*; eldri laus snjór er ekki útilokaður (SLF: nýsnævisvandi nær „up to a few days after“). Orða sem „engin líkanreiknuð snjókoma síðustu 6 klst.“ næst þegar skjalið er snert.
- **N2.** `thawRefreezeSummary` parar hláku- og frostkafla sem liggja sitt hvorum megin við vantandi hitaslot (sannað: `[2,NaN,-1]` → thaw[0], freeze[2] → mynstur). Gamalt (v1), merkt HYPOTHESIS, svo óskaðlegt fyrir rannsókn; ef þetta verður að raunkóða þarf að greina „gat milli kafla“ sem unknown.
- **N3.** `recentSnowPresent` er `true` við hvaða summu >0 jafnvel þótt `recentSnowfallStatus` sé `partial`; úttakið sýnir stöðuna, svo í lagi — halda stöðusviðinu með ef þetta verður að birtingu.

## Heildarmat fyrir Ripley

Afhendingin uppfyllir `approved-prompt-v1/v2`: fjórir vísar með rekjanlegum heimildum, executable offline-próf (bert node), 0 live-köll, söguleg tilvik NOT_DONE án falskrar PASS, engin app/api/dev/vercel/package-breyting. Ekki þörf á þriðju umferð; engin eigandaákvörðun opin frá mér. Eftir standa eigandamál utan þessa reviews: hvort/hvenær á að heimila live-raunpróf (sérstök heimild), og að endurgjöf LÍV (fundur 14. jan. 2027) staðfesti túlkunina — hvorugt er hluti af þessari lotu.

## Ripley lokamat — 2026-12-14

**PASS fyrir samþykkta rannsóknarafhendingu v1/v2.** Jonesy PASS C1–C3. Ripley endurkeyrði sjálfstætt `node docs/ai/tasks/ticket-513/research/interpretation-model.test.mjs`: **22/22 PASS, exit0**. Read-only git status sýnir aðeins CURRENT og ticket-513; engin apppróf/build nauðsynleg. Jonesy heimildarendurlestur/mutation/nonUTC próf eru honum eignuð, ekki endurkeyrð hér.

Mat per vísi, aðeins sem tillaga að framtíðarframsetningu:

| Vísir | Ripley-mat | Nákvæm afmörkun |
|---|---|---|
| Nýsnævi | GO | Líkanreiknaðar24/48/72/96h snjókomusummur með raunþekju og sögu/spá aðgreiningu; ekki púðurmat. |
| Hláka/endurfrysting | PARTIAL | Lýsandi lofthitamynstur/rannsóknartilgáta; ekki skorpa/harðfenni. Gagnagat má ekki verða staðfest samfelld hláka→frost-röð. |
| Birta | GO | Sýnileg dagsbirta/skýjahula/skyggni, ekki whiteout/flat-light/snjóblinduúrskurður. |
| Vindur | GO | Aðskilin hraða-/hviðugildi og líkanreiknuð snjókoma í skilgreindum glugga með coverage; engin vindflutningsband/skor. |

**NO-GO fyrir staðfest snjófæri/púður/skorpu/whiteout/vindflutnings- eða snjóflóðamat með þessum gögnum.** N1 orðalag „flytjanlegur snjór ekki til staðar“ leiðrétt í IS/EN í líkaninu; 0 líkanreiknuð ný snjókoma útilokar ekki eldri lausan snjó. N2/N3 skráð sem skýr mörk fyrir mögulega innleiðingu, ekki ný rannsóknarlota. Engin breyting á rannsóknarkóða í lokamati.

Live NOT_RUN utan v1/v2 heimildar; söguleg tilvik NOT_DONE vegna vantaðra varðveittra gagna/óháðra athugana. Þau eru ekki merkt PASS og ekki skilyrði til að ljúka heimilaðri offline-rannsókn. Fullt upphaflegt issue-viðmið um raun-/söguleg próf er því ekki fullyrt uppfyllt. Eigandi velur hvort #513 lokast sem afmarkað rannsóknarafrek með þessum takmörkunum eða stendur opinn fyrir þær; engin sjálfvirk GitHub-lokun eða ný lota.

CURRENT → CLOSED fyrir þessa afhendingu. Næsta minnsta tillaga er gluggasnjókomusummur með coverage á núverandi síðu, í sér innleiðingarprompti eftir eigandaheimild, ekki fjórir víðtækir færisvísar í einu. Engin ný veðurköll/key/.env/app/Git/Drive/GitHub/deployment aðgerð.
