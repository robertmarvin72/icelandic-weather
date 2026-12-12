# Ticket #508 — Jonesy READ ONLY audit + afmörkuð innleiðingartillaga (v1)

Höfundur: Jonesy (rannsókn). Móttakandi: Ripley ChatGPT (óháð tæknirýni + UX/UI gæðavörður).
Staða: **READ ONLY. Engin kóðabreyting gerð í repo Róberts. Innleiðing hefst ekki fyrr en Ripley gefur PASS og Róbert veitir heimild.**
Engin commit, push eða deploy.

Meginregla: *Draga úr upplýsingaflækju, ekki upplýsingamagni.*

---

## 0. Takmarkanir (lesist fyrst)

1. **Texti #508 náðist ekki.** `gh` token ógilt og WebFetch rate-limited. Ég byggi á (a) spec-textanum sem Róbert límdi, (b) lýsingu Ripley á miðanum í `prompt-review.md` v2. Ripley/Róbert: staðfestið að ekkert í miðanum stangist á við §5–§6.
2. **UX/UI handbók v0.1.0 fannst ekki** í vinnumöppunni (`docs/` hefur ai, analytics, dev, lessons, northern-lights, payments, planning, research, weather-voice). Ég rýndi eftir átta viðmiðunum í spec (Mobile First, Cognitive Load, Visual Hierarchy, Progressive Disclosure, WCAG 2.2 AA, Consistency, Weather Data Transparency, Decision Support), ekki eftir handbókartexta.
3. **Grunnlínumælingar nota gervi-upstream gögn** (Vegagerðin færðar-feed og Open-Meteo stubbuð). Raunverulegir geometry/data handlers, raunveruleg geymd geometría, raunverulegur Chromium. Þær sýna *uppbyggingu og hæðir*, ekki raunverulega vetrarfærð.
4. **Ekki prófað:** raunveruleg tæki, skjálesari, 200% vafra-zoom, dark mode contrast, raunveruleg færðargögn. Hlutfall kafla sem *raunverulega* sameinast í lifandi færð er **ekki mælanlegt offline** — ég set ekkert þjöppunarmarkmið.
5. Fókus-mæling á „Sjá alla vegkafla" er **ófullnægjandi** (forritaleg `.focus()` eftir smell, `:focus-visible` = false). Sjá §1.5.

---

## 1. Current State Audit

