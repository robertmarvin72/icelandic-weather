# #484 CSV ↔ GPX samanburður (CRS) — Jonesy result review v1

**Verdict: PASS.** Samanburður COMPLETE; **CRS leyst með fyrirvara fyrir öll tíu FB-ID** (CSV-lat/lon samræmast tölulega nákvæmlega einum GPX-punkti hvert á 5 aukastafa upplausn; GPX 1.1 sem skilgreinir WGS84 tugagráður). Engin blokkerandi athugasemd. Heildar #484 áfram PARTIAL; #507 ekki heimilað; staðavörpun og veður ekki heimiluð af þessu einu.

Read-only rýni. Ekkert innleitt, CURRENT.md óbreytt, ekkert stage/commit/push/deploy/GitHub, #484 ekki lokað. Ég hef ekki aðgang að `points.csv`/GPX (einkagögn utan tengdra mappa) og endurkeyrði því ekki samanburðinn.

## Hvað var skoðað
`approved-prompt-v1.md` (D1–D4, R5 innfellt), `cc-report.md`, möppuskrá `csv-gpx-crs/` (aðeins `cc-report.md` bættist við).

## Sjálfstæðar athuganir
- **Staðalheimild stemmir við frumheimild** (opnaði Topografix GPX 1.1 sjálfur): `latitudeType`/`longitudeType` „…Decimal degrees, WGS84 datum.“ (orðrétt) og í „Schema Document Properties“: „all coordinates are relative to the WGS84 datum. All measurements are in metric units.“ — nákvæmlega þær tilvitnanir sem CC notar. Athugið: **síðan skilgreinir ekki einingu fyrir `ele` sérstaklega** (aðeins almennt „metric units“); CC ofmetur það ekki (hæð er aðskilin niðurstaða og eigandi sagði „metrar“).
- **Hash og skráaöryggi:** CSV-hash/stærð (604 B, `8dd37726…aa5e6`) eru þau sömu og í fyrri lotu og approved-prompt. GPX-afritin tvö hafa **sama SHA-256** (`95356d9b…b0b1`, 28 666 694 B) — nú staðfest með hash, ekki aðeins stærð; rétt meðhöndlað sem **ein heimild** (D2). Hash staðfest óbreytt fyrir og eftir keyrslu.
- **Aðferð í samræmi við D1–D4/R5:** fyrst athugaðir fyrstu 4096 bæti (engin DOCTYPE/ENTITY), `iterparse` með hreinsun, einn skanni yfir allt GPX; GPX 1.1 namespace/version staðfest; `Decimal` úr texta (ekki float); exact fyrst, síðan námundun með vikmörkum 0,5×10⁻⁵ sem reiknuð voru **áður** en samsvaranir sáust; samsvörun þarf bæði lat og lon á **sama punkti**; engin víxlun/umbreyting; jaðartilvik (0) og þak (>50) útskýrð. Dálkaupplausn CSV er 5 aukastafir = innan D1-gólfs (ekki sjálfkrafa UNKNOWN).
- **Niðurstaða er sérstæð, ekki almenn:** öll tíu FB-ID: ROUNDING_COMPATIBLE, **1 samsvörun hvert**, 0 EXACT, 0 NO_MATCH, 0 UNKNOWN. Einn samsvarandi punktur af um 200 þús. við ~1 m vikmörk á *báðum* ásum er mjög sértæk niðurstaða (hvorki núll né fjöldi óljósra samsvarana); það að CSV-gildin séu skýrt námunduð úr GPX-gildum (hvergi nákvæmt jafngildi) er samræmanlegt við CSV úr hærri upplausn.
- **Sjálfstaðfesting á raunverulegri samsvörun:** FB-01 endurunnin með óháðri aðferð (regex-línuskönnun á hrágögnum í stað ElementTree) með sömu niðurstöðu (0 exact, 1 námundun). Tilbúnar prófanir (exact, ólíkir endanúll, innan vikmarka, mismatch) keyrðar á undan.
- **Persónuvernd:** mynsturleit í skýrslu að hnitum (`\d{1,3}\.\d{4,}`) gaf **engin hnit**; engin gildi, raðir, track-heiti, vísitölur, tímastimplar eða hæðartölur; aðeins ID, talningar, hash og stærðir.
- Orðalag CRS-niðurstöðu fylgir R5: „leyst með fyrirvara“, „ekki sjálfstæð mæling“, „ekki sönnun um uppruna/aðferð/nákvæmni“.

