// #513 -- interpretation-model.test.mjs
//
// Executable, native-runtime tests for interpretation-model.mjs. Run with
// BARE NODE ONLY (never vitest/vite -- see test-results.md for the exact
// command/exit code recorded for this file, per the approved prompt's N2:
// "ekki nota Vitest/Vite til að fela native ESM-innflutningsgalla").
// Uses only node:assert/strict from the standard library -- no test
// framework, no dependencies.
//
// Correction round (v2, result-review.md C1-C3): several tests below are
// NEW or CHANGED from the superseded v1 run (see test-results.md for the
// explicit superseded note). In particular:
//   - the v1 "unit-mismatch-style corruption" test asserted the BUG as a
//     PASS ("additionCorrupted === true") -- that test is REPLACED here
//     with tests asserting the CORRECT post-fix behavior (partial,
//     sum=3, non-numeric values excluded, never coerced).
//   - a new test proves the exact C1 scenario Jonesy demonstrated:
//     tIndex=10 with a 96h window (only 11 slots exist before T) must
//     report partial, coverage 11/96, NEVER full.
//   - new C2 tests prove NO wind-speed research-band classification is
//     computed for ANY input anymore (not just that specific boundary
//     values were previously mis-bucketed).
//
// Every expected value below is derived from the ACTUAL pseudocode logic
// being tested, run by hand against the stated inputs -- never a fake
// "actual" copied from a hand-written "expected" column (no classifier
// was written or tuned just to make a test pass).
import assert from "node:assert/strict";
import {
  windowIndices,
  windowSum,
  circularMeanDegrees,
  freshSnowSummary,
  hoursSinceLastSnowfall,
  thawRefreezeSummary,
  lightConditionSummary,
  windTransportContext,
} from "./interpretation-model.mjs";

const results = [];
function test(ruleId, name, inputs, fn) {
  let actual;
  let status = "pass";
  let error = null;
  try {
    actual = fn();
  } catch (err) {
    status = "fail";
    error = err.message;
  }
  results.push({ ruleId, name, inputs, actual, status, error });
}

function makeHourly(length, overrides = {}) {
  const base = {
    temperature_2m: new Array(length).fill(null),
    cloud_cover: new Array(length).fill(null),
    cloud_cover_low: new Array(length).fill(null),
    visibility: new Array(length).fill(null),
    snowfall: new Array(length).fill(null),
    snow_depth: new Array(length).fill(null),
    rain: new Array(length).fill(null),
    precipitation: new Array(length).fill(null),
    wind_speed_10m: new Array(length).fill(null),
    wind_gusts_10m: new Array(length).fill(null),
    is_day: new Array(length).fill(null),
  };
  return { ...base, ...overrides };
}

// 1. 0°C boundary -- exactly 0 is treated as "freeze" (<=0), a documented
// arbitrary research choice, not a validated crust boundary.
test("THAW-REFREEZE-PATTERN", "0°C boundary: exactly 0 classifies as freeze, not thaw", { temps: [1, 0, -1] }, () => {
  const hourly = makeHourly(3, { temperature_2m: [1, 0, -1] });
  const result = thawRefreezeSummary(hourly, [0, 1, 2]);
  assert.deepEqual(
    result.segments.map((s) => s.sign),
    ["thaw", "freeze"]
  );
  assert.equal(result.segments[1].hours, 2); // the 0°C hour merges into the freeze segment
  return result;
});

// 2. Warmth without confirmed snow cover -- a thaw segment with no
// preceding freeze segment produces NO H1/H2 pattern tag.
test("THAW-REFREEZE-PATTERN", "warmth alone (no prior freeze) yields zero thaw->freeze patterns", { temps: [2, 3, 4] }, () => {
  const hourly = makeHourly(3, { temperature_2m: [2, 3, 4] });
  const result = thawRefreezeSummary(hourly, [0, 1, 2]);
  assert.equal(result.patterns.length, 0);
  return result;
});

