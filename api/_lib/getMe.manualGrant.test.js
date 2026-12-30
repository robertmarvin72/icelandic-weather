// @vitest-environment node
// Ticket #433 — getMeFromRequest's new 4th sequential query (manual grant).
// Same shared-queue postgres mock pattern as getMe.test.js.
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const sqlQueue = { responses: [], idx: 0 };

vi.mock("postgres", () => ({
  default: () => {
    const fn = async (strings, ...values) => {
      const r = sqlQueue.responses[sqlQueue.idx] ?? [];
      sqlQueue.idx++;
      if (r instanceof Error) throw r;
      sqlQueue.calls.push({ text: strings.join("?"), values });
      return r;
    };
    fn.json = (v) => v;
    return fn;
  },
}));
sqlQueue.calls = [];

import { getMeFromRequest } from "./getMe.js";

const SESSION_ROW = {
  user_id: "u1",
  email: "test@example.com",
  tier: "free",
  display_name: null,
  created_at: "2026-01-01T00:00:00Z",
  expires_at: "2060-01-01T00:00:00Z",
  revoked_at: null,
};

function activeSub(overrides = {}) {
  return {
    id: "sub-1",
    status: "active",
    current_period_end: "2060-01-01T00:00:00Z",
    paddle_subscription_id: "paddle_sub_1",
    paddle_price_id: "pri_monthly",
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
    ...overrides,
  };
}

function manualRow(overrides = {}) {
  return {
    expires_at: "2027-01-01T00:00:00Z",
    reason: "SVEF reviewer access",
    granted_by: "owner",
    granted_at: "2026-12-01T00:00:00Z",
    ...overrides,
  };
}

function makeReq(sessionToken = "tok_valid") {
  return { headers: { cookie: `cc_session=${sessionToken}` } };
}

function setQueue(...responses) {
  sqlQueue.responses = responses;
  sqlQueue.idx = 0;
  sqlQueue.calls = [];
}

beforeEach(() => {
  sqlQueue.idx = 0;
  sqlQueue.responses = [];
  sqlQueue.calls = [];
  process.env.PADDLE_PRICE_ID_MONTHLY = "pri_monthly";
  process.env.PADDLE_PRICE_ID_YEARLY = "pri_yearly";
});

afterEach(() => {
  delete process.env.PADDLE_PRICE_ID_MONTHLY;
  delete process.env.PADDLE_PRICE_ID_YEARLY;
});

describe("getMeFromRequest — manual grant: metadata whitelist and no-grant contract", () => {
  it("no subscription/pass/manual grant -> free, whitelist shape with all-false/null fields", async () => {
    setQueue([SESSION_ROW], [], [], []);
    const me = await getMeFromRequest(makeReq());
    expect(me.entitlements).toEqual({
      pro: false,
      proUntil: null,
      paid: false,
      manual: false,
      manualUntil: null,
      accessSource: "free",
    });
  });

  it("entitlements never leaks reason/granted_by/grant row fields", async () => {
    setQueue([SESSION_ROW], [], [], [manualRow()]);
    const me = await getMeFromRequest(makeReq());
    expect(me.entitlements).not.toHaveProperty("reason");
    expect(me.entitlements).not.toHaveProperty("granted_by");
    expect(me.entitlements).not.toHaveProperty("grantedBy");
    expect(Object.keys(me.entitlements).sort()).toEqual(
      ["accessSource", "manual", "manualUntil", "pro", "proUntil", "paid"].sort()
    );
  });
});

describe("getMeFromRequest — manual grant: active/expired/equal-now/revoked", () => {
  it("active manual grant only (no paid) -> pro=true, paid=false, manual=true, accessSource=manual", async () => {
    setQueue([SESSION_ROW], [], [], [manualRow({ expires_at: "2027-06-01T00:00:00Z" })]);
    const me = await getMeFromRequest(makeReq());
    expect(me.entitlements.pro).toBe(true);
    expect(me.entitlements.paid).toBe(false);
    expect(me.entitlements.manual).toBe(true);
    expect(me.entitlements.manualUntil).toBe("2027-06-01T00:00:00Z");
    expect(me.entitlements.proUntil).toBe("2027-06-01T00:00:00Z");
    expect(me.entitlements.accessSource).toBe("manual");
  });

  it("the manual query's own SQL predicate filters revoked_at is null AND strictly expires_at > now() — mutation proof via captured query text (a >= typo, or a dropped revoked_at filter, would both wrongly surface an inactive/revoked grant as active)", async () => {
    setQueue([SESSION_ROW], [], [], []);
    await getMeFromRequest(makeReq());
    const manualCallText = sqlQueue.calls[3].text; // 0=session,1=subscription,2=pass,3=manual
    expect(manualCallText).toMatch(/revoked_at is null/i);
    expect(manualCallText).toMatch(/expires_at > now\(\)/i);
    expect(manualCallText).not.toMatch(/expires_at >= now\(\)/i);
  });

  it("an equal-to-now or revoked grant is excluded by that real SQL predicate before it ever reaches JS — an empty DB result (what the predicate would produce for either case) correctly yields manual=false", async () => {
    setQueue([SESSION_ROW], [], [], []);
    const me = await getMeFromRequest(makeReq());
    expect(me.entitlements.manual).toBe(false);
    expect(me.entitlements.accessSource).toBe("free");
  });
});

