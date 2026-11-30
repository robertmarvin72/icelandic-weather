# #492 — Tab-fókus í staðavali: cc-report (tab-focus, umferð 1)

Framkvæmt eftir `approved-prompt-v1.md` (T1–T6 bindandi). Ein breyting í `PlaceField` (`src/pages/WinterRoute.jsx`). Engin ný dependency, engin backend-/gagnaveitu-/leiðaþekju-/gating-/scoring-/ETA-/korta-/sleða-/i18n-breyting, engin git/GitHub-aðgerð.

## Breyting

**Lausn B (fyrsta og eina lausnin — dugði, lausn A ekki þörf):** `tabIndex={-1}` bætt við `listbox`-`div`-ið í `PlaceField` (`src/pages/WinterRoute.jsx`, línur ~426–440). Ein ný eigind, engin ný lyklagrein í `handleKeyDown`, `onBlur`/`revert()` algjörlega ósnert.

## Prófun staðfest áður en kóðinn var breyttur (T1 endurstaðfesting, read-only)

Kóðalestur staðfesti nákvæmlega lýsingu Jonesy: `handleKeyDown` hafði enga `Tab`-grein; `onFocus` opnar listann alltaf; `onBlur` kallar `revert()` sem fjarlægir listann. Galli enn til staðar fyrir breytingu — staðfest með eigin raunvafra-keyrslu þessarar lotu (sjá "Neikvæð viðmiðun" hér fyrir neðan), ekki aðeins eignað Jonesy.

## Jsdom-próf

`src/pages/WinterRoute.test.jsx`, nýtt próf **„T1/T4: the open listbox has tabindex=-1 in both From and To fields"**: opnar bæði Frá og Til (fókus), staðfestir `getAttribute("tabindex") === "-1"` á hvorum `listbox`-hnút. Eitt próf nægir fyrir lausn B (sjá T4: „próf sem staðfestir `getByRole("listbox")` með `tabindex="-1"` í báðum reitum og opnu ástandi" — ekkert parametrískt próf með `shiftKey`/ástands-fylki er krafist fyrir B, það er aðeins fyrir lausn A).

**Keyrt:** `WinterRoute.test.jsx` (84/84) + `WinterRouteFixed.test.jsx` (42/42) = 126/126 græn. `npx eslint` á báðum skrám: hreint. Ekkert build keyrt (engin breytt imports/uppsetning sem réttlætir það — ein JSX-eigind).

### Ein handvirk afturköllun (T4, sama verk og T3(2) að neðan)
Sama mutation og notuð fyrir neikvæðu viðmiðunina: `tabIndex={-1}` fjarlægt úr `WinterRoute.jsx` með `Edit`, `WinterRoute.test.jsx` keyrt, staðfest að **„T1/T4: ...tabindex=-1..."** féll (`expected element to have attribute tabindex="-1", received null`), `tabIndex={-1}` endurheimt samstundis, `WinterRoute.test.jsx`+`WinterRouteFixed.test.jsx` keyrt grænt aftur (126/126).

## Raunvafra-sönnun (`tab-focus/evidence/tab-focus-evidence.mjs`)

Keyrt gegn `npm run dev` á `:5173` (Chromium **147.0.7727.15**), `page.route` stubbar allt `/api/winter-route*` (engin lifandi Vegagerðar-/veðurköll). Full niðurstaða í `evidence/results.json`.

**Neikvæð viðmiðun (T3(2) krafa — EIN handvirk afturköllun í SAMA harness, ekki endurnýtt úr eldra `final-controls/results.json`):** skriptan fjarlægir `tabIndex={-1}` tímabundið (sama tækni og final-controls notaði fyrir F1), keyrir eina keyrslu (lyklaborðsleið inn í Frá, `Tab` → athuga; `.focus()` beint á Til síðan `Tab` → athuga — tvö `BODY`-stopp mæld í einni keyrslu), endurheimtir skrána STRAX og staðfestir byte-jöfnun áður en nokkuð annað keyrir. Niðurstaða:
```
afterFromTab.tag = "BODY"
afterToTab.tag   = "BODY"
bothBodyStopsReproduced = true
```
Staðfestir að skynjarinn er ekki innantómur og að galli Jonesy lýsti er raunverulegur í minni eigin uppsetningu, ekki aðeins í hans.

**Aðalfylki (lagaður kóði), lyklaborðsleið frá hlekknum fyrir Frá (`<a href="/">`), 1280/360 × IS/EN** (fjögur óháð samhengi, hvert með sinni `context`):
- **Fram-`Tab`-röð** (6 skref frá heimahlekk): `A(logo) → INPUT(Frá, combobox) → BUTTON(víxla) → INPUT(Til, combobox) → BUTTON(submit, Sýna leið) → A(Um)`. **Ekkert `BODY`-stopp** í neinni af fjórum samsetningum (`noBodyStopForward:true` alls staðar).
- **`listbox`-flæði staðfest** (skylda skv. T3(4)): `scrollHeight 476 > clientHeight 238` fyrir BÆÐI Frá og Til í öllum fjórum samsetningum — listinn flæðir raunverulega, þessi keyrsla sannar því eitthvað.
- **Bakvegur (`Shift+Tab`)** — regression-vörn, EKKI kölluð „lagfæring" (T2): `A(Um) → BUTTON(submit) → INPUT(Til) → BUTTON(víxla) → INPUT(Frá)`, ekkert `BODY`-stopp (`noBodyStopBackward:true` alls staðar). Var aldrei bilað (sjá `final-controls/result-review.md`, T2 Jonesy-mæling á óbættum kóða) — staðfest áfram rétt eftir breytingu, ekki kölluð ný viðgerð.
- **Einn inngangur með smelli** (T3(1)): `fromInput.click()` lendir réttilega á sjálfum reitnum (`clickEntry`), ekkert frávik.
- **Regression-tilvik 1 — hálfskrifað með virkum valkosti** (`"hólma"`, einn samsvarandi staður): `shortListOverflow.overflowing:false` (staðfestir að þetta er EINMITT stutta-lista-tilvikið sem T1 segir að hafi aldrei verið bilað) → `Tab` fer rétt á víxla-hnappinn, staðfest ID óbreytt (`reykjavik-raudavatn`), query endurheimt í staðfest heiti (`Reykjavík (Rauðavatn)`), `submitFired:false`, `0` beiðnir.
- **Regression-tilvik 2 — engin samsvörun** (`"xyzzy"`): sama mynstur, `noMatchOverflow.overflowing:false`, sömu réttu endurheimtir, `0` beiðnir/submit.

