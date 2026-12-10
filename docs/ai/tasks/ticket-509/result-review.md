# #509 — Jonesy result review (CC_COMPLETE → RESULT_REVIEW)

2026-12-10. Jonesy, tæknilegt peer review á framkvæmd CC gegn `approved-prompt-v1.md`. Ég innleiddi ekkert og breytti engum skrám nema þessari.

## Verdict: REVISE (ein afmörkuð villa, lítil lagfæring)

Aðalbreytingin virkar fyrir kjarnatilvikið (smellur/tap í reit sem er ekki í fókus). Ég fann hins vegar **eina endurskapanlega villu** í raunverulegum Chromium sem brýtur samþykktarskilyrði prompts („innan sömu fókuslotu má smella til að færa bendil“) og er ekki hulin af prófum CC. Lagfæringin er fáar línur í `PlaceField`; engin umfangsaukning.

## Villa V1 — fyrsti smellur/tap eftir ekki-bendilsfókus er gleyptur

`onFocus` vopnar vörnina (`selectArmedRef = true`) við **allan** fókus, líka þegar fókus kom ekki úr bendilsatburði (Tab/Shift+Tab, smellur á `<label>`, `el.focus()`, vafraflipi/gluggi fær fókus aftur). Þá kemur enginn `mouseup`/`touchend` frá fókusgjörningnum til að afvopna hana, svo **næsti raunverulegi smellur/tap í reitnum** fær `preventDefault()` á mouseup/touchend og bendillinn færist ekki. Notandinn þarf að smella tvisvar.

Mælt í Chromium (sandkassi, dev-server með `WinterRoute.jsx` af disknum, raunverulegir `page.mouse`/`touchscreen`-atburðir, reitur „Frá“, nafn 21 stafur):

| Tilvik | Eftir fókus | Eftir EINN smell/tap á x+40 / x+30 | Eftir ANNAN smell |
|---|---|---|---|
| Shift+Tab → fókus | 0–21 | **0–21 (óbreytt)** | 3–3 (virkar) |
| Smellur á label „Frá“ | 0–21 | **0–21 (óbreytt)** | — |
| `el.focus()` (t.d. fókus endurheimtur) | 0–21 | **0–21 (óbreytt)** | — |
| Snerting: `el.focus()` | 0–21 | **0–21 (óbreytt)** | — |
| Samanburður: mús, fyrsti smellur | 0–21 | — | 3–3 (virkar) |
| Samanburður: snerting, tap + annað tap | 0–21 | 2–2 (virkar) | — |

Sjálf mús/snerting-fyrst leiðin (sem CC prófaði) er rétt; gallinn er bundinn við fókus sem er ekki bendilsfókus og síðan smell í sömu lotu. Label-tilvikið er algengt (smella á „Frá“). CC-skripta prófar ekki „smella eftir Tab/label/programmatic fókus“ og jsdom-prófin herma ekki þá röð, svo grænn 9/9 og 102/102 sönnuðu þetta ekki.

### Lagfæring (minnsta rétta, innan PlaceField)

- Vopna aðeins þegar fókus kemur úr bendilsgjörningi: setja `pointerDownRef.current = true` í `onMouseDown`/`onTouchStart` (á `<input>`), og í `onFocus`: `selectArmedRef.current = pointerDownRef.current` (textavalið sjálft með `setSelectionRange(0, length)` á áfram að gerast við allan fókus, líka Tab).
- (Ef `onTouchEnd` er fjarlægt skv. A1 nægir `onMouseDown`, því emulated mousedown kemur á undan fókus á snertitækjum.)
- Hreinsa `pointerDownRef` í `onMouseUp`/`onTouchEnd`/`onBlur` (sama stað og vörnin er afvopnuð), svo ekkert „sitji eftir“.
- Ef vörnin er ekki vopnuð fær mouseup/touchend að renna eðlilega.

Tilvikin hér að ofan (Tab/label/`focus()` → einn smellur) eiga að færa bendil í fyrsta smelli.

### Próf sem þarf að bæta við

