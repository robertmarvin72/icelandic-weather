# #492 — route-map, result review umferð 1 (2026-11-30)

## Jonesy — result review umferð 1: kortalota (approved-v1)

**Niðurstaða: REVISE — R1–R5 (fimm afmarkaðar lagfæringar, engin ný umfangsákvörðun).** Grunnur lotunnar er traustur: vörpunin stenst mína óháðu viðmiðstöflu, Q1 (hnit á tilkynningum) er rétt útfærð og deilt milli beggja endpoints, Leaflet er lazy, fixed leiðir fá engar línur og spámerki nota `requestedLat/Lon`. En **kortið sýnir notandanum hráa i18n-lykla í veður-popup (R1)**, **útrunnin og óstaðfest tilkynning lítur á kortinu út eins og gild (R2)**, merkin eru **ónefndir hnappar án annars en litar til aðgreiningar (R3)**, **tvö próf-/sönnunargöt** standast ekki það sem approved-v1 og cc-report fullyrða (R4, R5). Ekkert af þessu krefst nýrra gagna eða API-breytinga; allt er í `WinterRouteMapInner.jsx`, i18n, prófum og evidence.

**Merking: sandbox (mitt) vs CC-fullyrt.**
*Sandbox (mitt, Linux/Node 22, vitest 4 + jsdom, endurbyggt úr staged afritum af skrám CC; eldra harness mitt var horfið; `OPEN_METEO_API_KEY` ósett):* 8 skrár (`src/pages/WinterRoute*.test.jsx` ×6, `winterRouteProjection.test.js`, `roadFetch.test.js`, `roadSegmentPresentation.test.js`; ekki sömu 16 og CC taldi): **217/218 græn** — eitt próf fellur (`WinterRouteMap.test.jsx`: „closed by default on a mobile-width viewport…“), **flaky** hjá mér (féll í 3 af 4 keyrslum; sjá R4). Las allan nýjan kóða (`winterRouteProjection.js`, `WinterRouteMap.jsx`, `WinterRouteMapInner.jsx`, `roadFetch.js`/`roadSegmentPresentation.js` diff, samþætting í `WinterRoute.jsx`). **12 mutations** á kortakóða (tafla neðar). **Raun-Leaflet DOM** (jsdom, óháð react-leaflet) fyrir marker/zoom-aðgengi. `results.json` og 4 af 6 myndum skoðaðar sem staðreyndir (Hólmavík 1280 IS, Hólmavík 360 EN, Vík, E→Sey); Borgarnes- og R→Selfoss-myndir ekki opnaðar. Tile-stefna lesin af frumskjali OSMF (sjá S9). **Ekkert sjónrænt PASS.**
*CC-fullyrt, ekki endurkeyrt af mér:* „418 græn á 16 skrám“, `eslint` hreint, `npm run build` og „0 `leaflet` í entry-chunk“, `git diff --stat -- api/` = 4 skrár/102 línur, vafra-evidence í Playwright, og að tile-stubbinn hafi verið eina netumferð.

### Það sem stenst (mælt hjá mér)

- **B1 vörpun:** `winterRouteProjection.test.js` 16/16 græn; viðmiðstaflan í prófinu er mín (pyproj) óbreytt; lesið hjá mér að formúlan er LCC 2SP-inverse með NaN/∞/utan-ramma → `null`, `[lat,lon]`-röð rétt.
- **Q1 / API:** `fetchRoadPoints` gefur `lat/lon` aðeins ef endanleg tala innan ramma (62–68 N, −26…−11 E), annars `null`; `buildNoticePayload` bætir við `lat/lon` og er notað af **bæði** `winter-route.js` og `winter-route-data.js` (staðfest með grep) — aðeins viðbætur. 6 + 2 ný unit-próf græn.
- **B6/B8/B7 og fitBounds:** mutations M1 (spámerki af `returnedLat/Lon`), M3 (fitBounds á hverja breytingu), M4 (popup ekki úr `effectiveHour`), M6 (tilkynning án hnita á korti), M7 (section-only fyrirvari fjarlægður) og M9 (fixed fær rangan „engin lína“-texta) **falla öll á nafngreindum prófum**.
- **Tile-stefna (B10):** URL og attribution samræmast frumskjali (nánar S9).

### R1 — veður-popup sýnir hráa i18n-lykla (notendasýnilegt, bæði tungumál)

