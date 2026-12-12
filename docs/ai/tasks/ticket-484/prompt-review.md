# #484 — rannsóknarlok fyrir Fjallabaksfrumgerð

## Ripley prompt v1 — 2026-12-12

Til Jonesy: prompt-review eingöngu, APPROVED/REVISE. Ekki innleiða. Eigandi vill ljúka eftirstöðvum #484. Þetta er **rannsókn og gagnastaðfesting**, ekki heimild til #507, framleiðslukóða, nýrra reiknireglna eða opinberrar GPS-birtingar.

## Yfirfarnar heimildir og núverandi staða

Nýjustu #484 og #507 lesnir á GitHub. Drive-aðgangur staðfestur; rannsóknaafhending frá 8. desember fannst undir Snowmobile/484_handoff. Engin ticket-484 niðurstaða fannst í docs/ai/tasks við afmarkaða repo-leit.

- Snowmobile: `https://drive.google.com/drive/folders/1Iv7N2MGVoAaIXGap__wId9SetHS5hWv-`
- Handoff: `https://drive.google.com/drive/folders/1v1CPlAEvABsm3v-pD1hvQ9wOodnT-c1l`
- Lesið HANDOFF.md, Drive ID `18Yx3FKfSWHUxgm4Y8C6z2t4RHE0fg-xM`.
- Lesið research/484-research-report.md, ID `1_Q3MA2-Ol67McSMlugnUTCVcuFT61URM`.
- Lesið research/484-open-items.md, ID `1mem1AdG6UoZzqNZbsuCcQCoq1m3mtwOA`.
- Lesið research/484-gagnasamningur-v0.1.md, ID `1JvZ6USZKPabVTeoMsJwBZ8JsuyUPas12`.
- 21-svæða Sheet **fannst í leit**, ID `1_HXRUm3oalWArUJZz7_SS08KULN6a3uCuazv3-XsMWU`; heiti Eltum_Vedrid_Snowmobile_Areas_Validation_2026. Innihald/talning ekki enn endursannreynt. Eldri „ekki fundið“ er því úrelt sem aðgangsstaða, ekki sönnun um sannreynda punkta.

Pakkinn lýsir 55 GPX-ferlum, 11 vetrar/vorframbjóðendum á Fjallabak/Mýrdalsjökuls-svæði, tíu rannsóknarpunktum og probe sem var aðeins syntax-prófað. Þetta eru **fyrri niðurstöður**, ekki endurkeyrð mæling hér. Sjálf rannsóknin er PARTIAL: API-prófun ekki staðfest, 5–10 vörustaðir ekki staðfestir, afmörkun/reglur og raunnotkun enn óviss. GPS-úrvinnsluleyfi er skráð í afhendingu; ekki biðja aftur um það. Það jafngildir ekki birtingarleyfi.

Drive-listing á data (`1rCY_93iWvMR9n0DNYcd2DyYm9opcJHRh`) og weather_probe (`1XVeAMS6rSs0xqt1Z5YH5BVQGUCDEQR-A`) skilaði engum sýnilegum skrám; Snowmobile sýndi nú aðeins handoff-möppu og samskiptaskjal. Nákvæm leit að Tread/probe.py/points.csv fann tilvísanir en ekki skrárnar sjálfar. Ekki túlka það sem sannaða eyðingu; skrá að tengingin sá þær ekki. Einkagögn hafa ekki verið flutt í repo.

## Eftirstöðvar — vinna í þessari röð eftir samþykki

