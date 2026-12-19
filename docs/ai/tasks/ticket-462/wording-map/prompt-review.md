# #462 — IS/EN orðalagsvörpun: afmörkuð skjalalota

## Ripley initial prompt — for Jonesy review

Owner approved preparation of an IS/EN wording map for #462, with no changes to thresholds, scoring or recommendations. This deliverable is a concise reviewable wording proposal grounded in CURRENT source, not application implementation. All proposed replacements require owner acceptance before a separate implementation prompt. Do not rewrite the #437 research or reopen completed #461/#516–518 work.

### Goal

Propose descriptive app-owned wording for ambiguous wind names and storm-period narratives in both languages. A rain-only trigger must not be described as a windstorm. Distinguish raw daily wind maxima, gusts, raw hourly events and weighted scoring inputs; do not imply Beaufort classification, official warnings, observed conditions or confirmed travel safety. Preserve cautious/serious voice intent and canonical recommendation tone.

### Read and inspect (no application edits)

- AGENTS.md, CLAUDE.md Wind Data/canonical tone/own-assessment contracts, docs/ai/README.md/CURRENT.md, GitHub #462 requirements as available in the connected source or retained #437 linked issue. Do not infer current priority from stale issue-body P1 labels.
- Reuse `docs/ai/tasks/ticket-437/research-report.md`, `inventory.md`, `reference-cases.md`, `github-followups/wind-copy.md` and `github-followups/issue-462-linked.md`. Treat old inventory line numbers/data paths as historical; verify current code before copying conclusions. No rerun of the full research, official Beaufort research, weather-provider calls or new external terminology study.
- #461 scope assessment, #516 current display contract, #517 raw-cautions result-review, #518 closure-assessment. These are completed boundaries, not authority to change their formulas. In particular Tjaldur now receives a raw display field, and planner daily raw cautions are separate from raw-hourly narrative detection.
- Current `src/i18n/weatherVoice/safety.js`, `src/lib/weatherVoiceEngine.js`, `weatherVoiceSafety.js`, `weatherVoiceRules.js`, `src/hooks/useWeatherVoice*` as actually present; trace actual value/condition/message selection and missing-data gates.
- Current `src/lib/hazardWindow.js`, `routePlannerNarrative.js`, relevant RoutePlannerCard/DetailsModal callers, HazardSourceNote and translations.routePlanner.js. Trace active rendering conditions and any keys invoked by getEscapeSuggestion; numeric narrative factors are not permission to change them.
- `src/i18n/translations.landing.js` and actual landing/Brochure callers of relevant static examples. Verify whether an example is live/hardcoded/demo; do not present illustrative copy as a computed current forecast. Search only relevant terms/keys and their callers; don't inventory every weather word on the site.

### Source-verified starting points to recheck

`safety_extreme_wind` currently says IS “Mjög hvassviðri…” / EN “Very strong winds…”, and `safety_strong_wind` says “Hvassviðri…” / “Strong winds…”. These are distinct serious/cautious selections, not a request to merge urgency levels. Their current numeric inputs must be traced; the old #437 claim that Tjaldur always reads weighted wind is stale after #461.

`detectHazardWindow` currently flags an hour from wind OR gust OR rain; defaults are 14/20/12, with configuration potentially overriding them. Returned types `passingStorm`, `roughWeather`, `stormyPeriod` depend on longest consecutive flagged sample count (<3, 3–5, >=6), not a wind-only meteorological storm definition. Missing timestamps/coverage are not validated into guaranteed continuous physical hours. The narrative helper maps type to translation strings. A generic descriptive phrase can cover all causes without adding cause detection or changing API/types. `landingAdvisorMoveExtra` contains a longer-storm-period example; `routeEscapeStorm*` also needs a bounded relevance check. Do not globally replace the word “storm”: thunderstorm weather codes and sourced road-condition text are separate.

### Deliverable: one wording map + short report

Create `docs/ai/tasks/ticket-462/wording-map/wording-map.md` with:

