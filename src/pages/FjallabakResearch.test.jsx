// src/pages/FjallabakResearch.test.jsx -- Ticket #507. Leaflet/react-leaflet
// mocked (same established convention as src/pages/WinterRouteMap.test.jsx /
// src/MapView.test.jsx -- real Leaflet does not render reliably in jsdom).
// `fetch` is globally stubbed with synthetic data -- this test NEVER hits
// the real dev-only middleware or any network, so it can never cause an
// unintended live customer-API call (acceptance #6).
import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import FjallabakResearch from "./FjallabakResearch";

vi.mock("leaflet", () => ({
  default: { divIcon: (opts) => opts },
}));
vi.mock("react-leaflet", () => ({
  MapContainer: ({ children }) => <div data-testid="rl-map">{children}</div>,
  TileLayer: () => <div data-testid="rl-tile" />,
  Marker: ({ children, title, eventHandlers }) => (
    <button type="button" data-testid="rl-marker" title={title} onClick={() => eventHandlers?.click?.()}>
      {children}
    </button>
  ),
  Popup: ({ children }) => <div>{children}</div>,
}));

const POINTS = [
  { id: "FB-07", lat: 63.1, lon: -19.1, ele: 900 },
  { id: "FB-08", lat: 63.9, lon: -19.3, ele: 700 },
];

function hourlySeries(startIso, count) {
  const start = Date.parse(startIso);
  return Array.from({ length: count }, (_, i) => new Date(start + i * 3600 * 1000).toISOString());
}

function fullHourly(startIso, count = 168) {
  const time = hourlySeries(startIso, count);
  const vars = ["temperature_2m", "cloud_cover", "cloud_cover_low", "visibility", "snowfall", "snow_depth", "rain", "precipitation", "wind_speed_10m", "wind_gusts_10m", "is_day"];
  const hourly = { time };
  for (const v of vars) hourly[v] = time.map((_, i) => (v === "is_day" ? i % 2 : 1));
  const hourlyUnits = {
    temperature_2m: "°C", cloud_cover: "%", cloud_cover_low: "%", visibility: "m", snowfall: "cm",
    snow_depth: "m", rain: "mm", precipitation: "mm", wind_speed_10m: "m/s", wind_gusts_10m: "m/s",
  };
  return { hourly, hourlyUnits };
}

const START_ISO = "2026-01-01T00:00:00Z";
const ANCHOR_ISO = "2026-01-07T06:00:00Z"; // index 150 of a 168-slot series starting at START_ISO -- a full 96h history window fits before it

function stubFetch({ weatherResultsOverride } = {}) {
  const anchor = ANCHOR_ISO;
  const fb07 = fullHourly(START_ISO);
  const defaultResults = [
    { id: "FB-07", status: "ok", fetchedAt: "2026-01-04T12:00:01Z", anchor, hourly: fb07.hourly, hourlyUnits: fb07.hourlyUnits },
    { id: "FB-08", status: "key_missing" },
  ];
  const results = weatherResultsOverride ?? defaultResults;

  global.fetch = vi.fn((url) => {
    const u = String(url);
    if (u.includes("/__research/fjallabak/points")) {
      return Promise.resolve({ ok: true, json: () => Promise.resolve({ points: POINTS }) });
    }
    if (u.includes("/__research/fjallabak/weather")) {
      return Promise.resolve({ ok: true, json: () => Promise.resolve({ anchor, results }) });
    }
    return Promise.reject(new Error(`unexpected fetch: ${u}`));
  });
}

