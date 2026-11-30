# #492 — Staðaval og víxla-hnappur: lokaprompt í review

Ripley, 2026-11-30. Eigandi heimilaði þessa afmörkuðu lokalotu með „Flott gerðu það“. PROMPT_REVIEW: þetta skjal er ekki framkvæmdarheimild. Jonesy yfirfer; Ripley gefur síðan út approved-prompt-v1 samkvæmt README. Ekki endurkeyra eldri approved prompt.

## Markmið og staðfest staða

Klára tvö eftirstandandi samskiptaatriði úr #492 með minnstu réttu breytingu á núverandi WinterRoute, síðan skila sannri lokastöðu miðans. Entry point er núverandi /winter-route, Frá/Til-formið. Engin ný síða.

Lifandi #492 var lesinn 2026-11-30 í fyrri stöðuathugun. Kröfur: víxla-hnappur milli reita í tölvu, skýrt aðgengisheiti og nothæft staðaval með lyklaborði. Eldri UX-yfirferð skráði Enter/scroll-galla. Kóðalestur staðfestir í src/pages/WinterRoute.jsx: PlaceField hindrar Enter aðeins með activeOption; ekkert scrollIntoView; víxla-hnappur er í submit-röð eftir báða reiti. translations.winterRoute.js notar enn „Víxla Frá og Til“.

Kortalotan er PASS/CLOSED og eigandi samþykkti hana. Direct-flow er PASS. Tímasleðakóði samþykktur afmarkað, eldri sönnunargöt skráð. Sameiginlegt IS/EN í stillingum nægir samkvæmt eigandaákvörðun 26. nóvember. Engin sérrofalota. Landsþekja tilheyrir #493. Ekki enduropna þessar samþykktu ákvarðanir.

## Framkvæmd eftir samþykki

1. Lestu AGENTS.md, docs/ai/README.md, CURRENT og viðeigandi eldri niðurstöður áður en skrifað er. Staðfestu núverandi diff svo eigandabreytingar varðveitist. Engin reset/stash/checkout/commit/push. Endurstaðfestu smátt að gallarnir séu enn til; ef þeir eru þegar rétt leystir, varðveittu lausn og prófaðu hegðunina.
2. Í PlaceField: Enter á virka tillögu velur hana og sendir ekki form. Enter án virkrar tillögu má ekki senda form meðan listinn er opinn eða sýnilegur query er ekki staðfest heiti. Notaðu preventDefault á þessum skilyrðum; ekki staðfesta fyrsta leitarniðurstöðu eða gamla staðinn sjálfkrafa. Varðveittu núverandi blur/Escape-endurheimt, click/touch-val og aðgreiningu query frá staðfestu ID. Með lokaðan lista og staðfest heiti má núverandi venjuleg submit-hegðun haldast.
3. Þegar örvar velja virka tillögu í opnum lista skal hún færast innan sýnilegs listahluta með scrollIntoView({ block: "nearest" }) eða sambærilegri lítilli staðbundinni lausn. Haltu fókus í input og aria-activedescendant réttu; enginn skrunhlaup við lokaðan lista. Ekki búa til almennt combobox-framework eða bæta dependency.
4. Færðu eina núverandi víxla-aðgerð milli Frá og Til í tölvu, á skýran stað í síma. Ein focusanleg aðgerð, eðlileg DOM-/Tab-röð Frá → víxla → Til → Sýna leið; ekki tveir responsive afritaðir hnappar. Varðveittu confirmed draft-ID skipti, niðurstöðu fyrri applied leiðar þar til Sýna leið er valið og núverandi fetch/race-varnir. IS aðgengisheiti „Víxla upphafsstað og áfangastað“, EN samsvarandi „Swap origin and destination“, í núverandi i18n. Engar breytingar á gagnasóknarreglum eða leiðavalkostum.

## Markpróf og lítil raunstaðfesting

