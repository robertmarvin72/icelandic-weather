# #472 — approved implementation prompt v1

Status: APPROVED by Jonesy, review v1, no conditions. Execution contract for CC, referenced by CURRENT.md at READY_FOR_CC.

Owner authorizes accessible homepage weather-source and limitations information by mouse, touch and keyboard on IS/EN. Implement only this bounded task. Preserve calculations, scoring, ranking, recommendations and access rules. Read AGENTS.md, CLAUDE.md, docs/ai/README.md and CURRENT.md first.
### Source audit / exact observed problem

Read applicable instructions/workflow/CURRENT, #472, Toolbar.jsx and real merged translations, useForecast.js→forecastCache.js→api/forecast.js/openMeteoAuth as READ-ONLY provenance evidence, footer/source copy and current Toolbar/accessibility tests. Don't read secrets/.env. Check actual callers and API path before writing source claims.

Ripley verified current Toolbar: weatherNearbyHint + `<span className="cursor-pointer" title={t("weatherNearbyTooltip")}>ⓘ</span>` inside season==='winter'. It is neither a button nor keyboard-focusable; title carries the sole explanation. Current EN says forecast based on nearest available data may vary 'slightly'; IS 'örlítið'. Code requests Open-Meteo forecast at site coordinates (rounded to4 decimals), timezone Atlantic/Reykjavik via cache/proxy; source code does not establish a nearby measuring station or a quantified small campsite error. Customer/public host choice doesn't make a different public data-source brand. Existing 30minute browser cache means don't label this live observation/always current/model-run known without actual provenance.

### Minimal outcome / permitted files

Primary Toolbar.jsx plus translations.common.js (or actual canonical translation file, verify merge). Small local helper component permitted if it simplifies clean markup/testing, not a reusable popover framework. No dependencies. Keep existing layout/hero/settings/picker behavior. New keys in both real IS/EN dictionaries, no fallback raw-key leakage.

Replace the decorative title-only info icon with one native `type=button` with a clear localized accessible name, visible focus-ring, practical touch target and aria-expanded/aria-controls as appropriate. Use ONE simple inline disclosure panel directly nearby, toggled by this button, not hover-only tooltip or modal. Mouse click, touch tap and native Enter/Space open/close; focus stays on trigger for inline toggle; hidden content removed from accessibility tree/tab order. Escape while trigger/panel has focus may close and return/retain trigger focus (only if implemented, no global Escape interception outside scope). No focus trap or unnecessary dialog semantics. Static content needs no tabindex; avoid nested interactive elements or hidden duplicate explanation. A supplemental title cannot be the only required information. Use unique/stable IDs if multiple instances possible; don't hardcode colliding IDs.

Source information should be available year-round on the homepage: move ONLY the source hint/control/disclosure out of season==='winter', preserving winterModeActive badge and every existing season/scoring/hero rule under their current conditions. This is presentation/access to the same source information, not a new seasonal feature or logic change. Verify summer/winter fixtures explicitly; do not change getSeasonForDate/hero cutoffs. No source-info paywall: same correct info for Free/paid/manual Pro; no entitlement/plan code edits.

### Short truthful content, traceable to current implementation

Provide a concise localized panel covering:
- Forecast data supplied by Open-Meteo, requested for the selected campsite's coordinates; modeled forecast, not an on-site measurement. Use current actual data path, don't invent specific model/provider/station/interpolation/gridsize.
- Conditions at a campsite can differ because of terrain/elevation/local shelter and forecast uncertainty; don't guarantee 'slight' error or claim site-specific correction/measurement.
- Forecast can change and may be cached; avoid live/instant/current-model-run guarantees. Precise cache durations not necessary in user copy unless useful and fully verified across described path.
- Data/source explanation does not certify campsite shelter, travel safety or replace official warnings; keep wording short and consistent with existing app-vs-official warning note, don't duplicate full #439 scoring explanation or add fresh advice thresholds.

Distinguish source limitations from scoring, raw wind/gust display, vehicle safety, road status and other pages' weather sources. This panel covers homepage campsite forecast only, not a claim that route/aurora/research data all share identical sources or periods. Keep selected-site semantics clear: no personal-device GPS coordinates exposed to UI/logs or misleading 'your exact location' if site forecast is used. No new provenance endpoint/timestamp/model name fetch. Existing weatherNearbyHint/Tooltip may be revised/replaced only to remove unsupported claims in this surface; don't alter other product copy unrelated to source.

Cite evidence in report for each source/accuracy statement (file/line; current official provider docs if needed for a claim not established by code). If primary docs unavailable, omit unsupported technical claims rather than quote memory. No live weather call needed. If actual code/source evidence contradicts the concise proposed wording, correct wording or STOP with smallest scope decision; don't change data provider/engine to make copy true.

