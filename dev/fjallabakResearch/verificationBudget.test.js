import { describe, it, expect, beforeEach, afterEach } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createVerificationBudget } from "./verificationBudget.js";

// Always a fresh temp dir per test -- NEVER the real
// .local-artifacts/ticket-507 directory, so a test can never create a
// stray marker that would permanently (and falsely) block the owner's
// real future verification run.
let tmpDir;

beforeEach(() => {
  tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "fjallabak-verify-test-"));
});

afterEach(() => {
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

describe("createVerificationBudget", () => {
  it("allows exactly one attempt per id, then refuses forever", () => {
    const budget = createVerificationBudget({ dir: tmpDir });
    expect(budget.hasAttempted("FB-07")).toBe(false);
    expect(budget.recordAttempt("FB-07")).toBe(true);
    expect(budget.hasAttempted("FB-07")).toBe(true);
    expect(budget.recordAttempt("FB-07")).toBe(false); // already exists -> refused
  });

  it("tracks each point id independently", () => {
    const budget = createVerificationBudget({ dir: tmpDir });
    expect(budget.recordAttempt("FB-07")).toBe(true);
    expect(budget.hasAttempted("FB-08")).toBe(false);
    expect(budget.recordAttempt("FB-08")).toBe(true);
  });

  it("survives across a fresh budget instance pointed at the same dir (restart simulation)", () => {
    const first = createVerificationBudget({ dir: tmpDir });
    first.recordAttempt("FB-07");

    const second = createVerificationBudget({ dir: tmpDir });
    expect(second.hasAttempted("FB-07")).toBe(true);
    expect(second.recordAttempt("FB-07")).toBe(false);
  });

  it("marker file contains only a parseable UTC timestamp, never coordinates/keys", () => {
    const budget = createVerificationBudget({ dir: tmpDir });
    budget.recordAttempt("FB-08");
    const content = fs.readFileSync(budget.markerPath("FB-08"), "utf-8");
    expect(Number.isNaN(Date.parse(content))).toBe(false);
    expect(content).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
  });
});
