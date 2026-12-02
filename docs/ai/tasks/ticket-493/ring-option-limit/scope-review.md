# #493 — Báðar hringáttir við allt að 100 km mun: leiðrétt umfang

Ripley, 2026-12-01. PROMPT_REVIEW. Þetta skjal LEYSIR AF HÓLMI óframkvæmda þrönga v2-viðgerðartillögu aftast í prompt-review.md. Approved-v1 og fyrsta CC-keyrsla/result-review eru óbreytt saga; hvorki fyrra prompt-review né approved-v1 heimilar framhald. Jonesy yfirfer þetta skjal áður en Ripley gefur út næsta approved-prompt-vN.

## Bindandi eigandaskýring og leiðrétting Ripley

Eigandi skýrði að reglan á ekki aðeins að fela fyrirliggjandi langhring á Selfoss/Hellu-pörum. Hún á að veita notanda raunverulegt val á báðum hringáttum þegar vegalengdir eru sambærilegar, óháð upphafi/enda og akstursátt. Dæmi eiganda: Reykjavík↔Egilsstaðir, Seyðisfjörður↔Selfoss og Akureyri↔Hella. Ferðir sem ná um hálfan hring eru lýsandi, **ekki sérstakt fjarlægðar- eða hálfhringsskilyrði**. Ekki ætla fyrirfram að bæði val eigi við hvert dæmi; mæla lengdir.

**Eina tölulega reglan:** fyrir tvær studdar Hringvegsleiðir milli sama staðapars í umbeðna akstursátt, bera saman óafrúnnaðar heildarlengdir: abs(lengthA - lengthB) <= 100000m => báðar boðnar, styttri sjálfgefin. >100000m => aðeins styttri boðin. Jafntefli stöðugt. Ekki hlutfall, lágmarksferðarlengd, hardcode bæja, ETA, loftlína, öryggi eða veðurskor. Sameiginlegar aðkomur (t.d. Seyðisfjörður↔Egilsstaðir) teljast í báðum heildarlengdum, en eru ekki eknar tvisvar í sömu leið. Hringátt er óháð from/to; millistaðaheiti lýsa raunleið, ekki röng föst south/north-heiti við allar aðstæður.

Almenna reglan gildir um staði sem tengjast sama Hringvegskerfi samkvæmt samþykktum gögnum. Ekki takmarka hana við fyrirliggjandi RING_OPTION_PAIR_KEYS eða aðeins Reykjavík-par. Hún nær einnig framtíðarstöðum þegar tenging þeirra er staðfest; það er ekki heimild til að fullyrða að allir56 séu þegar studdir. Snæfellsnes/aðrar útgreinar þurfa enn raunveruleg gögn og samþykkta tengingu, ekki beina línu eða tilbúið stuðningsloforð.

Ripley viðurkennir fyrri of þrönga afmörkun. Eigandi heimilaði leiðréttingu og almennu regluna sérstaklega í samtali; þetta er ekki þriðja sjálfvirka review-umferð um sömu þröngu prófaviðgerð. Ekki enduropna samþykkta bridge/#492 útlitsvinnu eða skapa ótakmarkaðan rannsóknarhring.

## Markmið næstu keyrslu

Lágmarks heil útfærsla á **báðum raunverulegum hringleiðum þar sem varðveitt samþykkt gögn leyfa**, með geometry, veður, færð og UI samræmd. Notandi á að geta valið hina leiðina þegar <=100km, ekki aðeins sjá tvo tilbúna valhnappa. Fyrsta framkvæmdarskref er lítil read-only gagnastaðfesting sem ákvarðar hvort heimilt sé að hefja innleiðingu án nýrra stað-/stefnu-/gagnaákvarðana. Ekki skila þröngri Selfoss/Hella-síu sem fullri lausn eigandabeiðninnar.

## A — Read-only staðfesting áður en kóði er breytt

Lestu AGENTS.md, docs/ai/README.md, CURRENT, núverandi ring-option-limit result-review/cc-report og viðeigandi gögn #500/#501/#503. Staðfestu vinnudiff og varðveittu fyrri breytingar. Núverandi ringOptionGeometry/ringOptionsRoute styðja aðeins tvö option-pör; ringCompletionRoute og geometry-generic greinar nota stystu leið og frysta punktalista. Ekki kalla þær tvær áttir bara með því að víxla from/to eða snúa sömu leið við.

1. Finndu varðveitta Hringvegskeðju/hringlokun og staðfesta aðkomuhnúta; sýndu tvær aðskildar, heilar hringáttir án aukahrings/endurtekinnar leiðar. Endurnýttu composeGeometryPath og núverandi stefnu-/connector-forsendur, ekki nýja alhliða leiðaþjónustu. Ekki álykta að útilokun tilviljanakennds sourceId sé rétt andstæð hringátt án sönnunar úr keðju.
2. Staðfestu alla núverandi studda hringstaði og Seyðisfjarðaraðkomu með nákvæmum sourceId/vertex/átt og identity. Athugaðu sérstaklega **Akureyri** í samþykktri staðaskrá/aðkomu/geometry: finnst raunverulegur samþykktur endpoint og veður-/færðargrunnur? Ekki halda Akureyri utan einungis vegna eldri UI-allowlistans. Ekki heldur gera hringvegsafleggjara að Akureyrarbæjarpunkti án heimildar.
3. Ein vistuð offline könnun með repo-föllum og JSON getur sýnt báðar lengdir og mismun fyrir núverandi hringpör í báðar áttir, ásamt öllum þremur eigandadæmum. Hvert dæmi merkt VERIFIED/INFERRED/UNKNOWN og nákvæm hindrun ef vantar. Fyrri +~50km áætlun fyrir Egilsstaði er ekki staðfesting. Lengdir verða að vera samanburðarhæfar, ekki blanda tier0/tier2 ómerkt. DrivingAccess UNVERIFIED/áttaforsendur áfram rétt merktar.
4. Kortleggðu raunverulegt veður-/færðarsafn **hvorrar leiðar**, nýttu núverandi punktaskrár og afmarkaða source-vertex aðild. Ekki nota sömu frystu stystuleiðar-punkta fyrir gagnstæða hringátt eða reikna glæný forecast-hnit án eigandasamþykkis. Engin lengd eða nær-tillaga úr zip talin staðfest aksturskeðja.

**STOP/gagnahlið:** ef samþykkt gögn/stefnuforsendur fyrir fulla lágmarkshegðun vantar, skila nákvæmri evidence/cc-report niðurstöðu með hvaða par/hluta vantar og minnstu næstu ákvörðun; ekki byrja almenna endursmíði eða ný veituköll. Akureyri-dæmið verður að afgreiða sérstaklega, ekki fela sem óunnið. Ekki loka eigandabeiðninni eða kalla almenna reglu fullgerða þegar aðeins sumir staðir nást. Ef þarf nýja aðkomu/veðurpunkta eða útvíkkaðan gagnasamning umfram fyrirliggjandi mynstur, fá eigandaákvörðun eftir gagnavinnu áður en það verk er gert. Þetta er skýr gagnahlið, ekki leyfi til sjálfvirkrar minnkunar umfangs.

## B — Innleiðing aðeins ef A sýnir að samþykkt gögn duga

