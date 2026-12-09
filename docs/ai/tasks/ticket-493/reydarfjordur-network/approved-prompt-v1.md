# Owner-approved execution v1

2026-12-09: Eigandi heimilar framkvæmd með „Haltu áfram“. Framkvæmd og eigin úttekt samkvæmt gildandi eiganda-undantekningu; engin Jonesy-samþykkt fullyrt. Eftirfarandi umfang varðveitt.

# #493 — Reyðarfjörður sem almennur Frá/Til-staður

2026-12-09 · Ripley/Codex. Eigandi bað um næsta afmarkaða prompt eftir samþykktan og committaðan Eskifjörð (`d3eccf7c`). Þetta er undirbúningur til yfirferðar, ekki samþykkt framkvæmdarprompt. Gildandi eiganda-undantekning um framkvæmd/eigin yfirferð stendur; engin Jonesy-samþykkt búin til.

## Afhending

Tengja Reyðarfjörð við alla **39 núverandi almenna netstaði í báðar áttir:78 nýjar áttir**. Einn nýr UI-staður og einn logical veðurpunktur, engir nýir vegleggir. Endurnýta fyrirliggjandi Frá/Til, leiðarval, kort, veður/færð/tilkynningar, tímasleða og almennar IS/EN-stillingar. Beinar localleiðir til Eskifjarðar og Neskaupstaðar; aðrir staðir tengjast frá raunverulegum R1-hnút. Fáskrúðsfjörður/aðrir nýir staðir og Vík utan umfangs. #493 áfram opið.

## Samþykktur staðarpunktur

`server_data/winter-route-approach-selections.json#selections.reydarfjordur` er SELECTED_PRODUCT_APPROACH/MAP_JUNCTION_APPROVED_VIA_PROMPT: **2553START**, nativeEPSG:3057 **722850.6187/511691.77**, WGS84 **65.02999390726326/-14.266008824536579**. Ekki biðja aftur um sama staðarval eða færa punktinn í miðbæ. Þetta er samþykkt bæjaraðkoma við gatnamót Hringvegar og Norðfjarðarvegar, ekki ný fullyrðing um bæjarmiðju eða akstursheimild. Eldri access_statusEXACT_GAP er varðveitt rannsóknarlýsing, ekki heimild til snap eða ástæða til að hunsa staðfesta nativekeðju. Ekki endurvekja fyrri ósamþykktan2520START.

Sannprófað í `evidence/probe.mjs`, `probe-output.json` og `probe.log`:

- Raw/native source: `docs/ai/tasks/ticket-483/samples/wfs-vegnr1-all.json`, SHA256 `305f60d6f1f17918c058cbd047735681e56d6f9aad99f9e16f50de9419d6983a`. Valinn2553/OBJECTID5331/tier-1/9vertexar byrjar á samþykktu nativeXY.
- `docs/ai/tasks/ticket-493-place-network/samples/road-links.csv`, SHA256 `bf25ff0f68f0d7e7b46f4beb3fa7619c6e91fd8a1ad7c3f8d71eb24937db10c7`, staðfestir sama2553START/5331/9vertexa. Þetta er source-sannprófun, ekki runtime-lestur úr docs.
- RuntimeR1: **2553START/v0/OBJECTID556/tier2/2vertexar**, IDBUTUR911430037, í fyrirliggjandi pilotJSON. Literalalias **2813END/v3/OBJECTID322/tier2/4vertexar**. Valdi endapunkturinn samræmist rawtier-1; innri geometría þrepanna er ekki jöfnuð.
- SourceZ0 er óþekkt → **nativeZ:null**, ekki veðurlíkanselevation. Source-Z á gömlum línum er varðveitt.
- Engin ný gagnaöflun, sourcegeometry, runtimevegJSON, dependency eða ný stefnuforsenda þarf. R1pilot/-1/-2/-3/AkranesJ1 og samþykktar localreglur standa óbreyttar.

### Sama logical veðurpunktur, tvær nativeframsetningar

Á R1- og öðrum networkpörum nota canonicalR1-punktinn:source2553/v0/tier2/object556, nativeXY722850.6187/511691.77, nativeZ:null.

Á beinu localpörunum við **Eskifjörð/Neskaupstað** nota literalalias úr núverandi tier0-keðju: **2812START/v0/OBJECTID3563**, nativeXY **722850.6187235832/511691.7725428161**, WGS84 **65.02999393/-14.26600882**, nativeZ:null. Rekjanlegt í retainedownerGeoJSON SHA256 `cab197ad1bdff7d020a782418bb7dfbd7f44297d1e3875d13c36a8a9f57488f2` og fyrri8línupakka.

