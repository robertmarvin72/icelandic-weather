# #513 — Jonesy result review (umferð 1) — 2026-12-14

Hlutverk: Jonesy (tæknilegur peer review á niðurstöðu). Ég innleiddi ekkert í repo; engin Git/Drive/GitHub-aðgerð, engin veður-/API-köll, engin `.env*`-opnun, `CURRENT.md` ósnert. Allar prófanir mínar eru í sandkassa utan repo.

## Niðurstaða: **REVISE** — þrjú skilyrði C1–C3 (öll smá, öll sönnuð)

Heildarmynd er góð: markviss rannsókn, ekkert live-kall (P1(b) virt), engin app-/api-/dev-breyting, enginn sigurvegari/heildareinkunn, skýr aðgreining SUPPORTED/HYPOTHESIS/UNKNOWN frá GO/PARTIAL/NO-GO, NOT_DONE fyrir söguleg tilvik án falskrar PASS, og heiðarleg skráning á avalanche.ca-bilun. Þrjú atriði þarf þó að laga áður en þetta fer á fund LÍV.

## Staðfest (sjálfstætt)

- `node interpretation-model.test.mjs` með berum node v22 (afrit í sandkassa): **16/16, exit 0** undir `TZ=UTC`, `America/New_York`, `Asia/Tokyo`. Ekkert vitest, engin imports — N2 uppfyllt. `docs/` er utan `include` í `vitest.config.js`, svo skriptan lendir ekki óvart í `npm test`.
- Tilvitnanir lesnar sjálfstætt (ekki úr skýrslu CC):
  - Open-Meteo docs: `snowfall` (preceding-hour sum, cm), `direct_radiation`/`diffuse_radiation` (preceding-hour mean, W/m²), `wind_speed_10m`/`wind_direction_10m` (instant), `wind_gusts_10m` (preceding-hour max), "Time always starts at 0:00 today and contains 168 hours" — rétt.
  - ISSW-2018 (Wright o.fl.): "5-10 m/s", McClung & Schaerer 7 / 10–25 / >25 m/s, "preliminary results with small sample sizes" — rétt, og CC merkir rétt að McClung sé keðjutilvitnun.
  - SLF Interpretation Guide: gale-force (>100 km/h meðalvindur) og wet-snow travel advice ("clear skies… strong supporting crust", "After warm, overcast nights…") — orðrétt rétt.
- Nýsnævi/hláka/birta-reglukortin eru innbyrðis samkvæm og forðast öll bönnuð fullyrðing (púður, skorpa, whiteout, snjóblinda).
- **Ekki endurkeyrt af mér** (tekið frá CC): `npm run lint`, `git status --porcelain`.

## Skilyrði (sönnuð villa hvert; aðeins það sem þarf)

**C1. `windowSum`/`windowIndices`: gluggi sem teygir sig fyrir upphaf raðar er sagður „full“, og ekki-tölugildi eru ekki grímuð.**
Sannað með eigin prófi á CC-skriptunni:
- `freshSnowSummary({snowfall: 168×0.1}, 10, 96)` → `{sumCm: 1.1, coverage: 1, status: "full"}`. `windowIndices` klippir gluggann við index 0 og `windowSum` reiknar `expected = indices.length`, svo 11 klst. teljast „full“ 96 klst. gluggi. Þetta er nákvæmlega sviðsmyndin sem prompt og líkanið sjálft lýsa (API gefur ekki fulla 96 klst. fortíð fyrir sérhvert T; "krefst fullrar væntrar þekju, annars partial") — hún er brotin, og prófin ná henni ekki (aðeins T=100).
- `[1, true, 2]` → sumCm 4, "full" (true → 1); `[1, "2", 2]` → sumCm **122** (strengjasamlagning), "full"; `[1, NaN, 2]` → sumCm null en coverage 1, "full". Próf 10b „excluded, never coerced“ **staðfestir bilunina** (`assert additionCorrupted === true`) og er merkt PASS — nafn og niðurstaða stangast á. `test-results.md` fullyrðir „öll tólf skilyrði prompt-listans þakin“, en einingamisræmi er í raun óprófað.
Lagfæring (nokkrar línur): `expected = windowHours` (ekki `indices.length`) — glugginn fyrir byrjun raðar telst vanta slot → `partial`/`coverage<1`; `windowSum` telur aðeins `Number.isFinite(v)`, annað = missing; skipta próf 10b út fyrir próf sem krefst `partial`/`sumCm=3` fyrir `[1,true,2]`, `[1,"2",2]`, `[1,NaN,2]`; bæta við prófi á T í byrjun raðar (t.d. T=10, 96 klst. → `partial`, coverage ≈ 0,11); leiðrétta fullyrðinguna um „öll tólf þakin“ í `test-results.md`; keyra aftur með berum node.

**C2. Vindmörkin eru fyrir meðalvindhraða (klst. meðaltal) en skriptan/líkanið beitir þeim á hviðu.**
ISSW-2018 (lesið af mér): "threshold in **average** wind speed 5–10 m/s", gögn = "hourly average wind speed" á Summit-stöð (hviða aðeins í Fig. 2B, ekki í þröskuldinum); SLF gale-force = "average speed > 100 km/h". `windTransportContext` flokkar `band(gust)`, og IS/EN dæmið í `interpretation-model-v0.1.md` segir „Hviða 20 m/s (rannsóknarbil 10–25 m/s…)“. Hviða er ekki meðalvindur, svo þetta ofmetur flutningsbil og fer yfir það sem heimildin styður. Auk þess lendir 25–27,8 m/s í „optimal_drifting_10_25ms“ þótt heimildin segi >25 m/s = scour (sannað: gust 26 og 27 → „optimal_drifting_10_25ms“).
Lagfæring: flokka `wind_speed_10m` (ekki hviðu) í bilin; sýna hviðu sem sér gildi án bils (eða sem „gust-to-mean“ athugasemd); laga mörkin (≥25 m/s → scour/yfir-bil, gale-force aðeins á meðalhraða); uppfæra IS/EN dæmi og reglu-/pseudocode-línurnar í líkaninu til samræmis; eitt próf sem sýnir að hviða 20 m/s með meðalvind 3 m/s gefur ekki rannsóknarbil.

