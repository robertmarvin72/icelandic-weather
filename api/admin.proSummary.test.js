// @vitest-environment node
// Ticket #433 — existing admin paid metrics (getProSummary, exported for
// testing) must keep reading subscription/pass tables ONLY. No new metric
// was added; this captures the actual query text sent and asserts the new
// user_pro_grant table is not referenced anywhere in it, so manual-only
// grants are never silently counted as paid Pro in these summaries.
import { describe, it, expect } from "vitest";
import { getProSummary } from "./admin.js";

function makeCapturingSql(result) {
  const calls = [];
  const fn = async (strings, ...values) => {
    calls.push({ text: strings.join("?"), values });
    return result;
  };
  fn.calls = calls;
  return fn;
}

describe("admin.js getProSummary — captured-query assertion: no grant table", () => {
  it("the query it actually sends never mentions user_pro_grant", async () => {
    const sql = makeCapturingSql([{ active: 3, expired: 1, conversion_rate: "12.5" }]);
    await getProSummary(sql);
    expect(sql.calls).toHaveLength(1);
    expect(sql.calls[0].text).not.toMatch(/user_pro_grant/i);
  });

  it("the query only reads from user_subscription and user_pass — unchanged scope (documents the known limitation: manual-only access is never counted as paid Pro here)", async () => {
    const sql = makeCapturingSql([{ active: 0, expired: 0, conversion_rate: "0" }]);
    await getProSummary(sql);
    const text = sql.calls[0].text;
    expect(text).toMatch(/from user_subscription/i);
    expect(text).toMatch(/from user_pass/i);
  });

  it("still returns the existing shape unchanged", async () => {
    const sql = makeCapturingSql([{ active: 5, expired: 2, conversion_rate: "33.3" }]);
    const result = await getProSummary(sql);
    expect(result).toEqual({ active: 5, expired: 2, conversionRate: 33.3 });
  });
});
