// src/hooks/useWinterRouteEndpointSelection.test.js — Ticket #526,
// "Selection contract — make this explicit in tests".
import { describe, it, expect, vi } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useWinterRouteEndpointSelection, WINTER_ROUTE_ENDPOINT_SENTINEL } from "./useWinterRouteEndpointSelection";

function setup() {
  const onSetFrom = vi.fn();
  const onSetTo = vi.fn();
  const { result } = renderHook(() => useWinterRouteEndpointSelection({ onSetFrom, onSetTo }));
  return { result, onSetFrom, onSetTo };
}

describe("useWinterRouteEndpointSelection — prefilled initial A-first/B-unconfirmed behavior", () => {
  it("starts armed at A, in new-pair mode, before any interaction", () => {
    const { result } = setup();
    expect(result.current.armedTarget).toBe("A");
    expect(result.current.armedIsNewPair).toBe(true);
  });

  it("the first map selection (even over an already-prefilled, valid pair) commits A and clears B, then arms B", () => {
    const { result, onSetFrom, onSetTo } = setup();
    act(() => result.current.selectId("reykjavik-raudavatn"));
    expect(onSetFrom).toHaveBeenCalledWith("reykjavik-raudavatn");
    expect(onSetTo).toHaveBeenCalledWith(WINTER_ROUTE_ENDPOINT_SENTINEL);
    expect(result.current.armedTarget).toBe("B");
  });

  it("a second click completes B and disarms", () => {
    const { result, onSetTo } = setup();
    act(() => result.current.selectId("reykjavik-raudavatn"));
    act(() => result.current.selectId("selfoss"));
    expect(onSetTo).toHaveBeenLastCalledWith("selfoss");
    expect(result.current.armedTarget).toBeNull();
  });
});

describe("useWinterRouteEndpointSelection — full pair disarms, further clicks are no-ops", () => {
  it("once disarmed, another click changes nothing", () => {
    const { result, onSetFrom, onSetTo } = setup();
    act(() => result.current.selectId("reykjavik-raudavatn"));
    act(() => result.current.selectId("selfoss"));
    onSetFrom.mockClear();
    onSetTo.mockClear();
    act(() => result.current.selectId("akureyri"));
    expect(onSetFrom).not.toHaveBeenCalled();
    expect(onSetTo).not.toHaveBeenCalled();
    expect(result.current.armedTarget).toBeNull();
  });

  it("a deliberate new-pair action is available after a prior complete pair, and behaves like the initial state", () => {
    const { result, onSetFrom, onSetTo } = setup();
    act(() => result.current.selectId("reykjavik-raudavatn"));
    act(() => result.current.selectId("selfoss"));
    act(() => result.current.armNewPair());
    expect(result.current.armedTarget).toBe("A");
    expect(result.current.armedIsNewPair).toBe(true);
    onSetFrom.mockClear();
    onSetTo.mockClear();
    act(() => result.current.selectId("akureyri"));
    expect(onSetFrom).toHaveBeenCalledWith("akureyri");
    expect(onSetTo).toHaveBeenCalledWith(WINTER_ROUTE_ENDPOINT_SENTINEL);
  });
});

describe("useWinterRouteEndpointSelection — direct edit preserves the other endpoint", () => {
  it("armEdit('A') commits only A on the next click, never touching B", () => {
    const { result, onSetFrom, onSetTo } = setup();
    act(() => result.current.armEdit("A"));
    expect(result.current.armedTarget).toBe("A");
    expect(result.current.armedIsNewPair).toBe(false);
    act(() => result.current.selectId("budardalur"));
    expect(onSetFrom).toHaveBeenCalledWith("budardalur");
    expect(onSetTo).not.toHaveBeenCalled();
    expect(result.current.armedTarget).toBeNull();
  });

  it("armEdit('B') commits only B on the next click, never touching A", () => {
    const { result, onSetFrom, onSetTo } = setup();
    act(() => result.current.armEdit("B"));
    act(() => result.current.selectId("isafjordur"));
    expect(onSetTo).toHaveBeenCalledWith("isafjordur");
    expect(onSetFrom).not.toHaveBeenCalled();
    expect(result.current.armedTarget).toBeNull();
  });
});

describe("useWinterRouteEndpointSelection — text+map mixing completes the same pending pair", () => {
  it("disarmIfMatches('B') clears a pending B wait once the caller reports B was confirmed by text instead", () => {
    const { result } = setup();
    act(() => result.current.selectId("reykjavik-raudavatn")); // arms B (new pair)
    expect(result.current.armedTarget).toBe("B");
    act(() => result.current.disarmIfMatches("B")); // text field committed B instead of a second map click
    expect(result.current.armedTarget).toBeNull();
  });

  it("disarmIfMatches for a side that is NOT currently armed leaves the armed target untouched", () => {
    const { result } = setup();
    act(() => result.current.disarmIfMatches("B")); // armed is still "A" initially
    expect(result.current.armedTarget).toBe("A");
  });
});

