// Ticket #469 — Top5Leaderboard's "Wind direction & shelter" block: clarify
// which site's forecast is shown, what the wind pill and the shelter index
// actually mean, and remove non-actionable "open/unlock" wording and a
// stray hardcoded Icelandic sales sentence. Per the approved prompt's C5,
// copy/semantics assertions use the REAL merged `translations` object
// (useT's own contract: `translations[lang]?.[key] ?? key`), never
// `t = k => k` — a missing/shadowed key would otherwise be invisible here.
import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import Top5Leaderboard from "./Top5Leaderboard";
import { translations } from "../i18n/translations";
import { trackEvent } from "../lib/analytics";

vi.mock("../lib/analytics", () => ({ trackEvent: vi.fn() }));
vi.mock("./LoadingShimmer", () => ({ default: () => null }));
vi.mock("./ScoreLegend", () => ({ default: () => null }));
// RequireFeature is deliberately NOT mocked here (unlike
// Top5Leaderboard.analytics.test.jsx, whose own mock always prefers
// `fallback` and never actually distinguishes Pro from Free) — these tests
// need the real gate, driven by the real `entitlements.isPro` prop, to
// prove the Pro view and the Free/locked teaser each show the right copy.

function makeT(lang) {
  return (key) => translations[lang]?.[key] ?? key;
}

function makeTop5(count = 3) {
  return Array.from({ length: count }, (_, i) => ({
    site: { id: `site-${i + 1}`, name: `Site ${i + 1}`, lat: 64 + i * 0.1, lon: -20 + i * 0.1 },
    score: 60 - i * 5,
    dist: 10 + i * 5,
  }));
}

function renderLeaderboard({ lang = "en", isPro = false, overrides = {} } = {}) {
  const onSelectSite = vi.fn();
  const onUpgrade = vi.fn();
  render(
    <Top5Leaderboard
      entitlements={{ isPro }}
      top5={makeTop5(3)}
      scoredCount={10}
      loadingWave1={false}
      loadingBg={false}
      units="metric"
      onSelectSite={onSelectSite}
      me={isPro ? { user: { email: "x@example.com" } } : null}
      onUpgrade={onUpgrade}
      t={makeT(lang)}
      lang={lang}
      shelter={null}
      windDir={null}
      proUntil={null}
      subscription={null}
      onManageSubscription={vi.fn()}
      userLocationLabel={null}
      {...overrides}
    />
  );
  fireEvent.click(screen.getByText(translations[lang].weeklyRankingShowDetailsCta));
  return { onSelectSite, onUpgrade };
}

describe("Top5Leaderboard — key parity (Ticket #469, C5)", () => {
  const NEW_KEYS = [
    "weeklyRankingWindShelterProSubtitle",
    "weeklyRankingWindShelterForSite",
    "weeklyRankingWindShelterUpdating",
    "weeklyRankingWindShelterExplainTitle",
    "weeklyRankingWindShelterExplainWind",
    "weeklyRankingWindShelterExplainIndex",
    "weeklyRankingWindShelterExplainPeriod",
  ];

  it.each(NEW_KEYS)("%s exists with a real, non-key-fallback string in BOTH en and is in the real merged translations object", (key) => {
    expect(translations.en[key]).toBeTypeOf("string");
    expect(translations.en[key]).not.toBe(key);
    expect(translations.is[key]).toBeTypeOf("string");
    expect(translations.is[key]).not.toBe(key);
    // Not shadowed into resolving identically by coincidence of merge order.
    expect(translations.en[key]).not.toBe(translations.is[key]);
  });

  it("windLabel carries the FROM semantic in both languages (existing key, single consumer)", () => {
    expect(translations.en.windLabel).toMatch(/FROM/i);
    expect(translations.is.windLabel).toMatch(/FRÁ/i);
  });
});

