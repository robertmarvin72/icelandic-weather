// api/_lib/accessStatus.js
// Ticket #433, Step B (S8) — the ONE shared definition of "effective
// access" (Free / Paid / Temporary / Paid+Temporary), reimplemented here as
// pure, session-independent functions operating on raw rows, for the admin
// user list (which derives status for many users from one bulk query,
// never a single session). getMe.js itself is NOT touched or refactored —
// its own session-bound computation stays exactly as delivered in Ticket
// #433's first round. api/_lib/accessStatus.parity.test.js runs the
// identical fixture matrix through BOTH this module and the real
// getMeFromRequest so they can never silently diverge.
const SOFT_SUB_STATUSES = ["active", "trialing", "past_due", "canceled", "cancelled"];

export function isSubscriptionProActive(sub, now = new Date()) {
  if (!sub) return false;
  const endsInFuture = !!(sub.current_period_end && new Date(sub.current_period_end) > now);
  const status = String(sub.status || "").toLowerCase();
  return endsInFuture && SOFT_SUB_STATUSES.includes(status);
}

export function isPassProActive(passRow, now = new Date()) {
  if (!passRow) return false;
  const status = String(passRow.status || "").toLowerCase();
  return status === "active" && !!(passRow.access_end && new Date(passRow.access_end) > now);
}

export function isManualGrantActive(grant, now = new Date()) {
  if (!grant) return false;
  return grant.revoked_at == null && !!(grant.expires_at && new Date(grant.expires_at) > now);
}

// sub: most-recent user_subscription row or null.
// passRow: most-recent user_pass row or null (any status — this function
// applies the same "active && access_end > now" filter getMe.js's own
// pre-filtered SQL query relies on).
// manualGrant: the user_pro_grant row or null (any revoked_at/expires_at —
// same reasoning).
export function deriveEffectiveAccess({ sub, passRow, manualGrant } = {}, now = new Date()) {
  const subActive = isSubscriptionProActive(sub, now);
  const passActive = isPassProActive(passRow, now);
  const paid = subActive || passActive;
  const manual = isManualGrantActive(manualGrant, now);
  const pro = paid || manual;
  const accessSource = paid && manual ? "paid_and_manual" : paid ? "paid" : manual ? "manual" : "free";

  return { paid, manual, pro, accessSource };
}
