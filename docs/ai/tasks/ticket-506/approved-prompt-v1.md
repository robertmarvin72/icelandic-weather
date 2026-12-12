# #506 — samþykkt framkvæmdarprompt v1

2026-12-12. Ripley prompt v1 APPROVED af Jonesy. CC skal lesa CURRENT.md og staðfesta READY_FOR_CC/þetta prompt, færa í CC_IN_PROGRESS áður en appkóða er breytt. Ekki framkvæma prompt-review.md.

## Bindandi skýringar / valdar sjálfgildisákvarðanir

Ripley tekur samþykkt sjálfgildi D1–D3 úr Jonesy-reviewinu án efnisbreytingar; skýringarnar hér og aftast ganga framar óljósu orðalagi í grunnprompti:

- **D1:** enginn „Finndu betra veður“ navigation-tengill er til staðar. Ekki fjarlægja Brand-tagline eða hero-CTA; skrá niðurstöðuna. Engin ný eigandaákvörðun um tagline er ályktuð.
- **D2:** þjónustutenglar úr forced-English Aurora varðveita ensku á áfangasíðum með samstilltri vistun `en` áður en farið er. EN-landing t/lang/canonical haldast óbreytt.
- **D3:** forsíða heldur einum fyrirliggjandi tungumálshnappi í Toolbar-stillingum. Route Weather og EN Aurora fá einn þéttan IS/EN-hnapp í sameiginlega hausnum (í mobile-disclosure á litlum skjá). Ekki færa theme/units/logout eða stofna nýtt auth/stillingakerfi.
- Þjónustunavigation er **opt-in** í Header svo aðrir blog-/slim-/marketing-hausar haldist óbreyttir. PageHeader á `/about` má sýna navigation en engan virkan þjónustutengil. Varðveita núverandi hideTagline á Aurora/Route Weather.
- Aurora IS notar `/#northern-lights`, EN `/en/northern-lights`. Forsíða hefur **engan date-samning**; ekki bæta við query/date-flutningi þangað. Skýring þessi afmarkar „varðveita ef stutt“ úr grunnprompti.
- Tungumálaskipti sem fara af síðu skulu vista rétt gildi samstillt (try/catch) áður en navigate er keyrt; ekki treysta á useEffect sem kann að tapast við unmount. Núverandi síða þarf rétt stýrt state/callback fyrir skipti á staðnum; engin ný global-language architecture.
- Skruna á Aurora-kafla líka við sama-page hash navigation og gefa ankeri nægt scroll-margin fyrir sticky haus. Campsites fjarlægir Aurora-hash og sýnir efsta tjaldsvæðaflæði. Þjónustuskipti fara efst á viðeigandi nýrri síðu án almenns ScrollRestoration-kerfis. Active-state ræðst af URL, ekki scrollspy.

## Staðfestur kóðagrunnur

- Forsíða `/` er App.jsx; PageHeader samsetur Header (Brand + rightSlot) og Toolbar (hero, staðaval, stillingar með tungumáli/einingum/þema/logout). Innskráningarflæði/modal er í App, ekki Header. Ekki flytja allt Toolbar eða stofna campsite hooks á allar þjónustusíður.
- `/en/northern-lights`: NorthernLightsLanding, sjálfstæður Brand-haus og **forced-English** t/lang, Helmet lang/canonical/OG. Íslenski norðurljósainngangurinn er nú `/#northern-lights` í App, sem hefur scroll-effect við mount. Ekki bæta við `/northern-lights` eða íslenskri landing-endurhönnun vegna #506.
- `/route-weather`: WinterRoute með sjálfstæðum Brand-haus, usePageRouteProps, núverandi global tungumáls-/þemastillingar. Nota Ferðaveður / **Route Weather**, ekki eldra „Road Weather“ í #506.
- Brand tengir á `/`. useLanguage notar useLocalStorageState; margar sjálfstæðar hook-instances eru **ekki** sameiginlegt reactive store í sama glugga. Ekki bæta við tungumálahnappi með nýjum ótengdum hook sem skrifar storage en uppfærir ekki viðkomandi síðu.

