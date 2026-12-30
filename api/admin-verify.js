// api/admin-verify.js
// Ticket #433, Step A — the password-challenge endpoint for privileged
// admin reauthentication. See api/_lib/adminAuth.js for the full contract
// (proof binding, throttle, origin/CSRF, uniform failure responses).
import {
  isAllowedAdminOrigin,
  verifyAdminPassword,
  setAdminProofCookie,
  clearAdminProofCookie,
  revokeAdminProofByProofToken,
} from "./_lib/adminAuth.js";

function setPrivateNoStoreHeaders(res) {
  res.setHeader("Cache-Control", "private, no-store");
}

export default async function handler(req, res) {
  setPrivateNoStoreHeaders(res);

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ ok: false, error: "Method not allowed" });
  }

  if (!isAllowedAdminOrigin(req)) {
    return res.status(403).json({ ok: false, error: "admin_verification_required" });
  }

  const { action, password } = req.body || {};

  if (action === "lock") {
    await revokeAdminProofByProofToken(req);
    clearAdminProofCookie(res, req.headers?.host);
    return res.status(200).json({ ok: true });
  }

  if (action === "verify") {
    const result = await verifyAdminPassword(req, password);

    if (!result.ok) {
      const status = result.code === "throttled" ? 429 : 403;
      return res.status(status).json({ ok: false, error: result.code });
    }

    setAdminProofCookie(res, result.token, req.headers?.host);
    return res.status(200).json({ ok: true });
  }

  return res.status(400).json({ ok: false, error: "Unknown action" });
}