describe("Top5Leaderboard — non-actionable copy removed/corrected (Ticket #469, step 2)", () => {
  beforeEach(() => vi.clearAllMocks());

  it("Pro sees a descriptive subtitle, never the Free-only 'unlock/open' wording", () => {
    renderLeaderboard({ lang: "en", isPro: true });
    expect(screen.getByText(translations.en.weeklyRankingWindShelterProSubtitle)).toBeDefined();
    expect(screen.queryByText(translations.en.windDirectionShelterSubtitle)).toBeNull();
  });

  it("Free still sees the existing unlock wording (truthful there — a real upgrade action exists on this card)", () => {
    renderLeaderboard({ lang: "en", isPro: false });
    expect(screen.getByText(translations.en.windDirectionShelterSubtitle)).toBeDefined();
  });

  it("the hardcoded Icelandic Pro sales sentence never renders — not for Pro, not for Free, not in EN, not in IS", () => {
    for (const lang of ["en", "is"]) {
      for (const isPro of [true, false]) {
        const { unmount } = render(
          <Top5Leaderboard
            entitlements={{ isPro }}
            top5={makeTop5(3)}
            scoredCount={10}
            loadingWave1={false}
            loadingBg={false}
            units="metric"
            onSelectSite={vi.fn()}
            me={null}
            onUpgrade={vi.fn()}
            t={makeT(lang)}
            lang={lang}
            shelter={null}
            windDir={null}
            proUntil={null}
            subscription={null}
            onManageSubscription={vi.fn()}
            userLocationLabel={null}
          />
        );
        fireEvent.click(screen.getByText(translations[lang].weeklyRankingShowDetailsCta));
        expect(screen.queryByText(/Í Pro færðu vindátt/)).toBeNull();
        unmount();
      }
    }
  });
});

describe("Top5Leaderboard — selected-site identity, never a stale pairing (Ticket #469, C1)", () => {
  beforeEach(() => vi.clearAllMocks());

  const WIND = { compass: "SW" };
  const SHELTER = { score: 72, label: "Medium" };

  it("when the forecast matches the selected site, names it and shows the real values", () => {
    renderLeaderboard({
      lang: "en",
      isPro: true,
      overrides: {
        windDir: WIND,
        shelter: SHELTER,
        selectedSiteName: "Alpha Camp",
        selectedSiteForecastMatches: true,
      },
    });
    expect(
      screen.getByText(translations.en.weeklyRankingWindShelterForSite.replace("{site}", "Alpha Camp"))
    ).toBeDefined();
    expect(screen.getByText("SW")).toBeDefined();
    expect(screen.getByText("72 / 100")).toBeDefined();
  });

  it("when the forecast does NOT match the selected site (deferred or failed fetch), the new site's name is never shown with the old numbers — values fall back to unavailable and an updating note appears instead", () => {
    renderLeaderboard({
      lang: "en",
      isPro: true,
      overrides: {
        windDir: WIND, // still the PREVIOUS site's real values
        shelter: SHELTER,
        selectedSiteName: "Beta Camp", // the just-selected site
        selectedSiteForecastMatches: false,
      },
    });
    // Beta Camp is never paired with a "for {site}" line here.
    expect(screen.queryByText(/Beta Camp/)).toBeNull();
    expect(screen.getByText(translations.en.weeklyRankingWindShelterUpdating)).toBeDefined();
    // The stale numbers must not render as if current.
    expect(screen.queryByText("SW")).toBeNull();
    expect(screen.queryByText("72 / 100")).toBeNull();
  });

  it("Free (no selectedSiteName passed at all) renders unaffected by the match logic", () => {
    renderLeaderboard({ lang: "en", isPro: false });
    expect(screen.queryByText(translations.en.weeklyRankingWindShelterUpdating)).toBeNull();
  });
});

describe("Top5Leaderboard — opposite-direction pill removed, wind pill honestly labelled (Ticket #469, C3)", () => {
  it("renders exactly one wind pill — no second 'sheltered from' pill, no connecting arrow", () => {
    const { container } = render(
      <Top5Leaderboard
        entitlements={{ isPro: true }}
        top5={makeTop5(3)}
        scoredCount={10}
        loadingWave1={false}
        loadingBg={false}
        units="metric"
        onSelectSite={vi.fn()}
        me={{ user: { email: "x@example.com" } }}
        onUpgrade={vi.fn()}
        t={makeT("en")}
        lang="en"
        shelter={null}
        windDir={{ compass: "SW" }}
        selectedSiteName="Alpha Camp"
        selectedSiteForecastMatches
        proUntil={null}
        subscription={null}
        onManageSubscription={vi.fn()}
        userLocationLabel={null}
      />
    );
    fireEvent.click(screen.getByText(translations.en.weeklyRankingShowDetailsCta));

    expect(container.querySelectorAll(".wind-pill--wind")).toHaveLength(1);
    expect(container.querySelectorAll(".wind-pill--shelter")).toHaveLength(0);
    expect(container.querySelectorAll(".wind-arrow")).toHaveLength(0);
  });
});

