# #493 — Valstaðir og tengingar um landið

## Gildandi framkvæmdarstaða — 2026-12-10

Þessi uppfærsla gengur framar eldri vinnulista neðar. Heildarmarkmið er 56 eigandasamþykktir staðir úr server_data/winter-route-places.json. Gamli listinn frá 6. nóvember er rannsóknarsaga, ekki viðbótarumfang.

**50 af 56 eru almennir netstaðir**, tengdir í báðar áttir eftir studdum aðkomum. **Vík** er til viðbótar í UI með aðeins eldri Reykjavík→Vík stuðningi. **5 af 56 eru enn ekki í Frá/Til-listanum.** Flókalundur er viðbótarstaður utan56-listans: samtals **52 UI-staðir og 51 almennir netstaðir**. Þorlákshöfn notar veg38/Hveragerði;Flúðir nota suðurveg30/Skeiðavegamót;Laugarvatn notar suðurvegi37/35/Selfoss. Aðrar staðbundnar aðkomur eru utanþessara afmörkuðu afhendinga. Staðarval,veðurpunkturáleiðogalmennFrá/Til-tenging eru aðskilin hugtök.

Fyrri afhendingar: [Snæfellsnes](snaefellsnes-network/cc-report.md), 84 nýjar áttir/162 boðnar samsetningar, 456 focused próf og bounded stubbuð vafrapróf. [Akranes](akranes-network/cc-report.md) J1-v2 og [Borgarnes](borgarnes-network/cc-report.md) standa. Þessi tafla er stöðuyfirlit út frá núverandi kóða/skýrslum, ekki ný lifandi veður-/færðarprófun. DrivingAccess er áfram UNVERIFIED þar sem svo er skráð.

Nýjast: [Mosfellsbær](mosfellsbaer-network/cc-report.md): **100 nýjar áttir /168 kostir /47 IS/EN-heiti**. Samþykktur 2469END er WGS84-alias við 2489START/END; native2489-hnútur í núverandi R1-gögnum notaður án færslu. SourceZ0 → nativeZ:null. Engin ný vegagögn eða policy og engin aukin veg36/Þingvallaþekja. Partner-aðkomur Laugarvatns/Flúða/Þorlákshafnar standa. 1009 aðskilin afmörkuð próf í tíu skrám PASS, 23 áhættupróf PASS. 4952 eldri geometryId/lengdir/pointIds óbreytt í 35 fjölskyldum. Lint/build, IS360/EN1280 Chromium með stubbuðu upstream og raunlocalhost-veður/færð PASS. Eigin úttekt, ekki óháð Jonesy-review; eigandaprófun bíður. Engin fullsvíta/coverage eða production-prófun. Maxpunktabil 158,822 km sýnt í UI; fyrri göt standa. All-pair52/2652/2551studd/101óstuddVíkpör. 51 selections/55af56hnit óbreytt; #493 opið.

Fyrri lota: [Laugarvatn](laugarvatn-network/cc-report.md): **98nýjaráttir/164kostir/45IS-ENheiti umsuðurvegi37/35/Selfoss**.4retainedlocalleggir/scopedrole1bothMVP-policy,selected3252START=3257END/nativeZ:null,R1mót2.549mm,enginbrú.365/norður-austuraðkomurutanlotu;ekki fullyrtóaðgengileiki.995/995focusedprófí10skrámPASS,18áhættuprófendurkeyrðPASS.4788eldriidentities/lengdir/pointIdsóbreyttí34fjölskyldum. Lint/build/IS360-EN1280vafri/raunlocalhostveður-færðgræn. EiginPASS/CLOSED,ekki óháðreview;eigandi staðfesti „Virkar“ 2026-12-10. Enginfullcoverage. Maxnýttspápunktabil158.822kmsýntíUI,localleiðánaukamillipunkta;eldrigötstanda. All-pair51/2550/2451studd/99óstuddVíkpör.51selections/55af56hnitóbreytt.

Fyrri lota: [Flúðir](fludir-network/cc-report.md): **96nýjaráttir/158kostir/42IS-ENheiti umsuðurveg30/Skeiðavegamót**.5retainedlocalleggir/eiginscopedrole1bothMVP-policy,selected3548START=3229END/nativeZ79.54,R1mót2.370mm,enginbrú.31/35/norður30utanlotu;ekki fullyrtóaðgengileiki.983/983focusedprófí10skrámPASS,16áhættuprófendurkeyrðPASS.4630eldriidentities/lengdir/pointIdsóbreyttí33fjölskyldum. Lint/build/IS360-EN1280vafri/raunlocalhostveður-færðgræn. EiginPASS/CLOSED,ekki óháðreview;eigandi staðfesti „Virkar“ 2026-12-10. Enginfullcoverage. Maxnýttspápunktabil158.822kmsýntíUI,local30ánaukamillipunkta;eldrigötstanda. All-pair50/2450/2353studd/97óstuddVíkpör.51selections/55af56hnitóbreytt.

Fyrri lota: [Þorlákshöfn](thorlakshofn-network/cc-report.md): **94nýjaráttir/160kostir/43IS-ENheiti umveg38ogHveragerði**.3retainedlocalleggir2310/2159/2280,eiginscopedrole1bothMVP-policy,selected2280END/nativeZ:null,ringa-mót2.052mm,enginbrú. Aðrarstaðleiðir39/34/427utanlotu;ekki fullyrtóaðgengileiki.973/973focusedprófí10skrámPASS,14áhættuprófendurkeyrðPASS.4470eldriidentities/lengdir/pointIdsóbreyttí32fjölskyldum. Lint/build/3IS-ENvafrasviðsmyndir/raunlocalhostveður-færðgræn. EiginPASS/CLOSED,ekki óháðreview;eigandi staðfesti „Virkar“ 2026-12-10. Enginfullcoverage. Maxnýttspápunktabil158.822kmsýntíUI,local38ánaukamillipunkta;eldrigötstanda. All-pair49/2352/2257studd/95óstuddVíkpör.51selections/55af56hnitóbreytt.

