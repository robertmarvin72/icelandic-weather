# #508 — Ripley: óháð implementation review

2026-12-12. **Niðurstaða: PARTIAL.** Afmörkuð yfirferð samkvæmt beinni beiðni Róberts á Jonesy-innleiðingu gegn Audit v2 og R-D1/R-D2. Eitt endurskapanlegt M1-frávik þarf að leysa áður en heildarafhending fær PASS. Engin lagfæring á appkóða framkvæmd í þessari yfirferð.

## F1 — M1/skilyrði 10 ekki fulluppfyllt: „tilkynning“ án tilkynningar

`src/lib/winterRoutePresentation.js:31` hafnar öllum ekki-tómum viðbótarkóðum og línan þar á undan hafnar einnig mismun yfirborðsflokks og samsetts sýniflokks. `SegmentRow` (`WinterRoute.jsx:222–223`) fellur þá aftur á almenna `hazard_notice`-textann.

Óháð endursköpun með raunverulegum presentation-/classification-/translation-föllum:

| Færðargögn | Fjöldi notices | Sýnileg lýsing | Aðalmerking IS / EN |
|---|---:|---|---|
| GREIDFAERT + THOKA | 0 | Þoka | Aðgát – tilkynning / Caution — notice |
| GREIDFAERT + OVEDUR | 0 | Óveður | Aðgát – tilkynning / Caution — notice |

Þetta eru raunverulegar kóðasamsetningar í varðveittu 708-raða feed-sýni (904290037, 904300037, 904320037); tómt notices-fylki er gilt tilvik óháð viðbótarkóða. Sjá `ripley-review/m1-reproduction.mjs` og `.json`. Framkvæmdarskýrslan lýsir þessu sem öruggari afmörkun, en það uppfyllir ekki Audit v2 §3/10: „Aðgát – tilkynning“ má ekki birtast á línu án tilkynningar. Gögn tapast **ekki** — lýsingin er enn sýnileg — en aðalmerkingin ruglar áfram saman færð og raunverulegum notices. Græn próf ná ekki réttri kröfu í þessu tilviki; nýtt presentation-próf staðfestir sérstaklega að viðbótarkóði haldi gömlu framsetningunni.

**Minnsta nauðsynlega leiðrétting:** staðbundin presentation-breyting sem birtir þekkta færðar-/viðbótarlýsingu eða rétt hlutlaust færðarmerki í þessu tilfelli, án að kynna það sem tilkynningu. Ekki skipta samsettri hættu út fyrir „Greiðfært“, fella út viðbótarlýsingu eða breyta flokkun/litum. Varðveita lokanir, unknown, ambiguous og raunverulegar notice-blokkir. Bæta við IS/EN regression-prófi fyrir þekktan viðbótarkóða með engum notices. Engin routing/API-útvíkkun þarf.

## 1. R-D1 og R-D2

**PASS fyrir skoðuð atriði:**

- Sýnileg „Tilkynning/Tilkynningar“ / „Notice/Notices“ fyrirsögn í SegmentRow; notice-listi notar aria-labelledby. Staðfest í kóða og fyrirliggjandi IS/EN-skjáskotum.
- Hóplykill ber category, yfirborðs-/viðbótarkóða, stale/old, flagged og **báða** upprunalegu lýsingartextana. Ekki hópað á sýndum texta einum. Mismunandi texti með sama kóða helst aðskilinn.
- Estimated, neikvætt sourceId og null/ógilt idbutur mynda hindrun áður en runur eru búnar til. Mælt/unknown innra samskeyti útilokar runu; endurtekið IDBUTUR í aðskildum runum hópast ekki og rýfur nágranna.
- `visibleItemsForFlaggedView` notar `members.every(isFlagged)`; varfærin fallback sýnir flaggaða meðlimi sér ef blandað ástand kemur inn. Enginn hópur hverfur vegna óflaggaðs fulltrúa.
- Opið hópaástand er lyklað á from/to/geometryId og reconcile hreinsar það við identity-breytingu. A→B→A er unit-prófað; núverandi UI unmountar líka meðan leið skiptir. Vacuous UI-prófið er ekki tekið sem sjálfstæð sönnun um reconcile, heldur hrein próf og kóðaskoðun.

## 2. Upplýsingavarðveisla og heildarlisti

**PASS innan prófaðs líkans.** Allir notices-kaflar standa sér, líka expired/unknown-validity, og innihald/staða þeirra sést án hópopnunar. Lokanir, vöntun og unknown/ambiguous eru ekki hópanleg. Talning virkra notices telur upprunalega kafla, ekki hópa/notices-fjölda. Data-líkanið tryggir einn roadSection per IDBUTUR; hópunaridentity hafnar tvíteknum IDs.

