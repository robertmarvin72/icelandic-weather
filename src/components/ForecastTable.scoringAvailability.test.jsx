// Ticket #518A — a row whose score was withheld (normalizer-origin
// windUnavailable/gustUnavailable) must never render as a numeric score,
// a translated valid class, or a literal "null" in the tooltip; a
// displayed-period total containing such a row must show "—", never sum
// fewer days or silently add a zero for the missing one.
import React from "react";
import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import ForecastTable from "./ForecastTable";
import { translations } from "../i18n/translations";

const t = (k) => translations.en[k] ?? k;

function makeRow(i, overrides = {}) {
  const base = {
    date: `2026-07-${String(i + 1).padStart(2, "0")}`,
    dayLabel: `Day ${i + 1}`,
    points: 7,
    basePts: 6,
    windPen: 0,
    rainPen: 0,
    gustPen: 0,
    class: "Good",
    code: 0,
    tmin: 8,
    tmax: 15,
    windMax: 5,
    windGust: 6,
    rain: 0,
  };
  const merged = { ...base, ...overrides };
  return { ...merged, windMaxDisplay: merged.windMax, windGustDisplay: merged.windGust };
}

function withheldRow(i, overrides = {}) {
  return makeRow(i, {
    points: null,
    pointsRaw: null,
    basePts: null,
    windPen: null,
    rainPen: null,
    gustPen: null,
    class: null,
    finalClass: null,
    ...overrides,
  });
}

function renderOpen(rows) {
  const result = render(<ForecastTable rows={rows} onSelectDay={() => {}} t={t} />);
  fireEvent.click(screen.getByText(t("forecastShowDetailsCta")));
  return result;
}

describe("ForecastTable — #518A withheld-day score display", () => {
  it("a withheld day's pill shows a dash, never a translated class or 'null'", () => {
    renderOpen([withheldRow(0)]);
    const dashLabels = screen.getAllByText("—");
    expect(dashLabels.length).toBeGreaterThan(0);
    expect(screen.queryByText("good")).toBeNull();
    expect(screen.queryByText("null")).toBeNull();
  });

  it("the withheld day's tooltip shows the unavailable explanation, not a literal 'null' interpolation", () => {
    renderOpen([withheldRow(0)]);
    const pill = screen.getByTitle(t("forecastScoreUnavailable"));
    expect(pill).toBeInTheDocument();
    expect(pill.getAttribute("title")).not.toMatch(/null/);
  });

  it("a valid day's pill and tooltip are completely unaffected (parity, no regression)", () => {
    renderOpen([makeRow(0)]);
    expect(screen.queryByTitle(t("forecastScoreUnavailable"))).toBeNull();
    const dayButton = screen.getByRole("button", { name: /^Day Day 1/ });
    expect(dayButton.textContent).not.toContain("—");
  });

  // Ticket #439's ScoreExplanation disclosure (a sibling `<details>` in this
  // same panel) legitimately uses the word "Total" in its own unrelated
  // prose ("Totals differ by view"/"the table's total adds up..."), so an
  // unscoped `{ exact: false }` query now matches it too. Scope to the
  // match that is NOT inside any `<details>` — the real total line never
  // is one — rather than weakening the assertion itself.
  function realTotalLine() {
    return screen.getAllByText(t("total"), { exact: false }).find((el) => !el.closest("details")).closest("span");
  }

  it("the displayed 7-day total shows '—' when any row is withheld, never a sum of fewer days or a silent zero", () => {
    const rows = [makeRow(0, { points: 7 }), withheldRow(1), makeRow(2, { points: 8 })];
    renderOpen(rows);
    const totalLine = realTotalLine();
    expect(totalLine.textContent).toContain("—");
    expect(totalLine.textContent).not.toContain("15"); // 7+8, the silently-wrong fewer-days sum
  });

  it("all-valid rows still sum normally (parity, total unaffected)", () => {
    const rows = [makeRow(0, { points: 7 }), makeRow(1, { points: 8 })];
    renderOpen(rows);
    const totalLine = realTotalLine();
    expect(totalLine.textContent).toContain("15");
  });
});