- Nýtt regression-próf: query „xyzzy“, engin virk tillaga, Enter er defaultPrevented og engin ný fetch/leiðarstaðfesting; endurtaktu við opinn lista án virks vals. Ekki láta jsdom fireEvent eitt og sér vera sönnun fyrir native form-submit: athugaðu cancelled event og staðfestu native hegðun í vafra hér að neðan.
- Virk tillaga + Enter velur rétt ID, hindrar submit; Escape/blur varðveitir fyrri hegðun. ArrowDown/Up lætur rétt option fá scrollIntoView með nearest; stubbaðu aðferð í jsdom ef þarf og hreinsaðu stubba. Próf á lokuðum lista veldur ekki skrun-aðgerð.
- Swap-próf staðfestir rétt IS/EN-heiti, bæði staðfest ID víxlast og engin sjálfvirk gagnasókn. Uppfærðu eldri heitisvæntingar með skýrri ástæðu. Ekki breyta öðrum prófum til að fela bilanir.
- Keyrðu viðeigandi WinterRoute staðavals-/fixed/parity-próf og lint á snertum skrám; build einu sinni fyrir breytta uppsetningu. Ekki fullsuite/mutation-herferð eða óumbeðna CI-hreinsun.
- Raunvafri með frystum fyrirliggjandi STUB-gögnum, raunviðmóti og stubbuðum tiles/API, engin lifandi Vegagerðar-/veðurköll: 360 og 1280 á IS/EN. Staðfestu swap-röð, listaskrun með örvum, Enter án vals veldur ekki native submit, venjulegt val + Sýna leið virkar. Vistaðu fá skjáskot og stuttar endurkeyranlegar leiðbeiningar undir final-controls/evidence/, ekki nýtt framework. Við 200% raunvafraþysjun athugaðu staðaval og veðurgildi án efnisafskurðar; CSS zoom eða deviceScaleFactor er ekki sönnun fyrir vafraþysjun. Ef raunþysjun/touch/SR er ekki prófað, skráðu NOT_TESTED nákvæmlega og einfalt eigandaskref. Engin tilbúin PASS eða óendanleg evidence-lota.

## Lokastaða #492 og mörk

Skrifaðu stutt cc-report.md með breytingum, prófum og takmörkum. Þar fylgi lokagátlisti með heimild í nýjustu #492-kröfum og eigandaákvörðunum: staðaval, leiðarval/niðurstöðuauðkenni, sýnilegar tilkynningar, tafla/tími/tímasleði, IS/EN, kort og aðgengi. Flokkaðu sem staðfest í þessari lotu, áður samþykkt (með skráartilvísun), raunverulegur óleystur galli eða óprófað. Ekki telja allar óhakaðar GitHub-línur óinnleiddar. Eldri R1–R6 hafa að hluta verið leystar eða eldri samantektarkröfur leystar af hólmi með direct-flow; ekki endurvekja þá alla sem sjálfvirkt framkvæmdarumfang. Réttu skýrsluofmat en varðveittu sögu. Kortalotu-N3 stendur samþykkt takmörkun, ekki ný viðgerð.

Engin backend/gagnaveita/leiðaþekja/scoring/gating/ETA/kort-endursmíði, ný dependency eða GitHub-skrif. Ef lokagátlisti sýnir annan raunverulegan óleystan galla, skráðu áhrif og minnstu leiðréttingu en ekki innleiða utan þessara tveggja atriða. Eigandi ákveður aukið umfang. Óbindandi polish og prófunarherðing hindra ekki MVP. Enginn commit/push/deploy/issue-close. Skila CC_COMPLETE og stoppa; #492 er ekki sjálfkrafa lokaður. Fyrir þriðju review-umferð gildir eigandacheckpoint README, ekki sjálfvirkur hringur.

## Jonesy — review

Bíður yfirferðar. Meta aðeins réttmæti þessarar þröngu MVP-lotu og viðeigandi prófunar, ekki hækka umfang í almenna endurhönnun.

---

## Jonesy review — umferð 1 (2026-11-30)

