# #493 — Akranes sem almennur Frá/Til-staður

> Gildandi drög: Ripley umferð 2 aftast, ásamt óbreyttum markmiðum og sannprófun umferðar 1. P1–P5 og O1 þar ganga framar tvíræðu/valkvæðu orðalagi umferðar 1. Enn PROMPT_REVIEW; bíður stuttrar staðfestingar Jonesy samkvæmt hans handoffi. Ekki execution-prompt.

2026-12-05 · Ripley · Umferð 1 · PROMPT_REVIEW

Þetta eru drög fyrir Jonesy, ekki framkvæmdarheimild fyrir CC. Ekkert approved-prompt hefur verið gefið út fyrir þessa lotu.

## Markmið og mörk

Bæta Akranesi við raunverulegt Frá/Til-flæði, í báðar áttir við alla 12 núverandi almenna netstaði: Reykjavík (Rauðavatn), Selfoss, Hella, Egilsstaði, Seyðisfjörð, Borgarnes, Búðardal, Flókalund, Ísafjörð, Hólmavík, Patreksfjörð og Tálknafjörð. Þetta eru 24 nýjar áttir, ekki sérvalin sýnidæmi. Nota núverandi kort, veður, færð, tilkynningar, tímasleða og almennt IS/EN-val. Endurnýta Tengistaðir-hóp fyrir Akranes.

Vík er enn eldri fixed-route-staður og ekki hluti almenns nets í þessari lotu. Snæfellsnes og önnur þekja eru áfram eftir; markmið allra 56 staðanna stendur. Ekki loka #493.

## Varðveittur grunnur — lesa fyrst

- AGENTS.md, CLAUDE.md, docs/ai/README.md og CURRENT.md.
- west-coverage/evidence.md, einkum controlling corrections efst, measure.mjs og measure-output.json. Eldri fullyrðing um ótengd IDFERILL milli tiers er afturkölluð. Borgarnes-network er samþykkt og skal varðveita niðurstöðu hennar.
- Samþykkt Akranes-aðkoma í server_data/winter-route-approach-selections.json: source 3797 END, lat 64.32768822/lon -22.05256417. Þetta er aðkoma við Akranesveg, ekki miðbær.
- Varðveitt owner-package ticket-501/owner-packages-2026-11-19 og acquired-geometry; engin ný netöflun. Rekja geometry/data-handlera, ringNCutOption, borgarnesRingRoute, mixedRingWestfjordsRoute og frontend classification áður en breytt er.

Þekktar offline-mælingar úr fyrri úttekt, ekki ný prófun í þessari lotu: 3797→3795→42573 tengir aðkomuna við hringinn við Hvalfjarðargöng (~7,9 km); 3102 gefur tengingu norðan Akrafjalls. Akranes–Borgarnes ~37,4 km norðan Akrafjalls á móti ~44,3 km um göngutengingu. 42573 er líka í núverandi tier-2 grunni; IDFERILL er stöðugt en vertexar/tier þurfa eigin sannprófun. 2,51 m bil við 21441 er utan valins 3797-endapunkts og ekki sjálfkrafa hindrun þessarar aðkomu.

## Tillaga að afmarkaðri leiðarstefnu til review

Styðja báðar raunverulegu tengingarnar við hringinn (sunnan og norðan Akrafjalls), svo hvorki sé farið óþarflega um göng til Borgarness né um Borgarnes til Reykjavíkur. Fyrir hverja núverandi meginleið/corridor reikna heila leið með hvorri aðkomu, hafna lykkjum/endurnotkun sama leggs og velja styttri gilda aðkomu. Ekki bjóða tvo nær eins staðbundna valkosti eingöngu vegna Akrafjalls. Varðveita hins vegar suður/norður-hringval og Bröttubrekku/Hrútafjarðar-val þar sem heilar, aðgreindar leiðir standast núverandi <=100.000 m lengdarmunarreglu. Styttri leið er sjálfgefin; engin stöðluð handvalin staðapör eða regla um að alltaf fara um Reykjavík/Borgarnes.

