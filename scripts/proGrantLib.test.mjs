// scripts/proGrantLib.test.mjs
// Ticket #433 — must be .test.mjs or vitest will not collect it (D1).
import { describe, it, expect } from "vitest";
import {
  parseArgs,
  validateExpiry,
  validateReason,
  validateOperator,
  formatExpiryPreview,
  isSchemaNotAppliedError,
  resolveUser,
  getGrantStatus,
  applyGrant,
  applyRevoke,
  CliError,
  HELP_TEXT,
} from "./proGrantLib.mjs";

// A minimal fake `sql` tagged-template function: records every call's raw
// text (joined with '?' placeholders) and parameter values, and returns
// queued responses in order — mirrors the pattern already used by
// api/_lib/getMe.test.js, never a real database.
function makeFakeSql(responses) {
  const calls = [];
  let idx = 0;
  const fn = async (strings, ...values) => {
    calls.push({ text: strings.join("?"), values });
    const r = responses[idx] ?? [];
    idx += 1;
    if (r instanceof Error) throw r;
    return r;
  };
  fn.calls = calls;
  return fn;
}

describe("parseArgs", () => {
  it("--help alone (or -h) returns help", () => {
    expect(parseArgs([])).toEqual({ help: true });
    expect(parseArgs(["--help"])).toEqual({ help: true });
    expect(parseArgs(["-h"])).toEqual({ help: true });
    expect(parseArgs(["status", "--help"])).toEqual({ help: true });
  });

  it("rejects an unknown subcommand", () => {
    expect(() => parseArgs(["bogus"])).toThrow(CliError);
    expect(() => parseArgs(["bogus"])).toThrow(/Unknown subcommand/);
  });

  it("rejects an unknown flag", () => {
    expect(() => parseArgs(["status", "--user", "x", "--wat"])).toThrow(/Unknown flag/);
  });

  it("status requires --user", () => {
    expect(() => parseArgs(["status"])).toThrow(/--user.*is required/);
  });

  it("a value flag immediately followed by another flag token is a missing-value error", () => {
    expect(() => parseArgs(["status", "--user", "--apply"])).toThrow(/--user requires a value/);
  });

  it("grant requires expires/reason/operator in addition to user", () => {
    expect(() => parseArgs(["grant", "--user", "a@b.com"])).toThrow(/--expires/);
    expect(() =>
      parseArgs(["grant", "--user", "a@b.com", "--expires", "2027-01-01T00:00:00Z"])
    ).toThrow(/--reason/);
    expect(() =>
      parseArgs([
        "grant",
        "--user",
        "a@b.com",
        "--expires",
        "2027-01-01T00:00:00Z",
        "--reason",
        "ok",
      ])
    ).toThrow(/--operator/);
  });

  it("parses a full grant invocation with --apply", () => {
    const parsed = parseArgs([
      "grant",
      "--user",
      "a@b.com",
      "--expires",
      "2027-01-01T00:00:00Z",
      "--reason",
      "SVEF review",
      "--operator",
      "owner",
      "--apply",
    ]);
    expect(parsed).toEqual({
      help: false,
      subcommand: "grant",
      user: "a@b.com",
      expires: "2027-01-01T00:00:00Z",
      reason: "SVEF review",
      operator: "owner",
      apply: true,
    });
  });

  it("revoke only requires --user; --apply defaults false", () => {
    const parsed = parseArgs(["revoke", "--user", "a@b.com"]);
    expect(parsed.apply).toBe(false);
    expect(parsed.subcommand).toBe("revoke");
  });

  it("a reason/operator value starting with -- is accepted (not mistaken for a flag)", () => {
    const parsed = parseArgs([
      "grant",
      "--user",
      "a@b.com",
      "--expires",
      "2027-01-01T00:00:00Z",
      "--reason",
      "--urgent review request",
      "--operator",
      "owner",
    ]);
    expect(parsed.reason).toBe("--urgent review request");
  });

  it("HELP_TEXT mentions --apply and the schema-not-applied contract", () => {
    expect(HELP_TEXT).toMatch(/--apply/);
    expect(HELP_TEXT).toMatch(/user_pro_grant\.sql/);
  });
});

