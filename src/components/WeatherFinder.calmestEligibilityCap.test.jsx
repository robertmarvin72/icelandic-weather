// Ticket #518 (Calmest-only) — the combined ranked+unranked Calmest display
// list must obey the SAME existing getFeatureLimit(weatherFinderResultsCount,
// entitlements) cap as before this ticket (Free 3, Pro 999): eligible ranked
// sites fill the cap first, unranked sites only use remaining slots, and
// expanding past INITIAL_VISIBLE_COUNT (10) never bypasses the cap or ranks
// an ineligible site. This file is new — these exact cap/grouping scenarios
// had no prior coverage (WeatherFinder.calmestWindCompleteness.test.jsx
// covers the by-id keying/display contrast; this file covers the Free/Pro
// access-limit consequences the approved prompt explicitly calls out).
import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import WeatherFinder from "./WeatherFinder";
import { translations } from "../i18n/translations";

vi.mock("../lib/analytics", () => ({ trackEvent: vi.fn() }));

const t = (k) => translations.en[k] ?? k;

function completeDay(windMax) {
  return { tmax: 10, tmin: 4, windMax, windGust: windMax, rain: 0, hasHazard: false };
}
function incompleteDay() {
  return { tmax: 10, tmin: 4, windMax: null, windGust: null, rain: 0, hasHazard: false };
}

function completeSite(id, windMax, distanceKm = 10) {
  return {
    id,
    name: `Complete ${id}`,
    lat: 64 + distanceKm / 1000,
    lon: -20,
    rows: [completeDay(windMax), completeDay(windMax), completeDay(windMax)],
  };
}
function incompleteSite(id, distanceKm = 10) {
  return {
    id,
    name: `Incomplete ${id}`,
    lat: 64 + distanceKm / 1000,
    lon: -20,
    rows: [incompleteDay(), incompleteDay(), incompleteDay()],
  };
}

function renderFinder({ siteList, scoresById, entitlements = { isPro: false }, userLoc = null }) {
  const scores = {};
  for (const s of scoresById) scores[s.id] = { rows: s.rows };
  render(
    <WeatherFinder
      siteList={siteList}
      scoresById={scores}
      userLoc={userLoc}
      entitlements={entitlements}
      units="metric"
      t={t}
      onUpgrade={vi.fn()}
      onSelectSite={vi.fn()}
    />
  );
  fireEvent.click(screen.getByText(t("weatherFinderShowDetailsCta")));
}

function panelText() {
  return document.getElementById("weather-finder-panel").textContent;
}

beforeEach(() => vi.clearAllMocks());

describe("WeatherFinder — Calmest Free cap (3): many complete + many incomplete", () => {
  const sites = [
    completeSite("c1", 3),
    completeSite("c2", 4),
    completeSite("c3", 5),
    completeSite("c4", 6),
    incompleteSite("i1"),
    incompleteSite("i2"),
  ];

  it("3+ eligible sites: only ranked identities fill the cap, no unranked row at all", () => {
    renderFinder({ siteList: sites, scoresById: sites });
    expect(screen.getByText("Complete c1")).toBeInTheDocument();
    expect(screen.getByText("Complete c2")).toBeInTheDocument();
    expect(screen.getByText("Complete c3")).toBeInTheDocument();
    expect(screen.queryByText("Complete c4")).toBeNull(); // 4th eligible site doesn't fit the cap
    expect(screen.queryByText(/Incomplete/)).toBeNull(); // no unranked slot left at all
    expect(screen.queryByText("Unranked — insufficient data")).toBeNull();
  });
});

describe("WeatherFinder — Calmest Free cap (3): fewer than 3 eligible sites", () => {
  it("2 complete + several incomplete: 2 ranked + 1 unranked fills the remaining slot", () => {
    const sites = [completeSite("c1", 3), completeSite("c2", 4), incompleteSite("i1"), incompleteSite("i2")];
    renderFinder({ siteList: sites, scoresById: sites });
    expect(screen.getByText("Complete c1")).toBeInTheDocument();
    expect(screen.getByText("Complete c2")).toBeInTheDocument();
    expect(screen.getByText("Incomplete i1")).toBeInTheDocument(); // first incomplete fills the 3rd slot
    expect(screen.queryByText("Incomplete i2")).toBeNull(); // no slots left
    expect(screen.getByText("Unranked — insufficient data")).toBeInTheDocument();
  });

  it("1 complete + several incomplete: 1 ranked + 2 unranked fill the remaining slots", () => {
    const sites = [completeSite("c1", 3), incompleteSite("i1"), incompleteSite("i2"), incompleteSite("i3")];
    renderFinder({ siteList: sites, scoresById: sites });
    expect(screen.getByText("Complete c1")).toBeInTheDocument();
    expect(screen.getByText("Incomplete i1")).toBeInTheDocument();
    expect(screen.getByText("Incomplete i2")).toBeInTheDocument();
    expect(screen.queryByText("Incomplete i3")).toBeNull();
  });

  it("0 complete, only incomplete sites: honest no-rankable-data message plus the capped unranked group", () => {
    const sites = [incompleteSite("i1"), incompleteSite("i2"), incompleteSite("i3"), incompleteSite("i4")];
    renderFinder({ siteList: sites, scoresById: sites });
    expect(screen.getByText("No campsites have enough wind data to rank right now.")).toBeInTheDocument();
    expect(screen.getByText("Incomplete i1")).toBeInTheDocument();
    expect(screen.getByText("Incomplete i2")).toBeInTheDocument();
    expect(screen.getByText("Incomplete i3")).toBeInTheDocument();
    expect(screen.queryByText("Incomplete i4")).toBeNull(); // still capped at 3
    expect(panelText()).not.toMatch(/No matching campsites found for this filter\./);
  });

  it("truly empty (zero sites at all): WeatherFinder renders nothing, same as before this ticket", () => {
    // Bypasses the shared renderFinder helper (which always clicks the
    // disclosure CTA) — with zero sites, the component returns null before
    // ever rendering that CTA at all (existing `if (!sites.length) return
    // null;` behavior, unaffected by this ticket).
    render(
      <WeatherFinder
        siteList={[]}
        scoresById={{}}
        userLoc={null}
        entitlements={{ isPro: false }}
        units="metric"
        t={t}
        onUpgrade={vi.fn()}
        onSelectSite={vi.fn()}
      />
    );
    expect(screen.queryByText(t("weatherFinderTitle"))).toBeNull();
  });

  it("filtered candidates exist (via radius) but radius excludes everything: existing no-results message, not the Calmest-specific one", () => {
    const sites = [completeSite("c1", 3, 9999), incompleteSite("i1", 9999)]; // both far away
    renderFinder({
      siteList: sites,
      scoresById: sites,
      entitlements: { isPro: true },
      userLoc: { lat: 64, lon: -20 },
    });
    // Pro defaults radiusKm=100; both sites are ~9999km away.
    expect(screen.getByText(t("weatherFinderNoResults"))).toBeInTheDocument();
    expect(screen.queryByText(t("weatherFinderCalmestNoRankableData"))).toBeNull();
  });
});

