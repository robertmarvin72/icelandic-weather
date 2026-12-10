# #493 — Skaftafell: framkvæmdarskýrsla

2026-12-09 · Jonesy (Claude) samkvæmt sérstakri eiganda-heimild fyrir #493-undirloturnar (tók við af Ripley/Codex). Framkvæmdarprompt: `approved-prompt-v1.md`. Þetta er **ekki** óháð yfirferð og engin samþykkt annars aðila er fullyrt.

## Niðurstaða

Skaftafell er nú almennur Frá/Til-staður við alla **44** núverandi almenna netstaði (43 + Kirkjubæjarklaustur) í báðar áttir: **88 áttir / 144 boðnir kostir / 37 IS-EN-leiðarheiti**. Fjöldi kosta á átt er reiknaður fyrir Skaftafell (46 áttir með 1 kost, 30 með 2, 10 með 3, 2 með 4 í `evidence/matrix.json`), ekki afritaður.

- **Enginn nýr vegleggur, engin ný gögn eða policy.** Valinn punktur (3513 END, Hringvegur/Skaftafellsvegur) er þegar tier-2 Hringvegarhnútur: `3513` v2 = `3514` v0 bókstaflega, native 600573.7864/390763.984, **Z 79.4656** (raunverulegt WFS-source-Z). Ný ræsivörn `skaftafellEndpoint()` kastar `invalid_skaftafell_endpoint` ef hnúturinn, nágrannalegg eða dataset-tier passar ekki (prófað fyrir báða enda og tier).
- Nýr bæjarpunktur **skaftafell-town-route** („Skaftafell“, 64.00546696/−16.94397824, `selectionRef` í valskrá). Enginn eldri spápunktur innan 25 km, því engin tvítekin-punkts ákvörðun; allir eldri punktar óbreyttir.
- **Skaftafell↔Kirkjubæjarklaustur:** 66.05 km (leiðrétting: ég gaf áður „um 100 km“ í ágiskun), einn kostur `skaftafell:kirkjubaejarklaustur:uncut`, punktar `skaftafell-town-route, kirkjubaejarklaustur-route, kirkjubaejarklaustur-town-route` (`nupsstadur-route` áfram falinn á Klausturs-pörum). **↔Höfn:** 114.82 km, einn kostur, 4 punktar. **↔Djúpivogur:** 211.16 km, einn kostur, raw R1 plús retained local 3761.
- Báðar Hringvegaráttir metnar áður en **ein global minimum+100000 m sía á heilar leiðir**. Dæmi (km, boðnir kostir): Egilsstaðir 356.0 (1); Hella 229.0 (1); Selfoss 264.7 (1); Reykjavík 309.7 (1); Akureyri 600.8 beint + 680.4 um Holtavörðuheiði (2); Hvammstangi 494.9 (1); Stykkishólmur 471.7/517.4 (2); Húsavík 571.0/613.3 (2); Kópasker 621.6/668.4/672.1/710.7 (4); Raufarhöfn 617.5/676.2/701.6 (3); Bíldudalur 668.8/712.8/758.2 (3). Styst er alltaf default; engin endurtekin physical brún; geometry-dedup. `nupsstadur-route` helst á öðrum leiðum (t.d. Skaftafell↔Hella).
- Dispatch/frontend: geometry- og data-handler (Skaftafell-grein á undan K), `skaftafellVersion` í envelope/identity, `isSkaftafellPair/isValidSkaftafellOption`, `identityKindFor`→`skaftafell` (athugað á undan K), response-validation, dataEligibility/dataOption, `WINTER_ROUTE_CLIENT_SAME_PLACE_IDS`, staðalisti (+`skaftafell`, almennur), 37 IS/EN-heiti (endurnýta orðalag fyrri fjölskyldna eftir viðskeyti; nýtt: `kirkjubaejarklaustur:uncut`→„Um Hringveg“/„Via the Ring Road“, `akureyri:siglufjordur:east82:direct`→orðalag Hafnar). Engin breyting á eldri einingum umfram fjöldatölur/sentinel í prófum.

## Sannprófun (hvað var raunverulega keyrt)

