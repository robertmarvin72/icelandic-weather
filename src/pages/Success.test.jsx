// Ticket #433 (D4) — Success.jsx's /api/me polling check uses paid ?? pro,
// so a manual-only grant never shows "Pro active"/"Payment received" and
// never fires checkout_completed; a real paid user's behavior is unchanged.
import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import Success from "./Success";

vi.mock("../lib/analytics", () => ({ trackEvent: vi.fn() }));
import { trackEvent } from "../lib/analytics";

function okResponse(body) {
  return { ok: true, status: 200, json: async () => body };
}

function renderSuccess() {
  return render(
    <MemoryRouter>
      <Success t={(k) => k} />
    </MemoryRouter>
  );
}

describe("Success.jsx — manual-only grant never shows a false conversion", () => {
  let fetchMock;

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    vi.mocked(trackEvent).mockClear();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("manual-only (paid:false, pro:true): stays pending, never fires checkout_completed", async () => {
    fetchMock.mockResolvedValue(
      okResponse({ ok: true, entitlements: { pro: true, paid: false, manual: true } })
    );
    renderSuccess();

    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    // Give the component's own state updates a tick to settle.
    await waitFor(() => expect(screen.queryByText(/Checking/i)).not.toBeInTheDocument());

    // Never reaches "active" (pending or activating/polling are both fine —
    // the point is it must never claim a payment was received).
    expect(screen.queryByText("successStatusActive")).not.toBeInTheDocument();
    const stillPendingOrActivating =
      screen.queryByText("successStatusPending") || screen.queryByText("successStatusActivating");
    expect(stillPendingOrActivating).toBeTruthy();
    expect(trackEvent).not.toHaveBeenCalledWith("checkout_completed", expect.anything());
  });

  it("real paid user (paid:true, pro:true): reaches active and fires checkout_completed exactly once — unchanged", async () => {
    fetchMock.mockResolvedValue(
      okResponse({ ok: true, entitlements: { pro: true, paid: true, manual: false }, subscription: { plan: "monthly" } })
    );
    renderSuccess();

    await waitFor(() => expect(screen.getByText("successStatusActive")).toBeInTheDocument());
    expect(trackEvent).toHaveBeenCalledTimes(1);
    expect(trackEvent).toHaveBeenCalledWith("checkout_completed", expect.objectContaining({ status: "active" }));
  });

  it("mixed (paid:true, manual:true) still counts as paid — reaches active, unchanged", async () => {
    fetchMock.mockResolvedValue(
      okResponse({ ok: true, entitlements: { pro: true, paid: true, manual: true } })
    );
    renderSuccess();

    await waitFor(() => expect(screen.getByText("successStatusActive")).toBeInTheDocument());
    expect(trackEvent).toHaveBeenCalledWith("checkout_completed", expect.anything());
  });

  it("older/partial response with no `paid` field: falls back to pro — a real paid user still reaches active", async () => {
    fetchMock.mockResolvedValue(okResponse({ ok: true, entitlements: { pro: true } }));
    renderSuccess();

    await waitFor(() => expect(screen.getByText("successStatusActive")).toBeInTheDocument());
  });

  it("free/no entitlements at all: stays pending, no event — unchanged", async () => {
    fetchMock.mockResolvedValue(okResponse({ ok: true, entitlements: { pro: false, paid: false } }));
    renderSuccess();

    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    await waitFor(() => expect(screen.queryByText(/Checking/i)).not.toBeInTheDocument());
    expect(screen.queryByText("successStatusActive")).not.toBeInTheDocument();
    expect(trackEvent).not.toHaveBeenCalled();
  });
});
