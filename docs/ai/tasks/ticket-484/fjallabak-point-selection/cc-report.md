# #484 — Fjallabak point selection and FB-ID mapping (CC report)

Executed `docs/ai/tasks/ticket-484/fjallabak-point-selection/approved-prompt-v1.md`.

**Track A (source-supported place selection): COMPLETE.**
**Track B (FB-01–FB-10 ↔ place mapping): BLOCKED, as directed — not attempted.**

Neither result closes #484 or authorizes #507. `research-seed.json` from the
`drive-reconciliation` round is **unchanged** — this report is a new,
separate proposal list, not an edit to that seed.


## Ripley — final-review corrections, 2026-12-12

Jonesy N1–N4 applied directly: Landmannahellir is supported as hut/campsite only, elevation UNKNOWN; no unsupported cave-history/low-elevation/access hypothesis. Torfajökulsaskja status UNKNOWN, not NAME_SUPPORTED by a differently named area. Brochure citation uses the Huts and Camping heading. Rauðaskál name/wording is attributed to Jonesy's primary-source reread, not the parent report's unnamed-location summary; no avalanche-registration claim retained. Hrafntinnusker's 1977 date concerns its first hut. These corrections do not open Track B or establish travel/access rights.

Ripley independently reopened the FÍ Landmannalaugar and Hrafntinnusker pages and confirmed advertised hut roles under the AÐSTAÐA headings. This supports the limited name/role outcome. Other A-source checks remain attributed to Jonesy/CC. No new coordinate or FB verification performed.

## Track B — BLOCKED (per G1, confirmed, not re-litigated)

No precise, confirmed private input path for the original FB research
points exists this version. Per the approved prompt, CC did not search for
`points.csv`, read any GPX, or query Drive. All ten are recorded as:

| FB-ID | Relation | Reference name | Method | Source | Uncertainty |
|---|---|---|---|---|---|
| FB-01 … FB-10 (all ten) | **UNKNOWN** | — | not attempted | — | Input path not available this version (G1/D4) — common blocker, not an individual determination |

No distance was computed, no coordinate was read, and no FB identifier was
invented or corrected. The spot-check this round's verification section
would otherwise run on one FB-to-place link is **not applicable** — nothing
was computed to check. This is recorded as **not run**, not as a passed
check.

## Track A — source registry

Per D2, the first two sources checked were overview/listing pages (to
start broader before individual pages), even though they turned out to
have limited per-hut detail.

| # | Publisher | Title/page | URL | Retrieved | Section/heading used |
|---|---|---|---|---|---|
| 1 | Ferðafélag Íslands (FÍ) | "Skálar FÍ og deilda" (category index) | https://www.fi.is/is/skalar/skalar-ferdafelags-islands | 2026-12-12 | "Um fjallaskála" |
| 2 | Ferðafélag Íslands | "Yfirlitskort skála" (hut overview map) | https://www.fi.is/is/skalar/yfirlitskort-skala | 2026-12-12 | intro text (page is largely dynamic/image content; no per-hut text found) |
| 3 | Ferðafélag Íslands | Hut page: Hrafntinnusker | https://www.fi.is/is/skalar/skalar-ferdafelags-islands/hrafntinnusker | 2026-12-12 | main body + "Upplýsingar" info list |
| 4 | Ferðafélag Íslands | Hut page: Álftavatn | https://www.fi.is/is/skalar/skalar-ferdafelags-islands/alftavatn | 2026-12-12 | main body + "Upplýsingar" info list |
| 5 | Ferðafélag Íslands | Hut page: Hvanngil | https://www.fi.is/is/skalar/skalar-ferdafelags-islands/hvanngil | 2026-12-12 | main body + "Upplýsingar" info list |
| 6 | Ferðafélag Íslands | Hut page: Landmannalaugar | https://www.fi.is/is/skalar/skalar-ferdafelags-islands/landmannalaugar | 2026-12-12 (re-verified same day, see "Verification") | main body + "NÆSTA NÁGRENNI" section |
| 7 | Umhverfisstofnun (UST) | Friðland að Fjallabaki — official visitor brochure (EN) | https://ust.is/library/Skrar/utgefid-efni/Baeklingar/ust_Fjallabak_b%C3%A6klingur_EN.pdf | 2026-12-12 | "Huts and Camping" section (no printed page number established in extraction); designation context (map-legend pages of this PDF were deliberately NOT read further — see "Coordinate-adjacent content not used" below) |

**Reused from already-approved, already-cited prior rounds (no new fetch,
no new budget used, per "varðveita eldri afhendingar"):**
- Rauðaskál's historical Safe Travel checkpoint mention — the parent report §5 refers to an unnamed location, not a name-specific citation. Jonesy directly reread the 2019 UST/LÍV minutes and confirmed the name. Primary source: https://ust.is/library/Skrar/Einstaklingar/Fridlyst-svaedi/Fridland-ad-fjallabaki/V%C3%A9lsle%C3%B0afer%C3%B0ir.pdf (2019-06-05; discussion of Rauðaskál/Safe Travel). This is Jonesy-attributed, not a new CC fetch.
- Torfajökulsaskja's relation to the 2021 plan's "Torfajökulssvæðið"
  section — cited in `docs/ai/tasks/ticket-484/fjallabak-rules/cc-report.md`.

