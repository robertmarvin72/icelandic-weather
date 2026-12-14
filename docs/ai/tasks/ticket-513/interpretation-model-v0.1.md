# #513 — túlkunarlíkan vélsleðafæris v0.1

Fjögur afmörkuð reglukort. Ekkert heildarskor, enginn sigurvegari, engin ný öryggis-/akstursheimild. `SUPPORTED` þýðir "þessi reikniaðgerð á skjalfestum gögnum er rétt framkvæmd" — **aldrei** "þetta er staðfestur snjófærisvísir". Sjá `research-report.md` fyrir fullar tilvitnanir/heimildir og `research/interpretation-model.mjs` + `test-results.md` fyrir keyranlega útfærslu.

---

## Sameiginlegur gagnasamningur (allir fjórir vísar)

- **T** = valinn ferðatími (klukkustund, UTC). Gluggi `(T−N h, T]` er alltaf hálf-opinn: `T−N` sjálft ÚTILOKAÐ, `T` MEÐTALIÐ.
- Núverandi API skilar 168 klukkustundum: `past_days=4` + í dag + `forecast_days=3`. Fyrir framtíðar-T getur `(T−96h,T]` innihaldið spágögn, ekki eingöngu mælda sögu — aldrei kallað "liðin mæld saga" án fyrirvara. Fortíðargögn eru sjálf lýst af Open-Meteo sem **"archived forecasts"** (MODEL_PAST), ekki sem beinar mælingar (OBSERVATION). Núverandi `model_run` er óþekkt.
- Sjálfgefið krefst tölugluggasumma (t.d. nýsnævissumma) FULLRAR væntrar þekju (engin `null`-rof í glugganum); vanti slot er summan birt sem **partial** með eigin þekjuhlutfalli, aldrei sem heil summa. Núll (`null`) er aldrei meðhöndlað sem 0.
- `rain`/`snowfall`/`precipitation`/`wind_gusts_10m` lýsa **liðinni klukkustund** `(t−1h, t]`, ekki punktgildi á t. Sama klukkustund er aldrei tvítalin; `rain` og `precipitation` eru aldrei lögð saman (precipitation inniheldur nú þegar rain+snow sem vatnsgildi).
- `wind_direction_10m` er **ekki** í núverandi 11-breytu samningi — ekkert reglukort hér reiknar vindátt sem hluta af framleiðslurökfræði; `circularMeanDegrees()`-hjálparfallið er aðeins skjalfest/prófað til framtíðarnota (sjá `research/interpretation-model.mjs`).
- Einingamisræmi/ógildur ás/göt → `UNKNOWN`/`PARTIAL` með þekjutölu; aldrei zero-fill, aldrei framleidd tala úr gati.

---

## Vísir 1 — Nýsnævi (FRESH-SNOW-SUM)

