# #512 — point-audit.md

Read-only audit, Step A. Source: `C:/Users/Notandi/Downloads/points.csv`, read in memory only, **never copied into the repo**. No coordinates are printed below — only booleans, per the approved prompt ("Ekki prenta hnit í skýrslum/test fixtures/skjáskotum").

## Source verification

- SHA256: `8dd37726bf4d26419170ab1ba51b56be15301efca84ce3fc37bd6c5a351aa5e6` — **matches** the expected hash in the approved prompt exactly.
- Size: 604 bytes — **matches**.
- Columns: `point_id, track, lat, lon, ele, status` — all present, no extras.
- 10 rows, 10 unique `point_id` values (`FB-01`…`FB-10`), no duplicates.

## Cross-check against current production coordinates

`FB-07` and `FB-08`'s `lat`/`lon` in this CSV are **identical** to the values already live in `api/_lib/fjallabakResearch/points.js` (production since #511, owner-confirmed working). No mismatch — the same two points, same source, same values. Confirmed by direct comparison in memory, values not re-printed here.

## Per-point audit table

| ID | Source proof | Coordinate valid (finite, Iceland range) | Elevation valid (finite, plausible) | `status` column | Prior classification (#484) | Publication authority | Live-data status |
|---|---|---|---|---|---|---|---|
| FB-01 | points.csv (hash-verified above), row present | true | true | `RESEARCH_CANDIDATE` | UNKNOWN (>10 km from all 4 usable FÍ references) | Covered — `publication-approval.md` (all ten) | NOT_TESTED (no live call this round) |
| FB-02 | points.csv, row present | true | true | `RESEARCH_CANDIDATE` | UNKNOWN | Covered | NOT_TESTED |
| FB-03 | points.csv, row present | true | true | `RESEARCH_CANDIDATE` | UNKNOWN | Covered | NOT_TESTED |
| FB-04 | points.csv, row present | true | true | `RESEARCH_CANDIDATE` | UNKNOWN | Covered | NOT_TESTED |
| FB-05 | points.csv, row present | true | true | `RESEARCH_CANDIDATE` | UNKNOWN | Covered | NOT_TESTED |
| FB-06 | points.csv, row present | true | true | `RESEARCH_CANDIDATE` | UNKNOWN | Covered | NOT_TESTED |
| FB-07 | points.csv, row present; matches current production `points.js` | true | true | `RESEARCH_CANDIDATE` | **NEAR_REFERENCE** (<2 km, Hrafntinnusker) | Covered (already public since #511) | **production-confirmed** (#511, owner: works + mobile + refresh) |
| FB-08 | points.csv, row present; matches current production `points.js` | true | true | `RESEARCH_CANDIDATE` | **AMBIGUOUS** (near the 10 km bin boundary) | Covered (already public since #511) | **production-confirmed** (#511, owner: works + mobile + refresh) |
| FB-09 | points.csv, row present | true | true | `RESEARCH_CANDIDATE` | UNKNOWN | Covered | NOT_TESTED |
| FB-10 | points.csv, row present | true | true | `RESEARCH_CANDIDATE` | UNKNOWN | Covered | NOT_TESTED |

Prior classification source: `docs/ai/tasks/ticket-484/fb-reference-mapping/cc-report.md` (final, corrected counts: 1 `NEAR_REFERENCE`, 1 `AMBIGUOUS`, 8 `UNKNOWN`, 0 `NAME_SUPPORTED`, against only the four usable FÍ hut references). Not re-run in this round — no new GIS/GPX/geocoding/name lookup was performed, as instructed.

## Interpretation (binding for this round, per the approved prompt)

- **`UNKNOWN` is not proof a point is outside Fjallabak**, and is **not** an automatic exclusion from approved research weather sampling. All ten may be available as research candidates: source and publication authority both hold for all ten (no blocker found).
- **No point reaches `NAME_SUPPORTED`.** No point is given a place name. All ten keep the neutral "Rannsóknarpunktur FB-xx" / "Research point FB-xx" label — no new name/area claim is introduced by this round.
- Unconfirmed area membership must be visibly shown for **`UNKNOWN**` and **`AMBIGUOUS`** points (i.e. all eight non-FB-07 points) in the picker/point-info/comparison UI — not for `NEAR_REFERENCE` (FB-07), matching the existing #507 precedent where only the AMBIGUOUS point carried the caveat. This is implemented as a server-catalog boolean field (`areaUnverified`) per point, derived from this classification — **no hardcoded point-ID constant** in the client (removes the former `AREA_UNVERIFIED_POINT_ID = "FB-08"` literal).
- No elevation/raw track/GPX/private manifest is added to the public catalog or client — only `id`/`lat`/`lon`/`areaUnverified`, matching the publication approval's exact scope.

## Outcome

**No blocker found.** All ten points pass source verification, coordinate/elevation validity, and publication authority. Proceeding to Step B/C (server catalog expansion, canonical-pair API, independent A/B UI) for all ten. Real weather-data quality for the eight new points remains **NOT_TESTED** — this round performs no live provider calls (see `cc-report.md`'s post-deploy checklist for the owner's later live verification plan).

## Production-staðfesting eiganda — 2026-12-14

Gengur framar NOT_TESTED í upprunalegri töflu hvað varðar handvirka virkni: eigandi staðfesti að fjögur umbeðin pör (FB01/02,03/04,05/06,09/10) virki og allir tíu sjáist á kortinu í síma. Nýju átta hafa því eigandastaðfesta production-virkni; engin sjálfstæð hrá-gagnaúttekt eða ný fulltrúagæðastaðfesting á veðri er ályktuð. Sjá result-review-fixes.md, heildarlokamat.
