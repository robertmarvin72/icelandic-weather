# #462 wording implementation — CC report

Executed `docs/ai/tasks/ticket-462/implementation/approved-prompt-v1.md` (binding clarifications C1–C5) only. Text-only wording change plus one standalone carrier-composition fix. **No threshold, scoring, selection, recommendation, event-classification, or entitlement/analytics logic was touched.**

## Exact text changes (before → after)

| Key | Lang | Before | After |
|---|---|---|---|
| `safety_extreme_wind` (`src/i18n/weatherVoice/safety.js`) | IS | "Mjög hvassviðri er í spánni. Aðstæður geta verið varasamar. Athugaðu opinberar veðurviðvaranir áður en þú leggur af stað." | "Mjög mikill vindur er í spánni. Aðstæður geta verið varasamar. Athugaðu opinberar veðurviðvaranir áður en þú leggur af stað." |
| `safety_strong_wind` (same file) | IS | "Hvassviðri er í spánni. Skoðaðu aðstæður vel áður en þú ákveður næsta áfangastað." | "Mikill vindur er í spánni. Skoðaðu aðstæður vel áður en þú ákveður næsta áfangastað." |
| `routeHazardWindowPassingStorm` (`src/i18n/translations.routePlanner.js`) | EN | "A short passing storm is expected." | "A short spell of rough weather is expected." |
| `routeHazardWindowPassingStorm` | IS | "Stuttur veðurskafli gæti gengið yfir." | "Stuttur veðurskafli er í spánni." |
| `routeHazardWindowStormyPeriod` | EN | "A longer stormy period is expected in this window." | "A longer spell of rough weather is expected in this window." |
| `routeHazardWindowStormyPeriod` | IS | "Lengra stormaskeið er líklegt á þessu tímabili." | "Langvinnt slæmt veður er líklegt á þessu tímabili." |
| `routeHazardWindowRoughWeather` | both | unchanged | unchanged (pinned as-is per the approved prompt) |
| `routeEscapeStormTitle` (same file) | EN | "🚐 Escape the storm" | "🚐 Explore nearby weather options" |
| `routeEscapeStormTitle` | IS | "🚐 Forðastu óveðrið" | "🚐 Skoðaðu veðurkosti í nágrenninu" |
| `landingAdvisorMoveExtra` (`src/i18n/translations.landing.js`) | EN | "A longer storm period is likely on Route 1 toward Laugardalur." | "A longer spell of rough weather is likely on Route 1 toward Laugardalur." |
| `landingAdvisorMoveExtra` | IS | "Lengra stormaskeið er líklegt á Þjóðvegi 1 til Laugardal." | "Langvinnt slæmt veður er líklegt á Þjóðvegi 1 til Laugardal." |

EN literal fallbacks updated to match the live translations (these only render if a translation key is missing/falsy at runtime — not the normal path):
- `src/components/routePlannerDetailsHelpers.js` `getHazardWindowNarrative()` — `passingStorm`/`stormyPeriod` fallbacks updated; `roughWeather` fallback left untouched.
- `src/components/RoutePlannerCard.jsx:912` — `routeEscapeStormTitle` fallback updated (**C1**).

## C2 — owner-authorized pinned-text fixture updates (not a silent fixture edit)

Per the approved prompt's binding clarification C2, the owner pre-authorized editing exactly the two `text_is` fields (nothing else — no ids/levels/EN text) in the two files that pin the OLD safety copy verbatim for test purposes:
- `src/test-fixtures/weatherVoiceLedger.js` — `WEATHER_VOICE_SAFETY_LEDGER`, `safety_extreme_wind`/`safety_strong_wind` `text_is`.
- `src/lib/weatherVoiceVoiceLevel.test.js` — `APPROVED_SAFETY`, same two `text_is` fields.

Both now hold the new text shown above. No id, voice level, or EN text in either file was touched.

## Standalone carrier fix (`src/components/RoutePlannerCard.jsx`)

The local `buildRouteNarrative()` (lines ~924–975) used to unconditionally append `` ` á ${baseSite.name}.` `` to the hazard-window narrative line whenever a base site name was present:

```js
// before
if (shownHazardWindowNarrative && baseSite?.name) {
  parts.push(`${shownHazardWindowNarrative} á ${baseSite.name}.`);
} else if (shownHazardWindowNarrative) {
  parts.push(shownHazardWindowNarrative);
}

// after
if (shownHazardWindowNarrative) {
  parts.push(shownHazardWindowNarrative);
}
```