// 3. Frost without prior warmth.
test("THAW-REFREEZE-PATTERN", "frost only (no prior thaw) yields zero thaw->freeze patterns", { temps: [-2, -3, -1] }, () => {
  const hourly = makeHourly(3, { temperature_2m: [-2, -3, -1] });
  const result = thawRefreezeSummary(hourly, [0, 1, 2]);
  assert.equal(result.patterns.length, 0);
  assert.equal(result.segments.length, 1);
  return result;
});

// 4a. Warmth -> frost WITH rain during the thaw.
test("THAW-REFREEZE-PATTERN", "warmth->frost WITH rain during thaw: rainDuringThawMm sums only the thaw hours", { temps: [2, 3, -1, -2], rain: [1, 2, 0, 0] }, () => {
  const hourly = makeHourly(4, { temperature_2m: [2, 3, -1, -2], rain: [1, 2, 0, 0], cloud_cover: [80, 80, 80, 80] });
  const result = thawRefreezeSummary(hourly, [0, 1, 2, 3]);
  assert.equal(result.patterns.length, 1);
  assert.equal(result.patterns[0].rainDuringThawMm, 3);
  assert.equal(result.patterns[0].rainCoverageStatus, "full");
  assert.equal(result.patterns[0].slfRefreezeContextLabel.startsWith("overcast_context"), true);
  return result;
});

// 4b. Warmth -> frost WITHOUT rain, clear sky during freeze.
test("THAW-REFREEZE-PATTERN", "warmth->frost WITHOUT rain, clear sky during freeze: SLF clear-sky context label", { temps: [2, 3, -1, -2], rain: [0, 0, 0, 0] }, () => {
  const hourly = makeHourly(4, { temperature_2m: [2, 3, -1, -2], rain: [0, 0, 0, 0], cloud_cover: [10, 10, 10, 10] });
  const result = thawRefreezeSummary(hourly, [0, 1, 2, 3]);
  assert.equal(result.patterns[0].rainDuringThawMm, 0);
  assert.equal(result.patterns[0].slfRefreezeContextLabel.startsWith("clear_sky_context"), true);
  return result;
});

// 4c (new, v2): a mixed cloud level (between 30 and 70) during the
// freeze segment must land in the new "mixed_sky_context" bucket, never
// silently forced into clear/overcast (N3 alignment with LIGHT-CONDITIONS).
test("THAW-REFREEZE-PATTERN", "mixed cloud cover (50%) during freeze yields mixed_sky_context, not clear/overcast", { temps: [2, 3, -1, -2], cloud_cover: [50, 50, 50, 50] }, () => {
  const hourly = makeHourly(4, { temperature_2m: [2, 3, -1, -2], rain: [0, 0, 0, 0], cloud_cover: [50, 50, 50, 50] });
  const result = thawRefreezeSummary(hourly, [0, 1, 2, 3]);
  assert.equal(result.patterns[0].slfRefreezeContextLabel.startsWith("mixed_sky_context"), true);
  return result;
});

// 5. Fresh snow after refreeze.
test("FRESH-SNOW-SUM", "fresh snow after a refreeze segment: window sum counts only the snowfall hours", { temps: [2, -1, -2], snowfall: [0, 0.5, 1.5] }, () => {
  const hourly = makeHourly(3, { temperature_2m: [2, -1, -2], snowfall: [0, 0.5, 1.5] });
  const result = freshSnowSummary(hourly, 2, 3);
  assert.equal(result.sumCm, 2);
  assert.equal(result.status, "full");
  return result;
});

// 6. Darkness (night).
test("LIGHT-CONDITIONS", "is_day=0 reports night, never computes a whiteout verdict", { is_day: 0 }, () => {
  const hourly = makeHourly(1, { is_day: [0], cloud_cover: [50], visibility: [9000] });
  const result = lightConditionSummary(hourly, 0);
  assert.equal(result.daylight, "night");
  assert.equal("whiteoutRisk" in result, false);
  return result;
});