1. **Aðgangur og rekjanleiki fyrst.** Lesa AGENTS/CLAUDE, README/CURRENT og varðveitta afhendingu; finna raunverulegt afrit af GPX, CSV/ferilskrá, myndum, maps og weather_probe/probe.py/points.csv. Staðfesta raunverulega slóð, stærð/hash og samanburð við SHA256SUMS ef tiltækt. Gera eina afmarkaða aðgangsathugun; ef vantar stöðva þann hluta og biðja um einkageymt staðbundið afrit, ekki búa til staðgengilsgögn eða nýja GPX-greiningarumgjörð. Halda áfram með sjálfstæða skjalayfirferð meðan beðið er.
2. **DoD-fylki gegn því sem þegar er gert.** Hver #484-krafa: staðfest með sönnun / fyrri niðurstaða ekki endurkeyrð / óunnið / óstaðfest ytri vitnisburður / utan samþykktrar frumgerðar. Endurnýta rannsóknina frá 8. desember, ekki skrifa almenna heimildakönnun aftur eða útvíkka samkeppnis-/gervihnatta-/landsrannsókn. Kanna 21-svæða Sheet read-only og samræma stöður við research-seed; ekki breyta því eða fylla ályktuð hnit.
3. **GPS og veðurpunktar.** Afmarkað cross-check á ferilskrá, tímasetningum/tvítekningu/hæð og þeim tíu rannsóknarpunktum sem eru til. Staðfesta hvaða punktar eru raunverulega á fyrirhuguðu Fjallabaksprufusvæði; Mýrdalsjökull verður ekki hluti þess hljóðlega. GPX-snið/tími/upphaf/lok staðfestir ekki ferðategund eða losunarstað. 5–10 staðir teljast aðeins staðfestir í rétt skilgreindu hlutverki með rekjanlegri heimild; annars candidacy/UNKNOWN. Engin tilbúin miðjuhnit eða polygon.
4. **Minnsta raunverulega veðurprófun.** Lesa núverandi docs/open-meteo-auth.md og samþykktan provider-/viðskiptaaðgang; tiltækur lykill er ekki einn og sér leyfi fyrir nýrri þjónustu eða nýjum greiðslum. Nota fyrirliggjandi samþykktan Open-Meteo-aðgang ef hann nær rannsókninni; ekki ný áskrift/provider. Audit-a probe áður en keyrt er: enginn API-lykill/URL með lykli í stdout, traceback, manifest eða raw-svarslýsigögnum. Ekki prenta .env eða credentials.
5. Byrja á **einni** bounded prófunarbeiðni á einum fyrirliggjandi rannsóknarpunkti. Þegar rétt host/aðgangur/svar hefur verið staðfest má keyra núverandi probe fyrir allt að tíu fyrirliggjandi punkta, 168 UTC klst. og tólf breytur samkvæmt gagnasamningi (cloud_cover og cloud_cover_low teljast sitt hvort; samþykkja raunverulega variable-lista gegn scripti). Engar sjálfvirkar endurtekningalykkjur/backfill yfir fjölmarga daga eða ný lánskjör. Skrá fjölda kallanna og UTC-prófunartíma. Ef provider/credential eða nauðsynleg réttindi vantar: skrá nákvæma hindrun, ekki fallback á óheimilt endpoint og ekki tilbúin svör.
6. **Samningsprófun, ekki bara HTTP 200.** Requested/returned hnit og hæð, klukkustundartímar/UTC, einingar, rétt lengd/duplicate/null/gildissvið, variable-availability, rainfall/snowfall interval-merking, uppsöfnun án tvítalningar og full coverage. Model/run/ferskleiki aðeins ef sönnun er til; annars UNKNOWN og raunverulegur fetched-at aðgreindur. Fjórir heilir fyrri dagar eru ekki sjálfkrafa 96 klst. fyrir ferðatíma T; athuga [T−96h,T) sérstaklega. MODEL_PAST/FORECAST/OBSERVATION eru ólík; tími einn gerir ekki líkanagögn að mælingum. Full gluggaþekja eða null á afleiddum rannsóknarstærðum.
7. **Fjallabaksafmörkun og opinberar takmarkanir.** Sannreyna fyrst frumheimildir/útgáfudagsetningu og opinber mörk sem vantar til að skilja valda punkta. Nota opinberar núgildandi heimildir og skrá retrieved-at; gamlar rannsóknarfullyrðingar eru ekki gildandi lögmæti. Ekki búa til mörk af ferlum eða kalla punkt innan verndarsvæðis heimilaðan akstursstað. Engin þörf á nýjum almennum GIS-kerfum eða opinberri kortabirtingu í þessari lotu.
8. **Loka gagna- og óvissumati.** Uppfæra rannsóknarniðurstöðu með aðgreiningu veðurs/birtuskila, snjófæris og aðkomu. Prófanleiki beggja harðfennistilgátna skal svaraður með tiltækum stærðum/óvissu, ekki nýjum þröskuldum eða skorun. Veðurfyrirbrigði staðfestir ekki púður, harðfenni, snjóflóðahættu, lögmæti eða öruggt færi. Ljúka þekkingargötum með heimild eða skýru UNKNOWN; ekki breyta öllum í nýjar rannsóknarlotur.
9. **Ytri staðfesting.** Útbúa fyrirfram útfylltan stuttan lista fyrir reynslufólk um 5–10 undirsvæði/hlutverk punkta, ferðategund og breytilega losunarstaði. Ekki senda skilaboð, tengjast Jón/LÍV/félögum eða breyta deilingu án sérstakrar heimildar. Fyrirliggjandi samráð/vitnisburður nýtt, en ósannað ekki merkt verified. Ekki spyrja aftur um þegar skráð leyfi til GPX-úrvinnslu.

