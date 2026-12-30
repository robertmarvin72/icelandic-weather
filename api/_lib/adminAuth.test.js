// @vitest-environment node
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import crypto from "crypto";

const sqlState = { calls: [], responses: [], idx: 0, throwAt: null };

vi.mock("postgres", () => ({
  default: () => {
    const fn = async (strings, ...values) => {
      const call = { text: strings.join("?"), values };
      sqlState.calls.push(call);
      const i = sqlState.idx;
      sqlState.idx += 1;
      if (sqlState.throwAt === i) {
        throw sqlState.throwErr || new Error("db error");
      }
      return sqlState.responses[i] ?? [];
    };
    fn.json = (v) => v;
    return fn;
  },
}));

vi.mock("./getMe.js", () => ({ getMeFromRequest: vi.fn() }));

import { getMeFromRequest } from "./getMe.js";
import {
  isAllowedAdminOrigin,
  verifyAdminPassword,
  verifyAdminRequest,
  setAdminProofCookie,
  clearAdminProofCookie,
  adminProofClearCookieString,
  revokeAdminProofByProofToken,
  revokeAdminProofsForSessionToken,
  isSchemaNotAppliedError,
  ADMIN_PROOF_COOKIE,
} from "./adminAuth.js";

const ADMIN_EMAIL = "admin@example.com";
const SESSION_TOKEN = "raw_session_token";
const sha256 = (v) => crypto.createHash("sha256").update(String(v)).digest("hex");

function schemaErr() {
  return Object.assign(new Error("relation does not exist"), { code: "42P01" });
}

function makeReq({ cookie, headers = {} } = {}) {
  return { method: "POST", headers: { cookie, ...headers } };
}

const ORIGINAL_ENV = { ...process.env };

beforeEach(() => {
  sqlState.calls = [];
  sqlState.responses = [];
  sqlState.idx = 0;
  sqlState.throwAt = null;
  sqlState.throwErr = null;
  getMeFromRequest.mockReset();
  process.env.ADMIN_EMAILS = ADMIN_EMAIL;
  process.env.ADMIN_ACCESS_PASSWORD = "a-strong-admin-secret-16plus";
  delete process.env.ADMIN_ACCESS_VERSION;
  delete process.env.ALLOWED_ORIGINS;
  delete process.env.VERCEL_ENV;
  delete process.env.NODE_ENV;
});

afterEach(() => {
  process.env = { ...ORIGINAL_ENV };
});

// ── isAllowedAdminOrigin (S6) ────────────────────────────────────────────────

