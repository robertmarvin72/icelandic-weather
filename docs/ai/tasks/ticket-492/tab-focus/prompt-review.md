# #492 — Tab-fókus í staðavali: prompt í Jonesy-review

Ripley, 2026-11-30. Eigandi heimilaði þessa viðbót með „ok gerðu það“ eftir skýringu á Tab-galla. PROMPT_REVIEW, ekki framkvæmdarheimild. Jonesy metur APPROVED/REVISE; Ripley gefur út approved-prompt-v1 áður en CC framkvæmir.

## Markmið og heimildir

Eitt afmarkað verk: lagfæra náttúrulegt Tab/Shift+Tab-flæði úr opnum Frá/Til-reitum á /winter-route. Núverandi entry point er form síðunnar, engin ný síða.

Lestu AGENTS.md, docs/ai/README.md og CURRENT. Heimildir: docs/ai/tasks/ticket-492/final-controls/result-review.md, sérstaklega Jonesy N1 og lokamat Ripley; final-controls/cc-report.md með leiðréttingu Ripley. Jonesy staðfesti í raun-Chromium að opinn PlaceField missir eitt Tab-stopp á BODY eftir reit; notandi kemst síðan áfram. Ekki endurtaka gömlu röngu fullyrðinguna „kemst aldrei áfram“. Jonesy prófaði revert() á Tab á afriti og sá rétta röð. Það er hans sönnun, ekki prófun CC eða innleiðing í repo.

Kóðalestur Ripley: PlaceField.handleKeyDown hefur Enter/örvar/Escape en enga Tab-grein. onFocus opnar lista; onBlur kallar revert sem fjarlægir listann. Tæknileg orsök Chromium-fókushegðunar er tilgáta; mæld hegðun og rétt native röð eru samþykktarskilyrðin.

## Minnsta framkvæmd eftir samþykki

1. Staðfestu núverandi kóða/diff read-only og varðveittu eigandabreytingar. Endurnýttu núverandi PlaceField/revert, enginn almennur fókusrammi.
2. Fyrsta lausn: Tab-grein í handleKeyDown sem kallar revert() ef listi er opinn, áður en native fókusflakk fer fram. Sama fyrir Shift+Tab. Ekki preventDefault, engin handvirk document.focus/timeout/focus-trap, engin sjálfvirk staðfesting virkrar tillögu. Fyrri staðfest ID haldast, sýnilegt query endurheimt í staðfest heiti og listi lokast. Native vafri flytur fókus í rétta átt.
3. Varðveittu samþykkt Enter/fyrsta-auðkennda-val/örva/skrun/Escape/blur/click/swap-hegðun. Tab má hvorki sækja gögn né senda form eða breyta applied niðurstöðu. Ekki endursmíða formið eða laga 4px hnappajöfnun, gömul e2e-próf, kort eða aðra fundna galla.
4. Ef einföld lausn leysir ekki mælda native hegðun, skráðu nákvæmt tilvik og minnstu nauðsynlegu leiðréttingu; STOP áður en stærri fókus-/formendursmíði hefst. Ekki gera villandi PASS á jsdom eingöngu.

## Focused staðfesting

- Jsdom-próf fyrir báða reiti: Tab og Shift+Tab með opinn ósnertan lista, hálfskrifaðan query með virkri tillögu og query án samsvörunar. Listi lokast, query = staðfest heiti, ID óbreytt, defaultPrevented false, ekkert submit/fetch. Endurnýta fixtures og helpers. Eitt parametrískt próf er nóg fyrir tilvikin, ekki nýr prófunarrammi. Lokaður listi + Tab helst ótruflaður. Jsdom sannar ekki native fókusflakk.
- Keyrðu WinterRoute.test.jsx og WinterRouteFixed.test.jsx, ásamt lint á snertum app-/prófaskrám. Ekki fullsuite, build nema breyttar imports/uppsetning réttlæti það, eða mutation-herferð.
- Ein lítil raun-Chromium keyrsla með raun WinterRoute og fyrirliggjandi STUB-API/tiles; engin lifandi veður-/Vegagerðarköll. Endurnýta final-controls/evidence uppsetningu en vista nýja litla skriptu/JSON undir tab-focus/evidence; ekki breyta eldri sögu eða krefjast nýs skjáskotafylkis.
- Raunvafri: 360 og 1280, IS og EN. Frá → víxla → Til → Sýna leið með Tab, og gagnstæð röð með Shift+Tab; enginn BODY-stopp, input heldur ekki fókus eftir Tab. Prófa einnig hálfskrifað og virkt val í báðum reitum: endurheimt staðfests texta/ID, engin óviljandi staðfesting. Skrá document.activeElement eftir hvert skref með ID/role/heiti, staðfest ID fyrir/eftir og fetch/submit-talningu. Ekki aðeins álykta Tab-röð út frá DOM-röð.
- Neikvæð viðmiðun nægir úr fyrirliggjandi Jonesy N1; ekki ný sjálfvirk mutation á vinnuskrá eða endurkeyra eldri evidence-skriptu sem mutar appið. Ný próf eiga að grípa skort á Tab-lokun; engin viðbótar mutation-krafa.
- Raunsnerting/skjálesari/raun200% eru ekki sönnuð af þessu; halda NOT_TESTED þar sem við á. Ekki víkka þessa lotu í almenna aðgengisúttekt.

