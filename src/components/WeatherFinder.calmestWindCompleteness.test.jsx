// Ticket #461 — WeatherFinder's "calmest" wind completeness wiring: the
// completeness metadata passed to each RANKED card must come from the SAME
// sites/options.days used for ranking, keyed by stable site id (never by
// position — rankCalmest's own output drops forecast rows, so the card
// cannot infer coverage from `result` alone). This mirrors
// WeatherFinder.completeness.test.jsx's existing "warmest" pattern exactly,
// adapted to windMax/getWindWindowCompleteness/getCalmestDisplay.
//
// Ticket #518 (Calmest-only correction, superseding the #461-era retained
// limitation below) — rankCalmest itself now EXCLUDES any site whose
// first-N-row window doesn't have BOTH valid windMax AND windGust
// (weatherFinderRanking.js's isCalmestWindGustEligible/
// partitionCalmestEligibility). An incomplete site no longer receives a
// fabricated rank at all; it renders as a separate, unranked row (no rank
// number, no score, no wind number of any kind) instead. The three blocks
// below that used to pin the old "incomplete site may still rank ahead"
// behavior are rewritten to assert the new, fixed behavior — per the
// approved prompt's explicit instruction that this supersedes those
// Calmest-only assertions.
import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import WeatherFinder from "./WeatherFinder";
import { rankCalmest } from "../lib/weatherFinderRanking";
import { getWindWindowCompleteness } from "../lib/weatherFinderDisplay";
import { translations } from "../i18n/translations";

vi.mock("../lib/analytics", () => ({ trackEvent: vi.fn() }));

const t = (k) => translations.en[k] ?? k;
const proEntitlements = { isPro: true };

