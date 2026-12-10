# Owner-approved execution v1

2026-12-10: Eigandaheimild framkvæmd/eigin úttekt; engin óháð Jonesy-samþykkt. Hlutverkaskipti skráð: Jonesy (Claude) tekur við framkvæmd #493 af Codex/Ripley fyrir þessa undirlotu, eins og í Kópavogs- og Hafnarfjarðarlotunum, og er framkvæmdaraðili, ekki Jonesy-review.

# #493 — Vík sem almennur Frá/Til-staður

2026-12-10 · Eigandi sagði: „Þú tekur við framkvæmd #493 af Codex/Ripley. Næsta afmarkaða lota er almenn tenging Víkur.“ og heimilaði beint að undirbúa, innleiða og skrifa eigin lokaúttekt án þess að bíða eftir CC eða nýrri heimild. Eigin úttekt er aldrei kölluð óháð.

## Staða við yfirtöku

Eigandi staðfesti Grindavíkurlotuna („Virkar. Gefðu mér commit message.“); samþykki skráð í CURRENT.md, national-place-coverage.md og grindavik-network/{cc-report,result-review}.md. Git-staða eiganda varðveitt, ekki gert ráð fyrir að hann hafi committað. 57 UI-staðir, 56 almennir netstaðir (öll canonical 56 í UI; Flókalundur viðbót utan listans), Vík aðeins með eldri fastleiðina Reykjavík→Vík. #493 opið.

## Umfang

Tengja Vík við alla 56 aðra almenna netstaði í báðar áttir = **112 almennar áttir** (111 nýjar; Reykjavík→Vík var áður fast leið). Samþykktur Víkurpunktur er **3849START, 63.41782798, −19.00028197**, innri hnútur 3849/23041 í IDBUTUR 801100037, **um 629 m vestan við enda núverandi fastleiðar** (raudavatn-vik í segments.js). Þetta val er viljandi varðveitt; ekki færa á enda gömlu fastleiðarinnar eða í bæjarmiðju. Source-gate fyrst (tier, native hnit/hæð, raunveruleg tenging við R1-net) áður en appkóði er skrifaður; engar giskaðar brýr, metra-snap eða óstaðfestar alias-fullyrðingar. Ef rétt MVP krefst nýs staðarvals/nýrrar metratengingar/umfram afmörkun: sýna nákvæma hindrun og minnstu lausn áður en eigandi er spurður.

Mikilvægasta samhæfnispunktur: almenn Frá/Til fyrir Vík skal nota samþykkta Víkurpunktinn og gamli fastleiðar-adapterinn má ekki yfirskrifa ný almenn pör. Greina Reykjavík↔Vík, skýr gömul tengla/fastleiðargögn, forgang routeId, pair-classification og identity/cache. Varðveita gamla tengla og aðgreina heiðarlega gamla enda (um 629 m austar) frá nýja almenna punktinum; ekki breyta merkingu gamalla tengla þegjandi.

Innleiðing eftir núverandi mynstrum (endpoint/network/API/frontend/forecast/cache): endurnýta hrá kandídatagögn, ein global 100 km sía yfir heilar leiðir, stysta sjálfgefið, engir tvíteknir kostir eða endapunktskrókar, rétt IS/EN-leiðarheiti; varðveita fyrri staði, samþykktar aðkomur, samskeyti, stefnulíkön, uppruna-framsetningu, kort, tímasleða, sameiginlegan spátíma, aðskildar nýjustu aðstæður/lokanir, tilkynningar, víxlun og same-place guard. Vík birtist sem almennur netstaður í núverandi staðahópum. Engin ný dependency/veita/endurhönnun/ETA/öryggisráð; geometry-stuðningur er ekki staðfest opnun eða akstursheimild.

## Prófun og afmörkun

Byrja á einni raunverulegri Víkurtengingu end-to-end, síðan allar 112 áttir og boðnir kostir (source-punktar, stefna/hringtorg, samskeyti, punktaröð, heiti, 100 km regla, API/frontend parity, merkt veður/cache í báðar áttir og mismunandi beiðniröð), sérstaklega Reykjavík↔Vík og gamlir fastleiðartenglar. Baseline eldri fjölskyldna **5990 samsetningar í 41 fjölskyldu (5812 + 178 Grindavík)** varðveitt án endurmælingar. Núverandi geometry-próf sem nota Vík sem þekktan-en-ókortlagðan fixture eru uppfærð vísvitandi; óþekkt placeId skilar áfram 400. Markviss próf, lint, build; engin sjálfvirk fullsvíta/coverage, engin hækkun á timeouts. Sími á IS og skjáborð á EN með raunverulegum handlers/stubbuðu upstream, skjámyndir skoðaðar; aðgreina raunverulegt localhost, stubba og production. Búist við 57 UI-stöðum og 57 almennum netstöðum, all-pair **3192/3192**, 52 selections/56 valin hnit óbreytt nema sannað sé nauðsyn.

## Hörð mörk (orðrétt frá eiganda)

„Ekki stage-a, committa, pusha, deploya eða breyta GitHub-miðum. Ekki loka #493 sjálfkrafa. Eftir samþykkta Víkurlotu kemur sérstök lokayfirferð miðans.“ Eigandasamþykki á afhendingu skráð aðeins eftir að eigandi staðfestir. DrivingAccess og punktspár eru UNVERIFIED. Engin ETA, ferja, ný gagnaveita, dependency, almenn endurhönnun, sjálfvirk fullsvíta/coverage eða hækkun timeouts.
