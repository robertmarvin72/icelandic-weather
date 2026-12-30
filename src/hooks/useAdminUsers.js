import { useCallback, useState } from "react";

// Ticket #433, Step B — bounded admin user list + temporary Pro
// grant/revoke. Mirrors useAdminBlogPosts.js's own fetch conventions.
//
// Owner feedback (live testing): the original exact-match server search
// felt broken/unfriendly for a page of ~100+ users. Fixed by fetching one
// bounded page (api/admin.js's USERS_LIST_LIMIT) and filtering it live,
// client-side, as the admin types — no per-keystroke network round trip.
// The server's own exact-UUID/exact-email `search` param still exists and
// is still exercised by its own tests; this hook just no longer sends it.
export function useAdminUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [mutatingId, setMutatingId] = useState(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "listUsers" }),
      });

      const json = await res.json().catch(() => ({}));

      if (!res.ok || !json?.ok) {
        throw new Error(json?.error || "Failed to load users");
      }

      setUsers(Array.isArray(json.users) ? json.users : []);
    } catch (err) {
      setError(err?.message || "Failed to load users");
    } finally {
      setLoading(false);
    }
  }, []);

  const grantPro = useCallback(async (userId, expiresAtIso, reason) => {
    setMutatingId(userId);
    setError("");

    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "grantUserPro", userId, expiresAt: expiresAtIso, reason }),
      });

      const json = await res.json().catch(() => ({}));

      if (!res.ok || !json?.ok) {
        return { ok: false, error: json?.error || "Failed to grant temporary Pro access" };
      }

      setUsers((prev) =>
        prev.map((u) =>
          u.id === userId
            ? {
                ...u,
                pro: true,
                manual: true,
                accessSource: u.paid ? "paid_and_manual" : "manual",
                manualGrant: { expiresAt: json.grant.expiresAt, revokedAt: null },
              }
            : u
        )
      );

      return { ok: true };
    } catch (err) {
      return { ok: false, error: err?.message || "Failed to grant temporary Pro access" };
    } finally {
      setMutatingId(null);
    }
  }, []);

  const revokePro = useCallback(async (userId) => {
    setMutatingId(userId);
    setError("");

    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "revokeUserPro", userId }),
      });

      const json = await res.json().catch(() => ({}));

      if (!res.ok || !json?.ok) {
        return { ok: false, error: json?.error || "Failed to revoke temporary Pro access" };
      }

      setUsers((prev) =>
        prev.map((u) =>
          u.id === userId
            ? {
                ...u,
                manual: false,
                pro: u.paid,
                accessSource: u.paid ? "paid" : "free",
                manualGrant: u.manualGrant ? { ...u.manualGrant, revokedAt: json.revokedAt } : null,
              }
            : u
        )
      );

      return { ok: true };
    } catch (err) {
      return { ok: false, error: err?.message || "Failed to revoke temporary Pro access" };
    } finally {
      setMutatingId(null);
    }
  }, []);

  return { users, loading, mutatingId, error, load, grantPro, revokePro };
}
