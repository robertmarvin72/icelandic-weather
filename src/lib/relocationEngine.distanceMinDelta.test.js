// Ticket #439 — pins the real decideCandidate()/pointsToClass() behavior
// that the new "What does the assessment mean?" disclosure describes in
// prose: the required average-points delta rises with distance (0.5 up to
// 25km, 1.5 up to 75km, 3 up to 150km, 5 above — requiredDeltaForDistance
// is NOT exported/changed, just exercised through decideCandidate's own
// public contract per the approved prompt's C2), and a day only counts as
// "better"/"worse" when its own per-day difference exceeds 0.75 points —
// so the 0.5 figure is a minimum on the WINDOW AVERAGE, never a per-day
// improvement threshold on its own.
import { describe, it, expect } from "vitest";
import { decideCandidate } from "./relocationEngine";
import { pointsToClass } from "./scoring";

// Two days, each with a real per-day delta of 1.1 points (comfortably over
// the 0.75 per-day "better" threshold), so counts.betterDays === 2 either
// way — isolating distance/requiredDelta as the only varying factor below.
const TWO_BETTER_DAYS = [
  { date: "2026-07-01", points: 6, baseSitePoints: 4.9, warnings: [], baseSiteWarnings: [] },
  { date: "2026-07-02", points: 6, baseSitePoints: 4.9, warnings: [], baseSiteWarnings: [] },
];

describe("decideCandidate — 0.5 (and the other distance bands) is a minimum on the window AVERAGE, not a per-day rule (C2)", () => {
  it("a 0.5 average delta passes at <=25km (requiredDelta 0.5, strict '<' so equal passes) and recommends MOVE given 2 better days", () => {
    const result = decideCandidate({ windowDays: TWO_BETTER_DAYS, deltaVsBase: 0.5, distanceKm: 25 });
    expect(result.requiredDelta).toBe(0.5);
    expect(result.betterDays).toBe(2);
    expect(result.recommendation).toBe("move");
  });

  it("the SAME 0.5 average delta and the SAME per-day shape fails once the candidate is farther away (76km -> requiredDelta 3)", () => {
    const result = decideCandidate({ windowDays: TWO_BETTER_DAYS, deltaVsBase: 0.5, distanceKm: 76 });
    expect(result.requiredDelta).toBe(3);
    expect(result.betterDays).toBe(2); // per-day shape unchanged
    expect(result.recommendation).toBe("stay"); // only the distance bar changed
  });

  it("a single better day (thin one-day edge) is never enough on its own, even with a large window-average delta and a close distance", () => {
    const oneBetterDayOnly = [
      { date: "2026-07-01", points: 9, baseSitePoints: 4, warnings: [], baseSiteWarnings: [] },
      { date: "2026-07-02", points: 5, baseSitePoints: 5, warnings: [], baseSiteWarnings: [] },
    ];
    const result = decideCandidate({ windowDays: oneBetterDayOnly, deltaVsBase: 2.5, distanceKm: 10 });
    expect(result.betterDays).toBe(1);
    expect(result.recommendation).not.toBe("move");
  });

  // Ticket #439 R1 (result-review round 1) — decideCandidate's hazard-improved
  // branch (relocationEngine.js) bypasses requiredDelta entirely: a far,
  // tiny-average-delta candidate can still be a real MOVE when it avoids a
  // weather caution the base site carries. These two fixtures are direct
  // decideCandidate() inputs (real baseSiteWarnings/warnings shape, real
  // config), not a claim that this exact combination of aggregate delta and
  // per-day warnings coexists in any real forecast — they isolate the one
  // conditional the disclosure's distance paragraph now states in prose.
  it("hazard-improved bypass: base has warn-level cautions candidate avoids, far (200km) + tiny delta (0.1, well under requiredDelta 5) still yields MOVE", () => {
    const hazardImprovedDays = TWO_BETTER_DAYS.map((d) => ({
      ...d,
      baseSiteWarnings: [{ type: "wind", level: "warn", value: 15 }],
      warnings: [],
    }));
    const result = decideCandidate({ windowDays: hazardImprovedDays, deltaVsBase: 0.1, distanceKm: 200 });
    expect(result.requiredDelta).toBe(5);
    expect(result.hazardImproved).toBe(true);
    expect(result.recommendation).toBe("move");
  });

  it("control: the SAME far distance and tiny delta, with no avoided caution (base and candidate both have none), correctly yields STAY", () => {
    const noWarningDays = TWO_BETTER_DAYS.map((d) => ({ ...d, baseSiteWarnings: [], warnings: [] }));
    const result = decideCandidate({ windowDays: noWarningDays, deltaVsBase: 0.1, distanceKm: 200 });
    expect(result.requiredDelta).toBe(5);
    expect(result.hazardImproved).toBe(false);
    expect(result.recommendation).toBe("stay");
  });

  it("the active day-class boundaries used in the disclosure's one-line summary match the real, current pointsToClass thresholds", () => {
    expect(pointsToClass(9)).toBe("Best");
    expect(pointsToClass(8.99)).toBe("Good");
    expect(pointsToClass(7)).toBe("Good");
    expect(pointsToClass(6.99)).toBe("Ok");
    expect(pointsToClass(4)).toBe("Ok");
    expect(pointsToClass(3.99)).toBe("Fair");
    expect(pointsToClass(1)).toBe("Fair");
    expect(pointsToClass(0.99)).toBe("Bad");
    expect(pointsToClass(0)).toBe("Bad");
  });
});
