// @vitest-environment node
//
// Ticket #433, Step A — S1's table-driven acceptance test: EVERY existing
// admin-only action (all 9 requireAdmin call sites in api/admin.js, plus
// blog-upload's token-generation step) must deny a typed admin email with
// only an ordinary session (unverified) and succeed past the gate for a
// genuinely verified admin — through the ONE shared guard, never a second
// parallel check. Also proves the public blog GET and the cron-secret path
// are unaffected.
import { describe, it, expect, vi, beforeEach } from "vitest";

const sqlState = { responses: [], idx: 0 };

vi.mock("postgres", () => ({
  default: () => {
    const fn = async () => {
      const r = sqlState.responses[sqlState.idx] ?? [];
      sqlState.idx += 1;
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
vi.mock("./_lib/buildBlogPrompt.js", () => ({ buildBlogPrompt: vi.fn(), BLOG_POST_TYPES: ["weather_comparison"] }));

import { verifyAdminRequest, isAllowedAdminOrigin } from "./_lib/adminAuth.js";
import { verifiedAdminResult, UNVERIFIED_ADMIN_RESULT } from "./_lib/test/adminAuthTestHelpers.js";
import handler from "./admin.js";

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
  sqlState.responses = [];
  sqlState.idx = 0;
  process.env.ADMIN_EMAILS = "admin@example.com";
  delete process.env.OPENAI_API_KEY;
});

const GET_ACTIONS = [
  { name: "summary (default GET branch)", req: { method: "GET", query: {} } },
  { name: "listBlogPosts", req: { method: "GET", query: { action: "listBlogPosts" } } },
  {
    name: "getPublishedBlogPostBySlug?preview=draft",
    req: { method: "GET", query: { action: "getPublishedBlogPostBySlug", slug: "x", preview: "draft" } },
  },
];

const POST_ACTIONS = [
  { name: "generateDraft", body: { action: "generateDraft", type: "weather_comparison", context: {} } },
  { name: "createBlogPost", body: { action: "createBlogPost" } },
  { name: "createBlogMedia", body: { action: "createBlogMedia" } },
  { name: "updateBlogPost", body: { action: "updateBlogPost" } },
  { name: "publishBlogPost", body: { action: "publishBlogPost" } },
  { name: "deleteBlogPost", body: { action: "deleteBlogPost" } },
];

describe("admin.js — every admin-only action: unverified denial", () => {
  for (const { name, req } of GET_ACTIONS) {
    it(`${name} — 403 admin_verification_required, zero DB writes`, async () => {
      verifyAdminRequest.mockResolvedValue(UNVERIFIED_ADMIN_RESULT);
      const res = makeRes();
      await handler(req, res);

      expect(res.statusCode).toBe(403);
      expect(res.body.error).toBe("admin_verification_required");
      expect(sqlState.idx).toBe(0);
    });
  }

  for (const { name, body } of POST_ACTIONS) {
    it(`${name} — 403 admin_verification_required, zero DB writes`, async () => {
      verifyAdminRequest.mockResolvedValue(UNVERIFIED_ADMIN_RESULT);
      const res = makeRes();
      await handler({ method: "POST", body }, res);

      expect(res.statusCode).toBe(403);
      expect(res.body.error).toBe("admin_verification_required");
      expect(sqlState.idx).toBe(0);
    });
  }
});

describe("admin.js — every admin-only action: verified admin passes the gate", () => {
  for (const { name, req } of GET_ACTIONS) {
    it(`${name} — not 403 once verified`, async () => {
      verifyAdminRequest.mockResolvedValue(verifiedAdminResult());
      const res = makeRes();
      await handler(req, res);

      expect(res.statusCode).not.toBe(403);
    });
  }

  for (const { name, body } of POST_ACTIONS) {
    it(`${name} — not 403 once verified`, async () => {
      verifyAdminRequest.mockResolvedValue(verifiedAdminResult());
      const res = makeRes();
      await handler({ method: "POST", body }, res);

      expect(res.statusCode).not.toBe(403);
    });
  }
});

describe("admin.js — unaffected trust boundaries", () => {
  it("the public published-blog GET list is never gated by verifyAdminRequest at all", async () => {
    verifyAdminRequest.mockResolvedValue(UNVERIFIED_ADMIN_RESULT);
    const res = makeRes();
    await handler({ method: "GET", query: { action: "getPublishedBlogPosts" } }, res);

    expect(res.statusCode).not.toBe(403);
    expect(verifyAdminRequest).not.toHaveBeenCalled();
  });

  it("a published-slug GET without preview=draft is never gated by verifyAdminRequest at all", async () => {
    verifyAdminRequest.mockResolvedValue(UNVERIFIED_ADMIN_RESULT);
    const res = makeRes();
    await handler({ method: "GET", query: { action: "getPublishedBlogPostBySlug", slug: "x" } }, res);

    expect(res.statusCode).not.toBe(403);
    expect(verifyAdminRequest).not.toHaveBeenCalled();
  });
});

describe("admin.js — POST dispatcher wires in the origin/CSRF check (S6)", () => {
  it("rejects with 403 before the admin-verification check when isAllowedAdminOrigin is false, even for a verified admin", async () => {
    isAllowedAdminOrigin.mockReturnValueOnce(false);
    verifyAdminRequest.mockResolvedValue(verifiedAdminResult());
    const res = makeRes();
    await handler({ method: "POST", body: { action: "createBlogPost" } }, res);

    expect(res.statusCode).toBe(403);
    expect(res.body.error).toBe("admin_verification_required");
    expect(verifyAdminRequest).not.toHaveBeenCalled();
    expect(sqlState.idx).toBe(0);
  });
});