## Afmörkuð afhending og lokamat

- `cc-report.md`: DoD-fylki, fyrri vs ný sannprófun, endurkeyrsluleiðbeiningar, nákvæm aðgangsstöðuskýrsla og sönnunarslóðir sem opinbert repo má innihalda.
- Samantekt endurtekinna veðurprófa (coverage/status/units/times/elevation/unknown provenance), research-seed 21 frambjóðanda með rekjanlegum staðfestingarstöðum og stutt Fjallabaksstaðaval/óstaðfestingarlisti. Ekki tvírita þegar fullnægjandi gögn eru til í Drive; vísa í heimildir og varðveita breytingasögu.
- Einkageymsla hráa GPX/mynda/nákvæmra afleiddra GPS-punkta/viðtala og viðkvæmra raw-veðursvara (hnit) utan opinbers Git er forsenda. Fá staðfesta einkageymsluslóð áður en þarf að skrifa slíkt; ekki ætla að .gitignore eitt og sér veiti birtingarleyfi. Í repo má vera prompt, aðferð, ópersónugreinanleg samantekt og sönnunarskrá án einkagagna/lykla. Ekkert sjálfvirkt Drive-write eða copy á frumgögnum í repo.
- Skýrt **GO / PARTIAL / NO-GO fyrir rannsóknarfrumgerð**, ekki akstursöryggi. Ef API stendur en staðfesting fólks/mörk vantar: afmarkað PARTIAL með nákvæmu leyfilegu og óleyfilegu umfangi. Ekki fullyrða fullgerð 5–10 staða afhendingu eða loka #484 með óuppfylltu skilyrði. Eigandi getur samþykkt takmarkanir sérstaklega.
- #507 hefst aðeins eftir Jonesy-yfirferð, Ripley-lokamat og sérstakt samþykki eiganda. Fundur 7. janúar 2027/sýningarmarkmið 6. janúar er samhengi, ekki ástæða til að falsa stöðu. Engin UI/API/app-innleiðing, framleiðslubirting, áskrift eða öryggisregla í #484.

## Prófun og STOP

Nota núverandi rannsóknarscript og einfaldar staðfestingar, ekki nýtt framework/dependency eða app-test fullsvítu. Varðveita checksums og uppruna. Aðgreina raunverulega API-sönnun frá mock/tilbúnum jaðartilvikum. Óleyst veikleikaatriði í probe má laga afmarkað sem research utility, ekki vefkerfisviðbót. Engin ný provider-/GIS-/aðgangsútfærsla utan þessa umfangs.