Fyrri lota: [Hveragerði](hveragerdi-network/cc-report.md): **92 nýjar áttir /158 kostir /42 IS/EN-heiti**. Samþykktur2135END/sourceZ34.298,tengist2117meðnúverandi36807forward-hringtorgi; engin nýbrú/vegleggur/policy. ClosedaliasZ0breytirekkiraunhæð bæjarpunkts. EldriHellisheiðarpunktar varðveittir.961/961focusedpróf í10skrám PASS,14áhættuprófendurkeyrðPASS.4312eldri geometryId/lengdir/pointIdsóbreytt í31fjölskyldu. Lint/build/IS360-EN1280vafri/raunlocalhostveður-færðgræn. EiginPASS/CLOSED,ekki óháðreview; eigandi staðfesti „Virkar“ 2026-12-10. Enginfullcoverage samkvæmtMVPplani. Maxnýttspápunktabil158.822kmsýntíUI;eldrigötstanda. All-pair48/2256/2163studd/93óstuddVíkpör.51selections/55af56hnitóbreytt.

Fyrri lota: [Hvolsvöllur](hvolsvollur-network/cc-report.md): **90 nýjar áttir /150 kostir /40 IS/EN-heiti**. Samþykktur3593END=3643v0, sourceZ31.488; enginn nýr vegleggur/policy. Nýr hvolsvollur-town-route, eldri hvolsvollur-route12.376kmfrápunkti varðveittur.810aðskilin focusedpróf í9skrám PASS yfirafmarkaðarkeyrslur;12áhættuprófendurkeyrðPASS. Fyrri6rangar nýprófavæntingar/2parityföll leiðrétt ogskráð.4162eldri geometryId/lengdir/pointIds óbreytt í30fjölskyldum. Lint/build/IS360-EN1280vafri/raunlocalhostveður-færðgræn. Eigin PASS/CLOSED,ekki óháðreview; eigandi staðfesti „Virkar“ 2026-12-10. Enginfullcoverage samkvæmtMVPplani. Maxnýttspápunktabil158.822kmsýntíUI;eldrigötstanda. All-pair47/2162/2071studd/91óstuddVíkpör.51selections/55af56hnitóbreytt.

Fyrri lota: [Skaftafell](skaftafell-network/cc-report.md): **88 nýjar áttir / 144 kostir / 37 IS/EN-heiti**. Enginn nýr vegleggur, ný gögn eða policy: valinn punktur 3513END er þegar tier-2 Hringvegarhnútur (3513 v2 = 3514 v0, 0mm, raunverulegt Z79.4656 úr WFS), engin snap. Nýr bæjarpunktur skaftafell-town-route; enginn eldri spápunktur innan 25km (næstur kirkjubaejarklaustur-route 25.8km). Báðar Hringvegaráttir metnar fyrir eina global100km-síu (t.d. Egilsstaðir/Selfoss/Reykjavík/Hella/Hvammstangi einn kostur, Akureyri 2 (601/680km), Stykkishólmur 2, Húsavík 2, Kópasker 4). Skaftafell↔Kirkjubæjarklaustur 66.05km (nupsstadur-route falinn eins og áður á K-pörum), ↔Höfn 114.82km, ↔Djúpivogur 211.16km með núverandi 3761. 159 ný próf, fókuseruð keyrsla 184 skrár/4869 próf PASS (3984 s), 3874+144 eldri geometryId/lengdir/pointIds óbreytt (4018), 1022 default/boðnir óbreyttir, lint/build/IS360-EN1280 vafri (stubbað upstream) PASS; parity-próf 46/2070/1981/89. Eigin lokaúttekt (eiganda-úthlutað hlutverk, ekki óháð); eigandi staðfesti „Þetta virkar“ (samþykki skráð). Raunlocalhost/production og fullsvíta ekki keyrð. Eftir lotu: 46UI/45almennir; af56: 44almennir, Víkfixed, 11ekkiUI (Hvolsvöllur, Hveragerði, Þorlákshöfn, Flúðir, Laugarvatn, Grindavík, Keflavík, KEF, Hafnarfjörður, Kópavogur, Mosfellsbær) +Flókalundurutan56. #493opið.

Fyrri lota: [Kirkjubæjarklaustur](kirkjubaejarklaustur-network/cc-report.md): **86 nýjar áttir / 144 kostir / 37 IS/EN-heiti**. Enginn nýr vegleggur, ný gögn eða policy: valinn punktur 2313END er þegar tier-2 Hringvegarhnútur (2313 v6, raunverulegt Z24.2 úr WFS); hringtorgsbilið að 2409 er brúað af núverandi retained 8675 (bókstafleg mót, engin snap). Nýr bæjarpunktur kirkjubaejarklaustur-town-route; eldri kirkjubaejarklaustur-route (33.76km austar) og nupsstadur-route óbreyttir í eldri leiðum, en nupsstadur-route (2.37m frá nýja punktinum) er **falinn aðeins á K-pörum** samkvæmt ákvörðun eiganda. Báðar Hringvegaráttir metnar fyrir eina global100km-síu (t.d. Reykjavík/Selfoss/Hella/Egilsstaðir einn kostur, Akureyri 2 (614/667km), Stykkishólmur 2, Húsavík 3, Kópasker 5). K↔Höfn 180.87km beint Hringvegur; K↔Djúpivogur 277.21km með núverandi 3761. 152 ný próf, fókuseruð keyrsla 183 skrár/4710 próf PASS (api/winter-route*, api/_lib/winterRoute, src/pages, src/lib, src/i18n; 3819 s), 3874 eldri geometryId/lengdir/pointIds óbreytt (3742+132 Hafnar), 936 default/boðnir óbreyttir, lint/build/IS360-EN1280 vafri (stubbað upstream) PASS; parity-próf 45/1980/1893/87. Eigin lokaúttekt (eiganda-úthlutað hlutverk, ekki óháð); **eigandasamþykki er ekki skráð**. Raunlocalhost/production og fullsvíta ekki keyrð. Eftir þá lotu: 45UI/44almennir; af56: 43almennir, Víkfixed, 12ekkiUI (Skaftafell, Hvolsvöllur, Hveragerði, Þorlákshöfn, Flúðir, Laugarvatn, Grindavík, Keflavík, KEF, Hafnarfjörður, Kópavogur, Mosfellsbær) +Flókalundurutan56. #493opið.

