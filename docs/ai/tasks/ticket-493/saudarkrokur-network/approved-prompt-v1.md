# #493 — Sauðárkrókur sem almennur Frá/Til-staður

2026-12-05 · Ripley/Codex · Owner-approved execution snapshot v1. Eigandi: „Haltu áfram“. Framkvæmd og eigin review Codex samkvæmt gildandi undantekningu; ekki Jonesy-samþykkt.

## Afmarkað afhending

Tengja Sauðárkrók í báðar áttir við alla 25 núverandi almenna netstaði: 50 nýjar áttir. Skagaströnd, Blönduós, Hvammstangi, Vestfirðir, Snæfellsnes, Akranes/Borgarnes og núverandi hringstaðir með. Vík fixed-only og allir aðrir óinnleiddir staðir utan lotunnar, þar á meðal Varmahlíð sem sjálfstæður valstaður. Nota fyrirliggjandi Frá/Til, kort, veður/færð/tilkynningar, tímasleða og almennar IS/EN-stillingar. Engin ETA, nýjar veitur, dependencies eða almennur routing-rammi. #493 áfram opið.

Lesa AGENTS.md/CLAUDE.md og docs/ai/README.md/CURRENT.md. Eigandi hefur áður heimilað framkvæmd og eigin review hér vegna kvóta CC/Jonesy; eigandi hefur nú heimilað framkvæmd þessarar lotu. Ekki skrá óháð samþykki sem hefur ekki átt sér stað.

## Varðveitt gögn og sannað lágmark

Samþykkt selections.saudarkrokur í server_data/winter-route-approach-selections.json: 2485 END, WGS84 65.74380077/-19.62028698. Owner GeoJSON í docs/ai/tasks/ticket-501/owner-packages-2026-11-19/vegagerdin-ids/Vegagerdin-faerdferlar-WGS84.geojson: 2485 OBJECTID3597/tier0 vertex11. Punkturinn er einnig 2715 END. Ekki aka fyrst eftir2485 inn í bæinn og til baka.

Minnsta samfellda aðkoma er tier0 línur2715/2716/2717, OBJECTID3485/3486/3487, vegur75, IDBUTUR908070037. Hver START tengist næstu END með literal XY; lengd24.373,055m planar. Endpoint X471554.28009680065/Y583067.191825306. Junction2717START X479427.6844367865/Y561770.4783257172. Tier2 Hringvegur2734vertex0 =2477vertex1 í XY X479427.6842/Y561770.4759. Raunmunur2,437247mm <=5mm. Varðveita native-framsetningu hvors tiers; ekkert snap, tengilína eða blandað tier í composeGeometryPath. SourceZ0 gefur nativeZ:null fyrir nýjan veðurpunkt.

Evidence/probe.mjs og probe-output.json endurreikna source-hash, endpoint, raunlocal/ring/N-cut/assembly og12áttir við sex hring/Borgarnes-staði. Þetta er offline geometry-próf, ekki full50átta/API/veður/UI-prófun. Fyrsta keyrsla probes vantaði tier á normalíseruðum línum og hafnaði því inputi; leiðrétt probe með tier0 skilar geometry_only. Enginn runtime-kóði breyttur.

| Frá Sauðárkróki | Styttri planar km |
|---|---:|
| Reykjavík |304,257|
| Borgarnes |237,646|
| Selfoss |349,239|
| Hella |384,936|
| Egilsstaðir |360,034|
| Seyðisfjörður |384,183|

Línur3067/3038 liggja austur frá valpunkti en eru ekki full tenging við Hringveg út af fyrir sig; probe staðfestir ekki að önnur full aðkoma sé ómöguleg. Lotan afhendir staðfesta suður75aðkomu, ekki allar svæðisleiðir. Ekki nota óleyst austari73-gagnabil Skagastrandar eða bæta sjálfkrafa við aðkomum/staðavali.

## Minnsta heila innleiðing

