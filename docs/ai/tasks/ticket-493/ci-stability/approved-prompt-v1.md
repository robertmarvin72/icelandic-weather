# Owner-approved CI correction — #493

2026-12-05: Eigandi biður að laga CI-villurnar á skjámynd áður en þekjuvinna heldur áfram. Codex framkvæmir/eigin review, ekki Jonesy-samþykkt.

Scope: varðveita SHA-256 gagnaheimildar með stöðugum CRLF-checkout á einni faerdarkaflar-708.csv; lengja tímamörk fjögurra sýndra matrix-prófa afmarkað, án þess að breyta assertions eða production routing. Sanna checkout-hash með core.autocrlf=false og keyra heildarsuite með coverage og lint. Engin breyting á leiðum/gögnunum sjálfum, dependencies, Node-migration eða commit/stage/push/GitHub. Skila skýrslu og eigin review/CURRENT.
