#!/usr/bin/env node
// scripts/proGrant.mjs
// Ticket #433 — local operator command to grant/status/revoke a temporary
// ordinary-Pro access window for an already-registered user. Run under
// existing trusted database operator access (POSTGRES_URL); there is no
// public endpoint or admin UI for this, and the app's own admin-email guard
// is never consulted here. See docs/payments/sql/user_pro_grant.sql for the
// (NOT YET APPLIED) schema this command depends on.
//
// Usage:
//   node scripts/proGrant.mjs --help
//   node scripts/proGrant.mjs status --user <uuid-or-email>
//   node scripts/proGrant.mjs grant  --user <uuid-or-email> --expires <ISO-8601, e.g. 2027-06-01T00:00:00Z> --reason "<text>" --operator "<name>" [--apply]
//   node scripts/proGrant.mjs revoke --user <uuid-or-email> [--apply]
//
// grant/revoke default to a no-write PREVIEW; --apply is required to
// actually write. --operator is self-reported audit text, not an
// authentication mechanism — possession of POSTGRES_URL is the real
// privileged boundary.
//
// KNOWN LIMITATION (do not "fix" by shortening the expiry window): granting
// to an email does not verify that its current owner is who the operator
// intends. This app's own login-email flow has never verified email
// ownership either, so this residual identity risk is pre-existing, not
// introduced here. Only grant to an email you already trust was entered by
// its real owner.

import postgres from "postgres";
import {
  parseArgs,
  HELP_TEXT,
  resolveUser,
  getGrantStatus,
  applyGrant,
  applyRevoke,
  validateExpiry,
  validateReason,
  validateOperator,
  formatExpiryPreview,
  isSchemaNotAppliedError,
  CliError,
} from "./proGrantLib.mjs";

function describeUser(u) {
  return `${u.email} (${u.id}), created ${new Date(u.created_at).toISOString()}`;
}

async function main() {
  const parsed = parseArgs(process.argv.slice(2));
  if (parsed.help) {
    console.log(HELP_TEXT);
    return;
  }

  // Validate pure, DB-independent fields before any connection is opened.
  let expiresAt = null;
  let reason = null;
  let operator = null;
  if (parsed.subcommand === "grant") {
    expiresAt = validateExpiry(parsed.expires);
    reason = validateReason(parsed.reason);
    operator = validateOperator(parsed.operator);
  }

  if (!process.env.POSTGRES_URL) {
    throw new CliError(
      "POSTGRES_URL is not set. This command requires the same trusted database credential the deployed app uses; it is never read from a committed file."
    );
  }

  const sql = postgres(process.env.POSTGRES_URL, { ssl: "require" });

  try {
    const target = await resolveUser(sql, parsed.user);
    console.log(`Resolved user: ${describeUser(target)}`);

    if (parsed.subcommand === "status") {
      const result = await getGrantStatus(sql, target.id);
      if (result.state === "none") {
        console.log("Manual grant: none.");
        return;
      }
      const row = result.row;
      console.log(`Manual grant: ${result.state}.`);
      console.log(`  expires_at:  ${formatExpiryPreview(new Date(row.expires_at))}`);
      console.log(`  reason:      ${row.reason}`);
      console.log(`  granted_by:  ${row.granted_by}`);
      console.log(`  granted_at:  ${new Date(row.granted_at).toISOString()}`);
      if (row.revoked_at) console.log(`  revoked_at:  ${new Date(row.revoked_at).toISOString()}`);
      return;
    }

    if (parsed.subcommand === "grant") {
      console.log(`Intended expiry: ${formatExpiryPreview(expiresAt)}`);
      console.log(`Reason: ${reason}`);
      console.log(`Operator (self-reported, not authentication): ${operator}`);

      if (!parsed.apply) {
        console.log("Preview only — no write performed. Re-run with --apply to grant.");
        return;
      }

      const row = await applyGrant(sql, { userId: target.id, expiresAt, reason, operator });
      console.log(`Granted. Active until ${new Date(row.expires_at).toISOString()}.`);
      return;
    }

    if (parsed.subcommand === "revoke") {
      const existing = await getGrantStatus(sql, target.id);
      if (existing.state === "none") {
        console.log("No manual grant exists for this user — nothing to revoke.");
        return;
      }
      if (existing.state === "revoked") {
        console.log(
          `Manual grant is already revoked (at ${new Date(existing.row.revoked_at).toISOString()}) — nothing to do.`
        );
        return;
      }
      console.log(
        `Current grant: ${existing.state}, expires_at ${new Date(existing.row.expires_at).toISOString()}.`
      );

      if (!parsed.apply) {
        console.log("Preview only — no write performed. Re-run with --apply to revoke.");
        return;
      }

      const revoked = await applyRevoke(sql, target.id);
      if (!revoked) {
        console.log("No active grant row to revoke (possibly revoked concurrently) — treated as a no-op.");
        return;
      }
      console.log(`Revoked at ${new Date(revoked.revoked_at).toISOString()}.`);
      return;
    }
  } finally {
    await sql.end();
  }
}

main().catch((err) => {
  if (err instanceof CliError) {
    console.error(`Error: ${err.message}`);
  } else if (isSchemaNotAppliedError(err)) {
    console.error(
      "Error: schema not applied. Run docs/payments/sql/user_pro_grant.sql against this database first."
    );
  } else {
    // Never print the DB URL, driver error parameters, or the raw error
    // object/message — only the error class/code, per the approved scope.
    console.error(`Error: ${err?.constructor?.name || "UnknownError"}${err?.code ? ` (${err.code})` : ""}`);
  }
  process.exitCode = 1;
});