| Reitur | Gildi |
|---|---|
| rule-id | `FRESH-SNOW-SUM` |
| Staða | **SUPPORTED** (gluggasumma sjálf) + **HYPOTHESIS/UNKNOWN** (túlkun summu sem "mikilvægt álag") |
| Heimild/gildissvið | `OM-DOCS-2026-12-14` (snowfall = liðin klst. summa, cm; veitandinn gefur SJÁLFUR innbyrðis ÓSAMKVÆMA setningu um mm-vatnsgildi ("divide by 7 … e.g. 7 cm = 10 mm" — 7/7=1, ekki 10 — stærðfræðilega ósamræmd), svo **engin umreikningsstuðull er notaður hér í neinum reikningi**, aðeins skráð sem ósamræmi); `SLF-INTERP-GUIDE` ("New snow", bein tilvitnun í `research-report.md`) |
| Inputs | `snowfall[]` (cm, liðin klst. summa) |
| T/gluggi | T að eigin vali; gluggar 24/48/72/96h sem fastar stærðir, auk notendavals |
| Lágmarksþekja | Vænt fjöldi slota er ALLTAF umbeðinn gluggi sjálfur (t.d. 96), ALDREI fjöldi slota sem lifðu af klippingu við upphaf raðar (C1-lagfæring) — 100% af því fyrir "full"; annars "partial" með þekjuhlutfalli (raun/vænt); 0 til staðar → "unknown". Aðeins `Number.isFinite(v)`-gildi teljast til summu; `true`/strengur/`NaN`/`Infinity`/`null` eru öll "missing", aldrei þvinguð í tölu. |
| pseudocode | sjá `freshSnowSummary(hourly, tIndex, windowHours)` í `research/interpretation-model.mjs` |
| Úttak | `{ sumCm, coverage, status: full\|partial\|unknown }` |
| Tími frá síðustu snjókomu | `hoursSinceLastSnowfall()` — skilar `unknown_within_searched_range` ef ekkert fannst, **ALDREI** "aldrei snjóaði" |
| Mótdæmi | summa = 0.5cm yfir 96h með 95% þekju → `partial`, EKKI full-summa upphafin í "nýsnævi staðfest". Einnig: T aðeins 10 klst. inn í 168h röðina + 96h gluggi beðinn → aðeins 11 af 96 væntum klst. eru yfirhöfuð til → `partial`, þekja 11/96 ≈ 0,115 — ALDREI "full" þótt allar 11 tiltæku klst. séu réttar tölur (C1-lagfæring, sjá `test-results.md`) |
| IS dæmi | "Líkanreiknuð snjókomusumma síðustu 24 klst.: 3,2cm (full þekja). Þetta er EKKI mæld snjódýptaraukning, snjóvatnsgildi né staðfest púður." |
| EN dæmi | "Model-computed snowfall sum, last 24h: 3.2cm (full coverage). This is NOT a measured snow-depth increase, SWE, or confirmed powder." |
| GO/PARTIAL/NO-GO | **GO** fyrir "sýnileg líkanreiknuð snjókomusumma yfir valinn glugga, með þekjumerkingu". **NO-GO** fyrir hvers kyns "púður"/snjóþéttleika/raunverulegt-álag fullyrðingu — engin gögn styðja það. |

---

## Vísir 2 — Hláka/endurfrysting (THAW-REFREEZE-PATTERN)

| Reitur | Gildi |
|---|---|
| rule-id | `THAW-REFREEZE-PATTERN` |
| Staða | **SUPPORTED** (loft-hitamynsturgreining, hreinn reikningur) + **HYPOTHESIS** (H1/H2-merki, SLF-samhengismerki) |
| Heimild/gildissvið | `SLF-INTERP-GUIDE` (bein tilvitnun um skýjaðar/heiðskírar nætur, sjá `research-report.md`); `ticket-484/final-assessment.md` H1 ("daghlýindi→næturfrost")/H2 ("hlýindi í nokkra daga→frost án nýrrar úrkomu") — **þessar tvær eru sjálfar enn óstaðfestar tilgátur í upprunalegu skjali, ekki samþykkt regla; sú staða er varðveitt óbreytt hér** |
| Inputs | `temperature_2m[]` (°C, stundargildi), `rain[]` (mm, liðin klst.), `cloud_cover[]` (%, stundargildi) |
| 0°C-viðmið | Nákvæmlega 0°C flokkast sem "freeze" (`<=0`) — **rannsóknarval, ekki staðfest skorpuviðmið**. Promptið sjálft: "0°C er eðlisviðmið fyrir hreint vatn við tilteknar aðstæður, ekki staðfestur loft-hitaþröskuldur fyrir snjóskorpu." |
| pseudocode | `thawRefreezeSummary(hourly, indices)` — finnur samliggjandi thaw/freeze-tímabil, parar thaw→freeze og merkir `HYPOTHESIS_THAW_THEN_FREEZE` með regni-í-hláku og meðalskýjahulu-í-frosti |
| Úttak | `{ segments: [...], patterns: [{ thawHours, freezeHours, rainDuringThawMm, slfRefreezeContextLabel }] }` |
| SLF-samhengismerki | `clear_sky_context` (ský <30%) / `mixed_sky_context` (30–70%) / `overcast_context` (ský >70%) — sömu 30/70 mörk og Vísir 3 (N3-samræming). SLF-tilvitnunin sjálf fjallar sérstaklega um NÆTUR-ský, en meðaltalið hér er tekið yfir ALLAN greindan frostkaflann (getur náð yfir bæði dag og nótt) — **merki, ekki úrskurður, og EKKI staðfest næturs-sértækt samsvar** |
| Mótdæmi | hlýindi ein og sér (engin eftirfarandi frostlota í glugganum) → `patterns: []`, ENGIN H1/H2-fullyrðing búin til úr hálfkláruðu mynstri |
| IS dæmi | "Hitaás sýnir 2 klst. hlýindi (allt að 3°C) fylgt af 2 klst. frosti (-2°C), heiðskírt (10% ský) í frostinu — SLF-samhengi: líklegri sterkari skorpa að morgni. ÞETTA STAÐFESTIR EKKI að skorpa sé til staðar eða haldi." |
| EN dæmi | "Temperature trace shows 2h of thaw (up to 3°C) followed by 2h of freeze (-2°C), clear sky (10% cloud) during the freeze — SLF context: more likely a stronger morning crust. THIS DOES NOT CONFIRM a crust exists or will hold." |
| GO/PARTIAL/NO-GO | **PARTIAL** fyrir "loft-hitamynstur + ský-samhengismerki, sýnilegt sem rannsóknarmerki". **NO-GO** fyrir hvers kyns staðfest-skorpu eða harðfennisfullyrðingu — engin vettvangsstaðfesting er til. |

