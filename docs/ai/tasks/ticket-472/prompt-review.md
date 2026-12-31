# #472 — accessible homepage weather source and limitations

## Ripley initial prompt v1 — PROMPT_REVIEW

Discussion only, no implementation. Owner authorizes making weather-source/limitations information available by mouse, touch and keyboard, IS/EN, with unchanged calculations/access. Jonesy reviews APPROVED/REVISE; CC executes only a later approved-prompt-vN.md referenced by CURRENT READY_FOR_CC. Scope is the existing homepage Toolbar weatherNearbyHint / info icon, not a full-site provenance system. #475 owner-closed with recorded limits; preserve its shared picker/Toolbar sizing. #505 parked Jan1–7,2027 observation, proposed Jan10 reading; no analytics work/probe here.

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

## Jonesy review

Pending. Append APPROVED/REVISE, concrete blockers separate from optional notes. Check native-control/inline-disclosure semantics, year-round source note vs unchanged winter logic, actual provenance and minimal scope. Review only, no implementation.

## Jonesy review v1

**Verdict: APPROVED. No conditions.** Scope is minimal (one control and one inline panel in `Toolbar.jsx`, two dictionaries), the STOP rules are right, and every provenance claim in the prompt checks out against source. I add only notes (N1-N7) that fall out of what I read; none is required work beyond what the prompt already asks. Review only: no implementation, no weather/analytics call.

### Verified against source

1. **The defect.** `Toolbar.jsx` L117-122: inside `season === "winter"`, `<span>{t("weatherNearbyHint")}</span>` plus `<span className="cursor-pointer" title={t("weatherNearbyTooltip")}>ⓘ</span>`. Not a button, not focusable, `title` is the only carrier. The winter badge (L130-136, `winterModeTooltip`) shares the same wrapper (`div.mt-3.space-y-1`).
2. **Current copy.** EN `weatherNearbyTooltip` "…nearest available weather data and may vary slightly from exact campsite conditions" (common.js L382-383); IS "…örlítið frábrugðin…" (L1079-1080). Nothing in the code quantifies "slightly" or identifies a station, as the prompt says.
3. **Data path = selected campsite.** `App.jsx` L277 `useForecast(site?.lat, site?.lon, …)` where `site` is the selected campsite; `useMyLocation` only feeds `userLoc` (nearest-site label, leaderboard), not the forecast request. So "forecast for the selected campsite's coordinates, not your exact location" is accurate for the homepage forecast.
4. **Cache and request facts.** `forecastCache.js`: `TTL_MS = 30 * 60 * 1000`, key `forecast:v8:<lat.toFixed(4)>,<lon.toFixed(4)>`, request `timezone: "Atlantic/Reykjavik"`, no `models` parameter (so no specific model can be named). `api/forecast.js`: rounds to 4 decimals, forwards to the Open-Meteo host chosen by `resolveOpenMeteoAuth`, responds `Cache-Control: no-store` (the 30-minute cache is browser-side only).
5. **Existing attribution.** `footerDataBy` already says "Data by Open-Meteo…" (EN L263, IS L964), so naming Open-Meteo in the panel is consistent with current copy.
6. **No test pins the hint.** `weatherNearby*` appears in no Toolbar test. Existing winter tests assert `winterModeActive` (badge) at Sept/Oct boundaries, which stay valid if only the hint moves.

### Notes (no extra scope)

- **N1 - wrapper split.** The hint and the badge share one winter-only wrapper. Moving only the hint/control out means the badge keeps its own winter condition and the `mt-3 space-y-1` spacing must not shift for winter users. A before/after winter screenshot or measured offset of the badge covers it.
- **N2 - badge also uses title-only.** `winterModeTooltip` on the badge is the same defect class, but the prompt says to preserve the badge. Scope any "no title-only content" assertion to the new control, otherwise it will trip on the badge. Do not widen scope to fix the badge.
- **N3 - existing role queries.** `Toolbar.test.jsx` L110 finds the hero CTA with `getByRole("button", { name: /→/ })`, and the logout tests use `getByRole("button", { name: /Settings/ })`. The new accessible name must not contain "→" or "Settings" (or those queries become ambiguous).
- **N4 - ids.** The settings panel uses a hardcoded id (`toolbar-settings-panel`), fine for a single Toolbar. For the new control prefer React's `useId` as the prompt hints. With conditional rendering the `aria-controls` target is absent while closed (same as the settings toggle); assert that the id resolves to the panel when open, not when closed.
- **N5 - criteria I will apply at result review, stated now so there is no later surprise.** Target size: at least 24x24 CSS px (WCAG 2.2 AA 2.5.8) is the hard line, about 44px preferred only if the layout allows. "Open panel doesn't push neighbors off-screen" will be read as: no overlap, clipping or horizontal overflow; on a phone the picker moving down in normal flow is expected. Text-fit measured per descendant (long IS strings), not just element boxes.
- **N6 - Escape handling is optional** in the prompt; skipping it is fine for MVP (Enter/Space on a native button covers keyboard use).
- **N7 - determinism for the Chromium flow.** `season` and the hero variant come from `new Date()`; pin the browser clock in the real-Chromium flow so the hero and badge are stable. The hint itself no longer depends on season, which simplifies the winter/summer unit cases.

Review complete. Segðu Ripley: „Jonesy búinn að reviewa prompt".
