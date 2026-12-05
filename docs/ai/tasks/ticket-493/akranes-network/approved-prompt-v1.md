# #493 — Akranes sem almennur Frá/Til-staður — approved v1

2026-12-05 · Ripley · Jonesy APPROVED, umferð 2.

Sjálfstætt framkvæmdarprompt fyrir CC. Lesa AGENTS.md, CLAUDE.md, docs/ai/README.md og CURRENT.md. Hefja aðeins ef CURRENT vísar á þetta skjal á READY_FOR_CC. Setja CC_IN_PROGRESS áður en innleiðing hefst; að lokum skrifa cc-report.md, fylla slóð hennar í CURRENT og setja CC_COMPLETE. Engin frekari prompt-review þarf.

Allar task-slóðir hér eru miðaðar við docs/ai/tasks/ticket-493/ nema full repo-slóð sé gefin. Owner-package er docs/ai/tasks/ticket-501/owner-packages-2026-11-19/.

## Markmið og mörk

Bæta Akranesi við raunverulegt Frá/Til-flæði, í báðar áttir við alla 12 núverandi almenna netstaði: Reykjavík (Rauðavatn), Selfoss, Hella, Egilsstaði, Seyðisfjörð, Borgarnes, Búðardal, Flókalund, Ísafjörð, Hólmavík, Patreksfjörð og Tálknafjörð. Þetta eru 24 nýjar áttir, ekki sérvalin sýnidæmi. Nota núverandi kort, veður, færð, tilkynningar, tímasleða og almennt IS/EN-val. Endurnýta Tengistaðir-hóp fyrir Akranes.

Vík er enn eldri fixed-route-staður og ekki hluti almenns nets í þessari lotu. Snæfellsnes og önnur þekja eru áfram eftir; markmið allra 56 staðanna stendur. Ekki loka #493.

## Varðveittur grunnur — lesa fyrst

- AGENTS.md, CLAUDE.md, docs/ai/README.md og CURRENT.md.
- west-coverage/evidence.md, einkum controlling corrections efst, measure.mjs og measure-output.json. Eldri fullyrðing um ótengd IDFERILL milli tiers er afturkölluð. Borgarnes-network er samþykkt og skal varðveita niðurstöðu hennar.
- Samþykkt Akranes-aðkoma í server_data/winter-route-approach-selections.json: source 3797 END, lat 64.32768822/lon -22.05256417. Þetta er aðkoma við Akranesveg, ekki miðbær.
- Varðveitt owner-package ticket-501/owner-packages-2026-11-19 og acquired-geometry; engin ný netöflun. Rekja geometry/data-handlera, ringNCutOption, borgarnesRingRoute, mixedRingWestfjordsRoute og frontend classification áður en breytt er.

Þekktar offline-mælingar úr fyrri úttekt, ekki ný prófun í þessari lotu: 3797→3795→42573 tengir aðkomuna við hringinn við Hvalfjarðargöng (~7,9 km); 3102 gefur tengingu norðan Akrafjalls. Akranes–Borgarnes ~37,4 km norðan Akrafjalls á móti ~44,3 km um göngutengingu. 42573 er líka í núverandi tier-2 grunni; IDFERILL er stöðugt en vertexar/tier þurfa eigin sannprófun. 2,51 m bil við 21441 er utan valins 3797-endapunkts og ekki sjálfkrafa hindrun þessarar aðkomu.

## Samþykkt innleiðing og leiðarstefna

**P1 — Svæðisskrá er nauðsynleg.** CC býr til litla `server_data/winter-route-akranes-region.json` með nákvæmlega þremur varðveittum owner-package línum: IDFERILL 3797, 3795 og 3102, tier 0. Acquired-geometry hefur aðeins auðkenni, ekki vertexa þessara lína. Native EPSG:3057 úr sömu umbreytingu og fyrirliggjandi svæðisgögn, provenance per línu (upprunaskrá/hash, IDFERILL, OBJECTID og NAKVAEMNIFERLIS=0). z=0 er skráð sem engin hæð, ekki staðfest hæð yfir sjó. Staðfesta 3797 END við samþykkt WGS84-hnit innan 1e-8 gráðu og nákvæman sameiginlegan tier-0 gaffal. Ekki breyta geometry-pilot eða datasetVersion þess. Samanburður fyrir/eftir á fyrri ring/completion/mixed/bridge/Borgarnes-leiðum skili engum frávikum á identity, slices, lengd, default eða punktum.

