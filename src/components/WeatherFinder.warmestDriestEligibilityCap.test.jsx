// Ticket #518 (Warmest/Driest) — the combined ranked+unranked Warmest and
// Driest display lists must obey the SAME existing
// getFeatureLimit(weatherFinderResultsCount, entitlements) cap as before
// this ticket (Free 3, Pro 999): eligible ranked sites fill the cap first,
// unranked sites only use remaining slots, and expanding past
// INITIAL_VISIBLE_COUNT (10) never bypasses the cap or ranks an ineligible
// site. Mirrors WeatherFinder.calmestEligibilityCap.test.jsx's own cap/
// grouping scenarios exactly, extended to the two other modes with their
// own mode-specific required inputs and the new generic unranked reason.
import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import WeatherFinder from "./WeatherFinder";
import { trackEvent } from "../lib/analytics";
import { translations } from "../i18n/translations";

vi.mock("../lib/analytics", () => ({ trackEvent: vi.fn() }));

const t = (k) => translations.en[k] ?? k;

// `variant` is a 1-based "best-to-worst" rank: variant 1 always wins its
// mode's own sort direction (Warmest sorts hottest-first, so variant 1
// gets the HIGHEST tmax; Driest sorts driest-first, so variant 1 gets the
// LOWEST rain) — this lets every cap/grouping test below assume c1..cN
// are the top N regardless of which mode is under test.
function completeDayFor(mode, variant) {
  if (mode === "warmest") return { tmax: 20 - variant, tmin: 4, windMax: 2, windGust: 2, rain: 0, hasHazard: false };
  return { tmax: 10, tmin: 4, windMax: 2, windGust: 2, rain: variant, hasHazard: false };
}
function ineligibleDayFor(mode) {
  // Warmest: missing tmax. Driest: missing rain. Either way the OTHER
  // mode's own required inputs stay valid, so this fixture is specifically
  // ineligible for the mode under test, not globally broken.
  if (mode === "warmest") return { tmax: null, tmin: 4, windMax: 2, windGust: 2, rain: 0, hasHazard: false };
  return { tmax: 10, tmin: 4, windMax: 2, windGust: 2, rain: null, hasHazard: false };
}

function completeSite(mode, id, variant, distanceKm = 10) {
  const day = completeDayFor(mode, variant);
  return { id, name: `Complete ${id}`, lat: 64 + distanceKm / 1000, lon: -20, rows: [day, day, day] };
}
function incompleteSite(mode, id, distanceKm = 10) {
  const day = ineligibleDayFor(mode);
  return { id, name: `Incomplete ${id}`, lat: 64 + distanceKm / 1000, lon: -20, rows: [day, day, day] };
}

function renderFinder({ mode, siteList, scoresById, entitlements = { isPro: false }, userLoc = null }) {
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
  const modeKey = mode === "warmest" ? "weatherFinderWarmest" : "weatherFinderDriest";
  fireEvent.click(screen.getByText(t(modeKey)));
}

function panelText() {
  return document.getElementById("weather-finder-panel").textContent;
}

beforeEach(() => vi.clearAllMocks());

describe.each([["warmest"], ["driest"]])("WeatherFinder — %s Free cap (3): many complete + many incomplete", (mode) => {
  const sites = [
    completeSite(mode, "c1", 1),
    completeSite(mode, "c2", 2),
    completeSite(mode, "c3", 3),
    completeSite(mode, "c4", 4),
    incompleteSite(mode, "i1"),
    incompleteSite(mode, "i2"),
  ];

  it("3+ eligible sites: only ranked identities fill the cap, no unranked row at all", () => {
    renderFinder({ mode, siteList: sites, scoresById: sites });
    expect(screen.getByText("Complete c1")).toBeInTheDocument();
    expect(screen.getByText("Complete c2")).toBeInTheDocument();
    expect(screen.getByText("Complete c3")).toBeInTheDocument();
    expect(screen.queryByText("Complete c4")).toBeNull();
    expect(screen.queryByText(/Incomplete/)).toBeNull();
    expect(screen.queryByText("Unranked — insufficient data")).toBeNull();
  });
});

