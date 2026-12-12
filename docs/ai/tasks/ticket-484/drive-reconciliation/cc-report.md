# #484 — Drive-document reconciliation (CC report)

Executed `docs/ai/tasks/ticket-484/drive-reconciliation/approved-prompt-v1.md`.
Scope: reconcile the 21 original candidates, produce a traceable
`research-seed.json`, and a short Fjallabak shortlist with gaps —
**document reconciliation only, offline, from Ripley's own de-identified
Drive extract.** No Drive, Sheets, GPX, image, or network access was made
or attempted by CC in this round.

## What was read

- `docs/ai/tasks/ticket-484/drive-reconciliation/source-extract.md` (S1–S6)
  — **Ripley** read the live Google Sheet and five Drive documents directly
  and prepared this de-identified extract. CC did not open Drive/Sheets and
  makes no independent claim about their live content beyond what the
  extract states.
- `docs/ai/tasks/ticket-484/cc-report.md` and `result-review.md` (the
  parent round) — read for continuity; their own findings (GPX aggregate
  numbers, the 2019 UST document, the two handoff-image observations) are
  attributed to that round, not re-verified here.
- No other file was read or written outside this `drive-reconciliation/`
  directory and the required `CURRENT.md` fields.

## Sheet ↔ original issue list ↔ research-report reconciliation

**All 21 original candidates are accounted for, 1:1, with no missing or
extra names.** The Sheet's "Sleðasvæði" tab (rows 2–22, per S1) lists
exactly the same 21 names, in the same four groups and the same order, as
GitHub issue #484's own "Upphafsgögn" table:

| Group | Sheet region label | Issue region label | Names | Match |
|---|---|---|---|---|
| 1 | Fjallabak | Fjallabak | Landmannalaugar, Landmannahellir, Hrafntinnusker, Dalakofi, Torfajökulsaskja, Álftavatn, Hvanngil, Rauðaskál | **Exact, 8/8** |
| 2 | Miðhálendi | Miðhálendi | Kerlingarfjöll, Laugafell, Hveravellir, Setrið, Veiðivötn, Geldingafell | **Exact, 6/6** |
| 3 | Norðurland | Norðurland | Mývatn, Grenivík, Glerárdalur / Lambi, Trölli, Kaldbakur | **Exact, 5/5** (see naming note below) |
| 4 | Annað | Aðrir | Mýrdalsjökull, Kverkfjöll | **Exact, 2/2** (region label itself differs — both mean "other", not a membership discrepancy) |

Two surface-level naming notes (not discrepancies in which places are
meant):
1. **SV-17** — the Sheet's own name has spaces around the slash
   ("Glerárdalur / Lambi"); the GitHub issue uses the compact form
   ("Glerárdalur/Lambi"). Recorded as one candidate with the compact form
   under `aliases`, not treated as two places.
2. The Sheet's region label for group 4 is "Annað" (other); the issue's own
   label for the same two names is "Aðrir" (others) — same meaning,
   different word choice between the two source documents.

The **NY-01–NY-10** rows (Sheet A23:C32) are blank placeholder rows with no
name or region filled in — per the approved prompt, these do **not** count
as 10 additional named candidates and are not represented in
`research-seed.json`.

### Names mentioned in the research report (S2) that are NOT part of the 21-candidate seed

The 8 December research report's own phase-2 name list additionally names:
**Dómadalur, Hungurfit, Tindfjöll, Strútur, and Torfajökull** (kept distinct
from the Sheet's "Torfajökulsaskja" — the research report does not state
they are the same place, and this extract does not either). These are
**research-mentioned names, not seed entries** — per the approved prompt's
explicit instruction not to silently add them to the 21-entry seed. If any
of these should become tracked candidates, that is a decision for a future
round, not done here.

## research-seed.json

