# #510 — real-browser proof (Ferðaveður/Route Weather rename + /route-weather move)

## Why this script, not the existing `tests/e2e/winter-route-ticket-{486,491,502,503}.spec.js`

The approved prompt's own note #8 asked to try those four specs first
(after the anchored `goto` update), reusing them in place of an ad-hoc
script if they still run. They don't, for reasons that predate and are
unrelated to #510 — confirmed by running `git stash` and re-running the
unmodified HEAD versions of the files, which fail identically:

- `winter-route-ticket-486.spec.js` / `winter-route-ticket-491.spec.js`:
  `gotoPage()` clicks a `"Fastar veðurleiðir"` ("Fixed weather routes")
  button that ticket #492's own direct-flow round removed from the app
  entirely. Every test times out on that `.click()`.
- `winter-route-ticket-502.spec.js` / `winter-route-ticket-503.spec.js`:
  their own `selectPlace()` helper calls `.selectOption()`, which only
  works on a native `<select>`. The Frá/Til fields are a text/combobox
  input since ticket #502's own later rework — `.selectOption()` throws
  `Element is not a <select> element`.

Only the `page.goto("/winter-route")` lines and the `test.describe` title
strings were changed in those four files (per the approved prompt — "ekki
endurvinna gömul próf að öðru leyti"); the underlying staleness is a
pre-existing gap, not something this round introduced or is scoped to
fix. Full run log: `npx playwright test tests/e2e/winter-route-ticket-486.spec.js
tests/e2e/winter-route-ticket-491.spec.js tests/e2e/winter-route-ticket-502.spec.js
tests/e2e/winter-route-ticket-503.spec.js` — 31 failed, 0 passed, all for
the two reasons above (confirmed element-by-element in the run output).

This script (`browser-check.mjs`) drives the real, current "Velja staði"
combobox UI instead, against a real dev server, stubbing
`/api/winter-route-geometry`/`/api/winter-route-data` the same way the
ticket-493/ticket-509 ad-hoc evidence scripts already do.

```bash
npm run dev -- --port 5185 --strictPort   # separate terminal, left running
node docs/ai/tasks/ticket-510/evidence/browser/browser-check.mjs
```

## Result (last run, 2026-12-12)

**19/19 checks passed.** Chromium (bundled with `@playwright/test`),
headless.

- `1280-is-footer-nav-and-flow` (desktop, Icelandic): the footer link
  reads "Ferðaveður" and points to `/route-weather`; clicking it
  navigates there; the default `<title>`/h1 read "Ferðaveður"; selecting
  Búðardalur→Hólmavík and clicking "Sýna leið" updates both to
  "Búðardalur → Hólmavík · Ferðaveður · Eltum Veðrið" /
  "Búðardalur → Hólmavík"; the forecast-time picker, the map (visible by
  default at this width — see below), and ticket #508's compact
  road-condition grouping (the closed section shown by default, the
  "Sjá alla vegkafla" disclosure for the rest) all render.
- `375-en-mobile-flow` (mobile, English): same flow in English at
  375px — footer link "Route Weather" → `/route-weather`; title "Route
  Weather · Chase the Weather" before, route name + service + brand
  after; the mobile map-open toggle opens a real Leaflet container;
  #508's grouping again shows the closed section by default; no
  horizontal scroll.
- `old-path-notfound`: `/winter-route` no longer renders the WinterRoute
  page — the accepted, owner-approved consequence from the approved
  prompt's note #6 (no redirect), checked rather than assumed.

### Two things found and corrected while writing this script (not glossed over)

1. The first fixture draft used a bare ring south/north pair
   (Reykjavík↔Selfoss) and a single dummy `coordinates` point (the same
   value the jsdom unit fixtures use, where it doesn't matter because
   Leaflet is mocked there). In a REAL browser this produced two honest
   but unhelpful states: the pair turned out not to be data-eligible in
   the real app (showed "not yet connected" instead of weather/road
   data), and the single coordinate made the real map show "Kort ekki
   tiltækt fyrir þessa leið" (map not available). Neither is a #510 bug —
   switched to the same Búðardalur↔Hólmavík data-connected fixture shape
   `WinterRoute.test.jsx`'s own Ticket #503 block uses, with 3 real
   EPSG:3057-range coordinates.
2. The desktop map check first tried to click a `"Sjá leið á korti"`
   button that doesn't exist in the accessibility tree at 1280px — by
   design (`WinterRouteMap.jsx`: the toggle button is wrapped in
   `md:hidden`; desktop shows the map panel automatically). Fixed by
   removing that click and asserting the map directly at desktop width,
   keeping the click only for the mobile scenario where the toggle is
   real.

### Not covered here

No real device, no Playwright WebKit, no production/real upstream. Lint
and build are covered separately (see `cc-report.md`), not by this
script.
