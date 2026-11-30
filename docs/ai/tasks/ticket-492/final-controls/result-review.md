# #492 — final-controls, result review umferð 1 (2026-11-30)

## Jonesy — result review umferð 1: Enter-regla, skrun, víxla-hnappur, lokagátlisti (approved-v1)

**Niðurstaða: ACCEPT_WITH_NOTES — enginn blokker; eitt atriði (N1, `Tab` → `<body>`) þarf ákvörðun eiganda áður en #492 er kallað „lyklaborðsklárt“.** F1, F2, F4 og F5 eru rétt útfærð og ég sannaði F1 óháð í raunverulegum Chromium (með neikvæðri viðmiðun á gamla kóðanum). F3 stenst, en sönnunin í cc-report er veikari en hún lítur út fyrir (N2). CC fylgdi umfangsreglunni rétt: fann `Tab`-galla, skráði áhrif og minnstu lagfæringu og **innleiddi hann ekki**. Ég staðfesti að gallinn er raunverulegur, eldri en þessi lota, og að tillaga CC lagar hann.

**Merking: sandbox (mitt) vs CC-fullyrt.**
*Sandbox (mitt, Linux/Node 22, vitest + jsdom, og Chromium headless):* las diff `WinterRoute.jsx` gegn upprunalegu skránni og `translations.winterRoute.js` — **aðeins** ætlaðar breytingar (effect, ein `else if`-grein, form-grid + víxla-hnappur, tvö i18n-gildi). Keyrði `WinterRoute*.test.jsx` (6 skrár): **192/192 græn**. **10 mutations** á nýja kóðann/prófin (tafla neðar). **Raunvafri (Chromium):** eigið harness á *sömu* `WinterRoute`-síðu bundlaðri úr staged skrám, `/api/**` stubbað, ný vs gömul útgáfa hlið við hlið, 1280 og 360, IS: Enter-fylki, `Tab`-röð, skrunhætta 360×500 og prófun á tillögu CC um `Tab`-lagfæringu. Las `results.json`, `cc-report.md` og `approved-prompt-v1.md`; skoðaði 3 skjáskot (`form-360-is-open`, `form-1280-en-open`, `zoom-proxy-640x450-dpr2`); `form-1280-is-open` og `form-360-en-open` ekki opnuð. Staðfesti að allar heimildaskrár gátlistans **eru til** (listing á tölvu eigandans).
*CC-fullyrt, ekki endurkeyrt af mér:* 81/81 lib-próf, `eslint` hreint, `npm run build`, 3 mutations CC, keyrsla á `final-controls-evidence.mjs` gegn `npm run dev`, grep-niðurstaða F5. **Ekki gert af mér:** ESLint, build, git/GitHub, keyrsla á skriptu CC; ekkert sjónrænt PASS.

### F1–F6 gegn approved-v1

| Liður | Staða | Sönnun |
|---|---|---|
| F1 Enter-regla | **Stenst** | Kóði: `else if (open && !activeOption && (filtering \|\| query !== winterRoutePlaceName(value, lang))) e.preventDefault()`, nákvæmlega skv. F1; `setActiveIndex(0)` óbreytt. **Mín raunvafra-keyrsla:** „xyzzy“+Enter → ný: 0 submit/0 beiðnir, **gömul: 1/1** (neikvæð viðmiðun á gamla kóðanum, óháð CC); lokaður listi+staðfest+Enter → 1 submit; fókus-opinn ósnertur reitur+Enter → 1 submit. Samræmist `results.json` CC í öllum 4 uppsetningum. |
| F2 `scrollIntoView` | **Stenst** | Kóði: effect eftir render, `open && activeOption`, `el?.scrollIntoView?.({block:"nearest"})`. 192/192 græn (óvarað kall felldi 6 próf hjá mér í fyrri umferð; varnarkallið gerir það ekki). Próf úthlutar/eyðir stubbnum, athugar `{block:"nearest"}` og réttan hnút (= `aria-activedescendant`) og 0 köll við Escape/víxl/fókus á hinn reitinn. |
| F3 síðuhopp | **Stenst, sönnun CC veik** | Sjá N2. Mín 360×500-mæling: ekkert endurtekið hopp; aðeins lágmarksskrun þegar virki valkosturinn fer undir brún. |
| F4 víxla-hnappur | **Stenst** | Diff: einn `<button type="button">` milli `PlaceField`-anna í `sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]`, Sýna leið `sm:col-span-3`, `rotate-90 sm:rotate-0`, `aria-label`+`title`, `h-10 w-10`. DOM-röð Frá < víxla < Til < Sýna leið (`compareDocumentPosition` + `results.json`). 360: staflað, hnappur 40×40 milli reita; 1280: hnappur á milli (x 620–660 milli 536 og 672). Sjá N1 um raun-`Tab`-röð og N4 um útlit. |
| F5 i18n | **Stenst** | Aðeins gildin breytt (IS „Víxla upphafsstað og áfangastað“, EN „Swap origin and destination“), lykill óbreyttur. `results.json` sýnir rétt nöfn í öllum fjórum uppsetningum. |
| F6 próf/raunvafri | **Stenst með athugasemdum** | 5 Enter-próf + 1 skrunpróf + 1 DOM-/heitapróf; raunvafri-skripta með frystu neti, `submit`-hlustara og beiðnatalningu, neikvæð viðmiðun, NOT_TESTED rétt merkt (N3, N4). |

