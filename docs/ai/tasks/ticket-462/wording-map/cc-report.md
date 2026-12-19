# #462 wording map — CC report

Executed `docs/ai/tasks/ticket-462/wording-map/approved-prompt-v1.md` only. **Docs-only lot — no `src/`/`api/`/test/config file was changed.** No production translation, safety-message, voice-policy, numeric-threshold, scoring/ranking/recommendation, factor/event-classification, or duration-logic edit was made.

## Deliverable

`docs/ai/tasks/ticket-462/wording-map/wording-map.md` — the map itself (inventory, exact proposed IS/EN replacement pairs, duration/causality explanation, canonical-tone/own-assessment check, marketing alignment, approval boundary with explicit unresolved rows).

## Source paths checked (current repository, this round — not copied from #437 without recheck)

- `CLAUDE.md` (Wind Data/canonical-tone/own-assessment sections), `docs/ai/README.md`/`CURRENT.md`.
- `docs/ai/tasks/ticket-437/research-report.md`, `inventory.md`, `source-register.md`, `reference-cases.md`, `github-followups/wind-copy.md`, `github-followups/issue-462-linked.md` — reused as historical context; every conclusion carried into the new map was independently re-verified against current source (see corrections below), per the approved prompt's own instruction.
- `src/i18n/weatherVoice/safety.js`, `src/lib/weatherVoiceRules.js`, `src/lib/weatherVoiceEngine.js`, `src/hooks/useWeatherVoice.js`, `src/config/hazards.js`.
- `src/lib/hazardWindow.js`, `src/lib/routePlannerNarrative.js`, `src/components/routePlannerDetailsHelpers.js`, `src/components/RoutePlannerCard.jsx` (lines ~900-1000, the local `buildRouteNarrative`), `src/components/RoutePlannerDetailsModal.jsx`, `src/components/HazardSourceNote.jsx`, `src/i18n/translations.routePlanner.js`.
- `src/i18n/translations.landing.js`, `src/pages/Landing.jsx`, `src/pages/Brochure.jsx`, `src/pages/CampaignLandingPage.jsx`, `src/AppRoutes.jsx` (route registration).
- `src/components/ForecastTable.jsx` (wind column + caution computation), `src/lib/routeRisk.js`, `src/lib/scoring.js` (`windPenaltyPoints`), `src/hooks/useLeaderboardScores.js`, `src/lib/weatherFinderRanking.js`, `src/lib/comparisonUtils.js`, `src/i18n/translations.northernLights.js` (`nlHighWindNote`), `src/i18n/translations.common.js` (`icWindDelta`/`comparisonLessWind`).

## Corrections to the #437-era research found during this round (verify-before-copy, as instructed)

1. **Weather Voice's basis ambiguity (F-02) is now fixed for Weather Voice specifically.** `useWeatherVoice.js:182` passes `todayRow.windMaxDisplay` (raw provider daily max, #461) into the engine, not the old time-weighted/raw-ambiguous value — confirmed directly in current source and by the file's own #461-era comment. The map's §0 records this; the remaining, still-unfixed half of F-02 (the "Hvassviðri" Beaufort-term tension) is unaffected by this and is what §2.1/2.2 actually propose on.
2. **The main forecast-table wind column (old INV-A09) is also now raw**, not the ambiguous basis — `ForecastTable.jsx:554` uses `r.windMaxDisplay`. The SCORE TOOLTIP (a separate, smaller text) still describes the legacy weighted value, correctly labelled "scoring input, can be time-weighted" (`ForecastTable.jsx:412`) — the two are not conflated.
3. **`routeRisk.js`'s all-points-failed → fabricated `"LOW"` bug (old F-04/INV-M04) is fixed by #460**, independently of this ticket — `classifyRouteRisk` now returns `"UNKNOWN"` for incomplete coverage; confirmed directly in current source, which carries an explicit `#437 F-04` comment citing the old finding it closes.
4. **`landingAdvisorMoveExtra` is live, not orphaned** — a correction to B6's own stated premise. The approved prompt's binding clarification B6 said this key "has no component caller outside `translations.landing.js`" and asked CC to verify across `src/`, including non-component renderers, before accepting that premise. A repo-wide grep found `src/pages/Landing.jsx:73` (`tr("landingAdvisorMoveExtra")`, rendered as the "Move" demo card's risk text) — a real, routed page (`/iceland-camping-weather` via `AppRoutes.jsx`'s `LandingRoute`), distinct from `Brochure.jsx` (which genuinely has zero references, confirming B6's narrower claim about that one file). The map's §2.5/§5 propose the same replacement pair as the live in-app `stormyPeriod` tier (§2.4), not a "no change needed" row.
5. **B1's "doubled full stop" description is narrower than literally stated.** Constructing the exact rendered string (`` `${shownHazardWindowNarrative} á ${baseSite.name}.` `` with a narrative string that already ends in `.`) produces one trailing period, not two adjacent periods — e.g. `"A short passing storm is expected. á Base Camp."`. The map records this precisely (one period, the narrative's own mid-sentence period plus one new one at the very end, not literally `".."`) rather than restating the prompt's exact phrase unverified; the substantively important part of B1 (the hardcoded Icelandic "á" inside possibly-English text, and that the printed site name may not match whose hazard window is actually being described) is unaffected by this correction and is recorded as the real unresolved issue.

