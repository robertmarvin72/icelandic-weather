# Owner-approved execution v1

2026-12-09: Eigandi (Róbert) úthlutaði Jonesy (Claude) sérstöku hlutverki **eingöngu fyrir #493-undirloturnar um landsþekju staða**: taka við af Ripley/Codex, útbúa afmarkaða framkvæmd, innleiða, prófa og skila **eigin lokaúttekt** (`eigin lokaúttekt`). Þetta er eiganda-undantekning frá venjulegu hlutverki Jonesy (tæknilegur peer-reviewer). Úttektin er **ekki óháð** og engin samþykkt annars aðila (Ripley/Jonesy-óháð) er fullyrt. Eigandasamþykki er ekki skráð fyrr en eigandi staðfestir að þetta virki. Eigandi sagði „Já byrjaðu á Kirkjubæjarklaustri“ eftir að Höfn var samþykkt og committuð (`effede19`).

# #493 — Kirkjubæjarklaustur sem almennur Frá/Til-staður

Næsta afmarkaða lota eftir Höfn. #493 helst opið.

## Afhending

Tengja Kirkjubæjarklaustur við alla **43 núverandi almenna netstaði** (42 + Höfn) í báðar áttir: **86 nýjar áttir**. Einn nýr UI-staður og einn nýr bæjar-veðurpunktur. Nota núverandi Frá/Til, leiðarval, kort, veður/færð/tilkynningar, tímasleða og IS/EN-stillingar. Engir aðrir nýir staðir; Vík utan umfangs.

## Sannprófaður grunnur (read-only, `evidence/probe.mjs`, `probe-output.json`, `probe.log`)

- `server_data/winter-route-approach-selections.json#selections.kirkjubaejarklaustur`: SELECTED_PRODUCT_APPROACH/MAP_PRODUCT_APPROVED_VIA_PROMPT, source IDFERILL **2313 END** (raw OBJECTID 5747, tier −1, `wfs-vegnr1-all.json` SHA256 `305f60d6f1f17918c058cbd047735681e56d6f9aad99f9e16f50de9419d6983a`), WGS84 **63.79468083 / −18.03973357**, `EXACT_GAP`, „við hringtorg 1/205 með 203“. Valið er ekki spurt aftur.
- Valinn punktur er þegar **tier-2 Hringvegarhnútur**: `2313` vertex 6 (af 7), native **547336.4823 / 365988.029**, **Z 24.2** (raunverulegt source-Z úr WFS, ekki Z0-staðgengill). Hringtorgsbilið að `2409` er brúað af núverandi retained legg `8675` (2313 v4/v5 = 8675 v0/v1; 8675 v2/v3 = 2409 v0/v1, bókstaflega). **Enginn nýr retained leggur, engin ný local policy, engin ný gögn, engin ágiskuð brú/snap.**
- Eldri punktar: **kirkjubaejarklaustur-route** („Leiðarpunktur nærri Kirkjubæjarklaustri“, 33.76 km austar) og **nupsstadur-route** (8675 v4, Z0-staðgengill, **2.37 m** frá nýja punktinum — sama hringtorg). Báðir og id þeirra eru **óbreyttir** í eldri leiðum.
- **Eigandaákvörðun þessarar lotu** (AskUserQuestion): `nupsstadur-route` er **falinn aðeins á pörum þar sem Kirkjubæjarklaustur er endapunktur** (annars næstum tvítekinn punktur í sama hringtorgi); punktur/id varðveitt alls staðar annars staðar, eldri leiðir óbreyttar.

## Leiðir og 100 km-regla

Allar heilar hráar candidates (Hringvegur í báðar áttir ásamt gildum aðkomum) eru samsettar með núverandi fjölskyldukeðju með Kirkjubæjarklaustri sem raw R1-endapunkti, **áður en ein global minimum + 100000 m sía** er beitt á heilar leiðir; styst er default, geometry-dedup, engin endurtekin physical brún. Kirkjubæjarklaustur↔Höfn: raw R1 milli hnútanna tveggja (engin bæjarleggur). Kirkjubæjarklaustur↔Djúpivogur: raw R1 að 3106END plús núverandi retained local 3761. Fjöldi kosta **reiknaður fyrir Kirkjubæjarklaustur**. Eldri defaults/optionID/geometryId/lengdir/pointIds/policy óbreytt.

## Innleiðing (minnsta heila)

`kirkjubaejarklausturEndpoint.js` + `kirkjubaejarklausturNetworkRoute.js` (endurnýta fjölskyldu-helper; ein behaviour-neutral almenn export `composeRingPlusDjupivogurCandidates` úr Hafnar-einingunni); geometry/data-dispatch, frontend classification/identity/dataEligibility, staðalisti, IS/EN-leiðarheiti (37), same-place-no-API. Tímasleði/sami spátími allra punkta, nýjasta færð aðskilin, tilkynningar, kort, víxlun, retry/draft/race, eldri tenglar óbreytt.

## Sannprófun

Kirkjubæjarklaustur↔Höfn og ↔Djúpivogur fyrst gegnum raunhandlers; síðan allar 86 áttir/allir boðnir kostir; global 100 km með raunlengdum; merkt veður/cache/elevation í báðar áttir og beiðnaröðum; invalid/excluded/identity-mismatch/same-place án upstream; regression **3742 + 132 Hafnar = 3874** með per-family Node-harness og vistuðum matrix-skrám; defaults-check; viðeigandi focused próf, lint, build; unknown-sentinel haldast á `skaftafell`/`hvolsvollur` (enn óinnleitt); bounded Chromium (IS 360 px / EN 1280 px) með skjámyndir skoðaðar.

## STOP og mörk

STOP ef source/valinn hnútur stenst ekki, mót >5 mm, eða nauðsynlegir kostir nást ekki án snap/nýrra gagna/breiðari routing-ramma. Engir aðrir nýir staðir, ný gagnaveita/dependency, almenn routing-endurhönnun, ETA/brottfararráðlegging, ferjur, gating/scoring/greiðslubreyting. Punktspá/planarlengdir/DrivingAccess UNVERIFIED. **Ekkert stage/commit/push/deploy/GitHub — eigandi sér um Git.**
