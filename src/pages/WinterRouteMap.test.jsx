// src/pages/WinterRouteMap.test.jsx -- Ticket #492, route-map. Own small
// file for the map wrapper/integration (lazy mount, mobile toggle, route
// identity, popup values, missing-geometry fallback, fixed-route case),
// per this ticket's own established convention of a dedicated file per
// major sub-feature rather than growing WinterRoute.test.jsx further.
// Leaflet/react-leaflet are mocked (see the shared comment below) --
// real rendering is verified only by this round's own Playwright
// evidence in docs/ai/tasks/ticket-492/route-map/evidence/.
import fs from "fs";
import path from "path";
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, waitFor, within, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import WinterRoute from "./WinterRoute";
import { translations } from "../i18n/translations";
import { WINTER_ROUTE_OPTIONS } from "../lib/winterRouteRoutes";
import { __forwardWgs84ToEpsg3057ForTests } from "../lib/winterRouteProjection";

// Ticket #493 vik-network -- Reykjavík<->Vík now goes through the general
// Vík layer, so the choose-flow has NO direct (fixed-route) pair any more
// (WINTER_ROUTE_DIRECT_PAIRS is empty). The legacy fixed-route adapter
// code in WinterRoute.jsx (runFixedRequest / validFixedRouteData / retry)
// is deliberately kept, and this file keeps testing it by injecting the
// former pair map through the module boundary. This is a test-only
// injection of the OLD behaviour, not the production configuration; the
// production wiring (empty map, general Vík pairs) is covered in
// api/_lib/winterRoute/vikNetworkRoute.test.js and the pair-parity tests.
vi.mock("../lib/winterRouteRoutes", async (importOriginal) => {
  const actual = await importOriginal();
  const legacyPairs = { "reykjavik-raudavatn|vik": "raudavatn-vik" };
  return {
    ...actual,
    WINTER_ROUTE_DIRECT_PAIRS: legacyPairs,
    resolveDirectPairRouteId: (from, to) => legacyPairs[`${from}|${to}`] ?? null,
  };
});

vi.mock("react-helmet-async", () => ({
  Helmet: ({ children }) => <>{children}</>,
}));

// Ticket #492, route-map -- Leaflet/react-leaflet are mocked in every
// jsdom component test (same established convention as src/MapView.test.jsx's
// own local mock): real Leaflet does not render reliably in jsdom (no
// real layout/canvas/ResizeObserver), so real-map rendering is verified
// ONLY by the route-map round's own Playwright evidence, never here.
// This mock renders inspectable plain DOM instead of a real map, and
// captures fitBounds/invalidateSize calls on a module-level spy array so
// tests can assert on them (a real per-instance useMap() would not be
// reachable from the test).
const fitBoundsCalls = [];
vi.mock("leaflet", () => ({
  default: {
    divIcon: (opts) => opts,
    latLngBounds: (pts) => ({
      isValid: () => pts.length > 0,
      getCenter: () => ({ lat: 65, lng: -19 }),
      __points: pts,
    }),
  },
}));
vi.mock("react-leaflet", () => ({
  MapContainer: ({ children }) => <div>{children}</div>, // the real component wraps itself in the testid div
  TileLayer: ({ url, attribution }) => <div data-testid="map-tile-layer" data-url={url} data-attribution={attribution} />,
  Polyline: ({ positions }) => <div data-testid="map-polyline" data-points={JSON.stringify(positions)} />,
  Marker: ({ children, position, title }) => (
    <div data-testid="map-marker" data-position={JSON.stringify(position)} data-title={title}>
      {children}
    </div>
  ),
  Popup: ({ children }) => <div data-testid="map-popup">{children}</div>,
  ZoomControl: ({ zoomInTitle, zoomOutTitle }) => (
    <div data-testid="map-zoom-control" data-zoom-in-title={zoomInTitle} data-zoom-out-title={zoomOutTitle} />
  ),
  useMap: () => ({
    fitBounds: (bounds, opts) => fitBoundsCalls.push({ bounds, opts }),
    invalidateSize: vi.fn(),
  }),
  // Ticket #526 -- this file also renders the full WinterRoute page, which
  // now always mounts the new endpoint picker too; its own zoom-tier
  // visibility uses useMapEvent (a no-op here is enough for this file's
  // own scope -- the picker's own dedicated test file exercises it for real).
  useMapEvent: () => {},
}));

function selectWinterRoutePlace(input, placeId) {
  fireEvent.focus(input);
  const listbox = document.getElementById(input.getAttribute("aria-controls"));
  const option = listbox?.querySelector(`[data-place-id="${placeId}"]`);
  if (!option) throw new Error(`no option for "${placeId}"`);
  fireEvent.mouseDown(option);
  fireEvent.click(option);
}
async function selectAndSubmit(from, to) {
  const fromInput = await screen.findByLabelText(translations.is.winterRouteFromLabel);
  const toInput = screen.getByLabelText(translations.is.winterRouteToLabel);
  selectWinterRoutePlace(fromInput, from);
  selectWinterRoutePlace(toInput, to);
  fireEvent.click(screen.getByRole("button", { name: translations.is.winterRouteShowRouteButton }));
}