### Mutation-niðurstöður

| Mutation (mín, á nýju prófunum) | Niðurstaða |
|---|---|
| F1 „breið“ regla Ripley (hvaða `open && !activeOption`) | **Fellur:** próf (4) fókus-opinn ósnertur reitur |
| F1 af | **Fellur:** próf (1) „xyzzy“ |
| F1 aðeins `filtering` / aðeins `query ≠ heiti` | Lifir — jafngilt: lokaður listi ⇒ `query` = staðfest heiti, svo skilyrðin tvö eru hegðunarlega eins í öllum mögulegum ástöndum |
| F2 `block:"start"` | **Fellur:** skrunprófið |
| F2 skruna líka þegar lokað / engin deps | Lifir — N3 |
| F4 `handleSwap` að engu | **Fellur:** 4 eldri próf (P3(d) o.fl.) |
| F5 EN-heiti aftur í gamla | **Fellur** — aðeins í eldra prófi (P3), ekki nýju |
| F5 IS-heiti aftur í gamla | **Lifir** — N3 |

### N1 — `Tab` úr opnum `PlaceField` lendir á `<body>` (raunverulegur, eldri galli; ákvörðun eiganda)

**Staðfest óháð, í Chromium, á *bæði* nýjum og gömlum kóða** (galli er ekki af völdum þessarar lotu): á lyklaborðsleið frá síðuhaus er röðin **A, Frá, BODY, víxla, Til, BODY, Sýna leið, …** — einn „týndur“ `Tab`-stoppistaður eftir hvorn reit. Músaopnun + `Tab` → `BODY` í 3/3 tilraunum á báðum reitum, 360 og 1280; engar page-villur. CC hefur rétt fyrir sér um orsök-svæðið (`onBlur` → `revert()` → listbox fjarlægður samstillt við fókusútreikning) og um að þetta er óháð F1–F4.
**Tvær leiðréttingar á orðalagi CC:** (a) „kemst ALDREI áfram“ er of sterkt — notandi missir **eitt** `Tab` við hvorn reit og kemst síðan áfram (röðin er rétt, með auka stoppi á `body`); (b) `results.json` CC sýnir `Frá → víxla` **án** `BODY` og aðeins `Til → BODY`, sem stangast á við skýrsluna („báðir reitir“) og mínar mælingar (báðir reitir). Skýrslan og JSON-ið eiga að vera samhljóða; ég treysti minni keyrslu.
**Tillaga CC prófuð af mér (raunvafri, 1280):** ein grein í `handleKeyDown`: `else if (e.key === "Tab") { if (open) revert(); }` (á undan `Escape`-greininni). Niðurstaða: röðin verður **A, Frá, víxla, Til, Sýna leið, Um, Blog, Skilmálar**; `Shift+Tab` til baka **Blog, Um, Sýna leið, Til**; gildi reita endurheimt (`Reykjavík (Rauðavatn)`, `Selfoss`); engin `BODY`-stopp. Þetta er prófað á afriti, **ekki** í repo. Óprófað: `Tab` með virkan valkost og með hálfskrifuðum texta (á að fara sömu leið og núverandi blur-`revert`), skjálesari.
**Tilmæli:** þetta uppfyllir beint „nothæft staðaval með lyklaborði“ í #492 og F4 („eðlileg `Tab`-röð“ er þá rétt í DOM en ekki í raunfókus). Ég mæli með smáu viðbótarverki: grein CC + jsdom-próf (`keyDown Tab` með opnum lista → listbox horfinn og `query` = staðfest heiti, fókus óstolinn) + ein raunvafra-keyrsla á Tab-röðinni. Þetta er **ákvörðun eiganda** (utan umfangs þessarar lotu skv. approved-v1); þangað til skal gátlisti #492 segja „lyklaborð: að hluta“, eins og CC gerir réttilega.

