# #493 akranes-network — bounded real-browser STUB check

## M1 correction note (approved-prompt-v2.md)

Not re-run for the M1 J1-vertex fix: both pairs checked here (Akranes↔
Borgarnes, Akranes↔Ísafjörður) resolve via **J2**, which the bug never
touched — confirmed unaffected, byte-identical lengths before/after.
Jonesy's own result-review (N5) already noted Playwright would not have
caught M1 anyway (it never asserted a specific length, only structural
shape/radios/swap/map); the real catch was the backend's own `measure.mjs`
figures not matching the approved prompt's own cited reference numbers.

Approved-prompt-v1.md "Sannprófun og afhending": one bounded check,
Akranes↔Borgarnes (ring kind, south-only — no option radios) and
Akranes↔Ísafjörður (mixed kind, both options), options per measured
offer, swap ends, map/points/færð/valkostir and time-slider consistent.
360px width in Icelandic, 1280px width in English. Reuses the exact
pattern from `borgarnes-network/evidence/browser/`.

## How to re-run

```bash
npm run dev -- --port 5183 --strictPort   # separate terminal, left running
node docs/ai/tasks/ticket-493/akranes-network/evidence/browser/gen-fixtures.mjs
node docs/ai/tasks/ticket-493/akranes-network/evidence/browser/browser-check.mjs
```

`gen-fixtures.mjs` calls the real, unmocked `api/winter-route-geometry.js`
handler and `resolveAkranesNetworkGeometry` directly (never hand-typed).
Road/forecast VALUES in the data fixtures are synthetic placeholders —
only the structural fields that matter here (point set/order, chainage,
identity) come from the real resolver. This proves wiring/positioning
only, **never** real upstream behavior or field-verified driving
conditions — NOT_TESTED for anything beyond that. Drives the real
"Velja staði" UI entrypoint (never a new isolated endpoint-only stub).

## Result (last run, 2026-12-05)

**13/13 checks passed.**

- `akranes-borgarnes-360-is`: Akranes↔Borgarnes is a ring-kind pair with
  only **one** real offered option (south, via J2) — 0 option radios
  rendered, in either direction. The page's own largest-gap figure
  matches the real computed value exactly (20.4km, both directions —
  the Hafnarfjall↔Borgarnes gap, the largest on this short route). The
  mobile map (closed by default below 768px) opens via "Sjá leið á
  korti" and renders the real Leaflet container.
- `akranes-isafjordur-1280-en`: Akranes↔Ísafjörður is a mixed-kind pair
  with both options offered — 2 radios rendered, "Via Bröttubrekka"
  (via-baulan, through J2) pre-selected by default — the real measured
  shorter option. Switching to the other option (via Hrútafjörður)
  updates the largest-gap figure to the real computed 106.3km (the
  pre-existing, unrelated Ísafjörður/Djúp gap). The map renders
  automatically at this desktop width. After swap, both directions
  still correctly offer both options.

One harmless `pageerror`
(`Cannot read properties of undefined (reading '_leaflet_pos')`) was
observed once, during the EN run's option switch — the same documented
Leaflet-internal artifact of this check's own aggressive external-
request blocking already noted in prior rounds' own README files, not a
regression introduced by this change; all 13 scripted assertions still
passed.

### Two real bugs this round's own required checks caught (not false alarms)

Both were caught by the component-level tests and this browser check
during THIS round's own development, before being fixed — not
hypothetical risks:

1. A ghost-point bug: `akranes->isafjordur` (via-baulan) initially
   wrongly matched `throskuldar-south-route` by literal coordinate
   alone, with the real IdButur (907000037) absent from that route's
   own idButurList — the exact failure mode the pre-existing F2 fix
   (from an earlier round) exists to prevent, reproduced here because
   `akranesNetworkRoute.js`'s own new point-scanning loop hadn't yet
   been given the same guard. Fixed by duplicating the same
   `THROSKULDAR_IDS`/`ROAD68_POINT_IDS` IdButur-presence guard.
2. `classifyWinterRouteGeometryResponse` (src/lib/winterRouteGeometryResponse.js)
   only recognized the bridge and mixed-ring-Westfjords pairs as
   "cross-tier" (`tier: null` + exactly 2 `components`) — Akranes pairs
   were never added, so every real Akranes response was rejected as
   malformed (`ERROR` outcome) despite being perfectly valid, and
   Akranes pairs also need EITHER 2 OR 3 components (ring/Borgarnes vs
   Westfjords destinations), never a fixed 2. Fixed by adding
   `isAkranesNetworkPair` to the cross-tier check with its own
   destination-kind-aware expected component count.
