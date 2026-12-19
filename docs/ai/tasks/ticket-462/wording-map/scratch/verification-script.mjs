// Ticket #462 wording-map — tiny B7 verification. Calls the REAL,
// unmodified exported functions directly (no reimplementation) with small
// synthetic hourly arrays. Confirms: detectHazardWindow's type/duration
// label fires identically regardless of WHICH condition (wind/gust/rain)
// caused each hazard hour; a null-time sample inside an otherwise-
// continuous run does not break the count; an all-missing-value hourly
// series is silently coerced to calm (no hazard window) rather than
// treated as unknown; and evaluateWeatherVoice's OWN missing-data
// behavior is the opposite — it returns {show:false} (silent), never a
// fabricated calm condition. No production file is changed by this script.
import assert from "node:assert/strict";
import { detectHazardWindow } from "../../../../../../src/lib/hazardWindow.js";
import { evaluateWeatherVoice } from "../../../../../../src/lib/weatherVoiceEngine.js";

function hours(n, fillFn) {
  const time = [];
  const windspeed_10m = [];
  const windgusts_10m = [];
  const precipitation = [];
  for (let h = 0; h < n; h++) {
    time.push(`2026-07-10T${String(h).padStart(2, "0")}:00`);
    const v = fillFn(h);
    windspeed_10m.push(v.wind ?? 0);
    windgusts_10m.push(v.gust ?? 0);
    precipitation.push(v.rain ?? 0);
  }
  return { time, windspeed_10m, windgusts_10m, precipitation };
}

const START = "2026-07-10";
const DAYS = 1;

let n = 0;
function check(label, actual, expected) {
  n++;
  assert.deepEqual(actual, expected, `${label}\n  actual:   ${JSON.stringify(actual)}\n  expected: ${JSON.stringify(expected)}`);
}

// ── 1. wind-only, 2 flagged hours -> passingStorm (the mildest tier) ──────
{
  const hourly = hours(4, (h) => (h < 2 ? { wind: 14 } : { wind: 0 }));
  const r = detectHazardWindow({ hourly, startDateISO: START, days: DAYS, hazards: {} });
  check("wind-only 2h -> passingStorm", r?.type, "passingStorm");
  check("wind-only 2h -> hours=2", r?.hours, 2);
}

// ── 2. gust-only, 3 flagged hours -> roughWeather ─────────────────────────
{
  const hourly = hours(5, (h) => (h < 3 ? { gust: 20 } : { gust: 0 }));
  const r = detectHazardWindow({ hourly, startDateISO: START, days: DAYS, hazards: {} });
  check("gust-only 3h -> roughWeather", r?.type, "roughWeather");
}

// ── 3. rain-only, zero wind and zero gust, 6 flagged hours -> stormyPeriod
//      (the SAME label as a genuine wind/gust event — the finding this
//      ticket's whole wording question is about) ─────────────────────────
{
  const hourly = hours(8, (h) => (h < 6 ? { rain: 12 } : { rain: 0 }));
  const r = detectHazardWindow({ hourly, startDateISO: START, days: DAYS, hazards: {} });
  check("rain-only 6h, zero wind/gust -> stormyPeriod", r?.type, "stormyPeriod");
}

// ── 4. mixed (wind then gust then rain, contiguous), 7 flagged hours ─────
{
  const hourly = hours(7, (h) => {
    if (h < 3) return { wind: 15 };
    if (h < 5) return { gust: 22 };
    return { rain: 13 };
  });
  const r = detectHazardWindow({ hourly, startDateISO: START, days: DAYS, hazards: {} });
  check("mixed 7h contiguous -> stormyPeriod", r?.type, "stormyPeriod");
  check("mixed 7h contiguous -> hours=7", r?.hours, 7);
}

// ── 5. exactly 5 flagged hours (upper edge of roughWeather, 3-5) ─────────
{
  const hourly = hours(6, (h) => (h < 5 ? { wind: 14 } : { wind: 0 }));
  const r = detectHazardWindow({ hourly, startDateISO: START, days: DAYS, hazards: {} });
  check("5h -> roughWeather (upper edge)", r?.type, "roughWeather");
}

// ── 6. a null `time` sample INSIDE an otherwise-continuous run: the item
//      is filtered OUT of `allHours` entirely by `inSelectedWindow(null,
//      ...)` (falsy isoTime) BEFORE the run-counting loop runs — this does
//      NOT split the run into two shorter pieces as one might expect.
//      Instead, removing the gap hour from the ARRAY makes the two real
//      hours on either side of it ADJACENT in that array, so the counting
//      loop (which only checks array adjacency, not real elapsed time)
//      silently STITCHES them into one continuous run spanning the gap —
//      a genuinely missing/invalid hour's own timestamp can make an
//      otherwise-interrupted sequence look MORE continuous than the real
//      data supports, not less. Previously undocumented. ─────────────────
{
  const hourly = hours(5, () => ({ wind: 14 })); // all 5 hours qualify
  hourly.time[2] = null; // middle hour's own timestamp is invalid
  const r = detectHazardWindow({ hourly, startDateISO: START, days: DAYS, hazards: {} });
  check(
    "null-time hour inside a run is REMOVED from the sequence, stitching the 4 remaining hours into one continuous run",
    r?.type,
    "roughWeather"
  );
  check("stitched run count is 4 (the 5th hour's own gap is invisible to the counter)", r?.hours, 4);
}

// ── 7. all-missing (non-numeric) hourly values: hazardWindow coerces
//      every missing sample to 0/calm -- "no hazard window detected",
//      INDISTINGUISHABLE from two genuinely calm hours (INV-M02, #437). ──
{
  const hourly = {
    time: ["2026-07-10T00:00", "2026-07-10T01:00"],
    windspeed_10m: [null, "x"],
    windgusts_10m: [undefined, NaN],
    precipitation: [null, undefined],
  };
  const r = detectHazardWindow({ hourly, startDateISO: START, days: DAYS, hazards: {} });
  check("all-missing hourly values -> null (coerced calm, same as genuinely calm)", r, null);
}

// ── 8. evaluateWeatherVoice's OWN missing-data behavior is the OPPOSITE:
//      a missing/invalid windMax silences the WHOLE result -- {show:false}
//      -- never a fabricated calm condition. Demonstrated with an
//      otherwise-valid, clearly "excellent"-shaped input EXCEPT windMax. ──
{
  const validExceptWind = { tmax: 18, windMax: null, rain: 0, code: 1 };
  const r1 = evaluateWeatherVoice(validExceptWind);
  check("missing windMax -> {show:false}, never a fabricated calm/excellent", r1, { show: false });

  // Full-valid control: the SAME input, with a real, valid windMax, DOES
  // produce an active "excellent" result -- confirming r1 above is really
  // about the missing field, not some other reason this fixture is silent.
  const fullyValid = { tmax: 18, windMax: 2, rain: 0, code: 1 };
  const r2 = evaluateWeatherVoice(fullyValid);
  check("full-valid control -> active excellent", r2.show && r2.condition, "excellent");
}

console.log(`${n}/${n} assertions passed.`);
