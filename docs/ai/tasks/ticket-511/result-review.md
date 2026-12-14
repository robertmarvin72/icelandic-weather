# Jonesy result-review v1 (undirbúningslota) — 2026-12-14

Hlutverk: Jonesy (tæknilegur peer review). Ekkert innleitt, engin Git/Drive/GitHub-aðgerð, engin veður- eða API-köll.

## Niðurstaða: PASS (aðeins undirbúningslotan)

Lotan var lesið-og-tillaga (`production-readiness.md`). Hún stenst K1–K6 úr prompt-review. **#511 í heild er ekki PASS og ekki lokað** — birting, lyklar, live-prófun og Open-Meteo skilmálar eru eftir og á ábyrgð eiganda.

## Staðfest (óháð CC-skýrslu)

- **K1 (heimild):** CC fann enga skráða heimild í repo fyrir birtingu hnita; ákvörðunin er sett fram sem ein ákvörðun eiganda (a)/(b)/(c). Ég get ekki grepað repo í heild (enginn device-shell), tek „ekkert fundið“ frá CC; ticket-507 skjöl sem ég hef lesið eru í samræmi.
- **K2 (hnit/geymsla):** þrír valkostir og geymslustaðir tilgreindir. Rétt: rekjanleg skrá í opinberu repo = bein birting; Vercel env-breyta án `VITE_` er möguleg; `server_data/**` útilokað.
- **K3 (varnir):** þrjú lög og mörk `192 × N` — sjá N2/N3 hér að neðan.
- **K4 (attribution):** Open-Meteo CC BY 4.0, tengill „next to any location Open-Meteo data are displayed“. Núverandi texti á síðunni er ótengdur og inni í lokuðu disclosure. Footer.jsx hefur Open-Meteo tengil, en hann er ekki „next to“ gögnunum (ég prófaði ekki hvort footer birtist á þessari síðu).
- **K5/K6:** fimm atriði í K5; skýrslan stutt; `git status --porcelain` (skv. CC) sýnir aðeins `M docs/ai/CURRENT.md` og `?? docs/ai/tasks/ticket-511/`. Lyklastaða rétt skráð: „eigandastaðfest 2026-10-20, ekki sannreynd“.
- Ég opnaði ekki `.env*`.

## Athugasemdir (engin er blokkari fyrir þessa lotu; N1–N3 fara inn í næsta prompt)

**N1. Kafli 3 „nákvæmir reitir til client“ er ónákvæmur.** Samkvæmt `plugin.js` + UI-notkun þarf client: `points: [{id,lat,lon}]` (kort notar ekki `ele`) og weather `{anchor, results:[{id,status,errorClass?,fetchedAt,anchor,hourly(time + 11 breytur),hourlyUnits}]}`. Listinn í skýrslunni sleppir `fetchedAt`, `hourlyUnits` og `anchor` per result (UI notar þau) og gefur í skyn að `coverage` þurfi. `coverage` er ekki notað af UI og inniheldur afrit af `maskedHourly` → á ekki að fara til client.

**N2. „Öll ógild fyrirspurn → 400“ er aðeins að hluta rétt í dag.** `plugin.js` hafnar óþekktu `ids` en **hunsar** aukabreytur í query. Í production-útfærslunni þarf að hafna öllum óþekktum query-breytum (CDN-lykill og query-meðhöndlun er ekki skjalfest hjá Vercel).

**N3. Mörk `192 × N` gilda aðeins fyrir árangursrík köll.** `winterRoute/cache.js` hefur single-flight, TTL og max-stale, en **enga neikvæða skyndiminnun**: þegar upstream bilar er reynt aftur á hverja beiðni eftir TTL. Vercel CDN skyndiminnir ekki 5xx. Næsti prompt þarf stutt failure-backoff/neikvæða skyndiminnun og telja hana með í mörkunum.

**N4. Valkostur (b) er ekki ódýr.** Hann þýðir líklega nýja punktaval-rannsókn (#484/#507 A-þrep) fyrir 7. jan; skýrslan nefnir hvorki vinnu né tíma. Valkostur (c) gefur aðeins persónuverndarávinning ef nákvæm hnit eru geymd **utan rekjanlegra skráa** (t.d. Vercel env-breyta), því repo er opinbert. Skýrslan gefur þetta í skyn en segir það ekki beint — eigandi ætti að vita þetta áður en hann velur.

**N5. CC gat ekki lesið GitHub issue beint** og studdist við `issue-source.md` frá Ripley. Ásættanlegt.

**N6. Staðfesting á live/production, kvótar og Open-Meteo áskriftarskilmálar** eru utan þessarar lotu og á eiganda. Free API er non-commercial; ef síðan er birt opinberlega þarf eigandi að meta hvort lyklaða áskriftin (stöðu ósannreynd) dugi.

**N7. Ferli:** CC breytti `CURRENT.md` (leyfð lifecycle-breyting); ég fór ekki yfir hana.

## Ákvörðun eiganda (eina opna atriðið)

Hvaða hnit mega birtast á opinberri síðu?

- (a) Raunveruleg hnit staðfest sem birtanleg (eigandi staðfestir skriflega í ticket).
- (b) Önnur, óviðkvæm hnit (krefst nýs punktavals).
- (c) Hnit afmáð/nálguð eða geymd utan repo og aðeins send af server.

Þar til ákvörðun liggur fyrir á enginn að útfæra birtingu.

## Næsta skref (tillaga fyrir Ripley)

Prompt v2 fyrir útfærslulotu **eftir** ákvörðun eiganda, með N1–N3 inni (nákvæm projection, höfnun á óþekktum query, failure-backoff í mörkum) og K4 attribution-tengli við gögnin. Engin Git-aðgerð af hálfu Jonesy/CC.

## Ripley lokamat — 2026-12-14

**PASS fyrir undirbúningslotuna eingöngu.** Lesið samþykkt umfang, CC-skýrslu, readiness-skjal og Jonesy-review. Óháð read-only git status staðfestir aðeins docs/ai-breytingar; kóðalestri staðfestir notkun fetchedAt/hourlyUnits/anchor, manifest-point svör og query-meðhöndlun. Enginn keyrslukóði breyttist, því engin próf/lint/build endurkeyrð og engin veðurköll.

N1–N4 og tvær ónákvæmar staðhæfingar um ele/hnitabirtingu skýrðar með viðauka í production-readiness.md, án nýrrar CC-lotu. Cache-mörk eru tillaga með skýrum forsendum, ekki tryggður kvóti. K4/þjónustuskilmálalestur er eignaður CC/Jonesy, ekki sjálfstætt sannreyndur hér.

CURRENT → CLOSED fyrir þessa skjalaafhendingu. #511 í heild er enn ólokið; engin production-birting heimiluð/framkvæmd. Næst ein afmörkuð eigandaákvörðun um opinber sýnatökuhnit (a/b/c) samkvæmt skýrum birtingarmörkum #511, síðan innleiðingarprompt með N1–N3. Engin Git-/Drive-/GitHub-skrif eða lykilaðgangur.
