# #493 network-connection — bounded real-browser STUB round

Approved-prompt-v1.md section 5: one bounded real-browser check, Reykjavík
(Rauðavatn)↔Ísafjörður and Egilsstaðir↔Ísafjörður, both junction options,
confirming the shorter option is the real default, the largest-gap note
matches the real measured chainage per option, and swap/map/time-slider
all work — 360px width in Icelandic, 1280px width in English.

## How to re-run

```bash
npm run dev -- --port 5183 --strictPort   # separate terminal, left running
node docs/ai/tasks/ticket-493/network-connection/evidence/browser/gen-fixtures.mjs
node docs/ai/tasks/ticket-493/network-connection/evidence/browser/browser-check.mjs
```

- `gen-fixtures.mjs` calls the real, unmocked `api/winter-route-geometry.js`
  handler and `resolveMixedRingWestfjordsGeometry` directly (never
  hand-typed) and writes `fixtures.json`. Road/forecast values inside the
  data fixture are synthetic (fixed placeholder weather numbers) — only
  the structural fields that matter for this check (geometryId, lengthM,
  selectedOption, idButurSections, pointIds, pointChainageKm, identity
  fields) come from the real resolver.
- `browser-check.mjs` drives a real Chromium browser (Playwright) against
  the real dev build, stubbing only `/api/winter-route-geometry` and
  `/api/winter-route-data` with the fixtures above (every other external
  request is aborted). It asserts: both options render; the option whose
  `selectedOption` the real resolver actually returned as `default` is
  the one pre-selected; after switching to the other option, the page's
  own largest-gap text matches the real chainage-derived gap for THAT
  option; the time slider renders. Screenshots are written next to this
  README; `results.json` is the full pass/fail ledger.

## Result (last run, 2026-12-03)

8/8 checks passed:

- `rvk-isafjordur-360-is`: default `via-baulan` ("Um Bröttubrekku")
  correctly pre-selected (lengthM 403173.2 < 483572.1); after switching to
  `via-hrutafjordur`, the page shows "154,8 km" matching the real computed
  largest gap exactly.
- `egilsstadir-isafjordur-1280-en`: default `via-hrutafjordur`
  ("Via Hrútafjörður") correctly pre-selected (lengthM 796151.0 <
  816693.5); after switching to `via-baulan`, the page shows "78.6 km"
  matching the real computed largest gap exactly, and the real composed
  route line renders correctly on the map.

## One real bug this round caught and fixed (test fixture only, not production code)

`gen-fixtures.mjs`'s first draft built `forecast.window.expectedHours`
entries as `"<ISO-minute-string>Z"`; the frontend's own
`validForecastShape` (`src/pages/WinterRoute.jsx`) appends `:00Z` to each
hour string before `Date.parse`, so that shape produced an invalid date
and the data response was (correctly) rejected as malformed — this
surfaced as "Route base only..."/a screen-reader-only "Something went
wrong." inside the data region, not a crash. Fixed by matching the real
`toHourString` format (`api/_lib/winterRoute/forecastFetch.js`):
`YYYY-MM-DDTHH:00` (always `:00` minutes, no seconds). This was a bug in
this evidence script's own fixture generation, not in any production
file touched by this ticket.
