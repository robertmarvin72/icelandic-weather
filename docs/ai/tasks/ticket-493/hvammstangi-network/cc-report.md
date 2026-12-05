# #493 — Hvammstangi: framkvæmd og sannprófun

2026-12-05 · Codex/Ripley að beinni heimild eiganda. Eigin review, ekki óháð Jonesy-samþykkt.

## Afhent

Hvammstangi tengist öllum22fyrri almennu netstöðunum báðar áttir: **44 nýjar áttir /78 boðnir valkostir**. Núverandi Frá/Til, kort, veður/færð/tilkynningar, tímasleði og almennar IS/EN-stillingar endurnýttar. Sama-staðar-vörn án API. 24UIstaðir,23almennir+Víkfixed. Af56eru22almennir,Víkfixed,33ekkiUI; Flókalundur utan56. #493 áfram opið.

## Gögn og leiðaval

Ný runtime-viðbót úr varðveittum owner-pakka:3487á711 er endpoint-heimild,3585/3586á72 mynda5.844,776m notaða aðkomu. Raunvertexar/IDFERILL/OBJECTID/IDBUTUR907720037/tier0/uppruni/hash varðveitt. Samþykkt3487START er raw OBJECTID5929/tier-1 með8vertexum; runtime owner4079/tier0 hefur4vertexa. Sama endpoint-XY staðfest með upprunavals-hash og exact OBJECTID/tier; innri rúmfræði þrepanna ekki kölluð eins.

Einn nýr punktur hvammstangi-route úr3487vertex0, WGS84 65.39804115/-20.94389335, EPSG3057 X409682.4324699766/Y545765.1045022462. nativeZ19,4407 er source-z, ekki staðfest mæld hæð eða Open-Meteo elevation. Registry-leit fann ekki fyrirliggjandi samaXYpunkt. Notaður leggur fer frá3585END um3586 að Hringvegi, ekki áfram norður eftir3487. Provenance/hnit og mæld bil skráð áður en API var tengt.

Mót tier0 3586START viðtier2 3584vertex0=3825vertex3, mælt1,70134755mm. Báðar native-hnitaframsetningar varðveittar,<=5mm, ekki snap eða ný tengilína. Einn tier í hverju composeGeometryPath-kalli. Nýr resolver endurnýtir fyrirliggjandi raw-point N-cut/ringLegToPoint, AkranesApproachToPoint og local-leg/assembly helpera. Fyrir WF/Snæfellsnes notar hann núverandi raunmót, ekki Reykjavík sem fastan pivot. Engum sameiginlegum composer eða eldri resolver/allowlista breytt.

Bolungarvíkur-/Þingeyrar-/Bíldudals-/Reykhóla-/Drangsnesgrunnur endurnýttur úr loaderum án afritunar. Allar notaðar útgáfur og ný mót í identity/cache. Global100km regla á heilar samsetningar, styttri default, fingerprint-dedup og engar endurteknar brúnir.

Ný afmörkuð auðkenni/IS/EN-heiti segja raunleið: via-holtavorduheidi /UmHoltavörðuheiði og via-akureyri /UmAkureyri. Gömlu N-cut innri south/north heitin ekki ranglega notuð sem áttir frá þessum nýja norðlæga punkti. Hvammstangi↔Reykjavík styttri umHoltavörðuheiði185,190km fram/185,015km bak; ↔Egilsstaðir umAkureyri442,045km báðar áttir. Langur systurkostur yfir100km ekki boðinn.

Akranes155,382/155,369km. Stykkishólmur umSkógarströnd190,770km eðaVegamót214,002km fram/213,989km bak. Drangsnes umHrútafjörð175,383km/Bröttubrekku236,632km. Bíldudalur hefur4boðnar samsetningar: flugvöllur umHrútafjörð330,579km/Bröttubrekku342,167km, Hálfdán374,523/386,111km; allt innan100km frá sömu stystu heild. Réttir systurpunktar. Fyrst voru þessi sex raunpör sannreynd báðar áttir áður en full matrix/API/UI var tengt.