Heildarlisti notar beint `data.roadSections.map`, ósameinað og í upprunalegri röð. Default/full eru gagnkvæmt útilokandi í sama ol; það birtast ekki tveir listar. Útvíkkaðir hópar sýna upprunalega meðlimi. Hlutakaflar eru útilokaðir úr hópun og athugasemdir þeirra haldast sjálfgefið sýnilegar. Stale/old flokkar eru í jöfnunarlykli og sundurliðun geymir upprunalega hluti; hópurinn sýnir sameiginlega freshness-merkingu. Engin ný samanlögð vegalengd eða tilbúin endaheiti.

Ekki fannst nýtt upplýsingatap af hópun eða síun. Þetta er ekki fullyrðing um nýja fulla keyrslu allra landsleiða eða lifandi upstream.

## 3. Frávik frá Audit v2

| Frávik | Mat |
|---|---|
| Holtavörðuheiði í þriggja kafla hópi | **Samþykkt gagnaleiðrétting.** joinGapM stækkar upprunalega slice-vertices í réttri stefnu, ekki samsettan coordinates-lista eða ófullkomin fromXY/toXY. Raunveruleg geometry-próf og REAL stored geometry-hópunarpróf standast hér. Engin ástæða til að halda þessari leið ósannaðri eingöngu vegna eldri skorts á XY-metadata. |
| M1 þrengra fyrir viðbótarkóða | **Ekki fullsamþykkt:** varðveitir upplýsingar/varfærni en skilur eftir F1 og gerir acceptance 10 ofmetið. |
| Edge-segment kaflar aldrei hópaðir | **Samþykkt:** varðveitir sýnilega hlutakaflaskýringu, minnkar aðeins hópun. |
| Hreint sliceJoinGap.js undir api/_lib í stað inline kóða | Lítið afmarkað reiknihjálparfall; engin routing-/data-/dependency-breyting. Ekki sjálfstæð MVP-hindrun. |

## 4. Prófun — sjálfstæð niðurstaða

- Tíu markvissar skrár endurkeyrðar í núverandi Windows-vinnumöppu með `--maxWorkers=2`: **531/531 próf, 10/10 skrár PASS**, 16,95 s. Logg: `ripley-review-tests.log`. Inniheldur ringOptionGeometry, geometry API, sliceJoinGap, runs, presentation, RoadGroups, WinterRoute, Overview, Fixed og TimeSlider.
- Viðbótarendurkeyrsla á nákvæma P8 SHA-256-prófinu í westfjordsRoad68HolmavikRegionDataset: **1 PASS / 14 sleppt**, 402 ms. `ripley-review/source-hash-check.log`. Villan úr sandbox-afritinu er því **ekki til staðar hér í þessu prófi** og er ekki blocker fyrir þessa afhendingu. Ekki fullyrt að öll skráin/full svíta hafi verið endurkeyrð.
- `npm run lint`: exit 0, sjálfstætt; `ripley-review/lint.log`.
- Build-niðurstaða skráð í lokaviðbót hér neðar.
- Snapshot-leiðrétting ringOptionGeometry fjarlægir eingöngu nýja additive joinGapM ásamt eldri tier áður en upprunalegt svar er borið saman; aðrir reitir eru áfram bornir saman. Rétt viðbragð við additive reit, ekki földun breyttrar geometry. Reiturinn er prófaður sérstaklega.
- Engin ný full vitest/coverage-keyrsla: markviss endurkeyrsla nær fjórum change-caused föllum og sýndi þau græn. Eldri full keyrsla er ekki kynnt sem græn.

## 5. Sjónræn yfirferð og óstaðfest atriði

Skoðuð ZIP-skjáskot: IS375 fyrir/eftir hlið við hlið, EN1280 default. Þjöppun og sýnilegar notice-fyrirsagnir sjást; lokanir, expired notice og gagnaskortur haldast sýnileg. Mælingar Jonesy sýna á IS375 14→9 raðir, 1374→890 px lista og tímasleða 2440→1976 px. Þetta eru **gervi-upstream/Chromium-mælingar Jonesy**, ekki ný lifandi mæling Ripley. Map „Loading map…“ í EN-skjáskotinu er ekki tekið sem sönnun um fullhlaðið kort; kortakóði er ósnertur.