## Athugasemdir (ekki blokkerandi)
- **N1 — takmörk fullyrðingarinnar:** niðurstaðan sýnir að CSV-tölurnar séu *sömu tölur* og í GPX-skránni (sem staðallinn segir vera WGS84). Hún byggir á því að Tread-forritið fylgi GPX-staðlinum (ekki staðfest, aðeins vísbending: skráin er gild GPX 1.1). Það er eðlilegur fyrirvari og skýrslan nefnir hann; ég hvet til að þetta orðalag haldist þegar niðurstaðan er notuð síðar („CRS: WGS84 samkvæmt GPX-staðli, óháð mælingu“).
- **N2 — hæð:** „rounding-compatible (not exact)“ fyrir öll tíu er samræmanlegt við hærri GPX-upplausn en CSV, en skýrslan segir ekkert um mælda nákvæmni eða uppruna `ele` (rétt). Hæð má áfram aðeins nota sem rannsóknargildi, ekki mælda hæð.
- **N3 — orðalag:** „a meaningfully clean result“ í skýrslu er smávægilega matskennt; staðreyndirnar (1 samsvörun hvert) tala fyrir sig. Engin áhrif.
- **N4:** Eyðing á scripts staðfest í texta án slóðar (eins og áður); engin áhrif.

## Ósannreynt hjá mér
Ég endurkeyrði ekki samanburðinn og sá hvorki CSV, GPX né hnit; samsvörunartölur (1/ID), upplausn (5 aukastafir) og hash GPX-skráa byggja á CC (CSV-hash samræmist fyrri heimildum). Ég staðfesti ekki Tread-forritið sem staðlaframleiðanda né nákvæmni staðsetninga.

## Áhrif á #484
CRS-hindrun fyrir tíu FB-punkta er **leyst með fyrirvara**; það opnar tæknilega fyrir sérstaka, afmarkaða viðmiða-/vörpunarlotu (skref 3–4 í fyrri approved-prompt) með D2-reglunni um viðmiðshnit, en **engin staðavörpun, fjarlægð, svæðisaðild eða veðurprófun** var gerð. Veður áfram óprófað (`probe.py` + lykill vantar); heildar #484 PARTIAL.

## Næsta skref
Róbert → Ripley: „Jonesy búinn að reviewa CC". Ripley metur lokamat/CURRENT og ákveður hvort sérstök vörpunarlota verður undirbúin; Git hjá eiganda.


## Ripley — lokamat, 2026-12-12

**PASS. CRS-hindrun leyst með fyrirvara fyrir FB-01–FB-10: tölulegt samræmi við GPX 1.1/WGS84 á CSV-upplausn, ekki sjálfstæð mæling. Heildar #484 PARTIAL/opinn; #507 ekki heimilað.**

Lesið CURRENT/README, approved-prompt, CC-skýrslu og Jonesy-review. Sjálfstætt endurkeyrði ég Decimal/iterparse-samanburð í minni á nákvæmum staðbundnum inputum. CSV- og bæði GPX-hash stemma við skýrslu; GPX-afritin sömu bæti, ein heimild. Namespace/version 1.1 staðfest, DOCTYPE/ENTITY ekki í lesnum straumi. Allir tíu: 0 exact, nákvæmlega 1 rounding-compatible samsvörun á sama lat/lon-punkti, enginn hálfgildisjaðar. ele einnig 1 rounding-compatible/0 exact meðal samsvarandi punkta fyrir hvert ID. Input-hash óbreytt fyrir/eftir; engin raw-gildi prentuð, engar skrár eða afleiður skrifaðar. git diff --check stenst.

Þessi raunverulega endurkeyrsla staðfestir sértæka samsvörun allra tíu; hún er ekki sönnun um framleiðsluscript/GPX-ætt eða GPS-nákvæmni. Topografix-frumheimildalestur Jonesy/CC er áfram þeim eignaður í þessari yfirferð; staðallýsing var einnig grounded við prompt-undirbúning. Ekki krafist sérstakrar vottunar Tread-framleiðslu fyrir þennan afmarkaða rannsóknarsamanburð. N1–N4 eru fyrirvarar/óblokkerandi athugasemdir, ekki ástæða nýrrar lotu.

Ein nákvæmnisleiðrétting beint í cc-report DoD-delta: ele-tölusamræmi staðfestir ekki lóðrétt datum/CRS eða mælda hæðarnákvæmni. Hæð er áfram rannsóknargildi með upprunafyrirvara. Lárétt túlkun sem WGS84-tugagráður er samþykkt fyrir áframhaldandi rannsókn með skráðum GPX-/námundunarfyrirvara. Þetta leysir ekki staðanöfn, affermingu, verndarsvæðisaðild eða veðurgögn.

CURRENT CLOSED fyrir CSV/GPX-samanburðinn. Næsta efnislega skref getur verið afmörkuð FB-viðmiðavörpun með samræmanlegum opinberum viðmiðum; ekkert slíkt keyrt eða nýtt prompt búið til hér. Engin staðavörpun, veður-/lykilprófun, appbreyting, stage/commit/push/deploy/Drive/GitHub-skrif. Apppróf/lint/build eiga ekki við þessa skjalagagnalotu.
