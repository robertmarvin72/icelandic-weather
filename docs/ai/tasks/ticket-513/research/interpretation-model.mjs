// #513 -- interpretation-model.mjs
//
// Pure, dependency-free research pseudocode for the four snowmobile
// travel-condition indicators (interpretation-model-v0.1.md). NOT
// production code: lives entirely under docs/ai/tasks/ticket-513/research/,
// imports nothing from src/api/dev, and is never imported BY the app.
// Run only with bare `node` (see test-results.md for the exact command/
// exit code) -- this file deliberately has zero dependencies so native
// ESM import/export bugs cannot hide behind a bundler/test-runner (N2).
//
// Correction round (v2, result-review.md C1-C3): see test-results.md for
// the superseded-16/16 note and the new actual run. Summary of what
// changed here:
//   C1 -- windowSum/windowIndices used the CLIPPED indices length as the
//   "expected" count, so a window reaching past the start of the array
//   (e.g. T near the beginning of a 168h series with a 96h lookback) was
//   wrongly reported "full" with far fewer than 96 hours actually summed.
//   windowSum now takes the ACTUALLY REQUESTED expected count as an
//   explicit parameter, never derived from how many indices survived
//   clipping. It also now only counts `Number.isFinite(v)` values toward
//   the sum/coverage -- a `true`, a string, `NaN`, or `Infinity` are all
//   treated as missing, never coerced by `+=`.
//   C2 -- the ISSW/SLF wind-speed literature values are for HOURLY
//   AVERAGE wind speed; this app's `wind_gusts_10m` is a preceding-hour
//   MAX and `wind_speed_10m` is an INSTANT value -- neither is the same
//   temporal quantity the literature measured, so classifying either
//   against those bands would be an unsupported substitution. No
//   per-value band classification is computed anymore; the literature
//   numbers are kept ONLY as documented reference constants (see
//   WIND_RESEARCH_REFERENCE_MS below), never applied to a live value.
//   C3 -- "sunshine_duration ekki til sem klukkustundabreyta" was too
//   strong a claim; the field NAME appears in Open-Meteo's hourly
//   "Additional Variables" list without a confirmed hourly definition/
//   unit/temporal-meaning in the table actually read -- corrected to
//   UNCONFIRMED hourly semantics, not "unavailable". The snowfall-to-mm
//   "divide by 7" conversion factor is removed from this file's comments
//   entirely (the provider's own doc sentence is internally inconsistent
//   -- see research-report.md -- and this script never used it in any
//   computation anyway).
//
// Input shape ("hourly"): a plain object of equal-length arrays, indexed
// by hour position (0..167 for the current 168-hour production contract).
// A `null` entry means "missing/masked for this slot" and must NEVER be
// treated as zero. There is no date parsing here at all -- callers pass
// a `tIndex` (the array position of the chosen travel hour T) directly,
// sidestepping any UTC-string handling (kept out of this research script
// on purpose: the point of these tests is the window/coverage/null-
// handling logic, not re-testing src/lib/fjallabakUtcTime.js, which
// already has its own test suite).
//
// Fields used, matching the CURRENT production 11-variable contract
// exactly (api/_lib/fjallabakResearch/core.js HOURLY_VARIABLES):
// temperature_2m (°C, instant), cloud_cover (%, instant), cloud_cover_low
// (%, instant), visibility (m, instant), snowfall (cm, PRECEDING-hour
// sum), snow_depth (m, instant), rain (mm, PRECEDING-hour sum),
// precipitation (mm, PRECEDING-hour sum), wind_speed_10m (m/s, INSTANT --
// not an hourly average), wind_gusts_10m (m/s, PRECEDING-hour MAX -- not
// an hourly average either), is_day (0/1, instant). Source for all of
// the above: https://open-meteo.com/en/docs, read directly 2026-12-14
// (see research-report.md for the full citation and exact quoted
// wording). wind_direction_10m is NOT in this list -- it is documented
// by Open-Meteo as an hourly variable but is not currently requested by
// this app (see research-report.md's data-availability table).

