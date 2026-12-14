# #513 — túlkunarlíkan vélsleðafæris v0.1

## Ripley initial prompt — umferð 1 — 2026-12-14

**Til Jonesy-review, ekki keyrsluprompt.** Rannsókn og lítil offline-regluprófun, engin app-innleiðing. Skila nothæfum, rekjanlegum grunni fyrir fund LÍV **14. janúar 2027**. Fjórir vísar í einni afmarkaðri rannsókn, ekki eitt nýtt verkefnakerfi eða sjálfvirk review-keðja per vísi.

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

Afmörkuð live-rannsókn í **síðar samþykktu keyrsluprompti**: mest **ein customer HTTP-tilraun fyrir FB07**, föstu168h/11baseline og hámark4 sérstaklega nauðsynlegar optional hourly breytur valdar eftir beinni núgildandi skjölun (t.d. wind_direction_10m, sunshine_duration, direct_radiation, diffuse_radiation). Sleppa óskjalfestri optional breytu **fyrir** kall; ekki call-fail-remove-retry. Skilgreina units/ranges/interval úr docs, ekki nafni. Ekki kalla tíu punkta til að sanna eitt framboðsatriði; niðurstaða eins punkts er ekki full landsþekja.

Nota fyrirliggjandi server-auth mynstur, customer-only/process-env, ekkert .env/vafra-lykilafrit eða ný þjónusta. Ef lykill er ekki þegar í process, eða session má ekki senda kall: **0 köll, skrá BLOCKED live**, halda heimilda-/offline-vinnu áfram. Ekki byggja lyklaumhverfi eða endurtaka PowerShell-uppsetningar. Enginn falinn prompt/getpass nema eigandi óski síðar; þetta er rannsóknarafhending. Litla rannsóknarscript má hafa aðeins undir ticket-513, engar app/API-breytingar. Timeout yfir body líka, redirect ekki fylgt, enginn retry/public fallback. Engin rawrequest/URL/lykill/raw coords/body í logs/tracked artifacts. Vista hreinsað JSON með teljurum/einingum/coverage/UTC/fetchedAt/hash/status, ekki hrátt168h svar nema ný heimild sé gefin. Prófa parsing með synthetic response áður; ekki endurtaka live ef script-galli finnst. Ein tilraun eyðist líka við400/timeout.

Þessi prompt-gerð heimilar sjálf engin live-köll; eftir Jonesy APPROVED er útgefið approved-prompt eina execution-heimildin. Ekki kalla production-API í gagnaleit: það getur valdið fleiri provider-köllum en áætlað.

### 4. Offline prófun og söguleg tilvik

Eitt lítið sjálfstætt pure JS eða Python rannsóknarscript + fixtures undir docs/ai/tasks/ticket-513/research/ er heimilt, engar dependencies/app imports nema fyrirliggjandi hrein UTC-helper ef gagnlegt. Keyra executable tests á pseudocode/útreiknanlegum hlutum, ekki búa til framleiðsluvísa. Prófunarskrá sýnir inputs/expected/actual/status/rule-id.

Lágmarkstilvik sem ná yfir fjóra vísa:0°C/mörk, hlýindi án staðfestrar snjóþekju, frost án fyrri hlýinda, hlýindi→frost með/án regns, nýsnævi eftir endurfrystingu, myrkur, skýjað+gott skyggni, vindur án nýsnævis, 359°/1° ef stefna notuð, null/missing slot/unit mismatch, gluggajaðar og framtíðar-T með blandaðri sögu/spá. Ekki fake-actual úr handskrifuðum expected dálki. Engin skylda að kóða speculative classifier til að fá próf að standast.

Söguleg prófun: endurnýta #484 backtesting-áætlun og staðbundin varðveitt gögn ef raunverulega tiltæk. Að hámarki **tvö** tilvik með rekjanlegum stað/tíma/heimild þegar gögn leyfa. GPS-ferð er ekki ground truth fyrir snjófæri. Ekki sækja nýtt veðurarchive/GPX/óheimil persónugögn; ekki álykta ferðardag af skráarheiti. Vantar varðveitta spá fyrir ferð/óháða færisathugun → skrá að forecast-accuracy-backtest sé óframkvæmdur; einfaldur replay eða reanalysis er annað. Ekki kalla hindrun false PASS eða láta hana stöðva fjögurra-vísa fræðilegt mat.

