# #513 — túlkunarlíkan vélsleðafæris v0.1

## Samþykkt keyrsluprompt v1 — 2026-12-14

**Jonesy APPROVED umferð 1 með P1(b): 0 live-veðurköll í þessari keyrslu. Keyra aðeins með CURRENT READY_FOR_CC og vísun hingað.** Rannsókn og lítil offline-regluprófun, engin app-innleiðing. Skila nothæfum, rekjanlegum grunni fyrir fund LÍV **14. janúar 2027**. Fjórir vísar í einni afmarkaðri rannsókn, ekki eitt nýtt verkefnakerfi eða sjálfvirk review-keðja per vísi.

### Lesa fyrst og varðveita það sem er vitað

AGENTS/CLAUDE, docs/ai/README/CURRENT og issue-source.md hér. Endurnýta #484 cc-report, drive-evidence-recheck, drive-reconciliation/source-extract, gagnasamning/backtesting tilvísanir þar, customer-grid-check/result-review-diagnostic og #507 UTC/gagnasamning. Nýjustu #512 point-audit/result-review-fixes/production-import-fix og server core/points/API/cache lýsa því sem raunverulega er í notkun.

Staða: tíu samþykktir rannsóknarpunktar opinberir og eigandastaðfest production-virkni allra tíu eftir #512; það sannar ekki fulltrúagæði punktspár í landslagi eða snjófæri. FB07 NEAR_REFERENCE, FB08 AMBIGUOUS, hinir8 UNKNOWN gagnvart fjórum eldri viðmiðum; ekkert NAME_SUPPORTED. Ekki endurkortleggja eða nefna punkta sem skála. Geyma ekki ele/track/GPX/persónuleg samskipti í nýjum opinberum skrám.

Bein Jóns-svör um sól/heiðskírt, nýsnævi, ferðadag +3–4 daga hitasögu, tvö hláku/frost mynstur, og Veðurstofu/Belging eru fyrirliggjandi. Ekki spyrja hann aftur eða krefjast vettvangsstaðfestingar áður en fræðileg vinna byrjar. Endurgjöf er framtíðarstaðfesting, ekki ný outreach-heimild. Eldri #484 „0/16“, „lykill vantar“ og „#507 ekki heimilað“ eru söguleg; ekki nota þær sem núverandi hindranir. Raun-400 var rangur lykill samkvæmt eiganda, seinna customer200 staðfest.

Ef bein Drive-skjöl eru aðgengileg nota þau read-only í viðeigandi plugin/skill. Ef ekki, nota repo-samantektir og merkja afleiddan uppruna; ekki láta vantað connector stöðva alla vinnu eða búa til tilvitnanir úr ólesnu skjali.

### 1. Heimildir og fjórir afmarkaðir vísar

Nota núverandi opinberar frumheimildir hjá t.d. SLF, Avalanche Canada, WMO og viðeigandi ritrýndum rannsóknum, ásamt opinberri Open-Meteo hourly-skjölun. Veflestur er nauðsynlegur; ekki treysta á minnisatriði eða leitarbrot. Byrja með 1–2 sterkar heimildir per vísi, endurnýta þar sem við á; fleiri aðeins til að leysa raunverulega mótsögn. Skrá URL/heiti/höfund eða stofnun/útgáfu- og lesdag/kafla og stutta endursögn sem styður nákvæma reglu. Takmarka orðréttar tilvitnanir (hámark25 orð úr hverri almennri vefsíðu samtals). Engin töfratölumörk úr almennu fræðilegu sambandi.

