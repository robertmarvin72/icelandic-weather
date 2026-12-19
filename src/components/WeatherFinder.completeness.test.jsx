// Ticket #444 — WeatherFinder's "warmest" completeness wiring: the
// completeness metadata passed to each card must come from the SAME
// sites/options.days used for ranking, keyed by stable site id (never by
// position — rankWarmest's own output drops forecast rows, so the card
// cannot infer coverage from `result` alone).
//
// Ticket #518 (Warmest/Driest, supersedes the J7/RC-08 retained-limitation
// blocks below) — rankWarmest itself now EXCLUDES any site whose first-N-
// row window doesn't have valid tmax, rain AND windMax
// (weatherFinderRanking.js's isFinderModeEligible/partitionWarmestEligibility).
// An incomplete site no longer receives a fabricated/zero-coerced rank at
// all; it renders as a separate, unranked row (no rank number, no score,
// no numeric metric of any kind) instead. The blocks that used to pin the
// old "incomplete site may still rank, just shows Insufficient data"
// behavior are rewritten below to assert the new, fixed behavior — per the
// approved prompt's explicit instruction that this supersedes those old
// missing-as-zero ranking expectations. Full-valid/negative-zero-tmax/
// period/Pro-window assertions are unchanged.
import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import WeatherFinder from "./WeatherFinder";
import { rankWarmest } from "../lib/weatherFinderRanking";
import { translations } from "../i18n/translations";

vi.mock("../lib/analytics", () => ({ trackEvent: vi.fn() }));

const t = (k) => translations.en[k] ?? k;
const proEntitlements = { isPro: true };

function day(tmax) {
  return { tmax, tmin: 5, windMax: 0, windGust: 0, rain: 0, hasHazard: false };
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
  fireEvent.click(screen.getByText(t("weatherFinderWarmest")));
}

function visibleNamesInOrder() {
  return screen
    .getAllByRole("button")
    .map((b) => b.textContent)
    .filter((text) => /^Site [AB0-9]/.test(text))
    .map((text) => text.replace(/→$/, "").trim());
}

// Ranked cards (WeatherFinderCard) wrap the name in an extra flex sub-div
// before the outer row div, while unranked rows (WeatherFinderUnrankedRow)
// put the name control directly inside the outer row div — a fixed
// `.closest("div").parentElement` depth differs between the two. Both row
// shapes share the literal `rounded-lg` row-container class, so anchoring
// on that class finds the right row regardless of which component rendered
// it (same pattern as WeatherFinder.calmestWindCompleteness.test.jsx).
function rowFor(name) {
  return screen.getByText(name).closest(".rounded-lg");
}

beforeEach(() => vi.clearAllMocks());

describe("WeatherFinder — warmest completeness, Pro 3->5->7 window switch", () => {
  const siteList = [{ id: "s1", name: "Site 1", lat: 64, lon: -20 }];
  // 7 full, valid days — complete at every window size 3/5/7.
  const scoresById = { s1: { rows: Array.from({ length: 7 }, () => day(12)) } };

  it("days=3 (default): complete, period line says 3", () => {
    renderFinder({ siteList, scoresById });
    expect(screen.getByText(/12\.0°C — Average daily high/)).toBeInTheDocument();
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

  it("Free (forced to 3 regardless of any days state): complete, period line says 3", () => {
    renderFinder({ siteList, scoresById, entitlements: { isPro: false } });
    expect(screen.getByText("First 3 forecast days, including today")).toBeInTheDocument();
  });
});

describe("WeatherFinder — warmest ranked/unranked partition keyed by stable site id, not position", () => {
  // Site A's 7-day window has a hole at index 1 (ranking-ineligible at
  // days>=2, since #518 requires full tmax+rain+windMax coverage); Site B
  // is fully valid+eligible. The partition must put A in the unranked
  // group regardless of where A would otherwise land in a hypothetical sort.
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
    expect(aRow.textContent).not.toMatch(/°C/);
    expect(aRow.textContent).toContain("Insufficient data to rank for this period");
    const bRow = rowFor("Site B");
    expect(bRow.textContent).toMatch(/8\.0°C — Average daily high/);
    expect(screen.getByText("Unranked — insufficient data")).toBeInTheDocument();
  });

  it("switching to days=7 keeps A unranked (the hole is still inside the larger window) and B ranked — re-keyed by id, not by rank/list position", () => {
    renderFinder({ siteList, scoresById });
    fireEvent.click(screen.getByText("7d"));
    const aRow = rowFor("Site A");
    expect(aRow.textContent).not.toMatch(/°C/);
    const bRow = rowFor("Site B");
    expect(bRow.textContent).toMatch(/8\.0°C — Average daily high/);
  });
});

