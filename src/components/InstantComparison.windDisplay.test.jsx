// Ticket #516 — InstantComparison's wind numeric row is replaced with the
// new raw-display contract (comparisonWindDisplay.js / useComparisonState's
// additive windDisplay); the wind-percentage delta (icWindDelta) is
// explicitly omitted. This is a NEW test file this round — no pre-existing
// coverage of either behavior existed before. InstantComparison.analytics
// .test.jsx and .tempQualifier.test.jsx (both unmodified) continue to cover
// their own unrelated concerns; rerun as regression checks alongside this
// file.
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import InstantComparison from "./InstantComparison";
import { translations } from "../i18n/translations";

vi.mock("../lib/analytics", () => ({ trackEvent: vi.fn() }));

const D1 = "2026-06-10";
const D2 = "2026-06-11";
const D3 = "2026-06-12";

function windRow(date, windMax, rain = 0, tmax = 10) {
  return { date, windMax, rain, tmax };
}

function externalState(overrides = {}) {
  return {
    best: { site: { id: "site-nearby", name: "Nearby Site", lat: 64.5, lon: -20.5 }, score: 70, distFromBase: 30 },
    currentMetrics: { avgWind: 10, totalRain: 8, avgHighTemp: 14 },
    nearbyMetrics: { avgWind: 5, totalRain: 3, avgHighTemp: 14 },
    strength: "strong",
    primaryKey: "wind",
    worseningsCount: 0,
    isStrongOrDecent: true,
    scoreDiff: 15,
    tier: 2,
    showComparison: true,
    direction: "nearby_better",
    ...overrides,
  };
}

const baseProps = {
  site: { id: "site-current", name: "Current Site", lat: 64.1, lon: -21 },
  currentScore: 55,
  rows: [{ windMax: 10, rain: 8, tmax: 14 }],
  siteList: [],
  scoresById: { "site-nearby": { score: 70, rows: [{ windMax: 5, rain: 3, tmax: 14 }] } },
  radiusKm: 50,
  homepageRecommendation: "move",
};

