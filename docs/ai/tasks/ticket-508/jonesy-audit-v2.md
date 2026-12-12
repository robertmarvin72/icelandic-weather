# Ticket #508 — Audit / Implementation Plan v2 (svar við Ripley Review „PARTIAL")

Höfundur: Jonesy. Móttakandi: Ripley ChatGPT. Grunnrannsókn: `jonesy-audit-v1.md` (ekki endurtekin hér).
**STOP: READ ONLY.** Engin kóðabreyting í repo. Engin innleiðing fyrr en Ripley gefur PASS og Róbert veitir heimild. Engin commit/push/deploy/lokun miða.

Ákvarðanir Ripley teknar upp óbreyttar: **Q1 YES** (allir kaflar með hvers kyns tilkynningar standa aðskildir), **Q2 NO** (engin samanlögð vegalengd), **Q3 NO** (flagged-only sjálfgefin sýn + heildarlisti óbreytt; valkostur B úti), **Q4 YES** (virk-talning innan umfangs).

---

## 1. Disposition M1–M8

| # | Disposition | Hvar í v2 |
|---|---|---|
| M1 | **Samþykkt.** Presentation-only: þekkt yfirborðsfærð verður aðalmerking línu; „Aðgát – tilkynning" hættir að koma í stað hennar. Engin ný flokkun. | §2.1 |
| M2 | **Samþykkt.** Einn samræmdur `joinGapM` samningur, `≤0.005` bókstaflegt, ekkert námundað, engin snap-regla. `===0` fjarlægt úr öllum köflum. | §2.2 |
| M3 | **Samþykkt, með raundæmi** (Holtavörðuheiði á prófunarleiðinni hefur 2 ósannaðar innri samskeytingar → verður *ekki* hluti hóps). Samfella innan og milli runa. Hópun á undan flagged-síun. | §2.3 |
| M4 | **Samþykkt.** Identity-staðfesting í hreinu aðgerðinni (geometryId, from/to, mengi IDBUTUR) auk þess sem opið-ástand hópa er lykilað á identity. | §2.4 |
| M5 | **Samþykkt.** Engin sundurliðun nafna, engin vegalengd. Hópur sýnir upprunaleg kaflaheiti óbreytt. | §2.5 |
| M6 | **Samþykkt.** Þrjú aðskilin invariant-lög (full innri listi / sjálfgefin þétt sýn / heildarsýn). | §2.6 |
| M7 | **Samþykkt.** Skýr aðgreining mælt / hermt / óstaðfest; handvirk próf aldrei skráð sem PASS. | §3 (krit. 16–22) |
| M8 | **Samþykkt.** Afmörkun óbreytt; Step 0 stöðvunarhlið; rauntölur um geometríu þegar fengnar (§4). | §4–§5 |

---

## 2. Samræmd endanleg innleiðingartillaga

### 2.1 M1 — Framsetning færðar (SegmentRow, presentation-only)

Staðreynd úr kóða: pill sýnir `SEGMENT_CATEGORY_LABEL_KEY[displayCategory]`; fyrir yfirborðsflokk `hazard_notice` (t.d. Hálkublettir) verður textinn „Aðgát – tilkynning" þótt engin tilkynning sé til staðar. Eini notandi `SEGMENT_CATEGORY_LABEL_KEY` er `SegmentRow` (kortið notar hann ekki).

