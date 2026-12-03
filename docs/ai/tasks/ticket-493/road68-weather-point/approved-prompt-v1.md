# #493 — Einn veðurpunktur á Hrútafjarðar–Hólmavíkurleið

Ripley, 2026-12-03. Samþykkt framkvæmdarprompt eftir Jonesy ACCEPT_WITH_NOTES; P1 valið af Ripley innan heimilaðs eins punkts umfangs, P2–P5 felld inn. Keyra aðeins með CURRENT READY_FOR_CC og Prompt approved frá eiganda. Eigandi heimilaði áframhald eftir tillögu um að minnka veðurpunktabilið á þessari leið. Einn punktur á varðveittum vegi68; engin ný leið, staðaval eða almenn punktadreifingarvél.

## Fyrirliggjandi gögn og afmörkuð tillaga

Lestu AGENTS.md, CLAUDE.md, docs/ai/README.md, CURRENT og network-connection/{result-review.md,approved-prompt-v2.md,evidence/coverage/README.md} undir docs/ai/tasks/ticket-493/. Fyrri samtenging PASS/CLOSED og samþykkt af eiganda. Hrútafjarðarleiðir hafa stærsta bil128,6–186,7km, opinberlega sýnt, styttri leið áfram sjálfgefin.

## Endanlegt punktaval P1

Ripley velur source3278 vertex27 á varðveittum vegi68 samkvæmt tillögu Jonesy: einn punktur á sama samþykkta legg, meiri mæld minnkun punktabila en fyrri miðjupunktstillaga. Fyrri24002v45-tillaga er ekki framkvæmd.

Native EPSG:3057 x391073,79987450974 y553444,6370503665 z132,7855 (Ripley las raunvertex aftur); IDBUTUR907010037, upprunaheiti Laxárdalsheiði–Þambárvellir. WGS84-viðmið Jonesy65,46121354/-21,35020994; chainage um43,0km frá Hrútafirði. CC endurmælir sjálfur. Id `road68-route-point`, IS „Leiðarpunktur á vegi 68“, EN „Route point on Road 68“; ekki kalla hann miðpunkt, veðurstöð eða mælingu. Viðmið Jonesy: versta staðbundið bil við punkt um93,4km, Hrútafjarðar-punktahámark21 og heild24. Ísafjarðarleiðir hafa áfram106,3km bil vatnsfjardarhals-route→sudavikurhlid-route í Djúpinu. Ekki fullyrða samfellda þekju eða að allar leiðir séu undir100km.

## Framkvæmd eftir samþykki

1. Read-only rekja punktaskrá→mixed-resolver→geometry/data identity→forecastFetch/cache→UI og gildandi F1/F2-varnir áður en skrifað er. Endurmæla vertex/native/IDBUTUR og route-membership í combined-gögnum. Staðfesta WGS84 með óháðu prófviðmiði eftir núverandi projection-test mynstri; engin ný dependency eða runtime frontend-import í API.
2. Bæta við nákvæmlega þessum eina fösta punkti í litlum registry eftir núverandi mynstri (native/source/vertex + WGS84 + IS/EN). Nota hann í mixedRingWestfjordsRoute aðeins þegar raunveruleg samsett leið inniheldur viðkomandi native XY og IDBUTUR907010037, með source/slice-sönnun. Aldrei bæta sjálfkrafa við via-baulan eða öllum leiðum vegna nálægðar. Mæla aðild allra112boðinna blandaðra leiða og báðar áttir; skrá hvar punkturinn er með/ekki með. Gamla brú, innri Vestfjarðapör og hreinar hringleiðir óbreytt, engin þekjuvíkkun þeirra.
3. Rétt chainage/röð og stærsta bil af uppfærðri raunpunktaröð, punkturinn einu sinni. Geometry/data nota sama grunn; athuga hvort gildandi geometry/policy-version samningur þarf punktaútgáfu til að gamla gagnasvarið fari ekki með nýju punktaframboði. Endurnýta núverandi version/cache mynstur með minnstu nauðsynlegu breytingu; ekki breyta veggeometry/lengdum/gatnamótareglu eða færa nýtt forecast-hnit inn sem vegauðkenni. Fast id-raðað canonicalPoints og sér display-röð F1 halda gildi, Þröskuldavörn F2 óbreytt.
4. Endurnýta núverandi sókn/einingar/spátíma. Stubbuð fetch sannar nýtt hnit og að rétt forecast svar lendi á nýja punktinum og öðrum eftir cache-hit í bakátt; engin klipping punkta eða slökun forecast validation. Rétt aðgreining cache-grunna þegar punktasett breytist. Engin ný net-/lyklaheimild eða lifandi veituköll; ef raunveitu-contract sýnir óhjákvæmilega hindrun skrá nákvæma minnstu viðbót og STOP áður en farið er út fyrir umfang.
5. Fyrirliggjandi /winter-route Frá/Til er entrypoint. Kort/veðurlisti og stærsta-bils texti birta punktinn og uppfærð bil í réttri leiðarröð; sameiginlegt tímaval/ISEN/tilkynningar/færð varðveitt. Styttri default og100km-valkostaregla óbreytt, punktspá ekki samfelld þekja eða öryggismat.

