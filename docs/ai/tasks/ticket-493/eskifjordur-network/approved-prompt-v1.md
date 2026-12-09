# Owner-approved execution v1

2026-12-09: Eigandi heimilar framkvæmd með „Haltu áfram“, þar með afmarkaða stefnuforsendu á2834. Framkvæmd/eigin úttekt samkvæmt gildandi eiganda-undantekningu; engin Jonesy-samþykkt fullyrt. Eftirfarandi umfang varðveitt.

# #493 — Eskifjörður sem almennur Frá/Til-staður

2026-12-09 · Ripley/Codex. Eigandi bað um að undirbúa næstu afmörkuðu lotu eftir samþykktan og committaðan Neskaupstað (`2767c2b9`). Þetta er prompt til yfirferðar, ekki samþykkt framkvæmdarprompt. Gildandi eiganda-undantekning um framkvæmd/eigin yfirferð stendur; engin Jonesy-samþykkt búin til.

## Afhending og umfang

Tengja Eskifjörð í báðar áttir við alla **38 núverandi almenna netstaði:76 nýjar áttir**. Einn nýr UI-staður og einn logical veðurpunktur, með fyrirliggjandi Frá/Til, leiðarvali, korti, veðri/færð/tilkynningum, tímasleða og almennum IS/EN-stillingum. Neskaupstaður er einn þessara38 og fær beina localleið. Ekki virkja Reyðarfjörð eða aðra nýja valstaði; Vík utan umfangs. #493 helst opið.

## Staðfestur punktur og gögn

Fyrirliggjandi `server_data/winter-route-approach-selections.json#selections.eskifjordur` er SELECTED_PRODUCT_APPROACH/MAP_PRODUCT_APPROVED_VIA_PROMPT: **2834END**, WGS84 **65.07554219/-14.02122438**. Ekki biðja aftur um sama staðarval eða færa það að suðurmunna Norðfjarðarganga. Þetta er valinn vörupunktur á Strandgötu í vestari byggð, ekki ný fullyrðing um bæjarmiðju eða akstursheimild. Eldri access_statusEXACT_GAP er varðveitt rannsóknarlýsing, ekki heimild til snap eða ástæða til að hunsa nú sannprófaða nativekeðju.

- RawBATCH6: `docs/ai/tasks/ticket-500/acquisition/samples/raw-BATCH-6.json`, SHA256 `ae33e4644b94abc363514507522af5feaf3b4f9a829dce05db16f75c34800c7e`.2834/OBJECTID5163/tier-1/14vertexar.
- OwnerWGS84: `docs/ai/tasks/ticket-501/owner-packages-2026-11-19/vegagerdin-ids/Vegagerdin-faerdferlar-WGS84.geojson`, SHA256 `cab197ad1bdff7d020a782418bb7dfbd7f44297d1e3875d13c36a8a9f57488f2`.2834/OBJECTID3643/tier0/7vertexar, IDBUTUR911230037, vegur950, VEGHLUTI1. Raw og owner deila valda END-punktinum; ekki jafna innri geometríu þrepanna.
- Nativeanchor á owner2834END/v6: **X733950.989355535/Y517639.10150612565**, sourceZ0 → **nativeZ:null**. Varðveita raun-Z allra linevertices, ekki fylla óþekkta hæð með veðurlíkanselevation.
- **Einn nýr runtime-línuleggur2834** úr varðveittu owner-tier0. Offline projection með sama LCC/EPSG:3057-mynstri og fyrri svæðispakkar; sourceId/OBJECTID/tier/IDBUTUR/VEGHLUTI/evidenceRef/sourcevertices rekjanleg. Engin ný öflun, dependency eða runtime-lestur úr docs.
- **2834START/v0 =2799END/v51 =19522START/v0**, literal nativeXY, gap0.2799 og19522 eru þegar í Neskaupstaðarpakkanum. Endurnýta þær átta línur; ekki tvírita þær í nýjum JSON-pakka eða breyta eldri pakka.
- Ein R1-aðkoma áfram2812START→2553START=2813END við Reyðarfjörð, gap2,542925mm. Innri hringtorgshnútar og reverseframstefna úr samþykktri Neskaupstaðar-lotu haldast.

### Afmörkuð stefnuforsenda

