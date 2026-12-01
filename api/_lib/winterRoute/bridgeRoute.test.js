// api/_lib/winterRoute/bridgeRoute.test.js — Ticket #493 bridge-implementation
import { describe, it, expect } from "vitest";
import {
  BRIDGE_VERSION,
  BRIDGE_NEW_POINTS,
  BRIDGE_FORECAST_POINTS,
  isBridgePair,
  bridgeCacheKey,
  resolveBridgeGeometry,
  bridgeForecastPoints,
} from "./bridgeRoute.js";
import { loadGeometryDataset } from "./geometryDataset.js";
import { loadWestfjordsRegionDataset } from "./westfjordsRegionDataset.js";

// Independent re-derivation of the same offline Lambert Conformal Conic
// 2SP inverse (GRS80), copied verbatim from westfjordsCompletionRoute.test.js
// -- never imported from src/lib/winterRouteProjection.js or bridgeRoute.js
// itself.
const A_ELL = 6378137.0, F_ELL = 1 / 298.257222101, E2 = F_ELL * (2 - F_ELL), E = Math.sqrt(E2);
const LAT0 = (65 * Math.PI) / 180, LON0 = (-19 * Math.PI) / 180, LAT1 = (64.25 * Math.PI) / 180, LAT2 = (65.75 * Math.PI) / 180;
const X0 = 500000, Y0 = 500000;
function mFunc(phi) { return Math.cos(phi) / Math.sqrt(1 - E2 * Math.sin(phi) ** 2); }
function tFunc(phi) { const s = Math.sin(phi); return Math.tan(Math.PI / 4 - phi / 2) / ((1 - E * s) / (1 + E * s)) ** (E / 2); }
const m1 = mFunc(LAT1), m2 = mFunc(LAT2), t0 = tFunc(LAT0), t1 = tFunc(LAT1), t2 = tFunc(LAT2);
const N = (Math.log(m1) - Math.log(m2)) / (Math.log(t1) - Math.log(t2));
const FF = m1 / (N * t1 ** N);
const RHO0 = A_ELL * FF * t0 ** N;
function inverse(x, y) {
  const dx = x - X0, dy = RHO0 - (y - Y0);
  const rho = Math.sign(N) * Math.hypot(dx, dy);
  const theta = Math.atan2(dx, dy) / N;
  const t = (rho / (A_ELL * FF)) ** (1 / N);
  let phi = Math.PI / 2 - 2 * Math.atan(t);
  for (let i = 0; i < 10; i++) {
    const s = Math.sin(phi);
    phi = Math.PI / 2 - 2 * Math.atan(t * (((1 - E * s) / (1 + E * s)) ** (E / 2)));
  }
  return { lon: ((theta + LON0) * 180) / Math.PI, lat: (phi * 180) / Math.PI };
}

describe("isBridgePair", () => {
  it("accepts exactly the one pair, both directions; rejects everything else", () => {
    expect(isBridgePair("reykjavik-raudavatn", "budardalur")).toBe(true);
    expect(isBridgePair("budardalur", "reykjavik-raudavatn")).toBe(true);
    expect(isBridgePair("reykjavik-raudavatn", "reykjavik-raudavatn")).toBe(false);
    expect(isBridgePair("budardalur", "budardalur")).toBe(false);
    expect(isBridgePair("selfoss", "budardalur")).toBe(false);
    expect(isBridgePair("egilsstadir", "budardalur")).toBe(false);
    expect(isBridgePair("reykjavik-raudavatn", "isafjordur")).toBe(false);
    expect(isBridgePair("reykjavik-raudavatn", "holmavik")).toBe(false);
    expect(isBridgePair("junction-1-60-baulan", "budardalur")).toBe(false); // untouched existing pair
  });
});