Stöðva þegar umbeðin DoD-staða og rökstutt rannsóknarlokamat liggja fyrir; UNKNOWN er gilt sem niðurstaða, ekki full GO. Ef niðurstaðan krefst annarrar eigandaákvörðunar, skila henni skýrt í stað sjálfvirkrar hringrásar. Engin stage/commit/push/deploy/GitHub-lokun, utanaðkomandi samskipti eða opinber birting. Þriðja review-umferð þarf eigandaákvörðun samkvæmt README.

## Handoff

Eftir Jonesy APPROVED: approved-prompt-v1.md og CURRENT → READY_FOR_CC. CC → CC_IN_PROGRESS áður en rannsóknarkeyrsla hefst; skýrsluslóð skráð og CC_COMPLETE að lokinni afhendingu. Jonesy review → Ripley lokamat. Þetta skjal er review-efni, ekki execution-heimild.

## Jonesy review v1 — 2026-12-12

**Niðurstaða: APPROVED** (með athugasemdum 1–8 og sjálfgildum D1–D4 sem CC skal fylgja; engin þeirra krefst nýrrar prompt-umferðar).

Read-only rýni; ekkert innleitt, CURRENT.md óbreytt. Sannreynt í repo: `docs/open-meteo-auth.md` er til og lýsir host/lykilreglum (lykill aðeins í Vercel env; án hans fellur kóði á opinbert host utan Production); `docs/research/` geymir aðeins `decision-quiz`; engar `weather_probe`/`probe.py`/`points.csv` í repo-rót eða docs. Ticket-484 hefur enga eldri skrá önnur en þetta skjal.

### Hvers vegna APPROVED
Umfangið er rétt afmarkað sem rannsókn/gagnastaðfesting: skýr röð (aðgangur → DoD → punktar → ein prófun → samningspróf), „ein bounded beiðni“ á undan tíu punktum, bann við tilbúnum gögnum/hnitum/polygon, aðskilnaður MODEL/FORECAST/OBSERVATION, UNKNOWN sem gild niðurstaða, einkageymsla utan Git, ekkert utanaðkomandi samskipti, skýr STOP og #507 útilokað. Ég sé ekkert sem veldur því að CC brýtur hörð mörk.

### Athugasemdir

1. **Probe-skráin er ekki í repo (hindrun fyrir skref 4–6).** Skref 1 stöðvar „þann hluta“ ef gögn vantar en skref 5 segir bara „keyra núverandi probe“. Ef `probe.py` finnst ekki staðbundið má CC **ekki** skrifa nýtt probe/framework (prompt bannar nýtt framework) — sjá D1.
2. **Lykill og host (skref 4).** Lykillinn er aðeins staðfestur í Vercel (Dev/Prod „owner-confirmed“, Preview óþekkt) og `docs/open-meteo-auth.md` skráir réttmæti lykils og customer-host hegðun sem ósannreynt. Tvær hættur: (a) `vercel env pull`/lestur Vercel eða `.env*` skráa til að „finna lykil“ er ekki það sama og „fyrirliggjandi samþykktur aðgangur“; (b) hljóðlát fallback á opinbert `api.open-meteo.com` er það sem skref 5 bannar sem „óheimilt endpoint“. Sjá D2.
3. **Úttaksslóð fyrir hrá svör.** Skref 5 býr til hrá svör með hnitum áður en einkageymsluslóð er staðfest (afhendingarkaflinn segir „fá slóð áður en þarf að skrifa“, en tímaröðin er ekki bundin skrefi 5). Sjá D3; .gitignore eitt og sér nægir ekki (prompt segir það þegar).
4. **Köllafjöldi er ekki töluleg mörk.** „Engar lykkjur/backfill“ er gott en án þaks. Sjá D4.
5. **„Harðfennistilgátur“ (skref 8) eru vísað til án skilgreiningar.** Þær búa í Drive-afhendingunni sem CC hefur ef til vill ekki aðgang að (Drive connector er hjá Ripley). Ef CC sér þær ekki: skrá sem „heimild óaðgengileg“, ekki endurskapa eða giska.
6. **Drive-aðgangur CC.** Prompt gerir ráð fyrir að CC lesi `HANDOFF.md`, research-report og open-items. Ef CC hefur ekki Drive, á að skila nákvæmri aðgangsstöðu (skref 1 gerir það) og halda áfram með það sem repo/vefur leyfir; ekki biðja um endurupphleðslu í lykkju.
7. **Stærð.** Níu skref í einni CC-lotu er mikið. Í ljósi eigandaákvörðunar um lágmarkslausn: ef skref 7 (opinber mörk) eða 9 (reynslulisti) verða umfangsmikil, skal CC skila PARTIAL með skýrri óunninni stöðu fremur en að stækka vinnuna; ekkert „ítarlegt lögfræðimat“ — aðeins opinberar heimildir með retrieved-at.
8. **Opinber repo.** Allt sem fer í `cc-report.md`/repo má ekki innihalda nákvæm hnit rannsóknarpunkta, GPX-afleidd gögn, nöfn einstaklinga eða hrá veðursvör. Aðeins ópersónugreinanleg samantekt (t.d. punktaauðkenni, ekki hnit).