- Ein almenn, lítil regla sem býður tvær mældar hringleiðir með <=100000m mun, ein named backend constant. Ekki staðaparafjöldi sjálfstæðra special-case taflna eða sérleið fyrir hvert par. Sameiginleg leiðarsamsetning/identity notuð af geometry og data; millistaðir og lengdir úr raunvalinni leið.
- Virkja tvær geometry/data leiðir fyrir viðeigandi studd hringpör í báðar áttir, ekki aðeins filtering gömlu tveggja option-paranna. Núverandi generic→option samningsbreytingar skýrt skilgreindar; fyrri default-stystuleið haldist þar sem rétt. Ný option-identity/cache skilur að átt/valkost/versions/point registry; seint svar/gömul geometry má ekki yfirskrifa nýtt val. Framendi endurreiknar ekki100km.
- Reuse nýjustu rétt innleiddu höfnunar/endurheimtarregluna úr fyrri keyrslu: útilokað explicit option fái skýr IS/EN-skilaboð og eina aðgerð sem sækir default; ekki þögul fallback, engin auto-hjáleið vegna lokana. Data hafnar útilokuðum kosti fyrir upstream/cache. Options sem eru sýnd verða að skila réttum veður-/færðargögnum, ekki geometry-only sýnd sem full virkni.
- Allir staðir sem ný lota virkjar fá núverandi Frá/Til entry point og nákvæmlega rétt aðkomuheiti; ekki almenn kortapunktaleit eða nýtt UI. Fyrirliggjandi region/bridge og fixed route-samningar varðveittir fyrir ótengd pör. Engin breyting á scoring/gating/veðurútreikningum eða raw forecast-inputum.
- Færa inn í þessa leiðréttu lotu enn ólokin N1/N3 úr fyrri review: vistuð bein decideRingOptionOffer-próftafla á99999/100000/100001 í báðum röðunum, jafnt/zero/ógild finite lengd; laga IS/EN-texta sem ranglega segist þegar sýna styttri leið þótt bíði smells. Leiðrétta fyrri fullyrðingu CC um8próf sem vantaði. Ekki hunsa þessi atriði af því að umfangið breyttist.

## Sannprófun og afhending

- Raunvarðveitt gögn sanna hringáttir, engar endurteknar sneiðar/aukaferð, rétt shared aðkoma og akstursröð, rétt weather/road membership og lengdir. Allar nývirkjaðar leiðir fá targeted próf fyrir báðar áttir; enginn optional mutation-rammi.
- Raunendapunkta-próf fyrir boðna valkosti innan marka og hafnaða utan marka, default-styttri, geometry/data/cache samræmi,0upstream við höfnun, closure/no-data/stale og draft/race. Snapshot-saga óbreytt, protocol-breytingar skráðar í stað þess að veikja ótengd próf.
- **End-to-end jákvætt rauntilvik með báðum boðnum leiðum** er nauðsynlegt til að sýna kjarnabeiðni eiganda. Synthetic100km-mörk duga ekki ein og sér. Nota mælt eigandadæmi ef það er innan marka; annars skrá raunmældan mun og annað raunpar sem er innan marka. Ekki falsa <=100km fyrir dæmi til að fá grænt próf.
- Ein lítil STUB-raunvafra athugun með raunhandler-fixtures: raunpar með tveimur kostum, velja báða og staðfesta að kort/veður/færð/millistaðir tilheyri völdu leiðinni; víxla enda. Einnig Reykjavík→Selfoss einn kostur.360IS/1280EN, vista raunassertions/beiđnatalningu og fá screenshots. Engin sjálfvirk mutation vinnuskráa eða live API/tiles. NOT_TESTED touch/SR/200% ef óprófað.
- Focused composition/option/handler/identity/parity og snert WinterRoute regression, lint snertar skrár og build ef runtime breytt. Engin fullsuite/CI-hreinsun, ný dependency eða ný veituköll. Ef A stoppar fyrir kóðaskrif, aðeins offline evidence og skýrsla; ekkert óþarft build.

cc-report greinir skýrt hvaða pör/staðir hafa raunverulega tvær mældar áttir, hverjir aðeins einn kost samkvæmt reglunni, og hverjir óstuddir vegna nákvæms gagnagats. Allt56 landsmarkmiðið stendur en þetta er ekki afhending allslandsþekju í einu. Enginn commit/push/deploy/GitHub-write eða issue-close. CURRENT READY_FOR_CC→CC_IN_PROGRESS→CC_COMPLETE og stoppa fyrir Jonesy/Ripley. Engin sjálfvirk þriðja review-umferð um sama afhendingarhlut; eigandi hefur heimilað þessa leiðréttingu á markmiði en ekki ótakmarkaðar aukalotur.

## Jonesy-review

Bíður review á leiðréttu umfangi. Staðfesta sérstaklega hvort A/B afmörkun skili raunhæfri minnstu lausn á eigandabeiðninni, hvaða fyrirliggjandi hringkeðju á að nota og Akureyrargögn, áður en approved-vN er gefið út. Ekki samþykkja aftur aðeins Selfoss/Hella-síu sem almenna hringreglu.

---

## Jonesy review — umferð 1 (2026-12-02)

**Niðurstaða: ACCEPT_WITH_NOTES.** A/B-afmörkunin er rétt og raunhæf minnsta lausn á beiðni eiganda; ekki samþykkja aftur Selfoss/Hella-síu. Gögnin duga fyrir **kjarnann** (fimm núverandi Hringvegsstaðir) en **ekki** fyrir Akureyri. Átta bindandi viðbætur (S1–S8) þarf að færa inn í approved-prompt áður en það er gefið út; S2, S3, S5 og S6 eru raunveruleg hönnunaratriði sem prompt-textinn lætur ósvöruð.

**Merking.** *Sandbox (mitt, offline, engin veituköll, ekkert skrifað í repo):* keyrði `composeGeometryPath` í afriti á `server_data/winter-route-geometry-pilot.json` (255 línur, tier 2) með `buildNorthDirectedInput` (MVP-stefnuforsenda + tengi -1/-2/-3), **allar 20 raðaðar pör** milli fimm staða, og bar saman við óstefnda (núverandi generic) samsetningu. Las `winter-route-places.json`, `approach-selections`/`approach-analysis`/`acquired-geometry`/`place-evidence`/`remaining-coverage`, `winterRoutePlaces.js`, `winterRoutePairClassification.js` og i18n-lykla. *Ekki gert:* engin keyrsla á CC-kóða, engin chain-sönnun, engin veður-/færðarsafnskortlagning (A.4), engin vafra-/sjónræn athugun. Lengdir eru planar (EPSG:3057), `drivingAccess` UNVERIFIED, stefna OWNER_APPROVED_MVP_ASSUMPTION — ekki akstursvegalengdir.

### S1 — Mæling (svarar A.3 að mestu; VERIFIED sem mæling, ekki sem akstursleið)

Önnur leiðin fundin með því að loka einni línu á fyrstu leið og taka stystu leið sem deilir ≤ 30 km með henni (sameiginleg aðkoma talin í báðum lengdum). Lengdir í m, „mismunur“ = önnur − fyrsta.

| Par (átt) | Fyrsta (stysta) | Hin hringáttin | Mismunur | Útkoma skv. reglu |
|---|---|---|---|---|
| Rauðavatn→Egilsstaðir | 615 371 | 665 664 | 50 293 | **báðar boðnar** |
| Egilsstaðir→Rauðavatn | 615 545 | 665 769 | 50 224 | **báðar** |
| Rauðavatn→Seyðisfjörður | 639 520 | 689 813 | 50 293 | **báðar** (deila 24,1 km aðkomu) |
| Seyðisfjörður→Rauðavatn | 639 694 | 689 918 | 50 224 | **báðar** |
| Selfoss→Egilsstaðir | 620 679 | 660 470 | 39 791 | **báðar** |
| Egilsstaðir→Selfoss | 620 667 | 660 527 | 39 860 | **báðar** |
| Selfoss→Seyðisfjörður | 644 828 | 684 619 | 39 791 | **báðar** |
| Seyðisfjörður→Selfoss | 644 816 | 684 676 | 39 860 | **báðar** |
| Hella→Egilsstaðir | 584 989 | 696 116 | **111 127** | aðeins styttri |
| Egilsstaðir→Hella | 585 024 | 696 224 | **111 200** | aðeins styttri |
| Hella→Seyðisfjörður / öfugt | 609 138 / 609 173 | 720 265 / 720 373 | 111 127 / 111 200 | aðeins styttri |
| Rauðavatn↔Selfoss, Rauðavatn↔Hella, Selfoss↔Hella (6 raðaðar áttir) | 35 646–80 748 | 1 200 395–1 245 516 | 1 119 714–1 209 870 | aðeins styttri (óbreytt úr fyrri lotu) |
| Egilsstaðir↔Seyðisfjörður (2 áttir) | 24 149 | engin önnur hringátt (spor út af Egilsstöðum) | — | einn kostur, alltaf |

