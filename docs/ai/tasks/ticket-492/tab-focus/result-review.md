# #492 — tab-focus, result review umferð 1 (2026-11-30)

## Jonesy — result review umferð 1: `Tab` úr opnum Frá/Til-reit (approved-v1, T1–T6)

**Niðurstaða: ACCEPT_WITH_NOTES — engin blokker, engin nauðsynleg endurvinnsla.** Lagfæringin er ein eigind (`tabIndex={-1}` á listbox-`div`), nákvæmlega sú lausn sem T1 krafðist sem fyrstu lausnar; engin ný lyklagrein og `onBlur`/`revert()` ósnert. Ég staðfesti óháð, í raun-Chromium á lokakóðanum, að `Tab`-röðin er rétt og að óbætti kóðinn hefur BODY-stoppin. Athugasemdirnar eru smáar og fjalla um sönnunarstyrk og skýrsluorðalag, ekki um kóðann.

**Merking: sandbox (mitt) vs CC-fullyrt.**
*Sandbox (mitt):* diff `WinterRoute.jsx` og `WinterRoute.test.jsx` gegn fyrri stöðu (final-controls): **aðeins** `tabIndex={-1}` með athugasemd, og eitt nýtt próf. Keyrði **6 WinterRoute*-prófaskrár: 193/193 græn** (192 + 1 nýtt). **Ein afturköllun:** fjarlægði `tabIndex={-1}` → nýja prófið **fellur** (`expected element to have attribute tabindex="-1"`), skrá endurheimt og staðfest byte-jöfn við afhendingu CC (`cmp`). **Raun-Chromium (158, mitt eigið harness, `WinterRoute` bundlað úr afhentum skrám, `/api/**` stubbað):** óbætt (final-controls-kóði) vs lokakóði CC, 1280 og 360, lyklaborðsleið frá fyrsta hlekk: óbætt **Frá → BODY → víxla → Til → BODY**; lokakóði **Frá → víxla → Til → Sýna leið → Um** og `Shift+Tab` til baka **Sýna leið → Til → víxla → Frá**; `ArrowDown`×2+`Enter` velur (`Selfoss`) og `Tab` eftir val fer á víxla-hnapp; músaval, hjól og 2 px skrunstika óbreytt milli útgáfa. Las `cc-report.md`, `results.json` (allar 4 uppsetningar) og `tab-focus-evidence.mjs`.
*CC-fullyrt, ekki endurkeyrt af mér:* `eslint` hreint, keyrsla á `tab-focus-evidence.mjs` gegn `npm run dev` á Chromium 147, 84/84 + 42/42, og að mutation CC hafi fellt prófið (ég endurgerði hana sjálfur). **Ekki gert af mér:** ESLint, build, git/GitHub, keyrsla á skriptu CC; ekkert sjónrænt PASS.

### T1–T6 gegn approved-v1

| Liður | Staða | Sönnun |
|---|---|---|
| T1 lausn B fyrst | **Stenst** | Diff: ein eigind; `Tab`-grein ekki bætt við; `onBlur`/`revert()` óbreytt. |
| T2 `Shift+Tab` ekki „lagað“ | **Stenst** | cc-report segir berum orðum „var ekki bilað … regression-vörn“; `results.json`: `noBodyStopBackward:true` í öllum 4. Mín mæling samræmist. |
| T3 raunvafri | **Stenst** | Lyklaborðsleið frá hlekk (ekki `.focus()`); `document.activeElement` skráð eftir hvert skref með tag/id/role/heiti; **flæðandi listi sannaður í báðum reitum** (`scrollHeight 476 > clientHeight 238`); smellur sem inngangur; neikvæð viðmiðun í *sama* harness með endurheimtu skráar (`bothBodyStopsReproduced:true`; ég endurskapa BODY-stoppin hjá mér). Regression: „hólma“ og „xyzzy“ → Tab á víxla, ID `reykjavik-raudavatn` óbreytt, query endurheimt, `submitFired:false`, 0 beiðnir. |
| T4 jsdom | **Stenst, þröngt** | Eitt próf: `tabindex="-1"` á listbox í báðum reitum í opnu ástandi; fellur við afturköllun (mín mæling). Jsdom sannar ekki native röð — CC segir það sjálft. |
| T5 aukagalli ekki lagaður | **Stenst** | Skráður (smellur á jaðar/padding listans lokar honum, fókus á BODY), `onBlur`/`revert()` ekki snert. Sjá N1. |
| T6 gátlisti | **Stenst** | Aðeins Tab-undirþáttur liðar 1 uppfærður með dagsettri niðurstöðu; ekkert „lyklaborð PASS“; NOT_TESTED tilgreint (snerting, skjálesari, Firefox/Safari, sýndarlyklaborð). |