describe("validateExpiry", () => {
  const now = new Date("2026-12-30T00:00:00Z");

  it("accepts a strict Z-suffixed future instant", () => {
    const d = validateExpiry("2027-06-01T00:00:00Z", now);
    expect(d.toISOString()).toBe("2027-06-01T00:00:00.000Z");
  });

  it("accepts a numeric-offset future instant", () => {
    const d = validateExpiry("2027-06-01T02:00:00+02:00", now);
    expect(d.toISOString()).toBe("2027-06-01T00:00:00.000Z");
  });

  it("rejects a bare date with no time/zone", () => {
    expect(() => validateExpiry("2027-06-01", now)).toThrow(/explicit Z or numeric offset/);
  });

  it("rejects an offset-less datetime (ambiguous local time)", () => {
    expect(() => validateExpiry("2027-06-01T00:00:00", now)).toThrow(/explicit Z or numeric offset/);
  });

  it("rejects an impossible calendar date even with a valid-looking zone suffix", () => {
    expect(() => validateExpiry("2027-13-40T00:00:00Z", now)).toThrow(CliError);
  });

  it.each(["2029-02-30T00:00:00Z", "2029-06-31T00:00:00+02:00", "2029-06-01T24:00:00Z", "2100-02-29T12:00:00Z"])(
    "rejects calendar rollover instead of silently normalizing %s", (input) => {
      expect(() => validateExpiry(input, now)).toThrow(/valid calendar date/);
    }
  );

  it("accepts a leap day and preserves explicit offset conversion", () => {
    expect(validateExpiry("2028-02-29T23:30:00-02:00", now).toISOString()).toBe("2028-03-01T01:30:00.000Z");
  });

  it("rejects a past instant", () => {
    expect(() => validateExpiry("2020-01-01T00:00:00Z", now)).toThrow(/strictly in the future/);
  });

  it("rejects an instant exactly equal to now", () => {
    expect(() => validateExpiry(now.toISOString(), now)).toThrow(/strictly in the future/);
  });

  it("rejects NaN/garbage input", () => {
    expect(() => validateExpiry("not-a-date", now)).toThrow(CliError);
  });
});

describe("validateReason / validateOperator", () => {
  it("validateReason accepts 1-500 trimmed chars, rejects empty and >500", () => {
    expect(validateReason("  SVEF reviewer access  ")).toBe("SVEF reviewer access");
    expect(() => validateReason("   ")).toThrow(/1-500 characters/);
    expect(() => validateReason("x".repeat(501))).toThrow(/1-500 characters/);
    expect(validateReason("x".repeat(500))).toHaveLength(500);
  });

  it("validateOperator accepts 1-200 trimmed chars, rejects empty and >200, documents non-authentication", () => {
    expect(validateOperator("  Owner  ")).toBe("Owner");
    expect(() => validateOperator("")).toThrow(/not an authentication mechanism/);
    expect(() => validateOperator("x".repeat(201))).toThrow(/1-200 characters/);
  });
});

describe("formatExpiryPreview", () => {
  it("shows the absolute UTC instant and whole days remaining", () => {
    const now = new Date("2026-12-30T00:00:00Z");
    const expiry = new Date("2027-01-04T00:00:00Z");
    expect(formatExpiryPreview(expiry, now)).toBe("2027-01-04T00:00:00.000Z (5 days from now)");
  });

  it("singular 'day' for exactly one day remaining", () => {
    const now = new Date("2026-12-30T00:00:00Z");
    const expiry = new Date("2026-12-31T00:00:00Z");
    expect(formatExpiryPreview(expiry, now)).toBe("2026-12-31T00:00:00.000Z (1 day from now)");
  });

  it("a year-typo (e.g. 2027 vs 2037) is visibly different in days remaining", () => {
    const now = new Date("2026-12-30T00:00:00Z");
    const oneYear = formatExpiryPreview(new Date("2027-12-30T00:00:00Z"), now);
    const tenYears = formatExpiryPreview(new Date("2036-12-30T00:00:00Z"), now);
    expect(oneYear).not.toBe(tenYears);
  });
});

