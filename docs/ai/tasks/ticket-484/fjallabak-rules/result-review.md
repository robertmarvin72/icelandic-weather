# #484 Fjallabak reglur/mörk — Jonesy result review v1

**Verdict: PASS** fyrir þessa heimildalotu (COMPLETE fyrir eigin spurningar) — **með þremur leiðréttingum E1–E3** sem ég mæli með að verði skráðar í lokamati Ripley eða lagaðar með einni stuttri villuleiðréttingu á `cc-report.md` áður en skýrslan er notuð sem heimild í #507. Efnisniðurstöður standa; villurnar varða tilvísanir og sjálfstaðfestingu, ekki kjarnann. Heildar #484 áfram PARTIAL; #507 ekki heimilað.

Read-only rýni. Ekkert innleitt, CURRENT.md óbreytt, ekkert stage/commit/push/deploy/GitHub, #484 ekki lokað.

## Hvað var skoðað
`approved-prompt-v1.md`, `cc-report.md`, mtime skráa í `ticket-484/` (seed, extract, foreldra- og Drive-lotuskrár óbreyttar; aðeins `cc-report.md` bættist við). Auk þess **endurlas ég frumheimildirnar** (fimm opinberar slóðir á ust.is) í gegnum vefsóknartól og bar skýrslufullyrðingar saman við orðrétt úttak.

## Staðfest gegn frumheimild (stemmir)
- **Auglýsing 354/1979:** dagsett 13. ágúst 1979, Menntamálaráðuneytið, undirrituð Ragnar Arnalds; tekur gildi við birtingu í Stjórnartíðindum; mörk talin upp sem kennileiti (Hábarmur → Torfajökull → Háskerðingur → Laufafell → … → Tungnaá/Bjallavað → Kirkjufellsós/-vatn → Hábarmur); **Mýrdalsjökull kemur ekki fyrir**; regla 1 um vélsleða vísar í „sérstakar reglur sem UST setur“.
- **Áætlun 2021–2030:** „gildir til ársins 2030“, útgáfunr. UST-2021:03, „Mars, 2021“; kafli **3.7.10.1 Vélsleðaumferð**: „Akstur vélsleða er einungis heimill þar sem snjólag er traust og jörð er frosin…“ og „Umferð vélsleða er óheimil á svæði 1 sbr. reglu nr. 9 í kafla 4. og korti í viðauka V.“; auglýsingin „gerir ráð fyrir“ sérstökum reglum (1979→2021 ætterni stemmir).
- **Þyrlubann á svæði 1** (regla 7) og **regla 9** um að undanþágur frá akstri utan vega gildi ekki á svæði 1 nema með leyfi UST (með undanþágu björgunar/Landhelgisgæslu).
- **Aðgerðaáætlun 2025–27:** „Skilgreindar verði aðkomuleiðir fyrir þá sem hyggja á vélsleðaferðir…“ (2026, Vegir og bílastæði); „Mörk friðlandsins verði samhliða því endurskoðuð…“ (sjá E3 um tímasetningu).
- Heimildaaðgangur og 403 á althingi.is/reglugerð.is skráð heiðarlega sem UNKNOWN; engin PDF/mynd/hnit í repo; fyrirvari R6 til staðar; ekki breytt seed; engar GIS-/GPX-aðgerðir.

## Leiðréttingar
- **E1 — rangt eignuð regla og röng „R5-staðfesting“ (þarf lagfæringu):** Skýrslan segir bann við vélsleðaumferð á svæði 1 standa í „source #3, rule 9 (identical wording in both)“ og R5-athugun #1 segir að orðalag reglu 9 *„match exactly“* milli skjala. **Í reglu 9 í „Sérstakar reglur“ kemur orðið „vélsleð“ hvergi fyrir** (í engri af 15 reglunum); hún fjallar um akstur utan vega almennt (undanþágur gilda ekki á svæði 1 nema leyfi UST; SAR/LHG undanþegin). Vélsleðabannið er í **kafla 3.7.10.1 áætlunarinnar** og *vísar* í reglu 9. Efnisstaðhæfingin „vélsleðaumferð óheimil á svæði 1“ er því rétt og SOURCE_SUPPORTED (á grundvelli áætlunartextans), en: (a) tilvísunin á að vera „áætlun §3.7.10.1 + tilvísun í reglu 9“, (b) undanþága björgunar/LHG er **ályktun** af tilvísun í reglu 9, ekki orðrétt í vélsleðasetningunni, og (c) R5 #1 er ekki gild sem „stemmir“ eins og hún er skrifuð — hún sannreyndi ekki vélsleðasetninguna.
- **E2 — blaðsíðutilvísanir ónákvæmar:** skýrslan vísar í „p. ~22 / ~29 / ~3“. Prentuð blaðsíða: svæðisskipting/hnit af svæði 1 **bls. 23**, vélsleðakafli 3.7.10.1 **bls. 37**, „gildir til 2030“ **bls. 1**. Tilvísanirnar áttu að vera rekjanlegar (prompt krafðist kafla/síðu) — leiðrétta eða skrá kafla í stað „~“.
- **E3 — tvær staðhæfingar fara lengra en textinn:** (a) „Aðkomuleiðir ekki skilgreindar enn — **staða UST í dag**“: aðgerðaáætlunin segir aðeins að þær *verði* skilgreindar 2026; hún er ódagsett og uppfærð árlega, svo **hvort það er búið er UNKNOWN**, ekki „agency-stated current status“. (b) Endurskoðun marka er í kaflanum „Aðrar, ótímasettar aðgerðir“ (ekki tímasett) — skýrslan segir „active future review“ án þeirrar athugasemdar.

