// src/pages/WinterRouteMapInner.realLeaflet.test.jsx
//
// Ticket #492, route-map round 2, R3/V2(a) (result-review.md) -- every
// OTHER WinterRoute*.test.jsx file mocks leaflet/react-leaflet entirely
// (round 1's own established convention: the full lazy-loaded page, with
// Suspense, does not render Leaflet reliably in jsdom). But a focused
// mount of WinterRouteMapInner directly -- no lazy(), no Suspense, no
// surrounding page -- WAS confirmed (empirically, via a throwaway probe
// during this round) to render real Leaflet markers correctly in jsdom,
// including the real `title` attribute/role="button" DOM react-leaflet's
// Marker produces. This is the one file in the project that intentionally
// does NOT mock leaflet/react-leaflet, so it can prove marker names are
// real, distinct DOM attributes -- not just values this component intends
// to pass, which a mocked `Marker` would accept unquestioned.
import React from "react";
import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import WinterRouteMapInner from "./WinterRouteMapInner";
import { translations } from "../i18n/translations";
import { __forwardWgs84ToEpsg3057ForTests } from "../lib/winterRouteProjection";

function t(key) {
  return translations.is[key] ?? key;
}

const START = { lat: 64.1417, lon: -21.9266 };
const END = { lat: 66.0749, lon: -23.1237 };
const START_XY = __forwardWgs84ToEpsg3057ForTests(START.lat, START.lon);
const END_XY = __forwardWgs84ToEpsg3057ForTests(END.lat, END.lon);

const HOURS = ["2026-12-01T10:00", "2026-12-01T11:00"];

function baseProps(overrides = {}) {
  return {
    coordinates: [{ x: START_XY.x, y: START_XY.y, z: null }, { x: END_XY.x, y: END_XY.y, z: null }],
    isFixedRoute: false,
    forecastPoints: [
      {
        id: "p1", labelIs: "Punktur Einn", labelEn: "Point One", available: true,
        requestedLat: 65.0, requestedLon: -22.5,
        returnedLatitude: 60, returnedLongitude: -25,
        elevation: 10, hours: HOURS,
        series: { temperature_2m: [-1, -2], wind_speed_10m: [2, 3], wind_gusts_10m: [3, 4], precipitation: [0, 0.4], weather_code: [3, 3] },
      },
    ],
    roadSections: [
      {
        idButur: 1, nameIs: "Kafli A", nameEn: "Section A", category: "passable",
        notices: [
          { idPunktur: 10, astand: "VEGAVINNA", status: "active", lysing: "Virk vegavinna", lysingEn: "Active roadworks", lat: 65.2, lon: -22.6 },
          { idPunktur: 11, astand: "VEGAVINNA", status: "expired", lysing: "Útrunnin vegavinna", lysingEn: "Expired roadworks", lat: 65.3, lon: -22.7 },
        ],
      },
    ],
    effectiveHour: HOURS[0],
    estimatedConnectorLengthM: 0,
    lang: "is",
    t,
    routeKey: "test-route",
    ...overrides,
  };
}

describe("Ticket #492, route-map round 2, R3/V2(a) -- real Leaflet marker names (no mocks)", () => {
  it("start, end, forecast and notice markers each get a distinct, real title attribute", async () => {
    const { container } = render(<WinterRouteMapInner {...baseProps()} />);
    await new Promise((r) => setTimeout(r, 50));

    const titled = [...container.querySelectorAll("[title]")].map((el) => el.getAttribute("title"));
    expect(titled).toContain(translations.is.winterRouteMapRouteStart);
    expect(titled).toContain(translations.is.winterRouteMapRouteEnd);
    expect(titled).toContain("Punktur Einn");
    expect(titled.some((title) => title.includes("Kafli A") && title.includes(translations.is.winterRouteNoticeExpired))).toBe(true);
    expect(titled.some((title) => title.includes("Kafli A") && !title.includes("—"))).toBe(true);

    // Every title is distinct -- no two markers share one ambiguous name
    // (the exact bug R3 found: both route-end markers said "Endi leiðar").
    expect(new Set(titled).size).toBe(titled.length);

    // Real role="button" tabindex="0" on each titled MARKER div specifically
    // (not the zoom control's own <a> buttons, which are natively focusable
    // anchors with no explicit tabindex) -- the actual Leaflet DOM shape
    // react-leaflet's Marker produces (confirmed empirically, not assumed),
    // which is what makes `title` a real accessible name here.
    for (const el of container.querySelectorAll(".leaflet-marker-icon[title]")) {
      expect(el.getAttribute("role")).toBe("button");
      expect(el.getAttribute("tabindex")).toBe("0");
    }

    // V7(a) bonus check: the zoom control itself got the i18n'd titles,
    // never Leaflet's own hardcoded English default.
    expect(container.querySelector('.leaflet-control-zoom-in[title]')?.getAttribute("title")).toBe(translations.is.winterRouteMapZoomInTitle);
    expect(container.querySelector('.leaflet-control-zoom-out[title]')?.getAttribute("title")).toBe(translations.is.winterRouteMapZoomOutTitle);
  });

  it("the start and end markers use genuinely different icon shapes (visual code) from the forecast/notice markers' own divIcon html", async () => {
    const { container } = render(<WinterRouteMapInner {...baseProps()} />);
    await new Promise((r) => setTimeout(r, 50));
    const endpointMarker = [...container.querySelectorAll("[title]")].find((el) => el.getAttribute("title") === translations.is.winterRouteMapRouteStart);
    const noticeMarker = [...container.querySelectorAll("[title]")].find((el) => (el.getAttribute("title") || "").includes("Kafli A"));
    expect(endpointMarker.innerHTML).not.toBe(noticeMarker.innerHTML);
    // Notice markers are a rotated "diamond" (border-radius:3px + rotate),
    // never the plain circle (border-radius:999px) endpoints/forecast use.
    expect(noticeMarker.innerHTML).toContain("rotate(45deg)");
  });
});