describe("isSchemaNotAppliedError", () => {
  it("recognizes Postgres undefined_table (42P01)", () => {
    expect(isSchemaNotAppliedError({ code: "42P01" })).toBe(true);
  });
  it("does not misclassify other errors", () => {
    expect(isSchemaNotAppliedError({ code: "23505" })).toBe(false);
    expect(isSchemaNotAppliedError(new Error("boom"))).toBe(false);
    expect(isSchemaNotAppliedError(null)).toBe(false);
  });
});

describe("resolveUser — mutation-proof: exact-ID write target, email ambiguity, unknown user", () => {
  it("a UUID input queries by id with that exact value (parameterized, not string-concatenated)", async () => {
    const sql = makeFakeSql([[{ id: "11111111-1111-1111-1111-111111111111", email: "a@b.com", created_at: "2026-01-01T00:00:00Z" }]]);
    const user = await resolveUser(sql, "11111111-1111-1111-1111-111111111111");
    expect(user.id).toBe("11111111-1111-1111-1111-111111111111");
    expect(sql.calls[0].text).toMatch(/where id = \?/);
    expect(sql.calls[0].values).toEqual(["11111111-1111-1111-1111-111111111111"]);
  });

  it("an unknown UUID throws a clear error", async () => {
    const sql = makeFakeSql([[]]);
    await expect(resolveUser(sql, "11111111-1111-1111-1111-111111111111")).rejects.toThrow(/No user found with id/);
  });

  it("a unique email resolves to one user, queried case-insensitively/trimmed", async () => {
    const sql = makeFakeSql([[{ id: "u1", email: "A@B.com", created_at: "2026-01-01T00:00:00Z" }]]);
    const user = await resolveUser(sql, "  a@b.com  ");
    expect(user.id).toBe("u1");
    expect(sql.calls[0].text).toMatch(/lower\(trim\(email\)\) = \?/);
    expect(sql.calls[0].values).toEqual(["a@b.com"]);
  });

  it("an unknown email throws a clear error", async () => {
    const sql = makeFakeSql([[]]);
    await expect(resolveUser(sql, "nobody@example.com")).rejects.toThrow(/No user found with email/);
  });

  it("an email matching multiple raw-case rows is an ambiguity error listing IDs/created_at, no write possible", async () => {
    const sql = makeFakeSql([
      [
        { id: "u1", email: "A@b.com", created_at: "2026-01-01T00:00:00Z" },
        { id: "u2", email: "a@B.com", created_at: "2026-02-01T00:00:00Z" },
      ],
    ]);
    let caught = null;
    try {
      await resolveUser(sql, "a@b.com");
    } catch (err) {
      caught = err;
    }
    expect(caught).toBeInstanceOf(CliError);
    expect(caught.message).toMatch(/Multiple users match/);
    expect(caught.message).toMatch(/u1/);
    expect(caught.message).toMatch(/u2/);
  });

  it("empty/whitespace-only input throws before any query", async () => {
    const sql = makeFakeSql([]);
    await expect(resolveUser(sql, "   ")).rejects.toThrow(/is required/);
    expect(sql.calls).toHaveLength(0);
  });
});

