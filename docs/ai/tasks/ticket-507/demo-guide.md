# #507 — Fjallabak research prototype: sýningarleiðbeiningar

Innri staðbundin sýning. Ekki opinber dreifing, ekki línk af forsíðu. Virkar aðeins í `npm run dev` (loopback), aldrei í production/preview build (staðfest, sjá `cc-report.md`).

## Ræsing (PowerShell 5.1-samhæft, ein skipun í línu)

Veðurgögn þurfa `OPEN_METEO_API_KEY` í **sama skel og barnferli hennar**, aldrei í `.env`-skrá. Ef lykill vantar opnast síðan samt (synthetic-frí UI), en bæði punktakortin sýna „Enginn veðuraðgangur stilltur fyrir þennan punkt“ í stað raunverulegra gagna — það er gild, heiðarleg niðurstaða, ekki villa.

```powershell
$fjallabakSecret = Read-Host "Open-Meteo API-lykill" -AsSecureString
$env:OPEN_METEO_API_KEY = [System.Net.NetworkCredential]::new("", $fjallabakSecret).Password
Remove-Variable fjallabakSecret
npm run dev
```

Opna svo í vafra: **http://localhost:5173/research/fjallabak** (slóðin er skráð bak við `import.meta.env.DEV` í `src/AppRoutes.jsx` — virkar aðeins með `npm run dev`, aldrei eftir `npm run build`/`vite preview`).

Eftir sýningu má hreinsa lykilinn úr skelinni með `Remove-Item Env:OPEN_METEO_API_KEY`. Engin endurræsing VS Code eða nýr lykill nauðsynleg.

## Hvað sést

- Tveir rannsóknarpunktar (FB-07, FB-08) á korti, merktir A/B, hvor með sitt litla val (`Punktur A` / `Punktur B`). FB-08 sýnir alltaf fyrirvarann „Staðsetning innan svæðis ekki staðfest“.
- Sameiginlegur klukkutímasleði (◀/▶) fyrir núverandi/næstu tiltæku forecast-klukkustund, sami tími fyrir bæði spjöld.
- Tvö veðurspjöld: skýjahula/lágský, hiti, snjókoma, regn, vindur/hviður, auk skyggni/dagsbirtu/snjódýptar.
- Fyrir neðan: hitaferill (SVG, engin ný dependency) og samstillt klukkustundatafla fyrir snjókomu/regn, bæði fyrir föstu 96 klukkustunda söguna fyrir fast (floor-UTC) viðmiðunartíma gagnasóknar — óháð sleðavali.
- Takmörkunartexti: „Veður fyrir valda punkta. Gögnin staðfesta ekki snjófæri eða aðkomu.“

## Lifandi sannprófunarkvóti (D2) — staða núna

**Engin markers til ennþá** (`.local-artifacts/ticket-507/` hefur aðeins `points-manifest.json`, enga `verify-*.marker` skrá). CC keyrði enga raunverulega customer-sendingu í þessari lotu (lykill fjarverandi í CC-ferli, staðfest boolean-athugun, 0 kallanir — sjá `cc-report.md`).

Ef þú (eigandi) vilt að CC sjálft reyni EINA bundna sannprófun (mest 1 kall á hvorn punkt, varanlega merkt, aldrei endurtekið) þarf að setja `FJALLABAK_RESEARCH_VERIFY=1` í sama ferli og `npm run dev` ásamt `OPEN_METEO_API_KEY`, og biðja um nýja afmarkaða umferð — CC kveikir ekki á þessu sjálft án nýrrar beiðni.

**Venjuleg sýning (þessi handbók, engin `FJALLABAK_RESEARCH_VERIFY`)** notar í staðinn óheft per-session minniskash: fyrsta raunkall á hvorn punkt í hverri `npm run dev`-keyrslu, endurnýtt meðan ferlið lifir, engin varanleg mörk. Þetta er eigandans eigin notkun, ekki CC-sannprófun, og er ekki háð D2-kvótanum.

## Takmarkanir og óvissa sem fylgja áfram

- Engin snjófærisvísar, röðun eða öryggismat — hrá veðurgögn ein og sér.
- FB-08 er AMBIGUOUS-rannsóknarframbjóðandi, ekki staðfest svæðisaðild.
- Lóðrétt datum (hæð) er óstaðfest fyrir báða punkta (rannsóknargildi, ekki mæld hæð).
- Veðurfulltrúagildi (hvort gögnin eigi raunverulega við punktinn) er UNVERIFIED; model-run/ferskleiki er óþekktur (API skilar því ekki).

## Ef villa kemur eða gögn eru gömul

Í eiganda-demo geymir dev-þjónninn svör, líka villusvör, út session. Stöðva með Ctrl+C og ræsa aftur `npm run dev` í sömu skel eftir tímabundna villu eða fyrir nýja sýningu sem þarf fersk gögn. Þetta sendir nýjar beiðnir og er eigandans eigin demo-notkun. Endurræsing hreinsar EKKI persisted verification-merki og má ekki nota til að komast fram hjá agent-þakinu.

Sjálfvirka merkingin „Eldri gögn“ er ekki útfærð; fylgjast með raunverulegum sótt-tíma og tímum í spjöldum. Ekki sýna langlífa session sem ferska spá.

**Lokamat Ripley 2026-12-13: REVISE** vegna tímaáss-/A-B-samstillingar og gildissviðsgalla, sjá result-review.md. Þessi leiðbeining er ekki fullnaðar-PASS eða staðfest raunveðursýning enn.
