# #493 — Varmahlíð sem almennur Frá/Til-staður

2026-12-05 · Ripley/Codex · Owner-approved execution snapshot v1. Eigandi: „Haltu áfram“. Framkvæmd/eigin review hér; ekki Jonesy-samþykkt.

## Afhending

Tengja Varmahlíð við alla26núverandi almenna netstaði, báðar áttir:52nýjaráttir. Sauðárkrókur/Skagaströnd/Blönduós/Hvammstangi, núverandi hringstaðir, Akranes/Borgarnes, Snæfellsnes ogVestfirðir með. Víkfixed-only ogaðrir nýir staðir utanlotu. Fyrirliggjandi Frá/Til/Tengistaðir, kort, veður/færð/tilkynningar, tímasleði ogalmennar IS/EN-stillingar. Enginn nýr hamur/ETA/veita/dependency/routing-rammi. #493áframopið.

Lesa AGENTS.md/CLAUDE.md/docs/ai/README.md/CURRENT.md/þekjuskrá, Blönduós ring-endpoint ogSauðárkróks75aðkomu. Gildandi eiganda-undantekning heimilar framkvæmd/eigin review hér þegar eigandi kveður á um framhald; ekki búa til óháð Jonesy-samþykki. Eigandi hefur nú heimilað framkvæmd þessarar lotu.

## Sannað úr varðveittum gögnum

Samþykkt selections.varmahlid:2477END,65.55340044/-19.44533505. Owner WGS84GeoJSON í docs/ai/tasks/ticket-501/owner-packages-2026-11-19/vegagerdin-ids/Vegagerdin-faerdferlar-WGS84.geojson:OBJECTID4395/tier0. Sama endpoint-WGS84 ogsamþykkt val.

Pilot-ring inniheldur2477vertex1,OBJECTID1356/tier2 úr docs/ai/tasks/ticket-483/samples/wfs-vegnr1-all.json. Probe les rawLatin1 ogstaðfestir raunnative-endann nákvæmlega: X479427.6842/Y561770.4759/Z20.3519. SamaXY og2734vertex0, sem hefur aðra sourceZ20.3906. Nota samræmt2477Z, ekki blanda heimildum eða kalla survey/forecast-hæð. Ekkert núverandi points[] registry-id áþessu literalXY. Endurvörpun valinna WGS84hnita gefur X479427.6844367865/Y561770.4783257172,2,437247mm frárawtier2, innan5mm. Hvort tier heldur sínum raunhnitum; ekkert snap.

Varmahlíð er því rawring-endpoint, ekki nýr vegleggur eða syntheticzero-length aðkoma. Pilot/eldri runtime-version óbreytt. Fyrirliggjandi Sauðárkróks-línur2715/2716/2717 á75 liggja frá samþykkta Sauðárkrókspunktinum aðtier0framsetningu sömu gatnamóta. **Varmahlíð↔Sauðárkrókur er sjálfur75leggurinn,24.373,055m, án hringkróks ogán skyldubæjar.**

Probe íevidence/probe.mjs/probe-output.json sannar52áttir/86boðna samsetningarkosti ínúverandi geometry-helper og sérstökum raun75legg. Einnig sourcehashar, raw2477endpoint, tiermunur ogtómt registry-match. Ekki fullAPI/UI/forecast/cache prófun eða staðfest akstursheimild.

| Frá Varmahlíð | Styttri planar km | Heiti |
|---|---:|---|
| Sauðárkrókur |24,373|direct|
| Blönduós |49,539|direct|
| Skagaströnd |68,828|direct|
| Hvammstangi |106,384|direct|
| Reykjavík |279,884|umHoltavörðuheiði|
| Egilsstaðir |335,661|umAkureyri|

## Minnsta heila innleiðing