Fyrri lota: [Höfn](hofn-network/cc-report.md): **84 nýjar áttir / 132 kostir / 29 IS/EN-heiti**. Enginn nýr vegleggur eða policy: valinn punktur 3652END er þegar tier-2 Hringvegarhnútur (=55362START, 0mm, raunverulegt Z4.209); nýr bæjarpunktur hofn-town-route, eldri hofn-route (38.47km vestar) óbreyttur. Báðar Hringvegaráttir metnar fyrir eina global100km-síu (t.d. Reykjavík/Selfoss einn kostur um suður, Stykkishólmur/Grundarfjörður/Ólafsvík 2, Kópasker 4). Höfn↔Djúpivogur 96.34km um Hringveg + núverandi 3761. 139 ný próf, fókuseruð keyrsla 109 skrár/2525 próf PASS, 3742 eldri geometryId/lengdir/pointIds óbreytt, lint/build/IS360-EN1280 vafri (stubbað upstream) PASS; parity-próf sem var þegar bilað á HEAD leiðrétt. Eigin lokaúttekt (eiganda-úthlutað hlutverk, ekki óháð); eigandi staðfesti „Þetta virkar“ 2026-12-09. Raunlocalhost/production ekki keyrt. All-pair1892/1807studd/85óstuddVíkpör. 51selections/55af56hnit óbreytt.

Fyrri lota: [Djúpivogur](djupivogur-network/cc-report.md): **82 nýjar áttir / 178 kostir / 34 IS/EN-heiti**. Einn retained3761-leggur á vegi98 og afmörkuð local-MVP-stefnuforsenda. Samþykktur3761END/nativeZ:null; nýr bæjarpunktur djupivogur-town-route varðveitir eldri nálægan R1-punkt djupivogur-route. Snæfellsnes3/3/2kostir í báðar áttir, global100km.666 aðskilin afmörkuð próf í7skrám PASS,12áhættupróf endurkeyrð PASS; fyrri úreltar sentinel/fjöldavæntingar leiðréttar og skráðar.3564eldri identities/lengdir/pointIds óbreytt í26fjölskyldum. Lint/build/IS-ENvafri/raunlocalhostveður-færðgræn. Eigin PASS/CLOSED undirlotu, eigandi staðfesti „Virkar“ 2026-12-09. Engin fullcoverage samkvæmt plani. Maxnýttspápunktabil130.639km sýnt íUI; eldri göt standa.51selections/55af56hnit óbreytt. All-pair1806/1723studd/83óstuddVíkpör.

Fyrri lota: [Fáskrúðsfjörður](faskrudsfjordur-network/cc-report.md):80 nýjar áttir/134 kostir/29IS-EN-heiti. Einn punktur við samþykktan2536END,nativeZ:null þótt3843alias-Z3.845; engin nývegagögn/policy. Ólafsvík3kostir innan100km (lengriVegamót-kosturvarðveittur),Selfoss1kostur(hinn131kmlengri). Reyðarfjarðar-intermediatepunktur meðréttri R1/localframsetningu eftirátt.711afmörkuðpróf/lint/build/IS-ENvafri/raunlocalhostveður-færðgræn;3430eldri geometryId/lengdir/pointIds óbreytt íbatchedkeyrslu,exit0;sömuassertions eftir tværfyrriNode-exit1ánvillutexta. Eigin PASS/CLOSED undirlotu; eigandaprófunbíður. Enginfullcoverage samkvæmtplani. Maxnýttspápunktabil130,639km sýntíUI;eldrigötstanda.51selections/55af56hnitóbreytt.

Fyrri lota: [Reyðarfjörður](reydarfjordur-network/cc-report.md):78 nýjar áttir,130 kostir og27IS/EN-heiti. Einn logical veðurpunktur við samþykktan2553START, meðliteral2812START-alias álocalpörum (2,543mmfrávik), nativeZ:null. Engir nýirvegleggir eða stefnuregla. Hreinar localleiðir tilEskifjarðar/Neskaupstaðar; önnurpör beint áR1.497 focused-próf/lint/build/IS-ENvafri ograunlocalhostveður-færðgræn.3300eldri geometryId/lengdir/pointIds óbreytt. Eigin PASS/CLOSED undirlotu; eigandaprófun bíður. Engin nýfullcoverage samkvæmtplani. Maxnýttspápunktabil130,639km sýntíUI; eldri göt standa.51selections/55af56hnit óbreytt.

