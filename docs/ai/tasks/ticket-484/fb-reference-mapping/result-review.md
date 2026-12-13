# #484 FB-viðmiðavörpun — Jonesy result review v1

**Verdict: PASS með einni nauðsynlegri leiðréttingu (L1)**: FB-07 (NEAR_REFERENCE, Hrafntinnusker, <2 km), FB-08 (AMBIGUOUS, við 10 km mörk) og sjö UNKNOWN standast; **FB-04 (NEAR_REFERENCE við Landmannahelli) brýtur D2 og á að færast í UNKNOWN** áður en niðurstaðan er notuð. Engin ný heimildasókn þarf — leiðrétting á texta/töflu. Heildar #484 áfram PARTIAL; #507 ekki heimilað.

Read-only rýni. Ekkert innleitt, CURRENT.md óbreytt, ekkert stage/commit/push/deploy/GitHub, #484 ekki lokað. Ég sá hvorki CSV né hnit punktanna og endurkeyrði því ekki fjarlægðir.

## Hvað var skoðað
`approved-prompt-v1.md` (D1–D4, R1), `cc-report.md`, möppuskrá (aðeins `cc-report.md` bættist við), og **opnaði sjálfur** FÍ-skálasíðurnar fjórar og Wikipedia-síðu Landmannahellis.

## Staðfest
- **FÍ-síðurnar:** allar fjórar (Hrafntinnusker, Álftavatn, Hvanngil, Landmannalaugar) hafa reit „GPS staðsetning“ í gráðum og tugamínútum (`N xx°xx.xxx - W xx°xx.xxx`), lýsa skálanum sjálfum og **nefna ekkert viðmiðunarkerfi** — nákvæmlega eins og CC skráir („GPS“, ekki skýrt WGS84, ekki „upgradað“). Gildin (til 2 aukastafa) eru landfræðilega trúverðug (Hrafntinnusker ~63,93 N/19,17 V; Álftavatn ~63,86/19,23; Hvanngil ~63,83/19,20; Landmannalaugar ~63,99/19,06). Athugið: Hvanngil-síðan skrifar lengdargráðu með þremur tölustöfum og núlli fyrir framan (`0xx°`) — snið sem er auðvelt að mistúlka; ég get ekki sannreynt umbreytinguna, en niðurstaðan fyrir þau punkta sem hafa Hvanngil sem „næsta“ er UNKNOWN (>10 km) og hefur því ekki áhrif á töfluna.
- **Aðferð og röð:** CSV-hash óbreytt; CRS-forsenda endurnýtt með sömu fyrirvörum; einingabreyting gráður/mínútur → tugagráður í minni (leyfð í D2); haversine með R=6371,0088 km, prófuð á tilbúnum gildum (0 km, samhverfa, 1° breidd ≈ 111,195 km); aðeins næsta/næstnæsta úr skoðuðu safni; D3 ±10 % bilmörk beitt; forgangsröðunarvilla (same-bin AMBIGUOUS á undan >10 km → UNKNOWN) fannst og var lagfærð fyrir lokakeyrslu; FB-07 endurreiknuð með spherical law of cosines í sama bili; 10 línur, hash óbreytt eftir.
- **Persónuvernd:** engin hnit/fjarlægðargildi/track í skýrslu (mynsturleit gaf aðeins „6371.0088“, radíusinn). Engin NAME_SUPPORTED (D4 rétt).
- Niðurstaða í samræmi við R1: 7/10 UNKNOWN (fjær en 10 km frá öllum fimm viðmiðum) — gild niðurstaða, ekki galli.

## L1 — Landmannahellir-viðmiðið er óhæft samkvæmt D2 (FB-04 þarf leiðréttingu)
D2 sagði: viðmið er nothæft aðeins ef (a) hnit eru með WGS84/GPS eða skýrt jafngildi, (b) heimild tilgreinir hvaða fyrirbæri hnitin lýsa og (c) fyrirbærið er það sama og í A-lotu (skáli/viðmið); margar færslur með sama nafni → ekki nota nema ein sé skýr. Viðmið #5:
- **(c) brotið:** Wikipedia-hnitin eru **hellirinn** („a small cave at the foot of the Hellisfjall mountain“, infobox með dýpt/lengd hellisins); greinin segir skálana „built near the cave“. A-lotan nefndi Landmannahelli sem *tjaldsvæði/skála* (UST-bæklingur). CC viðurkennir sjálf að hnitið sé „narrower feature“.
- **(a) brotið:** engin viðmiðunarkerfisyfirlýsing á síðunni; CC bendir á „WGS84 by site-wide convention“ sem er ekki *skýrt jafngildi* í skilningi D2 (hin fjögur FÍ-hnit nefna heldur ekki WGS84 en bera merkið „GPS“, sem D2 leyfir).
- **Margar færslur:** CC sá sjálf óopnaðar vefniðurstöður með öðru, greinilega frábrugðnu hnit fyrir tjaldsvæði á sama stað og hélt áfram. D2 segir að þá skuli *ekki velja*.
- Afleiðing: **FB-04 „NEAR_REFERENCE, Landmannahellir, 2–10 km“** hvílir á óhæfu viðmiði. Samkvæmt töflunni er næstnæsta (Landmannalaugar) í hærra bili (>10 km) — án Landmannahellis er niðurstaðan **UNKNOWN**. Sama gildir um „context only“-línurnar sem nefna Landmannahelli sem næsta viðmið (FB-01): þær eru UNKNOWN hvort sem er, en nafnið á að falla út eða merkjast „viðmið óhæft“.
- Leiðrétting: færa FB-04 í UNKNOWN (viðmið Landmannahellis óhæft skv. D2(a)(c) og margar færslur), merkja safnið „fjögur nothæf viðmið“, og leiðrétta „2 of 10 NEAR_REFERENCE“ í „1 of 10“ ásamt „Is this ready…“-hluta. **Einlæg viðurkenning CC á takmörkuninni er rétt hegðun; en D2 var bindandi og átti að útiloka notkun hnitsins.**

