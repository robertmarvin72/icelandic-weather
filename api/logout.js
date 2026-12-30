import postgres from "postgres";
import crypto from "crypto";
import { sessionCookieClearVariants } from "./_lib/setCookie.js";
import { adminProofClearCookieString, revokeAdminProofsForSessionToken } from "./_lib/adminAuth.js";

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

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.status(405).json({ ok: false, error: "Method not allowed" });
    return;
  }

  try {
    const rawToken = getCookie(req, SESSION_COOKIE);

    if (rawToken) {
      const tokenHash = sha256Hex(rawToken);
      await sql`
        update user_session
        set revoked_at = now()
        where token_hash = ${tokenHash}
          and revoked_at is null
      `;
      // Step A (#433) — a regular logout also invalidates any admin proof
      // bound to this session. Errors inside are already swallowed/logged
      // there, so this never blocks the ordinary logout flow below.
      await revokeAdminProofsForSessionToken(rawToken);
    }

    setCombinedClearCookies(res, req.headers?.host);
    res.status(200).json({ ok: true });
  } catch {
    // still clear cookies even if revoke fails
    setCombinedClearCookies(res, req.headers?.host);
    res.status(200).json({ ok: true, note: "Cookie cleared; revoke may have failed" });
  }
}

// Clears the session cookie AND the separate admin-proof cookie in a single
// Set-Cookie header call — a second res.setHeader("Set-Cookie", ...) call
// would overwrite the first rather than append to it.
function setCombinedClearCookies(res, requestHost) {
  res.setHeader("Set-Cookie", [
    ...sessionCookieClearVariants(requestHost),
    adminProofClearCookieString(requestHost),
  ]);
}