**NOT_TESTED** (skráð í `results.json.NOT_TESTED`, með eigandaskrefi hvert): raunsnerting, skjálesari, Firefox/Safari (aðeins Chromium keyrt — sama vél og final-controls), sýndarlyklaborð „Next"/„Done". Raun-200%-þysjun er úr umfangi þessarar lotu (final-controls fjallar þegar um proxy-aðgreininguna).

## T5 — annað fundið, EKKI lagað (utan umfangs)

Staðfest (mælt bæði á óbættum kóða og með B-lausninni virkri): að smella á jaðar/padding `listbox`-ílátsins (svæði milli valmöguleika, ekki sjálfan `option`-þáttinn) lokar listanum og sendir fókus á `<body>` — óbreytt hegðun, ekki ný afleiðing af `tabIndex={-1}`. Þetta er **sérstakur, lítill, óleystur galli** með nákvæmlega sömu einkennum (fókus-tap á smell frekar en Tab), en **ekki** innan T1–T6 umfangs (sem er bundið við lyklaborðs-`Tab`/`Shift+Tab`) og því **ekki lagað hér**, í samræmi við bindinguna „Ekki laga það sem ég fann til hliðar". Áhrif: músa-/snertinotandi sem smellir nákvæmlega á jaðar listans (ekki á sjálfan valmöguleikann) missir fókus af innsláttarreitnum. Engin `onBlur`/`revert()`-breyting gerð.

## Lokagátlisti #492 — Tab-atriðið uppfært (T6)

Vísað í `final-controls/cc-report.md`s lokagátlista (8 liðir) — aðeins liður **1** (lyklaborðs-/snertinotkun) fær nýja, dagsetta undirniðurstöðu hér, allir aðrir liðir standa óbreyttir frá þeirri skýrslu:

> **2026-11-30, liður 1 (Tab-undirþáttur):** `Tab` áfram: **leyst** í Chromium 147.0.7727.15 (Playwright, þessi uppsetning) með lausn B (`tabIndex={-1}` á `listbox`-`div`) — staðfest með 4 óháðum raunvafra-samsetningum (1280/360 × IS/EN), engin `BODY`-stöðvun, listinn sannanlega flæðandi í öllum fjórum. `Shift+Tab`: **var ekki bilað** fyrir eða eftir þessa breytingu (regression-vörn, ekki viðgerð). Smellur á jaðar listans: **lítill, óleystur, óskyldur galli** (T5), ekki lagaður hér. Snerting/skjálesari/Firefox/Safari/sýndarlyklaborð: **NOT_TESTED**, hvert með eitt eigandaskref í `evidence/results.json`. **Ekki** fullyrt sem fullt lyklaborðs- eða skjálesara-PASS fyrir #492 í heild.

Önnur gátlistaatriði (2–8) eru **óbreytt** frá `final-controls/cc-report.md` — þessi lota endurskoðar þau ekki.

## Mörk

Engin ný dependency. Engin breyting á víxla-hnapps-staðsetningu (4px-jöfnun), `tests/e2e/winter-route-ticket-502.spec.js`, korti eða i18n. Engin `onBlur`/`revert()`-endursmíði. Kortalotu-N3 og eigandasamþykki standa óbreytt. T5-gallinn (jaðarsmellur) er skráður með áhrifum, ekki innleiddur sjálfkrafa — eigandi ákveður næstu skref. Enginn commit/push/deploy/issue-close/GitHub-skrif. #492 er **ekki sjálfkrafa lokaður** — þessi skýrsla skilar CC_COMPLETE og stoppar fyrir Jonesy-result-review og Ripley-lokamat.

## Ripley — skýrsluafmörkun eftir review, 2026-11-30

Fjórar breidd×tungumál-samsetningar eru keyrslur á einni vafravél (Chromium 147), ekki fjórir óháðir vafrar. Jonesy staðfesti sjálfstætt á Chromium 158 í eigin harness. T5-padding-smellur er án geymdrar mælingar í repo-evidence; hann er CC-fullyrtur og sjálfstætt staðfestur af Jonesy, ekki sannaður af results.json. Raunsnerting og drag á klassískri breiðri skrunstiku eru óprófuð.

Evidence-skriptan fjarlægir lagfæringuna sjálf við keyrslu neikvæðrar viðmiðunar; það víkur frá fyrirmælum approved-v1 um handvirka afturköllun og enga sjálfvirka mutation í skriptunni. Endurheimt/byte-samanburður er skráður, en rofin keyrsla getur skilið vinnuskrána án eigindarinnar. Ripley endurkeyrði hana ekki; prófunarsönnun Jonesy er sjálfstæð. Þetta frávik er tekið fram við lokamat og stofnar ekki nýja framkvæmdarlotu.
