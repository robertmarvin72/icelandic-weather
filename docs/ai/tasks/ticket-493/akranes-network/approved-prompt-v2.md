# #493 Akranes — samþykkt J1-leiðrétting v2

2026-12-05 · Ripley · Jonesy GO_WITH_CHANGES á leiðréttingu í result-review.md umferð 2, A1–A3 felld inn. Sjálfstætt framkvæmdarprompt fyrir þessa afmörkuðu lagfæringu. Ekki endurframkvæma upphaflega lotu.

Lesa AGENTS.md, CLAUDE.md, docs/ai/README.md og CURRENT.md. CC hefji aðeins þegar CURRENT vísar á þetta skjal á READY_FOR_CC og eigandi segir „Prompt approved“. Setja CC_IN_PROGRESS áður en kóða er breytt; bæta niðurstöðum við cc-report.md, fylla slóð skýrslu og setja CC_COMPLETE að lokum. Öll task-skjöl nefnd hér eru í docs/ai/tasks/ticket-493/akranes-network/.

Grunnur: approved-prompt-v1.md og Jonesy result-review.md, M1. Umfang fyrri samþykktar stendur; aðeins leiðrétta rangan J1-vertex og sannprófun/skýrsla sem honum tengjast.

1. Í api/_lib/winterRoute/akranesNetworkRoute.js láta tier2Vertex styðja tölulegan vertex-index og lesa J1 úr source42573 vertex4, ekki last (v5=v0 á lokuðu hringtorgi). Varðveita J2 og eldri leiðir. Uppfæra J1 junctionVersion í v2 vegna breyttrar framleiðslusamsetningar og staðfesta ný geometry/cache identity fyrir snertar leiðir.
2. Bæta markvissu samfelluprófi sem bregst á fyrri kóða: raunhnit við mót Akranes-tier0 og tier2 innan 5 mm í báðum áttum og á öllum 24 nýjum áttum/boðnum valkostum. Prófa aðliggjandi slice toXY/fromXY við íhlutamót; lesa raunnotaðan vertex, ekki eingöngu junctionVersion-texta. Engin snap/tengilína.
3. Endurkeyra offline measure; uppfæra measure-output.json og evidence/gen/README.md með skýrum greinarmun á réttri upprunamælingu J1 og röngu vertex-vali resolvers. Í cc-report.md leiðrétta fullyrðingar um nákvæma samsvörun og samfellu, sýna fyrir/eftir á sex J1-áttum. Jonesy mældi +32,2 m fram og +64,4 m til baka; CC mælir sjálft. Staðfesta óbreytt J1/J2-val, boð/default og 100 km-reglu.
4. Keyra focused Akranes resolver/dataset/handler/identity-próf og fyrir/eftir-samanburð fyrri 183 færslna ásamt Borgarnes-færslum. Engin ný víðtæk vafra- eða fullsuite-herferð nema raunbilun kalli á það. Lint snerta kóðann. Ekki elta óþýtt eldra EN-heiti, unmappedLength eða aðrar optional athugasemdir.

Engin önnur app-breyting, ný gögn, dependency, þekja, commit/stage/push/deploy/GitHub-skrif eða issue-close. STOP ef þetta reynist þurfa nýja leiðarstefnu eða önnur mót. CC skilar afmarkaðri viðbót við cc-report og CC_COMPLETE eftir heimild. Ripley sannprófar raunmót og sex J1-áttir sjálfstætt áður en PASS er gefið; þriðja Jonesy-umferð aðeins ef eigandi velur hana.

## A1–A3 — samþykktar skýringar Jonesy

- A1: N-cut-slice á norðurleiðum geta verið án fromXY/toXY. Ekki lesa þau blint. Merkja/sleppa aðeins ómælanlegum slice-mótum, mæla þegar bæði hnit eru til og staðfesta a.m.k. ein mæld raunmót milli Akranes-tier0 og tier2 í hverri boðinni samsetningu. Ekki láta missing-hnit fela J1-mótin.
- A2: Keyra nýja prófið ÁÐUR en vertex er lagaður og skrá raunútkomu. Viðmið Jonesy: 34 boðnar samsetningar, 6 J1-samsetningar falla vegna ~32,164 m bils, hinar 28 ekki. Eftir lagfæringu standast mót innan 5 mm. Staðfesta jafnframt beint raunnotaðan tier2-mótavertex J1 = source42573 v4 (359107.4,426128.2), í réttri leggröð fyrir hvora stefnu; ekki aðeins útgáfustreng.
- A3: Vista fyrir/eftir á öllum 24 áttum og boðnum valkostum. J2-áttirnar 18 eiga að skila óbreyttum geometryId/lengthM/pointIds/junctionVersion. Á sex J1-áttum breytast rúmfræði, lengd, chainage og J1-junctionVersion v2 vegna rétta vertex-valsins; pointIds, boðnir valkostir, default og datasetVersion haldast óbreytt. Sýna nauðsynlegar afleiddar breytingar á slices/coordinates/íhlutalengdum/kaflalengdum í skýrslu, ekki fela þær eða breyta óskyldum gögnum. Fyrri 183 færslur og 44 Borgarnes-færslur áfram án frávika.

Engin frekari Jonesy prompt-review umferð er krafist. Eftir CC_COMPLETE sannprófar Ripley sérstaklega M1 og gefur lokaúrskurð. Engin commit/stage/push-heimild fylgir promptinu.