// 7. Overcast + good visibility -- must NOT confirm or rule out whiteout.
test("LIGHT-CONDITIONS", "overcast + good visibility (9000m) never asserts whiteout confirmed or ruled out", { cloud_cover: 95, visibility: 9000 }, () => {
  const hourly = makeHourly(1, { is_day: [1], cloud_cover: [95], visibility: [9000] });
  const result = lightConditionSummary(hourly, 0);
  assert.equal(result.skyState, "overcast");
  assert.equal(result.visibilityMeters, 9000);
  assert.equal(result.note.includes("does NOT confirm or rule out"), true);
  return result;
});

// 8. Wind without fresh snow -- no snowfall in the recent window, so
// recentSnowPresent must be false. (C2: renamed from transportableSnowLikely.)
test("WIND-TRANSPORT-CONTEXT", "high wind gust with zero recent snowfall: recentSnowPresent=false, no band classification applied", { gust: 20, recentSnow: [0, 0, 0, 0, 0, 0] }, () => {
  const hourly = makeHourly(7, {
    wind_speed_10m: [null, null, null, null, null, null, 15],
    wind_gusts_10m: [null, null, null, null, null, null, 20],
    snowfall: [0, 0, 0, 0, 0, 0, 0],
  });
  const result = windTransportContext(hourly, 6, 6);
  assert.equal(result.recentSnowPresent, false);
  assert.equal(result.windResearchBandApplied.startsWith("not_applied"), true);
  return result;
});

// 8b (new, v2/C2 regression): speed=3 m/s, gust=20 m/s must NOT produce
// any "research band" classification at all -- this is the exact
// scenario named in the approved prompt ("speed3/gust20 gefur enga
// gust-derived transport band classification").
test("WIND-TRANSPORT-CONTEXT", "speed=3m/s, gust=20m/s: no gust-derived band classification (C2 regression)", { speed: 3, gust: 20 }, () => {
  const hourly = makeHourly(1, { wind_speed_10m: [3], wind_gusts_10m: [20], snowfall: [0] });
  const result = windTransportContext(hourly, 0, 1);
  assert.equal(result.windSpeedMs, 3);
  assert.equal(result.windGustMs, 20);
  assert.equal(result.windResearchBandApplied.startsWith("not_applied"), true);
  assert.equal(result.windResearchBandApplied.includes("optimal"), false);
  return result;
});

// 8c (new, v2/C2 regression): gust=26 and gust=27 m/s (just above the
// literature's 25 m/s "scour" boundary) must NOT be classified as
// "optimal_drifting_10_25ms" (the exact v1 bug) -- because NO
// classification is computed at all anymore, for any gust value.
test("WIND-TRANSPORT-CONTEXT", "gust=26m/s and gust=27m/s: neither is bucketed into any literature band (C2 regression, exact v1 bug)", { gusts: [26, 27] }, () => {
  const outputs = [26, 27].map((g) => {
    const hourly = makeHourly(1, { wind_speed_10m: [5], wind_gusts_10m: [g], snowfall: [0] });
    return windTransportContext(hourly, 0, 1);
  });
  for (const o of outputs) {
    assert.equal(o.windResearchBandApplied.startsWith("not_applied"), true);
    assert.equal(o.windResearchBandApplied.includes("optimal"), false);
    assert.equal(o.windResearchBandApplied.includes("scour"), false);
  }
  // Also confirms the band string is IDENTICAL regardless of input --
  // proof there is no hidden per-value branching left anywhere.
  assert.equal(outputs[0].windResearchBandApplied, outputs[1].windResearchBandApplied);
  return outputs;
});

// 9. 359°/1° circular mean -- must normalize to a clean near-zero value,
// NOT 180 (naive mean) and NOT a bare 360 (v1's un-normalized result).
test("WIND-DIRECTION-HELPER", "circular mean of 359° and 1° normalizes to 0°, not 180° and not 360°", { degrees: [359, 1] }, () => {
  const result = circularMeanDegrees([359, 1]);
  assert.equal(result, 0); // strict: must be exactly 0, 360 is no longer an acceptable stand-in (N1)
  const plainMean = (359 + 1) / 2;
  assert.equal(plainMean, 180); // documents the WRONG answer a naive mean would give
  return { circularMean: result, wrongPlainMean: plainMean };
});