describe("isAllowedAdminOrigin", () => {
  function req({ origin, host = "campcast.is", contentType = "application/json", method = "POST", forwardedProto } = {}) {
    const headers = { host, "content-type": contentType };
    if (origin !== undefined) headers.origin = origin;
    if (forwardedProto !== undefined) headers["x-forwarded-proto"] = forwardedProto;
    return { method, headers };
  }

  it("accepts an exact same-origin POST+JSON request", () => {
    expect(isAllowedAdminOrigin(req({ origin: "https://campcast.is", forwardedProto: "https" }))).toBe(true);
  });

  it("rejects a missing Origin header", () => {
    expect(isAllowedAdminOrigin(req({ origin: undefined, forwardedProto: "https" }))).toBe(false);
  });

  it('rejects a literal "null" Origin header', () => {
    expect(isAllowedAdminOrigin(req({ origin: "null", forwardedProto: "https" }))).toBe(false);
  });

  it("rejects a sibling-subdomain origin", () => {
    expect(
      isAllowedAdminOrigin(req({ origin: "https://evil.campcast.is", forwardedProto: "https" }))
    ).toBe(false);
  });

  it("rejects a suffix-lookalike domain", () => {
    expect(
      isAllowedAdminOrigin(req({ origin: "https://evil-campcast.is", forwardedProto: "https" }))
    ).toBe(false);
  });

  it("rejects a wrong-scheme origin", () => {
    expect(isAllowedAdminOrigin(req({ origin: "http://campcast.is", forwardedProto: "https" }))).toBe(false);
  });

  it("rejects a non-POST method", () => {
    expect(
      isAllowedAdminOrigin(req({ origin: "https://campcast.is", method: "GET", forwardedProto: "https" }))
    ).toBe(false);
  });

  it("rejects a non-JSON content-type", () => {
    expect(
      isAllowedAdminOrigin(
        req({ origin: "https://campcast.is", contentType: "text/plain", forwardedProto: "https" })
      )
    ).toBe(false);
  });

  it("accepts an origin that exactly matches a configured ALLOWED_ORIGINS entry", () => {
    process.env.ALLOWED_ORIGINS = "https://campcast.is,https://eltumvedrid.is";
    expect(
      isAllowedAdminOrigin(req({ origin: "https://eltumvedrid.is", host: "campcast.is", forwardedProto: "https" }))
    ).toBe(true);
  });

  it("never uses substring/suffix matching — a non-member origin is always rejected even if ALLOWED_ORIGINS is set", () => {
    process.env.ALLOWED_ORIGINS = "https://campcast.is";
    expect(
      isAllowedAdminOrigin(req({ origin: "https://notcampcast.is", host: "campcast.is", forwardedProto: "https" }))
    ).toBe(false);
  });

  // Local-dev carve-out: vite.config.js proxies /api/* to vercel dev on a
  // DIFFERENT localhost port with changeOrigin:true, which rewrites Host
  // but not the browser's real Origin header — found via a real local
  // repro (Vite on :5173, vercel dev on :3000) where every admin-verify
  // request was silently rejected.
  it("accepts a localhost Origin on a different port than Host, outside production (Vite dev proxy)", () => {
    expect(
      isAllowedAdminOrigin(
        req({ origin: "http://localhost:5173", host: "localhost:3000", forwardedProto: undefined })
      )
    ).toBe(true);
  });

  it("accepts a 127.0.0.1 Origin on a different port than a localhost Host, outside production", () => {
    expect(
      isAllowedAdminOrigin(
        req({ origin: "http://127.0.0.1:5173", host: "localhost:3000", forwardedProto: undefined })
      )
    ).toBe(true);
  });

  it("still rejects a real cross-origin attacker even when Host is localhost (dev carve-out is Origin-scoped, not Host-scoped)", () => {
    expect(
      isAllowedAdminOrigin(
        req({ origin: "https://evil.example", host: "localhost:3000", forwardedProto: undefined })
      )
    ).toBe(false);
  });

  it("rejects a 127-prefix lookalike in the development carve-out", () => {
    expect(isAllowedAdminOrigin(req({
      origin: "http://127.evil.com:5173", host: "localhost:3000", forwardedProto: undefined,
    }))).toBe(false);
  });

  it("does NOT apply the localhost carve-out in production, even with a localhost-shaped Origin/Host pair", () => {
    process.env.NODE_ENV = "production";
    expect(
      isAllowedAdminOrigin(
        req({ origin: "http://localhost:5173", host: "localhost:3000", forwardedProto: undefined })
      )
    ).toBe(false);
  });
});

// ── verifyAdminPassword (S4/S5/S7) ──────────────────────────────────────────

