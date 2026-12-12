# #484 — Research report: snowmobile area research seed v0.1 (read-only)

## Headline

### Result: **PARTIAL**

Not GO — the required weather-probe validation (steps 4–6 of the approved
prompt) could not be run at all this round: no local copy of the research
probe script and no provider credential in CC's own environment (see
"Access status" below). Not NO-GO either — nothing found here indicates the
research prototype is infeasible; GPX cross-checking, the Fjallabak boundary
review, and the existing 21-candidate research seed all remain usable and
were advanced this round. **This is a PARTIAL for the research prototype
only — it says nothing about driving safety, legal access, or production
readiness, and does not authorize #507.**

## 1. Access status (step 1)

| Item | Status | Detail |
|---|---|---|
| GitHub #484 / #507 | **Read** | Full issue bodies read via `gh issue view`; 0 comments on either. |
| Google Drive (Snowmobile folder, HANDOFF.md, research-report, open-items, gagnasamningur v0.1, 21-area Sheet) | **Not accessible to CC** | No Drive/Sheets connector or tool is available in this session (confirmed via tool search — none returned). Per the approved prompt's own note #6, this is reported precisely rather than retried in a loop; CC proceeded with what the repo and web allow instead. |
| `probe.py` / `points.csv` / `SHA256SUMS` | **Not found** | Searched the repo (`git`-tracked tree) and, since the approved prompt's step 1 asks for "a real copy" of these artifacts, a bounded local-filesystem check (Downloads, Documents, Desktop, this repo) — none of the three exist anywhere checked. **D1 applies: no new probe/framework was written.** |
| `Tread 2026-11-02 120311 (1).gpx` (the GPX named in #484) | **Found locally** | A local copy exists outside the repo. Size and SHA-256 match exactly between the two differently-named copies found (`... (1).gpx` and the un-suffixed original) — both **28,666,694 bytes**, matching the issue's stated "28,7 MB". No `SHA256SUMS` manifest was available to cross-check against the Drive original, so this confirms internal consistency (the two local copies agree with each other and with the stated size) but not independently against a Drive-side checksum. |
| The two handoff images (`8e4f3d65-...jpg`, `94f28874-...jpg`) | **Found locally** | Both present; viewed (see §3). Not copied into the repo. |
| `OPEN_METEO_API_KEY` | **Absent from CC's own shell environment** | Checked for presence only (`[ -n "$OPEN_METEO_API_KEY" ]`), never printed, no `.env*` file was read. **D2 applies**: this is "no key available to CC", not evidence the key doesn't exist in Vercel — it is simply not something CC's own process has. No `vercel env pull`, no reading of `.env*` contents, no public-host fallback was attempted (D2 requires a separate owner decision for that, not assumed here). |

**Net effect:** steps 1–3 and 7–9 of the approved prompt could proceed with
what was actually available (GitHub issue text, the local GPX/images, and
public web sources). Steps 4–6 (the weather-probe validation) are
**BLOCKED** for two independent reasons (D1 and D2 both apply), not one —
fixing only one of them (e.g. supplying a key) would still leave the other
(no probe script to run it with) unresolved, and vice versa.

## 2. DoD matrix against issue #484's own checklist

Status key: **DONE** (fresh verification this round) / **PRIOR** (already
established 8 Dec research, not re-run) / **PARTIAL** / **BLOCKED** /
**UNKNOWN**.

| #484 checklist item | Status | Note |
|---|---|---|
| Birtuskilyrði (light/glare conditions, distinct from general visibility) | **PRIOR, not re-pursued** | Lives in the inaccessible Drive research-report/open-items; the GitHub issue body itself already frames the question (sun/clear sky vs. flat light vs. "snjóblinda" terminology) but no new data source was identified or tested this round. |
| Snjófæri og hitasaga (snow condition + temperature history, travel day + 3–4 prior days) | **BLOCKED on weather-probe access** | See §4. The *question* (sub-96h window, day-warm/night-freeze vs. multi-day-warm-then-freeze-without-new-precip) is answerable in principle with hourly temperature + precipitation-type + elevation data; whether the currently reachable provider actually supplies it for these points was not tested this round. |
| Heimildir við ákvarðanatöku (Veðurstofan, Belgingur, precipitation forecasts, cameras, field reports) | **PARTIAL** | One of the two handoff images is itself a screenshot of `spakort.vedur.is` (Veðurstofan's own forecast-map tool), which corroborates the issue's claim that users already rely on it — but this is evidence of *use*, not evidence of *API access, republishing rights, or technical integration feasibility*, which remain unverified. |
| Breytileg aðkoma (variable drop-off points, Fjallabak) | **PRIOR, not re-pursued** | No new drop-off-point evidence found this round beyond the three approach candidates already in the issue text (Dómadalsafleggjari/Rauðaskál, Hrauneyjar/Sigalda, Gunnarsholt/Hella). All three remain **UNKNOWN/candidate**, not confirmed. |
| Fjallabak fyrst — drög að svæði/upphafs-/losunarstöðum | **PARTIAL** | See §3 (GPX) and §5 (boundary). No production draft was built (out of scope here); the GPX review gives *region-level* corroboration for which named areas real tracks actually visit. |
| Notkunarmynstur (fixed route vs. free area selection) | **PRIOR, not re-pursued** | Already framed in the issue; no new evidence gathered this round. |
| GPS-yfirferð (trip type, origin, trip date, verification status, publication rights) | **PARTIAL — new findings this round** | See §3. Aggregate-only review (no coordinates extracted or retained); found one likely **duplicate track pair** and one **corrupted-timestamp track**, both previously unflagged. Publication rights for the raw GPX were **not re-requested** here (already recorded as granted for *processing*, per the approved prompt's own note — processing consent is not publication consent, and no raw/derived GPS left this round's working context). |
| Heimildaskrá (verify each area name against LÍV/area clubs/protected-area authorities) | **NOT DONE** | Out of bounded scope this round beyond the one UST document read (§5); would expand into the "stór rannsókn" the approved prompt explicitly says to avoid growing. |
| Afmörkun (POINT/LINESTRING/POLYGON per entry) | **NOT DONE** | No schema/data file was produced or edited this round (research-only, no implementation). |
| Rekjanleiki (id/name/region/geometry_type/pin_represents/source/evidence/verification/confidence/last_verified_at) | **NOT DONE** | Same as above — this is a #507 data-modeling deliverable, not a #484 research-status item this round produced. |
| Réttindi og vernd (access rules, protection status, temporary closures, landowner permission, GPX publication rights) | **PARTIAL** | See §5. One 2019 consultation-stage document read in full; a later, dated 2021–2030 management plan and a 2025–27 action plan were located by title/URL but **not read** this round (named as the correct next source, not verified here). |
| Samráð (prepared, not sent, list for LÍV/area clubs) | **DONE (prepared, not sent)** | See §6. No outreach was made; sending requires separate owner authorization per the approved prompt. |
| Veðurmat (how to look at wind/gusts/visibility/cloud/temp history/precip/snow across points and elevations) | **PARTIAL** | Conceptually addressed in §4/§8; not tested against a live provider response this round (blocked, see §4). |
| Frumgerðarsýn (data contract + simple map-pin example, 5–10 sites) | **NOT DONE — explicitly out of scope** | The approved prompt reserves this for #507 after a GO/PARTIAL decision; no code or schema changes were made here. |
| 21-candidate research seed reconciliation against the Sheet | **BLOCKED** | No Sheet access (see §1). The GitHub issue's own "Upphafsgögn" table (21 names across Fjallabak/Miðhálendi/Norðurland/other) was used as the only available proxy for the research seed; it could not be cross-checked against the Sheet's own (unverified) content or row count. |

## 3. GPS review (step 3) — aggregate-only, no coordinates retained or written anywhere

The local GPX copy was parsed with a throwaway script (kept outside the repo,
in session scratch space; never read into or copied from any `.env`/secret
source) that computed **only aggregate, non-identifying statistics** —
point/track/segment counts, timestamps, elevation range, and a rough
cumulative track-length sum. **No latitude/longitude value was printed,
stored, or retained anywhere, including in this report.** This matches the
approved prompt's repo rule most conservatively: not just "no raw coordinates
in the repo" but no raw coordinates written to disk at all in this round.

- **55 tracks, 55 segments, ~200,900 points total** — the track count matches
  the issue's own "55 GPX-ferlum" description exactly, a useful independent
  corroboration that the local copy is the same data referred to there.
- **Elevation range across all points: roughly −20 m to +1,694 m** (avg.
  ~604 m) — plausible for Icelandic highland terrain; the low end is almost
  certainly a GPS elevation artifact on at least one track rather than a real
  below-sea-level point, flagged as a data-quality note, not corrected.
- **Timestamp quality:** one track (4,908 points) carries a device-default
  placeholder timestamp (`1989-12-31T00:00:00`) for both its first and last
  point, even though its own human-entered name states a real year —
  concretely confirming the issue's own warning that "móttökudagur skráar
  staðfestir ekki ferðadagsetningu" (a file's own recorded date does not
  confirm the real trip date): here the device clock and the human-entered
  label actively disagree, and the label should be preferred, flagged
  UNCERTAIN rather than asserted.
- **Likely duplicate pair:** two tracks share an identical point count and
  identical first/last timestamps down to the second, but different
  human-entered names — consistent with the same recording having been
  exported twice under two labels. This is exactly the
  "tímasetningum/tvítekningu" (timestamps/duplication) check step 3 asks
  for; flagged as a probable duplicate, not deduplicated (no data file
  exists yet to deduplicate).
- **One near-empty track** (19 points, no timestamps, generically named) —
  a plausible stray/test recording, candidate for exclusion rather than a
  real trip.
- **Fjallabak vs. Mýrdalsjökull (the issue's explicit "must not quietly
  merge" concern):** several multi-stop track names explicitly chain a
  Fjallabak-area leg with a separate Mýrdalsjökull leg in the same
  recording (e.g. a route whose name lists a Fjallabak hut, then a peak,
  then "Mýrdalsjök[ull]" last). One of the two handoff images (a GPS
  trip-tracking app's map view) independently shows the accumulated track
  lines forming two geographically separate clusters — one near a known
  Fjallabak access junction, a second, separate cluster near glacier-
  adjacent terrain to the southeast — supporting treating these as two
  distinct candidate regions, not one, matching the approved prompt's own
  instruction.
- The "ten existing research points" referenced in the approved prompt
  (step 3) were **not locatable** from anything CC could access this round
  (most likely they live in the Drive research-report/gagnasamningur, which
  CC cannot open) — marked **UNKNOWN/inaccessible**, not assumed absent.

None of the above required reading a single coordinate value into this
report, a file, or any output that leaves the working session.

## 4. Weather-probe validation (steps 4–6) — BLOCKED, 0 of ≤16 calls made

**Zero HTTP requests were made to any Open-Meteo host, keyed or public, in
this round.** Per D1+D2 (approved prompt, §"Sjálfgildi"):

- **D1** — no `probe.py` exists locally (see §1), so CC did not write a new
  probe/framework (explicitly prohibited). The one narrower allowance — a
  single bounded `curl`/`node` request reusing the prompt's own exact
  variables/limits — still requires a valid host+credential per D2, so it
  does not provide an independent path around the D2 block below.
- **D2** — no `OPEN_METEO_API_KEY` is present in CC's own shell
  environment (checked for presence only; never printed; no `.env*` file
  read). Per D2, the absence of a key is recorded as exactly that — "no key
  in environment" — and does **not** trigger a fallback to the public
  `api.open-meteo.com` host; that fallback requires a separate, explicit
  owner decision this round did not receive.

**Call budget used: 0 / 16** (0 probe requests, 0 point requests, 0 retries).
No 401/403/429 was encountered because no request was sent.

For context (not an authorization carried over to #484): this repository's
own `docs/ai/tasks/ticket-485/` work (a separate, earlier GitHub issue,
#485 — the Reykjavík–Vík route-weather research, unrelated to the
snowmobile area work here) shows an established, carefully-documented
pattern for a bounded, keyless public-host request when the owner
specifically authorized one for that issue. If the owner wants to unblock
steps 4–6 here, the two independent requirements are: (a) a locally
reachable copy of the actual research `probe.py` (or explicit instruction
to treat a from-scratch single bounded request, written fresh each time, as
sufficient), and (b) either a key reachable in CC's own environment, or a
specific decision to authorize one bounded public-host request (which would
then be labeled "public host, not customer-host" per D2, not counted as
verified against the keyed/production host).

## 5. Fjallabak boundary and official restrictions (step 7) — bounded

One primary source already named in issue #484 was read in full:
**Umhverfisstofnun / LÍV consultation minutes, dated 2019-06-05**
(`.../Fridland-ad-fjallabaki/Vélsleðaferðir.pdf`, retrieved 2026-12-12).
Confirmed: this is **meeting minutes from an early planning-stage
consultation**, not a current regulation — exactly as the issue's own
framing warned. Key points (all attributable to this one 2019 document,
not re-verified elsewhere):

- The most sensitive zones singled out for stricter motorized-traffic
  control are specifically the **geothermal/high-temperature areas**
  within the reserve, not the whole protected area uniformly.
- LÍV describes winter travel as mostly **route-based around the
  Torfajökull caldera rim**, with overnight stays concentrated at the
  reserve's edges rather than deep inside the most sensitive zone.
- Access is explicitly **snow-condition-gated, not calendar-gated** — the
  minutes record LÍV's own position that riders self-restrict when snow
  cover is "wet and thin," and explicitly caution against tying any traffic
  limitation to fixed dates, since snow onset varies (can start snowing in
  September some years).
- Regular (non-snowmobile) vehicles cannot reach the Torfajökull caldera
  area at all — the only vehicle track reaches a hut at its edge; terrain
  itself prevents further vehicle access.
- One location (referenced by name in the issue's own 21-candidate list)
  is already a **Safe Travel / Landsbjörg checkpoint** for avalanche
  safety registration, with a discussed (not confirmed built) parking/
  access improvement to reduce off-road driving at the approach.

**Current status (not read in full this round):** a web search located a
**dated, legally-grounded management and protection plan covering
2021–2030** (dated March 2021, citing Nature Conservation Act no. 60/2013,
art. 81) and a further **2025–27 action plan**, both on `ust.is`, which
necessarily supersede the 2019 consultation-stage minutes above. Their
specific current rule text was **not read** in this round (bounded effort,
per the approved prompt's own instruction not to let step 7 grow into a
full legal review) — their existence, titles and URLs are recorded here as
the correct next source to open before any #507 work relies on access
rules, not as content verified here.

Sources:
- https://ust.is/library/Skrar/Einstaklingar/Fridlyst-svaedi/Fridland-ad-fjallabaki/V%C3%A9lsle%C3%B0afer%C3%B0ir.pdf (read in full, 2019-06-05 minutes)
- https://ust.is/nattura/stjornunar-og-verndaraaetlanir/stjornunar-og-verndaraaetlanir-natturuverndarsvaeda/fridland-ad-fjallabaki (located, not opened)
- https://ust.is/library/Skrar/nattura/Fri%C3%B0land%20a%C3%B0%20Fjallabaki%20-%20A%C3%B0ger%C3%B0aa%C3%A6tlun%202025-27.pdf (located, not opened)

## 6. Pre-filled external-verification checklist (step 9) — prepared, NOT sent

No contact was made with LÍV, Jón, or any area club. The following is a
short draft checklist, ready for the owner to use or authorize sending, for
5–10 sub-areas/point roles within Fjallabak:

1. For each named candidate area/hut/junction: is it currently used as a
   genuine drop-off/staging point, a waypoint on a route, or neither?
2. For areas with a fixed drop-off point vs. one that shifts with snow
   cover (the three approach candidates already in issue #484): which
   applies, and roughly how far does the usable drop-off point move across
   a season?
3. Trip type at each point: planned-route travel, free/leisure area
   selection, or both?
4. Is the point still in current use, or historical/no-longer-used?
5. What, if anything, would the rider want shown about light/glare
   conditions that general visibility forecasts don't already capture?
6. For the two hard-pack ("harðfenni") hypotheses in issue #484: does
   either match local experience, and what time window (hours, not just
   days) would they consider meaningful for "daytime warmth" and
   "overnight freeze"?

## 7. Hard-pack ("harðfenni") hypothesis testability (step 8)

The two hypotheses are stated directly in issue #484's own body (not only
in the Drive handoff), so they were not treated as an inaccessible
heimild — Jonesy's note #5 concern (hypotheses living only in an
inaccessible Drive doc) does not apply here.

- **H1 — daytime warmth then overnight freeze:** conceptually testable
  with sub-daily (hourly) temperature history plus elevation, over a
  matter of hours, not days.
- **H2 — multi-day warmth then a freeze with no new precipitation:**
  additionally requires reliable **precipitation-type and amount** history
  over the preceding multi-day window, with "no precipitation," "no new
  snowfall," and "precipitation data missing" kept as three distinct
  states (per the issue's own explicit instruction) — the third must never
  be silently treated as the first.

**Whether the reachable provider actually supplies hourly temperature and
precipitation-type history at useful points, with reliable UNKNOWN/missing
handling, was not tested this round** — it is blocked on the same §4 access
gap. Testability is therefore **conceptually answerable, empirically
UNKNOWN** — not a new modeling/scoring rule, consistent with the approved
prompt's own instruction not to turn this into reconnaissance (reiknireglu/
scoring) work.

## 8. What stays explicitly unresolved

- Weather-probe access (steps 4–6) — **BLOCKED**, needs either a local
  `probe.py` copy or an owner decision on credential/public-host access.
- The 21-area Sheet's actual content/count — **BLOCKED**, no Drive/Sheets
  access from CC this round.
- The "ten existing research points" — **UNKNOWN/inaccessible** from CC's
  current tools.
- The current (2021–2030 / 2025–27) Fjallabak management-plan text — located
  but **not read** this round.
- 5–10 confirmed sites in the fully-verified sense the issue's DoD asks
  for — **not reached**; this remains a research-seed with candidates and
  regional corroboration, not a confirmed shortlist.
- Field/expert verification (LÍV, area clubs, Jón) — **not started**;
  §6's checklist is prepared only.

## 9. Re-run instructions

- The GPX aggregate script used in §3 is throwaway and was not kept; an
  equivalent few dozen lines (track/point/time/elevation aggregation via
  `xml.etree.ElementTree.iterparse`, printing only aggregate numbers, never
  per-point coordinates) can be reconstructed from this report's
  description if needed again.
- The UST PDF in §5 is publicly fetchable at the URL given there; this
  repo's `Read` tool parsed it directly (a generic web-fetch's own text
  extraction failed on this particular PDF's compressed stream — reading
  the saved PDF bytes directly succeeded instead).
- Re-running the weather-probe step requires resolving §4's two blockers
  first; nothing here depends on this round's own session state.

## 10. Scope confirmation

No app/UI/API implementation, no production data commit, no GPX/image/
coordinate copy into this repository, no outreach to LÍV/area clubs/Jón, no
Drive write, and no stage/commit/push/deploy/GitHub-closing action was
taken in this round. #507 remains unauthorized and was not started. Next
step is Jonesy's result-review and Ripley's final assessment; the owner
then decides #507's scope.
