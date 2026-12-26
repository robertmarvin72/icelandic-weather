// Ticket #446, C3 — both existing Top5Leaderboard suites mock ScoreLegend
// (`vi.mock("./ScoreLegend", () => ({ default: () => null }))`), so they
// can never prove the real, reversed legend renders correctly alongside
// real ranked rows, or that reversing the legend left the ranking itself
// untouched. This file renders the REAL ScoreLegend (no mock) and checks
// both. The existing suites' own `vi.mock` lines are left exactly as they
// are — this is an additive file, not a replacement.
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import Top5Leaderboard from "./Top5Leaderboard";
import { translations } from "../i18n/translations";

vi.mock("../lib/analytics", () => ({ trackEvent: vi.fn() }));

function makeT(lang) {
  return (key) => translations[lang]?.[key] ?? key;
}

// Highest-first fixture, same shape/convention as the analytics suite's
// own makeTop5, scores strictly decreasing.
function makeTop5(count = 3) {
  return Array.from({ length: count }, (_, i) => ({
    site: { id: `site-${i + 1}`, name: `Site ${i + 1}`, lat: 64 + i * 0.1, lon: -20 + i * 0.1 },
    score: 60 - i * 10,
    dist: 10 + i * 5,
  }));
}

function renderReal({ lang = "en" } = {}) {
  render(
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
}

describe("Top5Leaderboard + real ScoreLegend integration (Ticket #446, C3)", () => {
  it("ranked rows stay highest-first with unchanged score text when the real (reversed) legend is rendered alongside them", () => {
    renderReal({ lang: "en" });

    const rows = screen.getAllByRole("row").slice(1); // skip thead row
    expect(rows).toHaveLength(3);
    expect(rows[0]).toHaveTextContent("Site 1");
    expect(rows[0]).toHaveTextContent("60");
    expect(rows[1]).toHaveTextContent("Site 2");
    expect(rows[1]).toHaveTextContent("50");
    expect(rows[2]).toHaveTextContent("Site 3");
    expect(rows[2]).toHaveTextContent("40");
  });

  it("the real legend follows the table, in the new bad->excellent order, in the actual rendered DOM", () => {
    renderReal({ lang: "en" });

    const table = screen.getByRole("table");
    const legendLabelsRow = document.querySelector(".flex.justify-between.text-\\[0\\.7rem\\]");
    expect(legendLabelsRow).not.toBeNull();

    // DOM position: legend's labels row comes AFTER the table in document
    // order (it's rendered immediately below it in Top5Leaderboard.jsx).
    expect(table.compareDocumentPosition(legendLabelsRow) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    const labelTexts = Array.from(legendLabelsRow.children).map((el) => el.textContent);
    expect(labelTexts).toEqual(["Bad", "Poor", "Fair", "Good", "Excellent"]);
  });
});