### Focused verification / regression

Use real IS/EN translations. Tests demonstrate closed/open state and aria-expanded/controls consistency, correct source/limit copy, trigger accessible name, no title-only content, keyboard/touch behavior and no raw-key leakage. Season-controlled winter AND summer tests show source disclosure in both with unchanged winter badge/hero logic. Free/Pro smoke verifies no new lock or access change. Existing Toolbar/logout/a11y/CampsitePicker behavior must remain intact; disclosure toggling does not activate picker/settings/location or emit new analytics/request callbacks.

One bounded route-stubbed real Chromium flow on homepage: IS phone375 touch open/read/close, EN desktop real Tab from known preceding element to the trigger (no programmatic target focus as traversal evidence), Enter/Space toggles exactly once, focused outline visible/not clipped. Include EN phone text fit with same fixture if cheap, no full device matrix. Measure panel/title/text/button vs Toolbar/actual parent and fixed viewport; paragraphs readable with long IS strings, open panel doesn't push shared picker/neighbor off-screen or hide settings controls; text-range checks, not only toBeVisible. At root-font200% simulate only as cheap local regression using established #475 method, label fixed-px exceptions and real zoom unverified rather than repeat a whole resize audit. No global layout correction or #475 reopening.

Stub all API/tiles/fonts/Sentry/analytics egress before navigation, synthetic sites only; reject unexpected external calls. If panel includes optional external source link, verify href/accessible label without clicking to make a real request; no need to add such link to meet MVP. No new tracking event/storage key/network request on toggle. Actual source display has no dependence on live weather success; empty/loading/error forecast shouldn't remove generic source/limitation explanation unless current layout specifically requires it, document behavior.

Run focused Toolbar component/logout/a11y suites and relevant new source-disclosure/i18n tests, shared picker regression if layout ancestry touched, narrow App integration if necessary, targeted lint/build. No full weather/geometry coverage or automatic accessibility scan/reader audit; #470 waiver retained. One existing correct source/forecast test can be cited for unchanged path, no need to add mirror tests for untouched engine. Do not weaken existing assertions; change only legitimate intentional copy/state presence expectations and explain why.

### Scope, delivery and STOP

No changes to forecast/API/auth/provider/cache/scoring/ranking/recommendations/caution/access/checkout/analytics/GA4 logic, no permission/consent/settings changes or precise-location collection. Don't generalize into other information icons or all-page design. Any necessary broader shared/engine fix is a STOP with concrete failure/proposal; optional findings aren't new required work. End when the small info flow is usable/correct and focused checks pass.

Write ticket-472/cc-report.md with audited sources, before/after interaction and wording, changed files, exact IS/EN text, tests/screenshots and limits, year-round note/winter badge preservation, no-data/tier behavior. Keep distinction between agent browser emulation and owner real-device/production acceptance. No full WCAG/safety claim. Record measured time if tracked otherwise retrospective agent-effort estimate/human unknown; no fabricated grant/payroll timesheet.

No dependencies/Git stage/commit/push/deploy/stash/reset/checkout/restore, production/config/live API/SQL/credential changes, external writes/messages/issue closure/subagents. Read-only Git/scratch allowed, preserve unrelated work. CC READY_FOR_CC→CC_IN_PROGRESS→cc-report.md→CC_COMPLETE, Jonesy result-review.md then Ripley final. Review-loop checkpoint before third round of this deliverable; no optional hardening loop. Owner controls Git, real-device/production acceptance and #472 closure.

## Review clarifications within the approved scope

- Split the shared winter wrapper carefully: preserve winter badge spacing/placement and seasonal conditions; verify a before/after winter screenshot or measured badge offset. Only source information becomes year-round.
- The no-title-only acceptance criterion applies to the new source control, not the existing winter badge. Do not broaden this task to that badge.
- Keep the new accessible name distinct from existing hero-arrow and Settings button queries. Prefer React useId for the new control/panel relationship. When conditionally rendered, aria-controls must resolve when open; no closed-panel DOM target is required.
- The source control must be at least 24 by 24 CSS pixels; about 44 pixels is preferred only where practical. Normal vertical flow on phones is expected; prevent overlap, clipping and horizontal overflow. Check text descendants as well as boxes.
- Escape support remains optional. Native Enter/Space toggling suffices for this MVP.
- Pin the browser clock for the bounded Chromium flow so season and hero behavior are deterministic.

CC: set CURRENT.md to CC_IN_PROGRESS before work, then write cc-report.md and set CC_COMPLETE. Do not implement optional findings. Owner handles all Git mutations and production acceptance. After execution, hand off to Jonesy for result review.