Fyrri lota: [Eskifjörður](eskifjordur-network/cc-report.md),76 nýjar áttir/128 kostir og26IS/EN-heiti. Einn retained950leggur2834/einn punktur við samþykktan2834END, nativeZ:null. Bein21,172km-leið tilNeskaupstaðar um göngin; önnur pör fara ekki um Norðfjarðargöng.384 afmörkuð próf, lint/build/IS-ENvafri og raunstaðbundið veður/færð græn.3172eldri geometryId/lengdir/pointIds óbreytt. Eigin PASS/CLOSED undirlotu; eigandi staðfesti „Virkar“ 2026-12-09. Engin ný fullcoverage samkvæmt samþykktu afmörkuðu plani. Maxnýttspápunktabil130,639km sýntíUI; eldri göt standa.51selections/55af56hnit óbreytt.

Fyrri lota: [Neskaupstaður](neskaupstadur-network/cc-report.md),74nýjaráttir/126kostir/einnpunktur. Selected2832START=3320END,nativeZ:null;8retained-tier0línur umNorðfjarðargöng,afmörkuð local-MVP-stefnuforsenda1both/5forward. Innrijoints0m/R1mót2,543mm.137focusedpróf,3046eldri identities/lengdir/punktar,lint/build/IS-ENvafri ograunstaðbundin veður/færð græn. Ein fullcoverage5339PASS/2eldriFAILaf5341; sömu2skrár18/18PASS meðcoverageeinangrað,óbreyttpróf/tímamörk. Ekki allgrænfullkeyrsla. Eigin PASS/CLOSED undirlotu; eigandi staðfesti „Þetta virkar“ 2026-12-08. Maxnýttspápunktabil130,639km sýntíUI;eldrigötstanda.51selections/55af56hnitóbreytt.

Fyrri lota: [Vopnafjörður](vopnafjordur-network/cc-report.md),72nýjaráttir/190kostir og29IS/ENheiti. Samþykktur3707END=3182START=3671END,nativeZ32.8899,engin nývegagögn. Aðkomur umÞórshöfn ogVopnafjarðarheiði,báðar870/874localleiðir ogeittglobal100km. Reykjavík583,533kmcoastdefault/671,636kmumÞórshöfn-Kaldakinn.162focusedpróf,lint/build/IS-ENvafri ogstaðbundiðgeometry/data meðveðri/færð græn. Maxnýttspápunktabil158,822km sýntíUI;eldrigötstanda. 2856eldri identity/lengdir/pointIds óbreytt. Ein loka-fullcoverage5242/5242próf í280/280skrám PASS með2workers,1436,51s. EiginPASS/CLOSED undirlotu; eigandi staðfesti „Virkar“ 2026-12-08.51selections/55af56meðvaliðhnitóbreytt.

Fyrri lota: [Þórshöfn](thorshofn-network/cc-report.md),70nýjaráttir/364kostir. Eigandasamþykktur3508END=3259START áNorðausturvegi85 sunnanbæjarins,nativeZ:null; enginnnýrvegur. Vestur/Þistilfjörður og austur/Brekknaheiði,3ringaðkomur og Melrakkasléttukostir innan einsglobal100km.53IS/ENleiðarheiti,raunhandlers/vafrapróf og staðbundiðgeometry/data meðveðri/færð græn. Maxnýttspápunktabil181,283km sýntíUI;eldriKópaskers/Raufarhafnargöt standa. 2492eldri identity/lengdir/pointIds óbreytt. Loka-fullcoverage5118/5118próf í279/279skrám PASS með2workers,1149,35s,einfullkeyrsla;fyrriKópaskersprófgræn. EiginPASS/CLOSED undirlotu; eigandi staðfesti „Virkar“ 2026-12-08.51skráðstaðarvöl,55af56meðvaliðhnit;aðeinsKeflavíkbæróvalinn.

Fyrri lota: [Raufarhöfn](raufarhofn-network/cc-report.md), 68 nýjar áttir/374 kostir. Enginn nýr vegur; fyrirliggjandi49línur endurnýttar og einn punktur við samþykktan3169START=3168END, nativeZ:null. Suður874/85 og Melrakkaslétta870, þrjár hringaðkomur/global100km. Kópasker41,639/54,641km og Húsavík130,639/152,066km beinar localleiðir. 2118eldri identity/lengdir/punktar óbreytt;163focusedpróf, lint/build, IS/ENvafrapróf og raunstaðbundið geometry/data meðveðri/færð græn. **Maxnýleiðaspápunktabil251,105km**, sýntíUI; eldri Kópaskers301,626kmgagnagat stendur. Ein fullcoverage:4969PASS/2FAIL af4971, aðeins gömul Kópaskers/Bíldudals-safnpróf yfir30s; skipt niður með sömu assertions/tímamörkum og18/18PASS meðcoverage einangrað. Ekki ný allgræn fullkeyrsla. EiginPASS/CLOSED undirlotu; eigandi staðfesti „Þetta virkar“ 2026-12-07.

Fyrri lota: [Kópasker](kopasker-network/cc-report.md),66nýjaráttir/274kostir.39nýjarretainedtier0línur+10Húsavíkendurnýttar,einnpunktur3706END=8674START=2443START,nativeZ:null. Báðar870brottfarir/Melrakkaslétta,3ringaðkomur/global100km. Strandaðkoma85stysttilEgilsstaða.1844eldriidentity/lengdir/punktaróbreytt,134focusedpróf/lint/build/IS-ENvafrapróf ograunstaðbundingeometry/data meðveðri/færðgræn. **Stærstaspápunktabil301,626km**,ástrand-/Melrakkasléttuleið;raungagnagat sýntíUI,ekkiþéttveðurþekja. Loka-fullcoverage4846próf/277skrár PASS með2workers og eiginPASS/CLOSEDundirlotu; eigandi staðfesti „Virkar“ 2026-12-07.

