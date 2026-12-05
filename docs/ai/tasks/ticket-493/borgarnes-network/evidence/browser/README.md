# #493 borgarnes-network — bounded real-browser STUB check

Approved-prompt-v1.md "Markviss sannprófun og afhending": one bounded
check, Borgarnes↔Selfoss (ring, south-only — no option radios) and
Borgarnes↔Ísafjörður (mixed, both options), options per measured offer,
swap ends, map/points/færð and time-slider consistent. 360px width in
Icelandic, 1280px width in English. Not a new general screenshot
campaign — reuses the exact pattern from
`network-connection/evidence/browser/` and
`road68-weather-point/evidence/browser/`.

## How to re-run

```bash
npm run dev -- --port 5183 --strictPort   # separate terminal, left running
node docs/ai/tasks/ticket-493/borgarnes-network/evidence/browser/gen-fixtures.mjs
node docs/ai/tasks/ticket-493/borgarnes-network/evidence/browser/browser-check.mjs
```

`gen-fixtures.mjs` calls the real, unmocked `api/winter-route-geometry.js`
handler and `resolveBorgarnesRingGeometry`/`resolveMixedRingWestfjordsGeometry`
directly (never hand-typed). Road/forecast VALUES in the data fixtures
are synthetic placeholders — only the structural fields that matter here
(point set/order, chainage, identity) come from the real resolvers. This
proves wiring/positioning only, **never** real upstream behavior or
field-verified driving conditions — NOT_TESTED for anything beyond that.

A new endpoint stub alone does not prove real routing (same caution the
approved prompt itself raises) — this is why the checks below exercise
the real, unmocked `WinterRoute.jsx` component against real resolver
output, not a hand-built fixture shaped to pass.

## Result (last run, 2026-12-04)

**13/13 checks passed.**

- `borgarnes-selfoss-360-is`: Borgarnes↔Selfoss is a ring pair with only
  **one** real offered option (south) — 0 option radios rendered, in
  either direction. The page's own largest-gap figure matches the real
  computed value exactly (48.1km forward / 48.0km reverse). The mobile
  map (closed by default below 768px, per `WinterRouteMap.jsx`) opens via
  "Sjá leið á korti" and renders the real Leaflet container with the
  correct point markers.
- `borgarnes-isafjordur-1280-en`: Borgarnes↔Ísafjörður is a mixed pair
  with both options offered — 2 radios rendered, "Via Bröttubrekka"
  (via-baulan) pre-selected by default (Borgarnes sits right at the
  Baulan junction, so via-baulan is the real, measured shorter option).
  Switching to the other option (via-hrútafjörður) updates the largest-gap
  figure to the real computed 106.3km. The map renders automatically at
  this desktop width (≥768px), with the correct point markers in order
  (Borgarnes, Norðurá, Bröttubrekka, Búðardalur, Svínadalur, Gilsfjörður,
  Klettsháls, Flókalundur, Dynjandisheiði, Gemlufallsheiði, Ísafjörður).
  After swap, both directions still correctly offer both options.

One harmless `pageerror`
(`Cannot read properties of undefined (reading '_leaflet_pos')`) was
observed once, during the EN run's option switch — the same documented
Leaflet-internal artifact of this check's own aggressive external-request
blocking already noted in the road68-weather-point round's own README,
not a regression introduced by this change; all 13 scripted assertions
still passed.

### A real bug this check caught (not a false alarm)

The first run of this check failed on the very first scenario: after
selecting Borgarnes↔Selfoss and submitting, the page showed the
"Leiðargrunnur; veður og færð fyrir þessa leið eru ekki enn tengd." base
disclaimer instead of real weather/road data — `/api/winter-route-data`
was never called at all. Root cause: `WinterRoute.jsx`'s own
`isDataEligible` check only recognized the frozen 18-direction
`isRingOptionPair` and `isMixedRingWestfjordsPair` — the new
Borgarnes<->ring-place pairs (their own separate `isBorgarnesRingPair`
predicate) were never added to that gate, so a real `GEOMETRY_ONLY`
response with a resolved `selectedOption` never triggered the data
fetch. This is exactly the kind of wiring gap the approved prompt's own
"ein bounded raunvafra-STUB lota" requirement exists to catch — no unit
test in this round's own suite caught it, because every unit-level
fixture either used a synthetic `status:"unsupported"` response (never
reaching the `isDataEligible` branch at all) or called the resolver
functions directly (bypassing the component entirely). Fixed in
`src/pages/WinterRoute.jsx` (new `isBorgarnesPair`/`borgarnesSelectedOption`
wired into the same `isDataEligible`/`dataOption` logic as the existing
ring/mixed pairs) and covered by two new focused component tests in
`src/pages/WinterRoute.test.jsx` (demonstrated red→green against this
exact fix).
