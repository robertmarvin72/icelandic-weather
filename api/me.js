// api/me.js
import { getMeFromRequest } from "./_lib/getMe.js";

// Ticket #433 — this response depends on the request's own session cookie
// (and now a manually-granted, time-limited access window), so it must
// never be cached or shared across users/requests — every branch below,
// including the method-not-allowed and error branches, sets the same
// private/no-store + Vary: Cookie pair already used by /api/campsites.
function setPrivateNoStoreHeaders(res) {
  res.setHeader("Cache-Control", "private, no-store");
  res.setHeader("Vary", "Cookie");
}

export default async function handler(req, res) {
  setPrivateNoStoreHeaders(res);

  if (req.method !== "GET") {
    res.status(405).json({ ok: false, error: "Method not allowed" });
    return;
  }

  try {
    const me = await getMeFromRequest(req);

    // ✅ Always return stable shape even when logged out
    if (!me) {
      res.status(200).json({
        ok: true,
        user: null,
        subscription: null,
        entitlements: {
          pro: false,
          proUntil: null,
          paid: false,
          manual: false,
          manualUntil: null,
          accessSource: "free",
        },
      });
      return;
    }

    res.status(200).json({
      ok: true,
      user: me.user,
      subscription: me.subscription,
      entitlements: me.entitlements,
    });
  } catch (e) {
    res.status(500).json({ ok: false, error: String(e?.message || e) });
  }
}