describe("verifyAdminPassword", () => {
  it("returns generic verification_failed with no session, and makes no sql calls", async () => {
    getMeFromRequest.mockResolvedValue(null);
    const result = await verifyAdminPassword(makeReq({}), "whatever");
    expect(result).toEqual({ ok: false, code: "verification_failed" });
    expect(sqlState.calls).toHaveLength(0);
  });

  it("returns the SAME generic verification_failed for a non-admin email, with NO throttle row written and NO secret comparison", async () => {
    getMeFromRequest.mockResolvedValue({ user: { id: "u1", email: "not-admin@example.com" } });
    const result = await verifyAdminPassword(
      makeReq({ cookie: `cc_session=${SESSION_TOKEN}` }),
      "a-strong-admin-secret-16plus" // even the CORRECT secret must not matter
    );
    expect(result).toEqual({ ok: false, code: "verification_failed" });
    expect(sqlState.calls).toHaveLength(0);
  });

  it("fails closed with admin_unavailable when ADMIN_ACCESS_PASSWORD is missing", async () => {
    delete process.env.ADMIN_ACCESS_PASSWORD;
    getMeFromRequest.mockResolvedValue({ user: { id: "u1", email: ADMIN_EMAIL } });
    const result = await verifyAdminPassword(makeReq({ cookie: `cc_session=${SESSION_TOKEN}` }), "x");
    expect(result).toEqual({ ok: false, code: "admin_unavailable" });
  });

  it("fails closed with admin_unavailable when ADMIN_ACCESS_PASSWORD is shorter than 16 characters", async () => {
    process.env.ADMIN_ACCESS_PASSWORD = "short";
    getMeFromRequest.mockResolvedValue({ user: { id: "u1", email: ADMIN_EMAIL } });
    const result = await verifyAdminPassword(makeReq({ cookie: `cc_session=${SESSION_TOKEN}` }), "x");
    expect(result).toEqual({ ok: false, code: "admin_unavailable" });
  });

  it("rejects a wrong secret from an allowlisted account with the generic failure (same shape as non-admin)", async () => {
    getMeFromRequest.mockResolvedValue({ user: { id: "u1", email: ADMIN_EMAIL } });
    sqlState.responses = [[{ attempt_count: 1 }]];
    const result = await verifyAdminPassword(makeReq({ cookie: `cc_session=${SESSION_TOKEN}` }), "wrong-secret");
    expect(result).toEqual({ ok: false, code: "verification_failed" });
  });

  it("succeeds with the correct secret: resets throttle, inserts a proof row, returns a token", async () => {
    getMeFromRequest.mockResolvedValue({ user: { id: "u1", email: ADMIN_EMAIL } });
    sqlState.responses = [[{ attempt_count: 1 }], [], []];

    const result = await verifyAdminPassword(
      makeReq({ cookie: `cc_session=${SESSION_TOKEN}` }),
      "a-strong-admin-secret-16plus"
    );

    expect(result.ok).toBe(true);
    expect(typeof result.token).toBe("string");
    expect(result.token.length).toBeGreaterThanOrEqual(32);

    // call 0: throttle reserve, call 1: throttle reset, call 2: proof insert
    expect(sqlState.calls).toHaveLength(3);
    expect(sqlState.calls[2].text).toContain("insert into admin_proof");
    expect(sqlState.calls[2].values).toContain(sha256(result.token));
    expect(sqlState.calls[2].values).toContain(sha256(SESSION_TOKEN));
    expect(sqlState.calls[2].values).toContain("u1");
    expect(sqlState.calls[2].values).toContain("1"); // default credential version
  });

  it("uses ADMIN_ACCESS_VERSION as the stored credential_version when set", async () => {
    process.env.ADMIN_ACCESS_VERSION = "7";
    getMeFromRequest.mockResolvedValue({ user: { id: "u1", email: ADMIN_EMAIL } });
    sqlState.responses = [[{ attempt_count: 1 }], [], []];

    await verifyAdminPassword(makeReq({ cookie: `cc_session=${SESSION_TOKEN}` }), "a-strong-admin-secret-16plus");

    expect(sqlState.calls[2].values).toContain("7");
  });

  it("returns 'throttled' once the reserved attempt count exceeds the max, even with the CORRECT secret, and never compares the secret", async () => {
    getMeFromRequest.mockResolvedValue({ user: { id: "u1", email: ADMIN_EMAIL } });
    sqlState.responses = [[{ attempt_count: 9 }]];

    const result = await verifyAdminPassword(
      makeReq({ cookie: `cc_session=${SESSION_TOKEN}` }),
      "a-strong-admin-secret-16plus"
    );

    expect(result).toEqual({ ok: false, code: "throttled" });
    // Only the throttle-reserve call happened — no reset, no proof insert.
    expect(sqlState.calls).toHaveLength(1);
  });

  it("fails closed with admin_unavailable when the throttle table is missing (42P01)", async () => {
    getMeFromRequest.mockResolvedValue({ user: { id: "u1", email: ADMIN_EMAIL } });
    sqlState.throwAt = 0;
    sqlState.throwErr = schemaErr();

    const result = await verifyAdminPassword(
      makeReq({ cookie: `cc_session=${SESSION_TOKEN}` }),
      "a-strong-admin-secret-16plus"
    );
    expect(result).toEqual({ ok: false, code: "admin_unavailable" });
  });

  it("fails closed with admin_unavailable when the proof insert fails (42P01)", async () => {
    getMeFromRequest.mockResolvedValue({ user: { id: "u1", email: ADMIN_EMAIL } });
    sqlState.responses = [[{ attempt_count: 1 }], []];
    sqlState.throwAt = 2;
    sqlState.throwErr = schemaErr();

    const result = await verifyAdminPassword(
      makeReq({ cookie: `cc_session=${SESSION_TOKEN}` }),
      "a-strong-admin-secret-16plus"
    );
    expect(result).toEqual({ ok: false, code: "admin_unavailable" });
  });
});