// ---------------------------------------------------------------------
// Shared helpers
// ---------------------------------------------------------------------

/** Half-open window (startExclusiveIndex, tIndex] clamped to the array bounds. Never negative, never past tIndex. May contain FEWER indices than `windowHours` requested -- callers must pass the ORIGINAL requested `windowHours` to `windowSum` as `expectedCount`, never `indices.length` (C1). */
export function windowIndices(tIndex, windowHours) {
  const startExclusive = tIndex - windowHours;
  const indices = [];
  for (let i = Math.max(0, startExclusive + 1); i <= tIndex; i++) indices.push(i);
  return indices;
}

/**
 * Sums `field` over `indices`, NEVER zero-filling a null/missing slot and
 * NEVER coercing a non-numeric value into the sum. `expectedCount` MUST
 * be the actually-requested window size (e.g. the caller's own
 * `windowHours`) -- NOT `indices.length`, which can be smaller than
 * requested when the window reaches past the start of the array (C1: the
 * earlier version used `indices.length` as `expected`, so a 96h window
 * requested at `tIndex=10` -- only 11 slots actually exist before T --
 * was wrongly reported "full" at 11/11 instead of the true 11/96 partial).
 *
 * Only values passing `Number.isFinite(v)` count toward the sum or
 * `present`; a `true`, a string, `NaN`, `Infinity`, `null`, or
 * `undefined` are ALL treated identically as "missing" -- never coerced
 * by `+=` (C1's second bug: `true`/`"2"` used to silently add as 1/2).
 *
 * Returns coverage (present/expected) and a status:
 *   "full"    -- present === expected, sum is the true window sum
 *   "partial" -- some expected slots missing/non-numeric, sum covers only the present ones
 *   "unknown" -- zero slots present (nothing to sum)
 * Matches the approved prompt's default: a window sum is only reported
 * as a FULL sum when it has full expected coverage; otherwise it is
 * shown as a PARTIAL SUBTOTAL, never silently presented as the complete number.
 */
export function windowSum(hourly, field, indices, expectedCount) {
  let sum = 0;
  let present = 0;
  for (const i of indices) {
    const v = hourly[field]?.[i];
    if (!Number.isFinite(v)) continue; // true/string/NaN/Infinity/null/undefined all excluded, never coerced
    sum += v;
    present++;
  }
  const expected = expectedCount;
  const coverage = expected === 0 ? 0 : present / expected;
  const status = present === 0 ? "unknown" : present === expected ? "full" : "partial";
  return { sumValue: present === 0 ? null : round1(sum), coverage, status, present, expected };
}

function round1(n) {
  return Math.round(n * 10) / 10;
}

/**
 * Circular mean of a list of compass-degree angles (0-360). A PLAIN
 * arithmetic mean of 359 and 1 gives 180 (due south) -- completely wrong
 * for two readings that are both essentially due north. This function
 * exists ONLY to document and test that pitfall; wind_direction_10m is
 * NOT part of the current 11-variable production contract (see
 * research-report.md), so nothing in the four indicators below actually
 * calls this yet. Kept here as a documented, tested building block for
 * if/when direction is ever added, per the approved prompt's explicit
 * "vindátt er hringstærð, ekki venjulegt tölumeðaltal" requirement.
 *
 * N1 (v2): the result is normalized into [0, 360) AFTER rounding, so a
 * mean that rounds to exactly 360.0 collapses to 0.0 -- the earlier
 * version returned a bare 360 for the 359°/1° case, which the test then
 * had to special-case instead of asserting a clean "near zero" result.
 */
export function circularMeanDegrees(degrees) {
  const valid = degrees.filter((d) => d != null);
  if (valid.length === 0) return null;
  let sumSin = 0;
  let sumCos = 0;
  for (const d of valid) {
    const rad = (d * Math.PI) / 180;
    sumSin += Math.sin(rad);
    sumCos += Math.cos(rad);
  }
  const meanRad = Math.atan2(sumSin / valid.length, sumCos / valid.length);
  let meanDeg = (meanRad * 180) / Math.PI;
  if (meanDeg < 0) meanDeg += 360;
  meanDeg = round1(meanDeg) % 360; // normalize AFTER rounding: 360.0 -> 0.0
  return meanDeg;
}

