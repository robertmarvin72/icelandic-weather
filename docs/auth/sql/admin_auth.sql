-- Admin re-authentication (Ticket #433, Step A). An ordinary email-session
-- login (api/login-email.js) does NOT prove mailbox ownership, so an
-- ADMIN_EMAILS allowlist plus that session cookie alone cannot authorize
-- any admin write. These tables back a SECOND, separate proof: possession
-- of a server-only secret (ADMIN_ACCESS_PASSWORD), checked on top of an
-- already-valid ordinary session whose email is allowlisted. This is
-- privileged ADMIN REAUTHENTICATION, not email verification or MFA, and it
-- does NOT fix the underlying email-login weakness for ordinary customer
-- accounts -- that limitation is unchanged and still stands.
--
-- NOT APPLIED -- owner applies manually. No automated DDL/grant is run by
-- any agent.

-- One row per issued admin proof. Bound to BOTH the exact session it was
-- issued for (session_token_hash, hashed the same way user_session.token_hash
-- already is) and a credential_version (see ADMIN_ACCESS_VERSION) so a
-- password rotation can invalidate every outstanding proof at once.
-- Re-validated on every admin request via a single join against user_session
-- (same token hash, not revoked, not expired) -- never trusted alone.
CREATE TABLE admin_proof (
  id                   uuid         PRIMARY KEY DEFAULT gen_random_uuid(),
  token_hash           text         NOT NULL UNIQUE,
  session_token_hash   text         NOT NULL,
  user_id              uuid         NOT NULL REFERENCES app_user(id),
  credential_version   text         NOT NULL,
  expires_at           timestamptz  NOT NULL,
  revoked_at           timestamptz,
  created_at           timestamptz  NOT NULL DEFAULT now()
);

CREATE INDEX admin_proof_token_idx ON admin_proof (token_hash) WHERE revoked_at IS NULL;
CREATE INDEX admin_proof_session_idx ON admin_proof (session_token_hash) WHERE revoked_at IS NULL;

-- Durable, bounded failed-attempt throttle for the admin password
-- challenge (max 8 attempts / 15 minutes), keyed ONLY by the ALLOWLISTED
-- account's email -- never by session id or client IP, and never written
-- at all for a non-allowlisted email. Reserve-then-verify: the caller
-- increments and reads this row back BEFORE comparing the secret, so
-- concurrent requests can never exceed the limit. A correct secret resets
-- the counter. Known accepted trade-off: anyone who knows the admin email
-- can lock the real admin out of the WEB admin UI for up to 15 minutes
-- (a denial-of-service risk, not an access/compromise risk) -- the local
-- CLI (scripts/proGrant.mjs) is completely unaffected by this throttle.
CREATE TABLE admin_auth_throttle (
  email          text         PRIMARY KEY,
  window_start   timestamptz  NOT NULL DEFAULT now(),
  attempt_count  int          NOT NULL DEFAULT 0
);