### 1.1 Gagnaflæði
- `RoadOverviewSection({ data })` (`WinterRoute.jsx` ~880) fær aðeins road API payload (`data.roadSections`, `data.roadMeta`) — **engar geometry slices**.
- Sjálfgefinn listi = `flaggedRoadSegments(roadSections)`: category ≠ passable, `segmentDataAvailable === false`, einhver tilkynning, eða export stale (>30 mín) / registration old (>24 klst).
- „Sjá alla vegkafla" (`aria-expanded`, `aria-controls="winter-route-road-details"`) víxlar yfir í alla `roadSections`.
- `SegmentRow` (~195): spjald með nafni + pill (flokkur) + lýsingu (yfirborðstexti) + tilkynningalista + stale/old badges.
- `RoadOverviewSection` er **á undan** tímasleða/veðurspá í DOM (#492 hönnun).
- Fastar leiðir (`routeId`): `payload.segments → roadSections`, **engin slices**.

### 1.2 Röð og samfella gagna (aðalatriði fyrir tæknilega gátt)
- Backend safnar `idButurSections` eftir **fyrsta IDBUTUR á heimsvísu** (`ringOptionsRoute.js`, `borgarnesRingRoute.js` o.fl.). Því er `roadSections` **ekki akstursröð** þegar IDBUTUR endurtekur sig, og endurtekinn IDBUTUR verður *einn* kafli.
- Geometry `slices` (`buildResponseSlices`, `api/winter-route-geometry.js` ~300) eru í akstursröð með `sourceId, idbutur, tier, veghluti, name, direction, fromIndex, toIndex, lengthM, evidenceRef, estimated(sourceId<0)`.
- `buildCoordinates` sleppir fyrsta punkti hverrar síðari slice → **samskeyti/bil sjást ekki í slices í dag**. Heimiluð metra-bil (Kópavogur 21,852 / Ártún 16,568 m; Hafnarfjörður 34,193 / 16,952 m) eru aðeins lögð við `lengthM`/`policyVersion`.
- `buildResponseSlices` er **eina** smíðastöðin (58 köll, öll í sömu aðgerð) → ein viðbót nær yfir allar leiðir.
- `expandSliceVertices(slice, linesById)` er þegar til og gefur upprunalega (native, metrar) hornpunkta → útreikningur á bili milli slices er framkvæmanlegur án nýrra gagna.

### 1.3 Gögn: samfella (án nettengingar, raunverulegir resolverar; 356 Vík+Grindavík leiðir)
| Mæligildi | Niðurstaða |
|---|---|
| Kaflar á leið (IDBUTUR) | min 4 · miðgildi 34 · p90 46 · max 51 (vik→raufarhofn) |
| Slices á leið | miðgildi 100 · max 155 |
| Leiðir með endurteknum IDBUTUR í ósamliggjandi röðum | **243 / 356** (grindavík 173/178, vík 70/178) |
| Leiðir með null-idbutur/estimated slices (sourceId<0) | **296 / 356** |
| Mörk milli *ólíkra* IDBUTUR | 11 547 bókstaflega samliggjandi (≤5 mm) · 247 mæld bil · 158 óþekkt XY |
| Mæld bil | aðeins 4 gildi: 16,568 / 16,952 / 21,852 / 34,193 m = nákvæmlega heimiluðu bilin (180 leiðir) |
| Mörk innan *sama* IDBUTUR | 21 114 bókstaflega · 4 bil · 316 óþekkt |

Ályktun: ~96,6% marka milli IDBUTUR eru sannanlega samliggjandi, og bilin eru eingöngu þau sem Róbert hefur heimilað. En endurteknir IDBUTUR og estimated tengingar eru *algeng*, svo sameiningarreglur **verða** að meðhöndla þau eða tapa/tvítelja upplýsingar.

### 1.4 Grunnlínumælingar (UI; gervigögn; Chromium; sama leið/gögn fyrir/eftir)
Leið: Reykjavík (Rauðavatn) → Akureyri (22 kaflar, 80 slices) nema annað sé tekið fram. Prófíll „winter": fyrstu 20% greiðfært, 20–60% hálkublettir, 70–82% hálka, einn LOKAÐ, ein vantar-færðarlína, ein registration >24 klst, virk SNJOKOMA+STORHRID, útrunnin THOKA.

| Skjár | Raðir (sjálfgefið) | Hæð lista (px) | Sleði/veðuryfirlit byrjar (px frá toppi) | Allir kaflar opnir: raðir / hæð | Lárétt overflow |
|---|---|---|---|---|---|
| 320 IS | 14 | 1566 | 2692 | 22 / 2222 | nei |
| 375 IS | 14 | 1374 | 2440 | 22 / 2006 | nei |
| 390 EN | 14 | 1374 | 2456 | 22 / 1950 | nei |
| 1280 EN | 14 | 1218 | 2436 | 22 / 1766 | nei |
| 375 IS, *clear* prófíll | 0 | 0 | 1132 | 22 / 1576 | nei |
| 390 IS, stutt leið (Rauðavatn→Selfoss, 5 kaflar) | 4 | 398 | 1420 | 5 / 492 | nei |

Raðahæðir á 375: 70–159 px (miðgildi ~78–106). Tilkynningar í „winter": 2 (snjókoma, stórhríð á sama kafla) + 1 útrunnin þoka. Samantektarlína segir „2 kaflar með tilkynningum" — **telur útrunna tilkynningu með**.

Skjáskot (í `audit/before/`): `*-default.png` og `*-all.png` fyrir hverja röð að ofan. Mælingar: `before-measurements.json`.

Dæmi úr 375 IS skjáskoti (röð í lista): Hvalfjarðargöng–Grundartangi · Melasveit · Hafnarfjall (óþekkt) · Borgarnes–Baulan · Baulan–Norðurá · Holtavörðuheiði · Staðarskáli–Hvammstangavegur (lokað) · … Þrír samliggjandi kaflar (Borgarnes–Baulan, Baulan–Norðurá, Holtavörðuheiði) hafa sama „Hálkublettir", engar tilkynningar → *frambjóðendur* til sameiningar (ef samskeyti sannast bókstaflega). Melasveit sameinast **ekki** Borgarnes–Baulan því Hafnarfjall (óþekkt) er á milli.

### 1.5 Aðgengi (mælt, 375 IS og 1280 EN, ljós hamur)
| Þáttur | Gildi | Mat |
|---|---|---|
| „Sjá alla vegkafla" hnappur (14 px/500, sky-600 á hvítu) | **3,98 : 1** | **Fellur** AA (4,5:1 fyrir venjulegan texta) |
| Stærð hnapps | 108×20 px (IS) / 146×20 px (EN) | <24 px hátt. WCAG 2.5.8 spacing-undantekning *líklega* uppfyllt (hnappur stendur einn) en ekki sannreynt; ≪44 px fyrir síma |
| Nafn kafla (16 px) | 14,59 : 1 | OK |
| Pill: Aðgát/Óþekkt/Lokað/Greiðfært (12 px/600) | 6,36 / 6,92 / 6,85 / 9,45 : 1 | OK |
| Lýsing (14 px) | 7,57 : 1 | OK |
| Tilkynningalína (12 px) | 7,57 : 1 | OK |
| Aukalínur (12 px: „óháð völdum spátíma", „keyrði gögnin út") | 4,72 : 1 | OK (naumt) |
| Fókushringur á hnapp | **Ekki staðfest.** Hnappurinn hefur ekkert `focus-ring` utility; vafra-default ætti að gilda | Þarf lyklaborðsmælingu (Tab) í CC-prófi |

Litur er ekki eina merkingin: pill er alltaf með texta. Engin lárétt overflow á 320.

---

## 2. UX/UI Assessment (gegn viðmiðunum)

| Viðmið | Niðurstaða |
|---|---|
| **Mobile First / Cognitive Load** | Hver kafli er fullt spjald (70–159 px). Á 320–390 px fer listinn 1,4–1,6 þús. px og veðuryfirlit byrjar 2,4–2,7 þús. px niður. Mestur kostnaður er *línuhæð og endurtekning* („Aðgát – tilkynning" + „Hálkublettir" á hverri röð), ekki fjöldi raða eingöngu. |
| **Visual Hierarchy** | Pill sýnir almennan flokk („Aðgát – tilkynning") en sértæk færð („Hálkublettir") er í aðskilinni línu. Það *blandar saman* yfirborðsástandi og „tilkynningu". Athugasemd, **utan umfangs** (flokkun/merkimiðar má ekki breyta í #508) → leggja til sér miða. |
| **Progressive Disclosure** | Núverandi víxlun flagged ↔ allt er gróf. Hún sýnir ekki *hvar* ástand breytist né hversu margir greiðfærir kaflar liggja á milli. Tillaga A leysir ekki það (sjá valkost B). |
| **WCAG 2.2 AA** | Einn mældur galli: toggle-hnappur 3,98:1. Stærð og fókus þarf að sannreyna. |
| **Consistency** | Raðir eru einsleitar; sameinuð röð verður að nota sama pill/orðaforða, ekki nýjan flokk. |
| **Weather Data Transparency** | Mikilvægast: tilkynningar, lokanir, vantar-gögn og óþekkt eru í dag *sýnileg án smells* (flagged). Sameining má **ekki** fela þau → þau brjóta alltaf sameiningu. Útrunnin tilkynning telst í samantekt sem „tilkynning" — misvísandi (sjá §3.4). |
| **Decision Support** | „Hvar breytist ástandið" er óleyst í dag og verður áfram að hluta óleyst með A; sjá B. Vegalengd kafla/hóps (úr `slices.lengthM`) myndi hjálpa — borið undir Ripley (Q2). |
| **Road vs forecast aðgreining** | Haldast óbreytt (færð: „Nýjasta færðarstaða, óháð völdum spátíma"; spá fyrir valinn tíma neðar). Ekki snert. |
| **IS + EN** | Allar nýjar línur þurfa þýðingu í `translations.winterRoute.js`; EN texti er lengri (toggle 146 vs 108 px) — mælt á 390 EN. |

Heiðarlegt mat á ávinningi: í gervi-prófílnum myndi *rakin* sameining aðeins fækka 14 → ~12 röðum (prófíllinn víxlar ástandi og hefur óþekkt/lokaða kafla). Raunverulegur ávinningur *af sameiningu* ræðst af löngum samræmdum köflum í lifandi færð. **Þéttari röð (A2) skilar vissum ávinningi óháð gögnum.**

---

## 3. Technical Feasibility Assessment

3.1 **Sameining byggð á raunverulegri samliggjandi legu er framkvæmanleg** en krefst viðbótargagna: slices í akstursröð + sönnun á samskeyti. Í dag sést samskeyti ekki (§1.2). Án þess er „sama ástand + nágranni í `roadSections`" **ófullnægjandi og rangt** (röð er ekki akstursröð; endurteknir IDBUTUR).

3.2 **Lágmarks API-viðbót (heimiluð af Róberti, sjá v2 prompt):** `joinGapM` á slice (additive):
- fyrsta slice: `null`;
- annars: fjarlægð í upprunalegum EPSG:3057 metrum milli *síðasta* hornpunkts fyrri slice (eftir stefnu) og *fyrsta* hornpunkts þessarar, reiknuð úr `expandSliceVertices`;
- óþekkt/ógilt/vantar línu (t.d. estimated connector) → `null`, **aldrei 0**;
- `≤ 0,005 m` telst bókstaflega samliggjandi; annars mæld fjarlægð (heimiluðu bilin).
- Eitt breytingarsvæði: `buildResponseSlices` (þarf `index`; nota `slices.map((s,i)=>…)` og fyrri slice).
- Frambeinlega samhæft: engin núverandi reitur breytist; frontend teiknar ekki úr slices í dag (`GeometryResultView` birtir þær ekki).

3.3 **Sameiningarregla (frontend, hrein aðgerð):** gengið í gegnum `slices` í akstursröð → *runs* (samliggjandi slices með sama `idbutur`). Tveir nágrannar-runs mega sameinast í hóp aðeins ef **allt** eftirfarandi á við:
1. `joinGapM === 0` (≤0,005) — `null`, estimated eða mælt bil (>0) **rjúfa**;
2. báðir IDBUTUR koma fyrir í *einni* run á leiðinni (endurteknir IDBUTUR rjúfa og birtast eins og í dag — einu sinni, á fyrstu stöðu);
3. báðir kaflar eru með staðfest gögn (`segmentDataAvailable !== false`), ekki lokaðir, ekki óþekkt ástand;
4. sama birt flokkun + sama yfirborðstexti (`winterRouteSurfaceDisplayCategory` + lýsing) **og** sama ferskleikastaða (stale/old flögg eins);
5. hvorugur hefur tilkynningu (sama hvaða status) — kaflar með tilkynningar/útrunnar tilkynningar birtast áfram sem eigin raðir;
6. engin estimated slice (sourceId<0) er innan hópsins.
Hvaða kafli sem uppfyllir ekki 1–6 → óbreytt eigin röð. **Ef gögn vantar → ósamein (öruggt sjálfgefið).**

3.4 **Tilkynningatalning:** telja aðeins `notice.status === "active"`, og *sérstaka* upprunalega IDBUTUR með slíka. Núverandi talning (allar tilkynningar, líka útrunnar) er rangnefni — litið á sem leiðréttingu innan #508 því samantektin þarf að vera *sönn* fyrir þjappaðan lista. Útrunnar tilkynningar haldast sýnilegar í sinni röð (með „útrunnin" merkingu eins og í dag).

3.5 **Akstursstefna:** `slices` eru þegar í akstursröð í báðar áttir (`direction` á slice) → hópar og raðir fylgja akstri sjálfkrafa; prófa þarf öfuga leið (Selfoss→Rauðavatn o.fl.).

3.6 **Fastar leiðir (engin slices):** engin sameining; aðeins þétt röðun (A2). Það er rétt og öruggt, ekki gloppa.

3.7 **Engar breytingar** þarf á: gagnaveitum, leiðarsamsetningu, flokkun færðarkóða, spá, korti (`WinterRouteMap` notar `roadSections` óbreytt).

3.8 **Tvítalning/tap:** hópur geymir *lista* upprunalegra kafla (nöfn, IDBUTUR, `lengthM`); allir meðlimir eru aðgengilegir í hópröðinni (sjá §5) og fjöldi (n) = lengd listans. Invariant fyrir próf: summa meðlima yfir allar raðir = fjöldi upprunalegra `roadSections`; hver IDBUTUR kemur fyrir nákvæmlega einu sinni.

---

## 4. Risks and Edge Cases

| # | Áhætta / jaðartilvik | Mótvægi |
|---|---|---|
| R1 | Endurteknir IDBUTUR (243/356 leiðir) → `roadSections` ≠ akstursröð, einn kafli á tveimur stöðum | Rjúfa sameiningu; sýna kafla einu sinni eins og í dag; ekki endurraða |
| R2 | Estimated tengingar (296/356 leiðir; sourceId<0, `idbutur` null) | Rjúfa; aldrei telja meðlim |
| R3 | Heimiluð bil (16,6–34,2 m) | Rjúfa sameiningu (`joinGapM>0`); *aldrei* þykjast samliggjandi |
| R4 | `joinGapM` ógilt/NaN/neikvætt/vantar (eldri svar, cache) | Meðhöndla sem `null` → ósamein; ekki kasta villu |
| R5 | Sama ástand en ólíkur ferskleiki / ólíkar tilkynningar | Rjúfa (reglur 4–5) |
| R6 | Lokun/óþekkt/vantar-gögn | Rjúfa og sýna sem eigin röð (sýnilegt án smells) |
| R7 | Hópur með mörgum köflum felur nöfn | Nöfn aðgengileg (sjá §5) og sýna fyrsta–síðasta nafn; ekki nýtt „ástand" |
| R8 | Þéttari röð eykur smell-/snertisvæði vandamál | Lágmark snertisvæði fyrir víxlhnapp/hóp-viðmót; mæla fyrir/eftir |
| R9 | EN textar lengri → umbrot | Prófa 320/375/390 EN |
| R10 | Gamall cache án `joinGapM` | R4 |
| R11 | Samantektarlína breytist (tilkynningatalning) | Prófa stöðu active/expired; skýra í CC-skýrslu |
| R12 | Scope creep: pill-merkimiðar, röð veðuryfirlits, nýir flokkar | **Utan umfangs** (§7) |

---

## 5. Proposed Implementation Approach (afmörkuð; tillaga A)

**A1 — gögn (backend, eitt svæði):** `joinGapM` í `buildResponseSlices` (§3.2). Engin önnur API-breyting.

**A2 — þétt röð (frontend, upplýsingar óbreyttar):** `SegmentRow` fær þéttari uppsetningu: nafn og pill á sömu línu (umbrot leyft), yfirborðstexti beint undir án aukalínu-bils, tilkynningar áfram sýnilegar, stale/old badges áfram sýnilegir. Engar upplýsingar fjarlægðar. Markmið: lægri radhæð án þess að tapa gögnum — mælt, ekki lofað.

**A3 — sameining (frontend):** ný hrein aðgerð (`src/lib/winterRoadRuns.js` + próf) `groupRoadRuns(slices, roadSections)` → röð af `{type:"section"|"group", members:[…]}` samkvæmt §3.3. `RoadOverviewSection` fær `slices` frá `view.payload.slices` (aðeins fyrir ekki-fastar leiðir; annars `null`). Hópröð sýnir: sameiginlega færð (sama pill/texti), „N kaflar", spönn „Fyrsta nafn → Síðasta nafn" (+ heildarvegalengd ef öll `lengthM` gild — Q2), og `<details>`/`aria-expanded` hnapp sem sýnir alla meðlimi með nöfnum (lyklaborð/skjálesari sjálfgefið rétt). Hópur sýnir **engar** tilkynningar því hópur inniheldur engar.

**A4 — a11y lagfæring:** toggle: litur sky-700 (≥4,5:1 ljós; staðfesta dökkan ham), lágmarks snertisvæði (`min-h` ~44 px á síma), `focus-ring` utility (er þegar til í `index.css`).

**A5 — tilkynningatalning:** aðeins `active` (§3.4).

**A6 — þýðingar:** IS/EN lyklar í `translations.winterRoute.js` (t.d. „N kaflar", „Sýna kafla", „Fela kafla").

**Valkostur B (ekki í A, til ákvörðunar Ripley/Róberts):** sýna *alla* leiðina í akstursröð með greiðfærum köflum þjöppuðum í eina línu („Greiðfært · 5 kaflar") svo sjáist hvar ástand breytist. Það breytir sjálfgefinni samsetningu listans (nú flagged-only) og er stærra UX-ákvörðun; **mæli ekki með nema Ripley kalli eftir því vegna Decision Support.**

**Utan A (ábendingar):** veðuryfirlit er >2400 px niðri á 375 (röð í DOM er #492 hönnun) — sér miði ef þarf.

---

## 6. Acceptance Criteria

**Upplýsingar**
1. Ekkert tapast, ekkert tvítalið: fjöldi meðlima allra raða = fjöldi upprunalegra `roadSections` (próf-invariant); hver IDBUTUR einu sinni.
2. Allar tilkynningar (nöfn, texti, staða active/expired), lokanir, óþekkt og vantar-gögn eru sýnileg **án aukasmells** (óbreytt frá núverandi sjálfgefinni sýn).
3. Útrunnin tilkynning er enn sýnileg og merkt útrunnin; samantekt telur aðeins virkar.
4. Stale/old merkingar óbreyttar fyrir hvern kafla; hópur inniheldur aðeins kafla með sömu stöðu.

**Sameining**
5. Hópur aðeins ef allar reglur §3.3 uppfylltar; öll önnur tilfelli = óbreytt röð.
6. Sama færð ein og sér nægir ekki (próf: tveir nágrannar með sömu færð en `joinGapM>0` / `null` / estimated → aðskildir).
7. Röð fylgir akstursstefnu í báðar áttir; stefna snúin → hópar speglast rétt.
8. Leið þar sem ekkert sameinast → engin hópröð, engin villa.
9. Fastar leiðir án slices → engin sameining, þétt röð virkar.

**UX/aðgengi**
10. Litur er aldrei eina merkingin; allur texti ≥4,5:1 (ljós; dökkur athugaður ef dark mode er studdur á síðunni).
11. Snertisvæði víxlhnappa mæld fyrir/eftir; engin minnkun; hópvíxlhnappur nothæfur með lyklaborði (Tab/Enter/Space) og með réttu `aria-expanded`/`aria-controls` eða `<details>`.
12. Virkar IS + EN; engin lárétt overflow á 320/375/390; nothæft við 200% textastækkun (aðferð skráð heiðarlega: vafra-zoom 200% eða emulation).
13. Veðurspá fyrir valinn tíma og færðarstaða eru áfram skýrt aðskilin (texti/uppsetning ekki snert).
14. Fyrir/eftir mælingar skráðar án *uppgefins þjöppunarmarkmiðs*: listahæð (px), fjöldi renderaðra raða, upphafsstaða veðuryfirlits (px), fjöldi upprunalegra kafla, fjöldi og innihald tilkynninga, skjáskot (sama leið/gögn/skjástærð).

**Próf**
15. Unit: `joinGapM` (bókstaflegt, mælt bil, `null`, estimated), `groupRoadRuns` (allar reglur, öfug stefna, endurteknir IDBUTUR, engin sameining, innvörðun invariant).
16. Regression: tilkynningar/lokanir/óþekkt birtast eins og áður; stutt og löng leið; samantektartalning.
17. Allt `vitest run`, `eslint`, `vite build` grænt; Playwright mælingar á 320/375/390/desktop IS+EN.

---

## 7. Utan umfangs (óbreytt frá spec)
Nýjar veitur, leiðarútreikningur, áhættumat, ETA, hjáleiðir, spábreytingar, nýir eiginleikar utan færðarlista, almenn endurskrifun/abstraction, full WCAG vottun, endurnýjun pill-merkimiða/flokkunar, röð veðuryfirlits.

---

## 8. Bounded implementation prompt fyrir CC (drög; gildir **aðeins eftir PASS + heimild Róberts**)

> **Ticket #508 — Þjappa færðarlista og sameina samliggjandi kafla (Winter Route).**
> Ekki stage/commit/push/deploy; ekki loka miða. Skilaðu `cc-report.md` með breytingalista, diff, prófniðurstöðum, fyrir/eftir mælingum og skjáskotum.
>
> **Gögn (api/winter-route-geometry.js, `buildResponseSlices` eingöngu):** bættu additive `joinGapM` við hverja slice: `null` fyrir fyrstu; annars fjarlægð (m, EPSG:3057 native) milli síðasta hornpunkts fyrri slice (í akstursstefnu, `expandSliceVertices`) og fyrsta hornpunkts þessarar. Ef hnit/lína vantar, gildi ekki endanlegt, eða slice/fyrri slice er estimated → `null` (aldrei 0). `≤0.005` skal skila `0`. Engin önnur API-breyting; engir núverandi reitir breytast.
>
> **Hrein aðgerð `src/lib/winterRoadRuns.js`:** `groupRoadRuns({slices, roadSections})` samkvæmt §3.3 reglum 1–6. Öruggt sjálfgefið: ósamein. Skilar röð `{type, members}`; invariant: hver upprunalegur kafli nákvæmlega einu sinni. Slices `null`/vantar → engir hópar.
>
> **UI (`WinterRoute.jsx`):** sendu `view.payload.slices` (aðeins ekki-fastar leiðir) til `RoadOverviewSection`. Þéttari `SegmentRow` án taps á upplýsingum. Hópröð með sameiginlegri færð, „N kaflar", fyrsta→síðasta nafn og aðgengilegri útvíkkun sem sýnir alla meðlimi. Tilkynningatalning: aðeins `status === "active"`, sérstakur IDBUTUR. Toggle: ≥4,5:1 litur, lágmarks snertisvæði, `focus-ring`. IS+EN lyklar í `translations.winterRoute.js`.
>
> **Má ekki:** breyta gagnaveitum, leiðarsamsetningu, flokkun, spá, korti, pill-merkimiðum, DOM-röð veðuryfirlits; bæta við abstraction/nýjum eiginleikum.
>
> **Próf:** unit (`joinGapM`, `groupRoadRuns` m.a. öfug stefna, endurteknir IDBUTUR, null/estimated/bil, enginn hópur, invariant), regression (tilkynningar/lokanir/óþekkt sýnileg, útrunnin merkt, samantekt), fastar leiðir án slices, IS+EN. Playwright mælingar 320/375/390/1280 með sama leið/gögn/skjá: listahæð, fjöldi raða, upphaf veðuryfirlits, upprunalegir kaflar, tilkynningar, skjáskot fyrir/eftir; contrast og snertisvæði fyrir/eftir; Tab/Enter/Space; 200% (aðferð skráð). Ekkert uppgefið þjöppunarmarkmið.
> Keyrðu `vitest run`, `eslint .`, `vite build`; skráðu niðurstöður óbreyttar.

---

## 9. Líklegar skrár til breytingar
- `api/winter-route-geometry.js` (`buildResponseSlices`) + `api/winter-route-geometry.test.js`
- `src/lib/winterRoadRuns.js` (ný) + `src/lib/winterRoadRuns.test.js` (ný)
- `src/pages/WinterRoute.jsx` (`RoadOverviewSection`, `SegmentRow`, `WinterRouteDataView` props, flæði `view.payload.slices`)
- `src/i18n/translations.winterRoute.js`
- `src/pages/WinterRoute.test.jsx`, `WinterRouteOverview.test.jsx`, `WinterRouteFixed.test.jsx` (aðlaga/bæta)
- `tests/e2e/` ný mæliprófun (ef Ripley vill varanlega Playwright mælingu; annars einnota mælingarskript utan repo)
- Hugsanlega `src/lib/winterRoutePresentation.js` (ef talningaraðgerð er flutt þangað)

Ekki breyta: `WinterRouteMap*.jsx`, `api/_lib/winterRoute/*` (veitur/leiðir), `winterRouteRoadConditionCodes.js`.

---

## 10. Rökstudd lokaniðurstaða

Sameining er **framkvæmanleg og örugg aðeins** með `joinGapM` (eða jafngildi) og ströngum reglum §3.3 — án hennar getur sameining ekki sannað samliggjandi legu og myndi stundum tvítelja/blanda röngum köflum (243/356 leiðir hafa endurtekna IDBUTUR). Hún rýfur sjálfkrafa við tilkynningar, lokanir, óþekkt, estimated tengingar og bil, svo gagnsæi veðurgagna helst.
Raunverulegur ávinningur sameiningar *ræðst af lifandi færð* og verður lítill þegar ástand víxlast (14 → ~12 raðir í gervi-prófíl). Því er þétt röð (A2) og lagfæring á toggle (A4) mikilvægur hluti tillögunnar, ekki aukaatriði.

**Mitt sjálfsmat á gate: PARTIAL.** Tillagan er tilbúin til rýni, en tvennt takmarkar fullt PASS:
1. Texti #508 og UX-handbók v0.1.0 voru mér ekki aðgengileg (§0) — Ripley/Róbert þurfa að staðfesta að §5–§6 samræmist þeim.
2. Opnar ákvarðanir fyrir Ripley: **Q1** — duga sjálfgefin sameiningarskilyrði (engin sameining við tilkynningar/útrunnið)? **Q2** — sýna samanlagða vegalengd hóps (`lengthM`)? **Q3** — Valkostur B (öll leiðin í akstursröð) inn eða út? **Q4** — telst tilkynningatalningarleiðrétting (§3.4) innan umfangs?

Eftir PASS + heimild Róberts hefst innleiðing; skil: breytingalisti, diff, prófniðurstöður, fyrir/eftir skjáskot (grunnlínan í `audit/before/` er sú sama og verður notuð með óbreyttu mælingarskripti).
