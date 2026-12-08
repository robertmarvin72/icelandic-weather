# Owner-approved framkvæmdarprompt v1

2026-12-08: Eigandi heimilar Vopnafjarðar-innleiðingu með „Haltu áfram“. Fyrirliggjandi staðarval stendur. Codex/Ripley innleiðir og yfirfer samkvæmt gildandi undantekningu; engin óháð Jonesy-samþykkt.

# #493 — Vopnafjörður sem almennur Frá/Til-staður

2026-12-08 · Ripley/Codex. Eigandi bað um afmarkað prompt eftir Þórshafnar-lotuna. Þetta er review-/undirbúningsskjal, ekki samþykkt framkvæmdarprompt. Gildandi eiganda-undantekning um framkvæmd/eigin yfirferð stendur; engin óháð Jonesy-samþykkt búin til.

## Afhending og umfang

Tengja Vopnafjörð í báðar áttir við alla 36 núverandi almenna netstaði: **72 nýjar áttir**. Nota fyrirliggjandi Frá/Til, leiðarval, kort, veður/færð/tilkynningar, tímasleða og almennar IS/EN-stillingar. Einn nýr UI-staður og einn logical veðurpunktur. Aðrir nýir valstaðir og Vík utan lotu; #493 helst opinn.

Staðarpunkturinn er þegar samþykktur í `selections.vopnafjordur`, selection_basis `RETAINED_CANDIDATE_APPROVED_VIA_PROMPT`: **3707END**, WGS84 **65.7641206/-14.82399559**. Ekki biðja aftur um sama staðarval. Þetta er valinn aðkomupunktur við tengingu Vopnafjörður–Skógavegur, ekki ný fullyrðing um bæjarmiðju eða akstursheimild.

## Staðfest gögn — enginn nýr vegleggur

- Valsskrá: `server_data/winter-route-approach-selections.json#selections.vopnafjordur` og bakið í `winter-route-approach-analysis.json#place_results.vopnafjordur`.
- Acquisition rawBATCH6: SHA256 `ae33e4644b94abc363514507522af5feaf3b4f9a829dce05db16f75c34800c7e`; valinn3707OBJECTID5587/tier-1/16vertexar. Ekki jafna innri geometry annarra þrepa.
- OwnerWGS84GeoJSON: `docs/ai/tasks/ticket-501/owner-packages-2026-11-19/vegagerdin-ids/Vegagerdin-faerdferlar-WGS84.geojson`, SHA256 `cab197ad1bdff7d020a782418bb7dfbd7f44297d1e3875d13c36a8a9f57488f2`. Þar er3707OBJECTID4456/tier0/5vertexar.
- Selected3707END =owner3671END =owner3182START, nákvæmlega sömu WGS84-hnit og sourceZ. Síðustu tveir eru **þegar í49línu Kópaskers-/Húsavíkur-runtime**.
- Runtime-anchor: **3182v0/OBJECTID3871/tier0 =3671END/v34/OBJECTID4454/tier0**, literal nativeXY **691221.5066115115/591511.5452545662**, gap0m. NativeZ er **32.8899**, ekki0 og ekki null. Varðveita þetta sourcegildi samkvæmt fyrirliggjandi forecast-point-reglu; ekki afrita nativeZ:null úr Þórshafnarmynstri.
- Selected3707 ber IDBUTUR910220037; runtime3182 ber910410037 og3671 ber910220037. Greina valssource frá runtime-anchor og láta raunnotaða slices ráða færðarköflum; ekki þvinga917 inn áleið bara vegna selectedsource-ID.
- Endurnýta49línur án nýs JSON-vegaafrits, nýrrar öflunar eða nýrrar provider. Ekki bæta sjálfkrafa við917/Hellis­heiði/920 eða öðrum ótilteknum leiðum; þær eru utan fyrirliggjandi85þekju þessarar lotu.

`evidence/probe.mjs` / `probe-output.json` staðfesta sourcehash/tier/OBJECTID/selectedalias/runtime-height og skrá16stefnd local-paratilvik,6departure/junction-tilvik og8stefnd ring-sýni. Þetta er ekki72API/forecast/cache/UI-sönnun eða full corridor-/Bíldudalsmatrix.

## Brottfarir og raunmælingar

Tvær raunbrottfarir frá hnútinum:

