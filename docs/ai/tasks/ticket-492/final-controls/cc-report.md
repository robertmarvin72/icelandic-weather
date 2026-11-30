# #492 — Staðaval og víxla-hnappur: cc-report (final-controls, umferð 1)

Framkvæmt eftir `approved-prompt-v1.md` (F1–F6 bindandi). Engin backend-/gagnaveitu-/leiðaþekju-/scoring-/gating-/ETA-/kort-breyting, engin ný dependency, engin git/GitHub-aðgerð.

## Breytingar

### F1 — Enter-regla þrengd
`src/pages/WinterRoute.jsx`, `PlaceField.handleKeyDown`: nýr `else if` -greinir á eftir núverandi `open && activeOption`-grein. Skilyrði nákvæmlega eins og F1 krefst: `open && !activeOption && (filtering || query !== staðfest heiti)` → `e.preventDefault()`. Fókus-opinn ósnertur reitur (`filtering=false`, `query`=staðfest heiti) er **ekki** meðhöndlaður hér og fellur því áfram í gegn (submit leyft), eins og F1 krefst berum orðum. `setActiveIndex(0)` við innslátt (virkja-fyrstu-niðurstöðu) er **óbreytt** — ekki fjarlægt.

### F2 — `scrollIntoView` varið og tímasett rétt
Nýtt `useEffect` beint fyrir ofan `commit()`, með deps `[open, activeOption, idPrefix]`: keyrir AÐEINS þegar `open && activeOption`, sækir raunverulegan DOM-hnút með `document.getElementById` og kallar `el?.scrollIntoView?.({ block: "nearest" })`. Valkvætt kall (`?.()`) ver gegn jsdom sem hefur enga `Element.prototype.scrollIntoView`. Keyrir eftir render (effect, ekki í `handleKeyDown`), svo fyrsta ArrowDown-ið sér raunverulegan listahnút.

### F3 — síðuhopp: raunvafra-niðurstaða
Raunvafra-próf (sjá "Raunvafra-sönnun" hér fyrir neðan) sýnir **enga** síðuskrun (`window.scrollY` óbreytt fyrir/eftir örvaskrun) á bæði 1280 og 360 breidd, með virkan valkost staðfestan innan `listbox`-rammans í bæði skiptin. **Engin breyting í `listbox.scrollTop`-lausn var nauðsynleg** — `scrollIntoView({block:"nearest"})` sjálft veldur ekki síðuhoppi hér því `listbox`-ílátið er sjálft `overflow-auto` og tekur skrunið. Niðurstaðan er skráð í `evidence/results.json` (`scrollJumpCheck` fyrir hvert breidd/tungumál).

### F4 — Einn víxla-hnappur milli reita
`src/pages/WinterRoute.jsx`: `<form>`-grid breytt úr `grid-cols-1 sm:grid-cols-2` í `grid-cols-1 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]`. Gamla `<div className="flex ...">`-umbúðin um víxla+submit er fjarlægð; víxla-hnappurinn er nú sjálfstætt `<button>` **á milli** `PlaceField`-anna tveggja í JSX (og þar með í raun-DOM), svo DOM-/Tab-röð er Frá → víxla → Til → Sýna leið, bæði í tölvu (3 dálkar, hnappur í miðdálki) og síma (1 dálkur, náttúruleg röðun — enginn annar, afritaður hnappur). `⇄` snýst 90° á síma (`rotate-90 sm:rotate-0`), hnappur `h-10 w-10` (40×40px snertiflötur), `sm:self-end` (í línu við input, ekki merkimiða). `aria-label`/`title` úr `t("winterRouteSwapLabel")`. `handleSwap`/aðrar reglur ósnertar.

### F5 — i18n
`src/i18n/translations.winterRoute.js`: lykillinn `winterRouteSwapLabel` óbreyttur, aðeins gildi: IS „Víxla upphafsstað og áfangastað“, EN „Swap origin and destination“. `title`-eiginleiki hnappsins notar sama lykil.

