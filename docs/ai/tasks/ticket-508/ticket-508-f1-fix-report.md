# #508 — F1 lagfæring (svar við Ripley implementation review: PARTIAL)

Umfang: ein staðbundin M1-framsetningarlagfæring + regression. Engin breyting á flokkun, litum, API, routing eða gögnum. Ekkert stage/commit/push/deploy; miða ekki lokað.

## Breyting
`winterRouteSurfaceLabelForPill` (`src/lib/winterRoutePresentation.js`): þegar sýndur flokkur er `hazard_notice` vegna ÞEKKTS viðbótarkóða (`categorizeAstandVidbotaruppl(code) === "hazard_notice"`) og yfirborðið sjálft er passable/hazard_notice, sýnir pillinn texta línunnar sjálfrar (t.d. „Þoka" / „Óveður", EN „Fog" / „Storm conditions") í stað „Aðgát – tilkynning" / „Caution — notice". Lýsingarlínan er þá faldin sem tvítekning (sami texti birtist einu sinni). Sami texti og áður var sýndur sem lýsing — engin upplýsing tapast.

Óbreytt (haldast í gamla framsetningu): óþekktur/óflokkaður viðbótarkóði (heldur „Óþekktar viðbótarupplýsingar: …" línunni), lokandi viðbótarkóði (ALLUR_AKSTUR_BANN), ambiguous, vantar gögn, closed/impassable/out_of_service/unknown, passable sýndur flokkur með viðbótarkóða, yfirborð sem er ekki passable/hazard. Raunverulegar tilkynningablokkir („Tilkynning/Tilkynningar") óbreyttar.

## Próf
- Ný unit próf (IS + EN): GREIDFAERT + THOKA og + OVEDUR án tilkynninga → pill = „Þoka"/„Óveður" (EN „Fog"/„Storm conditions"), ≠ flokksmerkið í báðum tungumálum; hazard-yfirborð + þekktur viðbótarkóði sýnir lýsingu; neikvæð próf fyrir óþekktan kóða, ALLUR_AKSTUR_BANN, passable display með kóða og EKKI_I_THJONUSTU-yfirborð.
- Nýtt UI próf (`WinterRouteRoadGroups.test.jsx`): línur með GREIDFAERT + THOKA/OVEDUR án tilkynninga birta „Þoka"/„Óveður" einu sinni hvor, „Aðgát – tilkynning" birtist ekki, báðir kaflar sýnilegir í sjálfgefnum lista.
- Mutation-athugun: með F1-greininni gerðri óvirkri falla 4 ný/breytt próf; með lagfæringunni eru þau græn.
- Uppfært eldra próf: „a known additional code is present → null" var rangt eftir F1 fyrir hazard-kóða og var skipt út fyrir próf fyrir óþekktan kóða og lokandi kóða.
- Markviss 10 skrár: **538/538 græn** (áður 531; +7). `eslint` á src/lib, WinterRoute.jsx og nýja UI prófinu: exit 0. `vite build`: exit 0.
- Full vitest keyrsla var ekki endurtekin.

## Skrár (3)
- `src/lib/winterRoutePresentation.js` (LF)
- `src/lib/winterRoutePresentation.test.js` (LF)
- `src/pages/WinterRouteRoadGroups.test.jsx` (CRLF)
Diff: `ticket-508-f1.diff`.

## Óstaðfest (óbreytt)
Skjálesari, raunverulegur browser-zoom, dökkur hamur, lifandi upstream; ekki ný sjónræn skjáskotamæling fyrir þessa breytingu (breyting snertir texta pillsins á línum með viðbótarkóða, ekki uppsetningu).
