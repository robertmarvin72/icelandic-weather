// Ticket #472 — WeatherSourceInfo.jsx: accessible weather-source/limitations
// disclosure. Real merged IS/EN translations throughout (never t = k => k).
// Real native keyboard/touch activation (Enter/Space, a real Tab, a real
// tap) is demonstrated in the required Chromium flow
// (tests/e2e/weather-source-info-ticket-472.spec.js), not here — jsdom does
// not implement a native <button>'s default keydown-activation behavior
// without @testing-library/user-event, a dependency this bounded task may
// not add. These component tests cover state/ARIA/copy logic only, via a
// real DOM click on the real <button> element.
import React from "react";
import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import WeatherSourceInfo from "./WeatherSourceInfo";
import { translations } from "../i18n/translations";

function makeT(lang) {
  const dict = translations[lang];
  return (key) => dict[key] ?? key;
}

describe.each(["is", "en"])("WeatherSourceInfo — lang=%s", (lang) => {
  const dict = translations[lang];

  it("closed by default: trigger has a real accessible name (not title-only), aria-expanded=false, no aria-controls, panel absent", () => {
    render(<WeatherSourceInfo t={makeT(lang)} />);
    const trigger = screen.getByRole("button", { name: dict.weatherSourceInfoLabel });
    expect(trigger).toHaveAccessibleName(dict.weatherSourceInfoLabel);
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(trigger).not.toHaveAttribute("aria-controls");
    expect(screen.queryByText(dict.weatherSourceInfoHeading)).not.toBeInTheDocument();
    expect(screen.queryByText(dict.weatherSourceInfoBody)).not.toBeInTheDocument();
  });

  it("mouse click opens the panel: aria-expanded=true, aria-controls resolves to the real panel id, exact source/limit copy visible", () => {
    render(<WeatherSourceInfo t={makeT(lang)} />);
    const trigger = screen.getByRole("button", { name: dict.weatherSourceInfoLabel });

    fireEvent.click(trigger);

    expect(trigger).toHaveAttribute("aria-expanded", "true");
    const controlsId = trigger.getAttribute("aria-controls");
    expect(controlsId).toBeTruthy();
    const panel = document.getElementById(controlsId);
    expect(panel).not.toBeNull();
    expect(panel).toHaveTextContent(dict.weatherSourceInfoHeading);
    expect(panel).toHaveTextContent(dict.weatherSourceInfoBody);

    // A second click closes it again, removing the panel entirely (not
    // merely hiding it) — so closed content is never in the a11y tree/tab
    // order.
    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(trigger).not.toHaveAttribute("aria-controls");
    expect(document.getElementById(controlsId)).toBeNull();
  });

  it("it is a real native <button> (not a span/div), so the browser's own Enter/Space and touch-tap activation apply without any extra key handler in this component", () => {
    render(<WeatherSourceInfo t={makeT(lang)} />);
    const trigger = screen.getByRole("button", { name: dict.weatherSourceInfoLabel });
    expect(trigger.tagName).toBe("BUTTON");
    expect(trigger).toHaveAttribute("type", "button");
    // Focus stays on the trigger after toggling — no focus trap/move into
    // the panel, no dialog semantics.
    trigger.focus();
    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(trigger).toHaveFocus();
  });

  it("the optional Open-Meteo link has a real href and accessible label, and a distinct new-tab description — never clicked/navigated", () => {
    render(<WeatherSourceInfo t={makeT(lang)} />);
    fireEvent.click(screen.getByRole("button", { name: dict.weatherSourceInfoLabel }));

    const link = screen.getByRole("link", { name: new RegExp(dict.weatherSourceInfoLink) });
    expect(link).toHaveAttribute("href", "https://open-meteo.com/");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    expect(link).toHaveTextContent(dict.hazardSourceNoteNewTab);
  });

  it("the visible hint line is still shown (short label kept, not removed)", () => {
    render(<WeatherSourceInfo t={makeT(lang)} />);
    expect(screen.getByText(dict.weatherNearbyHint)).toBeInTheDocument();
  });
});

describe("WeatherSourceInfo — key parity (real useT contract: miss returns the key itself)", () => {
  // weatherSourceInfoLink is deliberately the SAME literal brand name
  // ("Open-Meteo") in both languages, like Footer.jsx's own un-translated
  // attribution link text — only this one key is exempt from the
  // cross-language-distinctness check below.
  const NEW_KEYS = ["weatherSourceInfoLabel", "weatherSourceInfoHeading", "weatherSourceInfoBody"];

  it.each(NEW_KEYS)("%s has a real, distinct, non-key-fallback string in both is and en", (key) => {
    expect(translations.is[key]).toBeTruthy();
    expect(translations.en[key]).toBeTruthy();
    expect(translations.is[key]).not.toBe(key);
    expect(translations.en[key]).not.toBe(key);
    expect(translations.is[key]).not.toBe(translations.en[key]);
  });

  it("weatherSourceInfoLink has a real, non-key-fallback string (intentionally the same brand name in both languages)", () => {
    expect(translations.is.weatherSourceInfoLink).toBeTruthy();
    expect(translations.en.weatherSourceInfoLink).toBeTruthy();
    expect(translations.is.weatherSourceInfoLink).not.toBe("weatherSourceInfoLink");
    expect(translations.is.weatherSourceInfoLink).toBe(translations.en.weatherSourceInfoLink);
  });

  it("the body text no longer asserts a quantified 'slightly different' claim (Ripley's unsupported-claim finding) — unlike the legacy weatherNearbyTooltip text", () => {
    expect(translations.en.weatherSourceInfoBody.toLowerCase()).not.toContain("slightly");
    expect(translations.is.weatherSourceInfoBody.toLowerCase()).not.toContain("örlítið");
  });

  it("the body text does not claim instant/current-model-run forecasting, and only mentions 'live' to say forecasts are NOT always live", () => {
    expect(translations.en.weatherSourceInfoBody.toLowerCase()).not.toContain("instant");
    expect(translations.en.weatherSourceInfoBody).toContain("rather than always live");
    expect(translations.is.weatherSourceInfoBody.toLowerCase()).not.toContain("tafarlaust");
  });
});
