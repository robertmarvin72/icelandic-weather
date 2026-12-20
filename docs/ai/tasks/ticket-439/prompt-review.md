# #439 — „Hvað þýðir matið?“ / “What does the assessment mean?”

## Ripley initial prompt — for Jonesy review

Owner approved preparing a bounded explanation of CURRENT implementation, with no scoring, threshold or recommendation changes. Deliver the smallest usable IS/EN disclosure reachable from the assessment. Prefer extending the existing ScoreExplanation and reusing that explanation near planner assessment over a new page/modal or framework. This is prompt-review material only, not CC execution authorization.

### Read-only verification before implementation

Read AGENTS.md, CLAUDE.md (scoring/wind data/canonical tone/forecast gating), docs/ai/README.md/CURRENT.md, issue #439 and retained #437 inventory/research relevant to assessment terms. Reuse #461 scope assessment, #516 contract, #517 raw cautions, #518 closure-assessment and #462 closure-assessment; do not reopen their implementations or repeat the research.

Trace actual `ScoreExplanation.jsx` -> `ForecastTable.jsx`, actual planner/card/modal summary and accessible entrypoints, `scoring.js`, `forecastNormalize.js`, `relocationEngine.js`, `relocationService.js`, `useRoutePlanner.js`, active config/call-site overrides, `routeRisk.js`, relevant translations and campsite shelter metadata. Follow actual caller inputs, not names or dead helper exports. No secret/env read, provider requests or large dataset inventory. Inspect representative existing site fields only if necessary to establish source/scale; do not assert provenance from field names alone.

Ripley source-checked: ScoreExplanation is already a native details below ForecastTable, with embedded IS/EN fallback prose and dynamically built heading keys; some text still says a final score is ALWAYS 0–10 despite #518 unavailable scores. `pointsToClass` currently uses >=9 Best, >=7 Good, >=4 Ok, >=1 Fair, else Bad. `requiredDeltaForDistance` currently gives 0.5 up to25km,1.5 up to75km,3 up to150km,5 above, but its use/comparators and other minDelta rules MUST be traced before explaining 0.5. `normalizeShelter` treats finite numbers as a 0–10 scale and missing as internal0; that does NOT prove no shelter on the ground, source quality, directional accuracy, or whether every caller supplies shelter.

### Minimum working UI

1. Provide one compact disclosure titled IS **“Hvað þýðir matið?”**, EN **“What does the assessment mean?”**, closed by default. Keep the existing table entrypoint; make the same explanation reachable from the existing planner assessment/details context as well, using a minimal local reuse of the existing component (or a normal anchor to that same content if source wiring makes that genuinely simpler). No new route, modal, settings panel or always-open dashboard. Do not expose gated destination identities through explanations.
2. Use stable IS/EN translation keys for all visible prose, headings and controls; replace this component's embedded/dynamic-language copy only as necessary. Support real translation function behavior (including unknown-key-as-key), so raw keys do not leak into UI. Avoid unrelated global i18n cleanup. Preserve native details keyboard activation, focus behavior, semantic headings and dark-mode/mobile readability.
3. Keep first view short: plain overview plus a few labeled paragraphs/bullets inside the disclosure. Explain practical meaning before numbers. More detailed thresholds, if needed, belong inside the disclosure, not in new default controls. Do not put code paths/keys or long formulas in product copy. Record traceability in cc-report instead.

### Required explanatory content — current facts, not new policy