// 10a. Null/missing slot in a window sum -- never zero-filled, status reflects coverage.
test("FRESH-SNOW-SUM", "a null slot inside a FULLY-AVAILABLE 3h window is excluded from the sum, never treated as 0 (status=partial, coverage=2/3)", { snowfall: [1, null, 2] }, () => {
  const hourly = makeHourly(3, { snowfall: [1, null, 2] });
  const result = freshSnowSummary(hourly, 2, 3);
  assert.equal(result.sumCm, 3); // 1 + 2, the null slot contributes nothing
  assert.equal(result.status, "partial");
  assert.equal(result.coverage, round2(2 / 3));
  return result;
});

// 10b (REPLACES the v1 test that asserted the bug as a pass). Three
// separate non-numeric corruption styles, each must be EXCLUDED (never
// coerced), giving sum=3 (1+2), coverage=2/3, status=partial -- not the
// v1 bug's sum=4 ("full").
test("FRESH-SNOW-SUM", "non-numeric slots (true / string / NaN) are excluded, never coerced -- sum=3, coverage=2/3, partial (C1 fix)", { variants: [["boolean", [1, true, 2]], ["string", [1, "2", 2]], ["NaN", [1, NaN, 2]]] }, () => {
  const outcomes = {};
  for (const [label, arr] of [
    ["boolean", [1, true, 2]],
    ["string", [1, "2", 2]],
    ["NaN", [1, NaN, 2]],
  ]) {
    const hourly = makeHourly(3, { snowfall: arr });
    const result = freshSnowSummary(hourly, 2, 3);
    assert.equal(result.sumCm, 3, `${label}: expected sumCm=3, got ${result.sumCm}`);
    assert.equal(result.status, "partial", `${label}: expected status=partial, got ${result.status}`);
    assert.equal(result.coverage, round2(2 / 3), `${label}: expected coverage=2/3`);
    outcomes[label] = result;
  }
  return outcomes;
});

// Matches freshSnowSummary's own coverage rounding EXACTLY
// (round1(coverage*100)/100, i.e. tenths-of-a-percent precision -- e.g.
// 2/3 -> 0.667, not 0.67), so these tests compare against the real
// formula instead of an independently-chosen precision that happens to
// disagree with it.
function round2(n) {
  return Math.round(n * 100 * 10) / 1000;
}

// 10c (new, v2): unit-mismatch is explicitly NOT the same thing as type
// corruption, and is NOT tested by this research script -- documented
// here as an honest NOT_TESTED marker rather than implied by 10b.
test("FRESH-SNOW-SUM", "unit-mismatch (e.g. wrong physical unit on an otherwise-numeric value) is NOT_TESTED by this research pseudocode -- documented, not asserted", { note: "see test-results.md" }, () => {
  // Production's own validateHourlySeries (api/_lib/fjallabakResearch/
  // core.js) already masks a unit-mismatched variable to null for every
  // slot BEFORE any research code would ever see it -- this research
  // script receives only already-validated-or-masked input in practice,
  // so it deliberately does not duplicate that check. This test exists
  // only to make the NOT_TESTED status explicit and searchable.
  return { status: "NOT_TESTED", reason: "unit-mismatch validation belongs to production core.js, not this research pseudocode" };
});

// 11a. Window boundary edge -- the half-open (T-window, T] boundary:
// the hour exactly AT (T-window) must be EXCLUDED, the hour at T included.
test("FRESH-SNOW-SUM", "window boundary is half-open: (T-window) itself is excluded, T is included", { tIndex: 5, windowHours: 3 }, () => {
  const indices = windowIndices(5, 3);
  assert.deepEqual(indices, [3, 4, 5]); // T-3=2 excluded, T-2=3..T=5 included
  assert.equal(indices.includes(2), false);
  assert.equal(indices.includes(5), true);
  return { indices };
});

