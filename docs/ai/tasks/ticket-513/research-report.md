# #513 — research-report.md (túlkunarlíkan vélsleðafæris v0.1)

Rannsókn og lítil offline-regluprófun samkvæmt `approved-prompt-v1.md` (P1(b)). **0 live veðurköll í þessari keyrslu** — engin lyklaleit, engin `.env*`-opnun, ekkert API-kall. Vefskjölun og frumheimildir voru lesnar beint (ekki eingöngu leitarbrot) þar sem það tókst; hvar það mistókst er skráð hér heiðarlega, ekki falið.

## Leiðréttingarnóta (umferð 2, C1–C3)

Jonesy's result-review (umferð 1) sýndi þrjú sönnuð atriði sem leiðrétt eru í þessari útgáfu skjalsins: (C1) `windowSum` notaði fjölda eftirlifandi indexa sem "vænt" í stað umbeðins gluggastærðar, og þvingaði ekki-tölugildi (`true`/strengi/`NaN`) í summu; (C2) vind-rannsóknarmörkin voru ranglega borin saman við `wind_gusts_10m` (liðinnar-klst-hámark) í stað þess að viðurkenna að heimildin mælir klukkustundar-MEÐALvind, allt önnur tímastærð; (C3) "sunshine_duration er ekki til sem klukkustundabreyta" var of sterk fullyrðing — nafnið sést í Open-Meteo's hourly "Additional Variables"-lista án staðfestrar hourly-skilgreiningar, rétt orðalag er "óstaðfest", ekki "ekki til". Allar þrjár leiðréttar hér að neðan; sjá `cc-report-fixes.md` fyrir fulla úttekt og `test-results.md` fyrir nýja raunkeyrslu.

## Framkvæmdarsamantekt

- Fjórir vísar afmarkaðir og reglusamningur skrifaður: nýsnævi, hláka/endurfrysting, birta, vindáhrif. Sjá `interpretation-model-v0.1.md`.
- Núverandi 11-breytu production-samningur (api/_lib/fjallabakResearch/core.js) og Open-Meteo-skjölun krosslesin beint (ekki eftir minni). `direct_radiation`/`diffuse_radiation` ERU til sem klukkustundabreytur (meðaltal liðinnar klukkustundar, W/m²) en eru EKKI meðal núverandi 11 breyta appsins. `wind_direction_10m` er skjalfest klukkustundabreyta en heldur ekki í núverandi 11 breytum — staðfestir orðalag promptsins beint. **Leiðrétt (C3):** `sunshine_duration`-nafnið sést í Open-Meteo's hourly "Additional Variables"-lista, EN skýr hourly skilgreining/eining/tímamerking fannst EKKI í töflunni sem raunverulega var lesin (aðeins daily/15-mín eru skjalfest þar) — þetta er **óstaðfest hourly semantics/raunframboð**, EKKI "ekki til"/"ekki hægt", eins og ranglega var fullyrt í fyrri útgáfu þessa skjals.
- Keyrsluskrá (`research/interpretation-model.mjs` + `research/interpretation-model.test.mjs`) skrifuð og keyrð með BERUM `node` (ekki Vitest/Vite) — sjá `test-results.md` fyrir nákvæma skipun/exit/úttak (ný keyrsla eftir C1/C2-lagfæringar).
- Söguleg prófun: **NOT_DONE**. Óháð endurlestri á öllum varðveittum #484-gögnum (sjá neðar) er EKKERT hrátt veðursvar varðveitt neins staðar í þessu repo — bæði `customer-probe-output.json` og `customer-diagnostic-output.json` hafa `"raw_retained": false` sett beinlínis; aðeins SHA256-hash og þekjutölur eru varðveittar, aldrei tölugildi. Þetta er ekki hindrun fyrir afurðir 1–3, aðeins fyrir söguleg tilvik sjálf.

## Heimildir lesnar beint (fullur fetch, ekki aðeins leitarbrot)