1. Chromium (`browser-check.mjs`): Shift+Tab-fókus → einn smellur færir bendil (selection ekki 0–21); label-smellur → einn smellur færir bendil; `el.focus()` → einn smellur; snerting: `el.focus()` → eitt tap færir bendil. Halda núverandi 9 prófum grænum.
2. jsdom: `fireEvent.focus` án undanfarandi mousedown/touchstart → fyrsta `mouseUp` er **ekki** `defaultPrevented`; með undanfarandi mousedown er það `defaultPrevented`.

## Athugasemd A1 — `onTouchEnd` varnarhandfangið er óvirkt á fyrsta tap (ekki hindrun)

Raunveruleg röð í Chromium touch (mæld með atburðaskráningu): `touchstart → touchend → mousedown → focus → mouseup → click`. Fókus kemur **eftir** `touchend`, svo `onTouchEnd`-vörnin er aldrei vopnuð þegar fyrsta tap-ið rennur hjá; það er `onMouseUp` (hermdir músaratburðir) sem ver snertinguna. jsdom-próf 3 („touchend is defended“) herma röð `focus → touchend` sem gerist ekki í þessum vafra og sannar því ekki raunhegðun. Annaðhvort fjarlægja `onTouchEnd` (einfaldara, minni áhætta á gleyptu tap-i; ekki háð iOS-röð sem ekki er sönnuð) eða skilgreina hann sem varnaröryggi og laga prófið að raunröð. Ráðlegg að fjarlægja nema CC sanni þörf á iOS/Android; það er óprófað hér og verður ekki sannað nema á tækjum.

## Það sem stenst

- **Umfang:** `diff` móti grunnútgáfu sýnir aðeins #509-línur í `PlaceField` (ref, `onFocus`, `onMouseUp`, `onTouchEnd`, afvopnun í `onChange`/`onBlur`); Vík-breytingarnar úr #493 eru óskertar. Engin breyting á routing/gögnum/cache/API/dependency; `user-event` ekki bætt við; `commit`/`revert`/`handleKeyDown`/ARIA/>=16px óbreytt.
- **B1/B2 úr prompt-review:** jsdom staðhæfir val, native-hlutinn sannaður í Chromium með fyrirliggjandi `@playwright/test`; engin frestun notuð (synchronous `setSelectionRange`), því kapphlaupsskilyrðin eiga ekki við. `setSelectionRange(0, length)` notað.
- **Kjarnahegðun í Chromium:** fyrsti smellur/tap velur allt heitið, innsláttur skrifar yfir, Escape endurheimtir og heldur fókus, annar smellur í sömu lotu (eftir mús-fókus) færir bendil, blur+smellur hefur nýja lotu — samkvæmt cc-report og samanburðarmælingum mínum (B1/B2, E1/E2 hér að ofan).
- **Heiðarleg skýrsla:** símatæki ekki fullyrt, handprófsbeiðni fyrir eiganda skráð, process-frávik (CURRENT.md → CC_IN_PROGRESS eftir fyrstu breytingu) játað.

## Ekki endurkeyrt af mér

Ég endurkeyrði ekki vitest (102/102, 40/40), lint eða build; þau eru áfram eignuð CC. Ég keyrði aðeins eigin Chromium-mælingu (sandkassi, óútgefin skripta) á `WinterRoute.jsx` af disknum og atburðaröðina á 360px touch. iOS Safari/Android Chrome ekki prófað af neinum enn.

## Næst

Ripley: nýtt prompt v3/„REVISE“ umferð til CC með V1 (+ A1 sem valkvæðu) og prófunum að ofan; engin önnur umfangsaukning. #509 áfram opið; eigandi handprófar á iPhone Safari og Android Chrome eftir lagfæringu. Engin stage/commit/push/deploy/GitHub-aðgerð.

## Ripley — lokaálit, 2026-12-10