1. Lítið Varmahlíðar-endpoint/forecast-point module eftirBlönduós-mynstri. Raw2477v1 endpointúrpilot,heimild1356/tier2 ogsamþykkt WGS84. Einnlogicalvarmahlid-route punktur, ekki nýr svæðisvegapakki, globalpointpool eða pilotbreyting.
2. Ný afmörkuð parfjölskylda viðhina26. Endurnýta composeRetainedRingCandidates ognúverandi retainedloadara/assembly meðréttum remoteaðkomum. Nauðsynleg lítil helper-aðlögun aðeinsfyrir nýju köllin, eldri allowlistar/útgáfur/identity óbreytt. BæðiBíldudalsapproach ogsysturpunktar,globalminimum+100.000m,stystadefault,dedup/engarendurteknarbrúnir. Innriuncut/n-cut eru ekki notendaáttir; rétt actualheiti/direct.
3. Sérmeðhöndla Varmahlíð↔Sauðárkrók meðraun75localgeometry, ekki hringleggur þegar ringfrom=ringto gefursame_place. Engin gervinúllbrún eða brú yfir2,44mm. Native-punktaaðild verður aðstemma: fyrir þessa tier0leið þarf sama logicalVarmahlíðar-point rétta nativeXYframsetningu á2717v0 ognativeZ:null vegna sourceZ0; fyrir ringleiðir notarhann2477v1/tier2/nativeZ20.3519. Sama samþykkta lat/lon íbáðum. Þetta er skráð cross-tier framsetning, ekki færður rawpunktur eða tvö nýlogicalids. Source/tier/versions íidentity/cache; canonicalprovider-sókn ogdisplay eftirferðastefnu haldast. Efnúverandi finalize þarf lítið innansviðs specialcase fyrironecomponent/tier0 er þaðheimilt; enginn almennur routingrammi.
4. Nýja punkta-/línusamhengið aðeins ínýju fjölskyldunni. Endurnýta raunonroute punkta/IDBUTUR; F2/road68varnir óbreyttar. Sýna mældpunktabil/gagnagöt; ekki nýr millipunktapakki. Sami spátími fyriralla ognýjasta færð aðskilin.
5. Samræma geometry/data-dispatch, option/geometryId/versions, frontendclassification/identity/dataeligibility, núverandi valhóp ogsama-staðar-clientvörn. Allir52valdir úrUI, sama-staðar enginAPI. Dataendurreiknar og hafnarinvalid/óboðnum/mismatch fyrirupstream. Draft/race/retry varðveitt. Engar Free/Pro/scoring/greiðslubreytingar.

## Hófleg sannprófun

Fyrst sanna Varmahlíð↔Sauðárkrók (24,373km,onecomponenttier0,réttnativepoint),↔Blönduós/Skagaströnd/Hvammstanga,↔Reykjavík/Egilsstaði og↔Stykkishólm/Bíldudal áðurenfullmatrix/UI erbyggt. Síðanfocusedmatrix allra52átta/boðinna kosta íraunhandler/frontend: réttendpoint/source/tier/slices,mót<=5mm,engarendurteknarbrúnir,raunnativepunktar/IDBUTUR,global100km/default/dedup/raunheiti ogidentity. Merktforecastlat/lon/elevation/series/cache/display báðarstefnur ogbeiðnarröð, sérstaklega75local vsringframsetning Varmahlíðar, Akranes/Snæfellsnes/Bíldudalur. Invalid/mismatch/óboðinn/sama-stað ogno-upstream höfnun.

Eldri84Sauðárkróks/82Skagastrandar/80Blönduós/78Hvammstanga ogWF/Snæfellsnes/Akranesidentity/lengd/pointIds óbreytt; pilot-version ogAkranesJ1. Lint/build; efsharedhelper snertur ein fullcoverage-lokakeyrsla meðmaxWorkers=4. Ekki samhliða coverage; ekki fullyrða default/hostedCI eða leystan eldri óstöðugleika.

Ein boundedChromiumlota meðraunhandlers/stubbuðum upstream: Varmahlíð↔Sauðárkrókur360pxIS og↔Stykkishólmur1280pxEN; val/kostaskipti/réttdata/kort/veður/færð/tímasleði/víxlun/sama-staðar-noAPI/nooverflow. Bíddu eftirlokadata viðskipti. Eitt staðbundið raungeometry/data-próf þegar fyrirliggjandi Vite5173/Vercel3000er ígangi; aðgreina frástubbum ogproduction.

Skrá cc-report/eiginresult-review efhér/CURRENT/þekjuskrá. Eftirinnleiðingu28UIstaðir/27almennir;af56eru26almennir,Víkfixed,29ekkiUI +Flókalundurutan56. All-pair756áttir,703studd/53óstuddVíkpör, staðfesta úrraunlista. #493áframopið.

STOP ef endpoint/chain/nativepoint-aðild ekki sannreynanleg, raunnotuðmót>5mm,eðaþarf nýjanpunkt/snap/veitu/dependency/breiðariroutingstefnu utanþessararafmörkunar. Sýna hindrun ogeinfaldasta val áðurenumfangstækkar. AðrarNorðurlandsleiðir ogaustari73gagnabilSkagastrandar utanlotu. Planarlengdir,DrivingAccessUNVERIFIED;enginETA/öryggisráðlegging. Engincommit/stage/push/deploy/GitHubskrif/lokun#493.
