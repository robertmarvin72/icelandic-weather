# #515 — hitasögusamantekt fyrir valda A/B-punkta

## Ripley initial prompt — umferð 1 — 2026-12-15

**Til Jonesy-review, ekki keyrsluprompt.** Eigandi heimilaði stofnun sérmiða og prompt: https://github.com/robertmarvin72/icelandic-weather/issues/515. #513 rannsóknaráfanga og #514 er lokið að sögn eiganda. Þetta er lágmark/hámark úr klukkustundahitagögnum, ekki innleiðing PARTIAL hláku/frost-skorpureglu úr #513.

### Fyrst read-only gagnaleið og samhengi

Lesa AGENTS/CLAUDE/docs/ai/README/CURRENT; #513 final-assessment og interpretation-model takmarkanir; #514 approved/report/review og local-production-parity. Lesa FjallabakResearch.jsx/tests, fjallabakSnowfall.js/tests, UTC/presentation helpers, i18n og hook/core gagnasamning read-only. Vernda samþykkt UX/hitaferla/snjókomusummur. Ekkert docs/research script flutt inn í app.

Núverandi gögn innihalda temperature_2m í°C, hourly.time, fetchedAt perpunkt og selectedTimeIso fyrir bæði A/B. Allir10punktar eru tiltækir í production og ordinary local demo; DEV-plugin sækir valiðpar gegnum production API og verify-mode afmarkast við gömlu tvo. **Ekki endurheimta gömlu tveggja-punkta DEV-takmörkunina** eða breyta fetch/cache/key/verification. Rannsóknarprobe #513 er1/1 notaður, ekki keyra.

### A. Lítill client-only útreikningur

Fyrir H24/48/72/96 og valinn heilan UTC-tíma T velja nákvæmlega H tímasetta **stundarhita** við T−(H−1)h,…,T, þ.e.(T−Hh,T]. Þetta er úrval hourly samples, ekki Hklst.meðaltal, ekki samfelld mæld daghá-/lággildi. Ekki draga tíma-vigtuð hlýinda-/frostklst. af sýnishornunum eða álykta um bráðnun/skorpu.

VæntH reiknað áður en lookup fer fram. Nota parseUtcIso, aldrei Date.parse/newDate(offsetlausstr); við dagamörk og jafn offset-tíma gildi sömu epoch. T−Hh útilokað/T innifalið/eftirT ekki notað. Ekki nærstætt index-fallback. T utan afhentsglugga →coverage samkvæmt exactslots, ekki fakefull; ef0gild →unknown.

Búa til lítinn helper t.d.src/lib/fjallabakTemperature.js (client-only) með `temperatureWindowSummary({times,values,unit,endTimeIso,windowHours})` og wrapper fyrir fjóragluggana. Unit nákvæmlega°C; finite numeric **neikvæður hiti er gildur**; null/undefined/boolean/string/NaN/Infinity teljast missing og ekki0. Raun0 gilt. Duplicate/unparsable/offhour/nonmonotonic axis eða ógiltT →unknown meðreason, engin last-value-wins. Einföld missinghour gap í otherwise sorteduniquehours →partial. Röng/vantandieining→unknown.

Return perwindow windowHours/expectedHours/validHours/status(full,partial,unknown)/minC,maxC. **Min/max aðeins full, annars null**, ekki öfgagildi hlutaröðar undir fullum gluggaheitum. Full efvalid==H; partial0<valid<H; unknown0valid eða óáreiðanlegurás/unit. Allt-neikvæð röð fær rétt neikvætt max, ekki upphafsgildi0; initialize meðInfinity/−Infinity eða jafngildi og tæki empty ekki numeric Infinity. Floatafrúnun aðeins í birtingu. Sameiginlegur source-context eins og #514 (eigin fetchedAt+T), sourceunknown efósönnuð; ekkert nýtt now/anchor viðmið á gömulgögn.

Endurnýta fyrirliggjandi hrein helpers ef þeir nýtast; ekki byggja almennt windowframework eða refactor allt #514 til að forðast nokkrar endurteknar línur. Heimilt að endurnýta sourceContext úr #514 án merkingarbreytingar; ekki endurnefna/útvíkka API þess vegna þessa miða. Ef valinn smallshared helper krefst að snerta #514, sýna ástæðu og halda regression tests; sjálfgefið snjókomukóði óbreyttur.

### B. Samantekt, ekki nýtt stjórnborð

Eitt nýtt sjálfgefið lokað Disclosure **„Skoða hitasamantekt“ / „View temperature summary“** rétt eftir snjókomusummur og fyrir núverandi hitaferla. Fjórarraða tafla með glugga, A/ID og B/ID. Hvercell skýr „Lægst/Min“ og „Hæst/Max“ með°C ogcoverageH/Hklst.; hnit/nativeprompts ekki íUI. „Lægsti/hæsti líkanreiknaði hiti úr klukkustundagildum í gluggum sem enda á völdum tíma“ skýrir hvað er veriðað sýna. Breyturöð/aukaoptions/hitaflokkalitir ekki bætt við.