## Lágmarkslausn eftir samþykki

1. Lesa AGENTS/CLAUDE, docs/ai/README/CURRENT og viðeigandi Header/PageHeader/Toolbar/App/NorthernLightsLanding/WinterRoute, tungumál/hooks, auth-entrypoints og próf. Rekja núverandi leið að stillingum og innskráningu áður en tenglar/fókus breytast. Engin .env-lesning eða ný gagnaöflun.
2. Endurnýta núverandi Header/Brand til sameiginlegs hauss fyrir forsíðu og tvær þjónustur; lítill sameiginlegur þjónustulisti og mobile-disclosure nægja. Ekki breyta öllum öðrum marketing/blog/legal hausum að óþörfu eða búa til routing-/nav-framework. Heimilt að senda stýrð lang/callback/current-service props frá núverandi eiganda state.
3. Desktop: hægra megin við lógó þrír beinir tenglar í röð **Tjaldsvæði / Norðurljós / Ferðaveður** og **Campsites / Northern Lights / Route Weather**. Campsites fer í núverandi tjaldsvæðaflæði á `/`; Aurora IS fer á `/#northern-lights`, Aurora EN á `/en/northern-lights`; Route Weather á `/route-weather`. Lógó fer á núverandi forsíðu.
4. Sami-hash navigation er raunverulegt notkunartilvik: úr `/` í `/#northern-lights` án remount þarf að skruna á réttan kafla. Ekki treysta á mount-only effect eða href sem breytir bara URL án sýnilegs árangurs. Við hreint `/` er Campsites virkt; við `/#northern-lights` eða EN landing er Aurora virkt; Route Weather á eigin slóð. Nota undirstrikun og aria-current, ekki lit einan. Ekki hafa tvo virka þjónustutengla samtímis. Beint URL, hash og back/forward fylgja núverandi router.
5. Tungumálaval notar núverandi stillingu og skiptir á samsvarandi þjónustu, þar sem hún er til. Route Weather og Campsites halda eigin síðu; Aurora mappar IS-forsíðukafla ↔ forced-EN landing án að breyta landing canonical/SEO eða forced-English samningnum. Ekki gera landing-efnið íslenskt undir EN canonical. Varðveita studda date/query merkingu þegar hún á við samkvæmt núverandi auroraNightQuery/síðukóða; ekki innleiða nýjan deep-link samning. Samræma síðu- og header-tungumál, ekki sýna enskan haus með íslensku meginmáli eftir toggle.
6. Fjarlægja aðeins núverandi navigation-tengil „Finndu betra veður“ **ef raunverulegur nav-tengill finnst**. Brand-tagline og aðal-hero-CTA sem skrunar á comparison-section eru ekki sjálfkrafa sami hlutur: varðveita núverandi aðalákvörðunarflæði/CTA og mælingar, ekki eyða þeim út frá sams konar texta.
7. Varðveita núverandi tungumálaval, innskráningu/logout og aðgang að stillingum; endurnýta núverandi eigendur callback/state. Fyrsta val er að halda virkum homepage-toolbar stjórnum og veita skýran aðgang eftir þörfum, ekki endurgera stillingaspjald, auth eða checkout í nýjum header. Ekki fela stjórnir eða láta notanda lenda á óvirkum hnappi á þjónustusíðu. Ef nauðsyn reynist að flytja auth/stillinga-eignarhald í nýjan provider eða breyta session/data-flæði, skrá minnstu tillögu og fá eigandaákvörðun **áður** en slíkt er innleitt. Smá staðbundin UI-plumbing er innan umfangs.
8. Mobile: aðgengilegur hamborgarahnappur og sama þrítengla-disclosure; hefðbundið nav/listi af tenglum, ekki ARIA menu sem krefst nýs navigation-widget. Loka við leiðarval, router/hash/back/forward og Escape. Escape skilar fókus á opnunarhnapp; eftir navigation ekki stela fókus yfir nýtt efni að óþörfu. Falin valmynd er ekki tabbable; aria-expanded/controls, sýnilegur fókus og nægir snertifletir. Ef ekki-modal disclosure er notað, engin óþörf focus-trap/scroll-lock umgjörð.
9. Halda norðurljósakortinu á forsíðu. #508 færðarlisti, #509 textaval og #510 heiti/slóð haldast. Ekki bæta við Vélsleða-tengli, óvirkum link, framtíðarsíðu eða configurability-kerfi. Venjulegur þriggja tengla listi má vera auðvelt að bæta við síðar.

