# #493 — lokayfirferð, 10. desember 2026

Ripley/Codex. Yfirferð á commit `cab39983a88262cef1a87f927051dc81e2475fbb` og nýjustu útgáfu [#493](https://github.com/robertmarvin72/icelandic-weather/issues/493), með 56-staða landsumfangi og 100 km viðbót. Engin ný innleiðing eða útvíkkun umfangs.

**Tæknileg niðurstaða: PASS fyrir afhent MVP. Lokun miðans bíður grænnar heildar-CI-keyrslu og lokaákvörðunar eiganda.** Ekki er fullyrt að öll vegakerfisafbrigði, samfelld veðurþekja eða staðfest akstursheimild séu afhent. Eigandi sagði „Vík er kominn. Jonesy sá um það“; það er staðfesting á afhendingu, ekki skráð handprófun eða heimild til GitHub-lokunar.

## Kröfur og sönnun

| Krafa | Niðurstaða / sönnun |
|---|---|
| Innviðir yfirfarnir og tengingar skráðar | Upphafleg infrastructure-audit og svæðisskýrslur varðveittar; núgildandi staða í [þekjuskrá](../national-place-coverage.md). Eldri rannsóknarniðurstaða er saga, ekki núverandi vörustaða. |
| Allir 56 eigandastaðir í sameiginlegu vali | Allir 56 + Flókalundur: 57 almennir staðir, 3192/3192 áttir. Frontend/backend parity og staðalisti endurprófuð hér. Þetta er stuðningsflokkun; samsetningar eru sannreyndar í svæðisprófum og matrix/regression-gögnum, ekki með 3192 lifandi veituköllum. |
| Leit, víxlun, sami staður, sími/lyklaborð | Fyrri UI-próf og IS360/EN1280 Chromium-gögn Víkurlotu: leit, víxlun, same-place án API og ekkert lárétt flæði. Fyrri focus-/lyklaborðspróf varðveitt. Þessi lokayfirferð endurkeyrði ekki vafraprófin. |
| Stysta sjálfgefin; lengri leið mest 100 km umfram | Ring-options og Víkurpróf endurkeyrð; lengri leið ekki boðin Reykjavík–Selfoss, global minimum notað fyrir fjölkosta leiðir, heiti eftir millistöðum. Víxluð átt notar eigin lengd. Eldri útilokaður kostur er ekki sýndur sem önnur leið með sama auðkenni. |
| Rétt röð og aðeins valin leið | Raunverulegir geometry/data handlers, punktar á geometry, IdButur-tenging, auðkenni/cache í báðar áttir og race-varnir í fyrirliggjandi prófum. Víkurpróf endurkeyrð hér; fyrri 5990-regression er sönnun Jonesy, ekki endurkeyrð hér. |
| Lokanir og gagnaskortur | Fyrri próf með hermdum lokunum sýna þær án sjálfvirkrar hjáleiðar. Óþekkt/úrelt/misfarin sókn og punktabil haldast sýnileg. Lokunarprófun er ekki fullyrðing um raunverulega lokun núna. |
| Sameiginlegur spátími, nýjasta færð aðskilin, enginn ETA | Fyrirliggjandi tímasleði/UI-próf; forecastFetch próf endurkeyrð. Valinn tími breytir veðri, ekki nýjustu færð. |
| Lengstu leiðir og gagnasókn | Raunverulegt localhost með upstream PASS í fjórum tilvikum hér að neðan. Ein veðurbeiðni með öllum punktum og tvö færðarfeed á köldu route-cache; cache endurnýtt. Engin endursókn per veðurpunkt; ekki ný úttekt á billable veitueiningum. |
| Eldri leiðir | `raudavatn-vik` routeId/API haldið óbreyttu samkvæmt Víkurprófum/skýrslu; Frá/Til notar samþykktan Víkurpunkt. winterRouteRoutes próf endurkeyrð hér. Gamli fastleiðarendinn er 610–629 m austar og er vísvitandi aðgreindur. |

## Sjálfstæð sannprófun í þessari yfirferð

`npx vitest run src/pages/winterRoutePairParity.test.js src/lib/winterRoutePlaces.test.js src/lib/winterRouteRoutes.test.js api/_lib/winterRoute/ringOptionsRoute.test.js api/_lib/winterRoute/forecastFetch.test.js api/_lib/winterRoute/vikNetworkRoute.test.js --maxWorkers=2`: **217/217 próf í 6/6 skrám PASS**, 61,79 s. Sjá focused.log. Engin coverage eða ný fullsvíta keyrð samhliða hosted CI.

`local-check.mjs` notaði núverandi localhost:5173, raunverulega handlers og upstream, án stubbunar. Allar geometry/data beiðnir HTTP 200, forecast.available og roadMeta.available true:

| Leið | Lengd samkvæmt geometry | Veðurpunktar |
|---|---:|---:|
| Reykjavík (Rauðavatn) → Vík | 172,918 km | 6 |
| Vík → Reykjavík (Rauðavatn) | 172,995 km | 6 |
| Bolungarvík → Djúpivogur, skráður lengsti kostur | 1015,082 km | 22 |
| Djúpivogur → Bíldudalur, skráður mesti punktafjöldi | 962,845 km | 33 |

Sjá [local-results.json](local-results.json). Lengsti kostur og mesti punktafjöldi fundust með lestri 6168 retained matrix-raða sem geyma bæði lengthM og pointIds; valdir kostir síðan sannreyndir á núverandi localhost. Þetta er skráð mælt hámark, ekki ný runtime-vörn eða loforð um allar framtíðarleiðir. Runtime er afmarkað við skilgreint staða-/leiðanet; engin frjáls heimilisfangaleit eða óendanlegur punktalisti. Allur hringur með sama upphafi/enda er ekki nýtt flæði: same-place gefur skilaboð samkvæmt kröfu miðans.

Fyrri lint/build exit 0 í Víkurlotu og focused 571-prófa CI-endurprófun standa í tilheyrandi skýrslum. Dalvíkur-/Ólafsfjarðar-timeout lagfæringar eru í cab39983, eingöngu prófaskipting. Hosted CI run **48625086661** var enn `in_progress` við yfirferð. Ekki telja eldri rauða Grindavíkurkeyrslu eða enn ólokna keyrslu græna.

## Þekkt mörk og lokun

- Gisin punktspá: stærsta áður skráða netbil um 301,626 km á norðausturleið, ekki aðeins 158,822 km hámark nýrra Víkurleiða. Göt eru sýnd; þetta er ekki samfelld veðurþekja. Frekari punktar eru sérstök þekjuvinna.
- Þorlákshöfn um 38/Hveragerði, Flúðir um suðurveg 30, Laugarvatn um 37/35/Selfoss. Aðrar aðkomur og almenn leit um allt vegakerfið eru ekki afhentar.
- Áður eigandaheimiluð mæld tengibil og ályktuð MVP-rampastefna standa skráð. DrivingAccess UNVERIFIED; hvorki geometry né græn veðursókn staðfestir opinn/löglegan/öruggan akstur.
- Planarlengdir eru ekki aksturstími. Engar ferjur, ETA, sjálfvirkar hjáleiðir eða öryggisráðleggingar bætast við.
- Staðfest localhost er ekki production-prófun. Veitukostnaður og ný þjónusta voru ekki tekin í nýja rannsókn.

Engin ný kóðahindrun fannst fyrir þetta MVP. Fyrir lokun: staðfesta niðurstöðu heildar-CI á cab39983 eða nýrra commit, eigandi samþykkir lokaafhendingu og gefur sérstaka lokunarheimild eftir push. #493 er áfram opið; engin stage/commit/push/deploy eða GitHub-skrifun framkvæmd hér. Product-skjöl á Drive eru sér skjalalota samkvæmt fyrri ákvörðun, ekki sjálfvirk útvíkkun þessarar yfirferðar.