Partial: „Gögn vantar —20/24klst.“, min/max ekki sýnt. Unknown: skýr gögnvantar/eininga-/ásvilla efneeded, ekki „0°C“. Status-punktur error/keymissing/loading ein nóta fremur en fjórföld; gated sama ogexisting ComparisonTable. Engin gömulparsgildi undir nýjumID. Upprunaflagg „Inniheldur spá“/sourceunknown perpunkt, fetchedAt/stale áfram einsog#514. Fullþekja merkir ekki mælingar eða fullsögu fyrirfutureT.

Allur nýr texti í i18n IS/EN. Nota existing numberformat birtingu; forðast -0.0 viðtinynegative sem gæti lesist sem frostgreining (einfaldast sýna aukastaf ef þörf á að varðveita formerki; ekki nýtt hitamark/alarm). Fyrirvarinn á að segja „lofthiti staðfestir ekki snjófæri/harðfenni“ stutt, ekki ný öryggisgátt. Mobile lesanlegt án láréttsskruns; mörkUI og10punkta val óbreytt. Kort og hitaferlar varðveittir, allarafritaðar tables ekki heimilar tilresponsive.

### C. Sannprófun án nýrrar sóknar

Helper-tests: mismunandisynthetic gögn fyrir allar4window min/max; allnegative/allpositive/zero; vinstri/hægri/off-by-one; daylight/UTCmidnightZ/offsetless og nonUTC keyrsla; T=nearstart11/96partial/expected96; missinghour/null/type/NaN/Infinity; wrongunit/duplicate/offhour/reverseaxis; allmissingunknown/null öfgagildi. Réttmin/max ekki bara testsem speglar implementation. Lágmarkshitamörk eru ekki túlkunarþröskuldar.

UI-tests: lokaðdefault/fjórarraðir/full gildi+counts, nýttT uppfærir bæði, swap tölur fylgjaID, partialunknown og errorstale; English/Icelandiclabels; openclose/time reikningur0aukafetch. Varðveita fyrri snjókomutests ogpair-swap abort regression. Lesa hookresponsecontract fyrir stubs, ekki raw-providerbody.

Eitt létt synthetic browser-check sem endurnýtir #514mynstur á phone/desktop og IS/EN (ljós/dökk eftir existingmatrix), opnaramantekt, correctlabels/counts, nooverflow. Stubba fyrirgoto og loka OSM/provider; notavitepreview tilproductionbranch. Ekki stoppa eigandans5173þjón eða keyra real localhostweather í prófum þarsem localadapter getur kallaðproduction. Hreinar mocks default; ekki nýjaframework/dependencies. Enginn localkey-setup.

Keyra ný helper/page +fyrri snowfall/presentation/UTC viðeigandifocusedtests; lint/build. NativeNode-smoke ekki krafa fyrir client-only helper, en aldrei importa helper fráserver með extensionless imports. Fullsvíta/endurbirting/provider-próf ekki sjálfvirk krafa eftirfocusedchecks. Raun-owner eftirimplementation: open, T, swap, sími, IS/EN. Eigandi stjórnarcommit/push/deploy.

### Afhending og STOP

`cc-report.md`: breyttarskrár/ástæða, exactcommands/result, prófuðUIvsóprófað, source/coverage regla og handvirkurtestlisti. Jonesy á result-review, Ripley lokamat. CC CURRENT READY_FOR_CC→CC_IN_PROGRESS→cc-report→CC_COMPLETE. Engar aðgerðir á approvedprompt fyrr enJonesyAPPROVED ogRipley gefurútimmutableversion.

Heimilar skrár: localtemperaturehelper/test, FjallabakResearch.jsx/test, translations.fjallabakResearch.js ogticket515docs/evidence. Hook/API/core/points/auth/cache/devplugin/vercel/package/skor/gating óbreytt. Engin nýveðurbreyta/geislun/vindátt, live calls/key/.env, stig/harðfenni/skorpa/frosthours/meanclassifiers, rawGPS, GitHub/Drive/outreach/stage/commit/push/deploy. Eigandaheimild hér nær issue+prompt, ekki netkeyrslu eða birtingu. STOP aðeins við sýnda nauðsyn utan samþykktsumfangs; hætta þegar þessi fjögurra-raða samantekt virkar ogchecksstandast, optionalpolish ekki nýtt verkefni.

---

## Jonesy review v1 — 2026-12-15