---

## Vísir 3 — Birta (LIGHT-CONDITIONS)

| Reitur | Gildi |
|---|---|
| rule-id | `LIGHT-CONDITIONS` |
| Staða | **SUPPORTED** (dagljós/ský/skyggni beint lesið) + **UNKNOWN** (whiteout/flat light/snjóblinda) |
| Heimild/gildissvið | `OM-DOCS-2026-12-14` (is_day, cloud_cover, cloud_cover_low, visibility, direct_radiation, diffuse_radiation — allar staðfest sem klukkustundabreytur, bein tilvitnun í skýrslu; `sunshine_duration` **nafn sést í hourly "Additional Variables"-lista, en skýr hourly skilgreining/eining/tímamerking fannst EKKI í töflunni sjálfri sem lesin var — óstaðfest hourly semantics/raunframboð, EKKI "ekki til"/"ekki hægt"; daily/15-mín ERU skjalfest** — leiðrétt frá fyrri umferð, sjá `research-report.md`); `WMO-SUNSHINE-270` (almenn 120 W/m² viðmiðsskilgreining — staðfestir ekki sjálfkrafa Open-Meteo-hourly-hegðun); `WHITEOUT-SECONDARY` (aðeins bakgrunnsrammi, ekki talnaheimild) |
| Inputs | `is_day[]` (0/1), `cloud_cover[]` (%), `cloud_cover_low[]` (%), `visibility[]` (m) |
| pseudocode | `lightConditionSummary(hourly, tIndex)` — hlutlaus tercile-flokkun skýjahulu (rannsóknarmörk, EKKI staðfest skil), aldrei reiknar whiteout/flat-light/snjóblindu |
| Úttak | `{ daylight: day\|night\|unknown, skyState: mostly_clear\|mixed\|overcast\|unknown, cloudCoverPct, visibilityMeters, missingInputsForWhiteoutAssessment: [...] }` |
| Vantandi inntak | sólarhæðarhorn, landslagsskil/skygging, yfirborðsbirtuskil/ljómun — EKKERT af þessu er til í veðurgögnum, skráð sérstaklega í úttakinu |
| Mótdæmi | `cloud_cover=95%`, `visibility=9000m` → `skyState: overcast`, en ÚTTAKIÐ staðfestir HVORKI whiteout né útilokar það |
| IS dæmi | "Skýjahula 95%, skyggni 8000m, dagsbirta. Skýjað OG gott skyggni staðfestir hvorki whiteout né góð skilyrði til að greina landslag — landslagsskil/sólarhæð vantar algerlega." |
| EN dæmi | "Cloud cover 95%, visibility 8000m, daylight. Overcast AND good visibility confirms neither whiteout nor good terrain-contrast conditions — terrain shading/solar elevation are entirely absent from this data." |
| GO/PARTIAL/NO-GO | **GO** fyrir "sýnileg dagsbirta/ský/skyggni-staða úr skjalfestum gögnum". **NO-GO** fyrir hvers kyns whiteout/flat-light/snjóblindu-greiningu — gögnin duga aldrei til þess. |

---

## Vísir 4 — Vindáhrif (WIND-TRANSPORT-CONTEXT)