| ID | Heimild | Stofnun/höfundur | Sótt/lesið | Hvernig lesið |
|---|---|---|---|---|
| OM-DOCS-2026-12-14 | https://open-meteo.com/en/docs | Open-Meteo | 2026-12-14 | Full HTML-síða sótt og lesin (44.130 stafir), ekki aðeins leitarbrot |
| SLF-INTERP-GUIDE | `Interpretationshilfe_EN.pdf` (slf.ch/files/user_upload/SLF/Lawinenbulletin_Schneesituation/Wissen_zum_Lawinenbulletin/Interpretationshilfe/Interpretationshilfe_EN.pdf) | SLF/WSL (Institute for Snow and Avalanche Research) | 2026-12-14 | PDF sótt (HTTP200, ~5,76MB); upprunaleg WebFetch-vinnsla gat ekki lesið PDF-tvíundargögnin beint, en skráin var vistuð staðbundið og **`pdftotext` keyrt á hana beint** (950 línur af lesanlegum texta), svo innihaldið er raunverulega lesið, ekki giskað |
| WMO-SUNSHINE-270 | https://codes.wmo.int/wmdr/ObservedVariableAtmosphere/270 | WMO (World Meteorological Organization) | 2026-12-14 | Full HTML-síða sótt og lesin |
| ISSW-2018-WRIGHT | `ISSW2018_P10.27.pdf` (arc.lib.montana.edu/snow-science/objects/ISSW2018_P10.27.pdf) — Wright, P.J., Comey, B., Comey, M. (2018), "Thresholds in Wind Speed, Air Temperature and Relative Humidity Controlling Slab Formation", Proceedings, International Snow Science Workshop, Innsbruck, Austria | Inversion Labs / Bridger-Teton National Forest Avalanche Center | 2026-12-14 | Sama aðferð og SLF-skjalið: PDF sótt, `pdftotext` keyrt beint, allur texti lesinn (ritrýnt ráðstefnurit, peer-reviewed) |

## Heimildir sem mistókst að ná beinum lestri á — skráð heiðarlega

- **avalanche.ca** (Avalanche Canada) glossary-síður (`wind-transport`, `crusts`, `wind-effect`): **þrjár beinar tilraunir mistókust** (tvær 404, ein DNS-villa á `migrate.avalanche.ca`). Tölur sem birtast í leitarvélarsamantektum ("moderate winds 25–40 km/h... most conducive to wind slabs", "light winds <25 km/h", "strong winds >40 km/h") eru **leitarvélar-útdráttur, EKKI sjálfstætt staðfestur beinn lestur** af mér. Þessar tölur eru **ekki** notaðar sem aðalheimild í `interpretation-model-v0.1.md` — ISSW-2018-WRIGHT (ritrýnt, fulllesið, m/s-einingar sem passa beint við `wind_speed_10m`/`wind_gusts_10m` samninginn) er notað í staðinn sem megin-vindheimild. Avalanche Canada-talan er nefnd aðeins sem ómerkt viðbótarsamhengi, merkt UNVERIFIED-VIA-FETCH.
- Whiteout/flat-light-skilgreining (NSIDC/FAA/Wikipedia): aðeins leitarvélar-samantekt, engin bein síða fullsótt. Notuð eingöngu sem **hlutlaus bakgrunnsrammi** fyrir birtuvísinn (að overcast ≠ whiteout, aðgreining flat light/whiteout er til) — merkt `WHITEOUT-SECONDARY`, ekki aðalheimild fyrir neina tölu/þröskuld.

## Núverandi gagnasamningur — staðfestur beint gegn Open-Meteo-skjölun (2026-12-14)

| Breyta | Gildistími (OM-skjölun) | Eining | Í núverandi 11 breytum appsins? |
|---|---|---|---|
| temperature_2m | Instant | °C | Já |
| cloud_cover | Instant | % | Já |
| cloud_cover_low | Instant | % | Já |
| visibility | Instant | m | Já |
| snowfall | Preceding hour **sum** | cm | Já |
| snow_depth | Instant | m | Já |
| rain | Preceding hour **sum** | mm | Já |
| precipitation | Preceding hour **sum** | mm | Já |
| wind_speed_10m | Instant | m/s (app notar `wind_speed_unit=ms`) | Já |
| wind_gusts_10m | Preceding hour **max** | m/s | Já |
| is_day | Instant | 0/1 | Já |
| wind_direction_10m | Instant | ° | **Nei** — skjalfest hjá provider, ekki í núverandi samningi |
| direct_radiation | Preceding hour **mean** | W/m² | **Nei** |
| diffuse_radiation | Preceding hour **mean** | W/m² | **Nei** |
| sunshine_duration | Nafn sést í hourly "Additional Variables"-lista; **skýr hourly skilgreining/eining/tímamerking ekki staðfest** af töflunni sjálfri. Daily/15-mín ERU skjalfest. | óstaðfest (sekúndur í daily/15-mín) | **Nei — og hourly-raunframboð er sjálft óstaðfest, leiðrétt frá "ekki til" (C3)** |