- **Nýsnævi:** 24/48/72/96h líkanreiknuð snjókomusumma, tíma frá snjókomu ef gögn nægja, hita við atburð og hlýindi/regn/vind á eftir. Summa snowfall í cm er ekki snjódýptaraukning, snjóvatnsgildi, mæling eða staðfest púður. Snow_depth frá líkani er ekki vettvangsmæling. Ekki breyta cm í mm án studdrar eðlisforsendu.
- **Hláka/endurfrysting:** tíma-/röðarlýsing hitakafla og regns, mögulegur snjór til staðar, nýsnævi eftir frost; aðgreina reiknanlegt loft-hitamynstur frá raunverulegri yfirborðsbráðnun/skorpu. Rannsaka surface-energy/geislun/lofthita-takmörkun, en ekki bæta provider/kernel við. 0°C er eðlisviðmið fyrir hreint vatn við tilteknar aðstæður, ekki staðfestur loft-hitaþröskuldur fyrir snjóskorpu.
- **Birta:** skýjahula/lágský/is_day/visibility og sunshine/direct/diffuse radiation ef skjalfest; aðgreina dagsbirtu, veðurfræðilegt skyggni og landslagsskil. Skýjað +gott skyggni staðfestir hvorki whiteout né góð skil. Ekki greina sjúkdóminn snjóblindu út frá skýjahulu. Metið hvað vantar (t.d. landslag, sólarhæð, yfirborð) án þess að gera allt að nýju innleiðingarverkefni.
- **Vindáhrif:** hraði/hviður/stefna miðað við snjókomu og tíma, framboð flytjanlegs snjós og staðbundið landslag; ekki sjálfvirkur vindflutningsþröskuldur eða snjóflóðahættumat. Vindátt er hringstærð, ekki venjulegt tölumeðaltal; engin vindátt í núverandi11 breytum, skrá það.

### 2. Einfaldur formlegur gagnasamningur per vísi

Í Markdown: rule-id, **SUPPORTED/HYPOTHESIS/UNKNOWN**, heimildar-id og gildissvið, inputs/einingar/provider/temporal meaning, T=valinn ferðatími, gluggi, lágmarksþekja, pseudocode, skýr útgáfa/missing/stale/partial niðurstaða, mótdæmi og IS/EN framsetning. Aðgreina styrk eðlisfræðilegrar forsendu, þekju gagna og staðfestingu túlkunar; SUPPORTED samband jafngildir ekki staðfestum snjófærisvísi. Enginn sigurvegari/heildareinkunn.

Liðin-klst. gögn snowfall/rain/precipitation eru tímabil (t−1h,t], ekki punktagildi. Hviður tímabilshámark, hiti/skýr samkvæmt staðfestri provider-skilgreiningu. Gluggi t.d. (T−24h,T] notar nákvæm klukkutímabil, ekki24 handahófskennd stök gildi eða framtíðargildi eftir T. Sömu klst. ekki tvítaldar; ekki summa rain+precipitation. Tími frá atburði við vantaða sögu er UNKNOWN/aðeins neðra mark ef réttlætanlegt, ekki „aldrei snjóaði“.

Skilgreina UTC og gluggajaðra/hvernig T utan heillar klst. er meðhöndlað (einfaldast aðeins hourly T). Núverandi API skilar fyrri4UTC-dögum +ídag+næstu2 (=168h), ekki fullri96h fortíð fyrir sérhvern leyfilegan T. Fyrir framtíðar-T getur (T−96h,T] innihaldið spá; ekki kalla hana liðna mælda sögu eða láta fullar96 klst. þýða að allt sé fortíð. Engin look-ahead leakage fyrir rannsóknaratburði. MODEL_PAST er ekki OBSERVATION, núverandi returned model_run óþekkt. Gagnagöt/einingamisræmi/null/ógildur ás → UNKNOWN/PARTIAL með coverage; engin zero-fill. Sjálfgefið krefst töluleg gluggasumma fullrar væntrar þekju, annars birta partial sem slíkt og ekki heila summu.

Óstaðfest töluleg mörk aðeins merkt rannsóknarbreytur/tilgátur, með næmnidæmi ef notuð; ekki búa til framleiðslutöflu af grænum/gulum/rauðum mörkum. Það má ljúka vísinum sem UNKNOWN/NO-GO fyrir snjóástand, þótt hrá veðurúrvinnsla sé GO.

### 3. Gagnaframboð — documentation vs raunpróf