Regla (ný lítil hrein aðgerð, t.d. `winterRouteSegmentPrimaryLabel(segment, lang, t)`):
1. `displayCategory = winterRouteSurfaceDisplayCategory(segment)` — **óbreytt**; flokkun/normalization snert ekki.
2. Ef `displayCategory ∈ {passable, hazard_notice}` **og** `!segment.ambiguous` **og** `segmentDataAvailable` **og** yfirborðslýsing (`astandLysing`/`astandLysingEn`, trimmed) ekki tóm → **aðalmerking (pill-texti) = yfirborðslýsingin** (t.d. „Hálkublettir"). Litaflokkur pill kemur áfram úr `categoryPillClass(displayCategory, positiveStyleEligible)` (litur er aldrei eina merkingin; textinn ber merkinguna).
3. Annars (closed, out_of_service, impassable, unknown, ambiguous, enginn data, tóm lýsing) → núverandi flokksmerki **óbreytt**, sama description-lína og í dag.
4. Lýsingarlína er ekki endurtekin ef hún er textalega sú sama og aðalmerkingin (engin tvítekning; núverandi `descriptionIsRedundant` er útvíkkað úr `compact`-only í almennt).
5. **Varðveitt óbreytt:** `winterRouteUnknownAdditionCode` lína (óþekkt viðbótarkóðar), ambiguous-textinn, stale/old merkingar, tilkynningalisti (`winterRouteNoticeStatusPresentation`), „Engin færðargögn…", lokanir.
6. Raunverulegar tilkynningar aðgreindar frá yfirborðsfærð: tilkynningalistinn er áfram sér-blokk (border-top) og fær `aria-label` (nýr i18n-lykill „Tilkynningar"/„Notices") — **engin ný sýnileg fyrirsögn** (hæð); Ripley má krefjast sýnilegrar fyrirsagnar (sjá R-D1).
7. Þéttari uppsetning (A2 úr v1): nafn + pill á einni línu með umbroti; engin upplýsing fjarlægð.

### 2.2 M2 — `joinGapM` samningur (eina API-viðbótin)

Staður: `buildResponseSlices` í `api/winter-route-geometry.js` (eina smíðastöðin; öll 58 köll fara um hana). Áfram additive; engir núverandi reitir breytast.

- Fyrsta slice: `joinGapM: null`.
- Fyrir slice *i>0*: `d = hypot(prevEnd − thisStart)` í upprunalegum EPSG:3057 metrum, þar sem `prevEnd`/`thisStart` eru síðasti/fyrsti hornpunktur slice-anna eftir stefnu (`expandSliceVertices`).
- **Null** ef: lína vantar í `linesById` (t.d. estimated tenging sourceId<0), hornpunktar vantar, eða `x/y` ekki endanleg tala (NaN/±Infinity).
- Annars skilar **mældri fjarlægð óbreyttri** (≥0). Ekkert námundað, ekkert snap. Gildi ≤0,005 er skilað eins og það mælist (ekki umbreytt í 0).
- Frontend-predikat (ein skilgreining, notuð alls staðar): `isLiteralJoin(v) = typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= 0.005`. `null`, `undefined`, NaN, neikvætt, >0,005 → **rýfur** sameiningu.
- Estimated slice (`estimated === true`/`sourceId<0`) og slice án IDBUTUR (`idbutur == null`) **rjúfa alltaf**, óháð `joinGapM`.
- Cross-check próf (CC): `joinGapM` úr vertices samsvarar fyrir geymdu leiðirnar annað hvort ≤0,005 eða einu fjögurra heimiluðu gildanna (16,568 / 16,952 / 21,852 / 34,193 m ±0,01).

### 2.3 M3 — Samfella innan og milli runa; hópun á undan síun

Skilgreiningar: *run* = samliggjandi slices með sama non-null `idbutur`.

Kafli (IDBUTUR) er **gjaldgengur í hópun** aðeins ef allt á við:
- (a) hann er í **einni** run á leiðinni (endurtekinn IDBUTUR í aðskildum runum → ekki gjaldgengur, birtist einu sinni eins og í dag; engin breyting á backend dedup né nýir roadSections);
- (b) **hvert** samskeyti innan runnar er `isLiteralJoin` (ósannað/mælt bil/null innan runnar → kaflinn er *ósannaður* og kynntur sem eigin lína, aldrei sem óslitinn hluti hóps);
- (c) engin slice innan runnar er estimated eða án IDBUTUR;
- (d) kaflinn hefur gögn (`segmentDataAvailable`), `!ambiguous`, enga tilkynningu af neinu tagi (Q1), engan `unknownAdditionCode`, og `category ∈ {passable, hazard_notice}` (closed/out_of_service/impassable/unknown hópast aldrei).

Tveir **nágrannar í akstursröð** (run *k* og *k+1*) sameinast aðeins ef báðir gjaldgengir, samskeytið milli þeirra (`joinGapM` fyrstu slice run k+1) er `isLiteralJoin`, og „birt færðarauðkenni" er eins: sama `displayCategory`, sami `astandYfirbord`-kóði, sami `astandVidbotaruppl`-kóði (bæði tóm eða jöfn), sama `export.isStale`, sama `registration.isOld`. (Auðkenni byggt á kóðum, **ekki** á textajöfnuði.) Allt annað → óbreytt eigin lína; **ef eitthvað vantar → ósamein.**

**Röð aðgerða:** hópun fer fram á *öllum* `roadSections` (akstursröð úr slices); síðan er sjálfgefin sýn síuð: hópur/lína sést í flagged-only sýn ⇔ fulltrúi hópsins uppfyllir `flaggedRoadSegments` (eins fyrir alla meðlimi því flaggar-þættir eru hluti jöfnunarkröfu; prófað sérstaklega).

### 2.4 M4 — Route identity

`groupRoadRuns({ geometry, data })` skilar **engum hópum** (öll röð eins og í dag) nema **allt** staðfest:
1. `geometry.geometryId` og `data.geometryId` eru strengir og **jafnir**; `geometry.from/to === data.from/to`;
2. `geometry.slices` er ekki-tómt fylki;
3. mengi *distinct* non-null `idbutur` úr slices er nákvæmlega jafnt menginu `roadSections[].idButur`, og `roadSections` hafa engin tvítekin `idButur`.
Annars: ósameinuð framsetning (engin villa, engin viðvörun í UI).

Núverandi gæsla styður þetta: `WinterRouteDataView` fær aðeins `dataView.payload` þegar `dataRequestState.key === currentDataKey` (`from|to|option|geometryId`) og `validRouteData` hefur þegar staðfest `data.geometryId === geometryId`. `slices` koma úr **sama** `view.payload` og gaf `geometryId`. Fastar leiðir: engin slices → engin sameining.

Opið-ástand hópa: React-state sem mengi lykla `"${geometryId}|${firstIdbutur}|${lastIdbutur}|${count}"`; breytist geometryId/leið → lyklar passa ekki → allir hópar lokaðir. Þannig erfast opnir hópar aldrei, **án þess** að breyta núverandi hegðun `detailsOpen`.

Próf: leiðarskipti, viðsnúningur (A→B vs B→A), data með eldra/ósamstillt geometryId, mismunandi IDBUTUR-mengi, opið ástand yfir leiðarskipti.

### 2.5 M5 — Hópaheiti

Hópur sýnir: „N kaflar" (i18n, eintala/fleirtala), og undirlínu með **upprunalegu kaflaheiti fyrsta og síðasta kafla í akstursstefnu**, hvort um sig óbreytt (engin sundurliðun á `-`, engin samsetning nýrra heita), tengd með „→". Útvíkkun (`<button aria-expanded aria-controls>` eða `<details>`; ákvörðun CC með rökum) sýnir **alla** meðlimi í akstursröð með upprunalegum heitum. Engin vegalengd (Q2). Ef nöfn vantar (`nameIs/nameEn` tóm) → ekki gjaldgengt í hópun (ósamein).

### 2.6 M6 — Þrjú invariant-lög

1. **Fullur innri listi:** `flatten(model)` = `roadSections` nákvæmlega einu sinni hver (multiset-jöfnuður á `idButur`).
2. **Sjálfgefin þétt sýn:** `flatten(visibleDefault)` = `flaggedRoadSegments(roadSections)` sem mengi, engin tvítekning; **ekki** krafist að talan sé jöfn `roadSections.length`.
3. **Heildarsýn (Sjá alla vegkafla):** `flatten(visibleFull)` = allir upprunalegir `roadSections` einu sinni (engin tvítekning við þétta sýn).
Tilkynningar eru alltaf eigin línur (aldrei inni í hóp) og því sýnilegar án opnunar; DOM-próf telur tilkynningalínur í sjálfgefinni sýn = summa tilkynninga flaggaðra kafla. **Virk-talning** í samantekt = fjöldi *sérstakra* upprunalegra kafla með ≥1 tilkynningu með `status === "active"`; 0 virkar → engin talningarlína (raðirnar sýna útrunnar tilkynningar áfram).

---

## 3. Uppfærð acceptance criteria

**Upplýsingar og sameining**
1. Invariant lög 1–3 (§2.6) sönnuð með prófum, þ.m.t. leið með endurteknum IDBUTUR.
2. Hópur aðeins skv. §2.3; hvaða brot sem er á gjaldgengi (a–d), samskeyti (`isLiteralJoin`), eða identity (§2.4) → engin sameining.
3. Same-condition einn og sér nægir ekki: próf með tveimur nágrönnum, sama færð en `joinGapM` ∈ {`null`, `undefined`, NaN, −1, 0,006, 16,568} → aðskildir.
4. Kafli með ósannað innra samskeyti, mælt innra bil eða estimated/null-IDBUTUR slice í runu → eigin lína (próf).
5. Endurtekið IDBUTUR í aðskildum runum → eigin lína, birtist einu sinni, rýfur nágranna (próf).
6. Hvers kyns tilkynning (active/expired/óþekktur gildisstaða), lokun, óþekkt, ambiguous, vantar-gögn → eigin lína, sýnileg án smells.
7. Viðsnúin leið: hópar og „fyrsti→síðasti" speglast í akstursstefnu; leiðarskipti/eldra geometry-svar → engir hópar og enginn opinn hópur erfist.
8. Fastar leiðir (engin slices): engin sameining; M1 framsetning og þétt röð gilda.
9. Engin vegalengd hópa birt; engin sundurliðun nafna.

**Framsetning (M1)**
10. Pill á línu með þekkta yfirborðsfærð (passable/hazard_notice) sýnir yfirborðstextann; textinn „Aðgát – tilkynning" birtist **ekki** á línu án tilkynningar. Sama merking aldrei tvisvar í sömu línu.
11. Closed/out_of_service/impassable/unknown/ambiguous/enginn-data: merkingar og lýsingar **óbreyttar**; `unknownAdditionCode`, stale/old merkingar og tilkynningastaða óbreytt. Test á núverandi flokkunarföll óbreytt (engin ný flokkun).
12. IS + EN textar yfirfarnir.

**Tilkynningatalning**
13. Samantekt telur aðeins sérstaka upprunalega kafla með ≥1 `status === "active"` tilkynningu; útrunnar/óþekktar teljast ekki en eru áfram sýnilegar.

**API (M2)**
14. `joinGapM` samkvæmt §2.2; hrein unit próf: fyrsta slice `null`; ógild/vantar → `null`; mælt gildi óbreytt (engin námundun, 0,004 helst 0,004); cross-check við fjögur heimiluðu gildin.
15. Engir núverandi reitir svarsins breytast (snapshot/skemapróf).

**Aðgengi (M7) — aðgreint eftir sönnunarstigi**
16. Contrast (WCAG 1.4.3 texti, 1.4.11 non-text, 1.4.1 litur ekki eina merkingin): **mælt** með skriptu í ljósum ham; dökkur hamur **mældur ef** hann er studdur á síðunni, annars skráð „ekki prófað".
17. Snertiflötur: markmið verkefnis **44×44 CSS px** fyrir víxlhnapp og hóp-útvíkkun; WCAG 2.5.8 lágmark **24×24** eða gild undantekning. Mæla `getBoundingClientRect` fyrir/eftir; skrá hvort 44 náðist.
18. Lyklaborð: Tab-röð, Enter/Space á víxlhnöppum, `:focus-visible` með **raunverulegum Tab-fókus** (ekki forritaleg `.focus()` — v1 mæling var ófullnægjandi), fókus ekki hulinn (2.4.11; sticky header athugaður), rökrétt lesröð í DOM.
19. `aria-expanded`/`aria-controls` rétt í DOM-prófi og Playwright-aria-snapshot (**mælt**); **raunveruleg skjálesaraprófun (NVDA/VoiceOver) = ÓSTAÐFEST** nema Róbert framkvæmi hana; skráð sem óstaðfest, ekki PASS.
20. 320 CSS px reflow (1.4.10): viewport 320 px, engin lárétt skrun (**mælt**).
21. 200% textastækkun (1.4.4): **mæld með hermun** (root `font-size` 200%) og merkt sem slík; **ekki jafnað við raunverulegan browser-zoom** né viewport/deviceScaleFactor. Raunverulegur browser-zoom 200%/400% = ÓSTAÐFEST nema framkvæmt handvirkt.
22. Handvirk próf sem ekki eru framkvæmanleg → „ÓSTAÐFEST" í `cc-report.md`, aldrei PASS.

**Próf og mælingar (M8)**
23. Markviss próf + viðeigandi regression + `eslint .` + `vite build`; engin full routing matrix, engin ný dependency, engin umfangsmikil abstraction.
24. **Fyrir/eftir:** sama fixture (`audit/measure-before.mjs` óbreytt: Rauðavatn→Akureyri, gervi-upstream „winter"/„clear" prófílar, `Rauðavatn→Selfoss`), sama route identity, sömu viewports (320/375/390 IS, 390 EN, 1280 EN), sömu mælingaaðferð. (Athugið: `measure-before.mjs`/`corpus.mjs`/`boundaries-akureyri.mjs` innihalda sandbox-slóðir og stubb-upstream; CC aðlagar aðeins slóðir, ekki mælingarlogík.) Skrá: listahæð, fjölda raða, upphaf veðuryfirlits, fjölda upprunalegra kafla, fjölda og innihald tilkynninga, skjáskot. Ekkert uppgefið þjöppunarmarkmið.
25. Að minnsta kosti **ein raunveruleg geometríustudd sameining** og **ein synjun vegna bils/gagnagats** staðfest á geymdri geometríu (sjá §4).
26. Varðveitt: #509 textaval í `PlaceField`, kort, röð veðuryfirlits, flokkun, veitur — engin afskipti (diff-athugun).

---

## 4. Ný sönnunargögn fyrir M8 (read only, geymd geometría)

**Raunveruleg geometríustudd sameining er möguleg.** Prófunarleiðin Rauðavatn→Akureyri (`akureyri:via-holtavorduheidi`, 80 slices, 22 kaflar, 22 runur, engin endurtekin IDBUTUR, 0 estimated, 0 null-IDBUTUR):
- Samskeyti milli ólíkra IDBUTUR: **20 af 21 bókstaflega samliggjandi** (≤0,005 m); **0 mæld bil**; **1 óþekkt** (904050037 Baulan–Norðurá → 904060037 Holtavörðuheiði).
- Samskeyti innan sama IDBUTUR: 56 bókstafleg, 0 bil, **2 óþekkt — bæði innan Holtavörðuheiðar (904060037)**.
- Afleiðing (M3 í raun): Holtavörðuheiði er **ósönnuð** (óþekkt samskeyti bæði inn og út) → eigin lína, aldrei hluti hóps. Í gervi-„winter" prófílnum eru Borgarnes–Baulan (904040037) og Baulan–Norðurá (904050037) bæði „Hálkublettir", án tilkynninga, með bókstaflegt samskeyti og sannaða innri samfellu → **gjaldgengur hópur** (14 → 13 raðir á þeirri fixture; ég lofa engu um mæld gildi). Melasveit sameinast ekki (Hafnarfjall í milli).
- Raunveruleg **synjun vegna mælds bils**: Vík→Grindavík (valkostur 0): slice 46→47, Miklabraut 903090037 → Hafnarfjarðarvegur 914500037, **16,568 m** (heimilaða Ártúnsbilið) → rýfur. Raunveruleg bókstafleg dæmi sömu leiðar: Vík 801100037 → Reynisfjall 901040037 (≤0,005 m); innri samfella Dyrhólavegur–Steinar 901050037 slices 3→4 (0 m).
- Hlutföll (356 Vík/Grindavík leiðir, úr v1): 96,6% marka milli IDBUTUR bókstaflega samliggjandi; bilin eru eingöngu heimiluðu fjögur gildin.

**Stöðvunarskilyrði Ripley uppfyllt í þá átt að halda áfram:** raunveruleg geometría styður sameiningu. Heiðarlegt mat: á *þessari* fixture er hrein sameining lítil (≈1 röð); megináhrif þéttingar á fixture koma frá þéttari röð (§2.1 lið 7). CC skal samt skrá raunverulegar mældar tölur.

---

## 5. Afmarkaður execution prompt fyrir CC (gildir aðeins eftir PASS + heimild Róberts)

> **Ticket #508 — Þjappa færðarlista og sameina samliggjandi kafla (Winter Route)**
> Hörð mörk: ekki stage/commit/push/deploy; ekki loka miða; engar breytingar utan afmörkunar. Skilaðu `cc-report.md` með breytingalista, diff, prófniðurstöðum, fyrir/eftir mælingum og skjáskotum, og skráðu óstaðfest atriði sem ÓSTAÐFEST.
>
> **Step 0 (gate, áður en kóði er skrifaður):** keyrðu `docs/ai/tasks/ticket-508/audit/corpus.mjs`-aðferðina á Rauðavatn→Akureyri og Vík→Grindavík og staðfestu §4 (a: ≥1 bókstafleg samskeyti milli tveggja gjaldgengra kafla; b: ≥1 mælt bil). Ef raunveruleg geometría styður enga sameiningu → **STOPP**, skráðu niðurstöðu í `cc-report.md`, ekki auka gagnaumfang.
>
> **1. API (api/winter-route-geometry.js, `buildResponseSlices` eingöngu):** additive `joinGapM` skv. §2.2 (fyrsta `null`; ógilt/vantar/estimated-án-línu `null`; annars mæld fjarlægð óbreytt, **ekki** námunda, **engin** snap-regla). Engir núverandi reitir breytast.
>
> **2. Hrein aðgerð `src/lib/winterRoadRuns.js`:** `isLiteralJoin`, `groupRoadRuns({ geometry:{geometryId,from,to,slices}, data:{geometryId,from,to,roadSections} })` skv. §2.3–§2.5. Öruggt sjálfgefið: engin sameining. Skilar akstursröð `{type:"section"|"group", members}`. Hópun á undan flagged-síun.
>
> **3. UI (`src/pages/WinterRoute.jsx`, `src/i18n/translations.winterRoute.js`):** sendu `view.payload` slices/geometryId (aðeins ekki-fastar leiðir) til `RoadOverviewSection`; M1 framsetning (§2.1) í `SegmentRow`; hópröð með „N kaflar", „fyrsti → síðasti" (upprunaleg heiti) og aðgengilega útvíkkun; opið-ástand lykilað á identity (§2.4); virk-talning (§2.6); toggle: contrast ≥4,5:1, snertiflötur 44 px markmið, `focus-ring`. IS+EN lyklar.
>
> **Má ekki:** breyta routing/geometry assembly, flokkun/normalization (`winterRouteRoadConditionCodes.js`), veitum, spá, korti, röð veðuryfirlits, áhættumati/ETA/hjáleiðum, backend dedup; engin samanlögð vegalengd; engin ný dependency; ekkert almennt abstraction; varðveita #509 og aðra virkni.
>
> **Próf:** viðmið 1–15 og 23–26 (unit fyrir `joinGapM`/`isLiteralJoin`/`groupRoadRuns`; regression fyrir tilkynningar/lokanir/óþekkt/virk-talning/M1 framsetningu; fastar leiðir; IS+EN). Aðgengi: viðmið 16–22 með skýrri aðgreiningu mælt/hermt/ÓSTAÐFEST. Fyrir/eftir með óbreyttu `audit/measure-before.mjs` (§3 krit. 24). Keyrðu `vitest run` (markviss + viðeigandi regression), `eslint .`, `vite build`; skráðu úttak óbreytt.

---

## 6. Líklegar skrár til breytingar
`api/winter-route-geometry.js` + `api/winter-route-geometry.test.js` · `src/lib/winterRoadRuns.js` (ný) + `.test.js` (ný) · `src/lib/winterRoutePresentation.js` (M1 label-aðgerð, virk-talning ef flutt) + `.test.js` · `src/pages/WinterRoute.jsx` · `src/i18n/translations.winterRoute.js` · `src/pages/WinterRoute.test.jsx`, `WinterRouteOverview.test.jsx`, `WinterRouteFixed.test.jsx` · einnota mælingarskrá fyrir/eftir (utan repo eða undir `docs/ai/tasks/ticket-508/`).
Ekki snerta: `WinterRouteMap*.jsx`, `api/_lib/winterRoute/*`, `winterRouteRoadConditionCodes.js`, `PlaceField` #509-kóði.

## 7. Eftirstandandi áhætta / blockers

- **R-D1 (ákvörðun Ripley):** nægir `aria-label` á tilkynningalistanum til að „aðgreina tilkynningar frá yfirborðsfærð" (M1), eða krefst hún sýnilegrar fyrirsagnar (kostar ~16–20 px á línu með tilkynningu)? Tillaga: aria-label núna, sýnileg fyrirsögn aðeins ef Ripley krefst.
- **R-D2:** ef yfirborðslýsing (`astandLysing`) er ekki einstök á milli ólíkra `astandYfirbord`-kóða gæti pill-texti tveggja ólíkra kóða orðið eins. Hópun er varin (byggð á kóðum), en CC skal skrá slík tilvik úr fixture/gögnum.
- **Gagnatakmörkun:** raunverulegur ávinningur sameiningar ræðst af lifandi færð; mælingar nota gervi-upstream. Fix fyrir/eftir sýna uppbyggingu, ekki raunveruleg hlutföll.
- **Aðgengi:** raunverulegur skjálesari og raunverulegur browser-zoom eru **ÓSTAÐFEST** nema Róbert framkvæmi handvirkt — má ekki skrá sem PASS.
- **Heimildir:** texti #508 og UX-handbók voru ekki aðgengileg mér (v1 §0); Ripley hefur staðfest samræmi (Review PARTIAL). Ég treysti þeirri staðfestingu.
- **Hreinleiki:** engin kóðabreyting gerð í repo Róberts; öll mæling/greining var í einangruðu afriti (sandbox).

## 8. Beiðni um gate
Óska eftir **PASS / PARTIAL / BLOCKED** á þessa v2. Eftir PASS bíð ég eftir heimild Róberts áður en innleiðing hefst.
