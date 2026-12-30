// @vitest-environment node
//
// Ticket #433, Step B (S8) — mandatory parity test. accessStatus.js is a
// SEPARATE, session-independent reimplementation of getMe.js's own
// paid/manual eligibility rules (used by the bulk admin user list,
// getMe.js itself is never touched). This file proves the two can never
// silently diverge: the identical fixture matrix is run through BOTH the
// REAL getMeFromRequest (via mocked sequential sql rows) and
// deriveEffectiveAccess, and every case must agree exactly.
import { describe, it, expect, beforeEach, vi } from "vitest";

const sqlQueue = { responses: [], idx: 0 };

vi.mock("postgres", () => ({
  default: () => {
    const fn = async () => {
      const r = sqlQueue.responses[sqlQueue.idx] ?? [];
      sqlQueue.idx += 1;
      return r;
    };
    fn.json = (v) => v;
    return fn;
  },
}));

import { getMeFromRequest } from "./getMe.js";
import { deriveEffectiveAccess } from "./accessStatus.js";

const NOW = new Date("2026-06-01T00:00:00Z");
const FUTURE = "2060-01-01T00:00:00Z";
const PAST = "2020-01-01T00:00:00Z";

const SESSION_ROW = {
  user_id: "u1",
  email: "test@example.com",
  tier: "free",
  display_name: null,
  created_at: "2026-01-01T00:00:00Z",
  expires_at: "2060-01-01T00:00:00Z",
  revoked_at: null,
};

function makeReq() {
  return { headers: { cookie: "cc_session=tok_valid" } };
}

// Mirrors the EXACT SQL-level filters getMe.js's own queries apply, so the
// mocked rows fed to getMeFromRequest match what the real queries would
// actually return for the same raw fixture row.
function passRowsForRealQuery(passRow) {
  if (!passRow) return [];
  const active = String(passRow.status || "").toLowerCase() === "active";
  const future = passRow.access_end && new Date(passRow.access_end) > NOW;
  return active && future ? [passRow] : [];
}

function manualRowsForRealQuery(manualGrant) {
  if (!manualGrant) return [];
  const notRevoked = manualGrant.revoked_at == null;
  const future = manualGrant.expires_at && new Date(manualGrant.expires_at) > NOW;
  return notRevoked && future ? [manualGrant] : [];
}

async function runReal({ sub, passRow, manualGrant }) {
  sqlQueue.responses = [
    [SESSION_ROW],
    sub ? [sub] : [],
    passRowsForRealQuery(passRow),
    manualRowsForRealQuery(manualGrant),
  ];
  sqlQueue.idx = 0;
  const me = await getMeFromRequest(makeReq());
  return {
    paid: me.entitlements.paid,
    manual: me.entitlements.manual,
    pro: me.entitlements.pro,
    accessSource: me.entitlements.accessSource,
  };
}

const FIXTURES = [
  { name: "no sub, no pass, no manual — free", sub: null, passRow: null, manualGrant: null },
  {
    name: "valid active subscription — paid",
    sub: { status: "active", current_period_end: FUTURE },
    passRow: null,
    manualGrant: null,
  },
  {
    name: "valid trialing subscription — paid",
    sub: { status: "trialing", current_period_end: FUTURE },
    passRow: null,
    manualGrant: null,
  },
  {
    name: "valid canceled subscription with future period end (soft status) — paid",
    sub: { status: "canceled", current_period_end: FUTURE },
    passRow: null,
    manualGrant: null,
  },
  {
    name: "valid past_due subscription — paid",
    sub: { status: "past_due", current_period_end: FUTURE },
    passRow: null,
    manualGrant: null,
  },
  {
    name: "expired subscription (active status, past period end) — not paid",
    sub: { status: "active", current_period_end: PAST },
    passRow: null,
    manualGrant: null,
  },
  {
    name: "subscription with a non-allowed status and future end — not paid",
    sub: { status: "incomplete", current_period_end: FUTURE },
    passRow: null,
    manualGrant: null,
  },
  {
    name: "active pass — paid",
    sub: null,
    passRow: { status: "active", access_end: FUTURE },
    manualGrant: null,
  },
  {
    name: "refunded pass — not paid",
    sub: null,
    passRow: { status: "refunded", access_end: FUTURE },
    manualGrant: null,
  },
  {
    name: "active-status pass but expired access_end — not paid",
    sub: null,
    passRow: { status: "active", access_end: PAST },
    manualGrant: null,
  },
  {
    name: "manual active — manual",
    sub: null,
    passRow: null,
    manualGrant: { revoked_at: null, expires_at: FUTURE },
  },
  {
    name: "manual expired — not manual",
    sub: null,
    passRow: null,
    manualGrant: { revoked_at: null, expires_at: PAST },
  },
  {
    name: "manual revoked (future expiry) — not manual",
    sub: null,
    passRow: null,
    manualGrant: { revoked_at: "2026-02-01T00:00:00Z", expires_at: FUTURE },
  },
  {
    name: "mixed: active subscription + manual active — paid_and_manual",
    sub: { status: "active", current_period_end: FUTURE },
    passRow: null,
    manualGrant: { revoked_at: null, expires_at: FUTURE },
  },
  {
    name: "mixed: expired subscription + manual active — manual only",
    sub: { status: "active", current_period_end: PAST },
    passRow: null,
    manualGrant: { revoked_at: null, expires_at: FUTURE },
  },
  {
    name: "mixed: active pass + manual revoked — paid only",
    sub: null,
    passRow: { status: "active", access_end: FUTURE },
    manualGrant: { revoked_at: "2026-02-01T00:00:00Z", expires_at: FUTURE },
  },
];

describe("accessStatus.deriveEffectiveAccess — parity with the real getMeFromRequest", () => {
  beforeEach(() => {
    sqlQueue.responses = [];
    sqlQueue.idx = 0;
  });

  for (const fixture of FIXTURES) {
    it(fixture.name, async () => {
      const real = await runReal(fixture);
      const pure = deriveEffectiveAccess(fixture, NOW);
      expect(pure).toEqual(real);
    });
  }
});