**Niðurstaða: SAMÞYKKJANLEGT með 6 bindandi viðbótum (F1–F6) fyrir approved-prompt-v1.** Umfangið er rétt þröngt (Enter, skrun, víxla-hnappur + heiðarlegur lokagátlisti) og ekkert af því krefst backend-, gagna- eða kortabreytinga. Lýsing Ripley á núverandi kóða stenst. Tvö atriði eru þó **tvíræð eða hættuleg eins og þau standa** (Enter-reglan við fókus-opnun, og `scrollIntoView` í jsdom) og ég legg til nákvæmt orðalag.

**Merking.** *Sandbox (mitt):* las `src/pages/WinterRoute.jsx` (`PlaceField`, `handleSwap`, formið), `translations.winterRoute.js`, `WinterRoute.test.jsx`; keyrði eina prófun (F2). *Ekki gert:* engin keyrsla á appinu í vafra, ekkert ESLint/build/git/GitHub; ég las ekki lifandi #492 (Ripley vísar í fyrri stöðuathugun).

### Staðfest við kóðalestur

| Fullyrðing Ripley | Niðurstaða |
|---|---|
| Enter hindrað aðeins með `activeOption` | **Rétt:** `if (open && activeOption) { preventDefault; commit }`, annars fellur Enter í gegn. Galli: skrifað „xyzzy“ → `flat` tómur → `activeOption` óskilgreint → Enter sendir formið með **gömlu staðfestu ID** (listinn sýnir „engar niðurstöður“, en leitin er send á fyrri stað). |
| Ekkert `scrollIntoView` | **Rétt** (ekki til neins staðar í `src/`). Valkostirnir eru í `max-h-60 overflow-auto` lista; 11 staðir + hópanöfn flæða yfir. |
| Víxla-hnappur í submit-röð eftir báða reiti | **Rétt:** sér `flex`-röð með Sýna leið, undir `grid sm:grid-cols-2`. |
| „Víxla Frá og Til“ | **Rétt** (IS); EN „Swap From and To“. Lykillinn `winterRouteSwapLabel`; tvær prófaskrár (`WinterRoute.test.jsx`, `WinterRouteFixed.test.jsx`) nota **lykilinn**, ekki bókstaf — nafnbreyting fylgir án prófabreytinga. |
| Víxl les/skrifar aðeins staðfest `draftFrom/draftTo` | **Rétt**; engin gagnasókn í `handleSwap`; `winterRouteSelectionChangedNotice` birtist sjálft þegar drög ≠ applied. |

Invariant sem ég treysti á: **lokaður listi ⇒ `query` = staðfest heiti** (`commit`/`revert` setja `open=false` og `query`; innsláttur opnar alltaf). Þess vegna er „sýnilegur query er ekki staðfest heiti“ alltaf opið ástand.

### Bindandi viðbætur

**F1 — Enter-reglan: þrengja, ekki „meðan listinn er opinn“.** `onFocus` opnar listann **alltaf** (activeIndex −1, `filtering=false`, `query` = staðfest heiti). Orðalagið „Enter án virkrar tillögu má ekki senda form meðan listinn er opinn“ myndi því gera Enter að **engri aðgerð** í reit sem var aðeins fókusaður — án endurgjafar — þótt textinn sé sannur. Binda: `preventDefault` þegar `open && !activeOption && (filtering || query ≠ staðfest heiti)` (notandi hefur skrifað og engin tillaga er virk). Fókus-opinn ósnertur reitur + Enter → **submit leyft** (ID eru sönn). Ef Ripley vill strangari reglu skal það skráð sem ákvörðun með prófi á fókus-Enter. Sömuleiðis: núverandi `setActiveIndex(0)` við innslátt gerir **fyrstu sýnilegu niðurstöðu að *auðkenndri* virkri tillögu** (highlight + `aria-activedescendant`); Enter staðfestir hana. „Ekki staðfesta fyrstu niðurstöðu sjálfkrafa“ skal túlkað sem *engar/engin virk tillaga* — **ekki** fjarlægja virkja-fyrstu-hegðunina (það væri hegðunarbreyting utan umfangs).