### 5. Afurðir og ákvörðun

Halda skjölum fáum: `research-report.md` (stutt framkvæmdaniðurstaða +rekjanleg heimildaskrá), `interpretation-model-v0.1.md` (4 reglukort/gagnasamningur/IS-EN dæmi), `test-results.md` (actual keyrsla/live evidence eða hindranir/söguleg staða) og stutt `cc-report.md` með framkvæmd/breyttum skrám. Heimilt að sameina hluta þar sem það sparar endurtekningu; engin ný skipulagsgátt per vísi.

Niðurstaða per vísi: tillaga að **GO/PARTIAL/NO-GO fyrir nákvæmlega skilgreinda afmarkaða framsetningu**, aðskilin frá SUPPORTED/HYPOTHESIS/UNKNOWN. T.d. GO fyrir sýnilega snjókomusummu er ekki GO fyrir „púður“. Eitt minnsta næsta innleiðingarskref og hlutlaus IS/EN dæmi, engin sjálfvirk issue-creation. Einfalt LÍV feedback-snið: staður/tími, nýsnævi/skorpa/birtuskil/vindáhrif, sjálfsathugun vsfrétt, óvissa; ekki blanket nýtt viðtal eða útvíkkuð gagnaöflun.

### Mörk/STOP/verkferli

Engin production/src/api/dev/vercel/package breyting, ný dependency/schema/þjónusta, GitHub/Drive-skrif/outreach, stage/commit/push/deploy, ný score/safety/access/avalanche fullyrðing. Ein rannsóknarbeiðni aðeins eftir approved prompt, aldrei í prompt-review. Nota `research/` fyrir tilraunakóða, ekki færa hann inn í app. Test/lint/build apps þarf ekki endurkeyra þegar aðeins docs/research script breytist; keyra rannsóknarpróf og syntax/format checks sem eiga við. Frumheimild óaðgengileg → merkja/finna sambærilega trausta heimild, engin uppfinning. Takmörkuð gögn/tölumörk → PARTIAL/UNKNOWN, ekki ósönn vissan.

CC les READY_FOR_CC, setur CC_IN_PROGRESS, klárar docs/research +cc-report, setur CC_COMPLETE. Jonesy á result-review, Ripley lokamat per vísi. Stoppa þegar fjórir vísar hafa nothæft rekjanlegt mat og checks; optional fræðileg fullkomnun eða skortur á óháðum snjóathugunum býr ekki sjálfkrafa til næstu lotu. Eigandi ákveður allar app-/birtingarbreytingar síðar.

---

## Jonesy review v1 — 2026-12-14

Hlutverk: Jonesy (tæknilegur peer review á aðferð). Ekkert innleitt eða rannsakað af mér; engin Git/Drive/GitHub-aðgerð, engin veður-/API-köll, engin `.env*`-opnun.

### Niðurstaða: APPROVED með skilyrði P1 (ein skýring í prompt) og athugasemdum N1–N6

Aðferðin er heilbrigð: heimildir með URL/lesdegi/kafla og orðafjöldatakmark, ekkert töfratölumark, skýr aðgreining SUPPORTED/HYPOTHESIS/UNKNOWN frá GO/PARTIAL/NO-GO, tímabilsmerking (t−1h,t] fyrir liðin-klst. gildi, engin look-ahead leakage, MODEL_PAST ≠ OBSERVATION, engin zero-fill, „UNKNOWN fyrir snjóástand en GO fyrir hráa veðurúrvinnslu“ leyfilegt, og engar öryggis-/snjóflóðafullyrðingar. Ég bar prompt saman við núverandi gagnasamning (11 breytur, `past_days=4/forecast_days=3`, 168 UTC-klst., preceding-hour-merking í `core.js`) — forsendurnar standast.

