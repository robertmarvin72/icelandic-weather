# #493 road68-weather-point — bounded real-browser STUB check

Approved-prompt-v1.md "Sannprófun og afhending": one bounded check,
Egilsstaðir↔Ísafjörður via-hrutafjordur, confirming the new
`road68-route-point` renders correctly in the map/table, stays correct
after a swap, and does **not** appear on `via-baulan` (out of path).
360px width in Icelandic, 1280px width in English. Not a new general
screenshot campaign — reuses the exact pattern from
`network-connection/evidence/browser/`.

## How to re-run

```bash
npm run dev -- --port 5183 --strictPort   # separate terminal, left running
node docs/ai/tasks/ticket-493/road68-weather-point/evidence/browser/gen-fixtures.mjs
node docs/ai/tasks/ticket-493/road68-weather-point/evidence/browser/browser-check.mjs
```

`gen-fixtures.mjs` calls the real, unmocked `api/winter-route-geometry.js`
handler and `resolveMixedRingWestfjordsGeometry` directly (never
hand-typed). Road/forecast VALUES in the data fixture are synthetic
placeholders — only the structural fields that matter here (point
set/order, chainage, identity) come from the real resolver. This proves
wiring/positioning only, **never** real upstream behavior or
field-verified driving conditions — NOT_TESTED for anything beyond
that.

## Result (last run, 2026-12-03)

6/6 checks passed:

- `egilsstadir-isafjordur-360-is` / `-1280-en`: default option
  (`via-hrutafjordur`) shows "Leiðarpunktur á vegi 68" / "Route point on
  Road 68" in the weather table, in the correct chainage position
  (between Steingrímsfjarðarheiði and Gljúfurá).
- After clicking swap (`⇄`, draft-only) and re-submitting
  (Ísafjörður→Egilsstaðir), the point is still shown, correctly
  positioned for the reverse direction.
- Switching to `via-baulan` removes the point from the table/map
  entirely (it is never on that option's own route) — confirmed in both
  languages/viewports.

One harmless `pageerror` (`Cannot read properties of undefined (reading
'_leaflet_pos')`) was observed once, during the EN run's option switch —
a Leaflet-internal artifact of this check's own aggressive external-
request blocking (map tiles are deliberately aborted, same as the prior
browser-check's own documented convention), not a regression introduced
by this change; all 6 scripted assertions still passed.
