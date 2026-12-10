# #493 — Mosfellsbær: framkvæmdarskýrsla

2026-12-10 · Codex/Ripley samkvæmt beinni heimild eiganda. Innleiðing lokið; eigin úttekt, ekki óháð Jonesy-review. Eigandi staðfesti „Virkar.“ 2026-12-10 (skráð). Engin Git-aðgerð eða breyting á GitHub.

## Niðurstaða

Mosfellsbær er almennur Frá/Til-staður við 50 fyrirliggjandi netstaði, í báðar áttir: **100 nýjar áttir og 168 boðnar samsetningar**, með 47 IS/EN-leiðarheitum. Styst leið er sjálfgefin; aðeins heilar samsetningar innan 100 km frá stystu leið eru boðnar. Reykjavík/Rauðavatn um 11,48 km og Selfoss um 56,46 km hafa einn kost. Egilsstaðir hafa norðurleið um 604,10 km og suðurleið um 677,14 km. Lengdir eru kortmælingar, ekki staðfestar akstursvegalengdir.

Samþykktur 2469END-punktur er bókstaflegur WGS84-alias við 2489START/END. Varðveitt native WFS-gögn sama 2489-hnúts gefa núverandi tier-2 R1-hnút (369893.94, 410897.719). Nýr veðurpunktur notar sourceId2489/object422/v0 og samþykkt WGS84-hnit; sourceZ0 er `nativeZ:null`, ekki staðfest hæð. Líkanshæð er aðskilin. Endurreiknað WGS84 er 1,825 mm frá native-hnútnum; engin færsla eða snöppun var gerð. Heimildir, SHA-256 og alias-sönnun eru í `evidence/probe-output.json` og prófi.

Engin ný vegagögn, stefnu-policy, gagnaveita eða dependency. Núverandi 2489-hringtorg fer áfram eftir directed policy í báðar ferðaráttir. Endurnýttir raw Hveragerðis- og partner-helperar; bætt við afmörkuðu exporti fyrir R1 + núverandi Laugarvatns-aðkomu. Gamli Laugarvatns-callerinn er óbreyttur. Laugarvatn tengist um 37/35/Selfoss, Flúðir um 30/Skeiðavegamót og Þorlákshöfn um 38/Hveragerði, eins og áður. Engar nýjar Þingvalla-/veg36-leiðir.

API geometry/data, auðkenni/skyndiminni, frontend flokkun/staðalisti og IS/EN-heiti uppfærð. Kort, veður, nýjasta færð, tímasleði og sameiginlegur spátími endurnýtt. Mosfellsbær notar sama-stað-vörn án API-beiðni. Eldri unknown-Mosfellsbær prófafikstur færð yfir á enn óinnleiddan Hafnarfjörð með sömu fullyrðingum. Engin önnur staðarviðbót.

## Sannprófun

- `evidence/focused.log`: 353 próf í fjórum skrám PASS (Mosfellsbær, staðalisti, geometry API, pages parity). Allar 100 áttir og boðnir kostir, native veðurpunktar, IDBUTUR, mót, engin endurtekin vegbrún, heiti, global100km og merkt weather/cache í báðum áttum.
- `evidence/shared-tests.log`: 654 próf í sex skrám PASS (Laugarvatn, Höfn, Klaustur, Skaftafell, geometry response og fixed-pair parity).
- `evidence/final-review.log`: 23 áhættupróf PASS; eitt nýtt leiðarheitapróf innifalið. `evidence/excluded-option.log`: eitt nýtt próf PASS fyrir útilokaðan heilan hring og ógilt geometry-val, án upstream. Samtals **1009 aðskilin próf** í tíu skrám yfir þessar afmörkuðu keyrslur; engin fullsvíta/coverage.
- `evidence/matrix.json`: 100 áttir /168 boðnir kostir. Stærstu mæld mót 2,549 mm (fyrirliggjandi Laugarvatns-mót); ekkert nýtt tengibil.
- `evidence/regression.json` og `regression-batched.log`: **4952 eldri samsetningar í 35 fjölskyldum**, sömu geometryId/lengdir/pointIds. Default/boðnir kostir einnig óbreyttir þar sem baseline geymir þau og resolver tekur options. Sequential per-family Node-keyrsla, exit0.
- Lint og production build PASS; sjá `evidence/lint.log`, `build.log`.
- `evidence/browser-results.json`: Chromium IS360 Mosfellsbær↔Flúðir og EN1280 Mosfellsbær↔Egilsstaðir PASS. Raunverulegir handlers, stubbuð upstream gögn og lokað á ytri kortflísar. Val á báðum Egilsstaðaleiðum, rétt data-beiðni, kort, sleði, víxlun, sama-stað/no-API og ekkert lárétt flæði. PNG-myndir skoðaðar; grátt kortbak vegna lokaðra flísa.
- `evidence/local-integration.json`: raunverulegt localhost5173 geometry/data til Selfoss, Flúða, Þorlákshafnar og Egilsstaða; HTTP200, veður og færð tiltæk í öllum fjórum. Fyrsta sandbox-keyrsla fékk ECONNREFUSED; sama próf utan sandbox PASS. Uppsett Chromium krafðist einnig keyrslu utan sandbox, ekki nýrrar uppsetningar.

## Takmarkanir og afhending

Punktspá er ekki samfelld veðurþekja. Stærsta bil nýju leiðanna er 158,822 km í fyrirliggjandi neti, sýnt heiðarlega í UI. Fyrri veðurpunktar og þekjugöt varðveitt; Klaustur/nupsstadur ákvörðun stendur. `DrivingAccess:UNVERIFIED`; engin akstursheimild, ETA, öryggisráðlegging eða ný ferjuleið. Production ekki prófað.

Staða við lok Mosfellsbæjarlotu: 52 UI-staðir /51 almennir netstaðir. Af canonical56 voru 50 almennir, Vík aðeins eldri Reykjavík→Vík og fimm enn ekki í UI (Kópavogur, Hafnarfjörður, Keflavík, KEF, Grindavík). Flókalundur er utan56. All-pair parity: 2652 áttir /2551 studdar /101 óstudd Vík-pör. Samþykkt staðarhnit óbreytt. #493 helst opið. Eigandi staðfesti Mosfellsbæ („Virkar.“); ekki fullyrt að commit hafi verið framkvæmt og ekkert commit/push/deploy framkvæmt af Jonesy.
