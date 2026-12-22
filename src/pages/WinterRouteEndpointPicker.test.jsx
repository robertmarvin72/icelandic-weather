// src/pages/WinterRouteEndpointPicker.test.jsx — Ticket #526.
//
// Leaflet/react-leaflet are mocked (same established convention as
// WinterRouteMap.test.jsx/src/MapView.test.jsx): real Leaflet does not
// render reliably in jsdom. This file additionally wires Marker's
// `eventHandlers.click` and captures `useMapEvent("zoomend", ...)`
// handlers so marker clicks and zoom-tier changes can be simulated —
// real rendering/zoom/tile behavior is verified only by this round's own
// Playwright evidence (cc-report.md).
import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, within, fireEvent, act } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import WinterRoute from "./WinterRoute";
import { translations } from "../i18n/translations";
import { WINTER_ROUTE_ENDPOINT_MAJOR_IDS, WINTER_ROUTE_ENDPOINT_ALL_ZOOM } from "../lib/winterRouteEndpointCoordinates";

vi.mock("react-helmet-async", () => ({
  Helmet: ({ children }) => <>{children}</>,
}));

let zoomEndHandlers = [];
vi.mock("leaflet", () => ({
  default: { divIcon: (opts) => opts },
}));
vi.mock("react-leaflet", () => ({
  MapContainer: ({ children }) => <div>{children}</div>,
  TileLayer: () => <div data-testid="map-tile-layer" />,
  Marker: ({ position, title, eventHandlers }) => (
    <div
      role="button"
      tabIndex={0}
      data-testid="map-marker"
      data-position={JSON.stringify(position)}
      data-title={title}
      onClick={() => eventHandlers?.click?.()}
    />
  ),
  useMapEvent: (type, handler) => {
    if (type === "zoomend") zoomEndHandlers.push(handler);
  },
}));

function fireZoomChange(zoom) {
  act(() => {
    zoomEndHandlers.forEach((h) => h({ target: { getZoom: () => zoom } }));
  });
}

function setViewportWidth(width) {
  Object.defineProperty(window, "innerWidth", { value: width, configurable: true });
}

beforeEach(() => {
  zoomEndHandlers = [];
  localStorage.clear();
  setViewportWidth(1280); // desktop by default
});

async function renderPage() {
  render(
    <MemoryRouter initialEntries={["/route-weather"]}>
      <WinterRoute />
    </MemoryRouter>
  );
  return screen.findByTestId("winter-route-endpoint-picker-map-container");
}

describe("WinterRouteEndpointPicker — prefilled initial A-first/B-unconfirmed behavior", () => {
  it("shows 'Choose starting point (A)' before any map interaction, even though From/To are already prefilled with a valid pair", async () => {
    await renderPage();
    expect(screen.getByText(translations.is.winterRouteEndpointPickerChooseA)).toBeInTheDocument();
  });

  it("the first marker click commits A and clears B (blank To field), arms B next", async () => {
    const mapContainer = await renderPage();
    const toInput = screen.getByLabelText(translations.is.winterRouteToLabel);
    expect(toInput.value).not.toBe("");

    const akureyriMarker = within(mapContainer).getAllByTestId("map-marker").find((m) => (m.getAttribute("data-title") || "").includes("Akureyri"));
    expect(akureyriMarker).toBeTruthy();
    fireEvent.click(akureyriMarker);

    const fromInput = screen.getByLabelText(translations.is.winterRouteFromLabel);
    await waitFor(() => expect(fromInput.value).toBe("Akureyri"));
    expect(toInput.value).toBe("");
    expect(screen.getByText(translations.is.winterRouteEndpointPickerChooseB)).toBeInTheDocument();
  });

  it("a second click completes B; the submit button becomes enabled", async () => {
    const mapContainer = await renderPage();
    const akureyri = within(mapContainer).getAllByTestId("map-marker").find((m) => (m.getAttribute("data-title") || "").includes("Akureyri"));
    fireEvent.click(akureyri);
    const husavik = within(mapContainer).getAllByTestId("map-marker").find((m) => (m.getAttribute("data-title") || "").includes("Húsavík"));
    fireEvent.click(husavik);

    const submitBtn = screen.getByRole("button", { name: translations.is.winterRouteShowRouteButton });
    await waitFor(() => expect(submitBtn).not.toBeDisabled());
    expect(screen.getByLabelText(translations.is.winterRouteFromLabel).value).toBe("Akureyri");
    expect(screen.getByLabelText(translations.is.winterRouteToLabel).value).toBe("Húsavík");
  });
});