**Grep-niðurstaða fyrir „Víxla Frá og Til“ / „Swap From and To“** (`src/`, `tests/`, `docs/ai/tasks/ticket-492/**/evidence/**`):
- `src/pages/WinterRoute.test.jsx` og `src/pages/WinterRouteFixed.test.jsx` nota lykilinn (`translations.is.winterRouteSwapLabel`) — **ekki** bókstaf — því óbreytt, enginn prófabreyting þörf.
- `tests/e2e/winter-route-ticket-502.spec.js:139` notar bókstafinn `"Swap From and To"` beint (`page.getByRole("button", { name: "Swap From and To" })`). Þessi Playwright-skrá er frá ticket #502 og prófar auk þess EFNISLEGA eldra viðmót (native `<select>` með `option`-tögum, t.d. línur 127–136 `fromSelect.locator("option", ...)`) — núverandi `PlaceField` er `role="combobox"` + eigin listbox, ekki native `<select>`, svo þessi skrá var **þegar** úr takti við núverandi viðmót óháð þessari lotu. Hún keyrir ekki lengur óbreytt (hvorki vegna nafnsins né vegna eldra `<select>`-forsendunnar) — útfyrir F1–F6 umfang þessarar lotu að laga alla skrána; **skráð hér, ekki breytt** (F5 bannar að breyta eldri evidence-/prófskriptum úr fyrri lotum í þessu samhengi — og full endurskrifun á #502-prófinu er sér verkefni).
- `docs/ai/tasks/ticket-502/cc-report.md:221` og `docs/ai/tasks/ticket-492/result-review.md` nefna gamla heitið sem **sögulegan texta** (fyrri skýrsla/yfirferð) — óbreytt að réttu (saga, ekki keyranlegur kóði).
- Engin fundin tilvik í `docs/ai/tasks/ticket-492/*/evidence/*.mjs` (route-map/direct-flow/time-slider) nota bókstafinn — ekkert að skrá þar.

## Prófanir (jsdom)

`src/pages/WinterRoute.test.jsx`, nýjar `describe`-einingar:
- **„Ticket #492, final-controls, F1/F6 — Enter-fylki“** (5 próf): (1) „xyzzy“+Enter → prevented/0 fetch/ID óbreytt/„Enginn staður fannst“ sýnilegt, endurtekið með opnum lista; (2) hlutainnsláttur „hólma“+Enter → commit á `holmavik`, prevented; (3) lokaður listi+staðfest+Enter → **ekki** prevented (jsdom sannar aðeins `defaultPrevented`-gildi, ekki raun-submit — sjá raunvafra hér fyrir neðan); (4) fókus-opinn ósnertur reitur+Enter → ekki prevented (F1); (5) Escape/blur endurheimt óbreytt.
- **„Ticket #492, final-controls, F2/F6 — scrollIntoView“** (1 próf): `Element.prototype.scrollIntoView` úthlutað `vi.fn()` í prófinu sjálfu (ekki `vi.spyOn`, því aðferðin er ekki til í jsdom), eytt í `afterEach`. Staðfestir: ArrowDown/Up kallar með `{block:"nearest"}` á réttan valkost (borið saman við `aria-activedescendant`-ID); **0 köll** við fókus-án-örvar, lokun (Escape), víxl og fókus á hitt reitinn.
- **„F4: the swap button sits in real DOM order...“** (1 próf): `compareDocumentPosition` staðfestir Frá < víxla < Til < Sýna leið; IS/EN aðgengisheiti bæði til staðar.

Keyrt: öll sex `WinterRoute*.test.jsx` (192/192 græn) + `src/lib/winterRoutePlaces.test.js`, `winterRoutePairParity.test.js`, `winterRoutePresentation.test.js` (81/81 græn, óbreytt af þessari lotu — keyrt sem "viðeigandi parity-próf"). `npx eslint` á öllum breyttum skrám: hreint. `npm run build`: óbreytt/tókst (sama viðvörun um stóra chunka og áður, ótengd þessari lotu).

### Mutation-próf (beitt með Edit, staðfest fallið próf, afturkallað strax)
| # | Mutation | Próf sem féll |
|---|---|---|
| 1 | F1-skilyrðið gert óvirkt (`false &&` bætt framan við) | `Ticket #492, final-controls, F1/F6 -- Enter-fylki > (1) 'xyzzy' + Enter: ...` (`expected true to be false`) |
| 2 | F2-effectið gert óvirkt (`if (true) return;` bætt fremst) | `Ticket #492, final-controls, F2/F6 -- scrollIntoView > ArrowDown/ArrowUp scrolls...` (`expected "vi.fn()" to be called 1 times, but got 0`) |
| 3 | Víxla-hnappur færður EFTIR Til-reitinn (DOM-röð rofin) | `F4: the swap button sits in real DOM order...` (`expected +0 to be truthy`) |

Öll þrjú staðfest röng, afturkölluð samstundis, `WinterRoute.test.jsx` keyrt grænt eftir hverja afturköllun.