Reviewer: Jonesy (Claude Sonnet 5.5). Prompt-review, engin útfærsla, engin keyrsla, engin Git/Drive/GitHub-aðgerð. Ég las prompt Ripley hér að ofan, CURRENT-haus og bar hann við núverandi `FjallabakResearch.jsx` (frá #514): `temperature_2m` er til í `hourly`, Disclosure-mynstrið (`fjallabak-snowfall-disclosure`, stýrt `open`-state) er til og saga/hitaferlar eru neðar á síðunni.

### Niðurstaða: APPROVED

Engin skilyrði. Umfangið er rétt þröngt (client-only, 0 ný köll, engin flokkun/þröskuldar, helper + ein skúffa) og lærdómar #513/#514 eru innbyggðir (útreiknað `expectedHours`, tímastimpla-lookup, strangur ás, null ≠ 0, engin hlutaöfgagildi, eigið `fetchedAt`). N1–N6 eru ábendingar sem CC má taka inn án þess að stækka umfang; ekkert þeirra er blokkari.

### Athugasemdir (valkvæðar)

- **N1 — merking „24 klst.“**: Gluggi = H klukkustundargildi `T−(H−1)h…T`, þ.e. **24 sýni spanna 23 klst.** (ekki 25 sýni `T−24h…T`). Það er samræmt #514 og samþykkt, en textinn „Lægsti/hæsti … í gluggum sem enda á völdum tíma“ segir ekki hvort endapunktar séu með. Leggið til að CC haldi helpernum eins og er og skrái í cc-report: „H klukkustundargildi, T innifalið“. Ekki breyta UI-texta nema það kosti ekkert.
- **N2 — „-0.0“**: Prompt segir „forðast -0.0“ en leiðin er opin („einfaldast sýna aukastaf“). Velja eina reglu fyrirfram: ef `toFixed(1)` skilar `"-0.0"` er sýnt `"0.0"` (sign aðeins ef afrúnað gildi ≠ 0), með prófi (t.d. −0.04 → „0.0“, −0.05 → „-0.1“, −0.0 → „0.0“). Athugið að núverandi `formatValueOrDash` í aðaltöflunni getur sjálf skilað „-0.0“; ekki breyta henni (utan umfangs).
- **N3 — mörk í prófum**: Prófa að `Math.min/max(...spread)` sé ekki notað á ógild gildi, og að tóm gluggagildi skili `null` en aldrei `Infinity`. Prófin eiga að bera saman við handreiknuð, hardkóðuð gildi (ekki endurreikning í prófi) (eins og promptið segir; ekki nýtt skilyrði).
- **N4 — samræmi við hitaferla**: Hitaferlarnir neðar sýna „Síðustu 96 klst.“ (chartTimes), en samantektin endar á **völdum tíma T**. Ef T er í framtíðinni sýna tölurnar ekki sama tímabil og ferillinn. Það er rétt og útskýrt í textanum („sem enda á völdum tíma“) og ekkert þarf að breyta; bara ekki halda því fram í cc-report/UI að samantektin „passi við grafið“.
- **N5 — breidd á síma**: Hver cell hefur tvö gildi (Lægst/Hæst) + coverage í tveimur dálkum. Einfaldast og læsilegast: tvær línur í sama cell (`Lægst −3.2 °C` / `Hæst 4.1 °C`), coverage `(24/24 klst.)` einu sinni, ekki tvisvar. #514 skjámyndin sýndi þegar línuskiptingu en engan lárétt yfirflæði; sama kröfu á browser-check.
- **N6 — upprunaflagg og lyklar**: Endurnota sömu i18n-texta/lykla fyrir „Inniheldur spá“/„Gagnauppruni óstaðfestur“ úr #514 frekar en að tvöfalda þá, og ekki endurnefna `snowfallSourceContext`. Ef CC vill ekki snerta #514-kóða má kalla hann beint úr nýja helpernum (engin merkingarbreyting). Ný disclosure þýðir annað `<details>` á síðunni — keyra fyrri #514/closed-by-default próf óbreytt til að staðfesta að ekkert þeirra leitar að „fyrsta/eina details“.

### Mín afstaða til umfangs

Raunhæft og lítið, en þetta er önnur töflu-skúffa sem sýnir lofthitaöfgar sem **túlkunarlaus** gögn. Ég sé enga ástæðu til að bæta við neinu (engin hitaflokkun, engin hláku/frost-ályktun, engin aukabreyta) og mæli með að ofangreint haldist; þetta ætti ekki að þurfa fleiri en eina umferð. Ef niðurstaðan reynist rétt, ekki bæta við „polish“ (sjá STOP-regluna í promptinu).

### Hvað ég mun athuga í result-review

Helper-próf undir 3 tímabeltum (UTC/New_York/Tokyo), mínar eigin probes (alneikvætt, 0, T nálægt byrjun, 11/96 → partial/expected 96, null/bool/string/NaN/Infinity, tvítekinn/off-hour/öfugur ás, rangt unit), mutation-próf á gluggamörkum og min/max-frumstillingu, síðupróf (closed default, swap, tímaskref, 0 aukafetch, error/stale) og skjámyndir síma/desktop.

Segðu Ripley: „Jonesy búinn að reviewa prompt“
