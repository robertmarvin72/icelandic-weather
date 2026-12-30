// Ticket #433 (D4) — useCheckoutFlow's "already Pro" guard and currentTier
// analytics label both use paid ?? pro, so a manual-only grant can still
// reach checkout, while every existing paid-user behavior is unchanged.
import { describe, it, expect, vi } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useCheckoutFlow } from "./useCheckoutFlow";

vi.mock("../lib/analytics", () => ({ trackEvent: vi.fn() }));
import { trackEvent } from "../lib/analytics";

function makeMe(entitlements, user = { email: "a@b.com" }) {
  return { user, entitlements };
}

function setup(me) {
  const navigate = vi.fn();
  const openLoginModal = vi.fn();
  const pushToast = vi.fn();
  const t = (k) => k;
  const refetchMe = vi.fn();
  const { result } = renderHook(() =>
    useCheckoutFlow({ me, navigate, openLoginModal, pushToast, t, refetchMe })
  );
  return { result, navigate, openLoginModal, pushToast };
}

describe("useCheckoutFlow.startCheckout — paid ?? pro guard", () => {
  it("manual-only (paid:false, pro:true) is NOT blocked — reaches the pricing page", async () => {
    const me = makeMe({ pro: true, paid: false, manual: true });
    const { result, navigate, pushToast } = setup(me);
    await act(async () => result.current.startCheckout("src"));
    expect(navigate).toHaveBeenCalledWith(expect.stringContaining("/pricing"));
    expect(pushToast).not.toHaveBeenCalled();
  });

  it("paid user (paid:true, pro:true) is still blocked with the existing 'already Pro' toast — unchanged", async () => {
    const me = makeMe({ pro: true, paid: true, manual: false });
    const { result, navigate, pushToast } = setup(me);
    await act(async () => result.current.startCheckout("src"));
    expect(navigate).not.toHaveBeenCalled();
    expect(pushToast).toHaveBeenCalledWith(expect.objectContaining({ type: "success" }));
  });

  it("mixed (paid:true, manual:true) still counts as paid — blocked, unchanged", async () => {
    const me = makeMe({ pro: true, paid: true, manual: true });
    const { result, navigate, pushToast } = setup(me);
    await act(async () => result.current.startCheckout("src"));
    expect(navigate).not.toHaveBeenCalled();
    expect(pushToast).toHaveBeenCalled();
  });

  it("free user (pro:false, paid:false) reaches checkout exactly as before", async () => {
    const me = makeMe({ pro: false, paid: false, manual: false });
    const { result, navigate } = setup(me);
    await act(async () => result.current.startCheckout("src"));
    expect(navigate).toHaveBeenCalledWith(expect.stringContaining("/pricing"));
  });

  it("older/partial response with no `paid` field at all: falls back to pro, a real paid user stays blocked", async () => {
    const me = makeMe({ pro: true }); // no paid key present
    const { result, navigate, pushToast } = setup(me);
    await act(async () => result.current.startCheckout("src"));
    expect(navigate).not.toHaveBeenCalled();
    expect(pushToast).toHaveBeenCalled();
  });

  it("not logged in: unchanged login-required path regardless of entitlements", async () => {
    const me = { user: null, entitlements: { pro: false, paid: false } };
    const { result, openLoginModal, navigate } = setup(me);
    await act(async () => result.current.startCheckout("src"));
    expect(openLoginModal).toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
  });
});

describe("useCheckoutFlow.openBillingPortal — currentTier analytics label uses paid ?? pro", () => {
  it("manual-only reports currentTier 'free' (not a real paid tier) in the cancellation_started event", async () => {
    vi.mocked(trackEvent).mockClear();
    const me = makeMe({ pro: true, paid: false, manual: true });
    const { result } = setup(me);
    await act(async () => {
      result.current.openBillingPortal().catch(() => {});
    });
    expect(trackEvent).toHaveBeenCalledWith(
      "cancellation_started",
      expect.objectContaining({ currentTier: "free" })
    );
  });

  it("a real paid user reports currentTier 'pro' — unchanged", async () => {
    vi.mocked(trackEvent).mockClear();
    const me = makeMe({ pro: true, paid: true, manual: false });
    const { result } = setup(me);
    await act(async () => {
      result.current.openBillingPortal().catch(() => {});
    });
    expect(trackEvent).toHaveBeenCalledWith(
      "cancellation_started",
      expect.objectContaining({ currentTier: "pro" })
    );
  });
});