Tafla yfir núverandi11 breytur og aðeins nauðsynleg viðbótarinputs: til í appi / skjalfest hjá provider / raunprófuð í eldri skrá / ný-prófuð / óþekkt. Endurnýta #484200-eininga/168h evidence og eigandastaðfesta virkni #512, ekki fullyrða að eigandaskjáskot sanni nýja optional breytu eða model-run.

**P1(b) — ótvíræð heimild: þessi keyrsla heimilar 0 live-veðurköll.** Ekki athuga hvort lykill sé í process, lesa .env/lykla, kalla production-API/customer/public provider eða byggja lyklaumhverfi. Skrá `live: NOT_RUN — utan v1-heimildar`, ekki BLOCKED vegna ætlaðs lykilskorts og ekki PASS. Opinber vefskjölun/heimildalestur er heimill og nauðsynlegur; 0 live vísar aðeins til veðurgagnasókna.

Nýtt raunpróf er síðari eigandaákvörðun, ekki sjálfvirk næsta lota. Ef gagnlegt fyrir skýra afhendingu má skilgreina einfalt ótengt probe undir research/ og prófa parsing með tilbúnu svari; ekki byggja það sem sjálfvirka skyldu áður en fræðilega rannsóknin er tilbúin. Sérhvert live-script skal hafa explicit --live gátt og ekki keyra við import/próf. Framtíðartillaga: ein FB07 customer-tilraun, grunn11 + wind_direction_10m/sunshine_duration/direct_radiation/diffuse_radiation aðeins ef fyrirfram skjalfest, enginn retry/redirect/public fallback, timeout yfir body, hreinsaðir teljarar/hash/units en ekki raw hnit/key/body. Þetta er aðeins tillaga, **engin framkvæmdarheimild í v1**.

### 4. Offline prófun og söguleg tilvik

Eitt lítið sjálfstætt pure JS eða Python rannsóknarscript + fixtures undir docs/ai/tasks/ticket-513/research/ er heimilt, engar dependencies/app imports nema fyrirliggjandi hrein UTC-helper ef gagnlegt. Keyra executable tests á pseudocode/útreiknanlegum hlutum, ekki búa til framleiðsluvísa. Prófunarskrá sýnir inputs/expected/actual/status/rule-id.

Lágmarkstilvik sem ná yfir fjóra vísa:0°C/mörk, hlýindi án staðfestrar snjóþekju, frost án fyrri hlýinda, hlýindi→frost með/án regns, nýsnævi eftir endurfrystingu, myrkur, skýjað+gott skyggni, vindur án nýsnævis, 359°/1° ef stefna notuð, null/missing slot/unit mismatch, gluggajaðar og framtíðar-T með blandaðri sögu/spá. Ekki fake-actual úr handskrifuðum expected dálki. Engin skylda að kóða speculative classifier til að fá próf að standast.

Söguleg prófun: endurnýta #484 backtesting-áætlun og staðbundin varðveitt gögn ef raunverulega tiltæk. Að hámarki **tvö** tilvik með rekjanlegum stað/tíma/heimild þegar gögn leyfa. GPS-ferð er ekki ground truth fyrir snjófæri. Ekki sækja nýtt veðurarchive/GPX/óheimil persónugögn; ekki álykta ferðardag af skráarheiti. Vantar varðveitta spá fyrir ferð/óháða færisathugun → skrá að forecast-accuracy-backtest sé óframkvæmdur; einfaldur replay eða reanalysis er annað. Ekki kalla hindrun false PASS eða láta hana stöðva fjögurra-vísa fræðilegt mat.

### 5. Afurðir og ákvörðun

Halda skjölum fáum: `research-report.md` (stutt framkvæmdaniðurstaða +rekjanleg heimildaskrá), `interpretation-model-v0.1.md` (4 reglukort/gagnasamningur/IS-EN dæmi), `test-results.md` (actual keyrsla/live evidence eða hindranir/söguleg staða) og stutt `cc-report.md` með framkvæmd/breyttum skrám. Heimilt að sameina hluta þar sem það sparar endurtekningu; engin ný skipulagsgátt per vísi.

