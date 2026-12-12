// Ticket #506 — shared service navigation (Tjaldsvæði/Norðurljós/Ferðaveður,
// Campsites/Northern Lights/Route Weather). Exercises active-state
// resolution from the real location (never two active at once), the
// IS/EN Aurora href mapping, the opt-in compact language button, and the
// mobile disclosure's accessibility contract (aria-expanded/controls,
// Escape + focus return, closes on route change, hidden content not
// tabbable because it isn't rendered at all while closed).
import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter, Routes, Route, Link } from "react-router-dom";
import ServiceNav from "./ServiceNav";
import { translations } from "../i18n/translations";

function t(lang, key) {
  return translations[lang][key] ?? key;
}

function renderNav({ path = "/", lang = "is", onLanguageSwitch, onBeforeNavigate, extra = null } = {}) {
  const tFn = (key) => t(lang, key);
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route
          path="*"
          element={
            <>
              {extra}
              <ServiceNav
                t={tFn}
                lang={lang}
                onLanguageSwitch={onLanguageSwitch}
                onBeforeNavigate={onBeforeNavigate}
              />
            </>
          }
        />
      </Routes>
    </MemoryRouter>
  );
}

beforeEach(() => {
  window.scrollTo = vi.fn();
});

describe("ServiceNav — active state resolution (never two active at once)", () => {
  it("/ (IS): Campsites is the only active link", () => {
    renderNav({ path: "/", lang: "is" });
    expect(screen.getByRole("link", { name: t("is", "navCampsites") })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByRole("link", { name: t("is", "aboutAuroraTitle") })).not.toHaveAttribute(
      "aria-current",
    );
    expect(screen.getByRole("link", { name: t("is", "winterRouteDefaultHeading") })).not.toHaveAttribute(
      "aria-current",
    );
  });

  it("/#northern-lights (IS, same route as home): Northern Lights is active, Campsites is not", () => {
    renderNav({ path: "/#northern-lights", lang: "is" });
    expect(screen.getByRole("link", { name: t("is", "aboutAuroraTitle") })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByRole("link", { name: t("is", "navCampsites") })).not.toHaveAttribute("aria-current");
  });

  it("/en/northern-lights: Northern Lights is active", () => {
    renderNav({ path: "/en/northern-lights", lang: "en" });
    expect(screen.getByRole("link", { name: t("en", "aboutAuroraTitle") })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("/route-weather: Route Weather is active", () => {
    renderNav({ path: "/route-weather", lang: "is" });
    expect(screen.getByRole("link", { name: t("is", "winterRouteDefaultHeading") })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("/about: nav renders but nothing is marked active (matches the shared-Header 'opt-in, no active link' contract)", () => {
    renderNav({ path: "/about", lang: "is" });
    expect(screen.getByRole("link", { name: t("is", "navCampsites") })).not.toHaveAttribute("aria-current");
    expect(screen.getByRole("link", { name: t("is", "aboutAuroraTitle") })).not.toHaveAttribute(
      "aria-current",
    );
    expect(screen.getByRole("link", { name: t("is", "winterRouteDefaultHeading") })).not.toHaveAttribute(
      "aria-current",
    );
  });
});

describe("ServiceNav — Aurora href follows the page's own language (IS home-anchor vs forced-EN landing)", () => {
  it("IS: targets the same-page anchor, not a standalone route", () => {
    renderNav({ path: "/", lang: "is" });
    expect(screen.getByRole("link", { name: t("is", "aboutAuroraTitle") })).toHaveAttribute(
      "href",
      "/#northern-lights",
    );
  });

  it("EN: targets the forced-English standalone route", () => {
    renderNav({ path: "/route-weather", lang: "en" });
    expect(screen.getByRole("link", { name: t("en", "aboutAuroraTitle") })).toHaveAttribute(
      "href",
      "/en/northern-lights",
    );
  });
});

describe("ServiceNav — compact language button is opt-in (D3: homepage/about keep their one existing Toolbar control)", () => {
  it("omitted entirely when onLanguageSwitch is not provided", () => {
    renderNav({ path: "/", lang: "is" });
    expect(screen.queryByTitle(t("is", "navToggleLanguage"))).toBeNull();
  });

  it("rendered and wired when onLanguageSwitch IS provided (Route Weather / forced-EN Aurora landing)", () => {
    const onLanguageSwitch = vi.fn();
    renderNav({ path: "/route-weather", lang: "is", onLanguageSwitch });
    const button = screen.getByRole("button", { name: t("is", "navToggleLanguage") });
    expect(button.textContent).toContain("EN");
    fireEvent.click(button);
    expect(onLanguageSwitch).toHaveBeenCalledWith("en");
  });

  it("from the EN landing, the button offers IS and calls back with 'is'", () => {
    const onLanguageSwitch = vi.fn();
    renderNav({ path: "/en/northern-lights", lang: "en", onLanguageSwitch });
    const button = screen.getByRole("button", { name: t("en", "navToggleLanguage") });
    expect(button.textContent).toContain("IS");
    fireEvent.click(button);
    expect(onLanguageSwitch).toHaveBeenCalledWith("is");
  });
});

describe("ServiceNav — onBeforeNavigate (D2: forced-English Aurora landing persists 'en' before its Campsites/Route Weather links navigate away)", () => {
  it("is not required: omitting it is safe (homepage/Route Weather don't pass it)", () => {
    renderNav({ path: "/", lang: "is" });
    expect(() =>
      fireEvent.click(screen.getByRole("link", { name: t("is", "winterRouteDefaultHeading") })),
    ).not.toThrow();
  });

  it("is called before the Campsites link navigates", () => {
    const onBeforeNavigate = vi.fn();
    renderNav({ path: "/en/northern-lights", lang: "en", onBeforeNavigate });
    fireEvent.click(screen.getByRole("link", { name: t("en", "navCampsites") }));
    expect(onBeforeNavigate).toHaveBeenCalledTimes(1);
  });

  it("is called before the Route Weather link navigates", () => {
    const onBeforeNavigate = vi.fn();
    renderNav({ path: "/en/northern-lights", lang: "en", onBeforeNavigate });
    fireEvent.click(screen.getByRole("link", { name: t("en", "winterRouteDefaultHeading") }));
    expect(onBeforeNavigate).toHaveBeenCalledTimes(1);
  });
});

describe("ServiceNav — scroll-to-top on genuine cross-page navigation, not on same-page/no-op clicks", () => {
  it("clicking Campsites while already on / with no hash does not force a scroll", () => {
    renderNav({ path: "/", lang: "is" });
    fireEvent.click(screen.getByRole("link", { name: t("is", "navCampsites") }));
    expect(window.scrollTo).not.toHaveBeenCalled();
  });

  it("clicking Campsites from /#northern-lights (same route, hash clears) scrolls to top", () => {
    renderNav({ path: "/#northern-lights", lang: "is" });
    fireEvent.click(screen.getByRole("link", { name: t("is", "navCampsites") }));
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "smooth" });
  });

  it("clicking Route Weather from a different page scrolls to top", () => {
    renderNav({ path: "/", lang: "is" });
    fireEvent.click(screen.getByRole("link", { name: t("is", "winterRouteDefaultHeading") }));
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "smooth" });
  });

  it("clicking Route Weather while already there does not force a scroll", () => {
    renderNav({ path: "/route-weather", lang: "is" });
    fireEvent.click(screen.getByRole("link", { name: t("is", "winterRouteDefaultHeading") }));
    expect(window.scrollTo).not.toHaveBeenCalled();
  });
});

describe("ServiceNav — mobile disclosure accessibility", () => {
  function openPanel(lang = "is") {
    renderNav({ path: "/", lang });
    const toggle = screen.getByRole("button", { name: t(lang, "navMenuLabel") });
    fireEvent.click(toggle);
    return toggle;
  }

  it("closed by default: the panel is not in the DOM at all (not merely hidden) — nothing extra to Tab through", () => {
    renderNav({ path: "/" });
    expect(document.getElementById("service-nav-panel")).toBeNull();
    const toggle = screen.getByRole("button", { name: t("is", "navMenuLabel") });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(toggle).toHaveAttribute("aria-controls", "service-nav-panel");
  });

  it("opens on click, aria-expanded flips, and the panel's own links are now reachable", () => {
    const toggle = openPanel();
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    const panel = document.getElementById("service-nav-panel");
    expect(panel).not.toBeNull();
    // Now two copies of each label exist (desktop row + mobile panel).
    expect(screen.getAllByText(t("is", "navCampsites")).length).toBe(2);
  });

  it("Escape closes the panel and returns focus to the toggle button", () => {
    const toggle = openPanel();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(document.getElementById("service-nav-panel")).toBeNull();
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(document.activeElement).toBe(toggle);
  });

  it("selecting a link inside the open panel closes it", () => {
    openPanel();
    const panelCampsitesLink = document
      .getElementById("service-nav-panel")
      .querySelector(`a[href="/"]`);
    fireEvent.click(panelCampsitesLink);
    expect(document.getElementById("service-nav-panel")).toBeNull();
  });

});

function ExternalLinkHarness() {
  return <Link to="/somewhere-else">external</Link>;
}

describe("ServiceNav — panel closes on any location change, including from outside itself", () => {
  it("closes when a sibling link elsewhere on the page navigates", () => {
    renderNav({ path: "/", lang: "is", extra: <ExternalLinkHarness /> });
    fireEvent.click(screen.getByRole("button", { name: t("is", "navMenuLabel") }));
    expect(document.getElementById("service-nav-panel")).not.toBeNull();
    fireEvent.click(screen.getByText("external"));
    expect(document.getElementById("service-nav-panel")).toBeNull();
  });
});