## Mörk og STOP

Engin endurhönnun hero/forsíðu/Aurora, engin ný gagnaveita/dependency, scoring-/forecast-/leiðaþekju-/API-/auth-/Paddle-/entitlement-breyting, ný URL eða SEO/canonical/hreflang-breyting. Lesa data-flow fyrst ef óvænt gating/payment-áhrif koma í ljós og stoppa við útvíkkun. Vinna aðeins í haus/navigation og nauðsynlegri staðbundinni tengingu núverandi síða/hooks/i18n. Engin almenn refactor eða skipti á global language architecture fyrir þennan miða.

Birtingarheimild er ekki fólgin í þessu prompti: þjónustusíðan er samþykkt samkvæmt #493/#510, en ekkert push/deploy fyrr en eigandi ákveður. Engin stage/commit/GitHub-lokun sjálfvirkt.

## Markviss sannprófun

- Prófa alla þrjá tengla IS/EN, logo-home, nýtt heiti/slóð, active-state með underline/aria-current við beint URL, sama-page hash, back/forward. Raunverulegir navigation-atburðir, ekki bara href-samanburður.
- Mobile toggle: opna/loka, Escape/fókus, Tab/Enter, val lokar, falið efni ekki í Tab-röð, engin tvítekning af virkum stjórnum. Desktop og 320–390px, ljós/dökkur hamur; skjáskot skoðuð.
- Tungumálaskipti frá hverri þjónustu: route/samsvarandi Aurora-surface og UI-tungumál rétt, persistence eftir reload. Sérstakt regression fyrir same-window storage/hook-state ósamstillingu og forced-English landing. Varðveita night/date ef fyrirliggjandi samningur styður það.
- Innskráður og óinnskráður: raunveruleg núverandi auth-UI/callbacks halda virkni og engin ný aðgangsgátt; me/veður má stubba fyrir endurgeranlegt UI-próf, skrá hvað er stubbað. Ekki hefja raunveruleg email/payment-köll sem smoke-test.
- Núverandi Header/PageHeader/Toolbar/auth-related tests þar sem snert er, AppRoutes og Aurora/Route Weather smoke eftir þörfum. Ekki full leiðamatrix/coverage eða öll subscription-próf nema raunáhrif krefjist. Lint/build.
- Raunverulegur browser smoke á desktop/mobile IS/EN: fara frá forsíðu í Aurora og Ferðaveður og til baka, tungumál/valmynd/lyklaborð, campsite/Aurora/Frá-Til niðurstaða og kort áfram aðgengileg. Upstream má stubba; ekki kalla það lifandi veitur/raunverulegt símatæki. SEO canonical á EN Aurora haldist og engin ný API-beiðni vegna header einnar.
- CC-report: staðfest URL/virkni, lítill breytingalisti, hvað fannst um eldra nav-orðalag, valin controls/state-plumbing, próf, skjáskot og óstaðfest atriði. Einfaldasta rétta end-to-end lausn; stoppa þegar hún virkar. Fyrir þriðju review-umferð þarf eigandaákvörðun samkvæmt README.


## Samþykktar kóðastaðfestingar og skýringar Jonesy


