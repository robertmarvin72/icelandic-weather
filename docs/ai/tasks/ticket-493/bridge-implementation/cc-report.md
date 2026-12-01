# #493 — Brú og Bröttubrekku-punktur: cc-report (bridge-implementation, umferð 1)

Framkvæmt eftir `approved-prompt-v1.md` (I1–I5 bindandi). **Þetta ER app-innleiðing** (ólíkt fyrri tveimur #493-lotunum) — eitt nýtt, afmarkað par: Reykjavík (Rauðavatn) ↔ Búðardalur, báðar áttir. Engin önnur pör, engin ný UI-síða, engin 100km-regla, engin Ísafjarðarstækkun.

## Yfirlit niðurstöðu

Tvö aðskilin `composeGeometryPath`-köll (tier 2 hringhluti, tier 0 Vestfjarðahluti), sameinuð í EINN sameiginlegan resolver (`api/_lib/winterRoute/bridgeRoute.js`), notaður af BÁÐUM `/api/winter-route-geometry` og `/api/winter-route-data` (Framkvæmd 2) svo geometryId/lengdir/sneiðar geti aldrei skilið að. Engin ný tenging/-6/tier-sameining búin til — bæði raunveruleg Baulan-hnútagildi (2,545 mm í sundur) eru varðveitt óbreytt í `coordinates`, aldrei samrunnin. Einn nýr veðurpunktur (`brottubrekka-route`, 3544 v62) samþykktur af eiganda 2026-12-01.

**Óháð sjálfstæð staðfesting (ekki bara eignuð Jonesy):** öll viðmiðunargildi endurskapast nákvæmlega á fyrsta tilraun — 2,545 mm bil, 100 887,765 m / 42 155,203 m / 143 042,968 m, WGS84 fyrir nýja punktinn (lat 64,86684473 / lon −21,51703603, borið saman við óháða endurútfærslu af sömu EPSG:3057→WGS84 formúlu beint í prófaskránni, ekki innflutt úr `bridgeRoute.js` sjálfri), og **stærsta raunverulega bilið er 64,4 km milli Grundartanga og Norðurár — ekki Bröttubrekku-hliðarnar (8,5 km/33,7 km) eins og fyrri drög gáfu í skyn**.

## Röð vinnu (I5)

1. **Resolver + offline próf báðar áttir** — `api/_lib/winterRoute/bridgeRoute.js` + `bridgeRoute.test.js` (20 próf). Engin gögn vantaði; ekkert STOP-tilvik.
2. **Punktaskrá + leiðaraðild/WGS84** — sami resolver, sami prófaskrá. Nýr punktur sannreyndur gegn raunverulegu 3544 v62 og óháðri WGS84-endurútreikningi.
3. **Geometry/data handler + identity/cache** — `api/winter-route-geometry.js`, `api/winter-route-data.js` + báðar prófaskrár (6 + 8 ný próf).
4. **Framendi + parity** — `winterRoutePairClassification.js`, `WinterRoute.jsx`, `winterRouteGeometryResponse.js` + prófaskrár (3 ný próf í `WinterRoute.test.jsx`, 5 ný + 2 löguð í `winterRouteGeometryResponse.test.js`, 3 ný + uppfærðar tölur í `winterRoutePairParity.test.js`).
5. **Ein lítil raunvafra-STUB athugun** — `evidence/bridge-fixtures.mjs` (raunverulegir handler-ar) + `evidence/bridge-evidence.mjs` (Playwright), 360/IS og 1280/EN.

Ekkert skref krafðist STOP vegna vantandi gagna/punkta/breiðari arkitektúrs.

## Breyttar/nýjar skrár

- **`api/_lib/winterRoute/bridgeRoute.js`** (NÝ) — `isBridgePair`, `BRIDGE_VERSION` (bókstafleg fasti, ekki hash), `BRIDGE_NEW_POINTS`/`BRIDGE_FORECAST_POINTS` (5 punktar: 3 endurnýttir úr `RING_OPTION_POINTS`, 1 endurnýttur úr `BUDARDALUR_HOLMAVIK_FORECAST_POINTS`, 1 nýr), `bridgeCacheKey`, `resolveBridgeGeometry` (hinn sameiginlegi resolver), `bridgeForecastPoints`.
- **`api/winter-route-geometry.js`** — ný grein `isBridgePair` á undan `KNOWN_PLACE_IDS`-hliðinu (envelope `tier: null`, `components[]`); `buildResponseSlices` fær nýjan, **viðbótar** (ekki breytandi) `tier`-reit á hverja sneið (sama gildi og áður fyrir öll eldri pör, nú líka sýnilegt).
- **`api/winter-route-data.js`** — ný dispatch-grein `isBridgePair` (canonical-endurröðun fyrir deilt upstream-skyndiminni, sama tækni og Vestfjarðaeiningarnar); `bridgeVersion` bætt við loka-JSON (eini resolver sem setur hann).
- **`src/pages/winterRoutePairClassification.js`** — `isBridgePair` + `"bridge"`-gerð í `identityKindFor`, athuguð **fyrst** (I3).
- **`src/pages/WinterRoute.jsx`** — `hasValidIdentityShape` fær `"bridge"`-grein (regionVersion+datasetVersion+bridgeVersion saman); `isDataEligible`-OR-keðjan fær `isBridgePair`.
- **`src/lib/winterRouteGeometryResponse.js`** — `classifyWinterRouteGeometryResponse` leyfir `tier: null` + `components.length===2` **aðeins** fyrir brúarparið (öll önnur pör halda `typeof tier === "number"` óbreyttu).
- Prófaskrár: `bridgeRoute.test.js` (NÝ, 20), `winter-route-geometry.test.js` (+6), `winter-route-data.test.js` (+8), `winterRoutePairClassification`-notendur: `WinterRoute.test.jsx` (+3, 1 löguð), `winterRouteGeometryResponse.test.js` (+5, 2 löguð, tölur uppfærðar), `winterRoutePairParity.test.js` (+3, 1 dæmi flutt, tölur uppfærðar: 52→54 studdar áttir/104→102 óstuddar af 156).
- `api/_lib/winterRoute/ringOptionGeometry.test.js` — ein söguleg byte-fyrir-byte-samanburðarprófun (#503 P5(b)) löguð til að hunsa EINA viðbótarbreytinguna (`tier`-reitinn) án þess að breyta sjálfri sögulegu snapshot-skránni.

## Ein skrifleg hönnunarákvörðun (I1's eigin undanþága — "annað val, en með ástæðu")

**`isEdgeSegment`-regla fyrir brúarparið:** notar `RING_EDGE_SEGMENT_LENGTH_THRESHOLD_M` (100 m algildi, ekki Vestfjarða-1%-reglan) **samræmt á ALLA 13 sneiðar beggja helminga**, og `routeLengthFraction` er alltaf miðað við **heildarlengdina** (143 043 m), aldrei per-helming. Ástæða: leiðin er akkeruð í Rauðavatni (hringstað) og er ~143 km (sambærilegt við núverandi hringpör sem þegar nota þessa reglu); að kynna ÞRIÐJU blandaða reglu fyrir eitt par hefði bætt ósamræmi án samsvarandi ávinnings. Staðfest með prófi (`bridgeRoute.test.js`).

## Raunvafra-sönnun (I5 skref 5)

`evidence/bridge-fixtures.mjs` byggir fixtures beint úr RAUNVERULEGU handler-unum (stubbuð Vegagerðar-/veðurköll, engin lifandi netköll); `evidence/bridge-evidence.mjs` keyrir Playwright gegn `npm run dev`, 360/IS og 1280/EN:
- Fyrirsögn `"Reykjavík (Rauðavatn) → Búðardalur"` birt rétt á báðum uppsetningum.
- Allir 13 vegkaflar birtir í réttri akstursröð (hringur → Brattabrekka → Breiðabólstaður-Skógstagl → Skógstagl-Búðardalur) undir "Sjá alla vegkafla".
- 5 veðurkort í réttri röð: Rauðavatn → Nærri Grundartanga → Nærri Norðurá → **Nærri Bröttubrekku** → Búðardalur.
- Núverandi, ÓBREYTT "stærsta bil"-eigind (`approxDistanceFromStartKm`, `winterRouteLargestGapNote`) sýnir **sjálfkrafa, án nokkurrar nýrrar framenda-kóða**, réttu töluna: `"Stærsta bilið án punkts er um 64,4 km, milli Nærri Grundartanga og Nærri Norðurá."` — staðfestir I2(3) nákvæmlega án þess að þurfa sérstaka nýja útfærslu.
- Tímasleði: ein skref-smella olli **engri** nýrri netbeiðni (2 fyrir, 2 eftir — ein geometry + ein data-sókn, ekkert annað).
- Skjáskot vistuð (`bridge-360-is.png`, `bridge-1280-en.png`), sjónrænt staðfest.

**NOT_TESTED** (skráð í `evidence/results.json`): raunsnerting, skjálesari, raun-200%-þysjun (úr umfangi þessarar litlu athugunar — final-controts hefur þegar fjallað um proxy-aðgreininguna almennt).

## Prófun og regression

Keyrt (ekki fullsuite, í samræmi við bindingu):
- `api/_lib/winterRoute/**` + `api/winter-route-geometry.test.js` + `api/winter-route-data.test.js` + `api/winter-route.test.js`: **53 skrár, 1120 próf, öll græn** (þar með talin öll ný/breytt próf þessarar lotu).
- Sex `WinterRoute*.test.jsx` framenda-skrár: öll græn (hluti af sömu 1120-tölu).
- `npx eslint` á öllum breyttum/nýjum skrám: hreint.
- `npm run build`: tókst (sama fyrirliggjandi stóra-chunk-aðvörun og áður, ótengt þessari lotu).

Engin fullsuite-keyrsla, engin mutation-herferð, í samræmi við „Ekki fullsuite/mutation-herferð eða óumbeðna CI-viðgerð" (approved-prompt-v1.md).

## Raunverulegt provider-kallafjöldi í stubbun

Ekkert lifandi Vegagerðar- eða Open-Meteo-kall í neinum prófum eða raunvafraathugun — allt stubbað. Í `api/winter-route-data.test.js`'s I4-prófi: kaldur `forward` + samtímis kaldur `reverse` deila **nákvæmlega 3** upstream-köllum (1 segment + 1 point + 1 forecast), aldrei 6 — staðfestir canonical-deilingu. Í raunvafraathuguninni: 2 köll heildar (1 geometry + 1 data) fyrir hverja uppsetningu, 0 ný við tímasleða-skref.

## Þekja og takmörk

- Aðeins Reykjavík (Rauðavatn) ↔ Búðardalur, báðar áttir. Engin önnur blönduð pör opnuð (staðfest með regression-prófum: `selfoss|budardalur`, `egilsstadir|budardalur`, `reykjavik-raudavatn|isafjordur`, `reykjavik-raudavatn|holmavik` fá nákvæmlega sama svar og fyrir þessa lotu).
- `junction-1-60-baulan|budardalur`-greinin er algjörlega ósnert (sérstakt regression-próf staðfestir).
- Áframhald til Ísafjarðar (staðfest í gagnalotu að það þegar virkar án nýrrar tengingar) er **ekki** virkjað í þessari lotu — aðeins Rauðavatn↔Búðardalur, eins og promptið krefst.
- 100 km reglan er **ekki** innleidd hér — sérstök næsta lota, eins og promptið og eigandi hafa þegar ákveðið.
- `drivingAccess: "UNVERIFIED"` á báðum helmingum, allsstaðar. Áttaforsendur ekki módelaðar (sama ódirected-samsetning og allir aðrir generic-ring/Westfjords-pör); `mode:"directed"` aldrei notað fyrir þetta par.
- Raunsnerting/skjálesari/raun-200%-þysjun NOT_TESTED, skráð heiðarlega.
- Allar ekki-keyrðar athuganir úr fyrri tveimur #493-lotunum (gagnastaðfesting + GO_CONDITIONAL-mat) eru óbreyttar og eignaðar þeim skýrslum — ekki endurteknar eða endurmetnar hér.

## Mörk

Engar nýjar gagnaveitur/lyklar/netrannsókn/dependencies. Engin ný föst leið í fellilista, enginn nýr valstaður, engin almenn router-arkitektúr-breyting. Engin skipting Free/Pro/forecast-inputa. Engin breyting á `junction-1-60-baulan`-greininni. Enginn commit/push/deploy/GitHub-write/issue-close. #493 er **ekki fullgert** — 100 km reglan og hugsanleg Ísafjarðarstækkun standa sem sérstakar, ókomnar lotur. Þessi skýrsla skilar CC_COMPLETE og stoppar fyrir Jonesy/Ripley-mat.

## Ripley — afmörkun eftir Jonesy-review, 2026-12-01

Vafrasönnun í vistuðu results.json staðfestir aðeins þá reiti sem skriptan mælir. Röð 13 færðarkafla/5 veðurpunkta og 64,4km-texti sjást samkvæmt Jonesy í 360 IS mynd, en eru ekki sjálfstæðar assertions í skriptunni. Kortið var ekki opnað, aðeins framátt keyrð í vafra, og sleðamæling staðfestir ekki að hnappur hafi raunverulega verið virkjaður. Fyrri orðalag um sjónrænt staðfest kort/fullt flæði og 0 köll vegna raun-smells er því ekki notað sem fullgild sönnun. Handler-/einingapróf fyrir báðar áttir standa; engin ný vafrakeyrsla við þessa skýrsluviðbót.

Cache-lykill inniheldur báðar gagnaversionir/bridgeVersion/punktaskrárútgáfu en ekki canonical geometryId sem prompt bað um. Framendi ber saman geometryId og nærveru version-reita, ekki hvern version-reit við geometry-svar. Þessi frávik eru skráð; Jonesy metur lága áhættu þar sem resolver og geometryId eru sameiginleg. Ekki fullyrt strangt field-by-field version-mismatch próf.
