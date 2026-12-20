// Ticket #439 — "What does the assessment mean?" disclosure.
import React from "react";
import { describe, it, expect } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import ScoreExplanation from "./ScoreExplanation";
import { translations } from "../i18n/translations";

const SCORE_EXPLANATION_KEYS = Object.keys(translations.en).filter((k) =>
  k.startsWith("scoreExplanation")
);

function renderWith(lang) {
  const t = (k) => translations[lang][k] ?? k;
  return render(<ScoreExplanation t={t} />);
}

describe("ScoreExplanation — EN/IS key parity (C3)", () => {
  it("every scoreExplanation* key defined in EN also exists in IS, and vice versa", () => {
    expect(SCORE_EXPLANATION_KEYS.length).toBeGreaterThan(0);
    for (const key of SCORE_EXPLANATION_KEYS) {
      expect(translations.is[key], `missing IS key: ${key}`).toBeDefined();
      expect(typeof translations.is[key]).toBe("string");
      expect(typeof translations.en[key]).toBe("string");
    }
    const isScoreExplanationKeys = Object.keys(translations.is).filter((k) =>
      k.startsWith("scoreExplanation")
    );
    expect(new Set(isScoreExplanationKeys)).toEqual(new Set(SCORE_EXPLANATION_KEYS));
  });

  it("no scoreExplanation* value is empty, and none is identical to its own key (stale placeholder guard)", () => {
    for (const key of SCORE_EXPLANATION_KEYS) {
      expect(translations.en[key].trim().length).toBeGreaterThan(0);
      expect(translations.is[key].trim().length).toBeGreaterThan(0);
      expect(translations.en[key]).not.toBe(key);
      expect(translations.is[key]).not.toBe(key);
    }
  });
});

describe("ScoreExplanation — renders with the real t in both languages, no raw key leakage", () => {
  it.each(["en", "is"])("%s: every scoreExplanation* string renders, no raw key text visible", (lang) => {
    const { container } = renderWith(lang);
    const text = container.textContent;

    for (const key of SCORE_EXPLANATION_KEYS) {
      expect(text).toContain(translations[lang][key]);
    }
    // No translation KEY NAME itself (e.g. "scoreExplanationWhatBody") ever
    // leaks into the rendered DOM text.
    for (const key of SCORE_EXPLANATION_KEYS) {
      expect(text).not.toContain(key);
    }
  });

  it("falls back to EN prose (not a raw key) when no t function is supplied at all", () => {
    render(<ScoreExplanation />);
    expect(screen.getByText("What does the assessment mean?")).toBeInTheDocument();
    expect(screen.queryByText(/scoreExplanation/)).toBeNull();
  });
});

describe("ScoreExplanation — closed by default, toggles open/closed (native <details>)", () => {
  it("is closed by default and opens on activating the summary", () => {
    const { container } = renderWith("en");
    const details = container.querySelector("details");
    expect(details.open).toBe(false);

    fireEvent.click(screen.getByText(translations.en.scoreExplanationTitle));
    expect(details.open).toBe(true);

    fireEvent.click(screen.getByText(translations.en.scoreExplanationTitle));
    expect(details.open).toBe(false);
  });

  it("the summary is a native, keyboard-focusable disclosure control (real keyboard activation is verified in the browser check, C7)", () => {
    renderWith("en");
    const summary = screen.getByText(translations.en.scoreExplanationTitle);
    expect(summary.tagName).toBe("SUMMARY");
    expect(summary.closest("details")).not.toBeNull();
  });
});

describe("ScoreExplanation — content-claim fixtures pinned to current real behavior", () => {
  it("class boundary line lists the four >= bounds using the real short rating labels, plus Bad", () => {
    const { container } = renderWith("en");
    const line = within(container).getByText(/Best.*\u22659/);
    expect(line.textContent).toContain("Best \u22659");
    expect(line.textContent).toContain("Good \u22657");
    expect(line.textContent).toContain("Ok \u22654");
    expect(line.textContent).toContain("Fair \u22651");
    expect(line.textContent).toContain("Bad");
  });

  it("IS class boundary line uses the real IS short rating labels", () => {
    const { container } = renderWith("is");
    const line = within(container).getByText(/Best.*\u22659/);
    expect(line.textContent).toContain("Best \u22659");
    expect(line.textContent).toContain("Gott \u22657");
    expect(line.textContent).toContain("Ok \u22654");
    expect(line.textContent).toContain("S\u00e6m \u22651");
    expect(line.textContent).toContain("Sl\u00e6mt");
  });

  it("does not claim a universal 0\u201310 total (Ticket #439 C6: table sum vs planner weighted average)", () => {
    const { container } = renderWith("en");
    expect(container.textContent).toContain("weighted average");
    expect(container.textContent).toMatch(/table's total adds up/i);
  });

  it("distinguishes the stay/move/consider suggestion from an official/certified safety check", () => {
    const { container } = renderWith("en");
    expect(container.textContent).toMatch(/not a certified travel-safety check/i);
    expect(container.textContent).toMatch(/never shown as low/i);
    expect(container.textContent).toMatch(/never shown as stay/i);
  });

  // Ticket #439 R2 — the raw daily wind/gust shown elsewhere is a provider
  // FORECAST maximum, never claimed as a measured one.
  it("R2: calls today's raw wind/gust figure a forecast maximum, never a measured one (EN)", () => {
    const { container } = renderWith("en");
    expect(container.textContent).toMatch(/today's forecast maximum/i);
    expect(container.textContent).not.toMatch(/measured maximum/i);
  });

  it("R2: same correction in IS (sp\u00e1\u00f0ur, not m\u00e6ldur)", () => {
    const { container } = renderWith("is");
    expect(container.textContent).toContain("sp\u00e1\u00f0ur h\u00e1marksvindur dagsins");
    expect(container.textContent).not.toContain("m\u00e6ldur h\u00e1marksvindur");
  });

  // Ticket #439 R1 — the distance bar has a real exception: decideCandidate's
  // hazard-improved branch bypasses requiredDelta (see
  // relocationEngine.distanceMinDelta.test.js for the real-engine pin of
  // this exact behavior). The copy must state the exception, in both
  // languages, using "aðgátarmerkingar" (not "veðurviðvaranir", which could
  // read as an official warning).
  it("R1: states the hazard-improved distance exception in EN", () => {
    const { container } = renderWith("en");
    expect(container.textContent).toContain(
      "When your current site has weather cautions the other site avoids, a smaller gain can be enough, even farther away."
    );
  });

  it("R1: states the hazard-improved distance exception in IS, using 'aðgátarmerkingar' not 'veðurviðvaranir'", () => {
    const { container } = renderWith("is");
    const sentence =
      "Ef a\u00f0g\u00e1tarmerkingar vegna ve\u00f0urs eru \u00e1 n\u00faverandi sta\u00f0 en ekki hinum getur minni stigamunur duga\u00f0, jafnvel \u00fe\u00f3tt hinn sta\u00f0urinn s\u00e9 fj\u00e6r.";
    expect(container.textContent).toContain(sentence);
    // "veðurviðvaranir" legitimately appears elsewhere (the Advice block's
    // own, correct reference to OFFICIAL warnings) — scoped to the distance
    // paragraph itself, which must use "aðgátarmerkingar" instead.
    const distanceBody = within(container).getByText((_, el) => el?.textContent === translations.is.scoreExplanationDistanceBody);
    expect(distanceBody.textContent).not.toMatch(/ve\u00f0urvi\u00f0var[au]n/i);
  });
});
