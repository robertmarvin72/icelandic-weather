# #516 — R1 correction: Brochure's demo period wording — CC report

Executed `approved-prompt-v2.md` (R1-only correction to `approved-prompt-v1.md`,
whose own `cc-report.md` and implementation are otherwise untouched and
preserved as-is).

## What was wrong (Jonesy's result-review R1)

`InstantComparison`'s local (no `externalState`, i.e. Brochure's static demo)
wind-row qualifier reused `weatherFinderPeriodLine` ("First 3 forecast days,
**including today**" / IS "...**dagurinn í dag meðtalinn**"), the same text
the real homepage path uses. Brochure's demo rows carry **fixed** dates
(`2026-06-10`..`12`) that are never "today" — rendering that phrase next to
them was a false, user-visible claim, and nothing on the page said the dates
were an example.

## Fix

Branch the wind-row period text on which mode `InstantComparison` is in:

- **External mode** (`externalState` present — the real homepage path, if
  ever wired): unchanged, still `weatherFinderPeriodLine` interpolated with
  the real window length — that wording is actually true there.
- **Local mode** (no `externalState` — Brochure's own demo): now uses a new
  translated key, `icWindExamplePeriod` — EN "Example: {n} sample days", IS
  "Dæmi: {n} dagar" — interpolated with the same `windDisplay.dates.length`.
  Never calls the fixed dates "today", "current", or "live".

## Files changed

- **`src/i18n/translations.common.js`** — one new key, IS+EN:
  `icWindExamplePeriod` (placed next to the existing `ic*` keys this
  component already uses, e.g. `icTempQualifier`).
- **`src/components/InstantComparison.jsx`** — `windPeriodText`'s computation
  now branches: `externalState ? weatherFinderPeriodLine : icWindExamplePeriod`
  (both interpolated with `windDisplay.dates.length`). This is the only
  production-code line changed. Everything else from v1 — the
  `windDisplay`/`windAvailable` computation itself, `SiteCard`'s rendering,
  `buildDeltaText`'s wind-percentage omission, rain/temp rows/qualifier,
  classification/selection/CTA/analytics — is untouched.
- **`src/components/InstantComparison.windDisplay.test.jsx`** — added one
  assertion to the existing external-mode period test confirming the example
  wording is **never** inherited there, and a new describe block
  ("#516 R1: Brochure's exact fixed demo dates never claim 'including
  today'") rendering the real component with Brochure's own exact fixture
  values (same dates/windMax/site names as `src/pages/Brochure.jsx`'s
  `MOCK_CURRENT_ROWS`/`MOCK_NEARBY_ROWS`), in both languages: confirms the
  example wording renders, "including today"/"dagurinn í dag meðtalinn" is
  absent, the previously-verified means (8.0/3.0) are unchanged, and the
  wind-percentage delta stays absent.
- **`tests/e2e/comparison-wind-display-ticket-516.spec.js`** — updated the
  two existing Brochure browser-check assertions (reused config/tooling, no
  new harness) to additionally check for the example wording and the absence
  of "including today"/"dagurinn í dag meðtalinn".

No other file touched this round. `Brochure.jsx`'s fixture dates themselves
(already fixed/explicit since v1), `useComparisonState.js`,
`comparisonWindDisplay.js`, `HomeDecisionCard.jsx`, `App.jsx`,
`translations.routePlanner.js`, and `comparisonUtils.js` are unchanged.

## Before / after (exact rendered text)

| | Before (v1) | After (R1) |
|---|---|---|
| Brochure EN | "Average daily max wind, First 3 forecast days, including today" | "Average daily max wind, Example: 3 sample days" |
| Brochure IS | "Meðaltal daglegra vindhámarka, Fyrstu 3 spádagar, dagurinn í dag meðtalinn" | "Meðaltal daglegra vindhámarka, Dæmi: 3 dagar" |
| Homepage (external mode, real candidate) | "...First 3 forecast days, including today" | **unchanged** — same text, same key |

## Test results

- `src/components/InstantComparison.windDisplay.test.jsx`: 12/12 passing (10
  pre-existing from v1 + 1 new assertion on an existing test + 2 new tests in
  the new R1 describe block).
- `src/components/InstantComparison.analytics.test.jsx` /
  `.tempQualifier.test.jsx`, `src/components/HomeDecisionCard.test.jsx`,
  `src/lib/comparisonWindDisplay.test.js`, `src/hooks/useComparisonState.test.js`,
  `src/lib/comparisonUtils.test.js` — all pre-existing, **unmodified**, rerun
  as regression checks.
- Combined focused bundle (7 files): **149/149 passing.**

Lint: clean (`npm run lint`). Build: succeeds (`npm run build`).

Per the approved prompt's own instruction, no full-suite rerun was performed
this round (copy-only fix, no data/decision/provider change) — the v1
report's full-suite result (8973/8977 passing, 4 pre-existing unrelated
live-network winter-route failures) is attributed to that prior round, not
independently re-verified or re-claimed here.

## Browser check (retained, reused config/tooling, no new harness)

Reran the existing `playwright.ticket516.config.js` +
`comparison-wind-display-ticket-516.spec.js` (production build, fully mocked
`/api/*`, 0 live calls):

- **Brochure EN + IS** (2/2 passing): both site cards now read "Average
  daily max wind, Example: 3 sample days" / "Meðaltal daglegra vindhámarka,
  Dæmi: 3 dagar"; "including today"/"dagurinn í dag meðtalinn" confirmed
  absent from the page. Screenshot
  (`outputs/ticket-516-browser-evidence/brochure-en-desktop.png`) visually
  re-confirmed.
- **Homepage candidate comparison** (3/3 passing, EN desktop divergence, IS
  phone 375, EN desktop raw-missing): reran to confirm the external-mode
  wording and all other v1 behavior is byte-for-byte unaffected by this
  change — still "First 3 forecast days, including today", same raw means,
  same canonical recommendation.

Preview server (port 4466) confirmed no active listener after the run.

## Scope confirmation

`git status --porcelain` after this round (cumulative since v1, nothing
committed yet):

```
 M docs/ai/CURRENT.md
 M src/App.jsx
 M src/components/HomeDecisionCard.jsx
 M src/components/HomeDecisionCard.test.jsx
 M src/components/InstantComparison.jsx
 M src/hooks/useComparisonState.js
 M src/i18n/translations.common.js
 M src/i18n/translations.routePlanner.js
 M src/pages/Brochure.jsx
?? docs/ai/tasks/ticket-516/
?? outputs/ticket-516-browser-evidence/
?? playwright.ticket516.config.js
?? src/components/InstantComparison.windDisplay.test.jsx
?? src/hooks/useComparisonState.test.js
?? src/lib/comparisonWindDisplay.js
?? src/lib/comparisonWindDisplay.test.js
?? tests/e2e/comparison-wind-display-ticket-516.spec.js
```

This R1 round itself touched only `translations.common.js` (new key),
`InstantComparison.jsx` (one branched computation), its own test file, and
the existing Playwright spec's two Brochure assertions — everything else in
that list is unchanged from v1 (already reported in `cc-report.md`). No
data/decision/helper/date-alignment/raw-mean/units/visibility/paywall/score/
candidate-selection/chips/CTA/analytics/wind-%-omission change. No
`git stash`/`reset`/`worktree`/index mutation, no secrets/.env, no live
weather call, no new dependency, no Git/Drive/GitHub write, no deployment.

## Retained limitations (unchanged from v1, not re-litigated here)

Per the approved prompt's own instruction: #461 is already closed under its
separate accepted scope and is **not** reopened by this correction (v1's own
report's "remains open" framing referred to #516 itself, not a reopening of
#461). #517/#518/#442 remain untouched, separately tracked followups. The
accepted raw-vs-decision contradiction is unchanged.

Next: Jonesy rechecks R1 only at `docs/ai/tasks/ticket-516/result-review-r1.md`,
then Ripley final. Any third round needs the README owner checkpoint.
