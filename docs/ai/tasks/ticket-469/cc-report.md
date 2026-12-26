# #469 — CC report

Executed per `docs/ai/tasks/ticket-469/approved-prompt-v1.md` (Jonesy-approved, binding clarifications C1–C5). Scope: clarify wind direction, shelter index and available actions on IS/EN/phone in Top5Leaderboard's existing "Wind direction & shelter" block. Calculations, scoring and recommendations unchanged.

## Copy / meaning / action table (existing text → actual meaning/action → correction)

| Existing text | Actual meaning / action | Correction |
|---|---|---|
| IS subtitle "Opnaðu vindátt og skjólstuðul…" ("Open wind direction…") shown to **everyone incl. Pro** | Static `<span>` values, not a control; for Pro there's nothing to "open" | Branch by `isPro`: Pro gets a new descriptive key (`weeklyRankingWindShelterProSubtitle`); Free keeps the existing wording (truthful there — a real upgrade CTA sits nearby on the card) |
| Hardcoded `"Í Pro færðu vindátt + skjólstuðul."` — literal Icelandic, unconditional (shown even in EN, even to Pro) | Pure Pro-sales line, already duplicated by the subtitle | Removed (source lead confirmed: it was always just restating the subtitle) |
| Wind row label `"WIND"`/`"VINDUR"` beside a bare compass code (e.g. "SW") | Direction the week's wind is forecast to blow **from**, not toward | Label text changed to `"WIND FROM"`/`"VINDUR FRÁ"` (single-consumer key, edited in place) |
| Second pill: compass code → arrow → `oppositeCompass` result, `title="sheltered from"` only | Does not establish an actual sheltered spot or tent side; `oppositeCompass`/`translateCompass` only cover the 8 primary directions, so this pill (and, in IS, the primary pill itself) was blank/untranslated for all 8 intermediate 16-point directions | **Removed** (C3's bias-to-removal): one honestly-labelled "wind FROM {direction}" pill remains; `shelteredFrom` key left in place (still technically referenced by nothing now, but C3 permits leaving it) |
| Shelter pill `aria-label={t(shelter.label)}` — e.g. just `"Medium"`, replacing the visible `"72 / 100"` for AT users | Hides the actual number from assistive tech, leaving only a High/Medium/Low word | `aria-label` now `"{score} / 100 — {descriptor}"`; visible text and colours unchanged |
| Free-locked shelter pill `aria-label={t("seePro")}` — just `"See Pro"`, replacing the visible `"— / 100"` | Same problem for the locked teaser | `aria-label` now `"— / 100 — See Pro"` |
| No visible explanation of what the wind pill or the 0–100 index mean, anywhere | Users can't tell what "72/100" measures or that it's unrelated to campsite scores | New native `<details>/<summary>` disclosure (ScoreExplanation.jsx's own established pattern), visible/tap/Enter/Space-reachable, never title-only |
| No indication of which site's forecast this is | windDir/shelter describe `App.jsx`'s currently-*resolved* forecast (`requestedFor`), which can briefly — or, on a failed fetch, permanently — still be the *previous* site's real values after a new site is tapped | New `selectedSiteName`/`selectedSiteForecastMatches` props (C1): when matched, a "For {site}." line; when not, an honest "Updating for the newly selected campsite…" line and the pills fall back to "—" rather than ever pairing the new site's name with old numbers |

## Data provenance / period trace

- `App.jsx`: `useForecast(site.lat, site.lon)` → `windDir`/`shelter` describe whichever `{lat, lon}` the hook's own `requestedFor` seam says it actually resolved for — not necessarily `site` (the just-tapped selection). `selectedSiteForecastMatches = site && requestedFor && site.lat === requestedFor.lat && site.lon === requestedFor.lon` (exact comparison is safe: both sides are the literal same JS number, no transformation in between). No new request; `useForecast` itself untouched.
- `src/lib/windUtils.js`'s `getWeeklyDominantWindDeg`: speed-weighted circular mean of `winddirection_10m_dominant` over whatever days exist in the response (up to 7, starting today — not "today's wind", not the user's own travel window).
- `src/lib/shelterUtils.js`'s `getWeeklyShelterScore`: `avgWind = mean(windspeed_10m_max)` — the **average of each day's own highest wind speed** (never a single day's max, never mean *hourly* wind) — minus a stability bonus from `circularStdDeg(winddirection_10m_dominant)` over the same days. 0–100, clamped. This is a separate index from campsite 0–10 scoring/relocation's shelter bonus (confirmed unchanged and untouched — `src/lib/scoring.shelterCallerDistinction.test.js` still passes unmodified, proving the table/leaderboard scoring path never receives a `shelter` field at all).

## Minimal diff

- `src/App.jsx` (+17): computed `selectedSiteForecastMatches`; passed it and `selectedSiteName` to `Top5Leaderboard`. No change to `useForecast`, scoring, or any other consumer.
- `src/components/Top5Leaderboard.jsx` (+109/-30): accepted the two new props; `safeWindDir`/`safeShelter` locals gate all display on the match flag; removed the second "sheltered from" pill/arrow (Pro and Free teaser) and the now-unused `oppositeCompass` import; branched the subtitle by `isPro`; removed the hardcoded Icelandic sentence; added the "for {site}" / "updating" context line; fixed both shelter `aria-label`s to include the visible number; added the new `<details>` disclosure. `windLabel` text updated in place (single consumer, verified via repo-wide grep). Row selection/analytics (#467), table layout, Free3/Pro5, upgrade/manage actions, `ScoreLegend`, disclosure open/close state (`resultsOpen`) all untouched.
- `src/i18n/translations.common.js` (+35/-2): 7 new block-specific IS/EN key pairs, co-located with the existing related keys; `windLabel` wording updated for both languages. No key collides with any other translation file (verified by grep across all of `src/i18n/*.js`).

## Reported limitations (not fixed — out of scope / explicitly forbidden)

1. **8-vs-16-point compass mapping** (`src/lib/windUtils.js`'s `oppositeCompass` and `src/lib/compassUtils.js`'s `translateCompass` both only cover the 8 primary compass points — `["N","NE","E","SE","S","SW","W","NW"]`/`{N,NE,E,SE,S,SW,W,NW}`). For any of the 8 intermediate 16-point directions (NNE, ENE, ESE, SSE, SSW, WSW, WNW, NNW — which `degreesToCompass`'s own 16-point table can and does return), the Icelandic UI shows the raw English code untranslated (now visible on the single remaining pill, where it was previously visible on both). Not fixed, per C3's explicit instruction not to touch `oppositeCompass`/`translateCompass`.
2. **Color-threshold vs. label-threshold mismatch**: `Top5Leaderboard.jsx`'s own `shelterPillClass` colors at `<30` bad / `<=70` fair / `>70` good, while `getWeeklyShelterScore`'s own label thresholds are `>=75` "High" / `>=50` "Medium" / else "Low". A score of 71–74 renders the "good" (green) color while its label/descriptor is still "Medium", not "High" — a real, pre-existing visible inconsistency. Recorded only, per the prompt's explicit "record any mismatch as a limit, do not align thresholds under this copy task."

## Tests

- `src/components/Top5Leaderboard.windShelterCopy.test.jsx` — new, 23/23 pass. Uses the REAL merged `translations` object (`translations[lang]?.[key] ?? key`, matching `useT`'s own contract, per C5) — never `t = k => k`. Covers: key existence/parity/non-shadowing for all 7 new keys (`it.each`), non-actionable copy removed/corrected, the C1 stale-pairing guard (matched vs. mismatched cases), the removed second pill, both corrected `aria-label`s, the disclosure's structure/content/toggle behavior, and a regression guard for #467's native-button row selection.
- **C5 mutation-style verification** (read-only `git show HEAD:...` scratch copy of the pre-fix component, imported by a temporary, now-deleted test file — never a worktree reversal): confirmed 6 of the new test file's core assertions genuinely fail against the original code (Pro subtitle, hardcoded sentence, stale-pairing, second pill, aria-label-without-number, missing disclosure) before being deleted.
- `tests/e2e/wind-shelter-copy-ticket-469.spec.js` — new, 3/3 pass, real Chromium: IS phone touch (tap-opens the disclosure, accessibility-tree snapshot before/after via `ariaSnapshot()`), EN desktop (real native `Enter` key opens the `<summary>`, not jsdom; confirms the shelter pill's computed `cursor` is not `pointer`), and Free's locked teaser (honest "Unlock…" wording retained, non-interactive, disclosure still readable). Evidence: `docs/ai/tasks/ticket-469/evidence/{is-phone-pro-disclosure-open,en-desktop-pro-keyboard-disclosure,en-desktop-free-locked}.png`. Real screen readers and other engines/devices were not exercised.
- Existing regression: `Top5Leaderboard.analytics.test.jsx`, `App.weatherFinderSelection.test.jsx`, `scoring.shelterCallerDistinction.test.js`, plus 6 other App-level suites — 10 files, 95/95 pass, unmodified, no weakened assertion.
- `npx eslint` on all touched files — clean. `npm run build` — succeeds (pre-existing large-chunk warning only).

## Preserved boundaries

No change to `windUtils.js`, `compassUtils.js`, `shelterUtils.js`, `useForecast.js`, `scoring.js`, ranking/candidate selection, `relocationEngine`/`relocationService`, `features.js`/`RequireFeature.jsx`, checkout/storage, or any analytics event schema. `weekly_ranking_site_clicked`/`weekly_ranking_locked_viewed`/upgrade-CTA analytics untouched. No new dependency. No Git writes.

## Work-hour note (Rannís)

Retrospective agent-effort estimate only, not a logged timer: roughly 2.5–3 agent-hours (read-first audit of the wind/shelter/compass pipeline and existing copy, the component fix and its new test file including the C5 scratch mutation check, the real-browser accessibility-tree spec, and this report). Human/owner review time is not tracked here and unknown. This is not a payroll or grant-accounting record, and no such system was written to. The issue's Excel14/Drive workbook is provenance only and was not independently read as evidence.


## Ripley final-review clarification

The data-trace sentence saying "minus a stability bonus" above is a prose error: the existing formula adds stabilityBonus after subtracting windPenalty (then clamps). User-facing explanation is consistent with the actual formula. Stale-switch Chromium coverage, zero/missing regression coverage, generic-span ARIA naming and phone viewport evidence have the limitations recorded in result-review.md; PASS does not claim these were independently verified away.