describe("getMeFromRequest — manual grant: mixed active sources, proUntil math", () => {
  it("active subscription + active manual grant -> accessSource=paid_and_manual, proUntil is the later of the two ACTIVE ends", async () => {
    setQueue(
      [SESSION_ROW],
      [activeSub({ current_period_end: "2060-03-01T00:00:00Z" })],
      [],
      [manualRow({ expires_at: "2027-01-01T00:00:00Z" })] // manual ends sooner than the active sub
    );
    const me = await getMeFromRequest(makeReq());
    expect(me.entitlements.pro).toBe(true);
    expect(me.entitlements.paid).toBe(true);
    expect(me.entitlements.manual).toBe(true);
    expect(me.entitlements.accessSource).toBe("paid_and_manual");
    expect(me.entitlements.proUntil).toBe("2060-03-01T00:00:00Z"); // the paid sub's later end wins
  });

  it("manual grant ends LATER than the active subscription -> proUntil is the manual end", async () => {
    setQueue(
      [SESSION_ROW],
      [activeSub({ current_period_end: "2027-01-01T00:00:00Z" })],
      [],
      [manualRow({ expires_at: "2060-01-01T00:00:00Z" })]
    );
    const me = await getMeFromRequest(makeReq());
    expect(me.entitlements.proUntil).toBe("2060-01-01T00:00:00Z");
  });

  it("expired/canceled subscription (NOT active) + active manual grant -> proUntil uses ONLY the manual end, never the stale paid date", async () => {
    setQueue(
      [SESSION_ROW],
      [activeSub({ status: "canceled", current_period_end: "2020-01-01T00:00:00Z" })], // stale, inactive
      [],
      [manualRow({ expires_at: "2027-01-01T00:00:00Z" })]
    );
    const me = await getMeFromRequest(makeReq());
    expect(me.entitlements.paid).toBe(false);
    expect(me.entitlements.manual).toBe(true);
    expect(me.entitlements.accessSource).toBe("manual");
    // The stale 2020 date must NOT leak into proUntil once manual is active.
    expect(me.entitlements.proUntil).toBe("2027-01-01T00:00:00Z");
  });

  it("active pass + active manual grant -> proUntil is the later of pass end and manual end", async () => {
    setQueue(
      [SESSION_ROW],
      [],
      [{ access_end: "2060-09-01T00:00:00Z" }],
      [manualRow({ expires_at: "2027-01-01T00:00:00Z" })]
    );
    const me = await getMeFromRequest(makeReq());
    expect(me.entitlements.paid).toBe(true);
    expect(me.entitlements.manual).toBe(true);
    expect(me.entitlements.proUntil).toBe("2060-09-01T00:00:00Z");
  });

  it("no active manual grant: proUntil preserves the EXISTING stale-sub quirk byte-for-byte (expired sub's date still surfaces with no pass)", async () => {
    setQueue(
      [SESSION_ROW],
      [activeSub({ status: "canceled", current_period_end: "2020-06-01T00:00:00Z" })],
      [],
      [] // no manual grant
    );
    const me = await getMeFromRequest(makeReq());
    expect(me.entitlements.pro).toBe(false);
    expect(me.entitlements.paid).toBe(false);
    // This is the pre-existing, UNCHANGED quirk: proUntil still reports the
    // subscription's own current_period_end even though pro is false,
    // because the original computation never gated proUntil on proActive.
    expect(me.entitlements.proUntil).toBe("2020-06-01T00:00:00Z");
  });
});

describe("getMeFromRequest — manual grant: missing-table / query-failure fail-closed behavior", () => {
  it("a schema-not-applied error (42P01) on the manual query degrades to manual=false WITHOUT throwing, preserving paid/session identity", async () => {
    const err = Object.assign(new Error("relation user_pro_grant does not exist"), { code: "42P01" });
    setQueue([SESSION_ROW], [activeSub()], [], err);
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const me = await getMeFromRequest(makeReq());
    expect(me).not.toBeNull();
    expect(me.entitlements.paid).toBe(true);
    expect(me.entitlements.pro).toBe(true); // paid alone still grants pro
    expect(me.entitlements.manual).toBe(false);
    expect(me.entitlements.manualUntil).toBeNull();
    expect(me.user.id).toBe("u1");
    expect(me.subscription).not.toBeNull();
    consoleSpy.mockRestore();
  });

  it("a missing-table error never surfaces the raw error object/message in the sanitized diagnostic log", async () => {
    const err = Object.assign(new Error("relation user_pro_grant does not exist on host db.internal:5432 user=secretuser"), { code: "42P01" });
    setQueue([SESSION_ROW], [], [], err);
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    await getMeFromRequest(makeReq());
    const loggedText = consoleSpy.mock.calls.map((args) => args.join(" ")).join("\n");
    expect(loggedText).not.toMatch(/secretuser/);
    expect(loggedText).not.toMatch(/db\.internal/);
    consoleSpy.mockRestore();
  });

  it("an anonymous (no session) request never attempts the manual query at all", async () => {
    setQueue();
    const result = await getMeFromRequest(makeReq(""));
    expect(result).toBeNull();
    expect(sqlQueue.idx).toBe(0);
  });

  it("an unrelated (non-schema) manual-query error still degrades closed, never throws out of getMeFromRequest", async () => {
    const err = Object.assign(new Error("connection terminated"), { code: "57P01" });
    setQueue([SESSION_ROW], [], [], err);
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const me = await getMeFromRequest(makeReq());
    expect(me).not.toBeNull();
    expect(me.entitlements.manual).toBe(false);
    consoleSpy.mockRestore();
  });
});
