// @vitest-environment node
//
// Ticket #433, Step B — bounded user list + grant/revoke temporary Pro
// access inside the existing admin dispatcher. Reuses the REAL CLI
// validators/db-ops from scripts/proGrantLib.mjs (not mocked) to prove
// admin.js is actually wired to the same shared implementation, not a
// second diverging one.
import { describe, it, expect, vi, beforeEach } from "vitest";

const sqlQueue = { responses: [], idx: 0, calls: [], throwAt: null, throwErr: null };

vi.mock("postgres", () => ({
  default: () => {
    const fn = async (strings, ...values) => {
      sqlQueue.calls.push({ text: strings.join("?"), values });
      const i = sqlQueue.idx;
      sqlQueue.idx += 1;
      if (sqlQueue.throwAt === i) {
        throw sqlQueue.throwErr || new Error("db error");
      }
      const r = sqlQueue.responses[i] ?? [];
      return r;
    };
    fn.json = (v) => v;
    return fn;
  },
}));

vi.mock("./_lib/adminAuth.js", () => ({
  verifyAdminRequest: vi.fn(),
  isAllowedAdminOrigin: vi.fn(() => true),
}));
vi.mock("./_lib/buildBlogPrompt.js", () => ({ buildBlogPrompt: vi.fn(), BLOG_POST_TYPES: [] }));

import { verifyAdminRequest } from "./_lib/adminAuth.js";
import { verifiedAdminResult } from "./_lib/test/adminAuthTestHelpers.js";
import handler from "./admin.js";

const ADMIN_EMAIL = "admin@example.com";
const USER_ID = "11111111-1111-1111-1111-111111111111";
const FUTURE = "2060-01-01T00:00:00.000Z";

function makeReq(body) {
  return { method: "POST", body, headers: {} };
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
  sqlQueue.responses = [];
  sqlQueue.idx = 0;
  sqlQueue.calls = [];
  sqlQueue.throwAt = null;
  sqlQueue.throwErr = null;
  process.env.ADMIN_EMAILS = ADMIN_EMAIL;
  verifyAdminRequest.mockResolvedValue(verifiedAdminResult(ADMIN_EMAIL, "admin-user-id"));
});

