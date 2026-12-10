# #493 — Kópavogur: framkvæmdarskýrsla

2026-12-10 · Jonesy sem framkvæmdaraðili samkvæmt beinni heimild eiganda (Kópavogs-lota tekin af Codex/Ripley). Innleiðing lokið; eigin úttekt, **ekki óháð Jonesy-review**. Eigandi staðfesti „Annars virkar þetta“ 2026-12-10 (samþykki skráð). Engin Git-aðgerð eða breyting á GitHub.

## Niðurstaða

Kópavogur er almennur Frá/Til-staður við 51 fyrirliggjandi netstað (þ.m.t. Mosfellsbær), í báðar áttir: **102 nýjar áttir og 170 boðnar samsetningar**, með 48 IS/EN-leiðarheitum. Styst leið er sjálfgefin; aðeins heilar samsetningar innan 100 km frá stystu leið eru boðnar (ein global sía yfir alla fulla kandídata). Kópavogur→Reykjavík/Rauðavatn 12,31 km (öfugt 16,55), →Selfoss 57,29 km (öfugt 61,65), →Mosfellsbær 20,08 km (öfugt 17,39), →Laugarvatn 92,15 km, →Egilsstaðir tveir kostir: norður um Holtavörðuheiði 624,18 km og suður 677,97 km. Lengdir eru kortmælingar (planar, EPSG:3057), ekki staðfestar akstursvegalengdir. Mismunur eftir átt stafar af stefnubundnum rampa-/hringtorgsreglum í núverandi hring, ekki nýrri stefnureglu.

## Viðbót 2026-12-10: Ártúnsbil (eigandi, við Hafnarfjarðarlotu)

Eigandi tók eftir 2,7 km króki (Rauðavatn og til baka) á leiðum norður út úr Hafnarfirði; sama gilti um Kópavog. Eigandi heimilaði („Já“) eitt bil 2811 START ↔ ring 9923 START, **21,852 m**, aðeins á leiðum út úr Kópavogi til norðurs (`authorizedNorthRampGap`, `invalid_kopavogur_north_gap`, junctionVersion v2). Niðurstöður sem breyttust: Kópavogur→Mosfellsbær **17,36 km** (áður 20,08; öfugt 17,39), Egilsstaðir norður **621,46 km** (áður 624,18); 67 af 170 leiðum nota bilið; matrix.json endurmælt, 180 próf PASS, regression Kópavogs 170/170 gegn endurmældum baseline. Eldri tölur í þessari skýrslu fyrir norðurleiðir eru því úreltar.

## Hindrun og heimild (skráð)

Valinn punktur (3073 START, raw-BATCH-7 OBJECTID 4911, tier −1; sama upphafshnit á owner-GeoJSON tier 0 OBJECTID 3380) er ekki á hringnum og enginn bókstafleg tenging fannst í varðveittum gögnum. Stysta tengileið: 3073 → 2823 → 2827 (vegur 40) → **eitt 16,568 m bil (EPSG:3057)** → 2861 → 2862 → 2811 (vegur 49, Miklabraut) → R1 9924 END (bókstafleg mót, 2,165 mm). Öll önnur mót eru 0 mm. Eigandi svaraði „Leið A“ og síðan „Já“ við beinni spurningu: heimilar **nákvæmlega þessa einu tengingu** sem skjalfesta „owner-authorized junction“ í staðbundinni stefnu Kópavogs; ekkert annað. Bilið er skráð í `server_data/winter-route-kopavogur-region.json#authorizedJunctionGap`, í `kopavogurVersion`/`junctionVersion` og staðfest af hleðsluvörn (`invalid_kopavogur_gap`). Lengdin er **talin með** í lengdum leiða og punktar-chainage; saumurinn er **16,57 m, ekki ≤5 mm**.

## Breytingar

