// scripts/proGrantLib.mjs
// Ticket #433 — pure/injectable operations for the local operator Pro-grant
// command. Importing this file must never read POSTGRES_URL, open a DB
// connection, or import anything from api/ — every function here takes an
// already-connected, injected `sql` tagged-template function (or none at
// all, for the pure validation/formatting helpers). The connection itself
// is only ever created in scripts/proGrant.mjs's main().

export class CliError extends Error {
  constructor(message) {
    super(message);
    this.name = "CliError";
  }
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Strict ISO-8601 instant with an explicit Z or numeric UTC offset. A bare
// "2027-06-01" or an offset-less "2027-06-01T00:00:00" is rejected rather
// than silently parsed as local time (that ambiguity is exactly the kind of
// typo this preview step exists to catch before --apply).
const STRICT_ISO_ZONE_RE =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,6})?(Z|[+-]\d{2}:\d{2})$/;

const SUBCOMMANDS = new Set(["status", "grant", "revoke"]);
const VALUE_FLAGS = ["--user", "--expires", "--reason", "--operator"];
const ALL_FLAG_TOKENS = [...VALUE_FLAGS, "--apply", "--help", "-h"];

export const HELP_TEXT = `proGrant — local operator command for temporary ordinary Pro access (Ticket #433)

Requires POSTGRES_URL in the environment (the same trusted DB credential the
deployed app uses). There is no public endpoint or admin UI for this; the
privileged boundary is possession of that credential, never a role or email.

Usage:
  node scripts/proGrant.mjs --help
  node scripts/proGrant.mjs status --user <uuid-or-email>
  node scripts/proGrant.mjs grant  --user <uuid-or-email> --expires <ISO-8601, e.g. 2027-06-01T00:00:00Z> --reason "<1-500 chars>" --operator "<self-reported name, 1-200 chars>" [--apply]
  node scripts/proGrant.mjs revoke --user <uuid-or-email> [--apply]

grant/revoke default to a no-write PREVIEW (resolved target + intended
change only). Pass --apply to actually write.

--operator is self-reported audit text, not an authentication mechanism.

Depends on docs/payments/sql/user_pro_grant.sql, which must be applied to
the database first — this command fails with a clear "schema not applied"
error otherwise (it never silently treats that as "no grant").

Known limitation: this does not establish that the resolved email's current
owner is who the operator intends — the app's own login flow has never
verified email ownership either. Only grant to an email you already trust.
`;

// ── argument parsing ────────────────────────────────────────────────────

export function parseArgs(argv) {
  const args = [...(argv || [])];
  if (args.length === 0 || args[0] === "--help" || args[0] === "-h") {
    return { help: true };
  }

  const subcommand = args.shift();
  if (!SUBCOMMANDS.has(subcommand)) {
    throw new CliError(
      `Unknown subcommand ${JSON.stringify(subcommand)}. Expected one of: status, grant, revoke, --help.`
    );
  }

  const flags = { user: null, expires: null, reason: null, operator: null, apply: false };
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === "--apply") {
      flags.apply = true;
      continue;
    }
    if (a === "--help" || a === "-h") {
      return { help: true };
    }
    if (VALUE_FLAGS.includes(a)) {
      const value = args[i + 1];
      if (value === undefined || ALL_FLAG_TOKENS.includes(value)) {
        throw new CliError(`${a} requires a value.`);
      }
      flags[a.slice(2)] = value;
      i += 1;
      continue;
    }
    throw new CliError(`Unknown flag ${JSON.stringify(a)}.`);
  }

  if (!flags.user) throw new CliError("--user <uuid-or-email> is required.");

  if (subcommand === "grant") {
    if (!flags.expires) throw new CliError('grant requires --expires <ISO-8601 with Z or numeric offset>.');
    if (!flags.reason) throw new CliError('grant requires --reason "<1-500 chars>".');
    if (!flags.operator) {
      throw new CliError(
        'grant requires --operator "<name>" (self-reported audit text, not authentication).'
      );
    }
  }

  return { help: false, subcommand, ...flags };
}

// ── validation / formatting (pure) ──────────────────────────────────────