Jonesy meti þessa tillögu sérstaklega áður en hún verður framkvæmdarheimild: samræmi við núverandi hringstefnu og 100 km-reglu, tvítalningu sama corridors og raunhæfar stefnur á tengingunum. Ekki kynna staðbundinn Akrafjalls-krók sem „norðurleið“ um landið. Ef núverandi meginleiðarmerkingar duga ekki þarf skýra, litla breytingartillögu í review, ekki almennan leiðareikni.

## Lágmarks innleiðing eftir samþykkt

1. Sannreyna fyrst báðar aðkomur með varðveittum línum, raunverulegum innri mótavertexum, slices og stefnum. Endurnýta núverandi gögn; ef lítil staðbundin geometry-viðbót er nauðsynleg hafa afmarkað source-mengi og rekjanlegan uppruna, ekki allt owner-GeoJSON í frontend. Cross-tier samsvörun skal tengja sömu source/raunvertexa, skrá mælt bil og varðveita raunhnit. Engin snap, skálduð brú eða ný samsvörun yfir 5 mm án ákvörðunar. Núverandi drivingAccess UNVERIFIED stendur.
2. Einn Akranes-endapunktslesandi við samþykktan 3797-enda, samræmdur í geometry/data og öllum nýjum resolverum. Nýr spápunktur aðeins við þann enda, native-hnit úr varðveittum gögnum, WGS84 reiknað með núverandi umbreytingu og provenance skráð. Enginn nýr punktapakki meðfram Akrafjalli í þessari lotu. Endurnýta núverandi punkta sem raunverulega liggja á leiðinni; varðveita afmörkun Borgarnes-punkta og Þröskulda/road68-varnir.
3. Allar 24 áttir ná geometry/data/frontendi. Valkostir koma úr raungeometry-svari; client finnur þá ekki upp. Cache varðveitir canonical id-röð aðskilda frá birtingarröð og rétta punktagrunna; reverse-cache deilir aðeins þegar grunnur er raunverulega sá sami. Route identity/útgáfa endurspeglar breytt gögn án þess að endurmerkja eldri óbreyttar leiðir.
4. Bæta Akranesi einu sinni í staðalistann og rétta classification/data-eligibility, sama-staðar-vörn og submit/retry-flæði. Varðveita eldri pör, frozen ring-punktatöflur, fixed-route API/tengla og samþykkta Borgarnes-virkni. Nota fyrirliggjandi IS/EN-kaflaheiti þar sem þau eru til; ekki endurvinna eldri kaflaheiti utan lotunnar.

## Sannprófun og afhending

- Focused offline-matrix fyrir allar 24 áttir og raunboðna valkosti: source/slices/stefnur, endar, engar lykkjur, planar lengdir, sjálfgefið val, 100 km-munur, IDBUTUR, veðurpunktar og stærsta bil. Ekki fullyrða mælda akstursvegalengd eða samfellda veðurþekju. Mæla lengstu request-slóð og punktatalningu án klippingar.
- Handler/frontend-parity fyrir nýju pörin. Prófa sérstaklega Akranes↔Reykjavík, Akranes↔Borgarnes, Akranes↔Egilsstaði og Akranes↔Ísafjörð, óboðna/ógilda valkosti og sama stað. Merkt-fetch/cache-hit próf staðfestir lat/lon/elevation/series í báðum beiðnarröðum fyrir eitt hringpar og eitt Vestfjarðapar, án forsendu um að allir cache-buckets deilist.
- Lítið regression á fyrri ring/mixed/bridge/Borgarnes/fixed-leiðum: engar óumbeðnar breytingar á default, slices, punktum eða identity. Nota núverandi próf og bæta við aðeins fyrir nýja hegðun. Lint snertar skrár; build einu sinni fyrir frontend-breytinguna.
- Ein stutt raunvafralota með merktum stubb-gögnum úr handler: Akranes↔Borgarnes og Akranes↔Ísafjörður, víxla enda, kort/veður/færð/valkostir/tímasleði, 360 px IS og 1280 px EN. Engin lifandi veituköll nauðsynleg. Raunværa UI-entrypoint skal prófa, ekki aðeins nýtt einangrað endpoint-stub.
- Skrá lítið evidence/ úttak og cc-report.md með afhentri þekju, raunmældum takmörkunum og skipunum/niðurstöðum. Ekki nefna möppuna coverage/ vegna núverandi ignore-reglu. Ekki fullyrða sjálfstæða sannprófun annarra sem eigin mælingu.