describe("WinterRouteEndpointPicker — submit guard (C2)", () => {
  it("the submit button is disabled while B is unconfirmed (visual state only)", async () => {
    const mapContainer = await renderPage();
    const akureyri = within(mapContainer).getAllByTestId("map-marker").find((m) => (m.getAttribute("data-title") || "").includes("Akureyri"));
    fireEvent.click(akureyri);

    const submitBtn = screen.getByRole("button", { name: translations.is.winterRouteShowRouteButton });
    await waitFor(() => expect(submitBtn).toBeDisabled());
  });

  // Ticket #526 correction (approved-prompt-v2.md D3/N2) -- a disabled-
  // button click never reaches handleSubmit at all (jsdom/browsers don't
  // dispatch a submit from a disabled button), so it proves nothing about
  // the HANDLER'S OWN guard. This dispatches submit on the real <form>
  // element directly, bypassing the disabled button entirely, which is
  // the only way to actually exercise handleSubmit's own early-return.
  it("dispatching submit directly on the form (bypassing the disabled button) still fetches nothing while the draft is incomplete", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const mapContainer = await renderPage();
    const akureyri = within(mapContainer).getAllByTestId("map-marker").find((m) => (m.getAttribute("data-title") || "").includes("Akureyri"));
    fireEvent.click(akureyri); // A=Akureyri, B="" (incomplete)

    const fromInput = screen.getByLabelText(translations.is.winterRouteFromLabel);
    fireEvent.submit(fromInput.closest("form"));
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("dispatching submit directly on the form while incomplete leaves an already-applied result unchanged (selection-changed state, not a new request)", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      status: 200,
      json: async () => ({ schemaVersion: 1, tier: 0, status: "unsupported", from: "reykjavik-raudavatn", to: "selfoss" }),
    });
    vi.stubGlobal("fetch", fetchMock);
    await renderPage();
    fireEvent.click(screen.getByRole("button", { name: translations.is.winterRouteShowRouteButton }));
    await waitFor(() => expect(screen.getByText(translations.is.winterRouteNoRouteYet)).toBeInTheDocument());
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const mapContainer = await screen.findByRole("button", { name: translations.is.winterRouteEndpointPickerChangeRoute }).then(async (btn) => {
      fireEvent.click(btn);
      return screen.findByTestId("winter-route-endpoint-picker-map-container");
    });
    const akureyri = within(mapContainer).getAllByTestId("map-marker").find((m) => (m.getAttribute("data-title") || "").includes("Akureyri"));
    fireEvent.click(akureyri); // draft now incomplete (A=Akureyri, B="")

    const fromInput = screen.getByLabelText(translations.is.winterRouteFromLabel);
    fireEvent.submit(fromInput.closest("form"));

    expect(fetchMock).toHaveBeenCalledTimes(1); // no second request
    expect(screen.getByText(translations.is.winterRouteSelectionChangedNotice)).toBeInTheDocument(); // still the prior applied result's own "changed" state, not a fresh fetch
  });
});

