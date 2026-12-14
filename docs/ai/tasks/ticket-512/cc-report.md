# #512 — CC-skýrsla: tíu rannsóknarpunktar, tveir í samanburði

Offline-innleiðing samkvæmt `approved-prompt-v1.md` (M1, N1–N6). Engin ný live veðurköll, enginn lykilaðgangur, engin Git/Drive/GitHub-skrif, enginn deployment.

## A — point-audit

Sjá `point-audit.md` í fullri lengd. Samantekt: `points.csv` hash-staðfest (`8dd37726…a5e6`, 604 bæti, nákvæmlega eins og í promptinu), öll tíu `FB-01`–`FB-10` finite/réttsvæðis hnit og hæð, `RESEARCH_CANDIDATE` staða á öllum, FB-07/FB-08 óbreytt og samhljóða núverandi production-gildum. Fyrri #484-flokkun endurnotuð óbreytt: FB-07 NEAR_REFERENCE, FB-08 AMBIGUOUS, hinir átta UNKNOWN (gagnvart aðeins fjórum FÍ-viðmiðum). Engin ný GIS/GPX/geocoding-vinna. Engin hindrun fannst — öll tíu héldu áfram í B/C.

## B — API/cache breytingar

- `api/_lib/fjallabakResearch/points.js`: `FJALLABAK_RESEARCH_POINTS` stækkað í tíu `{id,lat,lon,areaUnverified}` (úr hash-staðfestu `points.csv`, aldrei afritað hrátt í repo). `areaUnverified: false` aðeins fyrir FB-07; `true` fyrir hin níu (N5 — field er katalog-drifið, ekkert hardcoded `AREA_UNVERIFIED_POINT_ID` eftir). Nýtt `DEFAULT_PAIR_IDS = ["FB-07","FB-08"]`.
- `api/_lib/fjallabakResearch/snapshotCache.js`: endursmíðað úr EINU module-level snapshoti í `Map`-undirstaðaða bucket-geymslu per kanónískt par (hámark 45 fyrir tíu punkta, latlega stofnuð, aldrei forúthlutuð). Sama TTL15/backoff15/max-stale60/single-flight rökfræði og #511, nú einangruð per bucket — próf staðfesta að bilun í einu pari hefur engin áhrif á annað, og að samtíma-beiðnir fyrir TVÖ ÓLÍK pör fái sitt hvort óháð in-flight (ekki sameinað).
- `api/fjallabak-research.js`: `GET` án query er áfram bakábyrgur sjálfgefinn FB-07/FB-08. Ein ný leyfð query-mynd `?ids=FB-xx,FB-yy` — nákvæmlega tvö aðskilin þekkt auðkenni, kanónísk röðun fyrir cache-lykil (`canonicalPairKey`, endurnýtt óbreytt úr client-presentation-einingunni — sama pure, DOM-lausa fall, engin tvöföld rökfræði). Hafnað með 400/0-upstream: autt query, autt `ids`-gildi, tvítekinn `ids`-reitur, auka-reitir, rangt stafsetningarform/hvítbil, fleiri/færri en tveir, sama auðkenni tvisvar, óþekkt auðkenni. `points`-reitur svarsins ber alltaf ALLAN tíu-punkta katalóginn (`id/lat/lon/areaUnverified` eingöngu); `results` aðeins umbeðnu tvo.
- Kostnaðartala (N4): versta tilfelli `45 pör × 96 par-tilraunir/24h × 2 köll = 8640 customer-köll/24h per stöðugt heitt instance` ef ÖLL 45 pör væru notuð samfellt — í reynd EITT valið par ≈192 köll (sama og #511). Cold starts/fleiri instance bæta við; enginn harður dreifður kvóti nokkurs staðar. Engin ný DB/schema/dependency.

## C — sjálfstætt A/B-val, hook, kort

- `src/lib/fjallabakResearchPresentation.js`: `assignPrimaryAndSecondary` (gerði ráð fyrir nákvæmlega tveimur þekktum auðkennum) fjarlægt, í staðinn `pickPairSlot(slot, newId, currentA, currentB)` — velja nýjan punkt í annan reitinn heldur hinum óbreyttum NEMA nýja gildið sé þegar í hinum reitnum, þá skipta. Ný `canonicalPairKey(idX, idY)` deilt milli client og server.
- `src/hooks/useFjallabakResearch.js`: DEV-greinin er **orðrétt óbreytt** rökfræði (tveggja-kalla runa við einkamanifestið, M1). Production: upphafsstig sækir sjálfgefið par + allan katalóginn í einu kalli; ný `useEffect` sem eingöngu sækir þegar KANÓNÍSKA parið breytist (ekki við A/B-víxl sama pars) — með "obsolete response"-vörn: hægfara gamalt svar er borið saman við `loadedPairKeyRef.current` (sem er þegar uppfært samstillt við næsta val) áður en `setState` keyrir, svo það getur aldrei skrifað yfir nýrra par. `selectedTimeIso` haldið ef það er áfram gilt á nýja parsins ás, annars nýr gildur sjálfgefinn tími valinn.
- `src/pages/FjallabakResearch.jsx`: fjarlægði hardcoded `AREA_UNVERIFIED_POINT_ID`; `columnHeader`/`ComparisonTable` nota nú punktahlutinn sjálfan (`point.areaUnverified`). Vallistar `<select>` birta öll tíu sjálfkrafa (enginn kóði breyttur þar, keyrir almennt yfir `points`).
- `src/pages/FjallabakMapInner.jsx`: `points.length !== 2` → `< 2`; `bounds`-prop bætt við svo `MapContainer` fitBounds yfir ALLA sýnda punkta á opnun (ekki föst aðdráttarstig um meðaltal tveggja); popup sýnir fyrirvara fyrir `areaUnverified` punkta.

## DEV (M1) — staðfest óbreytt

`dev/fjallabakResearch/plugin.js` ósnert (sjá `git status` — ekki í breytingalista). Nýtt `dev/fjallabakResearch/plugin.test.js` (3 próf) staðfestir að M1 ÞEGAR VIRKAR án kóðabreytingar: í verify-ham hafnar `/weather`-höndlarinn óþekktu auðkenni (`FB-99`, ekki eitt af hinum tíu samþykktu framleiðsluauðkennum) með `400 unknown_id`, 0 upstream-köll, áður en auth/budget er yfirhöfuð snert. Einkamanifest/verification-budget/ferlislíftíðar-anchor óbreytt.

## Prófun

```
Markviss skrár (dev+api+src): 169 próf, 13 skráaheildir — öll PASS
  api/_lib/fjallabakResearch/{core,points,snapshotCache}.test.js
  api/fjallabak-research.test.js
  src/pages/FjallabakResearch.test.jsx (29 próf, þ.m.t. 7 ný #512)
  src/config/researchQuizCsp.test.js, api/cron/vercel.cron.test.js
  dev/fjallabakResearch/{manifest,verificationBudget,plugin}.test.js
  src/lib/{fjallabakUtcTime,fjallabakResearchPresentation}.test.js
```
`npm run lint`: hreint. `npm run build`: hreint, 3060 einingar (óbreytt frá #511). Full `npx vitest run`: **8740/8745 PASS** — fjórar/fimm bilanir eru sami fyrirliggjandi, ótengdi flokkur og í fyrri lotum (WinterRoute net-rúmfræði tímamörk + ein IntersectionObserver-mock-próf sem er flöktandi í heildarkeyrslu en PASS sjálfstætt staðfest — `npx vitest run src/App.affiliateHolder.test.jsx` ein og sér: 4/4 PASS).

### Raun-vafrapróf (production build, ekki DEV)

Ólíkt #507/#511's J6-sniði (sem keyrði gegn `vite dev`, og gat því aldrei í raun æft production-kóðaslóðina, þar sem `import.meta.env.DEV` er `true` þar), keyrði þessi lota `npx vite preview` (þjónar raunverulegu `dist/`-byggingunni, `DEV=false` innbyggt) með `/api/fjallabak-research` stubbað gegnum `context.route` fyrir `page.goto` — eingöngu tilbúin tíu-punkta gögn, engin raunbeiðni fór nokkru sinni út, OSM-flísar hindraðar. Sjá `evidence/browser/browser-check.mjs` + 2 skjáskot. **10/10 athuganir PASS**: titill/sjálfgefið par/eitt kall við hleðslu, öll tíu í báðum vallistum, enginn lárétt yfirflæði, ein ný beiðni við hvert nýtt par (staðfest tvisvar í röð með ólíkum pörum), ENGIN ný beiðni við A/B-víxl sama pars (og víxlið staðfest raunverulegt), fyrirvari sýnilegur fyrir nýjan ekki-FB-07 punkt, kort sýnir öll tíu merki eftir opnun (fitBounds). Sérstök dedicated `vite preview`-ferli á porti 5190 (staðfest laust fyrir ræsingu, stöðvað með eigin PID á eftir `taskkill`); eigandans eigin dev-ferlar á 5173/5174 ósnertir fyrir og eftir, staðfest með `netstat`. Eitt skjáskot (`fullPage:true`) sýnir þekkt Playwright-gripaáhrif af `position: sticky` haus endurtekinn um miðja síðu við samskeytta skjáskotstöku — ekki raunverulegur UI-galli (sama sticky-haus-hönnun og allar aðrar síður nota), ekki lagað hér þar sem það er ekki raunverulegt vandamál.

## Óprófað hér — fyrirliggjandi-API post-deploy checklist (eiganda)

Raunveðurgæði hinna átta nýju punkta eru **NOT_TESTED**, ekki PASS frá mocked prófum. Þegar birting er heimiluð:
- [ ] Velja fjögur pör sem ná yfir öll átta: `FB-01/FB-02`, `FB-03/FB-04`, `FB-05/FB-06`, `FB-09/FB-10`.
- [ ] Fyrir hvert par: staðfesta 168h gagnaás, réttar einingar, engin óvænt göt, per-punkts villur sjáanlegar, `fetchedAt` skráð.
- [ ] Hámark 8 nýjar customer-tilraunir ef cache-miss (ein per nýjan punkt) — engin retry/backfill.
- [ ] Staðfesta `noindex`-haus, engin breyting á forsíðu-hausum (#511 þegar staðfest, ekki endurtekið hér).
- Þetta er áætlun, EKKI núverandi framkvæmdarheimild fyrir agent-live/deploy.

## Afhending og mörk — staðfesting

```
$ git status --porcelain
 M api/_lib/fjallabakResearch/points.js
 M api/_lib/fjallabakResearch/points.test.js
 M api/_lib/fjallabakResearch/snapshotCache.js
 M api/_lib/fjallabakResearch/snapshotCache.test.js
 M api/fjallabak-research.js
 M api/fjallabak-research.test.js
 M docs/ai/CURRENT.md
 M src/hooks/useFjallabakResearch.js
 M src/lib/fjallabakResearchPresentation.js
 M src/lib/fjallabakResearchPresentation.test.js
 M src/pages/FjallabakMapInner.jsx
 M src/pages/FjallabakResearch.jsx
 M src/pages/FjallabakResearch.test.jsx
?? dev/fjallabakResearch/plugin.test.js
?? docs/ai/tasks/ticket-512/
```
(`docs/ai/tasks/ticket-511/implementation/result-review.md` sýnist einnig breytt — það er Jonesy/Ripley-eigið skjal frá fyrri #511-lotu, ekki snert af þessari keyrslu.)

Allt innan heimilaðs umfangs. Engin breyting á `dev/fjallabakResearch/plugin.js`, einkamanifesti, verification-budget, camping/aurora/scoring/Free-Pro/checkout. Engar nýjar dependencies/þjónustur/schema. Engin `.env*`-lesning, ekkert live provider-kall, engin Git/Drive/GitHub-skrif, enginn deployment.

## CURRENT-lífsferli

READY_FOR_CC → CC_IN_PROGRESS (sett við upphaf) → þessi `cc-report.md` → CC_COMPLETE (sett strax eftir). CC skrifar **ekki** `result-review.md` (Jonesy). Heildar-#512 er **ekki** merkt lokið — raunprófun nýju átta punktanna og birtingarákvörðun eru eftir, í höndum eiganda/Jonesy/Ripley.
