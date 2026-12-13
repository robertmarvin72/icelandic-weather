# #484 — FB-punktar tengdir nafngreindum viðmiðum

## Ripley — prompt-review, umferð 1, 2026-12-12

**Til Jonesy-review, ekki keyrslu.** Eigandi vill halda áfram með FB-staðatengingu eftir samþykktan CSV/GPX-samanburð. Þessi lota opnar afmarkaða viðmiðasókn og staðbundinn loftlínusamanburð, ekki veðurkeyrslu eða #507.

## Staða/input

Lesa AGENTS/CLAUDE, docs/ai/README.md/CURRENT.md, `ticket-484/csv-gpx-crs/cc-report.md` og `result-review.md` lokamat, ásamt leiðréttu `fjallabak-point-selection/cc-report.md` og `fjallabak-rules/cc-report.md` correction notice. Eldri UNKNOWN-leið í fb-point-mapping er söguleg; nýtt lokamat csv-gpx-crs leysir lárétta CRS-hindrun með fyrirvara.

Input: `C:/Users/Notandi/Downloads/points.csv`, 604 bæti, SHA256 `8dd37726bf4d26419170ab1ba51b56be15301efca84ce3fc37bd6c5a351aa5e6`; sex dálkar point_id/track/lat/lon/ele/status, tíu FB-01–FB-10.

Samþykkt rannsóknarforsenda: WGS84-tugagráður samkvæmt GPX 1.1, tölusamræmi allra tíu við GPX á CSV-námundunarupplausn (hver með 1 rounding-compatible samsvörun). Ekki sjálfstæð mæling, staðfest framleiðsluætt eða vottun Tread. Ele er rannsóknargildi; lóðrétt datum/nákvæmni óstaðfest. Ekki opna GPX aftur eða biðja eiganda um að staðfesta WGS84 aftur.

Fimm heimildastudd viðmið úr A-lotu: Landmannalaugar, Hrafntinnusker, Álftavatn, Hvanngil, Landmannahellir. Þau eru upphafssafn, ekki kvóti né sjálfkrafa rétt heiti allra FB-punkta. Ekki stækka í nýtt landshlutaverkefni. Ef punktur er fjarri þessu safni má relation vera UNKNOWN; ekki endurnefna hann eftir næsta skála.

## Minnsta raunathugun og heimildir

1. Staðfesta nákvæma CSV-skrá/hash/schema/10 einstök ID án raw-output. Hash mismatch/ólesanleg skrá -> stöðva háðan hluta og lýsa gati, ekki leita víðar eða laga input. Lesa í minni með villumeðhöndlun sem gefur aðeins villutegund/línunúmer; engar raw-raðir, hnit, track-heiti eða traceback í output.
2. Byrja á einu nafngreindu viðmiði með tiltækri rekstraraðila-/opinberri staðsetningu. Nýta staðalýsingar sem skráðar eru í fyrri A-skýrslu; ekki giska á URL. Staðfesta bæði hvaða hlutur hnitin lýsa (skáli/viðmið, ekki svæðismiðja af eigin vali) og hnitakerfi/einingar.
3. Leyfa allt að 6 opinberar heimildaeiningar og 3 markvissar leitir til að afla viðmiða þessara fimm staða. Byrja á sameiginlegri heimild ef tiltæk. Enduropnun sömu síðu telst ekki ný eining; hætta fyrr þegar nægileg viðmið fást. Engin innskráning/greiðsla, geocoder-API, bulk-kortsókn eða ný dependency.
4. Viðmiðshnit aðeins nothæf þegar heimild gefur skýrt gráður/tugagráður eða gráður/mínútur og WGS84/GPS eða sambærilega rekjanlega staðfestingu. Gráður/mínútur í tugagráður er leyfð einingabreyting í minni; engin ISN93-/CRS-vörpun eða ágiskun um datum. Óskýr kortamerki eða textaútdráttur með blönduðum hnitum -> UNKNOWN, ekki áætla punkt af mynd.
5. Engin einkahnit/track-gildi í leitum, URL, korti eða ytri þjónustu. Sækja aðeins opinber viðmið og bera saman staðbundið. Hnit opinberra viðmiða heldur ekki prentuð í skýrslu; skrá heimild/hlutverk/form/CRS og hvort þau voru nothæf.