STOP ef raunleið/aðkoma krefst nýrra gagna, óstaðfestra móta eða víðari leiðarstefnu en samþykkt prompt leyfir; lýsa nákvæmri hindrun og einföldustu ákvörðun. Engin ný dependency, almenn graph-abstraction, Snæfellsnes-innleiðing, ETA, ráðlegging um brottför/öryggi, Free/Pro/scoring-breyting eða ný gagnaveita. Optional hardening tefur ekki MVP. Engin commit/stage/push/deploy/GitHub-skrif eða issue-close. CC fylgir READY_FOR_CC→CC_IN_PROGRESS→CC_COMPLETE og stoppar með skýrslu fyrir Jonesy/Ripley. Þriðja review-umferð þarf eigandaval samkvæmt README.

## Jonesy prompt-review — umferð 1

Bíður Jonesy. Meta sérstaklega afmarkaða tveggja aðkomu stefnu, varðveitt gögn og cross-tier mót, stefnur/slices, punktaval og alla 24 enda-/bakaleiðarhegðun. Ekki innleiða í review. Verdict APPROVED eða REVISE.

---

## Jonesy review — umferð 1 (2026-12-05)

**Niðurstaða: GO_WITH_CHANGES** (jafngildir APPROVED með bindandi breytingum — ekki REVISE). Tillagan um tvær aðkomur og „styttri aðkoma innan hvers valkosts“ stenst mælingu: báðar aðkomur composast heilar og án tvítekinna leggja á öllum 24 áttum, og styttri aðkoma ræðst náttúrulega af áfangastað. En prompt þarf (a) að viðurkenna að **ný lítil geometry-skrá er nauðsynleg, ekki valkvæð**, (b) skýra identity/cache fyrir þriggja-laga leiðir, (c) taka afstöðu til punktaþekju (O1) og (d) bæta við nafnalærdómi úr Borgarnes (N1). Fimm bindandi breytingar (P1–P5) og ein ákvörðun (O1).

### Merking

*Sandbox (mitt, offline, planar, aðeins varðveitt gögn; engin veituköll; ekkert í repo):* las eigandapakkann (`Vegagerdin-faerdferlar-WGS84.geojson`) fyrir IDFERILL 3797/3795/3102, hringgagnasafnið (tier 2) og `server_data/*`; smíðaði í minni tier-0 línusafn úr þessum þremur línum (native EPSG:3057 með sömu LCC-umbreytingu og fyrri lotur); keyrði núverandi `composeSouthViaNCut`/`composeNorthViaNCut`/`composeRingLegToPoint` og `composeGeometryPath` með hráum punkti á mótum (J1/J2) fyrir allar 12 áfangastaði í báðar áttir, bæði með J1 og J2; mældi veðurpunkta með bókstaflegri XY-aðild á samsettri leið gegn `RING_OPTION_POINTS`, Borgarnes-skrá og `MIXED_FORECAST_POINTS`. Samsett leið Akranes→J + hring-/mixed-leggur er **mælt hér**, en mixed-leggur til Vestfjarða er reiknaður sem Borgarnes-heildarlengd að frádreginni Borgarnes→mót (notar núverandi mixed-resolver), ekki keyrður sem nýr resolver — þriggja-laga samsetning er ekki til enn.
*Ekki skoðað af mér:* viðmót, git, lifandi gögn, `drivingAccess`, og ég keyrði ekki `winter-route-*` handlerana fyrir Akranes (þeir styðja hann ekki enn).

