# #484 Fjallabak staðaval / FB-vörpun — Jonesy result review v1

**Verdict: PASS** — A (staðaval) COMPLETE, B (FB-vörpun) BLOCKED samkvæmt G1 (rétt, ekki reynt). Fjórar smávægilegar athugasemdir N1–N4, engin blokkerandi. Heildar #484 áfram PARTIAL; #507 ekki heimilað.

Read-only rýni. Ekkert innleitt, CURRENT.md óbreytt, ekkert stage/commit/push/deploy/GitHub, #484 ekki lokað.

## Hvað var skoðað
`approved-prompt-v1.md` (G1/D1–D4), `cc-report.md`, mtime skráa í `ticket-484/` (seed, extract og eldri skýrslur óbreyttar; aðeins `cc-report.md` bættist við).

## Endurlesið gegn frumheimild (mitt umhverfi, vefsókn)
Allar eftirfarandi fullyrðingar CC **stemma orðrétt**:
- **Landmannalaugar** (fi.is): „Landmannalaugar eru hluti af Friðlandi að Fjallabaki…“, hæð 550 m, skáli Ferðafélags Íslands.
- **Hrafntinnusker:** „Skáli Ferðafélags Íslands í Hrafntinnuskeri stendur við Laugaveginn…“, hæð 1100 m, opið ~25. júní–16. sept., „Enginn vegur liggur að skálanum“ (aðeins gangandi).
- **Álftavatn:** „…tvö sæluhús sem geta hýst samtals 72 ferðalanga“, 550 m, F210 (Fjallabaksleið syðri) fyrir jeppa að sumri.
- **Hvanngil:** „Skálinn í Hvanngili stendur við Laugaveginn…“, 550 m; engin ein setning um rekstraraðila, en „Ferðafélag Íslands“ er í haus/tengiliðum — CC merkti þetta rétt sem veikari NAME_SUPPORTED.
- **UST-bæklingur (EN), kafli „Huts and Camping“:** „The protected area has campsites in Landmannalaugar, Landmannahellir and Hrafntinnusker“ og „…hiking huts in Landmannalaugar, Hrafntinnusker and Landmannahellir“.
- **Rauðaskál:** 2019-fundargerðin (UST/LÍV, 5. júní 2019) nefnir Rauðaskál sem samstarf við Safe Travel — „check point fyrir fjallaskíðamenn“ — og Landsbjörg sem framkvæmdaraðila; bílaplan/aðkoma rædd. Stemmir við „2019, ekki núverandi skrá“.
- Hnit/tölur úr kortakafla bæklings ekki notuð (D1 rétt beitt og útskýrt).

## Samræmi við G1/D1–D4
- **B BLOCKED eins og fyrirskipað:** engin leit að `points.csv`, engin GPX-lestur, ekkert Drive-kall; FB-01–FB-10 öll „UNKNOWN, input vantar“; spot-check merkt „ókeyrt“ (ekki „staðist“). Rétt.
- **A:** 7/8 heimildaeiningar, 2/3 leitir; fyrst yfirlitssíður (D2); Dalakofi skilað sem ærlegt gat í stað veikrar tilvitnunar; engin hnit, engin afleidd fjarlægð; seed óbreytt; engin veðurköll; temp-skrár eyddar.
- NAME_SUPPORTED haldið við hlutverkið „skáli/viðmið“; skýrt að ekkert staðfestir sleðanotkun/aðkomu/affermingu. Rannsóknarlistinn (fimm skálar) er settur fram sem tillaga, ekki samþykktir vörustaðir.

## Ekki-blokkerandi athugasemdir
- **N1 — Landmannahellir:** töflunni segir „second **low-elevation** reference point“ og „historic cave/shelter“, en hæð fannst ekki (rétt skráð UNKNOWN) og „historic cave“ er ekki í tilvitnaðri heimild (bæklingurinn segir aðeins tjaldsvæði + skáli). Hvort tveggja er ótengt frumheimild; á að lesast „hæð UNKNOWN; hlutverk samkvæmt UST: tjaldsvæði og skáli“. Sama í rannsóknarlistanum: „span ~550–1100 m“ á við hina fjóra, ekki Landmannahelli.
- **N2 — Torfajökulsaskja merkt NAME_SUPPORTED** þótt skýrslan segi sjálf að heimildin („Torfajökulssvæðið“) sé *annað nafn* og ekki staðfest sama fyrirbæri. Rétt merking væri UNKNOWN / NAME_NOT_SUPPORTED (aðeins samhengi). Efnislega rétt í texta; merkimiðinn villandi.
- **N3 — D3 rekjanleiki:** UST-bæklingur er vitnaður sem „prose sections“; á að vera kaflaheiti („Huts and Camping“, enga prentaða blaðsíðu í útdrætti). Rauðaskál-tilvitnun er sögð „endurnýtt úr foreldra-cc-report §5“, en sú skýrsla nefnir ekki Rauðaskál (talar um ónefndan stað) — frumheimildin (2019 fundargerðin) staðfestir hins vegar nafnið, svo niðurstaðan er rétt en tilvísunarleiðin röng. Hrafntinnusker „built 1977“ á að vera „fyrsti skálinn reistur 1977“.
- **N4 — Orðalag Rauðaskál:** frumheimild segir „check point fyrir fjallaskíðamenn“ (Safe Travel); „avalanche-registration“ er túlkun foreldraskýrslu — halda í orðrétt.

