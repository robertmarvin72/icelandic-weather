# #484 — FB points linked to named references (CC report)

Executed `docs/ai/tasks/ticket-484/fb-reference-mapping/approved-prompt-v1.md`.
One bounded, in-memory haversine comparison between the ten `points.csv`
coordinates and four usable publicly-sourced hut reference locations after the final-review correction below (a fifth, cave reference was rejected). No weather
call, no new point selection, no reserve/zone determination.

## Result

**Comparison: COMPLETE after L1 correction.** 1 of 10 points reaches `NEAR_REFERENCE`, 1 reaches `AMBIGUOUS` (bin-boundary), and 8 are `UNKNOWN` relative to the four usable hut references. **Zero points reach `NAME_SUPPORTED`** — expected and
correct per D4, since the CSV schema has no direct place-name field
outside the private `track` column, which was not used for naming. A
mostly-`UNKNOWN`/`AMBIGUOUS` outcome is treated here as a valid, honestly
reported research result, not a shortfall to paper over.

## Ripley correction L1 — 2026-12-12

The Wikipedia cave coordinate for Landmannahellir did not meet D2: it describes a different feature from the hut/campsite in the A-list, lacks the required source-level CRS/GPS basis, and competing same-name features were unresolved. Honest disclosure did not make it a usable reference. It is now excluded from every final classification, including context-only nearest-reference labels.

Ripley reopened all four FÍ hut GPS information fields, parsed degrees/decimal-minutes in memory (including the leading zero in Hvanngil longitude), and reran all ten comparisons against only those four usable references. Final counts: 1 NEAR_REFERENCE (FB-07), 1 AMBIGUOUS (FB-08), 8 UNKNOWN. No coordinates or exact real distances were printed or stored, and the input hash remained unchanged. The GPS labels support the approved research assumption; they do not explicitly specify WGS84 or certify measurement accuracy.

## Input and CRS basis (reused, not re-verified here)

- `points.csv`: 604 bytes, SHA-256
  `8dd37726bf4d26419170ab1ba51b56be15301efca84ce3fc37bd6c5a351aa5e6` —
  **re-confirmed unchanged** immediately before this round's comparison.
- CRS basis: the `csv-gpx-crs` round's own finding — all ten points are
  numerically rounding-compatible with one GPX point each, consistent with
  WGS84 decimal degrees per the GPX 1.1 standard — **reused as-is, with the
  same caveats** (not an independent measurement, not a production-process
  proof). The GPX file itself was **not reopened** in this round.

## Reference sources (five names from the prior `fjallabak-point-selection`
round)

| # | Name | Publisher | URL | Retrieved | What the source confirms |
|---|---|---|---|---|---|
| 1 | Hrafntinnusker | Ferðafélag Íslands (FÍ) | https://www.fi.is/is/skalar/skalar-ferdafelags-islands/hrafntinnusker | 2026-12-12 | FÍ hut; page lists a "GPS staðsetning" in degrees/decimal-minutes format, in the hut's own information block |
| 2 | Álftavatn | Ferðafélag Íslands | https://www.fi.is/is/skalar/skalar-ferdafelags-islands/alftavatn | 2026-12-12 | Same — FÍ hut, "GPS staðsetning" in its own info block |
| 3 | Hvanngil | Ferðafélag Íslands | https://www.fi.is/is/skalar/skalar-ferdafelags-islands/hvanngil | 2026-12-12 | Same — FÍ hut, "GPS staðsetning" in its own info block |
| 4 | Landmannalaugar | Ferðafélag Íslands | https://www.fi.is/is/skalar/skalar-ferdafelags-islands/landmannalaugar | 2026-12-12 | Same — FÍ hut, "GPS staðsetning" in its own info block |
| 5 | Landmannahellir | Wikipedia (English) | https://en.wikipedia.org/wiki/Landmannahellir | 2026-12-12 | Describes the location as a cave ("a small cave at the foot of Hellisfjall"), with huts built nearby — **not** the hut/campsite itself, a different feature; REJECTED under D2 and excluded from final results |

