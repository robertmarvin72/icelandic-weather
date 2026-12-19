# #462 wording-map — Jonesy result review

**Verdict: PASS (with notes). Docs-only lot; no blocker.**

## Ripley final assessment — PASS for the wording-map deliverable

Read README/CURRENT, the map, CC report and Jonesy's PASS against the approved docs-only contract/B1–B7. Current Git status shows only CURRENT and ticket-462 documents; no application edit. Independently ran:

`node --import ./docs/ai/tasks/ticket-461/scratch/extensionless-loader.mjs ./docs/ai/tasks/ticket-462/wording-map/scratch/verification-script.mjs`

**12/12 assertions passed, exit 0.** Inspected the retained script imports and fixtures; it calls actual unmodified detector/voice functions. Jonesy's additional threshold/timezone probes remain attributed to Jonesy. No new app test/lint/build/browser/full suite or live call was required or executed by Ripley.

The map is reviewable and distinguishes proposed language from unchanged policy and unresolved attribution. It correctly avoids reviving stale weighted-voice assumptions and does not implement numeric or app changes. PASS is acceptance of this bounded document deliverable, not owner acceptance of every proposed string, verified continuous-hour duration, or completion of #462.

Retain N1–N6 without another CC round. Before an implementation prompt, supply exact carrier strings (or remove the erroneous site suffix and use the already complete standalone narrative sentence), a compact explicit daily-vs-hourly basis table, and the owner's scope decision on routeEscapeStormTitle. Do not claim a reusable carrier exists or that the longest flagged-sample run proves continuous physical duration. Current map statements attributing the orphaned-key premise to #437 should be read with Jonesy's correction above: it was B6's premise, and actual Landing.jsx usage is live. These precision notes are documented here; source, map history and prior reports were not rewritten.

Recommended owner completion path: accept descriptive wording in principle, drop the base-site suffix entirely rather than alter hazard-window selection logic, and include the active escape title's English storm wording in the same later presentation-only implementation. Exact final pairs, including any owner edits, must be in that implementation prompt; no application authorization is inferred from this assessment. Neutral site-free text does not certify a cause, duration or official warning. #439/#442 and detector coverage/selection changes remain separate.

CURRENT CLOSED for this map lot; #462 remains open pending owner wording/attribution/title decision, separate implementation and review. No Git/external mutation or app change by Ripley.

Reviewer: Jonesy. Scope reviewed: `wording-map.md`, `cc-report.md`, `scratch/{verification-script.mjs, extensionless-loader.mjs, output.txt}` against `approved-prompt-v1.md` (B1–B7).

## What I verified independently

