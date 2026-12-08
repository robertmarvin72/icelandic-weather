# Owner-approved framkvæmdarprompt v1

2026-12-08: Eigandi samþykkti staðarpunkt með „Það er fínt“ og heimilar nú innleiðingu með „Gerðu það“. Gildandi undantekning: Codex/Ripley innleiðir og yfirfer sjálft; engin óháð Jonesy-samþykkt.

# #493 — Þórshöfn sem almennur Frá/Til-staður

2026-12-08 · Ripley/Codex. Eigandi bað um næsta afmarkaða prompt. Þetta er review-/ákvörðunarskjal, ekki samþykkt framkvæmdarprompt. Gildandi eiganda-undantekning um framkvæmd/eigin yfirferð stendur; engin Jonesy-samþykkt er búin til.

## Markmið og samþykkt staðarval

Tengja Þórshöfn í báðar áttir við alla35núverandi almenna netstaði: **70 nýjar áttir**. Nota fyrirliggjandi Frá/Til, leiðarval, kort, veður/færð/tilkynningar, tímasleða og almennar IS/EN-stillingar. Aðrir nýir staðir og Vík utan lotu. #493 helst opinn.

**Eigandi samþykkti staðarpunktinn 2026-12-08 með „Það er fínt“, sem svar við beinni spurningu um að nota aðkomupunktinn á85 sunnan bæjarins.** Staðarvalið er því ákveðið; ekki biðja aftur um sama val. Færslan `selections.thorshofn` verður skráð við innleiðingu. Þetta staðfestir staðarpunktinn, ekki óháð Jonesy-review eða framkvæmd sem þegar er lokið.

Samþykktur punktur: native hnútur á Norðausturvegi85 sunnan bæjarins, **3508END/v23 =3259START/v0**, WGS84 **66.19231148/-15.32679644**. Þetta er aðkomupunktur á85, ekki staðfestur bæjarmiðpunktur eða staðfest869/85 gatnamót. Fyrirliggjandi raw-samsvörun vantar í eldri acquisition-valsskrá en owner-pakkinn hefur rekjanlega geometry. Engin ný öflun er nauðsynleg til að nota þennan samþykkta punkt.

## Staðfest retained gögn

- Owner: `docs/ai/tasks/ticket-501/owner-packages-2026-11-19/vegagerdin-ids/Vegagerdin-faerdferlar-WGS84.geojson`, SHA256 `cab197ad1bdff7d020a782418bb7dfbd7f44297d1e3875d13c36a8a9f57488f2`.
- 3508: OBJECTID4030/tier0,24vertexar, IDBUTUR910180037. Source lýsing „Laxá - Þórshöfn“.
- 3259: OBJECTID4320/tier0,19vertexar, IDBUTUR910190037. Source lýsing „Þórshöfn - Fell á Finnaf.“.
- Báðar línur þegar í49línu Kópaskers-/Húsavíkur-runtime. Literal nativeXY **665452.7800059647/637750.8617147706**, nákvæmlega sami hnútur í báðum línum, gap0m. SourceZ0 verður nativeZ:null.
- `evidence/probe.mjs` sannreynir hash/owner-WGS/runtime-alias og skráir24local-path sýni og8stefnd ring-sýni. Það staðfestir ekki70APIpör, fullan valkostafjölda eða akstursheimild. Ófærar local-samsetningar eru skráðar sem unsupported, ekki faldar eða brúaðar.
- Eldri NO_RETAINED_MATCH/LEAD_NOT_INDEPENDENTLY_VERIFIED í remaining-coverage/place-evidence er rannsóknarsaga. Ekki endurskrifa hana sem samþykki; bæta rekjanlegu núverandi vali við þegar eigandi samþykkir.

## Brottfarir og mæld sýni

- **west85:** frá tillöguhnútnum eftir3508; loka3259 til að festa þessa brottför í offline composition. Localleið til Raufarhafnar65,702km, Kópaskers69,822km og Húsavíkur158,822km.
- **east85:** eftir3259; loka3508. Bein retained keðja um Brekknaheiði/Finnafjörð/Vopnafjarðarheiði að austari ringaðkomu,115,237km að native coast85-móti.
- Vesturbranch nær local Kaldakinn/Hólasandi en ekki coast85 án ringhluta. Austurbranch nær coast85 en ekki hinum tveimur local. **Ófær departure/approach-samsetning er sleppt; hún má ekki fella niður allt parið.** Þetta er nauðsynleg afmörkuð aðlögun frá Kópaskershelper sem gat áður náð öllum3localmótum frá báðum brottförum.
- Local composer skilar einni stystu localleið á gefnu línusafni. Fyrir Kópaskers-/Raufarhafnarpör verður að kanna aðrar gilda Melrakkasléttu-/874keðjur og ringkróka áður en fullir kostir eru síaðir; ekki gefa að local shortest sé eini kosturinn. Ekki þvinga leiðir í bæjapívota.

| Til | Boðin ring-sýni innan global100km, planar km |
|---|---|
| Egilsstaða |195,762 austur/strand85|
| Seyðisfjarðar |219,910 austur/strand85|
| Reykjavíkur |604,911 vestur/Kaldakinn;650,258 austur/strand85;657,805 vestur/Hólasandur|
| Selfoss |649,893 vestur/Kaldakinn;695,240 austur/strand85;702,787 vestur/Hólasandur|

Sýnin nota retained ring-policy/assembly og eru mæld í báðar áttir. Þau eru ekki full corridor-/Bíldudalsmatrix eða loforð um endanlega option-ID/fjölda. Þau sýna að austur/vesturval skiptir máli eftir áfangastað.

## Minnsta heila innleiðing eftir staðarval

