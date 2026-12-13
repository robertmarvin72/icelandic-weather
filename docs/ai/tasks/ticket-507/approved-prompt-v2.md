# #507 — samþykkt leiðréttingarprompt v2

## Ripley / Jonesy APPROVED — 2026-12-13

**Jonesy APPROVED umferð 2 með H1–H5 felld inn. Keyra aðeins þegar CURRENT er READY_FOR_CC og vísar hingað.** V1-smíði og A-val varðveitt. Eigandaumfangið er áfram sami tveggja punkta innri MVP; þessi lota lagar sýnt acceptance-brot, engar nýjar kröfur eða live-sendingar.

### Sýnd villa

Ripley endurkeyrði 56 próf PASS og synthetic check: validateHourlySeries samþykkir 168 vaxandi tímamerki með 30mín fráviki, 150% cloud_cover og neikvætt rain sem ok=true. Síðan velur sama index í sjálfstæðum A/B-tímalistum án timestamp-samsvörunar. Röngum klukkustundum má því vera blandað saman, þvert á acceptance #4/#5 í v1.

### Eina framkvæmdarverkefnið

1. Lesa v1-approved prompt, cc-report og result-review nýjasta lokamat. Laga validation í dev/fjallabakResearch/core.js með sama expected-168-UTC-hour samningi og #484-probe, miðað við frozen anchor: upphaf 00:00Z fjórum UTC-dögum fyrr, 168 samfelld tímamerki. Túlka Open-Meteo ISO án Z sem GMT/UTC meðvitað; ekki láta kerfistímabelti ráða. Meta utc_offset_seconds=0 þar sem upstream payload er skoðað. Óregluleg/færð/duplicate/ógild röð má ekki vera full-PASS.
2. UI tengir shared valinn timestamp við indexOfTime í HVORUM punkti, ekki sama position í báðum listum. Vanti tímann hjá öðrum sýnir sá punktur gagnavöntun; ekki næsta index/fallback. A/B-skipti varðveita valinn tíma. Fyrir history má aðeins tengja punkta eftir eigin gildum UTC-tímamerkjum; 96h-gluggi og preceding-hour merking óbreytt.
3. Valid numeric/no bool: skýjahula 0–100; is_day 0/1 og rétt dimensionless eining; vindur/hviður/skyggni/snjókoma/snjódýpt/regn/úrkoma >=0; hiti má vera neikvæður. Réttar units pervariable. Ógild gildi/einingar verða ekki birt sem gildar veðurstærðir jafnvel þótt response status sé ok; merkja gap/null eða stoppa háðan hluta með skýrri villu, varðveita gild gögn hins punkts. Ekki falsa 0 eða fela coverage PARTIAL.
4. Markviss regression-próf synthetic: 30mín-gat, dagafærður ás, timezone án Z, mismunandi A/B times með aðgreindum sentinel values, vantar valinn tíma, A/B-skipti, neikvæð úrkoma/150% cloud/bool/unit-villa og leyfilegur neikvæður hiti. Sýna að ólíkir tímar eru ekki bornir saman. Nota stubs, engin raunhnit/lyklar/network.

### Mörk, próf og skil

Engar nýjar customer-beiðnir, engin endurræsing live með lykli, punktamanifest óbreytt, engin budget-reset/owner-mode. Ekki laga optional cache-retry, translation-bundling eða byggja nýtt freshness-kerfi; C1–C3 hafa þegar fengið lágmarks skjalaleiðréttingu. Ekki snerta shared forecast/scoring/gating/auth. Engar nýjar dependencies.

Keyra markviss Fjallabak-próf, lint og build eftir breytingu; sannreyna áfram dev-only/private-data exclusion með boolean checks eins og v1. Full stórsvíta þarf ekki aftur. Browser validation með stubbum fyrir breytt tímaval/gagnavöntun þar sem framkvæmanlegt; segja skýrt ef ekki gert.

Skrifa cc-report-time-fix.md með breyttum skrám, regressionniðurstöðum, live 0, og prófanlegum takmörkunum; varðveita v1 report. Result-review-time-fix.md fyrir næsta Jonesy-review. CURRENT-lifecycle CC_IN_PROGRESS → CC_COMPLETE með réttum slóðum þegar approved v2 hefur verið gefið út. Enginn stage/commit/push/deploy/Drive/GitHub-skrif. Stöðva þegar þessar correctness-kröfur eru uppfylltar.





## Bindandi H1–H5 og tvær samræmingar Ripley

Hér eru skilyrði nýjasta Jonesy-review, með canonical workflow og UTC-strengjasamningi skýrðum. Þessi ákvæði ganga framar almennara orðalagi hér að ofan.

### H1 — einn lítill UTC-parsari

Allt sem þáttar hourly.time notar sömu hreinu UTC-hjálparrökfræði: kjarni, presentation/historyWindowIndices, indexOfTime, tímaframsetning og hook. Túlka YYYY-MM-DDTHH:mm án offsets sem UTC, ekki host-local Date.parse. Styðja þær ISO-Z framsetningar sem tilbúin próf nota og samræma í eitt canonical UTC-tímamerki áður en borin eru saman. Aðeins jafngildir UTC-tímar verða jafnir; malformed/ógildir tímar verða ekki silently leiðréttir eða námundaðir í aðra klukkustund. Ein lítil client-safe hjálpareining, engin ný dependency eða tímabeltaumgjörð. Server má nota hreina hjálpareiningu; client má aldrei import-a dev/server-einingu.

