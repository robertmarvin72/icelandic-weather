// src/pages/FjallabakResearch.test.jsx -- Ticket #507 (ux-ui round). Leaflet/
// react-leaflet mocked (same established convention as src/pages/
// WinterRouteMap.test.jsx / src/MapView.test.jsx -- real Leaflet does not
// render reliably in jsdom). `fetch` is globally stubbed with synthetic
// data -- this test NEVER hits the real dev-only middleware or any
// network, so it can never cause an unintended live customer-API call
// (acceptance #6). J1: the page now renders the shared Header/ServiceNav
// (Brand uses react-router-dom's Link, ServiceNav uses useLocation), so
// every render call below is wrapped in a MemoryRouter.
import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor, fireEvent, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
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

function renderPage() {
  return render(
    <MemoryRouter initialEntries={["/research/fjallabak"]}>
      <FjallabakResearch />
    </MemoryRouter>
  );
}

const LANGUAGE_BUTTON_IS = "Breyta tungumáli";
const LANGUAGE_BUTTON_EN = "Switch language";

async function openDisclosure(summaryText) {
  const summary = await screen.findByText(summaryText);
  fireEvent.click(summary);
}

beforeEach(() => {
  window.localStorage.clear();
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

describe("FjallabakResearch", () => {
  it("loads points then weather, and renders the shared Header/ServiceNav plus the research badge + limitation text (IS default)", async () => {
    stubFetch();
    renderPage();
    await screen.findByTestId("fjallabak-research-page");
    expect(screen.getByText("Rannsóknarfrumgerð")).toBeInTheDocument();
    expect(screen.getByText(/Gögnin staðfesta ekki snjófæri eða aðkomu/)).toBeInTheDocument();
    // J1: shared site navigation is present (ServiceNav's own links).
    expect(screen.getByRole("link", { name: "Tjaldsvæði" })).toBeInTheDocument();
    await waitFor(() => expect(screen.getByTestId("fjallabak-comparison-table")).toHaveTextContent("Hiti"));
  });

  it("shows a loading state and a points-unavailable error state through the SAME shared Header (J1)", async () => {
    global.fetch = vi.fn(() => new Promise(() => {})); // never resolves -> stays in loading
    renderPage();
    expect(screen.getByText("Sæki rannsóknarpunkta…")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Tjaldsvæði" })).toBeInTheDocument();
  });

  it("points-unavailable error state renders through the shared Header without throwing", async () => {
    global.fetch = vi.fn(() => Promise.resolve({ ok: false }));
    renderPage();
    await screen.findByText("Rannsóknarpunktar ekki tiltækir.");
    expect(screen.getByRole("link", { name: "Tjaldsvæði" })).toBeInTheDocument();
  });

  it("shows ONE status note (not a row of dashes) for the point whose weather failed, while the other point's real values still render (J3)", async () => {
    stubFetch();
    renderPage();
    await waitFor(() => {
      const table = screen.getByTestId("fjallabak-comparison-table");
      expect(table).toHaveTextContent("Enginn veðuraðgangur stilltur fyrir þennan punkt.");
      expect(table).toHaveTextContent("1.0 °C"); // FB-07's real temperature value still renders
    });
    // The status note appears exactly once (a single rowSpan cell), never once per row.
    const occurrences = screen.getByTestId("fjallabak-comparison-table").textContent.match(/Enginn veðuraðgangur/g) ?? [];
    expect(occurrences.length).toBe(1);
  });

  it("shows the FB-08 area-unverified caveat in the comparison table header regardless of A/B slot", async () => {
    stubFetch();
    renderPage();
    await waitFor(() => expect(screen.getByTestId("fjallabak-comparison-table")).toHaveTextContent("Staðsetning innan svæðis ekki staðfest"));

    fireEvent.change(screen.getAllByRole("combobox")[1], { target: { value: "FB-07" } }); // swap: B<-FB-07, A<-FB-08
    expect(screen.getByTestId("fjallabak-comparison-table")).toHaveTextContent("Staðsetning innan svæðis ekki staðfest");
  });

  it("swaps the other slot when the same point is picked for both A and B (always two distinct ids)", async () => {
    stubFetch();
    renderPage();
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

  it("the map is closed by default and only mounts (Leaflet) once opened (J2)", async () => {
    stubFetch();
    renderPage();
    await screen.findByTestId("fjallabak-research-page");
    expect(screen.getByTestId("fjallabak-map-disclosure")).not.toHaveAttribute("open");
    expect(screen.queryByTestId("rl-map")).toBe(null);

    await openDisclosure("Skoða kort");
    await waitFor(() => expect(screen.getAllByTestId("rl-marker")).toHaveLength(2));
    expect(screen.getByTestId("fjallabak-map-disclosure")).toHaveAttribute("open");

    fireEvent.click(screen.getByText("Skoða kort"));
    expect(screen.queryByTestId("rl-map")).toBe(null); // unmounted again on close
  });

  it("renders two distinct markers on the (mocked) map once opened, and clicking one assigns it to slot A", async () => {
    stubFetch();
    renderPage();
    await openDisclosure("Skoða kort");
    await waitFor(() => expect(screen.getAllByTestId("rl-marker")).toHaveLength(2));

    const selects = screen.getAllByRole("combobox");
    const markers = screen.getAllByTestId("rl-marker");
    const fb08Marker = markers.find((m) => m.title.includes("FB-08"));
    fireEvent.click(fb08Marker);
    expect(selects[0].value).toBe("FB-08");
    expect(selects[1].value).toBe("FB-07");
  });

  it("opening/closing the map does not trigger a new weather fetch or change the selected A/B/time", async () => {
    stubFetch();
    renderPage();
    await waitFor(() => expect(screen.getByTestId("fjallabak-selected-hour").textContent).not.toBe("—"));
    const callsBefore = global.fetch.mock.calls.length;
    const timeBefore = screen.getByTestId("fjallabak-selected-hour").textContent;

    await openDisclosure("Skoða kort");
    fireEvent.click(screen.getByText("Skoða kort"));

    expect(global.fetch.mock.calls.length).toBe(callsBefore);
    expect(screen.getByTestId("fjallabak-selected-hour").textContent).toBe(timeBefore);
    expect(screen.getAllByRole("combobox")[0].value).toBe("FB-07");
  });

  it("steps the shared hour slider forward/back", async () => {
    stubFetch();
    renderPage();
    await waitFor(() => expect(screen.getByTestId("fjallabak-selected-hour").textContent).not.toBe("—"));
    const firstLabel = screen.getByTestId("fjallabak-selected-hour").textContent;

    const nextBtn = screen.getByRole("button", { name: /Næsta klukkustund/ });
    fireEvent.click(nextBtn);
    await waitFor(() => expect(screen.getByTestId("fjallabak-selected-hour").textContent).not.toBe(firstLabel));

    const prevBtn = screen.getByRole("button", { name: /Fyrri klukkustund/ });
    fireEvent.click(prevBtn);
    await waitFor(() => expect(screen.getByTestId("fjallabak-selected-hour").textContent).toBe(firstLabel));
  });

  it("renders an always-visible 96-hour temperature chart, with the hourly snow/rain table closed by default behind its own disclosure (J1/J2)", async () => {
    stubFetch();
    renderPage();
    const chart = await screen.findByTestId("fjallabak-history-FB-07");
    expect(chart).toHaveTextContent("Hiti, síðustu 96 klukkustundir");

    // J2: closed-by-default disclosures (unlike the map) keep their content in the DOM --
    // checked via the `open` attribute/visibility, never by asserting the text is absent.
    expect(screen.getByTestId("fjallabak-hourly-disclosure")).not.toHaveAttribute("open");

    await openDisclosure("Skoða klukkustundagögn");
    const table = await screen.findByTestId("fjallabak-hourly-table-FB-07");
    const rows = table.querySelectorAll("tbody tr");
    expect(rows.length).toBe(96);
    // J4: the shared preceding-hour explanation is visible here too, not only in the main comparison.
    expect(screen.getByTestId("fjallabak-hourly-disclosure")).toHaveTextContent("liðna klukkustund");
  });

  it("'Um gögnin' is closed by default and shows the human-readable anchor/fetched time, never a raw ISO stamp in the main view", async () => {
    stubFetch();
    renderPage();
    await screen.findByTestId("fjallabak-research-page");

    expect(screen.getByTestId("fjallabak-about-disclosure")).not.toHaveAttribute("open");
    expect(screen.queryByText(/2026-01-04T12:00:01/)).toBe(null); // raw ISO never shown anywhere, open or closed

    await openDisclosure("Um gögnin");
    const about = screen.getByTestId("fjallabak-about-disclosure");
    expect(about).toHaveTextContent("Open-Meteo");
    expect(about).toHaveTextContent("Líkanakeyrsla: óþekkt");
    expect(about).toHaveTextContent("7. jan"); // human-readable anchor/fetched date, not raw ISO
  });

  it("renders a network-error note for a point without breaking the other point's own row values", async () => {
    stubFetch({
      weatherResultsOverride: [
        { id: "FB-07", status: "error", errorClass: "upstream_error" },
        { id: "FB-08", status: "ok", ...fullHourly(START_ISO), fetchedAt: "2026-01-04T12:00:01Z", anchor: ANCHOR_ISO },
      ],
    });
    renderPage();
    await waitFor(() => {
      const table = screen.getByTestId("fjallabak-comparison-table");
      expect(table).toHaveTextContent("Ekki tókst að sækja veður fyrir þennan punkt.");
      expect(table).toHaveTextContent("1.0 °C"); // FB-08's own real value, unaffected
    });
  });

  it("switches to English copy via the shared ServiceNav language control (J1 -- no more standalone page-level toggle)", async () => {
    stubFetch();
    renderPage();
    await screen.findByText("Rannsóknarfrumgerð");
    expect(screen.queryByRole("button", { name: "EN" })).toBe(null); // old standalone control is gone
    fireEvent.click(screen.getByRole("button", { name: LANGUAGE_BUTTON_IS }));
    await screen.findByText("Research prototype");
    expect(screen.getByText(/This data does not confirm snow conditions or access/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: LANGUAGE_BUTTON_EN })).toBeInTheDocument();
  });

  // H5 (v2 regression fix, retained): A valid with its exact on-the-hour
  // axis; B's own axis shifted 30 minutes off-grid (so it can NEVER exact-
  // match any selectable hour) with a distinct sentinel value throughout --
  // confirms the two points are compared by exact TIMESTAMP, never by
  // shared array index/position.
  it("never shows B's (off-grid) sentinel data at A's selected time -- B shows a gap note, A stays correct", async () => {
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
    renderPage();

    await waitFor(() => expect(screen.getByTestId("fjallabak-comparison-table")).toHaveTextContent("1.0 °C"));
    const table = screen.getByTestId("fjallabak-comparison-table");
    expect(table).not.toHaveTextContent(String(SENTINEL));
    expect(table).toHaveTextContent("Gögn vantar");
  });

  it("preserves the selected shared time across an A/B swap", async () => {
    stubFetch();
    renderPage();
    await waitFor(() => expect(screen.getByTestId("fjallabak-selected-hour").textContent).not.toBe("—"));

    fireEvent.click(screen.getByRole("button", { name: /Næsta klukkustund/ }));
    const steppedLabel = screen.getByTestId("fjallabak-selected-hour").textContent;

    const selects = screen.getAllByRole("combobox");
    fireEvent.change(selects[1], { target: { value: "FB-07" } }); // swap: B becomes FB-07, A becomes FB-08

    expect(screen.getByTestId("fjallabak-selected-hour").textContent).toBe(steppedLabel);
  });

  it("shows a gap ('—') for an individually masked (null) value in the comparison table without breaking the rest of the row/point", async () => {
    const fb07 = fullHourly(START_ISO);
    const anchorIndex = fb07.hourly.time.findIndex((t) => Date.parse(t) === Date.parse(ANCHOR_ISO));
    fb07.hourly.cloud_cover[anchorIndex] = null; // simulates server-side H4 masking of an out-of-range value

    stubFetch({
      weatherResultsOverride: [
        { id: "FB-07", status: "ok", fetchedAt: "2026-01-04T12:00:01Z", anchor: ANCHOR_ISO, hourly: fb07.hourly, hourlyUnits: fb07.hourlyUnits },
        { id: "FB-08", status: "key_missing" },
      ],
    });
    renderPage();

    await waitFor(() => {
      const table = screen.getByTestId("fjallabak-comparison-table");
      expect(table).toHaveTextContent("Hiti"); // other rows still render
      expect(table).toHaveTextContent("1.0 °C");
      const cloudRow = within(table).getByText("Skýjahula").closest("tr");
      expect(cloudRow).toHaveTextContent("—"); // the masked field shows a dash, not a fabricated value
    });
  });

  it("uses identical temperature and time axes for different point temperatures and preserves them on swap and language change", async () => {
    const cold = fullHourly(START_ISO);
    const warm = fullHourly(START_ISO);
    cold.hourly.temperature_2m.fill(-10);
    warm.hourly.temperature_2m.fill(-2);
    stubFetch({
      weatherResultsOverride: [
        { id: "FB-07", status: "ok", fetchedAt: ANCHOR_ISO, anchor: ANCHOR_ISO, ...cold },
        { id: "FB-08", status: "ok", fetchedAt: ANCHOR_ISO, anchor: ANCHOR_ISO, ...warm },
      ],
    });
    renderPage();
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

    fireEvent.click(screen.getByRole("button", { name: LANGUAGE_BUTTON_IS }));
    expect(screen.getByTestId("fjallabak-chart-FB-07")).toHaveTextContent("Time in Iceland");
  });

  it("shortens the repeated point label in the A/B picker options to bare IDs, with one shared explanatory hint", async () => {
    stubFetch();
    renderPage();
    await screen.findByTestId("fjallabak-research-page");
    const selects = screen.getAllByRole("combobox");
    for (const select of selects) {
      const optionTexts = [...select.options].map((o) => o.textContent);
      expect(optionTexts).toEqual(["FB-07", "FB-08"]);
    }
    expect(screen.getByText(/rannsóknarpunktar Fjallabaks/)).toBeInTheDocument();
  });

  // #511/K4: the Open-Meteo attribution link must be visible WITHOUT
  // opening any disclosure -- the "Um gögnin" copy is supplementary, not
  // the only place it appears.
  it("shows a visible, LINKED Open-Meteo attribution without opening any disclosure", async () => {
    stubFetch();
    renderPage();
    await screen.findByTestId("fjallabak-research-page");
    expect(screen.getByTestId("fjallabak-about-disclosure")).not.toHaveAttribute("open");
    const link = screen.getByRole("link", { name: "Open-Meteo" });
    expect(link).toHaveAttribute("href", "https://open-meteo.com/");
    expect(link).toHaveAttribute("target", "_blank");
  });

  // #511: a whole-fetch failure (bad response, network error) must show a
  // real error at the points themselves, never the loading message
  // forever -- the exact gap the approved prompt calls out by name.
  it("shows a clear 'weather unavailable' note instead of an endless loading message when the weather call itself fails (points still loaded)", async () => {
    global.fetch = vi.fn((url) => {
      const u = String(url);
      if (u.includes("/__research/fjallabak/points")) {
        return Promise.resolve({ ok: true, json: () => Promise.resolve({ points: POINTS }) });
      }
      if (u.includes("/__research/fjallabak/weather")) {
        return Promise.resolve({ ok: false, status: 502 });
      }
      return Promise.reject(new Error(`unexpected fetch: ${u}`));
    });
    renderPage();
    await screen.findByTestId("fjallabak-research-page"); // points loaded fine
    await waitFor(() => {
      const table = screen.getByTestId("fjallabak-comparison-table");
      expect(table).toHaveTextContent("Veðurgögn ekki tiltæk.");
    });
    expect(screen.queryByText("Sæki veður…")).toBe(null); // never stuck in loading
  });

  // #511/L2: a whole-pair stale fallback is shown with its REAL original
  // fetch time, clearly marked as older data, never silently presented as
  // current.
  it("shows the 'older data' note with the real original fetch time when the server marks both points stale", async () => {
    const fb07 = fullHourly(START_ISO);
    const fb08 = fullHourly(START_ISO);
    const STALE_FETCHED_AT = "2026-01-04T09:00:00Z";
    stubFetch({
      weatherResultsOverride: [
        { id: "FB-07", status: "ok", fetchedAt: STALE_FETCHED_AT, anchor: ANCHOR_ISO, hourly: fb07.hourly, hourlyUnits: fb07.hourlyUnits, stale: true },
        { id: "FB-08", status: "ok", fetchedAt: STALE_FETCHED_AT, anchor: ANCHOR_ISO, hourly: fb08.hourly, hourlyUnits: fb08.hourlyUnits, stale: true },
      ],
    });
    renderPage();
    await waitFor(() => {
      const note = screen.getByTestId("fjallabak-stale-note");
      expect(note).toHaveTextContent("Eldri gögn");
      expect(note).toHaveTextContent("4. jan"); // human-readable, derived from the real stale fetchedAt
    });
  });

  // #511: in a production build the page talks to ONE fixed, same-origin
  // endpoint instead of the two DEV-only calls -- verified by forcing
  // import.meta.env.DEV to false (the repo's own established pattern, see
  // src/App.logoutWiring.test.jsx).
  it("uses the single fixed /api/fjallabak-research endpoint in a production build (DEV=false)", async () => {
    vi.stubEnv("DEV", false);
    vi.stubEnv("MODE", "production");
    const anchor = ANCHOR_ISO;
    const fb07 = fullHourly(START_ISO);
    global.fetch = vi.fn((url) => {
      const u = String(url);
      if (u === "/api/fjallabak-research") {
        return Promise.resolve({
          ok: true,
          json: () =>
            Promise.resolve({
              points: POINTS,
              anchor,
              results: [
                { id: "FB-07", status: "ok", fetchedAt: "2026-01-04T12:00:01Z", anchor, hourly: fb07.hourly, hourlyUnits: fb07.hourlyUnits },
                { id: "FB-08", status: "key_missing" },
              ],
            }),
        });
      }
      return Promise.reject(new Error(`unexpected fetch in production mode: ${u}`));
    });

    renderPage();
    await screen.findByTestId("fjallabak-research-page");
    await waitFor(() => expect(screen.getByTestId("fjallabak-comparison-table")).toHaveTextContent("1.0 °C"));
    expect(global.fetch).toHaveBeenCalledTimes(1);
    expect(global.fetch).toHaveBeenCalledWith("/api/fjallabak-research", expect.anything());
  });
});
