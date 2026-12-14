// src/config/researchQuizCsp.test.js
//
// Targeted config/security regression test for the #395 CSP change. No
// project-wide CSP existed before this ticket (audited — see
// docs/research/decision-quiz/README.md); this asserts the header is
// scoped to exactly the one unlisted research route, restricts only
// connect-src to the exact audited Apps Script origins, and does not
// introduce a broad wildcard or touch any unrelated directive/route.
//
// #511 added two further `headers` entries (X-Robots-Tag: noindex for
// /research/fjallabak and its trailing-slash variant) — found here by
// `source`, not array position/length, so this test keeps verifying the
// #395 rule is untouched regardless of what else vercel.json's `headers`
// array later grows to contain ("Prófa að aðrar síður haldi sínum
// hausum" — other pages keep their own headers).

import { describe, it, expect } from "vitest";
import fs from "fs";
import path from "path";

function readVercelConfig() {
  const raw = fs.readFileSync(path.join(process.cwd(), "vercel.json"), "utf8");
  return JSON.parse(raw);
}

function findHeaderRule(config, source) {
  return config.headers.find((rule) => rule.source === source);
}

describe("vercel.json — research quiz CSP scoping", () => {
  it("still defines exactly one headers rule for /research/decision-quiz (found by source, not position)", () => {
    const config = readVercelConfig();
    expect(Array.isArray(config.headers)).toBe(true);
    const matches = config.headers.filter((rule) => rule.source === "/research/decision-quiz");
    expect(matches).toHaveLength(1);
  });

  it("sets only a Content-Security-Policy header, with only a connect-src directive", () => {
    const config = readVercelConfig();
    const rule = findHeaderRule(config, "/research/decision-quiz");
    expect(rule.headers).toHaveLength(1);
    expect(rule.headers[0].key).toBe("Content-Security-Policy");
    expect(rule.headers[0].value.trim().startsWith("connect-src ")).toBe(true);
    // Only one directive — no default-src/script-src/unsafe-*/other directives touched.
    expect(rule.headers[0].value.split(";").length).toBe(1);
  });

  it("allow-lists only 'self' and the two exact audited Apps Script origins — no wildcard, no unrelated origin", () => {
    const config = readVercelConfig();
    const value = findHeaderRule(config, "/research/decision-quiz").headers[0].value;
    const sources = value.replace("connect-src", "").trim().split(/\s+/);
    expect(sources.sort()).toEqual(
      ["'self'", "https://script.google.com", "https://script.googleusercontent.com"].sort(),
    );
    expect(value).not.toMatch(/\*/);
  });
});

describe("vercel.json — Fjallabak research noindex header (#511)", () => {
  it("sets X-Robots-Tag: noindex for /research/fjallabak and its trailing-slash variant, nothing else", () => {
    const config = readVercelConfig();
    for (const source of ["/research/fjallabak", "/research/fjallabak/"]) {
      const rule = findHeaderRule(config, source);
      expect(rule).toBeDefined();
      expect(rule.headers).toHaveLength(1);
      expect(rule.headers[0]).toEqual({ key: "X-Robots-Tag", value: "noindex" });
    }
  });

  it("does not add a global/catch-all noindex rule or touch robots.txt (no robots.txt exists in public/)", () => {
    const config = readVercelConfig();
    const noindexRules = config.headers.filter((rule) => rule.headers.some((h) => h.key === "X-Robots-Tag"));
    expect(noindexRules.map((r) => r.source).sort()).toEqual(["/research/fjallabak", "/research/fjallabak/"]);
    expect(fs.existsSync(path.join(process.cwd(), "public", "robots.txt"))).toBe(false);
  });
});
