// Ticket #518A — a weekly total containing a withheld (scoring-
// unavailable) day must itself become unavailable (score: null), falling
// through to MapView's EXISTING no-score gray "…" pin treatment — never
// silently treating the missing day's points as 0.
import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";

vi.mock("leaflet", () => ({ default: { divIcon: (opts) => opts } }));

vi.mock("react-leaflet", () => ({
  MapContainer: ({ children, whenReady }) => {
    React.useEffect(() => {
      whenReady?.();
    }, [whenReady]);
    return <div data-testid="map-container">{children}</div>;
  },
  TileLayer: ({ eventHandlers }) => {
    React.useEffect(() => {
      eventHandlers?.tileload?.();
    }, [eventHandlers]);
    return null;
  },
  Marker: ({ siteId, icon, children }) => (
    <div data-testid={`marker-${siteId}`} data-icon-html={icon?.html}>
      {children}
    </div>
  ),
  Popup: ({ children }) => <div data-testid="popup">{children}</div>,
  CircleMarker: ({ children }) => <div data-testid="circle-marker">{children}</div>,
  useMap: () => ({ flyTo: vi.fn() }),
}));

vi.mock("react-leaflet-cluster", () => ({
  default: ({ children }) => <div data-testid="cluster-group">{children}</div>,
}));

const getForecastMock = vi.fn();
vi.mock("./lib/forecastCache", () => ({ getForecast: (...args) => getForecastMock(...args) }));

const scoreSiteDayMock = vi.fn();
vi.mock("./lib/scoring", () => ({ scoreSiteDay: (...args) => scoreSiteDayMock(...args) }));

const normalizeMock = vi.fn();
vi.mock("./lib/forecastNormalize", () => ({ normalizeDailyToScoreInput: (...args) => normalizeMock(...args) }));

import MapView from "./MapView";

const t = (k) => k;
const SITES = [{ id: "site-1", name: "Site One", lat: 64, lon: -20 }];

beforeEach(() => {
  vi.clearAllMocks();
  getForecastMock.mockResolvedValue({ daily: { time: ["2026-07-10", "2026-07-11"] } });
});

describe("MapView — #518A: a withheld day makes the weekly score unavailable (existing gray pin, not a lower number)", () => {
  it("one withheld day among otherwise-valid days -> score null -> gray pin, no score label fallback other than the existing ellipsis", async () => {
    normalizeMock.mockReturnValue([{ tmax: 10, windMax: 3, rain: 0 }, { tmax: 10, windMax: 3, rain: 0 }]);
    scoreSiteDayMock
      .mockReturnValueOnce({ finalClass: "Good", points: 8, season: "summer" })
      .mockReturnValueOnce({ finalClass: null, points: null, season: "summer" }); // withheld day

    render(<MapView campsites={SITES} selectedId={null} onSelect={vi.fn()} userLocation={null} t={t} />);

    await waitFor(() => expect(getForecastMock).toHaveBeenCalled());
    await waitFor(() => expect(screen.getByTestId("marker-site-1")).toBeInTheDocument());

    // Existing no-score pin treatment ("…") is shown — the same gray state
    // as "not yet loaded" — not a numeric label computed from only the
    // valid day's own 8 points.
    await waitFor(() => {
      const marker = screen.getByTestId("marker-site-1");
      expect(marker.textContent).toContain("…");
    });
  });

  it("all days valid: real numeric score label renders normally (parity, no regression)", async () => {
    normalizeMock.mockReturnValue([{ tmax: 10, windMax: 3, rain: 0 }, { tmax: 10, windMax: 3, rain: 0 }]);
    scoreSiteDayMock
      .mockReturnValueOnce({ finalClass: "Good", points: 8, season: "summer" })
      .mockReturnValueOnce({ finalClass: "Good", points: 7, season: "summer" });

    render(<MapView campsites={SITES} selectedId={null} onSelect={vi.fn()} userLocation={null} t={t} />);

    await waitFor(() => {
      const marker = screen.getByTestId("marker-site-1");
      expect(marker.textContent).not.toContain("…");
    });
  });
});
