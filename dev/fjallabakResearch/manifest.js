// dev/fjallabakResearch/manifest.js
//
// Ticket #507 -- loads the two-point private manifest written by Step A
// (docs/ai/tasks/ticket-507/point-selection.md) from the already
// git-ignored `.local-artifacts/ticket-507/points-manifest.json`. This
// file is NEVER bundled, NEVER read from `src/`, and its coordinates are
// never echoed into a query string, localStorage, analytics/Sentry, logs
// or any tracked file -- only into the loopback JSON response body the
// dev-only middleware returns to the research page.

import fs from "node:fs";

const REQUIRED_FIELDS = ["id", "lat", "lon", "ele"];

/** `fsImpl` is injectable for tests (temp dir / fake file, never real coordinates). */
export function loadManifest(manifestPath, fsImpl = fs) {
  let raw;
  try {
    raw = fsImpl.readFileSync(manifestPath, "utf-8");
  } catch {
    return { ok: false, reason: "manifest_unreadable" };
  }

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: false, reason: "manifest_invalid_json" };
  }

  if (!Array.isArray(parsed) || parsed.length !== 2) {
    return { ok: false, reason: "manifest_wrong_shape" };
  }

  const ids = new Set();
  for (const point of parsed) {
    if (!point || typeof point !== "object") return { ok: false, reason: "manifest_wrong_shape" };
    for (const field of REQUIRED_FIELDS) {
      if (!(field in point)) return { ok: false, reason: "manifest_wrong_shape" };
    }
    if (typeof point.id !== "string" || !point.id) return { ok: false, reason: "manifest_wrong_shape" };
    if (![point.lat, point.lon, point.ele].every((v) => typeof v === "number" && Number.isFinite(v))) {
      return { ok: false, reason: "manifest_wrong_shape" };
    }
    ids.add(point.id);
  }
  if (ids.size !== 2) return { ok: false, reason: "manifest_duplicate_ids" };

  return { ok: true, points: parsed };
}
