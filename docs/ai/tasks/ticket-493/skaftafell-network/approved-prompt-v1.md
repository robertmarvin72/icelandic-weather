# Owner-approved execution v1

2026-12-09: Eigandi (Róbert) úthlutaði Jonesy (Claude) sérstöku hlutverki **eingöngu fyrir #493-undirloturnar um landsþekju staða**: taka við af Ripley/Codex, útbúa afmarkaða framkvæmd, innleiða, prófa og skila **eigin lokaúttekt** (`eigin lokaúttekt`). Þetta er eiganda-undantekning frá venjulegu hlutverki Jonesy (tæknilegur peer-reviewer). Úttektin er **ekki óháð** og engin samþykkt annars aðila (Ripley/Jonesy-óháð) er fullyrt. Eigandasamþykki er ekki skráð fyrr en eigandi staðfestir að þetta virki. Eigandi staðfesti Kirkjubæjarklaustur („Virkar“), spurði hver næsti staður væri og sagði síðan „Já klárum Skaftafell“.

# #493 — Skaftafell sem almennur Frá/Til-staður

Næsta afmarkaða lota eftir Kirkjubæjarklaustur. #493 helst opið.

## Afhending

Tengja Skaftafell við alla **44 núverandi almenna netstaði** (43 + Kirkjubæjarklaustur) í báðar áttir: **88 nýjar áttir**. Einn nýr UI-staður og einn nýr bæjar-veðurpunktur. Nota núverandi Frá/Til, leiðarval, kort, veður/færð/tilkynningar, tímasleða og IS/EN-stillingar. Engir aðrir nýir staðir; Vík utan umfangs.

## Sannprófaður grunnur (read-only, `evidence/probe.mjs`, `probe-output.json`, `probe.log`)

- `server_data/winter-route-approach-selections.json#selections.skaftafell`: SELECTED_PRODUCT_APPROACH/MAP_PRODUCT_APPROVED_VIA_PROMPT, source IDFERILL **3513 END** (raw OBJECTID 5875, tier −1, `wfs-vegnr1-all.json` SHA256 `305f60d6f1f17918c058cbd047735681e56d6f9aad99f9e16f50de9419d6983a`), WGS84 **64.00546696 / −16.94397824**, `EXACT_GAP`, „Hringveg og Skaftafellsveg áleiðis til Skaftafells“. Valið er ekki spurt aftur.
- Valinn punktur er þegar **tier-2 Hringvegarhnútur**: `3513` vertex 2 (af 3) = `3514` vertex 0 bókstaflega (0 mm), native **600573.7864 / 390763.984**, **Z 79.4656** (raunverulegt source-Z), IDBUTUR 912090037 „Skeiðarársandur“, hring-OBJECTID 991. **Enginn nýr leggur, engin ný local policy, engin ný gögn, engin snap/ágiskuð brú.**
- Eldri punktar: enginn spápunktur innan 25 km (næstur kirkjubaejarklaustur-route 25.8 km, fagurholsmyri-route 26.1 km, hofn-route 51.8 km) — engin tvítekin-punkts ákvörðun þarf. Eldri leiðir óbreyttar.

## Leiðir og 100 km-regla

Allar heilar hráar candidates (Hringvegur í báðar áttir ásamt gildum aðkomum) eru samsettar með núverandi fjölskyldukeðju með Skaftafelli sem raw R1-endapunkti, **áður en ein global minimum + 100000 m sía** er beitt á heilar leiðir; styst er default, geometry-dedup, engin endurtekin physical brún. Skaftafell↔Kirkjubæjarklaustur og ↔Höfn: raw R1 milli hnútanna (Kirkjubæjarklaustur-par felur áfram `nupsstadur-route` samkvæmt fyrri eigandaákvörðun þar sem K er endapunktur). Skaftafell↔Djúpivogur: raw R1 plús núverandi retained local 3761. Fjöldi kosta **reiknaður fyrir Skaftafell**. Eldri defaults/optionID/geometryId/lengdir/pointIds/policy óbreytt.

## Innleiðing (minnsta heila)

`skaftafellEndpoint.js` + `skaftafellNetworkRoute.js` (endurnýta fjölskyldu-helper og `composeRingPlusDjupivogurCandidates`); geometry/data-dispatch (Skaftafell á undan K), frontend classification/identity/dataEligibility, staðalisti, 37 IS/EN-leiðarheiti, same-place-no-API. Tímasleði/sami spátími, nýjasta færð aðskilin, tilkynningar, kort, víxlun, retry/draft/race, eldri tenglar óbreytt.

## Sannprófun

Skaftafell↔K, ↔Höfn og ↔Djúpivogur fyrst gegnum raunhandlers; allar 88 áttir; global 100 km með raunlengdum; merkt veður/cache/elevation í báðar áttir og beiðnaröðum; invalid/excluded/identity-mismatch/same-place án upstream; regression **3874 + 144 K = 4018** með per-family Node-harness; defaults-check; focused próf, lint, build; unknown-sentinel færður í `hvolsvollur`; bounded Chromium (IS 360 px / EN 1280 px) með skjámyndir skoðaðar.

## STOP og mörk

STOP ef source/valinn hnútur stenst ekki, mót >5 mm, eða kostir nást ekki án snap/nýrra gagna/breiðari routing-ramma. Engir aðrir nýir staðir, ný gagnaveita/dependency, almenn routing-endurhönnun, ETA/brottfararráðlegging, ferjur, gating/scoring/greiðslubreyting. Punktspá/planarlengdir/DrivingAccess UNVERIFIED. **Ekkert stage/commit/push/deploy/GitHub — eigandi sér um Git.**
