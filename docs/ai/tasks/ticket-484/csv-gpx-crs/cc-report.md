# #484 — CSV ↔ GPX comparison for CRS resolution (CC report)

Executed `docs/ai/tasks/ticket-484/csv-gpx-crs/approved-prompt-v1.md`. One
bounded, in-memory comparison step: ten `points.csv` coordinates against
the owner's GPX file, to characterize (not conclusively prove) the CRS of
the CSV. No place mapping, no weather call, no GIS work.

## Result

**Comparison: COMPLETE.** **CRS: resolved with caveat for all ten points**
— see "CRS finding" below. This is a characterization, not an independent
measurement or production-process proof, and it does **not** authorize
place mapping, weather testing, or #507.

## Input, hashes, and integrity

| File | Size (bytes) | SHA-256 | Role |
|---|---|---|---|
| `C:/Users/Notandi/Downloads/points.csv` | 604 | `8dd37726bf4d26419170ab1ba51b56be15301efca84ce3fc37bd6c5a351aa5e6` | Comparison input (unchanged from the prior round) |
| `C:/Users/Notandi/Downloads/Tread 2026-11-02 120311 (1).gpx` | 28,666,694 | `95356d9b7aa938f367cee823f435703bb6b6fd14eddeb7ac730f9360de46b0b1` | Primary comparison source |
| `C:/Users/Notandi/Downloads/Tread 2026-11-02 120311.gpx` | 28,666,694 | `95356d9b7aa938f367cee823f435703bb6b6fd14eddeb7ac730f9360de46b0b1` | **Same hash as the primary file** — per D2, treated as one source, not independent confirmation. Not opened or compared separately. |

**Hashes re-verified identical immediately before and after the
comparison run** — neither file was modified by this round's work.

## Method

- Read via Python standard library only: `csv`, `decimal.Decimal`,
  `xml.etree.ElementTree` (`iterparse`), `hashlib`, `re` — no new
  dependency.
- **XML safety check (D4):** the first 4096 bytes of the primary GPX were
  inspected for `<!DOCTYPE` / `<!ENTITY` before any parsing — neither is
  present. Parsing used `iterparse` with element clearing after each
  point, never loading the whole 28.7 MB tree into memory, and never
  resolving any external entity or schema reference.
- **GPX form confirmed:** root element `{http://www.topografix.com/GPX/1/1}gpx`,
  `version="1.1"` — a recognized, standard GPX 1.1 document, not an
  unknown or malformed form.
- **One streaming scan** over all `trkpt`/`rtept`/`wpt` elements compared
  every point's `lat`/`lon` (as `Decimal`, parsed directly from the
  attribute text — never via `float`) against all ten CSV targets
  simultaneously, so the whole ~200,000-point file was only read once.
- **Exact match tried first** for every point (`Decimal` equality, which
  correctly treats `"12.345"` and `"12.34500"` as equal — confirmed with
  synthetic, non-real test values before running against the real files,
  see "Verification" below).
- **Rounding fallback (D1):** the CSV's own `lat` and `lon` columns both
  carry **5 decimal places** (the maximum seen in either column) — at or
  above the method's 5-decimal-place floor, so the rounding path is
  applicable (not auto-UNKNOWN for coarseness). Tolerance used: **half the
  last decimal place**, i.e. `0.5 × 10⁻⁵` degrees per axis, computed once
  before any point was compared (not adjusted afterward). A match requires
  **both** lat and lon within tolerance on the **same** GPX point (D3) — no
  axis was checked independently.
- **Tie-edge handling:** any candidate sitting exactly on the tolerance
  boundary on either axis would have been set aside as ambiguous rather
  than counted — none occurred in this run (0 tie-edge cases across all
  ten points).
- **Match cap (D1):** more than 50 rounding matches for a single point
  would have forced that point to UNKNOWN as non-specific — not triggered
  (see counts below).
- **Elevation** was compared only among the GPX point(s) that already
  matched spatially for the same ID, using the same exact-then-rounding
  logic against the CSV's `ele` column (also 5 decimal places) — purely as
  a secondary data point; it does not itself resolve the horizontal CRS
  question.
- **GPX standard reference:** Topografix GPX 1.1 schema documentation,
  https://www.topografix.com/GPX/1/1/, retrieved 2026-12-12. Quoted text
  used for this report: *"The latitude of the point. Decimal degrees,
  WGS84 datum."* (latitudeType), *"The longitude of the point. Decimal
  degrees, WGS84 datum."* (longitudeType), and the schema-level statement
  *"all coordinates are relative to the WGS84 datum. All measurements are
  in metric units."* This describes the **GPX format's own convention**,
  not an independent audit of how this specific file was produced.

## Results table (ten CSV points)