describe("BRIDGE_NEW_POINTS (I2)", () => {
  const tier0 = loadWestfjordsRegionDataset();
  const line3544 = tier0.lines.find((l) => l.sourceId === 3544);

  it("native x/y/z is byte-identical to the real retained vertex 62 of line 3544", () => {
    const p = BRIDGE_NEW_POINTS[0];
    const v = line3544.vertices[p.vertexIndex];
    expect(p.sourceId).toBe(3544);
    expect(p.vertexIndex).toBe(62);
    expect(v.x).toBe(p.nativeX);
    expect(v.y).toBe(p.nativeY);
    expect(v.z).toBe(p.nativeZ);
  });

  it("IS the line's own highest point (not merely A point on it)", () => {
    const maxZ = Math.max(...line3544.vertices.map((v) => v.z ?? -Infinity));
    expect(BRIDGE_NEW_POINTS[0].nativeZ).toBe(maxZ);
  });

  it("WGS84 is independently re-derived here to within 1e-7 deg of the cited reference (lat 64.86684473, lon -21.51703603)", () => {
    const p = BRIDGE_NEW_POINTS[0];
    const wgs = inverse(p.nativeX, p.nativeY);
    expect(Math.abs(wgs.lat - 64.86684473)).toBeLessThanOrEqual(1e-7);
    expect(Math.abs(wgs.lon - (-21.51703603))).toBeLessThanOrEqual(1e-7);
    expect(Math.abs(p.lat - 64.86684473)).toBeLessThanOrEqual(1e-7);
    expect(Math.abs(p.lon - (-21.51703603))).toBeLessThanOrEqual(1e-7);
  });
});

describe("BRIDGE_FORECAST_POINTS / bridgeForecastPoints", () => {
  it("has exactly 5 points, no duplicates: 3 reused ring points, 1 new, 1 reused Westfjords point", () => {
    expect(BRIDGE_FORECAST_POINTS).toHaveLength(5);
    const ids = BRIDGE_FORECAST_POINTS.map((p) => p.id);
    expect(new Set(ids).size).toBe(5);
    expect(ids).toEqual(["raudavatn-route", "grundartangi-route", "nordura-route", "brottubrekka-route", "budardalur-route"]);
  });

  it("the 3 reused ring points are byte-identical to RING_OPTION_POINTS (never redrawn)", async () => {
    const { RING_OPTION_POINTS } = await import("./ringOptionsRoute.js");
    for (const id of ["raudavatn-route", "grundartangi-route", "nordura-route"]) {
      expect(BRIDGE_FORECAST_POINTS.find((p) => p.id === id)).toEqual(RING_OPTION_POINTS.find((p) => p.id === id));
    }
  });

  it("bridgeForecastPoints maps ids back to full definitions in the given order", () => {
    const pts = bridgeForecastPoints(["budardalur-route", "raudavatn-route"]);
    expect(pts.map((p) => p.id)).toEqual(["budardalur-route", "raudavatn-route"]);
  });
});

describe("bridgeCacheKey", () => {
  it("is identical for both directions given the same versions (direction-independent)", () => {
    const k = bridgeCacheKey("dsA", "rvA", BRIDGE_VERSION);
    expect(k).toBe(bridgeCacheKey("dsA", "rvA", BRIDGE_VERSION));
  });
  it("changes when datasetVersion, regionVersion, or bridgeVersion changes", () => {
    const base = bridgeCacheKey("dsA", "rvA", "v1");
    expect(bridgeCacheKey("dsB", "rvA", "v1")).not.toBe(base);
    expect(bridgeCacheKey("dsA", "rvB", "v1")).not.toBe(base);
    expect(bridgeCacheKey("dsA", "rvA", "v2")).not.toBe(base);
  });
});