### Skilyrði

**P1. Ein ótvíræð heimild fyrir live-tilraunina.**
Kafli 3 segir að live-rannsóknin verði „í **síðar samþykktu** keyrsluprompti“, en lokamálsgrein hans segir að „eftir Jonesy APPROVED er útgefið approved-prompt **eina** execution-heimildin“, og afhending (kafli 5) telur „live evidence eða hindranir“ með. Þetta er mótsögn sem CC getur túlkað á báða vegu (kalla eða ekki). Tilgreina nákvæmlega eitt af:
- **(a)** approved-prompt v1 heimilar *aðeins ef* `OPEN_METEO_API_KEY` er þegar í process-umhverfi CC: ein customer-tilraun fyrir FB-07 með fyrirfram frystum breytulista (sjá N5) — annars 0 köll og `BLOCKED live`; eða
- **(b)** v1 heimilar **0** live-köll; scriptið + parsing-próf á tilbúnu svari eru afhent „tilbúin til keyrslu“, og eigandi gefur út sérstaka heimild síðar.
Tillaga: **(b)** sem sjálfgefið. Fræðilegu reglurnar og gagnaframboð úr opinberri skjölun þurfa ekki live-kall, fundur er 14. jan. 2027, og CC hefur til þessa ekki haft lykil í process — (a) myndi nær örugglega enda sem `BLOCKED` hvort eð er. Hvort sem (a) eða (b): skrá í cc-report „live: ekki keyrt / BLOCKED / keyrt (1 kall)“, aldrei „PASS“ án raunkalls.

### Athugasemdir (ekki skilyrði)

- **N1. Forgangsröð/skurðlína.** Lotan er stór (fjórir vísar, gagnasamningur, offline-próf, valkvætt live, ≤2 söguleg tilvik, fjögur skjöl). Segja í prompt: forgangur (1) heimildir + reglukort + gagnasamningur fyrir alla fjóra, (2) executable offline-próf, (3) gagnaframboðstafla úr skjölun, (4) live (ef P1(a)), (5) söguleg tilvik. Ef tími/umfang þrýtur falla (4)–(5) út sem BLOCKED/NOT_DONE án þess að fella (1)–(3). Þetta fellur að „stoppa þegar fjórir vísar hafa nothæft rekjanlegt mat“.
- **N2. Keyra rannsóknarscript með Node/Python beint — ekki í gegnum vitest/app-tól.** Lærdómur úr #512 production-import-fix: vitest leysir óútfylltar slóðir (`./x` án `.js`) sem native Node ESM gerir ekki; ég fór yfir #512 án native-keyrslu og missti af því. Hér: ef script flytur inn `src/lib/fjallabakUtcTime.js`, staðfesta að það keyrist með berum `node`; einfaldast er að skrifa 10 línur af UTC-þáttun staðbundið í `research/` og flytja ekkert inn úr `src/`.
- **N3. Rekjanleiki sem ég get athugað.** Fyrir hverja reglu: heimildar-id + kafli/URL + `fetched: yes/no` + lesdagur + stutt endursögn. Ég mun í result-review sækja a.m.k. eina heimild per vísi og bera saman við regluna; óhöndlaðar eða ólesnar heimildir eiga að vera merktar `UNVERIFIED`, ekki settar sem tilvitnun. Ef veflestur er ófáanlegur hjá CC: merkja og stöðva þá reglu sem HYPOTHESIS.
- **N4. Staðfesta Open-Meteo-skilgreiningar úr núverandi skjölun fyrst** og skrá lesdag (skjölunin breytist): hvaða breytur eru *preceding-hour* (snowfall, rain, precipitation, showers, hviður, geislun, sunshine_duration) og hverjar augnabliksgildi (hiti, ský, vindur/-átt, snow_depth, visibility, is_day); skjalfestan umreikning snjókomu cm ↔ vatnsígildi (ef skjalið gefur hann — merkja sem líkanforsendu, ekki mælingu); upplausn/líkan; einingar. Þetta mótar tímagluggareglurnar og á að vera inngangur að gagnasamningi.
- **N5. Frysta breytulistann fyrirfram.** „Hámark 4 breytur valdar eftir skjölun“ gefur CC ákvarðanavald við keyrslu. Frysta þær fjórar sem nefndar eru (`wind_direction_10m`, `sunshine_duration`, `direct_radiation`, `diffuse_radiation`); CC sleppir aðeins þeirri sem núgildandi skjölun nefnir ekki, *fyrir* kall. Gildir aðeins ef P1(a) er valið.
- **N6. Aðgreina í skjölunum þrjá hluti** sem prompt nefnir þegar: (i) styrkur eðlisfræðilegrar forsendu, (ii) þekja/gæði gagna, (iii) staðfesting túlkunar — og láta GO/PARTIAL/NO-GO alltaf nefna *nákvæma framsetningu* (t.d. „sýnileg 24/48/72/96 klst. líkanreiknuð snjókomusumma með coverage“), aldrei „púður“/„færi“. Ég mun skoða það í result-review.