### Sjálfgildi (CC fylgir nema Ripley/eigandi segi annað)

- **D1:** `probe.py` finnst ekki staðbundið → CC skrifar **ekki** nýtt probe. Skref 4–6 merkt BLOCKED með nákvæmri ástæðu og beiðni um einkageymt afrit; skref 1–3 og 7–9 halda áfram eins og hægt er. Einföld einskipta `curl`/`node`-beiðni fyrir skref 5 „ein bounded beiðni“ er aðeins heimil ef hún notar nákvæmlega þær breytur og kallatakmörk sem prompt lýsir og er hvergi vistuð í repo; annars BLOCKED.
- **D2:** Aðeins lykill sem er þegar aðgengilegur í umhverfi CC án þess að prenta hann eða lesa `.env*`-innihald í úttak. Ekki `vercel env pull`, ekki nýr lykill/áskrift. Ef enginn lykill: skrá „enginn lykill í umhverfi“, **ekki** fallback á opinbert host án sérstakrar eigandaákvörðunar (eigandi getur heimilað eina bounded opinbera prófun síðar; það verður þá merkt „opinbert host, ekki customer-host“ og ekki talið sannreynt gegn keyed host).
- **D3:** Hrá svör og hnit-skrár fara eingöngu í staðbundna möppu **utan** repo (OS temp/einkamappa sem eigandi staðfestir) og eru ekki afrituð í repo. Ef slík slóð er ekki til fyrir fyrstu beiðni: skrifa ekkert hrátt á disk, aðeins afleidd, ópersónugreinanleg niðurstaða (staða, lengd, einingar, null-fjöldi) í minni/úttak.
- **D4:** Þak: **≤ 1 prufubeiðni + ≤ 10 punktabeiðnir + ≤ 5 endurtekningar vegna villu = ≤ 16 kalla alls**; engar sjálfvirkar lykkjur; fjöldi og UTC-tími skráð í skýrslu. 429/401/403 → stöðva, ekki endurreyna, ekki skipta um host.

### STOP-skilyrði (viðbót, annars eins og í prompt)
Stöðva og skila ef: lykill/credential birtist í úttaki eða skrá í repo; krafist er `vercel env pull`/Vercel- eða Drive-skrifa; hnit eða GPX-afleidd gögn lenda í slóð sem Git sér; þörf er á þriðju umferð um sama afhendingarhlut (eigandaákvörðun, sbr. README).

### Handoff
Ripley: gefa út `approved-prompt-v1.md` með D1–D4 og athugasemdum 1–8 sem hluta af skýringum (eða vísa í þetta review), CURRENT → READY_FOR_CC. Ég hef ekkert stage/commit/push/deploy/GitHub-skrifað og ekki lokað #484.