## Raunvafra-sönnun (`final-controls/evidence/final-controls-evidence.mjs`)

Keyrt gegn `npm run dev` á `:5173`, `page.route` stubbar ALLT `/api/winter-route*` (engin lifandi Vegagerðar-/veðurköll). Niðurstöður í `evidence/results.json` + skjáskot `form-{1280,360}-{is,en}-open.png` og `zoom-proxy-640x450-dpr2.png`.

**Neikvæð viðmiðun (F6 krafa):** skriptan breytir `WinterRoute.jsx` TÍMABUNDIÐ aftur í for-F1-ástand (sama mutation og #1 að ofan), keyrir EINA „xyzzy“+Enter-athugun á raunvafra, endurheimtir skrána STRAX og staðfestir byte-fyrir-byte að hún sé óbreytt áður en nokkuð annað er keyrt. Niðurstaða: `negativeControlPreFix: { submitFired: true, requestCount: 1 }` — staðfestir að raunvafra-skynjarinn er ekki innantómur og að gallinn sem F1 lagar var raunverulegur.

**Aðalfylki (lagaður kóði), 1280/360 × IS/EN:**
- `enterXyzzy`: `submitFired:false, requestCount:0` í öllum fjórum tilvikum.
- `enterPartialMatch`: `committedId:"holmavik"`, `expanded:"false"`.
- `enterClosedConfirmed`: `submitFired:true, requestCountDelta:1`.
- `enterFocusOnlyUntouched`: `submitFired:true, requestCountDelta:1` (F1).
- `scrollJumpCheck`: `pageJumped:false`, `activeOptionVisibleInListbox:true` í öllum fjórum.
- `f4`: `domOrder` rétt í öllum; `swapBetweenFieldsHorizontally:true` á 1280; `stackedOnMobile:true` á 360; `swapTouchTargetAtLeast40px:true`; `fontSizePxAtLeast16:true` (óbreytt frá #492 round 3 P2).
- Skjáskot (`form-*-open.png`): staðfest handvirkt — á 1280 er víxla-hnappurinn vel sýnilegur milli reitanna; á 360 hylur Frá-reitsins eigin opni listi hnappinn tímabundið (**eðlilegt, beinlínis leyft af F4**: „listi Frá-reitsins má hylja hnappinn meðan hann er opinn“).

**200%-proxy** (640×450 CSS-px, `deviceScaleFactor:2`, merkt `PROXY ONLY` í `results.json`): sama 3-dálka framsetning helst (640px er nákvæmlega `sm`-mörkin), engin lárétt yfirfall (`noHorizontalOverflow:true`), engin skörun á skjáskoti. **Þetta er EKKI raunveruleg vafraþysjun** — aðeins CSS-breidd-/DPR-staðgengill, eins og F4/F6 krefjast að sé merkt.

**NOT_TESTED** (skráð í `results.json.NOT_TESTED`, með eigandaskrefi):
- Raunveruleg Ctrl/Cmd-vafraþysjun í 200% — eigandaskref: „Ctrl/Cmd + upp í 200% á /winter-route; opna Frá-listann, velja stað, lesa veðurgildin.“
- Raunveruleg snerting (touch) — eigandaskref: sama aðgerð á raunverulegu snertiskjáborði.
- Skjálesari (SR) — eigandaskref: keyra VoiceOver/NVDA yfir Frá/Til/swap/Sýna leið og staðfesta kynnt heiti/stöðu.

## Annað raunverulegt óleyst atriði fundið við raunvafra-prófun (EKKI lagað í þessari lotu — utan F1/F4 umfangs)

Við Tab-raðar-könnun (hluti af F6's "Tab-röð sjálf er aðeins sönnuð í vafra") kom í ljós **ótengdur, raunverulegur, fyrirliggjandi lyklaborðsgalli**, óháður þessari lotu breytingum (snertir hvorki Enter-rökfræði né víxla-hnapps staðsetningu — `onFocus`/`onBlur`-rökfræðin sem veldur þessu er algjörlega óbreytt af F1–F4):

**Lýsing:** þegar `Tab` er ýtt á meðan einn af `PlaceField`-reitunum er OPINN (sem er alltaf raunin rétt eftir að reiturinn fær fókus, því `onFocus` opnar listann alltaf), lendir fókusinn á `<body>` í stað næsta náttúrulega stýringar (víxla-hnapp eða Sýna leið-hnapp) í raunverulegum Chromium-vafra. Staðfest endurtekið á báðum reitum (Frá→víxla og Til→Sýna leið), óháð því hvort reiturinn var fyrst opnaður með músarsmelli eða `.focus()`. Engin console-/page-villa fylgir (ekki JS-undantekning — staðfest með `pageerror`/`console`-hlustun). Afturkallanlegt dæmi: Frá-reitur fær fókus (opnast) → `Tab` → fókus fer á `<body>`, EKKI á víxla-hnappinn, þrátt fyrir að víxla-hnappurinn sé næsti stýranlegi þáttur í raun-DOM (staðfest með beinni `querySelectorAll`-talningu).

**Líkleg orsök:** `onBlur={() => { if (open) revert(); }}` fjarlægir `listbox`-DOM-hnútinn (gegnum `setOpen(false)`) samstillt við sama atburð sem vafrinn notar til að reikna út næsta fókus-skotmark fyrir `Tab`; þegar DOM-tréð breytist á þessu augnabliki týnir Chromium einhvern veginn fókus-flæðinu og fellur aftur á `<body>` í stað þess að halda áfram á næsta systurþátt.

**Áhrif:** hreinn lyklaborðsnotandi sem reynir að flakka um formið með `Tab` einvörðungu (enginn mús) kemst ALDREI áfram úr Frá-reitnum með `Tab` einum (lendir á `<body>`, verður að ýta `Tab` aftur frá `<body>`, sem fer þá annað í síðuna, ekki í víxla-hnappinn). Þetta er innan gátlistaliðs 1 ("Lyklaborðs- ... notkun") hér fyrir neðan — **ekki** staðfest leyst, heldur raunverulegur galli.

**Minnsta mögulega lagfæring (EKKI innleidd núna):** keyra `revert()` beint í `handleKeyDown` fyrir `e.key === "Tab"` (fyrir `blur` yfirleitt fær tækifæri til að keyra), svo listbox-hnúturinn sé þegar fjarlægður ÁÐUR en vafrinn reiknar út næsta fókus-skotmark — ein ný grein í núverandi `if/else if`-keðju, engin ný ósýnileg hegðun fyrir mús/click-notendur.

Þetta er tilkynnt með áhrifum og minnstu lagfæringu, **ekki innleitt**, í samræmi við samþykkta prompt-bindingu „ekki innleiða utan þessara tveggja atriða [Enter-regla + víxla-hnappur]. Eigandi ákveður aukið umfang.“

## Lokagátlisti #492 (heimildir staðfestar tilvist 2026-11-30)

| # | Krafa (sjá "Afmörkuð samræming" í approved-prompt-v1.md) | Heimild | Staða |
|---|---|---|---|
| 1 | Frá/Til leitarbær, einn víxla-hnappur milli reita í tölvu/skýr í síma, Sýna leið, skýr skilaboð, lyklaborðs-/snertinotkun, skýr heiti | `ux-priority-source.md` krafa 1 | **Staðfest í þessari lotu**: combobox/listbox/swap/submit öll til staðar, aðgengisheiti rétt IS/EN (sjá F1–F5 að ofan). Lyklaborðsnotkun **að hluta** — Enter/örvar/Escape staðfest rétt, en sjá "Annað raunverulegt óleyst atriði" að ofan: hrein `Tab`-flakk án músar rekst á `<body>`-fókus-vandamál, óháð þessari lotu, **ekki leyst hér**. Snerting: `swapTouchTargetAtLeast40px:true` mælt í raunvafra; víðtækari raunsnertipróf NOT_TESTED (sjá að ofan). |
| 2 | Leiðarvalkostir/millistaðir/applied-samræmi/akstursröð, fastleiðatenglar, engir hamflipar | `direct-flow/source.md`, `direct-flow/result-review.md` | **Áður samþykkt** (direct-flow PASS) — ósnert af þessari lotu (F1–F6 snerta hvorki leiðarvalkosti né gagnaveitu). |
| 3 | Einn þéttur sjálfgefinn listi, kaflaheiti/færð/tilkynningar, "Sjá alla vegkafla" lokað sjálfgefið, engin tvítekning, þekkt yfirborðsfærð rétt merkt | `direct-flow/source.md`/`result-review.md`, `result-review.md` (eldri UX-R1–R6) | **Áður samþykkt** (direct-flow PASS, leysti eldri UX-R3 af hólmi) — ósnert. |
| 4 | Samstilltir veðurdálkar, læsileiki í síma, tákn/texti/hviða-úrkomutímabil, styttri punktaheiti, þekjuskýring | `result-review.md` (UX-R4), `time-slider/source.md` | **Áður samþykkt** — ósnert af þessari lotu. |
| 5 | Spátími/útgáfutími/sóknartími aðgreind, tímasleði, fyrri/næsti, mörk/gagnaskortur, nýjasta færð óháð tíma, engin autoplay/ETA | `time-slider/source.md`, `time-slider/result-review.md` | **Áður samþykkt** (afmarkað app-PASS, eldri vafrasönnunargöt skráð í sinni skrá) — ósnert. |
| 6 | Dagsetningar/kerfistextar/tölusnið fylgja IS/EN appsins, vistað val við flakk; enginn sérstakur Winter Route-rofi (eigandaákvörðun 26. nóv.) | `language-mvp-decision.md` | **Áður samþykkt (eigandaákvörðun)** — ósnert. |
| 7 | Kort: leiðarlína/punktar/fitBounds/popup/staðsetjanlegar tilkynningar, sími opnanlegt, heimildir; N3-merkjaskörun og fixed-markers-only haldast | `route-map/result-review.md` | **Áður samþykkt** (tæknilegt PASS 2026-11-30, N3 þekkt takmörkun, eigandasamþykki — merkt **eigandamat**, ekki ný CC-prófun) — ósnert af þessari lotu. |
| 8 | Enginn efnisafskurður/200%-þysjun-vandi, aðgengilegt lyklaborðsflæði, skjáskot IS/EN sími/tölva, proxy ≠ raunþysjun, snerting/SR heiðarlega merkt | `route-map/result-review.md` (sama meginregla), þessi lota | **Staðfest í þessari lotu** fyrir F1–F4-svæðið sjálft: enginn láréttur afskurður á 360/640/1280 (mælt), 200%-proxy rétt merkt proxy en ekki raunþysjun, skjáskot IS/EN í síma/tölvu tekin (`form-*-open.png`). Snerting/raunþysjun/SR NOT_TESTED með einu eigandaskrefi hvert (sjá að ofan). Lyklaborðsflæði: sjá liður 1 — `Tab`-galli fundinn, ekki leystur. |

Kortalotu-N3 og eigandasamþykki standa **óbreytt** — ekki enduropnuð. Eldri R1–R6 (`result-review.md`) teljast leyst eða leyst af hólmi með direct-flow, ekki endurvakin sem sjálfvirkt umfang.

## Mörk

Engin backend-/gagnaveitu-/leiðaþekju-/scoring-/gating-/ETA-/kort-endursmíði. Engin ný dependency. Enginn commit/push/deploy/issue-close/GitHub-skrif. `Tab`-fókus-gallinn (sjá að ofan) er skráður með áhrifum og minnstu lagfæringu en **ekki innleiddur** — eigandi ákveður hvort/hvenær það fer í nýja lotu. `tests/e2e/winter-route-ticket-502.spec.js` keyrir ekki lengur óbreytt (gamalt heiti + eldri `<select>`-forsenda) — skráð, ekki lagað (utan umfangs). #492 er **ekki sjálfkrafa lokaður** — þessi skýrsla skilar CC_COMPLETE og stoppar.

## Ripley — staðreyndaleiðrétting eftir Jonesy-review, 2026-11-30

Fyrri fullyrðing um að Tab-notandi komist „ALDREI áfram“ er dregin til baka. Jonesy mældi einn BODY-stopp eftir hvorn opinn reit, síðan heldur Tab áfram. Repo-results.json sýnir BODY aðeins eftir Til; það sannar ekki fullyrðingu um báða reiti. Jonesy staðfesti báða í eigin Chromium-harness, ekki með keyrslu repo-skriptunnar. DOM-röð er rétt en raunveruleg Tab-röð er ekki fullstaðfest rétt; lyklaborðsnotkun áfram að hluta.

Fullyrðing um að scrollIntoView valdi aldrei síðuskruni er einnig dregin til baka. CC-sviðsmyndir sýndu óbreytt scrollY en prófuðu ekki listann neðan sjónsviðs. Jonesy mældi í eigin 360x500 harness lágmarksskrun +14 px einu sinni, síðan stöðugt; virkur valkostur innan lista og sjónsviðs. F3 samþykkt með þeirri afmörkun, ekki almennri núll-skrunsábyrgð. Form-skjáskot sýna uppröðun en klippa útflæðandi lista; þau sanna ekki allan opinn lista.

Engin ný vafrakeyrsla eða app-breyting við þessa skýrsluleiðréttingu. Eldri saga/evidence varðveitt.
