# #512 — production Node ESM import fix — 2026-12-14

Eigandi sýndi HTTP500 með Vercel FUNCTION_INVOCATION_FAILED. Ripley endurskapaði staðbundið native Node import af API-fallinu: ERR_MODULE_NOT_FOUND fyrir src/lib/fjallabakUtcTime (extensionless innflutningur úr presentation-einingunni). Áður höfðu Vite/Vitest leyst þennan innflutning og því ekki greint startup-bilunina. Production-loggar ekki lesnir; staðbundin endursköpun samræmist einkennum en er ekki sjálfstæð loggagreining Vercel.

Lagfæring: canonicalPairKey í lítilli dependency-free src/lib/fjallabakPair.js, endurútflutt úr presentation til að varðveita client-notkun. API flytur beint inn dependency-free eininguna með .js fyrir native ESM. Engin breyting á pörun/cache/veðurgögnum eða nýjar dependencies.

Nýtt regression-próf í api/fjallabak-research.test.js ræsir raunverulegt Node-ferli (ekki Vite-resolver), flytur inn API-fallið og staðfestir 405 án lykils/veðurkalla. Markviss API/presentation próf 39/39 PASS; lint PASS. Engin live provider-köll, .env/lyklalestur, Git/deployment aðgerð. Eigandi þarf að committa/pusha lagfæringuna og endurprófa production; #512 bíður enn raunstaðfestingar átta nýju punkta.

Build eftir breytingu: PASS (3061 modules, fyrirliggjandi chunk-size advörun).
