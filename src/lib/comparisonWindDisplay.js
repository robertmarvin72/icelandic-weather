// src/lib/comparisonWindDisplay.js
//
// Ticket #516 — small, pure, presentation-only helper separating the
// homepage's existing selected-candidate comparison's RAW wind display
// (average daily maximum wind, same explicit 3-date window both sides)
// from the UNCHANGED decision metrics computed by comparisonUtils.js's
// calcMetrics/classifyMetrics (which keep using their own, independent
// windMax-based mean and thresholds for scoring/classification). This
// module never reads or writes those decision metrics and is never fed
// back into them, selectBestCandidate, scoring, or ranking.
//
// Field adapter is always explicit, supplied by the caller — never
// guessed from which properties happen to be present on a row:
//   - homepage/current rows (useForecast output)   -> field "windMaxDisplay"
//   - nearby/candidate rows (useLeaderboardScores)  -> field "windMax" (already raw-daily)
//   - Brochure/local synthetic demo rows            -> field "windMax" (single demo source)
//
// Ticket #442 — the exports below this point (computeComparisonSideTemp,
// computeComparisonSideRain, getComparisonMetricsDisplay) are ADDITIVE
// siblings reusing the exact same shared-window/exact-date-matching rules
// as the wind functions above. Nothing above this point is modified — the
// #516 wind exports/behavior/tests are untouched byte-for-byte. Field
// adapters are explicit here too:
//   - homepage/current temp   -> "tmax" (raw daily max, never weighted)
//   - homepage/current rain   -> "precipitationDisplay" (new additive
//     useForecast field, raw daily.precipitation_sum; row.rain itself stays
//     the normalized/possibly-time-weighted scoring input, untouched)
//   - nearby/candidate temp   -> "tmax" (useLeaderboardScores, already raw-daily)
//   - nearby/candidate rain   -> "rain" (useLeaderboardScores, already raw-daily)

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

// Round-trip Gregorian validity: Date.UTC silently rolls an out-of-range
// day/month (e.g. Feb 30, month 13) into a different real date — comparing
// the constructed date's own fields back against the parsed input catches
// that rollover instead of accepting a reinterpreted date. Correctly
// accepts genuine leap days (Feb 29 in a leap year) and month/year
// boundaries, since those round-trip cleanly.
function parseCanonicalDateUTC(dateStr) {
  if (typeof dateStr !== "string") return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const ms = Date.UTC(year, month - 1, day);
  const check = new Date(ms);
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null;
  }
  return ms;
}

function isValidRawWind(v) {
  // Boolean/string/NaN/Infinity/negative/null/undefined are never valid and
  // never counted as 0 — a genuine 0 (calm day) is the only falsy-looking
  // value that DOES count. Never excludes-from-denominator, never a
  // weighted/gust fallback — purely a yes/no validity check on one raw value.
  return typeof v === "number" && Number.isFinite(v) && v >= 0;
}

/**
 * establishComparisonWindowDates(currentRows)
 * -> string[3] | null
 *
 * Establishes the shared 3-date display window from the CURRENT (home)
 * side's own first 3 rows only — never the candidate's. The 3 dates must
 * be valid canonical YYYY-MM-DD strings, unique, and exactly consecutive
 * calendar days (UTC-safe, correctly spans month/year rollover and leap
 * day). Returns null — never an invented/partial period — if fewer than 3
 * rows exist or any date is invalid, duplicated, or non-consecutive.
 */
export function establishComparisonWindowDates(currentRows) {
  if (!Array.isArray(currentRows) || currentRows.length < 3) return null;

  const first3 = currentRows.slice(0, 3);
  const ms = [];
  for (const row of first3) {
    const parsed = parseCanonicalDateUTC(row?.date);
    if (parsed == null) return null;
    ms.push(parsed);
  }

  if (new Set(ms).size !== 3) return null;

  for (let i = 1; i < 3; i++) {
    if (ms[i] - ms[i - 1] !== ONE_DAY_MS) return null;
  }

  return first3.map((row) => row.date);
}

/**
 * computeComparisonSideWind(rows, dates, field)
 * -> { mean: number|null, coverage: number, dates: string[]|null }
 *
 * Computes ONE side's mean raw wind for the exact given `dates`, searching
 * ALL of this side's own rows (not just its first 3 — a side's own array
 * may legitimately start at an earlier cached date; matching is always by
 * exact date string, never by array position/offset, so a shuffled or
 * date-shifted candidate array is never silently compared against the
 * wrong period). For each required date: a date that is MISSING from this
 * side's rows, or that appears MORE than once (an ambiguous duplicate),
 * fails closed for that single date — never fabricated, never excluded
 * from a shorter-window average. Returns a complete mean only when all 3
 * dates independently resolve to one valid, non-negative, finite raw value
 * each; otherwise mean is null with the real partial/zero coverage count.
 */
export function computeComparisonSideWind(rows, dates, field) {
  if (!Array.isArray(dates) || dates.length !== 3 || !field) {
    return { mean: null, coverage: 0, dates: Array.isArray(dates) ? dates : null };
  }

  const values = dates.map((targetDate) => {
    if (!Array.isArray(rows)) return null;
    let matches = 0;
    let val;
    for (const row of rows) {
      if (row?.date === targetDate) {
        matches++;
        val = row?.[field];
      }
    }
    if (matches !== 1) return null; // missing OR duplicate date -> invalid for this date
    return isValidRawWind(val) ? val : null;
  });

  const valid = values.filter((v) => v != null);
  if (valid.length === 3) {
    const mean = valid.reduce((a, b) => a + b, 0) / 3;
    return { mean, coverage: 3, dates };
  }
  return { mean: null, coverage: valid.length, dates };
}

