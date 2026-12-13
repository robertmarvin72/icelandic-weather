# Fjallabak — afmörkuð frumgerðarlýsing v0.1

13. desember 2026. Tillaga að innri sýningarfrumgerð á grunni #484; ekki keyrsluprompt eða innleiðingarheimild fyrir #507.

## Markmið

Notandi velur tvo veðurpunkta innan Fjallabaks og sér á sama skjá hvernig hiti, snjókoma, skýjahula og vindur eru á sama tíma, ásamt hita og úrkomu undanfarna fjóra daga. Hann getur þannig skoðað gögn fyrir sitt eigið mat á ferð eða leiksvæði. Föst akstursleið er ekki forsenda.

Frumgerðin á að gera eitt lítið notendaflæði gagnlegt fyrir umræðu við sleðafólk. Hún byggir á þegar fengnum svörum um birtu, nýsnævi og hitasögu; nýr almennur spurningalisti er ekki forsenda.

## Minnsta sýnanlega útgáfan

- Fjallabak eitt prufusvæði, fast valið. Enginn landshlutavali eða landsþekja.
- Tveir rekjanlegir, samþykktir rannsóknarpunktar í fyrstu útgáfu. Átta heitin í rannsóknarlistanum eru valgrunnur, ekki krafa um að innleiða þau öll í einu.
- Kort með sýnilegum veðurpunktum, einfalt A/B-val, sameiginlegur spátími og samanburður fyrir báða punkta.
- Ein samstillt framsetning hita, snjókomu og regns fyrir liðna fjóra daga. Engin snjófærisstigagjöf.
- IS/EN með núverandi tungumálastillingu vefsins. Sími og tölva, tvö punkta-spjöld staflast í síma.
- Innri staðbundin sýning. Engin opinber útgáfa eða ný tenging af forsíðu í þessum áfanga.

Þetta er tillaga að minni samþykktum þætti #507 undir PARTIAL-rannsóknarniðurstöðu. Hún uppfyllir ekki sjálfkrafa upprunalegt markmið #484 um 5–10 fullstaðfesta sleðastaði.

## Skjár og notendaflæði

**Aðgangur:** sýnandi opnar frumgerðina með beinum staðbundnum tengli frá sýningarleiðbeiningum. Slóð skal skráð við innleiðingu og ný síða skráð í AppRoutes.jsx. Hún fer ekki sjálfkrafa í framleiðslu eða almenna valmynd; óopinber slóð ein er ekki aðgangsvörn fyrir einkagögnum.

1. **Opna Fjallabak.** Fyrirsögn „Fjallabak — veðursamanburður“. Stutt merking „Rannsóknarfrumgerð“. Tveir tiltækir punktar valdir sjálfgefið; notandi getur breytt vali ef fleiri samþykktir punktar eru tiltækir. A og B eru alltaf ólíkir.
2. **Skoða kortið.** Tveir punktar merktir A/B; val á korti og í punktavali fylgist að. Merkingin segir að þetta séu veðurpunktar, ekki losunarstaðir eða ráðlagðar akstursleiðir. Engin lína er teiknuð á milli þeirra.
3. **Velja spátíma.** Einn sameiginlegur sleði með fyrri/næsti-klukkutíma-hnöppum, studdur af raunverulega tiltækum tímum. Valinn dagur/tími í íslenskum staðartíma (Atlantic/Reykjavik), sömu tímamerki fyrir bæði spjöld. Liðinn tími og framtíðartími skýrt aðgreind.
4. **Bera saman.** Tvö samhliða spjöld sýna skýjahulu, lágský, hita, snjókomu, regn, vind og hviður. Skyggni og dagsbirta birtast sem stuttar viðbótarupplýsingar. Þetta eru gildi fyrir valinn tíma; úrkoma/snjókoma með tímabilsmerkingu samkvæmt samþykktum API-samningi, ekki heildarsumma ferðar.
5. **Skoða fyrri daga.** Undir spjöldunum er einfalt sameiginlegt tímaraðarlínurit fyrir hita og samstillt klukkustundatafla fyrir snjókomu/regn á báðum punktum. Fjögurra daga gluggi endar við viðmiðunartíma gagnasóknar, ekki við framtíðarferðatíma. Engar 24/48/72h-summur eða froststundatalningar þarf í fyrsta áfanga.

Dæmi um röð efnis, ekki fullnaðarhönnun:

    Fjallabak — veðursamanburður
    Rannsóknarfrumgerð
    [Punktur A]  [Punktur B]
    [Kort með A og B]
    [Sameiginlegur dagur/tími og sleði]
    [Veður A]   [Veður B]
    [Hiti síðustu fjóra daga: A og B]
    [Snjókoma/regn: samstillt tímatafla]
    Heimild, sótt kl., upplýsingar um gögn og takmarkanir

## Gögn og punktaval