**P2 — Tvö afmörkuð mót.** J1: 3795 upphaf við tier-2 42573 vertex 4. J2: 3102 endi við tier-2 3802 vertex 3 = 3740 vertex 0. Nota bókstaflega hringvertexa, varðveita báðar raunhnitaútgáfur og mæla bil með framleiðsluumbreytingu. Jonesy mældi 2,30 mm og 1,64 mm; það eru hans offline-niðurstöður, CC endurmælir. STOP ef bil fer yfir 5 mm eða snap/tengibút þarf. Engin teiknuð tengilína; leggja saman lengdir raunleggja. Akranes-leggur að hvoru móti er samsettur sérstaklega svo gaffallinn sé ekki tvíræður. 21441 er utan beggja valinna aðkoma.

**P3 — Aðkoma innan valkosts.** Samsetja J1/J2 fyrir hvern gildan south/north eða via-baulan/via-hrutafjordur valkost, velja styttri heila leið án endurtekinna leggja og beita síðan <=100.000 m reglunni á valdar heildir. Aðkomur eru ekki sjálfstæðir UI-valkostir. geometryId/cache/junctionVersion aðgreini J1 og J2 og innihaldi Akranes-svæðisútgáfu. CC mælir raunheildir og boð; ekki harðkóða niðurstöður Jonesy: J1 vann Reykjavík/Selfoss/Hella, J2 Borgarnes/norður/Vestfirði; austurhringmunur var um 120,8 km og gaf aðeins norðurleið. Ekki nota eldri 37,4/44,3 km owner-only tölur sem samsetta framleiðslulengd; Jonesy mældi um 36,8/43,5 km eftir samsetningu við tier 2.

**P4 — Identity fyrir nýja samsetningu.** Skilgreina eina afmarkaða nýja identityKindFor-gerð fyrir Akranes-pör, með selectedOption (south|north eða via-baulan|via-hrutafjordur eftir pari), datasetVersion, Akranes regionVersion, policyVersion og junctionVersion (J1/J2 og Baulan/Hrútafjörður þar sem við á). Umslag tier:null vegna blandaðra tiers. Fyrir Vestfjarðapör þarf identity einnig að aðgreina núverandi Vestfjarða-svæðisútgáfu, t.d. í samsettu junctionVersion, svo breyting hennar týnist ekki. Prófa samræmi handlera/frontends og höfnun rangra identity-lagana. Endurnýta composeRingLegToPoint og núverandi mixed-mótakóða með litlum nauðsynlegum útflutningi, ekki afrita eða byggja almennt framework. Akranes einu sinni í staðalista; frontend/backend classification og data-eligibility samræmd. Halda sama-staðar-vörn nema server veiti same_place-svar.

**P5 — Kaflaheiti.** Nota fyrirliggjandi IDBUTUR_NAME_EN og IDBUTUR_NAME_IS_DISPLAY_OVERRIDE fyrir hringkafla nýju Akranes-paranna. Bæta við EN-heiti fyrir 904020037 og 904030037, merkt sem CC-þýðing til yfirferðar í skýrslu. Norðan Akrafjalls er kaflaheiti, ekki north-valkostur um landið. Engin endurvinnsla gamalla Borgarnes-para vegna N1 í þessari lotu.

