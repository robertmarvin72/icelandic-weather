# #493 — Höfn: framkvæmdarskýrsla

2026-12-09 · Jonesy (Claude) samkvæmt sérstakri eiganda-heimild fyrir þessa undirlotu (tók við af Ripley/Codex). Framkvæmdarprompt: `approved-prompt-v1.md`. Þetta er **ekki** óháð yfirferð og engin samþykkt annars aðila er fullyrt.

## Niðurstaða

Höfn er nú almennur Frá/Til-staður við alla **42** núverandi almenna netstaði í báðar áttir: **84 áttir / 132 boðnir kostir / 29 IS-EN-leiðarheiti**. Fjöldi kosta á par er reiknaður fyrir Höfn (44 pör með 1 kost, 34 með 2, 4 með 3, 2 með 4 í `evidence/matrix.json`), ekki afritaður úr Djúpavogi.

- **Enginn nýr vegleggur, engin ný gögn eða policy.** Valinn punktur (3652 END, Hafnarvegur 99/Hringvegur) er þegar tier-2 Hringvegarhnútur: `3652` v2 = `55362` v0 bókstaflega, native 684051.542/425099.504, **Z 4.209** (raunverulegt source-Z; ekki Z0). Ný keyrslu-vörn `hofnEndpoint()` kastar `invalid_hofn_endpoint` ef hnúturinn passar ekki (prófað).
- Nýr bæjarpunktur **hofn-town-route** („Höfn“, 64.2784739/−15.19843537, `selectionRef` í valskrá). Eldri **hofn-route** („Leiðarpunktur nærri Höfn“, 38.47 km vestar, source 3187) og id hans eru **óbreyttir** og birtast áfram á raunleið (t.d. Höfn↔Hella) með eigin lat/lon/series/cache. Nýi punkturinn er aðeins í eigin pool: ekki í eldri leiðum.
- **Höfn↔Djúpivogur:** 96.34 km, einn kostur `hofn:djupivogur:uncut`; raw Hringvegur að núverandi Djúpavogs-R1-móti 3106END (=3589START, 2.469756 mm) auk núverandi retained local-leggs 3761. Punktar `hofn-town-route, hvalnes-route, thvotta-route, djupivogur-town-route`. Hinn kosturinn (1186 km, hinn Hringvegurinn) er utan 100 km.
- Báðar Hringvegaráttir metnar áður en **ein global minimum+100000 m sía á heilar leiðir**. Dæmi (km, boðnir kostir): Egilsstaðir 241.18 (1); Reykjavík 424.59 um suður (1; norðurleiðin 856.7 utan); Selfoss 379.49 (1); Hella 343.85 (1); Stykkishólmur 586.47/632.22 (2); Grundarfjörður 592.7/653.3 (2); Ólafsvík 610.9/679.4 (2); Hvammstangi 609.61 um Holtavörðuheiði suður + 683.2 norður (2, innan 100 km); Kópasker 506.76 default (4); Raufarhöfn 502.64 default (3); Bíldudalur 783.59 default (3). Styst er alltaf default; engin endurtekin physical brún; geometry-dedup.
- Dispatch/frontend: geometry- og data-handler (Hafnargrein á undan Djúpavogs), `hofnVersion` í envelope/identity, `isHofnPair/isValidHofnOption`, `identityKindFor`→`hofn`, response-validation, dataEligibility/dataOption, `WINTER_ROUTE_CLIENT_SAME_PLACE_IDS`, staðalisti (+`hofn`, almennur), 29 IS/EN-heiti (27 endurnýta orðalag Djúpavogs fyrir sömu leið, 2 ný: `hofn:djupivogur:uncut`→„Um Hringveg“/„Via the Ring Road“, `akureyri:via-holtavorduheidi`→„Um Holtavörðuheiði“/„Via Holtavörðuheiði“). Eina breyting á eldri einingu: behaviour-neutral `export {contextRegion as loadDjupivogurNetworkRegion}`.

## Sannprófun (hvað var raunverulega keyrt)