Framsetningarnar eru **2,542925mm** frá hvor annarri, innan fyrirliggjandi5mm-marka. Þetta er sama samþykkta tenging í mismunandi nákvæmnigögnum. Varmahlíðar-mynstrið (`varmahlidForecastPoint(localOnly)`) er staðbundið dæmi. Eitt ID `reydarfjordur-route`, ein færsla íveðurtöflu, réttsource/tier/objectid/vertex/nativeXY eftir raunpari.

Probe sýnir að canonicalR1-XY er **ekki** literalhnútur á hreinu localleiðinni. Ekki kasta út endapunktinum, snap-a sourcehnútum, bæta við tilbúnum millilegg, zero-length R1-component eða birta tvö afbrigði íveðurtöflu. Geyma alias-frávikið sem rekjanlega tengiforsendu; ekki jafna nativeXY-þrepin.

## Raunleiðarsýni

Báðar áttir reiknaðar sérstaklega með samþykktum R1/localreglum; ekkert nýtt policy lagt til.

| Frá Reyðarfirði | Planar km í sýni |
|---|---|
| Eskifjörður |17,130958; öfugt17,128135|
| Neskaupstaður |35,667009; öfugt35,664186|
| Egilsstaðir |29,467525, einn kostur um Fagradal|
| Seyðisfjörður |53,616385, einn kostur um Fagradal|
| Reykjavík |636,301763 suður /645,012621 norður|
| Selfoss |591,199953 suður /689,994759 norður; munur98,794806km|

LocalEskifjörður fer2812→2831→2864→2799→2834; localNeskaupstaður fer2812→2831→2864→2799→19522→2722→3319→3320. Fram eftir hringtorginu íbáðaráttir, bakleið reiknuð sérstaklega; sameiginlegt sourceId ífleiri slice er heimilt en tvítekin physicalbrún ekki. Aðeins Neskaupstaðarparið fer um Norðfjarðargöng. Eskifjarðarparið fer ekki um göngin; önnur pör eiga engan óþarfa local- eða hringtorgskróg við upprunann.

Sýnin eru4local- og8R1stefnur, ekki full78átta/API/data/cache/UI-sannprófun.

## Minnsta heila innleiðing

1. Lítið Reyðarfjarðar-endpoint/forecastpoint-module yfir núverandi nativegögnum, með pair-specific localalias þar sem við á. Einn logicalpunktur, enginn nýr vegagagnapakki eða sourcebreyting. Valsskrá/staðaskrá og hinir55eigandastaðir óbreyttir. Nýi punkturinn aðeins íeigincontext, ekki íeldri pool.
2. Eigið namespace/identity/versions/cache. R1pör hefjast beint á2553START=2813END og nýta fyrirliggjandi retainedring-/northern-/corridorhelpera, ekki zero-leg umNeskaupstaðar-resolver. Minnsta nauðsynlega helper/export/context-viðbót heimil; eldri callers/context/policy/identities óbreytt. Eskifjörður ogNeskaupstaður fá hreinar tier0localgreinar frá2812START. Endurnýta fyrirliggjandi8+1línur ogsamþykktar stefnureglur. Enginn nýr globalcache eða almennur leiðaleitarrammi; request-localopts endurnýtt.
3. Allar39tengingar íbáðaráttir. Geyma heila hráa candidates yfir báðar Hringvegsáttir, gildar norðurstrandar-/Melrakkasléttuaðkomur og báðar Bíldudalsaðkomur; síðan eitt **globalminimum+100000m**, stystudefault oggeometrísk dedup/no-edge-repeat. Selfoss98,795km-kostur heldur sér. Engin skyldupívot íöðrum bæjarendapunkti. Fyrirliggjandi vesturhelper sem velur styttri ringlegg má aðeins endurnýta þegar lengri er sannanlega utan100km fyrir sama heila locallegg; Fyrri `neskaupstadur-network/evidence/western-ring-alternatives.json` er mælt frá nákvæmlega sama2553START-hnút og má endurnýta:124–294km munur á hringáttum við vesturanchora. Ekki endurtaka óþarfa rannsókn.
4. Nativeveðurpunktar aðeins á literalXY-hnútum raunleiðar með IDBUTUR-vörnum, réttri röð og einni logicalendapunktsfærslu. Ekki láta ringframsetningu skyggja á localalias viðpointpool-merging/cache. NativeZ:null aðgreint frá líkanselevation. Engir óumbeðnir millipunktar; mæla/birta raunspápunktabil.
5. Geometry/data-dispatch, frontendflokkun/identity/dataeligibility, valstaður ogsama-stað-noAPI. Rétt IS/EN-heiti eftir raunleið; ekki afrita „Norðfjarðargöng“/„Eskifjarðarvegur“ á öll R1pör eða nefna Fagradal á suðurleið eftir tæknileguIDi. Invalid/óboðnir/mismatch hafnað fyrirupstream. Tímasleði, samispátími allra punkta, nýjastafærð aðskilin, retry/draft/race ogeldritenglar varðveitt.

