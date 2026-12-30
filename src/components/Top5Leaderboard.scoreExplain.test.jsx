// Ticket #471 — essential weekly-score meaning/max must be reachable by
// touch and keyboard, not hover-only (the title attribute alone). This file
// covers what jsdom CAN prove: real IS/EN copy via the real merged
// translations object, native <details>/<summary> semantics and placement
// OUTSIDE the table (so no event reaches the row handler), the pill's own
// bare-integer text node (zero-as-genuine-zero) staying unchanged, locked
// Free rows staying unaffected, and that clicking/toggling the disclosure
// fires no weekly_ranking_site_clicked. Per V4 in approved-prompt-v1.md,
// real Tab -> Enter/Space keyboard activation and the visible focus ring
// are proven ONLY in the real-Chromium spec
// (tests/e2e/score-explanation-ticket-471.spec.js) — a jsdom click is used
// here only as proof of toggle semantics and event isolation, never
// presented as keyboard evidence.
import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import Top5Leaderboard from "./Top5Leaderboard";
import { translations } from "../i18n/translations";
import { trackEvent } from "../lib/analytics";

vi.mock("../lib/analytics", () => ({ trackEvent: vi.fn() }));
vi.mock("./LoadingShimmer", () => ({ default: () => null }));
vi.mock("./ScoreLegend", () => ({ default: () => null }));
vi.mock("./RequireFeature", () => ({ default: ({ children, fallback }) => fallback ?? children }));
vi.mock("../lib/compassUtils", () => ({ translateCompass: (c) => c }));

function makeT(lang) {
  return (key) => translations[lang]?.[key] ?? key;
}

function makeTop5(count = 3, overrides = {}) {
  return Array.from({ length: count }, (_, i) => ({
    site: { id: `site-${i + 1}`, name: `Site ${i + 1}`, lat: 64 + i * 0.1, lon: -20 + i * 0.1 },
    score: overrides[i] ?? 60 - i * 10,
    dist: 10 + i * 5,
  }));
}

function renderLeaderboard({ lang = "en", entitlements = { isPro: true }, top5 = makeTop5(3), ...rest } = {}) {
  const onSelectSite = vi.fn();
  render(
    <Top5Leaderboard
      entitlements={entitlements}
      top5={top5}
      scoredCount={10}
      loadingWave1={false}
      loadingBg={false}
      units="metric"
      onSelectSite={onSelectSite}
      me={{ user: { email: "x@example.com" } }}
      onUpgrade={vi.fn()}
      t={makeT(lang)}
      lang={lang}
      shelter={null}
      windDir={null}
      proUntil={null}
      subscription={null}
      onManageSubscription={vi.fn()}
      userLocationLabel={null}
      {...rest}
    />
  );
  fireEvent.click(screen.getByText(translations[lang].weeklyRankingShowDetailsCta));
  return { onSelectSite };
}

describe("Top5Leaderboard — weekly score explanation i18n (Ticket #471, V1/V5)", () => {
  const NEW_KEYS = ["weeklyScoreExplainTitle", "weeklyScoreExplainMeaning", "weeklyScoreExplainWindow"];

  it.each(NEW_KEYS)(
    "%s exists with a real, non-key-fallback string in BOTH en and is, and the two differ",
    (key) => {
      expect(translations.en[key]).toBeTypeOf("string");
      expect(translations.en[key]).not.toBe(key);
      expect(translations.is[key]).toBeTypeOf("string");
      expect(translations.is[key]).not.toBe(key);
      expect(translations.en[key]).not.toBe(translations.is[key]);
    }
  );

  it("the meaning copy states higher-is-better and disclaims wind speed/warning/safety guarantee, without claiming a complete 7-day week", () => {
    const en = translations.en.weeklyScoreExplainMeaning;
    expect(en).toMatch(/higher/i);
    expect(en).toMatch(/not a wind speed/i);
    expect(en).toMatch(/official warning/i);
    expect(en).toMatch(/safety guarantee/i);
    expect(en).not.toMatch(/complete|verified 7/i);
  });

  it("the window copy states up to 7 days / max 70 without claiming guaranteed completeness or a fixed 'today' start", () => {
    const en = translations.en.weeklyScoreExplainWindow;
    expect(en).toMatch(/up to 7/i);
    expect(en).toMatch(/70/);
    expect(en).not.toMatch(/from today|starting today/i);
    expect(en).not.toMatch(/checked for gaps/i);
  });
});

