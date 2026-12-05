// api/_lib/winterRoute/borgarnesEndpoint.test.js
// Ticket #493 borgarnes-network (approved-prompt-v1.md, P1/O1/U1) --
// dedicated unit tests for the one shared Borgarnes endpoint reader and
// the three new forecast-point registry entries.
// @vitest-environment node
import { describe, it, expect } from "vitest";
import {
  BORGARNES_ENDPOINT_SOURCE_ID,
  BORGARNES_PLACE_ID,
  borgarnesEndpointPoint,
  BORGARNES_FORECAST_POINTS,
  BORGARNES_ROUTE_POINT,
} from "./borgarnesEndpoint.js";
import { loadGeometryDataset } from "./geometryDataset.js";

// Independent re-derivation of the same offline Lambert Conformal Conic
// 2SP inverse (GRS80), copied verbatim from the sibling test files in
// this directory (bridgeRoute.test.js/mixedRingWestfjordsRoute.test.js).
const A_ELL = 6378137.0, F_ELL = 1 / 298.257222101, E2_ELL = F_ELL * (2 - F_ELL), E_ELL = Math.sqrt(E2_ELL);
const LAT0 = (65 * Math.PI) / 180, LON0 = (-19 * Math.PI) / 180, LAT1 = (64.25 * Math.PI) / 180, LAT2 = (65.75 * Math.PI) / 180;
const X0 = 500000, Y0 = 500000;
function mFunc(phi) { return Math.cos(phi) / Math.sqrt(1 - E2_ELL * Math.sin(phi) ** 2); }
function tFunc(phi) { const s = Math.sin(phi); return Math.tan(Math.PI / 4 - phi / 2) / ((1 - E_ELL * s) / (1 + E_ELL * s)) ** (E_ELL / 2); }
const m1 = mFunc(LAT1), m2 = mFunc(LAT2), t0 = tFunc(LAT0), t1 = tFunc(LAT1), t2 = tFunc(LAT2);
const N_LCC = (Math.log(m1) - Math.log(m2)) / (Math.log(t1) - Math.log(t2));
const FF = m1 / (N_LCC * t1 ** N_LCC);
const RHO0 = A_ELL * FF * t0 ** N_LCC;
function inverseWgs84(x, y) {
  const dx = x - X0, dy = RHO0 - (y - Y0);
  const rho = Math.sign(N_LCC) * Math.hypot(dx, dy);
  const theta = Math.atan2(dx, dy) / N_LCC;
  const t = (rho / (A_ELL * FF)) ** (1 / N_LCC);
  let phi = Math.PI / 2 - 2 * Math.atan(t);
  for (let i = 0; i < 10; i++) {
    const s = Math.sin(phi);
    phi = Math.PI / 2 - 2 * Math.atan(t * (((1 - E_ELL * s) / (1 + E_ELL * s)) ** (E_ELL / 2)));
  }
  return { lon: ((theta + LON0) * 180) / Math.PI, lat: (phi * 180) / Math.PI };
}

describe("borgarnesEndpointPoint -- the one shared Borgarnes endpoint reader", () => {
  it("reads sourceId 2819's own last vertex from the real retained dataset (never a hardcoded literal)", () => {
    const tier2 = loadGeometryDataset();
    const line = tier2.lines.find((l) => l.sourceId === BORGARNES_ENDPOINT_SOURCE_ID);
    expect(line.name).toBe("Borgarnes-Baulan");
    expect(line.idbutur).toBe(904040037);
    const v = line.vertices.at(-1);
    expect(v.x).toBe(361119.191);
    expect(v.y).toBe(454127.5752);

    const p = borgarnesEndpointPoint(tier2);
    expect(p).toEqual({ placeId: BORGARNES_PLACE_ID, x: v.x, y: v.y });
  });

  it("throws if the retained dataset vertex ever stops matching the approved literal (never a silent drift)", () => {
    const fakeDataset = { lines: [{ sourceId: BORGARNES_ENDPOINT_SOURCE_ID, vertices: [{ x: 1, y: 1 }] }] };
    expect(() => borgarnesEndpointPoint(fakeDataset)).toThrow();
  });
});