Þetta staðfestir orðalag promptsins nákvæmlega ("engin vindátt í núverandi 11 breytum"). Fyrri útgáfa þessa skjals fullyrti ranglega að `sunshine_duration` væri "ekki til sem klukkustundabreyta hjá Open-Meteo yfirhöfuð" — **leiðrétt (C3):** nafnið er sýnilegt í hourly-hlutans "Additional Variables"-lista, en engin skýr hourly skilgreining/eining/tímamerking fannst í þeirri sömu töflu sem lesin var. Rétt staða er því **óstaðfest hourly semantics og raunframboð**, ekki útilokun. Enginn API-probe var gerður til að leysa þetta í þessari umferð (ekki heimilt, 0 live-köll).

Open-Meteo-skjölun um fortíðar-/framtíðarglugga (bein tilvitnun): *"Time always starts at 0:00 today and contains 168 hours."* og *past_days*-lýsing: *"If past_days is set, yesterday or the day before yesterday data are also returned."* Fortíðargögn eru lýst sem **"archived forecasts"**, ekki sem beinar mælingar — staðfestir MODEL_PAST-greinarmuninn sem þegar er í #507/#511/#512-samningnum, ekki ný forsenda.

## SLF-tilvitnanir sem liggja til grundvallar reglukortunum (bein `pdftotext`-útdráttur)

- Nýsnævi: *"The amount of additional loading by new snow onto the existing snowpack is the crucial factor of the new snow problem. How critical the loading is, depends on various factors such as air temperature, wind or characteristics of the old snow surface."* — Duration: *"Typically during snowfall and up to a few days after."*
- Vindhjúpur + nýsnævi (hörð vindmörk): *"If the wind blows in gale-force (average speed > 100 km/h) during the snowfall, use the avalanche problems new snow and wind slab."*
- Hláka/endurfrysting (ferðaráðgjöf fyrir vota snjóvandamálið): *"If the wet snow surface freezes overnight due to clear skies and cold temperatures then develops a strong supporting crust, favourable conditions will usually be present in the morning. After warm, overcast nights, the problem will often be in existence in the morning."*

## ISSW-2018 (Wright, Comey & Comey) tilvitnanir — vindvísir

- Eigin niðurstaða skýrslunnar: *"a threshold in average wind speed in the range of 5-10 m/s corresponds with a transition from loose to slab-forming conditions."*
- Tilvitnun ÞEIRRA í McClung & Schaerer (2006) — **ég hef EKKI sjálfstætt lesið McClung & Schaerer sjálft, aðeins þessa tilvitnun í ritrýndu greininni**, skráð sem keðju-tilvitnun (secondary citation chain), ekki frumlestur: *"wind speeds in excess of 7 m/s for wind packing to begin... wind speeds of 10-25 m/s as optimal for drifting and slab formation, and speeds greater than 25 m/s resulting in scour at ridgetop locations."*
- Takmörkun sem skýrslan sjálf tekur fram: *"these are preliminary results with small sample sizes."* — varðveitt í reglukortinu sem HYPOTHESIS-merking, ekki upphafið í SUPPORTED.

**Leiðrétting (C2, umferð 2):** gögnin ofantalin (bæði ISSW-niðurstaðan sjálf og McClung & Schaerer-tilvitnunin) eru ÖLL fyrir klukkustundar-**meðalvind** ("average wind speed"/"average speed"). Fyrri útgáfa `interpretation-model-v0.1.md`/`research/interpretation-model.mjs` beitti þessum mörkum ranglega á `wind_gusts_10m` (liðinnar-klst.-HÁMARK, ekki meðaltal) og gaf þar með falska nákvæmni — t.d. flokkaðist hviða 26–27 m/s sem "optimal_drifting_10_25ms" þrátt fyrir að heimildin sjálf segi >25 m/s = scour. Leiðrétt: ENGIN flokkun er lengur framkvæmd á neinu vindgildi (hvorki hviðu né stundarhraða `wind_speed_10m`, sem er sjálft ekki heldur staðfest klukkustundarmeðaltal) gegn þessum mörkum — tölurnar eru aðeins varðveittar sem heimildarviðmið til samanburðar, aldrei notaðar í reikningi (sjá `interpretation-model-v0.1.md` Vísi 4 og `test-results.md`).

