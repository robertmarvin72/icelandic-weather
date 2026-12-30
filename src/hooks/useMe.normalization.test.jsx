// Ticket #433 — useMe's normalization of the new entitlements fields
// (paid/manual/manualUntil/accessSource), including the explicit fallback
// for an older/partial server response that doesn't send `paid` yet.
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { useMe } from "./useMe";

function okResponse(body) {
  return { ok: true, status: 200, json: async () => body };
}

describe("useMe — entitlements normalization (Ticket #433)", () => {
  let fetchMock;

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("a full modern response (manual-only) is carried through unchanged", async () => {
    fetchMock.mockResolvedValueOnce(
      okResponse({
        ok: true,
        user: { id: "u1", email: "reviewer@example.com" },
        subscription: null,
        entitlements: {
          pro: true,
          proUntil: "2027-01-01T00:00:00.000Z",
          paid: false,
          manual: true,
          manualUntil: "2027-01-01T00:00:00.000Z",
          accessSource: "manual",
        },
      })
    );
    const { result } = renderHook(() => useMe());
    await waitFor(() => expect(result.current.loadingMe).toBe(false));

    expect(result.current.me.entitlements).toEqual({
      pro: true,
      proUntil: "2027-01-01T00:00:00.000Z",
      paid: false,
      manual: true,
      manualUntil: "2027-01-01T00:00:00.000Z",
      accessSource: "manual",
    });
  });

  it("an older/partial server response with no `paid` field: paid falls back to pro, so a real paid user is never misclassified", async () => {
    fetchMock.mockResolvedValueOnce(
      okResponse({
        ok: true,
        user: { id: "u1", email: "payer@example.com" },
        subscription: { status: "active" },
        entitlements: { pro: true, proUntil: "2027-01-01T00:00:00.000Z" }, // no paid/manual/accessSource at all
      })
    );
    const { result } = renderHook(() => useMe());
    await waitFor(() => expect(result.current.loadingMe).toBe(false));

    expect(result.current.me.entitlements.pro).toBe(true);
    expect(result.current.me.entitlements.paid).toBe(true); // fell back to pro
    expect(result.current.me.entitlements.manual).toBe(false);
    expect(result.current.me.entitlements.manualUntil).toBeNull();
    expect(result.current.me.entitlements.accessSource).toBe("paid"); // derived fallback
  });

  it("an older/partial response with pro=false: paid also falls back to false, not true", async () => {
    fetchMock.mockResolvedValueOnce(
      okResponse({
        ok: true,
        user: null,
        subscription: null,
        entitlements: { pro: false, proUntil: null },
      })
    );
    const { result } = renderHook(() => useMe());
    await waitFor(() => expect(result.current.loadingMe).toBe(false));

    expect(result.current.me.entitlements.paid).toBe(false);
    expect(result.current.me.entitlements.accessSource).toBe("free");
  });

  it("explicit paid=false with pro=true (manual-only) is NOT overridden by the fallback — paid stays false", async () => {
    fetchMock.mockResolvedValueOnce(
      okResponse({
        ok: true,
        user: { id: "u1" },
        subscription: null,
        entitlements: { pro: true, proUntil: null, paid: false, manual: true, manualUntil: null, accessSource: "manual" },
      })
    );
    const { result } = renderHook(() => useMe());
    await waitFor(() => expect(result.current.loadingMe).toBe(false));

    expect(result.current.me.entitlements.paid).toBe(false);
  });
});