4. **What the score is:** the app's comparative camping-comfort assessment based on forecast temperature, wind/gust, precipitation and season, with other adjustments only where actually supplied/applied. Daily displayed score0–10 is not wind speed, probability, official warning or safety certification. Distinguish displayed capped score from raw score used in planner comparisons, and a multi-day total/weighted aggregate from a single day's0–10. Explain that unavailable score is “—”, not zero/bad weather, and do not claim one policy covers every app data path.
5. **Classes and weather quantities:** accurately explain the active day classes (and boundaries if listed), their translated labels and that raw daily wind/gust display can differ from time-weighted scoring input. Keep units/periods distinct. A good score can coexist with raw-high caution or blocked travel; neither is an official warning. Do not call weighted values measured mean wind. Do not relabel route risk as campsite comfort.
6. **Minimum improvement and distance:** explain what a difference in POINTS means, not0.5m/s,0.5°C or a50% safety improvement. Trace how `requiredDeltaForDistance` is actually used, raw vs capped input, aggregation/window, comparison operators, active minDelta overrides and stronger blockers before writing prose. The0.5 figure must be contextual, not a universal move trigger. A small synthetic pair is enough to illustrate a points difference, explicitly illustrative; do not promise a move just because that arithmetic passes one check. Mention nearby distance context and that straight-line site distance is not verified driving distance/ETA where applicable. Do not import #442's new comparison layout or rewrite CTA logic.
7. **Shelter:** separate supplied site shelter input/bonus from raw wind, route risk and measured shelter. Explain only the actual use in each caller; do not say every score includes shelter if table/leaderboard paths omit it. Missing internal shelter input0 is not a measured unsheltered campsite. Describe provenance/directional accuracy only when current retained metadata proves it; otherwise say it is not verified. Do not invent terrain analysis, wind-direction shelter, vehicle-specific thresholds or adjust the bonus. Do not print a site-specific shelter rating when unavailable or unentitled.
8. **Own assessment, advice and vehicle context:** preserve HazardSourceNote/official warning link and #462 descriptive terminology. “Stay/move/consider” is a decision aid; unknown route data is not LOW, neutral unavailable base is not stay, and no recommendation is a travel safety guarantee. One short practical statement may say tent/caravan/RV needs differ and the app does not provide a verified vehicle-specific safety assessment. No vehicle-risk model or unsourced vehicle wind limits. Do not assert new snow/road access competence.

### Scope boundaries

Only existing explanation UI, minimal table/planner wiring, relevant IS/EN keys and focused tests may change. No scoring functions, rounding, weights, formula/threshold/config, aggregation, numeric display values, recommendation/candidate selection, wind/rain source or missing-data policy, entitlements, analytics, providers/cache/dependencies, Route Weather/Fjallabak, #442 visuals, retired share cleanup or broad marketing rewrite. Do not “fix” source/code inconsistencies while explaining them: write accurate conditional prose and report real gaps. No new source-of-truth configuration layer just to render explanatory thresholds.

### Focused verification and report

- Before editing, establish the above real code/data flow and choose the existing disclosure entrypoint reuse. If actual behavior conflicts with a general wording assumption, narrow the explanation to verified facts; only STOP for a concrete missing decision that prevents truthful requested content. No full audit/new report phase before the small UI change.
- Tests must use real IS/EN translations: disclosure reachable from table and planner context, closed initially, opens/closes by keyboard, correct translated content with no keys/English leakage. Native DOM tests plus one real mocked-browser check on EN desktop and IS phone suffice; no custom accessibility framework.
- Pin content claims to current actual behavior with a few meaningful pure-function/source-derived fixtures: class boundary controls, an illustrative0.5 difference in its true decision context without treating it as sufficient, raw/capped distinction and shelter missing vs supplied where the actual callers differ. Reuse existing engine/scoring tests and retained evidence, not a copied shadow engine or exhaustive suite. Verify no new calculation is introduced for this disclosure.
- Keep existing valid/unavailable table/planner/canonical-tone tests passing. In browser verify readable nonoverflowing explanation, keyboard activation and return to assessment, correct source note, and no Free destination leak. Do not create an unfiltered network-dependent suite run. Target relevant explanation/table/planner tests, lint touched files and build once; no live weather or provider sampling.
- Write cc-report.md with changed files/entrypoints, exact IS/EN copy, a compact content-claim -> current function/caller/config evidence table (particularly0.5/shelter), any retained limits, actual test/lint/build/browser results and attributed/unrun checks. Short before/after examples suffice; no release dossier or new research literature.

### STOP and workflow

If correct explanation requires changing numeric behavior, adding unsupported data/provenance or a broader product policy, stop and identify the smallest owner choice before doing it. Optional polish is not a blocker. No .env/secrets, external writes, Git stage/commit/push/deploy/stash/reset/checkout/restore/index/worktree mutations. Read-only Git/local scratch allowed; preserve owner work.