**Leiðrétting (snjóvatnsgildis-stuðull, umferð 2):** Open-Meteo's eigin setning um mm-vatnsgildi ("divide by 7 … e.g. 7 cm snow = 10 mm") er stærðfræðilega innbyrðis ósamkvæm (7cm/7 = 1mm samkvæmt fyrri hlutanum, en 10mm samkvæmt eigin dæmi — þetta er veitanda-textavilla, ekki okkar reikningur). Þessi stuðull var ALDREI notaður í neinum reikningi í þessari rannsókn, en var nefndur í skjalatexta sem "7:1 hlutfall" — það orðalag er nú fjarlægt úr `interpretation-model-v0.1.md` og kóðakommentum; aðeins ósamræmið sjálft er skráð hér, enginn einn stuðull gefinn upp sem réttur.

## Innri heimildir endurnotaðar (#484/#507/#511/#512)

Lesnar/endurnotaðar beint fyrir þessa lotu (ekki endurrannsakaðar): `docs/ai/tasks/ticket-484/final-assessment.md` (H1/H2-tilgátur um daghlýindi→næturfrost og fjölda-daga-hlýindi→frost, **sjálf merktar sem óstaðfestar tilgátur, ekki samþykkt regla** — varðveitt óbreytt hér), `docs/ai/tasks/ticket-484/customer-grid-check/{customer-probe-output.json,customer-diagnostic-output.json,result-review-diagnostic.md,http400-diagnosis.md}` (staðfestir `raw_retained:false` í báðum tilvikum), `docs/ai/tasks/ticket-484/drive-evidence-recheck.md` (staðfestir aðeins að Jóns beinu svör **eru ekki til í þessu repo-checkout** — aðeins Drive-tilvísanir sem ekki er hægt að lesa án tengils; ekkert í þessari skýrslu er því byggt á beinni tilvitnun í Jón, aðeins á endursögn úr `final-assessment.md`), `docs/ai/tasks/ticket-484/fjallabak-rules/cc-report.md` (staðfest: fjallar um lagalegt aðgengi að friðlandinu, EKKI veðurtúlkun — ekki notað sem heimild hér, aðeins til að staðfesta það fjallar ekki um sama efni). Engin Drive-tengiheimild var aðgengileg í þessari keyrslu (engin ný connector-tilraun gerð, ekkert vantandi connector stöðvaði vinnuna, í samræmi við leiðbeiningu).

## Takmarkanir og hvað er ÓLESIÐ

- SLF-skjalið er aðeins lesið í enskri útgáfu; þýska/franska frumútgáfan (ef munur er) ekki krossborin.
- McClung & Schaerer (2006) "The Avalanche Handbook" sjálft ekki lesið beint — aðeins tilvitnun í ISSW-2018.
- Avalanche Canada-efni ekki beint sótt (sjá að ofan) — ekki notað sem talnaheimild.
- Jóns beinu svör (#484) eru ekki aðgengileg í þessu repo-checkout (aðeins Drive-tilvísanir) — ekki vitnað beint, aðeins endursögn úr `final-assessment.md` notuð, með skýrri merkingu um að það sé endursögn.

## Niðurstaða

Fjórir vísar hafa nothæfan, rekjanlegan grunn fyrir fund LÍV 14. janúar 2027 — sjá GO/PARTIAL/NO-GO per vísi í `interpretation-model-v0.1.md`. Engin production/app-breyting, engin live-köll, engin ný outreach.

## Viðbót — samþykkt FB-07 customer-framboðsprófun, 2026-12-14

Síðari sérstök prófun er nú PASS, sjá [gagnamat og lokamat](customer-probe/result-review.md) og [sanitized evidence](customer-probe/probe-output.json). Ein HTTP200 customer-sókn á FB07,14×168=2352 valid, réttar einingar/UTC ás og engin göt, sannar byggingarlegt framboð vindáttar/direct/diffuse fyrir þennan punkt/sókn. Fyrri „ekki raunprófað“ í rannsóknargagnaframboðstöflu er söguleg staða fyrir þessar3breytur; þetta er ekki nýtt GO fyrir veðurtúlkun eða production-samningsbreyting. Sunshine/modelrun/freshness/fulltrúagæði og söguleg færisprófun áfram óstaðfest. 1/1 tilraun notuð; engin endurkeyrsluheimild.
