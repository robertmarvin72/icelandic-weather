// @vitest-environment node
// Ticket #433 — api/me.js handler: cache headers on every branch, the
// anonymous/whitelist response shape, and that getMeFromRequest's own
// entitlements object passes through unchanged for a logged-in user.
import { describe, it, expect, vi } from "vitest";

const getMeMock = vi.fn();
vi.mock("./_lib/getMe.js", () => ({ getMeFromRequest: (...args) => getMeMock(...args) }));

import handler from "./me.js";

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

describe("api/me.js — cache headers on every branch", () => {
  it("GET, anonymous (no session): private, no-store + Vary: Cookie", async () => {
    getMeMock.mockResolvedValueOnce(null);
    const res = makeRes();
    await handler({ method: "GET", headers: {} }, res);
    expect(res.headers["Cache-Control"]).toBe("private, no-store");
    expect(res.headers["Vary"]).toBe("Cookie");
  });

  it("GET, logged in: same headers", async () => {
    getMeMock.mockResolvedValueOnce({
      user: { id: "u1", email: "a@b.com" },
      subscription: null,
      entitlements: { pro: true, proUntil: null, paid: true, manual: false, manualUntil: null, accessSource: "paid" },
    });
    const res = makeRes();
    await handler({ method: "GET", headers: {} }, res);
    expect(res.headers["Cache-Control"]).toBe("private, no-store");
    expect(res.headers["Vary"]).toBe("Cookie");
  });

  it("non-GET (405): same headers", async () => {
    const res = makeRes();
    await handler({ method: "POST", headers: {} }, res);
    expect(res.statusCode).toBe(405);
    expect(res.headers["Cache-Control"]).toBe("private, no-store");
    expect(res.headers["Vary"]).toBe("Cookie");
  });

  it("error branch (getMeFromRequest throws, 500): same headers", async () => {
    getMeMock.mockRejectedValueOnce(new Error("db down"));
    const res = makeRes();
    await handler({ method: "GET", headers: {} }, res);
    expect(res.statusCode).toBe(500);
    expect(res.headers["Cache-Control"]).toBe("private, no-store");
    expect(res.headers["Vary"]).toBe("Cookie");
  });
});

describe("api/me.js — response shape", () => {
  it("anonymous: stable whitelist shape including the new #433 fields, all falsy/null", async () => {
    getMeMock.mockResolvedValueOnce(null);
    const res = makeRes();
    await handler({ method: "GET", headers: {} }, res);
    expect(res.body).toEqual({
      ok: true,
      user: null,
      subscription: null,
      entitlements: {
        pro: false,
        proUntil: null,
        paid: false,
        manual: false,
        manualUntil: null,
        accessSource: "free",
      },
    });
  });

  it("logged in: entitlements pass through getMeFromRequest's own object unchanged (never recomputed or trimmed here)", async () => {
    const entitlements = {
      pro: true,
      proUntil: "2027-01-01T00:00:00Z",
      paid: false,
      manual: true,
      manualUntil: "2027-01-01T00:00:00Z",
      accessSource: "manual",
    };
    getMeMock.mockResolvedValueOnce({ user: { id: "u1", email: "a@b.com" }, subscription: null, entitlements });
    const res = makeRes();
    await handler({ method: "GET", headers: {} }, res);
    expect(res.body.entitlements).toEqual(entitlements);
    expect(res.body.ok).toBe(true);
  });
});