Jonesy reviews only and appends APPROVED/REVISE here. After approval Ripley creates approved-prompt-v1.md and sets CURRENT READY_FOR_CC. Owner Prompt approved -> CC verifies pointer, sets CC_IN_PROGRESS, implements approved scope only, writes docs/ai/tasks/ticket-439/cc-report.md and sets CC_COMPLETE with report path. Jonesy result: docs/ai/tasks/ticket-439/result-review.md, then Ripley final assessment. No automatic issue closure, extra product work or indefinite review loop.


---

# Jonesy review v1

**Verdict: APPROVED** with binding clarifications C1–C7. The scope is a text/disclosure lot, no numeric change is needed, and the plan (extend `ScoreExplanation`, reuse it in the planner) is realistic. The clarifications correct or sharpen facts the prompt left open; I verified each against current source (read-only).

## Verified against current source

- `ScoreExplanation.jsx` is a native `<details>`, used once at `ForecastTable.jsx:609`. Only the title, intro, "final" heading/text and outro go through `t(key)`; the three bullet paragraphs and bullet headings come from embedded `lang` copy. With the real `useT`, an unknown key returns the key itself, so any new key missing in one language leaks. Three ForecastTable tests mock `ScoreExplanation`; there is no existing test of the component itself.
- Current stale copy: "always 0–10" (EN+IS embedded and in `translations.common.js`), and brand inconsistency (EN intro says "Chase the Weather", IS says "Eltum Veðrið", embedded EN says "CampCast").
- `pointsToClass`: `>=9` Best, `>=7` Good, `>=4` Ok, `>=1` Fair, else Bad — matches the prompt.
- `requiredDeltaForDistance` (private, not exported): non-finite/<=0 → 0.5; <=25 → 0.5; <=75 → 1.5; <=150 → 3; else 5 — matches.
- `RoutePlannerCard` already receives `t` and `lang`, so reusing the component there needs no new plumbing.

## Binding clarifications

**C1 — Three different "shelter" things; the prompt names two.** (a) Planner scoring: `pickSiteShelter(site)` reads `site.shelter` / `shelterScore` / `shelter_rating`, clamps to 0–10, **missing → 0**, and feeds `computeShelterBonus` (a bonus that depends on wind severity and season; `normalizeShelter` finite number /10). (b) The forecast **table** score is `scoreSiteDay(row)` from `useForecast.js` with no shelter on the row, so it gets **no** shelter bonus. (c) A separate Pro-gated **"Shelter index"** (0–100, `getWeeklyShelterScore`, from forecast wind speed and direction stability; `App.jsx` passes it only when `isFeatureAvailable("shelterIndex")`) is not part of any score. The disclosure must not blur these: say the planner may include a shelter input only where a site supplies one, the table does not, and the Shelter index is a forecast-based side indicator. The planner details modal also prints a per-day shelter value and bonus, so keep consistent with it. I did not verify that any real site record carries a shelter field (data comes from the campsites API); CC must say "not verified" rather than assert provenance, exactly as the prompt already requires.

**C2 — Where 0.5 (and the other bands) actually apply.** Trace is: `deltaVsBase` = weighted average (weightDecay 0.85) of **raw, uncapped** `pointsRaw` for the candidate window minus the base's. In `decideCandidate`: `worseDays > betterDays` → stay; all days "same" → stay; **hazard-improved branch bypasses `requiredDelta`** (move needs `betterDays >= 2` and a positive delta, else consider); otherwise `deltaVsBase < requiredDelta` (strict `<`, so equal passes) → stay; then move needs `betterDays >= 2`, consider `betterDays > worseDays`; high-hazard, bad-score-day and rough-weather-window blockers then downgrade. A day counts as better/worse only when its per-day difference exceeds **0.75 points** (capped points, raw when scores are equal or pinned at 0/10) — so 0.5 is a minimum on the window average, not a per-day improvement. `RoutePlannerCard.getEscapeSuggestion` applies its own `delta >= requiredDelta` plus warning-rank gates. `minDeltaToMove`/`minDeltaToConsider` exist in config but I found no caller override and only a radius-escalation use of the latter; CC must re-confirm and describe only what is used. Product copy stays qualitative ("a small difference in points may not be enough; distance raises the bar"), optionally with the four bands if CC pins them by test. Pin tests through the exported `decideCandidate` (and `pointsToClass`); do **not** export or change `requiredDeltaForDistance` just for tests. The details modal already shows `requiredDelta` for Pro users; copy must agree with that label.