Fyrri lota: [Reykjahlíð (Mývatn)](reykjahlid-network/cc-report.md),64nýjaráttir/100kostir. Fyrirliggjandi3566START=1909v2,tier2,nativeZ289.604;engin nývegagögn. Einnpunktur,enginendapunktstvítekning. Húsavík53,075kmHólasandurdefault/95,418kmKaldakinn,global100km/réttIS-ENheiti.1744eldriidentity/lengdir/punktaróbreytt,lint/build/IS-ENvafrapróf ograunstaðbundingeometry/data meðveðri/færðgræn. Maxspápunktabil106,311kmífyrirliggjandiDjúp. Loka-fullcoverage4749PASS/1óbreyttaffiliateFAILaf4750prófum;affiliate-skrá4/4PASSmeðcoverageeinangrað,ekki allgrænfullsvíta.91nýpróf PASS,eiginPASS/CLOSEDafmarkaðrarundirlotu; eigandi staðfesti „Virkar“ 2026-12-07.

Fyrri lota: [Húsavík](husavik-network/cc-report.md),62nýjaráttir/182kostir,tíunýjarretainedtier0línur85/87 ogeinnpunktur viðsamþykktan3092START=3093END,nativeZ:null. Kaldakinn/Hólasandur,báðirvalkostir/global100km,réttraunheiti/default. Strand85 útilokað fyrirallar62áttir,min139,621km yfirminimum.1562eldriidentity/lengdir/punktaróbreytt,lint/build/IS-ENvafrapróf ograunstaðbundingeometry/data meðveðri/færðgræn. Maxspápunktabil106,311kmífyrirliggjandiDjúp. Loka-fullcoverage4659próf/275skrár PASS með2workers og eiginPASS/CLOSED undirlotu; eigandi staðfesti „Virkar“ 2026-12-07.

Fyrri lota: [Akureyri](akureyri-network/cc-report.md),60nýjaráttir/94kostir. SamþykkturC-endi2940END=3876START ífyrirliggjanditier2gögnum,nativeZ:null,engin nývegagögn. Beinar82leiðir tilDalvíkur40,675km/Ólafsfjarðar59,272km/Siglufjarðar76,287km,ánÓlafsfjarðarendpoint-króks. Global100km/réttIS-ENheiti;1468eldriidentity/lengdir/punktaróbreytt. Focusednýpróf/lint/build/IS-ENvafrapróf ograunstaðbundingeometry/data meðveðri/færðgræn. Maxnýleiðapunktabil106,311km. Loka-fullcoverage4572próf/274skrár PASS með2workers og eiginPASS/CLOSED undirlotu; eigandi staðfesti „Virkar“ 2026-12-07.

Fyrri lota: [Dalvík](dalvik-network/cc-report.md),58nýjaráttir/174kostir.Enginnnýrvegur;samþykkt3567v0/tier0punktur meðnativeZ:null. DirectÓlafsfjörður18,597km/Siglufjörður35,612km,án793,784mÓlafsfjarðarendpoint-króks.RéttIS/ENheiti ogdestination-dependentdefault;global100km.47focusedpróf/lint/build/IS-ENvafrapróf ograunstaðbundingeometry/data meðveðri/færðgræn.1294eldriidentity/lengdir/punktar óbreytt;maxnýleiðapunktabil106,311kmífyrirliggjandiDjúp.Loka-fullcoverage4443próf/273skrár PASS með4workers og eiginPASS/CLOSED undirlotu; eigandi staðfesti „Virkar“ 2026-12-06.

Fyrri lota: [Ólafsfjörður](olafsfjordur-network/cc-report.md),56nýjaráttir/174kostir. Aðeins15361nýrlínuleggur380,688m og einnpunktur, gömlu30Siglulínur endurnýttar. BeinSiglufjarðarleið17,809km ogbein75Sauðárkróks110,585km; austurheitiMúlagöng/Dalvík rétt,global100km báðaraðkomur/Bíldudalskostir.1120eldriidentity/lengdir/punktar óbreytt;lint/build/IS-ENvafrapróf ograunstaðbundingeometry/data meðveðri/færðgræn. Stærstapunktabilnýleiða106,311kmífyrirliggjandiDjúp. Loka-fullcoverage4434próf/272skrár PASS með4workers og eiginPASS/CLOSED undirlotu. Fyrri tvö Bíldudals-prófatimeout ogafmarkaðarprófaleiðréttingar skráðar ískýrslu; eigandi staðfesti „Virkar“ 2026-12-05.

Fyrri lota: [Siglufjörður](siglufjordur-network/cc-report.md),54nýjaráttir/162kostir,báðar76/82aðkomur ogbein75leið tilSauðárkróks92,776km.30línur/einnpunktur,ringmót1,96/2,26mm. Global100km yfirbáðar aðkomur/Bíldudalskosti;ekkiVarmahlíðarskyldukrókur eða16mÓlafsfjarðar-gagnabrú (raun3565v3 notað).46focusedpróf/lint/build ogIS/ENvafrapróf græn;958eldriidentity/lengdir/punktar óbreytt. Stærsta spápunktabil nýleiða107,823km sýnt íUI. Raunstaðbundin geometry/data tilSauðárkróks/Egilsstaða meðveðri/færð græn. Fullcoverage4425próf/271skrár PASS með4workers og eiginPASS/CLOSED undirlotu; eigandi staðfesti „Virkar“ 2026-12-05.

Fyrri lota: [Varmahlíð](varmahlid-network/cc-report.md), 52 nýjar áttir/86 kostir. Enginn nýr vegur, raw2477v1/tier2; bein75leið til Sauðárkróks24,373km/tier0. Rétt nativeframsetning sama veðurpunkts eftirpari, án snap eða synthetic zero-leg.47focusedpróf/lint/build ogboundedIS/ENvafrapróf græn;872eldriidentity/lengdir/punktar óbreytt. Raunstaðbundin geometry/data fyrir75ogring gefa veður/færð; ekki production. Fullcoverage4417próf/270skrár PASS með4workers, eiginPASS/CLOSED undirlotu; eigandi staðfesti „Virkar“ 2026-12-05.