### Staðfest hjá mér

1. **Gögn vantar í `server_data` — ný skrá er nauðsynleg.** `winter-route-acquired-geometry.json` hefur aðeins auðkenni 3797/3795/3102, engin vertex; hringgagnasafnið inniheldur hvorki 3797 né 3795 né 3102. Samþykkt aðkoma (`winter-route-approach-selections.json`, `akranes`) er tier −1 `raw-BATCH-3` (IDFERILL 3797, OBJECTID 5538, `end`); eigandapakkinn gefur **sömu** WGS84-hnit (−22,05256417; 64,32768822) á 3797 endi (tier 0, OBJECTID 4194). Allar þrjár línur eru einfaldar `LineString` (5/34/30 vertexar), IDBUTUR 904020037 (3797, 3795) og 904030037 (3102), z = 0.
2. **Tvö mót við hringinn, bæði undir 5 mm (mín umbreyting):** **J1** = `3795` upphaf ↔ hringlína `42573` vertex 4 (359107,4; 426128,2) — **2,30 mm** (42573 er lokað hringtorg, 6 vertexar); **J2** = `3102` endi ↔ hringlínur `3802` vertex 3 = `3740` vertex 0 (362442,6; 433713,96) — **1,64 mm**. Gaffallinn á Akranes-hlið (3797 upphaf = 3795 endi = 3102 upphaf) er **0 mm** innan tier 0. Bil 2,51 m við hringtorg 21441 er utan beggja leiða (3797 endi snertir það ekki) — ekki hindrun.
3. **Báðar aðkomur composast heilar, 0 tvítekin brot.** Akranes→J1: 7,866 km (3797+3795); Akranes→J2: 11,961 km (3797+3102). Heildarleið (km, ring-leggur innan sviga) með **styttri aðkomu** í hverjum valkosti:
   - Reykjavík 40,8 (J1; J2 væri 53,7), Selfoss 85,8 (J1), Hella 121,5 (J1) — norður-valkostir um 1.170–1.260 km, útilokaðir.
   - Borgarnes 36,8 (J2; J1 væri 43,5) — norður-valkostur 1.255 km, útilokaður.
   - Egilsstaðir norður 585,7 (J2) vs suður 706,5 (J1): munur **120,8 km** > 100 → eitt boð (norður); Seyðisfjörður 609,9 vs 730,6 → 120,7 km → eitt boð.
   - Vestfirðir (via-baulan/hrutafjordur) velja alltaf J2 (6,7 km styttra); munur á valkostum er sá sami og hjá Borgarnes: Búðardalur eitt boð (113,4 km), Flókalundur 285,9/375,3 (89,4), Ísafjörður 373,5/453,9 (80,4), Hólmavík 192,1/231,8 (39,7), Patreksfjörður 347,3/436,7 (89,4), Tálknafjörður 361,7/451,0 (89,4).
   Tölur Ripley (37,4/44,3 km, 7,9 km) eru tier-0 owner-planar; samsett leið á tier 2 gefur 36,8/43,5 og 7,87. CC á að vitna í **samsettar** tölur.
4. **Engin „nær eins“ valkostapör.** Aðkoma ræðst af áfangastað (J1 suður/tunnel, J2 norður/Borgarnes), aldrei bæði sem boðnir valkostir; 100 km reglan er áfram milli suður/norður og via-baulan/via-hrutafjordur, ekki milli aðkoma.
5. **Veðurpunktar (bókstafleg XY-aðild; Akranes-endapunktur er nýr, aðrir núverandi):** án endurnýtingar Borgarnes-skrárinnar: Akranes↔Reykjavík bara Akranes+Rauðavatn (**40,8 km bil**), Selfoss/Hella **65,9 km**, Borgarnes **36,8 km** (2 punktar), norður-/Vestfjarðaleiðir fyrsta bil Akranes→Norðurá **~71 km**. Með bókstaflegri endurnýtingu `borgarnes-kjalarnes-route` (á suðurleiðum, 18 km) og `borgarnes-hafnarfjall-route` (á Borgarnes-/norður-/Vestfjarðaleiðum, 20 km): 23,1 / 48,1 / 20,4 / ~51 km. Hvorki Akrafjalls-punktar né nýir punktar meðfram aðkomum eru nauðsynlegir.