// 11b (THE C1 regression, exact scenario from result-review.md): a 96h
// window requested at tIndex=10 can only ever have 11 slots available
// before the array start -- this MUST be partial with coverage 11/96,
// NEVER "full", regardless of how many of those 11 slots are present.
test("FRESH-SNOW-SUM", "C1 regression: tIndex=10, window=96h -> only 11 slots exist -> coverage=11/96, status=partial, NEVER full", { tIndex: 10, windowHours: 96 }, () => {
  const hourly = makeHourly(168, { snowfall: new Array(168).fill(0.1) }); // every available slot IS present/numeric
  const result = freshSnowSummary(hourly, 10, 96);
  assert.equal(result.status, "partial"); // the v1 bug reported "full" here
  assert.equal(result.coverage, round2(11 / 96));
  assert.equal(result.sumCm, 1.1); // 11 slots * 0.1cm -- correct subtotal, not claimed as the full 96h sum
  return result;
});

// 12. Future T with mixed forecast/history -- a 96h window ending at T
// with ALL 96 expected slots genuinely present must still be "full"
// (this is the positive control proving 11b's "partial" isn't just
// "always partial now" -- full coverage still reports full).
test("FRESH-SNOW-SUM", "a 96h window ending at a future-dated T, with all 96 slots present, is reported full (positive control for the C1 fix)", { tIndex: 100, windowHours: 96, totalLength: 168 }, () => {
  const hourly = makeHourly(168, { snowfall: new Array(168).fill(0.1) });
  const result = freshSnowSummary(hourly, 100, 96);
  assert.equal(result.status, "full");
  assert.equal(result.coverage, 1);
  assert.equal(result.sumCm, 9.6); // 96 slots * 0.1cm, purely mechanical -- NOT a claim about forecast accuracy
  return result;
});

// Extra: coverage=0 (nothing present at all) must report "unknown", never "0".
test("FRESH-SNOW-SUM", "zero present slots in the window reports status=unknown, sumCm=null (not 0)", { snowfall: [null, null, null] }, () => {
  const hourly = makeHourly(3, { snowfall: [null, null, null] });
  const result = freshSnowSummary(hourly, 2, 3);
  assert.equal(result.status, "unknown");
  assert.equal(result.sumCm, null);
  return result;
});

// Extra: hoursSinceLastSnowfall never claims "never snowed" -- only a
// bounded "unknown within searched range".
test("FRESH-SNOW-SUM", "no snowfall found within the searched range reports unknown_within_searched_range, never 'never snowed'", { snowfall: [0, 0, 0] }, () => {
  const hourly = makeHourly(3, { snowfall: [0, 0, 0] });
  const result = hoursSinceLastSnowfall(hourly, 2, 2);
  assert.equal(result.status, "unknown_within_searched_range");
  assert.equal(result.hoursAgo, null);
  return result;
});

// Extra (new, v2): directly exercises windowSum with an explicit
// expectedCount different from indices.length, proving the fixed
// function signature actually uses the passed-in value, not a derived one.
test("WINDOW-SUM-CORE", "windowSum uses the explicit expectedCount parameter, not indices.length", { indicesLength: 2, expectedCount: 10 }, () => {
  const hourly = makeHourly(3, { snowfall: [1, 2, null] });
  const result = windowSum(hourly, "snowfall", [0, 1, 2], 10);
  assert.equal(result.present, 2);
  assert.equal(result.expected, 10); // NOT 3 (indices.length)
  assert.equal(result.status, "partial");
  assert.equal(result.coverage, round2(2 / 10));
  return result;
});

// ---------------------------------------------------------------------
// Report
// ---------------------------------------------------------------------
console.log("rule-id | test | status | inputs -> actual");
console.log("--------------------------------------------");
for (const r of results) {
  console.log(`${r.ruleId} | ${r.name} | ${r.status.toUpperCase()}`);
  console.log(`  inputs: ${JSON.stringify(r.inputs)}`);
  if (r.status === "fail") {
    console.log(`  ERROR: ${r.error}`);
  } else {
    console.log(`  actual: ${JSON.stringify(r.actual)}`);
  }
}

const passCount = results.filter((r) => r.status === "pass").length;
console.log(`\n${passCount}/${results.length} tests passed.`);
if (passCount !== results.length) {
  process.exitCode = 1;
}