Fyrri lota: [Sauðárkrókur](saudarkrokur-network/cc-report.md),50nýjaráttir/84kostir um24,373km suður75aðkomu. Mót2,44mm/einnnýrpunktur.47focusedpróf, lint/build ogboundedIS/ENvafrapróf græn;788eldri identity/lengdir/punktar óbreytt. Raunstaðbundin Sauðárkrókur→Skagaströnd geometry/data-beiðni græn meðveðri/færð; ekki production/staðfest akstursheimild. Fullcoverage4408próf/269skrár PASS með4workers, eiginPASS/CLOSED undirlotu; eigandi staðfesti „Virkar“ 2026-12-05.

Fyrri lota: [Skagaströnd](skagastrond-network/cc-report.md),48nýjaráttir/82kostir um20,620km staðfesta vestari74/73aðkomu;ný tier0/tier2mót2,07mm og einn spápunktur. Blönduós21,952km/Hvammstangi78,797km bein heiti;réttar Bíldudalsaðkomur/100km.47focusedpróf,loka-fullcoverage4399próf/268skrár með4workers,lint/build ogboundedIS/ENvafrapróf meðstubbum græn. Fyrri80Blönduós/78Hvammstanga/64Drangsnes/62Reykhóla/98Bíldudals/56Þingeyrar/54Bolungarvíkur/52Súðavíkur/162Snæfellsnes geometryId/lengd/punktar ogpilot-version óbreytt. Fyrri affiliate-prófsvilla/coverage-keyrsluárekstur oggræn lokaendurkeyrsla skráð ískýrslu;ekki default/hostedCI eða lifandi veitur prófuð. **AustariÞverárfjallskeðja2944→2932 er ekki boðin vegna67,43mmgagnabils (>5mm);engin ágiskuð brú.** Frekari Norðurlands-/landsþekja bíður.