This hardcoded an Icelandic "á" into a line that may render in English, and appended the BASE site's name even when the shown window narrative came from the CANDIDATE. The sentence is already complete and punctuated — nothing is appended now. `baseSite` was genuinely unused afterward in this function, so it was removed from the function's parameter list and from the one call site (line ~995); `baseSite` itself remains used elsewhere in the component (verdict label, modal prop) and was not touched there. Window-type SELECTION (`bestHazardWindowNarrative || baseHazardWindowNarrative` — candidate wins, base is the fallback) is completely unchanged; this is a display-composition fix only. The dead exported `buildRouteNarrative` in `src/lib/routePlannerNarrative.js` (confirmed zero importers again this round) still has the same old pattern and was deliberately left untouched, per the approved prompt.

## C3 — canonical-tone test constants

`src/components/RoutePlannerCard.canonicalTone.test.jsx`: `EN_ESCAPE_TITLE`/`IS_ESCAPE_TITLE` constants updated to the new title text. No other change in that file — move/consider-shown vs. stay/unavailable-hidden assertions, and every other constant, are untouched.

## C4 — full stale-string sweep (`src/` and `tests/`)

Searched (case-insensitive) for: `passing storm`, `stormy period`, `storm period`, `stormaskeið`, `Stuttur veðurskafli gæti`, `Escape the storm`, `Forðastu óveðrið`, `Hvassviðri er í spánni`, plus a broader `Hvassviðri` sweep and a `" á " + site name` narrative-pattern sweep.

- **One live hit outside the files already listed above**: `tests/e2e/weather-voice-ticket-461.spec.js` pinned the old IS `safety_extreme_wind` string verbatim in its "IS phone 375" assertion. Updated to the new text (see browser-check section below for real-browser confirmation it now renders).
- **Zero remaining `Hvassviðri` occurrences** anywhere in `src/` or `tests/` after the edits above.
- **`" á ${...}.name}."` pattern**: the only remaining occurrence is the dead exported `buildRouteNarrative` in `src/lib/routePlannerNarrative.js` (zero importers, confirmed again) — intentionally left unchanged, per C4's own instruction to leave the dead helper alone.
- **`stormyPeriod`/`passingStorm` as TYPE IDENTIFIERS** (the string values `detectHazardWindow` returns/selects on, e.g. in `hazardWindow.js`, `routePlannerNarrative.js`'s `switch`, `routePlannerDetailsHelpers.js`'s `switch`) are untouched — these are enum values, not display copy, and detector selection logic is unmodified (see test evidence below).

## Tests added/updated

