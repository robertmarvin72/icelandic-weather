# #509 — samþykkt framkvæmdarprompt v1

2026-12-10. Execution-snapshot úr Ripley prompt v2, samþykkt af Jonesy í umferð 2 (APPROVED í prompt-review.md). Til CC: sannreyna CURRENT.md → READY_FOR_CC, færa í CC_IN_PROGRESS áður en framkvæmd hefst. Framkvæma aðeins þetta afmarkaða prompt.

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



## Handoff

Skrifa docs/ai/tasks/ticket-509/cc-report.md, skrá slóðina í CURRENT.md og færa í CC_COMPLETE að framkvæmd/prófun lokinni. Ekki stage/commit/push. Næst fer niðurstaðan í Jonesy result-review.