Tillaga þessa prompts: **VEGHLUTI1→both á nýju2834 eingöngu**, sem sama gerð MVP-forsendu og fyrri localleiðir. Eigið namespace/policyversion og skýr directionBasis; ekki opinber staðfesting akstursheimildar. Endurnýta óbreyttar stefnur hinna átta Neskaupstaðarlína (1both/5forward), ekki útvíkka gamla R1pilot-builderinn eða bæta Rauðavatnsconnector við svæðið. Óþekkt role fær enga heimild. DrivingAccessUNVERIFIED stendur.

## Undirbúningssannprófun

`evidence/probe.mjs`, `probe-output.json` og `probe.log` sannprófa sourcehash, tieraðgreiningu, selectedEND, nativealias, bæði directedlocalferli og átta stefnur á Hringveginum. Nýja2834-stefnuforsendan er **tillaga**, ekki þegar samþykkt/innleidd runtime-policy. Engir runtimefílar breyttir.

| Frá Eskifirði | Planar km í sýni |
|---|---|
| Neskaupstaður |21,171567, bein localleið um Norðfjarðargöng|
| R1-tengihnútur við Reyðarfjörð |17,128135; öfugt17,130958|
| Egilsstaðir |46,595659, einn kostur um Fagradal|
| Seyðisfjörður |70,744520, einn kostur um Fagradal|
| Reykjavík |653,429897 suður /662,140755 norður|
| Selfoss |608,328088 suður /707,122894 norður; munur98,794806km|

**Eskifjörður↔Neskaupstaður má ekki fara um R1/Reyðarfjörð og til baka.** Raunkeðjan er2834→19522→2722→3319→3320 (öfugt í hina áttina),21,171567km, öll notuð localmót0m. Hún notar hvorki2799/2864/2831/2812 né hringtorgið. Önnur Eskifjarðarpör fara almennt2834→2799→2864→2831→2812 að R1 og fara **ekki um Norðfjarðargöng**. Ekki afrita Neskaupstaðarleiðarheiti sem fullyrða að öll pör fari um göngin.

Sýnin eru ekki full76átta/API/data/cache/UI-sannprófun; hún tilheyrir innleiðingu.

## Minnsta heila innleiðing

1. Eigið Eskifjarðar-runtime JSON fyrir eina2834línu og einn `eskifjordur-route` punkt við2834v6; endurnýta gamla8línupakkann með scopedloader/context. Valsskrá/staðaskrá og hinir55eigandastaðir óbreyttir.
2. Eigið namespace/identity/versions/cache. Endurnýta Neskaupstaðar-R1-/northern-/corridor-composition með minnsta nauðsynlega helper/export/retained-source-argumenti. Eldri callers/versions/identities óbreytt. Request-localopts endurnýtt; enginn nýr globalcache, almennur leiðaleitarrammi eða provider.
3. Bein directedlocalgrein fyrir Neskaupstað, án hringkróks eða endurtekinna physicalbrúna. Fyrir hina37 staðina: geyma hráa heila candidates yfir báðar Hringvegsáttir/allar gildar norðurstrandar-/Melrakkasléttuaðkomur og báðar Bíldudalsaðkomur, síðan eitt globalminimum+100000m, stystudefault og geometrísk dedup. Selfoss98,795km-kostur varðveittur; ekki bæta við aukaskilyrði um uppruna/áfangastað. Reikna báðar áttir sérstaklega; ekki mechanicallyreverse hringtorgsferð.
4. Nativeveðurpunktar aðeins þar sem raunleiðin nær literalXY-hnút og IDBUTUR-vörnum er fylgt. Gamli Neskaupstaðarpunkturinn er endapunktur localparsins, ekki skyldupívot annarra para. Enginn Eskifjarðarpunktur í eldri pool; engin ný þétting veðurpunkta. Mæla/birta raunspápunktabil.
5. Geometry/data-dispatch, frontendflokkun/identity/dataeligibility, staðaval og sama-stað-noAPI-vörn. Rétt IS/EN-heiti eftir raunleið, ekki tæknilegum optionIDum. Heiti mega nota Eskifjarðarveg og raunveruleg via-landmerki; göng aðeins á localpari við Neskaupstað. Varðveita tímasleða, sama spátíma allra punkta, nýjustu færð aðskilda, retry/draft/race og eldri tengla. Data hafnar invalid/óboðnum/geometryId-mismatch fyrir upstream.

