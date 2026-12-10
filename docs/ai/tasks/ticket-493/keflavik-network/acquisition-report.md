# #493 — Keflavík: afmörkuð tengigagnaöflun

**Síðari staða:** eigandi samþykkti framkvæmdarpakkann („Samþykkt, haltu áfram með innleiðingu Keflavíkur.“). Innleiðing og eigin lokaúttekt lokið; sjá [cc-report.md](cc-report.md) og [result-review.md](result-review.md). Textinn hér fyrir neðan varðveitir afhendingu gagnaöflunar fyrir þá heimild.

2026-12-10 · **Gagnaöflun lokið. Tillaga fundin, runtime-heimild fyrir nýju samskeyti/stefnu bíður.** Codex/Ripley, bein heimild eiganda: „Já, heimilt. Haltu áfram með þessa afmörkuðu gagnaöflun.“ Ekki óháð Jonesy-review. #493 opið.

## Niðurstaða

Stutt gagnatillaga liggur nú fyrir: **Keflavík→Hafnarfjarðarpunktur 37,618 km og Hafnarfjarðarpunktur→Keflavík 38,175 km**. Kópavogspör eru um41,854/41,852km. Hún fer ekki19km krók um Kópavog til að ná Hafnarfjarðarpunktinum, notar ekki3,6805m bilið3096→10300 og teiknar ekki12,6565m tengingu yfir miðdeili. Engin ný role3/4-aðrein er notuð í þessari tillögu.

Fyrri19km-krókniðurstaðan var skilyrt við of grófa stafræna framstefnuforsendu á öllum6/7-línum. Gögnin sýna að10288 er teiknaður frá suðri til norðurs. Stutta tillagan notar hann frá norðri til suðurs, þ.e. **öfugt við stafræna geómetríu þessa tiltekna kafla**. Þetta er afmörkuð tillaga að MVP-stefnu, ekki staðfest lögleg akstursheimild eða uppfletting á einnarstefnu-umferðarskilti. Almenn6/7-forward-regla sem eigandi samþykkti er ekki næg til þess; undanþáguna þarf að heimila sérstaklega.

## Tvö atriði sem þarf að heimila fyrir runtime

1. **10288 reverse**, eingöngu þessi stutti suðurkafli Hafnarfjarðarvegar að Reykjanesbraut. Önnur ný6/7-lína helst forward.10288START og10300START eru bókstaflega sama native source-hnit, svo rétt átt leiðir áfram á suðurakbrautina til Keflavíkur.
2. **Eitt29,446543m samskeyti** frá10285END (sami native hnútur og10286-hringtorgsv2) til10288END. Hnit: `(356541.08,400353.8)`→`(356542.33,400324.38)`, EPSG:3057. Aðeins í suðurátt frá hringtorgi að10288. Engin önnur ný bil eru heimiluð eða falin með þessu. Gögnin innihalda ekki línuna milli endanna: hún yrði skráð/merkt áætluð tenging, ekki uppspunnin source-lína.

Fyrir Hafnarfjörð→Keflavík er keðjan10287 → fyrra eigandaheimilaða34,193m samskeytið að2810START/10286-hringnum → framstefna10286 → fyrirhugað29,447m samskeyti →10288reverse →10300forward → suðurakbraut41 til Keflavíkur. Fyrri34,193m heimild er endurnýtt, ekki víkkuð. Kópavogspör endurnýta einnig fyrra16,952m samskeytið2910↔2810. Engin ný brú yfir miðdeili.

## Sótt gögn

Öll köll eru HTTPS GET án auth/cookies til sömu Vegagerðar-WFS. Engin ný dependency eða veita í appinu. Hámark hvers svars8MiB, socket-timeout20s; maxFeatures2000. Svör geymd án yfirskriftar; URL/bæti/SHA-256 í `acquisition/manifest.json`.

| Úrtak | Fjöldi | Tilgangur |
|---|---:|---|
| faerdferlar2017_1, tier-1, native EPSG:3057, BBOX350000/396000/365000/408000 |193| Nákvæmari gögn fyrir höfuðborgarenda tengingarinnar |
| vegakerfi_ist120_2024_1, afmörkuð Hafnarfjarðar-BBOX |44| Athuga aðra framsetningu vegamóta og stefnu-reiti |
| sgs_vegir, sama litla BBOX |15| Vegaskrá, kaflaheiti og geometry-samanburður |
| umferdinferlar2022_1, tier-1, sama litla BBOX |49| Samanburður við nýrra umferðarlínulag |

GetCapabilities og þrjú DescribeFeatureType-köll voru einnig varðveitt: **8 heppnuð köll,507646bæti alls**. Upphaflegt sandbox-kall fékk DNS-villu áður en gögn bárust; sækjandi var síðan keyrður utan sandbox samkvæmt heimilaðri gagnaöflun. Ekkert TLS-öryggi lækkað.

Vegaskrá/IST120 hafa miðlínuframsetningu við vegamótin, um6,188m frá núverandi valda Hafnarfjarðar-sourcepunkti. Þau voru **ekki** notuð sem nýr alias, snöppun eða færsla á staðarpunkti. Reitir AKSTURSSTEFNA/STEFNA í öðrum framsetningum veita ekki einir staðfesta stafræna akstursstefnu10288; engin óstaðfest kóðatúlkun sett í runtime.

## Sannprófun og takmörk

- Öll varðveitt hash/bætalengd stemma. FeatureCollection, native CRS og heildarfjöldi yfirfarin; engin svör truncuð við2000-feature hámark. Sjá `evidence/acquisition-verification.json`.
- `native-chain-probe.mjs/json` sýnir að nýju gögnin ein og sér loka ekki heimleið með fyrri heimildum. Þau fundu ekki sjálfkrafa nýja samþykkta leið.
- `short-connection-proposal.mjs/json` reiknar bæði Hafnarfjarðar- og Kópavogspör með nákvæmlega skilgreindum tveimur **óheimiluðum** tillöguatriðum hér að ofan. Engin nýrole3/4 á leiðunum; aðeins eitt nýtt gap. Bókstafleg10300/10288-samsvörun og10285END á10286-hringnum staðfest sérstaklega.
- Native punktasamsvörun notar sömu5mm mörk og núverandi source-samanburður; það heimilar ekki metra-snöppun. Fyrri samþykktu Keflavíkurhnit haldast.
- Þetta sannar mælda gagnakeðju undir skýrt merktum MVP-forsendum. Löglegur akstursaðgangur er áfram UNVERIFIED. Engin production-/raunaksturs-/UI-prófun eða full app-prófasvíta í þessari gagnalotu.

## Afhending

Enginn appkóði, staðalisti eða selection hefur verið breytt í þessari gagnalotu; engin commit/push/deploy/GitHub-aðgerð. Samþykkt Keflavíkuraðkoma og fyrri stefnuheimild eru varðveitt. Ekki þarf fleiri gagnaköll til að leggja þessa afmörkuðu tillögu fyrir eiganda. Eftir heimild fyrir ofangreindum tveimur atriðum má útbúa endanlegt execution prompt og innleiða106áttir við53fyrri almenna staði með viðeigandi focused prófunum. Ekki hefja nýja rannsóknar-/review-lykkju án nýrrar raunverulegrar hindrunar.
