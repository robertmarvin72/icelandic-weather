import React from "react";
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import AppRoutes from "./AppRoutes";

// #217 pre-upgrade regression gate — route-matching baseline against
// react-router-dom@7.12.0. Renders the REAL AppRoutes.jsx (real path strings,
// real <Routes>/<Route> table) so matching runs through react-router's own
// matchRoutes engine, not a hand-copied route array that could drift out of
// sync with the real file. Every leaf page import is replaced with a trivial
// data-testid stub — this suite asserts observable route outcome only
// (which route won), never a leaf page's internal behavior.
//
// usePageRouteProps/useMe/useToast are the only app hooks AppRoutes.jsx calls
// directly (confirmed via full-file audit, #217 addendum) — that's why only
// these three are mocked alongside the leaf page imports.

vi.mock("./hooks/usePageRouteProps", () => ({
  usePageRouteProps: () => ({ t: (k) => k, lang: "en", theme: "light" }),
}));
const accessFixture = vi.hoisted(() => ({ me: null }));
vi.mock("./hooks/useMe", () => ({ useMe: () => ({ me: accessFixture.me }) }));
vi.mock("./hooks/useToast", () => ({ useToast: () => ({ pushToast: () => {} }) }));

vi.mock("./pages/About", () => ({ default: () => <div data-testid="page-about" /> }));
vi.mock("./pages/NotFound", () => ({ default: () => <div data-testid="page-notfound" /> }));
vi.mock("./pages/Pricing", () => ({ default: () => <div data-testid="page-pricing" /> }));
vi.mock("./pages/PricingInfo", () => ({ default: ({ onUpgrade }) => (
  <div data-testid="page-pricing-info"><button onClick={onUpgrade}>Upgrade</button></div>
) }));
vi.mock("./pages/PrivacyPage", () => ({ default: () => <div data-testid="page-privacy" /> }));
vi.mock("./pages/RefundPage", () => ({ default: () => <div data-testid="page-refund" /> }));
vi.mock("./pages/Subscribe", () => ({ default: () => <div data-testid="page-subscribe" /> }));
vi.mock("./pages/Success", () => ({ default: () => <div data-testid="page-success" /> }));
vi.mock("./pages/TermsPage", () => ({ default: () => <div data-testid="page-terms" /> }));
vi.mock("./pages/AdminDashboard", () => ({ default: () => <div data-testid="page-admin" /> }));
vi.mock("./pages/Landing", () => ({ default: () => <div data-testid="page-landing" /> }));
vi.mock("./pages/BlogIndex", () => ({ default: () => <div data-testid="page-blogindex" /> }));
vi.mock("./pages/BlogPostPage", () => ({ default: () => <div data-testid="page-blogpost" /> }));
vi.mock("./pages/Brochure", () => ({ default: () => <div data-testid="page-brochure" /> }));
vi.mock("./pages/CampaignLandingPage", () => ({
  default: () => <div data-testid="page-campaign" />,
}));
vi.mock("./pages/Welcome", () => ({ default: () => <div data-testid="page-welcome" /> }));
vi.mock("./pages/NorthernLightsLanding", () => ({
  default: () => <div data-testid="page-northern-lights-landing" />,
}));
vi.mock("./pages/ShareFallback", () => ({
  default: () => <div data-testid="page-share-fallback" />,
}));
vi.mock("./pages/WinterRoute", () => ({
  default: () => <div data-testid="page-winter-route" />,
}));

function StubHome() {
  return <div data-testid="page-home" />;
}

function renderAt(path) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <AppRoutes HomeComponent={StubHome} />
    </MemoryRouter>
  );
}

describe("AppRoutes — route-matching baseline (#217 pre-upgrade regression gate, react-router-dom@7.12.0)", () => {
  it("/pricing renders the Pricing route", () => {
    renderAt("/pricing");
    expect(screen.getByTestId("page-pricing")).toBeInTheDocument();
  });

  it("/pricing/ (trailing slash) renders the Pricing route", () => {
    renderAt("/pricing/");
    expect(screen.getByTestId("page-pricing")).toBeInTheDocument();
  });

  it("/pricing// (trailing double slash) renders the Pricing route — current trailing-slash tolerance", () => {
    renderAt("/pricing//");
    expect(screen.getByTestId("page-pricing")).toBeInTheDocument();
  });

  it("/blog/asbyrgi renders the BlogPost route", () => {
    renderAt("/blog/asbyrgi");
    expect(screen.getByTestId("page-blogpost")).toBeInTheDocument();
  });

  it("/blog//asbyrgi (internal double slash) renders NotFound", () => {
    renderAt("/blog//asbyrgi");
    expect(screen.getByTestId("page-notfound")).toBeInTheDocument();
  });

  it("/en/blog//asbyrgi (internal double slash) renders NotFound", () => {
    renderAt("/en/blog//asbyrgi");
    expect(screen.getByTestId("page-notfound")).toBeInTheDocument();
  });

  it("//pricing (leading double slash) renders NotFound", () => {
    renderAt("//pricing");
    expect(screen.getByTestId("page-notfound")).toBeInTheDocument();
  });

  it("an unknown path renders NotFound", () => {
    renderAt("/does-not-exist");
    expect(screen.getByTestId("page-notfound")).toBeInTheDocument();
  });
});