| Reitur | Gildi |
|---|---|
| rule-id | `WIND-TRANSPORT-CONTEXT` |
| Staða | **SUPPORTED** (vindhraði/hviða beint lesin sem lýsandi gildi) + **UNKNOWN/not_applied** (öll flutningsmarka-/vindhjúpsflokkun — sjá C2-lagfæringu) |
| Heimild/gildissvið | `ISSW-2018-WRIGHT` (ritrýnt, fulllesið — bein niðurstaða "a threshold in **average** wind speed 5–10 m/s" + keðju-tilvitnun í McClung & Schaerer 2006: "7 m/s"/"10–25 m/s"/">25 m/s", ÖLL fyrir **klukkustundarmeðalvind** samkvæmt heimildinni sjálfri, sjá `research-report.md`); `SLF-INTERP-GUIDE` ("gale-force, **average speed** >100 km/h ≈ 27,8 m/s meðan á snjókomu stendur") |
| Inputs | `wind_speed_10m[]` (m/s, **stundargildi**, EKKI staðfest klukkustundarmeðaltal), `wind_gusts_10m[]` (m/s, liðin klst. **hámark**, EKKI meðaltal), `snowfall[]` (endurnýtt úr Vísi1) |
| **C2 — tímaleg eining passar EKKI** | Heimildartölurnar eru allar fyrir *klukkustundar-MEÐALVIND*. Appið hefur hvorki hviðu-meðaltal né staðfest klukkustundarmeðaltal — aðeins stundargildi (`wind_speed_10m`) og liðinnar-klst.-hámark (`wind_gusts_10m`). Hvorugt er sama tímastærð og heimildin mældi. **Því er ENGIN flokkun framkvæmd lengur á neinu gildi, hvorki hviðu né stundarhraða, gegn þessum mörkum.** Tölurnar eru eingöngu varðveittar sem skráð heimildarviðmið (`WIND_RESEARCH_REFERENCE_MS` í `.mjs`-skránni) til samanburðar með berum augum, aldrei notaðar í reikningi. |
| pseudocode | `windTransportContext(hourly, tIndex, recentSnowWindowHours=6)` — skilar `windSpeedMs`/`windGustMs` sem hrein lýsandi gildi + FASTRI (óháð inntaki) `windResearchBandApplied: "not_applied (temporal mismatch…)"` strengi, aldrei úrskurð |
| Úttak | `{ windSpeedMs, windGustMs, windResearchBandApplied, recentSnowfallSumCm, recentSnowPresent, windDirectionAvailable: false }` |
| Vindátt | `windDirectionAvailable: false` ALLTAF í núverandi samningi — landslagshlið/vindátt-í-móti aldrei ályktað |
| Mótdæmi | hviða 20 m/s en 0cm nýsnjór síðustu 6 klst. → `recentSnowPresent: false`. Einnig: hviða 26/27 m/s lendir EKKI lengur í neinu "optimal_drifting"-bili — `windResearchBandApplied` er sami fasti strengurinn óháð gildi (C2-lagfæring, sjá `test-results.md`, sannaði áður ranga 10–25 m/s flokkun á 26–27 m/s hviðu) |
| IS dæmi | "Hviða 20 m/s, stundarhraði 15 m/s (bæði lýsandi gildi, ekki flokkuð gegn heimildarmörkum þar sem þau eru fyrir klukkustundarmeðalvind). Engin líkanreiknuð snjókoma í tiltækum gögnum síðustu 6 klst.; eldri laus snjór er ekki útilokaður. Vindátt EKKI tiltæk — ekkert sagt um hlémegin/vindhlið." |
| EN dæmi | "Gust 20 m/s, instant speed 15 m/s (both descriptive values, not classified against the literature bands since those are for hourly-average wind speed). No modeled snowfall in the available data for the last 6h; older loose snow is not ruled out. Wind direction NOT available — nothing said about lee/windward loading." |
| GO/PARTIAL/NO-GO | **GO** fyrir "sýnilegur vindhraði/hviða sem lýsandi gildi + nýsnjósamhengi (til staðar/ekki)". **NO-GO** fyrir hvers kyns rannsóknarbils-/vindhjúps-/snjóflóðahættuflokkun — tímaleg eining passar ekki við heimild, vindátt vantar, engin landslagsgögn. |