### Bindandi breytingar (P1–P5)

- **P1 — Ný lítil svæðisskrá, afmörkuð og rekjanleg (ekki „ef nauðsynlegt“).** Ný skrá í `server_data/` (t.d. `winter-route-akranes-region.json`) með **nákvæmlega þrjár** línur (3797, 3795, 3102), tier 0, native EPSG:3057 með sömu umbreytingu og Vestfjarða-svæðisskrárnar, með uppruna per línu (skrá, IDFERILL, OBJECTID, `NAKVAEMNIFERLIS=0`, sha) og z = 0 skráð sem „engin hæð“. Fullyrðing um að 3797 endi samsvari samþykktum hnitum (1e-8°) og að gaffalhnúturinn sé deildur nákvæmlega. **Ekki** breyta `winter-route-geometry-pilot.json` né útgáfu hans; fyrri áttir/pör haldast bæti-fyrir-bæti (sami samanburður og í Borgarnes: hring, completion, mixed, bridge, Borgarnes — 0 frávik).
- **P2 — Mótin tvö sem skráð, mæld mót.** J1 og J2 eins og í lið 2 sem **bókstaflegir hringvertexar** (eins og Baulan/Hrútafjörður-fordæmið), bil mælt með framleiðsluumbreytingunni (mín 2,30/1,64 mm; CC endurmælir); **STOP** ef bil >5 mm eða tengibút/snap þarf. Engin tengilína; lengdir lagðar saman. Akranes-leggur er samsettur **sérstaklega** að hvoru móti (gaffallinn er tvíræður í sameiginlegri samsetningu).
- **P3 — Val aðkomu innan hvers valkosts, ekki sem valkostur.** Fyrir hvern valkost (south/north, via-baulan/via-hrutafjordur) er samsett bæði J1 og J2, valin styttri heil leið án tvítekinna leggja (0 brot sjálfskrá), og síðan 100 km reglan milli valkosta á völdum heildum. `geometryId`/cache-lykill/`junctionVersion` **inniheldur aðkomuauðkenni** (J1/J2) og svæðisútgáfu Akranes, svo J1- og J2-leið deili aldrei identity. Mælt, ekki harðkóðað: boðin valkostir/default eins og í lið 3; ekki fullyrða „báðar aðkomur boðnar“.
- **P4 — Þriggja-laga identity, nefnd og prófuð.** Akranes-pör eru þvert á tier (tier 0 + tier 2, og Vestfirðir tier 0 fyrir 12 áttir). Ring-`option`-lögunin (aðeins `datasetVersion`/`policyVersion`) og núverandi mixed-lögun duga ekki óbreytt: skilgreina eina nýja `identityKindFor`-gerð með `selectedOption` (south|north eða via-baulan|via-hrutafjordur), `datasetVersion`, Akranes `regionVersion`, `policyVersion` og `junctionVersion` (aðkoma + Baulan/Hrútafjörður þar sem við á); umslag `tier: null` eins og mixed; frontend hafnar blönduðum lögunum. Akranes↔Vestfirðir endurnota `composeRingLegToPoint` með hráum J og núverandi mixed-mótakóða (ekki afrit). Akranes bætist **einu sinni** í staðalista; classification/parity bæði megin; sama-staðar-vörður haldinn nema server skili `same_place`.
- **P5 — Heiti kafla (lærdómur úr Borgarnes N1).** Nota `IDBUTUR_NAME_EN` og `IDBUTUR_NAME_IS_DISPLAY_OVERRIDE` á alla hringkafla Akranes-para (ekki hrá heiti), og bæta við EN fyrir 904020037 „Hringvegur-Akranesvegur“ og 904030037 „Norðan Akrafjalls“ (merkt sem CC-þýðing til yfirferðar). „Norðan Akrafjalls“ er vegaheiti, ekki leiðarvalkostur — ekki sýna það sem „norðurleið“.

