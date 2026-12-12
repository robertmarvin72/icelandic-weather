import React from "react";
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import Footer from "./Footer";
import { translations } from "../i18n/translations";

const t = (k) => k;

function renderFooter() {
  render(
    <MemoryRouter>
      <Footer t={t} />
    </MemoryRouter>
  );
}

describe("Footer — Miði #332: legal links and contact email", () => {
  it("links to /terms, /privacy, and /refund", () => {
    renderFooter();
    expect(screen.getByText("footerTerms").getAttribute("href")).toBe("/terms");
    expect(screen.getByText("footerPrivacy").getAttribute("href")).toBe("/privacy");
    expect(screen.getByText("footerRefund").getAttribute("href")).toBe("/refund");
  });

  it("contact link uses canonical hello@eltumvedrid.is", () => {
    renderFooter();
    const contactLink = screen.getByText(/footerContact/).closest("a");
    expect(contactLink.getAttribute("href")).toBe("mailto:hello@eltumvedrid.is");
    expect(contactLink.textContent).toContain("hello@eltumvedrid.is");
  });

  it("no campcast.is reference anywhere in the footer", () => {
    renderFooter();
    expect(document.body.textContent).not.toContain("campcast.is");
  });
});

describe("Footer — Ticket #486/#510: route-weather link", () => {
  it("links to /route-weather", () => {
    renderFooter();
    expect(screen.getByText("footerWinterRoute").getAttribute("href")).toBe("/route-weather");
  });

  // The test above uses t = (k) => k (a stub), so it only proves the
  // href, not the real displayed text (Jonesy result-review, prompt
  // note #3). This renders the real translation function instead to
  // confirm the renamed service's own name actually appears.
  it("the real IS/EN translated label is the renamed service's name (Ferðaveður / Route Weather)", () => {
    const isRender = render(
      <MemoryRouter>
        <Footer t={(k) => translations.is[k]} />
      </MemoryRouter>
    );
    expect(screen.getByText(translations.is.footerWinterRoute).getAttribute("href")).toBe("/route-weather");
    expect(translations.is.footerWinterRoute).toBe("Ferðaveður");
    isRender.unmount();

    render(
      <MemoryRouter>
        <Footer t={(k) => translations.en[k]} />
      </MemoryRouter>
    );
    expect(screen.getByText(translations.en.footerWinterRoute).getAttribute("href")).toBe("/route-weather");
    expect(translations.en.footerWinterRoute).toBe("Route Weather");
  });
});
