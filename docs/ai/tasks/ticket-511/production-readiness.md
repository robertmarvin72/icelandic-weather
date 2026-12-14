# #511 — Production-readiness fyrir Fjallabaksfrumgerð

Read-only skjal samkvæmt `approved-prompt-v1.md` (K1–K6). Engin kóða-/app-/veður-/lykil-/Git-aðgerð var framkvæmd til að útbúa þetta skjal — eingöngu lestur á núverandi repo-skrám og á `issue-source.md`/`docs/open-meteo-auth.md`. Staðreyndir (beint úr lesnum skrám) og tillögur (mitt mat, krefjast eigandaákvörðunar) eru auðkenndar sérstaklega í hverjum kafla.

---

## 1. Heimildarstaða fyrir birtingu nákvæmra FB-07/FB-08-hnita (K1)

**Staðreynd:** `issue-source.md` (Ripley, lesið beint úr GitHub 2026-12-14) hefur orðréttan texta úr miða #511. Hann samþykkir **opinberan aðgang án innskráningar** að síðunni og krefst þess að "aðeins sérstaklega samþykkt opinber veðursýnatökugögn mega fara til clients; opinber aðgangsheimild jafngildir **ekki** heimild til birtingar GPS-frumgagna eða óstaðfestra einkahnita." Miðinn sjálfur skráir því beinlínis að aðgangsheimild ≠ hnitaheimild.