## Ósannreynt / mótsagnir
- **„Kort og hnit“-síðan:** CC fullyrðir að hún sýni sér „Hnit af svæði 1“ GPX-skrá (R5 #2 „stemmir“). Ég náði ekki að staðfesta það: tvær lestrar mínar sáu aðeins valmyndarefni (síðan er ~120 þús. stafir og efnistextinn gæti legið utan lestrarmarka). Það að hnitaskrá sé til er hins vegar **staðfest úr áætluninni sjálfri (bls. 23: „Á heimasíðu UST má nálgast hnit af svæði 1…“)**. Merkja síðuna sem „ólesin að efni“ eða fá CC til að vísa í nákvæman hlekk; ekki telja R5 #2 óháða staðfestingu.
- Undirskrift forstjóra og ráðherra (Guðmundur Ingi Guðbrandsson) á áætluninni: ég sá ekki undirskriftarblokk (las ekki viðauka/formála til enda); óstaðfest hjá mér. „Art. 81(2)“ sem grunnur: ég sá aðeins „81. gr.“ (án málsgreinar).
- Art. 31 laga 60/2013 og reglugerð 528/2005: óaðgengilegt báðum (403) — rétt UNKNOWN, ekki bætt hér.
- Ég opnaði ekki sjálfur hnitaskrá/GPX né kort; engin GIS-vinnsla.

## Áhrif og mörk
Niðurstaðan sem má treysta: ytri mörk (1979), þriggja laga greining (ytri mörk / svæði 1–3 / víðara Fjallabak), og að vélsleðaumferð er bönnuð á svæði 1 en annars háð traustu snjólagi og frosinni jörð — **allt háð E1–E3 leiðréttingum í orðalagi** og engu um staka sleðastaði, núverandi lokanir eða lögmæti ferða. Ekkert af þessu færir 21 seed-stað inn/út úr svæði 1 (óbreytt, rétt).

## Næsta skref
Róbert → Ripley: „Jonesy búinn að reviewa CC". Ripley ákveður: (a) skrá E1–E3 í lokamat eða (b) senda CC eina stutta villuleiðréttingu (aðeins texti í `cc-report.md`, engin ný heimildasókn; ég tel það meðalstóran kost því E1 snertir SOURCE_SUPPORTED-tilvísun). Ég loka engu; eigandi sér um Git.


## Ripley — lokamat, 2026-12-12

**PASS fyrir afmarkaða heimildalotu eftir beinar skjalaleiðréttingar. #484 er áfram PARTIAL/opinn og #507 ekki heimilað.**

Lesið CURRENT/README, approved prompt, cc-report og Jonesy review. E1–E3 leiðrétt beint í cc-report með dagsettri correction notice, töfluleiðréttingum og afturköllun ónákvæmra R5-staðfestinga; engin ný CC-/review-lota. Engin efnisinnleiðing eða ný geometry.

Sjálfstæð sannprófun Ripley: opnaði Sérstakar reglur, PDF bls. 2, reglu 9. Hún fjallar um undanþágur frá akstri utan vega, leyfi og björgun/Landhelgisgæslu, ekki orðrétta vélsleðasetningu. Opnaði einnig aðgerðaáætlunina: PDF bls. 8 sýnir fyrirhugaða 2026-aðgerð um aðkomuleiðir; PDF bls. 5 setur endurskoðun marka meðal ótímasettra aðgerða. Því er framkvæmdastaða aðkomu UNKNOWN og áætluð endurskoðun ekki staðfest breyting marka. Engin ný tilvitnun eða lögskýring bætt út fyrir þetta.

Megináætlun 2021–2030 opnaðist ekki í tveimur web-tilraunum mínum. Vélsleðatexti §3.7.10.1 bls. 37, svæðis-/hnitatilvísun bls. 23 og gildistími bls. 1 eru því áfram eignuð frumheimildalestri Jonesy/CC, ekki eigin endurlestri mínum. Regla 9 er lesin sjálfstætt og staðfestir leiðrétta aðgreiningu heimildanna. Undirskriftar-/útgáfuatriði og lestur 1979-auglýsingar eru einnig CC/Jonesy-eignuð þar sem ég endurkeyrði þau ekki. Sértækt GPX-download og CRS ekki staðfest; upphafleg R5 #2 merkt óstaðfest. Nákvæmur gildistökudagur verður ekki jafnaður við undirritunardag án birtingarsönnunar.

Skýrslan er samþykkt sem afmörkuð heimildasamantekt með þessum skýru gagnagötum; ekki sem heildstætt lögfræðimat, staðfesting allra marka eða lokið tveggja-checka R5-próf hjá CC. Frávik þessara checka er varðveitt, ekki falið sem PASS-prófun. Heildarmarkmið prompt heimilaði UNKNOWN þar sem sönnun fengist ekki; það krefst ekki sjálfvirkrar rannsóknarútvíkkunar. Apppróf/lint/build eiga ekki við. git diff --check stenst eftir leiðréttingar.

Engin staða SV-seed færð upp, engin niðurstaða um lögmæti ákveðinnar ferðar/núverandi aðkomu. Næstu óleystu efnisatriði #484 eru enn staða-/rannsóknarpunktavörpun og raunveruleg veðurprófun með réttum input/aðgangi; lagagrunnlína og óstaðfest geometry/aðkoma eru varðveitt gagnagöt. Ekki hefja næstu lotu sjálfvirkt.

CURRENT CLOSED fyrir fjallabak-rules eingöngu. Ekkert stage/commit/push/deploy/Drive-write/GitHub-skrif eða lokun miða framkvæmd.