// Ticket #526 correction (approved-prompt-v2.md D3) -- an in-memory-only
// demonstration (no file mutation, nothing reverted, no Git touched) that
// the two tests just above actually discriminate: with
// isKnownWinterRoutePlaceId forced to always return true (the real guard
// effectively bypassed), the SAME direct-form-submit action DOES fetch,
// proving the real guard -- not merely "nothing ever fetches in this
// test file" -- is what makes the tests above pass.
describe("WinterRouteEndpointPicker — submit guard mutation check (D3, in-memory only)", () => {
  it("with the guard predicate forced to always-valid, a direct form submit on an incomplete draft DOES fetch (proving the real guard is necessary)", async () => {
    vi.resetModules();
    vi.doMock("../lib/winterRoutePlaces", async (importOriginal) => {
      const actual = await importOriginal();
      return { ...actual, isKnownWinterRoutePlaceId: () => true };
    });
    const fetchMock = vi.fn().mockResolvedValue({ status: 200, json: async () => ({}) });
    vi.stubGlobal("fetch", fetchMock);

    const { default: WinterRouteWithForcedGuard } = await import("./WinterRoute");
    render(
      <MemoryRouter initialEntries={["/route-weather"]}>
        <WinterRouteWithForcedGuard />
      </MemoryRouter>
    );
    const mapContainer = await screen.findByTestId("winter-route-endpoint-picker-map-container");
    const akureyri = within(mapContainer).getAllByTestId("map-marker").find((m) => (m.getAttribute("data-title") || "").includes("Akureyri"));
    fireEvent.click(akureyri); // "incomplete" by the real sentinel, but the forced predicate reports every id as known

    const fromInput = screen.getByLabelText(translations.is.winterRouteFromLabel);
    fireEvent.submit(fromInput.closest("form"));
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());

    vi.doUnmock("../lib/winterRoutePlaces");
    vi.resetModules();
  });
});

describe("WinterRouteEndpointPicker — direct edit preserves the other endpoint", () => {
  it("'Edit A' only changes A on the next click, leaving the existing To value untouched", async () => {
    const mapContainer = await renderPage();
    const toInputBefore = screen.getByLabelText(translations.is.winterRouteToLabel).value;

    fireEvent.click(screen.getByRole("button", { name: translations.is.winterRouteEndpointPickerEditA }));
    const akureyri = within(mapContainer).getAllByTestId("map-marker").find((m) => (m.getAttribute("data-title") || "").includes("Akureyri"));
    fireEvent.click(akureyri);

    await waitFor(() => expect(screen.getByLabelText(translations.is.winterRouteFromLabel).value).toBe("Akureyri"));
    expect(screen.getByLabelText(translations.is.winterRouteToLabel).value).toBe(toInputBefore);
  });
});

describe("WinterRouteEndpointPicker — full pair disarms; new pair re-arms", () => {
  it("after a complete pair, a further click is a no-op until 'New pair' is pressed", async () => {
    const mapContainer = await renderPage();
    const akureyri = within(mapContainer).getAllByTestId("map-marker").find((m) => (m.getAttribute("data-title") || "").includes("Akureyri"));
    const husavik = within(mapContainer).getAllByTestId("map-marker").find((m) => (m.getAttribute("data-title") || "").includes("Húsavík"));
    fireEvent.click(akureyri);
    fireEvent.click(husavik);
    await waitFor(() => expect(screen.getByLabelText(translations.is.winterRouteToLabel).value).toBe("Húsavík"));

    const egilsstadir = within(mapContainer).getAllByTestId("map-marker").find((m) => (m.getAttribute("data-title") || "").includes("Egilsstaðir"));
    fireEvent.click(egilsstadir);
    expect(screen.getByLabelText(translations.is.winterRouteFromLabel).value).toBe("Akureyri");
    expect(screen.getByLabelText(translations.is.winterRouteToLabel).value).toBe("Húsavík");

    fireEvent.click(screen.getByRole("button", { name: translations.is.winterRouteEndpointPickerNewPair }));
    fireEvent.click(egilsstadir);
    await waitFor(() => expect(screen.getByLabelText(translations.is.winterRouteFromLabel).value).toBe("Egilsstaðir"));
    expect(screen.getByLabelText(translations.is.winterRouteToLabel).value).toBe("");
  });
});

describe("WinterRouteEndpointPicker — reset", () => {
  it("clears both sides and re-arms A", async () => {
    const mapContainer = await renderPage();
    const akureyri = within(mapContainer).getAllByTestId("map-marker").find((m) => (m.getAttribute("data-title") || "").includes("Akureyri"));
    fireEvent.click(akureyri);
    fireEvent.click(screen.getByRole("button", { name: translations.is.winterRouteEndpointPickerReset }));
    await waitFor(() => expect(screen.getByLabelText(translations.is.winterRouteFromLabel).value).toBe(""));
    expect(screen.getByLabelText(translations.is.winterRouteToLabel).value).toBe("");
    expect(screen.getByText(translations.is.winterRouteEndpointPickerChooseA)).toBeInTheDocument();
  });
});

