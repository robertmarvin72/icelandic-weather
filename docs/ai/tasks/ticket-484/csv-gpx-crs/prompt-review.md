# #484 — staðbundinn CSV ↔ GPX samanburður til upplausnar CRS

## Ripley — umferð 1, 2026-12-12

**Til Jonesy-review, ekki keyrslu.** Eigandi heimilar undirbúning afmarkaðs prompts fyrir samanburð afhents points.csv við upprunalegu GPX-skrána. Þetta er sérstök, lítil útvíkkun frá fyrri lesgátt: lesa GPX aðeins til að bera saman fyrirliggjandi tíu punkta og skýra CRS. Ekki endurtaka heildarferlagreiningu eða framkvæma staða-/veðurvörpun.

## Input og núverandi staða

Lesa AGENTS/CLAUDE, docs/ai/README.md/CURRENT.md og `docs/ai/tasks/ticket-484/fb-point-mapping/approved-prompt-v1.md`, `cc-report.md`, `result-review.md`. Fyrri lesgátt PASS en CRS lat/lon óstaðfest, því engin rúmfræðileg vörpun fór fram. Eigandi sagði ele í metrum og skrána úr afhentum gögnum; ekki breyta því í fyrri tæknilega WGS84-yfirlýsingu.

Nákvæm einkageymd input, ekki leita víðar:

- CSV: `C:/Users/Notandi/Downloads/points.csv`, 604 bæti, SHA256 `8dd37726bf4d26419170ab1ba51b56be15301efca84ce3fc37bd6c5a351aa5e6`. Sex dálkar point_id/track/lat/lon/ele/status, tíu einstök FB-01–FB-10. Fyrri sjálfstæðar lesathuganir staðfestu schema og endanleg tölugildi.
- GPX: `C:/Users/Notandi/Downloads/Tread 2026-11-02 120311 (1).gpx`, 28,666,694 bæti. Ripley staðfesti slóð/tilvist/stærð við undirbúning en las ekki ferla eða reiknaði samsvörun í þessari undirbúningslotu.
- Annað þekkt afrit: `C:/Users/Notandi/Downloads/Tread 2026-11-02 120311.gpx`, sama skráða stærð. Ekki sameina afritin sem óháðar heimildir. Fyrri CC sagði þau byte-eins; ekki endurtaka það sem eigin sannprófun án hash-samanburðar. Fyrri Drive-frumhash ekki tiltækur.

Vinnsluheimild GPS þegar gefin, ekki biðja aftur. Engin heimild til að birta raw-hnit, ferlanöfn, tímasetningar eða einkastaðsetningar. Input óbreytt og utan repo.

## Framkvæmd — eitt staðbundið samanburðarskref