| Fyrirliggjandi gögn | Notkun í frumgerð |
| --- | --- |
| Átta Fjallabaksheiti SV-01–SV-08 með tilkynntri sleðanotkun | Fyrirfram útfylltur valgrunnur. Ekki láta notanda eða Jón búa til listann aftur. |
| 55 færslur í ferilskrá; fyrri val 11 vetrar/vorframbjóðenda í breiðari Fjallabaks/Mýrdalsjökulshópi | Nota við innri úrvinnslu til að skilja punkta/viðmið. Ferlar eru ekki birtir og ferðategund ekki ályktuð af árstíð einni. |
| Tíu FB-punktar úr afhentum GPS-gögnum, CRS-túlkun samþykkt með fyrirvara | Mögulegir veðursýnapunktar, ekki sjálfkrafa nafngreindir staðir eða afferming. |
| FB-07 customer-prófun HTTP200, 168 tímar/11 breytur | Staðfestir tæknilegt gagnasvar fyrir þann punkt; ekki sjálfkrafa hnit annarra staða eða veðurnákvæmni svæðisins. |
| Aðkomulýsingarnar þrjár | Varðveita sem rannsóknarbakgrunn. Nákvæmir losunarpinnar, aðkomukort og núverandi færð eru utan fyrstu sýningar. |

Átta heitin eru Landmannalaugar, Landmannahellir, Hrafntinnusker, Dalakofi, Torfajökulsaskja, Álftavatn, Hvanngil og Rauðaskál. Þau halda SV-auðkennum. FB-auðkenni eru aðskilin rannsóknarpunktauðkenni; engin SV↔FB-tenging er búin til út frá röð eða svipuðum nöfnum.

### Ein nauðsynleg staðbundin forsenda fyrir innleiðingu

Velja þarf **tvo nothæfa punkta úr fyrirliggjandi gögnum** og staðfesta fyrir hvorn þeirra: hnitauppruna, að hann falli innan ætlaðs Fjallabaks-sýningarumfangs, sýningarheimild og heiðarlegt birtingarheiti. Þetta er afmörkuð innri gagnaathugun, ekki ný landsrannsókn eða sjálfvirk beiðni til Jóns.

Fyrirliggjandi rannsókn hefur ekki afhent tvo fullleysta punkta með þessum tengingum. FB-07 er nálægt Hrafntinnuskeri en verður ekki skálapinni með því einu. Hann má aðeins heita til dæmis „Rannsóknarpunktur FB-07 — nálægt Hrafntinnuskeri“ þar sem fyrirvarinn er sýnilegur og svæðisaðild/sýningarheimild hafa verið leyst. Ónafngreindur en rekjanlegur rannsóknarpunktur er leyfilegur í innri frumgerð; skálahnit eru ekki sett í stað hans.

Sleppa öðrum óleystum stöðum í fyrstu útgáfu. Ef tveir nothæfir punktar fást ekki úr fyrirliggjandi gögnum skal skrá nákvæmlega hvað vantar; ekki láta eins og einn punktur eða tilbúin gögn séu lokinn raunverulegur samanburður. Nákvæm punktavinna er ekki framkvæmd með þessari lýsingu.

## Veðurgögn og tímaval

Nota fyrirliggjandi Open-Meteo customer-aðgang og samþykktan 11-breytu grunn: temperature_2m, cloud_cover, cloud_cover_low, visibility, snowfall, snow_depth, rain, precipitation, wind_speed_10m, wind_gusts_10m, is_day. Snjódýpt er tiltæk stærð með metra-einingu og má vera í upplýsingum punkts, ekki túlkuð sem nýfallinn snjór. Sólskinslengd og nýjar geislunarbreytur eru utan fyrsta áfanga.

Prófaði glugginn er fjórir heilir fyrri UTC-dagar, núverandi dagur og tveir næstu dagar: 168 klukkustundir. Söguviðmót velur liðnar 96 klukkustundir fyrir viðmiðunartíma gagnasóknar úr þeim glugga; þegar gögn vantar styttist ekki glugginn þegjandi. Framtíðarsleði notar tiltæka núverandi/framtíðarspá. Allir punktar deila tíma; engin ETA eða brottfarartímareikningur.

Fyrri tímar frá forecast-API eru merktir „Líkanreiknuð saga“, framtíð „Veðurspá“. Engar athuganir eru til staðar í þessum gagnasamningi og því birtist enginn mælingastimpill. Sýna Open-Meteo sem heimild, gildistíma, einingar og raunverulegan sótt-tíma. Uppruni líkanakeyrslu/ferskleiki er óþekktur þar sem API afhendir hann ekki; sótt-tími verður ekki kallaður keyrslutími.

Endurnýta server-only auth-helper, lazy-loaded kort og fyrirliggjandi UI-/þýðingarmynstur. Núverandi api/forecast.js er með fastan breytulista og sjö daga spá; það er ekki sjálfkrafa rétt API fyrir þennan samning. Innleiðingarprompt þarf fyrst að staðfesta núverandi gagnaleið og afmarka minnstu viðbót fyrir þessa frumgerð, án breytinga á sameiginlegum Free/Pro-/scoring-inntökum. Enginn lykill í vafra, ný áskrift, dependency eða almenn gagnaveituumgjörð.