- **Header er sameiginlegur með öðrum síðum.** `Header.jsx` (sticky `.header-wrap`, z-40) er notað af PageHeader (forsíða og `/about`), SlimHeader, BlogIndex og BlogPostPage. Brochure, CampaignLandingPage, ShareFallback og Welcome nota `Brand` beint (með eigin haus). `WinterRoute.jsx:2150` og `NorthernLightsLanding.jsx:151` nota **eigin inline sticky haus** (z-30) en ekki Header. Þjónustuvalmyndin verður því að vera **opt-in** (ný valkvæð prop; sjálfgildi óbreytt) svo blog-/slim-/brochure-/campaign-/share-/welcome-hausar breytist ekki, og þjónustusíðurnar tvær þurfa að skipta sínum inline haus út fyrir sameiginlega útgáfu með óbreyttu `hideTagline`.
- **Hash-scroll virkar ekki innan sömu síðu í dag.** `App.jsx:345–348` er `useEffect` með deps `[page, showCampsitesGate]` sem les `window.location.hash` aðeins við mount/gate-breytingu. `<Link to="/#northern-lights">` frá `/` endurmountar ekki App → engin skrun. Prompt-ið hefur rétt fyrir sér; lagfæring: bæta `location.hash` (App hefur nú þegar `useLocation`) við deps og halda núverandi hegðun/prófum (`App.northernLightsAnchor.test.jsx`, #416). Skýring: á `#northern-lights` ankerinu er ekkert `scroll-margin`/`scroll-mt`, en `.header-wrap` er sticky (á `md` með 128 px lógói). `scrollIntoView({block:"start"})` felur því fyrirsögn kaflans undir haus. Bæta við `scroll-mt-*` á ankerinu og staðfesta með skjáskoti.
- **„Finndu betra veður" er EKKI nav-tengill.** Það er `brandTagline` (IS „Finndu betra veður", EN „Find better weather") sem `Brand.jsx` birtir undir lógói nema `hideTagline` (þjónustusíðurnar fela það nú þegar; forsíða og aðrir Header-nota birta það). Hero-CTA er sér (`homepageHero`, `scrollToComparison` í Toolbar). Í dag er enginn nav-tengill til að fjarlægja.
- **Tungumál/þema/útskráning:** tungumálshnappur, þema, einingar og logout eru **aðeins** í Toolbar-stillingapanel á forsíðu (⚙, lokaður sjálfgefið). Route Weather og EN Aurora hafa ekkert slíkt í dag; `usePageRouteProps` skilar aðeins `{lang, theme, t}` (enginn setter). Hver síða á sitt eigið `useLanguage`-tilvik; `useLocalStorageState` hefur ekkert `storage`-event og skrifar í `useEffect`. Prompt-ið lýsir þessari áhættu rétt.
- **Forced-EN landing** (`useT("en")`, `lang="en"`) skrifar ekki geymda tungumálastillingu; `?date` er aðeins stutt á landing (`auroraNightQuery`), forsíðan hefur engan date-samning. Fordæmi fyrir tungumálsmeðvitaðan Aurora-tengil er til: `About.jsx:8` (`lang === "en" ? "/en/northern-lights" : "/#northern-lights"`; prófað í `App.northernLightsAnchor`). Endurnýta/draga út í stað þess að smíða nýtt.
- Engin `ScrollRestoration`/scroll-to-top við leiðaskipti í dag.

### Skýringar fyrir CC (ekki blokkerandi)
1. **Campsites-tengill:** frá `/#northern-lights` verður hann að fjarlægja hashið (`navigate("/")`) og færa notanda efst í núverandi tjaldsvæðaflæði (Toolbar/valið efst), ekki aðeins breyta slóð. Þar sem enginn scroll-reset er til: við ferð milli þjónustusíðna (`/` ↔ `/route-weather` ↔ `/en/northern-lights`) skal skruna efst; minnsta lausn í click-handler/litlu effect, ekki nýtt ScrollRestoration-kerfi. `/about` (notar PageHeader) fær valmyndina en **engan** virkan tengil.
2. **Virkt ástand:** `aria-current="page"` + undirstrikun eftir pathname/hash; aldrei tveir virkir. Manuel skrun innan forsíðu breytir ekki virku ástandi (aðeins slóð/hash ræður).
3. **Tungumálaskipti — hvar stjórnin býr (D3):** sjálfgildi: forsíða heldur núverandi eina tungumálshnappi í stillingapanel (ekki bæta öðrum við í haus á forsíðu, annars tvær virkar stýringar); Route Weather og EN Aurora fá **einn** þéttan IS/EN-hnapp í sameiginlega hausnum (inni í mobile-disclosure á litlum skjá). Prófplanið (“Tungumálaskipti frá hverri þjónustu”) krefst þess; annars er engin stjórn til að prófa. Theme/units/logout eru ekki færð (ekki í umfangi).
4. **Aurora-kortlagning aðeins þegar Aurora er virk þjónusta:** forsíða á `/#northern-lights` + skipt í EN → `navigate("/en/northern-lights")`; landing + skipt í IS → geyma `is` og `navigate("/#northern-lights")`. Á `/` (Campsites) og `/route-weather` flippar tungumál á staðnum. Engin date/query-flutningur (forsíða á engan).
5. **Persistence-gildra (raunveruleg bilunarleið):** ekki `setLang(...)` og `navigate(...)` í sama tikki. `useLocalStorageState` skrifar í `useEffect`, sem keyrir ekki ef síðan afmountast í sama commit → tungumálið vistast ekki. Skrifa `localStorage` samstillt (try/catch) á undan `navigate`, svo áfangasíðan (les geymt gildi við mount) fái rétt gildi. Regression-próf á þessu (reload + næsta síða), þ.m.t. forced-EN landing.
6. **Þjónustutenglar úr forced-EN landing (D2):** geymd stilling er `is` sjálfgefið jafnvel hjá ensku-mælandi gesti sem kemur af leit. Án aðgerðar: EN-hausinn á landing sýnir „Campsites / Route Weather", en áfangasíður opnast á íslensku. Sjálfgildi: tenglar úr forced-EN landing geyma `en` (samstillt, sbr. 5) áður en farið er. Eigandi má hafna; þá skal skrá hegðunina í cc-report.
7. **D1 — tagline:** engin nav-tengill finnst. Sjálfgildi: **ekkert fjarlægt**; skrá „enginn nav-tengill, aðeins brandTagline". Ef eigandi á við tagline (líklegt, því það er eini textinn með þessum orðum í haus), þarf hann að segja til, og þá er það eitt `hideTagline` á forsíðu-haus eða breyting á `Brand` (hið síðara snertir allar síður sem sýna tagline: forsíðu, `/about`, blog (allt gegnum Header) og CampaignLandingPage; Brochure, ShareFallback, Welcome og þjónustusíðurnar fela það þegar). Ekki ákveða það í CC.
8. **Árekstur við #508/#509:** WinterRoute skiptir um sticky haus. Hærri haus (sérstaklega mobile 320–390 px) getur hulið fókus (WCAG 2.4.11); #508 mældi fókus-ekki-hulinn gegn 105/153 px haus. Endurmæla stuttlega (Tab-fókus á „Sjá alla vegkafla" og hóphnöppum). Run: `WinterRoute*.test.jsx` (~400 próf) rendera hausinn; ný hamborgarahnappur/`navigation` landmark getur rekist á `getByRole`-fyrirspurnir. Keyra WinterRoute*, NorthernLightsLanding*, App.northernLightsAnchor/logoutWiring, Toolbar*, AppRoutes*, ekki aðeins ný Header-próf.
9. **i18n:** ný nav-merkimiðalyklar (IS/EN) í common; á forced-EN landing koma textar úr `useT("en")`, aldrei geymdu tungumáli.
10. Staðfesta: engin ný API-beiðni af haus einum, EN-landing canonical/hreflang óbreytt, `/en/northern-lights` heldur forced-EN samningnum.

### Stöðvunarskilyrði (óbreytt, ítrekuð)
Ef útfærslan krefst provider fyrir auth/stillingar/tungumál, breytinga á session/data-flæði, nýs routing-/nav-framework, `/northern-lights`-slóðar, SEO/canonical/hreflang-breytinga eða Vélsleða-tengils: stöðva og fá eigandaákvörðun.


## Handoff

Skrifa docs/ai/tasks/ticket-506/cc-report.md með framkvæmd, prófum, screenshot-slóðum og takmörkum. Skrá report-slóð í CURRENT.md og setja CC_COMPLETE þegar lokið. Næst Jonesy result-review; engin sjálfvirk viðbótarlota. Engin stage/commit/push/deploy/GitHub-skrifun eða lokun miðans.