describe("listUsers", () => {
  it("denies an unverified requester with zero DB writes", async () => {
    verifyAdminRequest.mockResolvedValue({ verified: false });
    const res = makeRes();
    await handler(makeReq({ action: "listUsers" }), res);

    expect(res.statusCode).toBe(403);
    expect(sqlQueue.calls).toHaveLength(0);
  });

  it("returns an empty list with no further queries when no users match", async () => {
    sqlQueue.responses = [[]];
    const res = makeRes();
    await handler(makeReq({ action: "listUsers" }), res);

    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({ ok: true, users: [] });
    expect(sqlQueue.calls).toHaveLength(1);
    expect(res.headers["Cache-Control"]).toBe("private, no-store");
  });

  it("derives Free/Paid/Temporary/Paid+Temporary via the shared accessStatus helper", async () => {
    sqlQueue.responses = [
      [
        { id: "u-free", email: "free@example.com", created_at: "2026-01-01" },
        { id: "u-paid", email: "paid@example.com", created_at: "2026-01-02" },
        { id: "u-manual", email: "manual@example.com", created_at: "2026-01-03" },
        { id: "u-mixed", email: "mixed@example.com", created_at: "2026-01-04" },
      ],
      [
        { user_id: "u-paid", status: "active", current_period_end: FUTURE },
        { user_id: "u-mixed", status: "active", current_period_end: FUTURE },
      ],
      [],
      [
        { user_id: "u-manual", expires_at: FUTURE, revoked_at: null },
        { user_id: "u-mixed", expires_at: FUTURE, revoked_at: null },
      ],
    ];

    const res = makeRes();
    await handler(makeReq({ action: "listUsers" }), res);

    expect(res.statusCode).toBe(200);
    const byId = Object.fromEntries(res.body.users.map((u) => [u.id, u]));
    expect(byId["u-free"].accessSource).toBe("free");
    expect(byId["u-paid"].accessSource).toBe("paid");
    expect(byId["u-manual"].accessSource).toBe("manual");
    expect(byId["u-mixed"].accessSource).toBe("paid_and_manual");
    // Never leaks raw grant fields beyond expiresAt/revokedAt.
    expect(Object.keys(byId["u-manual"].manualGrant).sort()).toEqual(["expiresAt", "revokedAt"]);
  });

  it("filters inactive passes before choosing the latest pass per user", async () => {
    // SQL must discard later refunded/inactive passes before ordering.
    // Synthetic results model that selection; assert its real SQL contract.
    sqlQueue.responses = [
      [{ id: "u-pass", email: "pass@example.com", created_at: "2026-01-01" }],
      [],
      [{ user_id: "u-pass", status: "active", access_end: FUTURE }],
      [],
    ];
    const res = makeRes();
    await handler(makeReq({ action: "listUsers" }), res);
    expect(res.statusCode).toBe(200);
    expect(res.body.users[0].accessSource).toBe("paid");
    expect(sqlQueue.calls[2].text).toMatch(/status\s*=\s*'active'/);
    expect(sqlQueue.calls[2].text).toMatch(/access_end\s*>\s*now\(\)/);
    expect(sqlQueue.calls[2].text).toMatch(/order by access_end desc/);
  });

  it("degrades gracefully (not 500) when the user_pro_grant table is missing", async () => {
    sqlQueue.responses = [
      [{ id: "u1", email: "a@example.com", created_at: "2026-01-01" }],
      [],
      [],
    ];
    // 4th call (manual grant lookup) throws a missing-table error.
    sqlQueue.throwAt = 3;
    sqlQueue.throwErr = Object.assign(new Error("relation does not exist"), { code: "42P01" });

    const res = makeRes();
    await handler(makeReq({ action: "listUsers" }), res);

    expect(res.statusCode).toBe(200); // not blocked by the missing manual table
    expect(res.body.users[0].manual).toBe(false);
    expect(res.body.users[0].accessSource).toBe("free");
  });

  it("treats a search term as a UUID when it looks like one, otherwise a trimmed/lowercased exact email", async () => {
    sqlQueue.responses = [[]];
    const res = makeRes();
    await handler(makeReq({ action: "listUsers", search: "  Admin@Example.com  " }), res);

    expect(res.statusCode).toBe(200);
    expect(sqlQueue.calls[0].text).toContain("lower(trim(email))");
    expect(sqlQueue.calls[0].values).toContain("admin@example.com");
  });

  it("treats an exact-UUID search term as an id lookup, not an email lookup", async () => {
    sqlQueue.responses = [[]];
    const res = makeRes();
    await handler(makeReq({ action: "listUsers", search: USER_ID }), res);

    expect(sqlQueue.calls[0].text).not.toContain("lower(trim(email))");
    expect(sqlQueue.calls[0].values).toContain(USER_ID);
  });
});