Geometry/data dispatch og frontend classification/identity/data-eligibility samræmd. Client notar option/geometryId úr geometry-svari, data endurreiknar og hafnar invalid/óboðnu/mismatch fyrir upstream. Canonical sókn id-röðuð; display í ferðastefnu. Draft/race/retry endurnýtt. F2/road68-varnir halda.

## Sannprófun

- Markviss keyrsla46/46próf í3skrám: ný8Hvammstanga-próf, staðalisti og frontend all-pair parity. Nýju prófin ná öllum44áttum/78kostum í raunhandler/frontend, samþykktu endpoint/tier/OBJECTID, raunmótum<=5mm, sérmælingu á notuðum1,70mm mótum, engum3487blindkrók/endurteknum brúnum, on-route punktum/IDBUTUR, global100km/default, réttum raunleiðarheitum og öllum4Bíldudalskostum/systurpunktum.
- Merkt lat/lon/elevation/series/cache-hit í báðum áttum/beiðnarröðum fyrir Reykjavík/Akranes/Stykkishólm/Bíldudal og alla boðna kosti þeirra. Invalid/óboðið/mismatch fyrir upstream prófað.
- Fullcoverage fyrsta sjálfgefin keyrsla:4378PASS/3FAIL í266skrám. Þrjú eldri WinterRouteTimeSlider próf lentu í5s-tímamörkum/eftirfylgjandi setup-bið;22/22próf þeirrar skrár síðan PASS einangruð meðcoverage. Engum tímasleðakóða, prófskilyrðum eða CI-worker-stillingum breytt. Lokakeyrsla með afmörkuðu samhliðaálagi: npm run test:coverage -- --maxWorkers=4: **4381/4381próf í266skrám PASS**,184,08s. Utility coverage76,92%statements/66,21%branches/92,85%functions/81,45%lines. Sjálfgefin samhliða keyrsla ekki kölluð græn; hún hafði ofangreindar eldri timer-villur. Minni samhliðaálag skýrir stöðuga lokakeyrslu án breytinga á CI-config.
- Eldri geometry-snapshot próf ná64Drangsnes/62Reykhóla/98Bíldudals/56Þingeyrar/54Bolungarvíkur/52Súðavíkur/162Snæfellsnes geometryId/lengd/pointIds. Akranes/J1 regression innifalin. Eldra unsupported-próf notar nú óinnleiddan Blönduós í stað Hvammstanga; engin próf fjarlægð. All-pair parity552áttir,507studdar/45óstuddar Vík-tengingar.
- evidence/matrix.json:44áttir/78kostir, maxslice2,5451575mm, max14spápunktar og stærsta bil106,311km á fyrirliggjandi Djúpgrunni. Hnitlaus synthetic N-cut mót sleppt, ný raunmót mæld. Generator byte-identical við endurkeyrslu.
- npm run lint grænt og production build grænt með fyrirliggjandi chunk-size ábendingu. Engar dependencies.
- Bounded Chromium raunhandler/stubbaður upstream: Hvammstangi↔Reykjavík360pxIS (einn kostur) og↔Stykkishólmur1280pxEN (tveir). Staðaval, réttur fjöldi kosta, skipti með bið eftir réttu data-svari, kort/punktar, veður/færð, ArrowRight á tímasleða, víxlun og sama staður án API standast. Engin lárétt overflow. EN-skjáskot skoðað. Ytri flísar stöðvaðar; lifandi grunnkort ekki prófað. Þjóni lokað.

## Mörk og afhending

DrivingAccessUNVERIFIED, planar lengdir ekki staðfest akstursfjarlægð/heimild. Punktspárbil106,311km á fyrirliggjandi Djúpgrunni sýnt sem takmörkun, ekki samfelld spá. Sami spátími fyrir alla, nýjasta færð aðskilin. Engin lifandi veituprófun eða óháð peer-review. Fyrri CI CRLF-regla/afmörkuð matrix-timeout varðveitt; hostedCI ekki endurkeyrt hér.

Engin ný öflun, snap, ETA, öryggisskor, sjálfvirk hjáleið eða Free/Pro/scoring/greiðslubreyting. Næst eigandaprófun Hvammstangi↔Reykjavík/↔Egilsstaðir/↔Stykkishólmur og commit-ákvörðun. #493 áfram opið. Ekkert commit/stage/push/deploy/GitHub-skrif.