describe("getGrantStatus", () => {
  const now = new Date("2026-12-30T00:00:00Z");

  it("no row -> state none", async () => {
    const sql = makeFakeSql([[]]);
    const result = await getGrantStatus(sql, "u1", now);
    expect(result).toEqual({ state: "none", row: null });
  });

  it("future expires_at, not revoked -> active", async () => {
    const sql = makeFakeSql([[{ user_id: "u1", expires_at: "2027-01-01T00:00:00Z", revoked_at: null, reason: "r", granted_by: "g", granted_at: "2026-01-01T00:00:00Z" }]]);
    const result = await getGrantStatus(sql, "u1", now);
    expect(result.state).toBe("active");
  });

  it("expires_at exactly equal to now -> expired (strict > only)", async () => {
    const sql = makeFakeSql([[{ user_id: "u1", expires_at: now.toISOString(), revoked_at: null }]]);
    const result = await getGrantStatus(sql, "u1", now);
    expect(result.state).toBe("expired");
  });

  it("past expires_at, not revoked -> expired", async () => {
    const sql = makeFakeSql([[{ user_id: "u1", expires_at: "2020-01-01T00:00:00Z", revoked_at: null }]]);
    const result = await getGrantStatus(sql, "u1", now);
    expect(result.state).toBe("expired");
  });

  it("revoked_at set (even with a future expires_at) -> revoked, never active", async () => {
    const sql = makeFakeSql([[{ user_id: "u1", expires_at: "2027-01-01T00:00:00Z", revoked_at: "2026-06-01T00:00:00Z" }]]);
    const result = await getGrantStatus(sql, "u1", now);
    expect(result.state).toBe("revoked");
  });

  it("fetches the row unconditionally (no SQL-side revoked_at/expires_at filter) so status can still distinguish expired from revoked — classification happens in JS, strictly > now, asserted above", async () => {
    const sql = makeFakeSql([[]]);
    await getGrantStatus(sql, "u1", now);
    const text = sql.calls[0].text;
    expect(text).toMatch(/from user_pro_grant/i);
    expect(text).toMatch(/where user_id = \?/);
    // Deliberately NOT filtered by revoked_at/expires_at in SQL here — that
    // SQL-level "revoked_at is null AND expires_at > now()" predicate
    // belongs to getMe.js's own separate manual-grant query (tested in
    // api/_lib/getMe.test.js), which only ever needs the active case.
  });
});

describe("applyGrant — exact write target, upsert shape, revoked_at cleared", () => {
  it("writes with the resolved userId as the id parameter, never an email", async () => {
    const sql = makeFakeSql([[{ user_id: "u1", expires_at: "2027-01-01T00:00:00Z", reason: "r", granted_by: "g", granted_at: "2026-01-01T00:00:00Z", revoked_at: null }]]);
    const expiresAt = new Date("2027-01-01T00:00:00Z");
    await applyGrant(sql, { userId: "u1", expiresAt, reason: "r", operator: "g" });
    expect(sql.calls[0].text).toMatch(/insert into user_pro_grant/i);
    expect(sql.calls[0].text).toMatch(/on conflict \(user_id\) do update/i);
    expect(sql.calls[0].text).toMatch(/revoked_at = null/i);
    expect(sql.calls[0].values[0]).toBe("u1");
    expect(sql.calls[0].values).not.toContain("a@b.com");
  });

  it("returns the written row", async () => {
    const written = { user_id: "u1", expires_at: "2027-01-01T00:00:00Z", reason: "r", granted_by: "g", granted_at: "2026-01-01T00:00:00Z", revoked_at: null };
    const sql = makeFakeSql([[written]]);
    const row = await applyGrant(sql, { userId: "u1", expiresAt: new Date(), reason: "r", operator: "g" });
    expect(row).toEqual(written);
  });

  it("a schema-not-applied error (42P01) propagates for the caller to classify", async () => {
    const err = Object.assign(new Error("relation does not exist"), { code: "42P01" });
    const sql = makeFakeSql([err]);
    await expect(applyGrant(sql, { userId: "u1", expiresAt: new Date(), reason: "r", operator: "g" })).rejects.toMatchObject({ code: "42P01" });
  });
});

describe("applyRevoke — idempotent no-op, never double-revokes", () => {
  it("returns the revoked row when a row was updated", async () => {
    const sql = makeFakeSql([[{ user_id: "u1", revoked_at: "2026-12-30T00:00:00Z" }]]);
    const row = await applyRevoke(sql, "u1");
    expect(row).toEqual({ user_id: "u1", revoked_at: "2026-12-30T00:00:00Z" });
    expect(sql.calls[0].text).toMatch(/revoked_at is null/i);
  });

  it("returns null (harmless no-op) when no row matched — no grant, or already revoked", async () => {
    const sql = makeFakeSql([[]]);
    const row = await applyRevoke(sql, "u1");
    expect(row).toBeNull();
  });
});
