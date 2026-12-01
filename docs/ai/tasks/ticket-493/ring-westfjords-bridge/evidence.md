# #493 — Hringvegur↔Vestfirðir brú: evidence.md

Gagnastaðfesting eftir `approved-prompt-v1.md` (B1–B6). Offline, án lifandi netkalla. Allar tölur hér eru úr eigin keyrslu `evidence/bridge-probe.mjs` (sjá `evidence/bridge-probe-results.json`) nema annað sé tekið fram. Viðmiðunartölur Jonesy (prompt §B1/B2/B3/B5) eru endurteknar og bornar saman við mína eigin keyrslu — frávik hefði verið niðurstaða, ekki villa, en **ekkert frávik fannst**.

## Samantektartafla

| # | Atriði | Mitt mælt gildi | Jonesy viðmið | Staða | Heimild |
|---|---|---|---|---|---|
| 1 | Cross-tier bil við Baulan/Norðurá-gatnamót (tier-0 `3544` v0 vs tier-2 `2753`-enda/`3103`-upphaf) | **2,5452 mm** (dx 0,0386 mm, dy 2,5449 mm) | 2,545 mm | **VERIFIED** | `bridge-probe-results.json.b1_junctionGap`; bæði gildi lesin beint úr `server_data/winter-route-geometry-pilot.json` og `server_data/westfjords-region-1-60-budardalur.json` um raunverulegu loader-föllin |
| 2 | `composeGeometryPath` meðhöndlar tier-0-hnút sem endapunkt innan AÐEINS tier-2-lína | `unsupported / endpoint_not_in_graph` | sama | **VERIFIED** | `b1_crossTierEndpointProbe` |
| 3 | Tier-0 hefur 0 Hringvegar-línur (IdButur 904050037); tier-2 hefur 0 Bröttubrekku-lína (904070037/905030037/805030037) | báðar `false`/0 | „0 af 7" | **VERIFIED** | `b1_junctionGap.tier0_has_hringvegur_idbutur_904050037` / `.tier2_has_brottubrekka_idbuturs` |
| 4 | Tier-2 Rauðavatn → Baulan-gatnamót (literal tier-2 hnútur) | **100 887,765 m**, 46 sneiðar, IdButur-röð endar á `904050037` | ≈100 888 m | **VERIFIED** | `b2_ring_raudavatn_to_baulan` |
| 5 | Tier-0 Baulan-gatnamót → Búðardalur (`insertedNode`) | **42 155,203 m**, 7 sneiðar, IdButur-röð `904070037→905030037→805030037` | ≈42 155 m | **VERIFIED** | `b2_b3_bridge_baulan_to_budardalur` |
| 6 | Hæsti punktur brúarinnar: `sourceId 3544`, vertex 62 | **z 402,6972 m**, 8 483,825 m frá Baulan-gatnamóti, 33 671,378 m (≈33,7 km) frá Búðardal | z≈402,7 m, 8 484 m, ≈33,7 km | **VERIFIED** | `b3_highestPoint` |
| 7 | Veðurpunktur á gatnamótinu sjálfu | `nordura-route` (sourceId 2753, vertex 2) — **nákvæmlega sami bókstaflegi hnútur** og tier-2 enda gatnamótsins | sama | **VERIFIED** | `routes.js` lína 48; `b3_highestPoint.nearestExistingWeatherPoint` |
| 8 | 0 veðurpunktar á línum 3544/3590/2649/3753/2648/2647 (6 af 7 brúarlínum) | staðfest — engin `sourceId` úr þeim lista fannst í neinni punktatöflu (`routes.js`, `budardalurHolmavikRoute.js`, `westfjordsBatchRoute.js`, `westfjordsCompletionRoute.js`) | sama | **VERIFIED** | `grep sourceId: 3544\|3590\|2649\|3753\|2648\|2647` í `api/_lib/winterRoute/*.js` — engin tilvik |
| 9 | 7. línan (`2769`, Skógstagl–Búðardalur) HEFUR punkt (`budardalur-route`) nákvæmlega á `insertedNode` | staðfest | — | **VERIFIED** | `budardalurHolmavikRoute.js` lína 32-35 |
| 10 | Búðardalur-hnútaval: tvö gildi (`oldNode` 2769.v0, `insertedNode` notaður sem endapunktur), frávik | **160,1476 m** | — | **VERIFIED** | `tier0.budardalur.offsetM` |
| 11 | Núverandi 3 identity-gerðir (`region`/`option`/`generic`); brúað par fellur í **enga** þeirra í dag | staðfest — `identityKindFor("reykjavik-raudavatn","budardalur")` ⇒ `null` í núverandi kóða | 4. gerð vantar | **VERIFIED** | `src/pages/winterRoutePairClassification.js` línur 74-79 |
| 12 | Directed/option-reglur eru í dag virkar fyrir BÆÐI Selfoss OG Hella (ekki bara Selfoss) | staðfest | leiðrétting á eldri forsendu | **VERIFIED** | `winterRoutePairClassification.js` línur 45-51 (`RING_OPTION_PAIR_KEYS`) |
| 13 | Rauðavatn → Egilsstaðir (núverandi, ódirected, `generic`) | **615 333,340 m** (≈615,3 km) | ≈615,3 km (Ripley-áætlun) | **VERIFIED** (staðfest, ekki leiðrétt) | bein `composeGeometryPath`-keyrsla á tier-2 lestum (sjá "Viðbótarkeyrsla" að neðan) |
| 14 | Rauðavatn → Seyðisfjörður (núverandi, ódirected) | 639 482,201 m (≈639,5 km) | ekki tilgreint beint | **VERIFIED** (ný mæling, upplýsandi) | sama keyrsla |
| 15 | „+50,3 km ef norðurleið lokuð" (Egilsstaðir/Seyðisfjörður) | **ekki endurskapað** — krefst `blocked`-stefnu á tilgreindum `sourceId`-listum sem Ripley sjálfur las af línuheitum, ekki kóðuð regla sem ég get keyrt án að ákveða sjálfur hvaða línur „norðurleiðin" er | sama | **UNKNOWN** (ekki staðfest né hrakið — Ripley-áætlun stendur ómæld af mér) | — |
| 16 | 100 km reglan snertir ekki brúna sjálfa (Rauðavatn↔Búðardalur er ekki ring-completion-par, enginn samanburður tveggja hringleiða á því pari) | staðfest — `reykjavik-raudavatn\|budardalur` er í ENGU núverandi pair-safni (`RING_OPTION_PAIR_KEYS`, `RING_COMPLETION_PAIR_KEYS`, `WESTFJORDS_COMBINED_ALLOWLIST`) | sama | **VERIFIED** | `winterRoutePairClassification.js` + `api/winter-route-geometry.js` línur 52-178 |
| 17 | `lengthM` (geometry-svar) og `routeLengthM`/`routeLengthFraction` (winter-route-data.js) eru núverandi samningsstaðir fyrir vegalengd | staðfest | sama | **VERIFIED** | `api/winter-route-data.js` línur 116-117, 335 |
| 18 | Búðardalur → Ísafjörður (núverandi studd keðja, tier-0, `westfjords-region-combined.json`) | **260 092,771 m**, 25 IdButur-sneiðar, notar AÐEINS þær 2 tengingar sem þegar eru í `westfjords-region-combined.json` (`-4`≈5mm, `-5`≈4,39m) — ENGIN ný tenging þörf fyrir þetta skref | „nýtir þegar studda keðju" | **VERIFIED** | `continuation_budardalur_to_isafjordur` |
| 19 | 288 tengitillögur í eigendapakkanum, `IdButur_stadfest` autt á öllum 164 röðum | staðfest (lesið, ekki endurtalið sjálfstætt) | sama | **INFERRED** (heimild: fyrri #501-samantekt, ekki endurtalið af mér á hrágögnum) | `docs/ai/tasks/ticket-501/owner-packages-2026-11-19/source-note.md` lína 10-11 |
| 20 | Zip-frumrit ekki í workspace | staðfest — `rg --files` á `docs/`, `server_data/`, `.local-artifacts/`, `outputs/` fann ENGA `.zip`-skrá | sama | **VERIFIED** | eigin `rg --files -g "*.zip" ...` keyrsla, núll niðurstöður |
| 21 | Áttaforsendur fyrir brúarparið | **óstefnubundin** stysta leið (ekkert `mode:"directed"` notað í mínum tveimur brúarkeyrslum) — engar einstefnureglur eru skráðar fyrir neinn af brúarinnar 7 `sourceId`-línum í neinu `policy`-safni í kóðanum | „báðar áttir INFERRED (samhverft)" | **INFERRED** — ekki `VERIFIED` sem raunveruleg akstursheimild | `geometryComposition.js` (ódirected sjálfgefið); `drivingAccess: "UNVERIFIED"` alltaf á niðurstöðunni |
| 22 | `drivingAccess` | `"UNVERIFIED"` á báðum niðurstöðunum (b2/b3) | sama | **VERIFIED** (sem kóðafasti, ekki sem akstursheimild) | `composeGeometryPath` útkoma, reitur `drivingAccess` |

## Heimildir fyrir SHA-256

```json
{
  "server_data/winter-route-geometry-pilot.json": "e2abdc59b9b372b2a634b8459fc870360cce3b2d07c4ec4a7c1a02d6b6a38274",
  "server_data/westfjords-region-1-60-budardalur.json": "a6f40d35305111e1f45909b5743e0c947ec270c7ecd1e84a54d34ded79734480",
  "server_data/westfjords-region-combined.json": "e077fb362eaa61f05ddfac344594a58f1ffbbaf8e916d21d212abd9ccece535b"
}
```
(Fullt JSON: `evidence/bridge-probe-results.json`, endurkeyranlegt með `node docs/ai/tasks/ticket-493/ring-westfjords-bridge/evidence/bridge-probe.mjs`.)

## Viðbótarkeyrsla (atriði 13/14 í töflunni)

Ekki hluti af `bridge-probe.mjs` (afmörkuð við brúna sjálfa) — ein aukaleg, lítil, sömu-innflutnings keyrsla til að staðfesta/leiðrétta Ripley's eigin áætlun um núverandi 100km-reglu snertiflöt:
```js
composeGeometryPath({crs:"EPSG:3057", tier:2, lines: tier2.lines,
  from:{placeId:"reykjavik-raudavatn", x:..., y:...},
  to:{placeId:"egilsstadir", x:..., y:...}})
// => geometry_only, lengthM: 615333.3403813917
```
Sama fyrir `seydisfjordur` ⇒ 639482.2012623339 m. Hvorug þessara keyrslna skrifar neitt né breytir runtime-hegðun — hrein lesaðgerð á sömu varðveittu gögnum.

## Niðurstaða: **GO_CONDITIONAL**

Gögnin til (tier-2 ring + tier-0 Vestfjarðabrú + veðurpunktar + IdButur-kaflar í réttri röð) duga fyrir rúmfræði og færð/veður á **næstum** allri leiðinni, með tveimur skýrt afmörkuðum skilyrðum sem næsta innleiðingarprompt verður að taka afstöðu til (ekki þessi lota):

1. **Cross-tier tenging (B1).** Nákvæmlega 2,545 mm bil milli tier-0 og tier-2 framsetningu á SAMA raunverulega gatnamóti krefst annað hvort (a) eigandasamþykktrar nýrrar tengingar — **tillaga lögð fram, EKKI búin til** (sjá `proposedConnectorNotCreated` í JSON-skránni, nákvæmlega sama lögun og núverandi `-4`/`-5` fordæmi í `westfjords-region-combined.json`) — eða (b) annarrar lausnar sem eigandi/Ripley velja. Spurning til eiganda (já/nei á þessa nákvæmu tengingu) er eina óleysta ákvörðunin fyrir GO.
2. **Veðurþekjugat (B3).** Versti veðurstaður leiðarinnar (402,7 m hæð, Bröttubrekka) er **óþakinn** — næsti punktur (`nordura-route`) er 8,5 km frá, næsti í hina áttina (`budardalur-route`) 33,7 km frá. Sama mynstur og áður samþykkt fordæmi (Búðardalur↔Hólmavík, „enginn punktur fyrstu ~48 km"). Tillaga: `3544` vertex 62 sem NÝR punktur — **lögð fram sem tillaga, EKKI búin til**. Eigandi/Ripley ákveða í innleiðingarprompti.

Ekkert annað raunverulegt bil fannst: IdButur-kaflar eru til í réttri röð á báðum helmingum, enginn núll-`idbutur` á neinni raunverulegri færðarsneið brúarinnar sjálfrar, og áframhald til Ísafjarðar (`budardalur→isafjordur`) composast nú þegar án nokkurrar NÝRRAR tengingar — ein brúartenging (atriði 1 að ofan) opnar því alla núverandi studda Vestfjarðakeðju, ekki bara Búðardal.

**100 km reglan** snertir ekki þessa brú (atriði 16) — hún er sérstök, þegar skráð innleiðingarkrafa fyrir `reykjavik-raudavatn↔egilsstadir/seydisfjordur`, óháð þessari lotu.

## Minnsta næsta innleiðingartillaga (EKKI innleitt núna)

Fáar skrár sem þyrfti að breyta (listað, ekki skrifað):
1. **Ný 4. identity-gerð** (`src/pages/winterRoutePairClassification.js` + `identityKindFor`) — ber bæði tier-2 `datasetVersion` OG tier-0 `regionVersion` auk auðkennis tengingarinnar sjálfrar (svo skyndiminni/race geti aldrei blandað eldri helmingi við nýjan). Parity-próf sem þarf að uppfæra samhliða: `src/pages/winterRoutePairParity.test.js`, `src/lib/winterRoutePairParity.test.js`.
2. **Nýr lítill resolver** í `api/_lib/winterRoute/` (systureining við `westfjordsCompletionRoute.js`) sem sameinar tier-2 ring-línur + tier-0 brúarlínur + hina samþykktu tengingu (atriði 1 að ofan) í EITT `composeGeometryPath`-kall með sameiginlegu `tier`-merki (eða tvö köll sameinuð handvirkt — útfærsluspurning fyrir innleiðingarprompt, ekki ákveðin hér).
3. **`api/winter-route-geometry.js`**: ný grein fyrir `reykjavik-raudavatn|budardalur` (og öfugt), sem notar #2 hér að ofan — EKKI endurnýta `JUNCTION_PLACE_ID`-greinina óbreytta, þar sem hún í dag ber aðeins `junction-1-60-baulan↔budardalur`, ekki `reykjavik-raudavatn`.
4. **`api/winter-route-data.js`**: punktalisti fyrir brúaða parið — leiddur af NÚVERANDI röðuðum listum (hringhluti klipptur við `nordura-route`, Vestfjarðahluti úr núverandi listum), ALDREI 30 ný óháð pör (5 hringstaðir × 6 Vestfjarðastaðir).
5. **Nýr skyndiminnislykill** (sama mynstur og `BUDARDALUR_HOLMAVIK_CACHE_KEY`).
6. **Próf sem þarf** (ekki skrifuð hér): báðar áttir fyrir brúaða parið; staðfesting á að ÖLL núverandi hring-/Vestfjarðapör eru algjörlega óbreytt (regression); race/cache-próf fyrir nýja lykilinn; parity-próf fyrir 4. identity-gerðina.

## Takmörk

Engin lifandi Vegagerðar-/Open-Meteo-/kortaköll. Engin ný tenging/hnútur/veðurpunktur búinn til eða skrifaður í neina skrá — aðeins mælt og lagt til. Engin tier-sameining í runtime. `drivingAccess` er og verður `UNVERIFIED` þar til einhver stýrir sérstakri akstursstefnurannsókn. Atriði 15 (100km-reglu-delta) er raunverulegt UNKNOWN, ekki falið inni í GO_CONDITIONAL-samþykkinu. Atriði 19 er INFERRED (lesið úr fyrri samantekt, ekki endurtalið á hrágögnum sjálfstætt þessa lotu — zip-frumritin eru hvort eð er ekki í workspace, aðeins útdregnu möppurnar, sem ég las heldur ekki hrátt línu fyrir línu).
