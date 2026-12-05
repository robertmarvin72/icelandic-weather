# Owner-approved execution snapshot v1

2026-12-05: Eigandi heimilar Codex-framkvæmd með „Haltu áfram“. Eigin review, ekki Jonesy-samþykkt.

# #493 — Skagaströnd sem almennur Frá/Til-staður

2026-12-05 · Ripley/Codex · Prompt til yfirferðar eftir samþykkta Blönduós-lotu. Ekki execution-snapshot eða Jonesy-samþykkt.

## Afhending

Tengja Skagaströnd við alla **24 núverandi almenna netstaði**, báðar áttir: **48 nýjar áttir**. Blönduós/Hvammstangi, allir12WF-staðir, Akranes/Borgarnes ogSnæfellsnes með; Víkfixed-only áfram utan nýju fjölskyldunnar. Ekki taka Sauðárkrók/Varmahlíð eða aðra nýja staði sjálfkrafa með. #493áframopið.

Nota núverandi Frá/Til/Tengistaðir-hóp, kort, veður/færð/tilkynningar, tímasleða og almennar IS/EN-stillingar. Enginn nýr hamur, ETA eða sjálfvirk hjáleið. Lesa AGENTS.md/CLAUDE.md/docs/ai/README.md/CURRENT.md/national-place-coverage.md, Hvammstanga/Blönduós-composition og fyrri CI/fullcoverage-skilyrði. Ef Codex framkvæmir að heimild eiganda skal skrá eigin review, ekki búa til óháða Jonesy-samþykkt.

## Gagnaathugun og afmörkun aðkomu

Samþykkt winter-route-approach-selections.json#selections.skagastrond: **2455 END**, WGS84 **65.82381799/-20.29628289**, Fellsbraut við austari byggð. Valheimild raw-BATCH-5.json **OBJECTID5451/tier-1**,4vertexar. Owner-pakkinn docs/ai/tasks/ticket-501/owner-packages-2026-11-19/vegagerdin-ids/Vegagerdin-faerdferlar-WGS84.geojson hefur2455 **OBJECTID4353/tier0**,2vertexa með sama endpoint-WGS84. Probe staðfestir hash/exactsource; ekki velja fyrsta IDFERILL úr fjölþrepa raw-gögnum eða kalla innri rúmfræði þrepanna eins.

Minnsta viðbót: **2455/2422 á74 og2421 á73**, allt tier0. Endpoint2455END;2455START=2422END og2422START=2421END. IDBUTUR2455/2422=908740037,2421=908200037. Notuð aðkoma að Hringvegi **20.620,216m planar**. Ekki halda áfram eftir3394/745 frá byggðinni sem skyldukrók.

Ný mót við Hringveg: tier0 **2421START** X441960.3011049293/Y574607.986967138; tier2 **2423vertex1=2456vertex0** X441960.3011/Y574607.9849. Mældur munur **0,00206714385m**, innan5mm. Varðveita báðar native-framsetningar á sínu tier eins og Hvammstangi; ekkert snap/hnitaflutningur/tengilína eða mixed-tier input í composeGeometryPath.

**Austari73-keðja umÞverárfjall er ekki samþykktur valkostur þessarar lotu.** Source2944END og2932START eru67,4266mm í sundur í owner-gögnum, yfir5mm viðmiði; probe fann ekki línu sem brúar báða literal vertexa. Það er mælt gagnabil, ekki fullyrðing um lokun raunvegar. Engin ágiskuð tenging, snap eða ný öflun til að gera þann kost boðinn. Lotan veitir sannanlega74/73-tengingu við Hringveginn nærri Blönduósi og alla núverandi netstaði; hún segist ekki innihalda allar svæðisleiðir. Lausn austari gagnabils þarf sérstaka afmörkun/ákvörðun áður en unnið er í henni.

Evidence/probe.mjs/probe-output.json hefur16áttir við sex hring/Borgarnes-staði ogBlönduós/Hvammstanga. Raunlocal-leg/ring/N-cut/assembly, báðir innri kostir metnir fyrir100km. Þetta er offline geometry-athugun, ekki48áttaAPI/weather/UI-stuðningur eða staðfest akstursheimild.

| Frá Skagaströnd | Styttri planar km |
|---|---:|
| Blönduós |21,952|
| Hvammstangi |78,797|
| Borgarnes |185,685|
| Reykjavík |252,297|
| Selfoss |297,279|
| Hella |332,975|
| Egilsstaðir |404,489|
| Seyðisfjörður |428,638|

## Minnsta heila innleiðingin

