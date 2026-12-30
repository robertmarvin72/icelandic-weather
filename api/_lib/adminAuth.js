// api/_lib/adminAuth.js
// Ticket #433, Step A — privileged ADMIN REAUTHENTICATION on top of the
// existing ordinary email-session login. api/login-email.js does NOT prove
// mailbox ownership, so an ADMIN_EMAILS allowlist plus the regular
// `cc_session` cookie alone can never be treated as admin write authority.
// This module is the ONE shared implementation of that extra check — both
// api/admin.js's requireAdmin() and api/blog-upload.js's
// onBeforeGenerateToken call verifyAdminRequest() here, never a second
// parallel check. This module never writes to `res` itself so both callers
// (one that writes to res, one that must throw instead) can share it.
//
// This does NOT fix the underlying email-login weakness for ordinary
// customer accounts — anyone can still become any typed email via
// api/login-email.js. That limitation is unchanged and still stands; it is
// simply not sufficient, on its own, to pass THIS extra check.
import crypto from "crypto";
import postgres from "postgres";
import { isAdminEmail } from "./admin.js";
import { getMeFromRequest } from "./getMe.js";

const sql = postgres(process.env.POSTGRES_URL, { ssl: "require" });

export const ADMIN_PROOF_COOKIE = "cc_admin_proof";
const SESSION_COOKIE = "cc_session";
const PROOF_MAX_AGE_SECONDS = 60 * 60; // 1 hour — S2/S5
const THROTTLE_MAX_ATTEMPTS = 8; // S4 — 8 attempts / 15 minutes

function sha256Hex(input) {
  return crypto.createHash("sha256").update(String(input)).digest("hex");
}

function credentialVersion() {
  return String(process.env.ADMIN_ACCESS_VERSION || "1");
}

