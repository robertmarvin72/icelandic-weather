// api/_lib/getMe.js
import postgres from "postgres";
import crypto from "crypto";

const sql = postgres(process.env.POSTGRES_URL, { ssl: "require" });

const SESSION_COOKIE = "cc_session";

function sha256Hex(input) {
  return crypto.createHash("sha256").update(input).digest("hex");
}

function getCookie(req, name) {
  const header = req.headers?.cookie || "";
  const parts = header.split(";").map((p) => p.trim());
  for (const part of parts) {
    if (!part) continue;
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const k = part.slice(0, idx);
    const v = part.slice(idx + 1);
    if (k === name) return decodeURIComponent(v);
  }
  return null;
}

/**
 * Shared "me" resolver:
 * - validates cc_session cookie -> token_hash -> user_session -> app_user
 * - loads user_subscription (0..1)
 * - derives plan from env price IDs
 * - computes entitlements.pro and proUntil
 *
 * Returns null if not logged in / invalid session.
 * Otherwise returns:
 * { user, subscription, entitlements }
 */
export async function getMeFromRequest(req) {
  const rawToken = getCookie(req, SESSION_COOKIE);
  if (!rawToken) return null;

  const tokenHash = sha256Hex(rawToken);

  const rows = await sql`
    select
      u.id as user_id,
      u.email,
      u.tier,
      u.display_name,
      u.created_at,

      s.expires_at,
      s.revoked_at
    from user_session s
    join app_user u on u.id = s.user_id
    where s.token_hash = ${tokenHash}
      and s.revoked_at is null
      and s.expires_at > now()
    limit 1
  `;

  const row = rows[0];
  if (!row) return null;

  const user = {
    id: row.user_id,
    email: row.email,
    tier: row.tier,
    display_name: row.display_name,
    created_at: row.created_at,
  };

  const subs = await sql`
    select
      id,
      status,
      current_period_end,
      paddle_subscription_id,
      paddle_price_id,
      created_at,
      updated_at
    from user_subscription
    where user_id = ${user.id}
    limit 1
  `;

  const sub = subs[0] || null;

  // Plan derivation (keep exactly as you had it)
  const priceMonthly = process.env.PADDLE_PRICE_ID_MONTHLY;
  const priceYearly = process.env.PADDLE_PRICE_ID_YEARLY;
  const plan =
    sub?.paddle_price_id && priceYearly && sub.paddle_price_id === priceYearly
      ? "yearly"
      : sub?.paddle_price_id && priceMonthly && sub.paddle_price_id === priceMonthly
      ? "monthly"
      : sub
      ? "unknown"
      : null;

  const endsInFuture = !!(
    sub?.current_period_end && new Date(sub.current_period_end) > new Date()
  );

  const status = (sub?.status || "").toLowerCase();

  // Keep your "soft statuses allowed" behavior
  const subProActive =
    endsInFuture &&
    ["active", "trialing", "past_due", "canceled", "cancelled"].includes(status);

  // Pass-based Pro: active pass with access_end in the future
  const passRows = await sql`
    select access_end
    from user_pass
    where user_id = ${user.id}
      and status = 'active'
      and access_end > now()
    order by access_end desc
    limit 1
  `;
  const passUntil = passRows[0]?.access_end || null;
  const passProActive = !!passUntil;

  const proActive = subProActive || passProActive;
  const paid = proActive; // Ticket #433 — this is the pre-existing "paid" computation, unchanged.

  // proUntil reflects the latest access end across subscription and pass.
  // NOTE (Ticket #433, characterized not fixed): this is NOT gated by
  // subProActive/passProActive — subUntil is `sub?.current_period_end`
  // regardless of whether that subscription is actually active, so an
  // expired/canceled subscription with no pass can leave proUntil holding a
  // stale (possibly past) date even though pro is false. Preserved
  // byte-for-byte below for the no-active-manual-grant branch.
  const subUntil = sub?.current_period_end || null;
  let proUntil;
  if (subUntil && passUntil) {
    proUntil = new Date(passUntil) > new Date(subUntil) ? passUntil : subUntil;
  } else {
    proUntil = subUntil || passUntil;
  }

  // Ticket #433 — manual (operator-granted) temporary Pro access. Wrapped
  // in its own try/catch so a missing/broken user_pro_grant table (e.g. the
  // schema hasn't been applied yet) fails CLOSED for manual access only —
  // it must never throw out of getMeFromRequest and lock out session/paid
  // access computed above. No Promise.all: this stays a fourth sequential
  // query, after sub/pass, exactly as the other three.
  let manualRow = null;
  try {
    const manualRows = await sql`
      select expires_at, reason, granted_by, granted_at
      from user_pro_grant
      where user_id = ${user.id}
        and revoked_at is null
        and expires_at > now()
      limit 1
    `;
    manualRow = manualRows[0] || null;
  } catch (err) {
    // Sanitized diagnostic only — never the raw error object (could include
    // connection details), never thrown further.
    console.error(
      `[getMe] manual grant lookup failed (user_id=${user.id}); treating as no manual grant. code=${err?.code || "unknown"}`
    );
    manualRow = null;
  }

  const manual = !!manualRow;
  const manualUntil = manualRow?.expires_at || null;

  // Effective pro: paid OR manual. proUntil, when manual is active, must
  // reflect only genuinely ACTIVE source ends (never the stale quirk
  // above) — a manual grant must not inherit a contaminating stale paid
  // date, and vice versa.
  const pro = paid || manual;

  let effectiveProUntil;
  if (manual) {
    const activeSubUntil = subProActive ? subUntil : null;
    const activePassUntil = passProActive ? passUntil : null;
    let activePaidUntil;
    if (activeSubUntil && activePassUntil) {
      activePaidUntil =
        new Date(activePassUntil) > new Date(activeSubUntil) ? activePassUntil : activeSubUntil;
    } else {
      activePaidUntil = activeSubUntil || activePassUntil;
    }
    if (manualUntil && activePaidUntil) {
      effectiveProUntil =
        new Date(manualUntil) > new Date(activePaidUntil) ? manualUntil : activePaidUntil;
    } else {
      effectiveProUntil = manualUntil || activePaidUntil;
    }
  } else {
    effectiveProUntil = proUntil;
  }

  const accessSource = paid && manual ? "paid_and_manual" : paid ? "paid" : manual ? "manual" : "free";

  return {
    user,
    subscription: sub ? { ...sub, plan } : null,
    entitlements: {
      // Whitelisted shape only — never leak reason/granted_by/raw grant rows.
      pro: !!pro,
      proUntil: effectiveProUntil,
      paid: !!paid,
      manual,
      manualUntil,
      accessSource,
    },
  };
}