describe("Top5Leaderboard — accessible names include the visible value (Ticket #469, C4)", () => {
  it("the shelter index's accessible name includes the visible number, not just the High/Medium/Low word alone", () => {
    renderLeaderboard({
      lang: "en",
      isPro: true,
      overrides: {
        shelter: { score: 72, label: "Medium" },
        selectedSiteName: "Alpha Camp",
        selectedSiteForecastMatches: true,
      },
    });
    const pill = screen.getByText("72 / 100");
    expect(pill.getAttribute("aria-label")).toContain("72 / 100");
    expect(pill.getAttribute("aria-label")).toContain(translations.en.shelterMedium);
  });

  it("the Free locked shelter teaser's accessible name includes the visible dash placeholder, not only 'See Pro'", () => {
    renderLeaderboard({ lang: "en", isPro: false, overrides: { top5: makeTop5(5) } });
    const pill = screen.getAllByText("— / 100")[0];
    expect(pill.getAttribute("aria-label")).toContain("— / 100");
    expect(pill.getAttribute("aria-label")).toContain(translations.en.seePro);
  });
});

describe("Top5Leaderboard — visible/tap-reachable explanation, not title-only (Ticket #469, C2/C4)", () => {
  it("is a native <details>/<summary> disclosure (works on tap/Enter/Space natively, not a tooltip)", () => {
    renderLeaderboard({ lang: "en", isPro: true });
    const summary = screen.getByText(translations.en.weeklyRankingWindShelterExplainTitle);
    expect(summary.tagName).toBe("SUMMARY");
    const details = summary.closest("details");
    expect(details).not.toBeNull();
    expect(details.open).toBe(false);

    fireEvent.click(summary);
    expect(details.open).toBe(true);
    expect(within(details).getByText(translations.en.weeklyRankingWindShelterExplainIndex)).toBeDefined();
  });

  it("the shelter index explanation matches the real formula: average of each day's highest wind, plus direction steadiness — never called mean/average hourly wind, never 'shelter from X'", () => {
    const body = translations.en.weeklyRankingWindShelterExplainIndex;
    expect(body).toMatch(/average of each day's highest wind speed/i);
    expect(body).toMatch(/steady the wind direction/i);
    expect(body).toMatch(/not a measurement of terrain or local shelter/i);
    expect(body).toMatch(/no effect on campsite scores or recommendations/i);
    expect(body).not.toMatch(/mean wind/i);
    expect(body).not.toMatch(/shelter from/i);
  });

  it("the period explanation describes available forecast days (up to 7 from today), never today's wind or an unconditional full week", () => {
    const body = translations.en.weeklyRankingWindShelterExplainPeriod;
    expect(body).toMatch(/forecast days available/i);
    expect(body).toMatch(/up to 7/);
    expect(body).not.toMatch(/^today's wind/i);
  });

  it("the wind explanation labels the value as FROM the stated direction", () => {
    expect(translations.en.weeklyRankingWindShelterExplainWind).toMatch(/\bFROM\b/);
    expect(translations.is.weeklyRankingWindShelterExplainWind).toContain("FRÁ");
  });

  it("is shown for Free too, so a non-Pro user can read what the feature means before upgrading", () => {
    renderLeaderboard({ lang: "en", isPro: false });
    expect(screen.getByText(translations.en.weeklyRankingWindShelterExplainTitle)).toBeDefined();
  });
});

describe("Top5Leaderboard — existing #467 behavior preserved (regression guard)", () => {
  it("row selection (native button) still fires exactly once; wind/shelter copy changes did not touch this", () => {
    const { onSelectSite } = renderLeaderboard({ lang: "en", isPro: false });
    const btn = screen.getByRole("button", { name: "Site 1" });
    fireEvent.click(btn);
    expect(trackEvent).toHaveBeenCalledWith("weekly_ranking_site_clicked", {
      siteId: "site-1",
      siteName: "Site 1",
      rank: 1,
    });
    expect(onSelectSite).toHaveBeenCalledWith("site-1");
  });
});
