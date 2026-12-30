-- user_pro_grant: one row per user, a temporary manually-granted ordinary
-- Pro access window (Ticket #433 — e.g. SVEF reviewer access). Written
-- ONLY by the local operator command (scripts/proGrant.mjs), never by any
-- public endpoint or admin UI. Overwrites the previous reason/expiry on a
-- regrant (upsert on user_id) -- this is not an audit-history table.
--
-- NOT APPLIED — owner applies manually. No automated DDL/grant is run by
-- any agent.

CREATE TABLE user_pro_grant (
  user_id      uuid         PRIMARY KEY REFERENCES app_user(id),
  expires_at   timestamptz  NOT NULL,
  reason       text         NOT NULL CHECK (char_length(trim(reason)) BETWEEN 1 AND 500),
  granted_by   text         NOT NULL,
  granted_at   timestamptz  NOT NULL DEFAULT now(),
  revoked_at   timestamptz
);

CREATE INDEX user_pro_grant_active_idx ON user_pro_grant (user_id, expires_at) WHERE revoked_at IS NULL;