### Athugasemdir

**N1 — T5-mælingin hefur engin geymd gögn.** cc-report segir „mælt bæði á óbættum kóða og með B virkri“ en hvorki `results.json` né skriptan innihalda þá mælingu (enginn smellur á listapadding). Niðurstaðan er rétt — ég mældi hana sjálfur í fyrri umferð og aftur nú: óbætt og með lagfæringu lokar smellur á padding listanum og fókus fer á `<body>` (óbreytt, ekki afleiðing `tabIndex={-1}`). En fullyrðingin er **CC-fullyrt án artifacts**; ef Ripley/eigandi vill gera úr þessu sérstakan miða ætti mælingin að vera endurkeyranleg. Óbindandi. Athugið líka: með `tabIndex={-1}` er listboxinn nú músar-fókusanlegur; ég sá engan mun á hegðun við smell, hjól eða 2 px skrunstiku milli útgáfa, en **raunveruleg skrunstikudrag-hegðun** (breiðari stika, snerting) er **NOT_TESTED** — mín stika var 2 px, svo prófið segir lítið um klassíska 15 px stiku.

**N2 — evidence-skriptan breytir vinnuskrá við hverja keyrslu.** Neikvæða viðmiðunin skrifar `WinterRoute.jsx` (fjarlægir eigindina), keyrir, endurheimtir og ber saman byte fyrir byte. Það er samþykkt framkvæmd skv. approved-v1 (tímabundin Edit með endurheimt) og það virkar, en **ef keyrslan er drepin á milli skrefa situr appið eftir án lagfæringar** og skriptan reiðir sig á nákvæmt `className`-strengsmynstur (`needle`). Skráð svo næsti sem endurkeyrir viti af því; ekki breytingarkrafa.

**N3 — „fjórar óháðar samsetningar“ er ofmat.** Þær eru fjórar breidd×tungumál-keyrslur á *sömu* Chromium-útgáfu, vél og stubb; þær sanna ekki óháða vafra. Orðalag í cc-report má vera „fjórar samsetningar (1280/360 × IS/EN), ein vafravél (Chromium 147)“. Mín 158-keyrsla bætir við annarri Chromium-útgáfu, en enn aðeins Chromium.

**N4 — takmarkaðir hlutir sem lagfæringin sannar ekki.** (a) Hún byggir á því að Chromium gerir skrunhólf án fókusanlegra afkomenda að `Tab`-stoppi; **Firefox gerir slíkt hið sama að mér best vitandi, en ég hef ekki prófað það** — NOT_TESTED með eigandaskrefi, rétt skráð. (b) Ef listaefni breytist síðar og fær fókusanlega afkomendur (t.d. hnappar í valkostum) verður `tabIndex={-1}` ekki lengur nægjanleg vörn; ekkert í dag. (c) Prófið athugar aðeins eigindina; það grípur afturköllun en ekki aðrar leiðir til að gera listann að `Tab`-stoppi.

### Gátlisti #492 — Tab-liður
Uppfærsla CC á lið 1 er hófleg og rétt takmörkuð: „`Tab` áfram leyst í Chromium (Playwright, tilgreind útgáfa)“, `Shift+Tab` aldrei bilað, aukagalli skráður, afgangur NOT_TESTED. Ég styð þessa orðun með því skilyrði að **lyklaborðsliðurinn í heild** standi sem „leyst í Chromium; Firefox/Safari/snerting/skjálesari/sýndarlyklaborð óprófað“ — ekki fullt PASS. Liðir 2–8 standa óbreyttir og voru ekki endurmetnir. **#492 helst opinn;** ekkert af því sem er í diffi snertir leiðarval, gögn, kort, tímasleða eða i18n.

