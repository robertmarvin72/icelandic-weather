# #507 — Step A: val tveggja rannsóknarpunkta

CC, 2026-12-13. Framkvæmt undir `approved-prompt-v1.md` (G1–G3/D1–D5, Jonesy APPROVED). Engin veðurköll í þessu skrefi.

## Niðurstaða: PASS — tveir studdir punktar valdir

**FB-07** og **FB-08**, bæði úr `points.csv` (óbreytt).

## Uppruni og hash (staðfest núna, ekki endurtekin fyrri keyrsla)

- `C:/Users/Notandi/Downloads/points.csv`: 604 B, SHA-256 `8dd37726bf4d26419170ab1ba51b56be15301efca84ce3fc37bd6c5a351aa5e6` — stærð og hash samræmast nákvæmlega því sem `approved-prompt-v1.md` og fyrri lotur skrá. Skrá óbreytt.
- Dálkar `point_id,track,lat,lon,ele,status` staðfestir; 10 raðir, öll `point_id` einstök.
- `FB-07` og `FB-08` eru báðar til staðar, `status=RESEARCH_CANDIDATE`, `lat`/`lon`/`ele` öll endanlegar tölur (ekki tóm/NaN/óendanleg). Hvorki hnit né `track`-gildi eru prentuð eða vistuð hér — aðeins boolean-staðfesting.
- Fyrri samþykkt CRS-niðurstaða ([csv-gpx-crs/result-review.md](../ticket-484/csv-gpx-crs/result-review.md)) endurnýtt óbreytt: bæði ID samræmast tölulega einum GPX 1.1-punkti hvort á 5 aukastafa upplausn (WGS84-tugagráður samkvæmt staðlinum, ekki sjálfstæð mæling). CRS-verkefnið er ekki endurtekið.

## Rannsóknarumfang (G2 — afmörkuð regla, ekki ný rannsókn)

Samkvæmt G2 í `approved-prompt-v1.md`: punktur telst styðja rannsóknarumfangið hér ef skráð sambandsflokkun í [fb-reference-mapping/result-review.md](../ticket-484/fb-reference-mapping/result-review.md) (lokaniðurstaða eftir Jonesy/Ripley-leiðréttingu L1) er `NEAR_REFERENCE` eða `AMBIGUOUS`:

| ID | Flokkun (fyrri lota) | Niðurstaða hér |
| --- | --- | --- |
| FB-07 | `NEAR_REFERENCE` (<2 km frá einu FÍ-viðmiði) | Styður umfang |
| FB-08 | `AMBIGUOUS` (við ~10 km mörk) | Styður umfang, með fyrirvara |

Hinir átta punktarnir (`UNKNOWN`, >10 km frá öllum fjórum nothæfu viðmiðum) eru ekki valdir í þessa lotu — UNKNOWN þýðir ekki utan Fjallabaks, en nægir samkvæmt G2 ekki til að fullyrða að þeir séu innan rannsóknarumfangsins heldur. Engin ný fjarlægðarútreikningur, geocoding eða kortalestur var gerður til að endurmeta þá.

## Hlutverk og birtingarheiti

- Birtingarheiti: **„Rannsóknarpunktur FB-07“ / „Research point FB-07“** og **„Rannsóknarpunktur FB-08“ / „Research point FB-08“**.
- Hvorugur punktur er nafngreindur sem skáli/tjaldsvæði. FB-07 er **ekki** kallaður „Hrafntinnusker“ — nálægðin er aðeins rannsóknarbakgrunnur úr fyrri lotu, ekki staðarpinni.
- FB-08 fær sýnilegan fyrirvara í viðmóti/punktaupplýsingum: **„Staðsetning innan svæðis ekki staðfest“ / „Location within the area unverified“** — hvergi má þetta lesast sem staðfest svæðisaðild.
- Hlutverk beggja punkta er **weather sampling** (veðursýnataka), ekki afferming, akstursáfangi eða leiðarpunktur. Engin SV↔FB-tenging er búin til af röð eða nafnalíkindum.
- Hvorugur punktur er staðfestur innan verndarsvæðis Friðlands að Fjallabaki með þessari aðferð — aðeins landfræðileg nálægð við opinber FÍ-viðmið í loftlínu.

## Einkahnitamanifest

Tveggja-punkta manifest (`id`, `lat`, `lon`, `ele` fyrir FB-07/FB-08 eingöngu) vistað í þegar git-hunsaðri `.local-artifacts/ticket-507/points-manifest.json` — staðfest utan git-tracking (`git check-ignore` jákvætt). Frumskrár (`points.csv`, GPX) óbreyttar; ekkert skrifað í þær.

## Óvissa sem fylgir áfram

- Engin sönnun um raunverulegt hlutverk/notkun/affermingu/aðkomu fyrir hvorn punkt.
- FB-08's `AMBIGUOUS`-flokkun er áfram óleyst nálægt 10 km mörkum; hún er ekki uppfærð eða "leyst" með þessari lotu.
- Lóðrétt datum (`ele`) er áfram óstaðfest (rannsóknargildi, ekki mæld hæð).
- Þetta skref gerði engin veðurköll og breytir ekki #484's heildarstöðu (PARTIAL, áfram opið).

**A lokið með tveimur studdum punktum — haldið áfram í B innan sama samþykkta prompts, engin ný review-/samþykkishlið.**