**F2 — `scrollIntoView` brýtur núverandi jsdom-próf ef það er óvarið (sannað).** jsdom hefur ekki `Element.prototype.scrollIntoView`. Ég setti óvarið `el.scrollIntoView({block:"nearest"})` í effect í `PlaceField` í mínu afriti: **6 núverandi próf í `WinterRoute.test.jsx` féllu** (`TypeError: el.scrollIntoView is not a function`) — líka innsláttarpróf, því innsláttur setur `activeIndex=0` og effectið keyrir þá. Krafa: vörn (`el?.scrollIntoView?.({ block: "nearest" })` eða `typeof`-athugun), **ekki** með breytingu á `setupTests.js` til að fela það. Keyra scroll í `useEffect`/`useLayoutEffect` **eftir render** (ekki í `keydown`, því listinn er ekki til við fyrstu ↓), aðeins þegar `open && activeOption`; lokaður listi/víxl/skipti á staðfestu gildi kalla ekki skrun.

**F3 — síðuhopp.** `scrollIntoView({block:"nearest"})` skrunar **alla** skrunanlega forfeður, líka síðuna: á síma með listann hálfan neðan við sjónsvið getur síðan hoppað við hverja ör. Ripley heimilar „eða sambærilega litla staðbundna lausn“ — binda: raunvafra-athugun skráir `window.scrollY` fyrir/eftir örvaskrun (360×640 með listann nálægt neðri brún) **og** að virki valkosturinn sé innan `listbox` rect. Ef síðan hoppar: skipta yfir í `listbox.scrollTop`-útreikning (option er innan `absolute` listans, svo `offsetTop/offsetHeight` duga) innan þessarar lotu.

**F4 — víxla-hnappur, nákvæm útfærsla.** Einn `<button type="button">` (ekki tveir): færa inn í formgridið **milli** `PlaceField`-anna svo DOM-röð sé Frá → víxla → Til → Sýna leið. `sm:` þrjár dálkar (`grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]`), hnappur `sm:self-end` (í línu við *input*, ekki við merkimiða); Sýna leið `sm:col-span-3`. Sími: raðað Frá / víxla / Til / Sýna leið; „⇄“ vísar til hliðar milli staflaðra reita — snúa 90° undir `sm` með CSS á **sama** hnapp (`rotate-90 sm:rotate-0`) eða nota „⇅“. Snertiflötur ≥ 40 px; listi Frá-reitsins (`absolute z-10`) má hylja hnappinn meðan hann er opinn (eðlilegt). **Athugið:** 200 % raunþysjun á 1280 = 640 CSS-px = nákvæmlega `sm`-mörkin → þrjár þröngar dálkar; skoða sérstaklega.

**F5 — i18n.** Halda lyklinum `winterRouteSwapLabel`, breyta aðeins gildum: IS „Víxla upphafsstað og áfangastað“, EN „Swap origin and destination“. Valkvætt `title` með sama texta (músanotendur; hnappurinn sýnir aðeins „⇄“). CC skal `grep`-a `Víxla Frá og Til|Swap From and To` í `src/`, `tests/` og núverandi evidence-skriptum; **eldri evidence-skriptur úr fyrri lotum má ekki breyta** (saga) — ef þær nota gamla nafnið, skrá í cc-report að þær keyra ekki lengur óbreyttar.