`ForecastPopupContent` kallar `t("winterRouteValidFor")`, `t("winterRouteTemperature")`, `t("winterRouteWind")`, `t("winterRouteGust")`, `t("winterRoutePrecip")` — **ekkert þessara lykla er til** í `translations.*` (taflan notar `winterRouteTableColumnTemp/Wind/Gust/Precip`; eldri lyklar eru aðeins nefndir í athugasemd), og `useT` skilar lyklinum sjálfum þegar þýðing vantar. Sannað tvisvar: (1) **í `results.json` CC sjálfs** stendur `popupTextSlot0: "Hólmavík\nwinterRouteValidFor\nwinterRouteTemperature\n-2,0 °C\nwinterRouteWind…"` fyrir IS **og** EN, í öllum fjórum Hólmavík-keyrslunum — en cc-report segir aðeins að „popup text genuinely differs“; (2) hjá mér, jsdom: popup-texti = `Punktur EittwinterRouteValidForwinterRouteTemperature-1,5 °C…`. Prófið í `WinterRouteMap.test.jsx` athugar aðeins gildin, ekki merkimiðana, svo 418 græn sá þetta ekki. Þetta brýtur „sama formatter/missing-states og table“ og i18n IS/EN í approved-v1.
**Krafa:** nota lykla sem eru til (`winterRouteTableColumnTemp/Wind/Gust/Precip` eða ný lykilpör í báðum tungumálum) og raunverulega „gildir fyrir“-línu (lykillinn `winterRouteValidFor` er ekki til; `.replace("{time}")` í kóðanum hittir því ekkert); **próf sem skoðar birta popup-texta á IS og EN og bregst á hrálykli**, auk almenns varnarprófs: sérhver `t("…")`-lykill í `WinterRouteMap*.jsx` er til í báðum tungumálum.

**Viðbót 2026-11-30 (eigandi, raunvafri):** skjáskot eigandans af popup fyrir „Selfoss“ sýnir nákvæmlega þetta í raunkorti: fyrirsögnin og veðurtáknið eru rétt, en merkimiðarnir eru hráu lyklarnir `winterRouteValidFor`, `winterRouteTemperature`, `winterRouteWind`, `winterRouteGust`, `winterRoutePrecip`. Auk þess **skarast** langi lykillinn „winterRouteTemperature“ við gildið „-1,0 °C“ (raunverulegir stuttir merkimiðar ættu að laga það, en popup-skipulag er óprófað á raunbreidd). „Gildir fyrir“-línan birtir lykil í stað tíma. Eigandi nefnir líka að texta vanti á búbblurnar — í R3 er það skráð sem merki án nafns/texta; sama krafa gildir um sýnilegan texta í popup fyrir tilkynningamerki og enda-merki.

### R2 — útrunnin/óþekkt tilkynning lítur út sem gild á korti

Í listanum fær útrunnin tilkynning „— Útrunnin tilkynning – staðfestu hjá Vegagerðinni“, óþekktur gildistími fær sína línu, og útrunnin `ALLUR_AKSTUR_BANN` fær áberandi „staðfestu“-texta (R5-1 úr eldri lotu). `NoticePopupContent` sýnir **aðeins** `lysing` + „sýnt eftir vegkafla…“. Ég prófaði (jsdom, `status` = active / expired / unknown / expired+ALLUR_AKSTUR_BANN): popup-texti er **eins í öllum fjórum tilvikum**, og marker-táknið líka. Þetta brýtur approved-v1: „Kort ekki heimild til að fela closure/stale/unknown/missing, … notice-ambiguity varnaglar halda sér“.
**Krafa:** popup (og tákn, sjá R3) sýni sömu stöðu og listinn — endurnýta núverandi lykla/rök (`winterRouteNoticeExpired`, `…UnknownValidity`, prominent útrunnin lokun); próf með öllum þremur stöðum og lokunartilviki.

### R3 — merki: ónefndir hnappar, litur einn til aðgreiningar, upphaf = endi

Raun-Leaflet DOM (mín jsdom-keyrsla): hvert marker er `tabindex="0" role="button"`. Spá- og tilkynningamerki hafa **engan aðgengisnafn** (innra `div` án texta, enginn `title`/`alt`/`aria-label`); aðeins endamerkin fá nafn („Endi leiðar“) í gegnum `role="img"` innan í. Spámerki (blátt, 14 px, hringur) og tilkynningamerki (appelsínugult, 14 px, hringur) eru **eins í laginu** — aðgreind aðeins með lit, þvert á „tákn/merki … skýrt ólík veðurtáknum; litur með texta“. Bæði enda-merki heita „Endi leiðar“, svo notandi sér ekki hvort er upphaf; approved-v1 talar um „start/end“ og Ripley um „ólík merki“.
**Krafa (lítil):** (a) `title`/`aria-label` á öll merki (veðurpunktsnafn; „Tilkynning: <kafli>“; „Upphaf leiðar“/„Endi leiðar“ — upphaf = `coordinates[0]`, endir = síðasti); (b) tilkynningamerki með annað lögun/tákn en spámerki (ekki bara lit); (c) próf á nöfnum og ólíkum táknum.