## Hófleg sannprófun og handoff

Byrja með Eskifjörður↔Neskaupstaður og↔Egilsstaðir gegnum raunhandlers/viðmót áður en stór matrix er keyrð. Staðfesta réttan valinn punkt, beina21,172km-localleið og að Egilsstaðaleiðin fari ekki um Norðfjarðargöng.

Focusedpróf fyrir76áttir og alla boðna kosti: raungeometry-handler/frontend, endapunktar/nativepunktar/tier/IDBUTUR/sourcepolicy, local- og R1-mót<=5mm, circleframstefna íbáðaráttir, global100km/default/dedup/no-edge-repeat/IS-EN/identity. Sérpróf fyrir beina Neskaupstaðarleið og Selfoss98,795km. Merkt weather/cache/elevation/routeZ:null íbáðaráttir álocal/ring/northern/corridor/Bíldudalsdæmum, parameterized eftir valkosti og beiðnarröð; invalid/excluded/mismatch/sama-stað án upstream. Engin aukin gömul tímamörk eða assertion-lækkun.

Regression úr varðveittum matrix: fyrri3046 +Neskaupstaður126 = **3172 eldri samsetningar**; staðfesta geometryId/lengdir/pointIds og enginn nýr punktur á þeim. Keyra viðeigandi eldri próf þar sem sharedhelper breytist, lint og build. Flytja unknown/unmapped Eskifjarðarsentinel yfir á ennóinnleiddan stað með sömu assertions; ný pör prófuð sérstaklega.

BoundedChromium: Eskifjörður↔Neskaupstaður360pxIS og↔Reykjavík1280pxEN, raunhandlers/stubupstream; localdefault og báðir N/S-kostir, réttdata, heiti/kort/veður/færð/tímasleði/víxlun/sama-stað/nooverflow. Bíða réttrar data-beiðni við optionchange og skoða skjámyndir. Raunstaðbundið geometry/data ef þjónusta er ígangi; aðgreina frá stubbum/production.

**Ekki gera nýja heildarcoverage að sjálfvirkri kröfu þessarar afmörkuðu lotu.** Nýleg Neskaupstaðar-fullkeyrsla var5339PASS/2eldriFAILaf5341 með óvenjulega löngum veggklukkutíma; sömu tvær skrár18/18PASS meðcoverage einangrað ogóbreyttumassertions/tímamörkum. Focused76áttir,3172identityregression og viðeigandi sharedhelperpróf eru aðalsönnun hér. Ef raunbilun bendir á víðari áhrif, skýra hana og velja minnstu viðeigandi viðbótarsannprófun; ekki hefja nýja margra mínútna fullsvítu/endalaust reviewferli sjálfvirkt. Aldrei fullyrða fullsuitePASS án niðurstöðu.

Skrá cc-report/result-review/CURRENT/þekjuskrá. Vænt eftirlotu: **40UI/39almennir**, af56eru38almennir,Víkfixed,17ekkiUI +Flókalundurutan56. All-pair1560/1483studd/77óstuddVíkpör.51selections/55af56meðvaliðhnit óbreytt. Eigandaprófun að lokum; #493 áfram opið.

## STOP og mörk

STOP ef samþykktur2834END eða raun950→92-tenging stenst ekki nativegögn, notað mót>5mm,76réttar áttir eða bein Neskaupstaðarleið næst ekki án snap/nýrra gagna/annars endpoints, eða þarf breiðari stefnu/provider/dependency. Sýna nákvæma hindrun og minnstu nauðsynlegu breytingu áður en umfang stækkar; ekki lækka76átta markmiðið eða fresta pari sjálfvirkt.

Engin Reyðarfjarðarvalstaðavirkjun, Oddsskarðsleið, ný ETA/brottfararráðlegging, ferja, gating/scoring/greiðslubreyting eða nýr provider. Planarlengdir, punktspá og DrivingAccessUNVERIFIED. Engin commit/stage/push/deploy/GitHub-skrif. Stöðva þegar umbeðið MVP virkar og viðeigandi próf standast.