Niðurstöður: (1) **Átta raðaðar áttir hafa raunverulega tvær leiðir innan marka** (Rauðavatn og Selfoss ↔ Egilsstaðir og Seyðisfjörður), svo jákvætt rauntilvik fyrir „báðar boðnar“ er til á núverandi gögnum án nýrra staða. Fyrri „+~50 km UNKNOWN“ fyrir Rauðavatn↔Egilsstaðir er nú **mælt 50,3 km**. (2) **Hella↔Egilsstaðir/Seyðisfjörður falla utan marka með 111 km** — aðeins 11 km frá mörkunum, svo planar-/stefnuforsendur ráða hér niðurstöðunni (sjá mörk). Það er jafnframt raunverulegt „hafnað utan marka“ tilvik á hringleið, ekki bara synthetic. (3) Ég mældi öll 20 pörin; dæmi eiganda „Seyðisfjörður↔Selfoss“ og „Reykjavík↔Egilsstaðir“ eru bæði innan marka; „Akureyri↔Hella“ sjá S6.

### S2 — Hringáttirnar verða að koma úr keðju, ekki „loka einni línu“ (bindandi)
Aðferðin mín (loka línu á fyrstu leið) er mæling, ekki skilgreining: hún skilaði líka **staðbundnum hjáleiðum** (t.d. Rauðavatn→Egilsstaðir 617 313 m sem deilir 611,9 km með fyrstu leið), sem líta út eins og annar valkostur en eru það ekki. Ripley varar réttilega við þessu. Tillaga um minnstu sönnun: velja **eina fasta lokunarlínu K** á hringnum (t.d. milli Hafnar og Egilsstaða) og skilgreina hringáttirnar sem „leiðin sem snertir ekki K“ og „leiðin sem fer um K“, samsett í tveimur föstum leggjum eins og `composeNorthOption` gerir nú þegar um Egilsstaðahnút. Samþykkispróf í cc-report og prófum: tvær leiðir deila **aðeins** nafngreindum aðkomum (í mínum gögnum 0–26,7 km: Seyðisfjarðaraðkoma 24,1 km, Rauðavatnstengi 2,5 km, Hella 0,8 km) og engin sneið/línu annars staðar. STOP ef keðjan er ekki svo hrein. CC má velja K, en rökstyðja úr gögnum.

### S3 — Valkostaheiti og i18n eru röng fyrir almenna reglu (bindandi)
`south`/`north` má halda sem auðkenni fyrir „hringhlið“ (um suðurströnd/Höfn vs. um Vestur-/Norðurland) — það stemmir fyrir öll pör hér að ofan. **En textarnir gera það ekki:** `OPTION_LABEL` í API er „Short route via Hellisheiði“/„Long route via the Route 1 ring“, og i18n `winterRouteOptionSouth` = „Stutta leiðin“, `winterRouteOptionNorth` = „Langa leiðin um Hringveginn“ (IS/EN). Fyrir Rauðavatn→Egilsstaðir er **north** stysta leiðin (615 vs 666 km), svo viðmótið myndi merkja stystu leiðina „Langa“. Krafa: merkimiðar séu hlutlausir eða leiddir af mældri lengd/`via` (t.d. „Um Norðurland“ / „Um suðurströnd“ + km og „styttri“-merki), engin Selfoss/Hellisheiði-harðkóðun, og IS/EN-lyklar uppfærðir í sama skrefi. `winterRouteOptionOutsideLimitNotice` (nýja tillagan: „…meira en 100 km lengri en styttri leiðin…“) er rétt almennt.

### S4 — Identity-flokkur verður að vera föst eign parsins, ekki afleidd af mældri niðurstöðu (bindandi)
Í dag eru átta Egilsstaða/Seyðisfjarðar/Hellu-pör „generic“ (aðeins `datasetVersion`), fjögur „option“ (`selectedOption`+`policyVersion`+`datasetVersion`), og framendinn hafnar blandaðri sjálfsmynd (`identityKindFor`, parity-próf). Tveggja-kosta pörin (S1: 8 áttir) verða að færast í „option“. Ef pör sem núna eru útilokuð (Hella↔Egilsstaðir) færðust ekki með, þyrfti flokkurinn að ráðast af mældri lengd — og þá gæti sama par skipt um samning milli gagnaútgáfa. Því: **allar áttir milli fimm staðanna sem hafa tvær hringáttir í gögnum fara í „option“** (þar með Hella↔Egilsstaðir/Seyðisfjörður og Selfoss↔Hella, þó aðeins einn sé boðinn), og **Egilsstaðir↔Seyðisfjörður er áfram generic** (spor, engin önnur leið). Skráið nýja pörin í `RING_OPTION_PAIR_KEYS`, parity-töflu og cache-lykla (`ringOptionCacheKey` hefur þegar átt+valkost+`geometryId`); eldri `ringCompletionCacheKey`-lyklar mega ekki blandast.

### S5 — Stefnd vs. óstefnd samsetning breytir núverandi lengdum/geometryId (bindandi: skrá sem protocol-breytingu)
Núverandi generic pör nota óstefnda stystuleið (samhverf). Önnur hringáttin verður að nota stefnumótaða stefnu (til að loka línu/leggja um K), svo bæði valkostir eiga að nota sömu stefnu­forsendu (annars er sambærni lengda blekking). Mæld áhrif á núverandi svör (m, óstefnt → stefnt): Rauðavatn→Egilsstaðir 615 333 → 615 371 (+38); Egilsstaðir→Rauðavatn 615 333 → 615 545 (+212); Rauðavatn→Seyðisfjörður 639 482 → 639 520; Selfoss→Egilsstaðir 620 629 → 620 679; Seyðisfjörður→Selfoss 644 777 → 644 816; Selfoss↔Hella 35 646 → 35 697 (samkvæmt kóðaathugasemd í MVP-stefnueiningu, ekki endurmælt); Hella→Egilsstaðir óbreytt 584 989. Þetta er lítið en breytir `geometryId` og lengd á núverandi pörum og gerir lengd stefnuháða. Krafa: Ripley/CC skrái þetta sem **yfirlýsta samningsbreytingu** (ekki veikja ótengd próf), og `directionBasis` OWNER_APPROVED_MVP_ASSUMPTION/`drivingAccess` UNVERIFIED sé sýnt eins og áður. Valkostur ef eigandi vill forðast breytinguna: halda núverandi óstefndri stystuleið óbreyttri fyrir sjálfgefið svar og nota stefnumótaða aðeins fyrir „hina“ áttina — en þá bera þær saman mismunandi mælikvarða; ég ræð frá því.

### S6 — Akureyri: gögn eru til að hluta, ekki nóg til að virkja í þessari lotu (bindandi gagnahlið)
Staðfest: (a) `places.json` skráir Akureyri með **eigandavalinn aðkomupunkt** (endir IDFERILL 2940 = upphaf IDFERILL 3876, varðveitt 2026-11-06), `ACCESS_POINT_SELECTED_ACCESS_UNCONFIRMED`; (b) báðar línurnar eru í geometry-gagnasettinu (hnútur x 540 259,2615 / y 577 843,7582); en (c) Akureyri er **ekki** í Frá/Til-listanum (13 staðir), **ekki** í endapunktaskrá gagnasettsins (5 endapunktar) og **ekki** í `approach-selections`, `approach-analysis`, `acquired-geometry`, `place-evidence` né `remaining-coverage` — þ.e. engin veður-/færðarsafnsskrá, engar framleiðslu-aðkomur. Með afleiddum endapunkti á hnútnum (mæling eingöngu, ekki heimild): Akureyri→Hella 451 386 vs 829 861 m (**378,5 km mismunur**), Hella→Akureyri 451 279 vs 829 826; Rauðavatn↔Akureyri ~540 km mismunur. **Dæmi eiganda „Akureyri↔Hella“ mun því ekki bjóða báðar leiðir** (aðeins styttri), og ekki má falsa það (prompt segir það rétt). Krafa: Akureyri afgreidd sérstaklega og skýrt í cc-report sem „gögn til að hluta; engin skráning/endapunktur/veðursafn; eigandaákvörðun þarf“; **ekki** fela hana sem óunna, **ekki** bæta henni í UI né endapunktaskrá án eigandasamþykktar á endapunkti og veðurpunktum. Kjarninn (S1) á ekki að bíða eftir Akureyri.