| Staður | Auðkenni | Núverandi staða |
|---|---|---|
| Reykjavík | reykjavik-raudavatn | Almennur netstaður, báðar áttir við hina 50 |
| Kópavogur | kopavogur | Óinnleitt í Frá/Til |
| Hafnarfjörður | hafnarfjordur | Óinnleitt í Frá/Til |
| Mosfellsbær | mosfellsbaer | Almennur netstaður, báðar áttir við hina 50; núverandi R1-hnútur við Þingvallaveg, ekki ný veg36-leið |
| Keflavík | keflavik | Óinnleitt í Frá/Til |
| Keflavíkurflugvöllur (KEF) | keflavikurflugvollur-kef | Óinnleitt í Frá/Til |
| Grindavík | grindavik | Óinnleitt í Frá/Til |
| Akranes | akranes | Almennur netstaður, báðar áttir við hina 50 |
| Borgarnes | borgarnes | Almennur netstaður, báðar áttir við hina 50 |
| Stykkishólmur | stykkisholmur | Almennur netstaður, báðar áttir við hina 50 |
| Grundarfjörður | grundarfjordur | Almennur netstaður, báðar áttir við hina 50 |
| Ólafsvík | olafsvik | Almennur netstaður, báðar áttir við hina 50 |
| Búðardalur | budardalur | Almennur netstaður, báðar áttir við hina 50 |
| Reykhólar | reykholar | Almennur netstaður, báðar áttir við hina 50 |
| Patreksfjörður | patreksfjordur | Almennur netstaður, báðar áttir við hina 50 |
| Tálknafjörður | talknafjordur | Almennur netstaður, báðar áttir við hina 50 |
| Bíldudalur | bildudalur | Almennur netstaður, báðar áttir við hina 50 |
| Þingeyri | thingeyri | Almennur netstaður, báðar áttir við hina 50 |
| Ísafjörður | isafjordur | Almennur netstaður, báðar áttir við hina 50 |
| Bolungarvík | bolungarvik | Almennur netstaður, báðar áttir við hina 50 |
| Súðavík | sudavik | Almennur netstaður, báðar áttir við hina 50 |
| Hólmavík | holmavik | Almennur netstaður, báðar áttir við hina 50 |
| Drangsnes | drangsnes | Almennur netstaður, báðar áttir við hina 50 |
| Hvammstangi | hvammstangi | Almennur netstaður, báðar áttir við hina 50 |
| Blönduós | blonduos | Almennur netstaður, báðar áttir við hina 50 |
| Skagaströnd | skagastrond | Almennur netstaður, báðar áttir við hina 50 um vestari74/73aðkomu; austari73gagnabil óleyst |
| Sauðárkrókur | saudarkrokur | Almennur netstaður, báðar áttir við hina 50 um suður75aðkomu |
| Varmahlíð | varmahlid | Almennur netstaður, báðar áttir við hina 50; raw Hringvegsendpoint og bein75leið til Sauðárkróks |
| Siglufjörður | siglufjordur | Almennur netstaður, báðar áttir við hina 50; Strákagöng/Hofsós ogHéðinsfjarðargöng/Dalvík,global100km |
| Ólafsfjörður | olafsfjordur | Almennur netstaður, báðar áttir við hina 50; bein Héðinsfjarðarleið tilSiglufjarðar,báðar aðkomur/global100km |
| Dalvík | dalvik | Almennur netstaður, báðar áttir við hina 50; beinMúlaganga-/Héðinsfjarðarleið,global100km ogsuður82aðkoma |
| Akureyri | akureyri | Almennur netstaður, báðar áttir við hina 50; samþykktur C-endi,82/göng ogglobal100km |
| Húsavík | husavik | Almennur netstaður, báðar áttir við hina 50; Kaldakinn85/Hólasandur87,global100km |
| Reykjahlíð (Mývatn) | reykjahlid-myvatn | Almennur netstaður, báðar áttir við hina 50; samþykkt3566START,Húsavík85/87,global100km |
| Kópasker | kopasker | Almennur netstaður, báðar áttir við hina 50;870suður/Melrakkaslétta,3ringaðkomur/global100km;gisinpunktspá |
| Raufarhöfn | raufarhofn | Almennur netstaður, báðar áttir við hina 50;874suður/Melrakkaslétta870,3hringaðkomur/global100km;gisinpunktspá |
| Þórshöfn | thorshofn | Almennur netstaður, báðar áttir við hina 50;vestur/austur85 og Melrakkaslétta/global100km;gisinpunktspá |
| Vopnafjörður | vopnafjordur | Almennur netstaður, báðar áttir við hina 50;aðkomur umÞórshöfn/Vopnafjarðarheiði/global100km;gisinpunktspá |
| Egilsstaðir | egilsstadir | Almennur netstaður, báðar áttir við hina 50 |
| Seyðisfjörður | seydisfjordur | Almennur netstaður, báðar áttir við hina 50 |
| Neskaupstaður | neskaupstadur | Almennur netstaður við hina49 íbáðaráttir um Norðfjarðargöng; eigin PASS og samþykki eiganda 2026-12-08 |
| Eskifjörður | eskifjordur | Innleiddur við hina49 íbáðaráttir; bein Norðfjarðargangaleið tilNeskaupstaðar, R1aðkoma umEskifjarðarveg; eigin PASS og samþykki eiganda 2026-12-09 |
| Reyðarfjörður | reydarfjordur | Innleiddur við hina49 íbáðaráttir, R1hnútur ogbeinar localleiðir tilEskifjarðar/Neskaupstaðar; eigin PASS; eigandaprófun bíður |
| Fáskrúðsfjörður | faskrudsfjordur | Innleiddur við hina49 íbáðaráttir; R1aðkoma2536END,Ólafsvík3kostir/Selfoss1kostur; eigin PASS; eigandaprófun bíður |
| Djúpivogur | djupivogur | Almennur netstaður við hina49 í báðar áttir; retained3761/veg98, eigin bæjarpunktur; eigin PASS og samþykki eiganda 2026-12-09 |
| Höfn | hofn | Almennur netstaður við hina49 í báðar áttir; punktur 3652END=55362START (Hringvegur/Hafnarvegur99), eigin bæjarpunktur, eldri hofn-route óbreyttur; eigin PASS og samþykki eiganda 2026-12-09 |
| Skaftafell | skaftafell | Almennur netstaður við hina49 í báðar áttir; punktur 3513END (Hringvegur/Skaftafellsvegur; tier-2 hnútur 3513 v2=3514 v0, Z79.4656), eigin bæjarpunktur skaftafell-town-route, engir eldri punktar nálægt; eigandi staðfesti „Þetta virkar“ |
| Kirkjubæjarklaustur | kirkjubaejarklaustur | Almennur netstaður við hina49 í báðar áttir; punktur 2313END (Hringvegur, hringtorg 1/205; brú um retained 8675), eigin bæjarpunktur, eldri kirkjubaejarklaustur-route/nupsstadur-route óbreyttir (síðarnefndi falinn á K-pörum); eigandi staðfesti „Virkar“ |
| Vík | vik | Aðeins eldri Reykjavík→Vík |
| Hvolsvöllur | hvolsvollur | Almennur netstaður við hina49 í báðar áttir;3593END/sourceZ31.488,eiginbæjarpunktur; eigin PASS og samþykki eiganda 2026-12-10 |
| Hella | hella | Almennur netstaður, báðar áttir við hina 50 |
| Selfoss | selfoss | Almennur netstaður, báðar áttir við hina 50 |
| Hveragerði | hveragerdi | Almennur netstaður við hina49 í báðar áttir;2135END/sourceZ34.298,núverandi36807hringtorg; eigin PASS og samþykki eiganda 2026-12-10 |
| Þorlákshöfn | thorlakshofn | Almennur netstaður við hina49 í báðar áttir umveg38/Hveragerði;aðrarstaðleiðirutanlotu. EiginPASS og samþykki eiganda 2026-12-10 |
| Flúðir | fludir | Almennur netstaður við hina49 í báðar áttir umsuðurveg30/Skeiðavegamót;aðrarstaðleiðirutanlotu. EiginPASS og samþykki eiganda 2026-12-10 |
| Laugarvatn | laugarvatn | Almennur netstaður við hina49 í báðar áttir umsuðurvegi37/35/Selfoss;aðrarstaðleiðirutanlotu. EiginPASS og samþykki eiganda 2026-12-10 |

Ekki loka #493 með þessari töflu eða afmörkuðu svæðis-PASS. Vík og staðirnir 14 halda áfram sem ólokin netþekja; eigandi ræður lokun miðans.

---

2026-11-06. Vinnuskrá fyrir yfirferð valstaða. Eigandi vill að notandi geti valið helstu staði við allan Hringveginn í báða enda og valda stærri staði á tengivegum. Reykjavík–Selfoss, Reykjavík–Hella og Egilsstaðir–Seyðisfjörður eru viðmiðunardæmi.

## Vinnulisti eftir svæðum