**O1 — Já, endurnýta Kjalarnes/Hafnarfjall.** Ripley velur núverandi borgarnes-kjalarnes-route og borgarnes-hafnarfjall-route fyrir Akranes-pör þar sem raunveruleg bókstafleg XY-aðild er til staðar. Endurnýta sömu registry-færslur, source/vertex-provenance, hnit og ID; ekki búa til afrit með nýjum id. Dedupe við slice-mörk; canonical röð áfram id-röðuð og display-röð eftir raunleið. Borgarnes-pör og önnur eldri pör haldast óbreytt. Borgarnes-endapunktur er aðeins tekinn ef hann liggur sjálfur bókstaflega á samsettu leiðinni; ekki bæta við staðsetningum utan leiðar. Enginn nýr veðurpunktur meðfram Akrafjalli. CC staðfestir raunpunkta og bil; tölur Jonesy (23,1/48,1/20,4/~51 km með endurnýtingu) eru viðmið úr hans mælingu, ekki fullkeyrður Akranes-handler.

## Skýringar úr samþykktu Jonesy-review

- Sameina núverandi mixed-punktaskrá og Kjalarnes/Hafnarfjall-færslurnar aðeins í punktasafni Akranes-para. Ekki bæta þessum færslum í MIXED_FORECAST_POINTS eða breyta grunnpunktasöfnum eldri para.
- Vestfjarða-heildartölur Jonesy voru samlagning, ekki fullkeyrður Akranes-resolver. CC keyrir raunsamsetningu og skýrir frávik umfram nokkra metra gagnvart þeim viðmiðum áður en haldið er áfram. Ekki afrita tölur sem eigin mælingu.
- Fyrir/eftir-samanburður nái yfir 22 Borgarnes-áttir auk 183 eldri samanburðarfærslna úr Borgarnes-lotu. Ekki bæta kröfum um nýja þekju við þennan samanburð.

## Sannprófun og afhending

- Focused offline-matrix fyrir allar 24 áttir og raunboðna valkosti: source/slices/stefnur, endar, engar lykkjur, planar lengdir, sjálfgefið val, 100 km-munur, IDBUTUR, veðurpunktar og stærsta bil. Ekki fullyrða mælda akstursvegalengd eða samfellda veðurþekju. Mæla lengstu request-slóð og punktatalningu án klippingar.
- Handler/frontend-parity fyrir nýju pörin. Prófa sérstaklega Akranes↔Reykjavík, Akranes↔Borgarnes, Akranes↔Egilsstaði og Akranes↔Ísafjörð, óboðna/ógilda valkosti og sama stað. Merkt-fetch/cache-hit próf staðfestir lat/lon/elevation/series í báðum beiðnarröðum fyrir eitt hringpar og eitt Vestfjarðapar, án forsendu um að allir cache-buckets deilist.
- Lítið regression á fyrri ring/mixed/bridge/Borgarnes/fixed-leiðum: engar óumbeðnar breytingar á default, slices, punktum eða identity. Nota núverandi próf og bæta við aðeins fyrir nýja hegðun. Lint snertar skrár; build einu sinni fyrir frontend-breytinguna.
- Ein stutt raunvafralota með merktum stubb-gögnum úr handler: Akranes↔Borgarnes og Akranes↔Ísafjörður, víxla enda, kort/veður/færð/valkostir/tímasleði, 360 px IS og 1280 px EN. Engin lifandi veituköll nauðsynleg. Raunværa UI-entrypoint skal prófa, ekki aðeins nýtt einangrað endpoint-stub.
- Skrá lítið evidence/ úttak og cc-report.md með afhentri þekju, raunmældum takmörkunum og skipunum/niðurstöðum. Ekki nefna möppuna coverage/ vegna núverandi ignore-reglu. Ekki fullyrða sjálfstæða sannprófun annarra sem eigin mælingu.

STOP ef raunleið/aðkoma krefst nýrra gagna, óstaðfestra móta eða víðari leiðarstefnu en samþykkt prompt leyfir; lýsa nákvæmri hindrun og einföldustu ákvörðun. Engin ný dependency, almenn graph-abstraction, Snæfellsnes-innleiðing, ETA, ráðlegging um brottför/öryggi, Free/Pro/scoring-breyting eða ný gagnaveita. Optional hardening tefur ekki MVP. Engin commit/stage/push/deploy/GitHub-skrif eða issue-close. CC fylgir READY_FOR_CC→CC_IN_PROGRESS→CC_COMPLETE og stoppar með skýrslu fyrir Jonesy/Ripley. Þriðja review-umferð þarf eigandaval samkvæmt README.