Engin ný API-beiðni er heimiluð með lýsingunni einni. Við samþykkta innleiðingu verði kalla-/gagnasókn fyrir samþykktu punktana skilgreind; gömlu rannsóknarmerkin og kvótarnir eru ekki endurstillt. Tímaval á þegar sóttum gögnum krefst ekki nýs kalls fyrir hverja klukkustund.

## Óvissa og vöntun í viðmóti

Stuttur texti við samanburð: „Veður fyrir valda punkta. Gögnin staðfesta ekki snjófæri eða aðkomu.“ Skyggni fær skýringuna „Skyggni segir ekki eitt og sér til um skil í snjó“.

- Vantar gildi: sýna „Gögn vantar“, ekki 0. Línurit rýfur línu yfir gagnagat; ekki fylla eða tengja yfir það.
- Annar punktur bregst: hinn má áfram sýna sín gögn, en ekki birta niðurstöðu samanburðar eða merkja bilaða punktinn betri.
- Veðurgögn A/B hafa ekki sama tíma: sýna vöntun fyrir þann tíma, ekki bera saman mismunandi klukkustundir sem jafngildar.
- Varðveitt gömul sýningargögn: merkja raunverulega dagsetningu og „Eldri gögn“, ekki stilla klukkuna til að láta þau líta út sem núverandi spá. Engin slík raw-svör eru til úr samþykktu FB-07-prófuninni; aðeins teljarar/hash og hreinsuð lýsigögn voru varðveitt.

## Utan fyrstu útgáfu

Sjálfvirkir Fresh Snow/Melt-Freeze/SCI/Wind Impact vísar, bestu-svæði röðun, snjófæris-/öryggisskor, GO/NO-GO ferðaráðlegging, leiðsögn, ferlabirting, svæðismörk sem akstursheimild, losunarpinnar, færðar-/snjóflóðasamþætting, myndavélabirting, nýjar veðurveitur, landsþekja, greiðslur og opinber dreifing.

Vettvangssannprófun snjófærisvísa verður ekki blocker fyrir þetta afmarkaða hráveðurflæði, því vísarnir eru ekki innleiddir. Núverandi akstursheimild er ekki metin með punktaspá.

## Hvenær er afmarkaða frumgerðin tilbúin?

1. Eigandi hefur samþykkt þetta minnkaða umfang og punktana tvo; innleiðingarprompt hefur farið í venjulegt review.
2. Hægt er að opna innri frumgerð með skráðum tengli, sjá kort, velja tvo ólíka punkta og sama spátíma.
3. Veðurspjöld, hitaferill og úrkomutafla sýna raunveruleg gögn með réttum einingum, tímum og heimild. Aldrei sama tilbúna svarið fyrir tvo staði.
4. Liðinn tími og framtíð eru aðgreind, gagnagöt heiðarleg og engin snjófæris-/öryggisniðurstaða mynduð.
5. Flæðið virkar í síma/tölvu á IS/EN. Markviss próf ná til A/B-vals, sameiginlegs tíma, gagnavöntunar, hlutabilunar og tíma-/einingaframsetningar. Við innleiðingu standast lint, build og viðeigandi próf; engin óskyld fullprófunarútvíkkun.
6. Núverandi Winter Route, forsíða og réttindi eru óskert. Stuttar sýningarleiðbeiningar skrá gögn/takmarkanir og eigandi samþykkir sýningu.

Þetta er tillaga að samþykkisviðmiðum fyrir minni áfanga #507, ekki fullyrðing um að frumgerðin eða prófin séu þegar til.

## Heimildagrunnur og næsta ákvörðun

Byggt á [Drive-endurlestri](drive-evidence-recheck.md), [innri Fjallabaksdrögum](fjallabak-draft-for-jon.md), fyrirliggjandi Drive-gagnasamningi v0.1, [punktavörpun](fb-reference-mapping/result-review.md) og [customer-lokamati](customer-grid-check/result-review-diagnostic.md). [#507](https://github.com/robertmarvin72/icelandic-weather/issues/507) lesinn 2026-12-13 til samræmingar; hann er ekki breytingaheimild.

**Næst:** eigandi getur samþykkt þessa afmörkun sem grunn að prompti fyrir #507. Fyrsta framkvæmdarskref þar yrði staðbundin punktagátt úr afhentum gögnum og gagnaleiðarathugun, áður en viðmótið er tengt. Engin ástæða til nýs almenns samráðs við Jón á þessu stigi.

#484 helst PARTIAL; ekkert GitHub-/Drive-skrif, veðurkall, ný punktavörpun eða kóðainnleiðing var gert við þessa lýsingu. #507 er áfram óheimilað þar til eigandi samþykkir innleiðingarumfang.