// ---------------------------------------------------------------------
// Indicator 1 -- FRESH-SNOW-SUM (nýsnævi)
// ---------------------------------------------------------------------
//
// rule-id: FRESH-SNOW-SUM
// status: SUPPORTED for the arithmetic window sum itself (a direct,
//   documented read of Open-Meteo's own "snowfall" field, a preceding-
//   hour sum in cm -- see research-report.md). HYPOTHESIS for any
//   interpretation of that number as "how much new load matters" --
//   SLF's Interpretation Guide (new-snow section, fetched 2026-12-14)
//   states only that "the amount of additional loading by new snow...
//   is the crucial factor", WITHOUT giving a numeric cm threshold; no
//   such threshold is invented here.
// source-id: OM-DOCS-2026-12-14 (Open-Meteo hourly parameter table),
//   SLF-INTERP-GUIDE (SLF/WSL Avalanche Bulletin Interpretation Guide,
//   "New snow" section -- see research-report.md for both full citations).
// inputs: hourly.snowfall (cm, preceding-hour sum), T (tIndex), window
//   in hours (24/48/72/96 -- the four windows the approved prompt names).
// Open-Meteo's own docs give a snow-to-water-equivalent conversion
// sentence that is internally inconsistent ("divide by 7... e.g. 7cm =
// 10mm" -- 7/7=1, not 10) -- this script does NOT use that factor in any
// computation, and does not repeat a single corrected value here; see
// research-report.md for the inconsistency as read, verbatim.
export function freshSnowSummary(hourly, tIndex, windowHours) {
  const indices = windowIndices(tIndex, windowHours);
  const { sumValue, coverage, status } = windowSum(hourly, "snowfall", indices, windowHours);

  return {
    ruleId: "FRESH-SNOW-SUM",
    windowHours,
    sumCm: sumValue,
    coverage: round1(coverage * 100) / 100,
    status, // full | partial | unknown
  };
}

/**
 * Scans backward from `tIndex` across `searchIndices` (caller decides how
 * far back actual data exists -- never assumed) for the most recent hour
 * with snowfall > 0. Returns `{ hoursAgo, status }`; `status: "unknown"`
 * means no qualifying hour was found in the searched range -- this is
 * NEVER reported as "it never snowed", only as a bounded lower-limit
 * statement (see interpretation-model-v0.1.md).
 */
export function hoursSinceLastSnowfall(hourly, tIndex, searchIndices) {
  for (let back = 0; back <= searchIndices; back++) {
    const i = tIndex - back;
    if (i < 0) break;
    const v = hourly.snowfall?.[i];
    if (Number.isFinite(v) && v > 0) return { hoursAgo: back, status: "found" };
  }
  return { hoursAgo: null, status: "unknown_within_searched_range" };
}