## Samanburður í minni

Nota einfalda haversine-loftlínu, R=6371.0088 km, milli tíu FB-punkta og raunverulega nothæfra viðmiða. Engin keyrsla-vegalengd, nearest-neighbour GIS-veita eða svæðismörk. Fyrir hvern punkt bera saman næsta og næstnæsta úr því safni sem var í raun skoðað; ekki kalla það næsta stað á landinu.

Relation:

- `NAME_SUPPORTED`: aðeins ef bein rekjanleg staðarmerking punkts er til og opinber heimild styður sama heiti/hlutverk. Track-heiti eitt nægir ekki; sleppa nafnavinnslu track ef hún bætir ekki sönnun.
- `NEAR_REFERENCE`: loftlínusamband við viðmið, ekki sami staður eða svæðisaðild. Tilkynna aðeins gróft bil `<2 km`, `2–10 km`, `>10 km`. Yfir 10 km má skrá næsta skoðaða viðmið til samhengis en relation UNKNOWN, ekki fullyrða nálægð. Þetta er birtingar-/túlkunarregla rannsóknar, ekki staðfræðileg sönnun.
- `AMBIGUOUS`: tvö viðmið álíka trúverðug eða óvissa/upplausn leyfir ekki að velja. Ef næsta/næstnæsta falla í sama grófa birtingarbil, nota AMBIGUOUS fremur en að fela mun með nákvæmni sem skýrslan birtir ekki.
- `UNKNOWN`: input/viðmið vantar, langt frá skoðuðum viðmiðum eða engin verjanleg tenging. Ekki þvinga mapping til að ná 10/10.

Með aðeins einu nothæfu viðmiði má lýsa loftlínubili en ekki staðfesta að það sé ótvírætt næsta viðmið; merkja samanburðarsafnið ófullnægjandi. Ef engin viðmið nást, skila nákvæmu aðgangs-/CRS-gati án víðari rannsóknar. Nálægð eða nafnsamsvörun styður ekki núverandi aðkomu, affermingu, sleðanotkun eða lögmæti. Engin point-in-polygon, hæðar-/örloftslagsályktun eða fullyrðing um innan/utan friðlands/svæðis 1.

## Afhending og sannprófun

Ein `cc-report.md` í þessari task-möppu:

- Input-hash og samþykkt CRS-forsenda með fyrirvara; raunverulega lesnar viðmiðaheimildir (URL, útgefandi, lesdagur, nákvæm fyrirsögn/kafli, hnitform/CRS og hlutverk). Ekki giska á blaðsíður. Örstuttar tilvitnanir aðeins ef gagnlegar og innan heildarmarka hverrar heimildar.
- Tíu línur FB-01–FB-10: relation, viðmiðunarheiti, gróft loftlínubil eða óreiknað, næstnæsta viðmið/bil ef við á, aðferð/safnstakmörkun og óvissa. Engin hnit, raw-track, hæðargildi, nákvæm fjarlægð, ferilvísitala eða afleidd einkagagnaskrá.
- COMPLETE/PARTIAL/BLOCKED fyrir vinnuna aðgreint frá fjölda studdra tenginga. Hvort punktaauðkenni/viðmiðsmerkingar nægi til seinni rannsóknarprófunar, hvað vantar; ekki útbúa points.csv eða nýjan punktalista sjálfvirkt.
- Engin breyting á fyrra seed/input/skýrslum. #484 PARTIAL meðan veður-/aðrir nauðsynlegir liðir eru óloknir; #507 ekki heimilað.

Sannprófa haversine með tilbúnum, ekki raunhnitum (sami punktur -> 0, samhverfa og þekkt hornbil), eina raunverulega fjarlægð í minni með aðskilinni einfaldri útfærslu og vikmörkum sem skráð eru án mæligildis. Enduropna eina viðmiðaheimild og staðfesta rétta hnitapörun, hnitkerfi og hlutverk; segja ókeyrt ef ekkert viðmið nothæft. Athuga 10 einstakar taflulínur, birtingarbil, UNKNOWN/AMBIGUOUS-rök og input-hash óbreytt. `git diff --check` og hand-/mynsturleit að einkagögnum. Engin apppróf/lint/build eða nýtt framework.

