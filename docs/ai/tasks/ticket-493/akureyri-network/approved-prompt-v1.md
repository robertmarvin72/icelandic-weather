# #493 — Akureyri sem almennur Frá/Til-staður

2026-12-07 · Ripley/Codex · Owner-approved execution snapshot v1. Eigandi: „haltu áfram“ eftir tilbúna lotu. Gildandi eiganda-undantekning um framkvæmd/eigin review hér stendur; engin Jonesy-samþykkt búin til. Eigandi heimilar framkvæmd og eigin yfirferð hér samkvæmt gildandi undantekningu.

## Afhending

Tengja Akureyri í báðar áttir við alla 30 núverandi almenna netstaði: 60 nýjar áttir. Núverandi Frá/Til er UI-inngangurinn. Nota kort, valkosti, veður, færð, tilkynningar, tímasleða og almennar IS/EN-stillingar. Vík og aðrir nýir staðir utan lotu. #493 helst opinn.

## Staðfestur grunnur

Eigandi samþykkti Akureyri C 2026-11-06: docs/ai/tasks/ticket-493/akureyri-endpoint-decision.md og server_data/winter-route-places.json#akureyri. Þetta er ekki selections.akureyri í approach-selections; sú færsla er ekki til og má ekki skálda heimild þar.

Runtime-punkturinn er þegar til: tier2 IDFERILL2940 END/vertex2 = 3876 START/vertex0, nákvæm nativeXY 540259.2615/577843.7582, IDBUTUR909030037. EvidenceRef er wfs-vegnr1-all.json#IDFERILL=2940&OBJECTID=331&tier=2. Samþykkt WGS84 65.69570405/-18.12371406. Owner WGS84GeoJSON hefur2940 OBJECTID3573/tier0 með15vertexum; sama endahnit og3876 OBJECTID4570/tier0. Runtime-tier2 hefur3vertexa. Ekki rugla þessum nákvæmnisþrepum saman eða endurgera gömlu línurnar. SourceZ0 er óþekkt → nativeZ:null.

Evidence/probe.mjs og probe-output.json staðfesta uppruna/hash, nákvæma native2940/3876snertingu og14stefnd ring-sýni. Enginn nýr vegur þarf fyrir ring-endann. Pilot-datasetVersion óbreytt. Þetta sannar ekki enn allar60áttir, fullar forecast/road-tengingar, cache eða UI.

Planar sýni fráAkureyri: Reykjavík370.708km umHoltavörðuheiði (hinnkosturinn910.607); Selfoss415.690km (865.505); Hella451.386km (829.861); Egilsstaðir244.837km austur (1036.369); Seyðisfjörður268.986km (1060.518); Borgarnes304.096km; Varmahlíð90.824km. Aðeins styttri kostur þessara para er innan100km. Akureyri↔Hella á því ekki að fá tvo kosti út frá eldri ómældu dæmi eiganda. Reglan gildir samt almennt fyrir allar heilar samsetningar.

## Minnsta heila innleiðing