1. Lítil rekjanleg runtime-svæðisskrá fyrir þrjár75línur, source/tier/OBJECTID/IDBUTUR/hash og endpoint/mót með útgáfu. Óbreytt pilot og eldri svæðisgögn.
2. Endurnýta retained-ring/local-leg/assembly og núverandi svæðisloadara. Skagaströnd/Blönduós/Hvammstangi fá rétta aðkomu á réttum enda; enginn skyldubæjarpívot. Nauðsynleg lítil helper-aðlögun má aðeins ná nýju fjölskyldunni; eldri allowlistar/identity haldast. Allar notaðar útgáfur í identity/cache.
3. Einn saudarkrokur-route veðurpunktur á samþykktu nativeXY nema sama XY eigi þegar id. Endurnýta aðeins raunverulega on-route punkta; ekki bæta millipunktapakka sjálfkrafa. Sýna raunmæld bil og gagnaskort. Nýja punkta-/línusamhengið aðeins fyrir nýju leiðirnar.
4. Stysta heild default, aðgreindir kostir aðeins <=100.000m yfir sama global-minimum, dedup/engin lykkja/endurtalin brún. Meta báðar Bíldudalsaðkomur með réttri systurpunktaaðild. Raunheiti samkvæmt leið; innri uncut/n-cut heiti eru ekki landfræðileg notendaheiti. Nálægar leiðir bera direct þar sem við á.
5. Samræma geometry/data-dispatch, frontend classification/identity/data-eligibility, staðaval og sama-staðar-vörn. Data endurreiknar og hafnar mismatch/óboðnum option áður en upstream er kallað. Canonical id-röðuð sókn, display eftir ferðastefnu; race/retry og cache endurnýtt.
6. NativeXY/IDBUTUR, F2/road68-varnir, sami spátími allra punkta og aðskilin nýjasta færð varðveitt. Engar Free/Pro/scoring/greiðslubreytingar.

## Hófleg sannprófun og STOP

Fyrst sanna báðar áttir við Blönduós, Skagaströnd, Reykjavík, Egilsstaði, Akranes, Stykkishólm og Bíldudal áður en full matrix/UI er byggt. Síðan focused matrix allra50átta/boðinna kosta: source/endpoint/mót<=5mm, slices/punktaaðild/IDBUTUR, global100km/default/dedup/raunheiti og identity; merkt forecast/cache/display báðar áttir, invalid/sama-stað/mismatch og no-upstream höfnun. Ekki endurtaka sambærileg próf án nýs áhættuþáttar.

Regression eldri82Skagastrandar/80Blönduós/78Hvammstanga og fyrirliggjandi WF/Snæfellsnes/Akranes geometryId/lengdir/pointIds; óbreytt pilot-version. Lint/build og ein fullcoverage-lokakeyrsla með maxWorkers=4 ef sameiginleg helper snertur. Engar samhliða coverage-keyrslur. Ekki fullyrða default/hostedCI eða leystan eldri affiliate/timer-óstöðugleika út frá afmarkaðri keyrslu.

Ein bounded Chromium-lota: Sauðárkrókur↔Skagaströnd360pxIS og↔Stykkishólmur1280pxEN; staðaval/kostir, bið eftir réttu data við skipti, kort/veður/færð/tímasleði/víxlun/sama-staðar-vörn. Aðgreina stubbuð upstream-próf og raunbeiðnir. Staðbundið þarf Vite5173 og fyrirliggjandi backend3000; ekki breyta proxy til að fela ókeyrðan bakenda.

Skrá cc-report/result-review/CURRENT/þekjuskrá. Eftir innleiðingu27UIstaðir,26almennir; af56 eru25almennir,Víkfixed,30ekkiUI,Flókalundurutan56. All-pair702áttir,651studd/51óstudd Vík-pör, staðfesta úr raunlista. DrivingAccessUNVERIFIED og planar ekki staðfest akstursfjarlægð.

STOP ef notuð mót>5mm, endpoint eða keðja ekki sannanleg úr varðveittum gögnum, eða þarf snap/ný gögn/annan endpoint/breiðari routingstefnu. Sýna nákvæma hindrun/einfaldasta næsta val áður en umfang breytist. Engin commit/stage/push/deploy/GitHub-skrif eða lokun#493.
