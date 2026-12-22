# CLAUDE.md — Eltum Veðrið

## Owner directive — early-stage product, working MVP

This product is in its early stages. For EVERY task, deliver the minimum
working implementation that correctly provides what the owner requested.
This is a binding scope rule for implementation, prompts and reviews.

- Minimum means limited scope, not defective code, incomplete requested
  behavior, fabricated results or skipped essential correctness checks.
- Prefer existing code/services and the simplest complete user flow.
  Verify the requested behavior with focused tests or a real-world check.
- Do not add speculative abstractions, configurability, extra platforms,
  exhaustive hardening or commercial-release preparation by default.
- A review blocker must demonstrate why the requested MVP is incorrect,
  unsafe or unusable. Optional improvements are not blockers.
- If a correct MVP requires work beyond the agreed task, explain the
  concrete reason and ask the owner BEFORE doing that additional work.
- Once the requested behavior works and the relevant checks pass, stop.
  Protect the owner's time and paid token budget; do not create extra work.

Weather forecasting web app for Icelandic campsites. Provides 7-day forecasts, campsite scoring/ranking, interactive map, and route planning. Freemium model (free/pro tier) with Paddle payments.

---

## Dev Setup

```bash
npm install
npx playwright install chromium
gh auth login  # required for issue lookup
```

---

## Architecture

```
icelandic-weather/
├── api/                  # Vercel serverless functions (Node.js)
│   └── _lib/             # Shared utilities (auth, Paddle)
├── src/
│   ├── components/       # React UI components
│   ├── config/           # Feature flags, pricing, hazards
│   ├── hooks/            # Custom React hooks
│   ├── i18n/             # EN/IS translations
│   ├── lib/              # Core logic (scoring, routing, caching)
│   ├── pages/            # Full-page route components
│   └── utils/            # Pure utility functions
├── server_data/          # Static JSON campsite data (free/pro tiers)
├── scripts/              # Data import scripts (OSM)
└── public/               # Static assets, PWA manifest
```

---

## Tech Stack

**Frontend:**

- React 19 + Vite 7
- Tailwind CSS v4 (dark mode via `.dark` class)
- React Router v7
- Leaflet + react-leaflet (lazy-loaded map)
- Framer Motion (animations)
- Sentry (error tracking)

**Backend:**

- Vercel Serverless Functions (Node.js)
- PostgreSQL via Neon (raw SQL with `postgres` npm package, no ORM)
- Paddle (payments + subscriptions)
- Open-Meteo API (weather data)

**Testing & Tooling:**

- Vitest + @testing-library/react
- ESLint (flat config) + Prettier
- Vercel PWA Plugin + Workbox

---

## Key Concepts

### Campsite Tiers

- `server_data/campsites.limited.json` — free tier sites
- `server_data/campsites.full.json` — all sites (Pro)
- `/api/campsites` returns the appropriate list based on session

### Weather Scoring (`src/lib/scoring.js`)

Each campsite gets a numeric score from: temperature, wind penalty, rain penalty, season weighting. Full score computation is tier-independent; `useLeaderboardScores` ranks all scored sites, but the Top-sites _display_ is limited to 3 for Free / 5 for Pro (see `topSitesCount` in `src/config/features.js`).

### Wind Data — Display vs Scoring

Trace the actual caller/data path before interpreting a field named
`windMax`, `windGust` or `avgWind`; identical names do not imply identical
quantities. Preserve these boundaries established in #461:

- `normalizeDailyToScoreInput` produces time-weighted wind/gust maxima when
  matching hourly data exists, with provider daily-max fallback otherwise.
  These legacy fields remain scoring/decision inputs, not unconditional
  physical wind maxima or mean wind. Do not remove weighting, rename shared
  fields globally or substitute display fields into decision logic.
- `useForecast` adds `windMaxDisplay`/`windGustDisplay` **after** scoring from
  the same provider calendar day's raw daily maxima. Valid means number,
  finite and >=0; missing/invalid becomes null, genuine zero stays zero.
  Never derive a full-day maximum from partial hourly coverage or fall back
  to weighted fields when raw display data is missing.
- `ForecastTable` displays these raw fields and uses them for its own
  wind/gust cautions and gust visibility. Its score tooltip still describes
  the actual scoring input. Keep periods and units explicit; wind and gust
  are different quantities. These are app assessments, not official warnings.
- `useWeatherVoice` passes today's `windMaxDisplay` into the engine's existing
  `windMax` parameter. Engine thresholds/priority remain unchanged. Missing
  raw wind silences the whole voice under its existing four-valid-fields
  rule; do not rescue a joke/cold/rain result with weighted wind or zero.
  Rain still uses its existing normalized input, not a new raw-rain field.
- Weather Finder's rows come from `useLeaderboardScores` raw daily fields,
  not that normalizer. Calmest displays the existing **average of daily wind
  maxima**, never mean hourly wind, only for a complete valid first-N-day
  wind window. Display completeness (`getWindWindowCompleteness`) still
  certifies the wind axis alone, keyed by site id from the same
  sites/effective day count as ranking — it does not certify gust
  availability. Separately (#518), Calmest's own ranking eligibility
  (`weatherFinderRanking.js`'s `isCalmestWindGustEligible`/
  `partitionCalmestEligibility`) requires BOTH wind AND gust valid over the
  same window: an ineligible site is excluded from `rankCalmest`'s own
  output, not merely hidden in the UI — it renders as a separate unranked
  row (name + reason + period, no rank/score/wind number), capped by the
  same existing Free/Pro result limit. Preserve its current unit conversion
  when editing copy. Warmest and Driest now have the SAME generalized
  eligibility (`weatherFinderRanking.js`'s `partitionWarmestEligibility`/
  `partitionDriestEligibility`, both built on the shared
  `isFinderModeEligible` predicate, own exported contract per mode): Warmest
  requires `tmax` (finite, negative/zero valid), `rain` and `windMax` valid
  over the full window; Driest requires `rain` and `windMax` only — neither
  mode ever requires gust, and Driest never requires temperature. An
  ineligible site is excluded from `rankWarmest`/`rankDriest`'s own output
  the same way as Calmest, rendered via the same `WeatherFinderUnrankedRow`
  with a shared generic (not wind/gust-specific) reason/no-rankable-data
  message — Calmest's own unranked strings are unchanged. A missing daily
  wind field alone can leave a site entirely unranked for Warmest AND
  Driest (both use `windMax`), not just Calmest. Required-input
  completeness is not completeness of every returned metric: an eligible
  Driest result's own unused `avgTemp`/`avgGust` (not inputs to its
  formula) still retain `computeMetrics`/`toNum`'s legacy zero-default —
  this is a retained, explicitly out-of-scope limitation, not something
  this fix addresses; never present such an unused metric as measured.