- **Um Þórshöfn/85:** eftir3671. Offlineprobe lokar3182 tilað festa brottförina. Nær local Kaldakinn/Hólasandi og fyrirliggjandi hringrás um870/874.
- **Um Vopnafjarðarheiði/85:** eftir3182. Offlineprobe lokar3671. Nær austari coast85-ringaðkomu. Nær ekki Þórshöfn/Raufarhöfn/Kópaskeri/Húsavík íeinu local-leg án ringhluta.

Ófær departure/approach-samsetning er sleppt; hún má ekki fella niður aðra gilda leið. Endurnýta þrjú staðfest native-tier0/tier2mót Kaldakinn/Hólasandur/coast85 með<=5mm mörkum, ekki snap eða nýja brú.

| Til | Local-sýni um norður85, planar km |
|---|---|
| Þórshafnar |66,725|
| Raufarhafnar |132,427;191,188 um Melrakkasléttu|
| Kópaskers |136,547;187,069 um Melrakkasléttu|
| Húsavíkur |225,547;284,494 um Melrakkasléttu|

| Til | Boðin ring-sýni innan global100km, planar km |
|---|---|
| Egilsstaða |129,036 um Vopnafjarðarheiði/coast85|
| Seyðisfjarðar |153,185 um Vopnafjarðarheiði/coast85|
| Reykjavíkur |583,533 um Vopnafjarðarheiði/coast85(default);671,636 um Þórshöfn/Kaldakinn|
| Selfoss |628,515 um Vopnafjarðarheiði/coast85(default);716,618 um Þórshöfn/Kaldakinn|

Sýnin eru mæld íbáðaráttir, með báðum870/874local-örmum. Þau lofa ekki endanlegum option-ID/fjölda. Sérstaklega er strand85styst í Reykjavíkur-sýninu; ekki erfa default frá Þórshöfn. Eitt globalminimum+100000m yfir allar heilar samsetningar, ekki per-departure/per-approach forsía.

## Minnsta heila innleiðing

1. Einn `vopnafjordur-route` punktur á3182v0 með rekjanlegu selected3707END-alias, réttum WGS84/nativeXY/nativeZ32.8899/sourceId/vertexIndex/tier/OBJECTID/selectionRef og IS/EN-label. Núverandi valsskrá og aðrir55staðir óbreyttir; ekki nýtt staðarval eða nýroadJSON. Ekki breyta pilot/datasetversion/AkranesJ1.
2. Einangruð Vopnafjarðar-parfjölskylda/context/identity/version/cache. Afmarkað helper/export-endurnýting heimil þarsem þarf, með óbreyttum eldri callers/identities. Endurnýta fyrirliggjandi opts innan sömu geometry-beiðni; enginn nýr global cache, almenn routingumgjörð eða provider. Contextversion tekur með raunverulega nýtt/present punktasafn og sourceversions.
3. Kanna allar gildar heilar samsetningar fyrir72áttir: báðar85brottfarir, raunhæfar3ringaðkomur, báðar870/874localleiðir, núverandi ringáttir/corridora og báðar Bíldudalsaðkomur. Directlocal við Þórshöfn/Raufarhöfn/Kópasker/Húsavík án skylduhringpívots. Kanna einnig gilda ringkróka aðlocalstöðum áður en þeir eru útilokaðir. Ef boundedruntime sleppir mældum oflöngum krók fyrirfram þarf endurgeranlega mælingu, ekki ágiskun.
4. Ein global100km-sía eftir fulla samsetningu, stystudefault, geometrísk dedup og engar endurteknar physicalbrúnir. Fyrirliggjandi native49línugraf hefur eina870/874hringrás; kanna báðar localleiðir þarsem viðá, ekki aðeins eina shortestlocalleið. Sannreyna afmarkaða talningu frá nýja endapunktinum gegn retainedgrafi með proportional offline-audit; ekki byggja nýjan almennan leiðaleitarramma.
5. Punktar aðeins þarsem raunleið nær nativehnútnum. Ekki þvinga Þórshafnar-/Raufarhafnar-/Kópaskers-/Húsavíkurpunkta áleið sem fer ekki um þá; ekki láta nýjan punkt fara íeldri pool. Varðveita tier/IDBUTUR/slices/mót, Bíldudals-systurpunkta og road68/Þröskuldavarnir. Mæla/birta raunspápunktabil; enginn óumbeðinn millipunktapakki.
6. Geometry/data-dispatch, frontendflokkun/identity/dataeligibility, staðaval og sama-stað/noAPI-vörn. Eigin optionnamespace, stefnuhlutlaus IS/EN-heiti sem greina aðkomu um Þórshöfn frá Vopnafjarðarheiði og viðeigandi Melrakkasléttu/corridor/göng. Ekki tala um akstursstefnu frá Vopnafirði áöfugri ferð. Data hafnar invalid/óboðnum/mismatch áður en upstream fer út. Sami spátími allra punkta, nýjasta færð aðskilin og retry/draft/race varðveitt.