// ── verifyAdminRequest (S2) ──────────────────────────────────────────────────

describe("verifyAdminRequest", () => {
  const PROOF_TOKEN = "raw_proof_token";

  function reqWithCookies({ proof = PROOF_TOKEN, session = SESSION_TOKEN } = {}) {
    const parts = [];
    if (proof !== null) parts.push(`${ADMIN_PROOF_COOKIE}=${proof}`);
    if (session !== null) parts.push(`cc_session=${session}`);
    return { headers: { cookie: parts.join("; ") } };
  }

  it("is unverified with no proof cookie, and makes no sql call", async () => {
    const result = await verifyAdminRequest(reqWithCookies({ proof: null }));
    expect(result).toEqual({ verified: false });
    expect(sqlState.calls).toHaveLength(0);
  });

  it("is unverified with no session cookie", async () => {
    const result = await verifyAdminRequest(reqWithCookies({ session: null }));
    expect(result).toEqual({ verified: false });
    expect(sqlState.calls).toHaveLength(0);
  });

  it("is unverified when the join returns no row", async () => {
    sqlState.responses = [[]];
    const result = await verifyAdminRequest(reqWithCookies());
    expect(result).toEqual({ verified: false });
  });

  it("verifies a matching row for an allowlisted email with the current credential version", async () => {
    sqlState.responses = [[{ user_id: "u1", credential_version: "1", email: ADMIN_EMAIL }]];
    const result = await verifyAdminRequest(reqWithCookies());
    expect(result).toEqual({ verified: true, me: { user: { id: "u1", email: ADMIN_EMAIL } } });
  });

  it("rejects a credential_version mismatch (rotation invalidation)", async () => {
    process.env.ADMIN_ACCESS_VERSION = "2";
    sqlState.responses = [[{ user_id: "u1", credential_version: "1", email: ADMIN_EMAIL }]];
    const result = await verifyAdminRequest(reqWithCookies());
    expect(result).toEqual({ verified: false });
  });

  it("rejects when the row's email is no longer in ADMIN_EMAILS (checked fresh, never cached)", async () => {
    sqlState.responses = [[{ user_id: "u1", credential_version: "1", email: "former-admin@example.com" }]];
    const result = await verifyAdminRequest(reqWithCookies());
    expect(result).toEqual({ verified: false });
  });

  it("fails closed (not throw) when the schema is missing", async () => {
    sqlState.throwAt = 0;
    sqlState.throwErr = schemaErr();
    const result = await verifyAdminRequest(reqWithCookies());
    expect(result).toEqual({ verified: false });
  });

  it("the single join query re-checks BOTH the proof and the exact session are not revoked/expired (mutation proof)", async () => {
    sqlState.responses = [[{ user_id: "u1", credential_version: "1", email: ADMIN_EMAIL }]];
    await verifyAdminRequest(reqWithCookies());

    const text = sqlState.calls[0].text;
    expect(text).toMatch(/ap\.revoked_at is null/);
    expect(text).toMatch(/ap\.expires_at > now\(\)/);
    expect(text).toMatch(/s\.revoked_at is null/);
    expect(text).toMatch(/s\.expires_at > now\(\)/);
    expect(sqlState.calls[0].values).toContain(sha256(PROOF_TOKEN));
    expect(sqlState.calls[0].values).toContain(sha256(SESSION_TOKEN));
    expect(sqlState.calls[0].values).not.toContain(PROOF_TOKEN);
    expect(sqlState.calls[0].values).not.toContain(SESSION_TOKEN);
  });
});

// ── Cookie helpers (S3) ──────────────────────────────────────────────────────