// ---------------------------------------------------------------------
// Indicator 2 -- THAW-REFREEZE-PATTERN (hláka/endurfrysting)
// ---------------------------------------------------------------------
//
// rule-id: THAW-REFREEZE-PATTERN
// status: SUPPORTED for detecting the AIR-TEMPERATURE pattern itself
//   (consecutive above-0°C hours followed by consecutive below-0°C
//   hours is plain arithmetic on a documented field). HYPOTHESIS for
//   calling that pattern a "thaw/refreeze" of the SNOW SURFACE: SLF's
//   own Interpretation Guide ties a strong refreeze specifically to
//   "clear skies and cold temperatures" OVERNIGHT, and an absent/weak
//   refreeze to "warm, overcast nights" (Wet-snow "Travel advice"
//   passage, quoted in research-report.md) -- i.e. cloud cover AND
//   night-time matter, not air temperature alone. 0°C itself is a
//   physical reference point for pure water under specific conditions,
//   NOT a confirmed air-temperature threshold for when a snow crust
//   actually forms or holds (approved prompt's own wording, preserved
//   here deliberately).
// LIMITATION (N3, v2): the cloud-cover average below is taken over the
//   WHOLE detected freeze segment, which may span both day and night
//   hours -- SLF's wording is specifically about OVERNIGHT sky
//   conditions, so a freeze segment that includes daytime cloud is only
//   a loose proxy for that, never a confirmed night-specific match. This
//   is recorded as a limitation, not fixed with a new day/night-aware
//   indicator (no new design in this correction round).
// source-id: SLF-INTERP-GUIDE (wet-snow travel-advice passage),
//   ticket-484/final-assessment.md (H1/H2 hypothesis framing, itself
//   explicitly unvalidated -- "engin regla eða skor er samþykkt").
// inputs: hourly.temperature_2m (°C, instant), hourly.rain (mm,
//   preceding-hour sum), hourly.cloud_cover (%, instant).
export function thawRefreezeSummary(hourly, indices) {
  const segments = [];
  let current = null;

  for (const i of indices) {
    const t = hourly.temperature_2m?.[i];
    if (!Number.isFinite(t)) {
      if (current) {
        segments.push(current);
        current = null;
      }
      continue; // a missing/non-numeric slot ends the current segment rather than guessing its sign
    }
    const sign = t > 0 ? "thaw" : "freeze"; // 0°C itself counts as freeze (<=0), a documented, arbitrary research choice, not a validated crust boundary
    if (!current || current.sign !== sign) {
      if (current) segments.push(current);
      current = { sign, startIndex: i, endIndex: i, hours: 1 };
    } else {
      current.endIndex = i;
      current.hours++;
    }
  }
  if (current) segments.push(current);

  // H1/H2-style pattern match: a thaw segment immediately followed by a
  // freeze segment. Reported as a HYPOTHESIS tag only -- never as a
  // confirmed crust/surface-condition claim.
  const patterns = [];
  for (let s = 0; s < segments.length - 1; s++) {
    if (segments[s].sign === "thaw" && segments[s + 1].sign === "freeze") {
      const thawSeg = segments[s];
      const freezeSeg = segments[s + 1];
      const thawRange = range(thawSeg.startIndex, thawSeg.endIndex);
      const freezeRange = range(freezeSeg.startIndex, freezeSeg.endIndex);
      const rainDuringThaw = windowSum(hourly, "rain", thawRange, thawSeg.hours);
      const cloudDuringFreeze = meanOrNull(hourly, "cloud_cover", freezeRange);
      patterns.push({
        tag: "HYPOTHESIS_THAW_THEN_FREEZE",
        thawHours: thawSeg.hours,
        freezeHours: freezeSeg.hours,
        rainDuringThawMm: rainDuringThaw.sumValue,
        rainCoverageStatus: rainDuringThaw.status,
        meanCloudCoverDuringFreezePct: cloudDuringFreeze,
        // SLF travel-advice framing, as a label only -- not a computed
        // verdict, and NOT restricted to nighttime hours (see LIMITATION
        // above). Thresholds aligned with LIGHT-CONDITIONS' own 30/70
        // tercile split (N3) rather than a separate ad hoc boundary.
        slfRefreezeContextLabel:
          cloudDuringFreeze == null
            ? "unknown_cloud_cover"
            : cloudDuringFreeze < 30
              ? "clear_sky_context (SLF: more likely a strong supporting crust by morning -- NOT confirmed to be nighttime cloud specifically)"
              : cloudDuringFreeze > 70
                ? "overcast_context (SLF: refreeze/crust often weak or absent -- NOT confirmed to be nighttime cloud specifically)"
                : "mixed_sky_context (SLF context unclear at this cloud level)",
      });
    }
  }

  return { ruleId: "THAW-REFREEZE-PATTERN", segments: segments.map(summarizeSegment), patterns };
}