### R4 — prófagöt og flaky próf

**Flaky:** „the map panel is closed by default on a mobile-width viewport…“ bíður eftir `winter-route-data` (umgjörðin, birt strax) en leitar svo **samstundis** að toggle-hnappinum með `getByRole`; kortahlutinn er aðeins birtur þegar gagnasvarið (`dataView.ok`) er komið, svo þetta er kapphlaup. Féll í 3 af 4 keyrslum hjá mér; á CC-vél stóðst það. Notaðu `findByRole`/`waitFor`.
**Mutation-eftirlifendur** (12 mutations, 0 falla nema flaky-prófið): 

| # | Mutation | Niðurstaða |
|---|---|---|
| M1 | spámerki af `returnedLatitude/Longitude` | fellur ✔ |
| **M2** | **seinna endamerki á `latLngs[1]` í stað síðasta hnúts (B2)** | **eftir lifir — engin próf á staðsetningu endamerkja** |
| M3 | fitBounds á hverja breytingu | fellur ✔ |
| M4 | popup ekki úr `effectiveHour` | fellur ✔ |
| **M5** | **estimated-connector-athugasemd aldrei sýnd (C1)** | **eftir lifir** |
| M6 | tilkynning án hnita fer á kort | fellur ✔ |
| M7 | „sýnt eftir kafla“-fyrirvari fjarlægður | fellur ✔ |
| **M8** | **„planar“-fyrirvari (B3) fjarlægður** | **eftir lifir** |
| M9 | fixed fær „kort ekki tiltækt“ í stað „engin lína“ | fellur ✔ |
| M10 | mobile opið sjálfgefið | óákveðið (aðeins flaky-prófið ver það) |
| **M11** | **„einföldun“: annar hver hnútur felldur (B4)** | **eftir lifir** — prófið notar 2 hnúta, svo 955-hnúta-fullyrðingin er óprófuð |
| **M12** | **popup fyrir klukkustund sem vantar (dash/„ekki tiltæk“) fjarlægt** | **eftir lifir** |

**Krafa:** próf sem drepa M2, M5, M8, M11 og M12 (≥ 4–5 hnútar í prófi með miðhnút; staðsetning beggja endamerkja = fyrsti/síðasti hnútur eftir vörpun; connector-texti >0 vs 0; planar-texti; popup án klukkustundar). Ekki veikja gömul próf.

### R5 — evidence uppfyllir ekki approved-v1 og cc-report

- `results.json` er **án** `n`/fyrsta slots, bounds, marker-staðsetninga, hit-test undir haus, fonts/lang/theme/DPR og frysts tíma (hann er aðeins í script); approved-v1 biður um „n/firstslot, markers/bounds/state/röð JSON, fonts/lang/theme/DPR, viewport undir föstum haus + hit-test“.
- cc-report fullyrðir að „evidence’s Hólmavík↔Ísafjörður line renders all 955 real vertices“; **í JSON er aðeins `hasPolylinePath: true`** — enginn hnútafjöldi (og M11 sýnir að jsdom-prófin sanna það ekki heldur).
- **Skjáskotin sýna kortið ekki** (viewport-only á rangri skrunstöðu): Hólmavík 1280 sýnir neðri brún korts að mestu undir hausnum, Hólmavík 360 EN sýnir aðeins veðurspjöld, Vík sýnir efst á síðunni (kort ekki sýnilegt), E→Sey sýnir aðeins efri hluta korts. Því styðja myndirnar hvorki marker-fjölda, leiðarenda, popup né „locatable/unlocatable“ tilkynningu úr texta cc-report; það er JSON eitt og sér. Popup-skjáskot vantar alveg (og hefði afhjúpað R1).
- `liveTileCallCount` telur **stubbaða** tile-beiðni (og negative control sýnir 20) — nafnið „live“ er villandi, ekki villa í mælingu.
**Krafa:** endurkeyra evidence **eftir R1–R3** með: kortið skrunað/element-skjáskot þannig að kortið sést fullt (línu, endamerki), ≥ 1 popup opinn í IS og EN (án hrálykla), Vík með staðsetta tilkynningu á korti og ótilgreinda í lista, vistað JSON með hnútafjölda línu (955), bounds, marker-staðsetningum (px og lat/lon), hit-test undir haus, `n`/fyrsta slot, fonts/lang/theme/DPR, og enda-/spá-/tilkynningamerkja-nöfnum. Raun 200 % þysjun/skjálesari/snerting áfram **NOT_TESTED**.