describe("AppRoutes — /en/northern-lights (#399)", () => {
  it("renders the Northern Lights landing route", () => {
    renderAt("/en/northern-lights");
    expect(screen.getByTestId("page-northern-lights-landing")).toBeInTheDocument();
  });

  it("query parameters (including UTMs) still match the same route", () => {
    renderAt("/en/northern-lights?utm_source=google&utm_campaign=aurora&foo=bar");
    expect(screen.getByTestId("page-northern-lights-landing")).toBeInTheDocument();
  });

  it("an internal double slash renders NotFound, same as every other route", () => {
    renderAt("/en//northern-lights");
    expect(screen.getByTestId("page-notfound")).toBeInTheDocument();
  });

  it("a near-miss path (no /en prefix) renders NotFound, not the landing page", () => {
    renderAt("/northern-lights");
    expect(screen.getByTestId("page-notfound")).toBeInTheDocument();
  });
});

describe("AppRoutes — Ticket 417 (#417) Round 2: scoped /share/tjaldur fallback covers ANY version, not only v1", () => {
  it("an unknown voiceId under the current v1 namespace renders the scoped ShareFallback, not generic NotFound", () => {
    renderAt("/share/tjaldur/v1/is/not_a_real_id");
    expect(screen.getByTestId("page-share-fallback")).toBeInTheDocument();
    expect(screen.queryByTestId("page-notfound")).toBeNull();
  });

  it("an unsupported language under the share namespace also renders the scoped fallback", () => {
    renderAt("/share/tjaldur/v1/fr/rain_02");
    expect(screen.getByTestId("page-share-fallback")).toBeInTheDocument();
  });

  it("the bare v1 version root also renders the scoped fallback", () => {
    renderAt("/share/tjaldur/v1/");
    expect(screen.getByTestId("page-share-fallback")).toBeInTheDocument();
  });

  // Round 2 correction (Ripley Round 1 REVISE, finding #3): the original
  // route pattern was hardcoded to /share/tjaldur/v1/* and silently fell
  // through to generic NotFound for any OTHER version segment — an
  // unrecognized version is exactly as "unknown" as an unrecognized id and
  // must get the same honest, scoped fallback, not a bare 404.
  it("an entirely UNKNOWN version (e.g. v2, not yet released) still renders the scoped fallback, never generic NotFound", () => {
    renderAt("/share/tjaldur/v2/is/rain_02");
    expect(screen.getByTestId("page-share-fallback")).toBeInTheDocument();
    expect(screen.queryByTestId("page-notfound")).toBeNull();
  });

  it("a malformed/non-versioned segment in that position also renders the scoped fallback", () => {
    renderAt("/share/tjaldur/not-a-version-at-all");
    expect(screen.getByTestId("page-share-fallback")).toBeInTheDocument();
  });

  it("the bare /share/tjaldur namespace root (no version segment at all) also renders the scoped fallback", () => {
    renderAt("/share/tjaldur");
    expect(screen.getByTestId("page-share-fallback")).toBeInTheDocument();
    expect(screen.queryByTestId("page-notfound")).toBeNull();
  });

  it("a path outside the /share/tjaldur namespace entirely still renders generic NotFound, unaffected", () => {
    renderAt("/share/something-else");
    expect(screen.getByTestId("page-notfound")).toBeInTheDocument();
    expect(screen.queryByTestId("page-share-fallback")).toBeNull();
  });
});

// Ticket #510 -- renamed from /winter-route to /route-weather. The old
// path is deliberately NOT asserted here: it now falls through to the
// generic NotFound route, same as any other unregistered path, but that
// is an accepted consequence of this round (see cc-report.md), not a
// behavior to lock in -- the owner may want a redirect later.
describe("AppRoutes — Ticket #510: /route-weather (renamed from /winter-route)", () => {
  it("/route-weather renders the WinterRoute page", () => {
    renderAt("/route-weather");
    expect(screen.getByTestId("page-winter-route")).toBeInTheDocument();
  });
});


describe("#433 PricingInfo route purchase access", () => {
  afterEach(() => { accessFixture.me = null; });

  it("allows manual-only Pro to continue to pricing", () => {
    accessFixture.me = { user: { email: "reviewer@example.com" }, entitlements: { pro: true, paid: false, manual: true } };
    renderAt("/pricing-info");
    fireEvent.click(screen.getByRole("button", { name: "Upgrade" }));
    expect(screen.getByTestId("page-pricing")).toBeInTheDocument();
  });

  it.each([{ pro: true, paid: true }, { pro: true, paid: true, manual: true }, { pro: true }])(
    "retains existing purchase guard for paid or older responses: %j", (entitlements) => {
      accessFixture.me = { user: { email: "paid@example.com" }, entitlements };
      renderAt("/pricing-info");
      fireEvent.click(screen.getByRole("button", { name: "Upgrade" }));
      expect(screen.getByTestId("page-pricing-info")).toBeInTheDocument();
      expect(screen.queryByTestId("page-pricing")).not.toBeInTheDocument();
    }
  );
});
