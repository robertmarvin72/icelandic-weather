// Ticket #518A — scoreSiteDay() withholds a day's whole score/class when
// its explicit, normalizer-origin windUnavailable/gustUnavailable flag is
// set, and scoreDaysWithRainStreak() preserves that withholding instead of
// reconstructing a numeric score from the 0-fallback. Guarding is done
// ONLY on these explicit flags (default false) — never on windMax/windGust
// being null by itself, so every existing caller that never sets them
// keeps its exact current behavior (including the retained leaderboard/
// Finder null-input-as-calm limitation, tested explicitly below).
import { describe, it, expect } from "vitest";
import { scoreSiteDay, scoreDaysWithRainStreak } from "./scoring";

describe("scoreSiteDay — #518A explicit withholding", () => {
  const base = { tmax: 15, rain: 0, windMax: 5, windGust: 6, date: "2026-07-01" };

  it("windUnavailable withholds the WHOLE day's score/class, not just the wind component", () => {
    const r = scoreSiteDay({ ...base, windUnavailable: true });
    expect(r.points).toBeNull();
    expect(r.pointsRaw).toBeNull();
    expect(r.total).toBeNull();
    expect(r.totalRaw).toBeNull();
    expect(r.finalClass).toBeNull();
    expect(r.basePts).toBeNull(); // temp-derived, but still withheld -- the WHOLE day, not just wind
    expect(r.windPen).toBeNull();
    expect(r.rainPen).toBeNull();
    expect(r.gustPen).toBeNull();
    expect(r.components).toBeNull();
    expect(r.flags.scoringUnavailable).toBe(true);
  });

  it("gustUnavailable alone (wind itself valid) also withholds the whole day", () => {
    const r = scoreSiteDay({ ...base, gustUnavailable: true });
    expect(r.points).toBeNull();
    expect(r.finalClass).toBeNull();
    expect(r.flags.scoringUnavailable).toBe(true);
  });

  it("both flags false (or omitted) scores normally, flags.scoringUnavailable is false", () => {
    const r = scoreSiteDay(base);
    expect(typeof r.points).toBe("number");
    expect(typeof r.finalClass).toBe("string");
    expect(r.flags).toEqual({});
  });

  it("every existing caller that never passes the flags keeps its exact current null-input-as-calm behavior (retained limitation, not changed by #518A)", () => {
    // windMax itself null, but windUnavailable/gustUnavailable both omitted
    // -- this is the leaderboard/Finder shared-scorer path's own existing
    // behavior and must NOT be altered by this ticket.
    const r = scoreSiteDay({ ...base, windMax: null, windGust: null });
    expect(typeof r.points).toBe("number");
    expect(typeof r.finalClass).toBe("string");
    expect(r.windPen).toBe(0); // null windMax still treated as calm, exactly as before
    expect(r.flags).toEqual({});
  });

  it("withheld-day output still reports season (non-score metadata), never implying a numeric component", () => {
    const r = scoreSiteDay({ ...base, windUnavailable: true });
    expect(typeof r.season).toBe("string");
    expect(r.precipTimingMultiplier).toBeNull();
  });
});

describe("scoreDaysWithRainStreak — #518A: never reconstructs a numeric score for a withheld day", () => {
  it("a withheld middle day stays withheld; its own wetDay/rainStreak bookkeeping still runs from the real rain input", () => {
    const days = [
      { date: "2026-07-01", tmax: 12, windMax: 0, windGust: 0, rain: 5 }, // wet, valid
      { date: "2026-07-02", tmax: 12, windMax: 10, windGust: 12, rain: 5, windUnavailable: true }, // withheld, also wet
      { date: "2026-07-03", tmax: 12, windMax: 0, windGust: 0, rain: 0 }, // dry, valid
    ];
    const out = scoreDaysWithRainStreak(days);

    expect(typeof out[0].points).toBe("number");

    expect(out[1].points).toBeNull();
    expect(out[1].pointsRaw).toBeNull();
    expect(out[1].finalClass).toBeNull();
    expect(out[1].totalRaw).toBeNull();
    expect(out[1].total).toBeNull();
    // Rain bookkeeping is independent of wind availability and keeps running.
    expect(out[1].wetDay).toBe(true);
    expect(out[1].rainStreak).toBe(2);

    // The streak that started on the withheld day still carries forward
    // correctly to a later valid day (rain is unaffected by #518A).
    expect(out[2].wetDay).toBe(false);
    expect(out[2].rainStreak).toBe(0);
    expect(typeof out[2].points).toBe("number");
  });

  it("every day withheld: the whole array stays withheld, no fallback total anywhere", () => {
    const days = [
      { date: "2026-07-01", tmax: 12, windMax: 5, windGust: 6, rain: 0, windUnavailable: true },
      { date: "2026-07-02", tmax: 12, windMax: 5, windGust: 6, rain: 0, gustUnavailable: true },
    ];
    const out = scoreDaysWithRainStreak(days);
    expect(out.every((d) => d.points == null)).toBe(true);
    expect(out.every((d) => d.finalClass == null)).toBe(true);
  });

  it("all-valid days are scored exactly as before #518A (parity, no flags set)", () => {
    const days = [
      { date: "2026-07-01", tmax: 12, windMax: 0, windGust: 0, rain: 5 },
      { date: "2026-07-02", tmax: 12, windMax: 0, windGust: 0, rain: 5 },
      { date: "2026-07-03", tmax: 12, windMax: 0, windGust: 0, rain: 0 },
    ];
    const out = scoreDaysWithRainStreak(days);
    expect(out[0].rainStreak).toBe(1);
    expect(out[1].rainStreak).toBe(2);
    expect(out[1].rainStreakPen).toBe(1);
    expect(out[1].points).toBe(out[0].points - 1);
    expect(out[2].rainStreak).toBe(0);
  });
});