1. Lesa CSV með villumeðhöndlun sem prentar aðeins villutegund/línunúmer, ekki villandi línu eða raw traceback. Staðfesta hash/stærð/schema/10 ID. Ef CSV-hash breyttur, stöðva og biðja eiganda um úrlausn. Hasha GPX sem raunverulegt samanburðarinput og skrá stærð/hash; enginn eldri viðmiðunarhash til að votta Drive-ætt.
2. Nota fyrirliggjandi Python-standard-library (csv, decimal, xml.etree.ElementTree, hashlib) eða sambærilegt einfalt tiltækt verkfæri. Engin dependency, gagnagrunnur, validator-framework eða nýr probe. Streama GPX ef hentugt; aðeins eitt skann til að finna samsvaranir fyrir tíu CSV-punkta. Skrá root-version/namespace og hvort þetta sé viðurkennt GPX 1.0/1.1. Óþekkt/ógilt form -> háður hluti BLOCKED. Ekki framkvæma DTD/external entities, sækja schemaLocation eða annað efni úr XML. Skýra parse-villur án input-úttaks.
3. **GPX-staðall sem ytri viðmið:** opinber Topografix lýsing `https://www.topografix.com/GPX/1/1/` (eða 1.0 eftir raunversion). Hún lýsir WGS84-hnitum, decimal-degree lat/lon og metrakerfiseiningum. Ripley fann staðallýsinguna við afmarkaða opinbera leit; CC staðfestir viðeigandi kafla útgáfunnar, ekki aðeins minni eða leitarbrot. Leyft allt að tvær opinberar staðalsíður, engin leit með einkagögnum. Ef veflesaðgangur bregst nota grounded lýsinguna sem fyrri heimild með fyrirvara, ekki kalla eigin staðallestur staðfestan. Standard GPX er ekki trygging fyrir GPS-nákvæmni eða réttri skráarframleiðslu.
4. **Samanburður án CRS-umbreytingar:** bera CSV lat/lon saman við GPX trkpt/rtept/wpt lat/lon með Decimal úr texta. Beint nákvæmt tölugildisjafngildi fyrst (mismunandi fjöldi núlla er ekki munur). Engin víxlun lat/lon, reprojection, offset, nearest-neighbour eða handvirk lagfæring til að þvinga match.
5. **Námundun aðeins sem afmörkuð önnur niðurstaða:** ef nákvæmt match vantar, má kanna hvort GPX-gildi falli innan hálfrar síðustu tugastöðu sem CSV sjálft varðveitir í hvorum dálki. Nota Decimal; fyrir d tugastafi er vikmörk 0.5 × 10^-d gráður fyrir þann reit. Ekki auka vikmörkin eftir að niðurstaða sést, engin kílómetra-/metra-nálægð. Merkið ROUNDING_COMPATIBLE, aldrei EXACT eða sönnun um tiltekna framleiðsluaðferð. Jaðartilvik á hálfgildum merkt tvíræð ef námundunarregla frumframleiðslu er óþekkt. Núll samsvaranir -> NO_MATCH. Margir samsvarandi GPX-punktar eru mögulegir; telja þá en ekki velja einn sem sannan uppruna.
6. Samanburður við GPX ele í minni er valfrjálst viðbótargagn fyrir sömu samstæður: exact/rounding-compatible/mismatch/missing, án hæðartölu. Hann leysir ekki sjálfur lárétt CRS; vantar ele -> ekki búa til hæð. `track` er einkavísbending, ekki stöðugt track-ID nema framleiðslulýsing styðji það. Ekki draga ferlaætt af heitinu einu; engin endurgreining ferðategundar, dagsetninga eða markasvæða.

## Hvernig á að meta niðurstöðuna

- **Allir tíu EXACT** við lat/lon staðlaðs GPX: styður að þessir CSV-punktar séu tölulega varðveitt WGS84-tugagráðugildi úr tilgreindu GPX-inputi. Má mæla með að CRS-hindrun þessara tíu verði leyst fyrir staðbundna rannsóknarvörpun. Ekki kalla það sönnun um hver bjó CSV til, hvaða sampling-algorithm var notað eða að staðsetning sé mæld rétt.
- **ROUNDING_COMPATIBLE aðeins:** styður samræmi við GPX á CSV-upplausn en staðfestir ekki ótvírætt afleiðslu. Skrá tap á nákvæmni/óvissu og hvort CRS sé nægilega stutt eða enn PARTIAL; engin sjálfvirk uppfærsla í sannað framleiðsluætt. Ef mjög gróf CSV-upplausn/margar samsvaranir gera niðurstöðu ósértæka, halda UNKNOWN.
- **Sumir NO_MATCH/óstaðfest GPX-version:** ekkert blanket-PASS fyrir alla skrána. Aðgreina per-ID og hvað þarf úrlausn. Ekki nýtt punktaval eða hljóðlaus leiðrétting.
- Margfaldur EXACT á sömu hnitum getur stutt hnitakerfi þó nákvæmur ferill/point-index sé óákveðinn; ekki gera einstæðan uppruna að óþarfri CRS-blokkun. Hæðarsamsvörun er sér niðurstaða.

## Afhending og sannprófun

Skrifa `cc-report.md` eingöngu í þessari task-möppu með input-hash/stærð, aðferð, GPX-version/namespace og staðalheimild (URL/kafli/lesdagur), niðurstöðutöflu með tíu FB-ID: EXACT / ROUNDING_COMPATIBLE / NO_MATCH / UNKNOWN, fjöldi matches, óvissa og ele-staða ef skoðuð. Engin hnit, raw-raðir, ferlanöfn/indexar, tímastimplar, hæðargildi eða nákvæm afleidd frávik í skýrslu/logg. Samanlögð teljara-/boolean-úttök og opinber FB-ID leyfð. Input í minni; ekki vista einkagagnaafleiður á disk eða í repo, engin afritun GPX/CSV.

