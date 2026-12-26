// Ticket #446 — ScoreLegend reversed to read bad/0/red on the LEFT to
// excellent/70/green on the RIGHT, all three rows (labels, numeric guide
// ticks, gradient) derived from one increasing-order definition. Per C2,
// colors are compared in jsdom's own normalized rgb() form (confirmed via
// a throwaway scratch render: jsdom normalizes `#ef4444` etc. to
// `rgb(239, 68, 68)` even inside a `linear-gradient(...)` string), never
// raw hex, and the real merged `translations` object is used (not
// `t = k => k`) so a missing/shadowed key would be visible.
import React from "react";
import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import ScoreLegend from "./ScoreLegend";
import { translations } from "../i18n/translations";

function makeT(lang) {
  return (key) => translations[lang]?.[key] ?? key;
}

const EXPECTED_LABEL_KEYS = ["bad", "poor", "fair", "goodQuality", "excellent"];
const EXPECTED_TICKS = ["0", "15", "30", "50", "70"];
// Same 5 colors as before (#22c55e, #84cc16, #facc15, #f97316, #ef4444),
// reversed — jsdom's own normalized rgb() form.
const EXPECTED_GRADIENT_RGB = [
  "rgb(239, 68, 68)", // #ef4444 red
  "rgb(249, 115, 22)", // #f97316 orange
  "rgb(250, 204, 21)", // #facc15 yellow
  "rgb(132, 204, 22)", // #84cc16 lime
  "rgb(34, 197, 94)", // #22c55e green
];

function getLabelTexts(container) {
  const row = container.querySelector(".flex.justify-between.text-\\[0\\.7rem\\]");
  return Array.from(row.children).map((el) => el.textContent);
}
function getTickTexts(container) {
  const row = container.querySelector(".flex.justify-between.text-\\[0\\.65rem\\]");
  return Array.from(row.children).map((el) => el.textContent);
}
function getGradientColors(container) {
  const bar = container.querySelector(".h-2");
  const bg = bar.style.background; // jsdom-normalized rgb() form
  const matches = bg.match(/rgb\(\d+, \d+, \d+\)/g);
  return matches;
}

describe.each(["en", "is"])("ScoreLegend — reversed order, lang=%s (Ticket #446, C1/C2)", (lang) => {
  it("labels read bad -> poor -> fair -> goodQuality -> excellent, left to right (real merged translations)", () => {
    const { container } = render(<ScoreLegend t={makeT(lang)} />);
    const expected = EXPECTED_LABEL_KEYS.map((k) => translations[lang][k]);
    expect(getLabelTexts(container)).toEqual(expected);
  });

  it("numeric guide ticks read 0 -> 15 -> 30 -> 50 -> 70, left to right", () => {
    const { container } = render(<ScoreLegend t={makeT(lang)} />);
    expect(getTickTexts(container)).toEqual(EXPECTED_TICKS);
  });

  it("gradient stops read red -> orange -> yellow -> lime -> green, left to right (jsdom-normalized rgb)", () => {
    const { container } = render(<ScoreLegend t={makeT(lang)} />);
    expect(getGradientColors(container)).toEqual(EXPECTED_GRADIENT_RGB);
  });

  it("endpoint/middle association: 0/bad/red at the left, 30/fair/yellow in the middle, 70/excellent/green at the right", () => {
    const { container } = render(<ScoreLegend t={makeT(lang)} />);
    const labels = getLabelTexts(container);
    const ticks = getTickTexts(container);
    const colors = getGradientColors(container);

    expect(labels[0]).toBe(translations[lang].bad);
    expect(ticks[0]).toBe("0");
    expect(colors[0]).toBe("rgb(239, 68, 68)");

    expect(labels[2]).toBe(translations[lang].fair);
    expect(ticks[2]).toBe("30");
    expect(colors[2]).toBe("rgb(250, 204, 21)");

    expect(labels[4]).toBe(translations[lang].excellent);
    expect(ticks[4]).toBe("70");
    expect(colors[4]).toBe("rgb(34, 197, 94)");
  });
});