### S7 — Veður-/færðarsafn hvorrar leiðar og hámark punkta (bindandi, STOP-skilyrði)
Tvær hringáttir fyrir E1/Seyðisfjörð krefjast frystra punktalista sem ná yfir **bæði** leiðina um Norðurland og um suðurströnd, úr núverandi punktaskrám (30 hringvalkostapunktar + ringCompletion-punktar), með afmarkaðri source-vertex aðild — engin ný hnit. Ég athugaði það **ekki** (A.4). Ný STOP-skilyrði: (i) einhver leggur án punkta; (ii) fjöldi spáp­unkta á einhverri nýrri leið fer yfir núverandi mælt hámark (18, #504 — „staðreynd um núverandi gögn, ekki framfylgd takmörk“; síðasta lota færði hámarkið í 16 vegna útilokunar north); þá skal cc-report birta fjölda per afbrigði og fá eigandaákvörðun, ekki þegja. Punktalistar fyrir nýjar áttir eru nýtt frysting-per-afbrigði eins og áður (`VARIANT_POINT_IDS`), ekki dynamic val.

### S8 — Sönnun, afhending og afmörkun (bindandi)
- **Jákvætt rauntilvik** (nauðsynlegt): Rauðavatn→Egilsstaðir (50,3 km) báðar leiðir end-to-end í handler, data og vafra-STUB (360 IS / 1280 EN), velja báðar, kort/veður/færð/millistaðir tilheyra valdri leið, víxla enda. **Raunveruleg höfnun innan hringleiðar:** Hella→Egilsstaðir (111 km) explicit `option` á lengri → `option_outside_distance_limit`, 0 upstream. Rauðavatn→Selfoss áfram einn kostur. Prófin eiga ekki að treysta á tilbúið nema fyrir 99 999/100 000/100 001-töfluna.
- **N1/N3 inn í lotuna** eins og scope-review segir (bein `decideRingOptionOffer`-próftafla í báðum röðum, jafnt/núll/ógild lengd, handler-próf með báðum boðnum — nú hægt með **raunpari**, svo synthetic er óþarft — og leiðréttur IS/EN-texti sem lofar ekki sjálfvirkri skiptingu; leiðrétta cc-report um 8 próf sem vantaði).
- **Ein CC-keyrsla með skýrum STOP, ekki tvær:** A–S2/S7/S6 eru STOP-hlið (ekki hrein keðja, vantar punkta, Akureyri); ef þau standast heldur CC áfram í B. Ég mæli **ekki** með því að skipta í tvær keyrslur — mæling mín (S1) er hluti af prompti sem inntak, svo A minnkar í chain-sönnun (S2), punktaskrá (S7) og Akureyri (S6).
- Engin ný dependency/veituköll, engin fullsuite; focused composition/option/handler/identity/parity, lint snertar skrár, build einu sinni (runtime breytist). Egilsstaðir↔Seyðisfjörður, Snæfellsnes og Ísafjörður óbreytt.

### Svör við spurningum Ripley
- **Raunhæf minnsta lausn?** Já: fimm staðir, 8 raðaðar áttir með tvo kosti, 4 áttir með einn (Hella↔E1/Seyðisfjörður) sem sönnun höfnunar, spor E1↔Seyðisfjörður óbreytt.
- **Hvaða hringkeðja?** Núverandi `winter-route-geometry-pilot.json` (heil, 255 línur tier 2; fyrri lota sannaði 1 236 km hring Rauðavatn→Selfoss) með MVP-stefnuforsendu og tengi -1/-2/-3; ein föst lokunarlína K (S2) til að skilgreina áttirnar.
- **Akureyrargögn?** S6: aðkoma valin og línur til, en ekkert endapunkta-/veður-/UI-efni; dæmið mælist utan marka (378,5 km).

### Mörk
Planar mælingar úr tier-2 gagnasetti með OWNER_APPROVED_MVP_ASSUMPTION og tengjum; ekki akstursvegalengdir né akstursheimild. 111 km Hellu-niðurstaðan er 11 km frá mörkum og háð þessum forsendum. Önnur leið mæld með „loka línu“-aðferð (S2), ekki keðjusönnun. Engin keyrsla á kóða CC, engin sjónræn athugun, ekkert skrifað í repo, ekkert commit/push/GitHub. #493 opið.

**Næst:** Ripley færir S1–S8 inn í approved-prompt-vN (CURRENT READY_FOR_CC) eða spyr eiganda um S5 (stefnubreyting á núverandi pörum) og S6 (Akureyri) fyrst. Engin önnur review-umferð nema eigandi biður um það.

---

## Ripley — heimilað framhald eftir eigandacheckpoint, 2026-12-02

Eigandi svaraði „Já höldum þannig áfram“ við tillögu Ripley um eitt afmarkað framhald með K-samsetningu, S7-punktastaðfestingu fyrst og B-innleiðingu ef gögn duga. README-checkpoint fyrir þriðju keyrslu er því afgreitt með explicit eigandavali. Ekki ný heimild fyrir fleiri ósjálfráðum review-hringjum. CURRENT aftur PROMPT_REVIEW fyrir þessa viðbót; engin keyrsluheimild fyrr en Jonesy samþykkir og Ripley gefur út approved-prompt-v3.

### Eina virka viðgerðartillagan — ganga framar fyrri umræðu

Markmið og samþykkt100km-regla, fimm núverandi staðir, föst option/generic flokkun, S3 hlutlaus merki, S5 samningsbreyting, cache/identity, N1/N3próf/copy og vafra-/STOP-mörk eru áfram þau sem approved-prompt-v2.md skilgreinir. Næsta approved-v3 verður sjálfstæður samsettur framkvæmdartexti með þeirri grunnheimild og þessari viðbót; v2 sjálft er immutable saga og ekki keyrt aftur. Eftirfarandi leysir af hólmi ranga STOP-ályktun CC í umferð2:

1. **K-aðferð er heimiluð framkvæmd, ekki ný umfangsbeiðni.** Nota núverandi composeGeometryPath með fyrirliggjandi buildNorthDirectedInput/MVP-stefnu og tengjum -1/-2/-3. Ein varðveitt K-lína úr Hringvegskeðju (Jonesy prófaði3630,3167,3769 offline) afmarkar tvær hringáttir: A snertir ekki K; B fer frá upphafi að réttum enda K, eftir K í leyfðri stefnu og frá hinum enda að áfangastað, báðir viðbótarleggir án K. Endurnýta composition-föll og upprunalegar slices/geometry; ekki nýja almenna router-vél, epsilon/snap/tengi eða tilviljanakennda lokun til að finna staðbundna hjáleið. K er reikniafmarkari, ekki yfirlýst veglokun. Rökstyðja nákvæmlega val á K úr varðveittri keðju og stefnuforsendum. Ef orientation K hefur fleiri en eina leyfilega átt, meta leyfðar samsetningar með sömu sönnun; ekki harðkóða tilbúna átt. Gamli E1-pivotinn er ekki notaður fyrir ný pör þar sem hann gefur E1→E1, sömu leið tvisvar eða fram-og-til-baka leið.
2. **Ein lítil könnun varðveitt.** Vista .mjs + JSON undir ring-option-limit/evidence/general-ring/ sem importar raunrepo-föllin og notar sömu K-samsetningu og tilvonandi resolver, með SHA á geometry-gögnunum. Allar20áttir núverandi fimm staða: báðar lengdir, status, option/átt, raðaðar slices/sourceId/vertex-ranges, deilt svæði, endurteknir kaflar og named approaches. Ekki eyða henni eftir keyrslu eða kalla ad-hoc textatöflu endurkeyranlega sönnun. Ekki endurmæla gamla E1-pivot sem fullnægjandi staðgengil K.
3. **Aðgreiningarsönnun.** Ekki bjóða sömu sneiðarunu tvisvar. Enginn raunverulegur vegleggur/sneið má endurtakast fram og til baka innan einnar hringáttar; heimil skipting einnar sourceId-línu í aðliggjandi nonoverlapping vertex-ranges telst ekki sjálfkrafa endurtekinn vegleggur. Sanna exact slice-range/edge aðild, ekki eingöngu sourceId-set eða 30km þröskuld. Milli áttanna er deilt svæði aðeins nafngreindar staðfestar aðkomur (Rauðavatnstengi/Hella/Seyðisfjarðaraðkoma). Egilsstaðir↔Seyðisfjörður er spor og áfram einn generic-kostur, ekki heilhringslykkja sem önnur leið. Selfoss↔Hella og Egilsstaða-endapunktapör sérstaklega regression-prófuð fyrir hreina keðju.
4. **S7 áður en API/UI breytist.** Kortleggja forecast-/færðarlistana á K-leiðunum úr núverandi registry (30hringpunktar + completion-punktar). Frysta punktalista per raunafbrigði eins og núverandi mynstur, source-vertex membership og chainage úr réttri leið, no ghost points/IdButur. Birta lista og fjölda fyrir hvora átt/kost í JSON; ekkert sleppt til að ná mörkum. STOP ef heill samsetningarleggur hefur enga endurnýtanlega punkta eða eitthvert nýtt afbrigði >18punkta. Venjulegt bil milli spápunkta er ekki sjálfkrafa stopptilvik; það birtist sem punktspárgloppa samkvæmt fyrri mörkum. Engir nýir punktar/hnit/keyrsla á live weather til að leysa gat án eigandavals.
5. **Ef S7 og keðja standast: klára B í sömu keyrslu.** Nota K-resolver sameiginlega í geometry/data, almennu <=100000m regluna á óafrúnnuðum heildarlengdum, default styttri, hlutlaus raunvia IS/EN-merki, pair-classification óháð boðnum fjölda, identity/cache/version/race-varnir. Kynna ekki nýjar Akureyraraðkomur eða56staði í þessari lotu. Akureyri-gagnahlið skráð áfram, ekki blocker fyrir núverandi kjarna. Engin endurskipt í Selfoss/Hella-síu eingöngu. Samningsbreytingar skráðar fyrir/eftir, snapshotsaga varðveitt.
6. **Ljúka N1/N3 í sömu ferð.** Vistuð decideRingOptionOffer-mörk99999/100000/100001 báðar röðanir, jafnt/núll/ógild lengd; raunhandler báðir valkostir á raunpari; réttur IS/EN höfnunartexti án loforðs um automatic switch; leiðrétt fyrri skýrsla um próf sem vantaði. Ekki kalla þetta afgreitt þar sem umferð2 breytti engu.

### Lágmarks staðfesting og lok afhendingar

Jákvætt rauntilvik Rauðavatn↔Egilsstaðir og Selfoss↔Seyðisfjörður í báðar áttir, raunveruleg >100km höfnun Hella↔Egilsstaðir, Reykjavík↔Selfoss einn kostur. Viðmið Jonesy (50,2–50,3km og39,8–39,9km munur; Hellu111km) eru hans planar mælingar, CC endurskapar með vistuðu evidence og skráir frávik, ekki falsar niðurstöðu. Styðja geometry + weather + road fyrir báða boðna kosti með targeted composition/handler/identity/parity-prófum. Enginn gjaldgengur valkostur án raunverulegs weather/road-binding.

Ein raunUI-STUB athugun (raunhandler-fixtures,360IS/1280EN) með raunpari þar sem báðir kostir eru boðnir, smella á báða og staðfesta map/point/road/via-röð og data identity; víxla enda. JSON geymir actual assertions og beiðnatalningu, kort opnað ef fullyrt. Engin ný myndaherferð eða sjálfvirk mutation vinnuskráa. Focused próf/lint/build eins og v2; ekkert fullsuite/óumbeðin CI-hreinsun. Snerting/SR/200% NOT_TESTED ef óprófað.

Ef keðju-/punktagögn duga ekki, skila nákvæmu STOP með mældri hindrun og minnstu ákvörðun, ekki rökum um að K sé utan heimildar. Ef þau duga, klára samþykkta B og stoppa við CC_COMPLETE. cc-report viðbót varðveitir umferð2 og leiðréttir „K utan umfangs“ ályktun með raunniðurstöðu, ekki eyða fyrri sögu. Engin ný veituköll/dependency/akstursforsenda/ETA/scoring/gating/bridge-/Snæfellsnes-/Ísafjarðarútvíkkun. Enginn commit/push/deploy/GitHub-write eða issue-close. #493 opið. Þessi eigandaheimild er fyrir þetta eina framhald, ekki endalausan review-hring.

Jonesy: yfirfara aðeins skýra áframhaldsaðferð og S7-hlið; ekki endurtaka úttekt á öllu eða gera optional hardening að nýju lokunarskilyrði.

---

## Jonesy review — umferð 2 (2026-12-02) — K-framhald og S7-hlið

**Niðurstaða: ACCEPT_WITH_NOTES — Ripley má gefa út approved-prompt-v3 á grunni viðbótarinnar, með fjórum bindandi viðbótum (T1–T4).** Aðferðin (K-samsetning með núverandi `composeGeometryPath`, vistuð 20-átta könnun, nákvæm slice-aðild, S7 á undan API/UI, B í sömu keyrslu ef gögn duga, N1/N3 með) er rétt og skýr; ég geri engar athugasemdir við umfang eða röðun. T1 og T2 eru raunveruleg hönnunaratriði sem viðbótin lætur ósvöruð, T3 og T4 eru skýringar. Samkvæmt beiðni yfirfer ég aðeins aðferðina og S7-hliðið.

**Merking.** *Sandbox (mitt, offline, engin veituköll, ekkert skrifað í repo):* (a) endurtók K-tilraunina með því að skera á Holtavörðuheiði-línur (3406, 3407) og Öxnadalsheiði-línu (3258) í stað K — sömu lengdir á öllum 20 áttum; (b) reiknaði fyrir allar 20 áttir hvaða skráðu forecast-punktar (RING_OPTION_POINTS + RING_COMPLETION_NEW_POINTS) liggja á hvorri hringátt (vertex-aðild), bar saman við núverandi frysta lista og bjó til „splice“-lista úr núverandi samþykktum listum; (c) las ringOptionsRoute/ringCompletionRoute. *Ekki gert:* engin keyrsla á kóða CC, engar sneiðar/vegkaflar/chainage fyrir nýju leiðirnar, engin sjónræn athugun. Lengdir planar, `drivingAccess` UNVERIFIED.

### T1 — `south`/`north` fylgja ekki K: skera á norðurlínu N í staðinn (bindandi)
Viðbótin segir: A snertir ekki K, B fer um K, og (#6 í v2) `south`/`north` haldi „stöðugri merkingu hringhliðar“. Þetta tvennt fer ekki saman ef CC varpar A→south, B→north: fyrir Rauðavatn→Selfoss er A (Hellisheiði beint, 44 985 m) = `south` ✓, en fyrir Rauðavatn→Egilsstaðir er A (um Vesturland/Norðurland, 615 371 m) **norðurleiðin** — A→south myndi merkja hana „suður“ og brjóta núverandi `south`/`north`-sjálfsmynd og i18n-merki. Mæling: með N (Holtavörðuheiði/Öxnadalsheiði) sem lokun gefur „N lokað“ alltaf `south` og „fer um N“ alltaf `north` á **öllum 20 áttum**, með sömu tölum og K-aðferðin (t.d. Rauðavatn→Egilsstaðir south 665 664 / north 615 371; Selfoss→Seyðisfjörður south 644 828 / north 684 619; Hella→Egilsstaðir south 584 989 / north 696 116; E1↔Seyðisfjörður south 24 149 / lykkja 1 305 286 — áfram generic). Þrjár ólíkar N gefa sömu niðurstöðu. **Krafa í v3:** skilgreina hringáttirnar með *einni* föstri norðurlínu N (lokuð = `south`, um N = `north`) — K er óþörf — eða, ef K er notað til samsetningar, að `south`/`north` sé ákvarðað af N-aðild leiðarinnar, ekki A/B. Tilgreina val á N (CC rökstyður úr keðju; sönnun: N er hreinn skurður, sjá T4). Þetta heldur núverandi fjórum Rauðavatn-pörum óbreyttum að merkingu.

### T2 — S7: hvorki „raw membership“ né nýr valreglur; splice af samþykktum listum + skýr flutningspunktaregla (bindandi)
Frystu listarnir eru **valdir**, ekki leiddir af aðild: vertex-aðild yfir-telur (t.d. Rauðavatn→Selfoss north: 28 aðild vs 18 frystir; Rauðavatn→Egilsstaðir A: 15 vs 14), nákvæmlega eins og P2 í #503 varaði við. Nýju leiðirnar þarf því að fá lista án þess að búa til nýja punktaval. Tillaga sem ég prófaði: fyrir hverja áttina þar sem **báðar** leiðir eru boðnar (8 áttir) er sjálfgefna (styttri) leiðin með núverandi frysta lista óbreyttan, og hin leiðin fær **splice** af núverandi samþykktum listum við mótapunkt (dedúpe á mótum):

| Átt | Hin leiðin = splice af | Fjöldi punkta |
|---|---|---|
| Rauðavatn→Egilsstaðir (south) | Rauðavatn→Selfoss south (3) + Selfoss→Egilsstaðir (completion, 14) | 16 |
| Egilsstaðir→Rauðavatn (south) | Egilsstaðir→Selfoss (14) + Selfoss→Rauðavatn south (3) | 16 |
| Rauðavatn→Seyðisfjörður (south) | Rauðavatn→Selfoss (3) + Selfoss→Seyðisfjörður (15) | 17 |
| Seyðisfjörður→Rauðavatn (south) | Seyðisfjörður→Selfoss (15) + Selfoss→Rauðavatn (3) | 17 |
| Selfoss→Egilsstaðir (north) | Selfoss→Rauðavatn south (3) + Rauðavatn→Egilsstaðir (14) | 16 |
| Egilsstaðir→Selfoss (north) | Egilsstaðir→Rauðavatn (14) + Rauðavatn→Selfoss south (3) | 16 |
| Selfoss→Seyðisfjörður (north) | Selfoss→Rauðavatn (3) + Rauðavatn→Seyðisfjörður (16) | 18 |
| Seyðisfjörður→Selfoss (north) | Seyðisfjörður→Rauðavatn (16) + Rauðavatn→Selfoss south (3) | 18 |

Allt úr núverandi skrá — **engin ný hnit/punktar**. Hella-pörin (aðeins ein leið boðin) halda núverandi lista. Hámark 18 = núverandi mælt hámark (ekki yfir). **Tvö atriði þarf v3 að ákveða skýrt, annars velur CC „í hljóði“:** (i) *flutningspunktur:* í „Selfoss→Egilsstaðir um Rauðavatn“ liggur leiðin um Hádegismóa/Vesturlandsveg en **ekki** um endapunkt 1436 (`raudavatn-route`); splice-listinn inniheldur hann samt, vertex-aðild gerir það ekki — samkvæmt „engir draugapunktar“ á hann ekki heima þar sem hann er ekki á leiðinni (þá 15 punktar). (ii) *Egilsstaðir/Seyðisfjörður:* vertex-aðild bætir `egilsstadir-route` á Seyðisfjarðarleiðir (leiðin liggur um Egilsstaði; núverandi frystir listar sleppa honum) og sleppir `fellabaer-route` á sumum E1-leiðum; þetta getur ýtt Seyðisfjarðarafbrigði upp í 18–19. **Regla fyrir v3:** punktur er með ef og aðeins ef native vertex hans liggur á raunverulegri leið valkostsins; listinn er splice af núverandi listum síaður með þeirri reglu; hvert afbrigði birt með fjölda og diff-i við splice; >18 = STOP (nákvæmlega 18 er heimilt). Ég hef reiknað 16–18 með báðum aðferðum, en nákvæmu tölurnar eru verk CC.

### T3 — Aðgreiningarsönnun: nafngreindar aðkomur og „snerting“ (skýring)
Nákvæm slice-/edge-aðild (ekki sourceId-sett) er rétt krafa — mínar tölur voru á sourceId-stigi. Í mínum gögnum er deilt svæði milli hringáttanna: Seyðisfjarðaraðkoma 24 149 m, Rauðavatnstengi 2 526 m, Hella 813 m (Hella→Seyðisfjörður: 24 962 m), og **1 m** snerting á Rauðavatn↔Egilsstaðir (báðar áttir; ein lína). 1 m er hvorki „aðkoma“ né endurtekinn vegleggur — v3 þarf að segja hvernig það flokkast (t.d. „snerting á sameiginlegum hnútpunkti án sameiginlegs vegarlengdar“) svo prófið falli ekki á rétt tilvik. Egilsstaðir↔Seyðisfjörður: gamla K-lykkjan (1,305 milljón m) má aldrei boðin; staðfest.

### T4 — Sönnun að N/K sé hreinn skurður (skýring, minnsta próf)
Prófið sem CC á að vista: með N (eða K) lokað er engin leið sem fer um hana; hringáttirnar eru tvær og engin lína endurtekin innan sömu leiðar (exact slice-range); lokun breytir engu öðru (policyVersion nýr hash, ekki breyta `buildNorthDirectedInput`-úttaki annars). Mæld niðurstaða mín (Hella→Egilsstaðir með K lokað 696 116 m ≠ 584 989 m án lokunar) er dæmi um sönnun, ekki staðgengill hennar.

### Það sem ég samþykki óbreytt úr viðbótinni
K/N sem reikniafmarkari (ekki veglokun); E1-pivot ekki notað fyrir ný pör; vistuð könnun undir `evidence/general-ring/` með SHA gagna; S7 á undan API/UI; „enginn gjaldgengur valkostur án weather/road-binding“; N1/N3 í sömu ferð; Akureyri áfram sérgagnahlið (mæld 378,5 km, engin virkjun); ein STUB-vafraathugun með raunpari þar sem báðir kostir eru boðnir (Rauðavatn→Egilsstaðir, Selfoss→Seyðisfjörður) og raunhöfnun Hella→Egilsstaðir; engin sjálfvirk viðbótarumferð. Viðmiðin úr S1 (50,2–50,3 / 39,8–39,9 / 111 km) eru mín planar mæling og CC endurskapar með vistuðu evidence — rétt orðað.

### Mörk
Sandbox-mæling á lengdum og punktaaðild, ekki framleiðslukóði, sneiðar eða chainage. Splice-/aðildartölur eru mat (±1–2 punktar á flutningspunktum). Planar mælingar, ekki akstursheimild. Ekkert sjónrænt PASS. Ekkert skrifað í repo; ekkert commit/push/GitHub. #493 opið.

**Næst:** Ripley gefur út approved-prompt-v3 með T1–T4 (Stage → READY_FOR_CC eftir eigandastaðfestingu „Prompt approved“ eins og venja er). Engin önnur review-umferð nema eigandi biður um það.

---

## Ripley — texta- og prófalokalota til review, 2026-12-02

Eigandi heimilaði „ok gerðu það“ eftir tillögu um litlu textalagfæringuna til að loka hringáttalotunni. Þetta er skýr heimild eftir nýjasta eigandacheckpoint. PROMPT_REVIEW: ekki framkvæma fyrr en Jonesy samþykkir og Ripley gefur út sjálfstætt approved-prompt-v4. Eldri approved-v1/v2/v3 eru immutable saga, ekki fyrirmæli um endurkeyrslu þeirra. Þessi tillaga afmarkar alla næstu framkvæmd; engin routing-endurvinna eða ný landsþekja.

### Það sem virkar og á að varðveita

Almennar tvær N-skurðarhringáttir og <=100000m regla virka á núverandi studdum pörum samkvæmt Jonesy og targeted-prófum. Ekki breyta ringNCutOption.js, composition, punktalistum, source geometry, default-valrökum, identity/cache eða veður-/færðarútreikningi í þessari lotu. Markmið aðeins rétt texti + focused próf og heiðarleg lokaskýrsla.

### C1 — rétt heiti í API og IS/EN

Lestu README/CURRENT, nýjasta result-review og núverandi diff read-only; varðveittu allar fyrirliggjandi breytingar. Í api/winter-route-geometry.js OPTION_LABEL og src/i18n/translations.winterRoute.js winterRouteOptionSouth/North nota hlutlaus heiti **„Suðurleið“ / „Norðurleið“**, EN **„Southern route“ / „Northern route“**. Halda south/north sem auðkennum, actual via úr völdum leiðargögnum áfram óbreytt. Ekki nota Hellisheiði sem almennt heiti og ekki kalla aðeins norðurleiðina „Hringveginn“; báðar geta verið á Hringvegi. Engin ný leiðarsértæk copy-tafla eða sértæk Selfoss-regla. Uppfæra aðeins væntingar sem heimiluð textabreyting snertir, ekki söguleg snapshot-frumgögn.

Targeted regression: raunhandler Selfoss→Egilsstaðir og Selfoss→Seyðisfjörður sýnir réttu option-label á báðum kostum; a.m.k. ein bakátt. UI-próf á Selfoss-átt sýnir rétt literal IS/EN-heiti (ekki bara samanburð við sömu translations-lykla) og actual via áfram frá geometry. Að öðru leyti samningur/hver gögn/leið/lengd óbreytt.

### C2 — hætta að lofa sjálfvirkri leiðarskiptingu

winterRouteOptionOutsideLimitNotice segir enn „Sýnir styttri leiðina í staðinn“ / „Showing the shorter route instead“. Þetta er rangt á höfnunarskjá sem bíður eftir „Sýna styttri leið“; að backend velji default í annarri beiðni réttlætir ekki textann. Breyta í:

IS: „Lengri leiðin er meira en 100 km lengri en styttri leiðin og er því ekki í boði fyrir þessa tvo staði. Veldu styttri leiðina hér að neðan.“
EN: „The longer route is more than 100 km longer than the shorter route and isn’t offered for these places. Choose the shorter route below.“

Núverandi endurheimtarhnappur/handler óbreyttur; engin auto-switch, engin URL-virkni. Targeted IS/EN-próf: notice og ein endurheimtaraðgerð sýnileg, engin data-sókn/leiðarskipti fyrr en smellt; eftir smell default-val raunverulega sótt samkvæmt fyrirliggjandi flæði. Reuse núverandi recovery-próf/fixtures, ekki nýtt framework.

### C3 — afmörkuð prófa-/skýrsluafgreiðsla F2/F3

- Leiðrétta ringRuntimeMaxPoints.test.js: telja ALLA raunverulega boðna valkosti á option-pörum, ekki aðeins south eða óháð lengdarsíu. Reuse raunresolveRingOptions/resolver, ekki harðkóða hvaða pör hafi north; útiloka rejected kost með skýrri reglu. Skrá fjölda case og max yfir raunboðin afbrigði sem nýtt measured-data fact; ekki halda gamla50-case-fullyrðingu ef röng. Þetta er próf fyrir núverandi gagnaþekju, ekki nýtt runtime18þak. Ekki bæta nýjum pörum/forecast-punktum eða breyta registry vegna prófs.
- Eitt lítið exact-range regression á raunresolver/raunhandler dugar til að varðveita fyrirliggjandi Jonesy-sönnun: á þeim átta áttum sem bjóða báðar leiðir er enginn sami native edge/vertex-range ekinn tvisvar innan einnar leiðar, og deild positive-length edge-ranges milli kostanna tilheyra nákvæmlega nafngreindum aðkomum. Reuse núverandi slices/vertices og helpers; ekki byggja general graph/mutation/audit framework eða breyta routing til að fá grænt próf. Rauðavatn source1436 v2↔v3 er ~1,3157m deild sneið, ekki0m; Seyðisfjarðaraðkoma source2344/3410/3409/2894 úr raunmælingu. Ef range-gögn sýna annað en Jonesy-sönnun: STOP með mældum mun áður en kóði er lagaður. Ekki almenn epsilon-undantekning sem leyfir aðrar hjáleiðir.
- Dagsett viðbót í cc-report dregur til baka „0m snerting“ og segir nákvæmlega positive-length overlap, ásamt réttri C1/C2-copy-niðurstöðu. Fyrri saga óbreytt. Ekki kalla eldri N3-texta réttan vegna backend-default. Greina C3 próf frá routing-innleiðingu; engin ný vafrasönnun fullyrt nema keyrð.

### Staðfesting og STOP

Keyra snert reglu-/geometry-label-/runtime-count-/exact-range-próf og viðeigandi WinterRoute recovery/response-próf, lint snertar skrár. Engin fullsuite/mutation-herferð, ný vaframyndalota eða build-krafa fyrir aðeins copy/próf; fyrri handler-/vafrasönnun stendur með eignun og mörkum. Nýjar athugasemdir um optional hardening stofna ekki aukaverk.

Ef Copy breyting snertir snapshots, halda frumskrá óbreyttri og þröngt documenta label-projection eins og áður, ekki veika geometry/lengd/röð/identity-vörn. Ef kjarna runtime-galli kemur fram, ljúka óháðum texta/prófaverkum og skila nákvæmu BLOCKED fyrir viðbótarumfang, ekki smíða nýjar leiðir í þessari lotu.

Engin ný dependency/netkall/gagnaveita/gating/scoring/ETA. Akureyri/Snæfellsnes/Ísafjörður utan lotu og áfram #493 verkefni; núverandi fimm-staða hringvirkni áfram sama scope. Enginn commit/push/deploy/GitHub-write/issue-close. CC setur CURRENT CC_IN_PROGRESS við upphaf samþykktrar v4 og CC_COMPLETE eftir dagsettri cc-report viðbót. Þessi heimild nær einni lítilli lokalotu, ekki ótakmörkuðum review-hring.

Jonesy: yfirfara þessa afmörkuðu C1–C3 texta/prófalokun, ekki endurtaka rannsókn á hringkeðju eða bæta við óbindandi release-kröfum.

---

## Jonesy review — umferð 3 (2026-12-02) — C1–C3 texta- og prófalokun

**Niðurstaða: ACCEPT_WITH_NOTES.** Ripley má gefa út `approved-prompt-v4.md` fyrir C1–C3 (framkvæmd eftir „Prompt approved“ frá eiganda, eins og venja er). Umfangið er rétt afmarkað: engin breyting á routing, `ringNCutOption.js`, punktalistum, identity/cache eða default-rökum. Ég sé engan kjarnagalla í tillögunni; fimm bindandi viðbætur U1–U5 gera hana nákvæma og koma í veg fyrir að prófin verði tóm.

**Merking.**
*Sandbox (mitt, offline, engin veituköll, ekkert skrifað í repo):* las C1–C3 í þessari skrá, núverandi `WinterRoute.jsx` (höfnunarskjár og valtakkar), `winterRouteGeometryResponse.js`, `OPTION_LABEL`/`describeOption` í `api/winter-route-geometry.js`, i18n-lykla og mock-fixtures í prófum; endurmældi nákvæm sneiðasvið og talningu boðinna útgáfa úr raunverulegum handler/resolver (tölur í U4/U5).
*Ekki gert af mér:* engin keyrsla á nýjum kóða (hann er ekki til enn), ekkert sjónrænt mat, engin raunveruleg veðursvör.

### Staðfest hjá mér
- **F1-greining Ripley stenst.** `winterRouteOptionSouth` („Leiðin um Hellisheiði“) birtist á Selfoss↔Egilsstaðir/Seyðisfjörður þar sem leiðin liggur Selfoss–Hella–Vík. „Suðurleið/Norðurleið“ (EN „Southern route“/„Northern route“) er rétt á öllum 8 tvíboðnu áttum með N-skilgreiningunni (south = N lokað, north = um N): suðurströnd vs. Vestur-/Norðurland.
- **Label hefur engin áhrif á identity.** `routeId` er `${prefix}-${id}-${geometryId}` og `geometryId` kemur úr slices; `label` fer hvorki í routeId, geometryId, cache-lykil né policyVersion. UI les valtakka-texta úr i18n eftir `option.id` (`winterRouteOptionLabelKey`), ekki úr API-`label`, svo API-breytingin snertir aðeins svar-textann og próf sem bera hann saman.
- **C2-texti er réttur gagnvart viðmótinu.** Höfnunarskjárinn er `<p>` með textanum og hnappurinn „Sýna styttri leið“ er næsta element á eftir (`mt-2`), svo „hér að neðan“ / „below“ stenst bæði á 360 og 1280 px. Hnappurinn kallar `runRequest(from,to,null,"retry")` — engin sjálfvirk skipting. Gamla textinn „Sýnir styttri leiðina í staðinn“ lofaði aðgerð sem ekki hefur gerst; sú gagnrýni Ripley er rétt.
- **C3 stenst gagnvart mínum mælingum:** boðnar útgáfur eru 26 (18 south + 8 north), 10 north-útgáfur hafnaðar af 100 km reglunni, hámark punkta er 17; deilt sneiðasvið er nákvæmlega það sem Ripley lýsir (U5).

### Bindandi viðbætur (U1–U5)

**U1 — C1 prófin með tennur.** (a) Raunhandler-próf lesi `options[].label` bókstaflega („Southern route“/„Northern route“) á **öllum 8** tvíboðnu áttum (lykkja, ekki bara Selfoss — sami kóði, lítill kostnaður), að minnsta kosti ein bakátt (Egilsstaðir→Selfoss eða Seyðisfjörður→Selfoss). (b) UI-próf á Selfoss-átt og einni Rauðavatn-átt sýni bókstaflegan texta á valtökkum IS „Suðurleið“/„Norðurleið“ og EN „Southern route“/„Northern route“ — ekki samanburð við sama i18n-lykil — og að „Hellisheiði“ og „Hringveginn“ birtist hvorki í valtökkum né API-label. (c) Staðfesta óbreytt `geometryId`, `routeId`, `lengthM`, `via` og `selectedOption` fyrir sömu inntök. (d) Mock-fixtures með gömlu labeli í `WinterRoute.test.jsx` (t.d. „Short route via Hellisheiði“) eru *inntak*; ef þau eru uppfærð þarf neikvæða fullyrðingin á línu ~799 (`queryByText(...)` er `null`) að vísa á nýja textann svo hún haldi tönnum; ef þau eru látin standa, skrá það. (e) `ringOptionGeometry.test.js` hefur snapshot-samanburð sem aðlagar `options[0].label` — uppfæra *aðeins* þá label-projection, halda geometry/lengd/röð/identity-vörn óskertri.

**U2 — Skrá takmörk, ekki bæta við.** UI sýnir `via` aðeins fyrir *valda* leið og engar kílómetratölur; áður en notandi velur sér hann aðeins „Suðurleið/Norðurleið“. Það er nákvæmt en minna lýsandi en gömlu textarnir. Ripley sagði „engin krafa um km-badge“ og ég samþykki það; CC skrái takmarkið í cc-report (ekki laga það í þessari lotu).

**U3 — C2 próf.** Prófið lesi bókstaflegan IS- og EN-texta (ekki lykil), sýni að engin data-sókn og engin leiðarskipti verða fyrr en smellt er, og að smellur sækir default-leið samkvæmt núverandi flæði (endurnota núverandi recovery-próf/fixtures, eins og Ripley segir). Orðalag Ripley má standa óbreytt; ef Ripley vill nefna aðgerðina nákvæmlega er „Notaðu hnappinn hér að neðan til að sýna styttri leiðina“ jafngild, en það er smekksatriði, ekki skilyrði.

**U4 — C3 talning (ringRuntimeMaxPoints).** Prófið kalli á raunverulegan `resolveRingOptionGeometry`/resolver fyrir bæði `south` og `north` á hverju option-pari og útiloki *aðeins* niðurstöðu með `reason === "option_outside_distance_limit"`; hver önnur `!ok` niðurstaða á að **fella prófið** (ekki þegja yfir henni). Mældar staðreyndir í dag, sem prófið má skrá sem *measured-data fact* (ekki nýtt runtime-þak, ekki harðkóðuð pör): 18 south + 8 north boðin = 26 option-case, 10 north hafnað, 0 aðrar bilanir; heildarfjöldi case fer úr 50 í **58**; hámark punkta er **17** (Rauðavatn↔Seyðisfjörður south og Selfoss↔Seyðisfjörður north), þ.e. óbreytt hámark en nú yfir allar boðnar útgáfur. Uppfæra úrelta athugasemd prófsins („north hafnað á öllum raunpörum“) og „50 cases“-fullyrðinguna.

**U5 — C3 nákvæm sneiðaskrá á jaðarstigi.** Nota vertex-jaðra, ekki sourceId-mengi: fyrir hverja leið myndar `slices` mengi `(sourceId, i)` þar sem jaðar `i` er milli hornpunkta `i` og `i+1` (óháð stefnu: `min/max` af `fromIndex/toIndex`). Raunmælt á öllum 8 tvíboðnu áttum (báðar raðir): **enginn jaðar ekinn tvisvar innan einnar leiðar** (0 á öllum), og jaðrar sameiginlegir milli kostanna eru nákvæmlega:
- Rauðavatn↔Egilsstaðir: `1436` vertex 2–3 (1,3157 m) — ekkert annað.
- Rauðavatn↔Seyðisfjörður: `1436` 2–3 (1,3157 m) auk Seyðisfjarðaraðkomu: `2344` 0–1 (1 604,92 m), `2894` 0–1 (640,72 m), `3409` 0–8 (12 864,01 m), `3410` 0–5 (9 039,21 m) — samtals 24 148,86 m + 1,3157 m = 24 150,18 m.
- Selfoss↔Egilsstaðir: **0** sameiginlegir jaðrar.
- Selfoss↔Seyðisfjörður: aðeins Seyðisfjarðaraðkoman (24 148,86 m).
Prófið beri raunsvar handlers saman við þessa leyfðu skrá með `toBeCloseTo` á lengd og nákvæmu jafngildi á `(sourceId, jaðarbil)`; hvaða önnur sameiginleg jaðarsneið sem er fellir prófið. Ef raunmæling CC sýnir annað en þessar tölur: **STOP með mældum mun** áður en kóði er lagaður (eins og Ripley skrifaði), engin epsilon-undantekning. Þetta er regression á núverandi hegðun — ég býst ekki við að það fari rautt.

**U6 — Skýrslu-/F2-leiðrétting.** Dagsett viðbót í `cc-report.md` á að segja að sameiginlega sneiðin á `1436` við Rauðavatn er **1,3157 m (jaðar 2–3)**, ekki „snerting án sameiginlegrar vegarlengdar“, og greina C1/C2 (copy) frá C3 (próf) og frá routing-innleiðingunni; engin ný vafra-/myndafullyrðing nema hún sé raunverulega keyrð (Ripley sagði ekki ný myndalota — þá er „vafra-STUB“ prófið frá umferð 3 óbreytt og ekki endurtekið).

### Það sem ég ætla ekki að krefjast
Engin full svíta, mutation-herferð, ný myndalota né build fyrir copy/próf-lotu; keyra snert reglu-/label-/runtime-count-/exact-range-próf, viðeigandi `WinterRoute` recovery/response-próf og lint á snertum skrám. Engar nýjar optional-hardening kröfur frá mér.

### Mörk
Ég keyrði ekkert af C1–C3 (það er ekki framkvæmt); tölur í U4/U5 eru mælingar mínar úr núverandi kóða (planar tier-2, `drivingAccess` UNVERIFIED) og eiga að gilda áfram þar sem routing er óbreytt. Ekki sjónrænt PASS. Ekkert commit/push/GitHub frá mér; engin veituköll. #493 opið; Akureyri/Snæfellsnes/Ísafjörður utan lotu. Eigandaheimild þarf áfram fyrir framkvæmd (README-checkpoint); þetta er ekki ný review-umferð umfram það sem Ripley bað um.