### Athugasemdir (S, ekki bindandi)

- **S1** Leaflet-zoom-hnappar eru á ensku („Zoom in/out“) í íslensku viðmóti; approved-v1: „zoomcontrols með skýr label“, i18n IS/EN.
- **S2** Kortið birtist aðeins þegar `dataView.ok` — ef veðurgagnabeiðnin klikkar hverfur kortið þó geometry sé gild (í samræmi við „valid applied data“, en eigandi gæti viljað línuna áfram).
- **S3** Viewport lesið einu sinni í mount: opnist síðan á <768 px og gluggi stækki í ≥768, birtist fyrirsögn án korts og án toggle (skráð sem „fast viewport“ venja hjá CC).
- **S4** Engin handler-próf fyrir `lat/lon` í **svörum** `winter-route.js`/`winter-route-data.js` (approved-v1 bað um raunhandler-contract-próf í báðum); áhættan er lítil þar sem báðir nota sömu `buildNoticePayload`, en kröfunni er ekki fullnægt.
- **S5** `winterRouteProjection.test.js`: „just inside vs. just outside the Iceland frame“ prófar aðeins „inside“; ramma-brúnir óprófaðar. 
- **S6** Tile-lag er ekki dökkt í dökku þema (campsite-kortið notar `.map-dark-mode`); aðeins athugasemd.
- **S7** Escape lokar ekki Leaflet-popup — CC skráir þetta heiðarlega; ásættanlegt samkvæmt „ef tiltækt“.
- **S8** `MapView.jsx` notar enn `{s}.tile…`/styttri attribution — CC flaggar rétt sem utan umfangs.
- **S9** **Tile-stefna (lesin af mér af frumskjali operations.osmfoundation.org/policies/tiles/, 2026-11-30):** nákvæm URL `https://tile.openstreetmap.org/{z}/{x}/{y}.png` ✔; attribution „© OpenStreetMap contributors“ tengd á copyright ✔ (CC notar `&copy; <a href=…/copyright>OpenStreetMap</a> contributors`); ekkert prefetch/offline ✔ (kóðinn bætir engu við); Referer: stefnan bannar takmarkandi `Referrer-Policy` — ég fann hvorki í `vercel.json` né `index.html`, en HTTP-hausar annars staðar (Vercel-stillingar) eru óskoðaðir; stefnan er „best-effort, enginn SLA“ og sérstakar viðvaranir fyrir viðskiptaþjónustu — eigandi ákveður hvort það breyti áætlun.
- **S10** Leaflet-CSS er hlaðið í `main.jsx` (eager), því kortið er stílað án eigin importa; það er fyrir-liggjandi.

### Mörk þessarar yfirferðar

- Ég keyrði **ekki** forritið í vafra og **ekki** evidence-skriptu CC; jsdom-niðurstöður mínar eru ekki vafrasönnun; raun-Leaflet-DOM-könnun mín er jsdom (marker-/zoom-attribute), ekki sjónræn.
- Engin ESLint/`npm run build`/lazy-chunk-athugun/Windows/git/GitHub hjá mér; `api/`-diff og „engin ný dependency“ eru CC-fullyrðingar (ég sá `package.json` óbreytt í dagsetningu, sem er ekki sönnun).
- Eldri prófaskrár (`WinterRoute.test.jsx` o.fl.) bornar ekki saman við fyrri útgáfu (eldra harness horfið); CC segir aðeins mock-blokk bætta við — ég tek það sem fullyrðingu.
- **Ekkert sjónrænt PASS**; útlit/lesanleiki korts, popup, litir og 200 % þysjun/skjálesari/snerting eru eigandans eða NOT_TESTED. Notendasýnileg lagfæring (R1) er þó staðreynd í JSON CC sjálfs.
- #492 í heild er enn opið; engin commit/push/GitHub-aðgerð af mér.

**Næsta:** Ripley skráir R1–R5 í approved-v2 (lítil lota: i18n-lyklar + popup-stöður + merkjanöfn/tákn + 5 próf + endurkeyrt evidence); CC lagar; ég yfirfer aðeins ef eigandi biður um það. Mælt með að eigandi bíði með að skoða útlit þar til R1–R3 eru lagfærð.

## Ripley — lokamat fyrstu kortakeyrslu, 2026-11-30

