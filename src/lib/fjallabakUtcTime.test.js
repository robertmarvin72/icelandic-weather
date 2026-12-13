import { describe, it, expect } from "vitest";
import {
  parseUtcIso,
  canonicalUtcIso,
  normalizeToCanonicalUtcIso,
  isSameUtcInstant,
  indexOfUtcTime,
  buildExpectedUtcHours,
} from "./fjallabakUtcTime";

describe("parseUtcIso", () => {
  it("treats an offset-less timestamp as UTC, not host-local (the H1 regression)", () => {
    expect(parseUtcIso("2026-01-07T06:00")).toBe(Date.UTC(2026, 0, 7, 6, 0, 0, 0));
  });

  it("parses a full ISO-Z timestamp with milliseconds", () => {
    expect(parseUtcIso("2026-01-07T06:00:00.000Z")).toBe(Date.UTC(2026, 0, 7, 6, 0, 0, 0));
  });

  it("parses a non-UTC numeric offset correctly", () => {
    // 08:00+02:00 is 06:00 UTC
    expect(parseUtcIso("2026-01-07T08:00:00+02:00")).toBe(Date.UTC(2026, 0, 7, 6, 0, 0, 0));
    // 01:00-05:00 is 06:00 UTC
    expect(parseUtcIso("2026-01-07T01:00:00-05:00")).toBe(Date.UTC(2026, 0, 7, 6, 0, 0, 0));
  });

  it("rejects malformed/out-of-range timestamps instead of silently correcting them", () => {
    expect(Number.isNaN(parseUtcIso("not-a-date"))).toBe(true);
    expect(Number.isNaN(parseUtcIso("2026-02-30T00:00:00Z"))).toBe(true); // Feb 30 does not exist
    expect(Number.isNaN(parseUtcIso("2026-13-01T00:00:00Z"))).toBe(true); // month 13
    expect(Number.isNaN(parseUtcIso("2026-01-07T25:00:00Z"))).toBe(true); // hour 25
    expect(Number.isNaN(parseUtcIso(null))).toBe(true);
    expect(Number.isNaN(parseUtcIso(undefined))).toBe(true);
  });
});

describe("canonicalUtcIso / normalizeToCanonicalUtcIso", () => {
  it("round-trips different valid spellings of the same instant to one canonical string", () => {
    const a = normalizeToCanonicalUtcIso("2026-01-07T06:00");
    const b = normalizeToCanonicalUtcIso("2026-01-07T06:00:00Z");
    const c = normalizeToCanonicalUtcIso("2026-01-07T06:00:00.000Z");
    expect(a).toBe(b);
    expect(b).toBe(c);
    expect(a).toBe("2026-01-07T06:00:00.000Z");
  });

  it("returns null for a non-finite/invalid input", () => {
    expect(canonicalUtcIso(NaN)).toBe(null);
    expect(normalizeToCanonicalUtcIso("garbage")).toBe(null);
  });
});

describe("isSameUtcInstant", () => {
  it("is true only for genuinely equal instants, false for any malformed input", () => {
    expect(isSameUtcInstant("2026-01-07T06:00", "2026-01-07T06:00:00Z")).toBe(true);
    expect(isSameUtcInstant("2026-01-07T06:00", "2026-01-07T07:00")).toBe(false);
    expect(isSameUtcInstant("garbage", "2026-01-07T06:00")).toBe(false);
  });
});

describe("indexOfUtcTime", () => {
  it("finds the exact instant regardless of spelling, never a nearest-match fallback", () => {
    const times = ["2026-01-07T05:00", "2026-01-07T06:00", "2026-01-07T07:00"];
    expect(indexOfUtcTime(times, "2026-01-07T06:00:00.000Z")).toBe(1);
    expect(indexOfUtcTime(times, "2026-01-07T06:30")).toBe(-1); // no nearest-match
    expect(indexOfUtcTime(times, "garbage")).toBe(-1);
    expect(indexOfUtcTime(null, "2026-01-07T06:00")).toBe(-1);
  });
});

describe("buildExpectedUtcHours", () => {
  it("builds exactly 168 consecutive UTC hours starting 4 days before the anchor's own UTC date", () => {
    const anchor = "2026-01-07T06:00:00Z"; // Jan 7, so start = Jan 3 00:00Z
    const hours = buildExpectedUtcHours(anchor);
    expect(hours).toHaveLength(168);
    expect(hours[0]).toBe("2026-01-03T00:00:00.000Z");
    expect(hours[hours.length - 1]).toBe("2026-01-09T23:00:00.000Z");
    // anchor itself must be present at the expected position (today's midnight + 4*24 + anchor's own hour)
    expect(hours[4 * 24 + 6]).toBe("2026-01-07T06:00:00.000Z");
  });

  it("returns null for an unparseable anchor", () => {
    expect(buildExpectedUtcHours("garbage")).toBe(null);
  });

  it("is anchored to the SAME UTC calendar day regardless of host TZ interpretation risk (uses parseUtcIso internally)", () => {
    // Anchor near UTC midnight -- a host-local misinterpretation would shift the UTC calendar date used for the 4-day start.
    const anchor = "2026-03-05T00:00:00Z";
    const hours = buildExpectedUtcHours(anchor);
    expect(hours[0]).toBe("2026-03-01T00:00:00.000Z");
  });
});
