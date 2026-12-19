import React from "react";
import { describe, it, expect, beforeAll } from "vitest";
import { render, screen, within, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import Landing from "./Landing";
import { landingTranslations } from "../i18n/translations.landing";

// jsdom has no IntersectionObserver — needed by framer-motion's whileInView
// sections on this page. Minimal stub, test-environment only.
beforeAll(() => {
  global.IntersectionObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});

const t = (k) => k;

function renderLanding(initialEntry = "/iceland-camping-weather") {
  render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Landing t={t} />
    </MemoryRouter>
  );
}

describe("Landing — hero page CTAs point at canonical eltumvedrid.is (not campcast.is)", () => {
  it("no CTA on the page links to campcast.is", () => {
    renderLanding();
    const links = screen.getAllByRole("link");
    for (const link of links) {
      expect(link.getAttribute("href")).not.toMatch(/campcast\.is/);
    }
  });

  it("header, hero, and final CTAs all point to https://eltumvedrid.is/ when there is no query string", () => {
    renderLanding("/iceland-camping-weather");
    const links = screen.getAllByRole("link");
    const appLinks = links.filter((l) => l.getAttribute("href")?.startsWith("https://eltumvedrid.is"));
    // header CTA, hero primary CTA, final CTA
    expect(appLinks.length).toBe(3);
    for (const link of appLinks) {
      expect(link.getAttribute("href")).toBe("https://eltumvedrid.is/");
    }
  });

  it("preserves UTM query params from the landing page onto every app CTA", () => {
    renderLanding("/iceland-camping-weather?utm_source=facebook&utm_campaign=launch");
    const links = screen.getAllByRole("link");
    const appLinks = links.filter((l) => l.getAttribute("href")?.startsWith("https://eltumvedrid.is"));
    expect(appLinks.length).toBe(3);
    for (const link of appLinks) {
      expect(link.getAttribute("href")).toBe(
        "https://eltumvedrid.is/?utm_source=facebook&utm_campaign=launch"
      );
    }
  });

  it("in-page anchor links (#how-it-works etc.) are untouched", () => {
    // Landing.jsx has its own internal `tr()` (landingTranslations), independent
    // of the `t` prop, so assert on the actual rendered EN copy here. Scoped to
    // the header nav since some labels ("How it works") also appear as section
    // headings further down the page.
    renderLanding();
    const nav = within(document.querySelector("nav"));
    expect(nav.getByText("How it works").getAttribute("href")).toBe("#how-it-works");
    expect(nav.getByText("Why").getAttribute("href")).toBe("#why-campcast");
    expect(nav.getByText("Screenshots").getAttribute("href")).toBe("#screenshots");
  });
});

// Ticket #462 — the "Move" hero advisor mock's risk line (landingAdvisorMoveExtra)
// used to read "stormy period"/"stormaskeið". Confirms the new bilingual
// wording actually renders in this illustrative hero context, in both
// languages via the page's own language toggle.
describe("Landing — hero 'Move' advisor mock risk line (Ticket 462 wording)", () => {
  it("EN (default): shows the new 'rough weather' wording, not the old 'storm period' text", () => {
    renderLanding();
    // Variant 3 ("Move") renders twice on the page: the hero mock and the
    // matching screenshot card further down, both with this same risk line.
    expect(screen.getAllByText(landingTranslations.en.landingAdvisorMoveExtra).length).toBeGreaterThan(0);
    expect(screen.queryByText(/storm period/i)).toBeNull();
  });

  it("IS (after toggling language): shows the new wording, not the old 'stormaskeið' text", () => {
    renderLanding();
    fireEvent.click(screen.getAllByText("IS")[0]);
    expect(screen.getAllByText(landingTranslations.is.landingAdvisorMoveExtra).length).toBeGreaterThan(0);
    expect(screen.queryByText(/stormaskeið/i)).toBeNull();
  });
});
