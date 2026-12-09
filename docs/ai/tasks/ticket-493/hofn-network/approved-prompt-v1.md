# Owner-approved execution v1

2026-12-09: Eigandi (Róbert) úthlutaði Jonesy (Claude) sérstöku hlutverki **eingöngu fyrir þessa undirlotu**: taka við af Ripley/Codex, útbúa afmarkaða framkvæmd, innleiða, prófa og skila **eigin lokaúttekt** (`eigin lokaúttekt`). Þetta er eiganda-undantekning frá venjulegu hlutverki Jonesy (tæknilegur peer-reviewer). Úttektin er **ekki óháð** og engin samþykkt annars aðila (Ripley/Jonesy-óháð) er fullyrt. Eigandasamþykki er ekki skráð fyrr en eigandi staðfestir að þetta virki.

# #493 — Höfn sem almennur Frá/Til-staður

Næsta afmarkaða lota eftir Djúpavog (commit `40b78efd`, eigandi staðfesti „Virkar“). #493 helst opið.

## Afhending

Tengja Höfn við alla **42 núverandi almenna netstaði** í báðar áttir: **84 nýjar áttir**. Einn nýr UI-staður og einn nýr bæjar-veðurpunktur. Nota núverandi Frá/Til, leiðarval, kort, veður/færð/tilkynningar, tímasleða og IS/EN-stillingar. Engir aðrir nýir staðir; Vík utan umfangs.

## Sannprófaður grunnur (read-only, `evidence/probe.mjs`, `probe-output.json`, `probe.log`)

- `server_data/winter-route-approach-selections.json#selections.hofn`: SELECTED_PRODUCT_APPROACH/MAP_PRODUCT_APPROVED_VIA_PROMPT, source IDFERILL **3652 END** (raw OBJECTID 5584, tier −1), WGS84 **64.2784739 / −15.19843537**, `EXACT_GAP`. Samþykkt aðkoma við Hringveg/Hafnarveg 99. **Flugvallarvegur (982/3170) er ekki notaður** sem bæjarpunktur. Valið er ekki spurt aftur.
- Raw-skrá `docs/ai/tasks/ticket-500/acquisition/samples/raw-BATCH-7.json`, SHA256 `35ea82930bf346e67f88da4dfeab5318cfb2228379d00787d7adf4dd02984c6c`; retained owner-GeoJSON `…/Vegagerdin-faerdferlar-WGS84.geojson`, SHA256 `cab197ad1bdff7d020a782418bb7dfbd7f44297d1e3875d13c36a8a9f57488f2` (OBJECTID 4648, tier 0, IDBUTUR 912040037, vegur 1, „Hvalnes–Höfn“). Endapunktar raw og owner eru bókstaflega jafnir; WGS84→EPSG:3057 framvörpun innan 1.76 mm.
- Valinn punktur er þegar **tier-2 Hringvegarhnútur**: `3652` vertex 2 (af 3) = `55362` vertex 0 (Hornafjarðarfljót, IDBUTUR 812050037), native **684051.542 / 425099.504**, **Z 4.209** (raunverulegt source-Z sameiginlegt raw/tier0/tier2, ekki Z0-staðgengill; `nativeZ:4.209`). Bil milli hnútanna 0 mm. **Enginn nýr retained leggur, engin ný local policy, engin ný gögn, engin ágiskuð brú/snap.** Hafnarvegur 99 er ekki notaður sem leggur.
- Eldri veðurpunktur **hofn-route** („Leiðarpunktur nærri Höfn“/„Route point near Höfn“, 64.157141/−15.94023451, source 3187/v1, native 648823.46/409639.78/Z16.0042) er annar staður á Hringveginum, **38.47 km** vestan nýja punktsins. Hann og id hans eru **óbreyttir**; nýi punkturinn er **hofn-town-route**, heitið Höfn, aðeins í eigin context/pool. Báðir mega birtast á raunleið (t.d. Höfn→Hella).

## Leiðir og 100 km-regla

Allar heilar hráar candidates (Hringvegur í báðar áttir ásamt gildum aðkomum: Snæfellsnes, Vestfirðir, norðurströnd/Melrakkaslétta, Bíldudalur o.s.frv.) eru samsettar með núverandi fjölskyldukeðju (Djúpivogur → Fáskrúðsfjörður → …) með Höfn sem raw R1-endapunkt, **áður en ein global minimum + 100000 m sía** er beitt á heilar leiðir; styst er default, geometry-dedup, engin endurtekin physical brún. Höfn↔Djúpivogur: raw R1 til núverandi Djúpavogs-R1-mótsins 3106END (=3589START) plús núverandi retained local 3761. Fjöldi kosta er **reiknaður fyrir Höfn** (ekki afritaður úr Djúpavogi). Eldri defaults/optionID/geometryId/lengdir/pointIds/policy óbreytt.

## Innleiðing (minnsta heila)

`hofnEndpoint.js` + `hofnNetworkRoute.js` (endurnýta fjölskyldu-helper/endpoint-mynstur, ein behaviour-neutral export úr Djúpavogs-einingunni); geometry/data-dispatch, frontend classification/identity/dataEligibility, staðalisti, IS/EN-leiðarheiti, same-place-no-API. Tímasleði/sami spátími allra punkta, nýjasta færð aðskilin, tilkynningar, kort, víxlun, retry/draft/race, eldri tenglar óbreytt.

## Sannprófun

Höfn↔Djúpivogur fyrst gegnum raunhandlers/UI; síðan allar 84 áttir/allir boðnir kostir; global 100 km með raunlengdum; merkt veður/cache/elevation í báðar áttir og beiðnaröðum; invalid/excluded/identity-mismatch/same-place án upstream; regression **3564 eldri + 178 Djúpavogs = 3742** með per-family Node-harness og vistuðum matrix-skrám; viðeigandi focused próf, lint, build; unknown-Hafnar-sentinel færð á ennóinnleiddan stað með sömu assertions; bounded Chromium (IS 360 px / EN 1280 px) með skjámyndir skoðaðar; raunlocalhost aðeins ef þjónusta er í gangi og án óheimilla live-köll.

## STOP og mörk

STOP ef source/valinn hnútur stenst ekki, mót >5 mm, eða nauðsynlegir kostir nást ekki án snap/nýrra gagna/breiðari routing-ramma — sýna nákvæma hindrun og minnstu breytingu áður en umfang er stækkað. Engir aðrir nýir staðir, ný gagnaveita/dependency, almenn routing-endurhönnun, ETA/brottfararráðlegging, ferjur, gating/scoring/greiðslubreyting. Punktspá/planarlengdir/DrivingAccess UNVERIFIED. **Ekkert stage/commit/push/deploy/GitHub — eigandi sér um Git.**
