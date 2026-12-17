// Ticket #461 — WeatherFinder's "calmest" wind completeness wiring: the
// completeness metadata passed to each card must come from the SAME
// sites/options.days used for ranking, keyed by stable site id (never by
// position — rankCalmest's own output drops forecast rows, so the card
// cannot infer coverage from `result` alone). This mirrors
// WeatherFinder.completeness.test.jsx's existing "warmest" pattern exactly,
// adapted to windMax/getWindWindowCompleteness/getCalmestDisplay.
//
// This file also pins the explicitly-retained ranking limitation: rankCalmest
// itself is UNCHANGED by this ticket and still coerces a missing windMax to
// 0 via weatherFinderRanking.js's toNum(), so an incomplete site can still
// rank ahead of a complete one. Hiding its wind number (this ticket's only
// change) does not fix that — it only stops the card from showing a
// fabricated number for that site.
import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import WeatherFinder from "./WeatherFinder";
import { rankCalmest } from "../lib/weatherFinderRanking";
import { translations } from "../i18n/translations";

vi.mock("../lib/analytics", () => ({ trackEvent: vi.fn() }));

const t = (k) => translations.en[k] ?? k;
const proEntitlements = { isPro: true };

function day(windMax) {
  return { tmax: 12, tmin: 5, windMax, windGust: 0, rain: 0, hasHazard: false };
}

function renderFinder({ siteList, scoresById, entitlements = proEntitlements, units = "metric" }) {
  render(
    <WeatherFinder
      siteList={siteList}
      scoresById={scoresById}
      userLoc={null}
      entitlements={entitlements}
      units={units}
      t={t}
      onUpgrade={vi.fn()}
      onSelectSite={vi.fn()}
    />
  );
  fireEvent.click(screen.getByText(t("weatherFinderShowDetailsCta")));
  // "calmest" is already the default mode — no mode-tab click needed.
}

beforeEach(() => vi.clearAllMocks());

describe("WeatherFinder — calmest wind completeness, Pro 3->5->7 window switch", () => {
  const siteList = [{ id: "s1", name: "Site 1", lat: 64, lon: -20 }];
  // 7 full, valid windMax days — complete at every window size 3/5/7.
  const scoresById = { s1: { rows: Array.from({ length: 7 }, () => day(9)) } };

  it("days=3 (default): complete, period line says 3", () => {
    renderFinder({ siteList, scoresById });
    expect(screen.getByText(/9\.0 m\/s — Average daily max wind/)).toBeInTheDocument();
    expect(screen.getByText("First 3 forecast days, including today")).toBeInTheDocument();
  });

  it("switching to 5d: still complete, period line updates to 5", () => {
    renderFinder({ siteList, scoresById });
    fireEvent.click(screen.getByText("5d"));
    expect(screen.getByText("First 5 forecast days, including today")).toBeInTheDocument();
  });

  it("switching to 7d: still complete, period line updates to 7", () => {
    renderFinder({ siteList, scoresById });
    fireEvent.click(screen.getByText("7d"));
    expect(screen.getByText("First 7 forecast days, including today")).toBeInTheDocument();
  });

  it("Free (forced to 3 regardless of any days state): complete, period line says 3 — no tier clipping of the underlying data, only the effective window shown", () => {
    renderFinder({ siteList, scoresById, entitlements: { isPro: false } });
    expect(screen.getByText("First 3 forecast days, including today")).toBeInTheDocument();
  });
});

describe("WeatherFinder — calmest wind completeness keyed by stable site id, not position", () => {
  // Site A's 7-day windMax window has a hole at index 1 (incomplete at
  // days>=2); Site B is fully valid. The DISPLAY must show "Insufficient
  // data" for A regardless of where A lands in the sorted list.
  const siteList = [
    { id: "a", name: "Site A", lat: 64, lon: -20 },
    { id: "b", name: "Site B", lat: 64.2, lon: -20.2 },
  ];
  const scoresById = {
    a: { rows: [day(10), day(null), day(10), day(10), day(10), day(10), day(10)] },
    b: { rows: Array.from({ length: 7 }, () => day(8)) },
  };

  it("days=3: A is incomplete (its hole is inside the 3-day window), B is complete", () => {
    renderFinder({ siteList, scoresById });
    const aRow = screen.getByText("Site A").closest("div").parentElement;
    expect(aRow.textContent).toContain("Insufficient data");
    const bRow = screen.getByText("Site B").closest("div").parentElement;
    expect(bRow.textContent).toMatch(/8\.0 m\/s — Average daily max wind/);
  });

  it("switching to days=7 keeps A incomplete (the hole is still inside the larger window) and B complete — re-keyed by id, not by rank position", () => {
    renderFinder({ siteList, scoresById });
    fireEvent.click(screen.getByText("7d"));
    const aRow = screen.getByText("Site A").closest("div").parentElement;
    expect(aRow.textContent).toContain("Insufficient data");
    const bRow = screen.getByText("Site B").closest("div").parentElement;
    expect(bRow.textContent).toMatch(/8\.0 m\/s — Average daily max wind/);
  });
});

