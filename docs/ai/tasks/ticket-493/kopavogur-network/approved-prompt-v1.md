# Owner-approved execution v1

2026-12-10: Eigandaheimild framkvæmd/eigin úttekt; engin óháð Jonesy-samþykkt. Hlutverkaskipti skráð: Jonesy tekur við sem framkvæmdaraðili þessarar undirlotu af Codex/Ripley.

# #493 — Kópavogur sem almennur Frá/Til-staður

2026-12-10 · Eigandi tók #493 af Codex/Ripley og heimilaði Jonesy að undirbúa, innleiða og gera eigin lokaúttekt á Kópavogi. Þetta er framkvæmdarhlutverk, ekki Jonesy-review. MVP: 102 nýjar áttir við 51 fyrri almennan netstað (Mosfellsbær + 50 eldri). Mosfellsbær er staðfestur af eiganda („Virkar.“). #493 helst opið.

## Source og hindrun (skráð áður en kóði var skrifaður)

Samþykktur punktur: `winter-route-approach-selections.json#selections.kopavogur`, raw-BATCH-7 (sha256 35ea8293…4c6c), IDFERILL 3073 START, OBJECTID 4911, tier −1, 64.10411666 / −21.90418005. Sami upphafspunktur er bókstaflega á owner-GeoJSON tier 0 (3073, OBJECTID 3380).

Hindrun fundin við fyrstu source-prófun: 3073 er ekki í hringgagnasafninu og bókstaflegir endapunktar (owner-GeoJSON og öll raw-batch) tengja hann aðeins við keðjuna 2254–2827–2823–3073–2910 á vegi 40. Sú keðja nær hvorki hringnum né öðrum netstað. Stysta tengileið að hringnum: 3073 → 2823 → 2827 (vegur 40) → **eitt 16,568 m bil (EPSG:3057; 16,51 m í kúlureikningi)** → 2861 → 2862 → 2811 (vegur 49, Miklabraut) → R1 hringhluti 9924 END (bókstaflegt mót, 2,2 mm). Öll önnur mót eru bókstafleg (0 mm).

Eigandi svaraði „Leið A“ og síðan „Já“ við beinni spurningu: heimilar **nákvæmlega eina** tengingu yfir 2827 START ↔ 2861 END sem skjalfesta, afmarkaða „owner-authorized junction“ í staðbundinni stefnu Kópavogs; engir nýir punktar/leggir, engin önnur nálægðarbrú; sauminn skal skrá sem 16,57 m, ekki 5 mm; lengd hans er mæld og sýnd í niðurstöðu.

## Umfang

Nýtt svæðisgagnasafn `server_data/winter-route-kopavogur-region.json` (owner-GeoJSON tier 0, sha cab197ad…8f2): lögin 3073, 2823, 2827, 2861, 2862, 2811, vörpuð í EPSG:3057 með sömu vörpun og fyrri lotur. Staðbundin stefna `kopavogur-40-49-owner-mvp-role:v1` (direction both, OWNER_APPROVED_MVP_ASSUMPTION, sama fordæmi og Þorlákshöfn/Flúðir/Laugarvatn). Endurnýta Mosfellsbæjar-/Laugarvatns-/Flúða-/Þorlákshafnar-helpera og raw Hveragerðis-composition; engin ný gagnaveita, dependency, ETA, ferja eða annar nýr staður.

Allir fullir gildir kandídatar eru metnir áður en EIN global 100 km sía (lengri kostur í mesta lagi 100 km lengri en sá stysti), stysta leið sjálfgefin, dedup og engin endurtekin vegbrún. Heiti lýsa raunverulegri leið. Kort, tímasleði, sameiginlegur spátími, nýjasta færð, tilkynningar, víxlun og sama-staðar-vörn óbreytt. Eldri leiðir og veðurpunktar óbreyttir: 4952 + 168 (Mosfellsbær) = **5120** samsetningar, baseline ekki endurskrifað.

## Prófun

Fyrst ein raunveruleg Kópavogsleið, síðan allar 102 áttir og boðnir kostir (geometry API, frontend flokkun, native veðurpunktar, IDBUTUR, mót ≤5 mm nema eina heimilaða bilið, heiti IS/EN, global 100 km, engin endurtekin vegbrún). Veður/skyndiminni/auðkenni og punktaröð í báðar áttir. Markviss próf, lint, build; engin sjálfvirk fullsvíta/coverage, engin hækkun á timeouts. Chromium IS360 og EN1280 með skoðuðum myndum; stubbuð próf aðgreind frá raunverulegum localhost og production. Vænt: 53 UI / 52 almennir; all-pair 2756 áttir / 2653 studdar / 103 óstuddar Vík-áttir.

STOPP ef mót >5 mm annað en heimilaða bilið, ef kostir krefjast snap/nýrra gagna/breiðari routing-ramma. Punktspá/planarlengdir/DrivingAccess eru UNVERIFIED. Ekkert stage/commit/push/deploy/GitHub-breytingar; #493 ekki lokað. Eigandasamþykki fyrir Kópavogi skráist aðeins eftir staðfestingu eiganda.