REVISE R1–R5. Óháð projection+map-próf:27/27 með --testTimeout=60000; grænpróf sanna ekki rétt popuptexta/stöður. Kóðalestur staðfestir ForecastPopupContent notar5t-lykla sem voru fjarlægðir úr globali18n ífyrri lotu, endamerki bæðiRouteEnd og spá-/notice hnappar án eigin title/label. Jonesy og resultsJSONCC staðfesta notendasýnileganpopupgalla, eigandaraunvaframynd líka samkvæmtreview. Aðrar218/418/mutations/OSM/lint/buildtölur eruJonesy/CC, ekki nýkeyrsla mín.

Grundvöllur semstendur: dependencylausprojection, additiveQ1hnit, requestedforecastcoords, fixedmarkers-only, whole-sectionclosurelistonly, lazyLeaflet. Engin nýscopeákvörðun þarf. Þröng framsetningar/prófa/evidencelota innanþegarheimilaðsMVP, enginprovider/route/reprojectionendursmíði. Fyrsta resultreview þýðir að eina afmarkaða lagfæringarumferð má undirbúa áncheckpointfyrirþriðju.

R1réttirISENpopuplyklar/validtime, R2active/expired/unknown/expiredclosure-rök úrnúverandilista, R3sýnilegmerking+aðgengilegmarkerheiti/ólíktákntilkynninga/startvsend, R4focusedpróf+racingfindBy, R5frystSTUBsönnunsemkort+popupraunverulegasést. Ekki enduropna samþykktfixedfallback eða framkvæmaóbindandipolish. #492heildopið,engarcommit/push/GitHubaðgerðir. CURRENT PROMPT_REVIEW fyrirnýttlagfæringarprompt, v1óbreytt/ekkie ndurkeyrt.


---

## Jonesy — result review umferð 2 (2026-11-30): viðgerðarlota R1–R5 / V1–V7 (approved-v2)

**Niðurstaða: ACCEPT_WITH_NOTES.** Notendagallinn (R1, hráir i18n-lyklar í popup) er lagaður og **staðfestur í raun-Chromium hjá mér**; R2 (tilkynningastaða kort = listi) og R4 (próf-/mutation-göt) eru lagaðar; R3 og R5 eru **að hluta**. Enginn blokkari fyrir lotuna og engin ný umfangsákvörðun, en **tvær litlar skyldulagfæringar (N1, N2)** sem CC getur gert án nýrrar umferðar, og **ein ákvörðun eiganda (N3)** um upphafs-/endamerkin. #492 er áfram opið.

**Merking: sandbox (mitt) vs CC-fullyrt.**
*Sandbox (mitt, Linux/Node 22; vitest 4 + jsdom; raun-Chromium; `OPEN_METEO_API_KEY` ósett; engin net-umferð nema stubbaðar tile-beiðnir):*
- Endurstagaði allar snertar skrár (kortakóði, `winterRoutePresentation.js`, i18n, 11 prófaskrár). `WinterRouteMap.test.jsx` + `WinterRouteMapInner.realLeaflet.test.jsx` + `winterRouteProjection.test.js`: **42/42**; `src/pages/WinterRoute*.test.jsx` (6 skrár): **185/185**; `api/winter-route.test.js`: **21/21** (þ.m.t. nýja handler-prófið). `api/winter-route-data.test.js` las ég en **keyrði ekki** (dataset-skrá vantar í harness) — CC-fullyrt.
- **35 mutations** (24 nýjar + M1–M12 úr umferð 1 gegn nýju prófunum), tafla neðar.
- **Raun-Chromium könnun** (mitt eigið harness: raunverulegt `WinterRouteMapInner.jsx` + raunverulegt Tailwind-/Leaflet-CSS + raunverulegar þýðingar, tiles stubbaðar, 0 ytri beiðnir): 360 og 1280 × IS og EN × tvær sviðsmyndir (Vík fixed, 10 merki; Hólmavík↔Ísafjörður, 7 merki); **hvert merki opnað á nýrri síðu og beðið eftir að autoPan/fade klárast** → 68 popup-ar mæld.
- Las allt `evidence/followup/` (JSON, báðar `.mjs`, fixtures) og skoðaði 5 af 8 myndum (`vik_360_en-map`, `vik_1280_is-map`, `holmavik_isafjordur_1280-map`, `…_360-popup-viewport`, `…_1280-popup-viewport`) sem staðreyndir, ekki sem PASS.

*CC-fullyrt, ekki endurkeyrt af mér:* „4056/4056 á 250 skrám“, `eslint` hreint, `npm run build`/lazy-chunk óbreytt, `git diff --stat`, og að evidence hafi raunverulega verið keyrt eins og skriptan lýsir.

### Staða hvers liðar