1. Afmarkað endpoint/forecast-point module á varðveitta tier2punktingum, nativeZ:null og rekjanlegt selectionRef í samþykkta C-ákvörðun. Ekki nýtt val eða breyting á legacy endpoints/pilot JSON. Enginn nýr almennur routing-rammi.
2. Eigin Akureyrar-parfjölskylda og versions/cache/identity. Endurnýta retained-ring-candidate helper fyrir núverandi ring/útibú þar sem hann dugar; bounded reuse fyrir Varmahlíð/Sauðárkrók og Dalvík/Ólafsfjörð/Siglufjörð. Nauðsynlegar litlar helper-aðlaganir heimilar, eldri niðurstöður óbreyttar. Ekki snúa Akureyri hljóðlega í annan Hringvegsenda eða þvinga leiðir í gegnum valda bæjarendapunkta.
3. Sanna fyrst Akureyri↔Dalvík/Ólafsfjörð/Siglufjörð og↔Varmahlíð/Sauðárkrók. Raun82tenging og viðeigandi Múlagöng/Héðinsfjarðargöng/vestari76leiðir; enginn skylduÓlafsfjarðarendpoint-krókur eða skylduVarmahlíðarkrókur. Meta alla heila raunhæfa kosti, síðan einn globalminimum+100000m yfir alla aðkomukosti, þar með báðar Bíldudalsaðkomur. Stysta leið default, dedup og engar endurteknar brúnir. Ekki per-approach forsíun sem felur réttan kost.
4. Akureyri-punktur aðeins í nýju fjölskyldunni. Nativeonroute/tier/IDBUTUR/road68/Þröskulda-varnir og rétt systurpunktaaðild. Gömul logical-point pools/geometryId/lengdir/pointIds óbreytt. Punktur má hafa fleiri varðveittar native-framsetningar aðeins ef raunleiðin krefst þess, með sannaðri <=5mm samsvörun; engin snap/synthetic zero-leg. Gagnagöt og planar/DrivingAccessUNVERIFIED áfram heiðarlega sýnd.
5. Samræma geometry/data-handler, frontend classification/identity/dataeligibility, staðaval og sama-staðar-noAPIvörn. Gömul optionheiti sem nefna Akureyri eru ekki sjálfkrafa rétt þegar Akureyri er endi: nota raunleið IS/EN, t.d. beint/Öxnadalur eða rétt göng/corridor. Eigið optionnamespace ef þarf, engin breyting á gömlum þýðingum. Data hafnar invalid/óboðnum/mismatch áður en upstream er kallað. Sami spátími allra punkta, nýjasta færð aðskilin; núverandi retry/race/draft hegðun varðveitt.

## Sannprófun

Fyrst focused source/endpoint og raunhæf ring/nálæg norðurpör. Síðan60áttir og allir boðnir kostir gegnum raungeometry-handler/frontend: réttur endi, nativepunktar, raunmót<=5mm, IDBUTUR, global100km/default/dedup/engar lykkjur, þýðingar/identity. Merkt forecast lat/lon/elevation/series/cache/display íbáðar áttir ogbeiðnarröð; invalid/mismatch/sama-stað/no-upstream.

Nota parameterized próf á stefnd pör fremur en allt undir einum uppsöfnuðum timeout. Ekki hækka gömul timeout eða breyta gömlum assertions án konkret bilunar. Nýjasta CI-lagfæring skiptir Siglufjarðar54áttum/Bíldudalsáttum í sjálfstæð próf ogCI notarmaxWorkers2; varðveita hana.

Regression: Nota raunvistuð matrix fyrir Dalvík174/Ólafsfjörð174/Siglufjörð162 og fyrri netstaði; staðfesta nákvæman fjölda og geometryId/lengd/pointIds. Grunnurinn fyrirDalvík var1294samsetningar; með174Dalvíkurleiðum eru vænt1468, staðfesta úr vistuðum skrám. Varðveita pilot-version/AkranesJ1.

Lint/build ogein fullcoverage-lokakeyrsla meðmaxWorkers2, ekki samhliða coverage. Ein bounded Chromium-lota: Akureyri↔Dalvík360pxIS og↔Reykjavík1280pxEN, raunhandlers/stubbaðurupstream; staðaval/default/kostir/heiti/kort/veður/færð/tímasleði/víxlun/sama-stað/nooverflow. Raunstaðbundið geometry/data-próf ef fyrirliggjandi þjónusta er í gangi, aðgreint frá stubbum/production.

Eftir lok:32UIstaðir/31almennir; af56eru30almennir,Víkfixed,25ekkiUI, Flókalundur aukastaður. All-pair992áttir,931studd/61óstuddVíkpör, staðfesta úr raunlista. Skrá cc-report/eiginresult-review/CURRENT/þekjuskrá. Eigandaprófun aðlokum, engin lokun#493.

## STOP og umfang

STOP ef samþykktur C-endi eða raunpunktar/60áttir verða ekki sannanleg úr retainedgögnum, notuð raunmót>5mm, eða þarf nýgögn/snap/annanendpoint/dependency/breiðari routingstefnu. Sýna nákvæma hindrun og einfaldasta val áður en umfangstækkar. Engin ferja/Lágheiði/austari73Skagastrandar/nýirvalstaðir/ETA/gagnaveita/gating/scoring/greiðslubreyting. Engin commit/stage/push/deploy/GitHub-skrif.
