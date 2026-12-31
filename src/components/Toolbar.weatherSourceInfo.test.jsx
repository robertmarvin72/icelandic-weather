// Ticket #472 — Toolbar.jsx wiring: the weather-source/limitations
// disclosure (WeatherSourceInfo.jsx) is now year-round, while the
// browser-local October-April winterModeActive badge keeps its own
// unchanged season gate. Real merged IS/EN translations throughout.
import React from "react";
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import Toolbar from "./Toolbar";
import { trackEvent } from "../lib/analytics";
import { translations } from "../i18n/translations";

vi.mock("../lib/analytics", () => ({ trackEvent: vi.fn() }));
vi.mock("./InstallPWA", () => ({ default: () => null }));
vi.mock("./CampsitePicker", () => ({ default: () => null }));
vi.mock("./DevProToggle", () => ({ default: () => null }));

function baseProps(lang, overrides = {}) {
  const dict = translations[lang];
  return {
    t: (k) => dict[k] ?? k,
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

afterEach(() => {
  vi.useRealTimers();
});

describe.each(["is", "en"])("Toolbar — year-round weather-source disclosure, lang=%s", (lang) => {
  const dict = translations[lang];

  it("summer (July): source hint + accessible trigger ARE shown; winterModeActive badge is NOT", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-07-15T12:00:00.000Z"));
    render(<Toolbar {...baseProps(lang)} />);

    expect(screen.getByText(dict.weatherNearbyHint)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: dict.weatherSourceInfoLabel })).toBeInTheDocument();
    expect(screen.queryByText(dict.winterModeActive)).not.toBeInTheDocument();
  });

  it("winter (January): source hint + accessible trigger AND the winterModeActive badge are both shown", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-15T12:00:00.000Z"));
    render(<Toolbar {...baseProps(lang)} />);

    expect(screen.getByText(dict.weatherNearbyHint)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: dict.weatherSourceInfoLabel })).toBeInTheDocument();
    expect(screen.getByText(dict.winterModeActive)).toBeInTheDocument();
  });

  it("winter: opening the source panel does not add/remove the winterModeActive badge, and does not change its visible text", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-15T12:00:00.000Z"));
    render(<Toolbar {...baseProps(lang)} />);

    fireEvent.click(screen.getByRole("button", { name: dict.weatherSourceInfoLabel }));

    expect(screen.getByText(dict.winterModeActive)).toBeInTheDocument();
    expect(screen.getByText(dict.weatherSourceInfoHeading)).toBeInTheDocument();
  });

  it("toggling the source panel fires no analytics event and does not touch the site picker/location callbacks", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-07-15T12:00:00.000Z"));
    const onUseMyLocation = vi.fn();
    const onSelectSite = vi.fn();
    render(<Toolbar {...baseProps(lang, { onUseMyLocation, onSelectSite })} />);

    const trigger = screen.getByRole("button", { name: dict.weatherSourceInfoLabel });
    fireEvent.click(trigger);
    fireEvent.click(trigger);

    expect(trackEvent).not.toHaveBeenCalled();
    expect(onUseMyLocation).not.toHaveBeenCalled();
    expect(onSelectSite).not.toHaveBeenCalled();
  });
});