### Staðfest rétt (engin aðgerð)

- 168 klst. UTC-ás nær ekki fullri 96 klst. fortíð fyrir sérhvern T og (T−96h,T] getur innihaldið spá — rétt greint í prompt; sjálfgefin krafa um fulla væntu þekju og `partial` annars er rétt.
- 11 núverandi breytur innihalda enga vindátt/geislun/sunshine — rétt að skrá sem ný optional input með hringstærðarmeðferð (359°/1°).
- „Ekki kalla production-API í gagnaleit“ er rétt (óáætluð provider-köll); engin ný outreach, Drive-skrif, app/API-breyting.
- Aðeins `research/`-kóði undir ticket-513; engin hnit/ele/lykill/raw-body í artefaktum.

### Næsta skref

Ripley bætir P1 í promptið (N1–N6 eftir vild, helst N1, N2, N5 ef (a)), gefur út `approved-prompt-v1.md` og setur READY_FOR_CC. Ég breyti ekki `CURRENT.md`.

---

## Ripley lagfæringarprompt — umferð 2 — 2026-12-14

**Til Jonesy-review, ekki keyrsluprompt.** Aðeins C1–C3 úr result-review umferð1, innan research/ og viðeigandi rannsóknarskjala. Fyrra approved-v1 immutable. Lesa docs/ai/README/CURRENT, v1, result-review og fyrirliggjandi research-script/tests. Engin app-/API-breyting, live/lyklar/.env/Git/Drive/GitHub/outreach/deployment.

### C1 — vænt tímabil og valid gögn

windowSum fær ótvíræðan **umbeðinn** expected-slot fjölda (windowHours) í stað þess að telja bara indices sem lifðu clipping. TIndex10/window96 með 11 tiltækum klst. er partial, coverage11/96, aldrei full. Varðveita (T-window,T] regluna og full/partial/unknown. Aðeins finite numeric values teljast til summu/coverage; true/string/NaN/Infinity/null/missing eru missing, engin coercion/zero-fill. Summa tiltækra gilda má birtast sem partial subtotal, ekki full-gluggasumma; engin gildi → null/unknown.

Skipta misvísandi PASS-corruption-prófi út fyrir rétt vænt outcome: [1,true,2], [1,'2',2], [1,NaN,2] fyrir3h → sum3, coverage2/3, partial; tIndex10/window96 →11/96 partial; full96h → full. Uppfæra alla callers á einfaldan hátt, ekki almennan validator-framework. Einingamisræmi er annað en type corruption: annaðhvort prófa einfalt expected-unit check í rannsóknarinntaki eða merkja greinilega NOT_TESTED/utanaðkomandi forsendu, ekki fullyrða að boolean-próf sanni einingar. Leiðrétta test-results scenario matrix til samræmis.

### C2 — sambærilegar vindstærðir, ekki hviðuþröskuldur