## Small verification results (executed, not merely read)

`docs/ai/tasks/ticket-462/wording-map/scratch/verification-script.mjs` (+ reused `extensionless-loader.mjs`, copied from ticket-461's own retained scratch tooling, not duplicated logic) — calls the REAL, unmodified `detectHazardWindow` and `evaluateWeatherVoice` directly against small synthetic hourly arrays. **12/12 `node:assert/strict` assertions passed, exit code 0** (`scratch/output.txt`, retained). Covered: wind-only (2h → `passingStorm`), gust-only (3h → `roughWeather`), **rain-only with zero wind/gust (6h → `stormyPeriod`)** — the live reproduction the whole §2.3/2.4 proposal rests on — mixed-cause (7h), the 3-5h upper edge, a null-timestamp sample inside an otherwise-continuous run (found to STITCH the surrounding hours into one longer apparent run rather than splitting it — a new, previously-undocumented finding, recorded in the map's §3), an all-non-numeric hourly series (coerced to calm/no-window), and `evaluateWeatherVoice`'s own opposite missing-data policy (`{show:false}` on a missing `windMax`, with a full-valid control case confirming the fixture itself is otherwise correctly shaped). No production file was imported for write access; the loader only resolves extensionless relative specifiers for this read-only script.

## Distinguishing source-verified / executed / proposed (per the approved prompt's own requirement)

- **Source-verified** (read directly, this round): every row in the map's §1 inventory table, the live/dead helper duplication (§1a), `safety.js`'s current text, `HazardSourceNote.jsx`'s current text, all five corrections above.
- **Executed** (ran real code): the duration/causality table in §3, built entirely from the retained scratch script's own output — no hand-computed claim stands in for execution where the approved prompt asked for it (B7).
- **Proposed** (CC's own text, not yet approved or implemented): every replacement pair in §2, and the two smallest-option suggestions for the B1/B2 unresolved rows in §6. None of these carries any claim of institutional, meteorological, or Veðurstofan endorsement — restated explicitly in the map's own closing paragraph, per the approved prompt's own prohibition on self-certifying.

## Unresolved facts (explicit, not silently dropped)

- **B1 (carrier sentence/attribution)**: left unresolved in the map as instructed — selection logic (which window, base's or candidate's, is actually shown) is out of this map's scope; only the smallest wording option and a larger separately-scoped alternative are offered, no code fix made.
- Whether the owner wants `icWindDelta`/`comparisonLessWind`'s raw-metric pattern addressed is explicitly flagged as out of THIS ticket's scope (belongs to #442) — not resolved, not silently expanded into.
- The retired share pages (#437 F-08) and the Open-Meteo keyed-host question (#437 F-01) were not re-verified this round — explicitly out of this map's required scope (safety wind messages, hazard-window narrative, directly related live landing examples only) — not reopened, not treated as resolved either.

## Scope discipline

No live weather/provider call, no secret/`.env` read, no new dependency, no `src/`/`api/`/test/config edit, no GitHub/Drive write, no commit/push/stage/deploy/stash/reset/restore/checkout/index/worktree mutation. Read-only Git inspection only (confirmed via the file reads above; no `git` write command was run). Both new files live entirely under `docs/ai/tasks/ticket-462/wording-map/`.

Next: Jonesy's `result-review.md` at `docs/ai/tasks/ticket-462/wording-map/result-review.md`, then Ripley's final assessment. The owner must separately accept the map (in whole, in part, or with edits) and resolve the B1 carrier-sentence choice before any implementation prompt is written — this round authorizes no production text change.
