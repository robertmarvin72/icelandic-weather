# #515 — hitasögusamantekt fyrir valda A/B-punkta

## Samþykkt keyrsluprompt v1 — 2026-12-15

**Jonesy APPROVED umferð 1 án skilyrða. Keyra aðeins þegar CURRENT er READY_FOR_CC og vísar hingað.** Eigandi heimilaði stofnun sérmiða og prompt: https://github.com/robertmarvin72/icelandic-weather/issues/515. #513 rannsóknaráfanga og #514 er lokið að sögn eiganda. Þetta er lágmark/hámark úr klukkustundahitagögnum, ekki innleiðing PARTIAL hláku/frost-skorpureglu úr #513.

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

Allur nýr texti í i18n IS/EN. Birta einn aukastaf og normalisera birt -0.0 í 0.0, þar með talið −0.04°C og negative zero (−0.05°C birtist −0.1°C samkvæmt toFixed). Raw min/max óbreytt; námundun er ekki flokkun frosts/hlýinda eða nýtt hitamark/alarm. Fyrirvarinn á að segja „lofthiti staðfestir ekki snjófæri/harðfenni“ stutt, ekki ný öryggisgátt. Mobile lesanlegt án láréttsskruns; mörkUI og10punkta val óbreytt. Kort og hitaferlar varðveittir, allarafritaðar tables ekki heimilar tilresponsive.

### C. Sannprófun án nýrrar sóknar

Helper-tests: mismunandisynthetic gögn fyrir allar4window min/max; allnegative/allpositive/zero; vinstri/hægri/off-by-one; daylight/UTCmidnightZ/offsetless og nonUTC keyrsla; T=nearstart11/96partial/expected96; missinghour/null/type/NaN/Infinity; wrongunit/duplicate/offhour/reverseaxis; allmissingunknown/null öfgagildi. Réttmin/max ekki bara testsem speglar implementation. Lágmarkshitamörk eru ekki túlkunarþröskuldar.

UI-tests: lokaðdefault/fjórarraðir/full gildi+counts, nýttT uppfærir bæði, swap tölur fylgjaID, partialunknown og errorstale; English/Icelandiclabels; openclose/time reikningur0aukafetch. Varðveita fyrri snjókomutests ogpair-swap abort regression. Lesa hookresponsecontract fyrir stubs, ekki raw-providerbody.

Eitt létt synthetic browser-check sem endurnýtir #514mynstur á phone/desktop og IS/EN (ljós/dökk eftir existingmatrix), opnaramantekt, correctlabels/counts, nooverflow. Stubba fyrirgoto og loka OSM/provider; notavitepreview tilproductionbranch. Ekki stoppa eigandans5173þjón eða keyra real localhostweather í prófum þarsem localadapter getur kallaðproduction. Hreinar mocks default; ekki nýjaframework/dependencies. Enginn localkey-setup.

Keyra ný helper/page +fyrri snowfall/presentation/UTC viðeigandifocusedtests; lint/build. NativeNode-smoke ekki krafa fyrir client-only helper, en aldrei importa helper fráserver með extensionless imports. Fullsvíta/endurbirting/provider-próf ekki sjálfvirk krafa eftirfocusedchecks. Raun-owner eftirimplementation: open, T, swap, sími, IS/EN. Eigandi stjórnarcommit/push/deploy.

### Afhending og STOP

`cc-report.md`: breyttarskrár/ástæða, exactcommands/result, prófuðUIvsóprófað, source/coverage regla og handvirkurtestlisti. Jonesy á result-review, Ripley lokamat. CC CURRENT READY_FOR_CC→CC_IN_PROGRESS→cc-report→CC_COMPLETE. Engar aðgerðir á approvedprompt fyrr enJonesyAPPROVED ogRipley gefurútimmutableversion.

Heimilar skrár: localtemperaturehelper/test, FjallabakResearch.jsx/test, translations.fjallabakResearch.js ogticket515docs/evidence. Hook/API/core/points/auth/cache/devplugin/vercel/package/skor/gating óbreytt. Engin nýveðurbreyta/geislun/vindátt, live calls/key/.env, stig/harðfenni/skorpa/frosthours/meanclassifiers, rawGPS, GitHub/Drive/outreach/stage/commit/push/deploy. Eigandaheimild hér nær issue+prompt, ekki netkeyrslu eða birtingu. STOP aðeins við sýnda nauðsyn utan samþykktsumfangs; hætta þegar þessi fjögurra-raða samantekt virkar ogchecksstandast, optionalpolish ekki nýtt verkefni.

## Skýringar úr Jonesy-review N1–N6

- H klukkustundargildi á(T−Hh,T], T innifalið, vinstra sampleT−Hh útilokað.24sýni spanna23klst milli fyrsta/síðasta, ekki samfelld mæld24h extrema. Skrá í report og sýna stuttan samningsskýrandi texta efþarf, ekki breyta samþykktri sample-reglu eða bæta25.sýni við.
- Námundun:1aukastafur, display -0.0→0.0 með prófi fyrir−0.04/−0.05/−0.0. Aðeins hitasamantektin nýja; ekki breyta formatValueOrDash í öðrum UI eða reintroduce threshold-classifier.
- Handreiknuð expected min/max í tests, alltneikvættmax<0 og alltjákvættmin>0; empty gefur null, ekkiInfinity. Full/partial/unknown og status gating verndað einsogfyrir #514.
- Hitaferlar nota frozen-anchor history; ný samantekt selectedT. Ekki segja að þeir sýni sjálfkrafa sama glugga þegarT er íframtíð. Engin breyting á grafi sem 'lagfæring' á þessu.
- Tvær stuttar línur ícell fyrir Lægst/Hæst, coverage einusinni percell; allur texti IS/EN og nohorizontaloverflow. Ekkert nýtt responsiveframework.
- Endurnýta existing sourceflag i18n og snowfallSourceContext óbreytt (heimilt að importa frá nýja client-helpernum). Ekki tvöfalda þýðingar/endurnefnahelper/refactor #514. Keyra fyrri closed-default/snowfall tests með nýju tests.

CC á cc-report og CURRENT-lífsferli, Jonesy á result-review. Ekkert app/netkeyrt í prompt-gerð; þessi execution nær aðeins samþykktri client-innleiðingu/tests/syntheticbrowser, engin provider/production-sókn, key/.env/Git/Drive/GitHub/deploy aðgerð. STOP samkvæmt grunnprompti, engin ný umfangsgátt vegna optionalpolish.
