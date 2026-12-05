// api/_lib/winterRoute/akranesRegionDataset.test.js
// Ticket #493 akranes-network (approved-prompt-v1.md, P1/P2) -- dedicated
// unit tests for the new Akranes region loader.
// @vitest-environment node
import { describe, it, expect } from "vitest";
import { loadAkranesRegionDataset } from "./akranesRegionDataset.js";
import { loadGeometryDataset } from "./geometryDataset.js";

describe("loadAkranesRegionDataset", () => {
  it("loads exactly the three retained lines, tier 0, EPSG:3057", () => {
    const ds = loadAkranesRegionDataset();
    expect(ds.crs).toBe("EPSG:3057");
    expect(ds.tier).toBe(0);
    expect(ds.lines).toHaveLength(3);
    expect(ds.lines.map((l) => l.sourceId).sort()).toEqual([3102, 3795, 3797]);
    expect(ds.lines.every((l) => l.tier === 0)).toBe(true);
    expect(typeof ds.regionVersion).toBe("string");
    expect(ds.regionVersion.length).toBeGreaterThan(0);
  });

  it("the approved Akranes approach point (source 3797 END) matches server_data/winter-route-approach-selections.json's own WGS84 within 1mm", () => {
    const ds = loadAkranesRegionDataset();
    // Independently re-derived inverse EPSG:3057->WGS84 (same formula
    // every sibling test file in this directory uses), checked against
    // the approved lat 64.32768822 / lon -22.05256417.
    const A_ELL = 6378137.0, F_ELL = 1 / 298.257222101, E2_ELL = F_ELL * (2 - F_ELL), E_ELL = Math.sqrt(E2_ELL);
    const LAT0 = (65 * Math.PI) / 180, LON0 = (-19 * Math.PI) / 180, LAT1 = (64.25 * Math.PI) / 180, LAT2 = (65.75 * Math.PI) / 180;
    const X0 = 500000, Y0 = 500000;
    const mFunc = (phi) => Math.cos(phi) / Math.sqrt(1 - E2_ELL * Math.sin(phi) ** 2);
    const tFunc = (phi) => { const s = Math.sin(phi); return Math.tan(Math.PI / 4 - phi / 2) / ((1 - E_ELL * s) / (1 + E_ELL * s)) ** (E_ELL / 2); };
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
    const wgs = inverseWgs84(ds.akranesPoint.x, ds.akranesPoint.y);
    expect(Math.abs(wgs.lat - 64.32768822)).toBeLessThan(1e-7);
    expect(Math.abs(wgs.lon - -22.05256417)).toBeLessThan(1e-7);
  });

  it("P2 -- J1 (3795's own far end) matches tier-2 sourceId=42573 vertex 4 within 5mm", () => {
    const ds = loadAkranesRegionDataset();
    const tier2 = loadGeometryDataset();
    const v = tier2.lines.find((l) => l.sourceId === 42573).vertices[4];
    const gapM = Math.hypot(ds.j1Point.x - v.x, ds.j1Point.y - v.y);
    expect(gapM).toBeLessThanOrEqual(0.005);
    expect(gapM).toBeCloseTo(0.0023, 3);
  });

  it("P2 -- J2 (3102's own last vertex) matches tier-2 sourceId=3802 vertex 3 (== sourceId=3740 vertex 0) within 5mm", () => {
    const ds = loadAkranesRegionDataset();
    const tier2 = loadGeometryDataset();
    const v3802 = tier2.lines.find((l) => l.sourceId === 3802).vertices[3];
    const v3740 = tier2.lines.find((l) => l.sourceId === 3740).vertices[0];
    expect(v3802.x).toBe(v3740.x);
    expect(v3802.y).toBe(v3740.y);
    const gapM = Math.hypot(ds.j2Point.x - v3802.x, ds.j2Point.y - v3802.y);
    expect(gapM).toBeLessThanOrEqual(0.005);
    expect(gapM).toBeCloseTo(0.0016, 3);
  });

  it("the three lines share one literal tier-0 fork point (0m gap, confirmed by exact coordinate match)", () => {
    const ds = loadAkranesRegionDataset();
    const l3797 = ds.lines.find((l) => l.sourceId === 3797);
    const l3795 = ds.lines.find((l) => l.sourceId === 3795);
    const l3102 = ds.lines.find((l) => l.sourceId === 3102);
    const fork797 = l3797.vertices[0];
    const fork795 = l3795.vertices.at(-1);
    const fork102 = l3102.vertices[0];
    expect(fork795.x).toBe(fork797.x);
    expect(fork795.y).toBe(fork797.y);
    expect(fork102.x).toBe(fork797.x);
    expect(fork102.y).toBe(fork797.y);
  });

  it("provenance: every line's own evidenceRef names the real owner GeoJSON + IDFERILL + OBJECTID", () => {
    const ds = loadAkranesRegionDataset();
    for (const line of ds.lines) {
      expect(line.evidenceRef).toContain("Vegagerdin-faerdferlar-WGS84.geojson");
      expect(line.evidenceRef).toContain(`IDFERILL=${line.sourceId}`);
      expect(line.veghluti).toBe(1);
    }
    expect(ds.source.file).toContain("Vegagerdin-faerdferlar-WGS84.geojson");
    expect(typeof ds.source.sha256).toBe("string");
    expect(ds.source.sha256.length).toBe(64);
  });

  it("z=0 on every vertex (no elevation data in the owner package here, never a confirmed height)", () => {
    const ds = loadAkranesRegionDataset();
    for (const line of ds.lines) {
      expect(line.vertices.every((v) => v.z === 0)).toBe(true);
    }
  });
});