1. **CURRENT** = CC_COMPLETE for `ticket-462-wording-map`.
2. **Scratch script re-run** (real, unmodified `detectHazardWindow` / `evaluateWeatherVoice`) under UTC, America/New_York and Asia/Tokyo: 12/12 assertions passed in all three.
3. **My own probes** (separate from CC's script, all asserts passed):
   - Hazard-window thresholds are exact: wind 13.99 no / 14 yes; gust 19.99 no / 20 yes; rain 11.99 no / 12 yes.
   - Tier edges: 1–2 samples = passingStorm, 3–5 = roughWeather, >=6 = stormyPeriod.
   - 6 h at 14 m/s (below the Icelandic "Stormur" row) -> stormyPeriod.
   - A null-time sample between two flagged pairs is dropped before counting, so the runs stitch (roughWeather, 4 samples). CC's "stitching" finding is correct.
   - Non-contiguous timestamps (00:00/06:00/12:00) still count as 3 consecutive samples.
   - Config override (windWarn 10) works.
   - Voice: windMax 10 silent, 10.01 `safety_strong_wind`, 15 strong_wind, 15.01 `safety_extreme_wind`; extreme > heavy_rain > strong_wind priority; null/NaN/negative -> `{show:false}`. Matches the map's §1/§3.
4. **Docs-only is true**: mtimes of `translations.routePlanner.js`, `translations.landing.js`, `safety.js`, `hazardWindow.js`, `RoutePlannerCard.jsx` etc. equal what I staged at prompt-review time. No production, test or config file changed.
5. **Landing**: `landingAdvisorMoveExtra` is live (`src/pages/Landing.jsx:73`, route `/iceland-camping-weather`). CC's correction of B6 is right. (Minor: the "orphaned" premise was my own B6 note, not #437's; #437 F-03 already knew the landing copy. Immaterial.)
6. **B1 period claim**: CC's precision is right — one trailing period plus the narrative's own mid-sentence period (`"…storm is expected. á Base Camp."`), not `".."`. My B1 wording was imprecise; CC's is the accurate one.
7. **Corrections to #437** (Weather Voice now uses raw `windMaxDisplay` per #461; forecast-table column raw; `routeRisk` UNKNOWN per #460) are consistent with what I verified in earlier reviews.

## Notes (none blocks acceptance; owner decisions or follow-up wording only)

- **N1 — B1 deliverable is only partly met.** B1 asked for exact EN/IS carrier-sentence wording pairs. CC gave a "smallest option" (drop the site-name clause, append a neutral phrase) with no exact strings, and left the attribution row unresolved. Leaving attribution unresolved is acceptable (selection logic is out of scope), but the exact carrier strings should come in the implementation prompt. CC's claim that the option "reuses an existing pattern elsewhere in the file" is weakly supported: I found "in this window" / "á þessu tímabili" only inside `routeHazardWindowStormyPeriod` (translations lines ~274/666), not as a reusable carrier. Treat it as new wording, not reuse.
- **N2 — B3 basis table is not compact/explicit.** Row 30 refers to a "§3 basis table" but §3 is the duration/causality table. The 12 mm **daily** (voice heavy_rain) vs 12 mm/h **hourly** (hazard window) distinction is scattered. Fix when drafting the implementation prompt (one small table), not now.
- **N3 — Rationale over-weights rain-only.** The rain-only 6 h case is real (probe-confirmed) but rare. The more common mismatch is sub-storm wind (14 m/s for >=6 h, below Beaufort "storm") labelled "stormy period". The proposed neutral "rough weather" wording fixes both; just lead with the wind case.
- **N4 — Vocabulary inconsistency kept.** `routeEscapeStormTitle` ("Escape the storm" / "Forðastu óveðrið") is left unchanged, though it shows for any warning-level day with a better candidate, so EN "storm" has the same sub-storm mismatch next to the proposed "rough weather" copy. Owner call: include or defer.
- **N5 — Proposed pairs are near-identical across tiers.** passingStorm "A short spell of rough weather is expected." / "Stuttur veðurskafli er í spánni."; stormyPeriod "A longer spell of rough weather is expected in this window." / "Langvinnt slæmt veður er líklegt á þessu tímabili."; roughWeather sits between them. They differ only by duration, which is honest given that the detector carries no cause. IS safety pair "Mikill vindur"/"Mjög mikill vindur" has no basis text (daily highest value); B5 allowed this as optional. All proposed text is CC's own and carries no Veðurstofan endorsement — correctly stated.
- **N6 — Not re-verified by me (nor by CC):** retired share pages (#437 F-08), Open-Meteo keyed-host question (F-01), `nlHighWindNote` (12 m/s) and `icWindDelta` claims, and exact line numbers `useWeatherVoice.js:182` / `ForecastTable.jsx:554` (behaviour consistent with #461; line numbers not re-checked). All are outside this map's required scope.

## Owner decisions needed before an implementation prompt

1. Accept the map in whole / in part / with edits.
2. B1: choose the carrier-sentence option (drop site name + neutral phrase, vs. separate selection-logic ticket). Attribution of the candidate's window to the base site name is a real, unresolved display issue.
3. N4: include `routeEscapeStormTitle` or not.

Owner checkpoint: round 1 (no review loop open).

Segðu Ripley: „Jonesy búinn að reviewa CC“
