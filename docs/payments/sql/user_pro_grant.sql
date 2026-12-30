-- user_pro_grant: one row per user, a temporary manually-granted ordinary
-- Pro access window (Ticket #433 — e.g. SVEF reviewer access). Written by
-- the local operator command (scripts/proGrant.mjs) and, as of the Step B
-- admin-ui round, by the verified-admin-only grant/revoke actions in
-- api/admin.js (both reuse the exact same validators/db-ops from
-- scripts/proGrantLib.mjs) — never by any public, unauthenticated endpoint.
-- Overwrites the previous reason/expiry on a regrant (upsert on user_id)
-- -- this is not an audit-history table.
--
-- NOT APPLIED (as a migration run by this repo's own tooling) — the owner
-- has reported applying this table manually already; this file remains the
-- reviewable schema artifact, not a live migration.

CREATE TABLE user_pro_grant (
  user_id      uuid         PRIMARY KEY REFERENCES app_user(id),
  expires_at   timestamptz  NOT NULL,
  reason       text         NOT NULL CHECK (char_length(trim(reason)) BETWEEN 1 AND 500),
  granted_by   text         NOT NULL,
  granted_at   timestamptz  NOT NULL DEFAULT now(),
  revoked_at   timestamptz
);

CREATE INDEX user_pro_grant_active_idx ON user_pro_grant (user_id, expires_at) WHERE revoked_at IS NULL;