| Liður | Staða | Sönnun (sandbox nema annað sé tekið fram) |
|---|---|---|
| **R1/V3** popup-lyklar, tími, wrap | **STENST** | Fimm dauðu lyklarnir horfnir; ný static-próf á öll bókstafleg `t("winterRoute…")` (mutation C → fellur). Raun-Chromium: **68/68 popup-ar án hráslykla**, IS og EN, texti t.d. „Spá fyrir: fimmtudagur, 26. nóvember kl. 10:00 UTC“ / „Forecast for: Thursday 26 November at 10:00 UTC“. Settur popup er 267 px í 302 px korti á 360: **innan korts, lokahnappur innan korts og `elementFromPoint` lendir á honum, engin skörun milli texta (rect-könnun), enginn afskurður, ekkert lárétt scroll** — í öllum 8 samsetningum. |
| **R2/V4** tilkynningastaða | **STENST** | Sameiginlegt `winterRouteNoticeStatusPresentation`/`DisplayText` notað af `SegmentRow` og popup (lesið). Mutation F/G/H/T/V falla. Raun-Chromium popup-texti fyrir virk/útrunnin/óþekkt/útrunnin-ALLUR_AKSTUR_BANN = orðalag listans (IS+EN). Tígull (fyllt = virk, holur = útrunnin/óþekkt) sést á mynd. Sjá S2–S3 um það sem er óvarið. |
| **R3/V2** merkjanöfn | **AÐ HLUTA** | ✔ Öll merki með `title`; „Upphaf leiðar“/„Endi leiðar“ ólík og sótt af raunverulegum fyrsta/síðasta hnút (mutation D/N falla); raun-Leaflet-próf án `vi.mock` (IS; EN-titlar staðfestir í Chromium hjá mér); `role=button tabindex=0`. ✘ Á Hólmavík↔Ísafjörður **hylja veðurmerkin upphafs-/endamerkin alveg** (sjá N3). |
| **R4/V5** próf | **STENST, nema N1** | M2, M5, M8, M11, M12 og M10 eru nú **drepnar** á stöðugum prófum (M10: 0/8 flökt í einangrun). Handler-próf fyrir `lat/lon` í báðum endpoints til staðar (winter-route: keyrt hjá mér). **En nýtt flaky próf kom inn (N1).** |
| **R5/V6** evidence | **AÐ HLUTA** | ✔ 955 er nú INNTAKS-hnútafjöldi úr fixture (mitt: 955 inntak → 955 með non-null vörpun), `stubbedTileRequests`, `realUpstreamNetworkCalls: []`, fonts/DPR/lang/breidd, element-skjáskot sem sýna kortið, 5 tilkynningar í Vík-fixture. ✘ Nokkrar fullyrðingar í cc-report eru ekki í JSON/skriptu (N2). |
| **V1** WeatherIcon í merki | STENST | Ekki innleitt — samþykkt valkvætt. |
| **V7** zoom-titlar | **STENST** | `ZoomControl` með þýddum titlum; mælt í Chromium: „Auka aðdrátt/Minnka aðdrátt“ (IS), „Zoom in/Zoom out“ (EN). |

### Mutations (sandbox)

**Drepnar (26):** C dauður lykill · D upphaf titlað sem endi · F tilkynningar-titill án stöðu · G popup án stöðu-viðskeytis · H popup án prominent-greinar · I spá-titill fjarlægður · J zoom-titlar fjarlægðir · M lat/lon víxlað · N upphafsmerki á síðasta hnút · P tilkynning án hnit-skilyrðis · Q fitBounds án routeKey-varðar · R popup hunsar `effectiveHour` · S (=M10) mobile opið sjálfgefið · T óþekkt=útrunnið · V ALLUR_AKSTUR_BANN aðeins virkt · og úr umferð 1: **M1, M2, M3, M4, M5, M6, M7, M8, M9, M11, M12**.
**Lifa af (9):**
- **A** popup-tími sem hrár `hours[i]` án sniðfalls og **B** „Spá fyrir“-línan fjarlægð — **ekkert próf fellur** (V3 krafðist þess að tíminn komi úr sama sniðfalli og sleðinn; kóðinn gerir það, en ekkert ver það).
- **E** tilkynningatákn alltaf „fyllt“ — fylltur/holur munur er aðeins sjónrænn og óvarinn af prófi.
- **K** OSM-URL → `{s}.tile…` og **L** attribution tæmd — B10 hefur **ekkert próf** (mock-`TileLayer` skráir `data-url`, en ekkert próf les það).
- **O** `available`-skilyrði í spámerkjasíu, **U** `segmentCategory !== "closed"`-undanþágan í `winterRouteNoticeStatusPresentation` (lokaður kafli + útrunnin ALLUR_AKSTUR_BANN er óprófað tilvik), **W/X** (línuútlit, `invalidateSize`) — W/X eru sjónræn/hegðun sem aðeins evidence getur sýnt.

