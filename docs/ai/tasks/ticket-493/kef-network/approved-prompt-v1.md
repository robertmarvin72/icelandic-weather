# Bein eigandaheimild — KEF execution v1

# #493 — KEF sem sérstakur almennur Frá/Til-staður

2026-12-10. Eigandi heimilar framkvæmd: „Ok haltu áfram með KEF“. Codex/Ripley innleiðir og gerir eigin úttekt, ekki óháð Jonesy-review. Keflavíkurlota CLOSED; eigandi staðfesti „Virkar gefðu mér commit message“. Ekki fullyrt að commit hafi verið framkvæmt.

MVP:108áttir við54fyrri almenna staði. Halda KEF og Keflavík bæ aðskildum. Nota samþykktan3488END,63.99929831/-22.62803395, ekki flugstöðvarbyggingu eða nýtt staðarval.

Source-gate: probe-output.json sýnir3488START inni á10563 source-segment2→3, ekki upprunalegan source-vertex. Perpendicular residual0.000042684m innan fyrirliggjandi5mm source-precision marka; breyting segment-lengdar2.13e-9m. Varðveita raunverulegan3488START ófærðan sem explicit normaliseraðan subdivision-endapunkt í hringtorgslínunni. Engin projection/snap af punktinum, engin0.64m ný brú. Varðveita upprunalega source-vertices/metadata/index-mapping og tilgreina greinilega insertion, ekki kalla source-literal-vertex. Hringtorg10563forward, óskipt3488both sem afmörkuð MVP-forsenda; drivingAccessUNVERIFIED, ekki staðfest lögleg akstursheimild.3465end/10563start og Keflavíkur25926v0/3465v11 eru literal WGS84-samsvörun. STOP ef normalized keðja þarf stærra bil, nýtt staðarval eða nýja provider/dependency.

Minnsta innleiðing: tvær retained-línur+subdivision og endurnýta3465 úr Keflavíkurpakka. ComposeGeometryPath fyrir stutta KEF↔Keflavík-aðkomu. Endurnýta alla raw Keflavíkur-kandídata og fyrirliggjandi policy/gögn, eina global100km-síu yfir heilar leiðir, enginn óþarfur bæjarkrókur. Ein context-export úr Keflavíkur-module er heimiluð ef þarf; eldri callers/útkomur óbreytt. Ekkert nýtt routing-framework. Source/native/objectid/sourceZ:null rétt; model-elevation aðskilin.

API geometry/data, client identity/classification/data eligibility, staðalisti og IS/EN-heiti. Varðveita kort/sleða/nýjustu færð/tilkynningar/víxlun/sama-stað-noAPI. Nýjar áttir/allirboðnirkostir/source/normalization/roundaboutforward/forecast-cache/bæðirequestorders/global100km/invalid-excluded prófuð. Gamlar5636samsetningar í39fjölskyldum identity/lengd/pointIds óbreytt; default/offered þar sem retained. Viðeigandi focused próf/lint/build, engin sjálfvirk fullsvíta/coverage. BoundedChromium ISsími/ENtölva, raunhandlers/stubupstream ogmyndirskoðaðar; raunlocalhostefígangi. Skýrslur/CURRENT/þekjuskrá; eigandaprófun bíður.

Vænt lokastaða56UI/55almennir; canonical54almennir,Víkfixed,GrindavíkekkiUI+Flókalundurutan56. All-pair3080/2971studd/109óstuddVíkpör. Engin Grindavíkur-/Víkur-innleiðing eða auka veðurpunktar umfram raunstaði. Punktspá/planarlengdir/DrivingAccessUNVERIFIED. Stöðva þegar MVP/próf virka. Ekkert stage/commit/push/deploy/GitHub.