### Ákvörðun fyrir Ripley/eiganda (O1)

**Endurnýta `borgarnes-kjalarnes-route` og `borgarnes-hafnarfjall-route` á Akranes-pörum þar sem þeir liggja bókstaflega á leið?** Prompt segir „endurnýta núverandi punkta sem liggja á leiðinni; varðveita afmörkun Borgarnes-punkta“ — tvíræð. Mín tillaga: **já** (sömu skrárfærslur, engin ný hnit, Borgarnes-pör óbreytt; „afmörkun“ skilst sem „ekki breyta punktum Borgarnes-para“). Kostar: Akranes-endapunktur + núverandi færslur, bil 23,1/48,1/20,4/~51 km. Annars (b): skrá 40,8/65,9/36,8/~71 km sem takmörkun. Þarf skýrt já/nei í uppfærðu prompti.

### Opið / ekki leyst

Þriggja-laga samsetning Akranes↔Vestfirðir er mæld með samlagningu, ekki keyrð í raunhandler; CC staðfestir. Lengsta slóð (Akranes→Seyðisfjörður, ~17 punktar) er undir núverandi hámarki en CC mælir. `drivingAccess` UNVERIFIED; planar lengdir, ekki akstursvegalengd.

### Næsta skref

Ripley uppfærir prompt með P1–P5 og O1 → eigandi→Jonesy: „Review uppfært“ (stutt staðfesting, engin ný umferð nema þarf). Engin CC-lota fyrr en prompt er samþykkt.

### Mörk

Planar, offline, aðeins varðveitt gögn; engin veituköll; ekkert commit/push/GitHub frá mér; ekkert leyndarmál prentað. Tímabundið línusafn og skriftur voru aðeins í sandbox, ekki í repo. #493 og Snæfellsnes/hinir staðirnir og allir 56 áfram opnir.

---

## Ripley — umferð 2 (2026-12-05)

Jonesy GO_WITH_CHANGES er skráð sem skilyrt samþykki, ekki REVISE. Hér eru P1–P5 tekin upp og O1 ákveðið. Samkvæmt skýru næsta skrefi Jonesy fer þessi útgáfa í stutta staðfestingu („Review uppfært“) áður en sjálfstætt approved-prompt er gefið út. Engin app-innleiðing í þessari umferð.

### Bindandi breytingar á gildandi drögum

**P1 — Svæðisskrá er nauðsynleg.** CC býr til litla `server_data/winter-route-akranes-region.json` með nákvæmlega þremur varðveittum owner-package línum: IDFERILL 3797, 3795 og 3102, tier 0. Acquired-geometry hefur aðeins auðkenni, ekki vertexa þessara lína. Native EPSG:3057 úr sömu umbreytingu og fyrirliggjandi svæðisgögn, provenance per línu (upprunaskrá/hash, IDFERILL, OBJECTID og NAKVAEMNIFERLIS=0). z=0 er skráð sem engin hæð, ekki staðfest hæð yfir sjó. Staðfesta 3797 END við samþykkt WGS84-hnit innan 1e-8 gráðu og nákvæman sameiginlegan tier-0 gaffal. Ekki breyta geometry-pilot eða datasetVersion þess. Samanburður fyrir/eftir á fyrri ring/completion/mixed/bridge/Borgarnes-leiðum skili engum frávikum á identity, slices, lengd, default eða punktum.

**P2 — Tvö afmörkuð mót.** J1: 3795 upphaf við tier-2 42573 vertex 4. J2: 3102 endi við tier-2 3802 vertex 3 = 3740 vertex 0. Nota bókstaflega hringvertexa, varðveita báðar raunhnitaútgáfur og mæla bil með framleiðsluumbreytingu. Jonesy mældi 2,30 mm og 1,64 mm; það eru hans offline-niðurstöður, CC endurmælir. STOP ef bil fer yfir 5 mm eða snap/tengibút þarf. Engin teiknuð tengilína; leggja saman lengdir raunleggja. Akranes-leggur að hvoru móti er samsettur sérstaklega svo gaffallinn sé ekki tvíræður. 21441 er utan beggja valinna aðkoma.