## Sannprófun og handoff

Fyrst source/selection/alias/nativeZ og lítið end-to-end sýni Vopnafjörður↔Þórshöfn/Egilsstaðir, með réttum default og veðurpunkti. Síðan focused72áttir/allir boðnir geometrykostir gegnum raunhandler/frontend: endpoint/nativepunktar/tier/IDBUTUR/slices/mót<=5mm, global100km/default/dedup/no-edge-repeat/IS-EN/identity. Merkt forecastlat/lon/**elevation/nativeZ32.8899**/series/cache/beiðnarröð íbáðaráttir álocal-, ring- og vestfirskum dæmum. Invalid/excluded/mismatch/sama-stað án upstream. Skipta stórum valkostasöfnum niður eftir valkosti/beiðnarröð með núverandi tímamörkum og fullum assertions.

Regression úr vistuðum matrix: Þórshöfn364 +fyrri2492 =vænt **2856eldri samsetningar**; staðfesta fjölda úr skrám. geometryId/lengdir/pointIds/pilot/AkranesJ1 óbreytt og enginn Vopnafjarðarpunktur áeldri leiðum. Núverandi unknown/unmapped Vopnafjarðardæmi færð áennóinnleiddan stað með sömu assertions, nýpör prófuð sérstaklega.

Lint/build og ein loka-fullcoverage meðmaxWorkers2 eftir endanlegan runtime. Engin samhliða coverage. Síðasta fullkeyrsla5118/5118próf í279/279skrám PASS,1149,35s. Við nýja bilun greina afmarkaða ástæðu og endurkeyra viðeigandi próf; ekki sjálfvirkt önnur heil20mínútna svíta eða útrás íóskyld affiliate/analytics. Ekki hækka gömul tímamörk eða veikja assertions án sýndrar ástæðu.

Bounded Chromium Vopnafjörður↔Raufarhöfn360pxIS og↔Reykjavík1280pxEN með raunhandlers/stubupstream: default/boðnir kostir/réttdata/heiti, kort/veður/færð/tímasleði/víxlun/sama-stað/nooverflow. Prófa báðar85aðkomur og Melrakkasléttu þegar boðin; bíða réttrar data-beiðni við valkostaskipti. Raunstaðbundið geometry/data ef þjónusta ígangi, aðgreint frá stubbum/production.

Skrá cc-report/eigin result-review/CURRENT/þekjuskrá. Vænt eftir afhendingu: **38UI/37almennir**, af56eru36almennir,Víkfixed,19ekkiUI +Flókalundurutan56. All-pair1406/1333studd/73óstuddVíkpör; staðfesta úr raunlista.51selections/55af56meðvaliðhnit haldast óbreytt. Eigandaprófun aðlokum; ekki loka #493.

## STOP og mörk

STOP ef samþykktur endi/nativeZ32.8899/72réttaráttir/nativepunktar eru ekki sannanleg úr retainedgögnum, notuð raunmót>5mm, eða þarf snap/nýja veitu/annan endpoint/dependency/breiðari routingstefnu. Sýna nákvæma hindrun og minnstu nauðsynlegu breytingu áður en umfang stækkar. Ekki fresta óþægilegu pari sjálfvirkt eða lækka72áttamarkmiðið.

Engin ný917/Hellis­heiði/920-þekja, ETA, ferja, annar nýr valstaður, gating/scoring/greiðslubreyting eða óumbeðin þétting veðurpunkta. Planarlengdir, punktspá og DrivingAccessUNVERIFIED; geometry er ekki staðfest akstursheimild eða öryggisráðlegging. Engin commit/stage/push/deploy/GitHub-skrif.
