// Ticket #505 (C1) — Success.jsx's two trackEvent calls (checkout_completed,
// cancellation_started) had zero prior dedicated test coverage. Both carry
// the source -> ui_source rename.
import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import Success from "./Success";

vi.mock("../lib/analytics", () => ({ trackEvent: vi.fn() }));
vi.mock("../lib/checkoutSource", () => ({
  readCheckoutSource: () => "homepage",
}));

import { trackEvent } from "../lib/analytics";

const t = (k) => k;

function renderSuccess() {
  return render(
    <MemoryRouter>
      <Success t={t} theme="dark" />
    </MemoryRouter>
  );
}

describe("Success — analytics ui_source rename (Ticket #505)", () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(() => vi.unstubAllGlobals());

  it("checkout_completed fires with ui_source from readCheckoutSource(), no source key, once Pro is confirmed active", async () => {
    const fetchMock = vi.fn(async (url) => {
      if (String(url).includes("/api/me")) {
        return {
          ok: true,
          json: async () => ({ entitlements: { pro: true }, subscription: { plan: "monthly" } }),
        };
      }
      return { ok: true, json: async () => ({}) };
    });
    vi.stubGlobal("fetch", fetchMock);

    renderSuccess();

    await waitFor(() => {
      expect(trackEvent).toHaveBeenCalledWith("checkout_completed", {
        plan: "monthly",
        billingCycle: "monthly",
        status: "active",
        ui_source: "homepage",
      });
    });
    const payload = trackEvent.mock.calls.find((c) => c[0] === "checkout_completed")[1];
    expect(payload).not.toHaveProperty("source");
  });

  it("cancellation_started fires with ui_source: 'success_page', no source key, on the Manage click", async () => {
    const fetchMock = vi.fn(async (url) => {
      if (String(url).includes("/api/me")) {
        return { ok: true, json: async () => ({ entitlements: { pro: false } }) };
      }
      return { ok: false, status: 500, json: async () => ({}) };
    });
    vi.stubGlobal("fetch", fetchMock);

    renderSuccess();
    fireEvent.click(await screen.findByText("manageSubscription"));

    expect(trackEvent).toHaveBeenCalledWith("cancellation_started", {
      ui_source: "success_page",
      currentTier: "pro",
    });
    const payload = trackEvent.mock.calls.find((c) => c[0] === "cancellation_started")[1];
    expect(payload).not.toHaveProperty("source");
  });
});