export function validateExpiry(raw, now = new Date()) {
  const input = String(raw ?? "").trim();
  if (!STRICT_ISO_ZONE_RE.test(input)) {
    throw new CliError(
      `--expires must be an ISO-8601 instant with an explicit Z or numeric offset (e.g. 2027-06-01T00:00:00Z). Got: ${JSON.stringify(raw)}`
    );
  }
  // Validate local calendar fields before Date can normalize Feb 30 or 24:00.
  const [year, month, day, hour, minute, second] = input.slice(0, 19).split(/[-T:]/).map(Number);
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const daysInMonth = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  if (month < 1 || month > 12 || day < 1 || day > daysInMonth[month - 1] ||
      hour > 23 || minute > 59 || second > 59) {
    throw new CliError(`--expires is not a valid calendar date/time: ${JSON.stringify(raw)}`);
  }
  const parsed = new Date(input);
  if (Number.isNaN(parsed.getTime())) {
    throw new CliError(`--expires is not a valid calendar date/time: ${JSON.stringify(raw)}`);
  }
  if (parsed.getTime() <= now.getTime()) {
    throw new CliError(
      `--expires must be strictly in the future (got ${parsed.toISOString()}, now is ${now.toISOString()}).`
    );
  }
  return parsed;
}

export function validateReason(raw) {
  const trimmed = String(raw ?? "").trim();
  if (trimmed.length < 1 || trimmed.length > 500) {
    throw new CliError(`--reason must be 1-500 characters after trimming (got ${trimmed.length}).`);
  }
  return trimmed;
}

export function validateOperator(raw) {
  const trimmed = String(raw ?? "").trim();
  if (trimmed.length < 1 || trimmed.length > 200) {
    throw new CliError(
      `--operator must be 1-200 characters after trimming (got ${trimmed.length}). This is self-asserted audit text, not an authentication mechanism.`
    );
  }
  return trimmed;
}

export function formatExpiryPreview(parsedDate, now = new Date()) {
  const msRemaining = parsedDate.getTime() - now.getTime();
  const daysRemaining = Math.floor(msRemaining / (24 * 60 * 60 * 1000));
  return `${parsedDate.toISOString()} (${daysRemaining} day${daysRemaining === 1 ? "" : "s"} from now)`;
}

export function isSchemaNotAppliedError(err) {
  return err?.code === "42P01"; // Postgres: undefined_table
}

// ── DB operations (take an injected `sql` tagged-template fn) ───────────

export async function resolveUser(sql, idOrEmailRaw) {
  const input = String(idOrEmailRaw ?? "").trim();
  if (!input) throw new CliError("--user <uuid-or-email> is required.");

  if (UUID_RE.test(input)) {
    const rows = await sql`
      select id, email, created_at
      from app_user
      where id = ${input}
      limit 1
    `;
    if (!rows[0]) throw new CliError(`No user found with id ${input}.`);
    return rows[0];
  }

  const normalized = input.toLowerCase();
  const rows = await sql`
    select id, email, created_at
    from app_user
    where lower(trim(email)) = ${normalized}
  `;
  if (rows.length === 0) throw new CliError(`No user found with email ${input}.`);
  if (rows.length > 1) {
    const list = rows.map((r) => `  - id=${r.id} created_at=${r.created_at}`).join("\n");
    throw new CliError(
      `Multiple users match email ${input} (case-insensitive, trimmed). Re-run with an exact --user <uuid> instead:\n${list}`
    );
  }
  return rows[0];
}

export async function getGrantStatus(sql, userId, now = new Date()) {
  const rows = await sql`
    select user_id, expires_at, reason, granted_by, granted_at, revoked_at
    from user_pro_grant
    where user_id = ${userId}
    limit 1
  `;
  const row = rows[0];
  if (!row) return { state: "none", row: null };
  if (row.revoked_at) return { state: "revoked", row };
  const active = new Date(row.expires_at).getTime() > now.getTime();
  return { state: active ? "active" : "expired", row };
}

export async function applyGrant(sql, { userId, expiresAt, reason, operator }) {
  const rows = await sql`
    insert into user_pro_grant (user_id, expires_at, reason, granted_by)
    values (${userId}, ${expiresAt}, ${reason}, ${operator})
    on conflict (user_id) do update set
      expires_at = excluded.expires_at,
      reason = excluded.reason,
      granted_by = excluded.granted_by,
      revoked_at = null
    returning user_id, expires_at, reason, granted_by, granted_at, revoked_at
  `;
  return rows[0];
}

export async function applyRevoke(sql, userId) {
  const rows = await sql`
    update user_pro_grant
    set revoked_at = now()
    where user_id = ${userId}
      and revoked_at is null
    returning user_id, revoked_at
  `;
  return rows[0] || null; // null => idempotent no-op (no row, or already revoked)
}
