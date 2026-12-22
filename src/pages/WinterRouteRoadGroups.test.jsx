// src/pages/WinterRouteRoadGroups.test.jsx -- Ticket #508: compact road list.
// Rendered behaviour of (1) the surface-condition pill (M1), (2) the visible
// notice label (R-D1), (3) groups of PROVEN neighbouring sections (M2-M6),
// (4) open-group state vs route identity (A -> B -> A), (5) the full list
// never grouped. The pure grouping rules themselves are unit-tested in
// src/lib/winterRoadRuns.test.js (incl. real stored geometry).
import React from "react";
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, waitFor, within, fireEvent, cleanup } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import WinterRoute from "./WinterRoute";
import { translations } from "../i18n/translations";

vi.mock("react-helmet-async", () => ({ Helmet: ({ children }) => <>{children}</> }));
vi.mock("leaflet", () => ({
  default: { divIcon: (o) => o, latLngBounds: (pts) => ({ isValid: () => pts.length > 0, getCenter: () => ({ lat: 65, lng: -19 }) }) },
}));
vi.mock("react-leaflet", () => ({
  MapContainer: ({ children }) => <div>{children}</div>,
  TileLayer: () => <div />,
  Polyline: () => <div />,
  Marker: ({ children }) => <div>{children}</div>,
  Popup: ({ children }) => <div>{children}</div>,
  ZoomControl: () => <div />,
  useMap: () => ({ fitBounds: vi.fn(), invalidateSize: vi.fn() }),
  // Ticket #526 -- the new endpoint picker's own zoom-tier visibility
  // uses useMapEvent; a no-op here is enough for this file's own scope.
  useMapEvent: () => {},
}));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function pad2(n) { return String(n).padStart(2, "0"); }
function futureHourString(h) {
  const d = new Date(Date.now() + h * 3600000);
  return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}T${pad2(d.getUTCHours())}:00`;
}
const HOURS = [futureHourString(2), futureHourString(3)];

function selectPlace(input, placeId) {
  fireEvent.focus(input);
  const listbox = document.getElementById(input.getAttribute("aria-controls"));
  const option = listbox?.querySelector(`[data-place-id="${placeId}"]`);
  if (!option) throw new Error(`no option ${placeId}`);
  fireEvent.mouseDown(option);
  fireEvent.click(option);
}
async function selectAndSubmit(from, to) {
  const fromInput = await screen.findByLabelText(translations.is.winterRouteFromLabel);
  const toInput = screen.getByLabelText(translations.is.winterRouteToLabel);
  selectPlace(fromInput, from);
  selectPlace(toInput, to);
  fireEvent.click(screen.getByRole("button", { name: translations.is.winterRouteShowRouteButton }));
}

const HAZ = { category: "hazard_notice", positiveStyleEligible: false, astandYfirbord: "HALKUBLETTIR", astandVidbotaruppl: null, astandLysing: "Hálkublettir", astandLysingEn: "Patches of ice" };
function section(id, over = {}) {
  return {
    idButur: id, nameIs: `Kafli ${id}`, nameEn: `Section ${id}`, routeLengthM: 1000, routeLengthFraction: 0.1, isEdgeSegment: false,
    segmentDataAvailable: true, ambiguous: false, ...HAZ, export: { isStale: false }, registration: { isOld: false }, notices: [], ...over,
  };
}
const sl = (idbutur, joinGapM) => ({ sourceId: 1000 + idbutur, idbutur, joinGapM });

function dataFor(from, to, geometryId, roadSections) {
  return {
    from, to, geometryId, regionVersion: "r1", routeLengthM: 10000, generatedAt: "2026-11-24T09:00:00.000Z", roadSections,
    roadMeta: { available: true, stale: false, cacheAgeMs: 0, segmentsAvailable: true, pointsAvailable: true, pointsFeedUnavailableOrStale: false },
    forecast: {
      available: true, window: { startHour: HOURS[0], endHour: HOURS[1], expectedHours: HOURS },
      points: [{ id: "p1", labelIs: "Punktur Eitt", labelEn: "Point One", available: true, returnedLatitude: 65, returnedLongitude: -21, elevation: 10, hours: HOURS, series: { temperature_2m: [-1.5, null], wind_speed_10m: [5, null], wind_gusts_10m: [9, null], precipitation: [0, null], weather_code: [3, null] } }],
      stale: false, cacheAgeMs: 0,
    },
  };
}

// routes: { "from|to": { geometryId, slices, sections } }
function routesFetch(routes) {
  return vi.fn().mockImplementation((url) => {
    const u = String(url);
    const q = new URL(u, "http://localhost").searchParams;
    const key = `${q.get("from")}|${q.get("to")}`;
    const r = routes[key];
    if (!r) return Promise.reject(new Error(`no fixture for ${u}`));
    if (u.includes("/api/winter-route-data")) {
      return Promise.resolve({ status: 200, json: async () => dataFor(q.get("from"), q.get("to"), q.get("geometryId"), r.sections) });
    }
    return Promise.resolve({ status: 200, json: async () => ({ schemaVersion: 1, tier: 0, status: "geometry_only", from: q.get("from"), to: q.get("to"), geometryId: r.geometryId, slices: r.slices }) });
  });
}

async function openRoute(routes, from = "budardalur", to = "holmavik") {
  vi.stubGlobal("fetch", routesFetch(routes));
  render(<MemoryRouter><WinterRoute /></MemoryRouter>);
  await selectAndSubmit(from, to);
  const region = await screen.findByTestId("winter-route-data");
  await waitFor(() => expect(screen.getByText(translations.is.winterRouteDataConnectedDisclaimer)).toBeInTheDocument());
  return region;
}

// 1,2,3 = same hazard, literal joints (a group); 4 = active notice; 5 = closed
const ROUTE_A = {
  geometryId: "geo-A",
  slices: [sl(1, null), sl(2, 0), sl(3, 0), sl(4, 0), sl(5, 0)],
  sections: [
    section(1), section(2), section(3),
    section(4, { notices: [{ idPunktur: 41, astand: "SNJOKOMA", status: "active", lysing: "Snjókoma á kafla 4", lysingEn: "Snowfall on section 4" }] }),
    section(5, { category: "closed", astandYfirbord: "LOKAD", astandLysing: "Lokað", astandLysingEn: "Closed" }),
  ],
};
const groupHeading = (region) => region.querySelector('[id^="winter-route-group-"]');
const norm = (el) => el.textContent.replace(/\s+/g, " ").trim();

describe("Ticket #508 -- compact road list (rendered)", () => {
  it("M1: a known surface condition is the pill text; the generic 'Aðgát – tilkynning' never appears for rows without a notice; closure and notice rows stay visible by default", async () => {
    const region = await openRoute({ "budardalur|holmavik": ROUTE_A });
    const data = within(region);
    expect(data.queryByText(translations.is.winterRouteCategoryHazardNotice)).toBeNull();
    expect(data.getAllByText("Hálkublettir").length).toBeGreaterThan(0);
    // the notice row is visible without opening anything, with its own text
    expect(data.getByText("Snjókoma á kafla 4")).toBeInTheDocument();
    // the closure keeps its closure pill (category label unchanged)
    expect(data.getByText(translations.is.winterRouteCategoryClosed)).toBeInTheDocument();
  });

  it("M1 (Ripley review F1): GREIDFAERT + THOKA/OVEDUR with no notices shows the additional condition as the pill, never 'Aðgát – tilkynning', and the text appears once per row", async () => {
    const extra = (id, code, is, en) => section(id, { astandYfirbord: "GREIDFAERT", astandVidbotaruppl: code, astandLysing: is, astandLysingEn: en });
    const routes = { "budardalur|holmavik": { geometryId: "geo-F1", slices: [sl(1, null), sl(2, null)], sections: [extra(1, "THOKA", "Þoka", "Fog"), extra(2, "OVEDUR", "Óveður", "Storm conditions")] } };
    const region = await openRoute(routes);
    const data = within(region);
    expect(data.queryByText(translations.is.winterRouteCategoryHazardNotice)).toBeNull();
    expect(data.getAllByText("Þoka")).toHaveLength(1);
    expect(data.getAllByText("Óveður")).toHaveLength(1);
    // information preserved: both rows are visible in the default list
    expect(data.getByText("Kafli 1")).toBeInTheDocument();
    expect(data.getByText("Kafli 2")).toBeInTheDocument();
  });

  it("R-D1: a visible 'Tilkynning' label names the notice list (aria-labelledby) and 'Tilkynningar' is used for several notices", async () => {
    const routes = { "budardalur|holmavik": { ...ROUTE_A, sections: ROUTE_A.sections.map((s) => s.idButur === 4
      ? { ...s, notices: [...s.notices, { idPunktur: 42, astand: "STORHRID", status: "active", lysing: "Stórhríð", lysingEn: "Blizzard" }] } : s) } };
    const region = await openRoute(routes);
    const label = region.querySelector("#winter-route-notices-4");
    expect(label).toBeTruthy();
    expect(label.textContent).toBe(translations.is.winterRouteNoticeLabelMany);
    const list = label.parentElement.querySelector("ul");
    expect(list.getAttribute("aria-labelledby")).toBe("winter-route-notices-4");
    expect(within(list).getByText("Snjókoma á kafla 4")).toBeInTheDocument();
    expect(within(list).getByText("Stórhríð")).toBeInTheDocument();
  });

  it("groups three proven neighbours into one closed row: shared condition, first -> last original names, count, no member rows yet", async () => {
    const region = await openRoute({ "budardalur|holmavik": ROUTE_A });
    const heading = groupHeading(region);
    expect(heading).toBeTruthy();
    expect(norm(heading)).toBe("Kafli 1 → til Kafli 3");
    expect(within(heading.closest("li")).getByText("Hálkublettir")).toBeInTheDocument();
    expect(within(heading.closest("li")).getByText("3 kaflar")).toBeInTheDocument();
    // members are not rendered while closed
    expect(within(region).queryByText("Kafli 2")).toBeNull();
    // everything else is its own row: notice + closure
    expect(within(region).getByText("Kafli 4")).toBeInTheDocument();
    expect(within(region).getByText("Kafli 5")).toBeInTheDocument();
  });

  it("the group's control is a real button with aria-expanded/aria-controls/accessible name; opening shows every member as a full row, closing hides them again", async () => {
    const region = await openRoute({ "budardalur|holmavik": ROUTE_A });
    const btn = within(region).getByRole("button", { name: "Sýna 3 kafla" });
    expect(btn.getAttribute("aria-expanded")).toBe("false");
    expect(btn.getAttribute("aria-controls")).toBeTruthy();
    expect(btn.getAttribute("aria-describedby")).toBe(groupHeading(region).id);
    expect(btn.className).toMatch(/min-h-\[44px\]/);
    fireEvent.click(btn);
    const open = within(region).getByRole("button", { name: "Fela 3 kafla" });
    expect(open.getAttribute("aria-expanded")).toBe("true");
    const list = document.getElementById(open.getAttribute("aria-controls"));
    expect(Array.from(list.querySelectorAll(":scope > ol > li")).map((li) => li.querySelector("span.font-medium").textContent)).toEqual(["Kafli 1", "Kafli 2", "Kafli 3"]);
    fireEvent.click(open);
    expect(within(region).queryByText("Kafli 2")).toBeNull();
  });

  it("the full list ('Sjá alla vegkafla') shows every original section as its own row, never grouped, each exactly once", async () => {
    const region = await openRoute({ "budardalur|holmavik": ROUTE_A });
    fireEvent.click(within(region).getByRole("button", { name: translations.is.winterRouteViewAllSectionsAction }));
    const container = document.getElementById("winter-route-road-details");
    expect(groupHeading(region)).toBeNull();
    expect(Array.from(container.querySelectorAll(":scope > ol > li")).map((li) => li.querySelector("span.font-medium").textContent)).toEqual(["Kafli 1", "Kafli 2", "Kafli 3", "Kafli 4", "Kafli 5"]);
  });

  it("a measured gap (16.568 m), an unknown joint (null) or a missing joinGapM keeps same-condition neighbours as separate rows", async () => {
    for (const gap of [16.568, null, undefined, 0.006]) {
      const route = { ...ROUTE_A, slices: [sl(1, null), sl(2, 0), sl(3, gap), sl(4, 0), sl(5, 0)] };
      const region = await openRoute({ "budardalur|holmavik": route });
      const heading = groupHeading(region);
      expect(norm(heading), String(gap)).toBe("Kafli 1 → til Kafli 2");
      expect(within(region).getByText("Kafli 3")).toBeInTheDocument();
      cleanup();
    }
  });

  it("an estimated connector between sections breaks the group even with joinGapM 0", async () => {
    const route = { ...ROUTE_A, slices: [sl(1, null), sl(2, 0), { sourceId: -1, idbutur: null, estimated: true, joinGapM: null }, sl(3, 0), sl(4, 0), sl(5, 0)] };
    const region = await openRoute({ "budardalur|holmavik": route });
    expect(norm(groupHeading(region))).toBe("Kafli 1 → til Kafli 2");
    expect(within(region).getByText("Kafli 3")).toBeInTheDocument();
  });

  it("unconfirmed route identity (geometry for a different IDBUTUR set) -> no groups, original rows", async () => {
    const route = { ...ROUTE_A, slices: [sl(1, null), sl(2, 0), sl(3, 0), sl(4, 0), sl(99, 0)] };
    const region = await openRoute({ "budardalur|holmavik": route });
    expect(groupHeading(region)).toBeNull();
    for (const id of [1, 2, 3, 4, 5]) expect(within(region).getByText(`Kafli ${id}`)).toBeInTheDocument();
  });

  it("a repeated IDBUTUR along the route is shown once and is never grouped", async () => {
    const route = { ...ROUTE_A, slices: [sl(1, null), sl(2, 0), sl(1, 0), sl(3, 0), sl(4, 0), sl(5, 0)] };
    const region = await openRoute({ "budardalur|holmavik": route });
    expect(within(region).getAllByText("Kafli 1")).toHaveLength(1);
    expect(groupHeading(region)).toBeNull(); // 1 repeated, 2 alone between, 3 alone (4 has a notice)
    expect(within(region).getAllByText("Kafli 3")).toHaveLength(1);
  });

  it("open groups never survive a route identity change, also A -> B -> A", async () => {
    const reverse = { geometryId: "geo-B", slices: [sl(5, null), sl(4, 0), sl(3, 0), sl(2, 0), sl(1, 0)], sections: [...ROUTE_A.sections].reverse() };
    vi.stubGlobal("fetch", routesFetch({ "budardalur|holmavik": ROUTE_A, "holmavik|budardalur": reverse }));
    render(<MemoryRouter><WinterRoute /></MemoryRouter>);
    await selectAndSubmit("budardalur", "holmavik");
    let region = await screen.findByTestId("winter-route-data");
    await waitFor(() => expect(screen.getByText(translations.is.winterRouteDataConnectedDisclaimer)).toBeInTheDocument());
    fireEvent.click(within(region).getByRole("button", { name: "Sýna 3 kafla" }));
    expect(within(region).getByText("Kafli 2")).toBeInTheDocument();

    // -> B (reverse direction: its own group is Kafli 3 → Kafli 1, and it starts closed)
    await selectAndSubmit("holmavik", "budardalur");
    await waitFor(() => expect(norm(groupHeading(screen.getByTestId("winter-route-data")))).toBe("Kafli 3 → til Kafli 1"));
    region = screen.getByTestId("winter-route-data");
    expect(within(region).getByRole("button", { name: "Sýna 3 kafla" }).getAttribute("aria-expanded")).toBe("false");
    expect(within(region).queryByText("Kafli 2")).toBeNull();

    // -> back to A: must be closed again (the earlier open state must not revive)
    await selectAndSubmit("budardalur", "holmavik");
    await waitFor(() => expect(norm(groupHeading(screen.getByTestId("winter-route-data")))).toBe("Kafli 1 → til Kafli 3"));
    region = screen.getByTestId("winter-route-data");
    expect(within(region).getByRole("button", { name: "Sýna 3 kafla" }).getAttribute("aria-expanded")).toBe("false");
    expect(within(region).queryByText("Kafli 2")).toBeNull();
  });

  it("English: names, 'to', count and button labels are localised", async () => {
    vi.stubGlobal("fetch", routesFetch({ "budardalur|holmavik": ROUTE_A }));
    localStorage.setItem("lang", JSON.stringify("en"));
    render(<MemoryRouter><WinterRoute /></MemoryRouter>);
    const fromInput = await screen.findByLabelText(translations.en.winterRouteFromLabel);
    selectPlace(fromInput, "budardalur");
    selectPlace(screen.getByLabelText(translations.en.winterRouteToLabel), "holmavik");
    fireEvent.click(screen.getByRole("button", { name: translations.en.winterRouteShowRouteButton }));
    const region = await screen.findByTestId("winter-route-data");
    await waitFor(() => expect(groupHeading(region)).toBeTruthy());
    expect(norm(groupHeading(region))).toBe("Section 1 → to Section 3");
    expect(within(region).getByText("3 sections")).toBeInTheDocument();
    expect(within(region).getByRole("button", { name: "Show 3 sections" })).toBeInTheDocument();
    expect(within(region).getAllByText("Patches of ice").length).toBeGreaterThan(0);
    localStorage.removeItem("lang");
  });
});
