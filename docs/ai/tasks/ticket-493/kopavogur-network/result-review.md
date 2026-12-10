# #493 — Kópavogur: eigin lokaúttekt

2026-12-10 · **PASS**, afmörkuð Kópavogs-lota. Jonesy innleiddi og yfirfór í eiganda-úthlutuðu framkvæmdarhlutverki; þetta er **ekki óháð úttekt** og engin samþykkt annars aðila er fullyrt. Eigandi staðfesti „Annars virkar þetta“ 2026-12-10 (skráð); #493 helst opið.

Skoðað: approved-prompt-v1 (með hindrun og heimild), framkvæmdarskýrsla, source-sannprófun (sha256 á valskrá og owner-GeoJSON, hnit 3073 START, bókstafleg mót), ný gögn/kóði og skeyting. Heimildin „eitt 16,568 m bil 2827 ↔ 2861“ er nýtt nákvæmlega einu sinni á hverri leið (170/170 sannreynt í matrix og próf), annars engin snap, brú eða nýr punktur; saumur skráður 16,57 m. Önnur mót 0 mm (einn alias 2,165 mm við 9924END; stærsta mældur seam 2,549 mm). Allar 102 áttir og 170 boðnir kostir eru prófaðir með raunverulegum geometry-handler og frontend flokkun; global100km er reiknuð yfir alla fulla kandídata áður en kostir eru valdir; engin endurtekin vegbrún; nöfn lýsa raunverulegri leið (Egilsstaðir: norður/suður greinilega merkt; Kópavogur↔Mosfellsbær „Um Hringveg“).

Próf: 179 ný próf + **191 skrár/6000 focused próf PASS** (engin fullsvíta), regression **5120/5120** óbreytt í 36 fjölskyldum, lint og build exit 0, IS360/EN1280 Chromium PASS með skoðuðum myndum (stubbað upstream). Raunverulegt localhost með upstream og production **ekki prófað** — aðgreint frá stubbuðum prófum í skýrslu.

Engin hindrun fyrir umbeðinn MVP eftir að eigandi heimilaði bilið. Áhætta og athugasemdir: (1) bilið er eina ekki-bókstafleg tengingin og byggir á heimild eiganda, ekki á gögnum; ef Vegagerðin birtir bókstaflega tengingu má fjarlægja heimildina; (2) mismunandi lengdir eftir átt (t.d. 12,31 vs 16,55 km Reykjavík) koma úr núverandi stefnubundnum hring/rampa; (3) DrivingAccess/punktspá UNVERIFIED; stærsta spábil 158,822 km. Fjórir canonical-staðir enn ekki í UI; Vík enn eldri fastleið. Git er í höndum eiganda.

Næst má eigandi prófa Kópavogur↔Reykjavík (Rauðavatn), ↔Selfoss, ↔Mosfellsbær og ↔Egilsstaðir (velja norður/suður); sjá að leiðin byrjar á Hafnarfjarðarvegi og fer um Miklubraut. CLOSED merkir lokin framkvæmd/eigin úttekt, ekki samþykki eiganda eða lokun #493.