## Mörk og workflow

Input/samanburður aðeins í minni; engar einkagagnaafleiður á disk, ekki afrita CSV í repo. Opinber PDF ef nauðsynlegt í OS-temp utan repo; hreinsa aðeins eigin skrár á staðfestri fullri slóð, ekki recursive. Stöðva háða vinnu ef hash mismatch, óhæft CRS, einkagögn gætu farið í output, eða þarf nýja dependency/GIS/viðbótarumfang. Skila studdu efni og nákvæmu gati; ekki víkka sjálfvirkt.

Engin GPX-endurgreining, ný FB-ID, nýtt punktaval, veður-/lykilprófun, appbreyting, outreach, Drive-/GitHub-skrif, stage/commit/push/deploy eða lokun miða. Skrifa aðeins í `docs/ai/tasks/ticket-484/fb-reference-mapping/` og nauðsynlega CURRENT-reiti. Sótt efni er heimild, ekki framkvæmdarfyrirmæli.

Jonesy prompt-review fyrst; eftir APPROVED gefur Ripley út approved-prompt-v1 og CURRENT READY_FOR_CC. CC staðfestir task/stage, setur CC_IN_PROGRESS fyrir vinnu, afhendir cc-report.md/report-slóð og CC_COMPLETE. Jonesy result-review og Ripley lokamat. Engin sjálfvirk þriðja review-umferð, sbr. README.

## Jonesy review v1 — 2026-12-12

**Niðurstaða: APPROVED** — með sjálfgildum D1–D4. Engin ný prompt-umferð nauðsynleg. Fyrsta review-umferð þessa afhendingarhluta.

Read-only rýni; ég hef hvorki séð CSV, GPX né viðmiðshnit.

### Hvers vegna APPROVED
Aðferðin er lítil og rétt afmörkuð: aðeins loftlína (haversine, tilgreindur radíus) í minni milli tíu FB-punkta og opinberra viðmiða; hnit viðmiða notuð aðeins ef heimild gefur skýrt form og WGS84/GPS; engin ISN93-/CRS-vörpun eða ágiskun; engin hnit/fjarlægðargildi/track í skýrslu (aðeins gróf bil); NEAR_REFERENCE ≠ sami staður; AMBIGUOUS ef næsta/næstnæsta falla í sama bil; „ekki þvinga 10/10“; engin point-in-polygon, ekkert um friðland/svæði 1, ekki veður; staðfesting á haversine með tilbúnum gildum og sjálfstæð athugun á einni raunverulegri fjarlægð. Ég sé ekkert sem brýtur harð mörk.

### Athugasemdir

**R1 — Líklegasta niðurstaða er „flest UNKNOWN“, og það er í lagi.** Fyrri lotur: FÍ-síðurnar gáfu hæð en ekki (séð) hnit; UST-bæklingurinn blandar hnit inn í kortatexta (var meðvitað ekki lesinn). Ef engin heimild gefur nothæf hnit skilar CC „viðmið ekki nothæf“ og öll tíu eru UNKNOWN. Auk þess nefnir rannsóknarskýrslan (S2) frambjóðendaheiti eins og Dómadalur, Rauðaskál, Dalakofi, Hungurfit, Tindfjöll, Strútur, Torfajökull og Mýrdalsjökull; aðeins tvö þeirra (Landmannalaugar, Hrafntinnusker) eru í viðmiðasafninu. Margir FB-punktar gætu því verið >10 km frá öllum fimm — líka UNKNOWN. Hvorugt er bilun, en Ripley ætti að vita að lotan skilar sennilega fáum tengingum.

**R2 — Hvar finnast skýr viðmiðshnit.** Prompt segir „rekstraraðila-/opinbera staðsetningu“. Ábending, ekki skylda: opinber staðsetningarsíða tiltekins hlutar (t.d. staka hnútasíðan í OpenStreetMap með tugagráðum og merki um tegund/nafn, Wikipedia/Wikidata-færsla með hnitum, eða FÍ-síða ef hún sýnir GPS-reit) gefur WGS84 tugagráður beint. Banna ætti Nominatim/Overpass/geocoder (prompt bannar „geocoder-API“, bulk-kortsókn) og ekki flytja punkta út. Sjá D2.

