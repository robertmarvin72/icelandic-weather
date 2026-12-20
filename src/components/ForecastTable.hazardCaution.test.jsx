// Ticket #436 — ForecastTable's own-assessment caution presentation: exact
// HAZARDS_V1 threshold boundaries, chosen Lucide SVG identity (never the old
// 🚨/⚠️ emoji), visible reason line, row aria-label (D5: byte-identical for
// a row with no caution), and the source note's F2 show/hide rule.
import React from "react";
import { describe, it, expect } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import ForecastTable from "./ForecastTable";
import { translations } from "../i18n/translations";

const t = (k) => translations.en[k] ?? k;

// Ticket #461 — computeWarningsFromRow/the gust badge now read
// windMaxDisplay/windGustDisplay, not legacy windMax/windGust. By default
// mirror the legacy value into the display field (so every existing
// threshold override here — e.g. `{ windMax: 18 }` — still exercises the
// same boundary unchanged); pass `windMaxDisplay`/`windGustDisplay`
// explicitly to test the two fields diverging.
function makeRow(i, overrides = {}) {
  const base = {
    date: `2026-07-${String(i + 1).padStart(2, "0")}`,
    dayLabel: `Day ${i + 1}`,
    points: 50,
    basePts: 40,
    windPen: 0,
    rainPen: 0,
    class: "Good",
    code: 0,
    tmin: 8,
    tmax: 15,
    windMax: 5,
    windGust: null,
    rain: 0,
  };
  const merged = { ...base, ...overrides };
  return {
    ...merged,
    windMaxDisplay: Object.prototype.hasOwnProperty.call(overrides, "windMaxDisplay")
      ? overrides.windMaxDisplay
      : merged.windMax,
    windGustDisplay: Object.prototype.hasOwnProperty.call(overrides, "windGustDisplay")
      ? overrides.windGustDisplay
      : merged.windGust,
  };
}

function renderOpen(rows) {
  const result = render(<ForecastTable rows={rows} onSelectDay={() => {}} t={t} />);
  fireEvent.click(screen.getByText(t("forecastShowDetailsCta")));
  return result;
}

function row(dateIdx) {
  return screen.getAllByRole("button", { name: new RegExp(`^${t("day")} Day ${dateIdx + 1}`) })[0];
}

describe("ForecastTable — HAZARDS_V1 threshold boundaries (wind)", () => {
  it.each([
    [13.9, "none"],
    [14, "warn"],
    [17.9, "warn"],
    [18, "high"],
  ])("windMax=%s -> %s", (windMax, expected) => {
    const rows = [makeRow(0, { windMax })];
    renderOpen(rows);
    const tr = row(0);
    if (expected === "none") {
      expect(tr.getAttribute("aria-label")).toBe(`${t("day")} Day 1`);
      expect(tr.querySelector("svg.lucide-circle-alert")).toBeNull();
      expect(tr.querySelector("svg.lucide-triangle-alert")).toBeNull();
    } else {
      expect(tr.getAttribute("aria-label")).not.toBe(`${t("day")} Day 1`);
      expect(tr.getAttribute("aria-label")).toContain(t("routeWarnTypeWind"));
      const selector = expected === "high" ? "svg.lucide-triangle-alert" : "svg.lucide-circle-alert";
      expect(tr.querySelectorAll(selector).length).toBeGreaterThan(0);
    }
  });
});

describe("ForecastTable — HAZARDS_V1 threshold boundaries (gust/rain/cold/heat)", () => {
  it.each([
    [{ windGust: 19.9 }, "none"],
    [{ windGust: 20 }, "warn"],
    [{ windGust: 23.9 }, "warn"],
    [{ windGust: 24 }, "high"],
    [{ rain: 11.9 }, "none"],
    [{ rain: 12 }, "warn"],
    [{ rain: 19.9 }, "warn"],
    [{ rain: 20 }, "high"],
    [{ tmin: -7.9 }, "none"],
    [{ tmin: -8 }, "warn"],
    [{ tmin: -14.9 }, "warn"],
    [{ tmin: -15 }, "high"],
    [{ tmax: 23.9 }, "none"],
    [{ tmax: 24 }, "warn"],
    [{ tmax: 27.9 }, "warn"],
    [{ tmax: 28 }, "high"],
  ])("%j -> %s", (overrides, expected) => {
    const rows = [makeRow(0, overrides)];
    renderOpen(rows);
    const tr = row(0);
    const hasHigh = tr.querySelectorAll("svg.lucide-triangle-alert").length > 0;
    const hasWarn = tr.querySelectorAll("svg.lucide-circle-alert").length > 0;
    if (expected === "none") {
      expect(hasHigh || hasWarn).toBe(false);
      expect(tr.getAttribute("aria-label")).toBe(`${t("day")} Day 1`);
    } else if (expected === "warn") {
      expect(hasWarn).toBe(true);
      expect(hasHigh).toBe(false);
    } else {
      expect(hasHigh).toBe(true);
    }
  });
});