describe.each([["warmest"], ["driest"]])("WeatherFinder — %s Free cap (3): fewer than 3 eligible sites", (mode) => {
  it("2 complete + several incomplete: 2 ranked + 1 unranked fills the remaining slot", () => {
    const sites = [completeSite(mode, "c1", 1), completeSite(mode, "c2", 2), incompleteSite(mode, "i1"), incompleteSite(mode, "i2")];
    renderFinder({ mode, siteList: sites, scoresById: sites });
    expect(screen.getByText("Complete c1")).toBeInTheDocument();
    expect(screen.getByText("Complete c2")).toBeInTheDocument();
    expect(screen.getByText("Incomplete i1")).toBeInTheDocument();
    expect(screen.queryByText("Incomplete i2")).toBeNull();
    expect(screen.getByText("Unranked — insufficient data")).toBeInTheDocument();
  });

  it("1 complete + several incomplete: 1 ranked + 2 unranked fill the remaining slots", () => {
    const sites = [completeSite(mode, "c1", 1), incompleteSite(mode, "i1"), incompleteSite(mode, "i2"), incompleteSite(mode, "i3")];
    renderFinder({ mode, siteList: sites, scoresById: sites });
    expect(screen.getByText("Complete c1")).toBeInTheDocument();
    expect(screen.getByText("Incomplete i1")).toBeInTheDocument();
    expect(screen.getByText("Incomplete i2")).toBeInTheDocument();
    expect(screen.queryByText("Incomplete i3")).toBeNull();
  });

  it("0 complete, only incomplete sites: honest generic no-rankable-data message plus the capped unranked group", () => {
    const sites = [incompleteSite(mode, "i1"), incompleteSite(mode, "i2"), incompleteSite(mode, "i3"), incompleteSite(mode, "i4")];
    renderFinder({ mode, siteList: sites, scoresById: sites });
    expect(screen.getByText("No campsites have enough data to rank right now.")).toBeInTheDocument();
    expect(screen.getByText("Incomplete i1")).toBeInTheDocument();
    expect(screen.getByText("Incomplete i2")).toBeInTheDocument();
    expect(screen.getByText("Incomplete i3")).toBeInTheDocument();
    expect(screen.queryByText("Incomplete i4")).toBeNull();
    // Never the Calmest-specific (wind-specific) message, for either mode.
    expect(panelText()).not.toMatch(/No campsites have enough wind data to rank right now\./);
  });
});

