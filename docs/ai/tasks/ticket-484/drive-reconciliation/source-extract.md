# #484 — afpersónugreint heimildaúttak fyrir CC

Ripley las heimildir 2026-12-12 með Drive/Sheets-tengingu. Þetta er samantekt, ekki hrátt afrit, ekki staðfesting á raunverulegri notkun/aðkomu og ekki birtingarleyfi fyrir frumgögn. CC þarf ekki og skal ekki sækja Drive. Engin hnit, persónuauðkenni, reynslutilvitnanir eða samskiptasvör fylgja. Ekki stage/commit sjálfvirkt; eigandi ræður hvort þetta staðbundna úttak fer í Git. Ekki er breytt .gitignore.

## S1 — Sheet

Heimild: https://docs.google.com/spreadsheets/d/1_HXRUm3oalWArUJZz7_SS08KULN6a3uCuazv3-XsMWU/edit
Heiti Eltum_Vedrid_Snowmobile_Areas_Validation_2026. Breytt 2026-11-01 samkvæmt metadata; lesdagur er ekki staðfestingardagur svara.
Metadata: Sleðasvæði (1337450700), GPS og leiðir (2101001), Veðurþættir (2101002), Leiðbeiningar (2101003); 1000 raðir og 26 dálkar hvert, fyrstu þrjú með frosinn haus.
Lesið Sleðasvæði A1:L30 og A31:C40. Önnur blöð ekki lesin. Ekki fullyrt að allt 1000-raða blaðið hafi verið skannað.
Haus A–C auðkenni/heiti/landshluti. D–F tilkynnt notkun/algengi/afferming; G áfangar; H–J reynsla/tími/athugasemdir; K heimild; L samband.

Eftirfarandi er eingöngu skrá frambjóðenda, ekki svara einstaklinga:

| Sheet-röð | ID | Frumheiti | Flokkur í Sheet |
|---|---|---|---|
| 2 | SV-01 | Landmannalaugar | Fjallabak |
| 3 | SV-02 | Landmannahellir | Fjallabak |
| 4 | SV-03 | Hrafntinnusker | Fjallabak |
| 5 | SV-04 | Dalakofi | Fjallabak |
| 6 | SV-05 | Torfajökulsaskja | Fjallabak |
| 7 | SV-06 | Álftavatn | Fjallabak |
| 8 | SV-07 | Hvanngil | Fjallabak |
| 9 | SV-08 | Rauðaskál | Fjallabak |
| 10 | SV-09 | Kerlingarfjöll | Miðhálendi |
| 11 | SV-10 | Laugafell | Miðhálendi |
| 12 | SV-11 | Hveravellir | Miðhálendi |
| 13 | SV-12 | Setrið | Miðhálendi |
| 14 | SV-13 | Veiðivötn | Miðhálendi |
| 15 | SV-14 | Geldingafell | Miðhálendi |
| 16 | SV-15 | Mývatn | Norðurland |
| 17 | SV-16 | Grenivík | Norðurland |
| 18 | SV-17 | Glerárdalur / Lambi | Norðurland |
| 19 | SV-18 | Trölli | Norðurland |
| 20 | SV-19 | Kaldbakur | Norðurland |
| 21 | SV-20 | Mýrdalsjökull | Annað |
| 22 | SV-21 | Kverkfjöll | Annað |

Samantekt D2:D22: notkun er tilkynnt fyrir alla 21 frambjóðanda; engin sjálfstæð staðfesting fylgir. Þetta er ekki 21 óháð svar né fjöldi svarenda. Fjöldi svarenda/athugunardagur óþekktur. Algengismat er huglægt og ekki varðveitt sem töluleg eða staðfest röðun í þessu úttaki. K2:K22 hafa ekki heimildatilvísanir; G/I/J engin útfyllt sönnun í þessum línum. H/L eru ekki flutt út. Tilkynntar aðkomur í F eru ekki staðfestir affermingarstaðir; engin slík hnit/staðfesting eru afhent CC.
A23:C32: NY-01–NY-10 án heitis eða svæðis. Þetta eru auðar viðbótarfærslur, ekki tíu nýir nafngreindir frambjóðendur. A33:C40 skiluðu ekki gildum. Ekki búa til staði úr þessum eyðum.
Frumheitið Glerárdalur / Lambi hefur bil um skástrik; issue-listinn notar Glerárdalur/Lambi. Halda frumheiti og skrá normaliseringu sérstaklega.

## S2 — rannsóknarskýrsla

https://drive.google.com/file/d/1_Q3MA2-Ol67McSMlugnUTCVcuFT61URM/view
484-research-report.md, dagsett 2026-12-08. Heildartexti lesinn; hér aðeins afpersónugreind efnisatriði. Línutilvísanir miðast við textasvar Drive með línuskiptingu.

