# #511 — heimildartexti og repository-sýnileiki

Ripley staðfesti read-only með GitHub-tengi 2026-12-14.

- Repository: `robertmarvin72/icelandic-weather`, **visibility: public**. Tracked skrár eru opinberar; api/_lib er ekki einkageymsla fyrir hnit gagnvart lesendum repository.
- Miði: https://github.com/robertmarvin72/icelandic-weather/issues/511
- Heiti: Snowmobile Advisor: Birta óauglýsta Fjallabaksfrumgerð á production
- Staða open; updated_at 2026-12-14T11:15:20Z; engin ummæli við lestur.

## Viðeigandi orðrétt heimildartexti miðans

> Gera núverandi rannsóknarfrumgerð #507 aðgengilega á https://www.eltumvedrid.is/research/fjallabak fyrir beina deilingu og sýningu á fundi LÍV 7. janúar 2027. Eigandi hefur samþykkt opinberan aðgang án innskráningar. Þetta breytir fyrri DEV-only birtingarafmörkun #507, en ekki rannsóknar- eða öryggisforsendum.

> Útfæra afmarkaða production-gagnasókn á bakenda með samþykktum Open-Meteo customer-aðgangi og gildandi gagnasamningi #484/#507. Ekki afhjúpa dev-miðlag, API-lykla, einkamanifest eða hrá GPS-gögn. Aðeins sérstaklega samþykkt opinber veðursýnatökugögn mega fara til clients; opinber aðgangsheimild jafngildir ekki heimild til birtingar GPS-frumgagna eða óstaðfestra einkahnita. Ef nauðsynleg birtingarheimild eða gögn vantar, skrá hindrun fyrir eiganda.

> Production-birting eftir hefðbundið samþykki eiganda.

## Önnur umfangsatriði miðans (samantekt)

Bein slóð/refresh/sími, enginn navigation/sitemap-tengill, route-specific noindex. Server afmarkar punkta/breytur, takmarkar beiðnir og nýtir cache; enginn almennur proxy eða public-provider fallback. Halda IS/EN, rannsóknarmerkingum, UNKNOWN/PARTIAL og fyrirvörum; engin ný öryggis-/akstursfullyrðing. Raun-production-gögn og leyndarmálamörk þarf að staðfesta síðar, ásamt prófum/lint/build og hefðbundnu review.

Þetta afrit staðfestir ekki sjálft birtingarheimild fyrir nákvæmum FB-07/08-hnitum. Engin hnit, GPS-frumgögn eða lyklar afrituð hingað.