describe.each([["warmest"], ["driest"]])("WeatherFinder — %s: an out-of-radius ineligible site never reappears unranked", (mode) => {
  it("a far-away incomplete site is excluded entirely, not shown in the unranked group", () => {
    const near = completeSite(mode, "near", 1, 10);
    const far = incompleteSite(mode, "far", 9999);
    renderFinder({
      mode,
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

describe.each([["warmest"], ["driest"]])("WeatherFinder — %s Pro cap (999) and >10 expand/collapse", (mode) => {
  const completeSites = Array.from({ length: 7 }, (_, i) => completeSite(mode, `c${i}`, i + 1));
  const incompleteSites = Array.from({ length: 7 }, (_, i) => incompleteSite(mode, `i${i}`));
  const sites = [...completeSites, ...incompleteSites];

  it("initially shows only the first 10 combined items (7 ranked + 3 unranked), heading present", () => {
    renderFinder({ mode, siteList: sites, scoresById: sites, entitlements: { isPro: true } });
    for (let i = 0; i < 7; i++) expect(screen.getByText(`Complete c${i}`)).toBeInTheDocument();
    expect(screen.getByText("Incomplete i0")).toBeInTheDocument();
    expect(screen.getByText("Incomplete i1")).toBeInTheDocument();
    expect(screen.getByText("Incomplete i2")).toBeInTheDocument();
    expect(screen.queryByText("Incomplete i3")).toBeNull();
    expect(screen.getByText("Unranked — insufficient data")).toBeInTheDocument();
  });

  it("expanding shows all 14 items and never bypasses the cap or ranks an unknown site", () => {
    renderFinder({ mode, siteList: sites, scoresById: sites, entitlements: { isPro: true } });
    fireEvent.click(screen.getByText(t("weatherFinderShowFull")));
    for (let i = 0; i < 7; i++) expect(screen.getByText(`Complete c${i}`)).toBeInTheDocument();
    for (let i = 0; i < 7; i++) expect(screen.getByText(`Incomplete i${i}`)).toBeInTheDocument();
    expect(screen.getAllByText("Unranked — insufficient data")).toHaveLength(1);
  });
});

describe("WeatherFinder — Pro mode switch moves a site between ranked/unranked independently per mode", () => {
  it("a site missing only tmax is unranked for Warmest but ranked for Driest (tmax is not a Driest input)", () => {
    const site = {
      id: "s1",
      name: "Site 1",
      lat: 64,
      lon: -20,
      rows: [
        { tmax: null, tmin: 4, windMax: 2, windGust: 2, rain: 3, hasHazard: false },
        { tmax: null, tmin: 4, windMax: 2, windGust: 2, rain: 3, hasHazard: false },
        { tmax: null, tmin: 4, windMax: 2, windGust: 2, rain: 3, hasHazard: false },
      ],
    };
    renderFinder({ mode: "warmest", siteList: [site], scoresById: [site], entitlements: { isPro: true } });
    expect(screen.getByText("Unranked — insufficient data")).toBeInTheDocument();
    expect(screen.getByText("Insufficient data to rank for this period")).toBeInTheDocument();

    fireEvent.click(screen.getByText(t("weatherFinderDriest")));
    expect(screen.queryByText("Unranked — insufficient data")).toBeNull();
    expect(screen.getByText(/rain day/)).toBeInTheDocument(); // real driest ranked metric renders
  });
});

// Accepted clarification: "Through the real Finder, test at least one
// unranked selection in each mode: correct site callback and exactly one
// existing recommendation_destination_clicked with reason matching mode;
// rerender does not refire." No prior test file covers selecting an
// UNRANKED row at all (the existing selection.test.jsx only covers ranked
// rows) — this is new coverage for Warmest/Driest specifically.
describe.each([["warmest"], ["driest"]])("WeatherFinder — %s: selecting an unranked row", (mode) => {
  it("selecting the unranked row's name calls onSelectSite with its id and fires recommendation_destination_clicked exactly once with reason matching the mode; a rerender does not refire", () => {
    const onSelectSite = vi.fn();
    const complete = completeSite(mode, "c1", 1);
    const incomplete = incompleteSite(mode, "i1");
    const scores = { [complete.id]: { rows: complete.rows }, [incomplete.id]: { rows: incomplete.rows } };

    const { rerender } = render(
      <WeatherFinder
        siteList={[complete, incomplete]}
        scoresById={scores}
        userLoc={null}
        entitlements={{ isPro: false }}
        units="metric"
        t={t}
        onUpgrade={vi.fn()}
        onSelectSite={onSelectSite}
      />
    );
    fireEvent.click(screen.getByText(t("weatherFinderShowDetailsCta")));
    const modeKey = mode === "warmest" ? "weatherFinderWarmest" : "weatherFinderDriest";
    fireEvent.click(screen.getByText(t(modeKey)));

    fireEvent.click(screen.getByText("Incomplete i1"));

    expect(onSelectSite).toHaveBeenCalledTimes(1);
    expect(onSelectSite).toHaveBeenCalledWith("i1");

    const calls = trackEvent.mock.calls.filter(([name]) => name === "recommendation_destination_clicked");
    expect(calls).toHaveLength(1);
    expect(calls[0][1]).toMatchObject({
      destination_id: "i1",
      destination_name: "Incomplete i1",
      recommendation_type: "weather_finder",
      reason: mode,
    });

    // A rerender (same props) must not refire the event.
    rerender(
      <WeatherFinder
        siteList={[complete, incomplete]}
        scoresById={scores}
        userLoc={null}
        entitlements={{ isPro: false }}
        units="metric"
        t={t}
        onUpgrade={vi.fn()}
        onSelectSite={onSelectSite}
      />
    );
    const callsAfterRerender = trackEvent.mock.calls.filter(
      ([name]) => name === "recommendation_destination_clicked"
    );
    expect(callsAfterRerender).toHaveLength(1);
  });
});