21 entries, `SV-01`–`SV-21`, one per original candidate, each with
`geometry: null` / `geometry_type: "NONE"` (no official geometry exists in
this round's input — G4/D2) and `pin_represents: "UNKNOWN"` (no source in
this extract independently supports a specific role for any of them —
G5/D3). **All 21 are `evidence_status: "REPORTED_UNVERIFIED"` — zero
`SOURCE_BACKED` entries.** This is the honest result of the extract's own
repeated warning that the Sheet's "tilkynnt notkun" (reported use) column
and the research report's overlapping name mentions are **not independent
sources of the same underlying claim** — per G5/D3, that combination does
not qualify as `SOURCE_BACKED`. `confidence: "LOW"` throughout (some
reported data exists for all 21, so `UNKNOWN` would understate it; nothing
here rises to `MEDIUM`). `last_verified_at: null` throughout — no real
field-verification date exists for any of them.

## Short Fjallabak list — source, role, status, gap

**0 of the 8 Fjallabak-region candidates reach `SOURCE_BACKED` status for
any role this round — a valid result, not a shortfall to paper over.**
Roles are kept distinct per the approved prompt (area / approach / unload /
hut-or-reference / track / weather-sample-point); **no FB-01–FB-10 ↔
place-name mapping is asserted anywhere below** — that mapping does not
exist in anything CC or Ripley could read this round.

| Name / candidate | Role (candidate, not confirmed) | Source | Status | Gap |
|---|---|---|---|---|
| Landmannalaugar (SV-01) | AREA | S1, S2 | REPORTED_UNVERIFIED | No independent use/role confirmation; a webcam reference exists but was not opened. |
| Landmannahellir (SV-02) | AREA | S1 | REPORTED_UNVERIFIED | Sheet-only; no corroborating source read. |
| Hrafntinnusker (SV-03) | AREA (externally also a known FÍ hut, not re-verified) | S1, S2 | REPORTED_UNVERIFIED | Hut status is an external fact (issue's own cited FÍ link), not independently re-confirmed this round. |
| Dalakofi (SV-04) | AREA (name suggests a hut/cabin, unconfirmed) | S1, S2 | REPORTED_UNVERIFIED | No source confirms hut status or any other specific role. |
| Torfajökulsaskja (SV-05) | AREA | S1 | REPORTED_UNVERIFIED | Kept distinct from the research report's separate "Torfajökull" mention — not confirmed to be the same place. |
| Álftavatn (SV-06) | AREA | S1 | REPORTED_UNVERIFIED | Sheet-only; no corroborating source read. |
| Hvanngil (SV-07) | AREA | S1 | REPORTED_UNVERIFIED | Sheet-only; no corroborating source read. |
| Rauðaskál (SV-08) | AREA; also appears in an approach hypothesis and a webcam reference | S1, S2, S5 | REPORTED_UNVERIFIED | Approach/webcam mentions are prior hypotheses, not a confirmed unload point or weather-sample point. |
| Dómadalsafleggjari / F225 corridor | APPROACH (candidate, not in the 21-seed) | S2 | REPORTED_UNVERIFIED | Prior hypothesis only; drop-off point explicitly variable, not fixed. |
| Hrauneyjar / Sigalda | APPROACH (candidate, not in the 21-seed) | S2 | REPORTED_UNVERIFIED | Same — prior hypothesis, not confirmed. |
| Gunnarsholt / Hella | APPROACH (candidate, not in the 21-seed) | S2 | REPORTED_UNVERIFIED | Same — prior hypothesis, not confirmed, exact approach point unconfirmed. |
| UNLOAD_POINT (any) | — | — | **0 confirmed** | Unload points are explicitly variable with snow cover per the issue itself; none of the above is a confirmed fixed unload point. |
| FB-01…FB-10 (weather-sample point candidates) | WEATHER_SAMPLE_POINT (candidate category) | S2 | REPORTED_UNVERIFIED, **0/10 mapped to a place name** | `points.csv` was not fetched by Ripley's extract and no individual FB-ID↔name mapping exists in the research-report text read; not invented here. |
| GPX tracks naming Fjallabak-area places | GPX_TRACK | prior round's own `cc-report.md` (aggregate-only; not re-read here) | PRIOR, not re-verified | Attributed to the parent round; this round did not re-open the GPX. |

**Reminders explicit in both the approved prompt and the extract, applied
throughout the table above:** a webcam being a reference point does not
confirm it is an unload point or an accepted weather-sample point; a
reported approach hypothesis is not a confirmed drop-off location, current
snow condition, or driving authorization; the first/last point of a GPX
track is not automatically an unload point; reported use is not confirmed
legality or rideability; consent to process GPS data is not publication
consent for raw data.

## DoD-delta — what this round resolves vs. what #484 still needs

**Resolved this round:**
- The 21-candidate list is now fully traceable to both its Sheet row and
  the original GitHub issue text, with naming variants recorded, not
  silently merged or dropped.
- A structured, machine-readable `research-seed.json` exists for the first
  time, with an explicit, defensible `REPORTED_UNVERIFIED`/`LOW` status
  for every entry rather than an implied or inflated confidence.
- The Fjallabak shortlist above distinguishes area/approach/unload/hut/
  track/sample-point roles instead of treating "it's in the list" as a
  single undifferentiated status.

**Still open in #484 (not resolved by this round, not transferred to #507
as an excuse):**
- **Weather probe is still unrun** — 0/16 calls, unchanged from the parent
  round; nothing in this document-reconciliation round touched the
  provider, network, or any credential.