1. Skrá eigandasamþykkt source/vertex/hnit/selectionRef með fyrirliggjandi mynstri; einn `thorshofn-route` punktur, nativeZ:null, rétt source-label/IS/EN. Endurnýta49línur án nýs JSON-vegaafrits. Ekki breyta source geometry/tier, pilot-version eða AkranesJ1.
2. Einangruð Þórshafnar-parfjölskylda/context/identity/version/cache. Afmörkuð helper-endurnýting heimil með óbreyttum eldri callers/identities. Nýi punkturinn fer ekki í pool eldri leiða. Ekki byggja almennan routingramma eða nýtt cachekerfi. Endurnýta fyrirliggjandi opts innan sömu geometry-beiðni.
3. Kanna allar gildar heilar samsetningar fyrir70áttir: báðar85brottfarir, raunhæfar3ringaðkomur, núverandi ringáttir/corridora, báðar Bíldudalsaðkomur og localleiðir að Raufarhöfn/Kópaskeri/Húsavík. Enginn skylduhringkrókur fyrir bein localpör. Eitt **global shortest+100.000m** eftir fulla samsetningu; stystadefault, geometrísk dedup og engar endurteknar brúnir. Ógild approach-samsetning má ekki stöðva gilda aðra leið. Mæla útilokaða ringkróka ef boundedruntime sleppir þeim fyrirfram.
4. Punktar eingöngu þegar raunleið nær native-hnútnum, ekki út frá leiðarheiti. Varðveita tier/IDBUTUR/systurpunkta Bíldudals/road68/Þröskuldavarnir og ónauðsynlega bæjapívota útilokaða. Veðurpunktabil mæld og birt heiðarlega. Enginn óumbeðinn millipunktapakki.
5. Geometry/data-dispatch, frontendflokkun, identity/dataeligibility, staðaval og sama-stað/noAPI-vörn. IS/EN leiðarheiti greina austur85/Brekknaheiði frá vestur85/Þistilfirði og viðeigandi aðkomu/corridor; þau virka í báðar ferðaáttir. Invalid/óboðinn/mismatch hafnað fyrir upstream. Sami spátími allra punkta og nýjasta færð aðskilin; retry/draft/race varðveitt.

## Sannprófun

Fyrst sannreyna valda endapunktinn og lítið end-to-end sýni til Raufarhafnar og Egilsstaða, með víxlun. Síðan focused70áttir/allir boðnir geometrykostir gegnum raunhandler/frontend: endpoint/nativepunktar/tier/IDBUTUR/mót<=5mm, global100km/default/dedup/no-edge-repeat og rétt IS/EN/identity. Merkt forecast/cache/beiðnarröð í báðar áttir á local/ring/vestfirskum dæmum, invalid/excluded/mismatch/sama-stað án upstream. Skipta stórum valkostalykkjum niður eftir valkosti/beiðnarröð frá byrjun, með núverandi tímamörkum og fullum assertions.

Regression úr vistuðum matrix: Raufarhöfn374 +fyrri2118 =vænt2492eldri samsetningar; staðfesta fjölda úr skrám. geometryId/lengdir/pointIds/pilot/AkranesJ1 óbreytt, enginn Þórshafnarpunktur á eldri leiðum. Núverandi unknown/unmapped Þórshafnardæmi færð á enn óinnleiddan stað með sömu assertions, ný pör prófuð sérstaklega.

Lint/build og ein heildarcoverage meðmaxWorkers2 eftir endanlegan runtime. Ekki keyra coverage samhliða. Fyrri Raufarhafnar-fullkeyrsla4969PASS/2Kópasker-timeout af4971; prófunum síðan skipt niður og18/18PASS meðcoverage einangrað. Ekki kalla þá fyrri fullkeyrslu græna. Við nýja prófunarbilun greina afmarkaða ástæðu og endurkeyra viðeigandi próf; ekki sjálfvirkt önnur heil20mínútna svíta eða útrás í óskyld affiliate/analytics.

Bounded Chromium Þórshöfn↔Raufarhöfn360pxIS og↔Reykjavík1280pxEN: raunhandlers/stubupstream, default/boðnir kostir/réttdata/heiti/kort/veður/færð/tímasleði/víxlun/sama-stað/nooverflow. Prófa austur og vestur ef báðir boðnir; bíða réttrar data-beiðni við valkostaskipti. Raunstaðbundið geometry/data ef þjónusta er ígangi; aðgreina frá stubbum/production.

Skrá cc-report/eigin result-review/CURRENT/þekjuskrá. Vænt eftir afhendingu:37UI/36almennir; af56eru35almennir,Víkfixed,20ekkiUI +Flókalundurutan56. All-pair1332/1261studd/71óstuddVíkpör; staðfesta úr raunlista. Eigandaprófun að lokum; ekki loka #493.

## STOP og mörk

STOP fyrir runtime ef eigandasamþykki á staðarpunkti vantar. Ef eigandi vill bæjarmiðpunkt eða869gatnamót í stað ofangreinds85hnúts: útskýra nauðsynlega nýja afmarkaða gagnavinnu og fá umfangsákvörðun áður en hún er framkvæmd. Ekki nota óstaðfest search-snippet sem staðreynd.

STOP ef valinn endi/70áttir/nativepunktar eru ekki sannanleg úr retainedgögnum, notuð raunmót>5mm, eða þarf snap/nýja veitu/annan endpoint/dependency/breiðari routingstefnu. Sýna minnstu nauðsynlegu breytingu áður en umfang stækkar. Engin ETA, gating/scoring/greiðslubreyting, ferja eða annar nýr valstaður. Planarlengdir, punktspá ogDrivingAccessUNVERIFIED; kortlögð leið er ekki staðfest akstursheimild eða öryggisráðlegging. Engin commit/stage/push/deploy/GitHub-skrif.
