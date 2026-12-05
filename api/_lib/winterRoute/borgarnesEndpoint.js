// api/_lib/winterRoute/borgarnesEndpoint.js
//
// Ticket #493 borgarnes-network (approved-prompt-v1.md, P1/O1/U1). ONE
// shared Borgarnes endpoint reader, used by every consumer that needs the
// Borgarnes point (borgarnesRingRoute.js, mixedRingWestfjordsRoute.js, and
// both API handlers) -- deliberately a SINGLE source, not the "literal
// duplicate per module" convention used elsewhere in this directory,
// because P1 requires exactly one reader so ring/mixed dispatch can never
// drift onto two different coordinates for the same place.
//
// Borgarnes's approved approach point is NOT a new coordinate: it is
// `sourceId=2819`'s own last vertex, already retained in the production
// tier-2 ring dataset (name "Borgarnes-Baulan", IdButur 904040037) --
// confirmed in ticket #493 west-coverage's own real `composeGeometryPath`
// run (Rauðavatn->Borgarnes 66416.3 m, Borgarnes->Baulan 34475.0 m) and
// independently re-confirmed by Jonesy's RESULT_REVIEW. Read from the
// dataset every call (never a hardcoded float duplicate), with a runtime
// assertion against the approved literal value so a future dataset change
// at this sourceId is a hard failure here, not a silent drift.
export const BORGARNES_ENDPOINT_SOURCE_ID = 2819;
const BORGARNES_ENDPOINT_NATIVE_X = 361119.191;
const BORGARNES_ENDPOINT_NATIVE_Y = 454127.5752;
export const BORGARNES_PLACE_ID = "borgarnes";

export function borgarnesEndpointPoint(tier2) {
  const line = tier2.lines.find((l) => l.sourceId === BORGARNES_ENDPOINT_SOURCE_ID);
  const v = line.vertices.at(-1);
  if (v.x !== BORGARNES_ENDPOINT_NATIVE_X || v.y !== BORGARNES_ENDPOINT_NATIVE_Y) {
    throw new Error("borgarnesEndpointPoint: retained dataset vertex no longer matches the approved Borgarnes coordinate");
  }
  return { placeId: BORGARNES_PLACE_ID, x: v.x, y: v.y };
}

// U1 -- Kjalarnes and Hafnarfjall are REUSED, already-approved literal
// points (O1), not new coordinates/places: each sits at a junction of two
// independently-digitized source lines sharing the identical native XY
// (both pairs independently re-confirmed against the real dataset this
// round):
//   - Kjalarnes: sourceId=3025 vertex 0 === sourceId=49285 vertex 2, both
//     IdButur 903030037. 3025/vertex 0 is the registry's own canonical
//     reference (first occurrence in the Reykjavík->Borgarnes route order);
//     49285/vertex 2 is the confirmed-identical alternate, recorded here
//     for provenance only, not a second registry entry.
//   - Hafnarfjall: sourceId=47042 vertex 0 === sourceId=3741 vertex 4. U1:
//     nearIdButur stays Hafnarfjall (804020037, the real on-route name at
//     this coordinate), but the alternate line is "Melasveit" (IdButur
//     904010037) -- a DIFFERENT real road section sharing the same literal
//     junction XY. This boundary is recorded so a future road-closure
//     guard never treats Hafnarfjall+Melasveit as one uniform section.
//     47042/vertex 0 is the registry's own canonical reference, same
//     "first occurrence in route order" rule as Kjalarnes above. Per U1,
//     this is NOT a THROSKULDAR/ROAD68-style IdButur-presence guard --
//     membership here is plain literal-XY coordinate presence, same as
//     every other point in this registry.
//
// WGS84 lat/lon computed offline with the same EPSG:3057->WGS84 inverse
// formula as src/lib/winterRouteProjection.js (never imported here --
// bundler boundary -- independently re-verified in
// borgarnesRingRoute.test.js, the same technique every sibling test file
// in this directory already uses).
export const BORGARNES_FORECAST_POINTS = [
  {
    id: "borgarnes-route", labelIs: "Borgarnes", labelEn: "Borgarnes",
    lat: 64.55996249687668, lon: -21.89753370648948,
    sourceId: BORGARNES_ENDPOINT_SOURCE_ID, vertexIndex: 2,
    nativeX: BORGARNES_ENDPOINT_NATIVE_X, nativeY: BORGARNES_ENDPOINT_NATIVE_Y, nativeZ: 0,
  },
  {
    id: "borgarnes-kjalarnes-route", labelIs: "Kjalarnes", labelEn: "Kjalarnes",
    lat: 64.24274347301586, lon: -21.829313355664972,
    sourceId: 3025, vertexIndex: 0,
    nativeX: 362804.64, nativeY: 418651.23, nativeZ: 0,
  },
  {
    id: "borgarnes-hafnarfjall-route", labelIs: "Hafnarfjall", labelEn: "Hafnarfjall",
    lat: 64.42797036577274, lon: -21.956198250068013,
    sourceId: 47042, vertexIndex: 0,
    nativeX: 357621.5519, nativeY: 439559.3877, nativeZ: 0,
  },
];
export const BORGARNES_ROUTE_POINT = BORGARNES_FORECAST_POINTS[0];
// Ticket #493 akranes-network, O1 -- named exports so Akranes's own
// resolver can reuse these exact registry entries (same id/source/
// vertex/native/WGS84), never a duplicate with a new id.
export const BORGARNES_KJALARNES_POINT = BORGARNES_FORECAST_POINTS[1];
export const BORGARNES_HAFNARFJALL_POINT = BORGARNES_FORECAST_POINTS[2];
