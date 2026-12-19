// src/lib/weatherFinderRanking.test.js
import { describe, it, expect } from "vitest";
import {
  rankCalmest,
  rankWarmest,
  rankDriest,
  partitionCalmestEligibility,
  partitionWarmestEligibility,
  partitionDriestEligibility,
} from "./weatherFinderRanking";

// ── Helpers ──────────────────────────────────────────────────────────────────

function makeDays({ count = 3, windMax = 5, windGust = 8, rain = 0, tmax = 10, hasHazard = false } = {}) {
  return Array.from({ length: count }, (_, i) => ({
    date: `2026-07-${String(i + 1).padStart(2, "0")}`,
    tmax,
    tmin: tmax - 4,
    windMax,
    windGust,
    rain,
    hasHazard,
  }));
}

function makeSite({ id = "A", name = "Site A", distanceKm = 10, forecast } = {}) {
  return { id, name, distanceKm, forecast: forecast ?? makeDays() };
}

// ── rankCalmest ───────────────────────────────────────────────────────────────

describe("rankCalmest", () => {
  it("returns empty array for empty input", () => {
    expect(rankCalmest([], {})).toEqual([]);
  });

  it("sorts ascending by wind score — calmer site first", () => {
    const calm = makeSite({ id: "calm", forecast: makeDays({ windMax: 3, windGust: 4 }) });
    const windy = makeSite({ id: "windy", forecast: makeDays({ windMax: 15, windGust: 20 }) });
    const result = rankCalmest([windy, calm], { days: 3 });
    expect(result[0].id).toBe("calm");
    expect(result[1].id).toBe("windy");
    expect(result[0].score).toBeLessThan(result[1].score);
  });

  it("excludes campsites beyond maxDistanceKm", () => {
    const near = makeSite({ id: "near", distanceKm: 10 });
    const far = makeSite({ id: "far", distanceKm: 100, forecast: makeDays({ windMax: 1 }) });
    const result = rankCalmest([near, far], { days: 3, maxDistanceKm: 50 });
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe("near");
  });

  it("includes site exactly at maxDistanceKm boundary", () => {
    // Ticket #518 — `days` is now required for Calmest eligibility (an
    // invalid/missing day count fails closed, per the approved prompt);
    // this test is about radius, not eligibility, so it supplies the same
    // realistic days:3 value the real app always passes.
    const edge = makeSite({ id: "edge", distanceKm: 50 });
    const result = rankCalmest([edge], { days: 3, maxDistanceKm: 50 });
    expect(result).toHaveLength(1);
  });

  it("excludes campsite with empty forecast array", () => {
    // Ticket #518 — days:3 supplied (see boundary test above's comment);
    // this test is about the empty-forecast exclusion, which happens via
    // the shared presence filter regardless of eligibility.
    const good = makeSite({ id: "good" });
    const empty = { id: "empty", name: "Empty", distanceKm: 5, forecast: [] };
    const result = rankCalmest([good, empty], { days: 3 });
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe("good");
  });

  it("excludes campsite with missing forecast field", () => {
    const good = makeSite({ id: "good" });
    const noForecast = { id: "no", name: "No forecast", distanceKm: 5 };
    const result = rankCalmest([good, noForecast], { days: 3 });
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe("good");
  });

  it("hazard days raise the score (worse rank)", () => {
    const safe = makeSite({ id: "safe", forecast: makeDays({ windMax: 5, windGust: 5, hasHazard: false }) });
    const hazardous = makeSite({ id: "hazardous", forecast: makeDays({ windMax: 5, windGust: 5, hasHazard: true }) });
    const result = rankCalmest([hazardous, safe], { days: 3 });
    expect(result[0].id).toBe("safe");
    expect(result[1].id).toBe("hazardous");
  });

  it("result objects have the full expected shape", () => {
    const [r] = rankCalmest([makeSite()], { days: 3 });
    expect(r).toHaveProperty("id");
    expect(r).toHaveProperty("name");
    expect(r).toHaveProperty("distanceKm");
    expect(r).toHaveProperty("score");
    expect(r.metrics).toHaveProperty("avgWind");
    expect(r.metrics).toHaveProperty("avgGust");
    expect(r.metrics).toHaveProperty("avgTemp");
    expect(r.metrics).toHaveProperty("precipTotal");
    expect(r.metrics).toHaveProperty("rainDays");
    expect(r.metrics).toHaveProperty("hazardDays");
  });
});

// ── rankCalmest — Ticket #518 wind+gust eligibility gate ──────────────────────