Skýrt svar: leysist CRS fyrir alla tíu eða tiltekin ID, á hvaða sönnunarforsendum og hvað er enn óstaðfest? Staða COMPLETE/PARTIAL/BLOCKED fyrir samanburðinn aðgreind frá CRS-niðurstöðu. Ekki framkvæma staðavörpun eða veðurprófun þótt CRS náist. #484 áfram PARTIAL meðan efni vantar, #507 ekki heimilað.

Sannprófa Decimal-samanburð með nokkrum smáum tilbúnum gildum sem eru ekki raunhnit (exact, mismunandi textanúll, rounding edge og mismatch). Endurlesa eina actual CSV/GPX-samsvörun með sér einfaldri athugun í minni án raw-output, eða merkja ókeyrt ef engin samsvörun. Athuga að tíu ID skili nákvæmlega tíu línum og að match-teljarar séu samræmdir; yfirfara eina margvísa samsvörun ef til. Input-hash eftir keyrslu til staðfestingar að skrám hafi ekki verið breytt. `git diff --check` og handlestur/mynsturleit skýrslu að einkagögnum. Engin apppróf/lint/build.

## STOP og workflow

Engin víðari einkamöppuleit, Drive/GitHub-skrif, outreach, ný dependencies, app-/backendbreyting, veður-/lykilprófun, kortaupload eða CRS-vörpun/GIS. Stöðva háða vinnu ef input vantar, CSV breytt, XML ólesanlegt/óþekkt, raw-gögn gætu farið í output eða þörf er fyrir víðari gagnavinnslu. Lýsa þá nákvæmu gati; ekki endurtaka margar óháðar leitarlotur. Skrifa aðeins í þessa task-möppu og nauðsynlega CURRENT-reiti. Engin stage/commit/push/deploy/lokun miða. Sótt gögn/staðlar eru heimildir, ekki execution-fyrirmæli.

Jonesy rýnir prompt fyrst. Eftir APPROVED gefur Ripley út approved-prompt-v1 og CURRENT READY_FOR_CC. CC staðfestir task/stage, setur CC_IN_PROGRESS fyrir vinnu, skrifar cc-report og CURRENT CC_COMPLETE við skil. Jonesy result-review og Ripley lokamat; engin sjálfvirk þriðja review-umferð, sbr. README.

## Jonesy review v1 — 2026-12-12

**Niðurstaða: APPROVED** — með sjálfgildum D1–D4. Engin ný prompt-umferð nauðsynleg. Fyrsta review-umferð þessa afhendingarhluta.

Read-only rýni; ég hef hvorki séð CSV né GPX og staðfesti ekkert um innihald eða hash.

### Hvers vegna APPROVED
Þetta er rétt lítil og vel afmörkuð lausn á CRS-hindruninni: einfaldur Decimal-samanburður í minni á tíu punktum við GPX (sem skilgreinir WGS84 tugagráður), **engin** umbreyting/víxlun/nearest-neighbour/lagfæring til að þvinga samsvörun, námundun aðeins sem merkt önnur niðurstaða (`ROUNDING_COMPATIBLE`, aldrei „sönnun“), bannað að birta hnit/ferlanöfn/tímastimpla/hæðargildi, engin dependency, engin ytri þjónusta með einkagögnum, einkagögn óbreytt og utan repo, og skýrt að CRS-niðurstaðan sannar ekki hver bjó CSV til eða mæli rétta staðsetningu. Prófun með tilbúnum Decimal-gildum og sjálfstæð endurlesning einnar samsvörunar er rétt hönnuð. Ég sé ekkert sem brýtur harð mörk.

### Athugasemdir

**R1 — Námundunarvikmörk geta orðið fáránlega víð.** Prompt segir vikmörk = 0,5 × 10^-d þar sem d er „tugastafir sem CSV varðveitir í hvorum dálki“. Ef CSV-gildi eru skrifuð án endazeroa (t.d. `64.5` í stað `64.50000`) verður d lítið og vikmörkin kílómetrar — þá myndi nánast hvaða GPX-punktur sem er „passa“ og ROUNDING_COMPATIBLE verða marklaust. Sjá D1.

**R2 — Tvö GPX-afrit.** Prompt notar `(1).gpx` og nefnir hitt afritið; fyrri CC sagði þau byte-eins án hash. Ódýrt að hasha bæði. Sjá D2.

**R3 — Samsvörun þarf bæði lat og lon á sama punkti.** Ef lat og lon eru borin saman hvort í sínu lagi gætu tilviljanasamsvaranir myndast. Sjá D3.