## Ósannreynt / mörk
Ég staðfesti ekki Dalakofi-leitarniðurstöðuna (CC birtir hana sem óopnaða aukaheimild; rétt meðhöndlað). FÍ-síður eru rekstraraðilaefni; þær staðfesta hlutverk skálanafns, ekki sleðanotkun, aðkomu, mörk eða veður. Engin hnit/CRS/GIS skoðuð af mér heldur. Engin veðurkeyrsla (0/16 óbreytt).

## Fyrir Ripley/eiganda
1. **B hindrun:** FB-vörpun krefst raunverulegs einkageymds `points.csv` (eða ákvörðunar um að sleppa B) — sama hindrun og áður; ég mæli ekki með að senda CC í fleiri leitir.
2. **Veðurprófun** er enn lokuð af `probe.py` + lykli; fimm skálarnir (Landmannalaugar, Hrafntinnusker, Álftavatn, Hvanngil, Landmannahellir) eru nothæfur *rannsóknarlisti* þegar það opnast (án hnita; hnit þarf að afla sérstaklega og löglega).
3. N1–N4 má laga í lokamati eða með einni stuttri textaleiðréttingu; ekkert þeirra breytir niðurstöðunni.

## Næsta skref
Róbert → Ripley: „Jonesy búinn að reviewa CC". Ripley sér um lokamat og CURRENT; eigandi um Git.


## Ripley — lokamat, 2026-12-12

**PASS fyrir A (heimildastutt staðaval); B áfram BLOCKED samkvæmt samþykktu G1. Heildar #484 PARTIAL/opinn, #507 ekki heimilað.**

Lesið CURRENT/README, approved-prompt-v1, cc-report og Jonesy review. N1–N4 leiðrétt beint í cc-report, með dagsettri correction notice: Landmannahellir ekki kallaður láglendis-/hellaviðmið án heimildar, Torfajökulsaskja UNKNOWN, Huts and Camping-kafli tilgreindur, Rauðaskál-checkpoint og frumheimildaleið eignuð Jonesy (ekki parent-skýrslu), Hrafntinnusker-fyrsti skáli 1977. Ekki ný CC-lota.

Sjálfstætt opnaði ég tvær FÍ-frumheimildir: Landmannalaugar, AÐSTAÐA, og Hrafntinnusker, inngang/AÐSTAÐA. Þær staðfesta auglýst skálaheiti/hlutverk og rekstraraðilasamhengi. Hrafntinnusker-síðan styður fyrsta-skála-1977 leiðréttingu. Ég samþykki fimm heiti sem rannsóknarlista með skála-/viðmiðunarhlutverki, ekki staðfesta sleðanotkun, affermingu, aðkomu eða veðurpunkta. Heimildarendurlestur annarra staða og UST-bæklings er eignaður Jonesy/CC, ekki eigin sannprófun; ég þurfti ekki að endurtaka allar lesaðgerðir.

G1 virt: engin B-vörpun framkvæmd og FB-01–FB-10 öll unmapped/UNKNOWN. Engin tilbúin FB-auðkenni, hnit eða fjarlægðir í skýrslu. Fyrra seed óbreytt samkvæmt skoðuðum breytingalista og Jonesy-rýni. git diff --check stenst eftir textaleiðréttingar; engin apppróf/lint/build eiga við. Fullyrðingar CC um net-/temp-aðgerðir eru hans skráning, ekki óháð eftirá-vöktun mín.

CURRENT CLOSED fyrir þessa afmörkuðu A-afhendingu með skráðu B-gati. Fimm heimildastudd skálaheiti leysa ekki vantað points.csv eða veðurprófun. Næsta efnislega skref þarf raunverulegt einkageymt FB-input eða sérstaka ákvörðun eiganda um annað punktaval; ekki fleiri sjálfvirkar leitarlotur að sömu skrá. Enginn nýr keyrsluprompt eða rannsókn hafin hér. Ekkert stage/commit/push/deploy/Drive-write/GitHub-skrif.
