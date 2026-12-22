// src/lib/winterRouteEndpointCoordinates.test.js — Ticket #526, C1.
//
// Cross-checks the small frontend-only coordinate module against its real,
// retained sources at TEST time only (fs.readFileSync) — the production
// module never imports server_data/*.json, same convention as
// winterRoutePlaces.test.js's own "56 of 57 ids... match... verbatim" test.
import { describe, it, expect } from "vitest";
import fs from "fs";
import path from "path";
import {
  WINTER_ROUTE_ENDPOINT_COORDINATES,
  winterRouteEndpointCoordinate,
  WINTER_ROUTE_ENDPOINT_MAJOR_IDS,
  WINTER_ROUTE_ENDPOINT_ALL_ZOOM,
} from "./winterRouteEndpointCoordinates";
import { WINTER_ROUTE_PLACES } from "./winterRoutePlaces";
import { winterRouteProjectToWgs84 } from "./winterRouteProjection";

const TOLERANCE_DEG = 1e-6;

describe("winterRouteEndpointCoordinates — C1 mapped-57/missing-0 parity", () => {
  it("maps exactly the same 57 ids as WINTER_ROUTE_PLACES, no more, no fewer", () => {
    const uiIds = WINTER_ROUTE_PLACES.map((p) => p.id).sort();
    const mappedIds = Object.keys(WINTER_ROUTE_ENDPOINT_COORDINATES).sort();
    expect(mappedIds).toEqual(uiIds);
    expect(mappedIds).toHaveLength(57);
  });

  it("every mapped coordinate is a finite {lat, lon} pair inside the Iceland frame", () => {
    for (const [id, coord] of Object.entries(WINTER_ROUTE_ENDPOINT_COORDINATES)) {
      expect(Number.isFinite(coord.lat), `${id} lat`).toBe(true);
      expect(Number.isFinite(coord.lon), `${id} lon`).toBe(true);
      expect(coord.lat, `${id} lat range`).toBeGreaterThan(62);
      expect(coord.lat, `${id} lat range`).toBeLessThan(68);
      expect(coord.lon, `${id} lon range`).toBeGreaterThan(-26);
      expect(coord.lon, `${id} lon range`).toBeLessThan(-11);
    }
  });

  it("the 56 non-flokalundur ids match server_data/winter-route-places.json's own coordinates exactly (full precision)", () => {
    const placesJsonPath = path.join(process.cwd(), "server_data/winter-route-places.json");
    const placesJson = JSON.parse(fs.readFileSync(placesJsonPath, "utf8"));
    const byId = new Map(placesJson.places.map((p) => [p.id, p]));

    let matched = 0;
    for (const place of WINTER_ROUTE_PLACES) {
      if (place.id === "flokalundur") continue;
      const entry = byId.get(place.id);
      expect(entry, `${place.id} missing from winter-route-places.json`).toBeTruthy();
      expect(entry.coordinates.crs).toBe("EPSG:4326");
      const mapped = WINTER_ROUTE_ENDPOINT_COORDINATES[place.id];
      expect(mapped.lat).toBe(entry.coordinates.latitude);
      expect(mapped.lon).toBe(entry.coordinates.longitude);
      matched += 1;
    }
    expect(matched).toBe(56);
  });

  it("flokalundur is independently re-projected from server_data/westfjords-region-combined.json's own EPSG:3057 x/y, within <=1e-6 degree tolerance", () => {
    const westfjordsJsonPath = path.join(process.cwd(), "server_data/westfjords-region-combined.json");
    const westfjordsJson = JSON.parse(fs.readFileSync(westfjordsJsonPath, "utf8"));
    expect(westfjordsJson.crs).toBe("EPSG:3057");
    const endpoint = westfjordsJson.endpoints.flokalundur;
    expect(endpoint).toBeTruthy();

    const expected = winterRouteProjectToWgs84(endpoint.x, endpoint.y);
    expect(expected).toBeTruthy();

    const mapped = WINTER_ROUTE_ENDPOINT_COORDINATES.flokalundur;
    expect(mapped).toBeTruthy();
    expect(Math.abs(mapped.lat - expected.lat)).toBeLessThanOrEqual(TOLERANCE_DEG);
    expect(Math.abs(mapped.lon - expected.lon)).toBeLessThanOrEqual(TOLERANCE_DEG);
  });

  it("winterRouteEndpointCoordinate returns null for an unknown id, never a fabricated fallback", () => {
    expect(winterRouteEndpointCoordinate("not-a-real-id")).toBeNull();
  });

  it("every major id is itself a known, mapped id (no junction/weather-only id leaking in)", () => {
    const uiIds = new Set(WINTER_ROUTE_PLACES.map((p) => p.id));
    expect(WINTER_ROUTE_ENDPOINT_MAJOR_IDS.length).toBeGreaterThan(0);
    for (const id of WINTER_ROUTE_ENDPOINT_MAJOR_IDS) {
      expect(uiIds.has(id), `major id ${id} is not a known place`).toBe(true);
      expect(WINTER_ROUTE_ENDPOINT_COORDINATES[id], `major id ${id} has no coordinate`).toBeTruthy();
    }
  });

  it("the all-ids zoom threshold is a plain positive integer zoom level", () => {
    expect(Number.isInteger(WINTER_ROUTE_ENDPOINT_ALL_ZOOM)).toBe(true);
    expect(WINTER_ROUTE_ENDPOINT_ALL_ZOOM).toBeGreaterThan(0);
  });
});
