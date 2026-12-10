# #509 — framkvæmdarprompt v2: V1-lagfæring

2026-12-10. Afmörkuð framhaldslota eftir Jonesy result-review og Ripley REVISE. Eigandi heimilaði framhaldið eftir review-checkpoint: „Já, undirbúðu þessa lagfæringarlotu.“ Engin ný Jonesy-promptsamþykkt er fullyrt; þetta prompt útfærir eingöngu samþykkta V1-lagfæringarleið úr result-review. V1 framkvæmdarprompt er varðveitt óbreytt.

## Til CC

Lesa AGENTS.md, CLAUDE.md, docs/ai/README.md, CURRENT.md, approved-prompt-v1.md, cc-report.md og result-review.md. Staðfesta READY_FOR_CC og þetta prompt í CURRENT; færa í CC_IN_PROGRESS **áður** en appkóða er breytt. Varðveita núverandi breytingar og fyrri skýrslur.

## Ein villa til að laga

PlaceField vopnar nú selectArmedRef við allan fókus. Eftir Tab/Shift+Tab, label-smell eða programmatic focus kemur enginn samsvarandi mouseup/touchend til að afvopna það. Næsti smellur/tap innan sömu fókuslotu er því gleyptur. Notandinn þarf tvo smelli til að færa bendil.

Takmarka einnota vörnina við upphaflega bendilsgjörninginn sem olli fókus á input. Minnsta staðbundna lausn: fylgjast með mousedown/touchstart eða pointerdown á input og nota þá upplýsinguna við onFocus-vopnun. Val alls heitis með setSelectionRange skal áfram eiga sér stað við nýjan fókus, líka Tab/label/focus(). Ekki endurvopna vörn þegar smellt er í input sem er þegar í fókus. Hreinsa merki við lok gjörnings/blur og innslátt svo það smitist ekki yfir í næstu fókuslotu. Ekki bæta við tímamælum eða almennum fókusramma nema sýnd þörf sé fyrir hendi innan þessa afmarkaða vanda.

A1 í result-review er **valkvæð einföldun**, ekki ný hindrun. Heimilt er að fjarlægja óþarft onTouchEnd-handfang ef raunveruleg Chromium-atburðaröð sýnir að mouseup ver tap þegar fókus kemur á eftir touchend. Ef haldið er eftir touch-vörn þarf prófið að lýsa raunverulegri atburðaröð; ekki kalla focus→touchend jsdom-runu sönnun fyrir fyrsta tap í síma. Engar fullyrðingar um iOS/Android án raunprófunar.

## Varðveita

Allt sem þegar virkar samkvæmt v1: fyrsti click/tap velur allt heitið, strax innsláttur skrifar yfir það, síðari smellir færa bendil, hlutaval virkar, ný lota eftir blur velur aftur. Commit/Escape hefja ekki nýja fókuslotu. Query og staðfest placeId haldast aðskilin; leit ein breytir hvorki staðavali né birtri leið. Tillögur, Arrow/Enter, blur/revert, víxlun, Sýna leið, IS/EN, ARIA og >=16px input haldast.

Engin routing-/gagna-/API-/cache-/scoring-/Free-Pro-breyting, ný dependency, ný þekja eða endurhönnun. Umfang: PlaceField, nálæg próf og eigin prófunargögn/skýrslur.

## Markviss sannprófun

1. Jsdom: focus án undanfarandi input-mousedown/touchstart veldur ekki preventDefault á næsta mouseup; focus frá input-mousedown ver upphaflegt mouseup, ekki það næsta. Blur/refocus og innsláttur skilja ekki eftir vopnað merki. Aðlaga fyrri próf sem gerðu ráð fyrir óskilyrtri vopnun; engar aðrar assertions felldar brott.
2. Fyrirliggjandi Playwright/Chromium-skripta: halda fyrri níu athugunum og bæta við Shift+Tab→einn click, label-click→einn click, el.focus()→einn click og touch-context el.focus()→eitt tap. Í öllum tilvikum færist bendill í fyrstu tilraun (ekki allt áfram valið). Ná til bæði Frá og Til í viðeigandi tilvikum. Staðfesta að Tab-fókus sjálfur velji enn allt heitið og snöggur innsláttur eftir click/tap skrifi yfir það. Skrá IS/EN og vafra/hermun nákvæmlega.
3. Keyra WinterRoute.test.jsx og WinterRouteFixed.test.jsx, lint/build. Engin full routing-svíta, coverage eða timeout-hækkun vegna þessarar litlu breytingar. Geyma ný browser-gögn aðgreind frá fyrri umferð; ekki yfirskrifa fyrri sönnun.
4. iPhone Safari og Android Chrome eru enn handpróf hjá eiganda ef raunveruleg tæki eru ekki tiltæk. Ekki gera hermun að staðfestingu á þeim eða bæta við nýjum tækjaprófunarkerfum.

## Handoff og STOP

Bæta sérstakri v2-lotuskýrslu við cc-report.md með breytingum/prófum og skýrum takmörkum, varðveita fyrri niðurstöðu. Skrá CC report-slóð og færa CURRENT → CC_COMPLETE þegar lokið. Næst Jonesy result-review á **þessari** lagfæringu; varðveita fyrra REVISE í result-review.md.

Stöðva þegar V1 er leyst og viðeigandi próf standast. Engin sjálfvirk viðbótarlota eða útvíkkun; ný hindrun þarf stutta eigandaákvörðun. Engin stage/commit/push/deploy/GitHub-skrifun og ekki loka #509. Þessi afhending heimilar ekki að sleppa eigandaprófun síma.