**P3 — Aðkoma innan valkosts.** Samsetja J1/J2 fyrir hvern gildan south/north eða via-baulan/via-hrutafjordur valkost, velja styttri heila leið án endurtekinna leggja og beita síðan <=100.000 m reglunni á valdar heildir. Aðkomur eru ekki sjálfstæðir UI-valkostir. geometryId/cache/junctionVersion aðgreini J1 og J2 og innihaldi Akranes-svæðisútgáfu. CC mælir raunheildir og boð; ekki harðkóða niðurstöður Jonesy: J1 vann Reykjavík/Selfoss/Hella, J2 Borgarnes/norður/Vestfirði; austurhringmunur var um 120,8 km og gaf aðeins norðurleið. Ekki nota eldri 37,4/44,3 km owner-only tölur sem samsetta framleiðslulengd; Jonesy mældi um 36,8/43,5 km eftir samsetningu við tier 2.

**P4 — Identity fyrir nýja samsetningu.** Skilgreina eina afmarkaða nýja identityKindFor-gerð fyrir Akranes-pör, með selectedOption (south|north eða via-baulan|via-hrutafjordur eftir pari), datasetVersion, Akranes regionVersion, policyVersion og junctionVersion (J1/J2 og Baulan/Hrútafjörður þar sem við á). Umslag tier:null vegna blandaðra tiers. Fyrir Vestfjarðapör þarf identity einnig að aðgreina núverandi Vestfjarða-svæðisútgáfu, t.d. í samsettu junctionVersion, svo breyting hennar týnist ekki. Prófa samræmi handlera/frontends og höfnun rangra identity-lagana. Endurnýta composeRingLegToPoint og núverandi mixed-mótakóða með litlum nauðsynlegum útflutningi, ekki afrita eða byggja almennt framework. Akranes einu sinni í staðalista; frontend/backend classification og data-eligibility samræmd. Halda sama-staðar-vörn nema server veiti same_place-svar.

**P5 — Kaflaheiti.** Nota fyrirliggjandi IDBUTUR_NAME_EN og IDBUTUR_NAME_IS_DISPLAY_OVERRIDE fyrir hringkafla nýju Akranes-paranna. Bæta við EN-heiti fyrir 904020037 og 904030037, merkt sem CC-þýðing til yfirferðar í skýrslu. Norðan Akrafjalls er kaflaheiti, ekki north-valkostur um landið. Engin endurvinnsla gamalla Borgarnes-para vegna N1 í þessari lotu.

**O1 — Já, endurnýta Kjalarnes/Hafnarfjall.** Ripley velur núverandi borgarnes-kjalarnes-route og borgarnes-hafnarfjall-route fyrir Akranes-pör þar sem raunveruleg bókstafleg XY-aðild er til staðar. Endurnýta sömu registry-færslur, source/vertex-provenance, hnit og ID; ekki búa til afrit með nýjum id. Dedupe við slice-mörk; canonical röð áfram id-röðuð og display-röð eftir raunleið. Borgarnes-pör og önnur eldri pör haldast óbreytt. Borgarnes-endapunktur er aðeins tekinn ef hann liggur sjálfur bókstaflega á samsettu leiðinni; ekki bæta við staðsetningum utan leiðar. Enginn nýr veðurpunktur meðfram Akrafjalli. CC staðfestir raunpunkta og bil; tölur Jonesy (23,1/48,1/20,4/~51 km með endurnýtingu) eru viðmið úr hans mælingu, ekki fullkeyrður Akranes-handler.

Markmið allra 24 átta, focused matrix/cache-próf, bounded raunvafraprófun IS/EN, afhending og STOP/umfang umferðar 1 standa. Engin ný krafa um frekari þekju eða almennan leiðareikni. Allar tillögur hér eru í prompt-review, ekki heimild CC til að byrja.

