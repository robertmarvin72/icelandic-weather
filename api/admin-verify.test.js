// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("./_lib/adminAuth.js", () => ({
  isAllowedAdminOrigin: vi.fn(() => true),
  verifyAdminPassword: vi.fn(),
  setAdminProofCookie: vi.fn(),
  clearAdminProofCookie: vi.fn(),
  revokeAdminProofByProofToken: vi.fn(async () => {}),
}));

import {
  isAllowedAdminOrigin,
  verifyAdminPassword,
  setAdminProofCookie,
  clearAdminProofCookie,
  revokeAdminProofByProofToken,
} from "./_lib/adminAuth.js";
import handler from "./admin-verify.js";

function makeReq(body, { method = "POST", headers = {} } = {}) {
  return { method, body, headers };
}

function makeRes() {
  return {
    statusCode: 200,
    body: null,
    headers: {},
    setHeader(name, value) {
      this.headers[name] = value;
      return this;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  isAllowedAdminOrigin.mockReturnValue(true);
});

it("rejects non-POST with 405", async () => {
  const res = makeRes();
  await handler(makeReq(null, { method: "GET" }), res);
  expect(res.statusCode).toBe(405);
});

it("rejects a failed origin/CSRF check with 403 before any password check", async () => {
  isAllowedAdminOrigin.mockReturnValue(false);
  const res = makeRes();
  await handler(makeReq({ action: "verify", password: "x" }), res);

  expect(res.statusCode).toBe(403);
  expect(res.body.error).toBe("admin_verification_required");
  expect(verifyAdminPassword).not.toHaveBeenCalled();
});

it("sets private, no-store on every response", async () => {
  verifyAdminPassword.mockResolvedValue({ ok: false, code: "verification_failed" });
  const res = makeRes();
  await handler(makeReq({ action: "verify", password: "x" }), res);
  expect(res.headers["Cache-Control"]).toBe("private, no-store");
});

it("rejects an unknown action with 400", async () => {
  const res = makeRes();
  await handler(makeReq({ action: "bogus" }), res);
  expect(res.statusCode).toBe(400);
});

describe("action=verify", () => {
  it("returns 403 with the generic code on a wrong secret / unverified session", async () => {
    verifyAdminPassword.mockResolvedValue({ ok: false, code: "verification_failed" });
    const res = makeRes();
    await handler(makeReq({ action: "verify", password: "wrong" }), res);

    expect(res.statusCode).toBe(403);
    expect(res.body).toEqual({ ok: false, error: "verification_failed" });
    expect(setAdminProofCookie).not.toHaveBeenCalled();
  });

  it("returns 429 when throttled, never 403", async () => {
    verifyAdminPassword.mockResolvedValue({ ok: false, code: "throttled" });
    const res = makeRes();
    await handler(makeReq({ action: "verify", password: "whatever" }), res);

    expect(res.statusCode).toBe(429);
    expect(res.body).toEqual({ ok: false, error: "throttled" });
  });

  it("returns 403 admin_unavailable when the secret/schema is not configured", async () => {
    verifyAdminPassword.mockResolvedValue({ ok: false, code: "admin_unavailable" });
    const res = makeRes();
    await handler(makeReq({ action: "verify", password: "whatever" }), res);

    expect(res.statusCode).toBe(403);
    expect(res.body).toEqual({ ok: false, error: "admin_unavailable" });
  });

  it("on success, sets the admin-proof cookie and returns ok", async () => {
    verifyAdminPassword.mockResolvedValue({ ok: true, token: "tok123" });
    const req = makeReq({ action: "verify", password: "correct" }, { headers: { host: "campcast.is" } });
    const res = makeRes();
    await handler(req, res);

    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({ ok: true });
    expect(setAdminProofCookie).toHaveBeenCalledWith(res, "tok123", "campcast.is");
  });
});

describe("action=lock", () => {
  it("revokes the current proof and clears the cookie", async () => {
    const req = makeReq({ action: "lock" }, { headers: { host: "campcast.is" } });
    const res = makeRes();
    await handler(req, res);

    expect(revokeAdminProofByProofToken).toHaveBeenCalledWith(req);
    expect(clearAdminProofCookie).toHaveBeenCalledWith(res, "campcast.is");
    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({ ok: true });
  });
});