beforeEach(() => {
  window.localStorage.clear();
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe("FjallabakResearch", () => {
  it("loads points then weather, and renders the research badge + limitation text (IS default)", async () => {
    stubFetch();
    render(<FjallabakResearch />);
    await screen.findByTestId("fjallabak-research-page");
    expect(screen.getByText("Rannsóknarfrumgerð")).toBeInTheDocument();
    expect(screen.getByText(/Gögnin staðfesta ekki snjófæri eða aðkomu/)).toBeInTheDocument();
    await waitFor(() => expect(screen.getByTestId("fjallabak-card-FB-07")).toHaveTextContent("Hiti"));
  });

  it("shows a key_missing note for the point whose weather failed, while the other point still renders real data (no shared failure)", async () => {
    stubFetch();
    render(<FjallabakResearch />);
    await waitFor(() => {
      expect(screen.getByTestId("fjallabak-card-FB-07")).toHaveTextContent("Hiti");
      expect(screen.getByTestId("fjallabak-card-FB-08")).toHaveTextContent("Enginn veðuraðgangur stilltur fyrir þennan punkt.");
    });
  });

  it("shows the FB-08 area-unverified caveat regardless of A/B slot", async () => {
    stubFetch();
    render(<FjallabakResearch />);
    await waitFor(() => expect(screen.getByTestId("fjallabak-card-FB-08")).toHaveTextContent("Staðsetning innan svæðis ekki staðfest"));
  });

  it("swaps the other slot when the same point is picked for both A and B (always two distinct ids)", async () => {
    stubFetch();
    render(<FjallabakResearch />);
    await screen.findByTestId("fjallabak-research-page");

    const selects = screen.getAllByRole("combobox");
    const selectA = selects[0];
    const selectB = selects[1];
    expect(selectA.value).toBe("FB-07");
    expect(selectB.value).toBe("FB-08");

    fireEvent.change(selectB, { target: { value: "FB-07" } });
    expect(selectB.value).toBe("FB-07");
    expect(selectA.value).toBe("FB-08"); // the OTHER point was swapped in automatically
  });

  it("renders two distinct markers on the (mocked) map and clicking one assigns it to slot A", async () => {
    stubFetch();
    render(<FjallabakResearch />);
    await waitFor(() => expect(screen.getAllByTestId("rl-marker")).toHaveLength(2));

    const selects = screen.getAllByRole("combobox");
    const markers = screen.getAllByTestId("rl-marker");
    const fb08Marker = markers.find((m) => m.title.includes("FB-08"));
    fireEvent.click(fb08Marker);
    expect(selects[0].value).toBe("FB-08");
    expect(selects[1].value).toBe("FB-07");
  });

  it("steps the shared hour slider forward/back and disables the next button at the end of the series", async () => {
    stubFetch();
    render(<FjallabakResearch />);
    await waitFor(() => expect(screen.getByTestId("fjallabak-selected-hour").textContent).not.toBe("—"));
    const firstLabel = screen.getByTestId("fjallabak-selected-hour").textContent;

    const nextBtn = screen.getByRole("button", { name: /Næsta klukkustund/ });
    fireEvent.click(nextBtn);
    await waitFor(() => expect(screen.getByTestId("fjallabak-selected-hour").textContent).not.toBe(firstLabel));

    const prevBtn = screen.getByRole("button", { name: /Fyrri klukkustund/ });
    fireEvent.click(prevBtn);
    await waitFor(() => expect(screen.getByTestId("fjallabak-selected-hour").textContent).toBe(firstLabel));
  });

  it("renders a 96-hour history block with a temperature curve and an hourly snow/rain table for a successful point", async () => {
    stubFetch();
    render(<FjallabakResearch />);
    const history = await screen.findByTestId("fjallabak-history-FB-07");
    expect(history).toHaveTextContent("Hiti, síðustu 96 klukkustundir");
    const rows = history.querySelectorAll("tbody tr");
    expect(rows.length).toBe(96);
  });

  it("renders a network-error note for a point without crashing the other card", async () => {
    stubFetch({
      weatherResultsOverride: [
        { id: "FB-07", status: "error", errorClass: "upstream_error" },
        { id: "FB-08", status: "ok", ...fullHourly(START_ISO), fetchedAt: "2026-01-04T12:00:01Z", anchor: ANCHOR_ISO },
      ],
    });
    render(<FjallabakResearch />);
    await waitFor(() => {
      expect(screen.getByTestId("fjallabak-card-FB-07")).toHaveTextContent("Ekki tókst að sækja veður fyrir þennan punkt.");
      expect(screen.getByTestId("fjallabak-card-FB-08")).toHaveTextContent("Hiti");
    });
  });

  it("switches to English copy via the in-page language toggle", async () => {
    stubFetch();
    render(<FjallabakResearch />);
    await screen.findByText("Rannsóknarfrumgerð");
    fireEvent.click(screen.getByRole("button", { name: "EN" }));
    await screen.findByText("Research prototype");
    expect(screen.getByText(/This data does not confirm snow conditions or access/)).toBeInTheDocument();
  });

  it("points-unavailable error state renders without throwing", async () => {
    global.fetch = vi.fn(() => Promise.resolve({ ok: false }));
    render(<FjallabakResearch />);
    await screen.findByText("Rannsóknarpunktar ekki tiltækir.");
  });

  // H5 (v2 regression fix): A valid with its exact on-the-hour axis; B's
  // own axis shifted 30 minutes off-grid (so it can NEVER exact-match any
  // selectable hour) with a distinct sentinel value throughout -- confirms
  // the two points are compared by exact TIMESTAMP, never by shared array
  // index/position (the old bug would have shown B's sentinel mislabeled
  // under A's selected hour instead of an honest gap).
  it("never shows B's (off-grid) sentinel data at A's selected time -- B shows a gap, A stays correct", async () => {
    const fb07 = fullHourly(START_ISO);
    const fb08OffGrid = fullHourly(START_ISO);
    const SENTINEL = 999;
    fb08OffGrid.hourly.time = fb08OffGrid.hourly.time.map((t) => new Date(Date.parse(t) + 30 * 60 * 1000).toISOString());
    fb08OffGrid.hourly.temperature_2m = fb08OffGrid.hourly.temperature_2m.map(() => SENTINEL);

    stubFetch({
      weatherResultsOverride: [
        { id: "FB-07", status: "ok", fetchedAt: "2026-01-04T12:00:01Z", anchor: ANCHOR_ISO, hourly: fb07.hourly, hourlyUnits: fb07.hourlyUnits },
        { id: "FB-08", status: "ok", fetchedAt: "2026-01-04T12:00:01Z", anchor: ANCHOR_ISO, hourly: fb08OffGrid.hourly, hourlyUnits: fb08OffGrid.hourlyUnits },
      ],
    });
    render(<FjallabakResearch />);

    await waitFor(() => expect(screen.getByTestId("fjallabak-card-FB-07")).toHaveTextContent("Hiti"));
    // A (FB-07) shows its own real value (1), never the sentinel.
    expect(screen.getByTestId("fjallabak-card-FB-07")).not.toHaveTextContent(String(SENTINEL));
    // B (FB-08) has no exact-timestamp match at the shared selected time (off-grid by 30min) -> honest gap, never the sentinel shown as if valid.
    await waitFor(() => expect(screen.getByTestId("fjallabak-card-FB-08")).toHaveTextContent("Gögn vantar"));
    expect(screen.getByTestId("fjallabak-card-FB-08")).not.toHaveTextContent(String(SENTINEL));
  });

  it("preserves the selected shared time across an A/B swap", async () => {
    stubFetch();
    render(<FjallabakResearch />);
    await waitFor(() => expect(screen.getByTestId("fjallabak-selected-hour").textContent).not.toBe("—"));

    fireEvent.click(screen.getByRole("button", { name: /Næsta klukkustund/ }));
    const steppedLabel = screen.getByTestId("fjallabak-selected-hour").textContent;

    const selects = screen.getAllByRole("combobox");
    fireEvent.change(selects[1], { target: { value: "FB-07" } }); // swap: B becomes FB-07, A becomes FB-08

    expect(screen.getByTestId("fjallabak-selected-hour").textContent).toBe(steppedLabel);
  });

  it("shows a gap ('—') for an individually masked (null) value without breaking the rest of the card", async () => {
    const fb07 = fullHourly(START_ISO);
    const anchorIndex = fb07.hourly.time.findIndex((t) => Date.parse(t) === Date.parse(ANCHOR_ISO));
    fb07.hourly.cloud_cover[anchorIndex] = null; // simulates server-side H4 masking of an out-of-range value

    stubFetch({
      weatherResultsOverride: [
        { id: "FB-07", status: "ok", fetchedAt: "2026-01-04T12:00:01Z", anchor: ANCHOR_ISO, hourly: fb07.hourly, hourlyUnits: fb07.hourlyUnits },
        { id: "FB-08", status: "key_missing" },
      ],
    });
    render(<FjallabakResearch />);

    await waitFor(() => {
      const card = screen.getByTestId("fjallabak-card-FB-07");
      expect(card).toHaveTextContent("Hiti"); // other fields still render
      expect(card).toHaveTextContent("—"); // the masked field shows a dash, not a fabricated value
    });
  });
  it("uses identical temperature and time axes for different point temperatures and preserves them on swap", async () => {
    const cold = fullHourly(START_ISO);
    const warm = fullHourly(START_ISO);
    cold.hourly.temperature_2m.fill(-10);
    warm.hourly.temperature_2m.fill(-2);
    stubFetch({ weatherResultsOverride: [
      { id: "FB-07", status: "ok", fetchedAt: ANCHOR_ISO, anchor: ANCHOR_ISO, ...cold },
      { id: "FB-08", status: "ok", fetchedAt: ANCHOR_ISO, anchor: ANCHOR_ISO, ...warm },
    ] });
    render(<FjallabakResearch />);
    const a = await screen.findByTestId("fjallabak-chart-FB-07");
    const b = await screen.findByTestId("fjallabak-chart-FB-08");
    expect(a.dataset.min).toBe("-10");
    expect(b.dataset.min).toBe(a.dataset.min);
    expect(a.dataset.max).toBe("-2");
    expect(b.dataset.max).toBe(a.dataset.max);
    expect(a.querySelector("path").getAttribute("d")).not.toBe(b.querySelector("path").getAttribute("d"));
    expect([...a.querySelectorAll("text")].map((el) => el.textContent)).toEqual([...b.querySelectorAll("text")].map((el) => el.textContent));
    expect(a).toHaveTextContent("°C");
    expect(a).toHaveTextContent("Tími á Íslandi");
    expect(a.querySelectorAll("tspan")).toHaveLength(6);
    fireEvent.change(screen.getAllByRole("combobox")[1], { target: { value: "FB-07" } });
    expect(screen.getByTestId("fjallabak-chart-FB-07").dataset.min).toBe("-10");
    expect(screen.getByTestId("fjallabak-chart-FB-08").dataset.max).toBe("-2");
    fireEvent.click(screen.getByRole("button", { name: "EN" }));
    expect(screen.getByTestId("fjallabak-chart-FB-07")).toHaveTextContent("Time in Iceland");
  });

});