/**
 * getComparisonWindDisplay({ currentRows, currentField, candidateRows, candidateField })
 * -> { dates: string[]|null, current: {...}, candidate: {...} }
 *
 * Top-level convenience combining the two functions above: establishes the
 * window from `currentRows` only, then computes both sides strictly
 * against those exact same 3 dates. If the window itself cannot be
 * established, BOTH sides report null/0 — neither side may independently
 * claim a valid full-window number without a shared, honestly-stated
 * period. Original row arrays/objects are never mutated.
 */
export function getComparisonWindDisplay({ currentRows, currentField, candidateRows, candidateField }) {
  const dates = establishComparisonWindowDates(currentRows);
  if (!dates) {
    return {
      dates: null,
      current: { mean: null, coverage: 0, dates: null },
      candidate: { mean: null, coverage: 0, dates: null },
    };
  }

  return {
    dates,
    current: computeComparisonSideWind(currentRows, dates, currentField),
    candidate: computeComparisonSideWind(candidateRows, dates, candidateField),
  };
}

// Temperature validity: any finite number is valid, including negative and
// zero — unlike wind/rain, there is no lower bound at 0.
function isValidRawTemp(v) {
  return typeof v === "number" && Number.isFinite(v);
}

// Precipitation validity: same rule as wind (finite, >= 0; a genuine 0 mm
// day is valid, never missing).
function isValidRawPrecip(v) {
  return typeof v === "number" && Number.isFinite(v) && v >= 0;
}

/**
 * computeComparisonSideTemp(rows, dates, field)
 * -> { mean: number|null, coverage: number, dates: string[]|null }
 *
 * Same per-date exact-match/duplicate-fails-closed rule as
 * computeComparisonSideWind, but with temperature's own validity (negative
 * and zero are valid) and its own aggregation (mean of the 3 daily highs).
 */
export function computeComparisonSideTemp(rows, dates, field) {
  if (!Array.isArray(dates) || dates.length !== 3 || !field) {
    return { mean: null, coverage: 0, dates: Array.isArray(dates) ? dates : null };
  }

  const values = dates.map((targetDate) => {
    if (!Array.isArray(rows)) return null;
    let matches = 0;
    let val;
    for (const row of rows) {
      if (row?.date === targetDate) {
        matches++;
        val = row?.[field];
      }
    }
    if (matches !== 1) return null; // missing OR duplicate date -> invalid for this date
    return isValidRawTemp(val) ? val : null;
  });

  const valid = values.filter((v) => v != null);
  if (valid.length === 3) {
    const mean = valid.reduce((a, b) => a + b, 0) / 3;
    return { mean, coverage: 3, dates };
  }
  return { mean: null, coverage: valid.length, dates };
}

/**
 * computeComparisonSideRain(rows, dates, field)
 * -> { total: number|null, coverage: number, dates: string[]|null }
 *
 * Same per-date exact-match/duplicate-fails-closed rule as
 * computeComparisonSideWind, but SUMS the 3 raw daily totals (never
 * averages) and uses precipitation's own validity (>= 0).
 */
export function computeComparisonSideRain(rows, dates, field) {
  if (!Array.isArray(dates) || dates.length !== 3 || !field) {
    return { total: null, coverage: 0, dates: Array.isArray(dates) ? dates : null };
  }

  const values = dates.map((targetDate) => {
    if (!Array.isArray(rows)) return null;
    let matches = 0;
    let val;
    for (const row of rows) {
      if (row?.date === targetDate) {
        matches++;
        val = row?.[field];
      }
    }
    if (matches !== 1) return null; // missing OR duplicate date -> invalid for this date
    return isValidRawPrecip(val) ? val : null;
  });

  const valid = values.filter((v) => v != null);
  if (valid.length === 3) {
    const total = valid.reduce((a, b) => a + b, 0);
    return { total, coverage: 3, dates };
  }
  return { total: null, coverage: valid.length, dates };
}

/**
 * getComparisonMetricsDisplay({ currentRows, currentTempField, currentRainField, candidateRows, candidateTempField, candidateRainField })
 * -> { dates: string[]|null, current: { temp, rain }, candidate: { temp, rain } }
 *
 * Establishes the SAME shared window as getComparisonWindDisplay (from
 * `currentRows` only) and computes both sides' temperature/precipitation
 * strictly against those exact 3 dates. If the window itself cannot be
 * established, every side/metric reports null/0 — never an invented or
 * independently-chosen period.
 */
export function getComparisonMetricsDisplay({
  currentRows,
  currentTempField,
  currentRainField,
  candidateRows,
  candidateTempField,
  candidateRainField,
}) {
  const dates = establishComparisonWindowDates(currentRows);
  if (!dates) {
    return {
      dates: null,
      current: {
        temp: { mean: null, coverage: 0, dates: null },
        rain: { total: null, coverage: 0, dates: null },
      },
      candidate: {
        temp: { mean: null, coverage: 0, dates: null },
        rain: { total: null, coverage: 0, dates: null },
      },
    };
  }

  return {
    dates,
    current: {
      temp: computeComparisonSideTemp(currentRows, dates, currentTempField),
      rain: computeComparisonSideRain(currentRows, dates, currentRainField),
    },
    candidate: {
      temp: computeComparisonSideTemp(candidateRows, dates, candidateTempField),
      rain: computeComparisonSideRain(candidateRows, dates, candidateRainField),
    },
  };
}