---

## Samantektartafla — eðlisfræðileg heimildargæði vs. gagnagæði vs. snjótúlkunarstaðfesting

| Vísir | Eðlisfræðileg heimildargæði | Gagnagæði/þekja (þessi app) | Snjótúlkunarstaðfesting | GO/PARTIAL/NO-GO (afmörkuð framsetning) |
|---|---|---|---|---|
| Nýsnævi | Sterk (SLF + OM-skjölun, bein lestur) | Full 11-breytu þekja, cm/liðin klst. | Engin (engin cm-mörk gefin af SLF) | **GO** fyrir sýnilega summu; **NO-GO** fyrir "púður" |
| Hláka/endurfrysting | Miðlungs (SLF ferðaráðgjöf, ein tilvitnun) | Full þekja fyrir hita/regn/ský | Engin (H1/H2 óstaðfestar í #484 sjálfu) | **PARTIAL** fyrir mynstur+samhengi; **NO-GO** fyrir skorpu |
| Birta | Sterk fyrir is_day/ský (OM-skjölun); miðlungs fyrir whiteout-ramma (secondary) | Full þekja | Engin fyrir whiteout/flat light/snjóblindu | **GO** fyrir hrá gildi; **NO-GO** fyrir whiteout |
| Vindáhrif | Sterk (ISSW ritrýnt, fulllesið) + SLF | Full þekja fyrir hraða/hviðu; vindátt vantar algerlega | Engin (engin landslagsgögn, engin vindátt) | **GO** fyrir hrá gildi+samhengi; **NO-GO** fyrir vindhjúps-/snjóflóðamat |

Ekkert "GO fyrir færi" eða "GO fyrir púður" er gefið út neins staðar í þessu skjali.

---

## Næsta minnsta innleiðingarskref (tillaga, engin framkvæmdarheimild)

Bæta við núverandi rannsóknarsíðu (`/research/fjallabak`, aðeins eftir sérstakri heimild) EINNI nýrri, sjálfgefið lokaðri disclosure sem sýnir þessi fjögur reiknuðu samhengismerki (nýsnjósumma/hláku-frostmynstur/skýjahula-birta/lýsandi vindgildi — ENGIN vindbilsflokkun, sjá C2) við hlið núverandi samanburðar — ENGIN ný stigagjöf, ENGIN ný litamerking fyrir "gott/slæmt færi", aðeins hrá samhengisgögn með sömu fyrirvörum og hér.

## Einfalt LÍV-endurgjafarsnið (IS/EN)

| Reitur | IS | EN |
|---|---|---|
| Staður/tími | Punktur/svæði + dagsetning/klst. | Point/area + date/hour |
| Nýsnævi/skorpa | Eigin mat á nýsnjó og skorpu á staðnum | Own assessment of fresh snow and crust on site |
| Birtuskil | Hvernig birta/ský hafði áhrif á sýn | How light/cloud affected visibility |
| Vindáhrif | Sjáanleg ummerki um vindflutning snjós | Visible signs of wind-transported snow |
| Samanburður við veðurspá | Stóðst/stóðst ekki það sem forritið sýndi | Matched/did not match what the app showed |
| Óvissa | Hvað var óljóst eða erfitt að meta | What was unclear or hard to assess |

Ekkert blanket nýtt viðtal eða útvíkkuð gagnaöflun fylgir þessu sniði — það er einfaldlega skipulögð leið fyrir LÍV að gefa endurgjöf eftir eigin vali.

## Lokaskýringar Ripley eftir review — 2026-12-14

GO hér er rannsóknarráðlegging um nákvæmlega afmarkaða framsetningu, ekki heimild til app-innleiðingar eða birtingar. Lofthitamynstur er áfram PARTIAL: núverandi rannsóknarfall getur parað hlýinda-/frostkafla yfir vantað hitaslot; það sannar ekki samfellda röð. Við mögulega innleiðingu skal gat rjúfa slíka fullyrðingu/merkja UNKNOWN; ekki flytja rannsóknarfallið óbreytt í production. recentSnowPresent er aðeins tilvist gildrar líkanreiknaðrar snjókomu í skoðuðum glugga; recentSnowfallStatus/coverage verður að fylgja, og false útilokar ekki eldri lausan snjó.
