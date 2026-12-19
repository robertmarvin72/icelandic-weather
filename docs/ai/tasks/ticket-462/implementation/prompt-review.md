# #462 — approved wording-map implementation proposal

## Ripley initial prompt — Jonesy review, not execution

Owner accepted the descriptive wording map and explicitly authorized preparing implementation with the site name removed from the hazard narrative and aligned “Escape the storm” wording. No thresholds, scoring or recommendations may change. Wording-map task is CLOSED/PASS; this is a separate bounded implementation deliverable, not another map review. Do not implement until an approved version is referenced by CURRENT at READY_FOR_CC.

### Goal and source check before edits

Implement the exact IS/EN text below, update live English literal fallbacks, and output the selected hazard sentence standalone without the erroneous base-site suffix. Keep selection, data and decision logic unchanged. Reuse current UI and i18n; no new component, cause detector, narrative framework or dependency.

Read AGENTS.md, CLAUDE.md Wind Data/canonical decision tone/own-assessment policy, docs/ai/README.md/CURRENT.md; wording-map/{approved-prompt-v1.md,wording-map.md,cc-report.md,result-review.md} including Ripley's final notes; #517 raw-caution and #518 unavailable-state boundaries. Inspect current safety messages and selecting engine/rules/hook, hazardWindow, both live getHazardWindowNarrative helpers, RoutePlannerCard local buildRouteNarrative/getEscapeSuggestion, DetailsModal and Landing actual callers, target translations, relevant tests. Confirm current data flow read-only before edits. Prior map's erroneous attribution of the orphaned-landing premise to #437 is historical: the premise was Jonesy's B6; Landing.jsx usage is live.

### Existing bases — reference only, do not change

| Surface | Quantity / unit / period | Comparator / source |
| --- | --- | --- |
| Tjaldur strong/extreme wind | Validated raw provider DAILY highest wind speed, m/s; no gust trigger | strict >10 / >15 from weatherVoiceRules, fed windMaxDisplay by useWeatherVoice; missing input silences voice |
| Tjaldur heavy rain | Normalized daily precipitation amount, mm, potentially time-weighted; requires liquid-weather evidence | >=12 from RAIN_HEAVY_MM/HAZARDS_V1, not 12 mm/h |
| Hazard-window narrative | Raw HOURLY wind m/s, gust m/s OR precipitation mm for the hour | >=14 / >=20 / >=12 defaults; longest flagged-sample run gives <3,3–5,>=6 types, not a verified continuous-hour duration or wind-only cause |
| Planner daily caution / rough-weather days / escape suggestion | #517 raw daily wind/gust maxima; normalized daily rain/temp warning basis; existing rank/delta/tone gates | Existing HAZARDS_V1 warning/high thresholds and unchanged getEscapeSuggestion; separate from hourly hazardWindow |
| Landing example | Static illustrative route/weather copy on /iceland-camping-weather | No live meteorological trigger |

These values are a current-source checklist, not new policy or evidence of an official warning. If actual source differs, report the exact difference and preserve the real numeric rules. Do not repair detector timestamp/missing-data coverage in this task.

### Exact text contract

Use these full strings, preserving keys/message ids, interpolation placeholders and voice levels. Do not globally replace storm strings or condition/type identifiers.

| Target | IS final | EN final |
| --- | --- | --- |
| safety_strong_wind (cautious) | Mikill vindur er í spánni. Skoðaðu aðstæður vel áður en þú ákveður næsta áfangastað. | Strong winds are forecast. Check conditions carefully before choosing your next destination. (unchanged) |
| safety_extreme_wind (serious) | Mjög mikill vindur er í spánni. Aðstæður geta verið varasamar. Athugaðu opinberar veðurviðvaranir áður en þú leggur af stað. | Very strong winds are forecast. Conditions may be hazardous. Check official weather warnings before setting out. (unchanged) |
| routeHazardWindowPassingStorm | Stuttur veðurskafli er í spánni. | A short spell of rough weather is expected. |
| routeHazardWindowStormyPeriod | Langvinnt slæmt veður er líklegt á þessu tímabili. | A longer spell of rough weather is expected in this window. |
| landingAdvisorMoveExtra | Langvinnt slæmt veður er líklegt á Þjóðvegi 1 til Laugardal. | A longer spell of rough weather is likely on Route 1 toward Laugardalur. |
| routeEscapeStormTitle | 🚐 Skoðaðu veðurkosti í nágrenninu | 🚐 Explore nearby weather options |

The escape title is a descriptive invitation to inspect options, not a promise to escape a meteorological storm or a definitive better-site claim. Keep routeEscapeStormBody, Destination, BaseWindow, CalmerNearby and existing candidate gates unchanged. Title display conditions remain unchanged for move/consider; it must not appear in stay/unavailable simply to demonstrate new copy.

