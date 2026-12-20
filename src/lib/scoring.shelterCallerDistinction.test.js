// Ticket #439 (C1) — pins the real difference the disclosure describes:
// scoreSiteDay() itself is shelter-agnostic (the function's own shelter
// bonus logic is already covered by scoring.test.js's "shelter bonus"
// suite), but useForecast.js (table) and useLeaderboardScores.js (ranked
// list) call scoreSiteDay(row) on a raw daily row that never carries a
// `shelter` field, while relocationEngine.js is the only caller that
// attaches one (via pickSiteShelter(site)) before scoring. This test
// reproduces that exact row shape difference directly, not a new policy.
import { describe, it, expect } from "vitest";
import { scoreSiteDay } from "./scoring";

const WINDY_DAY = { tmax: 10, rain: 0, windMax: 16, windGust: 18, date: "2026-07-01" };

describe("scoreSiteDay — table/leaderboard rows carry no shelter field; the planner's do (C1)", () => {
  it("a raw daily row with no `shelter` key at all (the table/leaderboard shape) gets zero shelter bonus even in strong wind", () => {
    const r = scoreSiteDay(WINDY_DAY);
    expect(r.components.shelter).toBe(0);
  });

  it("the SAME weather, with a shelter value attached (the planner's own shape), gets a real nonzero bonus", () => {
    const r = scoreSiteDay({ ...WINDY_DAY, shelter: 10 });
    expect(r.components.shelter).toBeGreaterThan(0);
  });
});