// C2 — each row's own assertion must be able to fail independently: a
// regression in only ONE row (the other two still correct) must still be
// caught by that row's own assertion, never passing "by accident" because
// another row happens to be right. These three local-only components are
// test fixtures, never imported into the app — they exist solely to prove
// each assertion function discriminates on its own row.
function LabelsOnlyWrongLegend({ t }) {
  const wrongLabelOrder = ["excellent", "goodQuality", "fair", "poor", "bad"]; // old, unreversed
  const ticks = [0, 15, 30, 50, 70];
  const colors = ["#ef4444", "#f97316", "#facc15", "#84cc16", "#22c55e"];
  return (
    <div>
      <div className="flex justify-between text-[0.7rem]">
        {wrongLabelOrder.map((k) => (
          <span key={k}>{t(k)}</span>
        ))}
      </div>
      <div className="h-2" style={{ background: `linear-gradient(to right, ${colors.join(", ")})` }} />
      <div className="flex justify-between text-[0.65rem]">
        {ticks.map((n) => (
          <span key={n}>{n}</span>
        ))}
      </div>
    </div>
  );
}
function TicksOnlyWrongLegend({ t }) {
  const labels = ["bad", "poor", "fair", "goodQuality", "excellent"]; // correct
  const wrongTickOrder = [70, 50, 30, 15, 0]; // old, unreversed
  const colors = ["#ef4444", "#f97316", "#facc15", "#84cc16", "#22c55e"];
  return (
    <div>
      <div className="flex justify-between text-[0.7rem]">
        {labels.map((k) => (
          <span key={k}>{t(k)}</span>
        ))}
      </div>
      <div className="h-2" style={{ background: `linear-gradient(to right, ${colors.join(", ")})` }} />
      <div className="flex justify-between text-[0.65rem]">
        {wrongTickOrder.map((n) => (
          <span key={n}>{n}</span>
        ))}
      </div>
    </div>
  );
}
function GradientOnlyWrongLegend({ t }) {
  const labels = ["bad", "poor", "fair", "goodQuality", "excellent"]; // correct
  const ticks = [0, 15, 30, 50, 70]; // correct
  const wrongColorOrder = ["#22c55e", "#84cc16", "#facc15", "#f97316", "#ef4444"]; // old, unreversed
  return (
    <div>
      <div className="flex justify-between text-[0.7rem]">
        {labels.map((k) => (
          <span key={k}>{t(k)}</span>
        ))}
      </div>
      <div className="h-2" style={{ background: `linear-gradient(to right, ${wrongColorOrder.join(", ")})` }} />
      <div className="flex justify-between text-[0.65rem]">
        {ticks.map((n) => (
          <span key={n}>{n}</span>
        ))}
      </div>
    </div>
  );
}

describe("ScoreLegend — per-row mutation proof (Ticket #446, C2): each assertion fails for its own row only", () => {
  it("a labels-only regression fails the label assertion but NOT the tick/gradient assertions", () => {
    const { container } = render(<LabelsOnlyWrongLegend t={makeT("en")} />);
    expect(getLabelTexts(container)).not.toEqual(EXPECTED_LABEL_KEYS.map((k) => translations.en[k]));
    expect(getTickTexts(container)).toEqual(EXPECTED_TICKS);
    expect(getGradientColors(container)).toEqual(EXPECTED_GRADIENT_RGB);
  });

  it("a ticks-only regression fails the tick assertion but NOT the label/gradient assertions", () => {
    const { container } = render(<TicksOnlyWrongLegend t={makeT("en")} />);
    expect(getLabelTexts(container)).toEqual(EXPECTED_LABEL_KEYS.map((k) => translations.en[k]));
    expect(getTickTexts(container)).not.toEqual(EXPECTED_TICKS);
    expect(getGradientColors(container)).toEqual(EXPECTED_GRADIENT_RGB);
  });

  it("a gradient-only regression fails the gradient assertion but NOT the label/tick assertions", () => {
    const { container } = render(<GradientOnlyWrongLegend t={makeT("en")} />);
    expect(getLabelTexts(container)).toEqual(EXPECTED_LABEL_KEYS.map((k) => translations.en[k]));
    expect(getTickTexts(container)).toEqual(EXPECTED_TICKS);
    expect(getGradientColors(container)).not.toEqual(EXPECTED_GRADIENT_RGB);
  });
});

describe("ScoreLegend — DOM reading order stays honest (Ticket #446)", () => {
  it("uses no flex-row-reverse or CSS transform — each row's own DOM order already matches the visual left-to-right order", () => {
    const { container } = render(<ScoreLegend t={makeT("en")} />);
    const rows = container.querySelectorAll(".flex.justify-between");
    for (const row of rows) {
      expect(row.className).not.toMatch(/flex-row-reverse/);
      expect(row.style.transform).toBe("");
    }
  });

  it("is plain static text — no new tab stops or button/slider semantics added", () => {
    const { container } = render(<ScoreLegend t={makeT("en")} />);
    expect(container.querySelectorAll("button, input, [tabindex]")).toHaveLength(0);
  });
});