| Svæði | Staðir við hringinn eða í næsta nágrenni sem þarf að yfirfara | Stærri staðir á tengivegum sem þarf að meta |
|---|---|---|
| Höfuðborgarsvæði og Reykjanes | Reykjavík, Mosfellsbær | Kópavogur, Garðabær, Hafnarfjörður, Reykjanesbær, Grindavík, Vogar, Sandgerði, Garður |
| Vesturland | Borgarnes, Bifröst | Akranes, Stykkishólmur, Grundarfjörður, Ólafsvík, Hellissandur, Búðardalur |
| Vestfirðir og Strandir | Gatnamót tenginga við veg 1 | Ísafjörður, Bolungarvík, Súðavík, Suðureyri, Flateyri, Þingeyri, Bíldudalur, Tálknafjörður, Patreksfjörður, Hólmavík |
| Norðurland vestra | Hvammstangi, Blönduós, Varmahlíð | Skagaströnd, Sauðárkrókur, Hofsós, Siglufjörður |
| Norðurland eystra | Akureyri, Reykjahlíð, Laugar | Hrafnagil, Dalvík, Ólafsfjörður, Grenivík, Húsavík, Kópasker, Raufarhöfn, Þórshöfn |
| Austurland | Egilsstaðir, Fellabær, Reyðarfjörður, Fáskrúðsfjörður, Stöðvarfjörður, Breiðdalsvík, Djúpivogur | Vopnafjörður, Borgarfjörður eystri, Seyðisfjörður, Eskifjörður, Neskaupstaður, Stöðvarfjörður og fleiri firðir eftir nákvæmri yfirferð tenginga |
| Suðaustur- og Suðurland | Höfn, Kirkjubæjarklaustur, Vík, Hvolsvöllur, Hella, Selfoss, Hveragerði | Þorlákshöfn, Eyrarbakki, Stokkseyri, Flúðir, Laugarvatn, Reykholt, Laugarás |

Listinn er upphafsskönnun. Nálægð við veg 1 segir ekki hvort staður þarf eigin tengiveg. Stöðvarfjörður er eitt staðarauðkenni sem þarf að flokka eftir nákvæmri tengingu. Staðir sem krefjast ferju þurfa sérstaka umfangsákvörðun.

## Skráning sem þarf fyrir hvern stað

1. Taka byggðakjarna og mannfjölda úr dagsettu gagnasetti Hagstofu. Skoða einnig minni staði með mikilvæga þjónustu eða gatnamót, svo valið byggist ekki eingöngu á íbúafjölda.
2. Skrá staðarauðkenni, heiti, valinn aðkomupunkt og nákvæma tengingu við veg 1 eða studdan tengiveg. Aðgreina miðbæ frá aðkomupunkti. Akureyrarendi C er þegar samþykktur. Reykjavík þarf eigin staðfesta tengingu við hringinn.
3. Festa útgáfu vegagagna. Fyrir hvern legg skrá vegnr, IDFERILL, IDBUTUR, enda, lengd og sönnunargráðu fyrir hvora akstursátt. Bera varðveitt gögn saman við núgildandi vegaskrá þar sem lega hefur breyst, sérstaklega við Hornafjörð.
4. Merkja hvern stað og tengingu sem staðfest, þarfnast yfirferðar eða utan valins útgáfuumfangs. Valstaðir í viðmóti þurfa staðfesta tengingu og prófaða leiðarsamsetningu.

## Leiðarsamsetning og birting

- Hringvegur er tengd lykkja. Fyrir tvo ólíka hringhnúta eru tvær leiðir um hringinn. Frá Reykjavík er eðlilegt að merkja þær „Um Borgarnes og Norðurland“ og „Um Selfoss og Suðurland“. Fyrir önnur pör skulu leiðarmerkingar byggjast á þeim stöðum sem raunverulega liggja á leiðinni.
- Tengivegir tengja valstaði við hringinn. Ef báðir staðir liggja á sama tengivegi getur ein bein leið átt við. Engin þörf á að fara út á hringinn eða sýna gervivalkost. Egilsstaðir–Seyðisfjörður um veg 93 er grunnpróf.
- Reykjavík–Selfoss og Reykjavík–Hella skulu samnýta samsvarandi vegleggi. Staðfestið styttri leið og lengri hringvalkost eftir vegalengd þar sem báðir eru studdir. Viðsnúningur á Frá/Til krefst réttrar stefnu og röðunar. Lokun er sýnd á viðkomandi leið.
- Sýna veðurpunkta í leiðarröð og sama valda spátíma á öllum. Milli punkta má opna vegkafla, nýjustu færð og tilkynningar sem hægt er að tengja við kaflann. Merkja óþekkta stöðu, aldur gagna og ónákvæma staðsetningu. Færð Vegagerðarinnar er nýjasta tiltæka staða og veðurspáin er punktspá.

## Opinberar heimildir yfirfarnar 2026-11-06

- [Hagstofa Íslands, sveitarfélög og byggðakjarnar](https://www.hagstofa.is/talnaefni/ibuar/mannfjoldi/sveitarfelog-og-byggdakjarnar/)
- [Hagstofa Íslands, meðalmannfjöldi eftir þéttbýlisstöðum](https://px.hagstofa.is/pxis/pxweb/is/Ibuar/Ibuar__mannfjoldi__2_byggdir__Byggdakjarnar/MAN030106.px/)
- [Vegagerðin, vegir og vegaskrá](https://www.vegagerdin.is/samgongukerfid/vegakerfid/vegir)
- [Vegagerðin, vegalengdir frá Seyðisfirði](https://www.vegagerdin.is/samgongukerfid/vegakerfid/vegir/vegalengdir/seydisfjordur/reykjavik)
- [Vegagerðin, gagnasnið færðar](https://www.vegagerdin.is/vegagerdin/gagnasafn/faerd-gagnasnid)
- [Vegagerðin, yfirlit framkvæmda](https://www.vegagerdin.is/verkefnin/framkvaemdir)