// Ticket #526 correction (approved-prompt-v2.md D2/N1) — page-level
// regression for the wrong-slot swap overwrite Jonesy/Ripley found: a
// map-first selection leaving B pending, then Swap, must arm the ACTUAL
// empty side (now A) rather than silently keeping the stale target
// pointed at the side swap just filled.
describe("WinterRouteEndpointPicker — swap while a map pair is half-made (Ticket #526 correction, D1/D2/N1)", () => {
  it("map-select A -> swap -> map-complete: From/To end up correct, the swap-filled side is never overwritten, no fetch fires", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const mapContainer = await renderPage();
    const akureyri = within(mapContainer).getAllByTestId("map-marker").find((m) => (m.getAttribute("data-title") || "").includes("Akureyri"));
    fireEvent.click(akureyri);
    await waitFor(() => expect(screen.getByLabelText(translations.is.winterRouteFromLabel).value).toBe("Akureyri"));
    expect(screen.getByLabelText(translations.is.winterRouteToLabel).value).toBe("");
    expect(screen.getByText(translations.is.winterRouteEndpointPickerChooseB)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: translations.is.winterRouteSwapLabel }));
    await waitFor(() => expect(screen.getByLabelText(translations.is.winterRouteFromLabel).value).toBe(""));
    expect(screen.getByLabelText(translations.is.winterRouteToLabel).value).toBe("Akureyri");
    // The armed target must have followed the empty slot to A, not stayed on B.
    expect(screen.getByText(translations.is.winterRouteEndpointPickerChooseA)).toBeInTheDocument();

    const husavik = within(mapContainer).getAllByTestId("map-marker").find((m) => (m.getAttribute("data-title") || "").includes("Húsavík"));
    fireEvent.click(husavik);
    await waitFor(() => expect(screen.getByLabelText(translations.is.winterRouteFromLabel).value).toBe("Húsavík"));
    // B (Akureyri, already confirmed by the swap) must be completely untouched.
    expect(screen.getByLabelText(translations.is.winterRouteToLabel).value).toBe("Akureyri");

    const submitBtn = screen.getByRole("button", { name: translations.is.winterRouteShowRouteButton });
    await waitFor(() => expect(submitBtn).not.toBeDisabled());

    // Disarmed now -- a further marker click changes nothing.
    const egilsstadir = within(mapContainer).getAllByTestId("map-marker").find((m) => (m.getAttribute("data-title") || "").includes("Egilsstaðir"));
    fireEvent.click(egilsstadir);
    expect(screen.getByLabelText(translations.is.winterRouteFromLabel).value).toBe("Húsavík");
    expect(screen.getByLabelText(translations.is.winterRouteToLabel).value).toBe("Akureyri");

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("mirrored case: repeated swaps alternate the armed/empty side correctly, never clearing an already-confirmed endpoint", async () => {
    const mapContainer = await renderPage();
    const akureyri = within(mapContainer).getAllByTestId("map-marker").find((m) => (m.getAttribute("data-title") || "").includes("Akureyri"));
    fireEvent.click(akureyri); // A=Akureyri, B="", armed B

    fireEvent.click(screen.getByRole("button", { name: translations.is.winterRouteSwapLabel })); // -> A="", B=Akureyri, armed A
    await waitFor(() => expect(screen.getByLabelText(translations.is.winterRouteFromLabel).value).toBe(""));

    fireEvent.click(screen.getByRole("button", { name: translations.is.winterRouteSwapLabel })); // swap again -> A=Akureyri, B="", armed B
    await waitFor(() => expect(screen.getByLabelText(translations.is.winterRouteFromLabel).value).toBe("Akureyri"));
    expect(screen.getByLabelText(translations.is.winterRouteToLabel).value).toBe("");
    expect(screen.getByText(translations.is.winterRouteEndpointPickerChooseB)).toBeInTheDocument();

    const husavik = within(mapContainer).getAllByTestId("map-marker").find((m) => (m.getAttribute("data-title") || "").includes("Húsavík"));
    fireEvent.click(husavik);
    await waitFor(() => expect(screen.getByLabelText(translations.is.winterRouteToLabel).value).toBe("Húsavík"));
    expect(screen.getByLabelText(translations.is.winterRouteFromLabel).value).toBe("Akureyri");
  });

  it("a complete pair's swap remains exactly as before (no armed-target flip, no map-contract side effects)", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    await renderPage();
    const fromBefore = screen.getByLabelText(translations.is.winterRouteFromLabel).value;
    const toBefore = screen.getByLabelText(translations.is.winterRouteToLabel).value;

    fireEvent.click(screen.getByRole("button", { name: translations.is.winterRouteSwapLabel }));
    expect(screen.getByLabelText(translations.is.winterRouteFromLabel).value).toBe(toBefore);
    expect(screen.getByLabelText(translations.is.winterRouteToLabel).value).toBe(fromBefore);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("WinterRouteEndpointPicker — coordinate/visibility (major-only at low zoom, all ids at the threshold, confirmed A/B always retained)", () => {
  it("at the initial (low) zoom, only major ids' markers render", async () => {
    const mapContainer = await renderPage();
    const markers = within(mapContainer).getAllByTestId("map-marker");
    expect(markers.length).toBeLessThan(57);
    expect(markers.length).toBeGreaterThanOrEqual(WINTER_ROUTE_ENDPOINT_MAJOR_IDS.length);
    // A known non-major id must not be visible at low zoom.
    expect(markers.some((m) => (m.getAttribute("data-title") || "").includes("Dalvík"))).toBe(false);
  });

  it("at/above the all-ids zoom threshold, every mapped id's marker renders", async () => {
    const mapContainer = await renderPage();
    fireZoomChange(WINTER_ROUTE_ENDPOINT_ALL_ZOOM);
    await waitFor(() => expect(within(mapContainer).getAllByTestId("map-marker").length).toBe(57));
    expect(within(mapContainer).getAllByTestId("map-marker").some((m) => (m.getAttribute("data-title") || "").includes("Dalvík"))).toBe(true);
  });

  it("a confirmed, non-major endpoint stays visible at low zoom even though its own tier would otherwise hide it", async () => {
    const mapContainer = await renderPage();
    fireZoomChange(WINTER_ROUTE_ENDPOINT_ALL_ZOOM);
    await waitFor(() => expect(within(mapContainer).getAllByTestId("map-marker").length).toBe(57));
    const dalvik = within(mapContainer).getAllByTestId("map-marker").find((m) => (m.getAttribute("data-title") || "").includes("Dalvík"));
    fireEvent.click(dalvik);
    await waitFor(() => expect(screen.getByLabelText(translations.is.winterRouteFromLabel).value).toBe("Dalvík"));

    fireZoomChange(5); // zoom back out, below the all-ids threshold
    await waitFor(() => {
      const markers = within(mapContainer).getAllByTestId("map-marker");
      expect(markers.length).toBeLessThan(57);
      expect(markers.some((m) => (m.getAttribute("data-title") || "").includes("Dalvík"))).toBe(true);
    });
  });
});

describe("WinterRouteEndpointPicker — text+map mixing completes the same pending pair", () => {
  it("arming B via a map click, then completing B via the text field, clears the picker's own 'choose B' status", async () => {
    const mapContainer = await renderPage();
    const akureyri = within(mapContainer).getAllByTestId("map-marker").find((m) => (m.getAttribute("data-title") || "").includes("Akureyri"));
    fireEvent.click(akureyri);
    await waitFor(() => expect(screen.getByText(translations.is.winterRouteEndpointPickerChooseB)).toBeInTheDocument());

    const toInput = screen.getByLabelText(translations.is.winterRouteToLabel);
    fireEvent.focus(toInput);
    const listbox = document.getElementById(toInput.getAttribute("aria-controls"));
    const option = listbox.querySelector('[data-place-id="selfoss"]');
    fireEvent.mouseDown(option);
    fireEvent.click(option);

    await waitFor(() => expect(screen.queryByText(translations.is.winterRouteEndpointPickerChooseB)).toBeNull());
    expect(screen.getByLabelText(translations.is.winterRouteToLabel).value).toBe("Selfoss");
  });
});

describe("WinterRouteEndpointPicker — no fetch until explicit page submit", () => {
  it("map clicks, 'New pair'/'Edit'/'Reset' never fetch anything by themselves", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const mapContainer = await renderPage();
    const akureyri = within(mapContainer).getAllByTestId("map-marker").find((m) => (m.getAttribute("data-title") || "").includes("Akureyri"));
    fireEvent.click(akureyri);
    const husavik = within(mapContainer).getAllByTestId("map-marker").find((m) => (m.getAttribute("data-title") || "").includes("Húsavík"));
    fireEvent.click(husavik);
    fireEvent.click(screen.getByRole("button", { name: translations.is.winterRouteEndpointPickerNewPair }));
    fireEvent.click(screen.getByRole("button", { name: translations.is.winterRouteEndpointPickerReset }));
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("submitting a map-selected pair fetches the SAME geometry request a text-selected pair would", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      status: 200,
      json: async () => ({ schemaVersion: 1, tier: 0, status: "geometry_only", from: "budardalur", to: "holmavik", geometryId: "g1", estimatedConnectorLengthM: 0, via: [] }),
    });
    vi.stubGlobal("fetch", fetchMock);
    const mapContainer = await renderPage();
    fireZoomChange(WINTER_ROUTE_ENDPOINT_ALL_ZOOM); // budardalur/holmavik are not major ids
    await waitFor(() => expect(within(mapContainer).getAllByTestId("map-marker").length).toBe(57));
    const budardalur = within(mapContainer).getAllByTestId("map-marker").find((m) => (m.getAttribute("data-title") || "").includes("Búðardalur"));
    fireEvent.click(budardalur);
    const holmavik = within(mapContainer).getAllByTestId("map-marker").find((m) => (m.getAttribute("data-title") || "").includes("Hólmavík"));
    fireEvent.click(holmavik);
    fireEvent.click(screen.getByRole("button", { name: translations.is.winterRouteShowRouteButton }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    const url = String(fetchMock.mock.calls[0][0]);
    const params = new URL(url, "http://localhost").searchParams;
    expect(params.get("from")).toBe("budardalur");
    expect(params.get("to")).toBe("holmavik");
    expect(url).toContain("/api/winter-route-geometry");
  });
});

describe("WinterRouteEndpointPicker — desktop collapse after a submitted result, 'Breyta leið' reopens", () => {
  it("collapses once a route is applied, and 'Breyta leið' brings the picker back on the SAME pair", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ status: 200, json: async () => ({ schemaVersion: 1, tier: 0, status: "unsupported", from: "reykjavik-raudavatn", to: "selfoss" }) }));
    await renderPage();
    fireEvent.click(screen.getByRole("button", { name: translations.is.winterRouteShowRouteButton }));
    await waitFor(() => expect(screen.queryByTestId("winter-route-endpoint-picker-map-container")).toBeNull());
    const reopenBtn = screen.getByRole("button", { name: translations.is.winterRouteEndpointPickerChangeRoute });
    fireEvent.click(reopenBtn);
    await screen.findByTestId("winter-route-endpoint-picker-map-container");
  });
});