function summarizeSegment(seg) {
  return { sign: seg.sign, startIndex: seg.startIndex, endIndex: seg.endIndex, hours: seg.hours };
}

function range(startInclusive, endInclusive) {
  const out = [];
  for (let i = startInclusive; i <= endInclusive; i++) out.push(i);
  return out;
}

function meanOrNull(hourly, field, indices) {
  let sum = 0;
  let n = 0;
  for (const i of indices) {
    const v = hourly[field]?.[i];
    if (!Number.isFinite(v)) continue;
    sum += v;
    n++;
  }
  return n === 0 ? null : round1(sum / n);
}

// ---------------------------------------------------------------------
// Indicator 3 -- LIGHT-CONDITIONS (birta)
// ---------------------------------------------------------------------
//
// rule-id: LIGHT-CONDITIONS
// status: SUPPORTED for reading is_day/cloud_cover/cloud_cover_low/
//   visibility directly (documented instant fields). UNKNOWN for any
//   whiteout/flat-light/snow-blindness classification: those need solar
//   elevation angle, terrain aspect/shading and surface contrast, NONE
//   of which this data source provides (approved prompt's own explicit
//   prohibition on diagnosing "snow blindness" from cloud cover alone is
//   preserved here -- this function never outputs such a label).
// source-id: OM-DOCS-2026-12-14 (is_day/cloud_cover/visibility/
//   direct_radiation/diffuse_radiation definitions -- all confirmed
//   hourly; `sunshine_duration`'s NAME appears in the hourly "Additional
//   Variables" list but its hourly definition/unit/temporal-meaning was
//   NOT found in the table actually read -- UNCONFIRMED hourly
//   semantics, not "unavailable"; daily/15-minutely ARE documented, see
//   research-report.md), WMO-SUNSHINE-270 (WMO codes registry "Sunshine
//   duration", 120 W/m² threshold -- a general definition, not itself
//   confirmation of Open-Meteo's hourly behavior), WHITEOUT-SECONDARY
//   (Wikipedia/FAA/NSIDC framing of flat light vs whiteout -- explicitly
//   marked secondary/not independently fetched, see research-report.md).
// inputs: hourly.is_day (0/1), hourly.cloud_cover (%), hourly.cloud_cover_low (%),
//   hourly.visibility (m).
export function lightConditionSummary(hourly, tIndex) {
  const isDay = hourly.is_day?.[tIndex];
  const cloud = hourly.cloud_cover?.[tIndex];
  const cloudLow = hourly.cloud_cover_low?.[tIndex];
  const visibility = hourly.visibility?.[tIndex];

  const daylight = isDay == null ? "unknown" : isDay === 1 ? "day" : "night";
  // Research-only tercile bucketing of cloud_cover, NOT a validated
  // visibility/whiteout boundary -- see the UNKNOWN caveat above. Kept
  // at 30/70 consistently with THAW-REFREEZE-PATTERN's own labels (N3).
  const skyState = cloud == null ? "unknown" : cloud < 30 ? "mostly_clear" : cloud > 70 ? "overcast" : "mixed";

  return {
    ruleId: "LIGHT-CONDITIONS",
    daylight,
    skyState,
    cloudCoverPct: cloud ?? null,
    cloudCoverLowPct: cloudLow ?? null,
    visibilityMeters: visibility ?? null,
    // Deliberately never computed: whiteoutRisk, flatLightRisk, snowBlindnessRisk.
    missingInputsForWhiteoutAssessment: ["solar_elevation_angle", "terrain_aspect_or_shading", "surface_contrast_or_albedo"],
    note: "overcast + good visibility does NOT confirm or rule out whiteout/flat light; this function never classifies either",
  };
}