## Aðrar athugasemdir (ekki blokkerandi)
- **N1 — FB-07:** hvílir á FÍ-hnitinu fyrir skála (D2 uppfyllt, „GPS“ án nafngreinds viðmiðunarkerfis) — eðlilegt hæsta-vissu niðurstaða lotunnar, þó áfram loftlína en ekki sami staður/aðkoma. Ég get ekki endurreiknað fjarlægðina (CSV einkagagn).
- **N2 — FB-08 (AMBIGUOUS við 10 km mörk)** er rétt varfærin; ekki túlka sem „nálægt Landmannalaugum“.
- **N3 — „GPS“ vs WGS84:** hin fjögur FÍ-hnit eru „GPS staðsetning“ án nafngreinds kerfis; það er í lagi sem rannsóknarviðmið (km-bil), en birta ætti sem „GPS, viðmiðunarkerfi ótilgreint“, eins og CC gerir.

## Ósannreynt hjá mér
Fjarlægðir og bilaflokkun (CSV einkagögn), umbreyting gráða/mínútna í CC-skriftunni, að Hvanngil-lengdargráðan hafi verið túlkuð rétt, að Wikipedia-hnit hafi verið rétt lesin (ég sá þau aðeins til 2 aukastafa). Engin veðurkeyrsla (0/16 óbreytt).

## Næsta skref
Róbert → Ripley: „Jonesy búinn að reviewa CC". Ripley: (a) skrá L1 beint í lokamat/leiðrétta skýrslutöfluna (FB-04 → UNKNOWN; niðurstöðutölur 1/1/8) eða (b) biðja CC um eina stutta textaleiðréttingu — ég mæli með (a) því þetta er ein lína og engin ný heimildasókn. Git hjá eiganda.


## Ripley — lokamat, 2026-12-12

**PASS eftir L1-leiðréttingu og sjálfstæða endurkeyrslu. Niðurstaða: 1 NEAR_REFERENCE, 1 AMBIGUOUS, 8 UNKNOWN. #484 áfram PARTIAL/opinn; #507 ekki heimilað.**

Lesið CURRENT/README, approved prompt og skýrslur. Landmannahellis-hellishnitið var óhæft viðmið samkvæmt D2 og er tekið úr lokaniðurstöðum, ekki meðhöndlað sem leyfilegur fyrirvari. FB-04 fær UNKNOWN; context-nafn FB-01 uppfært. Samantekt, tafla og DoD-delta cc-report leiðrétt beint með dagsettri L1-athugasemd; engin ný CC-lota eða útvíkkun heimildasafns.

Sjálfstætt opnaði ég FÍ-síðurnar fjórar og las GPS-upplýsingareitina með afmörkuðu úttaki í minni. Gráður/tugamínútur rétt túlkaðar, einnig núll fremst í Hvanngil-lengdargráðu. WGS84 er ekki orðrétt datum-yfirlýsing á þessum síðum; samþykkt GPS-forsenda rannsóknar heldur fyrirvara sínum. Bein shell-vefsókn brást (URLError); web-tól tókst. Engin ný viðmiðsöflun utan skoðaðra fjögurra.

Endurreiknaði í minni alla tíu CSV-punkta gegn fjórum nothæfum viðmiðum með haversine R=6371.0088 og samþykktum birtingar-/óvissureglum. CSV-hash stemmir og er óbreytt eftir lestur. FB-07 NEAR_REFERENCE við Hrafntinnusker <2 km; FB-08 AMBIGUOUS við 10-km-bilmörk; átta aðrir UNKNOWN (>10 km frá skoðuðum fjórum). Engin NAME_SUPPORTED. Hnit og raunfjarlægðir hvorki prentuð né vistuð; aðeins heiti/auðkenni/gróf bil birt. CC-synthetic/spherical-cosine athuganir áfram honum eignaðar; eigin athugun mín er sjálfstæð endurútfærsla og endurreikningur allra tíu með nýjum lestri opinberra viðmiða.

Samanburður lýkur þessari afmörkuðu lotu en nafngreinir ekki alla rannsóknarpunkta, staðfestir hvorki aðkomu/affermingu/svæðisaðild né veðurþekju. Að átta séu UNKNOWN er leyfileg niðurstaða innan safnsins, ekki krafa um sjálfvirka leit að fleiri stöðum. Fyrra seed óbreytt; engin apppróf/lint/build eiga við. git diff --check stenst eftir leiðréttingar.

CURRENT CLOSED fyrir fb-reference-mapping. Engin ný rannsóknarlota hafin, engin veður-/lykilprófun, GPX-/GIS-vinna, stage/commit/push/deploy/Drive/GitHub-skrif eða lokun #484. Eigandi ræður næsta umfangi/Git.