## Sannprófun og afhending

- Focused registry/membership próf með raunvarðveittum gögnum: source3278v27/IDBUTUR/XY/WGS84, aðild allraboðinna leiða, enginn nýr ghost-punktur, rétt röð/bil báðar áttir. Prófa F1 merkt svar á raunhandler eftir cache-hit og F2 óbreytt.
- Fyrir/eftir evidence-tafla sýnir raunpunkta og stærsta bil, báða nágranna nýja punktsins og bilin beggja vegna hans í báðar áttir. Endurmæla bestu staðbundnu bil (~93,4km samkvæmt Jonesy), og skrá að Ísafjarðarleiðir hafa áfram106,3km bil í Djúpinu, óháð þessum legg. Ekki endurnýta tölur fyrri24002v45-tillögu.
- Raunhandler geometry/data-point identity og frontend-parity þar sem við á. Vegalengdir, slices, default og boðnir kostir óbreytt; aðeins nauðsynleg punkta-/útgáfusvið breytast. Engin handskrifuð ný leið.
- Ein afmörkuð vafra-STUB athugun úr raunhandler-fixture: Egilsstaðir↔Hólmavík/Ísafjörður via-hrutafjordur, nýi punkturinn réttur í korti/töflu eftir víxlun; via-baulan sýnir hann ekki ef hann er utan leiðar. 360IS/1280EN, ekki ný almenn myndaherferð. Stubbuð gögn merkt sem slík, óprófað NOT_TESTED.
- Keyra snert focused próf og lint; build einu sinni ef bundler/framendi breytist. Ekki fullsuite/mutation-herferð. cc-report.md með mældri bætingu/eftirstöðvum og þekjuskrárfærslu; #493 opið fyrir56staða landsmarkmið.

STOP ef nýi punkturinn er ekki á raunleið/gild heimild dugar ekki, óháð vörpun mótmælir, eða þarf fleiri punkta/endapunkta/gögn til að afhenda þetta eina skref. Ekki stækka í almenna þekjurannsókn. Enginn ETA/öryggisskor/FreePro/scoring-breyting, ný dependency/veita/tengilína eða netrannsókn. Optional polish ekki blocker; þriðja review-umferð sama afhendingar þarf eigandaval skv. README.

Eftir Jonesy-samþykki og eigandahandoff CC: READY_FOR_CC→CC_IN_PROGRESS→CC_COMPLETE, skýrsla og stöðva fyrir review. Enginn commit/push/deploy/GitHub eða issue-close.

## Bindandi P2–P5 samræming

Þessi ákvæði ganga framar óljósum texta að ofan og eru hluti þessa sjálfstæða prompts.

- P2: punktur með þá og því aðeins að literal native XY er á raunverulega samsettri slóð og IDBUTUR907010037 er á leiðinni. Source/vertex sönnun er nákvæm upprunaskráning, ekki nearest/snap. Telja raunmembership á öllum112boðnum leiðum, viðmið54/54via-hrutafjordur og0/58via-baulan; fyrir/eftir punktasett mega aðeins bæta við nýja auðkenninu. Öll eldri id/hnit óbreytt, Þröskuldavörn heldur gildi.
- P3: engin ný geometry/policy/version þarf fyrir nýjan punkt: geometryId og veglína óbreytt, cache-lykill inniheldur þegar punktamengi. Eitt próf sannar að gamla og nýja mengið sama pars/áttar deila ekki bucket. Merkt fetch-próf í báðum áttum tryggir rétt lat/lon/elevation/series á hverjum punkti eftir cache-hit; canonicalPoints áfram id-raðað, displayPoints í leiðarröð. Engin almenn version-arkitektúr eða breyting frontend identity.
- P4: uppfæra viljandi mæld Hrútafjarðarbil í mixedRingWestfjordsRoute.test.js og gildandi coverage/browser-evidence sem áður gerðu ráð fyrir128,6/186,7 eða154,8km. Ekki losa próf eða breyta sögulegum samþykktum prompts/review. Eldri evidence varðveitt eða greinilega dagsett með nýju fyrir/eftir-úttaki. Baulan og heildarhámark24 óbreytt. Engin ný víðtæk evidence-herferð; endurnýta núverandi lítið mynstur.
- P5: vafri/þekjutafla sýna valda leið og nýja punktinn, rétta nágranna og bil. Á Ísafjarðarleið er stærsta bil eftir breytingu í Djúpinu (~106,3km), ekki Hrútafjarðarlegginum. Ekki lofa <100km fyrir alla leiðina. Stubbun sannar ekki upstream eða vettvangsstaðsetningu. Mælingar Jonesy eru viðmið, ekki harðkóðuð runtime-gildi.

Ljúka með cc-report.md og CURRENT CC_COMPLETE. Nýtt punktaval, fleiri punktar eða ný gögn utan þessa eina vertex þarf eigandaval ef nauðsynlegt reynist; ekkert slíkt sjálfkrafa. Engin framkvæmd review-sögunnar. Enginn commit/push/deploy/GitHub/netkall.
