# Keflavík — tengigögn og raunveruleg hindrun

**Ný niðurstaða eftir heimilaða gagnaöflun:** sjá [acquisition-report.md](acquisition-report.md). Stutt37,618/38,175km gagnatillaga fundin; fyrri19km-krókur ekki lengur eina tillagan. Hún krefst einnar10288reverse-undanþágu og eins29,4465m samskeytis, enn óheimiluð í runtime. Textinn hér fyrir neðan varðveitir upphaflegu source-gate niðurstöðuna.

2026-12-10 · Codex/Ripley. Staður25926v0 og stefnu-MVP-regla samþykkt af eiganda. Þetta er read-only source-gate, ekki innleiðing eða lokaúttekt. #493 opið.

## Það sem er staðfest

- Valinn Keflavíkurpunktur er bókstaflegur source-hnútur, sér frá KEF.
- Keflavík→núverandi Hafnarfjarðarpunktur: 37.611,784 m literal keðja án nýs bils. Hringtorg og aðskildar akbrautir fara fram eftir source-geómetríu, óskiptir kaflar í báðar áttir samkvæmt samþykktri MVP-forsendu.
- Gagnstæð suðurakbraut10300→Keflavík er samfelld (37.576,311 m), en10300START er ekki sami source-hnútur og samþykktur Hafnarfjarðarpunktur. Ekki má færa hann eða kalla þetta bókstaflegan alias.
- Með núverandi heimiluðum höfuðborgarbilum og keðjum finnst ekki heimleið alla leið til Keflavíkur. Fyrri prófun á existing-policy-chain-probe var leiðrétt til að taka einnig singular authorizedJunctionGap Kópavogs með; niðurstaða enn engin literal heimleið.

## Hvað vantar

Næsta raunverulega samskeyti er á **sömu suðurakbraut**:3096END→10300START, **3,680501889 m**. Það er aðgreint frá12,6565m yfir í hinn akbrautarhnútinn. Ekki má brúka hið síðarnefnda til að teikna leið yfir miðdeili.

Read-only diagnostic með3,6805m nýju bili og framstefnu nýrrar role3-aðreinar10250 finnur56.643,614m leið frá Hafnarfjarðarpunktinum til Keflavíkur. Sú leið fer um Kópavog, um19km lengri en eðlileg tenging svæðanna. Hún notar tvö atriði utan heimildar: nýtt bil og nýja role3-reglu. Hún er **ekki tekin í runtime** og ekki lögð til sem fullnægjandi MVP-afhending. Önnur literal athugun með afmörkuðum vegum42/410/413/419/420 lokar ekki heimleiðinni undir samþykktum reglum.

Retained raw-BATCH-3 og raw-BATCH-7 tier-1/0/1/2 athuguð fyrir viðkomandi IDFERILL; sömu endar og3,6805m bil. Meiri upplausn þeirra sömu lína lokar því ekki þessu bili. Ekki fullyrt að frekari gögn séu hvergi til eða að vegurinn sé ófær; þetta er takmörkun sannreyndu gagnakeðjunnar.

## Næsta afmarkaða skref

Finna og sannprófa hentuga tengingu Reykjanesbrautar við núverandi höfuðborgarnet í báðar áttir, með nákvæmum akbrauta-/aðreinagögnum. Ef krafist er viðbótargagna eða nýrra mældra samskeyta skal heimila það sérstaklega áður en ráðist er í þá gagnalotu eða bil sett í runtime. Samþykktur Keflavíkurpunktur og stefnuheimild haldast; ekki endurvelja þau. Engin KEF/Grindavíkur/Víkur-innleiðing eða almenn endurhönnun.

Evidence: directed-chain-probe.json, southbound-chain-probe.json, existing-policy-chain-probe.json, frontier-probe.json, proposed-seam-probe.json og bounded-haf-chain-probe.json. Probes með áður óheimilaðri stefnu eru diagnostic gögn, ekki akstursheimild. Engin appkóða-/staðaskrárbreyting, prófasvíta, commit/push eða GitHub-aðgerð í þessari gagnayfirferð.