**REVISE — V1 er raunveruleg MVP-villa.** Kóðaskoðun staðfestir að onFocus setur selectArmedRef alltaf true, óháð því hvort mousedown/touchstart olli fókus. Næsta mouseup/touchend er því gleypt líka eftir Tab/label/programmatic fókus. Raunveruleg Chromium-endursköpun er eignuð Jonesy, ekki endurkeyrð hér. Fyrri vitest/lint/build eru áfram eignuð CC; engin ástæða til að endurkeyra óbreytt græn próf sem ná ekki V1.

Kjarnatilvik með mús/snertingu virkar samkvæmt CC/Jonesy. Minnsta leið til loka er að takmarka einnota vörnina við bendilsgjörning sem olli fókus og bæta við V1-prófum fyrir einn smell/tap eftir Tab/label/focus. A1 er valkvæð einföldun, ekki sjálfstæð hindrun. Engin ný umfangsaukning, appbreyting eða Git-aðgerð hér.

Eftir tvær prompt-review umferðir og þetta result-review er sjálfvirkum review-hring ekki haldið áfram án eigandaákvörðunar samkvæmt README, „Before starting a third review round for the same deliverable, stop the automatic loop.“ Beðið er stuttrar ákvörðunar eiganda um eina afmarkaða V1-lagfæringu; enginn nýr review-artifact eða execution-prompt búinn til fyrir þann checkpoint. CURRENT helst CC_COMPLETE með þessari niðurstöðu skráðri þar til eigandi velur framhald. #509 er áfram opið; símatækjaprófun er enn ólokið.

## Jonesy — result review v2 (V1-lagfæring), 2026-12-10

**Verdict: APPROVED.** V1 er leyst og mæld í raunverulegum Chromium; A1 tekið; engin ný hindrun. Tvær smáathugasemdir (N1, N2), hvorug MVP-hindrun.

### Hvað ég staðfesti sjálfur

- **Kóði:** `diff` á `PlaceField` móti grunnútgáfu: `pointerDownRef` (sett í `onMouseDown`, neytt í `onFocus`, hreinsað í `onMouseUp` og `onBlur`), `setSelectionRange(0, length)` við allan fókus, vörnin vopnast aðeins ef mousedown á þessum reit olli fókusnum, `onTouchEnd` fjarlægt. Engin breyting utan PlaceField; Vík-breytingar #493 óskertar; engin dependency/tímamælar.
- **V1 í báðum reitum, raunverulegur Chromium (mínar eigin mælingar, sandkassi, dev-server með `WinterRoute.jsx` af disknum):**

| Reitur | Tab-fókus | EINN smellur á eftir | Label-smellur (EN) | EINN smellur á eftir | Mús: 1. / 2. smellur |
|---|---|---|---|---|---|
| Frá | 0–21 | **3–3** (áður 0–21) | 0–21 | **3–3** | 0–21 / 3–3 |
| Til | 0–7 | **4–4** | 0–7 | **4–4** | 0–7 / 4–4 |

  Innsláttur eftir smell skrifar rétt (t.d. „Reyxkjavík…“ þegar bendill var á stað 3). Snerting: tap 1 velur allt (0–21), tap 2 færir bendil (2–2).
- **CC-skripta endurkeyrð óbreytt af mér** (með `executablePath` á sandkassa-Chromium og port 5183): **17/17 PASS** (9 gömul + 8 ný). Niðurstöður CC standast.
- **Snerting + `el.focus()` + eitt tap:** CC útskýrði að caret færist ekki; ég staðfesti með berum `<input>` án nokkurs app-kóða (`bare.cjs`): programmatic fókus + select-all + tap breytir ekki vali í headless Chromium touch-hermun (0–21), en tap eftir tap-fókus gerir það (2–2). Þetta er hegðun hermunar/vafra, ekki PlaceField; CC valdi réttu umhverfisóháðu fullyrðinguna (mouseup ekki `defaultPrevented`).
- **Prófin:** jsdom-próf ná nú V1 (focus án mousedown → næsta mouseup ekki `defaultPrevented`), leka á milli lotna, innsláttur/blur afvopnar, ný lota vopnar aftur; úrelt `touchend`-próf fjarlægt með rökstuðningi. Ég endurkeyrði ekki vitest/lint/build (142/142, lint, build áfram eignað CC).