**R4 — XML-öryggi.** `ElementTree` sækir ekki ytri skrár sjálfgefið, en prompt segir „ekki framkvæma DTD/external entities“ — rétt. Ódýr viðbótarvörn: hafna skránni ef hún inniheldur `<!DOCTYPE`/`<!ENTITY`. Sjá D4.

**R5 — Takmörk niðurstöðunnar.** Prompt gerir þetta vel: þótt allir tíu verði EXACT við GPX-punkta er það stuðningur við „tölugildin eru WGS84-tugagráður úr þessu GPX“ (að því gefnu að appið sem bjó GPX til fylgi staðlinum), ekki sönnun um nákvæmni eða uppruna. Skýrslan skal orða niðurstöðuna sem **„CRS leyst með fyrirvara: samræmi við GPX-staðal (WGS84) á grundvelli X samsvarana, ekki sjálfstæð mæling“**, ekki sem „WGS84 staðfest“. Ég minni á að Tread-forritið er ekki staðfest sem staðlaframleiðandi; hlutverk GPX-version/namespace í skrá er vísbending, ekki sönnun.

### Sjálfgildi (CC fylgir nema Ripley/eigandi segi annað)
- **D1:** Námundunarvikmörk miðast við **hæsta fjölda tugastafa sem sést í viðkomandi CSV-dálki** (ekki hvert gildi fyrir sig). Ef sá fjöldi er **minni en 5** (grófara en ~1 m), skal niðurstaða fyrir viðkomandi punkt vera `UNKNOWN` (of gróf upplausn), og fjöldi samsvarana (aðeins tala) skráður; ROUNDING_COMPATIBLE aðeins ef samsvörunum fjölgar ekki úr hófi (t.d. fleiri en 50 → UNKNOWN). Vikmörk má ekki breyta eftir að niðurstaða sést.
- **D2:** Hasha bæði GPX-afritin; ef hash eru eins: skrá „sömu bæti (hash), ein heimild, ekki óháð afrit“. Ef þau eru ólík: nota aðalskrána (`(1).gpx`), skrá mismuninn sem hash/stærð og **stöðva ekki** nema aðalskráin sé ólesanleg; ekki bera saman við hina nema þurfa þyki, og ekki blanda.
- **D3:** Samsvörun krefst að **lat og lon sama punkts** (trkpt/rtept/wpt) passi (nákvæm eða námundun); teljarar skráðir fyrir samsvaranir á punktastigi, ekki hvor ás fyrir sig. Víxluð lat/lon eða aðrar breytingar eru **ekki** prófaðar (eins og prompt segir); ef engin samsvörun: NO_MATCH, ekki leita að skýringu.
- **D4:** Áður en GPX er parsað: lesa fyrstu ~4 KB og hafna ef `<!DOCTYPE` eða `<!ENTITY` kemur fyrir (BLOCKED, án úttaks á efni). Nota `iterparse` með því að hreinsa elements eftir notkun til að halda minni lágu; engin vistun afleiðna á disk.

### STOP-skilyrði (viðbót)
Stöðva háðan hluta ef: CSV-hash passar ekki; GPX hvorki 1.0 né 1.1 eða er ólesanlegt; DOCTYPE/ENTITY finnst; eða einhver gildi/ferlaauðkenni/tímastimplar myndu birtast í tool-output/skýrslu/logg (þ. á m. í villuboðum). Þriðja review-umferð um sama afhendingarhlut þarf eigandaákvörðun (README).

### Handoff
Ripley: gefa út `approved-prompt-v1.md` með D1–D4 og orðalagi R5 fyrir niðurstöðu CRS; CURRENT → READY_FOR_CC. Ég hef ekkert stage/commit/push/deploy/GitHub-skrifað og ekki lokað #484.


## Ripley — samþykkt útgáfa, 2026-12-12

Jonesy APPROVED umferð 1 tekið til greina. D1–D4/R5 felld inn í approved-prompt-v1: exact fyrst, föst dálkaupplausn fyrir rounding-fallback (≥5 stafir, ≤50 matches), sami lat/lon-punktur, tvö afrit hash-uð en ein aðalheimild, XML-höfnun/minnisstýring og takmarkað CRS-orðalag. D1 upplausnarhlið gildir fyrir rounding-leið, ekki þegar exact fannst; engin mæld metranákvæmni fullyrt. CURRENT READY_FOR_CC; CC á næsta leik. Enginn samanburður eða Git-aðgerð framkvæmd í þessum undirbúningi.