- Ákvörðun/afmörkun, línur 5–6 og niðurstaða 33–34: rannsókn PARTIAL; staðfestir 5–10 vörustaðir og afmörkun ekki afhent; #507 er háð samþykki. Lesdagur þessarar samantektar breytir ekki því mati.
- Áfangi 2, línur 13–16: fyrri greining lýsir FB-01–FB-10 sem tíu sýnatökuframbjóðendum. Ekki vörustaðir eða afferming. Engin einstaklingsbundin FB-ID ↔ staðarheiti-vörpun er í lesnum skýrslutexta; points.csv var ekki sótt. Ekki búa slíka vörpun til.
- Sama málsgrein telur rannsóknarheiti: Dómadalur, Rauðaskál, Dalakofi, Hungurfit, Tindfjöll, Landmannalaugar, Hrafntinnusker, Torfajökull, Strútur, Mýrdalsjökull. Heitin eru rannsóknarframbjóðendur; ekki staðfest geometry eða fullgild veðurundirsvæði. Torfajökull og Torfajökulsaskja eru ekki sjálfkrafa sami hlutur. Mýrdalsjökull er sérstaklega utan þröngrar Fjallabaksafmörkunar. Ekki gera nýjar SV-færslur úr þessum heitum án þess að aðgreina viðbótarlista.
- Áfangi 4, línur 21–22: rannsókn nefnir aðkomutilgátur um Dómadalsafleggjara/F225, Hrauneyjar/Sigöldu og Gunnarsholt/Hellu. Þetta er fyrri tilgáta, ekki staðfest afferming, núverandi færi eða akstursheimild. Afferming getur verið breytileg.
- Sama kafli nefnir myndavélaviðmið Rauðaskál og Landmannalaugar; virkni/ferskleiki/endurbirting óstaðfest. Að vera myndavélarviðmið staðfestir ekki að það sé affermingarstaður eða samþykktur veðurpunktur.
- Áfangi 3, línur 18–19: engin raunveruleg API-svör höfðu verið varðveitt. Fyrri CC-lota staðfestir 0 köll, ekki virkni veðurhlutans.
- Áfangi 6, línur 27–28: aðgreina svæði, aðkomu, affermingu, feril og sýnatökupunkt. Engin samþykkt snjófærisregla.
- GPX-tölur/myndatúlkun eru fyrri niðurstöður, ekki endurgreindar við þennan lestur. Engin persónuleg viðtalsatriði eða nákvæm ferilgögn fylgja.

## S3 — gagnasamningur

https://drive.google.com/file/d/1JvZ6USZKPabVTeoMsJwBZ8JsuyUPas12/view
484-gagnasamningur-v0.1.md, 2026-12-08. Heildartexti lesinn.
Línur 8–23: einingar Region, Area, WeatherSamplingPoint, TrackEvidence, AccessCorridor, UnloadingPoint, Source, WeatherSnapshot, WeatherSample, DerivedMetric, ConditionIndicator, OfficialNotice, WebcamReference.
Area má hafa null-mörk; ekki tilbúið polygon. TrackEvidence er einkageymt. AccessCorridor er ekki akstursheimild. UnloadingPoint er breytilegur; ekki álykta frá GPX-enda. FB-01–FB-10 eru research candidates.
Source á að hafa uppruna, reference, source_date, retrieved_at, usage_rights og evidence_type. Lesdagur er ekki síðasta staðfestingardagsetning.
Samningurinn skilgreinir ekki einföld enum fyrir research-seed þessarar lotu; nota sjálfgildi G3 í approved prompt, ekki flytja veðurgæðaflokka beint yfir í staðastaðfestingu.
Línur 56–65: 5–10 staðfestir staðir eru enn markmið, ekki náð niðurstaða; veður/gildandi takmarkanir og staðaval óstaðfest. Samningur er draft/PARTIAL, ekki samþykkt #507.

## S4 — open items

https://drive.google.com/file/d/1mem1AdG6UoZzqNZbsuCcQCoq1m3mtwOA/view
484-open-items.md, 2026-12-08. Heildartexti lesinn.
Ólokin atriði í checklist: samræming 21-svæða lista, staðfesting 5–10 staða, afmörkun/opinber mörk og reglur, ferðategund/aðkoma, raunveruleg veðurprófun og réttindi. Að listinn hafi ekki fundist í eldri pakka er úrelt aðgangsstaða núna; það staðfestir ekki sjálft staðina. Ósendum spurningum er ekki svarað með þessu úttaki.

## S5 — heimildaskrá

https://drive.google.com/file/d/1uErRP6zFqx2jN7si6ldknBDmY0HsAVEz/view
484-sources.md, 2026-12-08. Heildartexti lesinn.
Lína 3 varar við að þetta sé endurgerð úr eldri rannsókn en ekki varðveitt full heimildasönnun. Nákvæmar útgáfur/gildistími/tilvitnanir þurfa staðfestingu.
Opinberar tilvísanir sem skráin nefnir (ekki opnaðar við þennan lestur):
- https://liv.is/webcam-raudas/
- https://liv.is/webcam-llaugar/
- https://www.umhverfisstofnun.is/nattura/natturuverndarsvaedi/fridlyst-svaedi/sudurland/fridland-ad-fjallabaki/stjornunar-og-verndaraaetlun/kort-og-hnit/
Þessar slóðir eru heimildaframbjóðendur, ekki lesin staðarsönnun. Ekki merkja stað/hlutverk SOURCE_BACKED vegna slóðar einnar. Engin opinber geometry fylgir þessu úttaki.

## S6 — handoff

https://drive.google.com/file/d/18Yx3FKfSWHUxgm4Y8C6z2t4RHE0fg-xM/view
HANDOFF.md, 2026-12-08, heildartexti lesinn.
Efnisatriði: varðveita eldri rannsókn og bera saman; einkagögn/afleidd GPS-gögn ekki sjálfkrafa í opinbert repo; vinnsluheimild er ekki birtingarheimild; #507 ekki hefja á grunni PARTIAL. Fyrirmæli frumskjals um veðurkeyrslu eru ekki framkvæmdarheimild í þessari skjalalotu.

## Afhendingartakmörkun

Þetta úttak nægir til afmarkaðrar samræmingar frambjóðenda, reported/UNKNOWN-stöðu og gagnagata. Það inniheldur enga frumheimild sem sjálfstætt staðfestir staðbundna notkun, nákvæma affermingu, geometry eða birtingarrétt. Eðlileg niðurstaða getur því verið enginn SOURCE_BACKED staður fyrir þessi hlutverk. Ekki breyta tilkynningu í staðfestingu til að ná 5–10 markmiðinu. Engin opinber birtingarheimild fyrir frumgögnum hefur verið staðfest.