### Jonesy — stutt staðfesting umferðar 2

Bíður Jonesy. Staðfesta P1–P5 og skýrt O1-já, einkum identity sem heldur utan um bæði svæði í Vestfjarðasamsetningu. APPROVED eða nákvæmur MVP-blocker; valkvæðar úrbætur tefja ekki afhendingu. Engin þriðja review-umferð sjálfkrafa.

---

## Jonesy review — umferð 2 (2026-12-05)

**Niðurstaða: APPROVED.** P1–P5 og O1-já eru rétt og fullnægjandi tekin upp; ég sé enga MVP-blocker. Þrjú smá atriði hér að neðan eru skýringar sem CC á að hafa í huga, ekki skilyrði fyrir nýrri umferð.

### Merking

Las umferð 2 línu fyrir línu gegn mínu review og mælingum (engar nýjar mælingar þörf; ekkert nýtt gagnaatriði kom inn). *Mælt hjá mér áður (sandbox, offline, planar):* J1 2,30 mm / J2 1,64 mm, aðkomur 7,87/11,96 km, heilar leiðir og punktabil með og án endurnýtingar. *Ekki skoðað af mér:* viðmót, git, lifandi gögn, raunhandler fyrir Akranes.

### Staðfest

- **P1–P3:** rétt, þar á meðal að `winter-route-geometry-pilot.json`/`datasetVersion` er ósnert, fyrir/eftir-samanburður á öllum fyrri leiðum og að Akranes-leggur sé samsettur sérstaklega að hvoru móti. Að tölur mínar séu viðmið en ekki harðkóðaðar er rétt afmarkað.
- **P4:** góð viðbót að Vestfjarða-svæðisútgáfa fari í samsetta `junctionVersion` svo breyting týnist ekki; það var einmitt eyðan í „þriggja-laga identity“. Frontend/backend-samræmi og höfnun blandaðra lagana eru rétt nefnd.
- **P5 og O1:** rétt, þ.m.t. að ekki sé afrit með nýju id og að Borgarnes-pör haldist óbreytt.

### Skýringar fyrir CC (ekki ný skilyrði)

1. **Punktaskrá Akranes↔Vestfirðir:** `MIXED_FORECAST_POINTS` inniheldur ekki `borgarnes-kjalarnes-route`/`borgarnes-hafnarfjall-route`. O1 þýðir að Akranes-parasafnið þarf að sameina mixed-skrána og Borgarnes-færslurnar tvær **aðeins fyrir Akranes-pör** (Hafnarfjall liggur á öllum 12 norður/Vestfjarða-/Borgarnes-áttum, Kjalarnes aðeins á suðurleiðum); ekki bæta þeim í `MIXED_FORECAST_POINTS` sem snertir fyrri pör.
2. **Heildarlengdir á Vestfjörðum** eru hjá mér reiknaðar sem Borgarnes-heild að frádreginni Borgarnes→mót + Akranes-leggur; CC keyrir raunsamsetningu og ber saman — frávik umfram nokkra metra ætti að skýra áður en haldið er áfram.
3. **Fyrir/eftir-samanburðurinn** á að ná yfir Borgarnes-áttirnar 22 (nýkomnar) auk 183 eldri færslna, svo Akranes-viðbótin sýni 0 frávik á þeim líka.

### Næsta skref

Ripley gefur út sjálfstætt approved-prompt (með P1–P5, O1 og skýringum 1–3 ef vill) → CURRENT READY_FOR_CC → eigandi→CC. Engin frekari Jonesy-umferð á prompt nema eigandi biðji (README). Þegar CC skilar: „CC búinn“.

### Mörk

Offline, planar, aðeins varðveitt gögn; engin veituköll; ekkert commit/push/GitHub frá mér; ekkert leyndarmál prentað. `drivingAccess` UNVERIFIED. #493 opið (Snæfellsnes, Stykkishólmur/Grundarfjörður/Ólafsvík, 56 staðir).