## Afhending og STOP

Skrifaðu stutta tab-focus/cc-report.md með diff-samantekt, nákvæmum prófum og native niðurstöðum. Vísaðu í fyrri final-controls-gátlista; uppfærðu aðeins stöðu Tab-atriðis með nýrri dagsettri niðurstöðu í þessari skýrslu. Ekki fullyrða fullt lyklaborðs-/skjálesara-PASS eða að allar kröfur #492 séu afgreiddar. Fyrri skýrslur óbreytt saga.

Engar nýjar dependencies, backend/gagnaveitur/leiðaþekja/gating/scoring/ETA, korta-/sleða-/ISEN-breytingar eða GitHub-skrif. Kortalotu-N3 og eigandasamþykki standa. Aðrir raunverulegir gallar skráðir með áhrifum, ekki innleiddir sjálfkrafa. Optional herðing/polish hindrar ekki MVP.

CC fylgir CURRENT READY_FOR_CC -> CC_IN_PROGRESS -> CC_COMPLETE með skýrsluslóð; stoppar fyrir Jonesy-result-review og Ripley-lokamat. Enginn commit/push/deploy/issue-close. #492 lokast ekki sjálfkrafa. Eigandi hefur nú sérstaklega heimilað Tab-viðbótina eftir fyrri lotu; það heimilar ekki ótakmarkaðar review-umferðir. Checkpoint README gildir áfram fyrir þriðju umferð sama deliverable.

## Jonesy-review

Bíður fyrstu yfirferðar. Meta þrönga lausn og native sönnun, ekki enduropna samþykktar lotur.

---

## Jonesy review — umferð 1 (2026-11-30)

**Niðurstaða: SAMÞYKKJANLEGT með 6 bindandi viðbótum (T1–T6) fyrir approved-prompt-v1.** Umfangið er rétt þröngt og ekkert þarf að víkka. Tveir hlutir í prompt standast þó ekki mælingu mína: **orsökin er ekki lengur tilgáta** (T1) og því er til **enn minni lagfæring** en `Tab`-grein, og **`Shift+Tab` var aldrei bilað** (T2). Aðrar fullyrðingar um minn N1 standast.

**Merking.** *Sandbox (mitt):* eigið Chromium-harness (Chromium 158, Playwright) á *sömu* `WinterRoute`-síðu úr staged skrám (óbreyttar frá final-controls: `WinterRoute.jsx` 86590 B, mtime óbreytt), `/api/**` stubbað, 0 lifandi köll; fjórar útgáfur hlið við hlið: óbætt, A (`Tab` → `revert()`), B (`tabIndex={-1}` á listbox). Las `WinterRoute.jsx` (`PlaceField`: `onFocus`, `onBlur`, `handleKeyDown`, listbox-markup). *Ekki gert:* engin keyrsla á jsdom-prófum fyrir tab-focus (þau eru ekki til), ekkert ESLint/build/git/GitHub, ekkert á Firefox/Safari/snertingu/skjálesara.