describe("BORGARNES_FORECAST_POINTS -- the three new registry entries (endpoint + two reused points, O1)", () => {
  it("has exactly these three ids, in this order", () => {
    expect(BORGARNES_FORECAST_POINTS.map((p) => p.id)).toEqual([
      "borgarnes-route", "borgarnes-kjalarnes-route", "borgarnes-hafnarfjall-route",
    ]);
  });

  it("borgarnes-route: native XY matches the endpoint reader exactly", () => {
    const p = BORGARNES_ROUTE_POINT;
    expect(p.nativeX).toBe(361119.191);
    expect(p.nativeY).toBe(454127.5752);
    expect(p.sourceId).toBe(2819);
    expect(p.vertexIndex).toBe(2);
  });

  it("borgarnes-kjalarnes-route: native XY matches the real retained sourceId=3025 vertex 0, byte-identical to sourceId=49285 vertex 2 (U1)", () => {
    const tier2 = loadGeometryDataset();
    const line3025 = tier2.lines.find((l) => l.sourceId === 3025);
    const line49285 = tier2.lines.find((l) => l.sourceId === 49285);
    const p = BORGARNES_FORECAST_POINTS.find((x) => x.id === "borgarnes-kjalarnes-route");
    expect(p.nativeX).toBe(line3025.vertices[0].x);
    expect(p.nativeY).toBe(line3025.vertices[0].y);
    expect(line49285.vertices[2].x).toBe(line3025.vertices[0].x);
    expect(line49285.vertices[2].y).toBe(line3025.vertices[0].y);
    expect(line3025.idbutur).toBe(903030037);
    expect(line49285.idbutur).toBe(903030037);
  });

  it("borgarnes-hafnarfjall-route: native XY matches the real retained sourceId=47042 vertex 0, byte-identical to sourceId=3741 (Melasveit) vertex 4 (U1)", () => {
    const tier2 = loadGeometryDataset();
    const line47042 = tier2.lines.find((l) => l.sourceId === 47042);
    const line3741 = tier2.lines.find((l) => l.sourceId === 3741);
    const p = BORGARNES_FORECAST_POINTS.find((x) => x.id === "borgarnes-hafnarfjall-route");
    expect(p.nativeX).toBe(line47042.vertices[0].x);
    expect(p.nativeY).toBe(line47042.vertices[0].y);
    expect(line3741.vertices[4].x).toBe(line47042.vertices[0].x);
    expect(line3741.vertices[4].y).toBe(line47042.vertices[0].y);
    // U1 -- Hafnarfjall (804020037) and Melasveit (904010037) are
    // DIFFERENT real road sections sharing this one literal junction XY.
    expect(line47042.idbutur).toBe(804020037);
    expect(line3741.idbutur).toBe(904010037);
    expect(line47042.name).toBe("Hafnarfjall");
    expect(line3741.name).toBe("Melasveit");
  });

  it("WGS84 lat/lon is independently re-derived here to within 1e-7 deg for all three points", () => {
    for (const p of BORGARNES_FORECAST_POINTS) {
      const wgs = inverseWgs84(p.nativeX, p.nativeY);
      expect(Math.abs(wgs.lat - p.lat)).toBeLessThanOrEqual(1e-7);
      expect(Math.abs(wgs.lon - p.lon)).toBeLessThanOrEqual(1e-7);
    }
  });

  it("neutral, real place-name labeling -- never a raw IdButur id or invented name", () => {
    expect(BORGARNES_ROUTE_POINT.labelIs).toBe("Borgarnes");
    expect(BORGARNES_ROUTE_POINT.labelEn).toBe("Borgarnes");
    const kjalarnes = BORGARNES_FORECAST_POINTS.find((p) => p.id === "borgarnes-kjalarnes-route");
    expect(kjalarnes.labelIs).toBe("Kjalarnes");
    const hafnarfjall = BORGARNES_FORECAST_POINTS.find((p) => p.id === "borgarnes-hafnarfjall-route");
    expect(hafnarfjall.labelIs).toBe("Hafnarfjall");
  });
});