- Ný: `kopavogurEndpoint.js` (staðfestir 6 línur/seam/bil/mót við 9924END, punkt `kopavogur-town-route`, stefna `kopavogur-40-49-owner-mvp-role:v1`, direction both, OWNER_APPROVED_MVP_ASSUMPTION), `kopavogurNetworkRoute.js` (staðbundinn leggur = tveir composeGeometryPath-hlutar + heimilaða bilið; endurnýtir partner-helpera Laugarvatns/Flúða/Þorlákshafnar, raw Hveragerðis-composition og R1-only fyrir Mosfellsbæ; global 100 km sía, dedup, ekkert endurtekið vegbrún), `server_data/winter-route-kopavogur-region.json` (6 línur úr owner-GeoJSON tier 0, sha cab197ad…8f2, eins vörpun og fyrri lotur).
- 3073 sjálft er núll-lengd (punkturinn er START) svo fyrsti leggurinn á leið er 2823.
- Breytt: geometry/data dispatch, auðkenni/skyndiminni (`kopavogurVersion`), frontend flokkun/identity/eligibility/same-place, staðalisti (+`kopavogur`), 48 IS/EN-heiti (sama texti og samsvarandi Mosfellsbæjarkostir; nýr kostur Kópavogur↔Mosfellsbær „Um Hringveg“), prófafjöldi staðalista/parity uppfærður. Engin ný gagnaveita, dependency, ETA, ferja eða annar nýr staður. Eldri leiðir og veðurpunktar óbreyttir.

## Sannprófun

- `kopavogurNetworkRoute.test.js`: **179 próf PASS** (source/hash/seam/bil, ein heimiluð skeyting í báðar áttir í réttri röð, 102 áttir með raunverulegu geometry API + client flokkun + heiti + global100km + native punktar, merkt weather/cache/punktaröð í báðar áttir og beiðnaröð, invalid/excluded/mismatch án upstream, same-place/Vík/unknown/Hafnarfjörður óstudd).
- `evidence/focused.log`: `api/winter-route api/_lib/winterRoute src/pages src/lib src/i18n` — **191 skrár / 6000 próf PASS**, exit 0 (4654 s, sjálfgefin timeouts). Engin fullsvíta/coverage.
- `evidence/matrix.json`: 102 áttir / 170 boðnir kostir, nákvæmlega eitt heimilað bil (16,568 m) á hverri einustu leið (170/170), öll önnur mót ≤2,549 mm, stærsta bil milli spápunkta 158,822 km (óbreytt fyrirliggjandi net).
- `evidence/regression.json` og `regression-batched.log`: **5120 eldri samsetningar í 36 fjölskyldum (4952 + 168 Mosfellsbær)** með sömu geometryId/lengdir/pointIds; default/boðnir kostir óbreyttir þar sem baseline geymir; baseline ekki endurskrifað.
- Lint (`lint.log`) exit 0, production build (`build.log`) exit 0.
- Chromium (`browser-results.json`, PNG skoðaðar): IS360 Kópavogur↔Flúðir og EN1280 Kópavogur↔Egilsstaðir PASS — raunverulegir handlers, **stubbuð** upstream gögn, ytri kortflísar lokaðar (grátt kortbak); báðir Egilsstaðakostir („Northern route via Holtavörðuheiði“/„Southern Ring Road route“) valdir, rétt data-beiðni, kort, sleði, víxlun, sama-stað/no-API, ekkert lárétt flæði.
- **Raunverulegt localhost með raunverulegu upstream og production voru EKKI prófuð** (sandbox hefur hvorki `vercel dev` á porti 3000 né veðurlykla/net). `evidence/local-check.mjs` er tilbúið en ókeyrt; eigandi taldi það ekki þurfa.
- UI 53 / almennir 52; all-pair parity **2756 áttir / 2653 studdar / 103 óstuddar Vík-áttir**.

## Takmarkanir og afhending

Punktspá er ekki samfelld veðurþekja; stærsta bil 158,822 km er sýnt heiðarlega. `DrivingAccess: UNVERIFIED`; ekkert ETA, öryggisráðlegging, ný ferjuleið né nýr staður. Fyrri veðurpunktar og Klaustur/nupsstadur-ákvörðun óbreytt. Af canonical 56 eru nú 51 almennir, Vík aðeins eldri Reykjavík→Vík og fjórir ekki í UI (Hafnarfjörður, Keflavík, KEF, Grindavík); Flókalundur utan 56. #493 helst opið. Ekkert stage/commit/push/deploy framkvæmt. Mosfellsbæjar-samþykki eiganda („Virkar.“) skráð í CURRENT/skýrslur Mosfellsbæjar.