**C3. Tvær orðalagsvillur í afurðum (staðhæfingar sem heimildin sjálf hrekur eða stangast á við sig).**
- (a) „`sunshine_duration` er EKKI til sem klukkustundabreyta … yfirhöfuð / structurally unavailable hourly“ er haldið fram sem „lykilleiðréttingu“ í `cc-report.md`, `research-report.md`, `test-results.md`. Raun: Open-Meteo-síðan hefur engan hourly-töflulið/skilgreiningu fyrir hana (aðeins daily og 15-mín), **en** nafnið er í „Additional Variables And Options“-lista í hourly-hlutanum án lýsingar. Rétt orðalag: „ekki með klukkustundar-skilgreiningu í skjölun (aðeins daily/15-mín skjalfest); nafnið er í hourly additional-lista án lýsingar; óstaðfest hvort/hvernig fáanleg; ekki í núverandi samningi“. Ekki fullyrða „ekki hægt“.
- (b) Líkanið og kóðakomment segja „deila með 7 fyrir mm vatnsgildi / 7:1 hlutfall“. Skjölunin segir sjálf: "divide by 7 … E.g. 7 cm snow = 10 mm" — setningin er innbyrðis ósamkvæm (7 cm/7 = 1 mm, ekki 10 mm; dæmið gefur ×10/7). Skrá hana sem **ósamkvæma provider-setningu**, ekki gefa upp einn stuðul og alls ekki nota hana (líkanið notar hana hvort eð er ekki í reikningi — þá nægir að taka „deila með 7“ út og skrá ósamræmið).
Lagfæring: leiðrétta orðalag á þessum stöðum (research-report, test-results gagnaframboðstafla, cc-report, interpretation-model, komment í `.mjs`).

## Athugasemdir (ekki skilyrði)

- **N1.** `circularMeanDegrees([359,1])` skilar **360**, ekki 0 (úttakið í `test-results.md` sýnir „circularMean: 360“). Prófið leyfir `>359`. Eðlileg normalíserun er `% 360` → 0; óskaðlegt þar sem fallið er ónotað, en laga með C1 ef þið eruð að breyta skriptunni hvort eð er.
- **N2.** Líkanið segir „gluggar 24/48/96h“, prompt og kóði 24/48/72/96. Samræma töfluna.
- **N3.** Líkan segir ský „<30% / >70%“, kóði merkir allt >30% sem `overcast_context` (50% → overcast_context, sannað). Laga orðalag annaðhvort í kóða eða líkani. SLF-tilvitnunin gildir um *nætur*; kóðinn tekur meðalský yfir allan frostkaflann (líka dag) — taka fram sem takmörkun í líkani.
- **N4.** `transportableSnowLikely` er `true` við 1 m/s hviðu ef nokkur snjókoma er í síðustu 6 klst. (sannað) — nafnið lofar meira en það reiknar (það segir bara „snjór til staðar“). Endurnefna (`recentSnowPresent`) næst þegar skriptan er snert.
- **N5.** SLF-síðutöl sem ég sá eru 26/27/30; ef þið vitnið í síðutal í skýrslu, sannreynið (CC skráði engin síðutöl — í lagi).
- **N6.** Rekjanleiki heimilda er til fyrirmyndar: fetched yes/no, lesdagur, UNVERIFIED-VIA-FETCH fyrir avalanche.ca, endursögn merkt sem endursögn.

## Næsta skref

CC lagar C1–C3 (aðeins `research/*.mjs`, `test-results.md`, líkan/skýrslu/cc-report orðalag), keyrir bert node aftur og skráir exact command/exit. Ég yfirfer í umferð 2 (endurkeyri mín próf). Þetta er umferð 1 af 2 áður en ég stoppa og spyr eiganda.

## Ripley lokamat umferðar 1 — 2026-12-14

**REVISE C1–C3.** Lesið CC/Jonesy og rannsóknarkóða/skýrslu. C1/C2 eru sýndir gallar í requested window/coverage og temporal samanburði; próf sem sannar coercion-galla með PASS er ekki rétt hegðunarstaðfesting. Ripley las einnig Open-Meteo docs beint: sunshine er sýnilegt í Hourly Additional-lista, því „ekki til hourly yfirhöfuð“ er ekki studd ályktun. Ekki ný veðurköll eða appbreyting.

Þröngt lagfæringarprompt umferð2 undirbúið. Í C2 þarf auk þess að halda til haga að wind_speed_10m er skjalfest instant, ekki sjálfkrafa hourly average úr ISSW-heimild; ekki skipta einfaldlega gust fyrir speed og kalla rannsóknarmörk staðfest. Engin ný hönnun, mögulegt að sleppa ósambærilegri band-classification og halda lýsandi vindgildum. Fyrri artifacts varðveitt, ný skýrslu/review pointers fyrir fix-lotu.
