// Ticket #517 (raw-cautions) — focused, fully-mocked test for the
// adaptive-radius wrapper (getRelocationRecommendation). The wrapper's own
// escalation condition (bestDelta >= minDeltaToConsider) is driven by a
// SCORE-based quantity (res.delta / ranked[0].deltaVsBase), untouched by
// the raw-caution change directly. But WHICH candidate becomes ranked[0]
// is sorted primarily by recommendationRank (relocationEngine.js ~L950),
// and the new windCautionIncomplete cap can demote a higher-delta
// candidate from move(3) to consider(2) — letting a lower-delta, complete
// candidate win instead. This test demonstrates, using the REAL current
// relocationService/relocationEngine code (not a hypothetical "before"
// version), that this CAN change adaptiveRadiusUsedKm/adaptiveRadiusAttempts:
// the same two sites, varying only whether the high-delta site's raw wind
// data is complete, produce a different winning delta and a different
// number of escalation attempts.
import { describe, test, expect } from "vitest";
import { getRelocationRecommendation } from "./relocationService";

const BASE = { id: "base", lat: 64.0, lon: -21.0 };
// ~0.2 deg lat/lon ≈ 22-25km — well within a 50km radius.
const HIGH = { id: "high", lat: 64.2, lon: -21.0 };
const LOW = { id: "low", lat: 64.0, lon: -21.3 };

const TIME = ["2026-07-10", "2026-07-11", "2026-07-12"];

// Ticket #518A note: hourly coverage is included for every day so the
// normalizer's SCORING input (windMax/windGust) stays fully valid and
// unaffected by windMaxMissingDay below — that flag only corrupts the raw
// `daily.windspeed_10m_max` field relocationEngine's buildRawCautionByDate
// reads directly for #517's own raw-caution completeness signal (a day with
// matching hourly samples never falls back to the daily field for scoring,
// so this cannot also withhold that day's score under #518A).
function dailyFixture({ tmax, rain, windMax, windMaxMissingDay = null }) {
  const hourlyTime = [];
  const hourlyWind = [];
  const hourlyGust = [];
  const hourlyRain = [];
  for (const date of TIME) {
    for (let h = 0; h < 24; h++) {
      hourlyTime.push(`${date}T${String(h).padStart(2, "0")}:00`);
      hourlyWind.push(windMax);
      hourlyGust.push(Math.min(windMax + 2, 10));
      hourlyRain.push(rain / 24);
    }
  }
  return {
    daily: {
      time: TIME,
      temperature_2m_max: TIME.map(() => tmax),
      precipitation_sum: TIME.map(() => rain),
      windspeed_10m_max: TIME.map((_, i) => (windMaxMissingDay === i ? null : windMax)),
      windgusts_10m_max: TIME.map(() => Math.min(windMax + 2, 10)),
    },
    hourly: { time: hourlyTime, windspeed_10m: hourlyWind, windgusts_10m: hourlyGust, precipitation: hourlyRain },
  };
}

function makeFetcher({ highComplete }) {
  return async ({ lat, lon }) => {
    if (lat === BASE.lat && lon === BASE.lon) {
      return dailyFixture({ tmax: -2, rain: 6, windMax: 5 });
    }
    if (lat === HIGH.lat && lon === HIGH.lon) {
      // Large temp/rain advantage over base -> would be "move"-worthy on
      // score alone. Its raw wind data is complete or incomplete per arg.
      return dailyFixture({ tmax: 20, rain: 0, windMax: 5, windMaxMissingDay: highComplete ? null : 1 });
    }
    if (lat === LOW.lat && lon === LOW.lon) {
      // Smaller, still genuinely positive temp/rain advantage; always complete.
      return dailyFixture({ tmax: 7, rain: 4, windMax: 5 });
    }
    return null;
  };
}

describe("relocationService – #517 raw-cautions: adaptive-radius consequence of windCautionIncomplete", () => {
  test("incomplete HIGH-delta candidate is capped off move -> LOW (complete) wins instead, selecting a smaller winning delta", async () => {
    const campsites = [BASE, HIGH, LOW];

    const incompleteRun = await getRelocationRecommendation("base", campsites, {
      startDateISO: TIME[0],
      days: 3,
      radiusKm: 100,
      config: { minDeltaToConsider: 10 },
      getForecastFn: makeFetcher({ highComplete: false }),
    });
    const completeRun = await getRelocationRecommendation("base", campsites, {
      startDateISO: TIME[0],
      days: 3,
      radiusKm: 100,
      config: { minDeltaToConsider: 10 },
      getForecastFn: makeFetcher({ highComplete: true }),
    });

    const incompleteHighRow = incompleteRun.ranked.find((r) => r.siteId === "high");
    const completeHighRow = completeRun.ranked.find((r) => r.siteId === "high");
    expect(incompleteHighRow.windCautionIncomplete).toBe(true);
    expect(completeHighRow.windCautionIncomplete).toBe(false);

    // Same underlying score advantage either way (score formula untouched).
    expect(incompleteHighRow.deltaVsBase).toBeCloseTo(completeHighRow.deltaVsBase, 5);
    // HIGH is capped off "move" only when its raw data is incomplete.
    expect(incompleteHighRow.recommendation).not.toBe("move");
    expect(completeHighRow.recommendation).toBe("move");

    // Winner selection flips as a direct consequence: complete LOW beats
    // capped HIGH in the incomplete run; complete HIGH wins its own run.
    expect(incompleteRun.bestSiteId).toBe("low");
    expect(completeRun.bestSiteId).toBe("high");
    expect(incompleteRun.delta).toBeLessThan(completeRun.delta);

    // Consequence for the adaptive wrapper: with minDeltaToConsider set
    // between LOW's and HIGH's deltas, the complete run's bestDelta clears
    // the bar at the first radius step (1 attempt); the incomplete run's
    // bestDelta (LOW's, smaller) does not, so it exhausts every radius
    // step (2 attempts) without ever finding a candidate that clears it.
    expect(incompleteRun.delta).toBeLessThan(10);
    expect(completeRun.delta).toBeGreaterThanOrEqual(10);
    expect(completeRun.debug.adaptiveRadiusAttempts.length).toBe(1);
    expect(incompleteRun.debug.adaptiveRadiusAttempts.length).toBeGreaterThan(1);
    expect(completeRun.debug.adaptiveRadiusUsedKm).toBe(50);
    expect(incompleteRun.debug.adaptiveRadiusUsedKm).toBe(100);
  });
});