**Coordinate format and datum, per source (format/role only — no coordinate
value reproduced here, per this round's own rule):**
- The four FÍ pages each give a degrees/decimal-minutes coordinate under a
  plain **"GPS staðsetning"** label. **None of the four explicitly names a
  datum** (no "WGS84" text appears on any of them) — "GPS" is the only
  stated basis, which this round treats as meeting D2's "WGS84/GPS or a
  comparable traceable confirmation" bar, but this is **not** an explicit
  WGS84 statement and is recorded as such, not upgraded into one.
- Wikipedia's coordinate template provided **decimal degrees directly**.
  No datum is stated on the page either; Wikipedia's coordinate template
  is WGS84 by site-wide convention, which is a publicly documented fact
  about the template itself, not something this specific page states.
- Per D2, a Wikipedia entry is "a publicly accessible community source, not
  automatic government confirmation" — treated accordingly, not elevated
  to an official/government-grade source.

**Search budget used:** 1 of 3 (to locate a traceable Landmannahellir
coordinate, since the prior round's UST-brochure source for that name
gave no coordinate at all). **Source budget used:** 5 of 6 (four FÍ pages
+ one Wikipedia page).

**Rejected reference #5 (not used in final results):** independent web results (not opened
as a formal source here) suggested a second, visibly different coordinate
for a nearby campsite at the same place name — CC initially used the cave coordinate, but final review excluded it under D2. No hut/campsite coordinate was established for Landmannahellir; it is not in the usable comparison set.

## Method

