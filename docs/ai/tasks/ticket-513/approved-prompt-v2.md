# #513 — samþykkt lagfæringarprompt v2 — 2026-12-14


**Jonesy APPROVED umferð 2 án nýrra skilyrða. Keyra aðeins með CURRENT READY_FOR_CC og vísun hingað.** Aðeins C1–C3 úr result-review umferð1, innan research/ og viðeigandi rannsóknarskjala. Fyrra approved-v1 immutable. Lesa docs/ai/README/CURRENT, v1, result-review og fyrirliggjandi research-script/tests. Engin app-/API-breyting, live/lyklar/.env/Git/Drive/GitHub/outreach/deployment.

### C1 — vænt tímabil og valid gögn

windowSum fær ótvíræðan **umbeðinn** expected-slot fjölda (windowHours) í stað þess að telja bara indices sem lifðu clipping. TIndex10/window96 með 11 tiltækum klst. er partial, coverage11/96, aldrei full. Varðveita (T-window,T] regluna og full/partial/unknown. Aðeins finite numeric values teljast til summu/coverage; true/string/NaN/Infinity/null/missing eru missing, engin coercion/zero-fill. Summa tiltækra gilda má birtast sem partial subtotal, ekki full-gluggasumma; engin gildi → null/unknown.

Skipta misvísandi PASS-corruption-prófi út fyrir rétt vænt outcome: [1,true,2], [1,'2',2], [1,NaN,2] fyrir3h → sum3, coverage2/3, partial; tIndex10/window96 →11/96 partial; full96h → full. Uppfæra alla callers á einfaldan hátt, ekki almennan validator-framework. Einingamisræmi er annað en type corruption: annaðhvort prófa einfalt expected-unit check í rannsóknarinntaki eða merkja greinilega NOT_TESTED/utanaðkomandi forsendu, ekki fullyrða að boolean-próf sanni einingar. Leiðrétta test-results scenario matrix til samræmis.

### C2 — sambærilegar vindstærðir, ekki hviðuþröskuldur

ISSW-heimild lýsir hourly average wind speed; SLF average>100 km/h. Hviða er ekki meðalvindur. **Ekki heldur kalla Open-Meteo instant wind_speed_10m staðfest klukkustundarmeðaltal.** Einfaldasta samþykkta leiðin er að halda numeric rannsóknarmörkum í heimildatexta sem viðmið með óstaðfestri yfirfærslu en fjarlægja beitingu þeirra á núverandi provider-gildi úr pseudocode. Sýna speed/gust sem aðskilin lýsandi gildi; wind-band UNKNOWN/not_applied vegna temporal mismatch. Engin ný averaging-gagnasókn eða framleiðslutúlkun.

Ef sambærilegt hourly-mean inntak er sérstaklega notað aðeins í synthetic dæmi, skal temporal-kind vera explicit og óviðeigandi gust/instant ekki band-classified. >25 m/s scour og 100km/h strict> reglur fylgja heimild og boundary25 er ekki falin óstaðfest niðurstaða. Ekki skylda að halda band-falli ef einfaldara er að sleppa því. Regression: speed3/gust20 gefur enga gust-derived transport band classification; ekkert 'optimal10–25' á26/27. Uppfæra IS/EN líkan/skýrslu/pseudocode í samræmi. Endurnefna transportableSnowLikely í lýsandi recentSnowPresent (N4) þegar sama fall er snert; þetta er ekki GO fyrir vindflutning eða snjóflóð.

### C3 — heimildarorðalag rétt, engar óstuddu útilokanir

Í research-report, model, test-results og cc-report leiðrétta sunshine_duration: nafnið sést í hourly Additional-lista en skýr hourly skilgreining/eining/tímamerking er ekki staðfest af lestri töflunnar; daily/15min eru sýnileg. Niðurstaða **óstaðfest hourly semantics/real framboð**, ekki „structurally unavailable hourly / ekki hægt“. Enginn API-probe til að leysa það í v2. Staðfesta núgildandi docs read-only, skrá kafla/URL/lesdag.

