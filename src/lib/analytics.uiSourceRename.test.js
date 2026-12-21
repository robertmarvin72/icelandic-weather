// Ticket #505 (C3) — equivalent controlled GA validation for the
// source -> ui_source rename, using the SAME pattern as
// analytics.affiliateGA.test.js: the REAL src/lib/analytics.js (not a
// call-site mock of trackEvent), with react-ga4 mocked only at the
// package boundary. VITE_GA_MEASUREMENT_ID is stubbed BEFORE
// vi.resetModules() + a dynamic import, because analytics.js reads the id
// once at module load (`const gaId = import.meta.env...`). This proves
// event name/payload/count through the real abstraction for one
// representative renamed caller's exact payload shape; it is NOT live GA4
// ingestion. No `.env*` file is read — the ID is stubbed in-process only.
import { describe, it, expect, vi, afterEach } from "vitest";

vi.mock("react-ga4", () => ({
  default: { initialize: vi.fn(), send: vi.fn(), event: vi.fn() },
}));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
  vi.clearAllMocks();
});

async function loadWithGaId(id) {
  vi.stubEnv("VITE_GA_MEASUREMENT_ID", id);
  vi.resetModules();
  const { trackEvent } = await import("./analytics");
  const ReactGA = (await import("react-ga4")).default;
  return { trackEvent, ReactGA };
}

describe("analytics.js (real module) — #505 source -> ui_source rename, through react-ga4 (C3)", () => {
  it("with a fake/stubbed GA id: a renamed HomeDecisionCard-shaped payload reaches ReactGA.event exactly once, with ui_source present, no source key, event name/other fields unchanged", async () => {
    const { trackEvent, ReactGA } = await loadWithGaId("G-TEST505");

    // Exact shape HomeDecisionCard.jsx now sends for recommendation_viewed.
    trackEvent("recommendation_viewed", {
      recommendation_type: "move",
      better_location_found: true,
      current_campsite_id: "site-fake",
      ui_source: "decision_recommendation",
      userTier: "pro",
    });

    expect(ReactGA.event).toHaveBeenCalledTimes(1);
    const [name, payload] = ReactGA.event.mock.calls[0];
    expect(name).toBe("recommendation_viewed");
    expect(payload).toEqual({
      recommendation_type: "move",
      better_location_found: true,
      current_campsite_id: "site-fake",
      ui_source: "decision_recommendation",
      userTier: "pro",
    });
    expect(payload).not.toHaveProperty("source");
  });

  it("a second renamed payload shape (checkout-funnel-style) also reaches ReactGA.event with ui_source and no source key", async () => {
    const { trackEvent, ReactGA } = await loadWithGaId("G-TEST505");

    trackEvent("subscription_cta_clicked", {
      plan: "monthly",
      billingCycle: "monthly",
      ui_source: "homepage",
      lang: "is",
    });

    expect(ReactGA.event).toHaveBeenCalledTimes(1);
    const [name, payload] = ReactGA.event.mock.calls[0];
    expect(name).toBe("subscription_cta_clicked");
    expect(payload).toEqual({
      plan: "monthly",
      billingCycle: "monthly",
      ui_source: "homepage",
      lang: "is",
    });
    expect(payload).not.toHaveProperty("source");
  });

  it("no GA id configured: trackEvent never calls ReactGA.event for a ui_source-carrying event", async () => {
    const { trackEvent, ReactGA } = await loadWithGaId("");
    trackEvent("recommendation_viewed", { ui_source: "decision_recommendation" });
    expect(ReactGA.event).not.toHaveBeenCalled();
  });

  it("is equivalent controlled validation, not live ingestion: asserts only the mocked SDK call, never a real network request", async () => {
    const fetchSpy = vi.spyOn(global, "fetch");
    const { trackEvent } = await loadWithGaId("G-TEST505");
    trackEvent("recommendation_viewed", { ui_source: "decision_recommendation" });
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });
});