Keep routeHazardWindowRoughWeather exactly as currently translated: IS “Slæmt veður gæti staðið yfir í nokkrar klukkustundir.” / EN “Rough weather may persist for several hours.” No stronger duration claim is authorized. “Short/longer” in the accepted map describes existing sample-count tiers; do not add exact hours, guaranteed clearing, measured continuous coverage, Beaufort categories or official endorsement. Known gaps in duration/cause support remain explicitly documented, not solved by copy.

### Standalone carrier — exact behavior

In RoutePlannerCard's LIVE LOCAL buildRouteNarrative, replace the two branches that append ` á ${baseSite.name}.` with a single presence check pushing `shownHazardWindowNarrative` unchanged. It is already a complete localized sentence ending in punctuation. Do not append a place, preposition, extra full stop or new “in this window” suffix. This is the approved smallest site-free wording solution; its final IS/EN strings are exactly the selected translation sentence above (or the unchanged roughWeather sentence). Do not edit unrelated destination lines or remove legitimate base/candidate names elsewhere.

Keep `bestHazardWindowNarrative || baseHazardWindowNarrative` and all underlying window selection unchanged. The result does not resolve whether a base or candidate window should have been selected; it removes unsupported attribution only. Do not refactor the dead exported buildRouteNarrative in routePlannerNarrative.js or add a new translation carrier key. If removing the suffix leaves an actually unused local parameter, removing only that parameter from the local signature/call is allowed for lint correctness.

Update English literal fallbacks for the two changed hazard sentences in src/components/routePlannerDetailsHelpers.js together with translation keys. Both live helpers and modal/card must return the exact same sentences. Preserve their key-missing semantics; no generic fallback-system redesign. Leave the roughWeather fallback unchanged.

### Boundaries

Allowed app changes: the two safety IS text fields, named routePlanner/landing translation strings, the two corresponding English fallbacks, and the local carrier composition above. Necessary focused tests and directly stale wording comments are allowed. Keep message ids/condition enums, voice levels/priority/joke separation, source-note links, configs/thresholds, normalized/raw inputs, scoring/ranking, engine outputs, routeRisk, event/duration detection/factors, comparisonState precedence, #518 neutral state, entitlement/privacy/analytics and all recommendations unchanged. No retired share-page regeneration/deletion, dead-helper cleanup, Route Weather/Fjallabak, #439/#442 wording sweep or provider/key changes. No new official-warning service or wind scale research.

### Focused proof and acceptance

- Update only text expectations in relevant existing tests where intentionally superseded. Add focused assertions for the actual new branches/copy, not a new test framework. Existing score/caution/voice selection logic tests remain unchanged and pass.
- Real Tjaldur safety selection remains strict >10/>15 at current thresholds with serious/cautious distinction, unchanged English and official-warning request, and silence on missing wind. Check current IS copy and ids. Never make safety text available as a punchline.
- Exercise actual detector-to-live-helper paths with wind-only, gust-only, rain-only and mixed small fixtures and short/long sample tiers. Selection/type/hours/factor remain exactly as before; only text changes. A wind event and a rain-only event receive generic weather wording, no windstorm claim. Use the already retained wording-map assertions as reusable evidence where appropriate, without modifying production detection or duplicating research.
- Card narrative test in both IS/EN with deliberately different base and candidate windows proves SAME previously selected window type but standalone complete sentence, no hardcoded Icelandic á in English and no appended base/candidate name. Scope assertions to the narrative line, because other legitimate UI lines still name places. Test base-only and no-window cases too; no spurious narrative when none exists.
- Both live helpers return expected translations; modal fallback with an absent/falsey translation returns the updated English text. Do not claim unknown-key-as-key behavior is newly fixed.
- Actual canonical-tone move/consider tests must reflect the new escape title while retaining existing body/CTA/destination tone and availability. Keep stay/unavailable hidden-title behavior and Free identity boundaries. Landing live static example renders the new bilingual pair and retains its illustrative context.
- Run the relevant voice, hazard/narrative/details-helper, card canonical-tone and landing tests, lint touched app/test files, build. One small mocked browser run covering EN desktop and IS phone is sufficient for visible card/details/landing copy and punctuation without new overflow; block unstubbed weather requests. No live calls or full network-dependent suite. Report any covered surface via component tests rather than claiming unexecuted browser coverage.
- Report exact keys/files changed, before/after examples, numeric/selection files untouched, specific commands/results and retained detector coverage/window-selection limits. This lot implements wording, not meteorological verification. Stop when requested behavior works and focused checks pass.

### STOP / lifecycle

If accurate implementation needs threshold/scoring/recommendation/window-selection changes or broader architecture, stop with the concrete problem and smallest owner decision; no unapproved expansion. Optional polish is not a blocker. No secret/.env read, dependencies, providers, GitHub/Drive writes, stage/commit/push/deploy/stash/reset/restore/checkout/index/worktree mutation. Read-only Git/small local scratch allowed; preserve owner changes.