## Hófleg sannprófun

Byrja á Reyðarfjörður↔Eskifjörður og↔Egilsstaðir með raunhandlers/viðmóti: rétt nativeframsetning eftirpari, einn veðurendapunktur, hreinn localleggur eða R1leggur án tilbúins zero-leg.

Focusedpróf fyrir78áttir/allaboðnakosti gegnum raungeometry-handler/frontend: selectedsourcehash/nativealias/tier/objectid/vertex/IDBUTUR/nativeZ, endpointáraunleið ogeinnpunktur, mót<=5mm, hringtorgsstefna bæði fram/tilbaka, global100km/default/dedup/no-edge-repeat/IS-EN/identity. Sérpróf fyrir báðar localgreinar ogSelfoss98,795km. Merktweather/cache/elevation íbáðaráttir ogbáðum beiðnaröðum:local→ring ogring→local mega ekki leka röngum nativeframsetningum eða series milli cachelykla. Parameterize eftirvalkosti/beiðnarröð, ekki risalykkja eða hækkuð gömul tímamörk. Invalid/excluded/mismatch/samastað ánupstream.

Regression: fyrri3172 +Eskifjörður128 = **3300eldri samsetningar**; geometryId/lengdir/pointIds óbreytt, enginn nýr punktur áeldri leiðum. Viðeigandi Neskaupstaðar/Eskifjarðar/sharedhelperpróf, geometry-API-próf efdispatcher breytist, staðalisti/parity, lint/build. Færa unknown/unmapped Reyðarfjarðarsentinel yfir áennóinnleiddan stað með sömuassertions, nýpör sérstaklega. Engin sjálfvirk nýfullcoverage íþessari afmörkuðu lotu; ef raunbilun sýnir víðariáhrif, velja minnstu viðeigandi viðbótarsannprófun ogskýra ástæðu. Ekki fullyrða fullsuitePASS ánniðurstöðu.

BoundedChromium IS360 Reyðarfjörður↔Eskifjörður ogEN1280↔Reykjavík, raunhandlers/stubupstream. Báðir N/S-kostir/réttdata eftirskipti, réttheiti/kort/veður/færð/tímasleði/víxlun/samastað/nooverflow; bíðaráttdata ogskoðaskjámyndir. Raunlocalhostgeometry/data efþjónusta ígangi, aðgreint frástubbum/production.

Skrá cc-report/result-review/CURRENT/þekjuskrá. Vænt eftirlotu:**41UI/40almennir**,af56eru39almennir,Víkfixed,16ekkiUI +Flókalundurutan56. All-pair1640/1561studd/79óstuddVíkpör.51selections/55af56meðvaliðhnit óbreytt. Eigandaprófun aðlokum, #493 áframopið.

## STOP og mörk

STOP ef samþykktur2553START/localalias stenst ekki nativegögn eða5mm-mörk,78réttaráttir nást ekki án snap/nýs endpoints/nýrragagna, eða einréttröðuð veðurendapunktsfærsla næst ekki án breiðari gagnasamningsbreytingar. Sýna nákvæma hindrun ogminnstu nauðsynlegu breytingu áður enumfangstækkar. Ekki lækka78áttamarkmiðið eða frestapari sjálfvirkt.

Engin ný Fáskrúðsfjarðarvalstaðavirkjun, Oddsskarðsleið, ETA/brottfararráðlegging, ferja, gating/scoring/greiðslubreyting, provider eða dependency. Planarlengdir/punktspá/DrivingAccessUNVERIFIED. Engin commit/stage/push/deploy/GitHub-skrif. Stöðva þegar umbeðið MVP virkar ogviðeigandipróf standast.