- Route Planner campsite cautions (#517) now read validated raw provider
  daily maxima `windMaxRaw`/`windGustRaw`, attached after scoring by exact
  date. `computeDayWarnings` uses these fields with unchanged thresholds;
  legacy weighted `windMax`/`windGust` still drive scoring, so good points can
  coexist with raw-high caution and a blocked move. Never restore weighted
  caution input or raw-to-weighted fallback to make the surfaces agree.
- `normalizeDailyToScoreInput` (#518A) distinguishes missing/invalid
  wind/gust from a measured zero end to end on the normalizer-driven
  scoring path. A measured sample must be a number, finite and >= 0; real
  0 is valid. Any invalid hourly sample makes that day's whole axis
  (`windMax`/`windGust`) `null` with an explicit `windUnavailable`/
  `gustUnavailable` flag — never a purported maximum over the remaining
  valid samples, and never a silent fallback to the raw daily field when
  matching hourly data exists. With no matching hourly data, the existing
  daily fallback is validated the same way, per axis. `scoreSiteDay` reads
  these flags directly off its input row and withholds the WHOLE day's
  score/class (`points`/`pointsRaw`/`total`/`totalRaw`/`finalClass` all
  `null`, `flags.scoringUnavailable: true`) when either axis is flagged —
  guarded ONLY on this explicit flag, never a blanket null-input rule, so
  every caller that never sets it (leaderboard/Finder's own separate raw-
  daily path, included) keeps its exact prior null-input-as-calm behavior
  unchanged. `scoreDaysWithRainStreak` preserves the withholding instead
  of reconstructing a numeric total; `ForecastTable`'s displayed-period
  total and `MapView`'s weekly score become unavailable (`—` / the
  existing no-score pin) rather than summing fewer days. Route Planner
  skips a candidate whose requested window contains a withheld day
  (reusing the existing unusable-forecast exclusion path); an unavailable
  BASE window makes `relocationEngine` return a distinct neutral marker
  (`scoringUnavailable: true`, `verdict: "UNAVAILABLE"`, `bestSiteId`/
  `recommendation` both `null`) propagated through
  `deriveRoutePlannerSummary` (`verdict: "unavailable"`) to
  `HomeDecisionCard`/`RoutePlannerCard` — no candidate identity, no stay/
  move-claiming CTA, and it takes precedence over any `comparisonState`
  similar/current_better override. This is a SEPARATE, independent signal
  from #517's own raw-caution-completeness (`windCautionIncomplete`) — a
  day can have complete, high raw caution data while its weighted scoring
  input is unavailable, or vice versa; never redefine one to mean the
  other. `calcMetrics`/`comparisonUtils.js`, `routeRisk.js`, the raw-hourly
  hazard narrative, and Weather Finder's Warmest/Driest/Calmest ranking
  formulas are unchanged by this.
- Display corrections do not authorize scoring, ranking, candidate-selection,
  stay/move/consider or safety-trigger changes. #461 approved the table/voice
  changes; #517 separately approved raw planner cautions and the missing-data
  cap below; #518A separately approved the normalizer availability behavior
  above. Canonical comparison metrics remain on their existing basis.
  Show concrete effects and get separate owner approval before changing a
  decision/trigger basis. Do not silently synchronize these consumers.

#516 shipped the separate comparison wind display contract. #442 extended it:
HomeDecisionCard's homepage candidate comparison now shows a compact table
(wind/temperature/precipitation, same shared exact-3-date window as #516's
wind display, `comparisonWindDisplay.js`'s additive `computeComparisonSideTemp`/
`computeComparisonSideRain`/`getComparisonMetricsDisplay`), with current-site
temperature read from the already-raw `tmax` and a new additive
`precipitationDisplay` row field (raw daily `precipitation_sum`, added in
`useForecast.js` after scoring, same pattern as `windMaxDisplay`/`windGustDisplay`;
`row.rain` itself stays the normalized/time-weighted scoring input,
untouched). Candidate-side temperature/rain reuse `useLeaderboardScores`'
own already-raw `tmax`/`rain`. None of this is fed into `calcMetrics`,
`classifyMetrics`, `selectBestCandidate`, scoring, or ranking. The rain
comfort chip's presentation is now the neutral "Precipitation comparison"/
"Úrkomusamanburður" via a new local key; the shared `icReasonDrier` key
itself is untouched (Brochure/InstantComparison keep their own wording).
#442 also added a display-only `currentPairingFresh`/`currentSiteName` pair
to `useComparisonState` (reusing the #408 `requestedFor` stale-rows seam)
so the table never pairs a freshly-rendered site name with still-stale
rows; this changes no selection/fetch policy.
#517 shipped the raw planner-caution basis and missing-data cap below;
#518 part A (hourly normalizer missing-data policy, above) is now shipped
too, independently of these display/caution fixes.
#518 shipped a Calmest-only fix (Calmest no longer ranks a site on zero-
coerced missing wind/gust) and a later, separate Warmest/Driest fix (same
exclusion-from-ranking pattern for each mode's own required inputs — see
above); both are bounded to their own mode's formula. Unused per-mode
metrics (e.g. a Driest card's own avgTemp/avgGust) still use the same
`computeMetrics`/`toNum` zero-default behavior as before and are NOT fixed
by this — hiding or excluding a missing display number for an unused
metric remains unaddressed, a known limitation. These links are context,
not blanket implementation authorization for any further change. #462 owns
wind/storm wording;
#439 owns explanations. See `docs/ai/tasks/ticket-461/scope-assessment.md` for
the recorded scope split; do not infer whole-product completion from #461.

### Feature Gating (`src/config/features.js`)

Centralized free/pro feature definitions. `RequireFeature` component wraps gated UI. Pro features include wind direction, shelter index, advanced route planning, and campsite comparison (see `src/config/features.js` for the current full list, including Free/Pro limits such as Top-sites count and Weather Finder results; the separate free/pro campsite _list length_ — "full campsite list" — is covered under "Campsite Tiers" above, not a `FEATURES` entry).

### Free/Pro Gating — Forecast Data Rule (design rule, not current behavior)

**Rule:** Do not tier-clip or shorten raw daily or hourly forecast data without a dedicated architecture review.

Raw daily/hourly forecast data is shared input into scoring, normalization, map/recommendation, and every other forecast-derived flow. A tier-dependent forecast input can make Free and Pro land on different scoring/decisions for the same site at the same time.

Preferred Free/Pro gating patterns, in order of preference:

- limit how many results are shown
- limit how often a feature can be run
- lock an entire feature behind Pro

— while keeping the underlying forecast/scoring input itself unclipped for whoever is allowed to run it.

Core principle: _change how much / how often Free can access a feature, not how the forecast result is calculated._

**Exception:** This rule governs shared forecast/scoring _inputs_ (raw daily/hourly data, normalization, candidate scoring) — not deliberately-scoped feature parameters that already have their own product decision (e.g. Route Planner's Free-preview search radius/window vs. Pro's wider settings). If it's unclear whether a parameter is "shared scoring input" or "approved feature parameter," stop and confirm before implementing.

Context: this rule exists because two ideas were rejected at the investigation stage — (a) truncating the 7-day forecast for Free, (b) removing hourly forecast for Free — both would have altered the scoring/data pipeline itself and produced tier-dependent results for the same site.

### Canonical Decision Tone

Surfaces that show a stay/move/consider recommendation must read the canonical _display_ tone (raw engine verdict overridden by `comparisonState.direction` — e.g. `displayDecisionLower` in `RoutePlannerCard.jsx`, `model.tone` in `HomeDecisionCard.jsx`), never the raw engine verdict directly. This applies to CTA copy as well as body/title/color — a canonical override must not leave the CTA reading the raw verdict. `stay` must never imply a move was found; `consider` must never claim a better site was found outright.

### Homepage Canonical Decision Surface

`HomeDecisionCard.jsx` is the single canonical stay/move/consider recommendation surface on the homepage — the successor to the former separate `DecisionBanner` + `InstantComparison` banners (merged into one card; `DecisionBanner.jsx` no longer exists). Do not reintroduce a second, competing canonical recommendation elsewhere on the homepage.

- Tone/state comes from the existing `useComparisonState` / `comparisonUtils.js` flow — do not add new scoring/tone logic in `HomeDecisionCard.jsx` or anywhere else to serve it.
- The displayed candidate is always `comparisonState.best` (itself `selectBestCandidate`, radius-filtered). Never fall back to `top5[0]` or any other candidate source for a relocation/candidate recommendation.
- `InstantComparison.jsx` itself still exists and is still used standalone on `Brochure.jsx` (marketing demo) — it is not rendered on the homepage anymore.

### Authentication

- Email-only login → `/api/login-email` creates user + session
- Session token (SHA256 hash) stored in `cc_session` cookie (30-day)
- Tables: `app_user`, `user_session`, `user_subscription`

### Payments (Paddle)

- `/api/checkout` creates Paddle transaction, returns checkout URL
- `/api/paddle-webhook` handles `transaction.completed`, `subscription.updated`, `customer.created`
- Webhook verified via HMAC-SHA256 (`api/_lib/paddle/verify.js`)

### Analytics Source vs. Checkout Attribution

`trackEvent()`'s `ui_source` properties (which UI surface/action fired the event — renamed from `source` by Ticket #505 to avoid a possible naming collision with GA4's built-in `source`/`medium` dimensions; an effect on acquisition attribution remains unproven. The rename is payload-key-only, never applied to `upgrade_source`/`checkout_source`/UTM/query handling) and `/api/checkout`'s `upgrade_source` (which feature/context led to checkout) are two independent semantic layers — the same or a different string per case is fine, not a bug. `upgrade_source` is attribution-only: it must never affect entitlement, price, plan selection, pass vs. subscription, or refund/revocation.

### Internationalization

- Languages: English (`en`) and Icelandic (`is`)
- Translations split across `src/i18n/translations*.js`
- `useT()` hook returns translation function

### Route Planner

- Pro feature — multi-day weather-based site relocation
- Core logic in `src/lib/relocationEngine.js` and `relocationService.js`
- Narrative generation in `routePlannerNarrative.js`
- Wind/gust caution data is distinct from scoring (#517): raw daily maxima
  attached post-score by exact date, unchanged caution thresholds. If either
  base or candidate lacks valid wind/gust for the whole requested window,
  `windCautionIncomplete` disables hazard-improvement claims and caps a final
  MOVE to CONSIDER; existing STAY/strong known blockers remain. Unknown is
  never calm or LOW. Preserve the propagated reason in summary/details and
  the explanation of good weighted points versus raw-high caution.
- `detectHazardWindow` remains raw-hourly duration/narrative only; `routeRisk`
  remains a separate raw-daily route-point assessment. Neither is the same
  as the planner's warning-based rough-weather window. Don't merge them or
  change scoring/normalization to make their outputs match.
- Scoring availability (#518A) is distinct from #517's raw-caution signal
  above: a candidate with a withheld scoring day (invalid/missing wind or
  gust under `normalizeDailyToScoreInput`'s own validity rules) is excluded
  from `ranked`; an unavailable BASE window makes the whole engine return a
  neutral `scoringUnavailable`/`"UNAVAILABLE"` result (no `bestSiteId`, no
  recommendation) instead of a fabricated zero baseline. `deriveRoutePlannerSummary`
  surfaces this as `verdict: "unavailable"`, which both `HomeDecisionCard`
  and `RoutePlannerCard.displayDecisionLower` must render as a distinct
  neutral state — no candidate identity, no stay/move-claiming CTA — taking
  precedence over any `comparisonState` override. Neither `stay_recommended`
  nor `move_recommended` fires for it.
- On the homepage, `RoutePlannerCard` is a supporting-detail surface, not a second primary verdict/conversion surface — it must not show a competing stay/move/consider verdict or Upgrade CTA by default alongside `HomeDecisionCard`. Full verdict/paywall detail is behind a user-opened "Sjá nánar" (see details) disclosure, default collapsed. Internal Route Planner logic (`useRoutePlanner`, `deriveRoutePlannerSummary`, radius/window, entitlement, Free preview, candidate/scoring) is unaffected by this — it's a presentation-only change.

### Route Weather

- Public page `/route-weather` (Ferðaveður / Route Weather), implemented by
  `src/pages/WinterRoute.jsx` and its map. It is separate from the Pro
  campsite relocation planner. `/winter-route` has no alias/redirect after
  #510; do not restore it without an owner decision. Use the shared header,
  service navigation and global IS/EN preference, not duplicate language UI.
- Preserve direct Frá/Til selection, supported route options and existing
  legacy routeId handling. Sources: `server_data/winter-route-places.json`,
  `src/lib/winterRoutePlaces.js`, `api/_lib/winterRoute/` and the geometry/data
  handlers. Coverage record: `docs/ai/tasks/ticket-493/national-place-coverage.md`.
  A selectable place, composed geometry, weather sampling and road-status
  coverage are distinct; verify the relevant layer, not just the picker.
- #526 added a map endpoint picker (desktop inline below the From/To form,
  collapsing to a "Breyta leið"/"Change route" toggle once a route is
  submitted; phone opens the same toggle as a full-viewport transactional
  dialog — stage changes locally, only "Nota val"/"Use selection" commits
  them, Cancel/Escape/backdrop discards). It is endpoints-only: no preview
  route line: the existing result map is still the only place a route is
  actually drawn. `src/lib/winterRouteEndpointCoordinates.js` is a small,
  independently-maintained WGS84 projection of the same 57 ids
  `winterRoutePlaces.js` already lists (56 straight from `server_data/
  winter-route-places.json`'s own `coordinates`, `flokalundur` alone
  re-projected from `westfjords-region-combined.json`'s EPSG:3057 x/y via
  the existing `winterRouteProjectToWgs84`) — never a live import of that
  JSON into the bundle. Markers are route access points, not confirmed
  town centres/driving access, same distinction `winterRouteAccessPointDisclaimer`
  already states; the picker reuses that string rather than a new one.
  `useWinterRouteEndpointSelection.js` owns the armed-target state machine
  (new-pair clears the other side; explicit edit-A/edit-B preserves it);
  text-field commits and map clicks share the same draft id state.
- Alternative supported geometries are offered only within 100 km of the
  shortest supported alternative (inclusive, same endpoints). Preserve the
  existing global-minimum/deduplication policy, not a city-specific rule or
  a second route around most of Iceland for a short trip. No ferry routing
  or new routing/data acquisition implied by a UI task.
- Forecast time is shared across all weather points; the slider/hour buttons
  change the forecast only. Road conditions/notices remain the latest fetched
  state, not predicted road conditions at the selected hour. No ETA,
  per-point arrival time, departure advice or automatic playback.
- Preserve source geometry/road-section identifiers (IDBUTUR), estimated
  connector flags and uncertainty. Weather is sampled at points, not proven
  continuously along every road section. Do not turn map proximity or an
  estimated connector into verified road/notice membership or driving access.
- Notices are visible directly. The optional full road-section list replaces
  the narrower list, not a duplicate beneath it. Preserve #508 grouping rules
  and original ungrouped detail: read the current grouping code/tests before
  editing; do not merge across unverified gaps/estimated or missing-ID links.
  Known road condition plus an additional code is not automatically unknown;
  genuine missing data stays unknown. No own copy implying official certainty.

### Fjallabak Research

- `/research/fjallabak` is a public, unlisted/noindex **research prototype**,
  not dev-only, login-gated or linked from navigation/sitemap by default.
  Ten owner-approved FB-01–FB-10 points can be compared as any distinct A/B
  pair; the map shows the full catalog. Preserve A/B swap and pair-change
  request/stale-response guards. Coordinates are research samples, not verified
  named destinations, trailheads, access rights or snowmobile routes.
- Production uses fixed same-origin `/api/fjallabak-research` with approved
  catalog ids (no arbitrary coordinates/host/URL). Core/catalog/cache live in
  `api/_lib/fjallabakResearch/`; use `docs/open-meteo-auth.md` for canonical auth.
  No public-provider fallback or browser credentials. Normal local `npm run dev`
  uses `dev/fjallabakResearch/plugin.js` through `/__research/fjallabak/*`, with
  ten-point catalog and production weather/cache forwarding, no local key.
  It needs network access. Explicit verification mode has separate private
  manifest/budget rules; do not invoke it for ordinary demos or revive #507's
  historical two-point/key setup as current instructions.
- A/B use the same selected UTC timestamp, exact lookup per point, not a
  shared array index/nearest match. Use `fjallabakUtcTime.js`; do not parse
  offset-less timestamps as browser-local time. Forecast/history are modeled
  Open-Meteo data, not station measurements or confirmed snow conditions.
- `fjallabakSnowfall.js` and `fjallabakTemperature.js` reuse fetched data for
  24/48/72/96h windows ending at selected T. Each needs H exact hourly samples
  at T-(H-1)h through T, not an index-clipped shorter window. Snowfall sums
  represent (T-Hh,T]; temperature min/max are hourly-sample extrema, not a
  continuous measured daily high/low, mean, thaw duration or crust classifier.
  Partial/invalid windows withhold numeric summaries; missing is not zero.
  Snowfall cm is not snow depth m, powder, riding conditions or avalanche risk.
- History charts retain their fixed 96h window ending at the fetched anchor,
  independent of selected forecast time; both plots use common time/temperature
  scales. Preserve gaps and the distinction from selected-time summaries.
  `fetchedAt`/anchor are not model issue time; do not claim known model freshness.
  Preserve stale-data labels/cache/backoff, not silent refresh or new calls per
  time step/disclosure. Missing access/data must not be presented as no snow.
- No access/safety/rideability verdict, confirmed area membership, ETA or
  automated route recommendation. Additional points/providers/derived snow
  indicators require their own scope decision. Presenter explanation:
  `docs/presentations/2027-01-14/fjallabak-leidarvisir.md`; current code/contracts
  take precedence over historical research/demo reports.

### Weather Voice & Own Assessment

Weather Voice policy: see `CONDITION_VOICE_LEVELS` / `voiceLevelForCondition` in `src/lib/weatherVoiceRules.js` (#432). Safety-tier copy in `src/i18n/weatherVoice/safety.js` is separate from the joke library and must never be used as a punchline.

Own weather assessments must not read as official warnings (#436); see `src/components/HazardSourceNote.jsx` for the source distinction and official-source link.

---

## UX Philosophy — Decision First

Eltum Veðrið is not a generic weather dashboard.

The primary UX goal is:
Help campers quickly decide whether they should stay or move.

Homepage hierarchy should prioritize:

1. Decision clarity
2. Nearby comparison
3. Recommendation confidence
4. Detailed forecast data
5. Advanced controls/settings

### Core UX Principles

- Show the recommendation before the raw data
- Show comparisons before detailed tables
- Avoid a "control panel" feeling above the fold
- Use progressive disclosure for advanced settings
- Primary first action must be obvious within 3-5 seconds
- Hero sections should communicate emotional outcome, not technical forecasting
- Nearby weather differences are the key product insight
- Mobile-first readability is more important than data density

### Homepage Rules

The homepage should prioritize:

- Hero message
- Primary CTA
- Stay/move recommendation
- Instant nearby comparison

The homepage should de-emphasize:

- Utility controls
- Advanced sliders
- Debug/scoring-style controls
- Secondary settings

### Brochure / Landing Pages

Brochure and landing pages should:

- explain the product within 3–5 seconds
- prioritize emotional clarity over feature density
- use nearby comparison as the primary storytelling mechanism
- avoid dashboard-like layouts
- focus on practical camping outcomes and comfort

### Instant Comparison

InstantComparison exists to create an immediate "aha moment". On the homepage, this role is now fulfilled by `HomeDecisionCard.jsx` (see "Homepage Canonical Decision Surface" above), which inherits the rules below unchanged. `InstantComparison.jsx` itself is still used standalone on `Brochure.jsx`.

Goals:

- Compare current campsite vs nearby option visually
- Explain why a nearby option is better
- Use understandable metrics such as wind, rain and temperature
- Avoid overconfident recommendations when differences are weak or mixed
- Use softer language for weak improvements

#### Radius Rule

InstantComparison must ONLY compare campsites within the active Route Planner radius.
Never fall back to distant "best overall" campsites when no nearby option exists.
If no candidate exists within radius → show stay-positive state.

### Distance Display

Distance values use geographic/haversine distance, not driving distance.
UI wording should communicate approximate straight-line distance:

- IS: `~25 km í beinni línu`
- EN: `~25 km in a straight line`

Do not present haversine distance as exact driving distance.

### Progressive Disclosure

Advanced controls should:

- Default collapsed
- Be discoverable but not dominant
- Never compete visually with the main recommendation

Examples:

- Route planner sliders
- Route planner verdict/CTA detail (behind "Sjá nánar" — see Route Planner homepage role above)
- Utility/settings controls
- Experimental/debug controls

### Analytics Priorities

Homepage optimization should prioritize:

- engagement time
- CTA interaction
- scroll depth
- comparison interaction
- return visits

Key events:

- `homepage_hero_cta_click`
- `homepage_primary_cta_clicked`
- `homepage_instant_comparison_cta_click`

#### Analytics Conventions

Analytics events should:

- use snake_case
- avoid personally identifiable information
- include lightweight metadata only
- avoid duplicate firing caused by rerenders/effects

Primary homepage funnel:

- `homepage_loaded`
- `homepage_hero_cta_click`
- `comparison_viewed`
- `better_nearby_found`
- `stay_recommended`
- `move_recommended`

**Homepage hero seasonal variants (Ticket 411, #411):** the Toolbar hero (title/subtitle/CTA above the fold) renders one of three copy variants purely from the calendar date — `winter_weather_aurora` (Sept 1 - Mar 31, weather + Northern Lights mention), `winter_weather` (April 1-30, weather only, no aurora mention), `summer_camping` (May 1 - Aug 31, the original unchanged camping copy). Variant selection lives in `src/config/homepageHero.js`, using Atlantic/Reykjavik calendar months (Iceland is UTC+0 year-round, no DST — same technique as `auroraSeason.js`) — deliberately independent from `auroraSeason.js`'s own Sept-March aurora feature gate and from `scoring.js`'s `getSeasonForDate` Oct-April browser-local winter-hint rule, even though the aurora-window boundary is the same by product decision, not shared code. On every actual CTA click, both the pre-existing `homepage_hero_cta_click` (unchanged, no metadata) and a new `homepage_primary_cta_clicked` fire, the latter carrying `hero_variant` (one of the three IDs above), `cta_label` (the current translated button text, bounded application copy), and `language` (`is`/`en`). April emits `hero_variant: "winter_weather"` even though its CTA label text is identical to the Sept-March variant's — the variant is read from the resolved config, never inferred from the label. These two events represent the same click and must not be summed as distinct interactions.

**Event semantics change — `travel_advisor_destination_locked`:** from production deployment **2026-08-17 19:02 UTC** (the GA4 cutover for before/after analysis), this event fires only when a Free user actually opens RoutePlannerCard's "Sjá nánar" details and the locked destination state is genuinely shown — not on data-load/computation alone as before that time. `stay_recommended`, `move_recommended`, and `travel_advisor_free_used` are unchanged — they keep mount/data-load semantics regardless of "Sjá nánar" state.

**Raw engine events vs. canonical display exposure:** `recommendation_viewed`, `stay_recommended`, `move_recommended`, and `travel_advisor_free_used` are raw-engine-diagnostic events — their `recommendation_type`/verdict always reflects the _raw_ `routePlannerSummary.verdict` (`decisionLower`), not what `HomeDecisionCard` actually renders. `comparisonState.direction` can override the displayed tone (e.g. raw `move` + `direction: "similar"` → canonical `stay` — see "Canonical Decision Tone" above), so these four events must not be used as a proxy for "which recommendation did the user see." `canonical_recommendation_viewed` (`HomeDecisionCard.jsx`, deduped on `model.tone`, not on raw verdict) is the event that represents actual rendered exposure — it carries `recommendation_type` (canonical), `raw_verdict`, and `tone_overridden` so engine/display divergence stays measurable without changing the raw events' own semantics. `better_location_upgrade_clicked` and `homepage_instant_comparison_cta_click` are already canonical-gated (via `model.locked`/`showCandidate`) and need no change.

Primary monetization funnel:

- `pricing_page_viewed`
- `subscription_cta_clicked`
- `checkout_started`
- `checkout_completed`

### Tone

User-facing copy should:

- sound human
- avoid generic weather-app language
- focus on practical camping decisions
- avoid overwhelming technical terminology

### Semantic Weather Labels

Prefer emotional and comfort-oriented wording over technical terminology.

Prefer:

- "Rólegra"
- "Þurrara"
- "Hlýrra"

Avoid overly technical labels such as:

- "Minni vindur"

Users care about comfort and practical camping experience, not raw metrics alone.

### Analytics — Plausible Removed

Plausible has been fully removed. Do not reintroduce `window.plausible` calls.
All event tracking goes through `trackEvent()` in `src/lib/analytics.js` → GA4.

### Blog — Bilingual Support

Generated blog posts create two rows (IS + EN) with shared `translation_group_id`.
UI labels must use translation keys — never hardcode Icelandic strings in blog template.
Post language determines UI chrome language, not global localStorage lang alone.
`/blog/:slug` serves IS, `/en/blog/:slug` serves EN.
`coalesce(language,'is')` pattern ensures existing NULL posts remain readable.

---

## API Routes

Not necessarily exhaustive — see `api/` for the current handler list. `/api/admin` dispatches by `?action=`/body `action`; auth varies by action, split into rows below.

| Route                                                                                                                 | Method | Auth                                                                                                                                     | Purpose                                                |
| --------------------------------------------------------------------------------------------------------------------- | ------ | ---------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| `/api/forecast`                                                                                                       | GET    | —                                                                                                                                        | 7-day weather from Open-Meteo                          |
| `/api/campsites`                                                                                                      | GET    | session cookie                                                                                                                           | Site list (tier-filtered)                              |
| `/api/login-email`                                                                                                    | POST   | —                                                                                                                                        | Create/find user, issue session                        |
| `/api/logout`                                                                                                         | POST   | session cookie                                                                                                                           | Revoke session                                         |
| `/api/me`                                                                                                             | GET    | session cookie                                                                                                                           | Current user profile                                   |
| `/api/checkout`                                                                                                       | POST   | session cookie                                                                                                                           | Initiate Paddle payment                                |
| `/api/billing-portal`                                                                                                 | GET    | session cookie                                                                                                                           | Paddle customer portal link                            |
| `/api/paddle-webhook`                                                                                                 | POST   | signature                                                                                                                                | Payment event handler                                  |
| `/api/admin` (no/unrecognized `action`)                                                                               | GET    | admin email                                                                                                                              | Admin summary — users/pro/revenue (default GET branch) |
| `/api/admin?action=listBlogPosts`                                                                                     | GET    | admin email                                                                                                                              | Admin's own blog post list                             |
| `/api/admin?action=getPublishedBlogPosts\|getPublishedBlogPostBySlug`                                                 | GET    | public (admin-only with `&preview=draft`)                                                                                                | Published-blog reads                                   |
| `/api/admin` (`generateDraft`/`createBlogPost`/`createBlogMedia`/`updateBlogPost`/`publishBlogPost`/`deleteBlogPost`) | POST   | admin email                                                                                                                              | Blog admin writes                                      |
| `/api/aurora-decision`                                                                                                | POST   | —                                                                                                                                        | Northern Lights visibility decision                    |
| `/api/blog-meta`                                                                                                      | GET    | —                                                                                                                                        | OG meta injection for blog posts                       |
| `/api/blog-upload`                                                                                                    | POST   | admin email                                                                                                                              | Blog media upload                                      |
| `/api/cron/generate-blog-draft`                                                                                       | —      | `Bearer CRON_SECRET` (handler does not check the inbound HTTP method; Vercel Cron's actual method is a platform fact, not verified here) | Weekly automated blog draft                            |
| `/api/cron/refresh-aurora`                                                                                            | —      | `Bearer CRON_SECRET` (same method caveat as above)                                                                                       | Scheduled aurora cache refresh                         |

---

## Database Schema (Neon PostgreSQL)

```sql
app_user          -- id, email, tier, display_name, paddle_customer_id, created_at
user_session      -- id, user_id, token_hash, expires_at, revoked_at
user_subscription -- id, user_id, status, current_period_end, paddle_subscription_id, ...
blog_posts        -- blog content managed via admin panel
```

No ORM — all queries use tagged template literals via the `postgres` package.

---

## Environment Variables

Representative, not exhaustive — see `.env.example` for the full current list.

```bash
# Database (Neon) — application code reads POSTGRES_URL (every handler in
# api/ that touches the DB uses this name). DATABASE_URL/DATABASE_URL_UNPOOLED
# may still be platform-provisioned by the Neon/Vercel integration even
# though no handler reads them directly — this documents what the code
# consumes, not an instruction to remove any platform-side setting.
POSTGRES_URL=postgresql://...

# Open-Meteo host/key selection, production fail-closed behavior, and the
# VERCEL_ENV exposure caveat: see docs/open-meteo-auth.md (canonical; do
# not restate its operational status here)
OPEN_METEO_API_KEY=...

# Paddle
PADDLE_API_KEY=sk_...
PADDLE_ENV=production
PADDLE_WEBHOOK_SECRET=webhk_...
PADDLE_PRICE_ID_MONTHLY=pri_...
PADDLE_PRICE_ID_YEARLY=pri_...

# App
APP_URL=https://campcast.is
PAY_URL=https://pay.campcast.is
ADMIN_EMAILS=robert@...

# Sentry (frontend, must be prefixed VITE_)
VITE_SENTRY_DSN=https://...
VITE_SENTRY_TRACES_SAMPLE_RATE=0.05

# Google Analytics 4 (frontend, must be prefixed VITE_)
VITE_GA_MEASUREMENT_ID=G-XXXXXXXXXX

# Multi-domain support
ALLOWED_ORIGINS=https://campcast.is,https://www.campcast.is,https://eltumvedrid.is,https://www.eltumvedrid.is

# Blob storage (blog media uploads)
BLOB_READ_WRITE_TOKEN=...

# Cron auth (scheduled jobs)
CRON_SECRET=...

# OpenAI (blog generation)
OPENAI_API_KEY=sk-proj-...
```

---

## Development

```bash
npm install
npm run dev       # Vite only — see docs/open-meteo-auth.md for the dev-only /api/forecast proxy exception and what else needs to be running for other /api/* calls
npm test          # Vitest (watch mode)
npm run build     # Production build to dist/
npm run lint      # ESLint
```

Non-watch scripts also exist: `test:run`, `test:ci`, `test:coverage` (CI uses `test:coverage` after `lint`, Node 20).

Unit tests live alongside their modules as `*.test.js`/`*.test.jsx` files (e.g. `src/lib/scoring.test.js`). Test coverage is configured for `src/utils/**/*.js`.

Vite proxies `/api/forecast` → Open-Meteo and `/api/*` → Vercel dev server during development.

Deployment is via Vercel Git integration — push to `main` deploys automatically.

---

## Conventions

- Raw SQL only — no ORM, use `postgres` tagged templates
- Components in PascalCase, hooks prefixed with `use`
- Feature gating always through `RequireFeature` / `features.js`
- Translations always in `i18n/` — never hardcode text in components
- Before implementing: ask 'does the user have a UI entrypoint to reach this feature?'
- If a bug fix reveals an adjacent UX gap, report it. A small adjacent change (< 25 lines) may be included only if it is inside the approved task scope, and must be documented in the diff/report; otherwise stop and ask. A small adjacent change does not authorize work outside the approved scope.
- Cross-reference related issue numbers in commit messages when two fixes address the same root cause

---

## Gotchas

- Leaflet map is lazy-loaded — do not import directly
- Tailwind v4 dark mode requires `.dark` class on `<html>` — not `prefers-color-scheme`
- Webhook endpoint must be public (no session auth)
- `api/campsites.js` serves `server_data/campsites.limited.json` to Free and `server_data/campsites.full.json` to Pro. Do not import `server_data/*.json` directly into the frontend bundle; use the existing `/api/campsites` flow.
- When writing Playwright stubs, match the hook's response parsing contract — not the raw endpoint shape. Check the hook source before stubbing.
- For modal focus/scroll-lock work, see `src/components/RoutePlannerDetailsModal.jsx` (#440): lifecycle tied to actual rendered state, latest callback kept stable, cleanup/focus return, and genuinely outside-panel focus distinguished from unlisted native in-panel tab stops. This is a local example, not a mandated shared component; validate in a real browser because jsdom does not reproduce native scroll-container tab stops. The retained #440 evidence covers Chromium only; other engines and real devices remain unverified.

---

## Project Rules

- This project uses .jsx not .tsx — never create .tsx files. Existing exception: the legacy `.tsx`/`.ts` weather-icon files (`src/components/WeatherIcon.tsx`, `src/components/icons/weather/*.tsx`, `index.ts`, `src/utils/WeatherIconMapping.ts`) predate this rule and are not being migrated; this does not authorize creating new `.tsx`/`.ts` files.
- Never use TypeScript type annotations in any file — same existing exception as above.
- Never use explicit file extensions in imports. Existing exception: `api/**` and some test/script files use explicit `.js`/`.mjs` extensions because they run under plain Node ESM (`"type": "module"`), not Vite's bundler — this does not authorize adding extensions to `src/` component imports.
- Routes must be registered in AppRoutes.jsx when adding a new page
- A backend exists (`api/` serverless handlers, Postgres, Paddle, Open-Meteo proxy). Stay within the approved task scope: no unsolicited backend or architecture expansion, and no new dependencies without explicit owner approval.
- Follow existing file and component patterns before introducing anything new

---

## AI Collaboration Workflow

Before acting on any "Ripley/Jonesy/Prompt approved/CC búinn"-style
instruction, read docs/ai/README.md and docs/ai/CURRENT.md first.
Follow the role-routing rule and this session's required CURRENT.md
transitions exactly as documented in docs/ai/README.md — that file is
canonical, this note is only a pointer. Do not infer workflow state
from chat history alone. Task file paths (e.g. `result-review.md`) are
always resolved from the `CURRENT.md` fields, relative to the repo
root — never guessed or asked for again once recorded there.

---

## Constraints

Execution discipline:

- For changes touching Free/Pro gating, scoring/recommendation, shared forecast data, entitlement, or checkout/payment plumbing: confirm current implementation/data-flow first (read-only) before writing code. Stop and get explicit approval if the audit shows the change would reach beyond the stated scope.
- A green existing test suite is not by itself proof of new behavior — add targeted tests for new branches/events/copy semantics.

Git workflow:

- Use descriptive commit messages referencing issue number
- Never run git push — the user always pushes manually
- Show changes as diffs only, I manage git myself
- Agents must not commit unless the owner explicitly authorizes it. See `docs/ai/README.md` for the canonical git and handoff workflow.
- For validation/baseline comparisons, use read-only Git inspection and scratch copies. Do not use `git stash`, reset, checkout/restore of existing files, or index/worktree mutations to temporarily revert the owner's work without explicit authorization.

Subagent git ops:

- This section grants no permission to delegate or perform git operations. The git defaults and explicit owner authorization in `docs/ai/README.md` apply to every agent.

---

## Branding — CampCast → Eltum Veðrið / Chase the Weather

Rebranding is in progress. Both domains are live simultaneously.

### Active domains

- campcast.is — still live, do not redirect
- eltumvedrid.is — new domain, fully supported

### Logo assets

Language and dark mode aware. Pattern:

- IS + light → /eltumvedrid-light-is.png
- IS + dark → /eltumvedrid-dark-is.png
- EN + light → /chasetheweather-light-en.png
- EN + dark → /chasetheweather-dark-en.png

Default language is "is". Stored in localStorage key "lang".

### Brand name in UI

- lang === "is" → "Eltum Veðrið"
- lang === "en" → "Chase the Weather"
- Never use "CampCast" in new user-facing IS/EN strings

### Translation files

- src/i18n/translations.common.js — main app
- src/i18n/translations.landing.js — landing page only

### Do not change

- campcast-light.png / campcast-dark.png — legacy, still referenced in some places
- logo.png — legacy
- Any string containing "formerly CampCast"

## Campsite comparison (Pro feature)

- Helpers: src/utils/compareCampsiteForecasts.js — do not modify without updating all consumers and the 32 unit tests
- getDailyComparisonWinner(dayA, dayB) expects daily rows with: windMax (m/s), windGust (m/s, nullable), rain (mm/day), tmax (°C)
- In the comparison UI (CampsiteComparisonSection.jsx), daily rows are built DIRECTLY from raw Open-Meteo daily API fields, mapped per date index: windMax = windspeed_10m_max, windGust = windgusts_10m_max, rain = precipitation_sum, tmax = temperature_2m_max. Do NOT switch this to normalizeDailyToScoreInput — the comparison deliberately uses raw values so the displayed factor rows always match the verdict.
- getHourlyComparisonWinner(hourA, hourB) expects RAW Open-Meteo hourly fields: windspeed_10m, windgusts_10m, precipitation, temperature_2m
- compareCampsiteForecasts(forecastA, forecastB) takes two daily-row arrays, returns Array<{ date, winner, reasons }>
- winner: 'A_BETTER' | 'B_BETTER' | 'SIMILAR'; reasons: ('calmer'|'drier'|'warmer'|'similar')[]
- Thresholds are exported constants in the helper file: WIND_DIFF_THRESHOLD (2 m/s), RAIN_DIFF_THRESHOLD (1 mm), TEMP_DIFF_THRESHOLD (2 °C). The factor rows in the UI import these same constants — do not redefine them elsewhere.
- normalizeDailyToScoreInput (src/lib/forecastNormalize.js) applies time-of-day weighting (night ~0.45, day 1.0). It is used by the MAIN recommendation logic — intentional design, do not "fix" or remove the weighting. The comparison feature intentionally does NOT use it (see above); do not "unify" the two paths.

### Free preview — current behavior (update this section if it changes)

- Pro: unlimited campsite comparison.
- Free: one full, unclipped comparison per browser-tab session — same 7-day + hourly data as Pro, no data clipping (this is the gating pattern described in "Free/Pro Gating — Forecast Data Rule" above: limit how often, not the data itself).
- After a Free user's first real comparison result actually renders, any new pair is locked behind a Pro CTA.
- The "used" state lives in sessionStorage; per-tab semantics is an intentional product decision — this is a soft preview, not a security boundary.
- The preview only counts as used once a comparison result has actually succeeded and rendered — never on site selection, fetch start, or fetch error.
- Do not add a server-side counter unless a future product decision explicitly requires a harder limit.

## Umfang og aukaverkefni

- Fyrir hvert verkefni skal skilgreina vöruspurninguna,
  nauðsynlega afhendingu og hvað telst nægileg sönnun.
- Hvert nýtt verkþrep skal tengjast beint samþykkisskilyrði.
  Annars er það utan umfangs.
- Velja skal einföldustu aðferð sem svarar spurningunni.
  Rannsóknartól þurfa ekki að verða framleiðsluhæf.
- Ef hjálpartæki krefst annarrar leiðréttingarlotu skal stöðva
  vinnu við það og endurmeta einfaldari aðferð áður en haldið er áfram.
- Yfirferð má ekki bæta við nýjum kröfum án þess að skýra
  hvaða samþykkisskilyrði þær styðja og hvers vegna þær eru nauðsynlegar.
- Aðgreina skal galla í hjálpartæki frá hindrunum vörunnar.
- Óleyst atriði skulu skráð með áhrifum sínum.
  UNKNOWN kallar ekki sjálfkrafa á nýtt undirverkefni.
- Umfangsaukning skal kynnt eiganda með ástæðu og áhrifum
  áður en vinna við hana hefst.