describe("InstantComparison — #516 external mode: fails closed, never computes from currentMetrics/nearbyMetrics.avgWind", () => {
  const t = (k) => translations.en[k] ?? k;

  it("externalState.windDisplay present and complete: both sides show the raw mean, not the decision-basis avgWind (10/5)", () => {
    render(
      <InstantComparison
        {...baseProps}
        lang="en"
        t={t}
        comparisonState={externalState({
          windDisplay: {
            dates: [D1, D2, D3],
            current: { mean: 9, coverage: 3, dates: [D1, D2, D3] },
            candidate: { mean: 6, coverage: 3, dates: [D1, D2, D3] },
          },
        })}
      />
    );
    expect(screen.getByText("9.0 m/s")).toBeInTheDocument();
    expect(screen.getByText("6.0 m/s")).toBeInTheDocument();
    // Never the old decision-basis values this comparisonState's own
    // currentMetrics/nearbyMetrics carry (10/5) as a wind row.
    expect(screen.queryByText("10.0 m/s")).toBeNull();
    expect(screen.queryByText("5.0 m/s")).toBeNull();
  });

  it("externalState lacks windDisplay entirely (e.g. an older caller): wind row is omitted, never falls back to avgWind 10/5", () => {
    render(
      <InstantComparison {...baseProps} lang="en" t={t} comparisonState={externalState()} />
    );
    expect(screen.queryByText(/m\/s/)).toBeNull();
  });

  it("externalState.windDisplay.dates is null (window not established): wind row omitted entirely, no crash", () => {
    render(
      <InstantComparison
        {...baseProps}
        lang="en"
        t={t}
        comparisonState={externalState({
          windDisplay: { dates: null, current: { mean: null, coverage: 0, dates: null }, candidate: { mean: null, coverage: 0, dates: null } },
        })}
      />
    );
    expect(screen.queryByText(/m\/s/)).toBeNull();
    expect(screen.queryByText("Insufficient data")).toBeNull();
  });

  it("one side incomplete: shows the explicit insufficient-data text for that side (not the old silent row omission), the other side's number still renders", () => {
    render(
      <InstantComparison
        {...baseProps}
        lang="en"
        t={t}
        comparisonState={externalState({
          windDisplay: {
            dates: [D1, D2, D3],
            current: { mean: 9, coverage: 3, dates: [D1, D2, D3] },
            candidate: { mean: null, coverage: 2, dates: [D1, D2, D3] },
          },
        })}
      />
    );
    expect(screen.getByText("9.0 m/s")).toBeInTheDocument();
    expect(screen.getByText("Insufficient data")).toBeInTheDocument();
  });

  it("the wind-percentage delta (icWindDelta) never renders, even for a strong wind-primaryKey improvement", () => {
    render(
      <InstantComparison
        {...baseProps}
        lang="en"
        t={t}
        comparisonState={externalState({
          windDisplay: {
            dates: [D1, D2, D3],
            current: { mean: 10, coverage: 3, dates: [D1, D2, D3] },
            candidate: { mean: 5, coverage: 3, dates: [D1, D2, D3] },
          },
        })}
      />
    );
    expect(screen.queryByText(/% less wind/)).toBeNull();
  });

  it("period line reflects the real window length (3), legible text, not hover-only", () => {
    render(
      <InstantComparison
        {...baseProps}
        lang="en"
        t={t}
        comparisonState={externalState({
          windDisplay: {
            dates: [D1, D2, D3],
            current: { mean: 9, coverage: 3, dates: [D1, D2, D3] },
            candidate: { mean: 6, coverage: 3, dates: [D1, D2, D3] },
          },
        })}
      />
    );
    expect(screen.getAllByText(/First 3 forecast days, including today/).length).toBeGreaterThan(0);
    // Ticket #516 R1 — the external/homepage path must NEVER inherit the
    // local/Brochure-only "example" wording.
    expect(screen.queryByText(/Example:/)).toBeNull();
  });

  it("IS: real translated label/period/insufficient-data copy", () => {
    const tIs = (k) => translations.is[k] ?? k;
    render(
      <InstantComparison
        {...baseProps}
        lang="is"
        t={tIs}
        comparisonState={externalState({
          windDisplay: {
            dates: [D1, D2, D3],
            current: { mean: 9, coverage: 3, dates: [D1, D2, D3] },
            candidate: { mean: null, coverage: 1, dates: [D1, D2, D3] },
          },
        })}
      />
    );
    expect(screen.getAllByText(/Meðaltal daglegra vindhámarka/).length).toBeGreaterThan(0);
    expect(screen.getByText("Ófullnægjandi gögn")).toBeInTheDocument();
    expect(screen.getAllByText(/Fyrstu 3 spádagar, dagurinn í dag meðtalinn/).length).toBeGreaterThan(0);
  });

  it("rain/temp rows and the existing temp qualifier are entirely unaffected", () => {
    render(
      <InstantComparison
        {...baseProps}
        lang="en"
        t={t}
        comparisonState={externalState({
          currentMetrics: { avgWind: 10, totalRain: 8, avgHighTemp: 14 },
          nearbyMetrics: { avgWind: 5, totalRain: 3, avgHighTemp: 16 },
          windDisplay: {
            dates: [D1, D2, D3],
            current: { mean: 9, coverage: 3, dates: [D1, D2, D3] },
            candidate: { mean: 6, coverage: 3, dates: [D1, D2, D3] },
          },
        })}
      />
    );
    expect(screen.getByText("8.0 mm")).toBeInTheDocument();
    expect(screen.getByText("3.0 mm")).toBeInTheDocument();
    expect(screen.getAllByText("Average daily high, up to 3 days")).toHaveLength(2);
  });
});

describe("InstantComparison — #516 local/Brochure mode: derives windDisplay from explicit raw rows, not currentMetrics.avgWind", () => {
  const t = (k) => translations.en[k] ?? k;
  const site = { id: "brochure-current", name: "Current Site", lat: 64.1, lon: -21 };
  const nearbySite = { id: "brochure-nearby", name: "Nearby Site", lat: 64.12, lon: -21.05 };
  const siteList = [site, nearbySite];

  it("complete rows on both sides (shared field 'windMax'): shows the real mean of the raw rows, which differs from the decision mean used for classification", () => {
    // current rows average to 9 ((6+12+9)/3); the 4th row is correctly
    // ignored by BOTH calcMetrics (first 3) and the window helper (first 3
    // establishes the window).
    const currentRows = [
      windRow(D1, 6),
      windRow(D2, 12),
      windRow(D3, 9),
      windRow("2026-06-13", 99),
    ];
    const nearbyRows = [windRow(D1, 3), windRow(D2, 6), windRow(D3, 6)];
    render(
      <InstantComparison
        site={site}
        currentScore={40}
        rows={currentRows}
        siteList={siteList}
        scoresById={{ "brochure-nearby": { score: 60, rows: nearbyRows } }}
        radiusKm={50}
        homepageRecommendation="move"
        lang="en"
        t={t}
      />
    );
    expect(screen.getByText("9.0 m/s")).toBeInTheDocument();
    expect(screen.getByText("5.0 m/s")).toBeInTheDocument();
  });

  it("missing date field on demo rows (no date at all): window cannot be established, wind row omitted, no crash — existing score/classification/callback behavior unaffected", () => {
    const currentRows = [
      { windMax: 6, rain: 0, tmax: 10 },
      { windMax: 12, rain: 0, tmax: 10 },
      { windMax: 9, rain: 0, tmax: 10 },
    ];
    const nearbyRows = [
      { windMax: 3, rain: 0, tmax: 10 },
      { windMax: 6, rain: 0, tmax: 10 },
      { windMax: 6, rain: 0, tmax: 10 },
    ];
    render(
      <InstantComparison
        site={site}
        currentScore={40}
        rows={currentRows}
        siteList={siteList}
        scoresById={{ "brochure-nearby": { score: 60, rows: nearbyRows } }}
        radiusKm={50}
        homepageRecommendation="move"
        lang="en"
        t={t}
      />
    );
    expect(screen.queryByText(/m\/s/)).toBeNull();
    // The existing candidate/classification flow still works (badge/CTA render).
    expect(screen.getByText("Nearby Site")).toBeInTheDocument();
  });
});