- `evidence/probe.mjs`/`probe-output.json`/`probe.log`: source-hash (owner-GeoJSON `cab197ad…8f2`, WFS `305f60d6…83`), raw endi = [600573.7864, 390763.984, 79.4656], 3513 v2 = 3514 v0, framvörpun ~1e-6 mm, næstu eldri punktar, sýnishorn Hringvegarsamsetninga í báðar áttir.
- `evidence/matrix.json` (`measure.mjs`, `measure.log`): 88 áttir/144 kostir; hámarks samsetningarmót **2.545 mm** (≤5 mm); town-punktur fremstur/aftastur; enginn `nupsstadur-route` á K-pörum; **hámarks spápunktabil 130.639 km** (eldra gat, óbreytt, sýnt í UI).
- Ný próf `api/_lib/winterRoute/skaftafellNetworkRoute.test.js`: **159/159 PASS** — endpoint/hash/valskrá/eldri punktar, vörn gegn röngum hnút/nágranna/tier, flokkun 88 átta (K/Höfn/Djúpivogur-pör með Skaftafelli fá Skaftafell-identity, önnur pör óbreytt), 36 global-100 km-próf með raunlengdum, báðar Hringvegaráttir, K/Höfn/Djúpivogur sérstaklega, invalid/excluded/foreign-family/identity-mismatch/same-place án upstream, 88 raun-geometry-API-próf (endapunktar, mót ≤5 mm, IDBUTUR, röð, identity, IS/EN-heiti, engin endurtekin brún), 26 merkt veður/cache/elevation próf í báðar áttir og beiðnaraðir (`routeZ` 79.4656 aðskilið frá model-elevation) og leka-próf (enginn Skaftafell-punktur í K/Höfn/Djúpivogur/Hringvegarpörum; nupsstadur-route áfram í eldri leiðum).
- **Eldri próf uppfærð:** staðalisti (46 id/34 almennir/45 af 46 nöfn); `winterRoutePairParity.test.js`: 46 staðir, **2070 pör, 1981 studd (+88), 89 óstudd**; unknown-sentinel fært úr `skaftafell` í `hvolsvollur` (geometry-, Hafnar- og K-próf). Assertions varðveittar, engin tímamörk hækkuð.
- **Regression `evidence/regression-batched.log`, `regression.json`:** **4018/4018** (3874 eldri + 144 K) geometryId/lengd/pointIds óbreytt í 29 fjölskyldum (per-family Node, enginn `skaftafell-town-route` í eldri pool). `evidence/defaults-check.log`: default og boðnir kostir óbreyttir í **1022** eldri áttum í 14 fjölskyldum.
- `evidence/lint.log` (eslint . exit 0), `evidence/build.log` (vite build í lagi). **Fókuseruð keyrsla (`evidence/focused.log`): 184 skrár / 4869 próf PASS, exit 0 (3984 s á 2 kjörnum; 183/4710 áður + ný skrá með 159 prófum)** (api/winter-route*, api/_lib/winterRoute, `src/pages`, `src/lib`, `src/i18n`). Engin fullsvíta/coverage keyrð.
- Chromium (`browser-check.mjs`, `browser.log`, `browser-results.json`): **IS 360 px Skaftafell↔Kirkjubæjarklaustur** og **EN 1280 px Skaftafell→Stykkishólmur** PASS — leið, kort, veður/færðarhluti, tímasleði, víxlun, báðir kostir (Vegamót/Skógarströnd) senda rétta data-beiðni, sama-stað án API-kalls, enginn lárétt overflow. Skjámyndir **skoðaðar**: IS sýnir 3 punkta (Skaftafell, Nærri Kirkjubæjarklaustri, Kirkjubæjarklaustur); EN 16 punkta með tveimur kostum og „Near Núpsstaður“ (rétt, K er ekki endapunktur). Raunhandlers með **stubbuðu upstream**; færð sýnir „óþekkt“ — ekki lifandi staða.

## Takmarkanir

- **Raunlocalhost/production ekki keyrt**; engin lifandi köll á veður-/færðarveitur. Engin fullsvíta/coverage keyrð.
- Punktspá/planarlengdir/DrivingAccess UNVERIFIED; local 3761 „both“ erfist frá Djúpavogi. Valskráin segir `EXACT_GAP`; hnúturinn er bókstaflegur ring-hnútur, ekkert brúað.
- Same-place á API-hliðinni er óbreytt (200 `unsupported`/400 data); UI-vörnin stoppar án kalls.

## Staða eftir lotu

46 UI-staðir / 45 almennir. Af 56 eigandastöðum: 44 almennir, Vík fixed, 11 ekki enn í Frá/Til (Hvolsvöllur, Hveragerði, Þorlákshöfn, Flúðir, Laugarvatn, Grindavík, Keflavík, Keflavíkurflugvöllur (KEF), Hafnarfjörður, Kópavogur, Mosfellsbær); Flókalundur utan 56. #493 opið. **Eigandasamþykki skráð:** eigandi staðfesti „Þetta virkar“ (2026-12-09). Ekkert stage/commit/push/deploy/GitHub.