### Staða og mörk
- Lotan er **samþykkjanleg** án frekari umferðar; engin ný dependency/backend/kortabreyting í diffi.
- **Opið (utan þessarar lotu):** T5 (smellur á listapadding lokar lista) — eigandi ákveður hvort sérstök lota; Firefox/Safari/snerting/skjálesari/sýndarlyklaborð/200 % raunþysjun NOT_TESTED með eigandaskrefum.
- Mín raunvafri-harness er ekki skripta CC: hún keyrir `WinterRoute` með stubbuðu neti, bundlaða úr afhentum skrám, ekki `npm run dev`-uppsetningu CC. Ekkert sjónrænt PASS; ekkert commit/push/deploy/issue-close frá mér.
- **Næst:** Ripley lokamat; eigandi ákveður T5 og hvort #492 sé lokað eftir eigin prófun á raunbúnaði. Engin önnur review-umferð nema eigandi biður.

## Ripley — lokamat Tab-lotu, 2026-11-30

**PASS fyrir afmarkaða Tab-lagfæringu.** Kóðalestur staðfestir tabIndex={-1} á listbox. Óháð Ripley-keyrsla: npx vitest run src/pages/WinterRoute.test.jsx src/pages/WinterRouteFixed.test.jsx --testTimeout=60000 — 126/126 í tveimur skrám. Native Tab-röð og óbætt neikvæð viðmiðun eru sjálfstætt staðfestar af Jonesy í Chromium 158; ekki ný vafrakeyrsla Ripley. CC Chromium147/lint og Jonesy193 próf eru áfram eignaðar niðurstöður.

T1–T6 hegðun samþykkt með mörkum: Tab áfram leyst í Chromium; Shift+Tab regression-vörn, ekki fyrri galli. Ekki fullt lyklaborðs-/SR-PASS eða Firefox/Safari/snertingar/sýndarlyklaborðs/raun200%-sönnun. T5-padding-smellur er lítill fyrirliggjandi galli utan lotu, ekki blocker fyrir þessa afhendingu; engin sjálfvirk ný lota eða nýr miði.

Skýrsluviðbót afmarkar fjórar samsetningar á einni vél og vöntun geymdrar T5-mælingar. N2-evidence-skriptan framkvæmir sjálfvirka mutation þrátt fyrir bann í approved-v1; þetta er ferlisfrávik, ekki rétt að kalla allt framkvæmdarsamræmi fullkomið. Endurheimt er skráð og núverandi eigind/próf staðfest, sjálfstæð native sönnun Jonesy stendur. Ekki endurkeyra mutation-skriptuna við þetta lokamat og ekki stofna nýjan review-hring vegna hennar.

CURRENT CLOSED fyrir Tab-undirlotu, #492 í heild áfram opið. Engar frekari app-breytingar nauðsynlegar fyrir samþykkta Tab-afhendingu. Næst eigandamat/commit; lokun #492 er sérákvörðun með skráðum mörkum. Enginn commit/push/deploy/GitHub-skrif.

## Eigandaprófun — þysjun vefsíðu, 2026-11-30

Eftir leiðbeiningar um að þysja alla vefsíðuna í vafranum (200%, ekki aðdrátt korts) staðfesti eigandi: „Það virkar að þysja inn, ekkert vandamál“. Skráð sem eigandamat: engin vandamál tilkynnt við prófaða þysjun. Nákvæmt þysjunarhlutfall, vafri, skjástærð og tungumál voru ekki tilgreind í svarinu; ekki fullyrt tæknilegt 200%-PASS yfir allar samsetningar. Þessi staðfesting snertir ekki óprófaðan skjálesara, aðra vafra eða raunsnertingu. Engin app-breyting eða GitHub-lokun.