Skjálesari, raunverulegur browser-zoom, dökkur hamur og lifandi upstream-mælingar eru áfram óstaðfest. Textastækkun 200% er merkt hermun. Eldra 320 px/veðurtöfluflæði er ekki ranglega talið leyst af #508. Þessi atriði breyta ekki F1 í öryggis- eða arkitektúrverkefni og heimila ekki sjálfvirka umfangsaukningu.

## Umfang, afhending og verkferlisstaða

Allar 13 kóðaskrár í ZIP `changed-files/` passa við vinnumöppuna eftir LF/CRLF-normaliseringu. Skýrslutextinn „sandbox only / ekki enn í vinnumöppu“ er eldri pakkalýsing; kóðinn er nú staðfest á diski hér. Engin appskrá var löguð í þessari review-lotu; eingöngu review-skýrsla/prófunarskripta/loggar og afrit skoðaðra mynda skrifuð.

CURRENT.md stendur enn PROMPT_REVIEW og vísar ekki á þetta framkvæmdarferli/Audit-v2-heimildina. Beina beiðni eiganda um þessa óháðu review var fylgt, en pointerinn er **ekki** færður yfir mörg stig með stale-pointer-undantekningunni og engin fyrri Desktop-samþykkt er fundin upp. Þetta er skráð ferlisfrávik, ekki önnur kóðahindrun. Eigandi getur tekið við þessari PARTIAL-niðurstöðu án þess að ólokið skjalaskref sé falið.

**Næsta skref:** ein staðbundin M1-framsetningarlagfæring + markviss IS/EN regression. Engin sjálfvirk framkvæmd/review-umferð, engin stage/commit/push/deploy eða GitHub-lokun. #508 er ekki fullsamþykktur með þessari PARTIAL-niðurstöðu.

### Lokaviðbót — build

`npm run build` lauk sjálfstætt með exit 0; sjá `ripley-review/build.log`. Núverandi chunk-size viðvörun er ekki ný build-villa. Heildarniðurstaða helst PARTIAL vegna F1, ekki vegna óstaðfestrar fullsvítu eða P8-villunnar úr öðru afriti.


## 2026-12-12 — Ripley: endurskoðun eingöngu F1

**PASS fyrir #508 MVP. F1 leyst; þessi niðurstaða gengur framar fyrra PARTIAL hér að ofan.** Fyrri yfirferð annarra atriða og öll þar skráð takmörk haldast óbreytt. Engin ný umfangsaukning eða krafa um fulla regression-svítu.

Lesið ticket-508-f1-fix-report.md, ticket-508-f1.diff og núverandi þrjár skrár. Nýja greinin notar núverandi classify-helper fyrir þekktan hazard-viðbótarkóða, krefst passable/hazard yfirborðs og hazard sýniflokks og endurnýtir upprunalegan staðbundinn lýsingartexta. Lýsing flyst í pill og tvítekning hverfur; flokkun/litir og notice-blokkir eru óbreytt. Unknown/óþekktur viðbótarkóði, ambiguous, engin gögn og closed/impassable/out-of-service/unknown eru áfram varin.

Sjálfstæð endurkeyrsla: winterRoutePresentation.test.js + WinterRouteRoadGroups.test.jsx, **102/102 próf í 2/2 skrám PASS**, 3,11 s (ripley-review/f1-tests.log). Þetta nær nýjum F1-prófum á IS/EN og UI-prófi sem sýnir Þoka/Óveður einu sinni á hvorri línu án almenna notice-merkisins. Endurkeyrt fyrra endursköpunarskriptið með núverandi föllum: THOKA án notices → Þoka/Fog; OVEDUR án notices → Óveður/Storm conditions. Ný niðurstaða í ripley-review/f1-reproduction.json; fyrri m1-reproduction.json varðveitt sem fyrir-lagfæringu-sönnun. git diff --check stenst (línuendingaviðvaranir, engin whitespace-villa).

538/538 tíu-skráa niðurstaða, eslint/build exit 0 eru eignuð Jonesy í þessari F1-lotu; ekki endurkeyrð öll hér. Fyrri óháð 531-prófa/lint/build-staðfesting stendur fyrir eldri afhendingu. Full vitest ekki endurkeyrt, engin ný skjáskot eða raunveruleg síma-/skjálesara-/zoom-/dökkham-/lifandi-upstream prófun fullyrt.

Engin efnisleg review-hindrun stendur eftir fyrir samþykkt MVP. Eigandi ræður samþykki, Git og lokun miðans. Engin appskrá löguð eða stage/commit/push/deploy/GitHub-skrifun framkvæmd í reviewinu. CURRENT-misræmi frá fyrri yfirferð er áfram skráð, ekki sjálfvirkt lagað yfir mörg stig.
