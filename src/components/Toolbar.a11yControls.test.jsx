// Ticket #470 — accessible names/titles for Toolbar's location/units/theme/
// language controls, and removal of the dangling htmlFor="site" label.
// Real merged IS/EN translations throughout (never t = k => k), per C1/C5.
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import Toolbar from "./Toolbar";
import { translations } from "../i18n/translations";

function openSettings(lang) {
  const dict = translations[lang];
  fireEvent.click(screen.getByRole("button", { name: new RegExp(dict.settingsLabel) }));
}

vi.mock("../lib/analytics", () => ({ trackEvent: vi.fn() }));
vi.mock("./InstallPWA", () => ({ default: () => null }));
vi.mock("./CampsitePicker", () => ({ default: () => null }));
vi.mock("./DevProToggle", () => ({ default: () => null }));

function makeT(lang) {
  const dict = translations[lang];
  return (key) => dict[key] ?? key;
}

function baseProps(lang, overrides = {}) {
  return {
    t: makeT(lang),
    lang,
    onToggleLanguage: vi.fn(),
    siteList: [],
    siteId: null,
    onSelectSite: vi.fn(),
    onUseMyLocation: vi.fn(),
    units: "metric",
    onToggleUnits: vi.fn(),
    darkMode: false,
    onToggleTheme: vi.fn(),
    devPro: false,
    onToggleDevPro: vi.fn(),
    ...overrides,
  };
}

describe.each(["is", "en"])("Toolbar accessible names/titles — lang=%s", (lang) => {
  const dict = translations[lang];

  it("location button: aria-label matches the visible, already-localized text (label-in-name); title is a real localized description, never the old hardcoded English", () => {
    render(<Toolbar {...baseProps(lang)} />);
    const button = screen.getByRole("button", { name: dict.myLocation });
    expect(button).toHaveAttribute("title", dict.useMyLocationTitle);
    expect(button).toHaveAccessibleName(dict.myLocation);
  });

  it("units button (metric state): aria-label leads with the visible °C symbol and a localized action phrase; title is a localized units description", () => {
    render(<Toolbar {...baseProps(lang, { units: "metric" })} />);
    openSettings(lang);
    const button = screen.getByRole("button", { name: `°C — ${dict.unitsSwitchToImperialLabel}` });
    expect(button).toHaveTextContent("°C");
    expect(button).toHaveAttribute("title", dict.unitsMetricTitle);
  });

  it("units button (imperial state): aria-label leads with the visible °F symbol and the opposite localized action phrase", () => {
    render(<Toolbar {...baseProps(lang, { units: "imperial" })} />);
    openSettings(lang);
    const button = screen.getByRole("button", { name: `°F — ${dict.unitsSwitchToMetricLabel}` });
    expect(button).toHaveTextContent("°F");
    expect(button).toHaveAttribute("title", dict.unitsImperialTitle);
  });

  it("theme button: icon-only (no visible text), so the localized aria-label IS the accessible name; emoji is aria-hidden", () => {
    const { container, rerender } = render(<Toolbar {...baseProps(lang, { darkMode: false })} />);
    openSettings(lang);
    let button = screen.getByRole("button", { name: dict.themeSwitchToDarkLabel });
    expect(button).toHaveAttribute("title", dict.toggleThemeTitle);
    expect(container.querySelector('button[aria-label="' + dict.themeSwitchToDarkLabel + '"] span[aria-hidden]')).toBeTruthy();

    rerender(<Toolbar {...baseProps(lang, { darkMode: true })} />);
    button = screen.getByRole("button", { name: dict.themeSwitchToLightLabel });
    expect(button).toHaveAttribute("title", dict.toggleThemeTitle);
  });

  it("language button: title comes from the real navToggleLanguage key, never the raw 'toolbar.toggleLanguage' key string", () => {
    render(<Toolbar {...baseProps(lang)} />);
    openSettings(lang);
    const button = screen.getByTitle(dict.navToggleLanguage);
    expect(button.getAttribute("title")).not.toBe("toolbar.toggleLanguage");
    expect(button.getAttribute("title")).toBe(dict.navToggleLanguage);
  });

  it("the dangling htmlFor=\"site\" sr-only English 'Campsite' label is gone (it pointed at no real element)", () => {
    const { container } = render(<Toolbar {...baseProps(lang)} />);
    expect(container.querySelector('label[for="site"]')).toBeNull();
    expect(screen.queryByText("Campsite")).toBeNull();
  });
});

describe("Toolbar — key parity for the new #470 keys (real useT contract: miss returns the key itself)", () => {
  const NEW_KEYS = [
    "useMyLocationTitle",
    "unitsSwitchToImperialLabel",
    "unitsSwitchToMetricLabel",
    "unitsMetricTitle",
    "unitsImperialTitle",
    "themeSwitchToLightLabel",
    "themeSwitchToDarkLabel",
    "toggleThemeTitle",
  ];

  it.each(NEW_KEYS)("%s has a real, distinct, non-key-fallback string in both is and en", (key) => {
    expect(translations.is[key]).toBeTruthy();
    expect(translations.en[key]).toBeTruthy();
    expect(translations.is[key]).not.toBe(key);
    expect(translations.en[key]).not.toBe(key);
    expect(translations.is[key]).not.toBe(translations.en[key]);
  });
});

describe("Toolbar — callbacks still fire exactly once through the renamed controls (unchanged business behavior)", () => {
  it("units/theme/location each still call their handler once via the new accessible names", () => {
    const onToggleUnits = vi.fn();
    const onToggleTheme = vi.fn();
    const onUseMyLocation = vi.fn();
    const dict = translations.en;
    render(
      <Toolbar
        {...baseProps("en", { onToggleUnits, onToggleTheme, onUseMyLocation, units: "metric", darkMode: false })}
      />
    );
    openSettings("en");

    screen.getByRole("button", { name: `°C — ${dict.unitsSwitchToImperialLabel}` }).click();
    screen.getByRole("button", { name: dict.themeSwitchToDarkLabel }).click();
    screen.getByRole("button", { name: dict.myLocation }).click();

    expect(onToggleUnits).toHaveBeenCalledTimes(1);
    expect(onToggleTheme).toHaveBeenCalledTimes(1);
    expect(onUseMyLocation).toHaveBeenCalledTimes(1);
  });
});