ISSW-heimild lýsir hourly average wind speed; SLF average>100 km/h. Hviða er ekki meðalvindur. **Ekki heldur kalla Open-Meteo instant wind_speed_10m staðfest klukkustundarmeðaltal.** Einfaldasta samþykkta leiðin er að halda numeric rannsóknarmörkum í heimildatexta sem viðmið með óstaðfestri yfirfærslu en fjarlægja beitingu þeirra á núverandi provider-gildi úr pseudocode. Sýna speed/gust sem aðskilin lýsandi gildi; wind-band UNKNOWN/not_applied vegna temporal mismatch. Engin ný averaging-gagnasókn eða framleiðslutúlkun.

Ef sambærilegt hourly-mean inntak er sérstaklega notað aðeins í synthetic dæmi, skal temporal-kind vera explicit og óviðeigandi gust/instant ekki band-classified. >25 m/s scour og 100km/h strict> reglur fylgja heimild og boundary25 er ekki falin óstaðfest niðurstaða. Ekki skylda að halda band-falli ef einfaldara er að sleppa því. Regression: speed3/gust20 gefur enga gust-derived transport band classification; ekkert 'optimal10–25' á26/27. Uppfæra IS/EN líkan/skýrslu/pseudocode í samræmi. Endurnefna transportableSnowLikely í lýsandi recentSnowPresent (N4) þegar sama fall er snert; þetta er ekki GO fyrir vindflutning eða snjóflóð.

### C3 — heimildarorðalag rétt, engar óstuddu útilokanir

Í research-report, model, test-results og cc-report leiðrétta sunshine_duration: nafnið sést í hourly Additional-lista en skýr hourly skilgreining/eining/tímamerking er ekki staðfest af lestri töflunnar; daily/15min eru sýnileg. Niðurstaða **óstaðfest hourly semantics/real framboð**, ekki „structurally unavailable hourly / ekki hægt“. Enginn API-probe til að leysa það í v2. Staðfesta núgildandi docs read-only, skrá kafla/URL/lesdag.

Provider-setning um snow cm/vatnsgildi og dæmi7cm=10mm er ósamkvæm ef 'divide by7' er lesið sem mm. Fjarlægja óstudda stuðulreglu úr líkani/kóðakommenti, skrá ósamræmið stutt og **ekki nota conversion í útreikningi**. Engin ný snjóeðlisfræðileg tilgáta til að laga provider-textann.

### Smá samræming innan snerttra lína

N1: circularMean í [0,360),359/1 normaliserað≈0 (og próf grípur360), engin víðari directional hönnun. N2: töflur nefni24/48/72/96h. N3: ský30/70 rannsóknarflokkun samræmd kóða/líkani eða lýsandi raw ský án nýrra marka; SLF nætursamhengi ekki sjálfkrafa staðfest fyrir allan frostkafla dags/nætur. Það má skrá takmörkun eða sleppa afleiddum crust-texta, ekki innleiða nýjan crust-vísi.

### Sannprófun og afhending

Keyra með **berum node** og vista exact command/exit/actual output, ekki handskrifað expected sem actual. Ný próf þurfa að falla gegn röngu C1/C2 hegðuninni; engin falsa16/16 þekjustaðhæfing. Endurskrifa núverandi test-results svo hún lýsi nýjustu raunkeyrslu (fyrri cc-report varðveitt með leiðréttingarnótu, ekki þegjandi eytt saga).

Skila `cc-report-fixes.md` með C1–C3 skrá/niðurstöðu, prófum og afmörkuðum GO/PARTIAL/NO-GO. Jonesy skrifar `result-review-fixes.md`. Engin þörf á appbuild/full-suite þar sem enginn appkóði breytist. 0 live veðurköll og engin lykilstaðukönnun. Kóðabreytingar aðeins docs/ai/tasks/ticket-513/research og nauðsynlegir skýrslu-/líkanatextar.

