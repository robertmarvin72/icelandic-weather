# #493 — Súðavík sem almennur Frá/Til-staður

2026-12-05 · Ripley/Codex · Framkvæmd samþykkt af eiganda með „Flott er höldum áfram.“ Codex sinnir framkvæmd/eigin yfirferð; engin Jonesy-samþykkt fullyrt.

## Afhending og grunnur

Súðavík tengist öllum 16 núverandi almennu netstöðunum í báðar áttir: 32 nýjar áttir. Þetta nær líka Akranesi, Borgarnesi og öllum þremur Snæfellsnesstöðunum. Vík heldur eldri fixed-route stuðningi og er utan þessarar lotu. Enginn hinna fimm óloknu Vestfjarðastaðanna er settur inn sjálfkrafa.

Lesa AGENTS.md, CLAUDE.md, docs/ai/README.md, CURRENT.md og national-place-coverage.md. Varðveita samþykkta Snæfellsnes/Akranes/Borgarnes-virkni og skýra eigin framkvæmdaryfirferð frá óháðu review meðan eigandi felur Codex vinnuna hér.

Samþykkt aðkoma: server_data/winter-route-approach-selections.json#selections.sudavik, source3535 START, WGS84 66.02459271/-22.99225430, suðurhluti Aðalgötu í byggð. Þetta er ekki ný miðbæjarhnitun. Source3535 er þegar í westfjords-region-combined.json; nota bókstaflegan vertex0, ekki afrit af handskrifuðum native-hnitum. Sannreyna samþykkt WGS84/uppruna gegn varðveitta owner-pakkanum. Engin ný geometry-öflun eða breyting á geometry-pilot.

## Sannreyndur undirbúningur — ekki full runtime-þekja

Codex keyrði geometryComposition á núverandi combined línum og samþykktum connectorum, 3535v0 ↔ sex núverandi Vestfjarða-endum, báðar áttir: allt geometry_only. Planar vegalengdir um 21,256 km til Ísafjarðar, 102,614 km til Flókalundar, 163,320 km til Patreksfjarðar, 177,666 km til Tálknafjarðar, 201,881 km til Hólmavíkur og 275,088 km til Búðardals. Þetta eru eigin offline-niðurstöður, hvorki staðfest akstursheimild né prófað weather/data/UI-flæði fyrir nýja staðinn.

Fyrst sanna rauncomposition Súðavík↔Reykjavík, Súðavík↔Akranes og Súðavík↔Stykkishólmur með fyrirliggjandi mótum í núverandi kjarna. Ekki samþykkja aðeins sex innri svæðispör sem lokaafhendingu.

## Afmörkuð innleiðing

- Einn shared endpoint-lesandi úr núverandi source3535v0 og einn endapunkts-spápunktur þar ef sama raunhnit/punktur er ekki þegar í registry. Endurnýta skráðan punkt ef til er; ekki búa til annað id fyrir sama tilgang. Enginn annar nýr punktapakki í þessari lotu.
- Endurnýta fyrirliggjandi Vestfjarða-/hring-/Akranes-/Snæfellsnes-composition fyrir nýju pörin með minnstu nauðsynlegu aðlögun. Ekki búa til 16 fasta sérleiða eða almennan routing-ramma. Ef helper þarf að taka raw endpoint í stað fasta staðanafns, gera litla aðlögun sem varðveitir eldri köll.
- Ekki láta almenna viðbót í WESTFJORDS_PLACE_IDS eina og sér virkja pör sem loader/handler/frontend styðja ekki. Identity og dispatcher beggja API-enda skulu samræmd. Ekki breyta gömlu regionVersion/datasetVersion eða eldri pörum aðeins til að bæta nýjum stað inn.
- Innri svæðisleiðir beinar, ekki skyldukrókur um Ísafjörð eða Búðardal. Til hringhlutans varðveita raunmót Bröttubrekku/Hrútafjarðar, til Snæfellsness Vegamót/Skógarströnd og til Akraness rétt J1/J2. Styttri raunheild sjálfgefin, aðgreindur lengri kostur aðeins <=100.000 m lengri. Lykkjur/tvíteknir leggir eða sama rúmfræði undir tveimur nöfnum ekki boðin.
- Endurnýta aðeins raunverulega on-route forecast-punkta með XY-aðild og IDBUTUR-vörðum Þröskulda/road68. Skrá punktafjölda/bil. Canonical sókn og display-röð aðskilin; merkt cache-hit/bakstefna má ekki skipta veðurgildum milli punkta.
- Súðavík einu sinni í núverandi Frá/Til-viðmóti, viðeigandi núverandi presentation-hópi. Same-place skilaboð, submit/retry/data-eligibility, option-/geometryId-echo og race/draft-varnir endurnýtt. Enginn nýr hamur eða tungumálahnappur. Rétt IS/EN-heiti og raunvalkostatextar.
- Sami spátími fyrir alla punkta, nýjasta færð aðskilin frá tíma, gagnaskortur og tilkynningar áfram skýrar. DrivingAccess UNVERIFIED og planar lengd ekki merkt staðfest akstursfjarlægð. Engin ETA/öryggisskor/brottfararráðlegging eða Free/Pro/scoring-breyting.

## Sannprófun og STOP

Focused matrix fyrir allar 32 áttir og boðna valkosti: raunvertex/slices/mót <=5 mm, engin snap eða tengilína, rétt lengd/default/100 km-regla, IDBUTUR/punktar/gap og identity. Merkja hnitlaus N-cut slice í stað þess að lesa þau blint; alltaf mæla raunmót nýja staðarins. Sanna að eldri leiðir og J1-v2 haldist óbreyttar.

Raunhandler/frontend-parity fyrir 32 áttir; nýjar branches og invalid/mismatch/óboðinn valkostur/sama staður. Merkt lat/lon/elevation/series í báðum áttum eftir cache-hit fyrir eitt hring-/Akranespar og eitt Snæfellsnespar. Endurkeyra markviss eldri próf, lint og build ef frontend breytist. Ekki ný exhaustive prófunarherferð.

Ein bounded raunvafralota með handler-svörum og merktum upstream-stubbum: Súðavík↔Reykjavík og Súðavík↔Stykkishólmur, 360 px IS/1280 px EN, víxla enda, valkostur, kort/veður/færð og tímasleði. Engin lifandi gögn fullyrt út frá stubb.

Skrá cc-report.md og eigin result-review með mælingum/skipunum og takmörkunum. STOP ef samþykkt endpoint eða núverandi gögn duga ekki, eða þarf nýtt mót, veitu, dependency eða routingstefnu utan umfangs. Sýna nákvæman blocker og einföldustu ákvörðun; ekki sækja meira sjálfkrafa. Engin commit/stage/push/deploy/GitHub-skrif eða lokun #493. Aðrir fimm Vestfjarðastaðir og restin af56 áfram skráð framhald.