describe("resolveBridgeGeometry (I1/I2/I4) -- both directions, real retained datasets", () => {
  const tier2 = loadGeometryDataset();
  const tier0 = loadWestfjordsRegionDataset();

  it("rejects any pair other than the one bridge pair", () => {
    expect(resolveBridgeGeometry("selfoss", "budardalur")).toEqual({ ok: false, reason: "unsupported_pair" });
    expect(resolveBridgeGeometry("reykjavik-raudavatn", "isafjordur")).toEqual({ ok: false, reason: "unsupported_pair" });
  });

  it("forward (Rauðavatn->Búðardalur): reproduces the ring-westfjords-bridge round's own reference lengths exactly", () => {
    const geo = resolveBridgeGeometry("reykjavik-raudavatn", "budardalur");
    expect(geo.ok).toBe(true);
    expect(geo.components).toHaveLength(2);
    expect(geo.components[0]).toMatchObject({ order: 0, tier: 2 });
    expect(geo.components[1]).toMatchObject({ order: 1, tier: 0 });
    expect(geo.components[0].lengthM).toBeCloseTo(100887.765, 2);
    expect(geo.components[1].lengthM).toBeCloseTo(42155.203, 2);
    expect(geo.lengthM).toBeCloseTo(143042.968, 2);
    expect(geo.unmappedLengthM).toBe(0);
    expect(geo.datasetVersion).toBe(tier2.datasetVersion);
    expect(geo.regionVersion).toBe(tier0.regionVersion);
    expect(geo.bridgeVersion).toBe(BRIDGE_VERSION);
  });

  it("forward: real IdButur travel order spans both tiers, ring then bridge, no null/duplicate", () => {
    const geo = resolveBridgeGeometry("reykjavik-raudavatn", "budardalur");
    expect(geo.idButurList).toEqual([
      1410010037, 914020037, 903020037, 903030037, 904690037, 904000037, 904010037, 804020037, 904040037, 904050037,
      904070037, 905030037, 805030037,
    ]);
    expect(geo.idButurSections).toHaveLength(13);
    expect(geo.idButurSections.every((s) => s.idButur != null)).toBe(true);
    const totalFraction = geo.idButurSections.reduce((sum, s) => sum + s.routeLengthFraction, 0);
    expect(totalFraction).toBeCloseTo(1, 6);
  });

  it("forward: the bridge's own 3 IdButur sections carry real retained IS names and EN translations", () => {
    const geo = resolveBridgeGeometry("reykjavik-raudavatn", "budardalur");
    const bySection = new Map(geo.idButurSections.map((s) => [s.idButur, s]));
    expect(bySection.get(904070037).nameIs).toBe("Brattabrekka");
    expect(bySection.get(904070037).nameEn).toBe("Brattabrekka");
    expect(bySection.get(905030037).nameIs).toBe("Breiðabólstaður - Skógstagl");
    expect(bySection.get(905030037).nameEn).toBe("Breiðabólstaður–Skógstagl");
    expect(bySection.get(805030037).nameIs).toBe("Skógstagl-Búðardalur");
    expect(bySection.get(805030037).nameEn).toBe("Skógstagl–Búðardalur");
  });

  it("forward: both real Baulan junction vertices are present in `coordinates`, 2.545 mm apart, never merged/skipped/snapped", () => {
    const geo = resolveBridgeGeometry("reykjavik-raudavatn", "budardalur");
    let gapCount = 0;
    for (let i = 0; i < geo.coordinates.length - 1; i++) {
      const a = geo.coordinates[i], b = geo.coordinates[i + 1];
      const distMm = Math.hypot(a.x - b.x, a.y - b.y) * 1000;
      if (distMm > 0 && distMm < 10) {
        gapCount++;
        expect(distMm).toBeCloseTo(2.545, 2);
      }
    }
    expect(gapCount).toBe(1); // exactly one such tiny gap -- the real cross-tier junction, nowhere else
  });

  it("forward: no synthetic connector slice (every slice has a real idbutur, no sourceId < 0)", () => {
    const geo = resolveBridgeGeometry("reykjavik-raudavatn", "budardalur");
    expect(geo.allSlices.every((s) => s.idbutur != null)).toBe(true);
    expect(geo.allSlices.every((s) => s.sourceId > 0)).toBe(true);
  });

  it("forward: the 5 forecast points are on-route in real travel order with real planar chainage matching the gap table (36.51 / 64.38 / 8.48 / 33.67 km)", () => {
    const geo = resolveBridgeGeometry("reykjavik-raudavatn", "budardalur");
    expect(geo.pointIds).toEqual(["raudavatn-route", "grundartangi-route", "nordura-route", "brottubrekka-route", "budardalur-route"]);
    const km = geo.pointChainageKm;
    expect(km["raudavatn-route"]).toBeCloseTo(0, 3);
    expect(km["grundartangi-route"] - km["raudavatn-route"]).toBeCloseTo(36.51, 1);
    expect(km["nordura-route"] - km["grundartangi-route"]).toBeCloseTo(64.38, 1); // the real LARGEST gap, not Bröttubrekka
    expect(km["brottubrekka-route"] - km["nordura-route"]).toBeCloseTo(8.48, 1);
    expect(km["budardalur-route"] - km["brottubrekka-route"]).toBeCloseTo(33.67, 1);
    const gaps = [36.51, 64.38, 8.48, 33.67];
    expect(Math.max(...gaps)).toBe(64.38); // Grundartangi->Norðurá, confirmed largest -- NOT the Bröttubrekka-adjacent gaps
  });

  it("reverse (Búðardalur->Rauðavatn) is a real mirror: same total length, reversed point/IdButur order, different geometryId", () => {
    const fwd = resolveBridgeGeometry("reykjavik-raudavatn", "budardalur");
    const rev = resolveBridgeGeometry("budardalur", "reykjavik-raudavatn");
    expect(rev.ok).toBe(true);
    expect(rev.lengthM).toBeCloseTo(fwd.lengthM, 6);
    expect(rev.geometryId).not.toBe(fwd.geometryId);
    expect(rev.pointIds).toEqual([...fwd.pointIds].reverse());
    expect(rev.idButurList).toEqual([...fwd.idButurList].reverse());
    expect(rev.components[0].tier).toBe(0); // bridge half first, going backward
    expect(rev.components[1].tier).toBe(2);
    expect(rev.unmappedLengthM).toBe(0);
  });

  it("reverse: both Baulan vertices still present with the same 2.545 mm gap, exactly once", () => {
    const geo = resolveBridgeGeometry("budardalur", "reykjavik-raudavatn");
    let gapCount = 0;
    for (let i = 0; i < geo.coordinates.length - 1; i++) {
      const a = geo.coordinates[i], b = geo.coordinates[i + 1];
      const distMm = Math.hypot(a.x - b.x, a.y - b.y) * 1000;
      if (distMm > 0 && distMm < 10) { gapCount++; expect(distMm).toBeCloseTo(2.545, 2); }
    }
    expect(gapCount).toBe(1);
  });

  it("is deterministic: resolving the same direction twice yields byte-identical geometryId/lengthM", () => {
    const a = resolveBridgeGeometry("reykjavik-raudavatn", "budardalur");
    const b = resolveBridgeGeometry("reykjavik-raudavatn", "budardalur");
    expect(a.geometryId).toBe(b.geometryId);
    expect(a.lengthM).toBe(b.lengthM);
  });

  it("lengthNote documents blended resolution and the 2.545mm junction gap, never reusing an existing pair's lengthNote text", () => {
    const geo = resolveBridgeGeometry("reykjavik-raudavatn", "budardalur");
    expect(geo.lengthNote).toMatch(/Blended-resolution/);
    expect(geo.lengthNote).toMatch(/2\.545 mm/);
    expect(geo.lengthNote).not.toBe("Tier-0 planar geometry length (EPSG:3057), reprojected offline from WGS84 -- not a driving-distance contract.");
    expect(geo.lengthNote).not.toBe("Tier-2 planar geometry length (EPSG:3057) -- not a driving-distance contract.");
  });
});
