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
  { id: "FB-07", lat: 63.1, lon: -19.1, areaUnverified: false },
  { id: "FB-08", lat: 63.9, lon: -19.3, areaUnverified: true },
];

// #512: the full ten-point production catalog, used only by the
// production-path (`DEV=false`) tests below -- DEV's own manifest-backed
// flow is unchanged and still only ever has the two points above.
const CATALOG_TEN = [
  { id: "FB-01", lat: 64.08, lon: -19.71, areaUnverified: true },
  { id: "FB-02", lat: 63.82, lon: -20.02, areaUnverified: true },
  { id: "FB-03", lat: 63.82, lon: -18.96, areaUnverified: true },
  { id: "FB-04", lat: 64.09, lon: -19.08, areaUnverified: true },
  { id: "FB-05", lat: 63.54, lon: -19.26, areaUnverified: true },
  { id: "FB-06", lat: 63.82, lon: -19.52, areaUnverified: true },
  { id: "FB-07", lat: 63.94, lon: -19.15, areaUnverified: false },
  { id: "FB-08", lat: 63.93, lon: -18.88, areaUnverified: true },
  { id: "FB-09", lat: 63.67, lon: -19.09, areaUnverified: true },
  { id: "FB-10", lat: 63.6, lon: -19.15, areaUnverified: true },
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

// #512: a production-mode (`DEV=false`) fetch stub for the single
// `/api/fjallabak-research` endpoint. `weatherById` supplies a canned
// `ok` result per id on demand so any pair can be requested; ids not
// present there come back `key_missing`, same shape the real endpoint
// would use for an id whose auth/upstream failed.
function stubProductionFetch({ weatherById = {} } = {}) {
  global.fetch = vi.fn((url) => {
    const u = String(url);
    if (!u.startsWith("/api/fjallabak-research")) {
      return Promise.reject(new Error(`unexpected fetch in production mode: ${u}`));
    }
    const [, query] = u.split("?");
    const ids = query ? new URLSearchParams(query).get("ids").split(",") : ["FB-07", "FB-08"];
    const results = ids.map((id) => weatherById[id] ?? { id, status: "key_missing" });
    return Promise.resolve({ ok: true, json: () => Promise.resolve({ points: CATALOG_TEN, anchor: ANCHOR_ISO, results }) });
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

  // #512/C3: the hint text used to name only FB-07/FB-08 and (per Jonesy's
  // review) implicitly asserted confirmed area membership for a catalog
  // that is now ten points (eight UNKNOWN, one AMBIGUOUS) -- it must read
  // neutrally for any size catalog and never claim area membership.
  it("shortens the repeated point label in the A/B picker options to bare IDs, with a NEUTRAL shared hint (no FB-07/FB-08-only claim, no area-membership assertion)", async () => {
    stubFetch();
    renderPage();
    await screen.findByTestId("fjallabak-research-page");
    const selects = screen.getAllByRole("combobox");
    for (const select of selects) {
      const optionTexts = [...select.options].map((o) => o.textContent);
      expect(optionTexts).toEqual(["FB-07", "FB-08"]);
    }
    expect(screen.getByText(/rannsóknarpunkta, ekki staðfestra nafngreindra staða/)).toBeInTheDocument();
    expect(screen.getByText(/Svæðisaðild getur verið óstaðfest/)).toBeInTheDocument();
    expect(screen.queryByText(/FB-07 \/ FB-08 eru afmarkaðir/)).toBe(null); // the old FB-07/FB-08-only wording is gone

    fireEvent.click(screen.getByRole("button", { name: LANGUAGE_BUTTON_IS }));
    await screen.findByText("Research prototype");
    expect(screen.getByText(/research points, not confirmed named locations/)).toBeInTheDocument();
    expect(screen.getByText(/Area membership may be unverified/)).toBeInTheDocument();
    expect(screen.queryByText(/FB-07 \/ FB-08 are bounded/)).toBe(null); // the old FB-07/FB-08-only wording is gone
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

// #512: ten-point catalog, independent A/B selection, canonical-pair
// fetching. Production-only (DEV's manifest-backed flow is unchanged,
// M1) -- every test here forces `DEV=false`.
describe("FjallabakResearch -- #512 ten-point catalog (production)", () => {
  function okResult(id, overrides = {}) {
    const fb = fullHourly(START_ISO);
    return { id, status: "ok", fetchedAt: "2026-01-04T12:00:01Z", anchor: ANCHOR_ISO, hourly: fb.hourly, hourlyUnits: fb.hourlyUnits, ...overrides };
  }

  beforeEach(() => {
    vi.stubEnv("DEV", false);
    vi.stubEnv("MODE", "production");
  });

  it("renders all ten points as options in both A and B pickers", async () => {
    stubProductionFetch({ weatherById: { "FB-07": okResult("FB-07"), "FB-08": okResult("FB-08") } });
    renderPage();
    await screen.findByTestId("fjallabak-research-page");
    const selects = screen.getAllByRole("combobox");
    for (const select of selects) {
      const optionTexts = [...select.options].map((o) => o.textContent);
      expect(optionTexts).toEqual(["FB-01", "FB-02", "FB-03", "FB-04", "FB-05", "FB-06", "FB-07", "FB-08", "FB-09", "FB-10"]);
    }
  });

  it("picking a brand-new point for A keeps B unchanged, and fetches only that new pair (FB-01/FB-08)", async () => {
    stubProductionFetch({
      weatherById: { "FB-07": okResult("FB-07"), "FB-08": okResult("FB-08"), "FB-01": okResult("FB-01") },
    });
    renderPage();
    await screen.findByTestId("fjallabak-research-page");
    const callsAfterMount = global.fetch.mock.calls.length;

    const selects = screen.getAllByRole("combobox");
    fireEvent.change(selects[0], { target: { value: "FB-01" } });

    await waitFor(() => expect(selects[1].value).toBe("FB-08")); // B unchanged
    expect(selects[0].value).toBe("FB-01");
    await waitFor(() => expect(global.fetch.mock.calls.length).toBe(callsAfterMount + 1)); // exactly one new fetch
    const lastUrl = String(global.fetch.mock.calls.at(-1)[0]);
    expect(lastUrl).toContain("ids=FB-01,FB-08");
  });

  it("works for an arbitrary pair not involving the default (FB-03/FB-06), and for FB-01/FB-10 with a same-value swap", async () => {
    stubProductionFetch({
      weatherById: {
        "FB-07": okResult("FB-07"),
        "FB-08": okResult("FB-08"),
        "FB-01": okResult("FB-01"),
        "FB-03": okResult("FB-03"),
        "FB-06": okResult("FB-06"),
        "FB-10": okResult("FB-10"),
      },
    });
    renderPage();
    await screen.findByTestId("fjallabak-research-page");

    const selects = screen.getAllByRole("combobox");
    fireEvent.change(selects[0], { target: { value: "FB-01" } });
    await waitFor(() => expect(selects[0].value).toBe("FB-01"));
    fireEvent.change(selects[1], { target: { value: "FB-10" } });
    await waitFor(() => expect(selects[1].value).toBe("FB-10"));
    // Picking A's current value (FB-01) again for A is a no-op pair-wise,
    // but picking the CURRENT B (FB-10) for A must swap the two slots.
    fireEvent.change(selects[0], { target: { value: "FB-10" } });
    await waitFor(() => expect(selects[0].value).toBe("FB-10"));
    expect(selects[1].value).toBe("FB-01"); // swapped, not reset

    fireEvent.change(selects[0], { target: { value: "FB-03" } });
    await waitFor(() => expect(selects[0].value).toBe("FB-03"));
    fireEvent.change(selects[1], { target: { value: "FB-06" } });
    await waitFor(() => expect(selects[1].value).toBe("FB-06"));
    expect(selects[0].value).toBe("FB-03"); // untouched by B's own pick
  });

  it("swapping the SAME pair (A<->B) never triggers a new fetch", async () => {
    stubProductionFetch({ weatherById: { "FB-07": okResult("FB-07"), "FB-08": okResult("FB-08") } });
    renderPage();
    await screen.findByTestId("fjallabak-research-page");
    const callsAfterMount = global.fetch.mock.calls.length;

    const selects = screen.getAllByRole("combobox");
    fireEvent.change(selects[1], { target: { value: "FB-07" } }); // swap: B<-FB-07, A<-FB-08 (pickPairSlot swap rule)
    await waitFor(() => expect(selects[1].value).toBe("FB-07"));
    expect(selects[0].value).toBe("FB-08");

    expect(global.fetch.mock.calls.length).toBe(callsAfterMount); // no new request for a same-pair swap
  });

  // #512/C2 regression -- the exact race Jonesy's review demonstrated: the
  // pair-fetch effect used to depend on idA/idB separately, so swapping
  // A/B WHILE that same pair's request was still in flight changed the
  // effect's deps (even though the pair itself didn't), ran the effect's
  // cleanup (aborting the in-flight fetch), and the re-run then bailed
  // out early because the canonical key already matched -- leaving
  // weatherStatus stuck on "loading" forever. This stub honours the real
  // AbortSignal (the earlier stub didn't), so it can actually catch that.
  it("a swap of the SAME pair while its request is still pending does NOT abort it, and the deferred response still lands correctly once it resolves", async () => {
    const deferred = new Map(); // url -> { resolve, aborted }
    let fetchCalls = 0;
    global.fetch = vi.fn((url, { signal } = {}) => {
      fetchCalls++;
      const key = String(url);
      const entry = { aborted: false, resolveFn: null };
      const promise = new Promise((resolve, reject) => {
        entry.resolveFn = resolve;
        signal?.addEventListener("abort", () => {
          entry.aborted = true;
          reject(Object.assign(new Error("aborted"), { name: "AbortError" }));
        });
      });
      deferred.set(key, entry);
      return promise;
    });

    renderPage();
    // Resolve the initial mount request immediately (default FB-07/FB-08 pair).
    await waitFor(() => expect(deferred.size).toBe(1));
    const mountUrl = [...deferred.keys()][0];
    deferred.get(mountUrl).resolveFn({
      ok: true,
      json: () =>
        Promise.resolve({
          points: CATALOG_TEN,
          anchor: ANCHOR_ISO,
          results: [okResult("FB-07"), okResult("FB-08")],
        }),
    });
    await screen.findByTestId("fjallabak-research-page");
    await waitFor(() => expect(screen.getByTestId("fjallabak-comparison-table")).toHaveTextContent("1.0 °C"));

    // Pick a brand-new pair (FB-01 into A) -- this starts a new, still-
    // pending request for "FB-01|FB-08".
    const selects = screen.getAllByRole("combobox");
    fireEvent.change(selects[0], { target: { value: "FB-01" } });
    await waitFor(() => expect(deferred.size).toBe(2));
    const pairUrl = [...deferred.keys()].at(-1);
    expect(fetchCalls).toBe(2);

    // Swap A/B of that SAME pair WHILE its request is still pending.
    fireEvent.change(selects[1], { target: { value: "FB-01" } }); // B<-FB-01 (current A) -> swap: A<-FB-08, B<-FB-01
    await waitFor(() => expect(selects[1].value).toBe("FB-01"));
    expect(selects[0].value).toBe("FB-08");

    // The in-flight request must NOT have been aborted, and no extra
    // fetch must have been issued for this same-pair swap.
    expect(deferred.get(pairUrl).aborted).toBe(false);
    expect(fetchCalls).toBe(2);

    // Now resolve the deferred response -- it must land correctly (not
    // stuck on "loading"), regardless of which slot each id ended up in.
    deferred.get(pairUrl).resolveFn({
      ok: true,
      json: () =>
        Promise.resolve({
          points: CATALOG_TEN,
          anchor: ANCHOR_ISO,
          results: [okResult("FB-01"), okResult("FB-08")],
        }),
    });
    await waitFor(() => expect(screen.getByTestId("fjallabak-comparison-table")).toHaveTextContent("1.0 °C"));
    expect(screen.queryByText("Sæki veður…")).toBe(null); // never stuck loading
  });

  it("shows the unverified-area caveat for a newly-picked AMBIGUOUS/UNKNOWN point (FB-01) but never for FB-07 -- proves the flag is the catalog's own per-point field, not a hardcoded id", async () => {
    stubProductionFetch({
      weatherById: { "FB-07": okResult("FB-07"), "FB-08": okResult("FB-08"), "FB-01": okResult("FB-01") },
    });
    renderPage();
    await screen.findByTestId("fjallabak-research-page");

    const selects = screen.getAllByRole("combobox");
    fireEvent.change(selects[0], { target: { value: "FB-01" } }); // A<-FB-01 (UNKNOWN), B stays FB-08 (AMBIGUOUS)
    await waitFor(() => expect(selects[0].value).toBe("FB-01"));

    const table = screen.getByTestId("fjallabak-comparison-table");
    // Both columns carry the caveat here (neither point is FB-07) --
    // confirms it is NOT hardcoded to the old fixed "FB-08" id, since
    // FB-01 (never special-cased anywhere) shows it too.
    const headerRow = table.querySelector("thead tr");
    expect(headerRow.textContent.match(/Staðsetning innan svæðis ekki staðfest/g) ?? []).toHaveLength(2);

    fireEvent.change(selects[1], { target: { value: "FB-07" } }); // B<-FB-07 (NEAR_REFERENCE); A (FB-01) unchanged
    await waitFor(() => expect(selects[1].value).toBe("FB-07"));
    const headerRowAfter = screen.getByTestId("fjallabak-comparison-table").querySelector("thead tr");
    // Exactly one caveat now -- FB-01's column keeps it, FB-07's never does.
    expect(headerRowAfter.textContent.match(/Staðsetning innan svæðis ekki staðfest/g) ?? []).toHaveLength(1);
  });

  it("renders up to ten markers on the map once opened, and clicking a neutral (non-A/B) marker assigns it to slot A per the same pickPairSlot rule", async () => {
    stubProductionFetch({ weatherById: { "FB-07": okResult("FB-07"), "FB-08": okResult("FB-08") } });
    renderPage();
    await openDisclosure("Skoða kort");
    await waitFor(() => expect(screen.getAllByTestId("rl-marker")).toHaveLength(10));

    const markers = screen.getAllByTestId("rl-marker");
    const fb03Marker = markers.find((m) => m.title.includes("FB-03"));
    fireEvent.click(fb03Marker);

    const selects = screen.getAllByRole("combobox");
    await waitFor(() => expect(selects[0].value).toBe("FB-03"));
    expect(selects[1].value).toBe("FB-08"); // B unchanged (FB-03 wasn't the current B)
  });
});

// Ticket #514 -- closed-by-default "snowfall totals" disclosure. Client-only:
// no new fetch, no hook/state/cache change. fullHourly() gives every point a
// constant snowfall=1cm/hour, so a full N-hour window sums to exactly N.0cm
// -- simple, deterministic values for assertions, not meant to be realistic.
describe("FjallabakResearch -- #514 snowfall totals disclosure", () => {
  it("is closed by default, opens to exactly four window rows (both IDs), and opening/closing sends 0 extra fetches", async () => {
    stubFetch();
    renderPage();
    await waitFor(() => expect(screen.getByTestId("fjallabak-selected-hour").textContent).not.toBe("—"));
    expect(screen.getByTestId("fjallabak-snowfall-disclosure")).not.toHaveAttribute("open");
    const callsBefore = global.fetch.mock.calls.length;

    await openDisclosure("Skoða snjókomusummur");
    expect(screen.getByTestId("fjallabak-snowfall-disclosure")).toHaveAttribute("open");
    const table = screen.getByTestId("fjallabak-snowfall-table");
    expect(table.querySelectorAll("tbody tr").length).toBe(4);
    for (const h of [24, 48, 72, 96]) expect(table).toHaveTextContent(`${h} klst.`);

    fireEvent.click(screen.getByText("Skoða snjókomusummur"));
    expect(screen.getByTestId("fjallabak-snowfall-disclosure")).not.toHaveAttribute("open");
    expect(global.fetch.mock.calls.length).toBe(callsBefore); // open+close never fetches
  });

  it("shows a full sum with coverage for the OK point, a single status note (not four) for the non-ok point, the limitation text, and switches language", async () => {
    stubFetch(); // FB-07 ok, FB-08 key_missing (default)
    renderPage();
    await openDisclosure("Skoða snjókomusummur");
    const table = screen.getByTestId("fjallabak-snowfall-table");
    expect(table).toHaveTextContent("96.0 cm");
    expect(table).toHaveTextContent("(96/96 klst.)");
    expect(table).toHaveTextContent("Enginn veðuraðgangur stilltur fyrir þennan punkt.");
    const occurrences = table.textContent.match(/Enginn veðuraðgangur/g) ?? [];
    expect(occurrences.length).toBe(1); // one rowSpan note, never once per row
    expect(screen.getByTestId("fjallabak-snowfall-disclosure")).toHaveTextContent(
      "Líkanreiknuð snjókoma er ekki snjódýpt, púður eða staðfest snjófæri."
    );

    fireEvent.click(screen.getByRole("button", { name: LANGUAGE_BUTTON_IS }));
    await screen.findByText("Research prototype");
    const tableEn = screen.getByTestId("fjallabak-snowfall-table");
    expect(tableEn).toHaveTextContent("96.0 cm");
    expect(tableEn).toHaveTextContent("(96/96h)");
    expect(tableEn).toHaveTextContent("Modeled snowfall is not snow depth, powder, or confirmed travel conditions.");
  });

  it("stepping the shared time slider updates both columns' sums and still sends 0 extra fetches", async () => {
    // Non-constant snowfall-by-hour-index so a 1-hour step in T actually
    // changes every window's sum (drops the oldest hour, adds the newest).
    const fb07 = fullHourly(START_ISO);
    const fb08 = fullHourly(START_ISO);
    fb07.hourly.snowfall = fb07.hourly.time.map((_, i) => i % 5);
    fb08.hourly.snowfall = fb08.hourly.time.map((_, i) => i % 5);
    stubFetch({
      weatherResultsOverride: [
        { id: "FB-07", status: "ok", fetchedAt: "2026-01-04T12:00:01Z", anchor: ANCHOR_ISO, ...fb07 },
        { id: "FB-08", status: "ok", fetchedAt: "2026-01-04T12:00:01Z", anchor: ANCHOR_ISO, ...fb08 },
      ],
    });
    renderPage();
    await openDisclosure("Skoða snjókomusummur");
    const table = screen.getByTestId("fjallabak-snowfall-table");
    await waitFor(() => expect(table).toHaveTextContent("cm"));
    const textBefore = table.textContent;
    const callsBefore = global.fetch.mock.calls.length;

    fireEvent.click(screen.getByRole("button", { name: /Næsta klukkustund/ }));
    await waitFor(() => expect(screen.getByTestId("fjallabak-snowfall-table").textContent).not.toBe(textBefore));
    expect(global.fetch.mock.calls.length).toBe(callsBefore);
  });

  it("an A/B swap keeps each point's own sum attached to its own id, not swapped or stale under the new header", async () => {
    const cold = fullHourly(START_ISO);
    const warm = fullHourly(START_ISO);
    cold.hourly.snowfall.fill(2);
    warm.hourly.snowfall.fill(5);
    stubFetch({
      weatherResultsOverride: [
        { id: "FB-07", status: "ok", fetchedAt: ANCHOR_ISO, anchor: ANCHOR_ISO, ...cold },
        { id: "FB-08", status: "ok", fetchedAt: ANCHOR_ISO, anchor: ANCHOR_ISO, ...warm },
      ],
    });
    renderPage();
    await openDisclosure("Skoða snjókomusummur");
    const table = screen.getByTestId("fjallabak-snowfall-table");
    await waitFor(() => expect(table).toHaveTextContent("192.0 cm")); // FB-07 (A): 96h * 2cm
    expect(table).toHaveTextContent("480.0 cm"); // FB-08 (B): 96h * 5cm

    fireEvent.change(screen.getAllByRole("combobox")[1], { target: { value: "FB-07" } }); // swap: B<-FB-07, A<-FB-08
    await waitFor(() => expect(screen.getAllByRole("combobox")[1].value).toBe("FB-07"));
    // Same two real sums still present, now under swapped columns -- never
    // recomputed from a stale leftover, never dropped.
    expect(table).toHaveTextContent("192.0 cm");
    expect(table).toHaveTextContent("480.0 cm");
  });

  it("shows a PARTIAL row (missing-hour gap, no fabricated subtotal) and an UNKNOWN row (wrong unit) with real/expected hour counts", async () => {
    const fb07 = fullHourly(START_ISO);
    // #514: a genuine gap just below the anchor breaks every window's full
    // coverage (all four windows end at/through the anchor).
    const anchorIndex = fb07.hourly.time.findIndex((t) => Date.parse(t) === Date.parse(ANCHOR_ISO));
    fb07.hourly.snowfall[anchorIndex - 1] = null;
    const fb08 = fullHourly(START_ISO);
    fb08.hourlyUnits.snowfall = "in"; // wrong unit -> unknown, never a cm-sum assertion
    stubFetch({
      weatherResultsOverride: [
        { id: "FB-07", status: "ok", fetchedAt: "2026-01-04T12:00:01Z", anchor: ANCHOR_ISO, ...fb07 },
        { id: "FB-08", status: "ok", fetchedAt: "2026-01-04T12:00:01Z", anchor: ANCHOR_ISO, ...fb08 },
      ],
    });
    renderPage();
    await openDisclosure("Skoða snjókomusummur");
    const table = screen.getByTestId("fjallabak-snowfall-table");
    await waitFor(() => expect(table).toHaveTextContent("Gögn vantar — 23/24 klst."));
    expect(table).toHaveTextContent("Gögn ekki tiltæk — 0/24 klst.");
    expect(table).not.toHaveTextContent("NaN");
  });

  it("the stale ('older data') pair state and the snowfall totals disclosure coexist without error", async () => {
    const fb07 = fullHourly(START_ISO);
    const fb08 = fullHourly(START_ISO);
    const STALE_FETCHED_AT = "2026-01-04T09:00:00Z";
    stubFetch({
      weatherResultsOverride: [
        { id: "FB-07", status: "ok", fetchedAt: STALE_FETCHED_AT, anchor: ANCHOR_ISO, ...fb07, stale: true },
        { id: "FB-08", status: "ok", fetchedAt: STALE_FETCHED_AT, anchor: ANCHOR_ISO, ...fb08, stale: true },
      ],
    });
    renderPage();
    await waitFor(() => expect(screen.getByTestId("fjallabak-stale-note")).toBeInTheDocument());
    await openDisclosure("Skoða snjókomusummur");
    expect(screen.getByTestId("fjallabak-snowfall-table")).toHaveTextContent("96.0 cm");
  });

  it("an error-status point shows its ordinary error note in the snowfall table, never a summary under the new id", async () => {
    stubFetch({
      weatherResultsOverride: [
        { id: "FB-07", status: "error", errorClass: "upstream_error" },
        { id: "FB-08", status: "ok", ...fullHourly(START_ISO), fetchedAt: "2026-01-04T12:00:01Z", anchor: ANCHOR_ISO },
      ],
    });
    renderPage();
    await openDisclosure("Skoða snjókomusummur");
    const table = screen.getByTestId("fjallabak-snowfall-table");
    await waitFor(() => expect(table).toHaveTextContent("Ekki tókst að sækja veður fyrir þennan punkt."));
    expect(table).toHaveTextContent("96.0 cm"); // FB-08's own real sum, unaffected
  });
});

describe("FjallabakResearch -- #515 temperature summary disclosure", () => {
  it("is closed by default, opens to exactly four window rows (both IDs), and opening/closing sends 0 extra fetches", async () => {
    stubFetch();
    renderPage();
    await waitFor(() => expect(screen.getByTestId("fjallabak-selected-hour").textContent).not.toBe("—"));
    expect(screen.getByTestId("fjallabak-temperature-disclosure")).not.toHaveAttribute("open");
    const callsBefore = global.fetch.mock.calls.length;

    await openDisclosure("Skoða hitasamantekt");
    expect(screen.getByTestId("fjallabak-temperature-disclosure")).toHaveAttribute("open");
    const table = screen.getByTestId("fjallabak-temperature-table");
    expect(table.querySelectorAll("tbody tr").length).toBe(4);
    for (const h of [24, 48, 72, 96]) expect(table).toHaveTextContent(`${h} klst.`);

    fireEvent.click(screen.getByText("Skoða hitasamantekt"));
    expect(screen.getByTestId("fjallabak-temperature-disclosure")).not.toHaveAttribute("open");
    expect(global.fetch.mock.calls.length).toBe(callsBefore); // open+close never fetches
  });

  it("shows full min/max with coverage for the OK point, a single status note (not four) for the non-ok point, the limitation text, and switches language", async () => {
    // fullHourly's default temperature_2m is a constant 1 -- make it vary
    // so min != max and the test actually exercises both labels.
    const fb07 = fullHourly(START_ISO);
    fb07.hourly.temperature_2m = fb07.hourly.time.map((_, i) => (i % 7) - 3);
    stubFetch({
      weatherResultsOverride: [
        { id: "FB-07", status: "ok", fetchedAt: "2026-01-04T12:00:01Z", anchor: ANCHOR_ISO, ...fb07 },
        { id: "FB-08", status: "key_missing" },
      ],
    });
    renderPage();
    await openDisclosure("Skoða hitasamantekt");
    const table = screen.getByTestId("fjallabak-temperature-table");
    await waitFor(() => expect(table).toHaveTextContent("Lægst:"));
    expect(table).toHaveTextContent("Lægst: -3.0°C");
    expect(table).toHaveTextContent("Hæst: 3.0°C");
    expect(table).toHaveTextContent("(96/96 klst.)");
    expect(table).toHaveTextContent("Enginn veðuraðgangur stilltur fyrir þennan punkt.");
    const occurrences = table.textContent.match(/Enginn veðuraðgangur/g) ?? [];
    expect(occurrences.length).toBe(1); // one rowSpan note, never once per row
    expect(screen.getByTestId("fjallabak-temperature-disclosure")).toHaveTextContent(
      "Lofthiti staðfestir ekki snjófæri eða harðfenni."
    );

    fireEvent.click(screen.getByRole("button", { name: LANGUAGE_BUTTON_IS }));
    await screen.findByText("Research prototype");
    const tableEn = screen.getByTestId("fjallabak-temperature-table");
    expect(tableEn).toHaveTextContent("Min: -3.0°C");
    expect(tableEn).toHaveTextContent("Max: 3.0°C");
    expect(tableEn).toHaveTextContent("(96/96h)");
    expect(tableEn).toHaveTextContent("Air temperature does not confirm snow conditions or crust.");
  });

  it("normalizes a rounded negative-zero min/max display (e.g. -0.04°C) to 0.0°C, never a misleading -0.0°C", async () => {
    const fb07 = fullHourly(START_ISO);
    fb07.hourly.temperature_2m = fb07.hourly.time.map(() => -0.04);
    stubFetch({
      weatherResultsOverride: [
        { id: "FB-07", status: "ok", fetchedAt: "2026-01-04T12:00:01Z", anchor: ANCHOR_ISO, ...fb07 },
        { id: "FB-08", status: "key_missing" },
      ],
    });
    renderPage();
    await openDisclosure("Skoða hitasamantekt");
    const table = screen.getByTestId("fjallabak-temperature-table");
    await waitFor(() => expect(table).toHaveTextContent("Lægst: 0.0°C"));
    expect(table).toHaveTextContent("Hæst: 0.0°C");
    expect(table).not.toHaveTextContent("-0.0°C");
  });

  it("stepping the shared time slider updates both columns' min/max and still sends 0 extra fetches", async () => {
    // Strictly increasing temperature-by-hour-index -- a cyclic series
    // (e.g. i % N) would keep every window's min/max CONSTANT once the
    // window exceeds the cycle length (every phase already present), so
    // a monotonic series is used instead to guarantee a 1-hour step in T
    // actually shifts both the min and the max.
    const fb07 = fullHourly(START_ISO);
    const fb08 = fullHourly(START_ISO);
    fb07.hourly.temperature_2m = fb07.hourly.time.map((_, i) => i);
    fb08.hourly.temperature_2m = fb08.hourly.time.map((_, i) => i);
    stubFetch({
      weatherResultsOverride: [
        { id: "FB-07", status: "ok", fetchedAt: "2026-01-04T12:00:01Z", anchor: ANCHOR_ISO, ...fb07 },
        { id: "FB-08", status: "ok", fetchedAt: "2026-01-04T12:00:01Z", anchor: ANCHOR_ISO, ...fb08 },
      ],
    });
    renderPage();
    await openDisclosure("Skoða hitasamantekt");
    const table = screen.getByTestId("fjallabak-temperature-table");
    await waitFor(() => expect(table).toHaveTextContent("°C"));
    const textBefore = table.textContent;
    const callsBefore = global.fetch.mock.calls.length;

    fireEvent.click(screen.getByRole("button", { name: /Næsta klukkustund/ }));
    await waitFor(() => expect(screen.getByTestId("fjallabak-temperature-table").textContent).not.toBe(textBefore));
    expect(global.fetch.mock.calls.length).toBe(callsBefore);
  });

  it("an A/B swap keeps each point's own min/max attached to its own id, not swapped or stale under the new header", async () => {
    const cold = fullHourly(START_ISO);
    const warm = fullHourly(START_ISO);
    cold.hourly.temperature_2m.fill(-8);
    warm.hourly.temperature_2m.fill(12);
    stubFetch({
      weatherResultsOverride: [
        { id: "FB-07", status: "ok", fetchedAt: ANCHOR_ISO, anchor: ANCHOR_ISO, ...cold },
        { id: "FB-08", status: "ok", fetchedAt: ANCHOR_ISO, anchor: ANCHOR_ISO, ...warm },
      ],
    });
    renderPage();
    await openDisclosure("Skoða hitasamantekt");
    const table = screen.getByTestId("fjallabak-temperature-table");
    await waitFor(() => expect(table).toHaveTextContent("-8.0°C")); // FB-07 (A): constant -8°C
    expect(table).toHaveTextContent("12.0°C"); // FB-08 (B): constant 12°C

    fireEvent.change(screen.getAllByRole("combobox")[1], { target: { value: "FB-07" } }); // swap: B<-FB-07, A<-FB-08
    await waitFor(() => expect(screen.getAllByRole("combobox")[1].value).toBe("FB-07"));
    // Same two real extremes still present, now under swapped columns --
    // never recomputed from a stale leftover, never dropped.
    expect(table).toHaveTextContent("-8.0°C");
    expect(table).toHaveTextContent("12.0°C");
  });

  it("shows a PARTIAL row (missing-hour gap, no fabricated extreme) and an UNKNOWN row (wrong unit) with real/expected hour counts", async () => {
    const fb07 = fullHourly(START_ISO);
    // A genuine gap just below the anchor breaks every window's full
    // coverage (all four windows end at/through the anchor).
    const anchorIndex = fb07.hourly.time.findIndex((t) => Date.parse(t) === Date.parse(ANCHOR_ISO));
    fb07.hourly.temperature_2m[anchorIndex - 1] = null;
    const fb08 = fullHourly(START_ISO);
    fb08.hourlyUnits.temperature_2m = "K"; // wrong unit -> unknown, never a min/max assertion
    stubFetch({
      weatherResultsOverride: [
        { id: "FB-07", status: "ok", fetchedAt: "2026-01-04T12:00:01Z", anchor: ANCHOR_ISO, ...fb07 },
        { id: "FB-08", status: "ok", fetchedAt: "2026-01-04T12:00:01Z", anchor: ANCHOR_ISO, ...fb08 },
      ],
    });
    renderPage();
    await openDisclosure("Skoða hitasamantekt");
    const table = screen.getByTestId("fjallabak-temperature-table");
    await waitFor(() => expect(table).toHaveTextContent("Gögn vantar — 23/24 klst."));
    expect(table).toHaveTextContent("Gögn ekki tiltæk — 0/24 klst.");
    expect(table).not.toHaveTextContent("NaN");
  });

  it("the stale ('older data') pair state and the temperature summary disclosure coexist without error", async () => {
    const fb07 = fullHourly(START_ISO);
    const fb08 = fullHourly(START_ISO);
    const STALE_FETCHED_AT = "2026-01-04T09:00:00Z";
    stubFetch({
      weatherResultsOverride: [
        { id: "FB-07", status: "ok", fetchedAt: STALE_FETCHED_AT, anchor: ANCHOR_ISO, ...fb07, stale: true },
        { id: "FB-08", status: "ok", fetchedAt: STALE_FETCHED_AT, anchor: ANCHOR_ISO, ...fb08, stale: true },
      ],
    });
    renderPage();
    await waitFor(() => expect(screen.getByTestId("fjallabak-stale-note")).toBeInTheDocument());
    await openDisclosure("Skoða hitasamantekt");
    expect(screen.getByTestId("fjallabak-temperature-table")).toHaveTextContent("1.0°C"); // fullHourly's default constant temp
  });

  it("an error-status point shows its ordinary error note in the temperature table, never a summary under the new id", async () => {
    stubFetch({
      weatherResultsOverride: [
        { id: "FB-07", status: "error", errorClass: "upstream_error" },
        { id: "FB-08", status: "ok", ...fullHourly(START_ISO), fetchedAt: "2026-01-04T12:00:01Z", anchor: ANCHOR_ISO },
      ],
    });
    renderPage();
    await openDisclosure("Skoða hitasamantekt");
    const table = screen.getByTestId("fjallabak-temperature-table");
    await waitFor(() => expect(table).toHaveTextContent("Ekki tókst að sækja veður fyrir þennan punkt."));
    expect(table).toHaveTextContent("1.0°C"); // FB-08's own real value, unaffected
  });
});