Niðurstaða per vísi: tillaga að **GO/PARTIAL/NO-GO fyrir nákvæmlega skilgreinda afmarkaða framsetningu**, aðskilin frá SUPPORTED/HYPOTHESIS/UNKNOWN. T.d. GO fyrir sýnilega snjókomusummu er ekki GO fyrir „púður“. Eitt minnsta næsta innleiðingarskref og hlutlaus IS/EN dæmi, engin sjálfvirk issue-creation. Einfalt LÍV feedback-snið: staður/tími, nýsnævi/skorpa/birtuskil/vindáhrif, sjálfsathugun vsfrétt, óvissa; ekki blanket nýtt viðtal eða útvíkkuð gagnaöflun.

### Mörk/STOP/verkferli

Engin production/src/api/dev/vercel/package breyting, ný dependency/schema/þjónusta, GitHub/Drive-skrif/outreach, stage/commit/push/deploy, ný score/safety/access/avalanche fullyrðing. Engin rannsóknarbeiðni í þessu approved-prompt v1; sérstök síðari heimild þarf fyrir live. Nota `research/` fyrir tilraunakóða, ekki færa hann inn í app. Test/lint/build apps þarf ekki endurkeyra þegar aðeins docs/research script breytist; keyra rannsóknarpróf og syntax/format checks sem eiga við. Frumheimild óaðgengileg → merkja/finna sambærilega trausta heimild, engin uppfinning. Takmörkuð gögn/tölumörk → PARTIAL/UNKNOWN, ekki ósönn vissan.

CC les READY_FOR_CC, setur CC_IN_PROGRESS, klárar docs/research +cc-report, setur CC_COMPLETE. Jonesy á result-review, Ripley lokamat per vísi. Stoppa þegar fjórir vísar hafa nothæft rekjanlegt mat og checks; optional fræðileg fullkomnun eða skortur á óháðum snjóathugunum býr ekki sjálfkrafa til næstu lotu. Eigandi ákveður allar app-/birtingarbreytingar síðar.

## Framkvæmdarskýringar N1–N6

- Forgangur: (1) heimildir/reglukort/gagnasamningur allra fjögurra, (2) executable offline-próf, (3) documentation-framboðstafla. ≤2 söguleg tilvik aðeins með fyrirliggjandi nothæfum gögnum; annars NOT_DONE með skýrri ástæðu. Ekki stöðva afurðir1–3 vegna skorts á ferðasannleiksgögnum, live eða valkvæðu probe-scripti.
- Keyra rannsóknarpróf með **berum node eða python** og skrá exact command/exit/result. Ekki nota Vitest/Vite til að fela native ESM-innflutningsgalla; ef UTC-helper fluttur inn nota .js og prófa native runtime. Engin þörf á nýrri app-abstraction.
- Per regla skrá heimildar-id, URL/kafla, fetched yes/no, lesdag og endursögn. Ólesin/óaðgengileg heimild merkt UNVERIFIED, engin gervitilvitnun eða studd-regla eingöngu úr leitarbroti. Ef vefaðgangur vantar merkja viðkomandi regluforsendu HYPOTHESIS/UNKNOWN og takmörkun, ekki fullyrða staðfestingu.
- Lesa núgildandi Open-Meteo parameter definitions áður en gagnasamningur er festur. Staðfesta temporal meaning/einingar per breytu, geislun/sunshine sérstaklega; ekki taka óstaðfesta lista Jonesy/Ripley sem heimild. Ef conversion snowfall↔water er gefin í docs merkja hana sem provider-líkanforsendu, ekki snjóþéttleikamælingu eða réttlætingu á púðurmati.
- Í lokatöflu aðgreina eðlisfræðileg heimildargæði, gagnagæði/þekju og sannprófun snjótúlkunar. GO/PARTIAL/NO-GO nefnir nákvæma afmarkaða framsetningu, aldrei almennt GO fyrir færi/púður.
- Jonesy á result-review; CC skrifar aðeins rannsóknaafurðir og cc-report og fylgir CURRENT-lífsferli. Fyrra prompt-review er saga, ekki framkvæmdarskjal. Engin app-/Git-/deployment-/Drive-/GitHub-breyting eða ný outreach.