describe("WeatherFinder — retained ranking limitation: a missing-windMax candidate may still rank ahead (real rankCalmest, unchanged)", () => {
  // A[10,null,10] vs B[8,8,8] — A's real avgWind under the UNCHANGED engine
  // is (10+0+10)/3 = 6.67 (null coerced to 0 by weatherFinderRanking.js's
  // toNum()), which is LOWER than B's genuine 8 — so A (the incomplete site)
  // ranks ahead of B even though A's true data is incomplete, not actually
  // calmer. This ticket intentionally does not fix that: it only stops A's
  // card from showing a fabricated "6.7 m/s" number.
  const siteList = [
    { id: "a", name: "Site A", lat: 64, lon: -20 },
    { id: "b", name: "Site B", lat: 64.2, lon: -20.2 },
  ];
  const forecastA = [day(10), day(null), day(10)];
  const forecastB = [day(8), day(8), day(8)];
  const scoresById = { a: { rows: forecastA }, b: { rows: forecastB } };

  it("direct rankCalmest (sanity, re-executed here, not assumed): A ranks ahead of B because of the 0-coercion, not genuine calm", () => {
    const sites = [
      { id: "a", name: "Site A", distanceKm: 0, forecast: forecastA },
      { id: "b", name: "Site B", distanceKm: 0, forecast: forecastB },
    ];
    const ranked = rankCalmest(sites, { days: 3 });
    expect(ranked.map((r) => r.id)).toEqual(["a", "b"]);
    expect(ranked[0].metrics.avgWind).toBeCloseTo(6.6667, 3);
  });

  it("the real rendered UI preserves that exact (unchanged) order: Site A before Site B", () => {
    renderFinder({ siteList, scoresById });
    const buttons = screen.getAllByRole("button").filter((b) => /^Site [AB]/.test(b.textContent));
    const order = buttons.map((b) => b.textContent.replace(/→$/, "").trim());
    expect(order.indexOf("Site A")).toBeLessThan(order.indexOf("Site B"));
  });

  it("Site A's card shows 'Insufficient data' (display fix) while still ranked first (ranking fix is explicitly out of #461's scope)", () => {
    renderFinder({ siteList, scoresById });
    const aRow = screen.getByText("Site A").closest("div").parentElement;
    expect(aRow.textContent).toContain("Insufficient data");
    const bRow = screen.getByText("Site B").closest("div").parentElement;
    expect(bRow.textContent).toMatch(/8\.0 m\/s — Average daily max wind/);
  });
});

describe("WeatherFinder — complete windMax with missing windGust remains displayable (wind coverage depends on windMax only)", () => {
  const siteList = [{ id: "s1", name: "Site 1", lat: 64, lon: -20 }];
  const scoresById = {
    s1: {
      rows: [
        { tmax: 12, tmin: 5, windMax: 7, windGust: null, rain: 0, hasHazard: false },
        { tmax: 12, tmin: 5, windMax: 7, windGust: undefined, rain: 0, hasHazard: false },
        { tmax: 12, tmin: 5, windMax: 7, rain: 0, hasHazard: false },
      ],
    },
  };

  it("missing/invalid windGust on every row does not withhold the wind number", () => {
    renderFinder({ siteList, scoresById });
    expect(screen.getByText(/7\.0 m\/s — Average daily max wind/)).toBeInTheDocument();
  });
});

describe("WeatherFinder — imperial units, real parent integration (calmest)", () => {
  const siteList = [
    { id: "a", name: "Site A", lat: 64, lon: -20 },
    { id: "b", name: "Site B", lat: 64.2, lon: -20.2 },
  ];
  // A: complete, 5 m/s -> 5*2.237 = 11.185 -> toFixed(1) = "11.2 mph".
  // B: incomplete (a hole inside the 3-day window).
  const scoresById = {
    a: { rows: Array.from({ length: 7 }, () => day(5)) },
    b: { rows: [day(10), day(null), day(10), day(10), day(10), day(10), day(10)] },
  };

  it("complete site: real mph conversion of the real engine avgWind, through the real parent", () => {
    renderFinder({ siteList, scoresById, units: "imperial" });
    expect(screen.getByText(/11\.2 mph — Average daily max wind/)).toBeInTheDocument();
  });

  it("incomplete site: 'Insufficient data' in imperial mode too — never an mph number, never a 0 mph fallback", () => {
    renderFinder({ siteList, scoresById, units: "imperial" });
    expect(screen.getByText("Insufficient data")).toBeInTheDocument();
    const finderPanel = document.getElementById("weather-finder-panel");
    expect(finderPanel.textContent).not.toMatch(/0 mph/);
  });
});
