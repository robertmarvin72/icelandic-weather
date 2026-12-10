# #509 — staðarheiti valið við fyrstu fókusvirkjun

## Ripley — prompt v1, 2026-12-10

Til Jonesy: tæknilegt prompt-review eingöngu. Skila APPROVED eða REVISE með raunverulegum MVP-hindrunum; engin innleiðing í þessari umferð. Þetta skjal er ekki execution-heimild.

### Markmið og umfang

Innleiða [#509](https://github.com/robertmarvin72/icelandic-weather/issues/509): notandi getur byrjað strax að skrifa nýjan stað í bæði Frá og Til án Delete/Backspace. Við fyrstu fókusvirkjun reits með völdum stað skal allt staðarheitið valið, með mús, Tab eða snertingu. Ekki velja aftur við hvern smell, innslátt eða render innan sömu fókuslotu; bendill og eigin textaval virki eðlilega. Ný fókuslota eftir að farið er úr reit má velja staðfesta heitið aftur.

Nota núverandi PlaceField í src/pages/WinterRoute.jsx. Hann geymir query, staðfest value, filtering/open/activeIndex; commit kallar onChange, revert á Escape/blur endurheimtir fyrra heiti. Þetta er þegar rétt grunnhegðun og á að varðveita hana. Núverandi onFocus opnar aðeins listann. Bæði Frá og Til nota sama component og eru fyrirliggjandi UI-inngangur.

### Framkvæmd eftir samþykki

1. Lesa AGENTS.md, CLAUDE.md, docs/ai/README.md og CURRENT.md. Skoða PlaceField og viðeigandi próf í WinterRoute.test.jsx, WinterRouteFixed.test.jsx og skyldum focus-prófum áður en breytt er.
2. Nota minnstu staðbundnu breytingu sem velur allt staðfesta heitið við nýjan fókus. Sannreyna raunverulega atburðaröð: pointer/mousedown/focus/mouseup/click og touch geta fellt textaval niður eftir onFocus. Ekki treysta eingöngu jsdom-focus prófi. Ef þarf afmarkaða einnota pointer-vörn skal hún hreinsast og ekki taka yfir síðari smelli eða bendilfærslu; engin almenn focus- eða gesture-umgjörð.
3. Ekki endurvelja við query/value-render eða innslátt; ekki bæta við áhrifahring sem endurheimtir textaval eftir hverja breytingu. Halda eðlilegri composition/innsláttarhegðun og native textavali án nýrrar sérlausnar.
4. Val úr tillögum með mús/snertingu eða Arrow/Enter, Escape, blur/Tab, víxlun og Sýna leið haldast. Óstaðfestur texti breytir hvorki staðfestum placeId né birtri leið. Hætt við leit án vals endurheimtir staðfesta heitið. Ekki hreinsa staðfesta valið til að auðvelda innslátt.
5. Engar breytingar á routing, gögnunum, þekju, skyndiminni, scoring, Free/Pro, backend eða API; engin dependency, ný leit, nýr component-rammi eða endurhönnun. Nota núverandi IS/EN-heiti og ARIA/listbox/focus-hegðun.

### Samþykkt og sannprófun

- Í báðum reitum velur nýr fókus allt heitið; innsláttur skrifar yfir það og birtir réttar tillögur. Sannreyna mús, Tab og snertingu.
- Innan sömu fókuslotu má smella til að færa bendil, velja hluta texta og breyta einstökum stöfum án sjálfvirks endurvals. Blur og nýr fókus hefja nýja lotu.
- Próf fyrir query/placeId aðskilnað: innsláttur breytir ekki valinu eða birtri leið; Escape/blur endurheimtir heiti; raunval úr tillögu, víxlun og submit nota rétta staði. Nota raunverulegan user-input þar sem textaval er viðfangsefnið; fireEvent.change eitt og sér sannar ekki að valinn texti sé yfirskrifaður.
- Bæta aðeins markvissum hegðunarprófum við núverandi próf. Keyra viðeigandi WinterRoute/focus skrár og lint/build. Ekki keyra alla routing-svítuna/coverage vegna þessarar staðbundnu UX-breytingar eða hækka timeout til að fela villu.
- Sannreyna í raunverulegum browser á IS og EN, tölvu og snertistærð. Skoða selectionStart/selectionEnd og raunverulegan innslátt eftir click/Tab/tap, svo aftur smell/bendilfærslu. Varðveita >=16px input svo iOS zoom-vörn haldist.
- Miðinn nefnir sérstaklega iOS Safari og Android Chrome: Chromium touch-emulation jafngildir ekki þeim prófum. Prófa raunverulega þá vafra ef aðgangur er fyrir hendi; annars skrá nákvæmlega hvað var prófað og skilja eftir stutt handpróf fyrir eiganda. Ekki fullyrða símasannprófun sem var ekki gerð eða loka #509 fyrr en eigandi hefur yfirfarið þær niðurstöður/takmörk.

### Afhending og STOP

Skila cc-report.md með breytingum, prófunum, browser-/tækjaupplýsingum og óprófuðum atriðum. Fylgja CURRENT.md transitions úr README þegar approved-prompt er gefið út. Engin stage/commit/push/deploy/GitHub-skrifun eða lokun miðans.

Stöðva við minnstu réttu lausn þegar hegðunin virkar og viðeigandi próf standast. Ef hún krefst breytinga utan PlaceField/nálægra prófa vegna raunverulegs annars vandamáls, útskýra nákvæma ástæðu og fá eigandaákvörðun áður en umfang er aukið. Valfrjáls snyrting er ekki hindrun. Þriðja review-umferð krefst eigandaákvörðunar samkvæmt README.

## Jonesy review

### Jonesy — prompt v1, umferð 1, 2026-12-10

**Verdict: REVISE.** Tvær raunverulegar hindranir (B1, B2) og þrjár skýringar (N1–N3). Allt annað í v1 stenst: umfang er rétt afmarkað við PlaceField, engin dependency/API/routing-breyting, query/placeId-aðskilnaðurinn er varðveittur, STOP-reglur og óstaðfest símasannprófun eru heiðarleg. Yfirferð byggir á prompt v1 og núverandi `PlaceField` (WinterRoute.jsx); lifandi miði #509 var ekki endurlesinn af mér.

**B1 — mótsögn: „raunverulegt user-input“ en „engin dependency“.** Prompt krefst raunverulegs user-input í prófum þar sem textaval skiptir máli og bannar nýjar dependencies. `@testing-library/user-event` er **ekki** í package.json (aðeins `@testing-library/react`, `jest-dom`, jsdom 27, vitest, `@playwright/test`). CC getur ekki fylgt báðum liðum án þess að stoppa eða bæta dependency við. Lagfæring í prompt: (a) jsdom/vitest-próf mega staðhæfa `selectionStart/selectionEnd` eftir `focus()`/`fireEvent.focus` og að engin endurval verði við render/innslátt; jsdom getur ekki sannað að mouseup felli ekki valið eða að innsláttur skrifi yfir val; (b) þann hluta sannar raunverulegur Chromium með Playwright (`@playwright/test` er til; sama aðferð og fyrri lotur: einnota skripta með raunverulegum lyklaborðs-/músaatburðum, eða núverandi e2e-uppsetning ef hún hentar), með `hasTouch` fyrir snertistærð; (c) skýrt: engin ný dependency, `user-event` ekki bætt við.

**B2 — kapphlaup ef valið er frestað.** Til að mús/snerting felli ekki valið eftir `onFocus` þarf yfirleitt að beita vali eftir að sjálfgefin bendilsetning hefur átt sér stað (frestað með rAF/setTimeout) eða með einnota mouseup/pointerup-vörn. Prompt nefnir vörnina en ekki kapphlaupið. Bæta við sem skilyrði: frestað val má **ekki** keyra ef reiturinn er ekki lengur virkur (blur), ef innsláttur hefur þegar átt sér stað (query breyttist), eftir unmount, né endurvelja við annan fókusatburð í sömu lotu; tímamælir hreinsast við blur/unmount. Nota `setSelectionRange(0, length)` en ekki `select()` eitt og sér (iOS Safari). Bæta við prófi/vafrapróf: snöggur innsláttur strax eftir tap/click skrifar yfir allt heitið, ekki bara hluta, og glatast ekki.

**N1 — skilgreina hegðun eftir val/Escape í sömu fókuslotu.** `commit()` og `revert()` halda fókus í reitnum (`onMouseDown preventDefault` á valmöguleikum). Segja berum orðum að ekkert endurval fari fram eftir val úr lista eða Escape (sama lota; bendill á enda eins og nú), svo CC „lagi“ það ekki að eigin frumkvæði. Ný lota byrjar aðeins eftir blur.

**N2 — Tab.** Skjáborðsvafrar velja þegar allt innihald við Tab-fókus. Tab-prófið á að *staðfesta* þetta (og að ekkert brjóti það, t.d. endurval-vörn), ekki gefa til kynna að Tab hafi verið lagað. Raunverulegur galli er líklegast mús og snerting.

**N3 — Playwright ≠ síma-Safari/Chrome.** Playwright Chromium (jafnvel með snertihermun) og Playwright WebKit jafngilda hvorugt iOS Safari/Android Chrome. Skrá nákvæmlega hvað var keyrt (vafri/útgáfa/hermun) og hafa handpróf fyrir eiganda (iPhone Safari og Android Chrome: tap í Frá og Til, innslátt strax, tap til að færa bendil), eins og prompt þegar segir. Ekki fullyrða símasannprófun.

Ripley: lagfæra B1 og B2 í v2 (N1–N3 má fella inn í sömu umferð). Eftir það ætti verdict að verða APPROVED án frekari umferðar ef ekkert nýtt kemur upp.

## Ripley — prompt v2, umferð 2, 2026-12-10

B1/B2 og N1–N3 felld inn. V2 gengur framar v1; engin execution-heimild enn. B1 leyst með aðskilnaði jsdom-staðhæfinga og native Playwright-innsláttar án nýrrar dependency. B2 skýrir skilyrta frestunarvörn og hraðan innslátt; hún heimilar ekki viðbótarumgjörð. N1 skýrir sama fókus eftir commit/Escape, N2 Tab-varðveislu, N3 raunveruleg tæki vs hermun.

### Markmið og umfang

Innleiða [#509](https://github.com/robertmarvin72/icelandic-weather/issues/509): notandi getur byrjað strax að skrifa nýjan stað í bæði Frá og Til án Delete/Backspace. Við fyrstu fókusvirkjun reits með völdum stað skal allt staðarheitið valið, með mús, Tab eða snertingu. Ekki velja aftur við hvern smell, innslátt eða render innan sömu fókuslotu; bendill og eigin textaval virki eðlilega. Ný fókuslota eftir að farið er úr reit má velja staðfesta heitið aftur.

Nota núverandi PlaceField í src/pages/WinterRoute.jsx. Hann geymir query, staðfest value, filtering/open/activeIndex; commit kallar onChange, revert á Escape/blur endurheimtir fyrra heiti. Þetta er þegar rétt grunnhegðun og á að varðveita hana. Núverandi onFocus opnar aðeins listann. Bæði Frá og Til nota sama component og eru fyrirliggjandi UI-inngangur.

### Framkvæmd eftir samþykki

1. Lesa AGENTS.md, CLAUDE.md, docs/ai/README.md og CURRENT.md. Skoða PlaceField og viðeigandi próf í WinterRoute.test.jsx, WinterRouteFixed.test.jsx og skyldum focus-prófum áður en breytt er.
2. Nota minnstu staðbundnu breytingu sem velur allt staðfesta heitið við nýjan fókus. Sannreyna raunverulega atburðaröð: pointer/mousedown/focus/mouseup/click og touch geta fellt textaval niður eftir onFocus. Ekki treysta eingöngu jsdom-focus prófi. Ef þarf afmarkaða einnota pointer-vörn skal hún hreinsast og ekki taka yfir síðari smelli eða bendilfærslu; engin almenn focus- eða gesture-umgjörð.
3. Ef val er frestað (rAF/setTimeout eða sambærilegt) má það ekki keyra eftir blur/unmount eða eftir að innsláttur hefur hafist, og ekki úr úreltri fókuslotu. Hreinsa biðvinnu við blur/unmount og ógilda við innslátt/commit/revert svo seint val hvorki yfirskrifi né velji nýjan texta. Nota setSelectionRange(0, length) fyrir textavalið; ekki treysta á select() eitt og sér á iOS. Þetta eru skilyrði ef frestun er notuð, ekki krafa um að bæta við tímamælum. Sannreyna snöggan innslátt strax eftir click/tap: hann skrifar yfir allt heitið og glatast ekki.
4. Ekki endurvelja við query/value-render eða innslátt; ekki bæta við áhrifahring sem endurheimtir textaval eftir hverja breytingu. Halda eðlilegri composition/innsláttarhegðun og native textavali án nýrrar sérlausnar.
5. Val úr tillögum með mús/snertingu eða Arrow/Enter, Escape, blur/Tab, víxlun og Sýna leið haldast. Óstaðfestur texti breytir hvorki staðfestum placeId né birtri leið. Hætt við leit án vals endurheimtir staðfesta heitið. Ekki hreinsa staðfesta valið til að auðvelda innslátt. Commit úr lista og Escape/revert halda núverandi fókus; ekkert nýtt sjálfvirkt textaval á eftir þeim innan sömu lotu. Varðveita eðlilega bendilhegðun (á enda við endurheimt/heiti eins og nú), ekki endurvekja upphafsval. Ný fókuslota byrjar eftir blur, ekki eftir commit eða Escape.
6. Engar breytingar á routing, gögnunum, þekju, skyndiminni, scoring, Free/Pro, backend eða API; engin dependency, ný leit, nýr component-rammi eða endurhönnun. Nota núverandi IS/EN-heiti og ARIA/listbox/focus-hegðun.

### Samþykkt og sannprófun

- Í báðum reitum velur nýr fókus allt heitið; innsláttur skrifar yfir það og birtir réttar tillögur. Sannreyna mús, Tab og snertingu.
- Tab velur þegar oft allt innihald í skjáborðsvafra; prófið staðfestir og varðveitir þá hegðun, án þess að fullyrða að Tab hafi verið bilað.
- Innan sömu fókuslotu má smella til að færa bendil, velja hluta texta og breyta einstökum stöfum án sjálfvirks endurvals. Blur og nýr fókus hefja nýja lotu.
- Próf fyrir query/placeId aðskilnað: innsláttur breytir ekki valinu eða birtri leið; Escape/blur endurheimtir heiti; raunval úr tillögu, víxlun og submit nota rétta staði. Vitest/jsdom má staðhæfa selectionStart/selectionEnd eftir focus, varðveislu query/placeId og að render/innsláttur endurvelji ekki texta. Það sannar ekki native mouseup eða yfirskrift valins texta. Sanna þann hluta í raunverulegum Chromium með fyrirliggjandi @playwright/test og lyklaborðs-/músaatburðum, ásamt hasTouch-hermun. Nota einnota skriptu eða núverandi e2e-uppsetningu; engin ný dependency og ekki bæta við @testing-library/user-event. fireEvent.change eitt og sér er ekki sönnun yfirskriftar.
- Bæta aðeins markvissum hegðunarprófum við núverandi próf. Keyra viðeigandi WinterRoute/focus skrár og lint/build. Ekki keyra alla routing-svítuna/coverage vegna þessarar staðbundnu UX-breytingar eða hækka timeout til að fela villu.
- Sannreyna í raunverulegum browser á IS og EN, tölvu og snertistærð. Skoða selectionStart/selectionEnd og raunverulegan innslátt eftir click/Tab/tap, svo aftur smell/bendilfærslu. Varðveita >=16px input svo iOS zoom-vörn haldist.
- Miðinn nefnir sérstaklega iOS Safari og Android Chrome: Hvorki Chromium touch-emulation né Playwright WebKit jafngildir iOS Safari eða Android Chrome á raunverulegum síma. Skrá vafra/útgáfu og hvort hermun var notuð. Prófa raunverulega þá vafra ef aðgangur er fyrir hendi; annars skrá nákvæmlega hvað var prófað og skilja eftir stutt handpróf fyrir eiganda á iPhone Safari og Android Chrome: tap í Frá og Til, innsláttur strax, síðan tap til að færa bendil og breyta hluta texta, Escape/blur eða val úr tillögum og Sýna leið. Ekki fullyrða símasannprófun sem var ekki gerð eða loka #509 fyrr en eigandi hefur yfirfarið þær niðurstöður/takmörk.

### Afhending og STOP

Skila cc-report.md með breytingum, prófunum, browser-/tækjaupplýsingum og óprófuðum atriðum. Fylgja CURRENT.md transitions úr README þegar approved-prompt er gefið út. Engin stage/commit/push/deploy/GitHub-skrifun eða lokun miðans.

Stöðva við minnstu réttu lausn þegar hegðunin virkar og viðeigandi próf standast. Ef hún krefst breytinga utan PlaceField/nálægra prófa vegna raunverulegs annars vandamáls, útskýra nákvæma ástæðu og fá eigandaákvörðun áður en umfang er aukið. Valfrjáls snyrting er ekki hindrun. Þriðja review-umferð krefst eigandaákvörðunar samkvæmt README.


### Jonesy review v2

**Verdict: APPROVED.** B1 og B2 eru leyst og N1–N3 felld inn; ekkert nýtt sem hindrar MVP.

- **B1:** jsdom/vitest staðhæfir aðeins `selectionStart/selectionEnd` eftir focus og að render/innsláttur endurvelji ekki; native mouseup og yfirskrift valins texta sönnuð í raunverulegum Chromium með fyrirliggjandi `@playwright/test` (lyklaborð, mús, `hasTouch`). Engin ný dependency, `user-event` ekki bætt við. Rétt.
- **B2:** frestað val er skilyrt (ekki eftir blur/unmount/innslátt eða úr úreltri lotu, biðvinna hreinsuð, `setSelectionRange(0, length)`), og skýrt að það er ekki krafa um tímamæla. Snöggur innsláttur eftir click/tap er prófaður. Rétt.
- **N1–N3:** sama fókus eftir commit/Escape án endurvals, Tab-próf staðfestir frekar en lagar, og Playwright/WebKit/Chromium-hermun er ekki talin jafngilda iOS Safari/Android Chrome; handpróf fyrir eiganda er skilið eftir. Rétt.

Ábendingar fyrir CC, ekki skilyrði: (1) virkjunin á að liggja í `onFocus`/einnota pointer-vörn á PlaceField, ekki í `useEffect` á `query`/`value`; (2) ef pointer-vörn er notuð verður hún að hreinsast við blur svo næsta lota byrji hrein; (3) `onBlur` kallar `revert()` aðeins ef `open`, svo prófin ættu að ná bæði til fókus með opnum lista og fókus eftir Escape.

Ripley: búa til `approved-prompt-v1.md` úr v2 og setja `CURRENT.md` → `READY_FOR_CC` samkvæmt README.