describe("ForecastTable — high wins exactly as before, reason labels, visible line", () => {
  it("wind=high AND rain=warn on the same day: corner badge is TriangleAlert (high wins), visible line names both reasons at the high level only", () => {
    // High wins per-row overall, but the reason set shown is the TYPES at
    // that winning level only (wind here) — rain is a lower-level warning
    // on this same row and must not be listed as if it were also "high".
    const rows = [makeRow(0, { windMax: 20, rain: 15 })];
    renderOpen(rows);
    const tr = row(0);
    expect(tr.querySelectorAll("svg.lucide-triangle-alert").length).toBeGreaterThan(0);
    expect(tr.querySelectorAll("svg.lucide-circle-alert").length).toBe(0);
    expect(tr.getAttribute("aria-label")).toContain(t("routeWarnTypeWind"));
    expect(tr.getAttribute("aria-label")).not.toContain(t("routeWarnTypeRain"));
    expect(within(tr).getByText(new RegExp(t("routeWarnTypeWind")))).toBeInTheDocument();
  });

  it("two reasons at the same level both appear in the visible line and the aria-label", () => {
    const rows = [makeRow(0, { windMax: 15, rain: 13 })]; // both warn-level
    renderOpen(rows);
    const tr = row(0);
    expect(tr.getAttribute("aria-label")).toContain(t("routeWarnTypeWind"));
    expect(tr.getAttribute("aria-label")).toContain(t("routeWarnTypeRain"));
  });

  it("row with NO caution keeps the byte-identical original aria-label (D5)", () => {
    const rows = [makeRow(0)];
    renderOpen(rows);
    expect(row(0).getAttribute("aria-label")).toBe(`${t("day")} Day 1`);
  });

  it("row interaction still fires exactly once per click, no nested buttons/links inside a row", () => {
    let clicks = 0;
    const rows = [makeRow(0, { windMax: 20 })];
    render(<ForecastTable rows={rows} onSelectDay={() => (clicks += 1)} t={t} />);
    fireEvent.click(screen.getByText(t("forecastShowDetailsCta")));
    const tr = row(0);
    expect(tr.querySelectorAll("button, a").length).toBe(0); // no nested interactive elements
    fireEvent.click(tr);
    expect(clicks).toBe(1);
  });
});

describe("ForecastTable — source note (F2)", () => {
  it("no note while collapsed (details panel not open)", () => {
    render(<ForecastTable rows={[makeRow(0, { windMax: 20 })]} onSelectDay={() => {}} t={t} />);
    expect(screen.queryByText(t("hazardSourceNoteHeading"))).toBeNull();
  });

  it("open panel, at least one row has a caution: note renders once with the exact issue copy and a vedur.is link", () => {
    renderOpen([makeRow(0, { windMax: 20 }), makeRow(1)]);
    expect(screen.getAllByText(t("hazardSourceNoteHeading"))).toHaveLength(1);
    const link = screen.getByRole("link", { name: "vedur.is" });
    expect(link.getAttribute("href")).toBe("https://www.vedur.is/");
    expect(link.getAttribute("target")).toBe("_blank");
    expect(link.getAttribute("rel")).toBe("noopener noreferrer");
  });

  it("open panel, no row has a caution: no note", () => {
    renderOpen([makeRow(0), makeRow(1)]);
    expect(screen.queryByText(t("hazardSourceNoteHeading"))).toBeNull();
  });

  it("no note while loading or in an error state, even with onSelectDay wired", () => {
    const { rerender } = render(
      <ForecastTable rows={[]} loading onSelectDay={() => {}} t={t} />
    );
    fireEvent.click(screen.getByText(t("forecastShowDetailsCta")));
    expect(screen.queryByText(t("hazardSourceNoteHeading"))).toBeNull();

    rerender(<ForecastTable rows={[]} error={new Error("x")} onSelectDay={() => {}} t={t} />);
    expect(screen.queryByText(t("hazardSourceNoteHeading"))).toBeNull();
  });
});