// Ticket #516 R1 — Jonesy's result-review R1 found that the local/Brochure
// path rendered "First 3 forecast days, including today" / "Fyrstu 3
// spádagar, dagurinn í dag meðtalinn" next to Brochure's FIXED demo dates
// (2026-06-10..12), which is false (today is never one of those dates).
// This describe block renders the real InstantComparison with Brochure's
// EXACT demo fixture (same dates/windMax/site names as
// src/pages/Brochure.jsx's MOCK_CURRENT_ROWS/MOCK_NEARBY_ROWS) in both
// languages, proving the example wording now renders and the false
// "today" claim never does — while the previously-verified means (8.0/3.0)
// and absent wind-percentage delta are unchanged.
describe("InstantComparison — #516 R1: Brochure's exact fixed demo dates never claim 'including today'", () => {
  const brochureSite = { id: "brochure-laugarvatn", name: "Laugarvatn", lat: 64.12, lon: -20.72 };
  const brochureNearby = { id: "brochure-selfoss", name: "Selfoss", lat: 63.93, lon: -20.99 };
  const brochureSiteList = [brochureSite, brochureNearby];
  const brochureCurrentRows = [
    { date: "2026-06-10", windMax: 9, rain: 5, tmax: 11 },
    { date: "2026-06-11", windMax: 7, rain: 3, tmax: 12 },
    { date: "2026-06-12", windMax: 8, rain: 4, tmax: 12 },
  ];
  const brochureNearbyRows = [
    { date: "2026-06-10", windMax: 2.5, rain: 0.5, tmax: 15 },
    { date: "2026-06-11", windMax: 3.0, rain: 1.0, tmax: 14 },
    { date: "2026-06-12", windMax: 3.5, rain: 0.5, tmax: 15 },
  ];

  function renderBrochureFixture(lang) {
    const tr = (k) => translations[lang][k] ?? k;
    render(
      <InstantComparison
        site={brochureSite}
        currentScore={42}
        rows={brochureCurrentRows}
        siteList={brochureSiteList}
        scoresById={{ "brochure-selfoss": { score: 58, rows: brochureNearbyRows } }}
        radiusKm={50}
        homepageRecommendation="move"
        lang={lang}
        t={tr}
      />
    );
  }

  it("EN: shows the example wording, never 'including today'; means and absent wind-% are unchanged", () => {
    renderBrochureFixture("en");
    expect(screen.getByText("8.0 m/s")).toBeInTheDocument();
    expect(screen.getByText("3.0 m/s")).toBeInTheDocument();
    expect(screen.getAllByText(/Example: 3 sample days/).length).toBeGreaterThan(0);
    expect(screen.queryByText(/including today/)).toBeNull();
    expect(screen.queryByText(/% less wind/)).toBeNull();
  });

  it("IS: shows the Icelandic example wording, never 'dagurinn í dag meðtalinn'", () => {
    renderBrochureFixture("is");
    expect(screen.getByText("8.0 m/s")).toBeInTheDocument();
    expect(screen.getByText("3.0 m/s")).toBeInTheDocument();
    expect(screen.getAllByText(/Dæmi: 3 dagar/).length).toBeGreaterThan(0);
    expect(screen.queryByText(/dagurinn í dag meðtalinn/)).toBeNull();
  });
});