function day(windMax, windGust = 0) {
  return { tmax: 12, tmin: 5, windMax, windGust, rain: 0, hasHazard: false };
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

// Ranked cards (WeatherFinderCard) wrap the name in an extra flex sub-div
// before the outer row div, while unranked rows (WeatherFinderUnrankedRow)
// put the name control directly inside the outer row div — a fixed
// `.closest("div").parentElement` depth differs between the two. Both row
// shapes share the literal `rounded-lg` row-container class, so anchoring
// on that class finds the right row regardless of which component rendered
// it.
function rowFor(name) {
  return screen.getByText(name).closest(".rounded-lg");
}

beforeEach(() => vi.clearAllMocks());

describe("WeatherFinder — calmest wind completeness, Pro 3->5->7 window switch", () => {
  const siteList = [{ id: "s1", name: "Site 1", lat: 64, lon: -20 }];
  // 7 full, valid windMax+windGust days — eligible AND complete at every window size 3/5/7.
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

describe("WeatherFinder — calmest ranked/unranked partition keyed by stable site id, not position", () => {
  // Site A's 7-day windMax window has a hole at index 1 (ranking-ineligible
  // at days>=2, since #518 requires full windMax+windGust coverage); Site B
  // is fully valid+eligible. The partition must put A in the unranked group
  // regardless of where A would otherwise land in a hypothetical sort.
  const siteList = [
    { id: "a", name: "Site A", lat: 64, lon: -20 },
    { id: "b", name: "Site B", lat: 64.2, lon: -20.2 },
  ];
  const scoresById = {
    a: { rows: [day(10), day(null), day(10), day(10), day(10), day(10), day(10)] },
    b: { rows: Array.from({ length: 7 }, () => day(8)) },
  };

  it("days=3: A is unranked (its hole is inside the 3-day window), B is ranked #1", () => {
    renderFinder({ siteList, scoresById });
    const aRow = rowFor("Site A");
    expect(aRow.textContent).not.toMatch(/m\/s/);
    expect(aRow.textContent).toContain("Missing wind or gust data for this period");
    const bRow = rowFor("Site B");
    expect(bRow.textContent).toMatch(/8\.0 m\/s — Average daily max wind/);
    expect(screen.getByText("Unranked — insufficient data")).toBeInTheDocument();
  });

  it("switching to days=7 keeps A unranked (the hole is still inside the larger window) and B ranked — re-keyed by id, not by rank/list position", () => {
    renderFinder({ siteList, scoresById });
    fireEvent.click(screen.getByText("7d"));
    const aRow = rowFor("Site A");
    expect(aRow.textContent).not.toMatch(/m\/s/);
    const bRow = rowFor("Site B");
    expect(bRow.textContent).toMatch(/8\.0 m\/s — Average daily max wind/);
  });
});

describe("WeatherFinder — #518 fix: a missing-windMax candidate no longer ranks at all (real rankCalmest)", () => {
  // A[10,null,10] vs B[8,8,8] — under the PRE-#518 engine, A's real avgWind
  // was (10+0+10)/3 = 6.67 (null coerced to 0), ranking A ahead of B despite
  // A's incomplete data. #518 explicitly supersedes that for Calmest: A no
  // longer appears in rankCalmest's own returned array at all.
  const siteList = [
    { id: "a", name: "Site A", lat: 64, lon: -20 },
    { id: "b", name: "Site B", lat: 64.2, lon: -20.2 },
  ];
  const forecastA = [day(10), day(null), day(10)];
  const forecastB = [day(8), day(8), day(8)];
  const scoresById = { a: { rows: forecastA }, b: { rows: forecastB } };

  it("direct rankCalmest: A is excluded entirely, only B is returned", () => {
    const sites = [
      { id: "a", name: "Site A", distanceKm: 0, forecast: forecastA },
      { id: "b", name: "Site B", distanceKm: 0, forecast: forecastB },
    ];
    const ranked = rankCalmest(sites, { days: 3 });
    expect(ranked.map((r) => r.id)).toEqual(["b"]);
    expect(ranked[0].metrics.avgWind).toBe(8);
  });

  it("the real rendered UI shows B ranked #1 and Site A only under the unranked heading", () => {
    renderFinder({ siteList, scoresById });
    const bRow = rowFor("Site B");
    expect(bRow.textContent).toMatch(/^1/); // rank number cell reads "1"
    const aRow = rowFor("Site A");
    expect(aRow.textContent).toContain("Missing wind or gust data for this period");
  });

  it("Site A's row shows no rank number, no score, and no wind number of any kind (fixed, not just hidden)", () => {
    renderFinder({ siteList, scoresById });
    const aRow = rowFor("Site A");
    expect(aRow.textContent).not.toMatch(/m\/s/);
    const bRow = rowFor("Site B");
    expect(bRow.textContent).toMatch(/8\.0 m\/s — Average daily max wind/);
  });
});

describe("WeatherFinder — #518: complete windMax with missing windGust is now UNRANKED, even though getWindWindowCompleteness (display-only, wind axis alone) still correctly says wind-complete", () => {
  const siteList = [{ id: "s1", name: "Site 1", lat: 64, lon: -20 }];
  const rows = [
    { tmax: 12, tmin: 5, windMax: 7, windGust: null, rain: 0, hasHazard: false },
    { tmax: 12, tmin: 5, windMax: 7, windGust: undefined, rain: 0, hasHazard: false },
    { tmax: 12, tmin: 5, windMax: 7, rain: 0, hasHazard: false },
  ];
  const scoresById = { s1: { rows } };

  it("the two checks genuinely disagree: display-complete (wind-only) vs ranking-ineligible (wind+gust)", () => {
    expect(getWindWindowCompleteness(rows, 3).complete).toBe(true);
  });

  it("missing windGust on every row withholds the wind number entirely — the site is unranked, not shown as a ranked card", () => {
    renderFinder({ siteList, scoresById });
    expect(screen.queryByText(/7\.0 m\/s/)).toBeNull();
    expect(rowFor("Site 1").textContent).toContain(
      "Missing wind or gust data for this period"
    );
    expect(screen.getByText("Unranked — insufficient data")).toBeInTheDocument();
  });
});

describe("WeatherFinder — imperial units, real parent integration (calmest)", () => {
  const siteList = [
    { id: "a", name: "Site A", lat: 64, lon: -20 },
    { id: "b", name: "Site B", lat: 64.2, lon: -20.2 },
  ];
  // A: complete+eligible, 5 m/s -> 5*2.237 = 11.185 -> toFixed(1) = "11.2 mph".
  // B: ineligible (a hole inside the 3-day window) -> unranked.
  const scoresById = {
    a: { rows: Array.from({ length: 7 }, () => day(5)) },
    b: { rows: [day(10), day(null), day(10), day(10), day(10), day(10), day(10)] },
  };

  it("complete site: real mph conversion of the real engine avgWind, through the real parent", () => {
    renderFinder({ siteList, scoresById, units: "imperial" });
    expect(screen.getByText(/11\.2 mph — Average daily max wind/)).toBeInTheDocument();
  });

  it("ineligible site: unranked row in imperial mode too — never an mph number, never a 0 mph fallback", () => {
    renderFinder({ siteList, scoresById, units: "imperial" });
    const bRow = rowFor("Site B");
    expect(bRow.textContent).toContain("Missing wind or gust data for this period");
    expect(bRow.textContent).not.toMatch(/mph/);
    const finderPanel = document.getElementById("weather-finder-panel");
    expect(finderPanel.textContent).not.toMatch(/0 mph/);
  });
});