describe("ForecastTable — IS dictionary exact labels", () => {
  it("renders the IS caution label and type name", () => {
    const tIs = (k) => translations.is[k] ?? k;
    const rows = [makeRow(0, { windMax: 20 })];
    render(<ForecastTable rows={rows} onSelectDay={() => {}} t={tIs} />);
    fireEvent.click(screen.getByText(tIs("forecastShowDetailsCta")));
    const tr = screen.getAllByRole("button", { name: new RegExp(`^${tIs("day")} Day 1`) })[0];
    expect(tr.getAttribute("aria-label")).toContain(translations.is.routeWarningHigh);
    expect(tr.getAttribute("aria-label")).toContain(translations.is.routeWarnTypeWind);
  });
});

// Ticket #461 (approved Option B) — proves computeWarningsFromRow/the gust
// badge/gate use ONLY windMaxDisplay/windGustDisplay, in both directions,
// strictly validated (no Number(x) coercion), independent of each other,
// while the score pill/tooltip stay on the legacy weighted windMax.
describe("ForecastTable — #461 raw display fields drive wind/gust cautions, legacy windMax/windGust do not", () => {
  it("legacy windMax is HIGH but windMaxDisplay is below windWarn: no wind caution at all", () => {
    const rows = [makeRow(0, { windMax: 20, windMaxDisplay: 5 })];
    renderOpen(rows);
    const tr = row(0);
    expect(tr.getAttribute("aria-label")).toBe(`${t("day")} Day 1`);
    expect(tr.querySelector("svg.lucide-triangle-alert")).toBeNull();
    expect(tr.querySelector("svg.lucide-circle-alert")).toBeNull();
  });

  it("legacy windMax is calm but windMaxDisplay reaches windHigh: a real high wind caution appears", () => {
    const rows = [makeRow(0, { windMax: 8.1, windMaxDisplay: 18 })];
    renderOpen(rows);
    const tr = row(0);
    expect(tr.getAttribute("aria-label")).toContain(t("routeWarnTypeWind"));
    expect(tr.querySelectorAll("svg.lucide-triangle-alert").length).toBeGreaterThan(0);
  });

  it("legacy windGust is HIGH but windGustDisplay is below gustWarn: no gust caution and no gust badge", () => {
    const rows = [makeRow(0, { windGust: 27, windGustDisplay: 9.9 })];
    renderOpen(rows);
    const tr = row(0);
    expect(tr.getAttribute("aria-label")).toBe(`${t("day")} Day 1`);
    expect(within(tr).queryByText(/🌬/)).toBeNull();
  });

  it("legacy windGust is calm but windGustDisplay reaches gustHigh: a real high gust caution AND the gust badge appear, showing the raw value", () => {
    const rows = [makeRow(0, { windGust: 9.9, windGustDisplay: 24 })];
    renderOpen(rows);
    const tr = row(0);
    expect(tr.querySelectorAll("svg.lucide-triangle-alert").length).toBeGreaterThan(0);
    expect(within(tr).getByText(/24\.0/)).toBeInTheDocument();
  });

  it("gust badge visibility gate uses strict numeric validation, not Number(x) coercion: a string windGustDisplay never shows a badge", () => {
    const rows = [makeRow(0, { windGustDisplay: "20" })];
    renderOpen(rows);
    const tr = row(0);
    // Number("20") === 20 would pass the OLD Number(x)-coercion gate; the
    // new strict `typeof === "number"` check must reject it.
    expect(within(tr).queryByText(/🌬/)).toBeNull();
  });

  it("null windGustDisplay never shows a badge or caution even though Number(null) === 0 would not have triggered the old gate either — explicit regression for the >=15 boundary with real null", () => {
    const rows = [makeRow(0, { windGustDisplay: null })];
    renderOpen(rows);
    const tr = row(0);
    expect(within(tr).queryByText(/🌬/)).toBeNull();
    expect(tr.getAttribute("aria-label")).toBe(`${t("day")} Day 1`);
  });

  it("true zero windMaxDisplay is valid (not missing): no caution, and the wind cell shows 0, not a dash", () => {
    const rows = [makeRow(0, { windMax: 0, windMaxDisplay: 0 })];
    renderOpen(rows);
    const tr = row(0);
    expect(tr.getAttribute("aria-label")).toBe(`${t("day")} Day 1`);
    const windCell = tr.querySelectorAll("td")[5]; // weather, day, tmin, tmax, wind
    expect(windCell.textContent).toContain("0.0");
    expect(windCell.textContent).not.toContain("—");
  });

  it("invalid (null) windMaxDisplay with a high legacy windMax: no wind caution, cell shows a dash, never borrows the weighted value", () => {
    const rows = [makeRow(0, { windMax: 20, windMaxDisplay: null })];
    renderOpen(rows);
    const tr = row(0);
    expect(tr.getAttribute("aria-label")).toBe(`${t("day")} Day 1`);
    expect(within(tr).getByText("—")).toBeInTheDocument();
  });

  it("wind and gust display fields are independent: missing wind display does not suppress a real gust caution, and vice versa", () => {
    const rows = [makeRow(0, { windMaxDisplay: null, windGustDisplay: 24 })];
    renderOpen(rows);
    const tr = row(0);
    expect(tr.getAttribute("aria-label")).toContain(t("routeWarnTypeGust"));
    expect(within(tr).getByText("—")).toBeInTheDocument(); // wind cell dash
  });

  it("rain caution is preserved unchanged when windMaxDisplay is missing (rain/temp axes untouched by this ticket)", () => {
    const rows = [makeRow(0, { windMaxDisplay: null, rain: 15 })];
    renderOpen(rows);
    const tr = row(0);
    expect(tr.getAttribute("aria-label")).toContain(t("routeWarnTypeRain"));
  });

  it("score tooltip still describes the legacy weighted windMax (with the new time-weighted clarification), not windMaxDisplay, on a divergent row", () => {
    const rows = [makeRow(0, { windMax: 8.1, windMaxDisplay: 18 })];
    renderOpen(rows);
    const tr = row(0);
    const tooltip = tr.querySelector("[title]").getAttribute("title");
    expect(tooltip).toContain("8.1");
    expect(tooltip).not.toContain("18.0");
    expect(tooltip).toContain(t("forecastScoreTooltipWindNote"));
  });

  it("the main wind number cell reads windMaxDisplay, not the legacy windMax", () => {
    const rows = [makeRow(0, { windMax: 8.1, windMaxDisplay: 18 })];
    renderOpen(rows);
    const tr = row(0);
    expect(within(tr).getByText(/18\.0/)).toBeInTheDocument();
    expect(within(tr).queryByText(/8\.1/)).toBeNull();
  });

  it("the shared daily-max/time-weighted explanatory note is visible whenever the table numbers are visible, not only inside the caution-gated source note", () => {
    const rows = [makeRow(0)]; // no caution on this row at all
    renderOpen(rows);
    expect(screen.getByText(t("forecastWindDailyMaxNote"))).toBeInTheDocument();
    // Source note itself still correctly absent (no caution anywhere)
    expect(screen.queryByText(t("hazardSourceNoteHeading"))).toBeNull();
  });
});

// Ticket #439 — the table keeps its existing "What does the assessment
// mean?" entrypoint (ScoreExplanation), present regardless of caution state.
describe("ForecastTable — assessment-explanation entrypoint (Ticket #439)", () => {
  it("the disclosure is present (closed by default) even with no caution on any row", () => {
    const rows = [makeRow(0)];
    renderOpen(rows);
    const summary = screen.getByText(t("scoreExplanationTitle"));
    expect(summary).toBeInTheDocument();
    expect(summary.closest("details").open).toBe(false);
  });
});
