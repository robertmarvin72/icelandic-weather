# Owner-approved execution v1

2026-12-10: Eigandaheimild framkvæmd/eigin úttekt; engin óháð Jonesy-samþykkt. Hlutverkaskipti skráð: Jonesy er framkvæmdaraðili þessarar undirlotu (eins og Kópavogs-lotunnar) í stað Codex/Ripley.

# #493 — Hafnarfjörður sem almennur Frá/Til-staður

2026-12-10 · Eigandi sagði „Ok tökum hafnarfjörð“ og heimilaði Jonesy að undirbúa, innleiða og gera eigin lokaúttekt. Þetta er framkvæmdarhlutverk, ekki Jonesy-review. MVP: 104 nýjar áttir við 52 fyrri almenna netstaði (Kópavogur + Mosfellsbær + 50 eldri). #493 helst opið.

## Source og hindrun (skráð áður en kóði var skrifaður)

Samþykktur punktur: `winter-route-approach-selections.json#selections.hafnarfjordur`, raw-BATCH-7 (sha256 35ea8293…4c6c), IDFERILL 10287 START, OBJECTID 6251, tier −1, 64.07380373 / −21.93959097 (Hafnarfjarðarvegur við Reykjanesbraut). Sami upphafshnit er bókstaflega á owner-GeoJSON tier 0 (10287, OBJECTID 4536).

Hindrun fundin við fyrstu source-prófun: 10287 er hvorki í hringgagnasafninu né bókstaflega tengdur neinu (bókstafleg tengd eining er aðeins 10287 og 2810). Engin leið að Kópavogi eða hringnum með ≤5 mm mótum. Tveir kostir voru lagðir fyrir eiganda: A) Reykjanesbraut (41) um 3096>2908>2860 með bilum 11,9 m + 10,83 m (gerir Hafnarfjörð↔Kópavog að ~13 km króki); B) Hafnarfjarðarvegur (40) um 10287>2810>2910 (2910 START = 3073 END, 0 mm) með bilum 34,1 m og 16,89 m (kúlureikningur).

Eigandi svaraði „1“ = **B (vegur 40)**. Heimild gildir fyrir **nákvæmlega tvö bil** (mæld í EPSG:3057): 10287 END ↔ 2810 START = **34,193 m** og 2810 END ↔ 2910 END = **16,952 m**, sem skjalfest „owner-authorized junction“ í staðbundinni stefnu Hafnarfjarðar. Auk þess gildir áður heimilaða Kópavogsbilið (2827 START ↔ 2861 END, 16,568 m) á leiðum sem fara um Miklubraut. Engir nýir punktar/leggir, ekkert snap, engin önnur nálægðarbrú; saumar skráðir sem raunveruleg bil, ekki 5 mm.

## Viðbót: Ártúnskrókur (eigandi tók eftir króknum á korti)

Eftir fyrstu afhendingu benti eigandi á að Hafnarfjörður→Mosfellsbær fór 1,2 km suður að Rauðavatni og til baka áður en leiðin beygði norður. Orsök: Miklabraut (2811) endar á hringhnút 9924END og stefnubundnir hringkantar (42244 suður, 42243 norður, ~2,7 km króka) eru eina leiðin til Vesturlandsvegar (9923) þaðan; bein tenging vantar í gögnin (öfug átt er án króks). Eigandi svaraði „Já, heimila eitt 21,9 m bil“: **nákvæmlega eitt** bil 2811 START (= 9924END) ↔ ring 9923 START, **mælt 21,852 m (EPSG:3057)**, aðeins notað á leiðum út úr bænum til norðurs; gildir bæði fyrir Hafnarfjörð og Kópavog (Kópavogs-leiðir norður breytast, baseline Kópavogs endurmælt). Ekkert annað bil, enginn nýr punktur.

## Umfang

Nýtt svæðisgagnasafn `server_data/winter-route-hafnarfjordur-region.json` (owner-GeoJSON tier 0, sha cab197ad…8f2): lögin 10287, 2810, 2910 vörpuð í EPSG:3057 með sömu vörpun og fyrri lotur. Staðbundin stefna `hafnarfjordur-40-owner-mvp-role:v1` (direction both, OWNER_APPROVED_MVP_ASSUMPTION). Kópavogs-keðjan (3073>2823>2827>[bil]>2861>2862>2811>R1 9924END) og hring-/partner-helperar endurnýttir (Kópavogs-hringhlutinn flutt í útflutt fall `composeKopavogurRingCandidates`; hegðun Kópavogs óbreytt og staðfest af regression). Engin ný gagnaveita, dependency, ETA, ferja eða annar nýr staður.

Hafnarfjörður↔Kópavogur: bein leið (aðeins vegur 40, tvö bil). Aðrir staðir: Hafnarfjörður → vegur 40 → Kópavogskeðja → R1 → áfram. Kópavogsbæjarpunktur er aðeins í Kópavogsparinu (fordæmi nágrannapunkta). Allir fullir gildir kandídatar metnir áður en EIN global 100 km sía, stysta leið sjálfgefin, dedup, engin endurtekin vegbrún. Eldri leiðir og veðurpunktar óbreyttir: 4952 + 168 + 170 = **5290** samsetningar, baseline ekki endurskrifað.

## Prófun

Fyrst ein raunveruleg leið, síðan allar 104 áttir og boðnir kostir (geometry API, frontend flokkun, native veðurpunktar, IDBUTUR, mót ≤5 mm nema þrjú heimiluðu bilin, heiti IS/EN, global 100 km, engin endurtekin vegbrún), veður/skyndiminni/punktaröð í báðar áttir. Markviss próf, lint, build; engin sjálfvirk fullsvíta/coverage, engin hækkun á timeouts. Chromium IS360 og EN1280 með skoðuðum myndum; stubbuð próf aðgreind frá raunverulegu localhost/production.

STOPP ef mót >5 mm annað en heimiluðu bilin, ef kostir krefjast snap/nýrra gagna/breiðari routing-ramma. Punktspá/planarlengdir/DrivingAccess eru UNVERIFIED. Ekkert stage/commit/push/deploy/GitHub-breytingar; #493 ekki lokað. Eigandasamþykki fyrir Hafnarfirði skráist aðeins eftir staðfestingu eiganda.