### Athugasemdir

**N1 (skylda, lítil) — nýtt flaky próf.** `WinterRouteMap.test.jsx`: „M8: … and also when there is no line at all (missing/invalid geometry)“ **féll 4 af 12 keyrslum í einangrun** og 1 af 5 í fullri skrá hjá mér (`getByText` strax eftir `findByTestId("winter-route-data")`, en kortahlutinn birtist fyrst eftir gagnasvar — sami kappakstur og R4 átti að uppræta). Lagfæring: `findByText`/`waitFor` á planar-caveat. Hin nýju prófin (mobile-toggle o.fl.) voru stöðug hjá mér.

**N2 (skylda, lítil) — cc-report/evidence segja meira en skrárnar sýna.** Leiðrétta í cc-report (saga haldin) eða bæta við evidence:
- „`results-followup.json` ber **n/fyrsta-skeið**“ — **ekki í JSON** (engin `n`/`firstSlot` reitir).
- „markerGeometry (pixel **og lat/lon**)“ — aðeins `getBoundingClientRect().left/top` (viewport-px) og aðeins í Vík-færslum; ekki lat/lon, ekki Hólmavík, ekki rammi gámsins. „bounds“ er svið fixture-inntaks (JSON merkir það sjálft rétt), ekki kortsins.
- „hit-test skráð“ — `closeButtonHitTestBox` er `boundingBox()` **80 ms eftir smell**, ekki `elementFromPoint`; á 360 er kassinn x=355, w=24 (hægri brún 379 > 360) — það er **ósettur mælipunktur í autoPan** (settur popup er innan korts, sjá R1) og JSON-ið má því ekki vitna í sem sönnun um annað hvort.
- „skjáskot sýna popup“ — element-skjáskotin eru tekin **áður** en popup opnast; popup sést aðeins í tveimur `…-popup-viewport.png` sem tekin eru ~0,1 s eftir smell (360: popup skorið við hægri brún; 1280: hálfgegnsætt í fade-in). „Öll skjáskot yfirfarin, allt í lagi“ er því ofmælt.
- Veður-popup er aðeins sýnt á **IS** (Hólmavík, 360 og 1280); EN veður-popup og rect-/skörunarmæling vantar í evidence (mín mæling hér að ofan fyllir í sandbox, en er ekki evidence í repo). Þema skráð ekki í JSON. Hólmavík notar frysta klukku úr umferð 1 (26. nóv) en Vík umferð 2 (30. nóv) — rétt skjalfest í skriptu, bara að vita.
- `realUpstreamNetworkCalls` telur aðeins `vegagerdin.is`/`open-meteo.com`; aðrar ytri beiðnir eru ekki taldar.

**N3 (ákvörðun eiganda/Ripley, ekki blokkari) — upphafs-/endamerki hulin.** Á Hólmavík↔Ísafjörður er miðja „Upphaf leiðar“ sama pixel og „Hólmavík“-spámerkið (776,285 @1280) og „Endi leiðar“ sama og „Ísafjörður — leiðarpunktur“ (513,118); spámerkið liggur ofan á (`elementFromPoint` lendir ekki á endamerkinu). Afleiðing: **sjáandi notandi sér engan mun á upphafi/enda og venjulegum spápunkti, og músar-/snertismellur á „Upphaf/Endi leiðar“ opnar spá-popup í staðinn** (staðfest í IS+EN á 360 og 1280); aðeins lyklaborð nær endamerkjunum. Nöfn eru rétt í DOM, svo þetta er sjónræn/pointer-útfærsla á R3, ekki texti. Tillaga (UX-val, ekki vera að flýta): stærri hringur/ramma á endamerki sem stendur út fyrir spápunktinn, eða sameina texta („Upphaf leiðar · Hólmavík“) í eitt merki þegar hnit falla saman. Má bíða eftir eiganda.