1. **Small current inventory**, limited to safety wind messages, hazard-window narrative/escape text and directly related live landing examples. For each item record stable key/message id, actual caller/surface, current IS and EN text, actual input quantity/unit/period, trigger/config source, and source evidence path/function. Explicitly distinguish numeric policy from text-selection policy. Do not guess a value basis from a field name.
2. **Exact proposed replacement pairs**, IS and EN, with one short rationale and before/after example per affected item. Prefer one recommended pair per item over a menu. Mark “keep unchanged” where current wording is already accurate. Keep message ids/condition keys/voice levels/type names stable; no production keys or code are changed in this lot.
3. **Duration/causality explanation.** Recommend generic bad-weather wording for the current combined hazard stream unless available existing evidence genuinely supports a more specific phrase. Rain-only must not become windstorm, “passing” must not promise future clearing from an internal type name alone, and a counted run must not claim verified meteorological duration beyond the data contract. Use existing time-window context rather than a new duration framework.
4. **Canonical tone and own assessment.** Keep serious/cautious distinction and the official-warning link as a request to check official sources, not a claim an official warning exists. Safety copy is never a punchline (#432); retain source distinction (#436). Escape/candidate wording must not claim a confirmed better place when the displayed tone is consider or unavailable. Record any already-correct behavior rather than expanding the task to fix it.
5. **Marketing alignment.** Show the corresponding exact proposal for active related static examples, or explain why an example needs no change. Retired share paths/catalogues are explicitly listed as excluded/historical if the existing inventory encounters them; no clean-up, regeneration or new share work.
6. **Approval boundary.** End with one concise list of keys proposed to change, keys intentionally unchanged, and factual limitations. This is the artifact the owner approves before implementation. No “approved” status for your own text and no claim of institutional/meteorological endorsement.

Write `cc-report.md` with the map path, source paths checked, small verification results and unresolved facts if any. Keep the map and report short; no duplicate full research dossier, automation framework or extra generated presentation.

### Proportional verification

- Reuse pure existing functions and small synthetic fixtures to confirm the text path for wind-only, gust-only, rain-only, mixed and shorter/longer hazard sequences. Include around 3 and 6 samples, configured thresholds if relevant, and describe what the count actually measures. Confirm detection outputs do not identify a wind-only cause if that information is absent.
- Verify safety serious/cautious input and selection through existing code/tests; raw daily vs weighted/night/day basis must be current. Demonstrate at least one honest missing-data case without inventing calm, and record unavailable planner state as a retained boundary rather than a new narrative result.
- A tiny retained local scratch script or a targeted existing pure test command is enough if needed to prove these facts. Assertions must verify actual behavior; do not edit application tests merely to make a docs proposal runnable. Keep source-inspected vs executed vs proposed clearly distinct.
- No app changes means no build/lint/browser/full-suite requirement. Do not make live calls or start the owner's dev server. Full-valid score/recommendation invariance is established here by leaving production source/config unchanged, not by claiming an unrun test suite.

### Scope / STOP

Docs only under `docs/ai/tasks/ticket-462/wording-map/`, plus required CURRENT transitions. No production translation/safety-message edits, condition selection, voice policy, numeric thresholds, scoring/ranking/recommendations, factors/event classification, duration logic, provider/cache, dependencies, entitlement/payment, #439/#442 work, share regeneration, GitHub/Drive writes or secret/.env reads. No commit/push/stage/deploy/stash/reset/restore/checkout/index/worktree mutations. Read-only Git is allowed.

If honest replacement requires new trigger/cause extraction or another policy, do not implement it. Prefer truthful generic language; if that cannot satisfy the specific surface, mark the exact row unresolved and give the smallest owner choice. Optional polish or a wish to research official wind categories is not a blocker. Do not silently broaden the map to every mention of weather.

### Workflow

Jonesy reviews this initial prompt and appends APPROVED/REVISE; no implementation. After approval Ripley creates `wording-map/approved-prompt-v1.md` and sets CURRENT READY_FOR_CC. On owner's Prompt approved, CC verifies pointer, sets CC_IN_PROGRESS, performs this docs-only lot, writes `wording-map/cc-report.md` and sets CC_COMPLETE with report path. Jonesy result goes to `wording-map/result-review.md`, then Ripley final assessment. Owner subsequently accepts/revises the wording map before any separate translation implementation prompt. No automatic app changes or #462 closure.


---

## Jonesy review v1 — 2026-12-19

**Verdict: APPROVED**, with the binding clarifications B1–B7 below folded into the approved prompt. They are all docs-only facts the map must record; none adds scope, code, tests or a second review round. Where a clarification finds something that cannot be fixed by wording alone, the map marks the row "unresolved" with the smallest owner choice, exactly as the prompt's STOP rule already says.

### Source claims I verified (current code)

- `safety_extreme_wind` / `safety_strong_wind` texts are as quoted ("Mjög hvassviðri…"/"Very strong winds…", "Hvassviðri…"/"Strong winds…"), voice levels serious/cautious, and the extreme text already says "Check official weather warnings" (a request, not a claim). Selection: `evaluateWeatherVoice` -> `extreme_wind` when `windMax > 15`, `strong_wind` when `windMax > 10` (`weatherVoiceRules.js`: `WIND_EXTREME_MS`, `WIND_STRONG_MS`). The input is `todayRow.windMaxDisplay` (raw provider DAILY maximum, validated finite >=0 or null; `useWeatherVoice.js`); a null/invalid value makes the engine return `{show:false}` (silence, never calm). So the #437 "Tjaldur reads weighted wind" claim is indeed stale.
- `detectHazardWindow` flags an HOURLY sample when `wind >= 14 || gust >= 20 || rain >= 12` (defaults; the planner passes no config). The returned type depends only on the longest run of flagged array samples (<3, 3–5, >=6) and carries no cause. Missing/non-numeric wind, gust or rain are coerced to 0 (calm) in `toHourItems`; samples with a null/unparseable time are dropped BEFORE the run loop, so a missing-time hour does not break a run; the count is therefore "flagged samples in array order", not verified continuous hours.
- The three narrative keys exist as quoted: EN "A short passing storm is expected." / "Rough weather may persist for several hours." / "A longer stormy period is expected in this window."; IS "Stuttur veðurskafli gæti gengið yfir." / "Slæmt veður gæti staðið yfir í nokkrar klukkustundir." / "Lengra stormaskeið er líklegt á þessu tímabili."

### Binding clarifications (map must cover; please fold into approved-prompt-v1.md)

**B1 — carrier sentence and attribution (live issue, not in the prompt).** `RoutePlannerCard.jsx` builds its OWN local `buildRouteNarrative` and composes the hazard line as `` `${shownHazardWindowNarrative} á ${baseSite.name}.` `` — a hard-coded Icelandic "á" (so the EN UI shows e.g. "A short passing storm is expected. á <Site>."), a doubled full stop, and the IS/EN narrative strings already end with a period. Also `shownHazardWindowNarrative = bestHazardWindowNarrative || baseHazardWindowNarrative`: when the best CANDIDATE has a hazard window it is the candidate's window that is printed, followed by the BASE site's name. The map must record this exact composition (surface, condition, current rendered EN/IS strings) and propose carrier wording as exact pairs. Which window is shown is selection logic and is out of scope: mark the attribution row "unresolved: owner choice" with the smallest option (neutral wording that names no site, e.g. "…in this period", vs. a later separate prompt that selects the right window), do not fix it here.

**B2 — two live helpers plus a dead twin.** The same three keys are read by `routePlannerNarrative.getHazardWindowNarrative` (RoutePlannerCard) and by `routePlannerDetailsHelpers.getHazardWindowNarrative` (RoutePlannerDetailsModal) which also carries ENGLISH string-literal fallbacks that duplicate the copy. `routePlannerNarrative.js` additionally exports a `buildRouteNarrative` with hard-coded Icelandic strings that nothing imports (the live one is local to the card and uses `routeNarrative*` keys). The map lists all of these as callers/evidence, marks the dead export as excluded/historical, and notes that any later implementation must update the literal fallbacks together with the keys.

**B3 — a basis table before any wording.** Numbers are reused with different meanings: the voice rule `heavy_rain` uses `RAIN_HEAVY_MM = HAZARDS_V1.rainWarn = 12` as a DAILY sum with liquid-weather evidence, `strong_wind`/`extreme_wind` use a daily raw maximum with a strict `>` at 10/15 m/s (no gust), `detectHazardWindow` uses the same 14/20/12 as HOURLY values (12 mm per hour) with `>=`, and the planner's per-day warnings/rough-weather window are a separate daily mechanism (#517). One compact table of "quantity / unit / period / comparator / source" per surface is required before the replacement pairs; wording must not imply one shared "storm threshold".

**B4 — IS/EN asymmetry and the "passing" promise.** IS already says "veðurskafli … gæti gengið yfir" for the short case while EN says "storm … is expected"; IS "stormaskeið" and EN "stormy period" both lean on "storm" for a wind-OR-gust-OR-rain trigger. The map should treat the IS/EN pair per item, keep the three type names and keys unchanged, and avoid any phrasing that predicts clearing or a verified duration (the count is flagged samples, per above).

**B5 — "hvassviðri" is a named term.** In Icelandic usage "hvassviðri"/"allhvass vindur"/"stormur" etc. also name steps of the national wind scale, whose m/s ranges differ from this app's 10 and 15 m/s daily-max triggers. Use the already-collected #437 findings; do not start new scale research, but the map must not replace one scale-like noun with another and should prefer descriptive wording ("strong/very strong wind forecast", gust vs sustained as the data allows) plus an honest basis ("daily highest wind speed forecast"). Keep the serious/cautious distinction and the "check official warnings" request unchanged in meaning.

**B6 — landing example.** In the files I could inspect, `landingAdvisorMoveExtra` (EN "A longer storm period is likely on Route 1 toward Laugardalur." / IS "Lengra stormaskeið er líklegt á Þjóðvegi 1 til Laugardal.") has no component caller outside `translations.landing.js` and `Brochure.jsx` has no `landingAdvisor*` reference. CC must trace actual callers across `src/` (including any non-component landing renderer); if none, record it as an orphaned/inactive key (map row "no change needed / historical") rather than proposing a live-copy change. If it is live it is a hard-coded illustrative example and must be labelled as such.

**B7 — verification stays tiny.** Use `detectHazardWindow` and `evaluateWeatherVoice` directly with small synthetic arrays (wind-only, gust-only, rain-only, mixed; 2/3/5/6/7 flagged samples; one case with a null-time sample inside a run; one all-missing-value case showing coerced calm in the hourly detector versus `{show:false}` in the voice engine). A scratch script under `wording-map/` or `/tmp`-style local scratch is enough; do not add it to `src/**/*.test.js`.

### Non-blocking notes

- `routeEscapeStorm*` ("Escape the storm"/"Forðastu óveðrið") is shown only when tone is move/consider, the base has a warning-level day, the candidate has a lower warning rank and the delta qualifies, so "storm" there comes from daily warnings (wind/gust/rain), not from `detectHazardWindow`; the map should say so and keep the "confirmed better place" caution for tone `consider`.
- `routeRoughWeatherWindow*`, `routeHazardBlocker*` and `routeWindCautionBasisDistinction` render next to the narrative; list them as adjacent, "keep unchanged" unless a conflict with the new vocabulary is found, so the map stays consistent without widening.
- The unavailable planner state (#518A) is a retained boundary: record it, add no narrative.

### Owner checkpoint
Prompt review round 1. No further prompt round expected.

Segðu Ripley: „Jonesy búinn að reviewa prompt“