Provider-setning um snow cm/vatnsgildi og dæmi7cm=10mm er ósamkvæm ef 'divide by7' er lesið sem mm. Fjarlægja óstudda stuðulreglu úr líkani/kóðakommenti, skrá ósamræmið stutt og **ekki nota conversion í útreikningi**. Engin ný snjóeðlisfræðileg tilgáta til að laga provider-textann.

### Smá samræming innan snerttra lína

N1: circularMean í [0,360),359/1 normaliserað≈0 (og próf grípur360), engin víðari directional hönnun. N2: töflur nefni24/48/72/96h. N3: ský30/70 rannsóknarflokkun samræmd kóða/líkani eða lýsandi raw ský án nýrra marka; SLF nætursamhengi ekki sjálfkrafa staðfest fyrir allan frostkafla dags/nætur. Það má skrá takmörkun eða sleppa afleiddum crust-texta, ekki innleiða nýjan crust-vísi.

### Sannprófun og afhending

Keyra með **berum node** og vista exact command/exit/actual output, ekki handskrifað expected sem actual. Ný próf þurfa að falla gegn röngu C1/C2 hegðuninni; engin falsa16/16 þekjustaðhæfing. Endurskrifa núverandi test-results svo hún lýsi nýjustu raunkeyrslu (fyrri cc-report varðveitt með leiðréttingarnótu, ekki þegjandi eytt saga).

Skila `cc-report-fixes.md` með C1–C3 skrá/niðurstöðu, prófum og afmörkuðum GO/PARTIAL/NO-GO. Jonesy skrifar `result-review-fixes.md`. Engin þörf á appbuild/full-suite þar sem enginn appkóði breytist. 0 live veðurköll og engin lykilstaðukönnun. Kóðabreytingar aðeins docs/ai/tasks/ticket-513/research og nauðsynlegir skýrslu-/líkanatextar.

Þetta er önnur review-umferð fyrir sömu afhendingu. Stoppa eftir sýndu C1–C3 leiðréttingarnar og checks; ef þriðja umferð virðist nauðsynleg þarf stutta eigandaákvörðun, ekki nýjan sjálfvirkan prompt/review-hring. Optional fræðileg útvíkkun ekki blocker.

## Framkvæmdarskýringar eftir samþykki Jonesy v2

- circularMean normaliserast **eftir** round1/námundun svo 359.96→360 verði0. Prófið leyfir ekki360 eða >359 sem staðgengil núlls í359/1-tilvikinu.
- Þegar vind-bands fara úr kóða þarf að samræma GO-línur, samantektartöflu, IS/EN dæmi og tillögu að næsta innleiðingarskrefi líka. Tölur heimildar eru þá aðeins skráð fræðileg viðmið, ekki samþykkt band-merking á núverandi gögnum.
- Ef regression-sönnun gerð gegn v1 nota einangrað tmp-afrit, ekki endurskrifa working research-script fram og til baka. Nota aðeins þær eldri skrár sem raunverulega hafa verið varðveittar; ekki búa til tilbúið 'v1'.
- Test-results byrjar á stuttri nótu um að fyrri16/16 var úrelt/leiðrétt vegna C1–C3; ný full actual native-node keyrsla fyrir neðan. Ekki varðveita misvísandi gamla PASS fullyrðingu sem núgildandi.
- Lesa docs/ai/README/CURRENT, approved-v1 (saga), result-review C1–C3 og nýjustu Jonesy v2 áður en skrifað. Engin execution úr prompt-review; þetta skjal er eina keyrslupromptið. 0 veðurköll/lykilstaðukönnun, engin app-/Git-/Drive-/GitHub-/deployment aðgerð. CC á cc-report-fixes, Jonesy á result-review-fixes. Engin sjálfvirk þriðja umferð.