**S-athugasemdir (óbindandi):**
- **S1** `realLeaflet.test.jsx` keyrir aðeins IS; EN-titlar/zoom eru staðfestir hjá mér í Chromium en ekki í prófi. Static-key-prófið grípur aðeins **bókstafleg** `t("…")`; lyklar úr hjálparföllum (`statusKey`, `textKey`) fylgja ekki — þeir eru í dag til í báðum málum.
- **S2** Mutation A/B/E/K/L/U: sjá lista; ef Ripley vill herða, ódýrast er eitt popup-próf á „Spá fyrir“-texta (IS+EN) og eitt `data-url`-próf á tile-URL/attribution.
- **S3** Notice-hnit í Vík-fixture eru tilbúin (63,60–63,75 N, −19,2 – −19,8 E, ekki á raunverulegum köflum) — nóg til að sýna stöður, en sýnir ekki „nálægt kaflanum“; textinn „ekki staðfest að liggja á línunni“ er því réttur.
- **S4** Fyrri S5–S10 óbreytt (ramma-brúnir óprófaðar; tile-lag ekki dökkt; Escape lokar ekki popup; `MapView.jsx` utan umfangs).

### Mörk þessarar yfirferðar

- Ég keyrði **ekki** appið sjálft í vafra og **ekki** evidence-skriptur CC; raun-Chromium könnun mín er í mínu eigin harness (þess vegna `elementFromPoint`/rect-tölur hér að ofan eru **sandbox**, ekki repo-evidence).
- Engin ESLint/`npm run build`/lazy-chunk athugun/Windows/git/GitHub hjá mér; 4056/250/eslint/build/api-diff eru CC-fullyrðingar. `winter-route-data.test.js` keyrt ekki hjá mér.
- **Ekkert sjónrænt PASS**: útlit, litir, lesanleiki, snertimarkmið, 200 % þysjun, skjálesari og raunsnerting eru eigandans eða NOT_TESTED.
- #492 í heild opið; engin commit/push/GitHub-aðgerð af mér.

**Næsta:** CC lagar N1 (eitt próf) og N2 (leiðrétting/viðbót í cc-report eða evidence) — ég yfirfer ekki aftur nema eigandi biður. N3 ákveður eigandi/Ripley (UX). Eigandi getur þá skoðað útlit (R1–R3) með áherslu á popup á síma og endamerki á Hólmavík↔Ísafjörður.

## Ripley — lokamat kortalotu, 2026-11-30

**PASS fyrir afmarkaða kortalotu; #492 í heild er áfram opið.** Jonesy ACCEPT_WITH_NOTES er samþykkt með eftirfarandi afgreiðslu, án þriðju review-umferðar:

- N1: Ripley breytti einu async-prófi úr getByText í await findByText á planar-caveat sjálft. Engin breyting á appvirkni. Óháð keyrsla: npx vitest run src/pages/WinterRouteMap.test.jsx src/pages/WinterRouteMapInner.realLeaflet.test.jsx src/lib/winterRouteProjection.test.js --testTimeout=60000 — 42/42, þrjár skrár.
- N2: dagsett leiðrétting í cc-report dregur til baka ósannaðar evidence-fullyrðingar og aðgreinir repo-gögn frá sjálfstæðri Chromium-könnun Jonesy. Eldri skrár og saga óbreytt.
- N3: Ripley samþykkir sem þekkta MVP-takmörkun sem hindrar ekki afhendingu: þar sem spápunktur og leiðarendi hafa sömu hnit getur spámerkið hulið endamerkið; músarsmellur opnar spá-popup, lyklaborð nær endamerkinu. Ekki fullyrt að pointer-aðgreining sé leyst. Engin viðbótarinnleiðing eða sjálfvirk ný lota stofnuð.

R1/R2 og IS/EN-popup-staðfesting byggja á kóðayfirferð og niðurstöðum Jonesy, þar með talin hans 68 popup-könnun; Ripley endurkeyrði ekki vafraharness. Fullsuite/lint/build eru áfram eignuð CC, ekki nýjar niðurstöður Ripley. Ekkert almennt sjónrænt PASS, raunsnerting/skjálesari/200% þysjun áfram NOT_TESTED.

CURRENT -> CLOSED á þessari undirlotu. Enginn commit, push, deploy eða GitHub-breyting. Eigandi fer yfir útlit og ákveður commit; lokun #492 í heild er sérákvörðun eftir að eftirstöðvar miðans hafa verið staðfestar.

### Samþykki eiganda — 2026-11-30

Eigandi: „Þetta er samþykkt.“ Kortalotan samþykkt af eiganda eftir prófunarleiðbeiningar í spjalli. Einstök prófunartilvik/tæki voru ekki tilgreind; þetta breytir ekki NOT_TESTED merkingum á skjálesara, 200% þysjun eða raunsnertingu í tækniskýrslunni. PASS/CLOSED stendur fyrir undirlotuna; #492 í heild áfram opið. Ekkert commit, push eða GitHub-lokun framkvæmt eða heimilað með þessari skráningu.