Jonesy reviews this prompt only, appending APPROVED/REVISE. After approval Ripley creates implementation/approved-prompt-v1.md and sets CURRENT READY_FOR_CC. On owner Prompt approved, CC verifies pointer, sets CC_IN_PROGRESS, executes only approved scope, writes implementation/cc-report.md and sets CC_COMPLETE with report path. Jonesy result is implementation/result-review.md, then Ripley final. No automatic #462 closure or additional task.


---

# Jonesy review v1

**Verdict: APPROVED** with the binding clarifications below (C1–C5). No threshold, scoring or selection change is needed; the plan is a text-only lot and is realistic.

## Verified against current source (read-only)

- `RoutePlannerCard.jsx` local `buildRouteNarrative` (~lines 923–938) has exactly the two branches described: `` `${shownHazardWindowNarrative} á ${baseSite.name}.` `` when `baseSite?.name` exists, else the bare sentence. After the change `baseSite` is unused in that function, so the lint-driven parameter removal is correct. `shownHazardWindowNarrative = bestHazardWindowNarrative || baseHazardWindowNarrative` is untouched.
- Both live helpers read the same three keys; `routePlannerDetailsHelpers.js` literal fallbacks are exactly "A short passing storm is expected." (line 43) and "A longer stormy period is expected in this window." (line 48); roughWeather fallback stays.
- Current strings match the "before" side of the table: IS `Stuttur veðurskafli gæti gengið yfir.`, `Lengra stormaskeið er líklegt á þessu tímabili.`, landing `Lengra stormaskeið er líklegt á Þjóðvegi 1 til Laugardal.` / EN `A longer storm period is likely on Route 1 toward Laugardalur.`, IS safety `Mjög hvassviðri…` / `Hvassviðri…`, EN safety unchanged.
- Escape title is read only in `getEscapeSuggestion`, which already returns null unless tone is move/consider, so "display conditions unchanged" holds by construction. The modal renders the same `escapeSuggestion.title`.
- Basis table is consistent with what I verified in the map review: voice strict >10/>15 on raw daily max; heavy rain daily >=12 mm; hazard window hourly >=14 / >=20 / >=12 with run-length tiers.

## Binding clarifications

**C1 — Escape-title literal fallback.** `RoutePlannerCard.jsx:912` has `t("routeEscapeStormTitle") || "🚐 Escape the storm"`. The prompt lists fallbacks only for the two hazard sentences. Update this literal to the new EN title ("🚐 Explore nearby weather options") too; otherwise the old wording survives whenever the key is missing. Allowed change, one line.

**C2 — Pinned safety text in test fixtures.** The IS safety strings are pinned verbatim in tests: `src/test-fixtures/weatherVoiceLedger.js` (`WEATHER_VOICE_SAFETY_LEDGER`, the two `text_is` fields for extreme_wind and strong_wind) and `src/lib/weatherVoiceVoiceLevel.test.js` (`APPROVED_SAFETY`, same two fields); `useWeatherVoice.voiceLevel.test.jsx` imports the ledger. These are intentionally superseded expectations and the owner has approved the new IS text via this ticket, so CC may edit exactly those two `text_is` values in each of the two files (nothing else in the ledger, no ids/levels/EN text). CC must state this in the report as an owner-authorized pinned-text update, not a silent fixture edit.

**C3 — Escape-title test constants.** `RoutePlannerCard.canonicalTone.test.jsx` lines ~36–38 define `EN_ESCAPE_TITLE` / `IS_ESCAPE_TITLE` ("Escape the storm" / "Forðastu óveðrið"). Update those constants only; do not weaken the move/consider-shown and stay/unavailable-hidden assertions.

**C4 — Full stale-string sweep.** Before finishing, grep all of `src/` and `tests/` (not only the files named here) for the old strings: `passing storm`, `stormy period`, `storm period`, `stormaskeið`, `Stuttur veðurskafli gæti`, `Escape the storm`, `Forðastu óveðrið`, `Hvassviðri er í spánni`, and for tests asserting `" á "` + a site name in the narrative. List every hit in the report and what was done. Hits in the dead exported `buildRouteNarrative` (`routePlannerNarrative.js`) and the `stormyPeriod` / `passingStorm` type identifiers are intentionally left unchanged.

**C5 — Standalone sentence reads without context.** With the suffix gone, the EN stormyPeriod line "…in this window." appears alone in the narrative box. This is accepted as the approved smallest solution; CC must not add a place, date or hours to compensate. Do not treat it as a blocker.

## Non-blocking notes (no action required)

- "Mikill vindur" is a descriptive IS term with no named-scale claim; fine for the B5 concern. No basis text ("daily highest") is added, as the prompt does not authorize it.
- The three tiers now differ only by duration wording; that matches the detector (it carries no cause).
- The wording is CC/owner's own; the report must not claim Veðurstofan endorsement (the prompt already forbids it).

Owner checkpoint: prompt review round 1.

Segðu Ripley: „Jonesy búinn að reviewa prompt“