describe("rankCalmest — #518 wind+gust eligibility (Calmest-only, rankWarmest/rankDriest unaffected)", () => {
  it("A[10,null,10] with otherwise-valid gust no longer ranks; full B[8,8,8] does", () => {
    const A = makeSite({ id: "a", forecast: [{ windMax: 10, windGust: 5 }, { windMax: null, windGust: 5 }, { windMax: 10, windGust: 5 }] });
    const B = makeSite({ id: "b", forecast: makeDays({ windMax: 8, windGust: 8 }) });
    const result = rankCalmest([A, B], { days: 3 });
    expect(result.map((r) => r.id)).toEqual(["b"]);
  });

  it("all-missing wind+gust site is excluded entirely, never ranked at score 0", () => {
    const allMissing = makeSite({ id: "missing", forecast: [{ windMax: null, windGust: null }, { windMax: null, windGust: null }, { windMax: null, windGust: null }] });
    const result = rankCalmest([allMissing], { days: 3 });
    expect(result).toEqual([]);
  });

  it("missing gust ONLY (wind complete) is unranked", () => {
    const missingGustOnly = makeSite({ id: "gustless", forecast: [{ windMax: 5, windGust: null }, { windMax: 5, windGust: null }, { windMax: 5, windGust: null }] });
    const result = rankCalmest([missingGustOnly], { days: 3 });
    expect(result).toEqual([]);
  });

  it("missing wind ONLY (gust complete) is unranked (converse)", () => {
    const missingWindOnly = makeSite({ id: "windless", forecast: [{ windMax: null, windGust: 5 }, { windMax: null, windGust: 5 }, { windMax: null, windGust: 5 }] });
    const result = rankCalmest([missingWindOnly], { days: 3 });
    expect(result).toEqual([]);
  });

  it("full true-0 on both axes is valid and ranked, not confused with missing", () => {
    const trueZero = makeSite({ id: "calm", forecast: [{ windMax: 0, windGust: 0 }, { windMax: 0, windGust: 0 }, { windMax: 0, windGust: 0 }] });
    const result = rankCalmest([trueZero], { days: 3 });
    expect(result).toHaveLength(1);
    expect(result[0].score).toBe(0);
  });

  it("full valid inputs produce exactly the same scores/order/ties as before this ticket (unaffected eligible-site behavior)", () => {
    const calm = makeSite({ id: "calm", forecast: makeDays({ windMax: 3, windGust: 4 }) });
    const windy = makeSite({ id: "windy", forecast: makeDays({ windMax: 15, windGust: 20 }) });
    const tieA = makeSite({ id: "tieA", forecast: makeDays({ windMax: 6, windGust: 8 }) });
    const tieB = makeSite({ id: "tieB", forecast: makeDays({ windMax: 6, windGust: 8 }) });
    const result = rankCalmest([windy, calm, tieA, tieB], { days: 3 });
    expect(result.map((r) => r.id)).toEqual(["calm", "tieA", "tieB", "windy"]);
    expect(result[1].score).toBe(result[2].score); // stable tie, same score
  });

  it.each([
    ["undefined", undefined],
    ["zero", 0],
    ["negative", -3],
    ["non-integer", 2.5],
    ["string", "3"],
    ["NaN", NaN],
  ])("invalid days (%s) fails closed — the site is excluded even though its own 3 days are fully valid", (_label, days) => {
    const site = makeSite({ id: "a", forecast: makeDays({ windMax: 5, windGust: 5 }) });
    const result = rankCalmest([site], { days });
    expect(result).toEqual([]);
  });

  it("a forecast shorter than the requested window is excluded (sparse/short window fails closed)", () => {
    const shortSite = makeSite({ id: "short", forecast: makeDays({ count: 2, windMax: 5, windGust: 5 }) });
    const result = rankCalmest([shortSite], { days: 3 });
    expect(result).toEqual([]);
  });

  it("the final (Nth) in-window row invalid excludes the site; an invalid row at N+1 is irrelevant", () => {
    const badAtN = makeSite({
      id: "badAtN",
      forecast: [{ windMax: 5, windGust: 5 }, { windMax: 5, windGust: 5 }, { windMax: null, windGust: 5 }],
    });
    expect(rankCalmest([badAtN], { days: 3 })).toEqual([]);

    const badAtNPlus1 = makeSite({
      id: "badAtNPlus1",
      forecast: [{ windMax: 5, windGust: 5 }, { windMax: 5, windGust: 5 }, { windMax: 5, windGust: 5 }, { windMax: null, windGust: null }],
    });
    expect(rankCalmest([badAtNPlus1], { days: 3 })).toHaveLength(1);
  });

  it.each([
    ["string", "5"],
    ["boolean", true],
    ["NaN", NaN],
    ["Infinity", Infinity],
    ["negative", -1],
  ])("wrong type/nonfinite/negative windMax (%s) excludes the site even with a valid gust", (_label, badValue) => {
    const site = makeSite({ id: "a", forecast: [{ windMax: badValue, windGust: 5 }, { windMax: 5, windGust: 5 }, { windMax: 5, windGust: 5 }] });
    expect(rankCalmest([site], { days: 3 })).toEqual([]);
  });

  it.each([
    ["string", "5"],
    ["boolean", true],
    ["NaN", NaN],
    ["Infinity", Infinity],
    ["negative", -1],
  ])("wrong type/nonfinite/negative windGust (%s) excludes the site even with a valid wind", (_label, badValue) => {
    const site = makeSite({ id: "a", forecast: [{ windMax: 5, windGust: badValue }, { windMax: 5, windGust: 5 }, { windMax: 5, windGust: 5 }] });
    expect(rankCalmest([site], { days: 3 })).toEqual([]);
  });

  it("Ticket #518 (Warmest/Driest) supersedes the old 'unaffected by missing wind+gust' invariant for WIND specifically: a windMax-missing fixture now excludes Warmest/Driest too (both require windMax), while a GUST-only-missing fixture (valid tmax/rain/windMax) still never excludes them — gust is not a Warmest/Driest input", () => {
    const missingWindAndGust = makeSite({
      id: "a",
      forecast: [{ windMax: null, windGust: null, tmax: 15, rain: 0 }, { windMax: null, windGust: null, tmax: 15, rain: 0 }, { windMax: null, windGust: null, tmax: 15, rain: 0 }],
    });
    expect(rankCalmest([missingWindAndGust], { days: 3 })).toEqual([]);
    expect(rankWarmest([missingWindAndGust], { days: 3 })).toEqual([]); // now also excluded: windMax is required
    expect(rankDriest([missingWindAndGust], { days: 3 })).toEqual([]); // now also excluded: windMax is required

    const gustOnlyMissing = makeSite({
      id: "b",
      forecast: [{ windMax: 5, windGust: null, tmax: 15, rain: 0 }, { windMax: 5, windGust: null, tmax: 15, rain: 0 }, { windMax: 5, windGust: null, tmax: 15, rain: 0 }],
    });
    expect(rankCalmest([gustOnlyMissing], { days: 3 })).toEqual([]); // Calmest still excludes (needs gust too)
    expect(rankWarmest([gustOnlyMissing], { days: 3 })).toHaveLength(1); // gust alone never excludes Warmest
    expect(rankDriest([gustOnlyMissing], { days: 3 })).toHaveLength(1); // gust alone never excludes Driest
  });

  it("does not mutate the input campsites/forecast and never produces duplicate identities", () => {
    const sites = [
      makeSite({ id: "a", forecast: [{ windMax: 5, windGust: null }, { windMax: 5, windGust: 5 }, { windMax: 5, windGust: 5 }] }),
      makeSite({ id: "b", forecast: makeDays({ windMax: 6, windGust: 7 }) }),
    ];
    const original = JSON.parse(JSON.stringify(sites));
    const result = rankCalmest(sites, { days: 3 });
    expect(sites).toEqual(original);
    const ids = result.map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe("partitionCalmestEligibility", () => {
  it("applies the same presence/radius filters as rankCalmest before splitting eligible/ineligible", () => {
    const near = makeSite({ id: "near", distanceKm: 10, forecast: makeDays({ windMax: 5, windGust: 5 }) });
    const far = makeSite({ id: "far", distanceKm: 100, forecast: makeDays({ windMax: 1, windGust: 1 }) });
    const noForecast = { id: "none", name: "None", distanceKm: 5 };
    const { eligible, ineligible } = partitionCalmestEligibility([near, far, noForecast], {
      days: 3,
      maxDistanceKm: 50,
    });
    // far and noForecast are filtered out entirely by the shared presence/
    // radius filter — they must not reappear in EITHER group.
    expect(eligible.map((s) => s.id)).toEqual(["near"]);
    expect(ineligible).toEqual([]);
  });

  it("preserves filtered-list order for the ineligible group (never a fake secondary sort)", () => {
    const a = makeSite({ id: "a", forecast: [{ windMax: null, windGust: null }, { windMax: null, windGust: null }, { windMax: null, windGust: null }] });
    const b = makeSite({ id: "b", forecast: [{ windMax: null, windGust: null }, { windMax: null, windGust: null }, { windMax: null, windGust: null }] });
    const c = makeSite({ id: "c", forecast: makeDays({ windMax: 5, windGust: 5 }) });
    const { eligible, ineligible } = partitionCalmestEligibility([b, c, a], { days: 3 });
    expect(eligible.map((s) => s.id)).toEqual(["c"]);
    expect(ineligible.map((s) => s.id)).toEqual(["b", "a"]); // original filtered order, not re-sorted
  });
});

// ── rankWarmest/rankDriest — Ticket #518 missing-input eligibility ───────────

describe("rankWarmest — #518 missing-input eligibility (tmax + rain + windMax required; gust NOT required)", () => {
  it("full-valid fixture gives EXACT previous score/metrics/order, including negative and zero tmax, true-zero rain/wind, rain exactly 1mm, and ties", () => {
    const warm = makeSite({ id: "warm", forecast: makeDays({ tmax: 18, rain: 0, windMax: 2 }) });
    const cold = makeSite({ id: "cold", forecast: makeDays({ tmax: -5, rain: 0, windMax: 0 }) });
    const rainyAtThreshold = makeSite({ id: "rainy1mm", forecast: makeDays({ tmax: 10, rain: 1, windMax: 3 }) });
    const zeroTemp = makeSite({ id: "zerotemp", forecast: makeDays({ tmax: 0, rain: 0, windMax: 0 }) });
    const tieA = makeSite({ id: "tieA", forecast: makeDays({ tmax: 10, rain: 0, windMax: 5 }) });
    const tieB = makeSite({ id: "tieB", forecast: makeDays({ tmax: 10, rain: 0, windMax: 5 }) });

    const result = rankWarmest([warm, cold, rainyAtThreshold, zeroTemp, tieA, tieB], { days: 3 });
    expect(result.map((r) => r.id)).toEqual(["warm", "tieA", "tieB", "rainy1mm", "zerotemp", "cold"]);
    expect(result[1].score).toBe(result[2].score); // stable tie
    // Hand-computed, unchanged formula: avgTemp*0.7 - rainDays*0.2 - avgWind*0.1
    const warmRow = result.find((r) => r.id === "warm");
    expect(warmRow.score).toBeCloseTo(18 * 0.7 - 0 * 0.2 - 2 * 0.1, 10);
    const coldRow = result.find((r) => r.id === "cold");
    expect(coldRow.score).toBeCloseTo(-5 * 0.7 - 0 * 0.2 - 0 * 0.1, 10);
    const rainyRow = result.find((r) => r.id === "rainy1mm");
    expect(rainyRow.metrics.rainDays).toBe(3); // exactly 1mm counts as a rain day (>=1 threshold)
  });

  it.each([
    ["tmax", { tmax: null }],
    ["rain", { rain: null }],
    ["windMax", { windMax: null }],
  ])("missing %s alone excludes the site (independently, one at a time)", (_label, override) => {
    const site = makeSite({
      id: "a",
      forecast: makeDays({ tmax: 15, rain: 0, windMax: 3 }).map((d) => ({ ...d, ...override })),
    });
    expect(rankWarmest([site], { days: 3 })).toEqual([]);
  });

  it("missing windGust alone does NOT exclude (gust is not a Warmest input)", () => {
    const site = makeSite({
      id: "a",
      forecast: makeDays({ tmax: 15, rain: 0, windMax: 3, windGust: null }),
    });
    expect(rankWarmest([site], { days: 3 })).toHaveLength(1);
  });

  // Note: badValue is applied via object-spread override (not passed
  // through makeDays' own destructured parameters), since a destructured
  // default parameter substitutes its default for an explicit `undefined`
  // argument — the override below sets the literal property value.
  it.each([
    ["undefined", undefined],
    ["string", "15"],
    ["boolean", true],
    ["NaN", NaN],
    ["Infinity", Infinity],
  ])("invalid-type tmax (%s) excludes the site", (_label, badValue) => {
    const site = makeSite({
      id: "a",
      forecast: makeDays({ tmax: 15, rain: 0, windMax: 3 }).map((d) => ({ ...d, tmax: badValue })),
    });
    expect(rankWarmest([site], { days: 3 })).toEqual([]);
  });

  it.each([
    ["undefined", undefined],
    ["string", "2"],
    ["boolean", true],
    ["NaN", NaN],
    ["Infinity", Infinity],
    ["negative", -1],
  ])("invalid-type rain (%s) excludes the site", (_label, badValue) => {
    const site = makeSite({
      id: "a",
      forecast: makeDays({ tmax: 15, rain: 0, windMax: 3 }).map((d) => ({ ...d, rain: badValue })),
    });
    expect(rankWarmest([site], { days: 3 })).toEqual([]);
  });

  it.each([
    ["undefined", undefined],
    ["string", "2"],
    ["boolean", true],
    ["NaN", NaN],
    ["Infinity", Infinity],
    ["negative", -1],
  ])("invalid-type windMax (%s) excludes the site", (_label, badValue) => {
    const site = makeSite({
      id: "a",
      forecast: makeDays({ tmax: 15, rain: 0, windMax: 3 }).map((d) => ({ ...d, windMax: badValue })),
    });
    expect(rankWarmest([site], { days: 3 })).toEqual([]);
  });

  it("a forecast shorter than the requested window is excluded (sparse/short window fails closed)", () => {
    const site = makeSite({ id: "short", forecast: makeDays({ count: 2, tmax: 15, rain: 0, windMax: 3 }) });
    expect(rankWarmest([site], { days: 3 })).toEqual([]);
  });

  it("the final (Nth) in-window row invalid excludes the site; an invalid row at N+1 is irrelevant", () => {
    const badAtN = makeSite({
      id: "badAtN",
      forecast: [
        { tmax: 15, rain: 0, windMax: 3 },
        { tmax: 15, rain: 0, windMax: 3 },
        { tmax: null, rain: 0, windMax: 3 },
      ],
    });
    expect(rankWarmest([badAtN], { days: 3 })).toEqual([]);

    const badAtNPlus1 = makeSite({
      id: "badAtNPlus1",
      forecast: [
        { tmax: 15, rain: 0, windMax: 3 },
        { tmax: 15, rain: 0, windMax: 3 },
        { tmax: 15, rain: 0, windMax: 3 },
        { tmax: null, rain: null, windMax: null },
      ],
    });
    expect(rankWarmest([badAtNPlus1], { days: 3 })).toHaveLength(1);
  });

  it("all days invalid vs true zero: true zero ranks, all-invalid is excluded entirely (never ranked at a fabricated 0)", () => {
    const trueZero = makeSite({ id: "zero", forecast: makeDays({ tmax: 0, rain: 0, windMax: 0 }) });
    const allInvalid = makeSite({ id: "invalid", forecast: makeDays({ tmax: null, rain: null, windMax: null }) });
    const result = rankWarmest([trueZero, allInvalid], { days: 3 });
    expect(result.map((r) => r.id)).toEqual(["zero"]);
  });

  it("no missing-input site can acquire a favorable score/rank: an ineligible site never appears in the returned array at all", () => {
    const ineligible = makeSite({ id: "ineligible", forecast: makeDays({ tmax: 99, rain: 0, windMax: null }) });
    const eligible = makeSite({ id: "eligible", forecast: makeDays({ tmax: 1, rain: 0, windMax: 1 }) });
    const result = rankWarmest([ineligible, eligible], { days: 3 });
    expect(result.map((r) => r.id)).toEqual(["eligible"]);
  });

  it("does not mutate the input and never produces duplicate identities", () => {
    const sites = [
      makeSite({ id: "a", forecast: makeDays({ tmax: 15, rain: 0, windMax: null }) }),
      makeSite({ id: "b", forecast: makeDays({ tmax: 10, rain: 0, windMax: 3 }) }),
    ];
    const original = JSON.parse(JSON.stringify(sites));
    const result = rankWarmest(sites, { days: 3 });
    expect(sites).toEqual(original);
    const ids = result.map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe("rankDriest — #518 missing-input eligibility (rain + windMax required; temperature/gust NOT required)", () => {
  it("full-valid fixture gives EXACT previous score/metrics/order, including true-zero rain/wind, rain exactly 1mm, and ties", () => {
    const dry = makeSite({ id: "dry", forecast: makeDays({ rain: 0, windMax: 2 }) });
    const wet = makeSite({ id: "wet", forecast: makeDays({ rain: 10, windMax: 2 }) });
    const rainyAtThreshold = makeSite({ id: "rainy1mm", forecast: makeDays({ rain: 1, windMax: 3 }) });
    const tieA = makeSite({ id: "tieA", forecast: makeDays({ rain: 2, windMax: 5 }) });
    const tieB = makeSite({ id: "tieB", forecast: makeDays({ rain: 2, windMax: 5 }) });

    const result = rankDriest([dry, wet, rainyAtThreshold, tieA, tieB], { days: 3 });
    expect(result.map((r) => r.id)).toEqual(["dry", "rainy1mm", "tieA", "tieB", "wet"]);
    expect(result[2].score).toBe(result[3].score); // stable tie
    const dryRow = result.find((r) => r.id === "dry");
    expect(dryRow.score).toBeCloseTo(0 * 0.6 + 0 * 0.3 + 2 * 0.1, 10);
  });

  it.each([
    ["rain", { rain: null }],
    ["windMax", { windMax: null }],
  ])("missing %s alone excludes the site (independently)", (_label, override) => {
    const site = makeSite({ id: "a", forecast: makeDays({ rain: 0, windMax: 3 }).map((d) => ({ ...d, ...override })) });
    expect(rankDriest([site], { days: 3 })).toEqual([]);
  });

  it("missing temperature alone does NOT exclude (temperature is not a Driest input)", () => {
    const site = makeSite({ id: "a", forecast: makeDays({ rain: 0, windMax: 3, tmax: null }) });
    expect(rankDriest([site], { days: 3 })).toHaveLength(1);
  });

  it("missing windGust alone does NOT exclude (gust is not a Driest input)", () => {
    const site = makeSite({ id: "a", forecast: makeDays({ rain: 0, windMax: 3, windGust: null }) });
    expect(rankDriest([site], { days: 3 })).toHaveLength(1);
  });

  // Note: badValue is applied via object-spread override, not through
  // makeDays' own destructured parameters — see the equivalent rankWarmest
  // comment above for why.
  it.each([
    ["undefined", undefined],
    ["string", "2"],
    ["boolean", true],
    ["NaN", NaN],
    ["Infinity", Infinity],
    ["negative", -1],
  ])("invalid-type rain (%s) excludes the site", (_label, badValue) => {
    const site = makeSite({
      id: "a",
      forecast: makeDays({ rain: 0, windMax: 3 }).map((d) => ({ ...d, rain: badValue })),
    });
    expect(rankDriest([site], { days: 3 })).toEqual([]);
  });

  it.each([
    ["undefined", undefined],
    ["string", "2"],
    ["boolean", true],
    ["NaN", NaN],
    ["Infinity", Infinity],
    ["negative", -1],
  ])("invalid-type windMax (%s) excludes the site", (_label, badValue) => {
    const site = makeSite({
      id: "a",
      forecast: makeDays({ rain: 0, windMax: 3 }).map((d) => ({ ...d, windMax: badValue })),
    });
    expect(rankDriest([site], { days: 3 })).toEqual([]);
  });

  it("a forecast shorter than the requested window is excluded (sparse/short window fails closed)", () => {
    const site = makeSite({ id: "short", forecast: makeDays({ count: 2, rain: 0, windMax: 3 }) });
    expect(rankDriest([site], { days: 3 })).toEqual([]);
  });

  it("the final (Nth) in-window row invalid excludes the site; an invalid row at N+1 is irrelevant", () => {
    const badAtN = makeSite({
      id: "badAtN",
      forecast: [{ rain: 0, windMax: 3 }, { rain: 0, windMax: 3 }, { rain: null, windMax: 3 }],
    });
    expect(rankDriest([badAtN], { days: 3 })).toEqual([]);

    const badAtNPlus1 = makeSite({
      id: "badAtNPlus1",
      forecast: [
        { rain: 0, windMax: 3 },
        { rain: 0, windMax: 3 },
        { rain: 0, windMax: 3 },
        { rain: null, windMax: null },
      ],
    });
    expect(rankDriest([badAtNPlus1], { days: 3 })).toHaveLength(1);
  });

  it("all days invalid vs true zero: true zero ranks, all-invalid is excluded entirely", () => {
    const trueZero = makeSite({ id: "zero", forecast: makeDays({ rain: 0, windMax: 0 }) });
    const allInvalid = makeSite({ id: "invalid", forecast: makeDays({ rain: null, windMax: null }) });
    const result = rankDriest([trueZero, allInvalid], { days: 3 });
    expect(result.map((r) => r.id)).toEqual(["zero"]);
  });

  it("no missing-input site can acquire a favorable (low) score: an ineligible site never appears in the returned array", () => {
    const ineligible = makeSite({ id: "ineligible", forecast: makeDays({ rain: 0, windMax: null }) });
    const eligible = makeSite({ id: "eligible", forecast: makeDays({ rain: 5, windMax: 5 }) });
    const result = rankDriest([ineligible, eligible], { days: 3 });
    expect(result.map((r) => r.id)).toEqual(["eligible"]);
  });

  it("does not mutate the input and never produces duplicate identities", () => {
    const sites = [
      makeSite({ id: "a", forecast: makeDays({ rain: 0, windMax: null }) }),
      makeSite({ id: "b", forecast: makeDays({ rain: 0, windMax: 3 }) }),
    ];
    const original = JSON.parse(JSON.stringify(sites));
    const result = rankDriest(sites, { days: 3 });
    expect(sites).toEqual(original);
    const ids = result.map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe("partitionWarmestEligibility / partitionDriestEligibility", () => {
  it("apply the same presence/radius filters as their rank functions before splitting eligible/ineligible", () => {
    const near = makeSite({ id: "near", distanceKm: 10, forecast: makeDays({ tmax: 10, rain: 0, windMax: 3 }) });
    const far = makeSite({ id: "far", distanceKm: 100, forecast: makeDays({ tmax: 10, rain: 0, windMax: 3 }) });
    const noForecast = { id: "none", name: "None", distanceKm: 5 };

    const warmest = partitionWarmestEligibility([near, far, noForecast], { days: 3, maxDistanceKm: 50 });
    expect(warmest.eligible.map((s) => s.id)).toEqual(["near"]);
    expect(warmest.ineligible).toEqual([]);

    const driest = partitionDriestEligibility([near, far, noForecast], { days: 3, maxDistanceKm: 50 });
    expect(driest.eligible.map((s) => s.id)).toEqual(["near"]);
    expect(driest.ineligible).toEqual([]);
  });

  it("preserve filtered-list order for the ineligible group (never a fake secondary sort)", () => {
    const a = makeSite({ id: "a", forecast: makeDays({ tmax: null, rain: 0, windMax: 3 }) });
    const b = makeSite({ id: "b", forecast: makeDays({ tmax: null, rain: 0, windMax: 3 }) });
    const c = makeSite({ id: "c", forecast: makeDays({ tmax: 10, rain: 0, windMax: 3 }) });
    const { eligible, ineligible } = partitionWarmestEligibility([b, c, a], { days: 3 });
    expect(eligible.map((s) => s.id)).toEqual(["c"]);
    expect(ineligible.map((s) => s.id)).toEqual(["b", "a"]);
  });
});

// ── rankWarmest ───────────────────────────────────────────────────────────────

describe("rankWarmest", () => {
  it("returns empty array for empty input", () => {
    expect(rankWarmest([], {})).toEqual([]);
  });

  it("sorts descending by temp score — warmest site first", () => {
    const warm = makeSite({ id: "warm", forecast: makeDays({ tmax: 18, windMax: 3, rain: 0 }) });
    const cold = makeSite({ id: "cold", forecast: makeDays({ tmax: 5, windMax: 3, rain: 0 }) });
    const result = rankWarmest([cold, warm], { days: 3 });
    expect(result[0].id).toBe("warm");
    expect(result[1].id).toBe("cold");
    expect(result[0].score).toBeGreaterThan(result[1].score);
  });

  it("excludes campsites beyond maxDistanceKm", () => {
    const near = makeSite({ id: "near", distanceKm: 20, forecast: makeDays({ tmax: 15 }) });
    const far = makeSite({ id: "far", distanceKm: 200, forecast: makeDays({ tmax: 20 }) });
    const result = rankWarmest([near, far], { days: 3, maxDistanceKm: 50 });
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe("near");
  });

  it("excludes campsite with empty forecast array", () => {
    // Ticket #518 — days:3 supplied (an invalid/missing day count now also
    // fails eligibility closed for Warmest, same as Calmest); this test is
    // about the empty-forecast exclusion, which happens via the shared
    // presence filter regardless of eligibility.
    const good = makeSite({ id: "good" });
    const empty = { id: "empty", name: "Empty", distanceKm: 5, forecast: [] };
    const result = rankWarmest([good, empty], { days: 3 });
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe("good");
  });

  it("excludes campsite with null forecast", () => {
    const good = makeSite({ id: "good" });
    const nullFc = { id: "null", name: "Null", distanceKm: 5, forecast: null };
    const result = rankWarmest([good, nullFc], { days: 3 });
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe("good");
  });

  it("rain days penalize the score", () => {
    const dry = makeSite({ id: "dry", forecast: makeDays({ tmax: 12, rain: 0 }) });
    const rainy = makeSite({ id: "rainy", forecast: makeDays({ tmax: 12, rain: 5 }) });
    const result = rankWarmest([rainy, dry], { days: 3 });
    expect(result[0].id).toBe("dry");
    expect(result[0].score).toBeGreaterThan(result[1].score);
  });
});

// ── rankDriest ────────────────────────────────────────────────────────────────

describe("rankDriest", () => {
  it("returns empty array for empty input", () => {
    expect(rankDriest([], {})).toEqual([]);
  });

  it("sorts ascending by precip score — driest site first", () => {
    const dry = makeSite({ id: "dry", forecast: makeDays({ rain: 0, windMax: 3 }) });
    const wet = makeSite({ id: "wet", forecast: makeDays({ rain: 10, windMax: 3 }) });
    const result = rankDriest([wet, dry], { days: 3 });
    expect(result[0].id).toBe("dry");
    expect(result[1].id).toBe("wet");
    expect(result[0].score).toBeLessThan(result[1].score);
  });

  it("excludes campsites beyond maxDistanceKm", () => {
    const near = makeSite({ id: "near", distanceKm: 15 });
    const far = makeSite({ id: "far", distanceKm: 150, forecast: makeDays({ rain: 0 }) });
    const result = rankDriest([near, far], { days: 3, maxDistanceKm: 50 });
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe("near");
  });

  it("excludes campsite with empty forecast array", () => {
    // Ticket #518 — days:3 supplied; see rankWarmest's own equivalent
    // test's comment above for why.
    const good = makeSite({ id: "good" });
    const empty = { id: "empty", name: "Empty", distanceKm: 5, forecast: [] };
    const result = rankDriest([good, empty], { days: 3 });
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe("good");
  });

  it("excludes campsite with no forecast property", () => {
    const good = makeSite({ id: "good" });
    const noField = { id: "no", name: "No field", distanceKm: 5 };
    const result = rankDriest([good, noField], { days: 3 });
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe("good");
  });
});

// ── Shared behavior ───────────────────────────────────────────────────────────

describe("weatherFinderRanking — shared behavior", () => {
  it("options.days limits which forecast days are included in metrics", () => {
    // 7-day forecast: first 3 days very windy (20 m/s), last 4 calm (2 m/s)
    const forecast = [
      ...Array.from({ length: 3 }, (_, i) => ({
        date: `2026-07-${String(i + 1).padStart(2, "0")}`,
        tmax: 10, tmin: 6, windMax: 20, windGust: 25, rain: 0, hasHazard: false,
      })),
      ...Array.from({ length: 4 }, (_, i) => ({
        date: `2026-07-${String(i + 4).padStart(2, "0")}`,
        tmax: 10, tmin: 6, windMax: 2, windGust: 3, rain: 0, hasHazard: false,
      })),
    ];
    const site = makeSite({ id: "mixed", forecast });

    const [r3] = rankCalmest([site], { days: 3 });
    const [r7] = rankCalmest([site], { days: 7 });

    // First 3 days only: avgWind = 20
    expect(r3.metrics.avgWind).toBeCloseTo(20, 5);
    // All 7 days: avgWind = (3 * 20 + 4 * 2) / 7 = 68 / 7 ≈ 9.71
    expect(r7.metrics.avgWind).toBeCloseTo(68 / 7, 5);
    expect(r3.score).toBeGreaterThan(r7.score);
  });

  it("null/undefined entries in the campsites array are safely skipped", () => {
    // Ticket #518 — days:3 supplied; see the boundary test's own comment above.
    const site = makeSite({ id: "ok" });
    expect(() => rankCalmest([null, site, undefined], { days: 3 })).not.toThrow();
    const result = rankCalmest([null, site, undefined], { days: 3 });
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe("ok");
  });

  it("does not mutate the input campsites array", () => {
    const sites = [makeSite({ id: "a" }), makeSite({ id: "b" })];
    const original = [...sites];
    rankCalmest(sites, { days: 3 });
    rankWarmest(sites, { days: 3 });
    rankDriest(sites, { days: 3 });
    expect(sites).toEqual(original);
  });

  it("maxDistanceKm: null means no distance filter", () => {
    // Ticket #518 — days:3 supplied; see the boundary test's own comment above.
    const farSite = makeSite({ id: "far", distanceKm: 9999 });
    const result = rankCalmest([farSite], { days: 3, maxDistanceKm: null });
    expect(result).toHaveLength(1);
  });
});