**C3 — Translation mechanics.** Move all visible prose (including bullet text and headings) to stable IS/EN keys; no embedded `lang` copy left for replaced content. Add an EN/IS key-parity test for every new key, and a test that renders with the real `t` in both languages and asserts no raw key text (`scoreExplanation…`) appears. Replace the stale keys' text (`scoreExplanationIntro`, `FinalText` "always 0–10") or remove unused ones; do not use a brand name in new copy.

**C4 — Placement and existing tests.** Keep the one component; add it in the planner where Free and Pro both see the assessment (not inside gated destination content). A `<details>` body is in the DOM even when closed, so existing tests that assert the absence of decision/caution phrases (canonical-tone, caution, unavailable-state tests) may start matching disclosure text. Fix by scoping those queries to the relevant element, never by weakening assertions, and prefer disclosure wording that does not repeat the exact verdict labels ("Stay put" etc.).

**C5 — Length cap.** At most about six labeled blocks and roughly 250–300 words per language inside the disclosure, closed by default. Class boundaries may be listed in one short line (>=9 / >=7 / >=4 / >=1, inclusive lower bound). If the eight required topics do not fit, merge, don't add a second disclosure.

**C6 — Totals differ by surface.** The table's displayed total is the **sum** of displayed day points (null → "—" if any day is withheld, `ForecastTable.jsx` ~114–119), not a 0–10 average. The planner's window total is a weighted average (with a worst-day guardrail on the clamped total), and decisions use the raw average. State each in one sentence without calling any total "0–10".

**C7 — Browser check.** The old `weather-voice-ticket-461` spec is red because of the #518A neutral state (reported in #462). Use a multi-day, complete mocked fixture (or a new small spec) for the EN desktop + IS phone check, with unmocked `/api/*` blocked. Do not report that old spec as evidence.

## Non-blocking notes

- Prose that says "tent/caravan/RV needs differ" is fine as one short sentence; no vehicle limits.
- Item 5's "do not call weighted values measured mean wind" is consistent with #461/#516; keep.
- The IS/EN copy is CC's own wording and must not claim Veðurstofan endorsement.

Owner checkpoint: prompt review round 1.

Segðu Ripley: „Jonesy búinn að reviewa prompt“

## Ripley correction prompt — result R1/R2, for Jonesy review

Jonesy result review round1 is REVISE for two concrete copy inaccuracies; preserve the rest of the accepted implementation and original approved-prompt-v1.md. This is the smallest correction within the owner's original truthful-explanation scope, not new scoring work. No execution from this review file; after approval Ripley issues approved-prompt-v2.md. No third-round checkpoint is reached by this second result round.

### Exact corrections only

1. **R1 — distance exception:** In both languages qualify the distance paragraph with the current hazard-improved bypass. Keep existing context, add immediately after the distance-bar sentence:
   - EN: “When your current site has weather cautions the other site avoids, a smaller gain can be enough, even farther away.”
   - IS: “Ef aðgátarmerkingar vegna veðurs eru á núverandi stað en ekki hinum getur minni stigamunur dugað, jafnvel þótt hinn staðurinn sé fjær.”
   Use “aðgátarmerkingar” rather than “veðurviðvaranir” so this cannot be mistaken for an official warning. Match the EN last-resort fallback in ScoreExplanation.jsx to the revised EN translation. Do not change requiredDelta/distance/hazard-improved logic or add a numeric threshold to product prose.