**Search budget used:** 2 of 3 (one to locate the correct Álftavatn/Hvanngil
URL pattern; one covering Landmannahellir/Dalakofi/Rauðaskál/
Torfajökulsaskja together). **Source budget used:** 7 of 8.

### Coordinate-adjacent content not used

The UST brochure (#7) contains map pages whose text layer mixes a place
name with adjacent map-grid coordinate labels (degree/minute-style
numbers). One search hit landed inside that mixed content. Per D1, **no
digits from that area were read, copied, or used** — that specific match
was treated as inaccessible for citation purposes rather than opened
further to "clean up" the extraction. This is a deliberate, conservative
stop, not a tool failure.

## Proposal table (8 seed names, support levels vary — 0 or few fully
supported is an accepted outcome, not a shortfall)

| Name (SV-ID) | Role — name/role only, NOT usage/access | Source-backed fact | Research rationale (hypothesis, not measured microclimate) | Limitations / unconfirmed |
|---|---|---|---|---|
| **Landmannalaugar (SV-01)** | NAME_SUPPORTED: FÍ-operated hut + campsite | "Landmannalaugar eru hluti af Friðlandi að Fjallabaki" (source #6, re-verified) — part of the reserve itself, not just the wider research area. Elevation stated: 550 m (source #6). | Baseline low-elevation (~550 m) reference point within the reserve itself; useful as a comparison anchor against higher points. | Snowmobile usage, trailhead/unload role, and GPX/FB linkage are **not** established by this — hut confirmation only. |
| **Landmannahellir (SV-02)** | NAME_SUPPORTED: campsite and hiking hut, as described in the UST brochure | "The protected area has campsites in Landmannalaugar, Landmannahellir and Hrafntinnusker" and "There are also hiking huts in Landmannalaugar, Hrafntinnusker and Landmannahellir" (source #7, UST's own English brochure). | An additional named hut/campsite reference for investigation. Elevation UNKNOWN; no cave-history or access/unload inference supported by the cited brochure. | Operator (FÍ vs. another party) is **not** stated in what was read; elevation not found in a directly-cited source this round (left UNKNOWN rather than reused from an unrelated page). |
| **Hrafntinnusker (SV-03)** | NAME_SUPPORTED: FÍ-operated hut on the Laugavegur trail | "Skáli Ferðafélags Íslands í Hrafntinnuskeri stendur við Laugaveginn" (source #3). Elevation stated: 1100 m (source #3). Historical note: first hut built 1977; open ~25 June–16 Sept per the same page. | The highest of the confirmed points (1100 m vs ~550 m elsewhere) — a genuine elevation spread worth comparing for temperature/precipitation-phase differences; this is a hypothesis about research value, not a measured microclimate claim. | Walking access only (no road) per the same page — relevant to any future unload-point discussion, but this round makes no unload/access determination. |
| **Dalakofi (SV-04)** | **UNKNOWN / insufficiently sourced this round** | A web search surfaced a secondary reference to "Dalakofinn" as a hut name near Hrafntinnusker/Torfajökull, and a map index mention — neither was read from an opened primary source meeting this round's citation bar. | — | Deliberately not forced into the table with a weak citation; recorded as a gap, not a confirmed candidate. |
| **Torfajökulsaskja (SV-05)** | UNKNOWN for the seed name; broader "Torfajökulssvæðið" is context only, reused from the fjallabak-rules round | The 2021–2030 management plan's table of contents names a section "Torfajökulssvæðið" (Torfajökull area) as a feature within the reserve (prior round's citation). | Relevant as the caldera/volcanic-system context for the Fjallabak candidate cluster. | **Terminology gap, not resolved here:** "Torfajökulssvæðið" (the plan's section title) is not confirmed to be the same thing as "Torfajökulsaskja" (the seed's own name, specifically the caldera) — kept distinct, not merged. |
| **Álftavatn (SV-06)** | NAME_SUPPORTED: FÍ-operated hut, two buildings | "Við Álftavatn standa tvö sæluhús sem geta hýst samtals 72 ferðalanga" (source #4). Elevation stated: 550 m. Reachable by jeep in summer via "Fjallabaksleið syðri (F210)" per the same page. | Another ~550 m reference point, directly comparable to Landmannalaugar/Hvanngil at the same nominal elevation band — useful as a same-elevation, different-location comparison set. | F210 jeep access is a general statement about the road, not a confirmed unload point or current condition. |
| **Hvanngil (SV-07)** | NAME_SUPPORTED: FÍ-operated hut | "Skálinn í Hvanngili stendur við Laugaveginn" (source #5). Elevation stated: 550 m. | Same ~550 m comparison band as Landmannalaugar/Álftavatn. | Operator confirmation is indirect (page sits under FÍ's own hut section, lists FÍ as provider) rather than one single explicit "FÍ operates this hut" sentence — recorded as the weaker form of NAME_SUPPORTED, not upgraded. |
| **Rauðaskál (SV-08)** | Historically name-supported as a Safe Travel checkpoint for ski mountaineers (2019), NOT established as a current facility or hut | 2019 UST/LÍV minutes, Rauðaskál/Safe Travel discussion, directly reread by Jonesy: "check point fyrir fjallaskíðamenn". Parking/access improvement was discussed; implementation UNKNOWN, not proven unbuilt. | Different entity type than the other seven (a checkpoint/approach-adjacent point, not a hut) — relevant precisely because it is NOT a hut, a useful contrast for the "area/approach/unload/hut" role distinction the parent research asks for. | No elevation or hut status found for it in any source read so far; access/parking improvement was a 2019 discussion item, not confirmed built. |

**5 of 8 names (Landmannalaugar, Hrafntinnusker, Álftavatn, Hvanngil,
Landmannahellir) reach a reasonably well-supported NAME_SUPPORTED status
this round. Torfajökulsaskja remains UNKNOWN because its seed name was not established as equivalent to the broader section name. Rauðaskál has only a historical, Jonesy-checked checkpoint mention. Dalakofi does not clear this round's
citation bar and is left as an honest gap — 0 new candidates for it this
round, not a fabricated one.**

## Research-list proposal for a future weather-probe round

If/when the weather-probe blocker (steps 4–6 of the earlier `cc-report.md`
— no local `probe.py`, no key in CC's environment) is separately resolved,
the five NAME_SUPPORTED huts above (Landmannalaugar, Hrafntinnusker,
Álftavatn, Hvanngil, Landmannahellir) are a reasonable **research list**
candidate set for a first bounded test: they are officially named,
not assessed for present reachability. Four have source-reported elevations around 550–1100 m; Landmannahellir elevation remains UNKNOWN. **This is a proposal for research purposes, not an approved
vendor/site list** — none of them has a confirmed snowmobile-specific role,
unload point, or current access status. No coordinates are provided here;
obtaining them (and resolving whether `points.csv`/the original FB
identifiers can ever be tied to these names) remains Track B's job, still
blocked.

## DoD-delta

**Resolved this round:**
- 5 of the 8 Fjallabak-region seed names now carry a genuine, citable,
  source-backed name/role fact (not just "it's on a list"), with explicit
  limitations attached so the fact isn't overread as a usage or access
  confirmation.
- Dalakofi is now an explicit, honest gap instead of a silent absence.
- All ten FB-IDs are formally recorded as unmapped with one common,
  precise reason, rather than left ambiguous.

**Not resolved, not to be inferred from this round:**
- No seed entry's `entity_role`, `evidence_status`, or `confidence` in
  `research-seed.json` was changed — this report is additive context only.
- No candidate's relationship to Zone 1 / Zone 2/3 / outside the reserve
  was determined (unchanged from the fjallabak-rules round's own
  limitation).
- No snowmobile usage, trip type, or access/unload role was confirmed for
  any of the 8 names — hut existence and FÍ operatorship (where found) are
  not the same as confirmed recreational-snowmobile relevance.
- The weather probe remains unrun (0/16 calls, unchanged).
- **#484 overall remains PARTIAL. #507 is not authorized by this round.**

## Verification performed

- **Self-check (D3):** the Landmannalaugar "part of the reserve" claim was
  re-verified by reopening the same FÍ page a second time (not counted
  against the source budget, per "endurlestur sama skjals telst ekki ný
  eining") and confirming the exact wording, including the grammatical
  form actually used ("Friðlandi", not "Friðland"), which this report
  quotes as written.
- **FB spot-check:** not applicable — Track B was not run, so there is
  nothing to re-check against raw input; recorded as not-run rather than
  passed.
- No coordinate value, private raw row, or personal name was written into
  this report or any file in this directory. The one map-legend/coordinate
  text block encountered in source #7 was deliberately not read further
  (see "Coordinate-adjacent content not used").
- `git diff --check` passes. No app code, test, lint, or build is relevant
  to this documentation-only, read-only round.
- Own temporary text-extraction files (from `pdftotext`, used only for
  source #7) were written solely under this session's own scratch
  directory, confirmed path-by-path, and deleted with a literal,
  non-recursive delete at the end of this round.

## Scope confirmation

No app/backend change, no weather/API/key probing, no Drive access, no GPX
read, no private-folder search, no outreach, no new dependency, and no
Git/GitHub stage/commit/push/deploy action was taken in this round.
`research-seed.json` is unchanged. #484 remains PARTIAL; #507 remains
unauthorized. Next step is Jonesy's result-review and Ripley's final
assessment.