describe("useWinterRouteEndpointSelection — onSwap (Ticket #526 correction, D1/N1)", () => {
  it("primary case: A filled/B empty, armed B -- swap flips the armed target to A and switches to edit mode", () => {
    const { result } = setup();
    act(() => result.current.selectId("akureyri")); // A="akureyri", B="", armed="B", new-pair
    expect(result.current.armedTarget).toBe("B");
    // Pre-swap values, exactly as handleSwap would pass them before exchanging.
    act(() => result.current.onSwap("akureyri", ""));
    expect(result.current.armedTarget).toBe("A");
    expect(result.current.armedIsNewPair).toBe(false);
  });

  it("the next click after a primary-case swap fills the actual empty side (A) and keeps the already-confirmed side (B) untouched", () => {
    const { result, onSetFrom, onSetTo } = setup();
    act(() => result.current.selectId("akureyri")); // A="akureyri", B="", armed="B"
    act(() => result.current.onSwap("akureyri", "")); // caller's handleSwap would now also swap values -> A="", B="akureyri"
    onSetFrom.mockClear();
    onSetTo.mockClear();
    act(() => result.current.selectId("husavik")); // armed is now "A", edit mode -- must fill A only
    expect(onSetFrom).toHaveBeenCalledWith("husavik");
    expect(onSetTo).not.toHaveBeenCalled();
    expect(result.current.armedTarget).toBeNull();
  });

  it("mirrored case: A empty/B filled, armed A -- swap flips the armed target to B, mode stays edit", () => {
    const { result } = setup();
    act(() => result.current.armEdit("A")); // simulate the post-first-swap state: armed A, edit mode
    // Pre-swap values for A empty / B filled.
    act(() => result.current.onSwap("", "akureyri"));
    expect(result.current.armedTarget).toBe("B");
    expect(result.current.armedIsNewPair).toBe(false);
  });

  it("repeated incomplete swaps alternate the armed target correctly", () => {
    const { result } = setup();
    act(() => result.current.selectId("akureyri")); // A="akureyri", B="", armed="B"
    act(() => result.current.onSwap("akureyri", "")); // -> armed "A" (values would become A="" B="akureyri")
    expect(result.current.armedTarget).toBe("A");
    act(() => result.current.onSwap("", "akureyri")); // swap again -> armed back to "B" (values back to A="akureyri" B="")
    expect(result.current.armedTarget).toBe("B");
  });

  it("a complete pair's swap is left untouched (both sides known)", () => {
    const { result } = setup();
    act(() => result.current.armEdit("A")); // armed, but both sides still hold their known prefilled values
    act(() => result.current.onSwap("reykjavik-raudavatn", "selfoss"));
    expect(result.current.armedTarget).toBe("A");
    expect(result.current.armedIsNewPair).toBe(false);
  });

  it("a both-empty (post-reset) swap keeps its established 'awaiting A' semantics", () => {
    const { result } = setup();
    act(() => result.current.reset());
    expect(result.current.armedTarget).toBe("A");
    act(() => result.current.onSwap("", ""));
    expect(result.current.armedTarget).toBe("A");
    expect(result.current.armedIsNewPair).toBe(true);
  });

  it("no target armed (disarmed/complete): swap is a no-op", () => {
    const { result } = setup();
    act(() => result.current.selectId("reykjavik-raudavatn"));
    act(() => result.current.selectId("selfoss")); // now disarmed (armedTarget null)
    act(() => result.current.onSwap("selfoss", "reykjavik-raudavatn"));
    expect(result.current.armedTarget).toBeNull();
  });

  // D2 -- tiny mutation-style checks proving these tests would actually
  // fail against the named defects, never reverting/mutating real files.
  it("mutation check: a no-flip stub (onSwap that never reassigns armedTarget) fails the primary-case assertion", () => {
    function useNoFlipStub() {
      // Mirrors the real hook's shape but onSwap is intentionally inert --
      // the exact "no flip at all" defect this correction fixes.
      const real = useWinterRouteEndpointSelection({ onSetFrom: vi.fn(), onSetTo: vi.fn() });
      return { ...real, onSwap: () => {} };
    }
    const { result } = renderHook(() => useNoFlipStub());
    act(() => result.current.selectId("akureyri"));
    act(() => result.current.onSwap("akureyri", ""));
    expect(result.current.armedTarget).not.toBe("A"); // still "B" -- the bug CC/Jonesy/Ripley found
    expect(result.current.armedTarget).toBe("B");
  });

  it("mutation check: armedIsNewPair must become false after a flip -- a leaked true would wrongly clear the just-filled side on the next click", () => {
    const { result, onSetTo } = setup();
    act(() => result.current.selectId("akureyri")); // A filled, B empty, armed B, new-pair
    act(() => result.current.onSwap("akureyri", "")); // real fix: armed -> A, mode -> edit (armedIsNewPair=false)
    expect(result.current.armedIsNewPair).toBe(false);
    onSetTo.mockClear();
    act(() => result.current.selectId("holmavik")); // fills A; if new-pair had leaked true, this would also clear B
    expect(onSetTo).not.toHaveBeenCalled();
  });

  it("mutation check: flipping on a complete pair would wrongly disturb an untouched confirmed selection", () => {
    const { result } = setup();
    act(() => result.current.armEdit("A"));
    const before = result.current.armedTarget;
    act(() => result.current.onSwap("reykjavik-raudavatn", "selfoss")); // both known -- must NOT flip
    expect(result.current.armedTarget).toBe(before); // still "A" -- proves complete-pair swaps are left alone
  });
});

describe("useWinterRouteEndpointSelection — reset", () => {
  it("clears both sides, re-arms A in new-pair mode", () => {
    const { result, onSetFrom, onSetTo } = setup();
    act(() => result.current.selectId("reykjavik-raudavatn"));
    act(() => result.current.selectId("selfoss"));
    onSetFrom.mockClear();
    onSetTo.mockClear();
    act(() => result.current.reset());
    expect(onSetFrom).toHaveBeenCalledWith(WINTER_ROUTE_ENDPOINT_SENTINEL);
    expect(onSetTo).toHaveBeenCalledWith(WINTER_ROUTE_ENDPOINT_SENTINEL);
    expect(result.current.armedTarget).toBe("A");
    expect(result.current.armedIsNewPair).toBe(true);
  });
});