| FB-ID | Relation | Match count | Tie-edge cases | Elevation status (same matched point) |
|---|---|---|---|---|
| FB-01 | ROUNDING_COMPATIBLE | 1 | 0 | rounding-compatible (not exact) |
| FB-02 | ROUNDING_COMPATIBLE | 1 | 0 | rounding-compatible (not exact) |
| FB-03 | ROUNDING_COMPATIBLE | 1 | 0 | rounding-compatible (not exact) |
| FB-04 | ROUNDING_COMPATIBLE | 1 | 0 | rounding-compatible (not exact) |
| FB-05 | ROUNDING_COMPATIBLE | 1 | 0 | rounding-compatible (not exact) |
| FB-06 | ROUNDING_COMPATIBLE | 1 | 0 | rounding-compatible (not exact) |
| FB-07 | ROUNDING_COMPATIBLE | 1 | 0 | rounding-compatible (not exact) |
| FB-08 | ROUNDING_COMPATIBLE | 1 | 0 | rounding-compatible (not exact) |
| FB-09 | ROUNDING_COMPATIBLE | 1 | 0 | rounding-compatible (not exact) |
| FB-10 | ROUNDING_COMPATIBLE | 1 | 0 | rounding-compatible (not exact) |

**No coordinate value, raw row, track name/index, timestamp, or elevation
number appears anywhere in this table or report** — only labels and
counts, as required.

**Zero EXACT matches, zero NO_MATCH, zero UNKNOWN.** Every one of the ten
CSV points corresponds to **exactly one** GPX point within the computed
rounding tolerance — not zero (which would mean no relationship), and not
dozens (which would mean the match is too generic to mean anything). One
specific match per point, for all ten, is a meaningfully clean result.

## CRS finding

**CRS resolved with caveat, for all ten points:** the CSV's `lat`/`lon`
values are numerically consistent — at the CSV's own 5-decimal-place
resolution — with exactly one point each in a GPX file that is itself a
standard, well-formed GPX 1.1 document whose format convention is WGS84
decimal degrees (per the Topografix specification quoted above). Elevation
is separately rounding-compatible (not exact) at the same matched points,
which is consistent with the same underlying source but is reported
separately and does not itself prove the horizontal CRS.

**What this is not:** not an independent GPS/surveying measurement, not
proof of who produced `points.csv` or by what process, not proof the
rounding was a simple decimal truncation specifically, and not a
confirmation of accuracy or field-truth. Per the approved prompt's own
framing, this supports treating the CRS blocker as resolved **for these
ten points specifically**, on the basis of one specific rounding-compatible
match each — not a blanket WGS84 certification of the file or its
production method.

## Verification performed

- **Synthetic sanity test (non-real values):** confirmed the Decimal
  comparison logic handles (a) an exact match, (b) the same value written
  with a different number of trailing zeros (correctly treated as equal,
  not a mismatch), (c) a value inside the rounding tolerance, and (d) a
  clear mismatch — all four behaved as expected before the real files were
  touched.
- **Independent spot-check (different method, same real data):** FB-01's
  result was re-derived using a **separate, independent technique** — a
  plain regex line-scan over the raw GPX text, instead of the main run's
  `ElementTree.iterparse` — rather than re-running the same code. It
  returned the identical result (0 exact, 1 rounding match), confirming
  the main scan's count for that ID independently.
- **Row-count integrity:** exactly ten result rows were produced, one per
  `FB-01`...`FB-10`, no duplicates, none missing.
- **Hash re-check:** both input files hashed identically before and after
  the comparison run — confirmed unchanged.
- Own comparison and spot-check scripts were written only to this
  session's own scratch directory, never saved any derived data to disk,
  and were deleted after use.
- `git diff --check` passes; a manual read and plain-text pattern check of
  this report confirm no coordinate value, raw CSV/GPX row, track
  name/index, or timestamp appears anywhere in it.
- No app code, test, lint, or build is relevant to this read-only,
  documentation-only round.

## DoD-delta

**Resolved with caveat:** the horizontal WGS84/decimal-degree interpretation for all ten `points.csv` rows is supported by the GPX comparison. Elevation values are separately rounding-compatible; no vertical datum or measured elevation accuracy is established. This is a specific, traceable answer rather than a blanket "unconfirmed." This removes the CRS
blocker that stopped the prior `fb-point-mapping` round's Track B.

**Still not done, and not to be inferred from this round:**
- No place name was looked up or compared against these ten points — this
  round compared CSV coordinates to GPX coordinates only, never to any
  named reference location.
- No distance to any hut/reference point was computed.
- No determination was made about reserve/zone membership for any point.
- The weather probe remains unrun (0/16 calls, unchanged).
- **#484 remains PARTIAL. #507 is not authorized by this round.** Place
  mapping itself (steps 3–4 of the earlier `fb-point-mapping` prompt) would
  need its own separately authorized round even though its CRS blocker is
  now addressed here.

## Scope confirmation

No place mapping, distance-to-reference computation, weather/API/key
probing, wider GPX trip/date/track analysis, GIS work, map upload, new
dependency, outreach, or Git/GitHub/Drive write action was taken in this
round. Neither input file was modified, copied, or moved. Next step is
Jonesy's result-review and Ripley's final assessment.