describe("Top5Leaderboard — shared score disclosure placement/markup (Ticket #471, V2)", () => {
  beforeEach(() => vi.clearAllMocks());

  it("is a native <details>/<summary> OUTSIDE the <table> (no event can reach the row handler)", () => {
    renderLeaderboard({ lang: "en" });
    const summary = screen.getByText(translations.en.weeklyScoreExplainTitle);
    expect(summary.tagName).toBe("SUMMARY");
    const details = summary.closest("details");
    expect(details).not.toBeNull();
    expect(details.closest("table")).toBeNull();
    expect(details.open).toBe(false);
  });

  it("the summary carries the focus-ring utility class", () => {
    renderLeaderboard({ lang: "en" });
    const summary = screen.getByText(translations.en.weeklyScoreExplainTitle);
    expect(summary.className).toMatch(/focus-ring/);
  });

  it("clicking the summary toggles it open and reveals both explanation paragraphs", () => {
    renderLeaderboard({ lang: "en" });
    const summary = screen.getByText(translations.en.weeklyScoreExplainTitle);
    const details = summary.closest("details");
    fireEvent.click(summary);
    expect(details.open).toBe(true);
    expect(within(details).getByText(translations.en.weeklyScoreExplainMeaning)).toBeDefined();
    expect(within(details).getByText(translations.en.weeklyScoreExplainWindow)).toBeDefined();
  });

  it("is shown for Free too (not a Pro-only disclosure)", () => {
    renderLeaderboard({ lang: "en", entitlements: { isPro: false }, me: null });
    expect(screen.getByText(translations.en.weeklyScoreExplainTitle)).toBeDefined();
  });

  it("existing #446 legend and #439 explanation placements are untouched by this addition (ScoreLegend mocked here; ScoreExplanation is not rendered by Top5Leaderboard at all)", () => {
    renderLeaderboard({ lang: "en" });
    expect(screen.queryByText("scoreExplanationTitle")).toBeNull();
  });
});

describe("Top5Leaderboard — disclosure never selects a site or duplicates analytics (Ticket #471, V2)", () => {
  beforeEach(() => vi.clearAllMocks());

  it("clicking/toggling the disclosure fires no weekly_ranking_site_clicked and does not call onSelectSite", () => {
    const { onSelectSite } = renderLeaderboard({ lang: "en" });
    const summary = screen.getByText(translations.en.weeklyScoreExplainTitle);
    fireEvent.click(summary);
    fireEvent.click(summary);
    expect(trackEvent).not.toHaveBeenCalledWith("weekly_ranking_site_clicked", expect.anything());
    expect(onSelectSite).not.toHaveBeenCalled();
  });

  it("a real row click still fires exactly one weekly_ranking_site_clicked — unaffected by the new disclosure", () => {
    const { onSelectSite } = renderLeaderboard({ lang: "en" });
    const rows = screen.getAllByRole("row");
    fireEvent.click(rows[1]);
    expect(trackEvent).toHaveBeenCalledOnce();
    expect(trackEvent).toHaveBeenCalledWith("weekly_ranking_site_clicked", {
      siteId: "site-1",
      siteName: "Site 1",
      rank: 1,
    });
    expect(onSelectSite).toHaveBeenCalledWith("site-1");
  });
});

describe("Top5Leaderboard — visible score reference without breaking the pill (Ticket #471, V3)", () => {
  it("the column header shows a visible '/ 70' reference, separate from the pill", () => {
    renderLeaderboard({ lang: "en" });
    expect(screen.getByText("/ 70")).toBeDefined();
  });

  it("the pill's own text node stays the bare integer, for a genuine zero score (not blank/dash)", () => {
    renderLeaderboard({ lang: "en", top5: makeTop5(3, { 1: 0 }) });
    const rows = screen.getAllByRole("row").slice(1);
    // Rank 2 (index 1) has a genuine zero score.
    expect(within(rows[1]).getByText("0")).toBeDefined();
  });

  it("locked Free rows still show no score/data — nothing unlocked by this change", () => {
    renderLeaderboard({ lang: "en", entitlements: { isPro: false }, me: null, top5: makeTop5(5) });
    const rows = screen.getAllByRole("row").slice(1);
    // 3 visible + 2 locked (Free's existing topSitesCount limit).
    expect(rows).toHaveLength(5);
    expect(rows[3]).toHaveTextContent("—");
    expect(rows[4]).toHaveTextContent("—");
    expect(screen.queryByText("Site 4")).toBeNull();
    expect(screen.queryByText("Site 5")).toBeNull();
  });
});