### Það sem stenst (mælt)
- N1-fullyrðingin: opinn `PlaceField` missir eitt `Tab`-stopp á `<body>` eftir reit og notandi kemst síðan áfram. Endurmælt: Frá → **BODY** → víxla → Til → **BODY** → Sýna leið (1280 og 360).
- Tillaga A (`Tab` → `revert()`): rétt röð **Frá, víxla, Til, Sýna leið, Um, Blog**, gildi endurheimt, 0 beiðnir, engin `preventDefault` nauðsynleg.
- Smellur á valkost velur enn rétt (`Hólmavík`), bæði óbætt og með A/B.

### T1 — orsökin er mæld: skrunanlegur `listbox` er `Tab`-stopp

Listbox er `div role="listbox"` með `max-h-60 overflow-auto` og **enga fókusanlega afkomendur** (valkostir hafa ekki `tabindex`). Chromium gerir slíkan skrunhólf lyklaborðs-fókusanlegt (mér er kunnugt um að það kom upp úr Chrome ~130; ég staðfesti aðeins hegðun í 158). Mæling: óbreyttur listi við fókus `scrollHeight` 476 > `clientHeight` 238, `tabindex` `null` → `Tab` úr inputnum beinist að listboxinum, `onBlur` kallar `revert()` og **fjarlægir hann** áður en hann fær fókus → fókus týnist á `<body>`. Sönnun á orsökinni: **stuttur listi** (skrifa „Hólm“ → 1 valkostur, `scrollHeight` ≤ `clientHeight`) → `Tab` fer **beint** á víxla-hnappinn, enginn BODY-stopp; sama gildir um „engar niðurstöður“-ástand. Gallinn kemur því **aðeins fram þegar listinn flæðir** (fókus-opinn ósnertur listi og löng síuð niðurstaða).
**Afleiðing fyrir prompt:** (a) skráið orsökina sem *mælda* (með fyrirvara um aðrar vafraútgáfur), ekki tilgátu; (b) **fyrsta lausn skal vera `tabIndex={-1}` á listbox-`div`** (ein eigind, engin ný lyklagrein, engin háð `e.key`); `Tab`-grein Ripley (A) verður **varaleið** ef B dugar ekki í raunvafra CC. Báðar prófaðar hjá mér á 1280 og 360: B gefur **sömu rétta röð** og A (Frá, víxla, Til, Sýna leið, Um, Blog), músaval óbreytt. B hefur ekki hliðaráhrif A: með A lokar `Control+Tab` (þegar vafri skilar lyklinum til síðunnar) listanum og endurheimtir query **meðan inputinn heldur fókus** (mælt: `aria-expanded` false, fókus óbreyttur) — vægt, en óþarft með B. B lagar líka tilvik þar sem fókus færist án `Tab`-lykils (t.d. „Next“ á sýndarlyklaborði; óprófað, NOT_TESTED).
Ef CC velur A engu að síður: skilyrði `e.key === "Tab" && !e.ctrlKey && !e.altKey && !e.metaKey`.

### T2 — `Shift+Tab` var aldrei bilað; ekki kalla það „lagað“

Mæling á **óbættum** kóða, 1280 og 360 (frá Sýna leið aftur á bak): Til → víxla → Frá → fyrri hlekkur, **enginn BODY-stopp** (listinn er *á eftir* inputnum í DOM-röð, svo bakvegur rekst ekki á hann). Skal skráð: `Shift+Tab` er **regression-vörn**, ekki lagfæring. Raunvafri-fylkið heldur báðum áttum (Ripley bað um það), en neikvæð viðmiðun gildir aðeins fyrir *áfram*-átt. Prófið og skýrslan mega ekki fullyrða að `Shift+Tab` hafi bilað.

### T3 — raunvafri: neikvæð viðmiðun í *sama* harness og inngönguleiðir