// ---------------------------------------------------------------------
// Indicator 4 -- WIND-TRANSPORT-CONTEXT (vindáhrif)
// ---------------------------------------------------------------------
//
// rule-id: WIND-TRANSPORT-CONTEXT
// status: SUPPORTED for reading wind_speed_10m/wind_gusts_10m directly
//   as plain descriptive values. UNKNOWN/not_applied for ANY wind-speed
//   "research band" classification (C2, v2): the ISSW-2018 (Wright et
//   al.) and SLF literature thresholds below are for HOURLY AVERAGE wind
//   speed -- the app's `wind_gusts_10m` is a preceding-hour MAX and
//   `wind_speed_10m` is an INSTANT value, neither of which is the same
//   temporal quantity the literature measured. Substituting either into
//   those bands would overstate what the literature supports, so this
//   function no longer classifies ANY value against them -- the numbers
//   are kept ONLY as documented reference constants (see
//   WIND_RESEARCH_REFERENCE_MS), for readers to compare by eye, never
//   applied by this code to a live/synthetic value.
// source-id: ISSW-2018-WRIGHT (peer-reviewed, read in full; "a threshold
//   in average wind speed in the range of 5-10 m/s..."; McClung &
//   Schaerer 2006 figures cited therein: 7 / 10-25 / >25 m/s, all for
//   "average" wind), SLF-INTERP-GUIDE (gale-force rule: "average speed >
//   100 km/h").
// inputs: hourly.wind_speed_10m (m/s, instant), hourly.wind_gusts_10m
//   (m/s, preceding-hour max), hourly.snowfall (cm, preceding-hour sum,
//   reused from Indicator 1 to flag "recent snow present").
export const WIND_RESEARCH_REFERENCE_MS = {
  // Wright, Comey & Comey 2018 (ISSW) -- for HOURLY AVERAGE wind speed,
  // NOT gust, NOT instant. Documented here as literature reference only;
  // never applied to a live/synthetic value by this script (C2).
  looseToSlabTransitionLow: 5,
  looseToSlabTransitionHigh: 10,
  // McClung & Schaerer 2006, as cited in Wright et al. 2018 (secondary
  // citation chain -- the book itself was not independently read):
  windPackingBegins: 7,
  optimalDriftingLow: 10,
  optimalDriftingHigh: 25,
  scourAbove: 25,
  // SLF Interpretation Guide -- also for AVERAGE wind speed, during snowfall:
  slfGaleForceKmh: 100,
  slfGaleForceMs: round1(100 / 3.6),
};

export function windTransportContext(hourly, tIndex, recentSnowWindowHours = 6) {
  const gust = hourly.wind_gusts_10m?.[tIndex];
  const speed = hourly.wind_speed_10m?.[tIndex];
  const recentSnowIndices = windowIndices(tIndex, recentSnowWindowHours);
  const recentSnow = windowSum(hourly, "snowfall", recentSnowIndices, recentSnowWindowHours);

  return {
    ruleId: "WIND-TRANSPORT-CONTEXT",
    windSpeedMs: Number.isFinite(speed) ? speed : null,
    windGustMs: Number.isFinite(gust) ? gust : null,
    // C2: no per-value band is computed, for ANY input -- this string is
    // a CONSTANT, never derived from windSpeedMs/windGustMs, so there is
    // no way for a gust/speed value to be bucketed into a literature
    // band that wasn't measured in the same temporal sense.
    windResearchBandApplied: "not_applied (temporal mismatch: literature thresholds are for hourly-average wind speed; this app's wind_gusts_10m is a preceding-hour max and wind_speed_10m is instant -- neither matches)",
    recentSnowfallWindowHours: recentSnowWindowHours,
    recentSnowfallSumCm: recentSnow.sumValue,
    recentSnowfallStatus: recentSnow.status,
    // Renamed from `transportableSnowLikely` (N4, v1 result-review): this
    // only checks "is there a non-zero recent snowfall subtotal", never
    // a wind-transport verdict -- the old name overstated what is computed.
    recentSnowPresent: recentSnow.sumValue != null && recentSnow.sumValue > 0,
    windDirectionAvailable: false, // not in the current 11-variable contract
    note: "never an automatic wind-slab/avalanche-hazard verdict; see WIND_RESEARCH_REFERENCE_MS for literature values, never applied here",
  };
}