Keyra markviss Fjallabak-próf einnig undir TZ=America/New_York og skrá niðurstöðu og sannanlegt UTC-independent tilvik án Z. Temporary prófunarenv í child-process eða varðveita/endurheimta fyrra TZ-gildi; ekki eyða fyrirliggjandi stillingu notanda. Ef TZ hefur ekki áhrif í keyrsluumhverfi segja það í stað falsks PASS. Engin varanleg config-breyting.

### H2 — vænt 168-klukkustunda röð og fail-closed ás

Væntur listi byggður úr UTC-dag frozen anchor: 00:00 fjórum dögum fyrr, 168 tímamerki með nákvæmu 1h skrefi. Normalized hourly.time skal samsvara þeim lista nákvæmlega. Þetta er strangur samanburður eftir einu UTC-normalization-skrefi, ekki krafa um að jafngildir API-strengir með/án Z falli fyrir mismunandi stafsetningu.

utc_offset_seconds úr upstream-svari varðveitt/metið og verður að vera talan 0. Vanti hann eða sé annar → allur punktur invalid_time_axis/ógild gagnaröð án sýndra veðurgilda eða sögu; hinn gildur punktur helst. Sama gildir um rangt upphaf, bil, fjölda, duplicate eða malformed tíma. Ef request yfir UTC-miðnætti skilar ósamstæðum degi við frozen anchor: skýr ás-villa, ekki færa anchor/þögul retry/cache-breyting. Demo-guide má útskýra eiganda-restart við tímagluggavillu, ekki eyða verification-merkjum.

### H3 — valinn shared tími, ekki per-point staða

Valið UTC-tímamerki tekur við af selectedIndex sem sannleiksgjafi A/B-vals. Sleðinn notar væntan lista frá H2 og sameiginlegan anchor, ekki röð frá öðrum API-punktinum. Hvert spjald finnur index eftir nákvæmu canonical tímamerki (indexOfTime); vanti tímann sýnir sá punktur gagnavöntun. Enginn nearest-index fallback. A/B-skipti varðveita valinn tíma. Saga heldur (anchor−96h,anchor] og raðast eftir eigin réttum tímum. Ógildur punktur fær ekki að stjórna ási gilds punkts.

### H4 — maska rauf eða breytu með heiðarlegri coverage

Ógild rauf → null/gap fyrir þá breytu/rauf: cloud_cover/cloud_cover_low utan 0–100; is_day annað en numeric 0/1; vindur/hviður/skyggni/snjókoma/snjódýpt/rain/precipitation <0; ekki-tala/bool/null/NaN/Infinity. Hiti má vera neikvæður. Engin klipping í mörk eða núllfylling.

Einingarvilla eða vantandi breyta → maska alla viðkomandi breytu, ekki allan punktinn ef ás er gildur. is_day eining er nákvæmlega tómur strengur; vantandi einingarlykill er ekki jafngildur tómum streng. Skrá mismatch og maska í samræmi við aðrar breytur, svo missing/empty ruglist ekki. Einingar annarra breyta óbreyttar úr v1.

Coverage ok=false ef eitthvað maskað, per-variable teljarar endurspegla upprunalega galla/vöntun. UI má aldrei birta maskað gildi sem gilt jafnvel við status ok. Gild gögn hins punktsins halda sér. Engin breyting á sameiginlegu app-forecast-normalizationi.

### H5 — regression, hlutverk og skil

Synthetic próf fyrir öll v2-tilvik auk: A gildur og B færður um 1h með ólík sentinel gildi → B birtir enga ranga spá/sögu og A helst rétt; sameiginlegi sleðinn heldur réttum tíma. Missing selected-time, swap, range/missing-unit og non-UTC timezone sérstaklega sannprófuð. jsdom-síðupróf með stubbum nægja hér; ný Playwright-/raunvafra-review-umferð ekki skilyrði. Engin einkahnit eða netköll.

CC skrifar aðeins eigin `cc-report-time-fix.md` og viðeigandi kóða/próf/demo-guide; `result-review-time-fix.md` er í höndum Jonesy og má ekki búa til fyrir hans hönd. V1-approved prompt óbreytt.

**Canonical workflow-samræming:** Jonesy H5 sagði að CC breytti ekki CURRENT, en docs/ai/README.md og AGENTS krefjast CC-lifecycle. CC SKAL því staðfesta READY_FOR_CC, setja CC_IN_PROGRESS áður en lagfært er og CC_COMPLETE eftir report. Report/result pointers þegar rétt settir fyrir þessa útgáfu. Þetta er venjuleg stöðuskráning, ekki heimild til að yfirskrifa fyrri review. Engin ný samþykkis-/review-umferð vegna þessarar samræmingar.

Keyra markviss Fjallabak-próf venjulega og einu sinni undir öðru TZ, lint/build/diff-check og v1 dev-only/build exclusion boolean-checks. Engin full stóra svíta, live/lykill, marker-reset, owner-mode, cache-retry, translation-bundling, freshness-framework, redirect/body-limit eða önnur optional hardening. Stoppa þegar þessi afmarkaða réttmæti stenst. Ef þriðja efnislega review-umferð virðist þurfa þarf fyrst að skýra eiganda hvað virkar og eina sýnda hindrun; ekki sjálfvirk lykkja.
