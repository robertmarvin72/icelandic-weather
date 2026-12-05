# #493 Akranes — afmörkuð J1-leiðrétting

2026-12-05 · Ripley · Drög, ekki framkvæmdarheimild. Bíður ákvörðunar eiganda um einföldustu lokun eftir tvær prompt-review umferðir; ekki hefja þriðju sjálfkrafa.

Grunnur: approved-prompt-v1.md og Jonesy result-review.md, M1. Umfang fyrri samþykktar stendur; aðeins leiðrétta rangan J1-vertex og sannprófun/skýrsla sem honum tengjast.

1. Í api/_lib/winterRoute/akranesNetworkRoute.js láta tier2Vertex styðja tölulegan vertex-index og lesa J1 úr source42573 vertex4, ekki last (v5=v0 á lokuðu hringtorgi). Varðveita J2 og eldri leiðir. Uppfæra J1 junctionVersion í v2 vegna breyttrar framleiðslusamsetningar og staðfesta ný geometry/cache identity fyrir snertar leiðir.
2. Bæta markvissu samfelluprófi sem bregst á fyrri kóða: raunhnit við mót Akranes-tier0 og tier2 innan 5 mm í báðum áttum og á öllum 24 nýjum áttum/boðnum valkostum. Prófa aðliggjandi slice toXY/fromXY við íhlutamót; lesa raunnotaðan vertex, ekki eingöngu junctionVersion-texta. Engin snap/tengilína.
3. Endurkeyra offline measure; uppfæra measure-output.json og evidence/gen/README.md með skýrum greinarmun á réttri upprunamælingu J1 og röngu vertex-vali resolvers. Í cc-report.md leiðrétta fullyrðingar um nákvæma samsvörun og samfellu, sýna fyrir/eftir á sex J1-áttum. Jonesy mældi +32,2 m fram og +64,4 m til baka; CC mælir sjálft. Staðfesta óbreytt J1/J2-val, boð/default og 100 km-reglu.
4. Keyra focused Akranes resolver/dataset/handler/identity-próf og fyrir/eftir-samanburð fyrri 183 færslna ásamt Borgarnes-færslum. Engin ný víðtæk vafra- eða fullsuite-herferð nema raunbilun kalli á það. Lint snerta kóðann. Ekki elta óþýtt eldra EN-heiti, unmappedLength eða aðrar optional athugasemdir.

Engin önnur app-breyting, ný gögn, dependency, þekja, commit/stage/push/deploy/GitHub-skrif eða issue-close. STOP ef þetta reynist þurfa nýja leiðarstefnu eða önnur mót. CC skilar afmarkaðri viðbót við cc-report og CC_COMPLETE eftir heimild. Ripley sannprófar raunmót og sex J1-áttir sjálfstætt áður en PASS er gefið; þriðja Jonesy-umferð aðeins ef eigandi velur hana.