describe("WeatherFinder — #518 fix: a missing-tmax candidate no longer ranks at all (real rankWarmest)", () => {
  // A[10,null,10] vs B[8,8,8], no rain/wind — the same hypothetical fixture
  // from reference-cases.md RC-08. Under the PRE-#518 engine, A's real
  // avgTemp was (10+0+10)/3 = 6.67 (null coerced to 0), still ranking A
  // second (behind B) despite A's incomplete data being silently averaged
  // in. #518 explicitly supersedes that: A no longer appears in
  // rankWarmest's own returned array at all.
  const siteList = [
    { id: "a", name: "Site A", lat: 64, lon: -20 },
    { id: "b", name: "Site B", lat: 64.2, lon: -20.2 },
  ];
  const forecastA = [day(10), day(null), day(10)];
  const forecastB = [day(8), day(8), day(8)];
  const scoresById = { a: { rows: forecastA }, b: { rows: forecastB } };

  it("direct rankWarmest: A is excluded entirely, only B is returned", () => {
    const sites = [
      { id: "a", name: "Site A", distanceKm: 0, forecast: forecastA },
      { id: "b", name: "Site B", distanceKm: 0, forecast: forecastB },
    ];
    const ranked = rankWarmest(sites, { days: 3 });
    expect(ranked.map((r) => r.id)).toEqual(["b"]);
    expect(ranked[0].metrics.avgTemp).toBe(8);
  });

  it("the real rendered UI shows B ranked #1 and Site A only under the unranked heading", () => {
    renderFinder({ siteList, scoresById });
    const order = visibleNamesInOrder();
    expect(order.indexOf("Site B")).toBeLessThan(order.indexOf("Site A"));
    const bRow = rowFor("Site B");
    expect(bRow.textContent).toMatch(/^1/); // rank number cell reads "1"
    const aRow = rowFor("Site A");
    expect(aRow.textContent).toContain("Insufficient data to rank for this period");
  });

  it("Site A's row shows no rank number and no temperature number of any kind (fixed, not just hidden)", () => {
    renderFinder({ siteList, scoresById });
    const aRow = rowFor("Site A");
    expect(aRow.textContent).not.toMatch(/°C/);
    const bRow = rowFor("Site B");
    expect(bRow.textContent).toMatch(/8\.0°C — Average daily high/);
  });

  it("negative and zero tmax values remain valid/ranked, not treated as missing", () => {
    const siteListNeg = [{ id: "c", name: "Site C", lat: 64, lon: -20 }];
    const scoresByIdNeg = { c: { rows: [day(0), day(-5), day(2)] } };
    renderFinder({ siteList: siteListNeg, scoresById: scoresByIdNeg });
    expect(screen.getByText(/-1\.0°C — Average daily high/)).toBeInTheDocument();
  });
});

// Correction v4, R2 — "a real-parent imperial integration case proving
// complete Fahrenheit display and no numeric fallback in the incomplete
// card." Through the real WeatherFinder parent (not the card in isolation).
describe("WeatherFinder — imperial units, real parent integration (#444 correction v4 R2)", () => {
  const siteList = [
    { id: "a", name: "Site A", lat: 64, lon: -20 },
    { id: "b", name: "Site B", lat: 64.2, lon: -20.2 },
  ];
  // A: complete+eligible, 18°C -> (18*9/5+32) = 64.4 -> toFixed(0) = "64°F".
  // B: ineligible (a hole inside the 3-day window) -> unranked (#518).
  const scoresById = {
    a: { rows: Array.from({ length: 7 }, () => day(18)) },
    b: { rows: [day(10), day(null), day(10), day(10), day(10), day(10), day(10)] },
  };

  it("complete site: real Fahrenheit conversion of the real engine avgTemp, through the real parent", () => {
    renderFinder({ siteList, scoresById, units: "imperial" });
    expect(screen.getByText(/64°F — Average daily high/)).toBeInTheDocument();
  });

  it("ineligible site: unranked row in imperial mode too — never a Fahrenheit number, never a 0°F fallback", () => {
    renderFinder({ siteList, scoresById, units: "imperial" });
    const bRow = rowFor("Site B");
    expect(bRow.textContent).toContain("Insufficient data to rank for this period");
    expect(bRow.textContent).not.toMatch(/°F/);
    const finderPanel = document.getElementById("weather-finder-panel");
    expect(finderPanel.textContent).not.toMatch(/0°F/);
  });
});