Þetta er önnur review-umferð fyrir sömu afhendingu. Stoppa eftir sýndu C1–C3 leiðréttingarnar og checks; ef þriðja umferð virðist nauðsynleg þarf stutta eigandaákvörðun, ekki nýjan sjálfvirkan prompt/review-hring. Optional fræðileg útvíkkun ekki blocker.

---

## Jonesy review v2 (lagfæringarprompt umferð 2) — 2026-12-14

Hlutverk: Jonesy. Aðeins prompt-review; ekkert innleitt, engin Git/Drive/GitHub-aðgerð, engin veðurköll, `CURRENT.md` ósnert.

### Niðurstaða: **APPROVED** — engin ný skilyrði, athugasemdir N1–N4

Promptið nær C1–C3 nákvæmlega og heldur sig innan `research/` + rannsóknarskjala, 0 live, engin lykla-/.env-/app-breyting.

- **C1** — rétt. `expected = windowHours` (T=10/96h → 11/96 partial), `Number.isFinite`-vörn, `[1,true,2]`, `[1,'2',2]`, `[1,NaN,2]` → sum 3, coverage 2/3, partial. Að aðgreina einingamisræmi frá type-spillingu og leyfa „NOT_TESTED/utanaðkomandi forsenda“ er rétt og ódýrt; það hættir að ofselja próf 10b.
- **C2** — Ripley leiðréttir mig með réttu: `wind_speed_10m` er skjalfest **Instant** hjá Open-Meteo (ég staðfesti það við skoðun skjölunar), ekki klst. meðaltal; tillaga mín „flokka wind_speed_10m“ var of laus. Að fjarlægja band-flokkunina úr pseudocode og sýna speed/gust sem lýsandi gildi, wind-band `UNKNOWN/not_applied` vegna temporal mismatch, er einfaldasta réttláta lausnin. Regression (speed 3/gust 20 → engin band; ekkert „optimal 10–25“ á 26/27) er rétt prófkrafa.
- **C3** — rétt orðuð („óstaðfest hourly semantics/real framboð“, ekki „ekki hægt“); snow cm/vatnsgildi: skrá ósamræmið, ekki nota stuðul.

### Athugasemdir (ekki skilyrði)

- **N1.** circularMean: `round1()` getur skilað **360** þótt hrá niðurstaða sé 359,96 (sannað á [359,1]). Normalisera *eftir* námundun (`((x % 360) + 360) % 360`) og láta prófið krefjast `< 1` (eða `=== 0`) en ekki leyfa `> 359`.
- **N2.** Eftir að band-flokkun fer út þarf að hreinsa orðalag á fleiri stöðum en pseudocode og IS/EN dæmi: GO-línan fyrir vindáhrif („með rannsóknarbilsmerkingu“), samantektartaflan, „Næsta minnsta innleiðingarskref“ („vindbil“) og heimildalína vindreglu (tölurnar eru þá aðeins *heimildatilvitnun*, ekki rule-input). Annars helst bandið í textanum en ekki í kóðanum.
- **N3.** „Ný próf falli gegn röngu C1/C2 hegðun“: ódýrasta sönnunin er að keyra nýja prófaskrá einu sinni gegn v1-afritinu af `interpretation-model.mjs` (t.d. í tmp, ekki í repo) og skrá í `test-results.md` að C1/C2-prófin falli þar. Ég geri það sjálfur í result-review, en CC-skrá flýtir.
- **N4.** „Endurskrifa test-results“ og „fyrri saga varðveitt“ rekast lítillega á: einfaldast er stutt „v1 (úrelt, leiðrétt í lagfæringarlotu)“-málsgrein efst í stað 16/16-útprentunar, og full ný keyrsla fyrir neðan. Ekki þarf að geyma gamla úttakið orðrétt.

### Næsta skref

Ripley gefur þetta út sem approved fix-prompt (READY_FOR_CC, afmarkað við C1–C3 + N1–N3 samræmingu), CC afhendir `cc-report-fixes.md`, ég skrifa `result-review-fixes.md`. Þetta er síðasta umferð áður en ég stoppa og spyr eiganda ef eitthvað er enn opið.
