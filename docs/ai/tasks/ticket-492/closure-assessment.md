# #492 — lokayfirferð MVP, Ripley, 2026-11-30

## Niðurstaða

Samþykktar framkvæmdarlotur eru lokið. Mælt með lokun #492 sem MVP með skráðum takmörkunum hér að neðan; ekki fullyrt að hvert upphaflegt samþykktaratriði hafi verið tæmandi prófað. Enginn nýr sýndur galli sem gerir samþykktan kjarna ónothæfan fannst í þessari lokayfirferð. Ekki stofna nýja sjálfvirka prompt-/review-lotu. GitHub-lokun aðeins eftir push og skýra beiðni eiganda, ekki framkvæmd hér.

## Heimild og afmörkun

Lifandi GitHub #492 lesinn aftur: https://github.com/robertmarvin72/icelandic-weather/issues/492 (open, updated_at 2026-11-26T18:11:35Z). Nýjustu viðbætur ganga framar eldri kröfum: tímasleði yfir veðurtöflu, sýnilegar tilkynningar án aukasmells, engir hamflipar og sameiginlegt tungumálaval samkvæmt eigandaákvörðun 26. nóvember. Engar GitHub-breytingar eða app-breytingar í lokayfirferðinni.

Græn próf ein og sér sanna ekki alla hegðun. Taflan notar kóðalestur, afmörkuð lokamöt, eignaðar vafraprófanir Jonesy/CC og eigandamat. Eldri BLOCKED-skýrslur eru saga sem ekki er yfirskrifuð eða sjálfkrafa gerð að fullu PASS.

| Gildandi krafa | Lokastaða / sönnun |
| --- | --- |
| Einn Frá/Til-reitur, víxla milli reita, Sýna leið, val vs applied niðurstaða | Samþykkt final-controls/result-review.md og tab-focus/result-review.md. Enter-vörn, örvaskrun og ný tabIndex-eigind lesin; Tab-röð í Chromium staðfest af Jonesy. |
| Leiðarvalkostir, akstursröð, sama staðapar/unsupported, eldri fastleiðatenglar og engir hamflipar | direct-flow/result-review.md PASS. Þekkt fixed/geometry frávik og studd þekja standa; engin aukin þekja heimiluð hér. |
| Einn sýnilegur tilkynningalisti, heildarlisti lokaður og kemur í stað hans, þekkt færð ekki ranglega óþekkt | direct-flow/result-review.md PASS og núverandi visibleSections = detailsOpen ? roadSections : flagged. Eldri krafa um faldar tilkynningar og fyrri stale-only samantekt er ekki endurvakin gegn nýjustu sýnileikakröfu. |
| Samstilltir veðurdálkar, tákn, styttri heiti og bil/þekjuskýring | Núverandi WinterRoutePointsTable/PointRow og Overview-próf; eigandi samþykkti viðmót/kort og tilkynnti enga þysjunarvanda. Ekki ný sjálfstæð sjónræn úttekt Ripley. |
| Spátími og nýjasta færð aðskilin; sleði/skref yfir töflu, mörk/gagnaskortur | time-slider/result-review.md afmarkað app-PASS; núverandi uppsetning lesin. Eldri full-evidence afhending var ekki PASS; hún er ekki endurmerkt þannig. Ný markpróf og eigandaprófun styðja MVP, ekki endurkeyrslu allra eldri sviðsmynda. |
| Útgáfutími heimildar vs svar útbúið, ítartexti | Kóði sýnir dagsKeyrtUt í aðalsýn, generatedAt sem Svar útbúið í Um gögnin, óþekktan útgáfutíma ef vantar. Sjá fyrirvara um mismunandi export-tíma hér fyrir neðan. |
| IS/EN samkvæmt sameiginlegri stillingu, staðfærð dagsetning/tölur | usePageRouteProps -> useLanguage -> useLocalStorageState("lang"); sniðföll taka lang, eigin IS-fallback ef Intl vantar. Presentation-/slider-próf og fyrri IS/EN evidence. Eigandi staðfesti áður sameiginlegt val. Ekki krafa um sérrofa/live-switch á þessari síðu. Ekki ný tæmandi úttekt á hverjum veitutexta. |
| Kort/fitBounds/punktar/popup, heimildir og símaopnun | route-map/result-review.md PASS og eigandasamþykki; Jonesy sjálfstæð Chromium-popup-sönnun. Samþykkt markers-only á fixed án línu og list-only whole-section closures standa. |
| Þröngur skjár/þysjun og aðgengi | Vistað IS/EN 360/1280 evidence og proxy-mörk í fyrri lotum. Eigandi: „Það virkar að þysja inn, ekkert vandamál“ eftir leiðbeiningar um vafraþysjun. Nákvæmt hlutfall/tæki ótilgreint, ekki tæknilegt 200%-PASS í öllum samsetningum. Native Tab í Chromium staðfest; SR/raunsnerting/aðrir vafrar ekki staðfestir. |
| Engin ný gögn/reikningar/ETA eða aukin þekja | Lokayfirferð aðeins lestur/próf/skjöl. Samþykktar innleiðingarlotur afmarkaðar í sínum skýrslum; þetta er ekki ný almenn backend-úttekt. #493 ber landsþekju. |