`results.json` í final-controls sýndi `Frá → víxla` **án** BODY og aðeins `Til → BODY`; ég get hvergi endurskapað það — í þremur inngönguleiðum (lyklaborð úr fyrri hlekk, `.focus()`, smellur) fékk ég BODY eftir Frá. Það þýðir að **eldra harness CC gat ekki séð gallann áreiðanlega**, svo að treysta „neikvæðri viðmiðun úr N1“ (mín tala, annað harness) nægir ekki fyrir *nýja* skriptu. Binda:
1. Ný skripta byrjar á **lyklaborðsleið** (`Tab` frá hlekknum á undan Frá, ekki `.focus()`), skráir `document.activeElement` (tag, id/role/heiti) eftir **hvert** `Tab`/`Shift+Tab`, og prófar að minnsta kosti einn inngang með smelli á reitinn.
2. **Ein handvirk, stutt neikvæð viðmiðun í sama harness:** fjarlægið lagfæringuna (ein Edit), keyrið skriptuna einu sinni og staðfestið að hún sýni BODY-stoppin tvö, endurheimtið strax og staðfestið `cmp`/byte-jöfnun. Þetta er ekki „ný sjálfvirk mutation í skriptu“ (sem Ripley útilokar) heldur ein handvirk afturköllun — án hennar er eina sönnun þess að skynjarinn sé ekki innantómur sú að hann hafi *ekki* séð gallann síðast.
3. Fylki: 360 og 1280 × IS/EN; **opinn ósnertur (flæðandi) listi** í báðum reitum er skyldutilvik (hann er eina ástandið sem sýnir gallann); hálfskrifað með virkum valkosti og engum samsvörunum eru regression-tilvik (mældu ekki gallann fyrir, en sönnuð endurheimt: query = staðfest heiti, ID óbreytt, 0 beiðnir/submit — mælt hjá mér á „hólma“-tilvikinu).
4. Skrá `listbox`-`scrollHeight`/`clientHeight` í opnu ástandi svo sjáist að listinn flæði (annars sannar keyrslan ekkert).

### T4 — jsdom-próf: forðast tóma sönnun

jsdom hvorki flytur fókus né sendir `blur` við `fireEvent.keyDown`. Því:
- **Ef B:** próf sem staðfestir `getByRole("listbox")` með `tabindex="-1"` í báðum reitum og opnu ástandi (grípur afturköllun á B). Jsdom sannar ekki native röð; það gerir vafrinn (T3).
- **Ef A:** prófið kallar `fireEvent.keyDown(input,{key:"Tab",shiftKey})` **án** `fireEvent.blur` og staðfestir *strax* að listi sé lokaður og query = staðfest heiti (blur-`revert` má ekki dylja skort á greininni); `keyDown` skilar `true` (ekki prevented); ekkert fetch/submit; lokaður listi + Tab = engin breyting. Ein parametrísk tafla (reitur × `shiftKey` × ástand) nægir.
- Í báðum tilvikum **ein** stutt, handvirk afturköllun (A: fjarlægja greinina; B: fjarlægja `tabIndex`) til að sjá að nýja prófið falli — Ripley krefst engrar mutation-herferðar og það er heldur ekki hér; þetta er ein afturköllun í sama verki og T3(2).

### T5 — mörk umfangs og heiðarleg skráning

Aðeins ein breyting (B, eða A sem vara) í `PlaceField`. **Ekki** laga það sem ég fann til hliðar: óbreytt hegðun í dag að **smellur á jaðar/padding listans lokar honum og sendir fókus á `<body>`** (mælt óbætt og með A/B) — skrá sem sérstakan, óleystan lítinn galla með áhrifum, ekki laga hér. Ekki breyta `onBlur`/`revert`. Engar breytingar á víxla-hnapps-staðsetningu (4 px), e2e-skrá #502, korti né i18n.

### T6 — gátlisti og fullyrðingar í cc-report

Uppfæra aðeins Tab-atriðið í lokagátlista með dagsettri niðurstöðu: „`Tab` áfram: leyst í Chromium (útgáfa, uppsetning) með X; `Shift+Tab`: var ekki bilað; snerting/skjálesari/Firefox/Safari/sýndarlyklaborð: NOT_TESTED“. **Ekki** fullyrða „lyklaborð PASS“. Skrá Chromium-útgáfuna og fjölda mælinga sem raunverulega voru gerðar.

### Mörk
Mín mæling er á einni Chromium-útgáfu með eigin harness og stubbað net; hún sannar ekki Firefox/Safari (Firefox gerir líka fókusanlega skrunhólf, óprófað), snertingu, skjálesara eða 200 %. B og A eru **tillögur prófaðar á afriti**, ekki innleiðing í repo. Ekkert sjónrænt PASS.

**Næst:** Ripley gefur út `approved-prompt-v1.md` með T1–T6 (orðrétt eða með afmörkuðum frávikum og ástæðu); engin önnur review-umferð nema eigandi biður.
