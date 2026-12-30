// @vitest-environment node
// Ticket #433 — api/campsites.js is UNCHANGED by this ticket. This test
// exists to actually demonstrate (not just assert from reading) that the
// existing resolver already serves the full list once getMeFromRequest's
// own entitlements.pro reflects EFFECTIVE pro (paid OR manual) — no new
// gating logic was added or is needed here.
import { describe, it, expect, vi } from "vitest";

const getMeMock = vi.fn();
vi.mock("./_lib/getMe.js", () => ({ getMeFromRequest: (...args) => getMeMock(...args) }));

vi.mock("fs/promises", () => ({
  default: {
    readFile: vi.fn(async (filePath) => {
      if (String(filePath).includes("full")) return JSON.stringify([{ id: "a" }, { id: "b" }]);
      return JSON.stringify([{ id: "a" }]);
    }),
  },
}));

import handler from "./campsites.js";

function makeRes() {
  const res = {
    statusCode: null,
    headers: {},
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
    setHeader(k, v) {
      this.headers[k] = v;
    },
  };
  return res;
}

describe("api/campsites.js — existing resolver already honors effective pro (paid OR manual), unchanged", () => {
  it("manual-only entitlements.pro=true -> full list, tier 'pro' (same as a paid user, no special-case needed)", async () => {
    getMeMock.mockResolvedValueOnce({
      user: { id: "u1" },
      subscription: null,
      entitlements: { pro: true, proUntil: "2027-01-01T00:00:00Z", paid: false, manual: true, manualUntil: "2027-01-01T00:00:00Z", accessSource: "manual" },
    });
    const res = makeRes();
    await handler({ method: "GET", headers: {} }, res);
    expect(res.body.tier).toBe("pro");
    expect(res.body.campsites).toHaveLength(2);
  });

  it("no manual grant, no paid access -> limited list, tier 'free', unchanged", async () => {
    getMeMock.mockResolvedValueOnce({
      user: { id: "u1" },
      subscription: null,
      entitlements: { pro: false, proUntil: null, paid: false, manual: false, manualUntil: null, accessSource: "free" },
    });
    const res = makeRes();
    await handler({ method: "GET", headers: {} }, res);
    expect(res.body.tier).toBe("free");
    expect(res.body.campsites).toHaveLength(1);
  });

  it("anonymous (null me) -> limited list, as before", async () => {
    getMeMock.mockResolvedValueOnce(null);
    const res = makeRes();
    await handler({ method: "GET", headers: {} }, res);
    expect(res.body.tier).toBe("free");
    expect(res.body.campsites).toHaveLength(1);
  });
});