- **No site reaches `SOURCE_BACKED`** for any role — the research prototype
  still has no field-verified location.
- **FB-01–FB-10 ↔ place mapping** remains entirely unresolved (not even
  attempted — `points.csv` was never fetched).
- **Official Fjallabak boundary/rules text** (the 2021–2030 plan, the
  2025–27 action plan) remains located-by-URL only, not read, per the
  parent round's own finding — unchanged here.
- **Field/expert verification** (LÍV, area clubs, Jón) has not started.

This reconciliation is a **documentation and traceability step**, not a
verification step — it does not move #484 any closer to GO, and does not
authorize #507.

## Privacy and verification

- No Sheet row, personal comment, or experience/survey response was copied
  verbatim into `research-seed.json` or this report — only candidate
  names, SV-IDs, region labels, and source references, exactly as the
  approved prompt allows.
- No individual's name, email, phone number, direct quote, or coordinate
  from private data appears in either new file.
- **Verification performed:**
  1. `research-seed.json` parses as valid JSON; 21 entries; 21 unique
     original `SV-01`–`SV-21` IDs; no duplicates; every original candidate
     (Sheet and issue) is represented — confirmed via a parse-and-count
     script.
  2. `geometry` is `null` / `geometry_type` is `"NONE"` in all 21 entries;
     `last_verified_at` is `null` in all 21 entries (no entry claims
     `SOURCE_BACKED`, so there was nothing further to scrutinize there).
  3. A plain-text pattern search for coordinate-like strings
     (`\d{2}\.\d{3,}`), email addresses, and phone-number-like digit runs
     was run over `research-seed.json`. **One innocent false positive**:
     the Sheet's own internal tab id (`1337450700`, copied from
     `source-extract.md`'s own metadata line) matches a phone-number-like
     digit pattern — it is a Google Sheets tab identifier, not a phone
     number, and is left as-is (it identifies a spreadsheet tab, not a
     person). No coordinate-like or email-like match was found.
  4. `git diff --check` passes (no whitespace errors). No app code, test,
     lint, or build is relevant to this documentation-only round.

## Scope confirmation

No Drive write, no network/API/weather call, no credential lookup, no
GPX/image read, no private-folder search, no outreach, no new dependency,
no app/backend change, and no stage/commit/push/deploy/GitHub action was
taken in this round. This reconciliation does **not** close #484 and does
**not** authorize #507. Next step is Jonesy's result-review and Ripley's
final assessment.