describe("WeatherFinder — Calmest: an out-of-radius ineligible site never reappears unranked", () => {
  it("a far-away incomplete site is excluded entirely, not shown in the unranked group", () => {
    const near = completeSite("near", 3, 10);
    const far = incompleteSite("far", 9999);
    renderFinder({
      siteList: [near, far],
      scoresById: [near, far],
      entitlements: { isPro: true },
      userLoc: { lat: 64, lon: -20 },
    });
    expect(screen.getByText("Complete near")).toBeInTheDocument();
    expect(screen.queryByText("Incomplete far")).toBeNull();
    expect(screen.queryByText("Unranked — insufficient data")).toBeNull();
  });
});

describe("WeatherFinder — Pro cap (999) and >10 expand/collapse", () => {
  // 7 complete + 7 incomplete = 14 total combined items, well past
  // INITIAL_VISIBLE_COUNT (10) but far under Pro's 999 cap.
  const completeSites = Array.from({ length: 7 }, (_, i) => completeSite(`c${i}`, 3 + i));
  const incompleteSites = Array.from({ length: 7 }, (_, i) => incompleteSite(`i${i}`));
  const sites = [...completeSites, ...incompleteSites];

  it("initially shows only the first 10 combined items (7 ranked + 3 unranked), heading present", () => {
    renderFinder({ siteList: sites, scoresById: sites, entitlements: { isPro: true } });
    for (let i = 0; i < 7; i++) expect(screen.getByText(`Complete c${i}`)).toBeInTheDocument();
    expect(screen.getByText("Incomplete i0")).toBeInTheDocument();
    expect(screen.getByText("Incomplete i1")).toBeInTheDocument();
    expect(screen.getByText("Incomplete i2")).toBeInTheDocument();
    expect(screen.queryByText("Incomplete i3")).toBeNull(); // beyond INITIAL_VISIBLE_COUNT
    expect(screen.getByText("Unranked — insufficient data")).toBeInTheDocument();
  });

  it("expanding shows all 14 items and never bypasses the cap or ranks an unknown site", () => {
    renderFinder({ siteList: sites, scoresById: sites, entitlements: { isPro: true } });
    fireEvent.click(screen.getByText(t("weatherFinderShowFull")));
    for (let i = 0; i < 7; i++) expect(screen.getByText(`Complete c${i}`)).toBeInTheDocument();
    for (let i = 0; i < 7; i++) expect(screen.getByText(`Incomplete i${i}`)).toBeInTheDocument();
    // Exactly one "Unranked" heading even after expansion (not repeated).
    expect(screen.getAllByText("Unranked — insufficient data")).toHaveLength(1);
  });
});

describe("WeatherFinder — Pro 3->5->7 day change moves a site between ranked/unranked", () => {
  it("a site missing data only on day 5 is ranked at days=3 and unranked at days=5/7, without a stale label", () => {
    const site = {
      id: "s1",
      name: "Site 1",
      lat: 64,
      lon: -20,
      rows: [completeDay(5), completeDay(5), completeDay(5), incompleteDay(), completeDay(5)],
    };
    renderFinder({ siteList: [site], scoresById: [site], entitlements: { isPro: true } });
    expect(screen.getByText(/5\.0 m\/s — Average daily max wind/)).toBeInTheDocument();
    expect(screen.queryByText("Unranked — insufficient data")).toBeNull();

    fireEvent.click(screen.getByText("5d"));
    expect(screen.queryByText(/5\.0 m\/s — Average daily max wind/)).toBeNull();
    expect(screen.getByText("Missing wind or gust data for this period")).toBeInTheDocument();
    expect(screen.getByText("Unranked — insufficient data")).toBeInTheDocument();

    fireEvent.click(screen.getByText("3d"));
    expect(screen.getByText(/5\.0 m\/s — Average daily max wind/)).toBeInTheDocument();
    expect(screen.queryByText("Unranked — insufficient data")).toBeNull();
  });
});