## Eldri UX-R1–R6 afgreidd án nýrrar framkvæmdar

- R1 samantekt/stale-spjöld: nýjasta tilkynningaviðbót og direct-flow krefjast sýnilegra flagged kafla. Ekki halda gamla 1-spjalds/50-stale skilyrðinu sem ófrávíkjanlegu lokunarskilyrði nýja flæðisins.
- R2 swap og R3 Enter/örvaskrun: leyst í final-controls; Tab-viðbót leyst í tab-focus.
- R4/R5 eldri mælingar/prófastyrkur: varðveitt takmörk, ekki sannaðir núverandi notkunarblokkarar. Nýrri evidence/próf/eigandamat til staðar. Ekki endurmerkja eldri innantóm próf sem sjónræna sönnun.
- R6 skýrsluofmat: dagsettar leiðréttingar og þetta lokamat ganga framar almennri fullyrðingu CC um að öll eldri atriði séu sjálfkrafa leyst. Málfar stærsta bils er enn nokkuð stirðlegt en staðsetningarmerking varðveitt. Ekki ný polish-lota.

## Þekkt mörk sem lokun felur ekki

- Samþykkt kortamerkjaskörun getur hulið upphaf/endamerki undir spámerki; fixed leiðir án geómetríu sýna ekki línu, með fyrirvara. Eigandasamþykki og route-map ákvörðun standa.
- Smellur á listapadding getur lokað lista og fært fókus á BODY. Fyrirliggjandi lítill galli staðfestur af Jonesy; ekki hindrun fyrir samþykkta Tab-afhendingu og engin ný lota stofnuð.
- Útgáfutímalínan sýnir elsta gilda dagsKeyrtUt án þess að segja „elsta“. Við mismunandi kaflatíma er orðalag því ónákvæmt; ekki sýnt að þetta hafi gefið rangan tíma í núverandi sameiginlega feed. Skráð sem takmörkun, ekki falið eða talið leyst.
- Sum via-gögn vantar í innviðasvörum; birt er það sem valin leið gefur, engir tilbúnir millistaðir. #492 breytir ekki leiðagögnum.
- Eldri evidence hefur skjáskot-/metadata-göt. Mutation-evidence-skriptur geta breytt vinnuskrá við keyrslu; ekki endurkeyrðar í þessari yfirferð. Það er ferlisfrávik í Tab-skriptu samkvæmt lokamati, ekki nýr app-galli.
- tests/e2e/winter-route-ticket-502.spec.js byggir á eldra viðmóti og er úr takti; ekki keyrt eða lagað hér. Engin fullyrðing um græna heildar-CI.
- Firefox/Safari, skjálesari, raunsnerting/sýndarlyklaborð og tæmandi 200%-fylki eru NOT_TESTED. Þessi prófunarmörk ein og sér stofna ekki nýja framkvæmdarlotu í MVP.

## Ný óháð keyrsla Ripley

277/277 próf, 9 skrár: WinterRoute.test.jsx, WinterRouteFixed.test.jsx, WinterRouteOverview.test.jsx, WinterRouteTimeSlider.test.jsx, WinterRouteMap.test.jsx, WinterRouteMapInner.realLeaflet.test.jsx, winterRoutePresentation.test.js, winterRouteProjection.test.js og lib/winterRoutePairParity.test.js; vitest run --testTimeout=60000. Engin ný vafrakeyrsla, build/lint/fullsuite/raunveituköll eða deploy í þessu lokamati. Fyrri vafratölur/lint/build áfram eignuð CC/Jonesy, eigandamat sérmerkt.

## Næsta skref

Engin frekari sjálfvirk lagfæringarlota. Eigandi getur lokið commit/push og heimilað lokun #492 með tilvísun í þetta MVP-lokamat og fyrirvara. Push-staða ekki staðfest hér. #493 landsþekja er áfram aðskilin. CURRENT helst CLOSED fyrir síðustu undirlotu; ekki nýtt framkvæmdarverk opnað.