2. **R2 — forecast, not measurement:** In scoreExplanationClassesBody replace EN “today's measured maximum” with “today's forecast maximum”; replace IS “mældur hámarksvindur dagsins” with “spáður hámarksvindur dagsins”. Match the component's EN fallback. Keep the raw-vs-weighted explanation otherwise intact.
3. Add one focused real `decideCandidate` regression test in relocationEngine.distanceMinDelta.test.js: base carries warn-level weather cautions on both days, candidate avoids them, two better days, distance200km, deltaVsBase0.1 (< requiredDelta5) yields hazardImproved and move. Use current real warning shape/config, no stubbed engine or invented policy. Pair with the same fixture without the avoided cautions yielding stay to demonstrate the exact conditional. Document that these are direct pure-decision inputs, not proof that arbitrary aggregate/daily values coexist in a real forecast. Retain existing valid tests and no exported private helper.
4. Update only affected content pins if necessary, and the report's claim/evidence table so distance is explicitly conditional. No other paragraph rewrite, new UI, optional terminology sweep or numerical code change. Existing roughly-300-word limit remains soft as Jonesy accepted; do not restructure to compensate for this necessary short clarification.

### Checks and handoff

Read CURRENT/README and result-review.md R1/R2 before work. Run focused ScoreExplanation, distanceMinDelta, shelter distinction and relevant table/planner disclosure tests; lint touched files. Existing browser/keyboard/layout/build evidence remains attributed to the original CC report; for this small text+pure-test correction no repeated build/browser/full suite is required unless a focused check reveals a concrete new concern. No network/provider, secrets, new dependency, Git mutations or external writes.

Append correction outcome/commands and before-after text to cc-report.md (do not overwrite history). CC uses the approved v2 pointer, sets CC_IN_PROGRESS then CC_COMPLETE after reporting. Jonesy appends a short second result review to result-review.md, preserving original REVISE; Ripley final assessment follows. Do not claim current PASS until both conditions are checked. Full-suite red/network-baseline claims from the original report are not green evidence; no unfiltered rerun. Scope is R1/R2 only, optional N1–N5 not blockers.


---

# Jonesy review v2 (correction prompt for result R1/R2)

**Verdict: APPROVED.** The correction is exactly the two copy fixes plus one pure-decision test; scope is small and executable. Checked against source:

- **R1 fixture is valid.** I already ran this case against the real `decideCandidate` in my sandbox: two better days (per-day delta 1.1 > 0.75), `baseSiteWarnings: [{ level: "warn" }]` on both days, candidate `warnings: []`, `deltaVsBase = 0.1`, `distanceKm = 200` (requiredDelta 5) gives `move`; the same inputs with `baseSiteWarnings: []` give `stay`. The prompt's expected results match. Reuse the file's existing `TWO_BETTER_DAYS` shape and add only the base warnings; do not stub the engine.
- **R2 wording** ("forecast maximum" / „spáður hámarksvindur dagsins“) is correct; the table's own label is "Daily max wind" and the #461 comments call it the provider's daily maximum.
- Insertion point for the R1 sentence (after the distance-bar sentence, before "A thin one-day edge…") keeps the paragraph true: in the hazard-improved branch a move still needs two better days and a positive delta, and the one-day-edge sentence stays accurate.

## Clarifications (non-blocking, small)

**V2-1 — IS term.** The app's own label for the caution level is „Varúð vegna veðurs“ (`routeWarning`; EN "Weather caution"). Prefer that exact label in the IS sentence over the new coinage „aðgátarmerkingar“, e.g. „Ef núverandi staður er með „varúð vegna veðurs“ sem hinn staðurinn sleppur við getur minni stigamunur dugað, jafnvel þótt hann sé fjær.“ It is already established as the app's own assessment (not an official warning) and keeps copy consistent with the card. If Ripley/owner prefer the original sentence, that is acceptable; it is not a condition.

**V2-2 — Pin both strings.** Add the two new/changed sentences to the existing EN/IS content pins in `ScoreExplanation.test.jsx` (hazard-improved sentence present in both languages; "forecast maximum"/„spáður“ present and "measured"/„mældur“ absent), so the corrections cannot silently regress. Mutating the EN fallback in `ScoreExplanation.jsx` should be matched by the translation key as the prompt already says.

**V2-3 — Test caveat as asked.** Keep the comment that these are direct pure-decision inputs; do not claim a real forecast produces them.

Owner checkpoint: this is correction round 2 of the same deliverable (result review round 1 REVISE → this correction → my short second result check). A further REVISE after that triggers the README owner stop.

Segðu Ripley: „Jonesy búinn að reviewa prompt“