### N2 — F3-sönnun CC kannar ekki hættuna

`scrollJumpCheck` í `results.json`: á 1280 er síðan ekki skrunanleg (`scrollY` 0/0) og á 360×800 er listinn alveg innan sjónsviðs (90/90, 106/106). Hættan sem F3 nefndi — listi sem nær **neðan við sjónsvið** — er því ekki prófuð, og skýring CC („listbox er sjálft `overflow-auto` og tekur skrunið“) er ekki almennt rétt: `scrollIntoView` skrunar alla skrunanlega forfeður.
**Mín mæling (360×500, listinn nær niður í 515 > 500):** `scrollY` 308 við örvar 1–6, **322 við 7. ör** (+14 px, einu sinni), eftir það óbreytt; í lokin er virki valkosturinn innan `listbox` (`scrollTop` 162) **og** innan sjónsviðs (listbox-botn 501 ≈ viðmiðunarhæð 500). Þ.e.a.s. síðan skrunar lágmarkið sem þarf til að valkosturinn sjáist, engin endurtekin hopp. **F3 stenst; `scrollTop`-lausn er óþörf.** Krafa um orðalag: cc-report verður að hætta að fullyrða að síðan skruni aldrei; rétt fullyrðing er „skrunar aðeins lágmarkið þegar listinn flæðir yfir sjónsvið“.

### N3 — prófagöt (óbindandi, en heiðarlegt að skrá)

1. **Heitaprófið er innantómt gagnvart texta:** það ber heiti hnappsins saman við `translations.*.winterRouteSwapLabel` sjálft, svo IS-afturköllun lifir (mutation). Raunvafri-evidence notar bókstafi og er rétt, en jsdom-próf ætti að hafa a.m.k. eitt bókstafspar (IS+EN). Eina vörnin gegn EN-afturköllun er eldra próf.
2. **Skrunprófið** grípur ekki „skruna þegar lokað“ né „effect keyrir á hverri endurteikningu“ (báðar mutations lifa). Hvorugt er notendasýnilegt núna; skráð sem veikleiki, ekki lagfæring.
3. **Nýja víxla-prófið** staðfestir röð og nöfn en ekki ID-víxl/0 fetch; það er varið af eldri P3(d)-prófum (mutation „handleSwap að engu“ felldi 4). Í lagi.
4. **Enter-prófin** sanna aðeins `defaultPrevented` í jsdom; native hegðun sönnuð í vafra — eins og F6 bað um.

### N4 — útlit og evidence (ekkert sjónrænt PASS)

- Víxla-hnappur á 1280: `y 279–319` á móti input `y 273–315` — **~4 px neðar** en input-botn (`sm:self-end` á raði sem er hærri en input). Snyrtigalli, ekki blokker; ef eigandi sér þetta má lagfæra með `sm:self-center`/jöfnun við input í sama verki og N1.
- `form-*-open.png` eru element-skjáskot af `<form>` og **skera listann af** þegar hann flæðir út fyrir formkassann; þau sýna því ekki opinn lista að fullu. Nægir sem evidence um uppröðun, ekki um skrun/lista.
- 360: opinn Frá-listi hylur víxla-hnappinn — leyft af F4.
- 200%-proxy (640×450, DPR 2) er rétt merkt proxy; 640 CSS-px = `sm`-mörkin og engin lárétt yfirfall mælist. **Raunþysjun, snerting, skjálesari: NOT_TESTED**, með einu eigandaskrefi hvert í `results.json` — rétt skráð.

### N5 — eldri e2e-skrá

`tests/e2e/winter-route-ticket-502.spec.js` notar bókstafinn „Swap From and To“ (lína 139) og eldri native `<select>`-forsendur. CC merkir þetta rétt sem **þegar úr takti** við núverandi viðmót og breytti því ekki (utan umfangs). Ég keyrði hana ekki. Tilmæli: eigandi ákveður síðar hvort hún er uppfærð eða afskráð; ekki hluti af #492-lokum.

### Lokagátlisti #492