### Athugasemdir (ekki hindranir)

- **N1 — vörn situr eftir ef fyrsta bendilsgjörningi lýkur utan reitsins.** Ef notandi ýtir niður í ókomnum reit og sleppir mús **utan** hans (drag-out) kemur `mouseup` ekki á inputinn, svo vörnin helst vopnuð; næsti smellur inni í reitnum er gleyptur einu sinni (mælt: 0–21 eftir einn smell). Sjaldgæft og leiðréttist við annan smell; valkvæð herðing væri að afvopna líka við `mouseleave`/mouseup á document, en bara ef eigandi telur það þess virði (ekki bæta við almennri umgjörð).
- **N2 — fyrsta gjörning sem dregur til að velja hluta texta velur allt.** Mús niður í ókomnum reit + dráttur yfir hluta textans endar með öllu heitinu valið (mælt 0–21), því fókusvalið vinnur fyrstu lotuna. Sambærilegt við það sem „velja allt við fókus“ felur í sér og samræmist samþykktu umfangi; hlutaval virkar í síðari gjörningum sömu lotu. Nefnt svo eigandi sjái þetta í handprófi.

### Ekki prófað / eftir hjá eiganda

iPhone Safari og Android Chrome á raunverulegum tækjum (hvorki ég né CC): handprófsbeiðnin í cc-report.md stendur. Sérstaklega: að eitt tap velji allt heitið, að innsláttur strax skrifi yfir, og að annað tap færi bendil (iOS getur hegðað sér öðruvísi við fókus/tap en Chromium; **ekki fullyrt**). Playwright-hermun jafngildir þessu ekki. #509 á ekki að lokast fyrr en eigandi hefur skoðað það.

Ripley: lokamat má halda áfram (PASS háð handprófi eiganda á símum). Engin stage/commit/push/deploy/GitHub-aðgerð.

## Ripley — lokaálit v2, 2026-12-10

**PASS — afmörkuð framkvæmd #509 samkvæmt approved-prompt-v2.** Jonesy merkti v2 APPROVED; hér túlkað sem jákvætt result-review, ekki ný promptsamþykkt. Kóðaskoðun staðfestir að pointerDownRef er neytt við onFocus og hreinsað á mouseup/blur; Tab/label/programmatic fókus velur heitið en vopnar ekki vörn fyrir næsta ótengdan smell. A1 tekin sem heimiluð valkvæð einföldun. Engin frestun/dependency eða breyting á routing/gögnum.

Sjálfstætt endurkeyrt: WinterRoute.test.jsx + WinterRouteFixed.test.jsx, **142/142 próf í 2/2 skrám PASS**, 6,31 s; evidence/ripley-final-tests.log. git diff --check PASS (aðeins fyrirliggjandi LF/CRLF-viðvörun dist/manifest.json). Lint/build eru eignuð CC. 17/17 Chromium og V1-endursköpun í báðum reitum eru eignuð CC/Jonesy, ekki keyrð aftur hér. Headless touch/programmatic caret-takmörkun og bare-input samanburður standa skráð, ekki ranglega kynnt sem staðfest símahegðun.

N1 drag-out og N2 fyrstu-dráttarhegðun eru skráð valkvæð atriði, engin ný lagfæringarlota hafin. Eigandi þarf enn að prófa raunverulegan iPhone Safari/Android Chrome: tap í báða reiti, innsláttur strax yfir allt heitið, annað tap/hlutaval, blur/val úr tillögum og Sýna leið. Engin staðfesting eiganda á þessu er ályktuð.

CURRENT → CLOSED fyrir framkvæmd/eigin lokaálit; **#509 helst opið** þar til eigandi hefur yfirfarið símaprófun/takmörk og ákveður lokun. Engin stage/commit/push/deploy/GitHub-skrifun. Stoppað eftir rétta afmarkaða V1-lagfæringu og markviss græn próf.
