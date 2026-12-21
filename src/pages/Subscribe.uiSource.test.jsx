// Ticket #505 (C1/item 4) — Subscribe.jsx's analytics `source` -> `ui_source`
// rename, and the explicit preservation check the approved prompt calls
// out by name: Subscribe currently does NOT send upgrade_source to
// /api/checkout (unlike Pricing.jsx) — this must NOT be added here.
import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import Subscribe from "./Subscribe";

vi.mock("../hooks/useMe", () => ({ useMe: () => ({ me: null, refetchMe: vi.fn() }) }));
vi.mock("../lib/attribution", () => ({ getStoredAttribution: () => null }));
vi.mock("../lib/checkoutSource", () => ({
  resolveCheckoutSource: () => "homepage",
  persistCheckoutSource: () => {},
}));
vi.mock("../lib/analytics", () => ({ trackEvent: vi.fn() }));

import { trackEvent } from "../lib/analytics";

const t = (k) => k;

function mockFetchSequence() {
  const fetchMock = vi.fn(async (url) => {
    if (String(url).includes("/api/login-email")) {
      return { ok: true, status: 200, text: async () => JSON.stringify({ ok: true }) };
    }
    return {
      ok: true,
      status: 200,
      text: async () => JSON.stringify({ ok: true, url: "https://pay.example.com/checkout/test" }),
    };
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

describe("Subscribe — analytics ui_source rename (Ticket #505), checkout body unaffected", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.unstubAllGlobals();
  });

  it("the same checkout attempt emits ui_source on both analytics events, and the /api/checkout body still has no upgrade_source/ui_source/source key at all", async () => {
    const fetchMock = mockFetchSequence();
    render(<Subscribe t={t} theme="dark" />);

    fireEvent.change(screen.getByLabelText("subscribeEmailLabel", { exact: false }), {
      target: { value: "camper@example.com" },
    });
    fireEvent.click(screen.getByText("subscribeCtaMain"));

    // subscription_cta_clicked fires synchronously, before the async checkout.
    expect(trackEvent).toHaveBeenCalledWith(
      "subscription_cta_clicked",
      expect.objectContaining({ ui_source: "homepage" })
    );
    const ctaPayload = trackEvent.mock.calls.find((c) => c[0] === "subscription_cta_clicked")[1];
    expect(ctaPayload).not.toHaveProperty("source");

    await waitFor(() => {
      const checkoutCall = fetchMock.mock.calls.find((c) => String(c[0]).includes("/api/checkout"));
      expect(checkoutCall).toBeDefined();
    });

    const checkoutCall = fetchMock.mock.calls.find((c) => String(c[0]).includes("/api/checkout"));
    const body = JSON.parse(checkoutCall[1].body);
    expect(body).not.toHaveProperty("upgrade_source");
    expect(body).not.toHaveProperty("ui_source");
    expect(body).not.toHaveProperty("source");
    expect(body.email).toBe("camper@example.com");

    await waitFor(() => {
      expect(trackEvent).toHaveBeenCalledWith(
        "checkout_started",
        expect.objectContaining({ ui_source: "homepage" })
      );
    });
    const startedPayload = trackEvent.mock.calls.find((c) => c[0] === "checkout_started")[1];
    expect(startedPayload).not.toHaveProperty("source");
  });
});