Allar heimildaskrár eru til (`ux-priority-source.md`, `result-review.md` (rót), `direct-flow/source.md`, `direct-flow/result-review.md`, `time-slider/source.md`, `time-slider/result-review.md`, `language-mvp-decision.md`, `route-map/result-review.md`). Ég las efni þeirra ekki nema route-map/result-review.md, svo ég get ekki staðfest að **hver lína** gátlistans sé rétt túlkuð; flokkunin fylgir hins vegar reglu Ripley (staðfest í þessari lotu / áður samþykkt með skráartilvísun / óleyst / óprófað), kortalotu-N3 og eigandasamþykki standa óbreytt, og eldri R1–R6 eru ekki endurvakin. Línur 1 og 8 eru réttilega ekki „staðfest“ að fullu: **lyklaborð = að hluta (N1)**, snerting/raunþysjun/skjálesari = óprófað. Línur 2–7 eru „áður samþykkt“ og ósnertar af þessari lotu (ekkert í diffinu snertir leiðarval, gögn, tímasleða, kort). **Fyrirvari mín:** ég get ekki sagt að gátlistinn sýni *engan* annan galla — aðeins að hann sýnir engan sem ég fann í þessari lotu.

### Staða og mörk

- **Samþykkjanlegt í þessari lotu** (Enter, skrun, víxla-hnappur, i18n) án frekari umferðar; engin ný dependency/backend/kortabreyting í diffi.
- **Opið:** N1 (eigandi ákveður; mitt tilmæli er að gera það) og orðalagsleiðrétting á cc-report (N1(a)(b), N2). #492 stendur **opinn**; ekkert commit/push/deploy/issue-close frá mér.
- Mín raunvafri-harness er ekki skripta CC; hún keyrir `WinterRoute` með stubbuðu neti og tiles, svo hún sannar hegðun síðunnar en ekki að `npm run dev`-uppsetning CC sé eins.
- **Næst:** Ripley/eigandi: (1) ákveða hvort `Tab`-lagfæringin (N1) fer í smáa viðbótarlotu; (2) leiðrétta cc-report-orðalag. Engin önnur review-umferð nema eigandi biður.

## Ripley — lokamat, 2026-11-30

**PASS fyrir samþykkta final-controls lotu; #492 í heild áfram opið.** F1/F2/F4/F5 leysa afmörkuð Enter/skrun/swap atriði. Kóðalestur staðfestir þrönga Enter-vörn, effect með optional scrollIntoView og viðeigandi open-vörn. Óháð Ripley-keyrsla: npx vitest run src/pages/WinterRoute.test.jsx src/pages/WinterRouteFixed.test.jsx --testTimeout=60000 — 125/125 í tveimur skrám. Jonesy 192/192 og native Chromium-neikvæð viðmiðun eru hans niðurstöður, ekki ný vafraprófun Ripley; lint/build/lib-próf áfram eignuð CC.

N1 er raunverulegur fyrirliggjandi Tab-fókusgalli, ekki regressíon þessarar lotu. Samþykkt prompt krefst sérstaklega eigandaákvörðunar fyrir innleiðingu annars fundins galla. Engin Tab-viðgerð eða ný promptlota því gerð sjálfkrafa. Minnsta tillaga er revert() á Tab án preventDefault, focused-próf fyrir hálfskrifað/virkt val og native Tab/Shift+Tab-athugun; Jonesy hefur prófað grunnlausn á afriti. Eigandi þarf að heimila þessa viðbót áður en hún er innleidd. Ekki kalla #492 lyklaborðsklárt fyrr en þetta er afgreitt.

N2 of sterkar fullyrðingar leiðréttar í dagsettri cc-report viðbót (BODY-stopp/munur JSON vs review/lágmarksskrun). N3 prófaherðing og N4 ~4px jöfnun eru óbindandi og stofna ekki nýja lotu. N5 eldri #502 e2e utan umfangs. Raun200%/snerting/SR áfram NOT_TESTED; eigandasamþykki korts og N3 kortamerkjatakmörkun standa.

Lokagátlistinn er ekki sjálfstætt fullt PASS á #492: tilvísun í language-mvp-decision staðfestir fyrirkomulag tungumálavals, ekki öll þýðingar-/persistence-próf; rótarskýrsla geymir eldri óafgreidd R1–R6 og direct-flow leysir tilkynningakröfur að hluta af hólmi. Ekki túlka almenna setningu CC um að öll R1–R6 séu leyst sem sjálfstæða staðfestingu. Ekki endurvekja þau sjálfkrafa; lokun miðans þarf nákvæmt mat á gildandi kröfum og skráðum mörkum.

CURRENT CLOSED fyrir afmarkaða lotu; #492 ekki lokaður. Næst eigandi ákveður litla Tab-viðbót. Enginn commit/push/deploy/GitHub-aðgerð.