function pad2(n) {
  return String(n).padStart(2, "0");
}
function futureHourString(offsetHours) {
  const d = new Date(Date.now() + offsetHours * 3600000);
  return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}T${pad2(d.getUTCHours())}:00`;
}
const HOURS = [futureHourString(2), futureHourString(3)];

// Hallgrímskirkja/Ísafjörður EPSG:3057 coordinates, from the SAME
// independent reference table winterRouteProjection.test.js uses --
// letting map-marker/line assertions below predict the exact projected
// [lat, lon] without re-deriving the projection in the test itself.
const HALLGRIMSKIRKJA_XY = { x: 357569.16, y: 407613.548 };
const ISAFJORDUR_XY = { x: 313429.117, y: 625936.021 };
const HALLGRIMSKIRKJA_LATLON = [64.1417, -21.9266];
const ISAFJORDUR_LATLON = [66.0749, -23.1237];

function geometryFixture({ coordinates, estimatedConnectorLengthM = 0 } = {}) {
  return {
    schemaVersion: 1, tier: 0, status: "geometry_only",
    from: "budardalur", to: "holmavik", geometryId: "geo-fwd",
    coordinates, estimatedConnectorLengthM,
  };
}
function dataFixture({ withNoticeCoords = false } = {}) {
  return {
    from: "budardalur", to: "holmavik", geometryId: "geo-fwd", regionVersion: "r1", routeLengthM: 78697.77,
    generatedAt: "2026-11-26T09:00:00.000Z",
    roadSections: [
      {
        idButur: 1, nameIs: "Kafli A", nameEn: "Section A", routeLengthM: 40000, routeLengthFraction: 0.5,
        isEdgeSegment: false, segmentDataAvailable: true, category: "passable", positiveStyleEligible: true,
        astandYfirbord: "GREIDFAERT", astandLysing: "Greiðfært", astandLysingEn: "Easily passable",
        export: { isStale: false }, registration: { isOld: false },
        notices: [
          withNoticeCoords
            ? { idPunktur: 10, astand: "VEGAVINNA", status: "active", lysing: "Vegavinna á Kafla A", lysingEn: "Roadworks on Section A", lat: 65.5, lon: -20.5 }
            : { idPunktur: 10, astand: "VEGAVINNA", status: "active", lysing: "Vegavinna á Kafla A", lysingEn: "Roadworks on Section A", lat: null, lon: null },
        ],
      },
    ],
    roadMeta: { available: true, stale: false, cacheAgeMs: 0, segmentsAvailable: true, pointsAvailable: true, pointsFeedUnavailableOrStale: false },
    forecast: {
      available: true,
      window: { startHour: HOURS[0], endHour: HOURS[1], expectedHours: HOURS },
      points: [
        {
          id: "p1", labelIs: "Punktur Eitt", labelEn: "Point One", available: true,
          requestedLat: HALLGRIMSKIRKJA_LATLON[0], requestedLon: HALLGRIMSKIRKJA_LATLON[1],
          returnedLatitude: 60, returnedLongitude: -25, // deliberately far from requested -- never used
          elevation: 10, hours: HOURS,
          series: { temperature_2m: [-1.5, -2], wind_speed_10m: [2, 3], wind_gusts_10m: [3, 4], precipitation: [0, 0.4], weather_code: [3, 3] },
        },
      ],
      stale: false, cacheAgeMs: 0,
    },
  };
}

function geometryAwareFetch({ coordinates, estimatedConnectorLengthM, withNoticeCoords } = {}) {
  return vi.fn().mockImplementation((url) => {
    const u = String(url);
    if (u.includes("/api/winter-route-data")) return Promise.resolve({ status: 200, json: async () => dataFixture({ withNoticeCoords }) });
    return Promise.resolve({ status: 200, json: async () => geometryFixture({ coordinates, estimatedConnectorLengthM }) });
  });
}

describe("Ticket #492, route-map -- map lazy-mounts once data is eligible, bound to the SAME route/identity as the table", () => {
  it("renders the map container once a geometry pair's data is eligible, with a real polyline from the real coordinates", async () => {
    vi.stubGlobal("fetch", geometryAwareFetch({ coordinates: [{ x: HALLGRIMSKIRKJA_XY.x, y: HALLGRIMSKIRKJA_XY.y, z: null }, { x: ISAFJORDUR_XY.x, y: ISAFJORDUR_XY.y, z: null }] }));
    render(<MemoryRouter><WinterRoute /></MemoryRouter>);
    await selectAndSubmit("budardalur", "holmavik");
    await screen.findByTestId("winter-route-data");
    const mapContainer = await screen.findByTestId("winter-route-map-container");
    const polyline = within(mapContainer).getByTestId("map-polyline");
    const points = JSON.parse(polyline.getAttribute("data-points"));
    expect(points).toHaveLength(2);
    expect(points[0][0]).toBeCloseTo(HALLGRIMSKIRKJA_LATLON[0], 4);
    expect(points[0][1]).toBeCloseTo(HALLGRIMSKIRKJA_LATLON[1], 4);
    expect(points[1][0]).toBeCloseTo(ISAFJORDUR_LATLON[0], 4);
    expect(points[1][1]).toBeCloseTo(ISAFJORDUR_LATLON[1], 4);
  });

  it("forecast marker uses requestedLat/requestedLon, never returnedLatitude/Longitude", async () => {
    vi.stubGlobal("fetch", geometryAwareFetch({ coordinates: [{ x: HALLGRIMSKIRKJA_XY.x, y: HALLGRIMSKIRKJA_XY.y, z: null }, { x: ISAFJORDUR_XY.x, y: ISAFJORDUR_XY.y, z: null }] }));
    render(<MemoryRouter><WinterRoute /></MemoryRouter>);
    await selectAndSubmit("budardalur", "holmavik");
    const mapContainer = await screen.findByTestId("winter-route-map-container");
    const markers = within(mapContainer).getAllByTestId("map-marker");
    // 2 route-end markers + 1 forecast marker (no notice coords in this fixture).
    const forecastMarker = markers.find((m) => {
      const pos = JSON.parse(m.getAttribute("data-position"));
      return Math.abs(pos[0] - HALLGRIMSKIRKJA_LATLON[0]) < 1e-4 && Math.abs(pos[1] - HALLGRIMSKIRKJA_LATLON[1]) < 1e-4;
    });
    expect(forecastMarker).toBeTruthy();
    // never the (deliberately different) returnedLatitude/Longitude (60, -25).
    expect(markers.some((m) => JSON.parse(m.getAttribute("data-position"))[0] === 60)).toBe(false);
  });

  it("popup content reflects the SAME selected UTC hour as the table, with 0 extra fetch on a time-step", async () => {
    const fetchMock = geometryAwareFetch({ coordinates: [{ x: HALLGRIMSKIRKJA_XY.x, y: HALLGRIMSKIRKJA_XY.y, z: null }, { x: ISAFJORDUR_XY.x, y: ISAFJORDUR_XY.y, z: null }] });
    vi.stubGlobal("fetch", fetchMock);
    render(<MemoryRouter><WinterRoute /></MemoryRouter>);
    await selectAndSubmit("budardalur", "holmavik");
    const region = await screen.findByTestId("winter-route-data");
    await waitFor(() => expect(within(region).getAllByText("Punktur Eitt").length).toBeGreaterThan(0));
    const mapContainer = screen.getByTestId("winter-route-map-container");
    await waitFor(() => expect(within(mapContainer).getByText(/-1,5/)).toBeInTheDocument());

    const countBefore = fetchMock.mock.calls.length;
    const slider = within(region).getByRole("slider");
    fireEvent.change(slider, { target: { value: "1" } });
    await waitFor(() => expect(within(mapContainer).getByText(/-2,0|-2 /)).toBeInTheDocument());
    expect(fetchMock.mock.calls.length).toBe(countBefore);
  });

  it("a notice WITHOUT lat/lon is never on the map, but stays in the list; a notice WITH lat/lon gets its own map marker", async () => {
    vi.stubGlobal("fetch", geometryAwareFetch({ coordinates: [{ x: HALLGRIMSKIRKJA_XY.x, y: HALLGRIMSKIRKJA_XY.y, z: null }, { x: ISAFJORDUR_XY.x, y: ISAFJORDUR_XY.y, z: null }], withNoticeCoords: false }));
    render(<MemoryRouter><WinterRoute /></MemoryRouter>);
    await selectAndSubmit("budardalur", "holmavik");
    const region = await screen.findByTestId("winter-route-data");
    await waitFor(() => expect(within(region).getByText(/Vegavinna á Kafla A/)).toBeInTheDocument());
    const mapContainer = screen.getByTestId("winter-route-map-container");
    // 2 route-end + 1 forecast marker only -- no notice marker.
    expect(within(mapContainer).getAllByTestId("map-marker")).toHaveLength(3);
  });

  it("the same notice WITH valid lat/lon gets its own marker, described by section only (not claimed to sit on the line)", async () => {
    vi.stubGlobal("fetch", geometryAwareFetch({ coordinates: [{ x: HALLGRIMSKIRKJA_XY.x, y: HALLGRIMSKIRKJA_XY.y, z: null }, { x: ISAFJORDUR_XY.x, y: ISAFJORDUR_XY.y, z: null }], withNoticeCoords: true }));
    render(<MemoryRouter><WinterRoute /></MemoryRouter>);
    await selectAndSubmit("budardalur", "holmavik");
    await screen.findByTestId("winter-route-data");
    const mapContainer = await screen.findByTestId("winter-route-map-container");
    await waitFor(() => expect(within(mapContainer).getAllByTestId("map-marker")).toHaveLength(4));
    expect(within(mapContainer).getByText(translations.is.winterRouteMapNoticeSectionOnly)).toBeInTheDocument();
  });

  it("fitBounds is called once for a new route, and does NOT re-fire on an hour/popup change", async () => {
    fitBoundsCalls.length = 0;
    vi.stubGlobal("fetch", geometryAwareFetch({ coordinates: [{ x: HALLGRIMSKIRKJA_XY.x, y: HALLGRIMSKIRKJA_XY.y, z: null }, { x: ISAFJORDUR_XY.x, y: ISAFJORDUR_XY.y, z: null }] }));
    render(<MemoryRouter><WinterRoute /></MemoryRouter>);
    await selectAndSubmit("budardalur", "holmavik");
    const region = await screen.findByTestId("winter-route-data");
    await waitFor(() => expect(fitBoundsCalls.length).toBeGreaterThan(0));
    const countAfterLoad = fitBoundsCalls.length;
    const slider = within(region).getByRole("slider");
    fireEvent.change(slider, { target: { value: "1" } });
    await new Promise((r) => setTimeout(r, 0));
    expect(fitBoundsCalls.length).toBe(countAfterLoad);
  });

  it("missing/invalid geometry coordinates: the map shows 'unavailable' text, but the list/table stays fully functional", async () => {
    vi.stubGlobal("fetch", geometryAwareFetch({ coordinates: [] }));
    render(<MemoryRouter><WinterRoute /></MemoryRouter>);
    await selectAndSubmit("budardalur", "holmavik");
    const region = await screen.findByTestId("winter-route-data");
    await waitFor(() => expect(within(region).getAllByText("Punktur Eitt").length).toBeGreaterThan(0));
    expect(screen.getByText(translations.is.winterRouteMapUnavailable)).toBeInTheDocument();
    expect(screen.queryByTestId("map-polyline")).toBeNull();
  });
});

// Ticket #492, route-map round 2, R2/V4 (result-review.md) -- the map's
// notice popup must show the exact same status presentation as the
// road-section list for the SAME notice (active/expired/unknown-validity,
// and the prominent expired-ALLUR_AKSTUR_BANN case), via the shared
// winterRouteNoticeStatusPresentation/winterRouteNoticeDisplayText helpers
// both SegmentRow and NoticePopupContent now call.
describe("Ticket #492, route-map round 2, R2/V4 -- notice popup matches the road-section list's own status presentation", () => {
  function fixtureWithNotices() {
    return {
      from: "budardalur", to: "holmavik", geometryId: "geo-fwd", regionVersion: "r1", routeLengthM: 78697.77,
      generatedAt: "2026-11-26T09:00:00.000Z",
      roadSections: [
        {
          idButur: 1, nameIs: "Kafli A", nameEn: "Section A", routeLengthM: 40000, routeLengthFraction: 0.5,
          isEdgeSegment: false, segmentDataAvailable: true, category: "passable", positiveStyleEligible: true,
          astandYfirbord: "GREIDFAERT", astandLysing: "Greiðfært", astandLysingEn: "Easily passable",
          export: { isStale: false }, registration: { isOld: false },
          notices: [
            { idPunktur: 1, astand: "VEGAVINNA", status: "active", lysing: "Virk vegavinna", lysingEn: "Active roadworks", lat: 65.1, lon: -20.1 },
            { idPunktur: 2, astand: "VEGAVINNA", status: "expired", lysing: "Útrunnin vegavinna", lysingEn: "Expired roadworks", lat: 65.2, lon: -20.2 },
            { idPunktur: 3, astand: "VEGAVINNA", status: "unknown", lysing: "Óljós gildistími", lysingEn: "Unclear validity", lat: 65.3, lon: -20.3 },
            { idPunktur: 4, astand: "ALLUR_AKSTUR_BANN", status: "expired", lysing: "Lokun útrunnin", lysingEn: "Closure expired", lat: 65.4, lon: -20.4 },
          ],
        },
      ],
      roadMeta: { available: true, stale: false, cacheAgeMs: 0, segmentsAvailable: true, pointsAvailable: true, pointsFeedUnavailableOrStale: false },
      forecast: { available: true, window: { startHour: HOURS[0], endHour: HOURS[1], expectedHours: HOURS }, points: [], stale: false, cacheAgeMs: 0 },
    };
  }
  function stubFetch() {
    return vi.fn().mockImplementation((url) => {
      const u = String(url);
      if (u.includes("/api/winter-route-data")) return Promise.resolve({ status: 200, json: async () => fixtureWithNotices() });
      return Promise.resolve({ status: 200, json: async () => geometryFixture({ coordinates: [{ x: HALLGRIMSKIRKJA_XY.x, y: HALLGRIMSKIRKJA_XY.y, z: null }, { x: ISAFJORDUR_XY.x, y: ISAFJORDUR_XY.y, z: null }] }) });
    });
  }

  it("an active notice: no status suffix, same text, in both the list and the popup", async () => {
    vi.stubGlobal("fetch", stubFetch());
    render(<MemoryRouter><WinterRoute /></MemoryRouter>);
    await selectAndSubmit("budardalur", "holmavik");
    const region = await screen.findByTestId("winter-route-data");
    // The road-section LIST and the map popup are both inside `region`
    // (the map is a sibling of RoadOverviewSection, not a separate
    // region) -- scope "list" assertions to the road section itself
    // (found via its own heading) so they can never accidentally match
    // the map popup's copy of the same text.
    const roadSection = () => within(region).getByText(translations.is.winterRouteRoadSectionTitle).closest("section");
    await waitFor(() => expect(within(roadSection()).getByText("Virk vegavinna")).toBeInTheDocument());
    expect(within(roadSection()).queryByText(translations.is.winterRouteNoticeActive)).toBeNull();
    const mapContainer = screen.getByTestId("winter-route-map-container");
    expect(within(mapContainer).getByText("Virk vegavinna")).toBeInTheDocument();
    expect(within(mapContainer).queryByText(translations.is.winterRouteNoticeActive)).toBeNull();
  });

  it("an expired notice: the expired-status suffix appears in both the list and the popup", async () => {
    vi.stubGlobal("fetch", stubFetch());
    render(<MemoryRouter><WinterRoute /></MemoryRouter>);
    await selectAndSubmit("budardalur", "holmavik");
    const region = await screen.findByTestId("winter-route-data");
    const roadSection = () => within(region).getByText(translations.is.winterRouteRoadSectionTitle).closest("section");
    await waitFor(() => expect(within(roadSection()).getByText("Útrunnin vegavinna")).toBeInTheDocument());
    // SegmentRow's own suffix is a bare text node adjacent to " — ", not
    // its own element (unlike the popup's, see below) -- a plain
    // substring check on the section's textContent is the correct tool,
    // not getByText (which only matches a single element's own text).
    expect(roadSection().textContent).toContain(translations.is.winterRouteNoticeExpired);
    const mapContainer = screen.getByTestId("winter-route-map-container");
    expect(within(mapContainer).getByText("Útrunnin vegavinna")).toBeInTheDocument();
    expect(within(mapContainer).getByText(translations.is.winterRouteNoticeExpired)).toBeInTheDocument();
  });

  it("an unknown-validity notice: the unknown-validity suffix appears in both the list and the popup", async () => {
    vi.stubGlobal("fetch", stubFetch());
    render(<MemoryRouter><WinterRoute /></MemoryRouter>);
    await selectAndSubmit("budardalur", "holmavik");
    const region = await screen.findByTestId("winter-route-data");
    const roadSection = () => within(region).getByText(translations.is.winterRouteRoadSectionTitle).closest("section");
    await waitFor(() => expect(within(roadSection()).getByText("Óljós gildistími")).toBeInTheDocument());
    expect(roadSection().textContent).toContain(translations.is.winterRouteNoticeUnknownValidity);
    const mapContainer = screen.getByTestId("winter-route-map-container");
    expect(within(mapContainer).getByText("Óljós gildistími")).toBeInTheDocument();
    expect(within(mapContainer).getByText(translations.is.winterRouteNoticeUnknownValidity)).toBeInTheDocument();
  });

  it("an expired ALLUR_AKSTUR_BANN notice on a non-closed segment: the SAME prominent text in both the list and the popup, never the generic closure's own raw lysing", async () => {
    vi.stubGlobal("fetch", stubFetch());
    render(<MemoryRouter><WinterRoute /></MemoryRouter>);
    await selectAndSubmit("budardalur", "holmavik");
    const region = await screen.findByTestId("winter-route-data");
    await waitFor(() => expect(within(region).getAllByText(translations.is.winterRouteExpiredClosureNoticeProminent).length).toBeGreaterThan(0));
    expect(within(region).queryByText("Lokun útrunnin")).toBeNull();
    const mapContainer = screen.getByTestId("winter-route-map-container");
    expect(within(mapContainer).getAllByText(translations.is.winterRouteExpiredClosureNoticeProminent).length).toBeGreaterThan(0);
    expect(within(mapContainer).queryByText("Lokun útrunnin")).toBeNull();
  });

  it("the notice marker's own title differs between an active notice and an expired one (never identical)", async () => {
    vi.stubGlobal("fetch", stubFetch());
    render(<MemoryRouter><WinterRoute /></MemoryRouter>);
    await selectAndSubmit("budardalur", "holmavik");
    const mapContainer = await screen.findByTestId("winter-route-map-container");
    await waitFor(() => expect(within(mapContainer).getAllByTestId("map-marker").length).toBeGreaterThanOrEqual(6));
    const markers = within(mapContainer).getAllByTestId("map-marker");
    const activeTitle = markers.find((m) => (m.getAttribute("data-title") || "").includes("Kafli A") && !(m.getAttribute("data-title") || "").includes("—"))?.getAttribute("data-title");
    const expiredTitle = markers.find((m) => (m.getAttribute("data-title") || "").includes(translations.is.winterRouteNoticeExpired))?.getAttribute("data-title");
    expect(activeTitle).toBeTruthy();
    expect(expiredTitle).toBeTruthy();
    expect(activeTitle).not.toBe(expiredTitle);
  });
});

describe("Ticket #492, route-map -- fixed route (Vík/Borgarnes): markers only, no polyline, honest text", () => {
  const VIK_ROUTE = WINTER_ROUTE_OPTIONS.find((r) => r.routeId === "raudavatn-vik");

  function plainSegment(idButur) {
    return {
      idButur, nameIs: `Kafli ${idButur}`, nameEn: `Section ${idButur}`,
      segmentDataAvailable: true, ambiguous: false, category: "passable", positiveStyleEligible: true,
      astandYfirbord: "GREIDFAERT", astandVidbotaruppl: null, astandLysing: "Greiðfært", astandLysingEn: "Easily passable",
      export: { dagsKeyrtUt: "2026-11-26T08:00:00Z", ageMinutes: 1, isStale: false },
      registration: { dagsSkrad: "2026-11-26T08:00:00Z", ageHours: 1, isOld: false },
      notices: [],
    };
  }
  function fixedPayload(route) {
    return {
      routeId: route.routeId, expectedPointCount: route.expectedPointCount, generatedAt: "2026-11-26T09:00:00Z",
      segments: route.idButurOrder.map(plainSegment),
      roadMeta: { available: true, stale: false, cacheAgeMs: 0, segmentsAvailable: true, pointsAvailable: true, pointsFeedUnavailableOrStale: false },
      forecast: {
        available: true, window: { startHour: HOURS[0], endHour: HOURS[1], expectedHours: HOURS },
        points: route.pointIdOrder.map((id, i) => ({
          id, labelIs: `P${id}`, labelEn: `P${id}`, available: true,
          requestedLat: 63 + i * 0.3, requestedLon: -19 - i * 0.3,
          returnedLatitude: 0, returnedLongitude: 0, elevation: 10, hours: HOURS,
          series: { temperature_2m: [1, 1], wind_speed_10m: [2, 2], wind_gusts_10m: [3, 3], precipitation: [0, 0], weather_code: [3, 3] },
        })),
        stale: false, cacheAgeMs: 0,
      },
    };
  }

  it("Vík: no polyline, exactly 6 forecast markers (+0 route-end markers), the 'no line' text shown", async () => {
    vi.stubGlobal("fetch", vi.fn().mockImplementation((url) => {
      const u = String(url);
      if (u.includes("/api/winter-route?")) return Promise.resolve({ status: 200, json: async () => fixedPayload(VIK_ROUTE) });
      return Promise.reject(new Error(`unexpected ${u}`));
    }));
    render(<MemoryRouter><WinterRoute /></MemoryRouter>);
    await selectAndSubmit("reykjavik-raudavatn", "vik");
    const mapContainer = await screen.findByTestId("winter-route-map-container");
    expect(within(mapContainer).queryByTestId("map-polyline")).toBeNull();
    await waitFor(() => expect(within(mapContainer).getAllByTestId("map-marker")).toHaveLength(6));
    expect(screen.getByText(translations.is.winterRouteMapNoLineFixed)).toBeInTheDocument();
  });
});

describe("Ticket #492, route-map -- mobile toggle (closed by default)", () => {
  it("the map panel is closed by default on a mobile-width viewport, and opens on 'Sjá leið á korti'", async () => {
    const originalWidth = window.innerWidth;
    Object.defineProperty(window, "innerWidth", { value: 360, configurable: true });
    try {
      vi.stubGlobal("fetch", geometryAwareFetch({ coordinates: [{ x: HALLGRIMSKIRKJA_XY.x, y: HALLGRIMSKIRKJA_XY.y, z: null }, { x: ISAFJORDUR_XY.x, y: ISAFJORDUR_XY.y, z: null }] }));
      render(<MemoryRouter><WinterRoute /></MemoryRouter>);
      await selectAndSubmit("budardalur", "holmavik");
      await screen.findByTestId("winter-route-data");
      // Round 2, R4/V5 -- this was a genuinely flaky assertion: the data
      // region's own testid can resolve a tick before the toggle button's
      // final aria-expanded value has settled, on a mobile-width viewport.
      // findByRole (retries) + waitFor on the derived attribute replace
      // the former synchronous getByRole + immediate assertion.
      const toggleBtn = await screen.findByRole("button", { name: translations.is.winterRouteMapOpenAction });
      await waitFor(() => expect(toggleBtn.getAttribute("aria-expanded")).toBe("false"));
      expect(screen.queryByTestId("winter-route-map-container")).toBeNull();
      fireEvent.click(toggleBtn);
      await screen.findByTestId("winter-route-map-container");
      await waitFor(() => expect(screen.getByRole("button", { name: translations.is.winterRouteMapCloseAction })).toBeInTheDocument());
    } finally {
      Object.defineProperty(window, "innerWidth", { value: originalWidth, configurable: true });
    }
  });

  it("the map panel is visible by default on a desktop-width viewport (no toggle needed)", async () => {
    const originalWidth = window.innerWidth;
    Object.defineProperty(window, "innerWidth", { value: 1280, configurable: true });
    try {
      vi.stubGlobal("fetch", geometryAwareFetch({ coordinates: [{ x: HALLGRIMSKIRKJA_XY.x, y: HALLGRIMSKIRKJA_XY.y, z: null }, { x: ISAFJORDUR_XY.x, y: ISAFJORDUR_XY.y, z: null }] }));
      render(<MemoryRouter><WinterRoute /></MemoryRouter>);
      await selectAndSubmit("budardalur", "holmavik");
      await screen.findByTestId("winter-route-data");
      await screen.findByTestId("winter-route-map-container");
    } finally {
      Object.defineProperty(window, "innerWidth", { value: originalWidth, configurable: true });
    }
  });
});

describe("Ticket #492, route-map -- route identity: an old/reverse reply never paints a stale map under a new route", () => {
  it("switching from a supported pair to an unsupported one (e.g. reverse) removes the map entirely, never shows a stale line", async () => {
    vi.stubGlobal("fetch", vi.fn().mockImplementation((url) => {
      const u = String(url);
      if (u.includes("/api/winter-route-data")) return Promise.resolve({ status: 200, json: async () => dataFixture({}) });
      const params = new URL(u, "http://localhost").searchParams;
      if (params.get("from") === "budardalur" && params.get("to") === "holmavik") {
        return Promise.resolve({ status: 200, json: async () => geometryFixture({ coordinates: [{ x: HALLGRIMSKIRKJA_XY.x, y: HALLGRIMSKIRKJA_XY.y, z: null }, { x: ISAFJORDUR_XY.x, y: ISAFJORDUR_XY.y, z: null }] }) });
      }
      return Promise.resolve({ status: 200, json: async () => ({ schemaVersion: 1, tier: 0, status: "unsupported", from: params.get("from"), to: params.get("to"), geometryId: null }) });
    }));
    render(<MemoryRouter><WinterRoute /></MemoryRouter>);
    await selectAndSubmit("budardalur", "holmavik");
    await screen.findByTestId("winter-route-map-container");

    await selectAndSubmit("holmavik", "budardalur");
    await waitFor(() => expect(screen.getByText(translations.is.winterRouteNoRouteYet)).toBeInTheDocument());
    expect(screen.queryByTestId("winter-route-map-container")).toBeNull();
  });
});

// Ticket #492, route-map round 2 -- closes 5 mutation survivors named in
// Jonesy's result-review.md (M2, M5, M8, M11, M12): each of these was a
// real behavior already present in round 1's code, just never asserted by
// a test that would fail if the behavior broke.
describe("Ticket #492, route-map round 2 -- mutation-closing tests (result-review.md R4/V5)", () => {
  // Three genuine interior midpoints (never collinear-degenerate with the
  // two endpoints), forward-projected via the SAME test-only helper
  // winterRouteProjection.test.js itself uses -- not hardcoded/guessed
  // EPSG:3057 values.
  const MID1 = { lat: 64.8, lon: -22.3 };
  const MID2 = { lat: 65.3, lon: -22.6 };
  const MID3 = { lat: 65.7, lon: -22.9 };
  const MID1_XY = __forwardWgs84ToEpsg3057ForTests(MID1.lat, MID1.lon);
  const MID2_XY = __forwardWgs84ToEpsg3057ForTests(MID2.lat, MID2.lon);
  const MID3_XY = __forwardWgs84ToEpsg3057ForTests(MID3.lat, MID3.lon);
  const FIVE_NODE_COORDS = [
    { x: HALLGRIMSKIRKJA_XY.x, y: HALLGRIMSKIRKJA_XY.y, z: null },
    { x: MID1_XY.x, y: MID1_XY.y, z: null },
    { x: MID2_XY.x, y: MID2_XY.y, z: null },
    { x: MID3_XY.x, y: MID3_XY.y, z: null },
    { x: ISAFJORDUR_XY.x, y: ISAFJORDUR_XY.y, z: null },
  ];

  it("M11: a 5-node line projects and renders every real vertex, including a genuine midpoint -- no silent simplification", async () => {
    vi.stubGlobal("fetch", geometryAwareFetch({ coordinates: FIVE_NODE_COORDS }));
    render(<MemoryRouter><WinterRoute /></MemoryRouter>);
    await selectAndSubmit("budardalur", "holmavik");
    const mapContainer = await screen.findByTestId("winter-route-map-container");
    const polyline = within(mapContainer).getByTestId("map-polyline");
    const points = JSON.parse(polyline.getAttribute("data-points"));
    expect(points).toHaveLength(5);
    expect(points[0][0]).toBeCloseTo(HALLGRIMSKIRKJA_LATLON[0], 4);
    expect(points[2][0]).toBeCloseTo(MID2.lat, 3);
    expect(points[2][1]).toBeCloseTo(MID2.lon, 3);
    expect(points[4][0]).toBeCloseTo(ISAFJORDUR_LATLON[0], 4);
  });

  it("M2: the end marker sits on the REAL last node of a 5-node line, never latLngs[1] (the second node)", async () => {
    vi.stubGlobal("fetch", geometryAwareFetch({ coordinates: FIVE_NODE_COORDS }));
    render(<MemoryRouter><WinterRoute /></MemoryRouter>);
    await selectAndSubmit("budardalur", "holmavik");
    const mapContainer = await screen.findByTestId("winter-route-map-container");
    const markers = within(mapContainer).getAllByTestId("map-marker");

    const startMarker = markers.find((m) => m.getAttribute("data-title") === translations.is.winterRouteMapRouteStart);
    const endMarker = markers.find((m) => m.getAttribute("data-title") === translations.is.winterRouteMapRouteEnd);
    expect(startMarker).toBeTruthy();
    expect(endMarker).toBeTruthy();

    const startPos = JSON.parse(startMarker.getAttribute("data-position"));
    const endPos = JSON.parse(endMarker.getAttribute("data-position"));
    expect(startPos[0]).toBeCloseTo(HALLGRIMSKIRKJA_LATLON[0], 4);
    expect(endPos[0]).toBeCloseTo(ISAFJORDUR_LATLON[0], 4);
    // The named failure mode: an end marker wrongly pinned to latLngs[1]
    // (MID1) instead of the real last node (ISAFJORDUR).
    expect(Math.abs(endPos[0] - MID1.lat)).toBeGreaterThan(0.2);
  });

  it("M5: the estimated-connector note is shown only when estimatedConnectorLengthM > 0", async () => {
    const coords = [{ x: HALLGRIMSKIRKJA_XY.x, y: HALLGRIMSKIRKJA_XY.y, z: null }, { x: ISAFJORDUR_XY.x, y: ISAFJORDUR_XY.y, z: null }];
    vi.stubGlobal("fetch", geometryAwareFetch({ coordinates: coords, estimatedConnectorLengthM: 0 }));
    render(<MemoryRouter><WinterRoute /></MemoryRouter>);
    await selectAndSubmit("budardalur", "holmavik");
    await screen.findByTestId("winter-route-map-container");
    expect(screen.queryByText(translations.is.winterRouteMapEstimatedConnectorNote)).toBeNull();
  });

  it("M5: ... and IS shown once estimatedConnectorLengthM is a positive number", async () => {
    const coords = [{ x: HALLGRIMSKIRKJA_XY.x, y: HALLGRIMSKIRKJA_XY.y, z: null }, { x: ISAFJORDUR_XY.x, y: ISAFJORDUR_XY.y, z: null }];
    vi.stubGlobal("fetch", geometryAwareFetch({ coordinates: coords, estimatedConnectorLengthM: 450 }));
    render(<MemoryRouter><WinterRoute /></MemoryRouter>);
    await selectAndSubmit("budardalur", "holmavik");
    await screen.findByTestId("winter-route-map-container");
    await waitFor(() => expect(screen.getByText(translations.is.winterRouteMapEstimatedConnectorNote)).toBeInTheDocument());
  });

  it("M8: the planar-length caveat is always shown, whether or not a line is drawn", async () => {
    vi.stubGlobal("fetch", geometryAwareFetch({ coordinates: [{ x: HALLGRIMSKIRKJA_XY.x, y: HALLGRIMSKIRKJA_XY.y, z: null }, { x: ISAFJORDUR_XY.x, y: ISAFJORDUR_XY.y, z: null }] }));
    render(<MemoryRouter><WinterRoute /></MemoryRouter>);
    await selectAndSubmit("budardalur", "holmavik");
    await screen.findByTestId("winter-route-map-container");
    expect(screen.getByText(translations.is.winterRouteMapPlanarLengthCaveat)).toBeInTheDocument();
  });

  it("M8: ... and also when there is no line at all (missing/invalid geometry)", async () => {
    vi.stubGlobal("fetch", geometryAwareFetch({ coordinates: [] }));
    render(<MemoryRouter><WinterRoute /></MemoryRouter>);
    await selectAndSubmit("budardalur", "holmavik");
    await screen.findByTestId("winter-route-data");
    expect(await screen.findByText(translations.is.winterRouteMapPlanarLengthCaveat)).toBeInTheDocument();
  });

  it("M12: a forecast point whose own hours don't include the selected time shows 'not available' inside ITS popup, never blank/crash", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockImplementation((url) => {
        const u = String(url);
        if (u.includes("/api/winter-route-data")) {
          return Promise.resolve({
            status: 200,
            json: async () => {
              const base = dataFixture({});
              // A point whose own `hours` array never contains either
              // currently-available HOURS[0]/HOURS[1] slot -- the SAME
              // "no matching hour" shape the table's own WinterRoutePointRow
              // already renders a dash for, just never exercised on the map.
              base.forecast.points[0].hours = ["2099-01-01T00:00"];
              base.forecast.points[0].series = {
                temperature_2m: [0], wind_speed_10m: [0], wind_gusts_10m: [0], precipitation: [0], weather_code: [0],
              };
              return base;
            },
          });
        }
        return Promise.resolve({ status: 200, json: async () => geometryFixture({ coordinates: [{ x: HALLGRIMSKIRKJA_XY.x, y: HALLGRIMSKIRKJA_XY.y, z: null }, { x: ISAFJORDUR_XY.x, y: ISAFJORDUR_XY.y, z: null }] }) });
      })
    );
    render(<MemoryRouter><WinterRoute /></MemoryRouter>);
    await selectAndSubmit("budardalur", "holmavik");
    const mapContainer = await screen.findByTestId("winter-route-map-container");
    await waitFor(() => expect(within(mapContainer).getAllByTestId("map-marker").length).toBeGreaterThan(0));
    expect(within(mapContainer).getByText(translations.is.winterRouteForecastNotAvailableAtComputedTime)).toBeInTheDocument();
  });
});

// Ticket #492, route-map round 2, R1/V3(d) -- a static-analysis guard
// against the exact class of bug Jonesy's result-review caught (R1): a
// `t("winterRoute...")` call in WinterRouteMapInner.jsx naming a key that
// does not exist in EITHER dictionary. The existing generic "both
// languages expose the same winterRoute* key set" test (WinterRoute.test.jsx)
// cannot catch this -- a key absent from BOTH dictionaries trivially
// satisfies "same count". This test greps the real source file for every
// literal `t("winterRoute...")` call and checks each one resolves to a
// real, non-empty value in both languages.
describe("Ticket #492, route-map round 2, R1/V3(d) -- every t(\"winterRoute...\") call in the map component names a real key", () => {
  it("every literal key the map popup/marker code calls t() with exists in both is and en", () => {
    const source = fs.readFileSync(path.join(process.cwd(), "src/pages/WinterRouteMapInner.jsx"), "utf8");
    const keys = [...source.matchAll(/\bt\(\s*"(winterRoute[A-Za-z0-9]+)"\s*\)/g)].map((m) => m[1]);
    expect(keys.length).toBeGreaterThan(5);
    for (const key of keys) {
      expect(translations.is[key], `missing IS key: ${key}`).toBeTruthy();
      expect(translations.en[key], `missing EN key: ${key}`).toBeTruthy();
    }
  });
});