- **New** `src/lib/hazardWindowNarrative.test.js` — exercises the real `detectHazardWindow` with small synthetic hourly fixtures (wind-only / gust-only / rain-only / mixed causes) at 2h/4h/7h run lengths, proving `type`/`hours`/`factor` selection is byte-for-byte unchanged (`passingStorm`/1.1, `roughWeather`/1.3, `stormyPeriod`/1.6), and that BOTH live `getHazardWindowNarrative` implementations (`routePlannerNarrative.js`, used by `RoutePlannerCard.jsx`, and `routePlannerDetailsHelpers.js`, used by `RoutePlannerDetailsModal.jsx`) return identical, updated text in EN and IS. Also pins the exact new EN/IS copy against the live `translations` object, and tests the modal helper's English-literal-fallback path with an absent translation function.
- **`src/components/RoutePlannerCard.test.jsx`** — new describe block (`"RoutePlannerCard — hazard window narrative carrier, standalone sentence (Ticket 462)"`) with real translations (not the file's existing identity `t`): proves (a) different base vs. candidate window types still select the candidate's type (selection unchanged) and render as a standalone sentence with no appended `" á Base Camp"`/`" á <name>"` and no old-bug double text, in both EN and IS; (b) a base-only window (candidate has none) renders the base's sentence standalone; (c) the no-window case renders no hazard-narrative line at all.
- **`src/components/RoutePlannerCard.canonicalTone.test.jsx`** — constants updated (C3), no other change; existing move/consider/stay/unavailable assertions re-ran unchanged.
- **`src/pages/Landing.test.jsx`** — new describe block confirming the new `landingAdvisorMoveExtra` bilingual pair actually renders in its illustrative "Move" advisor-mock context (hero + matching screenshot card), in both EN (default) and IS (after the page's own language toggle), and that the old `storm period`/`stormaskeið` text is gone.
- **`tests/e2e/weather-voice-ticket-461.spec.js`** — the one stale pinned string (C4) updated to match.

## Commands run / results

- `npx vitest run <15 targeted files>` (weatherVoiceVoiceLevel, weatherVoiceLedger, WeatherVoiceVoiceLevelEntrypoints, useWeatherVoice.voiceLevel, hazardWindowNarrative [new], routePlannerNarrative, routePlannerDetailsHelpers, RoutePlannerCard [+canonicalTone +caution], RoutePlannerDetailsModal [+a11y], Landing, useWeatherVoice, weatherVoiceContentGuards, weatherVoiceEngine) → **321/321 passed**.
- `npx eslint <every touched app/test file>` → **clean, zero warnings/errors**.
- `npm run build` → **succeeds** (pre-existing >500kB main-chunk size warning, unrelated to this change).
- A full-repo `npx vitest run` (every test file, 332 files / 9213 tests) was also run as an additional check beyond the targeted set above: **9207 passed, 6 failed**. All 6 failures are in files this ticket never touched and are unrelated to wording: `src/pages/WinterRoute.test.jsx` (one pre-existing jsdom focus-retention assertion) and three `api/_lib/winterRoute/*NetworkRoute.test.js` files ("real geometry API" tests that time out at 30s — network-dependent, not exercised by this change). None of the six touch Weather Voice, Route Planner, Landing, i18n, or hazard-window code. Confirms this round introduced zero new failures anywhere in the suite.

## Browser check (mocked, no live calls)

Ran the existing `tests/e2e/weather-voice-ticket-461.spec.js` via `playwright.ticket461voice.config.js` against the production build just created (`vite preview`, fully mocked `/api/*`), covering **EN desktop (1280×900)** and **IS phone (375×800)**, per the approved prompt's "one small mocked EN-desktop+IS-phone browser run" requirement.

- **The assertion directly relevant to this ticket passed in both languages**: the real Chromium page rendered the EN safety text unchanged, and rendered the **new** IS `safety_extreme_wind` text exactly — confirmed from the test's own page snapshot: `„Mjög mikill vindur er í spánni. Aðstæður geta verið varasamar. Athugaðu opinberar veðurviðvaranir áður en þú leggur af stað.“` under "TJALDUR SEGIR".
- **All three tests in that spec then failed on a later, unrelated assertion** (`getByText(/^(Stay put|Move camp|Consider moving)$/)` / its IS equivalent): the homepage now renders `HomeDecisionCard`'s `#518A` neutral `"Not enough data to compare right now"` state for this spec's single-day fixture, instead of a stay/move/consider verdict. This is a **pre-existing, out-of-scope regression from an earlier-shipped ticket (#518A's scoring-availability/window-completeness rule)**, not something introduced by this round: `git log` shows this spec file has not been touched since the original #461 commit, which predates #517/#518/#518A. Per this ticket's own scope boundary and STOP condition, fixing a scoring/window-completeness interaction is out of scope for a wording-only ticket — reported here, not fixed. The text-rendering proof this ticket actually needed is already captured above, from the same run.

## Numeric/selection files confirmed untouched

No edit was made to `src/lib/hazardWindow.js`, `src/lib/scoring.js`, `src/lib/comparisonUtils.js`, `src/lib/relocationEngine.js`, `src/lib/weatherFinderRanking.js`, `src/lib/routeRisk.js`, `src/hooks/useWeatherVoice.js`, `src/lib/weatherVoiceRules.js`, `src/lib/weatherVoiceEngine.js`, or any message id/condition enum/voice-level/priority table — confirmed by the new `hazardWindowNarrative.test.js`'s direct detector assertions (type/hours/factor unchanged) and by `git status`/diff review before finalizing.

## Scope discipline

No new dependency, no live weather/provider call outside the existing mocked browser spec, no secret/`.env` read, no commit/push/stage/deploy/stash/reset/restore/checkout/index/worktree mutation. Read-only Git inspection only. Changes are confined to: the two safety `text_is` fields, the four route-planner/landing translation keys (both languages) plus their three EN literal fallbacks, the local carrier-composition fix and its one call site, the two owner-authorized pinned test fixtures, the one stale e2e string, and new/updated focused tests.

Next: Jonesy's `result-review.md` at `docs/ai/tasks/ticket-462/implementation/result-review.md`, then Ripley's final assessment.