**Staðreynd:** Ég leitaði kerfisbundið í `docs/ai/tasks/ticket-507/**` og `docs/ai/tasks/ticket-484/**` (allar `.md`-skrár sem nefna FB-07/FB-08) að orðalagi sem heimilar **opinbera birtingu** nákvæmra hnita. Niðurstaða: **engin slík heimild fannst í repo.** Allt orðalag sem fannst (`approved-prompt-v1.md`, `prompt-review.md`, `point-selection.md`, `demo-guide.md`, `cc-report*.md`, `result-review*.md` fyrir #507) afmarkar FB-07/FB-08 sem **innri rannsóknarframbjóðendur** fyrir DEV-only frumgerð — "innri frumgerð", "rannsóknarbasis", "ekki staðfesta landfræðilega/vörulega staðatengingu" — aldrei sem samþykki fyrir opinberri birtingu. Ég ályktaði ekki heimild af FB-auðkennunum sjálfum, af "innri demo-heimild" né af því að punktarnir voru valdir í #484/#507, í samræmi við K1.
Ég las ekki sjálfan texta #511 beint (ekkert GitHub-tengi í þessari CC-keyrslu) — það sem vísað er til að ofan er `issue-source.md`, sem Ripley þegar lagði fram **áður** en þessi lota hófst, svo "ekki lesið" á ekki við hér.

**Staðreynd (Ripley, `issue-source.md`):** `robertmarvin72/icelandic-weather` er **public** repository. Skráin skráir að tracked hnitaskrá í slíku repo jafngildi opinberri birtingu.
**Staðreynd (þessi lota, viðbót):** Núverandi tveggja-punkta manifest (`id,lat,lon,ele` fyrir FB-07/FB-08) er vistað í `.local-artifacts/ticket-507/points-manifest.json`, sem er **git-hunsað** (`.gitignore` lína 19, staðfest með `git check-ignore -v`) — **ekki tracked**, og `git log --all` á þá slóð skilar engu. Hnitin eru því **ekki** birt opinberlega í dag þrátt fyrir að repo sé public; public-visibility-staðreyndin lýsir áhættu ef hnit væru síðar sett í **tracked** skrá (t.d. valkostur (a) hér að neðan), ekki núverandi stöðu.

**Ályktun:** Skýr, sérstök heimild fyrir opinberri birtingu *nákvæmra* FB-07/FB-08-sýnatökuhnita **fannst ekki í repo**. Miðinn sjálfur útilokar að aðgangsheimildin ein nægi. Ákvörðunin um hvort slík heimild sé til (t.d. munnlega frá Jóni, eða eigandi metur núverandi gögn nægjanleg) er eigandans, ekki CC/Ripley að finna — sjá ákvörðunarlið í kafla 7.

---

## 2. Þrír valkostir fyrir hnit, og hvar þau væru geymd í production (K2)

Allir þrír krefjast samt eigandasamþykkis — munurinn er hvað nákvæmlega yrði samþykkt og hversu viðkvæmt það er.

### (a) Skýr heimild eiganda/Jóns fyrir nákvæmum FB-07/FB-08-hnitum
Nota nákvæmu rannsóknarhnitin óbreytt, bæði fyrir veðurkallið og fyrir það sem birtist á kortinu.
- **Geymsla í production:** nákvæm hnit í `api/_lib/fjallabakResearch/points.js` (eða sambærilegt) — **tracked skrá**. Þar sem repo er public (kafli 1) jafngildir þetta **beinni opinberri birtingu** nákvæmra hnita, ekki bara "aðgengileg clientum" — hver sem skoðar repo-ið sér hnitin í frumkóðanum, óháð því hvort einhver heimsækir síðuna.
- Valkostur: Vercel-umhverfisbreyta **án** `VITE_`-forskeytis (t.d. `FJALLABAK_POINT_FB07_LAT` o.s.frv.) — ekki í tracked skrá, en krefst **nýrrar deployment** til að taka gildi (sama regla og `OPEN_METEO_API_KEY`, `docs/open-meteo-auth.md`), og er klaufalegt fyrir aðeins tvo fasta punkta (4–6 breytur). Þessi leið felur hnitin fyrir repo-lesendum en ekki fyrir neinum sem fær veðursvarið (kafli 3).
- `server_data/**` **er ekki valkostur** — `functions.includeFiles` í `vercel.json` setur allt `server_data/**` inn í **hverja** `api/**/*.js` fall-pakkningu (staðfest í `vercel.json`); það er dreifingarþáttur fyrir *allar* API-föll, ekki einkageymsla fyrir þessa tvo punkta, og breytir engu um að svarið til client er það sem í raun afhjúpar hnitin.

### (b) Tveir punktar úr opinberri heimild með endurnotkunarleyfi
Skipta FB-07/FB-08 út fyrir tvo punkta sem þegar hafa opinbera, endurnotanlega heimild (t.d. opinber GPS-punktur/skáli með birtum hnitum frá viðeigandi aðila), **án** þess að endurnefna þá hljóðlega sem FB-07/FB-08 (orðalag miðans/prompts).
- **Geymsla:** sama og (a) hvað varðar tækni — tracked skrá eða umhverfisbreyta — en efnislega áhættulaust að birta því heimildin er þegar opinber og endurnotanleg. Ekkert hrátt GPX/track/ele færi til client í neinu tilviki.
- Þetta er eina leiðin af þremur sem **ekki** krefst þess að meta hversu "opinbert" nákvæmt rannsóknarhnit má vera — spurningin um heimild er þegar svarað af þriðja aðila.

### (c) Nálguð birtingarhnit (t.d. 2 aukastafir)
Nota nákvæm hnit á server (fyrir veðurkallið) en birta/kort-staðsetja með **ávalningu** (t.d. `lat.toFixed(2)`), merkt sem „áætlað“ í viðmóti.
- **Geymsla:** nákvæm hnit samt sem áður í production á server-hlið — sama (a)-vandamál með tracked-vs-env-breytu fyrir *geymslustaðinn*, en **birta** aðeins ávalaða útgáfu í JSON-svarinu til client/kort.
- **Staðreynd (Jonesy, viðbót í samþykktu prompti):** tveir aukastafir gefa stærðargráðu um **kílómetra** breiddar/lengdar á Íslandi — ekki ákveðna, trausta fjarlægðarvernd eða nafnleynd. Þetta er **nálgun sem krefst eigandaákvörðunar**, ekki staðfest friðhelgisráðstöfun.
- Krefst samt fulls eigandasamþykkis fyrir að birta yfirhöfuð punktastaðsetningu nálægt FB-07/FB-08 — minnkar aðeins nákvæmni þess sem verður opinbert, leysir ekki spurninguna í kafla 1 um hvort birting sé yfirhöfuð heimil. Veðurgildin í töflunni væru áfram fyrir **nákvæma** punktinn, ekki ávalaða kortapunktinn — þarf að orða skýrt í viðmóti svo notandi lesi ekki ávalaða staðsetningu sem "þar sem veðrið var mælt".

**Sameiginlegt öllum þremur:** hrátt GPX/track/`ele` og núverandi einkamanifest (`.local-artifacts/ticket-507/points-manifest.json`) fara aldrei til client í neinni útfærslu — staðfest að client/kort notar í dag aðeins `id`, `lat`, `lon` (sjá kafla 3); `ele` er lesið úr manifestinu en **aldrei notað** í `FjallabakResearch.jsx`/`FjallabakMapInner.jsx`.

---

## 3. Lágmarks production-tengingartillaga — reitir til client (staðreynd + tillaga)

**Staðreynd, lesið úr núverandi kóða:**
- `FjallabakMapInner.jsx` notar aðeins `point.id`, `point.lat`, `point.lon` (staðsetning á korti, merki, smellhandler).
- `FjallabakResearch.jsx`/`useFjallabakResearch.js` nota `point.id` (val/merkingar/FB-08-fyrirvari eftir `id`), aldrei `point.ele`.
- `point.ele` er lesið í `manifest.js`-staðfestingunni en **fer aldrei** í JSON-svarið sem máli skiptir fyrir viðmótið umfram staðfestingu á núverandi dev-manifestformi.

**Tillaga — nákvæmlega þeir reitir sem þyrftu að fara til client í production:**
- `points` svar: `[{ id, lat, lon }, { id, lat, lon }]` — **ekki** `ele`, **ekki** hrátt track/GPX, **ekki** einkamanifestið sjálft sem skrá.
- `weather` svar (óbreytt frá núverandi samningi, sjá `dev/fjallabakResearch/core.js`): `{ anchor, results: [{ id, status, hourly? , coverage? , errorClass? }] }` — 168 UTC-tímar/11 breytur, möskuð gildi, `anchor` sem ISO-tímapunktur. Enginn raw upstream-URL, engin `apikey`, engin host-strengur í svarinu — staðfest að `buildUpstreamUrl`/`apikey` eru aðeins notuð server-side í dag og aldrei skilað til clients.
- Server-geymsla hnitanna ein og sér (t.d. umhverfisbreyta eða einkaskrá sem aldrei er flutt í `src/`) **felur ekki** hnitin sem kortið birtir — um leið og `points`-svarið inniheldur `lat/lon`, eru nákvæm hnit opinber gagnvart hverjum sem skoðar netumferð vafrans, óháð geymsluaðferð á server. Þetta er óháð K1/K2-ákvörðuninni: hvaða valkostur sem er valinn **verður** að senda einhver `lat/lon` (nákvæm eða ávöluð skv. (c)) í `points`-svarinu svo kortið virki.

---

## 4. Cache og beiðnatakmörkun — þrjú lög, tölusett (K3)

### Lag 1 — module-minni (per-instance, ekki dreift)
**Staðreynd (fordæmi lesið beint úr kóða):** `api/_lib/winterRoute/cache.js` (#486/#491) er núverandi mynstur fyrir þetta: `Map` í module-scope, TTL (`FORECAST_TTL_MS = 15 min` fyrir Winter Route), single-flight de-dup fyrir samtímis kallara innan **sama** heita instance, og "max-stale" fallback (`FORECAST_MAX_STALE_MS = 60 min`) sem skilar síðasta þekkta góða gildi ef ný sókn mistekst. Skráin segir sjálf berum orðum: "Deliberately NOT a distributed/shared cache: this lives in one warm serverless function instance's memory only. A cold start starts with nothing cached."
**Tillaga:** sama mynstur fyrir Fjallabak — eitt TTL-bucket-par per punkt (FB-07/FB-08 eða valdir punktar), ekki per-routeId eins og Winter Route því aðeins tveir fastir punktar eru í boði. Tryggir: innan **eins** heits instance, endurteknar beiðnir innan TTL fá ekki nýja upstream-sókn, og samtímis-beiðnir deila einni in-flight sókn.
**Hvað þetta tryggir EKKI:** ekkert þvert á instances/svæði/endurræsingar — næsta kalda instance byrjar tómt. Þetta er **ekki** dreifð vörn, sama takmörkun og `winterRoute/cache.js` lýsir um sjálft sig.

### Lag 2 — Vercel CDN (`s-maxage`)
**Staðreynd (lesið úr Vercel-skjölum sem hluti af þessari lotu):** svar úr Vercel Functions er aðeins CDN-cache-að þegar `Cache-Control`-hausinn inniheldur `s-maxage`, aðferðin er `GET`/`HEAD`, og enginn `no-store`/`private` er til staðar. Cache-ið er **svæðisbundið** ("segmented by region") — ekki eitt heimsvísu cache. `stale-while-revalidate` og `stale-if-error` eru studd fyrirmæli. Villusvör (5xx) eru **ekki** CDN-cache-uð sjálfkrafa. Skjölin **taka ekki fram** hvort cache-lykillinn inniheldur query-strenginn — ég get ekki fullyrt það í hvora átt.
**Tillaga, til að gera þessa óvissu skiptir ekki máli:** hanna endapunktinn þannig að **hvaða query-strengur sem er ógildur** (ids ≠ nákvæmlega leyfðu punktarnir) skili `400` **án nokkurrar upstream-sóknar** — þetta er nú þegar núverandi hegðun í `plugin.js` (`unknown_id` → 400, athugað fyrir `resolveConfirmedAuth`/upstream-kall). Með því að `ids` sé í reynd fast (t.d. alltaf báðir punktar saman, eða hver punktur sér, aldrei notandastýrt frjálst gildi) skiptir ekki máli hvort query-strengurinn er hluti af cache-lyklinum: annaðhvort er það sama gilda samsetning sem CDN-ið endurnýtir óháð því, eða það er ógilt og aldrei nær upstream yfirhöfuð. Villusvör fá `Cache-Control: no-store` (í samræmi við núverandi proxy-venju í `api/forecast.js`, sem notar `no-store` í dag alls staðar) — opinbert `s-maxage`-cache á **velheppnuðu** svari er því meðvituð, afmörkuð undantekning frá núverandi venju, ekki almenn stefnubreyting.

### Lag 3 — reiknuð efri mörk customer-kalla á sólarhring
**Tillaga (reiknidæmi, ekki tryggður kvóti):**
- Forsendur: TTL = 15 mín (sama og Winter Route forecast-TTL, kafli lag 1), 2 fastir punktar, eitt veðurkall per punkt per TTL-glugga per heitt instance.
- Per heitt instance: `2 punktar × (24h × 60 / 15 mín) = 2 × 96 = 192 customer-köll/sólarhring` — **að hámarki**, miðað við að instance haldist heitt og fái a.m.k. eina beiðni í hverjum TTL-glugga (annars færri, ekki fleiri).
- **Fjöldi samtímis heitra instances/svæða er ekki þekktur né stýrður af þessu cache-lagi.** Vercel skalar instances eftir umferð og CDN-cache er svæðisbundið (lag 2) — ef `N` instances/svæði eru heit samtímis, er efri mörkin `192 × N`, ekki 192 algilt. Þetta er **ekki** "haldið í skefjum" í óskilgreindum skilningi — það er nákvæmlega þessi formúla, með `N` sem óþekkta breytu án frekari aðgerðar.
- Ef harður þver-instance kvóti (óháður `N`) er talinn nauðsynlegur: það krefst **sameiginlegs ástands** utan einstakra instances — t.d. teljari í Neon/Postgres. Þetta er hér **aðeins nefnt sem valkostur, merktur sem nýtt schema og ný eigandaákvörðun** (ný tafla, nýjar fyrirspurnir) — **ekki** innleitt eða lagt til sem sjálfgefið í þessari lotu, í samræmi við "engin ný dependency/þjónusta" og "ekki byggja almennt cache-framework" í mörkum promptsins.

---

## 5. Open-Meteo-tilvísunarskilyrði (K4)

**Staðreynd:** Open-Meteo-leyfið (lesið sem hluti af þessari lotu) er **CC BY 4.0**. Verðlagningarsíðan tekur fram að tilvísun sé skilyrði **einnig fyrir greidd/viðskiptaleg not** (ekki bara ókeypis-tier). Leyfissíðan krefst sýnilegs, **hlekkjaðs** credit "next to any location Open-Meteo data are displayed" — dæmi þar: "Weather data by Open-Meteo.com" með hlekk á `https://open-meteo.com/`.

**Staðreynd, núverandi kóði:** `FjallabakResearch.jsx` sýnir í dag aðeins **ólinkaðan** texta ("Open-Meteo") inni í sjálfgefið **lokaðri** "Um gögnin"-disclosure, staðfest með beinum lestri á núverandi JSX (`<p>{t("fjallabakResearchSource")}: Open-Meteo</p>`, enginn `<a href>`). Síðan notar heldur ekki sameiginlegan `Footer`-component.

**Tillaga:** production-leiðin þarf **sýnilega, hlekkjaða** tilvísun — ekki endilega opna disclosure sjálfgefið, en hlekkurinn verður að vera til staðar á síðunni (ekki eingöngu texti), og texti ætti að taka fram að gögnin séu möskuð/afleidd ("indicate if changes were made") í stuttu, hóflegu orðalagi frekar en lagalegum útlistunum.

**Óstaðfest, ekki "leyft":** Ég er ekki lögfræðingur og það sem ég las (leyfissíða + verðlagning) tekur hvergi sérstaklega fram hvort **geymsla/cache/opinber birting** umfram einfalda skjásýningu er leyfð eða bönnuð — þessi skýrsla merkir það atriði **„óstaðfest"**, ekki „leyft". Eigandi staðfestir sjálfur sína áskriftarskilmála hjá Open-Meteo ef frekari vissu er óskað; þessi óvissa er ekki notuð hér sem ástæða fyrir víðtækri lögfræðiúttekt (í samræmi við viðbót K4).

---

## 6. Atriði sem næsta keyrsluprompt þarf að hafa — skráð nú, **ekki innleidd** (K5)

Þessi listi er eingöngu skráning fyrir næsta prompt. Ekkert af þessu er framkvæmt í þessari lotu.

1. **`X-Robots-Tag: noindex` sem HTTP-header** í `vercel.json` fyrir `/research/fjallabak`-slóðina — ekki `Disallow` í `robots.txt` (það myndi birta slóðina opinberlega og koma í veg fyrir að skriðari sjái `noindex`-leiðbeininguna yfirhöfuð, því skriðari sem er `Disallow`-aður sækir aldrei síðuna til að sjá header/meta). `vercel.json` hefur nú þegar `headers`-blokk með `source: "/research/decision-quiz"` (CSP-dæmi) sem sýnir nákvæmlega hvaða JSON-form þyrfti fyrir nýja færslu — staðfest að **engin** `noindex`/`X-Robots-Tag`-færsla er þar í dag, aðeins CSP. Af því SPA-rewrite (`"/(.*)" → "/"`) skilar sömu `index.html` fyrir allar slóðir, sést client-side `<meta>` ekki endilega öllum skriðurum — HTTP-header er áreiðanlegri leið.
2. **Same-origin, ekki opið CORS.** Staðfest: `api/forecast.js` setur `Access-Control-Allow-Origin: "*"` í dag. Nýi Fjallabak-endapunkturinn má **ekki** feta í sömu slóð — hann þarf að vera same-origin-only (ekkert `Access-Control-Allow-Origin` header, eða stranglega takmarkað).
3. **Production-kóði í `api/**` má ekki flytja inn úr `dev/`.** Núverandi kjarnarökfræði (`validateHourlySeries`, `fetchPointWeather`, o.fl.) býr í `dev/fjallabakResearch/core.js`. Fyrir production þarf þessi kjarni að flytjast í `api/_lib/fjallabakResearch/…` (eða sambærilegt), og DEV-pluginið (`dev/fjallabakResearch/plugin.js`) að flytja hann inn **þaðan** í staðinn — ekki öfugt, og ekki tvöföld afrit sem geta skilið að.
4. **Anchor/ás-meðhöndlun fyrir production.** Staðfest í kóða: `getOrCreateAnchorIso()` í `core.js` er í dag `let cachedAnchorIso` á module-scope — "Session-wide frozen anchor: computed once per dev-server process". Þetta er nákvæmlega sama "fryst til æviloka ferlis" vandamál og sést í lagi 1 hér að ofan (per-instance minni) margfaldað: í production þyrfti anchor að verða til **við hverja sókn** (eða innan hvers cache-bucket-TTL-glugga), geymd gögn að bera **sinn eigin** anchor (ekki module-global), og dagamörk-UTC tilvik (sókn rétt eftir miðnætti UTC, þar sem 96h-sagan gæti spannað tvo UTC-daga) að fá skilgreinda, prófaða meðhöndlun — ekki óbreytt frá núverandi dev-hegðun.
5. **Skilgreind "eldri en max-stale" merking.** Sama fordæmi og `FORECAST_MAX_STALE_MS = 60 mín` í `api/_lib/winterRoute/cache.js` (lag 1 hér að ofan): þegar cache-færsla er eldri en skilgreint max-stale-gildi, þarf næsta prompt að skilgreina nákvæmlega hvað notandi sér (núverandi valkvæða "Eldri gögn"-ástand, merkt C3 í fyrri #507-umræðu, verður nú viðeigandi fyrst síðan verður opinber — ekki aðeins innri dev-sýning).

---

## 7. Ein skýr ákvörðun fyrir eiganda

**Vantar:** skýr, sérstök heimild fyrir opinberri birtingu nákvæmra FB-07/FB-08-sýnatökuhnita (kafli 1) — hún fannst ekki í repo, og miðinn sjálfur útilokar að núverandi aðgangsheimild nægi ein og sér.

**Eigandi þarf að velja eitt af þrennu (kafli 2) áður en nokkur útfærsla hefst:**

- **(a)** Staðfesta að skýr heimild sé í raun til (t.d. munnlegt samþykki frá Jóni sem þegar liggur fyrir, eða eigandi metur núverandi rannsóknarsamþykki nægjanlegt) og samþykkja að geyma nákvæm FB-07/FB-08-hnit í tracked production-kóða (eða Vercel-umhverfisbreytu), vitandi að repo er public og að `points`-svarið til client birtir þau hnit óháð geymsluaðferð; **eða**
- **(b)** Skipta út fyrir tvo punkta úr þegar-opinberri, endurnotanlegri heimild, án þess að endurnefna þá sem FB-07/FB-08; **eða**
- **(c)** Samþykkja nálguð (ávöluð) birtingarhnit á korti meðan server notar nákvæm hnit fyrir veðurkallið, með skýru "áætlað"-orðalagi í viðmóti.

Engin þessara þriggja er innleidd eða valin hér — þessi skýrsla leggur aðeins fram valkostina og afleiðingar hvers fyrir sig. Fyrirhuguð app-innleiðing (kafli "Fyrirhuguð innleiðing" í samþykkta promptinu) er áfram utan þessarar lotu og bíður þessarar ákvörðunar, auk þeirra K5-atriða sem skráð eru í kafla 6.

## Ripley leiðréttingar eftir lokayfirferð — 2026-12-14

Þessar skýringar ganga framar ónákvæmu orðalagi að ofan; engin innleiðing fylgir.

- Client-samningur: `points: [{id,lat,lon}]`; veðursvar `{anchor,results:[{id,status,errorClass?,fetchedAt,anchor,hourly,hourlyUnits}]}` eftir stöðu punkts. `coverage`/`maskedHourly` greiningarafrit þarf ekki að senda. Núverandi DEV-plugin sendir allt manifest-point object, þar á meðal `ele`; UI notar ekki `ele`. Production verður að velja reiti sérstaklega.
- Production-tillagan hafnar öllum óþekktum query-reitum (einfaldast færibreytulaus föst slóð), áður en upstream er kallað. Núverandi DEV-plugin hafnar óþekktum ids en hunsar aukareiti; það sannar ekki production-vörnina.
- `192 × N` er aðeins dæmi með árangursríkum sóknum, TTL=15 mín og stöðugum heitum instances. Það er ekki heildarmörk tilrauna við bilanir/endurræsingar. Næsta tillaga þarf tölusett failure-backoff/neikvætt cache líka; module/CDN cache tryggir ekki harðan dreifðan kvóta.
- Valkostur (c) felur ekki nákvæm hnit ef þau eru tracked í opinberu repo. Ef hann er valinn verða nákvæm server-hnit utan tracked skráa, t.d. Vercel env án VITE_. Einungis geymsla utan repo felur ekki nákvæm hnit ef þau eru samt send til clients. Námundun er ekki tryggð nafnleynd. Tveir aukastafir eru um kílómetri í breidd en minni í lengd á Íslandi.
- Að ignored manifest sé ekki tracked sannar aðeins að sú skrá sé ekki birt í Git; það sannar ekki að sömu hnit finnist hvergi annars staðar opinberlega. Valkostur (b) krefst nýs afmarkaðs punktavals, ekki bara tæknilegrar skiptingar.

Ein ákvörðun eiganda úr kafla 7 stendur: hvaða sýnatökustaðsetningar má birta (a/b/c)? Engin ný heimild er ályktuð hér.