**F6 — próf og raunvafri (útfærsla á „Markpróf“).**
- *Enter-fylki (jsdom, `fireEvent.keyDown` skilar `false` ef `preventDefault`):* (1) „xyzzy“ + Enter → prevented, 0 fetch, staðfest ID óbreytt, „engar niðurstöður“ sýnilegt; (2) hlutainnsláttur með samsvörun + Enter → commit á auðkennda, prevented, ID breytt; (3) lokaður listi + staðfest → **ekki** prevented (submit gerist, ein sókn); (4) fókus-opinn ósnertur reitur + Enter → ekki prevented (F1); (5) Escape/blur endurheimta óbreytt. Ath.: `@testing-library/user-event` er **ekki** uppsett og jsdom framkvæmir ekki native „implicit submission“ á `keydown`, svo jsdom sannar aðeins `defaultPrevented`.
- *Native sönnun í raunvafra:* `submit`-hlustari á formið + talning á stubbuðum `/api/winter-route*`-beiðnum; „xyzzy“+Enter → 0 submit/0 beiðnir; lokaður listi+Enter → 1. **Neikvæð viðmiðun:** keyra sömu skriptu á *núverandi* kóða *áður* en breytt er (á að sýna 1 submit í „xyzzy“-tilvikinu) — sannar að skynjarinn sé ekki innantómur og að gallinn sé raunverulegur.
- *Skrun-próf:* `scrollIntoView` er `undefined` í jsdom, svo `vi.spyOn` virkar ekki — **úthluta** `Element.prototype.scrollIntoView = vi.fn()` í próf og **eyða** í `afterEach`; staðfesta köll með `{ block: "nearest" }` á þáttinn sem `aria-activedescendant` bendir á (↓×n, ↑), og **0 köll** við lokaðan lista, víxl og skipti á staðfestu gildi.
- *Swap-próf:* IS+EN aðgengisheiti með `getByRole("button",{name})`; **bæði** ID víxlast; 0 fetch; fyrri applied niðurstaða stendur þar til Sýna leið; DOM-röð með `compareDocumentPosition` (Frá < víxla < Til < Sýna leið). Tab-röð sjálf er aðeins sönnuð í vafra (`document.activeElement` eftir hvert Tab).
- *Þrjár afturkallanir (ekki herferð):* afturkalla hverja breytingu (Enter-reglu, skrun, DOM-röð) einu sinni og staðfesta að nýtt próf falli.
- *Raunvafri:* sömu skilmálar og í kortalotu (frystur klukka, stubbuð tiles/API, 0 lifandi köll; endurnýta `direct-flow/evidence`-uppsetningu). 360 og 1280 × IS/EN. Skrá: `window.scrollY` og listbox-`scrollTop` við örvaskrun, rect-innihald virks valkosts, Tab-röð, rects víxla-hnapps (milli reita ≥ `sm`, staflað á 360, engin skörun, `font-size` ≥ 16 px á input óbreytt), **element-skjáskot af formsvæðinu með listann opinn** (ekki heilsíða). **200 %-proxy:** 640×~450 CSS-px með DPR 2 er lögmætur *útlitsvaramaður* (rétt breidd og `sm`-mörk) en **ekki** vafraþysjun — merkja sem „proxy“; raunþysjun, snerting og skjálesari = NOT_TESTED með einu eigandaskrefi („Ctrl/Cmd + upp í 200 % á /winter-route; opna Frá-listann, velja stað, lesa veðurgildin“).

**Lokagátlisti (kafli „Lokastaða #492“):** Ripley skal nefna í approved-prompt **nákvæma heimild** fyrir gátlistann — annað hvort skrá þar sem kröfur lifandi #492 voru vistaðar eða kröfulínurnar sjálfar — því CC á annars að „vísa í #492“ án þess að geta sannreynt heimildina. Hver „áður samþykkt“ lína vísi í **skrá sem er til** (CC athugar slóðina), og atriði sem aðeins eigandi hefur metið (útlit korts, tilkynningar í raun) merkjast „eigandamat“, ekki „staðfest“. Kortalotu-N3 og eigandasamþykki standa óbreytt; CC enduropnar þau ekki.

### Það sem stenst óbreytt
Engin enduropnun samþykktra lota; engin ný dependency eða backend; „ekki fullsuite“ er rétt (PlaceField er aðeins notað af 6 WinterRoute-prófaskrám — keyra þær allar, því F2-hættan snertir þær); CC_COMPLETE og stoppa; #492 lokast ekki sjálfkrafa; ekkert commit/push/GitHub.

### Mörk
Ég hef ekki séð raunútlit víxla-hnapps eða lista í vafra; F4-útfærslan er tillaga, ekki sönnun á útliti. Ekkert sjónrænt PASS. Allar tölur um prófafjölda koma frá CC síðar.

**Næsta:** Ripley gefur út `approved-prompt-v1.md` með F1–F6 (orðrétt eða með afmörkuðum frávikum og ástæðu); engin önnur review-umferð nema eigandi biður.