1. Lítil rekjanleg þriggja lína runtime-svæðisskrá, nativevertexar/sourceId/OBJECTID/IDBUTUR/tier/uppruni/hash. Endpoint-lesandi og útgáfa, mót við tier2 bundin raunsource/index og mæld<=5mm. Eldri pilot/svæðisgögn óbreytt.
2. Endurnýta núverandi composeRetainedRingCandidates/raw-point/ring/local-leg/assembly, með raun upphafslegg Skagastrandar. Lítil nauðsynleg helper-aðlögun heimil fyrir nýja kallið, án víkkunar gömlu allowlistanna eða nýs routing-ramma. Blönduós er rawtier2 target án aukaleggs; Hvammstangi hefur sína72aðkomu við hinn endann. Aðrir staðir nota núverandi loadara/mót án JSON-afritunar eða skyldubæjarpivots. Allar notaðar útgáfur í identity/cache.
3. **Skagaströnd↔Blönduós og↔Hvammstangi eru beinar nálægar leiðir**, hvorki umAkureyri néHoltavörðuheiði. Ekki kalla rawuncut-policy kost via-akureyri; nota direct/raunheiti. Aðrir kostir heita eftir raunleið, með núverandi IS/EN-lyklum þar sem þeir duga. Stysta heild default, allir aðgreindir lengri kostir<=100.000m yfir sama global-minimum. Engar lykkjur/endurtaldar brúnir/tvítekin geometry. Meta báðar Bíldudalsaðkomur með réttri punktaaðild og heildar100km; ekki bæta austari73-keðju inn sem áætlaðri styttingu.
4. Einn nýr skagastrond-route punktur á2455tier0vertex1 nema sama nativeXY eigi þegar id: X440739.96015432/Y592457.5621435642 og samþykkt WGS84. Source-z=0 er óþekkt, **nativeZ:null**, ekki staðfest hæð/mælistöð. Endurnýta viðeigandi on-route Blönduós-/Hvammstanga-/hringpunkta í nýju samhengi; enginn nýr millipunktapakki sjálfkrafa. Sýna source/hnit og mæld bil áður en veður tengist.
5. Nýja punkta-/línusamhengið aðeins fyrir nýju fjölskylduna, ekki breyta eldri identity/lengd/pointIds með global-pool breytingu. Samræma Frá/Til/sama-staðar-vörn, geometry/data-dispatch og frontendclassification/identity/data-eligibility. Client sendir geometry-svars option/ID; data endurreiknar og hafnar invalid/óboðnu/mismatch fyrir upstream. Canonical sókn id-röðuð, display eftir ferðastefnu; draft/race/retry endurnýtt.
6. Aðeins raun on-route nativeXY ogIDBUTUR;F2/road68-varnir haldnar. Sami spátími fyrir alla, nýjasta færð aðskilin, gagnaskortur/stale/notices skýr. Engar Free/Pro/scoring/greiðslubreytingar.

## Sannprófun og STOP

Fyrst sanna Skagaströnd↔Blönduós/↔Hvammstangi/↔Reykjavík/↔Egilsstaðir/↔Akranes/↔Stykkishólmur/↔Drangsnes/↔Bíldudalur báðar áttir áður en full matrix/API/UI er byggt. Sérstaklega21,952/78,797km beinu kostirnir án rangra heita og bæði2,07mmSkaga-mót/1,70mmHvammstanga-mót á réttri hlið. Enginn skipaður skyldukrókur norður2455END.

Matrix allra48átta/boðinna kosta í raunhandler/frontend: endpoint/source/stefnur/slices, mót<=5mm, engar endurteknar brúnir, native-punktaaðild/IDBUTUR, global100km/default/dedup, raunheiti, identity ogbil. Invalid/mismatch/óboðinn kostur/sama staður. Merkt lat/lon/elevation/series/cache-hit báðar áttir/beiðnarröð fyrir hring/Blönduós/Hvammstanga/Akranes/Snæfellsnes ogBíldudals-systurpunktar.

Regression fyrri80Blönduós/78Hvammstanga/64Drangsnes/62Reykhóla/98Bíldudals/56Þingeyrar/54Bolungarvíkur/52Súðavíkur/162Snæfellsnes geometryId/lengd/pointIds; Akranes/J1 og óbreytt pilot-version. Lint/build, ein fullcoverage-lokakeyrsla með maxWorkers=4 ef sameiginleg helper snertur. Varðveita CSV-CRLF/matrix-timeout; ekki hosted/defaultCI-græn fullyrðing án þeirra raunkeyrslu.

Ein bounded Chromium-lota raunhandler/stubbaður upstream: Skagaströnd↔Blönduós360pxIS og↔Stykkishólmur1280pxEN. Staðaval, raunheiti/boðnir kostir, bið eftir réttu data-svari við skipti, kort/punktar, veður/færð/tímasleði/víxlun/sami staður ánAPI. Ekki lifandi veitupróf eða exhaustive herferð.

Skrá cc-report/eigin result-review ef framkvæmd hér,CURRENT/þekjuskrá og austari73-takmörkun. Eftir innleiðingu26UIstaðir,25almennir+Víkfixed;af56eru24almennir,Víkfixed,31ekkiUI;Flókalundurutan56. All-pair650áttir,601studd/49óstuddar Vík-tengingar, staðfesta úr raunlista. #493áframopið.

STOP ef þarf að nota austari73-gagnabilið, ný notuð raunmót>5mm, varðveitt gögn duga ekki eða þarf nýjan endpoint/snap/öflun/dependency/breiðari routingstefnu. Sýna nákvæma hindrun/einföldustu ákvörðun, ekki stækka sjálfkrafa. DrivingAccessUNVERIFIED;planar lengdir ekki staðfest akstursfjarlægð. Engin commit/stage/push/deploy/GitHub-skrif eða lokun#493.