export function isSchemaNotAppliedError(err) {
  return err?.code === "42P01";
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

function hostIsLocalhost(hostHeader) {
  const h = String(hostHeader || "")
    .split(":")[0]
    .toLowerCase();
  return h === "localhost" || h === "127.0.0.1";
}

function isProductionEnv() {
  return process.env.VERCEL_ENV === "production" || process.env.NODE_ENV === "production";
}

/* =========================
   COOKIE — host-only, SameSite=Strict (deliberately NOT the session
   cookie's domain-scoped/SameSite=Lax policy — see setCookie.js). The
   proof token itself is never JS-readable (HttpOnly).
========================= */

export function setAdminProofCookie(res, token, requestHost) {
  const secure = !hostIsLocalhost(requestHost);
  const parts = [
    `${ADMIN_PROOF_COOKIE}=${encodeURIComponent(token)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Strict",
    `Max-Age=${PROOF_MAX_AGE_SECONDS}`,
    secure ? "Secure" : null,
  ].filter(Boolean);

  res.setHeader("Set-Cookie", parts.join("; "));
}

// Pure string-builder (no res write) — see sessionCookieClearVariants() in
// setCookie.js for why: api/logout.js must clear BOTH cookies in a single
// combined Set-Cookie header call, since a second res.setHeader("Set-Cookie",
// ...) call would overwrite rather than append.
export function adminProofClearCookieString(requestHost) {
  const secure = !hostIsLocalhost(requestHost);
  const parts = [
    `${ADMIN_PROOF_COOKIE}=`,
    "Path=/",
    "HttpOnly",
    "SameSite=Strict",
    "Max-Age=0",
    secure ? "Secure" : null,
  ].filter(Boolean);

  return parts.join("; ");
}

export function clearAdminProofCookie(res, requestHost) {
  res.setHeader("Set-Cookie", adminProofClearCookieString(requestHost));
}

/* =========================
   ORIGIN / CSRF — built from scratch (S6). Exact string/parsed-URL
   equality only, never substring/suffix matching. Required for every
   state-changing admin request: the verify POST, admin-lock, every
   /api/admin POST action, and blog-upload's token-generation step.
========================= */

function getAllowedOrigins() {
  return String(process.env.ALLOWED_ORIGINS || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => {
      try {
        return new URL(s).origin;
      } catch {
        return null;
      }
    })
    .filter(Boolean);
}

export function isAllowedAdminOrigin(req) {
  if (req.method !== "POST") return false;

  const contentType = String(req.headers?.["content-type"] || "").toLowerCase();
  if (!contentType.includes("application/json")) return false;

  const originHeader = req.headers?.origin;
  if (!originHeader || originHeader === "null") return false;

  let originUrl;
  try {
    originUrl = new URL(originHeader);
  } catch {
    return false;
  }

  const hostHeader = String(req.headers?.["x-forwarded-host"] || req.headers?.host || "");
  if (!hostHeader) return false;

  const isLocalhost = hostIsLocalhost(hostHeader);
  const forwardedProto = String(req.headers?.["x-forwarded-proto"] || "")
    .split(",")[0]
    .trim();
  const scheme = forwardedProto || (isLocalhost && !isProductionEnv() ? "http" : "https");

  let ownOrigin;
  try {
    ownOrigin = new URL(`${scheme}://${hostHeader}`).origin;
  } catch {
    return false;
  }

  if (originUrl.origin === ownOrigin) return true;

  // Local dev carve-out: vite.config.js proxies /api/* to a DIFFERENT
  // localhost port (vercel dev) with changeOrigin:true, which rewrites the
  // Host header the backend sees but leaves the browser's real Origin
  // header untouched — so Host and Origin are both genuinely "localhost"
  // but on different ports. Only applies when NEITHER side is production
  // and BOTH sides are actually localhost/127.0.0.1 — a real cross-origin
  // attacker's Origin is never "localhost", so this never weakens the
  // check against the CSRF it exists to stop.
  if (!isProductionEnv() && isLocalhost && hostIsLocalhost(originUrl.host)) {
    return true;
  }

  return getAllowedOrigins().includes(originUrl.origin);
}

/* =========================
   THROTTLE — reserve-then-verify, allowlisted accounts only (S4). One
   atomic upsert per attempt; the read-back count is compared BEFORE the
   secret is ever touched.
========================= */

async function reserveThrottleAttempt(email) {
  const normalized = String(email || "").trim().toLowerCase();
  const rows = await sql`
    insert into admin_auth_throttle (email, window_start, attempt_count)
    values (${normalized}, now(), 1)
    on conflict (email) do update
      set attempt_count = case
            when admin_auth_throttle.window_start < now() - interval '15 minutes'
              then 1
            else admin_auth_throttle.attempt_count + 1
          end,
          window_start = case
            when admin_auth_throttle.window_start < now() - interval '15 minutes'
              then now()
            else admin_auth_throttle.window_start
          end
    returning attempt_count
  `;
  return rows[0]?.attempt_count ?? 0;
}

async function resetThrottle(email) {
  const normalized = String(email || "").trim().toLowerCase();
  await sql`
    update admin_auth_throttle
    set attempt_count = 0, window_start = now()
    where email = ${normalized}
  `;
}

/* =========================
   SECRET — constant-time comparison via Node's own crypto.timingSafeEqual.
   Both sides are hashed to fixed-length (32-byte) digests first so the
   buffers passed to timingSafeEqual are always equal length regardless of
   the raw secret's own length (S5).
========================= */

function getConfiguredSecret() {
  const secret = process.env.ADMIN_ACCESS_PASSWORD;
  if (!secret || String(secret).length < 16) return null;
  return String(secret);
}

function timingSafeSecretMatches(provided, configured) {
  if (typeof provided !== "string" || provided.length === 0) return false;
  const a = Buffer.from(sha256Hex(provided), "hex");
  const b = Buffer.from(sha256Hex(configured), "hex");
  return crypto.timingSafeEqual(a, b);
}

/* =========================
   VERIFY PASSWORD — the verify-POST handler's core logic. Never logs the
   raw secret or request body. Uniform generic failure for "non-admin
   email" and "wrong secret from an allowlisted account" (S7) so a verify
   attempt can never be used to discover which emails are admins.
========================= */

export async function verifyAdminPassword(req, providedSecret) {
  const me = await getMeFromRequest(req);
  const email = me?.user?.email;
  const rawSessionToken = getCookie(req, SESSION_COOKIE);

  const genericFailure = { ok: false, code: "verification_failed" };
  const unavailable = { ok: false, code: "admin_unavailable" };

  if (!email || !rawSessionToken) {
    return genericFailure;
  }

  const configuredSecret = getConfiguredSecret();
  if (!configuredSecret) {
    console.error(
      "[adminAuth] ADMIN_ACCESS_PASSWORD is missing or shorter than 16 characters"
    );
    return unavailable;
  }

  const admin = isAdminEmail(email);

  if (admin) {
    let attemptCount;
    try {
      attemptCount = await reserveThrottleAttempt(email);
    } catch (err) {
      if (isSchemaNotAppliedError(err)) {
        console.error("[adminAuth] admin_auth_throttle table missing — admin web auth unavailable");
      } else {
        console.error(
          "[adminAuth] throttle reserve failed:",
          err?.constructor?.name,
          err?.code
        );
      }
      return unavailable;
    }

    if (attemptCount > THROTTLE_MAX_ATTEMPTS) {
      return { ok: false, code: "throttled" };
    }
  }

  if (!admin || !timingSafeSecretMatches(providedSecret, configuredSecret)) {
    return genericFailure;
  }

  try {
    await resetThrottle(email);

    const token = crypto.randomBytes(32).toString("hex");
    const tokenHash = sha256Hex(token);
    const sessionTokenHash = sha256Hex(rawSessionToken);

    await sql`
      insert into admin_proof (token_hash, session_token_hash, user_id, credential_version, expires_at)
      values (${tokenHash}, ${sessionTokenHash}, ${me.user.id}, ${credentialVersion()}, now() + interval '1 hour')
    `;

    return { ok: true, token };
  } catch (err) {
    if (isSchemaNotAppliedError(err)) {
      console.error("[adminAuth] admin_proof table missing — admin web auth unavailable");
    } else {
      console.error("[adminAuth] issuing admin proof failed:", err?.constructor?.name, err?.code);
    }
    return unavailable;
  }
}

/* =========================
   VERIFY REQUEST — re-validated on EVERY admin request via one SQL join:
   the proof (not revoked, not expired) AND the exact session it was bound
   to (not revoked, not expired) AND the session user's CURRENT email still
   allowlisted (checked fresh in JS, never cached on the proof row) AND the
   credential version matching the currently configured one (S2/S5).
========================= */

export async function verifyAdminRequest(req) {
  const proofToken = getCookie(req, ADMIN_PROOF_COOKIE);
  const rawSessionToken = getCookie(req, SESSION_COOKIE);

  if (!proofToken || !rawSessionToken) {
    return { verified: false };
  }

  const tokenHash = sha256Hex(proofToken);
  const sessionTokenHash = sha256Hex(rawSessionToken);

  let rows;
  try {
    rows = await sql`
      select ap.user_id, ap.credential_version, u.email
      from admin_proof ap
      join user_session s on s.token_hash = ap.session_token_hash
      join app_user u on u.id = ap.user_id
      where ap.token_hash = ${tokenHash}
        and ap.session_token_hash = ${sessionTokenHash}
        and ap.revoked_at is null
        and ap.expires_at > now()
        and s.token_hash = ${sessionTokenHash}
        and s.revoked_at is null
        and s.expires_at > now()
      limit 1
    `;
  } catch (err) {
    if (isSchemaNotAppliedError(err)) {
      console.error("[adminAuth] admin_proof/user_session schema missing — admin verification unavailable");
    } else {
      console.error("[adminAuth] verifyAdminRequest query failed:", err?.constructor?.name, err?.code);
    }
    return { verified: false };
  }

  const row = rows[0];
  if (!row) return { verified: false };
  if (row.credential_version !== credentialVersion()) return { verified: false };
  if (!isAdminEmail(row.email)) return { verified: false };

  return { verified: true, me: { user: { id: row.user_id, email: row.email } } };
}

/* =========================
   REVOCATION — admin-lock (revoke the current proof only) and regular
   logout (revoke every proof bound to the session being logged out) both
   need this. Errors are swallowed (logged only) so a revoke failure never
   blocks the cookie clear / logout itself.
========================= */

export async function revokeAdminProofByProofToken(req) {
  const proofToken = getCookie(req, ADMIN_PROOF_COOKIE);
  if (!proofToken) return;

  const tokenHash = sha256Hex(proofToken);
  try {
    await sql`
      update admin_proof set revoked_at = now()
      where token_hash = ${tokenHash} and revoked_at is null
    `;
  } catch (err) {
    if (!isSchemaNotAppliedError(err)) {
      console.error(
        "[adminAuth] revokeAdminProofByProofToken failed:",
        err?.constructor?.name,
        err?.code
      );
    }
  }
}

export async function revokeAdminProofsForSessionToken(rawSessionToken) {
  if (!rawSessionToken) return;

  const sessionTokenHash = sha256Hex(rawSessionToken);
  try {
    await sql`
      update admin_proof set revoked_at = now()
      where session_token_hash = ${sessionTokenHash} and revoked_at is null
    `;
  } catch (err) {
    if (!isSchemaNotAppliedError(err)) {
      console.error(
        "[adminAuth] revokeAdminProofsForSessionToken failed:",
        err?.constructor?.name,
        err?.code
      );
    }
  }
}