- `evidence/probe.mjs`/`probe-output.json`/`probe.log`: source-hash (owner-GeoJSON `cab197ad…8f2`, raw `35ea8293…4c6c`), raw=owner endi, 3652 v2 = 55362 v0, eldri punktur ≠ nýr. (Texti „Preparation only“ í probe-output lýsir stöðu áður en innleiðing hófst.)
- `evidence/matrix.json` (`measure.mjs`): 84 áttir/132 kostir; hámarks samsetningarmót **2.545 mm** (≤5 mm); town-punktur fremstur/aftastur eftir átt; **hámarks spápunktabil 130.639 km** (eldra Húsavík–Raufarhöfn gat, óbreytt frá Djúpavogi; birtist í UI).
- Ný próf `api/_lib/winterRoute/hofnNetworkRoute.test.js`: **139/139 PASS** — endpoint/hash/valskrá/eldri punktur, vörn gegn röngum hnút, flokkun 84 átta (Djúpavogspör óbreytt), 26 global-100 km-próf með raunlengdum, báðar Hringvegaráttir, Höfn↔Djúpivogur sérstaklega, invalid/excluded/foreign-family/identity-mismatch/same-place án upstream (nákvæm 400-svör), 84 raun-geometry-API-próf (endapunktar, native mót ≤5 mm, IDBUTUR, röð, identity, IS/EN-heiti, engin endurtekin brún, hofn-route aðeins á raunleið), 22 merkt veður/cache/elevation próf í báðar áttir og báðar beiðnaraðir (rétt lat/lon/series, `routeZ` 4.209 aðskilið frá model-elevation, `djupivogur-town-route` routeZ null) og leka-próf.
- **Eldri próf uppfærð:** staðalisti (44 id/32 almennir/43 af 44 nöfn; unknown-sentinel `hofn`→`skaftafell`), tvö unknown-Hafnarpróf í `winter-route-geometry.test.js` færð á `skaftafell` með sömu assertions. `winterRoutePairParity.test.js` **féll þegar á útgefnu HEAD (40b78efd)** (vænti 42 stöðum/1722 pörum; 43 UI-staðir) — leiðrétt í 44/1892/1807/85 með Djúpavogi og Höfn í `supportedAnyLayer` (1641+82+84; 85 óstudd = Vík-pör).
- **Fókuseruð keyrsla (`evidence/focused.log`): 109 skrár / 2525 próf PASS** (winter-route data/geometry/route, nýtt Hafnarpróf, Djúpavogs/Fáskrúðsfjarðar-próf, allt `src/pages`, `src/lib`, `src/i18n`; 474 s). Engin fullsvíta/coverage keyrð.
- **Regression `evidence/regression-batched.log`, `regression.json`:** **3742/3742** (3564 eldri + 178 Djúpavogs) geometryId/lengd/pointIds óbreytt í 27 fjölskyldum (per-family Node, exit 0, enginn `hofn-town-route` í eldri pool). `evidence/defaults-check.log`: default og boðnir kostir óbreyttir í 852 eldri áttum í 12 fjölskyldum.
- `evidence/lint.log` (eslint exit 0), `evidence/build.log` (vite build í lagi).
- Chromium (`browser-check.mjs`, `browser.log`, `browser-results.json`): **IS 360 px Höfn↔Djúpivogur** og **EN 1280 px Höfn→Stykkishólmur** PASS — leið, kort, veður/færðarhluti, tímasleði, víxlun, báðir kostir (Vegamót/Skógarströnd) senda rétta data-beiðni, sama-stað án API-kalls, enginn lárétt overflow. Báðar skjámyndir (`hofn-djupivogur-360-is.png`, `hofn-stykkisholmur-1280-en.png`) **skoðaðar**: 4 veðurpunktar (Höfn, Nærri Hvalnesi, Nærri Þvottá, Djúpivogur)/18 punktar, kort með leið, sleði og gagnaheimildir. Raunhandlers með **stubbuðu upstream**; færð sýnir því „óþekkt/gögn ekki tiltæk“ — þetta er ekki lifandi færðarstaða.

## Takmarkanir

- **Raunlocalhost (live geometry/data) var ekki keyrt**: þessi lota hafði ekki skel á tölvu eiganda og engin lifandi köll á veður-/færðarveitur voru heimiluð. Ekki production-prófun.
- Punktspá/planarlengdir/DrivingAccess UNVERIFIED; local 3761 „both“ er áfram MVP-forsenda frá Djúpavogi. Nafnið „Leiðarpunktur nærri Höfn“ (hofn-route) er 38 km frá bænum og birtist ásamt „Höfn“ á suðurleiðum; varðveitt samkvæmt fyrirmælum.
- Afturábak: `hofn:akureyri:via-akureyri` o.fl. innri id/orðalag („Via Ring Road“ vs „Via the Ring Road“) erfast óbreytt úr Djúpavogs-fjölskyldu.
- Same-place á API-hliðinni er óbreytt (200 `unsupported`/400 data); UI-vörnin er sú sem stoppar án kalls.

## Staða eftir lotu

44 UI-staðir / 43 almennir. Af 56 eigandastöðum: 42 almennir, Vík fixed (eldra Reykjavík→Vík), 13 ekki enn í Frá/Til; Flókalundur utan 56. All-pair 1892/1807 studd/85 óstudd (Vík-pör). #493 opið. **Eigandasamþykki er ekki skráð** — eigandi prófar. Ekkert stage/commit/push/deploy/GitHub.