describe("grantUserPro", () => {
  it("denies an unverified requester with zero DB writes", async () => {
    verifyAdminRequest.mockResolvedValue({ verified: false });
    const res = makeRes();
    await handler(makeReq({ action: "grantUserPro", userId: USER_ID, expiresAt: FUTURE, reason: "r" }), res);

    expect(res.statusCode).toBe(403);
    expect(sqlQueue.calls).toHaveLength(0);
  });

  it("rejects an email in place of userId — never silently resolved", async () => {
    const res = makeRes();
    await handler(
      makeReq({ action: "grantUserPro", userId: "someone@example.com", expiresAt: FUTURE, reason: "r" }),
      res
    );

    expect(res.statusCode).toBe(400);
    expect(sqlQueue.calls).toHaveLength(0);
  });

  it("rejects an invalid (offset-less) expiry using the SAME CLI validator, before any DB call", async () => {
    const res = makeRes();
    await handler(
      makeReq({ action: "grantUserPro", userId: USER_ID, expiresAt: "2027-06-01T00:00:00", reason: "r" }),
      res
    );

    expect(res.statusCode).toBe(400);
    expect(res.body.error).toMatch(/explicit Z or numeric offset/);
    expect(sqlQueue.calls).toHaveLength(0);
  });

  it("rejects a past expiry", async () => {
    const res = makeRes();
    await handler(
      makeReq({ action: "grantUserPro", userId: USER_ID, expiresAt: "2020-01-01T00:00:00Z", reason: "r" }),
      res
    );

    expect(res.statusCode).toBe(400);
    expect(res.body.error).toMatch(/strictly in the future/);
  });

  it("rejects an empty reason", async () => {
    const res = makeRes();
    await handler(makeReq({ action: "grantUserPro", userId: USER_ID, expiresAt: FUTURE, reason: "  " }), res);

    expect(res.statusCode).toBe(400);
    expect(res.body.error).toMatch(/1-500 characters/);
  });

  it("404s when the target user id does not resolve", async () => {
    sqlQueue.responses = [[]]; // resolveUser's lookup-by-id finds nothing
    const res = makeRes();
    await handler(makeReq({ action: "grantUserPro", userId: USER_ID, expiresAt: FUTURE, reason: "r" }), res);

    expect(res.statusCode).toBe(404);
  });

  it("on success, writes granted_by as the VERIFIED session's email, never from the request body", async () => {
    sqlQueue.responses = [
      [{ id: USER_ID, email: "target@example.com", created_at: "2026-01-01" }], // resolveUser
      [{ user_id: USER_ID, expires_at: FUTURE, reason: "r", granted_by: ADMIN_EMAIL, revoked_at: null }], // applyGrant
    ];

    const res = makeRes();
    await handler(
      makeReq({
        action: "grantUserPro",
        userId: USER_ID,
        expiresAt: FUTURE,
        reason: "SVEF reviewer access",
        granted_by: "forged@example.com", // must be ignored
      }),
      res
    );

    expect(res.statusCode).toBe(200);
    expect(sqlQueue.calls[1].text).toContain("insert into user_pro_grant");
    expect(sqlQueue.calls[1].values).toContain(ADMIN_EMAIL);
    expect(sqlQueue.calls[1].values).not.toContain("forged@example.com");
  });
});

describe("revokeUserPro", () => {
  it("denies an unverified requester with zero DB writes", async () => {
    verifyAdminRequest.mockResolvedValue({ verified: false });
    const res = makeRes();
    await handler(makeReq({ action: "revokeUserPro", userId: USER_ID }), res);

    expect(res.statusCode).toBe(403);
    expect(sqlQueue.calls).toHaveLength(0);
  });

  it("rejects an email in place of userId", async () => {
    const res = makeRes();
    await handler(makeReq({ action: "revokeUserPro", userId: "someone@example.com" }), res);

    expect(res.statusCode).toBe(400);
    expect(sqlQueue.calls).toHaveLength(0);
  });

  it("is idempotent — a no-match revoke still returns ok", async () => {
    sqlQueue.responses = [[]];
    const res = makeRes();
    await handler(makeReq({ action: "revokeUserPro", userId: USER_ID }), res);

    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({ ok: true, revokedAt: null });
  });

  it("on success, revokes by the exact user id", async () => {
    sqlQueue.responses = [[{ user_id: USER_ID, revoked_at: "2026-06-01T00:00:00Z" }]];
    const res = makeRes();
    await handler(makeReq({ action: "revokeUserPro", userId: USER_ID }), res);

    expect(res.statusCode).toBe(200);
    expect(res.body.revokedAt).toBe("2026-06-01T00:00:00Z");
    expect(sqlQueue.calls[0].text).toContain("update user_pro_grant");
    expect(sqlQueue.calls[0].values).toContain(USER_ID);
  });
});
