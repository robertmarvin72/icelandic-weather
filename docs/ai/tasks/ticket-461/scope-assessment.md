# #461 — lokamat á umfangi

Dagsetning: 2026-12-17. Ripley. Beiðni eiganda: skrá kláraða vinnu og aðskilið framhald, með óbreyttri skorun og ráðleggingum.

## Samþykkt afmörkun og GitHub-skráning — síðar sama dag

Eigandi samþykkti niðurstöðuna og heimilaði stofnun framhaldsmiða, tengingu við #461 og uppfærslu umfangs. Þetta er ný ákvörðun eftir upphaflega PARTIAL-matið hér neðar, ekki afturvirk fullyrðing um að upprunalegt víðara umfang sé allt leyst.

- **F1 → [#516](https://github.com/robertmarvin72/icelandic-weather/issues/516):** vindbirting staðasamanburðar, með óbreyttum ákvörðunarmetríkum; samhæft við framsetningarmiða #442.
- **F2 → [#517](https://github.com/robertmarvin72/icelandic-weather/issues/517):** áhrifamat á vind-/hviðugrunn ferðaráætlunar og viðvaranir/verdict; engin sjálfvirk innleiðingarheimild.
- **F3 → [#518](https://github.com/robertmarvin72/icelandic-weather/issues/518):** sér mat á vöntun í normalizer og Finder-röðun; áhrif á skor/röðun verða háð sérstakri ákvörðun.

Allir þrír miðar vísa aftur í #461. #461 hefur verið uppfærður með þrengdu samþykktu lokunarumfangi, þremur kláruðum lotum/commitum, skýrum takmörkunum og tenglum á #516–#518 ásamt #462/#439. Upprunalega lýsingin er varðveitt í samanbrjótanlegum sögukafla. Miðinn er **áfram OPEN**; ekki var beðið um sjálfa lokunina.

**Núverandi niðurstaða: PASS / tilbúið fyrir lokun samþykkts þrengds MVP-umfangs**, án fullyrðingar um að allt upphaflegt umfang sé innleitt. Rekjanleg framhaldsverk eru ekki lengur óskráð skilyrði fyrir þá umfangslokun. Eigandi stjórnar Git/push, production/CI athugun og sjálfri lokun. Engin kóðabreyting, skorunar-/ráðleggingabreyting eða ný próf/veðurköll í þessari skráningu. Eldra matið hér fyrir neðan er varðveitt saga sem þessi dagsetta ákvörðun uppfærir.

## Niðurstaða

**PASS fyrir samþykktar MVP-lotur þrjár. PARTIAL gagnvart upprunalegu heildarumfangi #461.** Ekki er rétt að segja að öll vindbirting og textagerð vefsins hafi verið leiðrétt.

Eigandi hefur staðfest virkni og committað loturnar. Núverandi staðbundið Git-log staðfestir:

| Lota | Commit | Kláruð niðurstaða |
| --- | --- | --- |
| Veðurtafla forsíðu | `c7e775b7` | Hrá dagshámörk vinds/hviða eru sérstakir birtingarreitir. Vind-/hviðuaðgát og hviðumerki töflunnar nota sama hráa grunn. Stigatooltip heldur raunverulegu skorunarinntaki og skýrir mögulega tímavigtun. |
| Veðurrödd Tjaldurs | `6a014367` | Vindtextaval fær hrátt dagshámark, ekki veginn vind. Vanti gilt hrátt gildi þegir röddin samkvæmt fyrirliggjandi fjögurra gildra reita reglu. Þröskuldar, forgangsröð og skilaboðasöfn óbreytt. |
| Veðurleit → Rólegast | `38ffe0e4` | Talan heitir meðaltal daglegra vindhámarka með raunverulegu spádagatímabili. Ófullkomin/ógild vindgögn fela töluna. Röðun og skor óbreytt. |

Þetta skjal er skjalavinna, ekki ný innleiðing, Jonesy-útfærslulota eða heimild til breytinga á GitHub. Núverandi GitHub-miði #461 er enn opinn.

## Samþykktar gagnaskilgreiningar

- **Skorunarvindur/hviða:** eldri `windMax`/`windGust` úr normalizer. Vegið hámark þegar klukkustundagögn finnast, annars hrátt dagshámark. Það er ekki skilyrðislaust hrá mælistærð eða meðalvindur. Fyrirliggjandi reiknireglur varðveittar.
- **Tafla:** `windMaxDisplay`/`windGustDisplay` eru sérstaklega gildisprófuð dagshámörk veitanda fyrir sama dag, bætt við eftir skorun. Dagurinn er dagsetning dagssvars veitanda; þetta er ekki hámark eingöngu frá núverandi klukkustund fram í tímann. M/s grunnur, núverandi birtingarumbreyting í kn ef við á. Vantar → null/strik, raun-0 gilt, ekkert fallback á vegið gildi.
- **Tjaldur:** `windMaxDisplay` fer sem `windMax` inn í núverandi vél. Vindur er ekki hviða. Regn heldur fyrirliggjandi normalíseraðri/tímaveginni merkingu. Vindmörk >5/>10/>15 eru eigin textavalsreglur appsins, ekki ný opinber viðvörun eða Beaufort-staðfesting.
- **Veðurleit:** `useLeaderboardScores` leggur til hrá dagshámörk; engin klukkustundavigtun á þessari leið. Birt meðaltal gildir aðeins ef öll fyrstu N vindgildi eru gild. N er raunvirkur 3/5/7 daga gluggi, dagurinn í dag meðtalinn. Núverandi m/s/mph birting varðveitt; ekki nýtt einingasamræmingarverkefni.

## Mat gegn upprunalegum kröfum #461

| Krafa | Staða | Mat |
| --- | --- | --- |
| Sýnd vindgildi/tölulegar textaforsendur hafi skýra merkingu og tímabil | PASS í lotunum þremur; PARTIAL yfir allan vefinn | Tafla, Tjaldur og Veðurleit afmörkuð og yfirfarin. Samanburður og ferðaráætlun eftir, sjá neytendaskrá. |
| Vigtuð gildi séu ekki merkt sem hrá veðurmælistærð | PASS á breyttum flötum; PARTIAL í heild | Eldri comparison/relocation-slóðir geta enn túlkað veginn vind. Ekki lýsa þeim sem löguðum. |
| Skor, röðun og recommendation-reglur óbreytt | PASS innan innleiddrar afmörkunar | Nýir reitir eftir skorun; röðun Véðurleitar óbreytt; comparison/canonical/relocation-reglur óbreyttar. Sérstaklega samþykktar undantekningar eru aðgát/grunnur hviðumerkis í töflu og vindinntak textavals Tjaldurs, ekki breyting á þröskuldum eða stigagjöf. |
| Valdir og afmarkaðir óleystir neytendur skráðir; engin blind endurnefning | PASS fyrir þessa afmörkuðu skrá | Foreldraúttekt ásamt þessari samantekt. Órannsakaðir/eldri markaðsfletir eru ekki sjálfkrafa vottuð heildarþekja. |

## Neytendaskrá við skil

| Neytandi | Staða / grunnur | Hvað þarf áfram? |
| --- | --- | --- |
| ForecastTable: tala, hviða, aðgát, aria og source note | Klárað, hrá dagshámörk. Skor útskýrt sérstaklega. | Engin frekari vinna í þessari MVP-lotu. |
| useWeatherVoice/Tjaldur | Klárað vindinntak; óbreyttar eigin textareglur. | #462 á orðalag og heiti, ekki þessi vindleiðrétting. |
| Weather Finder/Rólegast | Klárað birtingarheiti, tímabil og vindþekja. Samsettur röðunarskor er áfram sjálfstæður. | Gagnavöntun í röðun þarf sér ákvörðun, ekki meiri birtingarvinnu hér. |
| comparisonUtils → useComparisonState → HomeDecisionCard | Óbreytt. `calcMetrics` meðaltalar fyrstu þrjú tiltæku `windMax`-gildin og sleppir vöntun; núverandi/annar staður geta komið eftir ólíkum gagnaleiðum. HomeDecisionCard hefur líka eigið vegið rough-weather próf. | F1 hér fyrir neðan; breyting á sameiginlegum metríkum má ekki gerast í framsetningarmiða. |
| InstantComparison | Óbreytt; á Brochure með sýnigögnum, ekki renderað á forsíðu. Sýnir `avgWind` sem m/s og prósentumun úr sömu metríkum. | F1/F4; ekki halda fram að töluleg % vindbirting sé á HomeDecisionCard án aðgreiningar. |
| relocationEngine og Route Planner | Óbreytt normalizer→skor→warnings→roughWeatherWindow; skýringar senda áfram eldri vind/hviðureiti. Viðvaranir geta haft áhrif á veto/verdict. | F2: sjálfstæður gagnasamningur og áhrifamat áður en einhver grunnur er færður. |
| RoutePlannerDetailsModal stiganiðurbrot | Vind-/hviðupunktar, ekki ný hrá dagshámörk; varðveitt. | #439 getur útskýrt stigamerkingu. Ekki skipta út refsistigum fyrir m/s. |
| routeRisk | Hrá daily-gögn, sérstök #460 unknown/coverage-vinna þegar kláruð. #460 er CLOSED á GitHub. | Ekki opna #460 aftur fyrir Finder/normalizer-vöntun. |
| CampsiteComparisonSection og HourlyForecastModal | Fyrra hrá daily-gögn, síðara hrá hourly-gögn; ekki þessi tímavigtunarvilla samkvæmt varðveittri úttekt. | Framsetningarsamhengi #442, ekki kalla eftir óþarfri gagnaendurvinnslu. |
| Leaderboard og shelterUtils | Sérstök hrá daily-skorun/skjólútleiðsla; ekki breytt. Skjól er reiknaður vísir, ekki mældur vindur. | #439 skýringar; eigin reiknireglubreyting aðeins ef síðar samþykkt. |
| Eldri share-/markaðs-/landing-fletir | Ekki endurútteknir hér; eldri #437 afmörkun stendur. | #462 hefur tengda orðalagsfleti; þetta lokamat staðfestir ekki alla eldri fleti. |

## Sér framhald — tillögur, ekki stofnaðir miðar

### F1. Aðgreina samanburðarbirtingu frá ákvörðunarmetríkum

**Tengsl:** #442 á framsetningu; #461 á vindgagnasamning. Taka saman í einni skýrri framhaldsafmörkun, ekki tvítekna innleiðingu í báðum.

Halda `calcMetrics`/flokkun/valkandídötum og kanónískum verdict/CTA óbreyttum. Leggja fyrst fram aðskildan birtingarsamning fyrir raunveruleg vindgildi beggja staða, sama dagaglugga, fullnægjandi þekju og prósentu-/muntexta. Ekki binda nýtt hrátt birtingarmeðaltal aftur inn í núverandi 1,5 m/s ákvörðunarviðmið. Ef breyta á `hasRoughWeather` eða comparison-reglum þarf eigandi að sjá áhrif og samþykkja sérstaklega. Engin slík breyting heimiluð í þessu lokamati.

**Lokaskilyrði framhalds:** skiljanleg raungildi og gildismerking; handdæmi með vigtun dag/nótt og vöntun; óbreytt ákvörðun/röðun fyrir sömu gögn ef lotan er birting eingöngu. Núverandi misræmi er skráð, ekki falið með nýjum prósentum.

### F2. Vind-/hviðugrunnur í ferðaráætlun og viðvaranafrásögn

**Nýr sér miði þarf ef eigandi velur þetta.** Fyrst afmarkað áhrifamat á `relocationEngine` warnings→roughWeatherWindow→blocker/veto/verdict og tengdar skýringar. Að sýna nýtt hrátt gildi er ekki heimild til að breyta þeirri viðvörun sem ræður ferðaráðleggingu. Birtingargögn aðskilin frá varðveittum skorunar-/ákvörðunargögnum; engin sameiginleg endurnefning. Samræmi/munur á töflu/Tjaldri/ferðaráðleggingu verði sýnt með dæmi.

**Lokaskilyrði framhalds:** eigandi samþykki nákvæm áhrif áður en safety-trigger eða recommendation breytist. Núverandi skorun og ráðleggingar haldast óbreyttar þar til þá.

### F3. Vöntun í normalizer og röðun Veðurleitar

**Nýr sér miði þarf ef þetta á að laga.** Aðskilja tvö tilvik innan þeirrar ákvörðunar: (a) normalizer gerir hourly-null að0 og NaN getur smitað dagshámark; (b) Finder ranking gerir vöntun að0 og getur raðað ófullkomnum stað ofar. Nú sýnir Finder réttilega gagnavöntun, en röðunin er ekki leiðrétt. Áhrif á skor/candidate/order verða að koma fram áður en eigandi samþykkir.

Þetta er ekki eftirstöð sem má laga í leyni til að loka #461 og ekki sama gallalýsing og lokaður #460. Engin ný vöntunarstefna eða endurkvörðun valin hér.

### F4. Orðalag og skýringar í fyrirliggjandi miðum

- **#462 (OPEN):** IS/EN heiti hvassviðris/stormaskeiða, safety-textar og tengt markaðsefni. Nota nú réttan hráan vindgrunn Tjaldurs en varðveita núverandi numeric triggers. Rigning ein má ekki verða óútskýrður vindstormur. Engin skilyrðislaus loforð um að hrátt18 sé opinber flokkun.
- **#439 (OPEN):** skýra mun á skorun, hráum vindgildum, eigin aðgát, óvissu og skjóli. Ekki breyta reiknireglum til að einfalda skýringar.
- **#442 (OPEN):** raungildi og tímabil hlið við hlið og skýrt úrkomuorðalag; byggi á F1 gagnasamningi fyrir vindhlutann. Sjálfstæður úrkomuhluti þarf ekki að bíða eftir nýju recommendation-líkani.

## Sönnun og raunveruleg mörk

Varðveitt lokamöt: [tafla](implementation/result-review.md), [Tjaldur](weather-voice/result-review.md), [Veðurleit](weather-finder/result-review.md). Ripley endurkeyrði í viðkomandi lotum100,203 og164 próf, öll græn. Prófaskrár skarast; þetta er **ekki** samtala einstakra prófa eða ný heildarsvítukeyrsla. Jonesy PASS fyrir allar lotur. Lint/build/browser í skýrslum eru eignuð CC/Jonesy eins og þar stendur. Eigandi staðfesti „virkar“ og commit; nýtt sjálfstætt production/CI mat var ekki gert hér.

CC skráði5 föll í Winter Route við fulla keyrslu; þau voru ekki sjálfstætt sannreynd á óbreyttum baseline. Því er ekki fullyrt að CI/full svíta sé græn. Ekkert nýtt próf eða veðurkall var nauðsynlegt fyrir þetta skjalamat og ekkert slíkt var keyrt.

Lesnir núverandi #461/#462/#439/#442/#460 miðar á GitHub og viðeigandi source-slóðir við skil. Engin GitHub-breyting, nýr miði, Drive-skrif, stage/commit/push/deploy eða kóðabreyting.

## Lokunaráætlun

**Mælt er með að hætta innleiðingu innan núverandi lotna hér.** Þær uppfylla samþykkt MVP-umfang. Frekari recommendation-vinna þarf sjálfstæða ákvörðun.

Ekki loka #461 sem fullgerðum samkvæmt óbreyttum upprunalegum texta enn: þar er stærra gagnasamningsumfang en hefur verið leyst. Til að loka honum heiðarlega þarf eigandi að samþykkja að takmarka lokunarumfang við loturnar þrjár og færa F1/F2/F3 í rekjanlegt framhald (F4 er þegar tengt opnum miðum). Þá má uppfæra miðalýsingu/lokakomment með tenglum og varðveittum takmörkunum. Þetta skjal eitt stofnar ekki slíka miða eða breytir umfangi GitHub-miðans.

Næsta afmarkaða ákvörðun eiganda er því **umfangslokun með skráðum framhaldsmiðum**, ekki enn ein sjálfvirk innleiðingar-/review-lota. Þar til sú ákvörðun og skráning liggja fyrir er heildarstaða #461 PARTIAL, þó workflow síðustu innleiðingarlotu sé CLOSED/PASS.