describe("WinterRouteEndpointPicker — phone dialog (transactional draft)", () => {
  beforeEach(() => setViewportWidth(360));

  it("is closed by default; opens via 'Velja á korti', stages changes locally, and 'Nota val' commits them to the form", async () => {
    render(
      <MemoryRouter initialEntries={["/route-weather"]}>
        <WinterRoute />
      </MemoryRouter>
    );
    expect(screen.queryByTestId("winter-route-endpoint-picker-map-container")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: translations.is.winterRouteEndpointPickerChooseOnMap }));
    const mapContainer = await screen.findByTestId("winter-route-endpoint-picker-map-container");

    const akureyri = within(mapContainer).getAllByTestId("map-marker").find((m) => (m.getAttribute("data-title") || "").includes("Akureyri"));
    fireEvent.click(akureyri);
    const husavik = within(mapContainer).getAllByTestId("map-marker").find((m) => (m.getAttribute("data-title") || "").includes("Húsavík"));
    fireEvent.click(husavik);

    // The real (outer) form fields are untouched until confirm.
    expect(screen.getByLabelText(translations.is.winterRouteFromLabel).value).not.toBe("Akureyri");

    fireEvent.click(screen.getByRole("button", { name: translations.is.winterRouteEndpointPickerUseSelection }));
    await waitFor(() => expect(screen.getByLabelText(translations.is.winterRouteFromLabel).value).toBe("Akureyri"));
    expect(screen.getByLabelText(translations.is.winterRouteToLabel).value).toBe("Húsavík");
    expect(screen.queryByTestId("winter-route-endpoint-picker-map-container")).toBeNull();
  });

  it("Cancel discards staged changes; the form keeps its pre-open pair", async () => {
    render(
      <MemoryRouter initialEntries={["/route-weather"]}>
        <WinterRoute />
      </MemoryRouter>
    );
    const beforeFrom = screen.getByLabelText(translations.is.winterRouteFromLabel).value;
    const beforeTo = screen.getByLabelText(translations.is.winterRouteToLabel).value;

    fireEvent.click(screen.getByRole("button", { name: translations.is.winterRouteEndpointPickerChooseOnMap }));
    const mapContainer = await screen.findByTestId("winter-route-endpoint-picker-map-container");
    const akureyri = within(mapContainer).getAllByTestId("map-marker").find((m) => (m.getAttribute("data-title") || "").includes("Akureyri"));
    fireEvent.click(akureyri);

    fireEvent.click(screen.getByRole("button", { name: translations.is.winterRouteEndpointPickerCancel }));
    expect(screen.queryByTestId("winter-route-endpoint-picker-map-container")).toBeNull();
    expect(screen.getByLabelText(translations.is.winterRouteFromLabel).value).toBe(beforeFrom);
    expect(screen.getByLabelText(translations.is.winterRouteToLabel).value).toBe(beforeTo);

    // A second opening starts from the current form state, not the cancelled leftovers.
    fireEvent.click(screen.getByRole("button", { name: translations.is.winterRouteEndpointPickerChooseOnMap }));
    await screen.findByTestId("winter-route-endpoint-picker-map-container");
    expect(screen.getByText(translations.is.winterRouteEndpointPickerChooseA)).toBeInTheDocument();
  });

  it("Escape closes the dialog and discards staged changes, same as Cancel", async () => {
    render(
      <MemoryRouter initialEntries={["/route-weather"]}>
        <WinterRoute />
      </MemoryRouter>
    );
    const beforeFrom = screen.getByLabelText(translations.is.winterRouteFromLabel).value;
    fireEvent.click(screen.getByRole("button", { name: translations.is.winterRouteEndpointPickerChooseOnMap }));
    await screen.findByTestId("winter-route-endpoint-picker-map-container");
    fireEvent.keyDown(window, { key: "Escape" });
    await waitFor(() => expect(screen.queryByTestId("winter-route-endpoint-picker-map-container")).toBeNull());
    expect(screen.getByLabelText(translations.is.winterRouteFromLabel).value).toBe(beforeFrom);
  });

  it("no fetch occurs from opening, selecting or confirming the dialog", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    render(
      <MemoryRouter initialEntries={["/route-weather"]}>
        <WinterRoute />
      </MemoryRouter>
    );
    fireEvent.click(screen.getByRole("button", { name: translations.is.winterRouteEndpointPickerChooseOnMap }));
    const mapContainer = await screen.findByTestId("winter-route-endpoint-picker-map-container");
    const akureyri = within(mapContainer).getAllByTestId("map-marker").find((m) => (m.getAttribute("data-title") || "").includes("Akureyri"));
    fireEvent.click(akureyri);
    const husavik = within(mapContainer).getAllByTestId("map-marker").find((m) => (m.getAttribute("data-title") || "").includes("Húsavík"));
    fireEvent.click(husavik);
    fireEvent.click(screen.getByRole("button", { name: translations.is.winterRouteEndpointPickerUseSelection }));
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("WinterRouteEndpointPicker — renders in English with the same keys/behavior", () => {
  it("English copy for the status/buttons", async () => {
    localStorage.setItem("lang", JSON.stringify("en"));
    await renderPage();
    expect(screen.getByText(translations.en.winterRouteEndpointPickerChooseA)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: translations.en.winterRouteEndpointPickerNewPair })).toBeInTheDocument();
  });
});