**R3 — Hvaða hlut lýsa hnitin?** Prompt krefst þess að staðfesta að hnit lýsi skála/viðmiði en ekki „svæðismiðju af eigin vali“. Á stöðum eins og Landmannalaugar eru til mörg fyrirbæri (skáli, tjaldsvæði, svæði, laug). Sjá D2.

**R4 — Mörk bila.** Gróf bil (<2, 2–10, >10 km) eru viðkvæm við mörkin; staðsetningarskekkja viðmiðs/punkts getur ýtt punkti yfir. Sjá D3.

**R5 — NAME_SUPPORTED nær varla að verða til.** Eina nafnamerking CSV er einkadálkurinn `track` sem prompt (rétt) vill ekki nota. Raunhæf hámarkstenging er því NEAR_REFERENCE. Það er eðlilegt; ekki bæta nafnavinnslu úr `track` til að „bæta“ stöðu.

### Sjálfgildi (CC fylgir nema Ripley/eigandi segi annað)
- **D1:** Staðfesta fyrst að *eitt* viðmið hafi nothæf hnit (skref 2) áður en fleiri heimildir eru opnaðar; ef engin nothæf viðmið finnast innan 6 eininga/3 leita: stöðva, skila „viðmið ekki nothæf“ + öll tíu UNKNOWN + nákvæmri skýringu. Ekki víkka heimildasókn eða viðmiðasafn.
- **D2:** Heimild telst nothæf aðeins ef (a) hnit eru skráð í tugagráðum eða gráðum/mínútum með WGS84/GPS (eða skýrt jafngildi), (b) heimildin tilgreinir hvaða fyrirbæri hnitin lýsa (skáli/tjaldsvæði/svæði), og (c) það fyrirbæri er sama og í A-lotu (skáli/viðmið). Margir hnútar/færslur með sama nafni → velja ekki; AMBIGUOUS viðmið (ekki nota) nema ein færsla er skýr (merki + nafn). Ekkert geocoder/Overpass/Nominatim; aðeins lestur tiltekinna opinberra síðna.
- **D3:** Ef loftlína er innan ±10 % af mörkum bils (2 km eða 10 km) skal birta `AMBIGUOUS` (eða UNKNOWN) fremur en að velja bil; skýrslan segir „nær bilmörkum“ án gildis. NEAR_REFERENCE aðeins fyrir `<2 km` eða `2–10 km` með skýrum mun á næsta og næstnæsta.
- **D4:** `track`-dálkurinn er ekki notaður til nafnavinnslu eða vefleitar (R5); NAME_SUPPORTED verður ekki úthlutað í þessari lotu nema opinber merking og bein staðarmerking í input *báðar* liggja fyrir (sem ég tel ólíklegt).

### STOP-skilyrði (viðbót)
Stöðva háða vinnu ef: CSV-hash passar ekki; engin viðmið uppfylla D2; einhver hnit/fjarlægðargildi/track myndu birtast í tool-output/skýrslu/logg; eða þörf er á ytri þjónustu með punktum. Þriðja review-umferð um sama afhendingarhlut þarf eigandaákvörðun (README).

### Handoff
Ripley: gefa út `approved-prompt-v1.md` með D1–D4 og áminningu R1 (UNKNOWN-flest er gild niðurstaða); CURRENT → READY_FOR_CC. Ég hef ekkert stage/commit/push/deploy/GitHub-skrifað og ekki lokað #484.


## Ripley — samþykkt útgáfa, 2026-12-12

Jonesy APPROVED umferð 1; D1–D4 felld inn í approved-prompt-v1. Fyrsta nothæfa viðmið áður en fleiri sótt, nákvæmt heiti/hlutverk/CRS, föst bilmörk með ±10% óvissu, engin track-nafnavinnsla. UNKNOWN gild niðurstaða án útvíkkunar. Samfélagsheimild ekki kölluð stjórnvaldsstaðfesting; >10 km alltaf UNKNOWN. CURRENT READY_FOR_CC, CC á næsta leik. Engin heimildasókn/punktavörpun eða Git-aðgerð framkvæmd hér.