describe("admin-proof cookie", () => {
  function captureRes() {
    const res = { headers: {}, setHeader: vi.fn((n, v) => (res.headers[n] = v)) };
    return res;
  }

  it("setAdminProofCookie sets HttpOnly, SameSite=Strict, no Domain, Secure for a real host", () => {
    const res = captureRes();
    setAdminProofCookie(res, "sometoken", "campcast.is");
    const value = res.headers["Set-Cookie"];
    expect(value).toContain("HttpOnly");
    expect(value).toContain("SameSite=Strict");
    expect(value).toContain("Secure");
    expect(value).not.toContain("Domain=");
    expect(value).toContain("Path=/");
    expect(value).toContain(`Max-Age=${60 * 60}`);
    expect(value.startsWith(`${ADMIN_PROOF_COOKIE}=sometoken`)).toBe(true);
  });

  it("setAdminProofCookie omits Secure on localhost", () => {
    const res = captureRes();
    setAdminProofCookie(res, "sometoken", "localhost:5173");
    expect(res.headers["Set-Cookie"]).not.toContain("Secure");
  });

  it("clearAdminProofCookie expires with Max-Age=0 and the same attributes", () => {
    const res = captureRes();
    clearAdminProofCookie(res, "campcast.is");
    const value = res.headers["Set-Cookie"];
    expect(value).toContain("Max-Age=0");
    expect(value).toContain("HttpOnly");
    expect(value).toContain("SameSite=Strict");
    expect(value).not.toContain("Domain=");
    expect(value.startsWith(`${ADMIN_PROOF_COOKIE}=;`)).toBe(true);
  });

  it("adminProofClearCookieString is a pure string builder matching clearAdminProofCookie's own value", () => {
    const res = captureRes();
    clearAdminProofCookie(res, "campcast.is");
    expect(adminProofClearCookieString("campcast.is")).toBe(res.headers["Set-Cookie"]);
  });
});

// ── Revocation (S2/S3) ───────────────────────────────────────────────────────

describe("revocation helpers", () => {
  it("revokeAdminProofByProofToken does nothing (no sql call) with no proof cookie", async () => {
    await revokeAdminProofByProofToken({ headers: { cookie: "" } });
    expect(sqlState.calls).toHaveLength(0);
  });

  it("revokeAdminProofByProofToken revokes by the hashed proof token", async () => {
    sqlState.responses = [[]];
    await revokeAdminProofByProofToken({ headers: { cookie: `${ADMIN_PROOF_COOKIE}=rawproof` } });
    expect(sqlState.calls).toHaveLength(1);
    expect(sqlState.calls[0].text).toContain("update admin_proof");
    expect(sqlState.calls[0].values).toContain(sha256("rawproof"));
  });

  it("revokeAdminProofByProofToken swallows a schema-missing error instead of throwing", async () => {
    sqlState.throwAt = 0;
    sqlState.throwErr = schemaErr();
    await expect(
      revokeAdminProofByProofToken({ headers: { cookie: `${ADMIN_PROOF_COOKIE}=rawproof` } })
    ).resolves.toBeUndefined();
  });

  it("revokeAdminProofsForSessionToken does nothing with no token", async () => {
    await revokeAdminProofsForSessionToken(null);
    expect(sqlState.calls).toHaveLength(0);
  });

  it("revokeAdminProofsForSessionToken revokes every proof bound to the hashed session token", async () => {
    sqlState.responses = [[]];
    await revokeAdminProofsForSessionToken(SESSION_TOKEN);
    expect(sqlState.calls).toHaveLength(1);
    expect(sqlState.calls[0].text).toContain("update admin_proof");
    expect(sqlState.calls[0].values).toContain(sha256(SESSION_TOKEN));
  });

  it("revokeAdminProofsForSessionToken swallows a schema-missing error instead of throwing", async () => {
    sqlState.throwAt = 0;
    sqlState.throwErr = schemaErr();
    await expect(revokeAdminProofsForSessionToken(SESSION_TOKEN)).resolves.toBeUndefined();
  });
});

describe("isSchemaNotAppliedError", () => {
  it("recognizes 42P01 and rejects everything else", () => {
    expect(isSchemaNotAppliedError(schemaErr())).toBe(true);
    expect(isSchemaNotAppliedError(new Error("x"))).toBe(false);
    expect(isSchemaNotAppliedError(Object.assign(new Error("x"), { code: "57P01" }))).toBe(false);
    expect(isSchemaNotAppliedError(null)).toBe(false);
  });
});
