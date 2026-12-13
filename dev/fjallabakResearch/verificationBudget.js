// dev/fjallabakResearch/verificationBudget.js
//
// Ticket #507, D2 -- persisted, restart-surviving live-call budget used
// ONLY while the agent-verification flag (FJALLABAK_RESEARCH_VERIFY) is
// active. One exclusive-create marker per point id; once a marker exists,
// that point is refused forever (no auto-delete, no override, no retry
// on failure/timeout) -- across the whole life of this `.local-artifacts`
// directory, not just one process. Owner demo-mode (flag unset) never
// touches this module at all.

import fs from "node:fs";
import path from "node:path";

/** `fsImpl` is injectable so tests use a temp directory, never the real one. */
export function createVerificationBudget({ dir, fsImpl = fs } = {}) {
  if (!dir) throw new Error("createVerificationBudget requires a dir");

  function markerPath(id) {
    return path.join(dir, `verify-${id}.marker`);
  }

  function hasAttempted(id) {
    return fsImpl.existsSync(markerPath(id));
  }

  /** Exclusive-create: returns true iff THIS call created the marker (attempt allowed). */
  function recordAttempt(id) {
    fsImpl.mkdirSync(dir, { recursive: true });
    try {
      const fd = fsImpl.openSync(markerPath(id), "wx");
      fsImpl.writeSync(fd, new Date().toISOString());
      fsImpl.closeSync(fd);
      return true;
    } catch (err) {
      if (err && err.code === "EEXIST") return false;
      throw err;
    }
  }

  return { hasAttempted, recordAttempt, markerPath };
}