- Public reference coordinates were converted from degrees/decimal-minutes
  to decimal degrees **in memory** (a unit conversion, not a CRS
  reprojection, per the approved prompt's explicit allowance) — the actual
  numeric values were never written to any file and do not appear in this
  report.
- `points.csv` `lat`/`lon` were read in memory, matching the same ten rows
  already confirmed in the `csv-gpx-crs` round.
- **Haversine** great-circle distance, `R = 6371.0088` km, computed between
  each of the ten CSV points and each of the four usable hut references in the corrected final run — sanity-
  tested first against synthetic, non-real coordinate pairs (same point →
  0 km; A→B equals B→A; a known 1°-of-latitude distance came out at
  ≈111.195 km, matching the standard reference value) before being run
  against the real data.
- For each CSV point, only the **nearest and second-nearest** reference
  **among the four usable hut references** were used — never described as
  "the nearest place in Iceland."
- **Classification (per the approved prompt's fixed bins and D3's ±10%
  boundary rule):**
  - Nearest distance within ±10% of the 2 km or 10 km boundary (i.e.
    1.8–2.2 km or 9–11 km) → `AMBIGUOUS`, reported as "near a bin
    boundary," not as a specific band.
  - Otherwise, nearest > 10 km → `UNKNOWN` (per D3, this applies even if
    the second-nearest reference is also beyond 10 km — "same bin" does
    not turn this into `AMBIGUOUS`; an earlier draft of this round's own
    script had that priority backwards and was corrected before the real
    comparison was finalized).
  - Otherwise, if nearest and second-nearest land in the **same** coarse
    bin (`<2km` or `2–10km`) → `AMBIGUOUS` (the report's own bin
    resolution cannot distinguish them).
  - Otherwise → `NEAR_REFERENCE`, band = nearest's bin, reference =
    nearest's name.
- No point-in-polygon, elevation/microclimate inference, or reserve/zone
  membership claim was made anywhere in this comparison.

## Results table (ten CSV points — no coordinates, no exact distances)

| FB-ID | Relation | Reference name | Rough band | 2nd-nearest (context) | Uncertainty |
|---|---|---|---|---|---|
| FB-01 | UNKNOWN | Hrafntinnusker (context only) | n/a — beyond 10 km | Landmannalaugar | Beyond the four usable references; no claim about other places |
| FB-02 | UNKNOWN | Álftavatn (context only) | n/a — beyond 10 km | Hvanngil | Same as above |
| FB-03 | UNKNOWN | Hvanngil (context only) | n/a — beyond 10 km | Álftavatn | Same as above |
| FB-04 | UNKNOWN | Landmannalaugar (context only) | n/a — beyond 10 km | Hrafntinnusker | Landmannahellir cave reference excluded under D2; no valid nearby hut reference established |
| FB-05 | UNKNOWN | Hvanngil (context only) | n/a — beyond 10 km | Álftavatn | Same as FB-01 |
| FB-06 | UNKNOWN | Álftavatn (context only) | n/a — beyond 10 km | Hvanngil | Same as FB-01 |
| FB-07 | **NEAR_REFERENCE** | Hrafntinnusker | **<2 km** | Landmannalaugar (different, higher bin) | Re-verified independently (see Verification) — the closest result in this round, still air-line only |
| FB-08 | AMBIGUOUS | Landmannalaugar (nearest, boundary case) | near the 10 km boundary (±10%) | Hrafntinnusker | Deliberately not stated as a firm band, per D3's boundary precaution |
| FB-09 | UNKNOWN | Hvanngil (context only) | n/a — beyond 10 km | Álftavatn | Same as FB-01 |
| FB-10 | UNKNOWN | Hvanngil (context only) | n/a — beyond 10 km | Álftavatn | Same as FB-01 |

No row claims `NAME_SUPPORTED` — none is supported by this schema (D4).
"Air-line" distance never implies current access, legality, snowmobile
use, or reserve/zone membership for any row, including the single
`NEAR_REFERENCE` result.

## Verification performed

- **Synthetic sanity test:** confirmed before touching real data (see
  "Method").
- **Independent re-check of one real result, different implementation:**
  FB-07's relation to Hrafntinnusker was re-derived using the **spherical
  law of cosines** (a different formula from the main haversine
  implementation, not a re-run of the same code) and landed in the same
  `<2km` band — confirmed consistent, no distance value printed.
- **Row-count integrity:** exactly ten result rows, one per `FB-01`...`FB-10`,
  no duplicates, none missing.
- **Input hash re-check:** `points.csv` confirmed byte-identical before and
  after this round's comparison.
- A priority-order bug (same-bin `AMBIGUOUS` logic running before the
  explicit `>10km → UNKNOWN` rule) was found and corrected during this
  round's own development, before the result above was finalized — see
  "Method."
- Own comparison/spot-check scripts were written only to this session's
  own scratch directory, saved no derived data to disk, and were deleted
  after use.
- `git diff --check` passes; a manual read and plain-text pattern check of
  this report confirm no coordinate value, exact distance, raw CSV row, or
  track content appears anywhere in it.
- No app code, test, lint, or build is relevant to this read-only,
  documentation-only round.

## Is this ready for a later weather-probe round?

**Partially, with a clear limit.** Only FB-07 is NEAR_REFERENCE (Hrafntinnusker, <2 km); FB-08 is AMBIGUOUS near a bin boundary and must not be treated as a confirmed association. The other eight are UNKNOWN relative to the four usable hut references. Landmannahellir has no usable reference in this round. This
is **not** a confirmed site list, an approval of any provider/weather
test, or evidence about current access, legality, or snowmobile
suitability for any of the ten points.

## DoD-delta

**Resolved this round:** one NEAR_REFERENCE relationship, one boundary AMBIGUOUS result, and eight explicitly UNKNOWN results relative to the four usable hut references. This is a bounded comparison, not a complete geographical naming of the research points.

**Not resolved, not to be inferred from this round:**
- Reserve/Zone 1/2/3 membership for any point — not attempted (would need
  the official zone geometry, explicitly out of scope here).
- Any trip type, access, unload-point, or snowmobile-legality
  determination.
- The weather probe itself (0/16 calls, unchanged).
- **#484 remains PARTIAL. #507 is not authorized by this round.**

## Scope confirmation

No reserve/zone determination, GIS/point-in-polygon work, GPX
re-analysis, new point selection, weather/API/key probing, outreach, new
dependency, or Git/GitHub/Drive write action was taken in this round.
`points.csv` is unchanged and was not copied anywhere; no reference
coordinate value was written to disk or to this report. Next step is
Jonesy's result-review and Ripley's final assessment.
